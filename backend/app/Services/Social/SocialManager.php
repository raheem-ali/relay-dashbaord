<?php

namespace App\Services\Social;

use App\Exceptions\ApiException;
use App\Models\Workspace;
use Illuminate\Support\Facades\Crypt;

class SocialManager
{
    public function provider(): SocialProvider
    {
        return config('relay.social_driver') === 'live' ? new LiveProvider() : new DummyProvider();
    }

    public function networks(): array
    {
        return array_keys(config('relay.networks'));
    }

    public function assertNetwork(string $network): void
    {
        if (! in_array($network, $this->networks(), true)) {
            throw new ApiException("Unsupported network: {$network}");
        }
    }

    /** A signed, expiring token that proves who started the connection. */
    public function makeState(Workspace $ws, string $network, int $userId): string
    {
        return Crypt::encryptString(json_encode(['ws' => $ws->id, 'n' => $network, 'u' => $userId, 'exp' => now()->addMinutes(15)->getTimestamp()]));
    }

    public function readState(string $state): array
    {
        try {
            $d = json_decode(Crypt::decryptString($state), true);
        } catch (\Throwable) {
            throw new ApiException('This connection link is not valid. Start again.', 400);
        }
        if (! is_array($d) || ($d['exp'] ?? 0) < now()->getTimestamp()) {
            throw new ApiException('This connection link has expired. Start again.', 400);
        }

        return $d;
    }
}
