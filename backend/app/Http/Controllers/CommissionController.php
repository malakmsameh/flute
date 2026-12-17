<?php

namespace App\Http\Controllers;

use App\Models\Commission;
use App\Models\Instructor;
use App\Support\AccountContext;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class CommissionController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $account = AccountContext::account();
        abort_if($account === null, 401, 'Unauthenticated.');
        $query = Commission::with(['instructor:id,name', 'enrollment.course:id,title']);
        if (AccountContext::type() === 'instructor') {
            $query->where('instructor_id', $account->id);
        } elseif (AccountContext::type() !== 'admin') {
            abort(403, 'You are not authorized to view commissions.');
        }
        if ($request->filled('status')) {
            $query->where('status', $request->string('status')->toString());
        }

        return ApiResponse::paginated($query->latest()->paginate((int) $request->integer('per_page', 15)));
    }

    public function show(Commission $commission): JsonResponse
    {
        $account = AccountContext::account();
        abort_unless(AccountContext::type() === 'admin' || (AccountContext::type() === 'instructor' && $account->id === $commission->instructor_id), 403, 'You are not authorized to view this commission.');

        return ApiResponse::success($commission->load(['instructor:id,name', 'enrollment.course:id,title']));
    }

    public function instructorIndex(Instructor $instructor): JsonResponse
    {
        $account = AccountContext::account();
        abort_unless(AccountContext::type() === 'admin' || (AccountContext::type() === 'instructor' && $account->id === $instructor->id), 403, 'You are not authorized to view these commissions.');

        return ApiResponse::success($instructor->commissions()->with('enrollment.course:id,title')->get());
    }
}
