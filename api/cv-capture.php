<?php
// ═══════════════════════════════════════════════════════════
//  NERO BLANKA DESIGN — Capture email téléchargement CV
//  POST /api/cv-capture.php
//  Champ attendu : email (requis)
//  Enregistre dans la table cv_leads (créée si absente)
// ═══════════════════════════════════════════════════════════

require_once __DIR__ . '/config.php';

// ── CORS ─────────────────────────────────────────────────
$origin  = $_SERVER['HTTP_ORIGIN'] ?? '';
$allowed = array_filter([ALLOWED_ORIGIN, DEV_ORIGIN]);
if (in_array($origin, $allowed, true)) {
    header('Access-Control-Allow-Origin: ' . $origin);
}
header('Access-Control-Allow-Methods: POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');
header('Content-Type: application/json; charset=utf-8');
header('X-Content-Type-Options: nosniff');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') { http_response_code(204); exit; }
if ($_SERVER['REQUEST_METHOD'] !== 'POST')    {
    http_response_code(405);
    echo json_encode(['success' => false, 'error' => 'Method not allowed']);
    exit;
}

// ── Lire le body (JSON ou form-urlencoded) ────────────────
$ct = $_SERVER['CONTENT_TYPE'] ?? '';
if (str_contains($ct, 'application/json')) {
    $body  = json_decode(file_get_contents('php://input'), true) ?? [];
    $email = trim($body['email'] ?? '');
} else {
    $email = trim($_POST['email'] ?? '');
}

// ── Validation ────────────────────────────────────────────
if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
    http_response_code(422);
    echo json_encode(['success' => false, 'error' => 'Email invalide']);
    exit;
}
$email = mb_substr($email, 0, 254);

// ── Rate limiting (1 capture / IP / 60s) ─────────────────
$ip_hash   = hash('sha256', $_SERVER['REMOTE_ADDR'] ?? 'unknown');
$rate_file = sys_get_temp_dir() . '/nb_cvlead_' . $ip_hash;
$fh = fopen($rate_file, 'c+');
if ($fh !== false) {
    if (flock($fh, LOCK_EX)) {
        $last_ts = (int) stream_get_contents($fh);
        if ($last_ts > 0 && (time() - $last_ts) < 60) {
            flock($fh, LOCK_UN); fclose($fh);
            http_response_code(429);
            echo json_encode(['success' => false, 'error' => 'Trop de tentatives.']);
            exit;
        }
        rewind($fh); ftruncate($fh, 0); fwrite($fh, (string) time());
        flock($fh, LOCK_UN);
    }
    fclose($fh);
}

// ── Connexion PDO ─────────────────────────────────────────
try {
    $pdo = new PDO(
        'mysql:host=' . DB_HOST . ';dbname=' . DB_NAME . ';charset=utf8mb4',
        DB_USER, DB_PASS,
        [
            PDO::ATTR_ERRMODE            => PDO::ERRMODE_EXCEPTION,
            PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
            PDO::ATTR_EMULATE_PREPARES   => false,
        ]
    );
} catch (PDOException $e) {
    http_response_code(500);
    echo json_encode(['success' => false, 'error' => 'Erreur base de données']);
    exit;
}

// ── Créer la table si elle n'existe pas ───────────────────
$pdo->exec("
    CREATE TABLE IF NOT EXISTS cv_leads (
        id          INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
        email       VARCHAR(254) NOT NULL,
        ip_hash     VARCHAR(64)  NOT NULL,
        created_at  DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
        UNIQUE KEY uq_email (email)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
");

// ── Insertion (ou mise à jour de la date si email déjà connu) ─
try {
    $stmt = $pdo->prepare(
        'INSERT INTO cv_leads (email, ip_hash)
         VALUES (:email, :ip_hash)
         ON DUPLICATE KEY UPDATE created_at = CURRENT_TIMESTAMP, ip_hash = VALUES(ip_hash)'
    );
    $stmt->execute([':email' => $email, ':ip_hash' => $ip_hash]);
} catch (PDOException $e) {
    error_log('[NB] cv-capture.php DB error: ' . $e->getMessage());
    http_response_code(500);
    echo json_encode(['success' => false, 'error' => 'Erreur enregistrement']);
    exit;
}

// ── Notification email (optionnelle, best effort) ─────────
@mail(
    NOTIF_EMAIL,
    '📥 Nouveau téléchargement CV — ' . $email,
    "Email capturé depuis le téléchargement du CV.\n\nEmail : {$email}\nDate  : " . date('Y-m-d H:i:s'),
    "From: " . NOTIF_FROM . "\r\nContent-Type: text/plain; charset=utf-8"
);

http_response_code(201);
echo json_encode(['success' => true]);
