<?php
// ═══════════════════════════════════════════════════════════
//  NERO BLANKA DESIGN — Liste des leads CV
//  GET /api/cv-leads.php
//  Accès : admin uniquement (X-Api-Key)
// ═══════════════════════════════════════════════════════════

require_once __DIR__ . '/config.php';

// ── CORS ─────────────────────────────────────────────────
$origin  = $_SERVER['HTTP_ORIGIN'] ?? '';
$allowed = array_filter([ALLOWED_ORIGIN, DEV_ORIGIN]);
if (in_array($origin, $allowed, true)) {
    header('Access-Control-Allow-Origin: ' . $origin);
}
header('Access-Control-Allow-Methods: GET, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, X-Api-Key');
header('Content-Type: application/json; charset=utf-8');
header('X-Content-Type-Options: nosniff');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') { http_response_code(204); exit; }

// ── Authentification API ──────────────────────────────────
$key = $_SERVER['HTTP_X_API_KEY'] ?? '';
if (!hash_equals(API_KEY, $key)) {
    http_response_code(401);
    echo json_encode(['success' => false, 'error' => 'Non autorisé']);
    exit;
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

// ── Créer la table si absente (sécurité : au cas où) ─────
$pdo->exec("
    CREATE TABLE IF NOT EXISTS cv_leads (
        id          INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
        email       VARCHAR(254) NOT NULL,
        ip_hash     VARCHAR(64)  NOT NULL,
        created_at  DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
        UNIQUE KEY uq_email (email)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
");

// ── Lecture ───────────────────────────────────────────────
$stmt  = $pdo->query('SELECT id, email, created_at FROM cv_leads ORDER BY created_at DESC');
$leads = $stmt->fetchAll();

echo json_encode(['success' => true, 'leads' => $leads, 'total' => count($leads)]);
