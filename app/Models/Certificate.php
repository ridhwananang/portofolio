<?php
 
namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Certificate extends Model
{
    protected $fillable = [
        'title',
        'category',
        'issuer',
        'credential_id',
        'date',
        'duration',
        'skills',
        'file_path',
    ];

    protected $casts = [
        'skills' => 'array',
    ];

    /**
     * Build host-agnostic public URLs for viewing, downloading, and thumbnail previewing.
     *
     * @return array{file_url: string|null, download_url: string|null, thumbnail_url: string|null}
     */
    public function resolvePublicUrls(): array
    {
        $path = $this->file_path;
        if (! $path) {
            return [
                'file_url' => null,
                'download_url' => null,
                'thumbnail_url' => null,
            ];
        }

        if (str_starts_with($path, 'http://') || str_starts_with($path, 'https://')) {
            $parsedPath = parse_url($path, PHP_URL_PATH);
            $ext = is_string($parsedPath) ? strtolower(pathinfo($parsedPath, PATHINFO_EXTENSION)) : '';
            $isImage = in_array($ext, ['jpg', 'jpeg', 'png', 'webp', 'gif', 'svg'], true);

            return [
                'file_url' => $path,
                'download_url' => $path,
                'thumbnail_url' => $isImage ? $path : null,
            ];
        }

        $updatedTimestamp = $this->updated_at ? (string) $this->updated_at->timestamp : '';
        $thumbVersion = substr(md5($path.'|'.$updatedTimestamp.'|v2'), 0, 8);

        return [
            'file_url' => route('certificates.view', $this->id, false),
            'download_url' => route('certificates.download', $this->id, false),
            'thumbnail_url' => route('certificates.thumbnail', ['certificate' => $this->id, 'v' => $thumbVersion], false),
        ];
    }

    /**
     * Candidate relative storage paths for this certificate's preview thumbnail.
     *
     * @return list<string>
     */
    public function thumbnailCandidatePaths(): array
    {
        $path = $this->file_path;
        if (! $path || str_starts_with($path, 'http://') || str_starts_with($path, 'https://')) {
            return [];
        }

        $normalized = ltrim($path, '/');
        $filename = basename($normalized);
        $baseName = pathinfo($filename, PATHINFO_FILENAME);
        $ext = strtolower(pathinfo($filename, PATHINFO_EXTENSION));
        $dir = trim(str_replace('\\', '/', dirname($normalized)), '.');

        $candidates = [
            'certificates/thumbnails/'.$baseName.'.webp',
        ];

        if ($dir !== '' && $dir !== '/') {
            $candidates[] = $dir.'/'.$baseName.'_thumb.webp';
        } else {
            $candidates[] = $baseName.'_thumb.webp';
        }

        if (in_array($ext, ['jpg', 'jpeg', 'png', 'webp', 'gif'], true)) {
            $candidates[] = $normalized;
        }

        return array_values(array_unique($candidates));
    }

    /**
     * Bootstrap the model and register events.
     */
    protected static function booted(): void
    {
        static::saved(function (Certificate $certificate) {
            if ($certificate->wasChanged('file_path')) {
                $path = $certificate->file_path;
                
                // Only process PDF files
                if ($path && strtolower(pathinfo($path, PATHINFO_EXTENSION)) === 'pdf') {
                    // Check if Imagick is available (default on Laravel Cloud/Vapor PHP runtime)
                    if (class_exists('Imagick')) {
                        try {
                            $disk = config('filesystems.default');
                            
                            // Check if file exists on disk
                            if (\Illuminate\Support\Facades\Storage::disk($disk)->exists($path)) {
                                $pdfContent = \Illuminate\Support\Facades\Storage::disk($disk)->get($path);
                                
                                // Write to a temporary file (Vapor /tmp is writable)
                                $tempPdf = tempnam(sys_get_temp_dir(), 'pdf_');
                                file_put_contents($tempPdf, $pdfContent);
                                
                                // Initialize Imagick and render first page
                                $imagick = new \Imagick();
                                $imagick->setResolution(150, 150); // 150 DPI
                                $imagick->readImage($tempPdf . '[0]'); // '[0]' means first page
                                $imagick->setImageFormat('webp');
                                $imagick->setImageCompressionQuality(80);
                                
                                // Get WebP image blob
                                $webpContent = $imagick->getImageBlob();
                                
                                // Define thumbnail path
                                $thumbnailPath = str_replace('.pdf', '_thumb.webp', $path);
                                
                                // Save WebP to the same storage disk
                                \Illuminate\Support\Facades\Storage::disk($disk)->put($thumbnailPath, $webpContent);
                                
                                // Cleanup
                                $imagick->clear();
                                $imagick->destroy();
                                @unlink($tempPdf);
                                
                                \Illuminate\Support\Facades\Log::info("Generated WebP thumbnail: {$path} -> {$thumbnailPath}");
                            }
                        } catch (\Exception $e) {
                            \Illuminate\Support\Facades\Log::error("Failed to generate PDF thumbnail: " . $e->getMessage());
                        }
                    } else {
                        \Illuminate\Support\Facades\Log::warning("Imagick extension is not installed. Dynamic PDF thumbnail generation skipped.");
                    }
                }
            }
        });
    }
}
