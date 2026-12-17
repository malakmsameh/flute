<?php

namespace App\Http\Controllers;

use App\Models\Payment;
use App\Models\User;
use App\Support\AccountContext;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class PaymentController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $account = AccountContext::account();
        abort_if($account === null, 401, 'Unauthenticated.');
        $query = Payment::query()->with(['enrollment.user:id,name,email', 'enrollment.course:id,title,instructor_id']);
        if (AccountContext::type() === 'student') {
            $query->whereHas('enrollment', fn ($q) => $q->where('user_id', $account->id));
        } elseif (AccountContext::type() === 'instructor') {
            $query->whereHas('enrollment.course', fn ($q) => $q->where('instructor_id', $account->id));
        }
        if ($request->filled('status')) {
            $query->where('status', $request->string('status')->toString());
        }

        return ApiResponse::paginated($query->latest()->paginate((int) $request->integer('per_page', 15)));
    }

    public function show(Payment $payment): JsonResponse
    {
        $account = AccountContext::account();
        abort_if($account === null, 401, 'Unauthenticated.');
        $allowed = AccountContext::type() === 'admin'
            || (AccountContext::type() === 'student' && $payment->enrollment->user_id === $account->id)
            || (AccountContext::type() === 'instructor' && $payment->enrollment->course->instructor_id === $account->id);
        abort_unless($allowed, 403, 'You are not authorized to view this payment.');

        return ApiResponse::success($payment->load(['enrollment.user:id,name,email', 'enrollment.course:id,title,instructor_id']));
    }

    public function studentHistory(User $student): JsonResponse
    {
        $account = AccountContext::account();
        abort_unless(AccountContext::type() === 'admin' || (AccountContext::type() === 'student' && $account->id === $student->id), 403, 'You can only access your own payment history.');
        $payments = Payment::whereHas('enrollment', fn ($q) => $q->where('user_id', $student->id))->with('enrollment.course:id,title')->latest()->get();

        return ApiResponse::success($payments);
    }
}
