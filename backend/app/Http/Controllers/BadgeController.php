<?php

namespace App\Http\Controllers;

use App\Models\Badge;
use App\Models\User;
use App\Support\AccountContext;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class BadgeController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $query = Badge::query();
        if ($search = $request->string('search')->toString()) {
            $query->where('name', 'like', "%{$search}%");
        }

        return ApiResponse::paginated($query->paginate((int) $request->integer('per_page', 15)));
    }

    public function store(Request $request): JsonResponse
    {
        abort_unless(AccountContext::type() === 'admin', 403, 'Only administrators can manage badges.');
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255', 'unique:badges,name'],
            'description' => ['nullable', 'string'],
            'image' => ['nullable', 'string', 'max:2048'],
            'criteria' => ['required', 'string'],
        ]);
        $badge = Badge::create($validated);

        return ApiResponse::success($badge, 'Badge created successfully.', 201);
    }

    public function show(Badge $badge): JsonResponse
    {
        return ApiResponse::success($badge);
    }

    public function update(Request $request, Badge $badge): JsonResponse
    {
        abort_unless(AccountContext::type() === 'admin', 403, 'Only administrators can manage badges.');
        $validated = $request->validate([
            'name' => ['sometimes', 'string', 'max:255', 'unique:badges,name,'.$badge->id],
            'description' => ['nullable', 'string'],
            'image' => ['nullable', 'string', 'max:2048'],
            'criteria' => ['sometimes', 'string'],
        ]);
        $badge->update($validated);

        return ApiResponse::success($badge->fresh(), 'Badge updated successfully.');
    }

    public function destroy(Badge $badge): JsonResponse
    {
        abort_unless(AccountContext::type() === 'admin', 403, 'Only administrators can manage badges.');
        abort_if($badge->users()->exists(), 409, 'Badges with awarded records cannot be deleted.');
        $badge->delete();

        return ApiResponse::success(null, 'Badge deleted successfully.');
    }

    public function studentBadges(User $student): JsonResponse
    {
        $account = AccountContext::account();
        abort_unless(AccountContext::type() === 'admin' || (AccountContext::type() === 'student' && $account->id === $student->id), 403, 'You can only access your own badges.');

        return ApiResponse::success($student->badges()->get());
    }

    public function award(Request $request, User $student): JsonResponse
    {
        abort_unless(AccountContext::type() === 'admin', 403, 'Only administrators or system operations can award badges.');
        $validated = $request->validate([
            'badge_id' => ['required', 'integer', 'exists:badges,id'],
            'earned_at' => ['nullable', 'date'],
        ]);
        abort_if($student->badges()->whereKey($validated['badge_id'])->exists(), 422, 'The student already has this badge.');
        $student->badges()->attach($validated['badge_id'], ['earned_at' => $validated['earned_at'] ?? now()]);

        return ApiResponse::success($student->badges()->whereKey($validated['badge_id'])->first(), 'Badge awarded successfully.', 201);
    }

    public function removeAward(User $student, Badge $badge): JsonResponse
    {
        abort_unless(AccountContext::type() === 'admin', 403, 'Only administrators or system operations can remove badge awards.');
        $student->badges()->detach($badge->id);

        return ApiResponse::success(null, 'Badge award removed successfully.');
    }
}
