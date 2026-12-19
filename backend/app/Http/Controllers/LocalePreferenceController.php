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
        if ($request->hasSession()) {
            $request->session()->put('locale', 'ar');
        }

        app()->setLocale('ar');

        return response()->json([
            'locale' => 'ar',
            'authenticated' => $account !== null,
        ]);
    }

    public function update(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'locale' => ['required', 'string', 'in:ar'],
        ]);

        $locale = 'ar';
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
