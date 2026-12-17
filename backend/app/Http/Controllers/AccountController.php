<?php

namespace App\Http\Controllers;

use App\Models\Admin;
use App\Models\Instructor;
use App\Models\User;
use App\Support\AccountContext;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class AccountController extends Controller
{
    public function session(): JsonResponse
    {
        $account = AccountContext::requireAccount();
        $data = [
            'id' => $account->id,
            'name' => $account->name,
            'role' => AccountContext::type(),
        ];
        if ($account instanceof Instructor) {
            $data['approval_status'] = $account->approval_status;
            $data['status'] = $account->status;
        }

        return ApiResponse::success($data, 'Current account retrieved successfully.');
    }

    public function users(Request $request): JsonResponse
    {
        abort_unless(AccountContext::type() === 'admin', 403, 'Only administrators can view accounts.');
        $query = User::query();
        if ($search = $request->string('search')->toString()) {
            $query->where(fn ($q) => $q->where('name', 'like', "%{$search}%")->orWhere('email', 'like', "%{$search}%"));
        }
        if ($request->filled('status')) {
            $query->where('status', $request->string('status')->toString());
        }

        return ApiResponse::paginated($query->paginate((int) $request->integer('per_page', 15)));
    }

    public function instructors(Request $request): JsonResponse
    {
        abort_unless(AccountContext::type() === 'admin', 403, 'Only administrators can view accounts.');
        $query = Instructor::query()->withCount('courses');
        if ($search = $request->string('search')->toString()) {
            $query->where(fn ($q) => $q->where('name', 'like', "%{$search}%")->orWhere('email', 'like', "%{$search}%"));
        }
        if ($request->filled('status')) {
            $query->where('status', $request->string('status')->toString());
        }
        if ($request->filled('approval_status')) {
            $query->where('approval_status', $request->string('approval_status')->toString());
        }

        return ApiResponse::paginated($query->paginate((int) $request->integer('per_page', 15)));
    }

    public function admins(Request $request): JsonResponse
    {
        abort_unless(AccountContext::type() === 'admin', 403, 'Only administrators can view accounts.');
        $query = Admin::query();
        if ($request->filled('status')) {
            $query->where('status', $request->string('status')->toString());
        }

        return ApiResponse::paginated($query->paginate((int) $request->integer('per_page', 15)));
    }

    public function showUser(User $user): JsonResponse
    {
        abort_unless(AccountContext::type() === 'admin', 403, 'Only administrators can view accounts.');

        return ApiResponse::success($user->loadCount('enrollments'));
    }

    public function showInstructor(Instructor $instructor): JsonResponse
    {
        abort_unless(AccountContext::type() === 'admin', 403, 'Only administrators can view accounts.');

        return ApiResponse::success($instructor->load(['categories'])->loadCount('courses'));
    }

    public function updateUser(Request $request, User $user): JsonResponse
    {
        abort_unless(AccountContext::type() === 'admin', 403, 'Only administrators can manage accounts.');
        $validated = $request->validate([
            'name' => ['sometimes', 'string', 'max:255'],
            'phone' => ['nullable', 'string', 'max:50'],
            'profile_image' => ['nullable', 'string', 'max:2048'],
            'status' => ['sometimes', 'in:active,suspended,inactive'],
        ]);
        $user->update($validated);

        return ApiResponse::success($user->fresh(), 'Student account updated successfully.');
    }

    public function updateInstructor(Request $request, Instructor $instructor): JsonResponse
    {
        abort_unless(AccountContext::type() === 'admin', 403, 'Only administrators can manage accounts.');
        $validated = $request->validate([
            'name' => ['sometimes', 'string', 'max:255'],
            'phone' => ['nullable', 'string', 'max:50'],
            'profile_image' => ['nullable', 'string', 'max:2048'],
            'bio' => ['nullable', 'string'],
            'experience_years' => ['sometimes', 'integer', 'min:0'],
            'qualifications' => ['nullable', 'string'],
            'approval_status' => ['sometimes', 'in:pending,approved,rejected'],
            'status' => ['sometimes', 'in:active,suspended,inactive'],
            'rejection_reason' => ['nullable', 'string'],
        ]);
        if (($validated['approval_status'] ?? null) === 'approved') {
            $validated['approved_by_admin_id'] = AccountContext::account()->id;
            $validated['approved_at'] = now();
            $validated['rejection_reason'] = null;
        }
        $instructor->update($validated);

        return ApiResponse::success($instructor->fresh(), 'Instructor account updated successfully.');
    }

    public function destroyUser(User $user): JsonResponse
    {
        abort_unless(AccountContext::type() === 'admin', 403, 'Only administrators can delete accounts.');
        abort_if($user->enrollments()->exists(), 409, 'Accounts with enrollments cannot be deleted.');
        $user->delete();

        return ApiResponse::success(null, 'Student account deleted successfully.');
    }

    public function destroyInstructor(Instructor $instructor): JsonResponse
    {
        abort_unless(AccountContext::type() === 'admin', 403, 'Only administrators can delete accounts.');
        abort_if($instructor->courses()->exists(), 409, 'Accounts with courses cannot be deleted.');
        $instructor->delete();

        return ApiResponse::success(null, 'Instructor account deleted successfully.');
    }
}
