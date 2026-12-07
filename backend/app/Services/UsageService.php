<?php

namespace App\Services;

use App\Exceptions\ApiException;
use App\Models\Account;
use App\Models\Usage;
use Illuminate\Support\Facades\DB;

class UsageService
{
    public static function month(): string
    {
        return now()->utc()->format('Y-m');
    }

    public function aiUsed(Account $account): int
    {
        return (int) Usage::where('account_id', $account->id)->where('month', self::month())->value('ai_used');
    }

    /** One credit per AI action, taken before the answer is produced. */
    public function consumeAi(Account $account): int
    {
        return DB::transaction(function () use ($account) {
            $row = Usage::where('account_id', $account->id)->where('month', self::month())->lockForUpdate()->first()
                ?? Usage::create(['account_id' => $account->id, 'month' => self::month(), 'ai_used' => 0]);

            if ($row->ai_used >= $account->planInfo()['ai']) {
                throw ApiException::limit('AI credits used up for this month. Upgrade your plan.');
            }
            $row->increment('ai_used');

            return $row->ai_used;
        });
    }
}
