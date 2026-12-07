<?php

use App\Http\Controllers\Api\{AdminController, AiController, AuditController, AuthController, InboxController, MediaController, MeController, PortalController, PostController, ReportController, SocialController, TaskController, TeamController, WhatsappController, WorkspaceController};
use Illuminate\Support\Facades\Route;

// Public
Route::middleware('throttle:auth')->group(function () {
    Route::post('register', [AuthController::class, 'register']);
    Route::post('login', [AuthController::class, 'login']);
});
Route::middleware('throttle:60,1')->group(function () {
    Route::get('portal/{token}', [PortalController::class, 'show']);
    Route::post('portal/{token}/{post}', [PortalController::class, 'decide'])->whereNumber('post');
});

// WhatsApp gateway callbacks (Meta Cloud API and WAHA)
Route::get('whatsapp/webhook', [WhatsappController::class, 'verify']);
Route::post('whatsapp/webhook', [WhatsappController::class, 'receive'])->middleware('throttle:300,1');

// Signed in (Bearer token)
Route::middleware(['auth:sanctum', 'active', 'throttle:240,1'])->group(function () {
    Route::get('me', [MeController::class, 'show']);
    Route::post('logout', [AuthController::class, 'logout']);
    Route::post('account/password', [AuthController::class, 'password']);
    Route::put('me/profile', [MeController::class, 'profile']);
    Route::post('account/plan', [MeController::class, 'plan'])->middleware('role:owner');

    Route::get('team', [TeamController::class, 'index']);
    Route::post('team', [TeamController::class, 'store'])->middleware('role:owner');
    Route::delete('team/{id}', [TeamController::class, 'destroy'])->middleware('role:owner')->whereNumber('id');
    Route::get('audit', [AuditController::class, 'index'])->middleware('role:owner,manager');

    Route::post('workspaces', [WorkspaceController::class, 'store'])->middleware('role:owner,manager');
    Route::get('ws/{ws}/brand', [WorkspaceController::class, 'brand'])->whereNumber('ws');
    Route::put('ws/{ws}/brand', [WorkspaceController::class, 'updateBrand'])->middleware('role:owner,manager')->whereNumber('ws');

    Route::get('ws/{ws}/posts', [PostController::class, 'index'])->whereNumber('ws');
    Route::post('ws/{ws}/posts', [PostController::class, 'store'])->whereNumber('ws');
    Route::put('posts/{id}', [PostController::class, 'update'])->whereNumber('id');
    Route::post('posts/{id}/retry', [PostController::class, 'retry'])->middleware('role:owner,manager')->whereNumber('id');
    Route::post('ws/{ws}/media', [MediaController::class, 'store'])->whereNumber('ws');
    Route::post('posts/{id}/decide', [PostController::class, 'decide'])->middleware('role:owner,manager')->whereNumber('id');
    Route::delete('posts/{id}', [PostController::class, 'destroy'])->middleware('role:owner,manager')->whereNumber('id');

    Route::get('ws/{ws}/inbox', [InboxController::class, 'index'])->whereNumber('ws');
    Route::post('ws/{ws}/inbox/simulate', [InboxController::class, 'simulate'])->whereNumber('ws');
    Route::post('messages/{id}/reply', [InboxController::class, 'reply'])->whereNumber('id');

    Route::post('ai/caption', [AiController::class, 'caption']);
    Route::post('ai/reply', [AiController::class, 'reply']);
    Route::post('ai/plan', [AiController::class, 'plan']);
    Route::post('ai/seo', [AiController::class, 'seo']);

    // Reports are limited to owners and managers (the prototype let every member call this).
    Route::get('ws/{ws}/report', [ReportController::class, 'show'])->middleware('role:owner,manager')->whereNumber('ws');

    // Social connections: open every network inside the client's dashboard
    Route::get('ws/{ws}/social', [SocialController::class, 'index'])->whereNumber('ws');
    Route::post('ws/{ws}/social/{network}/connect', [SocialController::class, 'connect'])->middleware('role:owner,manager')->whereNumber('ws');
    Route::post('oauth/exchange', [SocialController::class, 'exchange'])->middleware('role:owner,manager');
    Route::delete('ws/{ws}/social/{network}', [SocialController::class, 'disconnect'])->middleware('role:owner,manager')->whereNumber('ws');
    Route::get('ws/{ws}/social/{network}/feed', [SocialController::class, 'feed'])->whereNumber('ws');

    // Task board (Trello style)
    Route::get('ws/{ws}/board', [TaskController::class, 'board'])->whereNumber('ws');
    Route::post('ws/{ws}/lists', [TaskController::class, 'storeList'])->middleware('role:owner,manager')->whereNumber('ws');
    Route::post('ws/{ws}/lists/reorder', [TaskController::class, 'reorderLists'])->middleware('role:owner,manager')->whereNumber('ws');
    Route::patch('lists/{id}', [TaskController::class, 'updateList'])->middleware('role:owner,manager')->whereNumber('id');
    Route::delete('lists/{id}', [TaskController::class, 'destroyList'])->middleware('role:owner,manager')->whereNumber('id');
    Route::post('ws/{ws}/tasks', [TaskController::class, 'store'])->whereNumber('ws');
    Route::patch('tasks/{id}', [TaskController::class, 'update'])->whereNumber('id');
    Route::post('tasks/{id}/move', [TaskController::class, 'move'])->whereNumber('id');
    Route::delete('tasks/{id}', [TaskController::class, 'destroy'])->whereNumber('id');

    // WhatsApp assistant
    Route::get('ws/{ws}/whatsapp', [WhatsappController::class, 'index'])->whereNumber('ws');
    Route::put('ws/{ws}/whatsapp', [WhatsappController::class, 'integrations'])->middleware('role:owner,manager')->whereNumber('ws');
    Route::post('ws/{ws}/whatsapp/simulate', [WhatsappController::class, 'simulate'])->whereNumber('ws');
    Route::post('ws/{ws}/whatsapp/remind-now', [WhatsappController::class, 'remindNow'])->middleware('role:owner,manager')->whereNumber('ws');

    // Platform super admin
    Route::prefix('admin')->middleware('role:superadmin')->group(function () {
        Route::get('overview', [AdminController::class, 'overview']);
        Route::get('activity', [AdminController::class, 'activity']);
        Route::get('accounts', [AdminController::class, 'accounts']);
        Route::get('accounts/{id}', [AdminController::class, 'account'])->whereNumber('id');
        Route::post('accounts/{id}/status', [AdminController::class, 'setAccountStatus'])->whereNumber('id');
        Route::post('accounts/{id}/plan', [AdminController::class, 'setAccountPlan'])->whereNumber('id');
        Route::get('users', [AdminController::class, 'users']);
        Route::post('users/{id}/active', [AdminController::class, 'setUserActive'])->whereNumber('id');
        Route::post('users/{id}/impersonate', [AdminController::class, 'impersonate'])->whereNumber('id');
        Route::get('workspaces', [AdminController::class, 'workspaces']);
        Route::post('workspaces/{id}/active', [AdminController::class, 'setWorkspaceActive'])->whereNumber('id');
        Route::post('connections/{id}/status', [AdminController::class, 'setConnectionStatus'])->whereNumber('id');
    });
});
