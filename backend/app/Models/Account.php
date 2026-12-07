<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Account extends Model
{
    protected $fillable = ['name', 'type', 'plan', 'status', 'suspended_reason'];

    public function isActive(): bool
    {
        return $this->status === 'active';
    }

    public function users(): HasMany { return $this->hasMany(User::class); }
    public function workspaces(): HasMany { return $this->hasMany(Workspace::class); }
    public function usages(): HasMany { return $this->hasMany(Usage::class); }
    public function logs(): HasMany { return $this->hasMany(ActivityLog::class); }

    /** The plan with its key, for example ['key' => 'starter', 'name' => 'Starter', 'ws' => 5, ...]. */
    public function planInfo(?string $key = null): array
    {
        $key ??= $this->plan;

        return ['key' => $key] + config("relay.plans.$key");
    }
}
