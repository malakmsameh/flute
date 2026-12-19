<?php

namespace App\Http\Middleware;

use App\Models\Admin;
use App\Models\Instructor;
use App\Models\User;
use Closure;
use Illuminate\Auth\AuthenticationException;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Symfony\Component\HttpFoundation\Response;

class EnsureAccountAuthenticated
{
    public function handle(Request $request, Closure $next): Response
    {
        $account = null;
        $selectedGuard = null;

        if ($request->bearerToken()) {
            $account = Auth::guard('sanctum')->user();
            $selectedGuard = 'sanctum';
        } else {
            foreach (['web', 'instructor', 'admin'] as $guard) {
                $candidate = Auth::guard($guard)->user();
                if ($candidate instanceof User || $candidate instanceof Instructor || $candidate instanceof Admin) {
                    $account = $candidate;
                    $selectedGuard = $guard;
                    break;
                }
            }
        }

        if (! $account instanceof User && ! $account instanceof Instructor && ! $account instanceof Admin) {
            throw new AuthenticationException('Unauthenticated.');
        }

        Auth::shouldUse($selectedGuard);
        $request->setUserResolver(static fn (?string $guard = null) => $account);

        return $next($request);
    }
}
