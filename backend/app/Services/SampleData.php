<?php

namespace App\Services;

use App\Models\User;
use App\Models\Workspace;

/** A few example posts and messages so a new workspace does not start empty. */
class SampleData
{
    public static function fill(Workspace $ws, ?User $user = null): void
    {
        $ws->posts()->create(['user_id' => $user?->id, 'text' => 'Welcome to our new page. Follow along for news and offers.', 'networks' => ['Instagram', 'Facebook'], 'scheduled_at' => now()->addDay()->setTime(9, 0), 'status' => 'scheduled']);
        $ws->posts()->create(['user_id' => $user?->id, 'text' => 'Behind the scenes this week. Tell us what you want to see next.', 'networks' => ['LinkedIn'], 'scheduled_at' => now()->addDays(2)->setTime(11, 30), 'status' => 'pending']);
        $ws->messages()->create(['network' => 'Instagram', 'sender_name' => 'Amal', 'text' => 'Do you deliver on Sundays?', 'received_at' => now()->subHours(3)]);
        $ws->messages()->create(['network' => 'Facebook', 'sender_name' => 'Joe', 'text' => 'Is the current offer still on?', 'received_at' => now()->subHours(1)]);
    }
}
