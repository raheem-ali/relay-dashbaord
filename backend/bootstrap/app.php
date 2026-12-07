<?php

use App\Exceptions\ApiException;
use App\Http\Middleware\EnsureRole;
use Illuminate\Auth\AuthenticationException;
use Illuminate\Database\Eloquent\ModelNotFoundException;
use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;
use Illuminate\Http\Request;
use Illuminate\Http\Exceptions\ThrottleRequestsException;
use Illuminate\Validation\ValidationException;
use Symfony\Component\HttpKernel\Exception\HttpExceptionInterface;
use Symfony\Component\HttpKernel\Exception\NotFoundHttpException;

return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        web: __DIR__.'/../routes/web.php',
        api: __DIR__.'/../routes/api.php',
        commands: __DIR__.'/../routes/console.php',
        health: '/up',
    )
    ->withMiddleware(function (Middleware $middleware): void {
        $middleware->redirectGuestsTo(fn () => null); // an API: never redirect to a login page
        $middleware->alias(['role' => EnsureRole::class, 'active' => \App\Http\Middleware\EnsureAccountActive::class]);
    })
    ->withExceptions(function (Exceptions $exceptions): void {
        $exceptions->dontReport([ApiException::class]); // expected business errors are answers, not log noise
        $exceptions->shouldRenderJsonWhen(fn (Request $r, Throwable $e) => $r->is('api/*') || $r->expectsJson());

        // Every error is { "error": "message" } with the HTTP codes in the API reference.
        $exceptions->render(function (ApiException $e, Request $r) {
            return response()->json(['error' => $e->getMessage()], $e->status);
        });
        $exceptions->render(function (ValidationException $e, Request $r) {
            return response()->json(['error' => collect($e->errors())->flatten()->first() ?? 'Invalid input'], 400);
        });
        $exceptions->render(function (AuthenticationException $e, Request $r) {
            return response()->json(['error' => 'Please sign in again'], 401);
        });
        $exceptions->render(function (ModelNotFoundException|NotFoundHttpException $e, Request $r) {
            return $r->is('api/*') ? response()->json(['error' => 'Not found'], 404) : null;
        });
        $exceptions->render(function (ThrottleRequestsException $e, Request $r) {
            return response()->json(['error' => 'Too many attempts. Try again in a minute.'], 429);
        });
    })->create();
