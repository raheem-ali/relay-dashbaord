<?php

namespace Tests\Feature;

use App\Models\Account;
use App\Models\Usage;

class RelayApiTest extends RelayTestCase
{
    public function test_register_login_and_me(): void
    {
        $this->postJson('/api/register', ['email' => 'A@B.test', 'password' => 'password1', 'name' => 'Ann', 'type' => 'solo'])->assertCreated()->assertJsonStructure(['token']);
        $this->postJson('/api/register', ['email' => 'a@b.test', 'password' => 'password1', 'name' => 'Ann'])->assertStatus(409);
        $token = $this->postJson('/api/login', ['email' => 'a@b.test', 'password' => 'password1'])->json('token');
        $this->withToken($token)->getJson('/api/me')->assertOk()->assertJsonPath('role', 'owner')->assertJsonPath('plan.key', 'solo')->assertJsonCount(1, 'workspaces');
        $this->postJson('/api/login', ['email' => 'a@b.test', 'password' => 'wrong-pass'])->assertStatus(401);
    }

    public function test_profile_phone_is_normalised_and_unique(): void
    {
        [, $owner, $manager] = $this->team();
        $this->as($owner)->putJson('/api/me/profile', ['name' => 'Olivia', 'phone' => '+1 (555) 010-9999'])->assertOk();
        $this->assertSame('15550109999', $owner->fresh()->phone);
        $this->as($manager)->putJson('/api/me/profile', ['name' => 'Mo', 'phone' => '15550109999'])->assertStatus(409);
        $this->as($manager)->putJson('/api/me/profile', ['name' => 'Mo', 'phone' => '12'])->assertStatus(400);
    }

    public function test_editor_post_goes_pending_and_brand_rules_are_enforced(): void
    {
        [, $owner, , $editor, $ws] = $this->team();
        $at = $this->at();
        $this->as($editor)->postJson("/api/ws/{$ws->id}/posts", ['text' => 'A cheap offer', 'networks' => ['X'], 'at' => $at])->assertStatus(400);
        $this->as($editor)->postJson("/api/ws/{$ws->id}/posts", ['text' => 'x', 'networks' => ['Myspace'], 'at' => $at])->assertStatus(400);
        $this->as($editor)->postJson("/api/ws/{$ws->id}/posts", ['text' => str_repeat('a', 281), 'networks' => ['X'], 'at' => $at])->assertStatus(400);
        $this->as($editor)->postJson("/api/ws/{$ws->id}/posts", ['text' => 'Hello', 'networks' => ['X'], 'at' => $at])->assertCreated()->assertJsonPath('status', 'pending');
        $this->as($owner)->postJson("/api/ws/{$ws->id}/posts", ['text' => 'Hello again', 'networks' => ['X'], 'at' => $at])->assertCreated()->assertJsonPath('status', 'scheduled');
    }

    public function test_networks_must_be_connected_and_instagram_needs_an_image(): void
    {
        [, $owner, , , $ws] = $this->team('starter', false);
        $this->as($owner)->postJson("/api/ws/{$ws->id}/posts", ['text' => 'Hi', 'networks' => ['X'], 'at' => $this->at()])->assertStatus(400)->assertJsonPath('error', 'Connect X for Bloom first (Social page).');
        $this->as($owner)->postJson("/api/ws/{$ws->id}/posts", ['text' => 'Draft only', 'networks' => ['X'], 'draft' => true])->assertCreated()->assertJsonPath('status', 'draft');
        $conn = (new \App\Services\Social\DummyProvider())->connect($ws, 'Instagram', 'x', 'x');
        $ws->connections()->create($conn + ['network' => 'Instagram']);
        $this->as($owner)->postJson("/api/ws/{$ws->id}/posts", ['text' => 'Hi', 'networks' => ['Instagram'], 'at' => $this->at()])->assertStatus(400)->assertJsonPath('error', 'Instagram posts need an image.');
        $this->as($owner)->postJson("/api/ws/{$ws->id}/posts", ['text' => 'Hi', 'networks' => ['Instagram'], 'media' => ['https://example.com/a.jpg'], 'at' => $this->at()])->assertCreated();
        $this->as($owner)->postJson("/api/ws/{$ws->id}/posts", ['text' => 'Hi', 'networks' => ['Instagram'], 'media' => ['javascript:alert(1)'], 'at' => $this->at()])->assertStatus(400);
    }

