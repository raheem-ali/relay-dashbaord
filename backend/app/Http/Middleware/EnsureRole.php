<?php

namespace App\Http\Middleware;

use App\Exceptions\ApiException;
use Closure;
use Illuminate\Http\Request;

class EnsureRole
{
    public function handle(Request $request, Closure $next, string ...$roles)
    {
        $role = $request->user()?->role;
        if ($role !== 'superadmin' && ! in_array($role, $roles, true)) { // the super admin can do anything
            throw ApiException::forbidden();
        }

        return $next($request);
    }
}
