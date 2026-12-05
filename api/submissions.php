<?php
// ═══════════════════════════════════════════════════════════
//  NERO BLANKA DESIGN — Endpoint lecture des demandes
//  GET /api/submissions.php
//  Params : ?status=nouveau|lu|traite|archive  (optionnel)
//           ?page=1  ?limit=50  (pagination)
//  Accès : admin uniquement (clé API requise)
// ═══════════════════════════════════════════════════════════

require_once __DIR__ . '/config.php';
require_once __DIR__ . '/auth_guard.php';
require_once __DIR__ . '/rate_limit.php';

// ── CORS ─────────────────────────────────────────────────
$origin  = $_SERVER['HTTP_ORIGIN'] ?? '';
$allowed = array_filter([ALLOWED_ORIGIN, DEV_ORIGIN]);
if (in_array($origin, $allowed, true)) {
    header('Access-Control-Allow-Origin: ' . $origin);
}
header('Access-Control-Allow-Methods: GET, OPTIONS');
header('Access-Control-Allow-Headers: X-Api-Key');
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
if (!nb_rate_limit('admin_subs')) {
    http_response_code(429);
    echo json_encode(['success' => false, 'error' => 'Trop de requêtes, réessayez dans une minute.']);
    exit;
}

// ── Auth — cookie HttpOnly ou header ─────
$provided_key = $_COOKIE['nb_session'] ?? $_SERVER['HTTP_X_API_KEY'] ?? '';
if (!nb_verify_token($provided_key)) {
    http_response_code(401);
    echo json_encode(['success' => false, 'error' => 'Non autorisé']);
    exit;
}

// ── Connexion PDO ────────────────────────────────────────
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
    echo json_encode(['success' => false, 'error' => 'Erreur de connexion']);
    exit;
}

// ── Paramètres ───────────────────────────────────────────
$allowed_statuses = ['nouveau', 'lu', 'traite', 'archive'];
$status = $_GET['status'] ?? null;

// Pagination
$limit  = min((int)($_GET['limit'] ?? 50), 200);
$page   = max((int)($_GET['page']  ?? 1), 1);
$offset = ($page - 1) * $limit;

try {
    if ($status && in_array($status, $allowed_statuses, true)) {
        $count_stmt = $pdo->prepare('SELECT COUNT(*) FROM submissions WHERE status = :s');
        $count_stmt->execute([':s' => $status]);
        $total = (int) $count_stmt->fetchColumn();

        $stmt = $pdo->prepare(
            'SELECT id, created_at AS date, status, name, email, company, project_type, budget, deadline, message, files_count, transfer_link
             FROM submissions WHERE status = :s ORDER BY created_at DESC LIMIT :lim OFFSET :off'
        );
        $stmt->bindValue(':s',   $status, PDO::PARAM_STR);
        $stmt->bindValue(':lim', $limit,  PDO::PARAM_INT);
        $stmt->bindValue(':off', $offset, PDO::PARAM_INT);
        $stmt->execute();
    } else {
        $total_stmt = $pdo->prepare('SELECT COUNT(*) FROM submissions');
        $total_stmt->execute();
        $total = (int) $total_stmt->fetchColumn();

        $stmt = $pdo->prepare(
            'SELECT id, created_at AS date, status, name, email, company, project_type, budget, deadline, message, files_count, transfer_link
             FROM submissions ORDER BY created_at DESC LIMIT :lim OFFSET :off'
        );
        $stmt->bindValue(':lim', $limit,  PDO::PARAM_INT);
        $stmt->bindValue(':off', $offset, PDO::PARAM_INT);
        $stmt->execute();
    }

    $rows = $stmt->fetchAll();
    foreach ($rows as &$row) {
        $row['files_count'] = (int) $row['files_count'];
    }

    echo json_encode([
        'success' => true,
        'data'    => $rows,
        'total'   => $total,
        'page'    => $page,
        'limit'   => $limit,
    ]);

} catch (PDOException $e) {
    error_log('[NB] submissions.php DB error: ' . $e->getMessage());
    http_response_code(500);
    echo json_encode(['success' => false, 'error' => 'Erreur de lecture']);
}
