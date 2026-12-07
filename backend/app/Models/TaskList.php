<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class TaskList extends Model
{
    protected $fillable = ['workspace_id', 'name', 'position', 'is_done'];

    protected function casts(): array
    {
        return ['is_done' => 'boolean'];
    }

    public function workspace(): BelongsTo { return $this->belongsTo(Workspace::class); }
    public function tasks(): HasMany { return $this->hasMany(Task::class)->orderBy('position'); }

    public function toApi(): array
    {
        return ['id' => $this->id, 'name' => $this->name, 'position' => $this->position, 'isDone' => $this->is_done, 'tasks' => $this->relationLoaded('tasks') ? $this->tasks->map->toApi()->values() : []];
    }
}
