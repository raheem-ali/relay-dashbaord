<?php

namespace App\Console\Commands;

use App\Models\Post;
use App\Models\PostDelivery;
use App\Services\Social\SocialManager;
use Illuminate\Console\Command;

class PublishDuePosts extends Command
{
    protected $signature = 'relay:publish-due';

    protected $description = 'Publish scheduled posts whose time has passed, to every connected network';

    public function handle(SocialManager $social): int
    {
        $provider = $social->provider();
        $done = 0; $failed = 0;
        Post::where('status', 'scheduled')->where('scheduled_at', '<=', now())->with('workspace.connections')->each(function (Post $p) use ($provider, &$done, &$failed) {
            $ok = true;
            foreach ($p->networks as $network) {
                $d = PostDelivery::firstOrNew(['post_id' => $p->id, 'network' => $network]);
                if ($d->status === 'published') {
                    continue;
                }
                $c = $p->workspace->connections->firstWhere('network', $network);
                try {
                    if (! $p->workspace->is_active || ! $c || $c->status !== 'connected') {
                        throw new \RuntimeException($c?->status === 'disabled' ? "{$network} is switched off" : "{$network} is not connected");
                    }
                    $r = $provider->publish($p, $c);
                    $d->fill(['status' => 'published', 'external_id' => $r['external_id'], 'url' => $r['url'] ?? null, 'error' => null, 'published_at' => now()])->save();
                } catch (\Throwable $e) {
                    $ok = false;
                    $d->fill(['status' => 'failed', 'error' => mb_substr($e->getMessage(), 0, 250)])->save();
                }
            }
            $metrics = ($ok && config('relay.social_driver') === 'dummy') ? ['reach' => random_int(300, 6000), 'likes' => random_int(12, 480)] : $p->metrics;
            $p->update(['status' => $ok ? 'published' : 'failed', 'metrics' => $metrics]);
            $ok ? $done++ : $failed++;
        });
        $this->info("Published {$done} post(s), {$failed} failed.");

        return self::SUCCESS;
    }
}
