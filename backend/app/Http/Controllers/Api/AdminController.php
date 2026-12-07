<?php

namespace App\Http\Controllers\Api;

use App\Exceptions\ApiException;
use App\Models\Account;
use App\Models\ActivityLog;
use App\Models\Post;
use App\Models\SocialConnection;
use App\Models\Task;
use App\Models\User;
use App\Models\WhatsappMessage;
use App\Models\Workspace;
use Illuminate\Http\Request;

/** The platform super admin: see everything, switch accounts, people, clients and connections on or off. */
class AdminController extends ApiController
{
    public function overview()
    {
        return [
            'accounts' => ['total' => Account::count(), 'active' => Account::where('status', 'active')->count(), 'suspended' => Account::where('status', 'suspended')->count()],
            'users' => User::whereNotNull('account_id')->count(), 'workspaces' => Workspace::count(),
            'connections' => SocialConnection::count(), 'tasksOpen' => Task::whereNull('completed_at')->count(),
            'posts' => Post::selectRaw('status, count(*) as n')->groupBy('status')->pluck('n', 'status'),
            'whatsapp24h' => WhatsappMessage::where('created_at', '>=', now()->subDay())->count(),
            'plans' => Account::selectRaw('plan, count(*) as n')->groupBy('plan')->pluck('n', 'plan'),
            'recent' => $this->recent(12),
        ];
    }

    private function recent(int $n)
    {
        return ActivityLog::with('user')->latest('id')->limit($n)->get()->map(fn ($l) => $l->toApi() + ['account' => Account::find($l->account_id)?->name]);
    }

    public function activity()
    {
        return $this->recent(150);
    }

    public function accounts()
    {
        return Account::withCount(['users', 'workspaces'])->orderByDesc('id')->get()->map(function ($a) {
            $owner = $a->users()->where('role', 'owner')->first();

            return ['id' => $a->id, 'name' => $a->name, 'type' => $a->type, 'plan' => $a->plan, 'status' => $a->status, 'users' => $a->users_count, 'workspaces' => $a->workspaces_count, 'owner' => $owner?->name, 'ownerEmail' => $owner?->email, 'createdAt' => $a->created_at->getTimestamp() * 1000];
        });
    }

    public function account(int $id)
    {
        $a = Account::findOrFail($id);

        return [
            'id' => $a->id, 'name' => $a->name, 'type' => $a->type, 'plan' => $a->plan, 'status' => $a->status, 'reason' => $a->suspended_reason,
            'plans' => collect(config('relay.plans'))->map(fn ($p, $k) => ['key' => $k] + $p)->values(),
            'users' => $a->users()->orderBy('id')->get(['id', 'name', 'email', 'role', 'phone', 'is_active', 'last_login_at'])->map(fn ($u) => ['id' => $u->id, 'name' => $u->name, 'email' => $u->email, 'role' => $u->role, 'phone' => $u->phone, 'active' => $u->is_active, 'lastLogin' => $u->last_login_at?->getTimestamp() * 1000]),
            'workspaces' => $a->workspaces()->with('connections')->orderBy('id')->get()->map(fn ($w) => $w->toApi() + [
                'connectionList' => $w->connections->map(fn ($c) => $c->toApi() + ['id' => $c->id])->values(),
                'posts' => $w->posts()->count(), 'tasksOpen' => $w->tasks()->whereNull('completed_at')->count(),
            ]),
            'activity' => $a->logs()->with('user')->latest('id')->limit(15)->get()->map->toApi(),
        ];
    }

    public function setAccountStatus(Request $r, int $id)
    {
        $d = $r->validate(['status' => 'required|in:active,suspended', 'reason' => 'nullable|string|max:300']);
        $a = Account::findOrFail($id);
        $a->update(['status' => $d['status'], 'suspended_reason' => $d['status'] === 'suspended' ? ($d['reason'] ?? null) : null]);
        $this->activity->log($a->id, $r->user(), $d['status'] === 'suspended' ? 'Suspended the account' : 'Re-activated the account');

        return ['ok' => true];
    }

    public function setAccountPlan(Request $r, int $id)
    {
        $d = $r->validate(['plan' => 'required|string']);
        if (! isset(config('relay.plans')[$d['plan']])) {
            throw new ApiException('Unknown plan');
        }
        $a = Account::findOrFail($id);
        $a->update(['plan' => $d['plan']]); // the super admin may exceed plan limits on purpose
        $this->activity->log($a->id, $r->user(), "Set plan to {$d['plan']} (super admin)");

        return ['ok' => true];
    }

    public function users()
    {
        return User::with('account')->whereNotNull('account_id')->orderByDesc('id')->get()->map(fn ($u) => ['id' => $u->id, 'name' => $u->name, 'email' => $u->email, 'role' => $u->role, 'active' => $u->is_active, 'account' => $u->account?->name, 'accountId' => $u->account_id, 'accountStatus' => $u->account?->status, 'lastLogin' => $u->last_login_at?->getTimestamp() * 1000]);
    }

    public function setUserActive(Request $r, int $id)
    {
        $d = $r->validate(['active' => 'required|boolean']);
        $u = User::findOrFail($id);
        if ($u->isSuper()) {
            throw new ApiException('You cannot switch off a super admin.');
        }
        $u->update(['is_active' => $d['active']]);
        if (! $d['active']) {
            $u->tokens()->delete();
        }
        if ($u->account_id) {
            $this->activity->log($u->account_id, $r->user(), ($d['active'] ? 'Switched on the login of ' : 'Switched off the login of ').$u->name);
        }

        return ['ok' => true];
    }

    /** Sign in as someone, to see exactly what they see. Lasts two hours. */
    public function impersonate(Request $r, int $id)
    {
        $u = User::whereNotNull('account_id')->findOrFail($id);
        $token = $u->createToken('impersonation:'.$r->user()->id, ['*'], now()->addHours(2))->plainTextToken;
        $this->activity->log($u->account_id, $r->user(), "Opened the account as {$u->name} (super admin)");

        return ['token' => $token, 'user' => ['id' => $u->id, 'name' => $u->name, 'role' => $u->role]];
    }

    public function workspaces()
    {
        return Workspace::with('account', 'connections')->orderByDesc('id')->get()->map(fn ($w) => $w->toApi() + ['account' => $w->account->name, 'accountId' => $w->account_id]);
    }

    public function setWorkspaceActive(Request $r, int $id)
    {
        $d = $r->validate(['active' => 'required|boolean']);
        $w = Workspace::findOrFail($id);
        $w->update(['is_active' => $d['active']]);
        $this->activity->log($w->account_id, $r->user(), ($d['active'] ? 'Switched on ' : 'Switched off ')."client workspace {$w->name}");

        return ['ok' => true];
    }

    public function setConnectionStatus(Request $r, int $id)
    {
        $d = $r->validate(['status' => 'required|in:connected,disabled']);
        $c = SocialConnection::with('workspace')->findOrFail($id);
        $c->update(['status' => $d['status']]);
        $this->activity->log($c->workspace->account_id, $r->user(), ($d['status'] === 'disabled' ? 'Switched off ' : 'Switched on ')."{$c->network} for {$c->workspace->name}");

        return ['ok' => true];
    }
}
