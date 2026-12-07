<?php

namespace App\Services\Whatsapp;

interface WhatsappDriver
{
    /** Send a text to a phone number (digits) or a group id (ends with @g.us). Returns the gateway response. */
    public function send(string $to, string $text): array;
}
