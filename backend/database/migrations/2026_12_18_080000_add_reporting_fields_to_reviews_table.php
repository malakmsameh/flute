<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('reviews', function (Blueprint $table) {
            $table->text('report_reason')->nullable();
            $table->timestamp('reported_at')->nullable();
            $table->string('report_status')->default('none');
            $table->boolean('is_hidden')->default(false);
            $table->timestamp('moderated_at')->nullable();
            $table->foreignId('moderated_by_admin_id')->nullable()->constrained('admins')->nullOnDelete();
            $table->index(['report_status', 'reported_at']);
        });
    }

    public function down(): void
    {
        Schema::table('reviews', function (Blueprint $table) {
            $table->dropIndex(['report_status', 'reported_at']);
            $table->dropForeign(['moderated_by_admin_id']);
            $table->dropColumn([
                'report_reason',
                'reported_at',
                'report_status',
                'is_hidden',
                'moderated_at',
                'moderated_by_admin_id',
            ]);
        });
    }
};
