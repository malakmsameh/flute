<?php

namespace Database\Seeders;

use App\Models\Review;
use Illuminate\Database\Seeder;

class ReviewReportSeeder extends Seeder
{
    public function run(): void
    {
        $reports = [
            'student2@example.com' => 'This review appears to include unrelated promotional content.',
            'student3@example.com' => 'Please check this review for personal information.',
        ];

        foreach ($reports as $email => $reason) {
            $review = Review::query()
                ->whereHas('enrollment.user', fn ($query) => $query->where('email', $email))
                ->first();

            if (! $review) {
                continue;
            }

            $review->update([
                'report_reason' => $reason,
                'reported_at' => now()->subDays($email === 'student2@example.com' ? 2 : 1),
                'report_status' => 'pending',
                'is_hidden' => false,
                'moderated_at' => null,
                'moderated_by_admin_id' => null,
            ]);
        }
    }
}
