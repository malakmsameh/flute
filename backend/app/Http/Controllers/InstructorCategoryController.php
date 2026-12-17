<?php

namespace App\Http\Controllers;

use App\Models\Category;
use App\Models\Instructor;
use App\Support\AccountContext;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class InstructorCategoryController extends Controller
{
    public function index(Instructor $instructor): JsonResponse
    {
        return ApiResponse::success($instructor->categories()->get());
    }

    public function store(Request $request, Instructor $instructor): JsonResponse
    {
        abort_unless(AccountContext::type() === 'admin', 403, 'Only administrators can assign instructor categories.');
        $validated = $request->validate(['category_id' => ['required', 'integer', 'exists:categories,id']]);
        abort_if($instructor->categories()->whereKey($validated['category_id'])->exists(), 422, 'Category is already assigned to this instructor.');
        $instructor->categories()->attach($validated['category_id']);

        return ApiResponse::success($instructor->categories()->get(), 'Category assigned successfully.', 201);
    }

    public function update(Request $request, Instructor $instructor, Category $category): JsonResponse
    {
        abort_unless(AccountContext::type() === 'admin', 403, 'Only administrators can update instructor category assignments.');
        $validated = $request->validate(['category_id' => ['required', 'integer', 'exists:categories,id']]);
        $replacement = Category::findOrFail($validated['category_id']);
        abort_if($replacement->id !== $category->id && $instructor->categories()->whereKey($replacement->id)->exists(), 422, 'Category is already assigned to this instructor.');
        $instructor->categories()->detach($category->id);
        $instructor->categories()->syncWithoutDetaching([$replacement->id]);

        return ApiResponse::success($instructor->categories()->get(), 'Category assignment updated successfully.');
    }

    public function destroy(Instructor $instructor, Category $category): JsonResponse
    {
        abort_unless(AccountContext::type() === 'admin', 403, 'Only administrators can remove instructor category assignments.');
        $instructor->categories()->detach($category->id);

        return ApiResponse::success(null, 'Category assignment removed successfully.');
    }
}
