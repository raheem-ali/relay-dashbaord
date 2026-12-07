<?php

namespace App\Http\Controllers\Api;

use App\Exceptions\ApiException;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Str;

class TeamController extends ApiController
{
    public function index(Request $r)
    {
        return $r->user()->account->users()->orderBy('id')->get(['id', 'name', 'email', 'role']);
    }

    public function store(Request $r)
    {
        $d = $r->validate(['name' => 'required|string|max:120', 'email' => 'required|email|max:190', 'role' => 'required|in:manager,editor']);
        $a = $r->user()->account;
        if ($a->users()->count() >= $a->planInfo()['seats']) {
            throw ApiException::limit('Seat limit reached. Upgrade your plan.');
        }
        $email = Str::lower($d['email']);
        if (User::where('email', $email)->exists()) {
            throw new ApiException('This email is already registered', 409);
        }
        $temp = Str::random(10);
        $a->users()->create(['name' => $d['name'], 'email' => $email, 'password' => $temp, 'role' => $d['role']]);
        $this->activity->log($a->id, $r->user(), "Invited {$d['name']} as {$d['role']}");

        return response()->json(['tempPassword' => $temp], 201);
    }

    public function destroy(Request $r, int $id)
    {
        $member = $r->user()->account->users()->findOrFail($id);
        if ($member->id === $r->user()->id) {
            throw new ApiException('You cannot remove yourself');
        }
        $member->tokens()->delete();
        $member->delete();
        $this->activity->log($r->user()->account_id, $r->user(), "Removed {$member->name} from the team");

        return ['ok' => true];
    }
}
