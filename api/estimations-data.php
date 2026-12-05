<?php
// ═══════════════════════════════════════════════════════════
//  NERO BLANKA DESIGN — Lecture des estimations
//  GET /api/estimations-data.php
//  Lit nb-data/estimations.json (hors webroot), renvoie la
//  liste du plus récent au plus ancien.
//  Accès : admin uniquement
// ═══════════════════════════════════════════════════════════

require_once __DIR__ . '/config.php';
require_once __DIR__ . '/auth_guard.php';
require_once __DIR__ . '/rate_limit.php';

$origin  = $_SERVER['HTTP_ORIGIN'] ?? '';
$allowed = array_filter([ALLOWED_ORIGIN, DEV_ORIGIN]);
if (in_array($origin, $allowed, true)) {
    header('Access-Control-Allow-Origin: ' . $origin);
}
header('Access-Control-Allow-Methods: GET, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, X-Api-Key');
header('Content-Type: application/json; charset=utf-8');
header('X-Content-Type-Options: nosniff');
header('X-Frame-Options: DENY');
header('Referrer-Policy: strict-origin-when-cross-origin');

// ── Jamais de cache : réponse authentifiée (données privées) ──
header('Cache-Control: no-store, no-cache, must-revalidate, max-age=0');
header('Pragma: no-cache');
header('Expires: Thu, 01 Jan 1970 00:00:00 GMT');
header('Vary: Cookie');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') { http_response_code(204); exit; }

// ── Rate limiting (30 req / IP / 60s) ────────────────────
if (!nb_rate_limit('admin_estimations')) {
    http_response_code(429);
    echo json_encode(['success' => false, 'error' => 'Trop de requêtes, réessayez dans une minute.']);
    exit;
}

// Auth
$provided_key = $_COOKIE['nb_session'] ?? $_SERVER['HTTP_X_API_KEY'] ?? '';
if (!nb_verify_token($provided_key)) {
    http_response_code(401);
    echo json_encode(['success' => false, 'error' => 'Non autorisé']);
    exit;
}

// Lecture du backup privé (jamais exposé directement)
$list = [];
$dataDir = nb_data_dir();
if ($dataDir !== '') {
    $file = $dataDir . '/estimations.json';
    if (is_file($file) && is_readable($file)) {
        $raw = @file_get_contents($file);
        $decoded = $raw ? json_decode($raw, true) : null;
        if (is_array($decoded)) {
            $list = $decoded;
        }
    }
}

// Du plus récent au plus ancien
$list = array_reverse($list);

// Ne renvoyer que les champs utiles (pas de fuite du fichier brut)
$out = array_map(function ($e) {
    return [
        'email'      => $e['email'] ?? '',
        'phone'      => $e['phone'] ?? null,
        'prestation' => $e['prestation'] ?? '',
        'complexite' => $e['complexite'] ?? '',
        'secteur'    => $e['secteur'] ?? '',
        'supports'   => $e['supports'] ?? '',
        'urgence'    => $e['urgence'] ?? '',
        'existant'   => $e['existant'] ?? '',
        'options'    => is_array($e['options'] ?? null) ? $e['options'] : [],
        'source'     => $e['source'] ?? '',
        'created_at' => $e['created_at'] ?? '',
    ];
}, $list);

echo json_encode([
    'success' => true,
    'data'    => $out,
    'total'   => count($out),
]);
