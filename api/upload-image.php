<?php
// ═══════════════════════════════════════════════════════════
//  NERO BLANKA DESIGN — Upload d'images (admin)
//  Sauvegarde les images dans /uploads/images/ sur le serveur
//  Auth : Cookie HttpOnly (nb_session) ou header X-Api-Key
// ═══════════════════════════════════════════════════════════

require_once __DIR__ . '/config.php';
require_once __DIR__ . '/auth_guard.php';

header('Content-Type: application/json; charset=utf-8');
header('X-Content-Type-Options: nosniff');
header('X-Frame-Options: DENY');

// ── CORS ──
$origin = $_SERVER['HTTP_ORIGIN'] ?? '';
if ($origin === ALLOWED_ORIGIN || (defined('DEV_ORIGIN') && DEV_ORIGIN && $origin === DEV_ORIGIN)) {
    header('Access-Control-Allow-Origin: ' . $origin);
    header('Vary: Origin');
}
header('Access-Control-Allow-Methods: POST, DELETE, OPTIONS');
header('Access-Control-Allow-Headers: X-Api-Key, Content-Type');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(204);
    exit;
}

// ── AUTH ──
$provided_key = $_COOKIE['nb_session'] ?? $_SERVER['HTTP_X_API_KEY'] ?? '';
if (!nb_verify_token($provided_key)) {
    http_response_code(401);
    echo json_encode(['error' => 'Non autorisé']);
    exit;
}

// ── CSRF validation ──
$csrf = $_SERVER['HTTP_X_CSRF_TOKEN'] ?? '';
if (!nb_admin_csrf_validate($csrf)) {
    http_response_code(403);
    echo json_encode(['error' => 'Token CSRF invalide']);
    exit;
}

// ── Rate limiting (100 uploads / IP / 60s — admin import) ──
require_once __DIR__ . '/rate_limit.php';
if (!nb_rate_limit('admin_upload', 100)) {
    http_response_code(429);
    echo json_encode(['error' => 'Trop de requêtes, réessayez dans une minute.']);
    exit;
}

// ── RÉPERTOIRE UPLOAD ──
$upload_dir = dirname(__DIR__) . '/uploads/images/';

// Créer le dossier si nécessaire
if (!is_dir($upload_dir)) {
    if (!mkdir($upload_dir, 0755, true)) {
        http_response_code(500);
        echo json_encode(['error' => 'Impossible de créer le dossier uploads/images/']);
        exit;
    }
}

// Bloquer l'exécution PHP dans le dossier uploads
$htaccess = $upload_dir . '.htaccess';
if (!file_exists($htaccess)) {
    file_put_contents($htaccess,
        "Options -ExecCGI\n" .
        "AddHandler cgi-script .php .pl .py .sh\n" .
        "<FilesMatch \"\\.php$\">\n  Require all denied\n</FilesMatch>\n"
    );
}

// ── DELETE ──
if ($_SERVER['REQUEST_METHOD'] === 'DELETE') {
    $body = json_decode(file_get_contents('php://input'), true);
    $url  = $body['url'] ?? '';
    // Valider que l'URL pointe bien vers uploads/images/
    if (!preg_match('#^uploads/images/[a-zA-Z0-9_\-]+\.(jpg|jpeg|png|webp|gif)$#', $url)) {
        http_response_code(400);
        echo json_encode(['error' => 'URL invalide']);
        exit;
    }
    $path = dirname(__DIR__) . '/' . $url;
    if (file_exists($path)) unlink($path);
    echo json_encode(['success' => true]);
    exit;
}

// ── POST : upload ──
if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(['error' => 'Méthode non supportée']);
    exit;
}

if (!isset($_FILES['file']) || $_FILES['file']['error'] !== UPLOAD_ERR_OK) {
    $err = $_FILES['file']['error'] ?? 'aucun fichier';
    http_response_code(400);
    echo json_encode(['error' => 'Fichier manquant ou erreur upload : ' . $err]);
    exit;
}

// ── VALIDATION MIME (double vérification : extension + magic bytes) ──
$allowed_types = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
$finfo = new finfo(FILEINFO_MIME_TYPE);
$mime  = $finfo->file($_FILES['file']['tmp_name']);
if (!in_array($mime, $allowed_types, true)) {
    http_response_code(415);
    echo json_encode(['error' => 'Type de fichier non supporté : ' . $mime]);
    exit;
}

// ── TAILLE MAX 25 Mo ──
$max_size = 25 * 1024 * 1024;
if ($_FILES['file']['size'] > $max_size) {
    http_response_code(413);
    echo json_encode(['error' => 'Fichier trop lourd (max 25 Mo)']);
    exit;
}

// ── NOM DU FICHIER : dérivé de la clé storage + timestamp ──
$raw_key = $_POST['key'] ?? '';
// Nettoyer : uniquement alphanum, tirets, underscores — max 60 chars (laisser de la place au timestamp)
$safe_key = preg_replace('/[^a-zA-Z0-9_\-]/', '_', $raw_key);
$safe_key = substr($safe_key, 0, 60);
if (!$safe_key) $safe_key = 'img';

$ext_map = ['image/jpeg' => 'jpg', 'image/png' => 'png', 'image/webp' => 'webp', 'image/gif' => 'gif'];
$ext = $ext_map[$mime];

// Ajouter un timestamp court pour éviter l'écrasement de fichiers existants
$safe_key .= '_' . dechex(time() % 100000);

$filename = $safe_key . '.' . $ext;
$dest     = $upload_dir . $filename;

// ── SAUVEGARDE ──
if (!move_uploaded_file($_FILES['file']['tmp_name'], $dest)) {
    http_response_code(500);
    echo json_encode(['error' => 'Échec de la sauvegarde du fichier']);
    exit;
}

// Forcer les permissions du fichier (lecture publique)
chmod($dest, 0644);

// ── RÉPONSE ──
echo json_encode([
    'success'  => true,
    'url'      => 'uploads/images/' . $filename,
    'filename' => $filename,
    'key'      => $safe_key,
    'size'     => $_FILES['file']['size'],
]);
