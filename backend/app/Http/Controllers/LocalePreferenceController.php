<?php

namespace App\Http\Controllers;

use App\Support\LocalePreference;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class LocalePreferenceController extends Controller
{
    public function show(Request $request): JsonResponse
    {
        $account = LocalePreference::account();
        $locale = $account?->preferredLocale();

        if (! LocalePreference::isSupported($locale)) {
            $locale = $request->hasSession()
                ? $request->session()->get('locale', config('app.locale', 'ar'))
                : app()->getLocale();
        }

        return response()->json([
            'locale' => LocalePreference::isSupported($locale) ? $locale : 'ar',
            'authenticated' => $account !== null,
        ]);
    }

    public function update(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'locale' => ['required', 'string', 'in:ar,en'],
        ]);

        $locale = $validated['locale'];
        $account = LocalePreference::account();

        if ($account && $account->preferred_locale !== $locale) {
            $account->forceFill(['preferred_locale' => $locale])->save();
        }

        if ($request->hasSession()) {
            $request->session()->put('locale', $locale);
        }

        app()->setLocale($locale);

        return response()->json([
            'locale' => $locale,
            'authenticated' => $account !== null,
        ])->header('Content-Language', $locale);
    }
}
