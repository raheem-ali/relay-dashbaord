<?php

namespace App\Http\Controllers\Api;

use App\Exceptions\ApiException;
use Illuminate\Http\Request;
use Illuminate\Support\Arr;

class InboxController extends ApiController
{
    public function index(Request $r, int $ws)
    {
        return $this->workspace($r, $ws)->messages()->orderByDesc('received_at')->orderByDesc('id')->get()->map->toApi();
    }

    /** Adds a random sample message. Switch off with RELAY_ALLOW_SIMULATE=false in production. */
    public function simulate(Request $r, int $ws)
    {
        if (! config('relay.allow_simulate')) {
            throw new ApiException('Not available', 404);
        }
        $w = $this->workspace($r, $ws);
        $names = ['Amal', 'Joe', 'Sam', 'Priya', 'Leo', 'Mina'];
        $texts = ['Do you deliver on Sundays?', 'How much is the current offer?', 'My order arrived late, what can you do?', 'Love this! Where can I buy it?', 'Can I change my booking to Friday?'];
        $w->messages()->create(['network' => Arr::random(array_keys(config('relay.networks'))), 'sender_name' => Arr::random($names), 'text' => Arr::random($texts), 'received_at' => now()]);

        return ['ok' => true];
    }

    public function reply(Request $r, int $id)
    {
        $d = $r->validate(['text' => 'required|string|max:2000']);
        $m = $this->message($r, $id);
        $m->update(['reply' => trim($d['text'])]);
        $this->activity->log($r->user()->account_id, $r->user(), "Replied to {$m->sender_name} for {$m->workspace->name}");

        return ['ok' => true];
    }
}
