<?php

namespace App\Services\Whatsapp;

use Illuminate\Support\Facades\Http;

/**
 * WAHA (WhatsApp HTTP API), a self-hosted gateway. Free to run and supports groups, but it drives a normal WhatsApp
 * account, which WhatsApp's terms do not allow for automation. Use a dedicated number and accept the ban risk.
 */
class WahaDriver implements WhatsappDriver
{
    public function send(string $to, string $text): array
    {
        $c = config('relay.whatsapp.waha');
        $chatId = str_contains($to, '@') ? $to : preg_replace('/\D+/', '', $to).'@c.us';
        $res = Http::withHeaders(array_filter(['X-Api-Key' => $c['api_key']]))->post(rtrim($c['url'], '/').'/api/sendText', ['session' => $c['session'], 'chatId' => $chatId, 'text' => $text]);
        $res->throw();

        return $res->json() ?? [];
    }
}
