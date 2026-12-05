<?php
// ═══════════════════════════════════════════════════════════
//  NERO BLANKA DESIGN — Téléchargement d'un fichier joint
//  GET /api/download.php?id=sub_...&file=nom_fichier.pdf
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
header('X-Frame-Options: DENY');
header('X-Content-Type-Options: nosniff');
header('Referrer-Policy: strict-origin-when-cross-origin');

// ── Jamais de cache : pièce jointe privée (PII) ──
header('Cache-Control: no-store, no-cache, must-revalidate, max-age=0');
header('Pragma: no-cache');
header('Expires: Thu, 01 Jan 1970 00:00:00 GMT');
header('Vary: Cookie');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') { http_response_code(204); exit; }

// ── Rate limiting (20 req / IP / 60s) ────────────────────
if (!nb_rate_limit('admin_download', 20)) {
    http_response_code(429);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode(['success' => false, 'error' => 'Trop de requêtes, réessayez dans une minute.']);
    exit;
}

// Auth
$provided_key = $_COOKIE['nb_session'] ?? $_SERVER['HTTP_X_API_KEY'] ?? '';
if (!nb_verify_token($provided_key)) {
    http_response_code(401);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode(['success' => false, 'error' => 'Non autorisé']);
    exit;
}

$id   = $_GET['id']   ?? '';
$file = $_GET['file'] ?? '';

if (!preg_match('/^[a-zA-Z0-9_-]{1,60}$/', $id)) {
    http_response_code(422);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode(['success' => false, 'error' => 'ID invalide']);
    exit;
}

// Nom de fichier : caractères safe uniquement, pas de traversée
if (!preg_match('/^[a-zA-Z0-9_. ()-]{1,200}$/', $file) || strpos($file, '..') !== false) {
    http_response_code(422);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode(['success' => false, 'error' => 'Nom de fichier invalide']);
    exit;
}

// Protection traversée de répertoire
$uploads_base = realpath(dirname(__DIR__) . '/uploads');
if (!$uploads_base) {
    http_response_code(404);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode(['success' => false, 'error' => 'Dossier introuvable']);
    exit;
}

$sub_dir = realpath($uploads_base . '/' . $id);
if (!$sub_dir || strpos($sub_dir, $uploads_base . DIRECTORY_SEPARATOR) !== 0) {
    http_response_code(404);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode(['success' => false, 'error' => 'Dossier introuvable']);
    exit;
}

$path = realpath($sub_dir . '/' . $file);
if (!$path || strpos($path, $sub_dir . DIRECTORY_SEPARATOR) !== 0 || !is_file($path)) {
    http_response_code(404);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode(['success' => false, 'error' => 'Fichier introuvable']);
    exit;
}

// Vérification MIME réelle (SVG servi comme octet-stream pour éviter XSS)
$ALLOWED_MIME = [
    'image/jpeg', 'image/png', 'image/webp', 'image/gif',
    'image/svg+xml', 'application/pdf',
];
$finfo = new finfo(FILEINFO_MIME_TYPE);
$mime  = $finfo->file($path);

if (!in_array($mime, $ALLOWED_MIME, true)) {
    http_response_code(403);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode(['success' => false, 'error' => 'Type de fichier non autorisé']);
    exit;
}

// SVG : forcer le téléchargement sans rendu navigateur (contre XSS)
if ($mime === 'image/svg+xml') {
    $mime = 'application/octet-stream';
}

$size     = filesize($path);
$basename = basename($path);

// Content-Disposition conforme RFC 6266 (nom ASCII + nom UTF-8 encodé)
$ascii_name   = preg_replace('/[^\x20-\x7E]/', '_', $basename);
$encoded_name = rawurlencode($basename);

header('Content-Type: ' . $mime);
header('Content-Disposition: attachment; filename="' . addslashes($ascii_name) . '"; filename*=UTF-8\'\'' . $encoded_name);
header('Content-Length: ' . $size);
header('X-Content-Type-Options: nosniff');
header("Content-Security-Policy: default-src 'none'");

readfile($path);
