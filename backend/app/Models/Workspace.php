<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Workspace extends Model
{
    protected $fillable = ['account_id', 'name', 'brand', 'portal_token', 'need_approval', 'is_active', 'whatsapp_group_id', 'ai_assistant'];

    protected function casts(): array
    {
        return ['brand' => 'array', 'need_approval' => 'boolean', 'is_active' => 'boolean', 'ai_assistant' => 'boolean'];
    }

    public function posts(): HasMany { return $this->hasMany(Post::class); }
    public function messages(): HasMany { return $this->hasMany(Message::class); }
    public function connections(): HasMany { return $this->hasMany(SocialConnection::class); }
    public function taskLists(): HasMany { return $this->hasMany(TaskList::class)->orderBy('position'); }
    public function tasks(): HasMany { return $this->hasMany(Task::class); }
    public function account(): \Illuminate\Database\Eloquent\Relations\BelongsTo { return $this->belongsTo(Account::class); }

    public function banned(): array
    {
        return array_values(array_filter(($this->brand['banned'] ?? []), fn ($w) => trim((string) $w) !== ''));
    }

    public function toApi(): array
    {
        return [
            'id' => $this->id, 'name' => $this->name, 'portal' => $this->portal_token, 'needApproval' => $this->need_approval,
            'active' => $this->is_active, 'whatsappGroupId' => $this->whatsapp_group_id, 'aiAssistant' => $this->ai_assistant,
            'connections' => $this->connections->map(fn ($c) => ['network' => $c->network, 'status' => $c->status])->values(),
        ];
    }

    public function brandApi(): array
    {
        return [
            'tone' => $this->brand['tone'] ?? 'friendly',
            'offer' => $this->brand['offer'] ?? '',
            'audience' => $this->brand['audience'] ?? '',
            'hashtags' => $this->brand['hashtags'] ?? [],
            'banned' => $this->brand['banned'] ?? [],
            'needApproval' => $this->need_approval,
        ];
    }
}
