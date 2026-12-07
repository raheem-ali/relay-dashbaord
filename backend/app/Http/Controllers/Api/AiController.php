<?php

namespace App\Http\Controllers\Api;

use App\Services\Ai\AiDriver;
use App\Services\UsageService;
use Illuminate\Http\Request;

class AiController extends ApiController
{
    public function caption(Request $r, AiDriver $ai, UsageService $usage)
    {
        $d = $r->validate(['ws' => 'required|integer', 'idea' => 'required|string|max:500', 'network' => 'nullable|string']);
        $w = $this->workspace($r, (int) $d['ws']);
        $used = $usage->consumeAi($r->user()->account);

        return ['result' => $ai->caption($w->brandApi(), $d['idea'], $d['network'] ?? 'Instagram'), 'aiUsed' => $used];
    }

    public function reply(Request $r, AiDriver $ai, UsageService $usage)
    {
        $d = $r->validate(['ws' => 'required|integer', 'text' => 'required|string|max:2000', 'who' => 'nullable|string|max:120']);
        $w = $this->workspace($r, (int) $d['ws']);
        $used = $usage->consumeAi($r->user()->account);

        return ['result' => $ai->reply($w->brandApi(), $d['text'], $d['who'] ?? ''), 'aiUsed' => $used];
    }

    public function plan(Request $r, AiDriver $ai, UsageService $usage)
    {
        $d = $r->validate(['ws' => 'required|integer']);
        $w = $this->workspace($r, (int) $d['ws']);
        $used = $usage->consumeAi($r->user()->account);

        return ['result' => $ai->plan($w->brandApi()), 'aiUsed' => $used];
    }

    public function seo(Request $r, AiDriver $ai, UsageService $usage)
    {
        $d = $r->validate(['ws' => 'required|integer', 'idea' => 'required|string|max:300']);
        $w = $this->workspace($r, (int) $d['ws']);
        $used = $usage->consumeAi($r->user()->account);

        return ['result' => $ai->seo($w->brandApi(), $d['idea']), 'aiUsed' => $used];
    }
}
