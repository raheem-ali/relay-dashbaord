<?php

namespace Tests\Feature;

use App\Models\Account;
use App\Models\User;
use App\Models\Workspace;
use App\Services\Social\DummyProvider;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Str;
use Tests\TestCase;

abstract class RelayTestCase extends TestCase
{
    use RefreshDatabase;

    /** @return array{0:Account,1:User,2:User,3:User,4:Workspace} account, owner, manager, editor, workspace (all networks connected) */
    protected function team(string $plan = 'starter', bool $connect = true): array
    {
        $a = Account::create(['name' => 'Agency', 'type' => 'agency', 'plan' => $plan]);
        $owner = $a->users()->create(['name' => 'Olivia Owner', 'email' => 'o@t.test', 'password' => 'password', 'role' => 'owner', 'phone' => '15550000001']);
        $manager = $a->users()->create(['name' => 'Mo Manager', 'email' => 'm@t.test', 'password' => 'password', 'role' => 'manager', 'phone' => '15550000002']);
        $editor = $a->users()->create(['name' => 'Eli Editor', 'email' => 'e@t.test', 'password' => 'password', 'role' => 'editor', 'phone' => '15550000003']);
        $ws = $a->workspaces()->create(['name' => 'Bloom', 'brand' => ['banned' => ['cheap'], 'offer' => 'Free delivery'], 'portal_token' => Str::random(24), 'need_approval' => true, 'whatsapp_group_id' => '120363111@g.us']);
        if ($connect) {
            foreach (array_keys(config('relay.networks')) as $n) {
                $ws->connections()->create((new DummyProvider())->connect($ws, $n, 'x', 'x') + ['network' => $n]);
            }
        }

        return [$a, $owner, $manager, $editor, $ws];
    }

    protected function as(User $u)
    {
        // The auth guard caches the user between requests in one test, so reset it when switching people.
        $this->app['auth']->forgetGuards();

        return $this->withToken($u->createToken('t')->plainTextToken);
    }

    protected function at(string $modifier = '+1 day'): int
    {
        return now()->modify($modifier)->getTimestampMs();
    }
}
