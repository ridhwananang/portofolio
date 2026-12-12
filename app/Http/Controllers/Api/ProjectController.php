<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Project;
use Illuminate\Http\JsonResponse;

class ProjectController extends Controller
{
    /**
     * Display a listing of the projects.
     */
    public function index(): JsonResponse
    {
        $projects = Project::orderBy('id', 'desc')->get();
        $disk = config('filesystems.default');

        foreach ($projects as $project) {
            if ($project->image && !str_starts_with($project->image, '/') && !str_starts_with($project->image, 'http')) {
                $project->image = \Illuminate\Support\Facades\Storage::disk($disk)->url($project->image);
            }
        }

        return response()->json($projects);
    }
}
