<?php

namespace App\Http\Controllers;

use App\Models\Admin;
use App\Models\Instructor;
use App\Models\User;
use App\Support\AccountContext;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;

class AuthController extends Controller
{
    public function studentLogin(Request $request): JsonResponse
    {
        return $this->login($request, 'web');
    }

    public function studentLogout(Request $request): JsonResponse
    {
        AccountContext::requireAccount();
        abort_unless(AccountContext::type() === 'student', 403, 'Only students can sign out from this endpoint.');

        return $this->logout($request, 'web');
    }

    public function instructorLogin(Request $request): JsonResponse
    {
        return $this->login($request, 'instructor');
    }

    public function adminLogin(Request $request): JsonResponse
    {
        return $this->login($request, 'admin');
    }

    public function instructorLogout(Request $request): JsonResponse
    {
        return $this->logout($request, 'instructor');
    }

    public function adminLogout(Request $request): JsonResponse
    {
        return $this->logout($request, 'admin');
    }

    private function login(Request $request, string $guard): JsonResponse
    {
        $credentials = $request->validate([
            'email' => ['required', 'email'],
            'password' => ['required', 'string'],
        ]);

        if (! Auth::guard($guard)->attempt($credentials)) {
            return response()->json([
                'success' => false,
                'message' => 'The email or password is incorrect.',
                'errors' => [],
            ], 422);
        }

        $account = Auth::guard($guard)->user();
        $allowed = match (true) {
            $account instanceof Admin, $account instanceof User => $account->status === 'active',
            $account instanceof Instructor => $account->status === 'active' && $account->approval_status === 'approved',
            default => false,
        };
        if (! $allowed) {
            Auth::guard($guard)->logout();

            return response()->json([
                'success' => false,
                'message' => match (true) {
                    $account instanceof Instructor => 'Instructor access is available after approval and activation.',
                    $account instanceof User => 'This student account is inactive.',
                    default => 'This administrator account is inactive.',
                },
                'errors' => [],
            ], 403);
        }

        if ($guard === 'web') {
            // AccountContext gives staff guards precedence, so a successful student sign-in
            // must not leave a previously authenticated staff role active in the session.
            Auth::guard('admin')->logout();
            Auth::guard('instructor')->logout();
        }
        $request->session()->regenerate();

        return ApiResponse::success([
            'id' => $account->id,
            'name' => $account->name,
            'role' => $guard === 'web' ? 'student' : $guard,
        ], 'Signed in successfully.');
    }

    private function logout(Request $request, string $guard): JsonResponse
    {
        Auth::guard($guard)->logout();
        $request->session()->invalidate();
        $request->session()->regenerateToken();

        return ApiResponse::success(null, 'Signed out successfully.');
    }
}
