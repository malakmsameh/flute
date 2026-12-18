<?php

namespace App\Http\Controllers;

use App\Models\Admin;
use App\Models\Course;
use App\Models\Enrollment;
use App\Models\Instructor;
use App\Models\Payment;
use App\Models\Review;
use App\Models\User;
use App\Support\AccountContext;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;

class AdminDashboardController extends Controller
{
    public function show(): JsonResponse
    {
        $admin = AccountContext::account();
        abort_unless(AccountContext::type() === 'admin' && $admin instanceof Admin, 403, 'Only administrators can view the platform dashboard.');
        abort_unless($admin->status === 'active', 403, 'Administrator account must be active.');

        $revenueByCurrency = Payment::query()
            ->where('status', 'completed')
            ->selectRaw('currency, SUM(amount) as total')
            ->groupBy('currency')
            ->orderBy('currency')
            ->get()
            ->map(fn ($payment) => [
                'currency' => $payment->currency,
                'total' => round((float) $payment->total, 2),
            ])
            ->values();

        return ApiResponse::success([
            'users' => [
                'total' => User::query()->count(),
                'active' => User::query()->where('status', 'active')->count(),
            ],
            'instructors' => [
                'total' => Instructor::query()->count(),
                'pending' => Instructor::query()->where('approval_status', 'pending')->count(),
                'approved' => Instructor::query()->where('approval_status', 'approved')->where('status', 'active')->count(),
            ],
            'courses' => [
                'total' => Course::query()->count(),
                'published' => Course::query()->where('status', 'published')->count(),
                'pending_review' => Course::query()->where('status', 'pending_review')->count(),
            ],
            'enrollments' => [
                'total' => Enrollment::query()->count(),
                'active' => Enrollment::query()->whereIn('status', ['active', 'completed'])->count(),
            ],
            'payments' => [
                'total' => Payment::query()->count(),
                'completed' => Payment::query()->where('status', 'completed')->count(),
                'revenue_by_currency' => $revenueByCurrency,
            ],
            'pending_review_reports' => Review::query()->where('report_status', 'pending')->count(),
        ]);
    }
}
