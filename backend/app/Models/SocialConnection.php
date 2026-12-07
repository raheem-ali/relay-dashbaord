<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class SocialConnection extends Model
{
    protected $fillable = ['workspace_id', 'network', 'external_id', 'handle', 'display_name', 'avatar_url', 'followers', 'access_token', 'refresh_token', 'expires_at', 'status', 'meta', 'connected_by'];

    protected $hidden = ['access_token', 'refresh_token'];

    protected function casts(): array
    {
        return ['access_token' => 'encrypted', 'refresh_token' => 'encrypted', 'expires_at' => 'datetime', 'meta' => 'array'];
    }

    public function workspace(): BelongsTo { return $this->belongsTo(Workspace::class); }

    public function toApi(): array
    {
        return ['id' => $this->id, 'network' => $this->network, 'handle' => $this->handle, 'name' => $this->display_name, 'followers' => $this->followers, 'status' => $this->status, 'connectedAt' => $this->created_at?->getTimestamp() * 1000];
    }
}
