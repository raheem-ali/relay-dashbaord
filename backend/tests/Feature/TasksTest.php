<?php

namespace Tests\Feature;

use App\Models\Task;
use App\Models\WhatsappMessage;

class TasksTest extends RelayTestCase
{
    private function board($as, $ws)
    {
        return $this->as($as)->getJson("/api/ws/{$ws->id}/board")->assertOk();
    }

    public function test_board_is_created_with_default_lists_and_cards_can_be_added(): void
    {
        [, $owner, $manager, $editor, $ws] = $this->team();
        $b = $this->board($owner, $ws);
        $this->assertSame(['To do', 'In progress', 'Review', 'Done'], collect($b->json('lists'))->pluck('name')->all());
        $this->assertTrue($b->json('lists.3.isDone'));
        $this->assertCount(3, $b->json('members'));

        $r = $this->as($editor)->postJson("/api/ws/{$ws->id}/tasks", ['title' => 'Write captions', 'assigneeId' => $manager->id, 'dueAt' => $this->at(), 'priority' => 'high', 'labels' => ['Content'], 'checklist' => [['text' => 'Draft', 'done' => false]]])->assertCreated();
        $this->assertSame($b->json('lists.0.id'), $r->json('listId'));
        $this->assertSame('Mo Manager', $r->json('assignee'));
        $this->as($editor)->postJson("/api/ws/{$ws->id}/tasks", ['title' => 'x', 'assigneeId' => 99999])->assertStatus(400);
        $this->as($editor)->postJson("/api/ws/{$ws->id}/tasks", ['title' => ''])->assertStatus(400);
    }

    public function test_dragging_cards_reorders_lists_and_marks_done(): void
    {
        [, $owner, , , $ws] = $this->team();
        $lists = $this->board($owner, $ws)->json('lists');
        [$todo, $doing, , $done] = $lists;
        $ids = collect(['A', 'B', 'C'])->map(fn ($t) => $this->as($owner)->postJson("/api/ws/{$ws->id}/tasks", ['title' => $t, 'listId' => $todo['id']])->json('id'))->all();

        // move C to the top of the same list
        $this->as($owner)->postJson("/api/tasks/{$ids[2]}/move", ['listId' => $todo['id'], 'position' => 0])->assertOk();
        $order = collect($this->board($owner, $ws)->json('lists.0.tasks'))->pluck('title')->all();
        $this->assertSame(['C', 'A', 'B'], $order);

        // move A into another list, then into Done
        $this->as($owner)->postJson("/api/tasks/{$ids[0]}/move", ['listId' => $doing['id'], 'position' => 0])->assertOk();
        $this->assertNull(Task::find($ids[0])->completed_at);
        $this->as($owner)->postJson("/api/tasks/{$ids[0]}/move", ['listId' => $done['id'], 'position' => 0])->assertOk();
        $this->assertNotNull(Task::find($ids[0])->completed_at);
        $this->as($owner)->postJson("/api/tasks/{$ids[0]}/move", ['listId' => $todo['id'], 'position' => 1])->assertOk();
        $this->assertNull(Task::find($ids[0])->completed_at, 'moving out of Done reopens the task');
    }

    public function test_lists_can_be_added_renamed_reordered_and_deleted_only_when_empty(): void
    {
        [, $owner, , $editor, $ws] = $this->team();
        $first = $this->board($owner, $ws)->json('lists.0');
        $new = $this->as($owner)->postJson("/api/ws/{$ws->id}/lists", ['name' => 'Waiting on client'])->assertCreated()->json();
        $this->as($editor)->postJson("/api/ws/{$ws->id}/lists", ['name' => 'Nope'])->assertStatus(403);
        $this->as($owner)->patchJson("/api/lists/{$new['id']}", ['name' => 'Blocked'])->assertOk();
        $ids = collect($this->board($owner, $ws)->json('lists'))->pluck('id')->reverse()->values()->all();
        $this->as($owner)->postJson("/api/ws/{$ws->id}/lists/reorder", ['ids' => $ids])->assertOk();
        $this->assertSame('Blocked', $this->board($owner, $ws)->json('lists.0.name'));
        $this->as($owner)->postJson("/api/ws/{$ws->id}/tasks", ['title' => 'T', 'listId' => $first['id']]);
        $this->as($owner)->deleteJson("/api/lists/{$first['id']}")->assertStatus(409);
        $this->as($owner)->deleteJson("/api/lists/{$new['id']}")->assertOk();
    }

    public function test_assigning_a_task_sends_a_whatsapp_message_to_the_assignee(): void
    {
        [, $owner, $manager, , $ws] = $this->team();
        $this->as($owner)->postJson("/api/ws/{$ws->id}/tasks", ['title' => 'Shoot reels', 'assigneeId' => $manager->id, 'dueAt' => $this->at()])->assertCreated();
        $m = WhatsappMessage::where('direction', 'out')->first();
        $this->assertSame('15550000002', $m->chat_id);
        $this->assertSame('simulated', $m->status);
        $this->assertSame('assigned', $m->intent);
        $this->assertStringContainsString('Shoot reels', $m->body);
        $this->assertStringContainsString('It expires', $m->body);

        // no number, no message
        $manager->update(['phone' => null]);
        $this->as($owner)->postJson("/api/ws/{$ws->id}/tasks", ['title' => 'Other', 'assigneeId' => $manager->id])->assertCreated();
        $this->assertSame(1, WhatsappMessage::count());
    }

    public function test_assistant_can_be_switched_off_per_client(): void
    {
        [, $owner, $manager, , $ws] = $this->team();
        $ws->update(['ai_assistant' => false]);
        $this->as($owner)->postJson("/api/ws/{$ws->id}/tasks", ['title' => 'Quiet', 'assigneeId' => $manager->id])->assertCreated();
        $this->assertSame(0, WhatsappMessage::count());
    }

    public function test_deleting_cards_needs_manager_or_creator(): void
    {
        [, $owner, , $editor, $ws] = $this->team();
        $mine = $this->as($editor)->postJson("/api/ws/{$ws->id}/tasks", ['title' => 'Mine'])->json('id');
        $theirs = $this->as($owner)->postJson("/api/ws/{$ws->id}/tasks", ['title' => 'Theirs'])->json('id');
        $this->as($editor)->deleteJson("/api/tasks/{$theirs}")->assertStatus(403);
        $this->as($editor)->deleteJson("/api/tasks/{$mine}")->assertOk();
        $this->as($owner)->deleteJson("/api/tasks/{$theirs}")->assertOk();
    }
}
