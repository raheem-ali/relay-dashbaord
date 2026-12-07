<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Message;
use App\Models\Post;
use App\Models\Workspace;
use App\Services\ActivityLogger;
use Illuminate\Http\Request;

abstract class ApiController extends Controller
{
    public function __construct(protected ActivityLogger $activity) {}

    /** A workspace of the signed-in user's account. Anything else is "Not found". */
    protected function workspace(Request $r, int $id): Workspace
    {
        $w = Workspace::when(! $r->user()->isSuper(), fn ($q) => $q->where('account_id', $r->user()->account_id))->findOrFail($id);
        if (! $w->is_active && ! $r->user()->isSuper()) {
            throw new \App\Exceptions\ApiException('This client workspace is switched off. Contact support.', 403);
        }

        return $w;
    }

    /** Scopes a query on a table with workspace_id to the user's account (the super admin sees all). */
    private function scoped(Request $r)
    {
        return fn ($q) => $r->user()->isSuper() ? $q : $q->where('account_id', $r->user()->account_id);
    }

    protected function post(Request $r, int $id): Post
    {
        return Post::whereHas('workspace', $this->scoped($r))->with('workspace', 'deliveries')->findOrFail($id);
    }

    protected function message(Request $r, int $id): Message
    {
        return Message::whereHas('workspace', $this->scoped($r))->with('workspace')->findOrFail($id);
    }

    /** Anything that has workspace_id: tasks, lists. */
    protected function inScope(Request $r, string $model, int $id)
    {
        return $model::whereHas('workspace', $this->scoped($r))->findOrFail($id);
    }

    protected function token($user): string
    {
        return $user->createToken('web', ['*'], now()->addDays(7))->plainTextToken;
    }

    /** Accepts a list or a comma/space separated string and returns a clean list. */
    protected function list(mixed $value): array
    {
        $items = is_array($value) ? $value : preg_split('/[,\n]+/', (string) $value);

        return array_values(array_filter(array_map(fn ($v) => trim((string) $v), $items), fn ($v) => $v !== ''));
    }
}
