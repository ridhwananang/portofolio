<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Certificate;
use Illuminate\Http\JsonResponse;

class CertificateController extends Controller
{
    /**
     * Display a listing of the certificates.
     */
    public function index(): JsonResponse
    {
        $certificates = Certificate::orderBy('id', 'asc')->get()->map(function ($cert) {
            $urls = $cert->resolvePublicUrls();
            $cert->setAttribute('file_url', $urls['file_url']);
            $cert->setAttribute('download_url', $urls['download_url']);
            $cert->setAttribute('thumbnail_url', $urls['thumbnail_url']);

            return $cert;
        });

        return response()->json($certificates);
    }
}
