<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::create('social_connections', function (Blueprint $t) {
            $t->id();
            $t->foreignId('workspace_id')->constrained()->cascadeOnDelete();
            $t->string('network');                       // X | LinkedIn | Instagram | Facebook | TikTok
            $t->string('external_id')->nullable();
            $t->string('handle');
            $t->string('display_name');
            $t->string('avatar_url')->nullable();
            $t->unsignedInteger('followers')->default(0);
            $t->text('access_token')->nullable();        // encrypted by the model
            $t->text('refresh_token')->nullable();       // encrypted by the model
            $t->timestamp('expires_at')->nullable();
            $t->string('status')->default('connected');  // connected | error | disabled
            $t->json('meta')->nullable();
            $t->foreignId('connected_by')->nullable()->constrained('users')->nullOnDelete();
            $t->timestamps();
            $t->unique(['workspace_id', 'network']);
        });

        Schema::create('post_deliveries', function (Blueprint $t) {
            $t->id();
            $t->foreignId('post_id')->constrained()->cascadeOnDelete();
            $t->string('network');
            $t->string('status')->default('pending');    // pending | published | failed
            $t->string('external_id')->nullable();
            $t->string('url')->nullable();
            $t->text('error')->nullable();
            $t->timestamp('published_at')->nullable();
            $t->timestamps();
            $t->unique(['post_id', 'network']);
        });

        Schema::create('task_lists', function (Blueprint $t) {
            $t->id();
            $t->foreignId('workspace_id')->constrained()->cascadeOnDelete();
            $t->string('name');
            $t->unsignedInteger('position')->default(0);
            $t->boolean('is_done')->default(false);      // cards in this column count as finished
            $t->timestamps();
            $t->index(['workspace_id', 'position']);
        });

        Schema::create('tasks', function (Blueprint $t) {
            $t->id();
            $t->foreignId('workspace_id')->constrained()->cascadeOnDelete();
            $t->foreignId('task_list_id')->constrained('task_lists')->cascadeOnDelete();
            $t->string('title');
            $t->text('description')->nullable();
            $t->foreignId('assignee_id')->nullable()->constrained('users')->nullOnDelete();
            $t->foreignId('created_by')->nullable()->constrained('users')->nullOnDelete();
            $t->timestamp('due_at')->nullable();
            $t->unsignedInteger('position')->default(0);
            $t->string('priority')->default('normal');  // low | normal | high | urgent
            $t->json('labels')->nullable();
            $t->json('checklist')->nullable();           // [{ text, done }]
            $t->timestamp('completed_at')->nullable();
            $t->timestamp('remind_at')->nullable();      // snooze: do not remind before this
            $t->timestamp('last_reminded_at')->nullable();
            $t->unsignedInteger('reminder_count')->default(0);
            $t->softDeletes();
            $t->timestamps();
            $t->index(['workspace_id', 'task_list_id', 'position']);
            $t->index(['due_at', 'completed_at']);
        });

        Schema::create('whatsapp_messages', function (Blueprint $t) {
            $t->id();
            $t->foreignId('workspace_id')->nullable()->constrained()->nullOnDelete();
            $t->foreignId('user_id')->nullable()->constrained()->nullOnDelete();
            $t->foreignId('task_id')->nullable()->constrained()->nullOnDelete();
            $t->string('direction');                     // in | out
            $t->string('chat_id');                       // phone number or group id
            $t->string('sender')->nullable();
            $t->text('body');
            $t->string('status')->default('sent');       // sent | received | failed | simulated
            $t->string('intent')->nullable();            // postpone | delete | done | status | help | unknown
            $t->json('meta')->nullable();
            $t->timestamps();
            $t->index(['workspace_id', 'created_at']);
        });
    }

    public function down(): void
    {
        foreach (['whatsapp_messages', 'tasks', 'task_lists', 'post_deliveries', 'social_connections'] as $table) {
            Schema::dropIfExists($table);
        }
    }
};
