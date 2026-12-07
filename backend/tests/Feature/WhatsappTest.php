<?php

namespace Tests\Feature;

use App\Models\ActivityLog;
use App\Models\Task;
use App\Models\TaskList;
use App\Models\WhatsappMessage;
use Carbon\Carbon;

class WhatsappTest extends RelayTestCase
{
    private string $group = '120363111@g.us';

    protected function setUp(): void
    {
        parent::setUp();
        Carbon::setTestNow('2026-12-03 10:00:00');
    }

    protected function tearDown(): void
    {
        Carbon::setTestNow();
        parent::tearDown();
    }

    private function task($ws, $assignee, string $title, ?string $due = '+3 hours', ?int $createdBy = null): Task
    {
        $list = TaskList::firstOrCreate(['workspace_id' => $ws->id, 'name' => 'To do'], ['position' => 0]);

        return Task::create(['workspace_id' => $ws->id, 'task_list_id' => $list->id, 'title' => $title, 'assignee_id' => $assignee?->id, 'created_by' => $createdBy, 'due_at' => $due ? now()->modify($due) : null, 'position' => 0]);
    }

    private function dm($from, string $text)
    {
        return $this->app->make(\App\Services\Tasks\TaskAssistant::class)->handle($from, $from, $text, false);
    }

    private function say($from, string $text, bool $group = true)
    {
        return $this->app->make(\App\Services\Tasks\TaskAssistant::class)->handle($group ? $this->group : $from, $from, $text, $group);
    }

    public function test_assignee_postpones_over_direct_message(): void
    {
        [$a, , , $editor, $ws] = $this->team();
        $t = $this->task($ws, $editor, 'Shoot photos');
        $r = $this->dm($editor->phone, 'I will do it after 1 day');
        $this->assertCount(1, $r);
        $this->assertSame('postpone', $r[0]->intent);
        $this->assertSame('2026-12-04 17:00:00', $t->fresh()->due_at->format('Y-m-d H:i:s'));
        $this->assertStringContainsString('Shoot photos', $r[0]->body);
        $this->assertStringContainsString('Bloom', $r[0]->body);
        $this->assertTrue(ActivityLog::where('account_id', $a->id)->where('action', 'like', '%Shoot photos%WhatsApp%')->exists());
        $this->assertSame(1, WhatsappMessage::where('direction', 'in')->count());
    }

    public function test_done_moves_the_card_to_the_done_list(): void
    {
        [, , , $editor, $ws] = $this->team();
        $t = $this->task($ws, $editor, 'Newsletter');
        $this->dm($editor->phone, "it's done");
        $t = $t->fresh();
        $this->assertNotNull($t->completed_at);
        $this->assertSame('Done', $t->list->name);
        $this->assertTrue($t->list->is_done);
    }

    public function test_delete_removes_the_task(): void
    {
        [, , , $editor, $ws] = $this->team();
        $t = $this->task($ws, $editor, 'Old idea');
        $this->dm($editor->phone, 'delete the task');
        $this->assertSoftDeleted($t);
    }

    public function test_group_reminder_then_manager_replies_and_the_assistant_updates_that_clients_task(): void
    {
        [, , $manager, $editor, $ws] = $this->team();
        $t = $this->task($ws, $editor, 'Reply to comments', '+2 hours');
        $this->task($ws, $editor, 'Another one', '+5 days'); // not due soon, so not mentioned

        $this->assertSame(1, $this->app->make(\App\Services\Tasks\TaskNotifier::class)->runReminders());
        $group = WhatsappMessage::where('chat_id', $this->group)->where('direction', 'out')->first();
        $this->assertSame($t->id, $group->task_id);
        $this->assertStringContainsString('Dec 3', $group->body);   // "expires <date>"
        $this->assertStringContainsString('It expires', $group->body);
        $this->assertSame(1, WhatsappMessage::where('chat_id', $editor->phone)->where('direction', 'out')->count());

        // The manager writes in the group. "it" is the task the assistant just mentioned.
        $r = $this->say($manager->phone, 'I will do it after 2 days');
        $this->assertSame('postpone', $r[0]->intent);
        $this->assertSame($this->group, $r[0]->chat_id);
        $this->assertSame('2026-12-05 17:00:00', $t->fresh()->due_at->format('Y-m-d H:i:s'));

        $this->say($manager->phone, 'actually delete the task');
        $this->assertSoftDeleted($t);
    }

