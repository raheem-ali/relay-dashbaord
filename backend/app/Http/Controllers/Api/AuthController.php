<?php

namespace App\Http\Controllers\Api;

use App\Exceptions\ApiException;
use App\Models\Account;
use App\Models\User;
use App\Models\Workspace;
use App\Services\SampleData;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;

class AuthController extends ApiController
{
    public function register(Request $r)
    {
        $d = $r->validate([
            'email' => 'required|email|max:190',
            'password' => 'required|string|min:8|max:100',
            'name' => 'required|string|max:120',
            'type' => 'nullable|in:agency,solo',
            'company' => 'nullable|string|max:120',
        ]);
        $email = Str::lower($d['email']);
        if (User::where('email', $email)->exists()) {
            throw new ApiException('This email is already registered', 409);
        }
        $type = $d['type'] ?? 'agency';

        $user = DB::transaction(function () use ($d, $email, $type) {
            $company = trim($d['company'] ?? '') ?: $d['name'];
            $account = Account::create(['name' => $company, 'type' => $type, 'plan' => $type === 'solo' ? 'solo' : 'starter']);
            $user = $account->users()->create(['name' => $d['name'], 'email' => $email, 'password' => $d['password'], 'role' => 'owner']);
            $ws = $account->workspaces()->create(['name' => $company, 'brand' => ['tone' => 'friendly', 'offer' => '', 'audience' => '', 'hashtags' => [], 'banned' => []], 'portal_token' => Str::random(24), 'need_approval' => true]);
            SampleData::fill($ws, $user);
            $this->activity->log($account->id, $user, 'Created the account');

            return $user;
        });

        return response()->json(['token' => $this->token($user)], 201);
    }

    public function login(Request $r)
    {
        $d = $r->validate(['email' => 'required|email', 'password' => 'required|string']);
        $user = User::where('email', Str::lower($d['email']))->first();
        if (! $user || ! Hash::check($d['password'], $user->password)) {
            throw new ApiException('Wrong email or password', 401);
        }
        if (! $user->is_active) {
            throw new ApiException('Your login has been switched off. Contact support.', 403);
        }
        if ($user->account && ! $user->account->isActive()) {
            throw new ApiException('This account is suspended. Contact support.', 403);
        }
        $user->forceFill(['last_login_at' => now()])->save();

        return ['token' => $this->token($user)];
    }

    public function logout(Request $r)
    {
        $r->user()->currentAccessToken()->delete();

        return ['ok' => true];
    }

    public function password(Request $r)
    {
        $d = $r->validate(['current' => 'required|string', 'password' => 'required|string|min:8|max:100']);
        if (! Hash::check($d['current'], $r->user()->password)) {
            throw new ApiException('Your current password is not correct', 400);
        }
        $r->user()->update(['password' => $d['password']]);
        if ($r->user()->account_id) {
            $this->activity->log($r->user()->account_id, $r->user(), 'Changed their password');
        }

        return ['ok' => true];
    }
}
