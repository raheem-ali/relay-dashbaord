<?php

namespace App\Services\Whatsapp;

/** Turns a Cloud API or WAHA webhook body into plain messages: chat, sender phone, text. */
class InboundParser
{
    /** @return list<array{chat:string,from:string,body:string,group:bool}> */
    public static function parse(array $p): array
    {
        $out = [];

        // WAHA: { event: "message", payload: { from, participant, body, fromMe } }
        if (($p['event'] ?? null) === 'message' && isset($p['payload'])) {
            $m = $p['payload'];
            if (empty($m['fromMe']) && filled($m['body'] ?? null)) {
                $chat = (string) ($m['from'] ?? '');
                $group = str_ends_with($chat, '@g.us');
                $out[] = ['chat' => $chat, 'from' => preg_replace('/\D+/', '', (string) ($group ? ($m['participant'] ?? $m['author'] ?? '') : $chat)), 'body' => (string) $m['body'], 'group' => $group];
            }

            return $out;
        }

        // Cloud API: entry[].changes[].value.messages[]
        foreach ($p['entry'] ?? [] as $entry) {
            foreach ($entry['changes'] ?? [] as $change) {
                foreach ($change['value']['messages'] ?? [] as $m) {
                    $body = $m['text']['body'] ?? $m['button']['text'] ?? $m['interactive']['button_reply']['title'] ?? null;
                    if (! filled($body)) {
                        continue;
                    }
                    $from = preg_replace('/\D+/', '', (string) ($m['from'] ?? ''));
                    $group = filled($m['group_id'] ?? null);
                    $out[] = ['chat' => $group ? (string) $m['group_id'] : $from, 'from' => $from, 'body' => (string) $body, 'group' => $group];
                }
            }
        }

        return $out;
    }
}
