<?php

namespace App\Http\Controllers\Api;

use App\Exceptions\ApiException;
use App\Models\Post;
use App\Services\UsageService;
use Illuminate\Http\Request;

class MeController extends ApiController
{
    public function show(Request $r, UsageService $usage)
    {
        $u = $r->user();
        $a = $u->account;
        $plans = collect(config('relay.plans'))->map(fn ($p, $k) => ['key' => $k] + $p)->values();
        $base = [
            'user' => ['id' => $u->id, 'name' => $u->name, 'email' => $u->email, 'phone' => $u->phone],
            'role' => $u->role,
            'impersonating' => str_starts_with((string) $u->currentAccessToken()?->name, 'impersonation:'),
            'plans' => $plans,
        ];
        if (! $a) { // the platform super admin has no account
            return $base + ['account' => null, 'plan' => null, 'aiUsed' => 0, 'usage' => null, 'workspaces' => []];
        }
        $queue = Post::whereIn('status', ['scheduled', 'pending'])->whereHas('workspace', fn ($q) => $q->where('account_id', $a->id))->count();

        return $base + [
            'account' => ['id' => $a->id, 'name' => $a->name, 'type' => $a->type],
            'plan' => $a->planInfo(),
            'aiUsed' => $usage->aiUsed($a),
            'usage' => ['workspaces' => $a->workspaces()->count(), 'seats' => $a->users()->count(), 'queue' => $queue, 'queueLimit' => config('relay.queue_limit')],
            'workspaces' => $a->workspaces()->with('connections')->orderBy('id')->get()->map->toApi(),
        ];
    }

    public function profile(Request $r)
    {
        $d = $r->validate(['name' => 'required|string|max:120', 'phone' => 'nullable|string|max:32']);
        $digits = \App\Models\User::digits($d['phone'] ?? '');
        if ($digits !== '' && (strlen($digits) < 8 || strlen($digits) > 15)) {
            throw new ApiException('Enter the WhatsApp number with country code, for example +1 555 010 2030.');
        }
        if ($digits !== '' && \App\Models\User::where('phone', $digits)->where('id', '!=', $r->user()->id)->exists()) {
            throw new ApiException('Another person already uses this number.', 409);
        }
        $r->user()->update(['name' => $d['name'], 'phone' => $digits ?: null]);

        return ['ok' => true];
    }

    public function plan(Request $r)
    {
        $d = $r->validate(['plan' => 'required|string']);
        if (! isset(config('relay.plans')[$d['plan']])) {
            throw new ApiException('Unknown plan');
        }
        $a = $r->user()->account ?? throw new ApiException('No account');
        $new = config("relay.plans.{$d['plan']}");
        if ($a->workspaces()->count() > $new['ws'] || $a->users()->count() > $new['seats']) {
            throw new ApiException('Remove extra workspaces or members before downgrading.');
        }
        $a->update(['plan' => $d['plan']]);
        $this->activity->log($a->id, $r->user(), "Changed plan to {$new['name']}");

        return ['ok' => true, 'note' => 'Plan changed. Billing is not connected yet, so nothing was charged.'];
    }
}
