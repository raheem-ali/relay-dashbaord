<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class WhatsappMessage extends Model
{
    protected $fillable = ['workspace_id', 'user_id', 'task_id', 'direction', 'chat_id', 'sender', 'body', 'status', 'intent', 'meta'];

    protected function casts(): array
    {
        return ['meta' => 'array'];
    }

    public function toApi(): array
    {
        return ['id' => $this->id, 'direction' => $this->direction, 'chat' => $this->chat_id, 'sender' => $this->sender, 'body' => $this->body, 'status' => $this->status, 'intent' => $this->intent, 'taskId' => $this->task_id, 'at' => $this->created_at->getTimestamp() * 1000];
    }
}
