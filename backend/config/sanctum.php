<?php

return [
    'stateful' => [],
    'guard' => [],
    // Tokens last 7 days (minutes).
    'expiration' => 60 * 24 * 7,
    'token_prefix' => env('SANCTUM_TOKEN_PREFIX', ''),
];
