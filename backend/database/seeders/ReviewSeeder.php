<?php

namespace Database\Seeders;

use App\Models\Enrollment;
use App\Models\Review;
use Illuminate\Database\Seeder;

class ReviewSeeder extends Seeder
{
    public function run(): void
    {
        $reviewData = [
            'student1@example.com' => [5, 'Clear lessons and excellent practice material.'],
            'student2@example.com' => [4, 'The course is useful and the lessons are easy to follow.'],
            'student3@example.com' => [5, 'A thoughtful course with encouraging instruction.'],
        ];

        Enrollment::query()
            ->with('user:id,email')
            ->whereHas('user', fn ($query) => $query->whereIn('email', array_keys($reviewData)))
            ->whereIn('status', ['active', 'completed'])
            ->get()
            ->each(function (Enrollment $enrollment) use ($reviewData) {
                [$rating, $comment] = $reviewData[$enrollment->user->email];
                Review::query()->updateOrCreate(
                    ['enrollment_id' => $enrollment->id],
                    [
                        'rating' => $rating,
                        'comment' => $comment,
                        'report_reason' => null,
                        'reported_at' => null,
                        'report_status' => 'none',
                        'is_hidden' => false,
                        'moderated_at' => null,
                        'moderated_by_admin_id' => null,
                    ]
                );
            });
    }
}
