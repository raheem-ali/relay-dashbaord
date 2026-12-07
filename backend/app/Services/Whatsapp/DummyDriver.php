<?php

namespace App\Services\Whatsapp;

/** Sends nothing. Messages are stored so you can read them in the dashboard and test the assistant with the simulator. */
class DummyDriver implements WhatsappDriver
{
    public function send(string $to, string $text): array
    {
        return ['simulated' => true];
    }
}
