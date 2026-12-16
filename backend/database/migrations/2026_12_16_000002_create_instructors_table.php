<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('instructors', function (Blueprint $table) {
            $table->id();
            $table->string('name');
            $table->string('email')->unique();
            $table->string('password');
            $table->rememberToken();
            $table->string('phone')->nullable();
            $table->string('profile_image')->nullable();
            $table->text('bio')->nullable();
            $table->unsignedInteger('experience_years')->default(0);
            $table->text('qualifications')->nullable();
            $table->string('approval_status')->default('pending');
            $table->string('status')->default('active');
            $table->foreignId('approved_by_admin_id')->nullable();
            $table->timestamp('approved_at')->nullable();
            $table->text('rejection_reason')->nullable();
            $table->timestamps();

            $table->foreign('approved_by_admin_id')->references('id')->on('admins')->nullOnDelete();
            $table->index(['approval_status', 'status']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('instructors');
    }
};
