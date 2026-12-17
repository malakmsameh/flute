<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('categories', function (Blueprint $table) {
            $table->string('category_type')->default('instrument')->index();
            $table->string('name_ar')->nullable();
            $table->string('name_en')->nullable();
            $table->text('description_ar')->nullable();
            $table->text('description_en')->nullable();
        });

        Schema::table('courses', function (Blueprint $table) {
            $table->string('title_ar')->nullable();
            $table->string('title_en')->nullable();
            $table->text('description_ar')->nullable();
            $table->text('description_en')->nullable();
            $table->string('source_locale', 2)->default('ar');
            $table->string('translation_status')->default('not_requested');
            $table->boolean('is_featured')->default(false)->index();
            $table->timestamp('submitted_at')->nullable();
            $table->timestamp('reviewed_at')->nullable();
            $table->foreignId('reviewed_by_admin_id')->nullable()->constrained('admins')->nullOnDelete();
            $table->text('admin_feedback')->nullable();
        });

        Schema::table('lessons', function (Blueprint $table) {
            $table->string('source_locale', 2)->default('ar');
            $table->string('title_ar')->nullable();
            $table->string('title_en')->nullable();
            $table->text('description_ar')->nullable();
            $table->text('description_en')->nullable();
            $table->longText('content_ar')->nullable();
            $table->longText('content_en')->nullable();
            $table->json('learning_objectives_ar')->nullable();
            $table->json('learning_objectives_en')->nullable();
            $table->string('translation_status')->default('not_requested');
        });
    }

    public function down(): void
    {
        Schema::table('lessons', function (Blueprint $table) {
            $table->dropColumn([
                'source_locale', 'title_ar', 'title_en', 'description_ar', 'description_en',
                'content_ar', 'content_en', 'learning_objectives_ar', 'learning_objectives_en', 'translation_status',
            ]);
        });

        Schema::table('courses', function (Blueprint $table) {
            $table->dropConstrainedForeignId('reviewed_by_admin_id');
            $table->dropColumn([
                'title_ar', 'title_en', 'description_ar', 'description_en', 'source_locale',
                'translation_status', 'is_featured', 'submitted_at', 'reviewed_at', 'admin_feedback',
            ]);
        });

        Schema::table('categories', function (Blueprint $table) {
            $table->dropColumn(['category_type', 'name_ar', 'name_en', 'description_ar', 'description_en']);
        });
    }
};
