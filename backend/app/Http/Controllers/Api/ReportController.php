<?php

namespace App\Http\Controllers\Api;

use Illuminate\Http\Request;

class ReportController extends ApiController
{
    public function show(Request $r, int $ws)
    {
        $w = $this->workspace($r, $ws);
        $posts = $w->posts()->get();
        $published = $posts->where('status', 'published');
        $messages = $w->messages()->get();

        // Last seven days, oldest first, for the dashboard chart.
        $days = collect(range(6, 0))->map(function ($ago) use ($published) {
            $day = now()->subDays($ago)->startOfDay();
            $set = $published->filter(fn ($p) => $p->scheduled_at && $p->scheduled_at->isSameDay($day));

            return ['date' => $day->toDateString(), 'published' => $set->count(), 'reach' => (int) $set->sum(fn ($p) => $p->metrics['reach'] ?? 0)];
        })->values();

        return [
            'published' => $published->count(),
            'scheduled' => $posts->where('status', 'scheduled')->count(),
            'pending' => $posts->where('status', 'pending')->count(),
            'reach' => (int) $published->sum(fn ($p) => $p->metrics['reach'] ?? 0),
            'likes' => (int) $published->sum(fn ($p) => $p->metrics['likes'] ?? 0),
            'messages' => $messages->count(),
            'replied' => $messages->filter(fn ($m) => filled($m->reply))->count(),
            'days' => $days,
        ];
    }
}
