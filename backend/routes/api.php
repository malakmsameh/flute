<?php

use App\Http\Controllers\LocalePreferenceController;
use Illuminate\Support\Facades\Route;

Route::middleware('web')->prefix('preferences')->group(function () {
    Route::get('/locale', [LocalePreferenceController::class, 'show']);
    Route::put('/locale', [LocalePreferenceController::class, 'update']);
});
