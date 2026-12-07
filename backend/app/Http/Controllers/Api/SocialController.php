<?php

namespace App\Http\Controllers\Api;

use App\Exceptions\ApiException;
use App\Models\Post;
use App\Models\SocialConnection;
use App\Services\Social\SocialManager;
use Illuminate\Http\Request;

class SocialController extends ApiController
{
    public function index(Request $r, int $ws, SocialManager $social)
    {
        $w = $this->workspace($r, $ws);
        $conns = $w->connections()->get()->keyBy('network');

        return [
            'driver' => config('relay.social_driver'),
            'networks' => collect($social->networks())->map(fn ($n) => ['network' => $n, 'limit' => config("relay.networks.$n"), 'connection' => $conns->get($n)?->toApi()])->values(),
        ];
    }

    /** Step 1: where to send the browser so the client can approve access. */
    public function connect(Request $r, int $ws, string $network, SocialManager $social)
    {
        $w = $this->workspace($r, $ws);
        $social->assertNetwork($network);
        $state = $social->makeState($w, $network, $r->user()->id);

        return ['url' => $social->provider()->authUrl($w, $network, $state)];
    }

    /** Step 2: the browser comes back with a code. Exchange it and store the connection. */
    public function exchange(Request $r, SocialManager $social)
    {
        $d = $r->validate(['state' => 'required|string', 'code' => 'required|string']);
        $s = $social->readState($d['state']);
        if ($s['u'] !== $r->user()->id) {
            throw new ApiException('This connection was started by someone else.', 403);
        }
        $w = $this->workspace($r, (int) $s['ws']);
        $attrs = $social->provider()->connect($w, $s['n'], $d['code'], $d['state']);
        $c = SocialConnection::updateOrCreate(['workspace_id' => $w->id, 'network' => $s['n']], $attrs + ['connected_by' => $r->user()->id]);
        if ($r->user()->account_id) {
            $this->activity->log($r->user()->account_id, $r->user(), "Connected {$s['n']} for {$w->name}");
        }

        return ['connection' => $c->toApi(), 'workspaceId' => $w->id];
    }

    public function disconnect(Request $r, int $ws, string $network)
    {
        $w = $this->workspace($r, $ws);
        $w->connections()->where('network', $network)->firstOrFail()->delete();
        $this->activity->log($w->account_id, $r->user(), "Disconnected {$network} from {$w->name}");

        return ['ok' => true];
    }

    /** Profile and posts as they look on the network: Relay's posts plus what the network already shows. */
    public function feed(Request $r, int $ws, string $network, SocialManager $social)
    {
        $w = $this->workspace($r, $ws);
        $social->assertNetwork($network);
        $c = $w->connections()->where('network', $network)->first() ?? throw new ApiException("{$network} is not connected for {$w->name} yet.", 404);
        if ($c->status === 'disabled') {
            throw new ApiException("{$network} is switched off for this client. Contact support.", 403);
        }

        $ours = Post::where('workspace_id', $w->id)->with('author', 'deliveries')->get()->filter(fn ($p) => in_array($network, $p->networks, true))->map(fn ($p) => $p->toApi() + ['external' => false]);
        $external = collect($social->provider()->feed($c))->map(fn ($p) => $p + ['status' => 'published', 'networks' => [$network], 'by' => null, 'metrics' => ['reach' => $p['likes'] * 14, 'likes' => $p['likes']], 'note' => null, 'errors' => (object) []]);

        return ['connection' => $c->toApi() + ['bio' => $c->meta['bio'] ?? ''], 'posts' => $ours->concat($external)->sortByDesc(fn ($p) => $p['at'] ?? PHP_INT_MAX)->values()];
    }
}
