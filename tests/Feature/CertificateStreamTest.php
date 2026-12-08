<?php

use App\Models\Certificate;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Storage;

beforeEach(function () {
    Cache::forget('portfolio_home_payload');
    Storage::fake('local');
    Storage::fake('public');
});

test('home and api certificate URLs stay relative across hosts without cache poisoning', function () {
    $cert = Certificate::create([
        'title' => 'Belajar Fundamental Back-End dengan JavaScript',
        'category' => 'Backend Development',
        'issuer' => 'Dicoding Indonesia',
        'credential_id' => 'L4PQ9L2Q4PO1',
        'date' => '11 Juni 2026',
        'duration' => '90 Jam Belajar',
        'skills' => ['Node.js', 'PostgreSQL'],
        'file_path' => 'certificates/Belajar Fundamental Back-End dengan JavaScript.pdf',
    ]);

    // First request hits via legacy/alternate subdomain (warms portfolio_home_payload cache)
    $this->get('https://admin.ridhwananang.id/')->assertOk();

    $cached = Cache::get('portfolio_home_payload');
    expect($cached)->toBeArray()
        ->and($cached['initialCertificates'])->toHaveCount(1)
        ->and($cached['initialCertificates'][0]['thumbnail_url'])->toStartWith("/certificates/{$cert->id}/thumbnail?v=")
        ->and($cached['initialCertificates'][0]['file_url'])->toBe("/certificates/{$cert->id}/view")
        ->and($cached['initialCertificates'][0]['download_url'])->toBe("/certificates/{$cert->id}/download");

    // API endpoint also returns relative URLs
    $this->getJson('/api/certificates')
        ->assertOk()
        ->assertJsonPath('0.thumbnail_url', $cached['initialCertificates'][0]['thumbnail_url'])
        ->assertJsonPath('0.file_url', "/certificates/{$cert->id}/view")
        ->assertJsonPath('0.download_url', "/certificates/{$cert->id}/download");
});

test('external pdf certificate url does not expose pdf as thumbnail_url', function () {
    Certificate::create([
        'title' => 'External PDF Cert',
        'category' => 'Cloud Computing',
        'issuer' => 'AWS',
        'date' => '2026',
        'duration' => '10 Jam',
        'skills' => ['AWS'],
        'file_path' => 'https://example.com/cert.pdf',
    ]);

    Certificate::create([
        'title' => 'External Image Cert',
        'category' => 'Cloud Computing',
        'issuer' => 'AWS',
        'date' => '2026',
        'duration' => '10 Jam',
        'skills' => ['AWS'],
        'file_path' => 'https://example.com/cert.webp',
    ]);

    $this->getJson('/api/certificates')
        ->assertOk()
        ->assertJsonPath('0.file_url', 'https://example.com/cert.pdf')
        ->assertJsonPath('0.thumbnail_url', null)
        ->assertJsonPath('1.file_url', 'https://example.com/cert.webp')
        ->assertJsonPath('1.thumbnail_url', 'https://example.com/cert.webp');
});

test('certificate stream controller serves thumbnails from thumbnails dir, _thumb fallback, and direct images', function () {
    Storage::disk('public')->put('certificates/thumbnails/Belajar Dasar AI.webp', 'webp-bytes-1');
    Storage::disk('public')->put('certificates/01KTYH258F6N60XMYVFTHF83G9.pdf', '%PDF-1.4');
    Storage::disk('public')->put('certificates/01KTYH258F6N60XMYVFTHF83G9_thumb.webp', 'webp-bytes-2');
    Storage::disk('public')->put('certificates/direct-badge.png', 'png-bytes');

    $seededCert = Certificate::create([
        'title' => 'Belajar Dasar AI',
        'category' => 'Artificial Intelligence',
        'issuer' => 'Dicoding Indonesia',
        'date' => '2024',
        'duration' => '10 Jam',
        'skills' => ['AI'],
        'file_path' => 'certificates/Belajar Dasar AI.pdf',
    ]);

    $uploadedCert = Certificate::create([
        'title' => 'Uploaded Studio PDF',
        'category' => 'Backend Development',
        'issuer' => 'Dicoding Indonesia',
        'date' => '2026',
        'duration' => '20 Jam',
        'skills' => ['Laravel'],
        'file_path' => 'certificates/01KTYH258F6N60XMYVFTHF83G9.pdf',
    ]);

    $imageCert = Certificate::create([
        'title' => 'Direct Image Certificate',
        'category' => 'Frontend Development',
        'issuer' => 'Dicoding Indonesia',
        'date' => '2026',
        'duration' => '15 Jam',
        'skills' => ['React'],
        'file_path' => 'certificates/direct-badge.png',
    ]);

    $missingCert = Certificate::create([
        'title' => 'Missing Asset',
        'category' => 'Database',
        'issuer' => 'Dicoding Indonesia',
        'date' => '2026',
        'duration' => '10 Jam',
        'skills' => ['SQL'],
        'file_path' => 'certificates/nonexistent.pdf',
    ]);

    $this->get(route('certificates.thumbnail', $seededCert->id))
        ->assertOk()
        ->assertHeader('Content-Type', 'image/webp');

    $this->get(route('certificates.thumbnail', $uploadedCert->id))
        ->assertOk()
        ->assertHeader('Content-Type', 'image/webp');

    $this->get(route('certificates.thumbnail', $imageCert->id))
        ->assertOk()
        ->assertHeader('Content-Type', 'image/png');

    $this->get(route('certificates.thumbnail', $missingCert->id))
        ->assertNotFound();

    $this->get(route('certificates.view', $uploadedCert->id))
        ->assertOk()
        ->assertHeader('Content-Type', 'application/pdf');

    $this->get(route('certificates.download', $uploadedCert->id))
        ->assertOk()
        ->assertHeader('Content-Type', 'application/pdf');
});

test('no PHP entry or route files begin with UTF-8 BOM or leading output', function () {
    $directories = ['app', 'bootstrap', 'config', 'database', 'routes', 'public'];

    foreach ($directories as $dir) {
        $iterator = new RecursiveIteratorIterator(
            new RecursiveDirectoryIterator(base_path($dir), FilesystemIterator::SKIP_DOTS)
        );

        foreach ($iterator as $file) {
            if (! $file->isFile() || $file->getExtension() !== 'php') {
                continue;
            }

            $contents = file_get_contents($file->getPathname());
            expect($contents)->not->toBeFalse();
            expect(str_starts_with($contents, "\xEF\xBB\xBF"))
                ->toBeFalse("UTF-8 BOM detected in {$file->getPathname()}");
        }
    }
});
