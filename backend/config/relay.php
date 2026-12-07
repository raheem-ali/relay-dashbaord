<?php

return [
    // Display prices only. Billing is not connected yet.
    'plans' => [
        'solo' => ['name' => 'Solo', 'price' => 19, 'ws' => 1, 'seats' => 1, 'ai' => 100],
        'starter' => ['name' => 'Starter', 'price' => 79, 'ws' => 5, 'seats' => 3, 'ai' => 500],
        'growth' => ['name' => 'Growth', 'price' => 199, 'ws' => 15, 'seats' => 10, 'ai' => 2000],
        'scale' => ['name' => 'Scale', 'price' => 499, 'ws' => 50, 'seats' => 30, 'ai' => 8000],
    ],
    'networks' => ['X' => 280, 'LinkedIn' => 3000, 'Instagram' => 2200, 'Facebook' => 5000, 'TikTok' => 2200],
    'queue_limit' => 500,
    'frontend_url' => rtrim(explode(',', env('FRONTEND_URL', 'http://localhost:3000'))[0], '/'),

    // dummy = connections, publishing and feeds are simulated. live = real OAuth and network APIs (keys in .env).
    'social_driver' => env('SOCIAL_DRIVER', 'dummy'),

    'whatsapp' => [
        // dummy = messages are only stored (use the simulator). cloud = Meta WhatsApp Cloud API. waha = self-hosted WAHA gateway (free, supports groups).
        'driver' => env('WHATSAPP_DRIVER', 'dummy'),
        'verify_token' => env('WHATSAPP_VERIFY_TOKEN', 'relay-verify-token'),
        'app_secret' => env('WHATSAPP_APP_SECRET'),
        'cloud' => ['token' => env('WHATSAPP_CLOUD_TOKEN'), 'phone_number_id' => env('WHATSAPP_PHONE_NUMBER_ID'), 'api_version' => env('WHATSAPP_API_VERSION', 'v21.0')],
        'waha' => ['url' => env('WAHA_URL', 'http://localhost:3001'), 'api_key' => env('WAHA_API_KEY'), 'session' => env('WAHA_SESSION', 'default')],
    ],

    'tasks' => [
        'remind_every_hours' => (int) env('TASK_REMIND_EVERY_HOURS', 12),
        'soon_hours' => (int) env('TASK_SOON_HOURS', 24),
        'work_end_hour' => (int) env('TASK_WORK_END_HOUR', 17),
    ],

    'superadmin' => ['name' => env('SUPERADMIN_NAME', 'Super Admin'), 'email' => env('SUPERADMIN_EMAIL', 'admin@relay.test'), 'password' => env('SUPERADMIN_PASSWORD', 'password')],
    'allow_simulate' => env('RELAY_ALLOW_SIMULATE', true),
];
