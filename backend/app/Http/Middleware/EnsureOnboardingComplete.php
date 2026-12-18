<?php

namespace App\Http\Middleware;

use App\Models\User;
use App\Support\AccountContext;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class EnsureOnboardingComplete
{
    public function handle(Request $request, Closure $next): Response
    {
        $account = AccountContext::account();

        // Students must finish onboarding before using student features.
        if ($account instanceof User && ! $account->preferredCategories()->exists()) {
            abort(403, 'Please complete onboarding first.');
        }

        return $next($request);
    }
}