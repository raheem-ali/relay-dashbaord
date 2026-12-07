<?php

namespace App\Http\Controllers\Api;

use App\Exceptions\ApiException;
use App\Models\Task;
use App\Models\TaskList;
use App\Models\User;
use App\Models\Workspace;
use App\Services\Tasks\TaskNotifier;
use Carbon\Carbon;
use Illuminate\Http\Request;

/** The Trello-style board: one board per client, columns (lists) and cards (tasks). */
class TaskController extends ApiController
{
    private function ensureLists(Workspace $w): void
    {
        if ($w->taskLists()->exists()) {
            return;
        }
        foreach ([['To do', false], ['In progress', false], ['Review', false], ['Done', true]] as $i => [$name, $done]) {
            $w->taskLists()->create(['name' => $name, 'position' => $i, 'is_done' => $done]);
        }
    }

    public function board(Request $r, int $ws)
    {
        $w = $this->workspace($r, $ws);
        $this->ensureLists($w);
        $lists = $w->taskLists()->with('tasks.assignee')->get();
        $members = User::where('account_id', $w->account_id)->where('is_active', true)->orderBy('id')->get(['id', 'name', 'role', 'phone'])->map(fn ($u) => ['id' => $u->id, 'name' => $u->name, 'role' => $u->role, 'hasPhone' => (bool) $u->phone]);

        return ['lists' => $lists->map->toApi()->values(), 'members' => $members];
    }

    // ---- lists ----
    public function storeList(Request $r, int $ws)
    {
        $w = $this->workspace($r, $ws);
        $d = $r->validate(['name' => 'required|string|max:60']);
        $l = $w->taskLists()->create(['name' => $d['name'], 'position' => (int) $w->taskLists()->max('position') + 1]);

        return response()->json($l->load('tasks')->toApi(), 201);
    }

    public function updateList(Request $r, int $id)
    {
        $l = $this->inScope($r, TaskList::class, $id);
        $d = $r->validate(['name' => 'sometimes|required|string|max:60', 'isDone' => 'sometimes|boolean']);
        $l->update(array_filter(['name' => $d['name'] ?? null, 'is_done' => $d['isDone'] ?? null], fn ($v) => $v !== null));

        return ['ok' => true];
    }

    public function destroyList(Request $r, int $id)
    {
        $l = $this->inScope($r, TaskList::class, $id);
        if ($l->tasks()->exists()) {
            throw new ApiException('Move or delete the cards in this list first.', 409);
        }
        $l->delete();

        return ['ok' => true];
    }

    public function reorderLists(Request $r, int $ws)
    {
        $w = $this->workspace($r, $ws);
        $d = $r->validate(['ids' => 'required|array', 'ids.*' => 'integer']);
        foreach ($d['ids'] as $i => $id) {
            $w->taskLists()->where('id', $id)->update(['position' => $i]);
        }

        return ['ok' => true];
    }

    // ---- cards ----
    private function rules(): array
    {
        return [
            'title' => 'required|string|max:200', 'description' => 'nullable|string|max:5000', 'assigneeId' => 'nullable|integer',
            'dueAt' => 'nullable|integer', 'priority' => 'nullable|in:low,normal,high,urgent',
            'labels' => 'nullable|array|max:8', 'labels.*' => 'string|max:30',
            'checklist' => 'nullable|array|max:50', 'checklist.*.text' => 'required|string|max:200', 'checklist.*.done' => 'boolean',
        ];
    }

    private function assignee(Workspace $w, ?int $id): ?User
    {
        return $id ? (User::where('account_id', $w->account_id)->where('is_active', true)->find($id) ?? throw new ApiException('That person is not on this team.')) : null;
    }

    public function store(Request $r, int $ws, TaskNotifier $notifier)
    {
        $w = $this->workspace($r, $ws);
        $this->ensureLists($w);
        $d = $r->validate($this->rules() + ['listId' => 'nullable|integer']);
        $list = isset($d['listId']) ? $w->taskLists()->findOrFail($d['listId']) : $w->taskLists()->first();
        $assignee = $this->assignee($w, $d['assigneeId'] ?? null);
        $t = $w->tasks()->create([
            'task_list_id' => $list->id, 'title' => $d['title'], 'description' => $d['description'] ?? null, 'assignee_id' => $assignee?->id, 'created_by' => $r->user()->id,
            'due_at' => ! empty($d['dueAt']) ? Carbon::createFromTimestampMs((int) $d['dueAt']) : null, 'priority' => $d['priority'] ?? 'normal',
            'labels' => $d['labels'] ?? [], 'checklist' => $d['checklist'] ?? [], 'position' => (int) $list->tasks()->max('position') + 1,
            'completed_at' => $list->is_done ? now() : null,
        ]);
        $this->activity->log($w->account_id, $r->user(), "Added task \"{$t->title}\" for {$w->name}");
        if ($assignee) {
            $notifier->assigned($t, $r->user());
        }

        return response()->json($t->load('assignee')->toApi(), 201);
    }

    public function update(Request $r, int $id, TaskNotifier $notifier)
    {
        $t = $this->inScope($r, Task::class, $id);
        $w = $t->workspace;
        $d = $r->validate(array_map(fn ($rule) => str_replace('required|', 'sometimes|required|', $rule), $this->rules()));
        $changes = [];
        foreach (['title', 'description', 'priority', 'labels', 'checklist'] as $f) {
            if (array_key_exists($f, $d)) { $changes[$f] = $d[$f]; }
        }
        if (array_key_exists('dueAt', $d)) {
            $changes['due_at'] = $d['dueAt'] ? Carbon::createFromTimestampMs((int) $d['dueAt']) : null;
            $changes['remind_at'] = null; $changes['last_reminded_at'] = null; // a new deadline restarts the reminders
        }
        $newAssignee = null;
        if (array_key_exists('assigneeId', $d)) {
            $newAssignee = $this->assignee($w, $d['assigneeId']);
            $changes['assignee_id'] = $newAssignee?->id;
        }
        $t->update($changes);
        if ($newAssignee && $newAssignee->id !== $t->getOriginal('assignee_id')) {
            $notifier->assigned($t->fresh(), $r->user());
        }

        return $t->fresh()->load('assignee')->toApi();
    }

    /** Drag and drop: put the card in a list at an index and renumber that list. */
    public function move(Request $r, int $id)
    {
        $t = $this->inScope($r, Task::class, $id);
        $d = $r->validate(['listId' => 'required|integer', 'position' => 'required|integer|min:0']);
        $list = TaskList::where('workspace_id', $t->workspace_id)->findOrFail($d['listId']);
        $others = $list->tasks()->where('id', '!=', $t->id)->pluck('id')->all();
        array_splice($others, min($d['position'], count($others)), 0, [$t->id]);
        $t->update(['task_list_id' => $list->id, 'completed_at' => $list->is_done ? ($t->completed_at ?? now()) : null]);
        foreach ($others as $i => $tid) {
            Task::where('id', $tid)->update(['position' => $i]);
        }

        return ['ok' => true];
    }

    public function destroy(Request $r, int $id)
    {
        $t = $this->inScope($r, Task::class, $id);
        if (! $r->user()->canManage() && $t->created_by !== $r->user()->id) {
            throw ApiException::forbidden();
        }
        $t->delete();
        $this->activity->log($t->workspace->account_id, $r->user(), "Deleted task \"{$t->title}\" for {$t->workspace->name}");

        return ['ok' => true];
    }
}
