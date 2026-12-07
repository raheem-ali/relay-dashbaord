<?php

namespace App\Services\Social;

use App\Models\Post;
use App\Models\SocialConnection;
use App\Models\Workspace;
use Illuminate\Support\Str;

/** Simulates the whole OAuth, publishing and feed cycle so the product works before real keys exist. */
class DummyProvider implements SocialProvider
{
    private const DOMAINS = ['X' => 'x.com', 'LinkedIn' => 'linkedin.com', 'Instagram' => 'instagram.com', 'Facebook' => 'facebook.com', 'TikTok' => 'tiktok.com'];

    public function authUrl(Workspace $ws, string $network, string $state): string
    {
        // Same shape as a real provider redirect: it sends the browser back with a code and the state.
        return config('relay.frontend_url').'/social/callback?'.http_build_query(['network' => $network, 'code' => 'dummy-'.Str::random(10), 'state' => $state]);
    }

    public function connect(Workspace $ws, string $network, string $code, string $state): array
    {
        $slug = Str::slug($ws->name, '');

        return [
            'external_id' => 'dummy-'.Str::random(10),
            'handle' => $network === 'LinkedIn' ? "company/{$slug}" : "@{$slug}",
            'display_name' => $ws->name,
            'followers' => (crc32($slug.$network) % 9000) + 800,
            'access_token' => 'dummy-access-token',
            'refresh_token' => null,
            'expires_at' => now()->addDays(60),
            'status' => 'connected',
            'meta' => ['bio' => ($ws->brand['offer'] ?? '') ?: 'Official page managed with Relay.', 'driver' => 'dummy'],
        ];
    }

    public function publish(Post $post, SocialConnection $c): array
    {
        $id = 'dummy-'.Str::random(12);

        return ['external_id' => $id, 'url' => 'https://'.(self::DOMAINS[$c->network] ?? 'example.com').'/'.ltrim($c->handle, '@').'/posts/'.$id];
    }

    public function feed(SocialConnection $c): array
    {
        $offer = $c->workspace->brand['offer'] ?? 'something new';
        $texts = ["New this week: {$offer}.", 'Thank you for all the love on our last post!', 'Behind the scenes with the team.', 'Question of the day: what should we make next?', "Weekend plans sorted. {$offer}.", 'A little reminder that we are here when you need us.'];
        // Pictures that fit the client (a florist gets flowers, a cafe gets coffee).
        $n = strtolower($c->workspace->name);
        $art = preg_match('/coffee|cafe|fika|bakery|tea/', $n) ? 'coffee' : (preg_match('/plant|leaf|garden|green/', $n) ? 'plant' : 'flower');
        $seed = crc32($c->handle.$c->network);

        return collect($texts)->map(fn ($t, $i) => [
            'id' => "ext-{$i}", 'text' => $t, 'media' => $c->network === 'X' ? [] : ['art:'.$art],
            'likes' => ($seed % 90) + 20 + $i * 13, 'comments' => ($seed % 9) + $i * 2, 'shares' => ($seed % 5) + $i,
            'at' => now()->subDays($i * 2 + 1)->getTimestamp() * 1000, 'external' => true,
        ])->all();
    }
}
