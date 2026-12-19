<?php

namespace App\Http\Controllers;

use App\Models\Admin;
use App\Models\Instructor;
use App\Models\User;
use App\Support\AccountContext;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Password;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;
use Illuminate\Support\Str;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Storage;

class AuthController extends Controller
{
    public function studentLogin(Request $request): JsonResponse
    {
        return $this->sessionLogin($request, 'web');
    }

    public function studentLogout(Request $request): JsonResponse
    {
        AccountContext::requireAccount();
        abort_unless(AccountContext::type() === 'student', 403, 'Only students can sign out from this endpoint.');

        return $this->sessionLogout($request, 'web');
    }

    public function instructorLogin(Request $request): JsonResponse
    {
        return $this->sessionLogin($request, 'instructor');
    }

    public function adminLogin(Request $request): JsonResponse
    {
        return $this->sessionLogin($request, 'admin');
    }

    public function instructorLogout(Request $request): JsonResponse
    {
        return $this->sessionLogout($request, 'instructor');
    }

    public function adminLogout(Request $request): JsonResponse
    {
        return $this->sessionLogout($request, 'admin');
    }

    private function sessionLogin(Request $request, string $guard): JsonResponse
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

        foreach (['web', 'instructor', 'admin'] as $otherGuard) {
            if ($otherGuard !== $guard) {
                Auth::guard($otherGuard)->logout();
            }
        }

        $request->session()->regenerate();

        $sessionAccount = [
            'id' => $account->id,
            'name' => $account->name,
            'role' => $guard === 'web' ? 'student' : $guard,
        ];
        if ($account instanceof User) {
            $sessionAccount['age'] = $account->age;
        }

