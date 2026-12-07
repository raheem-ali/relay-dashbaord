<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class ActivityLog extends Model
{
    public $timestamps = false;

    protected $fillable = ['account_id', 'user_id', 'action', 'created_at'];

    protected function casts(): array
    {
        return ['created_at' => 'datetime'];
    }

    public function user(): BelongsTo { return $this->belongsTo(User::class); }

    public function toApi(): array
    {
        return ['id' => $this->id, 'user' => $this->user?->name ?? 'Client', 'action' => $this->action, 'at' => $this->created_at->getTimestamp() * 1000];
    }
}
