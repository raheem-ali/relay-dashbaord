<?php

namespace App\Console\Commands;

use App\Models\User;
use Illuminate\Console\Command;

class MakeSuperAdmin extends Command
{
    protected $signature = 'relay:super-admin {--email=} {--password=} {--name=}';

    protected $description = 'Create or reset the platform super admin (defaults come from SUPERADMIN_* in .env)';

    public function handle(): int
    {
        $c = config('relay.superadmin');
        $email = strtolower($this->option('email') ?: $c['email']);
        $user = User::updateOrCreate(['email' => $email], ['name' => $this->option('name') ?: $c['name'], 'password' => $this->option('password') ?: $c['password'], 'role' => 'superadmin', 'account_id' => null, 'is_active' => true]);
        $this->info("Super admin ready: {$user->email}");

        return self::SUCCESS;
    }
}
