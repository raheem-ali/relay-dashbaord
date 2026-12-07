<?php

namespace App\Services\Social;

use App\Models\Post;
use App\Models\SocialConnection;
use App\Models\Workspace;

interface SocialProvider
{
    /** The page the browser is sent to so the client can approve access. */
    public function authUrl(Workspace $ws, string $network, string $state): string;

    /** Exchange the OAuth code and return attributes for a SocialConnection. */
    public function connect(Workspace $ws, string $network, string $code, string $state): array;

    /** @return array{external_id:string,url:?string} */
    public function publish(Post $post, SocialConnection $connection): array;

    /** Posts as they appear on the network, newest first. */
    public function feed(SocialConnection $connection): array;
}
