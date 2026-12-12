<?php

namespace App\Http\Controllers;

use App\Models\Certificate;
use App\Models\Profile;
use App\Models\Project;
use App\Models\ServicePackage;
use App\Models\TechStack;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Storage;
use Inertia\Inertia;
use Inertia\Response;

class HomeController extends Controller
{
    /**
     * Menampilkan halaman showcase portofolio publik dengan caching performa tinggi.
     */
    public function index(): Response
    {
        $payload = Cache::remember('portfolio_home_payload', 3600, function () {
            $disk = config('filesystems.default');

            // 1. Profil Pengembang
            $profile = Profile::first();
            $profileData = null;
            if ($profile) {
                $profileArray = $profile->toArray();
                $profileArray['image'] = ($profile->image && ! str_starts_with($profile->image, '/') && ! str_starts_with($profile->image, 'http'))
                    ? Storage::disk($disk)->url($profile->image)
                    : $profile->image;
                $profileData = $profileArray;
            }

            // 2. Daftar Karya & Proyek (terbaru di paling atas)
            $projectsData = Project::orderBy('id', 'desc')->get()->map(function ($project) use ($disk) {
                $image = $project->image;
                if ($image && ! str_starts_with($image, '/') && ! str_starts_with($image, 'http')) {
                    $image = Storage::disk($disk)->url($image);
                }

                $rawTags = $project->tags ?? $project->tech_stack ?? [];

                return [
                    'id' => $project->id,
                    'title' => $project->title,
                    'description' => $project->description,
                    'tags' => is_string($rawTags)
                        ? (json_decode($rawTags, true) ?: [])
                        : (is_array($rawTags) ? $rawTags : []),
                    'mockup_type' => $project->mockup_type ?? 'browser',
                    'image' => $image ?: '/images/finverra.png',
                    'image_url' => $image,
                ];
            })->values()->toArray();

            // 3. Keahlian & Tech Stack
            $techStacksData = TechStack::all()->map(function ($stack) {
                return [
                    'id' => $stack->id,
                    'name' => $stack->name,
                    'description' => $stack->description,
                    'badge' => $stack->badge,
                    'color' => $stack->color,
                    'text_color' => $stack->text_color,
                    'accent' => $stack->accent,
                    'icon_name' => $stack->icon_name,
                ];
            })->values()->toArray();

            // 4. Sertifikasi & Kelulusan (Secure Masked Relative URLs - Prevents Cross-Domain Cache Poisoning)
            $certificatesData = Certificate::orderBy('id', 'asc')->get()->map(function ($cert) {
                $urls = $cert->resolvePublicUrls();

                return [
                    'id' => $cert->id,
                    'title' => $cert->title,
                    'category' => $cert->category,
                    'issuer' => $cert->issuer,
                    'credential_id' => $cert->credential_id,
                    'date' => $cert->date,
                    'duration' => $cert->duration,
                    'skills' => $cert->skills ?? [],
                    'file_path' => $cert->file_path,
                    'file_url' => $urls['file_url'],
                    'download_url' => $urls['download_url'],
                    'thumbnail_url' => $urls['thumbnail_url'],
                ];
            })->values()->toArray();

            // 5. Paket Layanan Website Aktif
            $packagesData = ServicePackage::where('is_active', true)
                ->orderBy('sort_order')
                ->orderBy('id')
                ->get()
                ->values()
                ->toArray();

            return [
                'initialProfile' => $profileData,
                'initialProjects' => $projectsData,
                'initialTechStacks' => $techStacksData,
                'initialCertificates' => $certificatesData,
                'initialPackages' => $packagesData,
            ];
        });

        return Inertia::render('welcome', $payload);
    }
}
