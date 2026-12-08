<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\CertificateRequest;
use App\Models\Certificate;
use Illuminate\Http\RedirectResponse;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Storage;
use Inertia\Inertia;
use Inertia\Response;

class CertificateController extends Controller
{
    public function index(): Response
    {
        $certificates = Certificate::orderBy('id', 'desc')->get()->map(function ($cert) {
            $urls = $cert->resolvePublicUrls();
            $cert->setAttribute('file_url', $urls['file_url']);
            $cert->setAttribute('download_url', $urls['download_url']);
            $cert->setAttribute('thumbnail_url', $urls['thumbnail_url']);

            return $cert;
        });

        return Inertia::render('admin/certificates/index', [
            'certificates' => $certificates,
        ]);
    }

    public function create(): Response
    {
        return Inertia::render('admin/certificates/create');
    }

    public function store(CertificateRequest $request): RedirectResponse
    {
        $data = $request->validated();
        $disk = config('filesystems.default');

        if ($request->hasFile('file')) {
            $data['file_path'] = $request->file('file')->store('certificates', $disk);
        }
        unset($data['file']);

        Certificate::create($data);

        Cache::forget('portfolio_home_payload');

        return redirect()->route('admin.certificates.index')->with('success', 'Sertifikat berhasil ditambahkan.');
    }

    public function edit(Certificate $certificate): Response
    {
        $urls = $certificate->resolvePublicUrls();
        $certificate->setAttribute('file_url', $urls['file_url']);
        $certificate->setAttribute('download_url', $urls['download_url']);
        $certificate->setAttribute('thumbnail_url', $urls['thumbnail_url']);

        return Inertia::render('admin/certificates/edit', [
            'certificate' => $certificate,
        ]);
    }

    public function update(CertificateRequest $request, Certificate $certificate): RedirectResponse
    {
        $data = $request->validated();
        $disk = config('filesystems.default');

        if ($request->hasFile('file')) {
            // Delete old file and thumbnail
            if ($certificate->file_path && !str_starts_with($certificate->file_path, '/') && !str_starts_with($certificate->file_path, 'http') && Storage::disk($disk)->exists($certificate->file_path)) {
                Storage::disk($disk)->delete($certificate->file_path);
                $extension = pathinfo($certificate->file_path, PATHINFO_EXTENSION);
                $oldThumb = str_replace('.' . $extension, '_thumb.webp', $certificate->file_path);
                if (Storage::disk($disk)->exists($oldThumb)) {
                    Storage::disk($disk)->delete($oldThumb);
                }
            }

            $data['file_path'] = $request->file('file')->store('certificates', $disk);
        }
        unset($data['file']);

        $certificate->update($data);

        Cache::forget('portfolio_home_payload');

        return redirect()->route('admin.certificates.index')->with('success', 'Sertifikat berhasil diperbarui.');
    }

    public function destroy(Certificate $certificate): RedirectResponse
    {
        $disk = config('filesystems.default');
        if ($certificate->file_path && !str_starts_with($certificate->file_path, '/') && !str_starts_with($certificate->file_path, 'http') && Storage::disk($disk)->exists($certificate->file_path)) {
            Storage::disk($disk)->delete($certificate->file_path);
            $extension = pathinfo($certificate->file_path, PATHINFO_EXTENSION);
            $oldThumb = str_replace('.' . $extension, '_thumb.webp', $certificate->file_path);
            if (Storage::disk($disk)->exists($oldThumb)) {
                Storage::disk($disk)->delete($oldThumb);
            }
        }

        $certificate->delete();

        Cache::forget('portfolio_home_payload');

        return redirect()->route('admin.certificates.index')->with('success', 'Sertifikat berhasil dihapus.');
    }
}
