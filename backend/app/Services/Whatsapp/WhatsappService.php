<?php

namespace App\Services\Whatsapp;

use App\Models\Task;
use App\Models\User;
use App\Models\Workspace;
use App\Models\WhatsappMessage;

class WhatsappService
{
    public function driver(): WhatsappDriver
    {
        return match (config('relay.whatsapp.driver')) { 'cloud' => new CloudDriver(), 'waha' => new WahaDriver(), default => new DummyDriver() };
    }

    public function driverName(): string
    {
        return in_array(config('relay.whatsapp.driver'), ['cloud', 'waha'], true) ? config('relay.whatsapp.driver') : 'dummy';
    }

    /** Send and store an outgoing message. A failed send is stored too, so nothing disappears silently. */
    public function send(string $chat, string $text, ?Workspace $ws = null, ?User $user = null, ?Task $task = null, ?string $intent = null): WhatsappMessage
    {
        $status = 'sent'; $meta = null;
        try {
            $r = $this->driver()->send($chat, $text);
            if (! empty($r['simulated'])) {
                $status = 'simulated';
            }
        } catch (\Throwable $e) {
            $status = 'failed'; $meta = ['error' => mb_substr($e->getMessage(), 0, 300)];
        }

        return WhatsappMessage::create(['workspace_id' => $ws?->id, 'user_id' => $user?->id, 'task_id' => $task?->id, 'direction' => 'out', 'chat_id' => $chat, 'sender' => 'Relay AI', 'body' => $text, 'status' => $status, 'intent' => $intent, 'meta' => $meta]);
    }

    public function logIncoming(string $chat, string $sender, string $body, ?Workspace $ws, ?User $user, string $status = 'received'): WhatsappMessage
    {
        return WhatsappMessage::create(['workspace_id' => $ws?->id, 'user_id' => $user?->id, 'direction' => 'in', 'chat_id' => $chat, 'sender' => $sender, 'body' => $body, 'status' => $status]);
    }
}
