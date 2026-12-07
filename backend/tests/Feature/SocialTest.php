<?php

namespace Tests\Feature;

use App\Models\Post;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;

class SocialTest extends RelayTestCase
{
    public function test_connect_flow_creates_a_connection_and_feed_shows_native_posts(): void
    {
        [, $owner, , $editor, $ws] = $this->team('starter', false);
        $this->as($owner)->getJson("/api/ws/{$ws->id}/social")->assertOk()->assertJsonPath('driver', 'dummy')->assertJsonCount(5, 'networks');

        $url = $this->as($owner)->postJson("/api/ws/{$ws->id}/social/Instagram/connect")->assertOk()->json('url');
        parse_str(parse_url($url, PHP_URL_QUERY), $q);
        $this->assertSame('Instagram', $q['network']);
        $this->as($editor)->postJson("/api/ws/{$ws->id}/social/Instagram/connect")->assertStatus(403);

        $this->as($owner)->postJson('/api/oauth/exchange', ['state' => $q['state'], 'code' => $q['code']])->assertOk()->assertJsonPath('connection.network', 'Instagram')->assertJsonPath('connection.status', 'connected');
        $this->as($owner)->postJson('/api/oauth/exchange', ['state' => 'garbage', 'code' => 'x'])->assertStatus(400);
        // someone else cannot finish a connection they did not start
        $this->as($editor)->postJson('/api/oauth/exchange', ['state' => $q['state'], 'code' => $q['code']])->assertStatus(403);

        $feed = $this->as($editor)->getJson("/api/ws/{$ws->id}/social/Instagram/feed")->assertOk();
        $this->assertSame('@bloom', $feed->json('connection.handle'));
        $this->assertCount(6, $feed->json('posts'));
        $this->as($editor)->getJson("/api/ws/{$ws->id}/social/X/feed")->assertStatus(404);

        $this->as($owner)->deleteJson("/api/ws/{$ws->id}/social/Instagram")->assertOk();
        $this->as($owner)->getJson("/api/ws/{$ws->id}/social/Instagram/feed")->assertStatus(404);
    }

    public function test_tokens_are_stored_encrypted_and_never_returned(): void
    {
        [, $owner, , , $ws] = $this->team();
        $c = $ws->connections()->first();
        $raw = \DB::table('social_connections')->where('id', $c->id)->value('access_token');
        $this->assertNotSame('dummy-access-token', $raw);
        $this->assertStringNotContainsString('access_token', json_encode($this->as($owner)->getJson("/api/ws/{$ws->id}/social")->json()));
    }

    public function test_media_upload_accepts_images_only(): void
    {
        Storage::fake('public');
        [, $owner, , , $ws] = $this->team();
        $r = $this->as($owner)->post("/api/ws/{$ws->id}/media", ['file' => UploadedFile::fake()->image('pic.jpg', 400, 400)], ['Accept' => 'application/json'])->assertCreated();
        $this->assertStringContainsString("/storage/ws-{$ws->id}/", $r->json('url'));
        $this->as($owner)->post("/api/ws/{$ws->id}/media", ['file' => UploadedFile::fake()->create('virus.exe', 10)], ['Accept' => 'application/json'])->assertStatus(400);
    }

    public function test_publish_command_delivers_to_every_connected_network_and_reports_failures(): void
    {
        [, $owner, , , $ws] = $this->team();
        $ok = Post::create(['workspace_id' => $ws->id, 'user_id' => $owner->id, 'text' => 'Go', 'networks' => ['X', 'LinkedIn'], 'scheduled_at' => now()->subMinute(), 'status' => 'scheduled']);
        $ws->connections()->where('network', 'Facebook')->delete();
        $bad = Post::create(['workspace_id' => $ws->id, 'user_id' => $owner->id, 'text' => 'Go', 'networks' => ['X', 'Facebook'], 'scheduled_at' => now()->subMinute(), 'status' => 'scheduled']);
        $future = Post::create(['workspace_id' => $ws->id, 'user_id' => $owner->id, 'text' => 'Later', 'networks' => ['X'], 'scheduled_at' => now()->addDay(), 'status' => 'scheduled']);

        $this->artisan('relay:publish-due')->assertSuccessful();
        $this->assertSame('published', $ok->fresh()->status);
        $this->assertSame(2, $ok->deliveries()->where('status', 'published')->count());
        $this->assertNotNull($ok->fresh()->metrics);
        $this->assertSame('failed', $bad->fresh()->status);
        $this->assertSame('Facebook is not connected', $bad->deliveries()->where('network', 'Facebook')->value('error'));
        $this->assertSame('scheduled', $future->fresh()->status);

        $ws->connections()->create((new \App\Services\Social\DummyProvider())->connect($ws, 'Facebook', 'x', 'x') + ['network' => 'Facebook']);
        $this->as($owner)->postJson("/api/posts/{$bad->id}/retry")->assertOk();
        $this->artisan('relay:publish-due')->assertSuccessful();
        $this->assertSame('published', $bad->fresh()->status);
    }
}
