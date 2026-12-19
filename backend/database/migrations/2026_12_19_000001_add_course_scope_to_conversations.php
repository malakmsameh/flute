<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (! Schema::hasColumn('conversations', 'course_id')) {
            Schema::table('conversations', function (Blueprint $table) {
                $table->foreignId('course_id')->nullable()->after('id')->constrained()->cascadeOnDelete();
            });
        }

        // MySQL requires a standalone user_id index before replacing the old
        // composite unique index that currently supports the user foreign key.
        if (! Schema::hasIndex('conversations', 'conversations_user_id_index')) {
            Schema::table('conversations', function (Blueprint $table) {
                $table->index('user_id');
            });
        }

        if (Schema::hasIndex('conversations', 'conversations_user_id_instructor_id_unique')) {
            Schema::table('conversations', function (Blueprint $table) {
                $table->dropUnique('conversations_user_id_instructor_id_unique');
            });
        }

        if (! Schema::hasIndex('conversations', 'conversations_course_id_user_id_unique')) {
            Schema::table('conversations', function (Blueprint $table) {
                $table->unique(['course_id', 'user_id']);
            });
        }
    }

    public function down(): void
    {
        $hasMultipleCoursesPerInstructor = DB::table('conversations')
            ->select('user_id', 'instructor_id')
            ->groupBy('user_id', 'instructor_id')
            ->havingRaw('COUNT(*) > 1')
            ->exists();

        if ($hasMultipleCoursesPerInstructor) {
            throw new RuntimeException('Cannot roll back course chat scope while a student has multiple course conversations with one instructor.');
        }

        if (Schema::hasIndex('conversations', 'conversations_course_id_user_id_unique')) {
            Schema::table('conversations', function (Blueprint $table) {
                $table->dropUnique('conversations_course_id_user_id_unique');
            });
        }

        if (Schema::hasColumn('conversations', 'course_id')) {
            Schema::table('conversations', function (Blueprint $table) {
                $table->dropConstrainedForeignId('course_id');
            });
        }

        if (! Schema::hasIndex('conversations', 'conversations_user_id_instructor_id_unique')) {
            Schema::table('conversations', function (Blueprint $table) {
                $table->unique(['user_id', 'instructor_id']);
            });
        }

        if (Schema::hasIndex('conversations', 'conversations_user_id_index')) {
            Schema::table('conversations', function (Blueprint $table) {
                $table->dropIndex('conversations_user_id_index');
            });
        }
    }
};
