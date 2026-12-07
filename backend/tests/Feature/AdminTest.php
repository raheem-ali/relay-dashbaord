<?php

namespace Tests\Feature;

use App\Models\Post;
use App\Models\User;

class AdminTest extends RelayTestCase
{
    private function admin(): User
    {
        return User::create(['name' => 'Root', 'email' => 'root@t.test', 'password' => 'password', 'role' => 'superadmin']);
    }

    public function test_only_the_super_admin_can_use_the_admin_api(): void
    {
        [, $owner] = $this->team();
        $this->as($owner)->getJson('/api/admin/overview')->assertStatus(403);
        $this->app['auth']->forgetGuards();
        $this->flushHeaders()->getJson('/api/admin/overview')->assertStatus(401);
        $this->as($this->admin())->getJson('/api/admin/overview')->assertOk()->assertJsonPath('accounts.total', 1)->assertJsonStructure(['posts', 'recent', 'whatsapp24h']);
    }

    public function test_super_admin_sees_everything(): void
    {
        [$a, , , , $ws] = $this->team();
        $admin = $this->admin();
        $this->as($admin)->getJson('/api/me')->assertOk()->assertJsonPath('role', 'superadmin')->assertJsonPath('account', null);
        $this->as($admin)->getJson('/api/admin/accounts')->assertOk()->assertJsonPath('0.name', 'Agency')->assertJsonPath('0.users', 3);
        $d = $this->as($admin)->getJson("/api/admin/accounts/{$a->id}")->assertOk();
        $this->assertCount(3, $d->json('users'));
        $this->assertCount(5, $d->json('workspaces.0.connectionList'));
        $this->as($admin)->getJson('/api/admin/users')->assertOk()->assertJsonCount(3);
        $this->as($admin)->getJson('/api/admin/workspaces')->assertOk()->assertJsonPath('0.account', 'Agency');
        // and can open any client's data directly
        $this->as($admin)->getJson("/api/ws/{$ws->id}/posts")->assertOk();
        $this->as($admin)->getJson("/api/ws/{$ws->id}/board")->assertOk();
        $this->as($admin)->getJson("/api/ws/{$ws->id}/social/X/feed")->assertOk();
    }

    public function test_suspending_an_account_locks_everyone_out_until_it_is_reopened(): void
    {
        [$a, $owner, $manager] = $this->team();
        $admin = $this->admin();
        $this->as($owner)->getJson('/api/me')->assertOk();
        $this->as($admin)->postJson("/api/admin/accounts/{$a->id}/status", ['status' => 'suspended', 'reason' => 'Unpaid invoice'])->assertOk();
        $this->as($owner)->getJson('/api/me')->assertStatus(403)->assertJsonPath('error', 'This account is suspended: Unpaid invoice Contact support.');
        $this->postJson('/api/login', ['email' => 'm@t.test', 'password' => 'password'])->assertStatus(403);
        $this->as($admin)->postJson("/api/admin/accounts/{$a->id}/status", ['status' => 'active'])->assertOk();
        $this->as($owner)->getJson('/api/me')->assertOk();
        $this->postJson('/api/login', ['email' => 'm@t.test', 'password' => 'password'])->assertOk();
    }

    public function test_switching_off_a_person_a_client_and_a_connection(): void
    {
        [$a, $owner, $manager, $editor, $ws] = $this->team();
        $admin = $this->admin();

        $this->as($admin)->postJson("/api/admin/users/{$editor->id}/active", ['active' => false])->assertOk();
        $this->as($editor)->getJson('/api/me')->assertStatus(403);
        $this->postJson('/api/login', ['email' => 'e@t.test', 'password' => 'password'])->assertStatus(403);
        $this->as($admin)->postJson("/api/admin/users/{$admin->id}/active", ['active' => false])->assertStatus(400);

        $this->as($admin)->postJson("/api/admin/workspaces/{$ws->id}/active", ['active' => false])->assertOk();
        $this->as($owner)->getJson("/api/ws/{$ws->id}/posts")->assertStatus(403);
        $this->as($admin)->getJson("/api/ws/{$ws->id}/posts")->assertOk();
        $this->as($admin)->postJson("/api/admin/workspaces/{$ws->id}/active", ['active' => true])->assertOk();
        $this->as($owner)->getJson("/api/ws/{$ws->id}/posts")->assertOk();

        $c = $ws->connections()->where('network', 'X')->first();
        $this->as($admin)->postJson("/api/admin/connections/{$c->id}/status", ['status' => 'disabled'])->assertOk();
        $this->as($owner)->getJson("/api/ws/{$ws->id}/social/X/feed")->assertStatus(403);
        $p = Post::create(['workspace_id' => $ws->id, 'text' => 'Blocked', 'networks' => ['X'], 'scheduled_at' => now()->subMinute(), 'status' => 'scheduled']);
        $this->artisan('relay:publish-due')->assertSuccessful();
        $this->assertSame('failed', $p->fresh()->status);
        $this->assertSame('X is switched off', $p->deliveries()->first()->error);
    }

    public function test_impersonation_shows_exactly_what_the_user_sees(): void
    {
        [, , $manager] = $this->team();
        $admin = $this->admin();
        $token = $this->as($admin)->postJson("/api/admin/users/{$manager->id}/impersonate")->assertOk()->json('token');
        $this->app['auth']->forgetGuards();
        $me = $this->withToken($token)->getJson('/api/me')->assertOk();
        $this->assertSame('manager', $me->json('role'));
        $this->assertTrue($me->json('impersonating'));
        $this->assertSame('Mo Manager', $me->json('user.name'));
        $this->app['auth']->forgetGuards();
        $this->withToken($token)->getJson('/api/admin/overview')->assertStatus(403);
    }

    public function test_super_admin_can_set_a_plan_and_ordinary_users_cannot(): void
    {
        [$a, $owner] = $this->team('starter');
        $this->as($this->admin())->postJson("/api/admin/accounts/{$a->id}/plan", ['plan' => 'scale'])->assertOk();
        $this->assertSame('scale', $a->fresh()->plan);
        $this->as($owner)->postJson("/api/admin/accounts/{$a->id}/plan", ['plan' => 'solo'])->assertStatus(403);
    }

    public function test_super_admin_command_creates_and_resets(): void
    {
        $this->artisan('relay:super-admin', ['--email' => 'boss@t.test', '--password' => 'secret-pass-1', '--name' => 'Boss'])->assertSuccessful();
        $this->postJson('/api/login', ['email' => 'boss@t.test', 'password' => 'secret-pass-1'])->assertOk();
        $this->artisan('relay:super-admin', ['--email' => 'boss@t.test', '--password' => 'another-pass-2'])->assertSuccessful();
        $this->postJson('/api/login', ['email' => 'boss@t.test', 'password' => 'secret-pass-1'])->assertStatus(401);
        $this->assertSame(1, User::where('email', 'boss@t.test')->count());
    }
}
