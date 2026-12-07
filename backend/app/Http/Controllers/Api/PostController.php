<?php

namespace App\Http\Controllers\Api;

use App\Exceptions\ApiException;
use App\Models\Post;
use App\Models\Workspace;
use App\Services\ContentChecker;
use Carbon\Carbon;
use Illuminate\Http\Request;

class PostController extends ApiController
{
    public function index(Request $r, int $ws)
    {
        $w = $this->workspace($r, $ws);

        return $w->posts()->with('author', 'deliveries')->orderBy('scheduled_at')->orderBy('id')->get()->map->toApi();
    }

    public function store(Request $r, int $ws, ContentChecker $checker)
    {
        $w = $this->workspace($r, $ws);
        [$d, $draft] = $this->input($r, $w, $checker);
        $queued = Post::whereIn('status', ['scheduled', 'pending'])->whereHas('workspace', fn ($q) => $q->where('account_id', $w->account_id))->count();
        if (! $draft && $queued >= config('relay.queue_limit')) {
            throw ApiException::limit('Queue limit reached');
        }
        $status = $this->statusFor($r, $w, $draft);
        $post = $w->posts()->create(['user_id' => $r->user()->id, 'text' => $d['text'], 'networks' => array_values($d['networks']), 'media' => array_values($d['media'] ?? []), 'scheduled_at' => ! empty($d['at']) ? Carbon::createFromTimestampMs((int) $d['at']) : null, 'status' => $status]);
        $this->activity->log($w->account_id, $r->user(), ucfirst($status === 'draft' ? 'saved a draft' : "queued a post ({$status})")." for {$w->name}");

        return response()->json(['id' => $post->id, 'status' => $status], 201);
    }

    /** Edit or reschedule. Published posts are final. Editors can change their own posts. */
    public function update(Request $r, int $id, ContentChecker $checker)
    {
        $p = $this->post($r, $id);
        if ($p->status === 'published') {
            throw new ApiException('Published posts cannot be edited', 409);
        }
        if (! $r->user()->canManage() && $p->user_id !== $r->user()->id) {
            throw ApiException::forbidden();
        }
        [$d, $draft] = $this->input($r, $p->workspace, $checker);
        $status = $this->statusFor($r, $p->workspace, $draft);
        $p->update(['text' => $d['text'], 'networks' => array_values($d['networks']), 'media' => array_values($d['media'] ?? []), 'scheduled_at' => ! empty($d['at']) ? Carbon::createFromTimestampMs((int) $d['at']) : null, 'status' => $status, 'note' => null]);
        $this->activity->log($p->workspace->account_id, $r->user(), "Edited a post for {$p->workspace->name} ({$status})");

        return ['id' => $p->id, 'status' => $status];
    }

    public function decide(Request $r, int $id)
    {
        $d = $r->validate(['approve' => 'required|boolean', 'note' => 'nullable|string|max:500']);
        $p = $this->post($r, $id);
        if ($p->status !== 'pending') {
            throw new ApiException('Only pending posts can be approved or rejected', 409);
        }
        $p->update(['status' => $d['approve'] ? 'scheduled' : 'rejected', 'note' => $d['approve'] ? null : ($d['note'] ?? null)]);
        $this->activity->log($p->workspace->account_id, $r->user(), ($d['approve'] ? 'Approved' : 'Rejected')." a post for {$p->workspace->name}");

        return ['ok' => true];
    }

    /** Put a failed post back in the queue. */
    public function retry(Request $r, int $id)
    {
        $p = $this->post($r, $id);
        if ($p->status !== 'failed') {
            throw new ApiException('Only failed posts can be retried', 409);
        }
        $p->deliveries()->where('status', 'failed')->delete();
        $p->update(['status' => 'scheduled', 'scheduled_at' => now()]);

        return ['ok' => true];
    }

    public function destroy(Request $r, int $id)
    {
        $p = $this->post($r, $id);
        $p->delete();
        $this->activity->log($p->workspace->account_id, $r->user(), "Deleted a post for {$p->workspace->name}");

        return ['ok' => true];
    }

    /** Validates the request and the brand rules. Returns [data, isDraft]. */
    private function input(Request $r, Workspace $w, ContentChecker $checker): array
    {
        $d = $r->validate([
            'text' => 'required|string|max:5000', 'networks' => 'required|array|min:1', 'networks.*' => 'string',
            'media' => 'nullable|array|max:10', 'media.*' => ['string', 'max:500', 'regex:/^(https?:\/\/|art:)/'],
            'at' => 'nullable|integer', 'draft' => 'nullable|boolean',
        ]);
        $draft = (bool) ($d['draft'] ?? false);
        if (! $draft && empty($d['at'])) {
            throw new ApiException('Choose a time to publish');
        }
        $checker->check($d['text'], $d['networks'], $w->banned());
        if (! $draft) {
            $connected = $w->connections()->where('status', 'connected')->pluck('network')->all();
            foreach ($d['networks'] as $n) {
                if (! in_array($n, $connected, true)) {
                    throw new ApiException("Connect {$n} for {$w->name} first (Social page).");
                }
                if (in_array($n, ['Instagram', 'TikTok'], true) && empty($d['media'])) {
                    throw new ApiException("{$n} posts need an image.");
                }
            }
        }

        return [$d, $draft];
    }

    private function statusFor(Request $r, Workspace $w, bool $draft): string
    {
        return $draft ? 'draft' : (($w->need_approval && $r->user()->role === 'editor') ? 'pending' : 'scheduled');
    }
}
