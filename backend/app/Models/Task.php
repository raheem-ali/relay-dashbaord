<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\SoftDeletes;

class Task extends Model
{
    use SoftDeletes;

    protected $fillable = ['workspace_id', 'task_list_id', 'title', 'description', 'assignee_id', 'created_by', 'due_at', 'position', 'priority', 'labels', 'checklist', 'completed_at', 'remind_at', 'last_reminded_at', 'reminder_count'];

    protected function casts(): array
    {
        return ['due_at' => 'datetime', 'completed_at' => 'datetime', 'remind_at' => 'datetime', 'last_reminded_at' => 'datetime', 'labels' => 'array', 'checklist' => 'array'];
    }

    public function workspace(): BelongsTo { return $this->belongsTo(Workspace::class); }
    public function list(): BelongsTo { return $this->belongsTo(TaskList::class, 'task_list_id'); }
    public function assignee(): BelongsTo { return $this->belongsTo(User::class, 'assignee_id'); }

    public function isPending(): bool
    {
        return $this->completed_at === null;
    }

    public function toApi(): array
    {
        return [
            'id' => $this->id, 'listId' => $this->task_list_id, 'title' => $this->title, 'description' => $this->description ?? '',
            'assigneeId' => $this->assignee_id, 'assignee' => $this->assignee?->name, 'priority' => $this->priority,
            'labels' => $this->labels ?? [], 'checklist' => $this->checklist ?? [], 'position' => $this->position,
            'dueAt' => $this->due_at ? $this->due_at->getTimestamp() * 1000 : null,
            'completedAt' => $this->completed_at ? $this->completed_at->getTimestamp() * 1000 : null,
            'remindCount' => $this->reminder_count,
        ];
    }
}
