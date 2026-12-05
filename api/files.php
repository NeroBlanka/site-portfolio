<?php
// ═══════════════════════════════════════════════════════════
//  NERO BLANKA DESIGN — Liste des fichiers d'une soumission
//  GET /api/files.php?id=sub_...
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
if (!nb_rate_limit('admin_files')) {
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

$id = $_GET['id'] ?? '';
if (!preg_match('/^[a-zA-Z0-9_-]{1,60}$/', $id)) {
    http_response_code(422);
    echo json_encode(['success' => false, 'error' => 'ID invalide']);
    exit;
}

// Protection traversée de répertoire avec realpath
$uploads_base = realpath(dirname(__DIR__) . '/uploads');
if (!$uploads_base) {
    echo json_encode(['success' => true, 'files' => []]);
    exit;
}

$sub_dir = realpath($uploads_base . '/' . $id);
if (!$sub_dir || strpos($sub_dir, $uploads_base . DIRECTORY_SEPARATOR) !== 0 || !is_dir($sub_dir)) {
    echo json_encode(['success' => true, 'files' => []]);
    exit;
}

$finfo = new finfo(FILEINFO_MIME_TYPE); // Une seule instance hors de la boucle
$files = [];

foreach (scandir($sub_dir) as $fname) {
    if ($fname === '.' || $fname === '..' || $fname === '.htaccess') continue;
    $fpath = $sub_dir . DIRECTORY_SEPARATOR . $fname;
    if (!is_file($fpath)) continue;
    $files[] = [
        'name' => $fname,
        'size' => filesize($fpath),
        'mime' => $finfo->file($fpath),
    ];
}

echo json_encode(['success' => true, 'files' => $files]);
