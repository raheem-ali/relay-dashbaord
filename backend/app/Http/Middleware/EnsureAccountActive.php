<?php

namespace App\Http\Middleware;

use App\Exceptions\ApiException;
use Closure;
use Illuminate\Http\Request;

/** Blocks people whose login or whole account was switched off by the super admin. */
class EnsureAccountActive
{
    public function handle(Request $request, Closure $next)
    {
        $u = $request->user();
        if ($u && ! $u->isSuper()) {
            if (! $u->is_active) {
                throw new ApiException('Your login has been switched off. Contact support.', 403);
            }
            if ($u->account && ! $u->account->isActive()) {
                throw new ApiException('This account is suspended'.($u->account->suspended_reason ? ': '.$u->account->suspended_reason : '.').' Contact support.', 403);
            }
        }

        return $next($request);
    }
}