        return ApiResponse::success($sessionAccount, 'Signed in successfully.');
    }

    private function sessionLogout(Request $request, string $guard): JsonResponse
    {
        Auth::guard($guard)->logout();
        $request->session()->invalidate();
        $request->session()->regenerateToken();

        return ApiResponse::success(null, 'Signed out successfully.');
    }
  
  
    public function register(Request $request)
    {
        $browserStudent = $request->routeIs('student.session.register');
        $data = $request->validate([
            'account_type' => ['required', Rule::in($browserStudent ? ['student'] : ['student', 'instructor'])],
            'name' => ['required', 'string', 'max:255'],
            'email' => [
                'required',
                'email',
                'max:255',
                Rule::unique('users', 'email'),
                Rule::unique('instructors', 'email'),
                Rule::unique('admins', 'email'),
            ],
            'age' => ['required_if:account_type,student', 'prohibited_if:account_type,instructor', 'integer', 'min:5', 'max:120'],
            'password' => ['required', 'string', 'min:8', 'confirmed'],
            'phone' => ['sometimes', 'nullable', 'string', 'max:40'],
            'qualifications' => ['sometimes', 'nullable', 'string', 'max:5000'],
            'experience_years' => ['sometimes', 'integer', 'between:0,60'],
        ]);

        if ($data['account_type'] === 'instructor') {
            // Only instructors need to provide teaching details and a certificate.
            $details = $request->validate([
                'phone' => ['nullable', 'string', 'max:30', 'regex:/^(?:(?:\+962|00962|962))?0?7[0-9]{8}$/'],
                'qualifications' => ['required', 'string', 'max:1000'],
                'experience_years' => ['required', 'integer', 'between:0,80'],
                'certificate' => ['required', 'file', 'mimes:pdf,jpg,jpeg,png', 'extensions:pdf,jpg,jpeg,png', 'max:5120'],

            ]);

            // Keep certificates private and let Laravel generate the filename.
            $disk = Storage::disk('local');
            $path = $disk->putFile('instructor-certificates', $details['certificate']);
            abort_if($path === false, 503, 'Could not save the certificate. Please try again.');

            try {
                $account = Instructor::create([
                    'name' => $data['name'],
                    'email' => $data['email'],
                    'password' => $data['password'],
                    'phone' => $details['phone'] ?? null,
                    'qualifications' => $details['qualifications'],
                    'experience_years' => $details['experience_years'],
                    'certificate_path' => $path,
                    'approval_status' => 'pending',
                    'status' => 'active',
                ]);
            } catch (\Throwable $exception) {
                // Remove the upload if the account could not be created.
                $disk->delete($path);
                throw $exception;
            }

            return response()->json([
                'message' => 'Instructor registration is waiting for admin approval.',
                'account_type' => 'instructor',
                'account' => $account,
                'token' => null,
            ], 201);
        }

        $account = User::create([
            'name' => $data['name'],
            'email' => $data['email'],
            'age' => $data['age'],
            'password' => $data['password'],
            'status' => 'active',
        ]);

        // Browser registration signs the student into the workspace too.
        if ($browserStudent) {
            Auth::guard('admin')->logout();
            Auth::guard('instructor')->logout();
            Auth::guard('web')->login($account);
            $request->session()->regenerate();
        }

        return response()->json([
            'message' => 'Account created successfully.',
            'account_type' => 'student',
            'account' => $account,
            'token' => $browserStudent ? null : $account->createToken('music-learning-platform')->plainTextToken,
        ], 201);
    }

    public function login(Request $request)
    {
        $data = $request->validate([
            'account_type' => ['required', Rule::in(['student', 'instructor', 'admin'])],
            'email' => ['required', 'email'],
            'password' => ['required', 'string'],
        ]);

        $model = $this->modelFor($data['account_type']);
        $account = $model::where('email', $data['email'])->first();

        if (! $account || ! Hash::check($data['password'], $account->password)) {
            throw ValidationException::withMessages([
                'email' => ['The email, password, or account type is incorrect.'],
            ]);
        }

        if ($account->status !== 'active') {
            return response()->json(['message' => 'This account is inactive.'], 403);
        }

        if ($account instanceof Instructor && $account->approval_status !== 'approved') {
            return response()->json([
                'message' => 'Your instructor account is waiting for admin approval.',
            ], 403);
        }

        return response()->json([
            'message' => 'Login successful.',
            'account_type' => $data['account_type'],
            'account' => $account,
            'token' => $account->createToken('music-learning-platform')->plainTextToken,
        ]);
    }

    public function me(Request $request)
    {
        $account = $request->user();

        return response()->json([
            'account_type' => $this->typeFor($account),
            'account' => $account,
        ]);
    }

    public function logout(Request $request)
    {
        $request->user()->currentAccessToken()?->delete();

        return response()->json(['message' => 'Logged out successfully.']);
    }

    public function forgotPassword(Request $request)
    {
        $data = $request->validate([
            'account_type' => ['required', Rule::in(['student', 'instructor', 'admin'])],
            'email' => ['required', 'email'],
        ]);

        Password::broker($this->brokerFor($data['account_type']))
            ->sendResetLink(['email' => $data['email']]);

        // Keep the response the same whether or not this email is registered.
        return response()->json([
            'message' => 'If the account exists, a password reset link will be sent.',
        ]);
    }

    public function resetPassword(Request $request)
    {
        $data = $request->validate([
            'account_type' => ['required', Rule::in(['student', 'instructor', 'admin'])],
            'email' => ['required', 'email'],
            'token' => ['required', 'string'],
            'password' => ['required', 'string', 'min:8', 'confirmed'],
        ]);

        $status = Password::broker($this->brokerFor($data['account_type']))->reset(
            $data,
            function ($account, string $password): void {
                $account->forceFill([
                    'password' => $password,
                    'remember_token' => Str::random(60),
                ])->save();

                $account->tokens()->delete();
            }
        );

        if ($status !== Password::PASSWORD_RESET) {
            return response()->json(['message' => __($status)], 422);
        }

        return response()->json(['message' => __($status)]);
    }

    private function modelFor(string $type): string
    {
        return match ($type) {
            'student' => User::class,
            'instructor' => Instructor::class,
            'admin' => Admin::class,
        };
    }

    private function brokerFor(string $type): string
    {
        return match ($type) {
            'student' => 'users',
            'instructor' => 'instructors',
            'admin' => 'admins',
        };
    }

    private function typeFor(User|Instructor|Admin $account): string
    {
        return match (true) {
            $account instanceof Instructor => 'instructor',
            $account instanceof Admin => 'admin',
            default => 'student',
        };
    }
}
