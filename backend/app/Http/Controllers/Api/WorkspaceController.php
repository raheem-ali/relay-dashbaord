<?php

namespace App\Http\Controllers\Api;

use App\Exceptions\ApiException;
use Illuminate\Http\Request;
use Illuminate\Support\Str;

class WorkspaceController extends ApiController
{
    public function store(Request $r)
    {
        $d = $r->validate(['name' => 'required|string|max:120']);
        $a = $r->user()->account;
        if ($a->workspaces()->count() >= $a->planInfo()['ws']) {
            throw ApiException::limit('Workspace limit reached. Upgrade your plan.');
        }
        $ws = $a->workspaces()->create(['name' => $d['name'], 'brand' => ['tone' => 'friendly', 'offer' => '', 'audience' => '', 'hashtags' => [], 'banned' => []], 'portal_token' => Str::random(24), 'need_approval' => true]);
        $this->activity->log($a->id, $r->user(), "Added client workspace {$ws->name}");

        return response()->json(['id' => $ws->id], 201);
    }

    public function brand(Request $r, int $ws)
    {
        return $this->workspace($r, $ws)->brandApi();
    }

    public function updateBrand(Request $r, int $ws)
    {
        $w = $this->workspace($r, $ws);
        $d = $r->validate([
            'tone' => 'nullable|string|in:friendly,professional,bold',
            'offer' => 'nullable|string|max:300',
            'audience' => 'nullable|string|max:300',
            'hashtags' => 'nullable',
            'banned' => 'nullable',
            'needApproval' => 'nullable|boolean',
        ]);
        $w->brand = [
            'tone' => $d['tone'] ?? 'friendly',
            'offer' => trim($d['offer'] ?? ''),
            'audience' => trim($d['audience'] ?? ''),
            'hashtags' => $this->list($d['hashtags'] ?? []),
            'banned' => $this->list($d['banned'] ?? []),
        ];
        if (array_key_exists('needApproval', $d) && $d['needApproval'] !== null) {
            $w->need_approval = (bool) $d['needApproval'];
        }
        $w->save();
        $this->activity->log($w->account_id, $r->user(), "Updated the brand brain of {$w->name}");

        return ['ok' => true];
    }
}
