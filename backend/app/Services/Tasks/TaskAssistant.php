<?php

namespace App\Services\Tasks;

use App\Models\Task;
use App\Models\TaskList;
use App\Models\User;
use App\Models\Workspace;
use App\Models\WhatsappMessage;
use App\Services\ActivityLogger;
use App\Services\Whatsapp\WhatsappService;
use Carbon\Carbon;
use Illuminate\Support\Collection;

/**
 * Answers WhatsApp messages about tasks, for the right brand and client. It can postpone, delete or finish a task
 * and list what is pending. Whoever writes in a client's group is treated as the speaker, and "it" means the task
 * the assistant last mentioned in that chat.
 */
class TaskAssistant
{
    public function __construct(private WhatsappService $wa, private ActivityLogger $log) {}

    /** @return list<WhatsappMessage> the replies that were sent */
    public function handle(string $chat, string $fromPhone, string $body, bool $group): array
    {
        $from = User::digits($fromPhone);
        $user = $from !== '' ? User::where('phone', $from)->where('is_active', true)->whereNotNull('account_id')->first() : null;
        $ws = $group ? Workspace::where('whatsapp_group_id', $chat)->where('is_active', true)->first() : null;
        if ($group && ! $ws) {
            return []; // an unknown group: stay silent
        }
        $this->wa->logIncoming($chat, $user?->name ?? ($from ?: 'Unknown'), $body, $ws, $user);

        if (! $user) {
            return [$this->say($chat, 'I do not recognise this number yet. Ask your manager to add it to your Relay profile.', $ws)];
        }
        if ($ws && ($ws->account_id !== $user->account_id || ! $ws->ai_assistant)) {
            return [];
        }

        $workspaces = $ws ? collect([$ws]) : Workspace::where('account_id', $user->account_id)->where('is_active', true)->where('ai_assistant', true)->get();
        $pending = Task::whereIn('workspace_id', $workspaces->pluck('id'))->whereNull('completed_at')
            ->when(! $group, fn ($q) => $q->where('assignee_id', $user->id))->with('workspace')->orderByRaw('due_at is null')->orderBy('due_at')->get();

        $p = IntentParser::parse($body, now(), config('relay.tasks.work_end_hour'));

        return match ($p['intent']) {
            'help' => [$this->say($chat, $this->help(), $ws, $user, null, 'help')],
            'status' => [$this->say($chat, $this->statusText($pending, $group), $ws, $user, null, 'status')],
            'unknown' => [$this->say($chat, "I did not catch that. Reply \"done\", \"after 2 days\", \"tomorrow\", \"delete\" or \"what's pending\".", $ws, $user, null, 'unknown')],
            default => $this->act($p, $pending, $chat, $user, $ws, $workspaces),
        };
    }

    private function act(array $p, Collection $pending, string $chat, User $user, ?Workspace $ws, Collection $workspaces): array
    {
        if ($p['intent'] === 'ambiguous') {
            return [$this->say($chat, 'I am not sure if you want to postpone or delete it. Reply with one of them, for example "after 1 day" or "delete".', $ws, $user, null, 'ambiguous')];
        }
        if ($p['taskId']) {
            $task = Task::whereIn('workspace_id', $workspaces->pluck('id'))->with('workspace')->find($p['taskId']);
            if (! $task || ! $task->isPending()) {
                return [$this->say($chat, "I cannot find an open task #{$p['taskId']}.", $ws, $user, null, $p['intent'])];
            }
        } else {
            $task = $this->recent($chat, $pending) ?? ($pending->count() === 1 ? $pending->first() : null);
            if (! $task) {
                return [$this->say($chat, $pending->isEmpty() ? 'You have no open tasks.' : "Which task? Reply with its number, for example \"#{$pending->first()->id} tomorrow\".\n".$this->lines($pending), $ws, $user, null, $p['intent'])];
            }
        }
        if ($task->assignee_id !== $user->id && $task->created_by !== $user->id && ! $user->canManage()) {
            return [$this->say($chat, 'That task belongs to someone else. Ask the assignee or a manager.', $task->workspace, $user, $task, $p['intent'])];
        }

        $brand = $task->workspace->name;
        $accountId = $task->workspace->account_id;
        switch ($p['intent']) {
            case 'postpone':
                $new = $p['when'] ?? $this->addDelta(($task->due_at && $task->due_at->gt(now())) ? $task->due_at : now(), $p['delta']);
                $task->update(['due_at' => $new, 'remind_at' => null, 'last_reminded_at' => now()]);
                $this->log->log($accountId, $user, "Moved task \"{$task->title}\" to {$this->fmt($new)} over WhatsApp ({$brand})");
                $text = "Done. I moved \"{$task->title}\" for {$brand} to {$this->fmt($new)}. I will remind you again if it is still open.";
                break;
            case 'delete':
                $task->delete();
                $this->log->log($accountId, $user, "Deleted task \"{$task->title}\" over WhatsApp ({$brand})");
                $text = "Okay, I deleted \"{$task->title}\" from {$brand}'s board.";
                break;
            default: // done
                $done = TaskList::where('workspace_id', $task->workspace_id)->where('is_done', true)->orderBy('position')->first()
                    ?? TaskList::create(['workspace_id' => $task->workspace_id, 'name' => 'Done', 'is_done' => true, 'position' => (int) TaskList::where('workspace_id', $task->workspace_id)->max('position') + 1]);
                $task->update(['task_list_id' => $done->id, 'completed_at' => now(), 'position' => (int) Task::where('task_list_id', $done->id)->max('position') + 1]);
                $this->log->log($accountId, $user, "Finished task \"{$task->title}\" over WhatsApp ({$brand})");
                $text = "Nice work. I marked \"{$task->title}\" for {$brand} as done.";
        }

        return [$this->say($chat, $text, $task->workspace, $user, $task, $p['intent'])];
    }

    /** The task the assistant last talked about in this chat in the past 3 days, if it is still open. */
    private function recent(string $chat, Collection $pending): ?Task
    {
        $m = WhatsappMessage::where('chat_id', $chat)->where('direction', 'out')->whereNotNull('task_id')->where('created_at', '>=', now()->subDays(3))->latest('id')->first();

        return $m ? $pending->firstWhere('id', $m->task_id) : null;
    }

    private function addDelta(Carbon $base, array $d): Carbon
    {
        $new = $base->copy()->add($d['unit'], $d['n']);

        return in_array($d['unit'], ['day', 'week'], true) ? $new->setTime(config('relay.tasks.work_end_hour'), 0) : $new;
    }

    public function fmt(?Carbon $d): string
    {
        return $d ? $d->format('D, M j, g:i A') : 'no date';
    }

    private function lines(Collection $tasks): string
    {
        return $tasks->take(8)->map(fn ($t) => "#{$t->id} {$t->title} ({$t->workspace->name}), due {$this->fmt($t->due_at)}")->implode("\n");
    }

    private function statusText(Collection $pending, bool $group): string
    {
        return $pending->isEmpty() ? 'Nothing is pending. All clear.' : ($group ? 'Pending tasks here:' : 'Your pending tasks:')."\n".$this->lines($pending);
    }

    private function help(): string
    {
        return "I follow up on your tasks. Reply to a reminder with:\n- done\n- after 2 days / tomorrow / next week / friday / dec 12\n- extend by 2 days\n- delete\n- what's pending\nAdd #12 to point at a specific task.";
    }

    private function say(string $chat, string $text, ?Workspace $ws = null, ?User $user = null, ?Task $task = null, ?string $intent = null): WhatsappMessage
    {
        return $this->wa->send($chat, $text, $ws, $user, $task, $intent);
    }
}
