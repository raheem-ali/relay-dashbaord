<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::create('workspaces', function (Blueprint $t) {
            $t->id();
            $t->foreignId('account_id')->constrained()->cascadeOnDelete();
            $t->string('name');
            $t->json('brand')->nullable();           // { tone, offer, audience, hashtags[], banned[] }
            $t->string('portal_token', 24)->unique(); // private approval link
            $t->boolean('need_approval')->default(true);
            $t->boolean('is_active')->default(true);        // super admin can switch a client off
            $t->string('whatsapp_group_id')->nullable();    // e.g. 1203630xxxx@g.us
            $t->boolean('ai_assistant')->default(true);     // AI follows up on tasks over WhatsApp
            $t->timestamps();
        });

        Schema::create('posts', function (Blueprint $t) {
            $t->id();
            $t->foreignId('workspace_id')->constrained()->cascadeOnDelete();
            $t->foreignId('user_id')->nullable()->constrained()->nullOnDelete();
            $t->text('text');
            $t->json('networks');
            $t->json('media')->nullable();                 // image urls (or art:flower style placeholders)
            $t->timestamp('scheduled_at')->nullable();
            $t->string('status')->default('draft'); // draft | pending | scheduled | published | rejected | failed
            $t->json('metrics')->nullable();         // { reach, likes }
            $t->text('note')->nullable();
            $t->timestamps();
            $t->index(['workspace_id', 'status', 'scheduled_at']);
        });

        Schema::create('messages', function (Blueprint $t) {
            $t->id();
            $t->foreignId('workspace_id')->constrained()->cascadeOnDelete();
            $t->string('network');
            $t->string('sender_name');
            $t->text('text');
            $t->text('reply')->nullable();
            $t->timestamp('received_at');
            $t->timestamps();
            $t->index('workspace_id');
        });

        Schema::create('usages', function (Blueprint $t) {
            $t->id();
            $t->foreignId('account_id')->constrained()->cascadeOnDelete();
            $t->string('month', 7); // 2026-12
            $t->unsignedInteger('ai_used')->default(0);
            $t->timestamps();
            $t->unique(['account_id', 'month']);
        });

        Schema::create('activity_logs', function (Blueprint $t) {
            $t->id();
            $t->foreignId('account_id')->constrained()->cascadeOnDelete();
            $t->foreignId('user_id')->nullable()->constrained()->nullOnDelete(); // null = client portal
            $t->string('action');
            $t->timestamp('created_at')->useCurrent();
            $t->index(['account_id', 'created_at']);
        });
    }

    public function down(): void
    {
        foreach (['activity_logs', 'usages', 'messages', 'posts', 'workspaces'] as $table) {
            Schema::dropIfExists($table);
        }
    }
};