    public function test_posts_can_be_edited_and_rescheduled_but_not_after_publishing(): void
    {
        [, $owner, , $editor, $ws] = $this->team();
        $id = $this->as($owner)->postJson("/api/ws/{$ws->id}/posts", ['text' => 'First', 'networks' => ['X'], 'at' => $this->at()])->json('id');
        $new = $this->at('+3 days');
        $this->as($owner)->putJson("/api/posts/{$id}", ['text' => 'Second', 'networks' => ['X', 'LinkedIn'], 'at' => $new])->assertOk();
        $list = $this->as($owner)->getJson("/api/ws/{$ws->id}/posts")->json();
        $this->assertSame('Second', $list[0]['text']);
        $this->assertSame(floor($new / 1000), floor($list[0]['at'] / 1000));
        $this->as($editor)->putJson("/api/posts/{$id}", ['text' => 'Hijack', 'networks' => ['X'], 'at' => $new])->assertStatus(403);
        \App\Models\Post::find($id)->update(['status' => 'published']);
        $this->as($owner)->putJson("/api/posts/{$id}", ['text' => 'Late', 'networks' => ['X'], 'at' => $new])->assertStatus(409);
    }

    public function test_only_managers_decide_and_roles_are_enforced(): void
    {
        [, $owner, , $editor, $ws] = $this->team();
        $id = $this->as($editor)->postJson("/api/ws/{$ws->id}/posts", ['text' => 'Hello', 'networks' => ['X'], 'at' => $this->at()])->json('id');
        $this->as($editor)->postJson("/api/posts/{$id}/decide", ['approve' => true])->assertStatus(403);
        $this->as($editor)->getJson('/api/audit')->assertStatus(403);
        $this->as($editor)->postJson('/api/team', ['name' => 'N', 'email' => 'n@t.test', 'role' => 'editor'])->assertStatus(403);
        $this->as($owner)->postJson("/api/posts/{$id}/decide", ['approve' => true])->assertOk();
        $this->as($owner)->postJson("/api/posts/{$id}/decide", ['approve' => true])->assertStatus(409);
    }

    public function test_plan_limits(): void
    {
        [$a, $owner, $manager, $editor, $ws] = $this->team('solo');
        $this->as($owner)->postJson('/api/workspaces', ['name' => 'Second'])->assertStatus(402);
        $this->as($owner)->postJson('/api/team', ['name' => 'N', 'email' => 'n@t.test', 'role' => 'editor'])->assertStatus(402);
        $a->update(['plan' => 'growth']);
        $this->as($owner)->postJson('/api/team', ['name' => 'N', 'email' => 'n@t.test', 'role' => 'editor'])->assertCreated()->assertJsonStructure(['tempPassword']);
        $this->as($owner)->postJson('/api/account/plan', ['plan' => 'solo'])->assertStatus(400);
    }

    public function test_ai_costs_a_credit_and_runs_out(): void
    {
        [$a, $owner, , , $ws] = $this->team('solo');
        $this->as($owner)->postJson('/api/ai/caption', ['ws' => $ws->id, 'idea' => 'Spring bouquets', 'network' => 'X'])->assertOk()->assertJsonPath('aiUsed', 1);
        Usage::where('account_id', $a->id)->update(['ai_used' => 100]);
        $this->as($owner)->postJson('/api/ai/plan', ['ws' => $ws->id])->assertStatus(402);
    }

    public function test_client_portal_and_account_isolation(): void
    {
        [, , , $editor, $ws] = $this->team();
        $id = $this->as($editor)->postJson("/api/ws/{$ws->id}/posts", ['text' => 'Hello', 'networks' => ['X'], 'at' => $this->at()])->json('id');
        $this->getJson("/api/portal/{$ws->portal_token}")->assertOk()->assertJsonCount(1, 'posts');
        $this->postJson("/api/portal/{$ws->portal_token}/{$id}", ['approve' => false, 'note' => 'Change the time'])->assertOk();
        $this->getJson("/api/portal/{$ws->portal_token}")->assertJsonCount(0, 'posts');
        $this->getJson('/api/portal/not-a-real-token')->assertStatus(404);

        $other = Account::create(['name' => 'Other', 'type' => 'solo', 'plan' => 'solo']);
        $stranger = $other->users()->create(['name' => 'S', 'email' => 's@t.test', 'password' => 'password', 'role' => 'owner']);
        $this->as($stranger)->getJson("/api/ws/{$ws->id}/posts")->assertStatus(404);
        $this->as($stranger)->getJson("/api/ws/{$ws->id}/board")->assertStatus(404);
    }
}
