<?php

namespace App\Providers;

use App\Services\Ai\AiDriver;
use App\Services\Ai\TemplateAiDriver;
use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\ServiceProvider;

class AppServiceProvider extends ServiceProvider
{
    public function register(): void
    {
        // Swap TemplateAiDriver for a class that calls a real language model.
        $this->app->bind(AiDriver::class, TemplateAiDriver::class);
    }

    public function boot(): void
    {
        RateLimiter::for('auth', fn (Request $r) => Limit::perMinute(20)->by($r->ip()));
    }
}
