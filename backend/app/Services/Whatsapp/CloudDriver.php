<?php

namespace App\Services\Whatsapp;

use Illuminate\Support\Facades\Http;

/**
 * Meta WhatsApp Cloud API (official). Direct replies inside the 24 hour customer window are free; messages you start
 * outside that window need an approved template and are billed by Meta. Group messaging uses Meta's Groups API,
 * which is limited availability.
 */
class CloudDriver implements WhatsappDriver
{
    public function send(string $to, string $text): array
    {
        $c = config('relay.whatsapp.cloud');
        $group = str_ends_with($to, '@g.us');
        $body = ['messaging_product' => 'whatsapp', 'to' => $group ? $to : preg_replace('/\D+/', '', $to), 'type' => 'text', 'text' => ['body' => $text, 'preview_url' => false]];
        if ($group) {
            $body['recipient_type'] = 'group';
        }
        $res = Http::withToken((string) $c['token'])->post("https://graph.facebook.com/{$c['api_version']}/{$c['phone_number_id']}/messages", $body);
        $res->throw();

        return $res->json() ?? [];
    }
}
