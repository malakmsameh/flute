<?php

namespace App\Http\Controllers;

use App\Support\AccountContext;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class NotificationController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $account = AccountContext::requireAccount();
        $filters = $request->validate([
            'per_page' => ['sometimes', 'integer', 'min:1', 'max:100'],
            'page' => ['sometimes', 'integer', 'min:1'],
        ]);
        $notifications = $account->notifications()
            ->latest()
            ->paginate($filters['per_page'] ?? 10);

        return ApiResponse::paginated($notifications);
    }

    public function show(string $notification): JsonResponse
    {
        $account = AccountContext::requireAccount();
        $row = $this->findOwned($account, $notification);

        return ApiResponse::success($row);
    }

    public function markRead(string $notification): JsonResponse
    {
        $account = AccountContext::requireAccount();
        $row = $this->findOwned($account, $notification);
        $row->markAsRead();

        return ApiResponse::success($row->fresh(), 'Notification marked as read.');
    }

    public function markAllRead(): JsonResponse
    {
        $account = AccountContext::requireAccount();
        $account->unreadNotifications()->update(['read_at' => now()]);

        return ApiResponse::success(null, 'All notifications marked as read.');
    }

    public function destroy(string $notification): JsonResponse
    {
        $account = AccountContext::requireAccount();
        $row = $this->findOwned($account, $notification);
        $row->delete();

        return ApiResponse::success(null, 'Notification deleted successfully.');
    }

    private function findOwned(object $account, string $id): object
    {
        return $account->notifications()->whereKey($id)->firstOrFail();
    }
}
