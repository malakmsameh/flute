<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        foreach (['users', 'instructors', 'admins'] as $tableName) {
            Schema::table($tableName, function (Blueprint $table) {
                $table->string('preferred_locale', 2)->default('ar');
            });
        }
    }

    public function down(): void
    {
        foreach (['users', 'instructors', 'admins'] as $tableName) {
            Schema::table($tableName, function (Blueprint $table) {
                $table->dropColumn('preferred_locale');
            });
        }
    }
};
