<?php

namespace App\Services;

use App\Models\ActivityLog;
use App\Models\User;

class ActivityLogger
{
    /** $user = null records a client portal action. */
    public function log(int $accountId, ?User $user, string $action): void
    {
        ActivityLog::create(['account_id' => $accountId, 'user_id' => $user?->id, 'action' => $action, 'created_at' => now()]);
    }
}
