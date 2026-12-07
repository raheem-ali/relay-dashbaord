<?php

namespace Database\Seeders;

use App\Models\Account;
use App\Models\Task;
use App\Models\TaskList;
use App\Models\Usage;
use App\Models\User;
use App\Models\WhatsappMessage;
use App\Models\Workspace;
use App\Services\Social\DummyProvider;
use App\Services\UsageService;
use Illuminate\Database\Seeder;
use Illuminate\Support\Str;

/** Demo data. Agency logins use password "password". The super admin comes from SUPERADMIN_* in .env. */
class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        $sa = config('relay.superadmin');
        User::create(['name' => $sa['name'], 'email' => $sa['email'], 'password' => $sa['password'], 'role' => 'superadmin', 'account_id' => null]);

        $account = Account::create(['name' => 'Northwind Agency', 'type' => 'agency', 'plan' => 'starter']);
        $owner = $account->users()->create(['name' => 'Dana Owner', 'email' => 'owner@relay.test', 'password' => 'password', 'role' => 'owner', 'phone' => '15550100001']);
        $manager = $account->users()->create(['name' => 'Karim Manager', 'email' => 'manager@relay.test', 'password' => 'password', 'role' => 'manager', 'phone' => '15550100002']);
        $editor = $account->users()->create(['name' => 'Lee Editor', 'email' => 'editor@relay.test', 'password' => 'password', 'role' => 'editor', 'phone' => '15550100003']);
        Usage::create(['account_id' => $account->id, 'month' => UsageService::month(), 'ai_used' => 37]);

        // A second, suspended agency so the super admin console has something to switch.
        $other = Account::create(['name' => 'Solo Studio', 'type' => 'solo', 'plan' => 'solo']);
        $other->users()->create(['name' => 'Priya Solo', 'email' => 'solo@relay.test', 'password' => 'password', 'role' => 'owner']);
        $other->workspaces()->create(['name' => 'Studio Priya', 'brand' => ['tone' => 'bold', 'offer' => '', 'audience' => '', 'hashtags' => [], 'banned' => []], 'portal_token' => Str::random(24)]);

        $clients = [
            ['Bloom Florist', 'flower', ['tone' => 'friendly', 'offer' => 'Free delivery in town', 'audience' => 'Local gift buyers', 'hashtags' => ['flowers', 'spring'], 'banned' => ['cheap', 'guaranteed']], '120363000000000001@g.us'],
            ['Fika Coffee', 'coffee', ['tone' => 'friendly', 'offer' => 'Second cup half price after 3pm', 'audience' => 'Remote workers and students', 'hashtags' => ['coffee', 'fika'], 'banned' => ['best coffee in town']], null],
            ['Leaf & Lane', 'plant', ['tone' => 'professional', 'offer' => 'Free repotting this month', 'audience' => 'First-time plant owners', 'hashtags' => ['houseplants'], 'banned' => ['miracle']], null],
        ];
        $dummy = new DummyProvider();

        foreach ($clients as [$name, $art, $brand, $group]) {
            $ws = Workspace::create(['account_id' => $account->id, 'name' => $name, 'brand' => $brand, 'portal_token' => Str::random(24), 'need_approval' => true, 'whatsapp_group_id' => $group]);
            foreach (array_keys(config('relay.networks')) as $network) {
                $ws->connections()->create($dummy->connect($ws, $network, 'seed', 'seed') + ['network' => $network, 'connected_by' => $owner->id]);
            }
            $networks = [['Instagram', 'Facebook'], ['LinkedIn'], ['X', 'Instagram'], ['TikTok']];
            $media = fn ($n) => in_array('Instagram', $n) || in_array('TikTok', $n) || in_array('LinkedIn', $n) || in_array('Facebook', $n) ? ["art:{$art}"] : [];

            for ($i = 6; $i >= 1; $i--) {
                $n = $networks[$i % 4];
                $ws->posts()->create(['user_id' => $editor->id, 'text' => "Sample published post #{$i} for {$name}. {$brand['offer']}.", 'networks' => $n, 'media' => $media($n), 'scheduled_at' => now()->subDays($i)->setTime(10, 0), 'status' => 'published', 'metrics' => ['reach' => 600 + $i * 210 + strlen($name) * 12, 'likes' => 24 + $i * 17]]);
            }
            foreach ([[1, 9, $manager], [2, 12, $manager], [3, 17, $owner]] as [$d, $h, $u]) {
                $n = $networks[$d % 4];
                $ws->posts()->create(['user_id' => $u->id, 'text' => "Coming up at {$name}: {$brand['offer']}. Tell a friend!", 'networks' => $n, 'media' => $media($n), 'scheduled_at' => now()->addDays($d)->setTime($h, 0), 'status' => 'scheduled']);
            }
            $ws->posts()->create(['user_id' => $editor->id, 'text' => "New this week at {$name}. Tell us what you think!", 'networks' => ['Instagram'], 'media' => ["art:{$art}"], 'scheduled_at' => now()->addDays(2)->setTime(15, 0), 'status' => 'pending']);
            $ws->posts()->create(['user_id' => $editor->id, 'text' => 'Draft idea: a behind the scenes photo.', 'networks' => ['Facebook'], 'status' => 'draft']);

            $ws->messages()->create(['network' => 'Instagram', 'sender_name' => 'Amal', 'text' => 'Do you deliver on Sundays?', 'received_at' => now()->subHours(3)]);
            $ws->messages()->create(['network' => 'Facebook', 'sender_name' => 'Joe', 'text' => 'Is the current offer still on?', 'received_at' => now()->subHours(1)]);
            $ws->messages()->create(['network' => 'X', 'sender_name' => 'Sam', 'text' => 'Thanks, it arrived!', 'reply' => 'Glad to hear it, Sam!', 'received_at' => now()->subDay()]);

            // Task board
            $lists = [];
            foreach ([['To do', false], ['In progress', false], ['Review', false], ['Done', true]] as $i => [$ln, $done]) {
                $lists[$ln] = $ws->taskLists()->create(['name' => $ln, 'position' => $i, 'is_done' => $done]);
            }
            $mk = fn ($list, $title, $assignee, $due, $pri = 'normal', $labels = [], $desc = null, $doneAt = null) => $ws->tasks()->create(['task_list_id' => $lists[$list]->id, 'title' => $title, 'description' => $desc, 'assignee_id' => $assignee?->id, 'created_by' => $owner->id, 'due_at' => $due, 'priority' => $pri, 'labels' => $labels, 'checklist' => [], 'position' => (int) $lists[$list]->tasks()->max('position') + 1, 'completed_at' => $doneAt]);
            $mk('To do', "Shoot photos for {$name} spring campaign", $editor, now()->subHours(5), 'high', ['Content'], 'Natural light, five product shots and two behind the scenes.');
            $mk('To do', 'Reply to this week\'s comments', $manager, now()->addHours(20), 'normal', ['Community']);
            $mk('To do', 'Plan next month\'s content calendar', $manager, now()->addDays(5), 'normal', ['Planning']);
            $mk('In progress', 'Write the newsletter intro', $editor, now()->addDays(1)->setTime(12, 0), 'urgent', ['Email']);
            $mk('Review', 'Approve the brand guidelines update', $owner, now()->addDays(3), 'low', ['Brand']);
            $mk('Done', 'Set up social profiles', $manager, now()->subDays(4), 'normal', ['Setup'], null, now()->subDays(3));
        }

        $bloom = Workspace::where('name', 'Bloom Florist')->first();
        $t = Task::where('workspace_id', $bloom->id)->where('title', 'like', 'Shoot photos%')->first();
        WhatsappMessage::create(['workspace_id' => $bloom->id, 'user_id' => $editor->id, 'task_id' => $t->id, 'direction' => 'out', 'chat_id' => '15550100003', 'sender' => 'Relay AI', 'body' => 'Hi Lee, your task "'.$t->title.'" for Bloom Florist (#'.$t->id.') is still pending. It was due today and is overdue.'."\n".'Reply "done", "after 1 day", "tomorrow" or "delete".', 'status' => 'simulated', 'intent' => 'reminder']);

        foreach ([[$owner, 'Created the account'], [$owner, 'Invited Karim Manager as manager'], [$owner, 'Invited Lee Editor as editor'], [$manager, 'Updated the brand brain of Bloom Florist'], [$editor, 'Queued a post (pending) for Fika Coffee']] as $i => [$u, $a]) {
            $account->logs()->create(['user_id' => $u->id, 'action' => $a, 'created_at' => now()->subMinutes(120 - $i * 20)]);
        }
    }
}
