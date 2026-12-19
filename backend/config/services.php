<?php

return [
    'stripe' => [
        'secret' => env('STRIPE_SECRET_KEY'),
        'webhook' => env('STRIPE_WEBHOOK_SECRET'),
        'frontend' => env('FRONTEND_URL', 'http://127.0.0.1:5173'),
    ],

    /*
    |--------------------------------------------------------------------------
    | Third Party Services
    |--------------------------------------------------------------------------
    |
    | This file is for storing the credentials for third party services such
    | as Mailgun, Postmark, AWS and more. This file provides the de facto
    | location for this type of information, allowing packages to have
    | a conventional file to locate the various service credentials.
    |
    */

    'postmark' => [
        'key' => env('POSTMARK_API_KEY'),
    ],

    'resend' => [
        'key' => env('RESEND_API_KEY'),
    ],

    'ses' => [
        'key' => env('AWS_ACCESS_KEY_ID'),
        'secret' => env('AWS_SECRET_ACCESS_KEY'),
        'region' => env('AWS_DEFAULT_REGION', 'us-east-1'),
    ],

    'slack' => [
        'notifications' => [
            'bot_user_oauth_token' => env('SLACK_BOT_USER_OAUTH_TOKEN'),
            'channel' => env('SLACK_BOT_USER_DEFAULT_CHANNEL'),
        ],
    ],

    'ai' => [
        'api_key' => env('AI_API_KEY', 'ollama'),
        'endpoint' => env('AI_ENDPOINT', 'http://127.0.0.1:11434/v1'),
        'model' => env('AI_MODEL', 'qwen3.5:4b'),
        'max_tokens' => (int) env('AI_MAX_TOKENS', 4000),
        'reasoning_effort' => env('AI_REASONING_EFFORT', 'none'),
    ],

];
