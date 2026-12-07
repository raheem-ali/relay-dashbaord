<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Message extends Model
{
    protected $fillable = ['workspace_id', 'network', 'sender_name', 'text', 'reply', 'received_at'];

    protected function casts(): array
    {
        return ['received_at' => 'datetime'];
    }

    public function workspace(): BelongsTo { return $this->belongsTo(Workspace::class); }

    public function toApi(): array
    {
        return ['id' => $this->id, 'network' => $this->network, 'who' => $this->sender_name, 'text' => $this->text, 'reply' => $this->reply ?? '', 'at' => $this->received_at->getTimestamp() * 1000];
    }
}
