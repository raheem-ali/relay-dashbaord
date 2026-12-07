<?php

namespace App\Console\Commands;

use App\Services\Tasks\TaskNotifier;
use Illuminate\Console\Command;

class SendTaskReminders extends Command
{
    protected $signature = 'relay:task-reminders';

    protected $description = 'WhatsApp reminders for open tasks that are due soon or overdue';

    public function handle(TaskNotifier $notifier): int
    {
        $this->info('Chased '.$notifier->runReminders().' task(s).');

        return self::SUCCESS;
    }
}