    public function test_assistant_asks_which_task_when_unclear_and_understands_task_numbers(): void
    {
        [, , , $editor, $ws] = $this->team();
        $a = $this->task($ws, $editor, 'Task A');
        $b = $this->task($ws, $editor, 'Task B', '+1 day');
        $r = $this->dm($editor->phone, 'tomorrow');
        $this->assertStringContainsString('Which task?', $r[0]->body);
        $this->assertStringContainsString("#{$a->id}", $r[0]->body);
        $this->assertStringContainsString("#{$b->id}", $r[0]->body);

        $this->dm($editor->phone, "#{$b->id} done");
        $this->assertNotNull($b->fresh()->completed_at);
        $this->assertNull($a->fresh()->completed_at);
    }

    public function test_extend_adds_to_the_current_deadline(): void
    {
        [, , , $editor, $ws] = $this->team();
        $t = $this->task($ws, $editor, 'Extendable', '+2 days');
        $this->dm($editor->phone, 'extend by 2 days');
        $this->assertSame('2026-12-07 17:00:00', $t->fresh()->due_at->format('Y-m-d H:i:s'));
    }

    public function test_status_list_and_help_and_unknown(): void
    {
        [, , , $editor, $ws] = $this->team();
        $t = $this->task($ws, $editor, 'Listed task');
        $this->assertStringContainsString('Listed task', $this->dm($editor->phone, "what's pending?")[0]->body);
        $this->assertStringContainsString('after 2 days', $this->dm($editor->phone, 'help')[0]->body);
        $this->assertSame('unknown', $this->dm($editor->phone, 'banana')[0]->intent);
        $this->assertNull($t->fresh()->completed_at);
    }

    public function test_unknown_numbers_and_unlinked_groups_and_foreign_tasks(): void
    {
        [, , $manager, $editor, $ws] = $this->team();
        $r = $this->dm('19998887777', 'done');
        $this->assertStringContainsString('do not recognise', $r[0]->body);
        $this->assertSame([], $this->app->make(\App\Services\Tasks\TaskAssistant::class)->handle('999@g.us', $editor->phone, 'done', true));

        // An editor cannot touch a task assigned to someone else.
        $theirs = $this->task($ws, $manager, 'Manager only', '+1 day', $manager->id);
        $this->task($ws, $editor, 'Mine');
        $r = $this->dm($editor->phone, "#{$theirs->id} delete");
        $this->assertStringContainsString('belongs to someone else', $r[0]->body);
        $this->assertNull($theirs->fresh()->deleted_at);
    }

    public function test_ambiguous_message_changes_nothing(): void
    {
        [, , , $editor, $ws] = $this->team();
        $t = $this->task($ws, $editor, 'Careful');
        $r = $this->dm($editor->phone, 'after 1 day or delete the task');
        $this->assertSame('ambiguous', $r[0]->intent);
        $this->assertSame('2026-12-03 13:00:00', $t->fresh()->due_at->format('Y-m-d H:i:s'));
    }

    public function test_reminders_respect_interval_done_snooze_and_switches(): void
    {
        [$a, , , $editor, $ws] = $this->team();
        $n = $this->app->make(\App\Services\Tasks\TaskNotifier::class);
        $t = $this->task($ws, $editor, 'Chase me', '-1 day');   // overdue
        $this->task($ws, $editor, 'No deadline', null);
        $done = $this->task($ws, $editor, 'Finished', '-1 day'); $done->update(['completed_at' => now()]);

        $this->assertSame(1, $n->runReminders());
        $this->assertStringContainsString('overdue', WhatsappMessage::where('chat_id', $editor->phone)->latest('id')->first()->body);
        $this->assertSame(0, $n->runReminders(), 'not again straight away');
        Carbon::setTestNow(now()->addHours(13));
        $t->update(['remind_at' => now()->addHours(2)]);
        $this->assertSame(0, $n->runReminders(), 'snoozed');
        $t->update(['remind_at' => null]);
        $ws->update(['ai_assistant' => false]);
        $this->assertSame(0, $n->runReminders(), 'assistant switched off');
        $ws->update(['ai_assistant' => true]);
        $a->update(['status' => 'suspended']);
        $this->assertSame(0, $n->runReminders(), 'account suspended');
        $a->update(['status' => 'active']);
        $this->assertSame(1, $n->runReminders());
        $this->assertSame(2, $t->fresh()->reminder_count);
    }

