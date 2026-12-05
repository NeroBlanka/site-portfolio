<?php
// ═══════════════════════════════════════════════════════════
//  NERO BLANKA DESIGN — Endpoint suppression demande
//  DELETE /api/delete-submission.php
//  Body JSON : { "id": "sub_..." }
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
header('Access-Control-Allow-Methods: DELETE, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, X-Api-Key');
header('Content-Type: application/json; charset=utf-8');
header('X-Content-Type-Options: nosniff');
header('X-Frame-Options: DENY');
header('Referrer-Policy: strict-origin-when-cross-origin');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') { http_response_code(204); exit; }

// Vérification méthode HTTP
if ($_SERVER['REQUEST_METHOD'] !== 'DELETE') {
    http_response_code(405);
    echo json_encode(['success' => false, 'error' => 'Method not allowed']);
    exit;
}

// ── Rate limiting (20 req / IP / 60s) ────────────────────
if (!nb_rate_limit('admin_delete', 20)) {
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

// CSRF validation
$csrf = $_SERVER['HTTP_X_CSRF_TOKEN'] ?? '';
if (!nb_admin_csrf_validate($csrf)) {
    http_response_code(403);
    echo json_encode(['success' => false, 'error' => 'Token CSRF invalide']);
    exit;
}

// ── Limite taille du corps JSON (8 Ko max) ────────────────
$raw = file_get_contents('php://input');
if (strlen($raw) > 8192) {
    http_response_code(413);
    echo json_encode(['success' => false, 'error' => 'Corps de requête trop volumineux']);
    exit;
}
$body = json_decode($raw, true);
if (json_last_error() !== JSON_ERROR_NONE) {
    http_response_code(422);
    echo json_encode(['success' => false, 'error' => 'JSON invalide']);
    exit;
}
$id = $body['id'] ?? '';

if (!preg_match('/^[a-zA-Z0-9_-]{1,60}$/', $id)) {
    http_response_code(422);
    echo json_encode(['success' => false, 'error' => 'ID invalide']);
    exit;
}

try {
    $pdo = new PDO(
        'mysql:host=' . DB_HOST . ';dbname=' . DB_NAME . ';charset=utf8mb4',
        DB_USER, DB_PASS,
        [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION, PDO::ATTR_EMULATE_PREPARES => false]
    );

    $stmt = $pdo->prepare('DELETE FROM submissions WHERE id = :id');
    $stmt->execute([':id' => $id]);

    if ($stmt->rowCount() === 0) {
        http_response_code(404);
        echo json_encode(['success' => false, 'error' => 'Demande introuvable']);
        exit;
    }

    // ── Supprimer les fichiers joints du disque ───────────
    $uploads_base = realpath(dirname(__DIR__) . '/uploads');
    if ($uploads_base) {
        $sub_dir = realpath($uploads_base . '/' . $id);
        // Protection traversée de répertoire
        if ($sub_dir && strpos($sub_dir, $uploads_base . DIRECTORY_SEPARATOR) === 0 && is_dir($sub_dir)) {
            foreach (scandir($sub_dir) as $fname) {
                if ($fname === '.' || $fname === '..') continue;
                $fpath = $sub_dir . DIRECTORY_SEPARATOR . $fname;
                if (is_file($fpath)) unlink($fpath);
            }
            rmdir($sub_dir);
        }
    }

    echo json_encode(['success' => true]);

} catch (PDOException $e) {
    error_log('[NB] delete-submission.php DB error: ' . $e->getMessage());
    http_response_code(500);
    echo json_encode(['success' => false, 'error' => 'Erreur base de données']);
}
