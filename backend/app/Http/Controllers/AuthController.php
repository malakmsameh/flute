<?php

namespace App\Http\Controllers;

use App\Models\Admin;
use App\Models\Instructor;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;

class AuthController extends Controller
{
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
        $allowed = $account instanceof Admin
            ? $account->status === 'active'
            : ($account instanceof Instructor && $account->status === 'active' && $account->approval_status === 'approved');
        if (! $allowed) {
            Auth::guard($guard)->logout();

            return response()->json([
                'success' => false,
                'message' => $account instanceof Instructor
                    ? 'Instructor access is available after approval and activation.'
                    : 'This administrator account is inactive.',
                'errors' => [],
            ], 403);
        }

        $request->session()->regenerate();

        return ApiResponse::success([
            'id' => $account->id,
            'name' => $account->name,
            'role' => $guard,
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
