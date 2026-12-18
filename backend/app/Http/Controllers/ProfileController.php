<?php

namespace App\Http\Controllers;

use App\Models\Instructor;
use App\Models\User;
use App\Support\AccountContext;
use Illuminate\Http\Request;

class ProfileController extends Controller
{
    public function show()
    {
        $account = AccountContext::requireAccount();

        return response()->json([
            'account_type' => AccountContext::type(),
            'profile' => $account,
        ]);
    }

    public function update(Request $request)
    {
        $account = AccountContext::requireAccount();

        // These fields are shared by all three account types.
        $rules = [
            'name' => ['sometimes', 'string', 'max:255'],
            'preferred_locale' => ['sometimes', 'in:ar,en'],
        ];

        // Students and instructors have phone and profile image fields.
        if ($account instanceof User || $account instanceof Instructor) {
            $rules['phone'] = ['sometimes', 'nullable', 'string', 'max:50'];
            $rules['profile_image'] = ['sometimes', 'nullable', 'string', 'max:2048'];
        }

        // Only instructors have teaching information.
        if ($account instanceof Instructor) {
            $rules['bio'] = ['sometimes', 'nullable', 'string'];
            $rules['experience_years'] = ['sometimes', 'integer', 'min:0'];
            $rules['qualifications'] = ['sometimes', 'nullable', 'string'];
        }

        $validated = $request->validate($rules);

        $account->fill($validated)->save();

        return response()->json([
            'message' => 'Profile updated successfully.',
            'account_type' => AccountContext::type(),
            'profile' => $account->fresh(),
        ]);
    }
}