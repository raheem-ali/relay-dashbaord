<?php

namespace App\Http\Controllers\Api;

use App\Models\Workspace;
use Illuminate\Http\Request;

/** The client approval link. No sign-in. Works on pending posts of one workspace only. */
class PortalController extends ApiController
{
    public function show(string $token)
    {
        $w = Workspace::where('portal_token', $token)->firstOrFail();

        return ['name' => $w->name, 'posts' => $w->posts()->where('status', 'pending')->orderBy('scheduled_at')->get()->map->toApi()];
    }

    public function decide(Request $r, string $token, int $post)
    {
        $d = $r->validate(['approve' => 'required|boolean', 'note' => 'nullable|string|max:500']);
        $w = Workspace::where('portal_token', $token)->firstOrFail();
        $p = $w->posts()->where('status', 'pending')->findOrFail($post);
        $p->update(['status' => $d['approve'] ? 'scheduled' : 'rejected', 'note' => $d['approve'] ? null : ($d['note'] ?? null)]);
        $this->activity->log($w->account_id, null, ($d['approve'] ? 'Approved' : 'Rejected')." a post for {$w->name} from the client link");

        return ['ok' => true];
    }
}
