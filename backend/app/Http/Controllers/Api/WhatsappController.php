<?php

namespace App\Http\Controllers\Api;

use App\Exceptions\ApiException;
use App\Models\User;
use App\Models\WhatsappMessage;
use App\Services\Tasks\TaskAssistant;
use App\Services\Tasks\TaskNotifier;
use App\Services\Whatsapp\InboundParser;
use App\Services\Whatsapp\WhatsappService;
use Illuminate\Http\Request;

class WhatsappController extends ApiController
{
    /** Meta calls this once to check you own the webhook. */
    public function verify(Request $r)
    {
        if ($r->query('hub_mode') === 'subscribe' && hash_equals((string) config('relay.whatsapp.verify_token'), (string) $r->query('hub_verify_token'))) {
            return response((string) $r->query('hub_challenge'), 200)->header('Content-Type', 'text/plain');
        }
        throw new ApiException('Verification failed', 403);
    }

    /** Incoming WhatsApp messages (Cloud API or WAHA). Always answers 200 so the gateway does not retry. */
    public function receive(Request $r, TaskAssistant $assistant)
    {
        $secret = config('relay.whatsapp.app_secret');
        if (config('relay.whatsapp.driver') === 'cloud' && filled($secret) && ! str_starts_with((string) $secret, 'dummy')) {
            $sig = 'sha256='.hash_hmac('sha256', $r->getContent(), $secret);
            if (! hash_equals($sig, (string) $r->header('X-Hub-Signature-256'))) {
                throw new ApiException('Bad signature', 403);
            }
        }
        foreach (InboundParser::parse($r->all()) as $m) {
            try {
                $assistant->handle($m['chat'], $m['from'], $m['body'], $m['group']);
            } catch (\Throwable $e) {
                report($e);
            }
        }

        return ['ok' => true];
    }

    public function index(Request $r, int $ws, WhatsappService $wa)
    {
        $w = $this->workspace($r, $ws);
        $msgs = WhatsappMessage::where('workspace_id', $w->id)->latest('id')->limit(120)->get()->reverse()->values();

        return [
            'driver' => $wa->driverName(), 'groupId' => $w->whatsapp_group_id, 'aiAssistant' => $w->ai_assistant,
            'simulate' => (bool) config('relay.allow_simulate') || $wa->driverName() === 'dummy',
            'members' => User::where('account_id', $w->account_id)->where('is_active', true)->orderBy('id')->get(['id', 'name', 'role', 'phone'])->map(fn ($u) => ['id' => $u->id, 'name' => $u->name, 'role' => $u->role, 'phone' => $u->phone]),
            'messages' => $msgs->map->toApi(),
        ];
    }

    public function integrations(Request $r, int $ws)
    {
        $w = $this->workspace($r, $ws);
        $d = $r->validate(['whatsappGroupId' => 'nullable|string|max:120', 'aiAssistant' => 'nullable|boolean']);
        $gid = trim((string) ($d['whatsappGroupId'] ?? ''));
        if ($gid !== '' && \App\Models\Workspace::where('whatsapp_group_id', $gid)->where('id', '!=', $w->id)->exists()) {
            throw new ApiException('That group is already linked to another client.', 409);
        }
        $w->update(['whatsapp_group_id' => $gid ?: null, 'ai_assistant' => $d['aiAssistant'] ?? $w->ai_assistant]);
        $this->activity->log($w->account_id, $r->user(), "Updated the WhatsApp settings of {$w->name}");

        return ['ok' => true];
    }

    /** Pretend a team member wrote on WhatsApp, to see what the assistant does. */
    public function simulate(Request $r, int $ws, TaskAssistant $assistant)
    {
        if (! config('relay.allow_simulate')) {
            throw new ApiException('Not available', 404);
        }
        $w = $this->workspace($r, $ws);
        $d = $r->validate(['memberId' => 'required|integer', 'text' => 'required|string|max:1000', 'group' => 'nullable|boolean']);
        $u = User::where('account_id', $w->account_id)->findOrFail($d['memberId']);
        if (! $u->phone) {
            throw new ApiException("{$u->name} has no WhatsApp number yet. Add it under Settings (or ask them to).");
        }
        $group = (bool) ($d['group'] ?? false);
        if ($group && ! $w->whatsapp_group_id) {
            throw new ApiException('Link a WhatsApp group id for this client first.');
        }
        $replies = $assistant->handle($group ? $w->whatsapp_group_id : $u->phone, $u->phone, $d['text'], $group);

        return ['replies' => collect($replies)->map->toApi()];
    }

    /** Run the reminder round now, ignoring the "recently reminded" wait. Handy for checking your setup. */
    public function remindNow(Request $r, int $ws, TaskNotifier $notifier)
    {
        $w = $this->workspace($r, $ws);

        return ['chased' => $notifier->runReminders($w->id, true)];
    }
}
