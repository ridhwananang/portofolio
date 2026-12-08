<?php

namespace App\Http\Controllers;

use App\Models\Certificate;
use Illuminate\Http\RedirectResponse;
use Illuminate\Support\Facades\Storage;
use Symfony\Component\HttpFoundation\BinaryFileResponse;
use Symfony\Component\HttpFoundation\StreamedResponse;

class CertificateStreamController extends Controller
{
    /**
     * Download the certificate PDF securely with a clean filename.
     * Keeps the raw Object Storage (FLS / S3) bucket URL completely hidden from the public.
     */
    public function download(Certificate $certificate): StreamedResponse|BinaryFileResponse|RedirectResponse
    {
        $path = $certificate->file_path;
        if (! $path) {
            abort(404, 'Berkas sertifikat tidak ditemukan.');
        }

        // If it is an external URL (e.g. credential verification external link)
        if (str_starts_with($path, 'http://') || str_starts_with($path, 'https://')) {
            return redirect()->away($path);
        }

        $downloadFilename = $this->sanitizePdfFilename($certificate);
        $resolved = $this->resolveExistingAsset($this->candidateFilePaths($path));

        if ($resolved !== null) {
            return Storage::disk($resolved['disk'])->download($resolved['path'], $downloadFilename, [
                'Content-Type' => 'application/pdf',
            ]);
        }

        $publicFile = $this->resolvePublicFile($path);
        if ($publicFile !== null) {
            return response()->download($publicFile, $downloadFilename, [
                'Content-Type' => 'application/pdf',
            ]);
        }

        abort(404, 'Berkas fisik sertifikat tidak ditemukan di penyimpanan.');
    }

    /**
     * View/stream the certificate PDF inline for browser viewing / new tab.
     */
    public function view(Certificate $certificate): StreamedResponse|BinaryFileResponse|RedirectResponse
    {
        $path = $certificate->file_path;
        if (! $path) {
            abort(404, 'Berkas sertifikat tidak ditemukan.');
        }

        if (str_starts_with($path, 'http://') || str_starts_with($path, 'https://')) {
            return redirect()->away($path);
        }

        $inlineFilename = $this->sanitizePdfFilename($certificate);
        $resolved = $this->resolveExistingAsset($this->candidateFilePaths($path));

        if ($resolved !== null) {
            return Storage::disk($resolved['disk'])->response($resolved['path'], $inlineFilename, [
                'Content-Type' => 'application/pdf',
                'Content-Disposition' => 'inline; filename="'.addslashes($inlineFilename).'"',
            ]);
        }

        $publicFile = $this->resolvePublicFile($path);
        if ($publicFile !== null) {
            return response()->file($publicFile, [
                'Content-Type' => 'application/pdf',
                'Content-Disposition' => 'inline; filename="'.addslashes($inlineFilename).'"',
            ]);
        }

        abort(404, 'Berkas fisik sertifikat tidak ditemukan di penyimpanan.');
    }

    /**
     * Stream the certificate thumbnail WebP (or fallback image) with public caching headers.
     */
    public function thumbnail(Certificate $certificate): StreamedResponse|RedirectResponse
    {
        $path = $certificate->file_path;
        if (! $path) {
            abort(404);
        }

        if (str_starts_with($path, 'http://') || str_starts_with($path, 'https://')) {
            $parsedPath = parse_url($path, PHP_URL_PATH);
            $ext = is_string($parsedPath) ? strtolower(pathinfo($parsedPath, PATHINFO_EXTENSION)) : '';

            if (in_array($ext, ['jpg', 'jpeg', 'png', 'webp', 'gif', 'svg'], true)) {
                return redirect()->away($path);
            }

            abort(404);
        }

        $resolved = $this->resolveExistingAsset($certificate->thumbnailCandidatePaths());

        if ($resolved === null) {
            abort(404);
        }

        $thumbPath = $resolved['path'];
        $thumbnailName = basename($thumbPath);

        return Storage::disk($resolved['disk'])->response($thumbPath, $thumbnailName, [
            'Content-Type' => $this->resolveImageMimeType($thumbPath),
            'Cache-Control' => 'public, max-age=86400, stale-while-revalidate=604800',
        ]);
    }

    /**
     * @return list<string>
     */
    protected function candidateFilePaths(string $path): array
    {
        return array_values(array_unique([$path, ltrim($path, '/')]));
    }

    /**
     * Candidate storage disks ordered by priority (default, local, public, then configured s3).
     *
     * @return list<string>
     */
    protected function candidateDisks(): array
    {
        $disks = [(string) config('filesystems.default'), 'local', 'public'];

        if (filled(config('filesystems.disks.s3.bucket'))) {
            $disks[] = 's3';
        }

        return array_values(array_unique(array_filter($disks)));
    }

    /**
     * Find the first existing [disk, path] pair without crashing if a remote disk is unreachable.
     *
     * @param  list<string>  $candidatePaths
     * @return array{disk: string, path: string}|null
     */
    protected function resolveExistingAsset(array $candidatePaths): ?array
    {
        foreach ($candidatePaths as $candidatePath) {
            foreach ($this->candidateDisks() as $disk) {
                try {
                    if (Storage::disk($disk)->exists($candidatePath)) {
                        return ['disk' => $disk, 'path' => $candidatePath];
                    }
                } catch (\Throwable) {
                    continue;
                }
            }
        }

        return null;
    }

    protected function resolvePublicFile(string $path): ?string
    {
        if (! str_starts_with($path, '/')) {
            return null;
        }

        $fullPath = public_path(ltrim($path, '/'));

        return is_file($fullPath) ? $fullPath : null;
    }

    protected function sanitizePdfFilename(Certificate $certificate): string
    {
        $cleanTitle = (string) preg_replace('/[^\p{L}\p{N}\s\-_()]/u', '', $certificate->title);
        $cleanTitle = trim((string) preg_replace('/\s+/', ' ', $cleanTitle));

        return ($cleanTitle ?: 'Sertifikat').'.pdf';
    }

    protected function resolveImageMimeType(string $path): string
    {
        return match (strtolower(pathinfo($path, PATHINFO_EXTENSION))) {
            'png' => 'image/png',
            'jpg', 'jpeg' => 'image/jpeg',
            'gif' => 'image/gif',
            'svg' => 'image/svg+xml',
            default => 'image/webp',
        };
    }
}
