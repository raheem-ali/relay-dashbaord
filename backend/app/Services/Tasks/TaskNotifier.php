<?php

namespace App\Services\Tasks;

use App\Models\Task;
use App\Models\User;
use App\Services\Whatsapp\WhatsappService;

/** Tells people on WhatsApp when a task is assigned and nags about open ones as they get close to expiring. */
class TaskNotifier
{
    public function __construct(private WhatsappService $wa) {}

    private function fmt(?\Carbon\Carbon $d): string
    {
        return $d ? $d->format('D, M j, g:i A') : 'with no deadline';
    }

    public function assigned(Task $task, ?User $by): void
    {
        $task->loadMissing('workspace', 'assignee');
        $u = $task->assignee;
        if (! $u?->phone || ! $task->workspace->ai_assistant || ! $task->workspace->is_active) {
            return;
        }
        $when = $task->due_at ? "It expires {$this->fmt($task->due_at)}." : 'It has no deadline yet.';
        $who = $by ? "{$by->name} assigned" : 'You were assigned';
        $this->wa->send($u->phone, "Hi ".strtok($u->name, ' ').", {$who} you a task for {$task->workspace->name} (#{$task->id}):\n\"{$task->title}\"\n{$when}\nReply \"done\", \"after 2 days\", \"tomorrow\" or \"delete\" any time.", $task->workspace, $u, $task, 'assigned');
    }

    /** Sends reminders for open tasks that are due soon or overdue. Returns how many tasks were chased. */
    public function runReminders(?int $workspaceId = null, bool $force = false): int
    {
        $cfg = config('relay.tasks'); $n = 0;
        Task::whereNull('completed_at')->whereNotNull('due_at')->where('due_at', '<=', now()->addHours($cfg['soon_hours']))
            ->when($workspaceId, fn ($q) => $q->where('workspace_id', $workspaceId))
            ->when(! $force, fn ($q) => $q->where(fn ($q) => $q->whereNull('remind_at')->orWhere('remind_at', '<=', now()))
                ->where(fn ($q) => $q->whereNull('last_reminded_at')->orWhere('last_reminded_at', '<=', now()->subHours($cfg['remind_every_hours']))))
            ->whereHas('workspace', fn ($q) => $q->where('is_active', true)->where('ai_assistant', true)->whereHas('account', fn ($a) => $a->where('status', 'active')))
            ->with(['workspace', 'assignee'])->orderBy('due_at')->limit(100)->get()
            ->each(function (Task $t) use (&$n) {
                $overdue = $t->due_at->lt(now());
                $when = $overdue ? "was due {$this->fmt($t->due_at)} and is overdue" : "expires {$this->fmt($t->due_at)}";
                $sent = false;
                if ($t->assignee?->phone) {
                    $this->wa->send($t->assignee->phone, 'Hi '.strtok($t->assignee->name, ' ').", your task \"{$t->title}\" for {$t->workspace->name} (#{$t->id}) is still pending. It {$when}.\nReply \"done\", \"after 1 day\", \"tomorrow\" or \"delete\".", $t->workspace, $t->assignee, $t, 'reminder');
                    $sent = true;
                }
                if ($t->workspace->whatsapp_group_id) {
                    $who = $t->assignee ? "assigned to {$t->assignee->name}" : 'unassigned';
                    $this->wa->send($t->workspace->whatsapp_group_id, "{$t->workspace->name}: \"{$t->title}\" is pending (#{$t->id}, {$who}). It {$when}.\nManager: reply \"after 1 day\", \"tomorrow\" or \"delete\" and I will update the board.", $t->workspace, null, $t, 'reminder');
                    $sent = true;
                }
                if ($sent) {
                    $t->update(['last_reminded_at' => now(), 'reminder_count' => $t->reminder_count + 1]);
                    $n++;
                }
            });

        return $n;
    }
}