    public function test_webhook_verify_and_cloud_and_waha_payloads(): void
    {
        [, , , $editor, $ws] = $this->team();
        $t = $this->task($ws, $editor, 'Via webhook');

        $this->get('/api/whatsapp/webhook?hub_mode=subscribe&hub_verify_token=relay-verify-token&hub_challenge=12345')->assertOk()->assertSee('12345');
        $this->get('/api/whatsapp/webhook?hub_mode=subscribe&hub_verify_token=wrong&hub_challenge=1')->assertStatus(403);

        $cloud = ['entry' => [['changes' => [['value' => ['messages' => [['from' => $editor->phone, 'type' => 'text', 'text' => ['body' => 'tomorrow']]]]]]]]];
        $this->postJson('/api/whatsapp/webhook', $cloud)->assertOk();
        $this->assertSame('2026-12-04 17:00:00', $t->fresh()->due_at->format('Y-m-d H:i:s'));

        $waha = ['event' => 'message', 'session' => 'default', 'payload' => ['from' => $editor->phone.'@c.us', 'body' => 'done', 'fromMe' => false]];
        $this->postJson('/api/whatsapp/webhook', $waha)->assertOk();
        $this->assertNotNull($t->fresh()->completed_at);

        // messages we sent ourselves are ignored
        $before = WhatsappMessage::count();
        $this->postJson('/api/whatsapp/webhook', ['event' => 'message', 'payload' => ['from' => $editor->phone.'@c.us', 'body' => 'done', 'fromMe' => true]])->assertOk();
        $this->assertSame($before, WhatsappMessage::count());
    }

    public function test_cloud_webhook_checks_the_signature_when_a_secret_is_set(): void
    {
        config(['relay.whatsapp.driver' => 'cloud', 'relay.whatsapp.app_secret' => 'topsecret']);
        $body = json_encode(['entry' => []]);
        $this->call('POST', '/api/whatsapp/webhook', [], [], [], ['CONTENT_TYPE' => 'application/json', 'HTTP_X_HUB_SIGNATURE_256' => 'sha256=bad'], $body)->assertStatus(403);
        $sig = 'sha256='.hash_hmac('sha256', $body, 'topsecret');
        $this->call('POST', '/api/whatsapp/webhook', [], [], [], ['CONTENT_TYPE' => 'application/json', 'HTTP_X_HUB_SIGNATURE_256' => $sig], $body)->assertOk();
    }

    public function test_dashboard_simulator_and_settings_and_remind_now(): void
    {
        [, $owner, $manager, $editor, $ws] = $this->team();
        $t = $this->task($ws, $editor, 'Simulate me');
        $res = $this->as($owner)->postJson("/api/ws/{$ws->id}/whatsapp/simulate", ['memberId' => $editor->id, 'text' => 'after 3 days'])->assertOk();
        $this->assertSame('postpone', $res->json('replies.0.intent'));
        $this->assertSame('2026-12-06 17:00:00', $t->fresh()->due_at->format('Y-m-d H:i:s'));

        $editor->update(['phone' => null]);
        $this->as($owner)->postJson("/api/ws/{$ws->id}/whatsapp/simulate", ['memberId' => $editor->id, 'text' => 'x'])->assertStatus(400);

        $this->as($owner)->putJson("/api/ws/{$ws->id}/whatsapp", ['whatsappGroupId' => '555@g.us', 'aiAssistant' => true])->assertOk();
        $this->as($manager)->putJson("/api/ws/{$ws->id}/whatsapp", ['whatsappGroupId' => '777@g.us'])->assertOk();
        $this->as($editor)->putJson("/api/ws/{$ws->id}/whatsapp", ['whatsappGroupId' => '888@g.us'])->assertStatus(403);
        $log = $this->as($editor)->getJson("/api/ws/{$ws->id}/whatsapp")->assertOk();
        $this->assertSame('dummy', $log->json('driver'));
        $this->assertSame('777@g.us', $log->json('groupId'));
        $this->assertNotEmpty($log->json('messages'));
        $this->as($owner)->postJson("/api/ws/{$ws->id}/whatsapp/remind-now")->assertOk()->assertJsonStructure(['chased']);
    }

    public function test_failed_sends_are_recorded_not_lost(): void
    {
        config(['relay.whatsapp.driver' => 'waha', 'relay.whatsapp.waha.url' => 'http://127.0.0.1:9']);
        [, $owner, $manager, , $ws] = $this->team();
        $this->as($owner)->postJson("/api/ws/{$ws->id}/tasks", ['title' => 'Will fail to send', 'assigneeId' => $manager->id])->assertCreated();
        $m = WhatsappMessage::where('direction', 'out')->first();
        $this->assertSame('failed', $m->status);
        $this->assertNotEmpty($m->meta['error']);
    }
}
