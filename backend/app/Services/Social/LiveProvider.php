<?php

namespace App\Services\Social;

use App\Exceptions\ApiException;
use App\Models\Post;
use App\Models\SocialConnection;
use App\Models\Workspace;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Str;

/**
 * Real OAuth against the networks. The authorisation URLs and token exchange follow each network's documented flow
 * but have not been run against live apps. Publishing and reading feeds are still to be written per network.
 */
class LiveProvider implements SocialProvider
{
    private function redirect(): string
    {
        return config('relay.frontend_url').'/social/callback';
    }

    private function creds(string $network): array
    {
        $key = match ($network) { 'Facebook', 'Instagram' => 'meta', 'X' => 'x', 'LinkedIn' => 'linkedin', 'TikTok' => 'tiktok', default => throw new ApiException("Unsupported network: {$network}") };
        $c = config("services.{$key}");
        if (blank($c['client_id']) || blank($c['client_secret'])) {
            throw new ApiException("{$network} keys are missing. Add them to .env, or set SOCIAL_DRIVER=dummy.", 501);
        }

        return $c;
    }

    public function authUrl(Workspace $ws, string $network, string $state): string
    {
        $c = $this->creds($network);
        $q = ['client_id' => $c['client_id'], 'redirect_uri' => $this->redirect(), 'state' => $state, 'response_type' => 'code'];

        return match ($network) {
            'Facebook', 'Instagram' => 'https://www.facebook.com/v21.0/dialog/oauth?'.http_build_query($q + ['scope' => 'pages_show_list,pages_manage_posts,pages_read_engagement,instagram_basic,instagram_content_publish']),
            'LinkedIn' => 'https://www.linkedin.com/oauth/v2/authorization?'.http_build_query($q + ['scope' => 'openid profile w_member_social']),
            'TikTok' => 'https://www.tiktok.com/v2/auth/authorize/?'.http_build_query(['client_key' => $c['client_id'], 'scope' => 'user.info.basic,video.publish', 'redirect_uri' => $this->redirect(), 'state' => $state, 'response_type' => 'code']),
            'X' => 'https://x.com/i/oauth2/authorize?'.http_build_query($q + ['scope' => 'tweet.read tweet.write users.read offline.access', 'code_challenge' => $this->pkce($state), 'code_challenge_method' => 'S256']),
        };
    }

    private function pkce(string $state): string
    {
        $verifier = Str::random(64);
        Cache::put('x-pkce:'.sha1($state), $verifier, now()->addMinutes(15));

        return rtrim(strtr(base64_encode(hash('sha256', $verifier, true)), '+/', '-_'), '=');
    }

    public function connect(Workspace $ws, string $network, string $code, string $state): array
    {
        $c = $this->creds($network);
        $res = match ($network) {
            'Facebook', 'Instagram' => Http::get('https://graph.facebook.com/v21.0/oauth/access_token', ['client_id' => $c['client_id'], 'client_secret' => $c['client_secret'], 'redirect_uri' => $this->redirect(), 'code' => $code]),
            'LinkedIn' => Http::asForm()->post('https://www.linkedin.com/oauth/v2/accessToken', ['grant_type' => 'authorization_code', 'code' => $code, 'redirect_uri' => $this->redirect(), 'client_id' => $c['client_id'], 'client_secret' => $c['client_secret']]),
            'TikTok' => Http::asForm()->post('https://open.tiktokapis.com/v2/oauth/token/', ['client_key' => $c['client_id'], 'client_secret' => $c['client_secret'], 'code' => $code, 'grant_type' => 'authorization_code', 'redirect_uri' => $this->redirect()]),
            'X' => Http::asForm()->withBasicAuth($c['client_id'], $c['client_secret'])->post('https://api.x.com/2/oauth2/token', ['grant_type' => 'authorization_code', 'code' => $code, 'redirect_uri' => $this->redirect(), 'code_verifier' => Cache::pull('x-pkce:'.sha1($state))]),
        };
        if ($res->failed() || ! $res->json('access_token')) {
            throw new ApiException("{$network} did not accept the connection: ".Str::limit((string) ($res->json('error_description') ?? $res->json('error.message') ?? $res->body()), 160), 502);
        }

        return [
            'external_id' => null, 'handle' => Str::slug($ws->name, ''), 'display_name' => $ws->name, 'followers' => 0,
            'access_token' => $res->json('access_token'), 'refresh_token' => $res->json('refresh_token'),
            'expires_at' => $res->json('expires_in') ? now()->addSeconds((int) $res->json('expires_in')) : null,
            'status' => 'connected', 'meta' => ['driver' => 'live'],
        ];
    }

    public function publish(Post $post, SocialConnection $c): array
    {
        throw new ApiException("Live publishing to {$c->network} is not written yet. Use SOCIAL_DRIVER=dummy for now.", 501);
    }

    public function feed(SocialConnection $c): array
    {
        throw new ApiException("Reading the {$c->network} feed is not written yet. Use SOCIAL_DRIVER=dummy for now.", 501);
    }
}
