<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    public function up(): void
    {
        foreach (['users', 'instructors', 'admins'] as $table) {
            DB::table($table)->where(function ($query) {
                $query->whereNull('preferred_locale')->orWhere('preferred_locale', '!=', 'ar');
            })->update(['preferred_locale' => 'ar']);
        }
    }

    public function down(): void
    {
        // Keep Arabic preferences on rollback; restoring former language settings
        // would reintroduce a locale that this Arabic-only application no longer supports.
    }
};
