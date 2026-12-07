<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Laravel\Sanctum\HasApiTokens;

class User extends Authenticatable
{
    use HasApiTokens;

    protected $fillable = ['account_id', 'name', 'email', 'password', 'role', 'phone', 'is_active', 'last_login_at'];

    protected $hidden = ['password', 'remember_token'];

    protected function casts(): array
    {
        return ['password' => 'hashed', 'is_active' => 'boolean', 'last_login_at' => 'datetime'];
    }

    public function account(): BelongsTo
    {
        return $this->belongsTo(Account::class);
    }

    public function canManage(): bool
    {
        return in_array($this->role, ['superadmin', 'owner', 'manager'], true);
    }

    public function isSuper(): bool
    {
        return $this->role === 'superadmin';
    }

    /** Digits only, so +1 (555) 010-2030 and 15550102030 match. */
    public static function digits(?string $phone): string
    {
        return preg_replace('/\D+/', '', (string) $phone);
    }

    public function setPhoneAttribute(?string $value): void
    {
        $this->attributes['phone'] = $value ? self::digits($value) : null;
    }
}
