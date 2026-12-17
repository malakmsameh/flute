<?php

namespace App\Http\Controllers;

use App\Support\AccountContext;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\DB;

class NotificationController extends Controller
{
    public function index(): JsonResponse
    {
        $account = AccountContext::requireAccount();
        $notifications = DB::table('notifications')
            ->where('notifiable_type', get_class($account))
            ->where('notifiable_id', $account->id)
            ->orderByDesc('created_at')
            ->paginate(15);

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
        DB::table('notifications')->where('id', $row->id)->update(['read_at' => now()]);

        return ApiResponse::success(DB::table('notifications')->where('id', $row->id)->first(), 'Notification marked as read.');
    }

    public function markAllRead(): JsonResponse
    {
        $account = AccountContext::requireAccount();
        DB::table('notifications')->where('notifiable_type', get_class($account))->where('notifiable_id', $account->id)->update(['read_at' => now()]);

        return ApiResponse::success(null, 'All notifications marked as read.');
    }

    public function destroy(string $notification): JsonResponse
    {
        $account = AccountContext::requireAccount();
        $row = $this->findOwned($account, $notification);
        DB::table('notifications')->where('id', $row->id)->delete();

        return ApiResponse::success(null, 'Notification deleted successfully.');
    }

    private function findOwned(object $account, string $id): object
    {
        $row = DB::table('notifications')->where('id', $id)->where('notifiable_type', get_class($account))->where('notifiable_id', $account->id)->first();
        abort_if($row === null, 404, 'Resource not found.');

        return $row;
    }
}
