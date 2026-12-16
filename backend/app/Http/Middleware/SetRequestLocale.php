<?php

namespace App\Http\Middleware;

use App\Support\LocalePreference;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class SetRequestLocale
{
    public function handle(Request $request, Closure $next): Response
    {
        $account = LocalePreference::account();
        $locale = $account?->preferredLocale();

        if (! LocalePreference::isSupported($locale)) {
            $requestedLocale = $request->header('X-Locale');
            $sessionLocale = $request->hasSession()
                ? $request->session()->get('locale')
                : null;

            $locale = LocalePreference::isSupported($requestedLocale)
                ? $requestedLocale
                : (LocalePreference::isSupported($sessionLocale) ? $sessionLocale : config('app.locale', 'ar'));
        }

        if (! LocalePreference::isSupported($locale)) {
            $locale = 'ar';
        }

        app()->setLocale($locale);

        if (! $account && $request->hasSession()) {
            $request->session()->put('locale', $locale);
        }

        $response = $next($request);
        $responseLocale = $response->headers->get('Content-Language');
        $response->headers->set(
            'Content-Language',
            LocalePreference::isSupported($responseLocale) ? $responseLocale : $locale
        );

        return $response;
    }
}
