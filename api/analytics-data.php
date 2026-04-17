<?php
// ═══════════════════════════════════════════════════════════
//  NERO BLANKA DESIGN — Données analytics pour le panneau admin
//  GET /api/analytics-data.php?period=today|7d|30d|all
//  Accès : admin uniquement
// ═══════════════════════════════════════════════════════════

require_once __DIR__ . '/config.php';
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

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') { http_response_code(204); exit; }

// ── Rate limiting (30 req / IP / 60s) ────────────────────
if (!nb_rate_limit('admin_analytics')) {
    http_response_code(429);
    echo json_encode(['success' => false, 'error' => 'Trop de requêtes, réessayez dans une minute.']);
    exit;
}

// ── Auth ──────────────────────────────────────────────────
$provided_key = $_SERVER['HTTP_X_API_KEY'] ?? '';
if (!hash_equals(API_KEY, $provided_key)) {
    http_response_code(401);
    echo json_encode(['success' => false, 'error' => 'Non autorisé']);
    exit;
}

// ── Période ───────────────────────────────────────────────
$period_map = [
    'today' => "DATE(created_at) = CURDATE()",
    '7d'    => "created_at >= DATE_SUB(NOW(), INTERVAL 7 DAY)",
    '30d'   => "created_at >= DATE_SUB(NOW(), INTERVAL 30 DAY)",
    'all'   => "1=1",
];
$period = substr($_GET['period'] ?? '7d', 0, 10); // Limite la longueur du param
if (!isset($period_map[$period])) $period = '7d';
$where = $period_map[$period];

// Toujours 30 jours max pour la courbe journalière
$daily_where = "created_at >= DATE_SUB(NOW(), INTERVAL 30 DAY)";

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

    // ── Stats globales ───────────────────────────────────
    $s = $pdo->query(
        "SELECT
            COUNT(*)                                          AS views,
            COUNT(DISTINCT session_id)                        AS sessions,
            COALESCE(ROUND(AVG(duration)), 0)                 AS avg_duration,
            COALESCE(ROUND(100.0 * SUM(device='mobile') / NULLIF(COUNT(*),0)), 0) AS mobile_pct
         FROM analytics WHERE {$where}"
    )->fetch();

    $stats = [
        'views'        => (int)$s['views'],
        'sessions'     => (int)$s['sessions'],
        'avg_duration' => (int)$s['avg_duration'],
        'mobile_pct'   => (int)$s['mobile_pct'],
    ];

    // ── Courbe journalière (30 jours glissants) ──────────
    $daily_rows = $pdo->query(
        "SELECT DATE(created_at) AS date,
                COUNT(*) AS views,
                COUNT(DISTINCT session_id) AS sessions
         FROM analytics WHERE {$daily_where}
         GROUP BY DATE(created_at) ORDER BY date ASC"
    )->fetchAll();

    $daily = array_map(fn($r) => [
        'date'     => $r['date'],
        'views'    => (int)$r['views'],
        'sessions' => (int)$r['sessions'],
    ], $daily_rows);

    // ── Top 8 pages ───────────────────────────────────────
    $page_rows = $pdo->query(
        "SELECT page, COUNT(*) AS views
         FROM analytics WHERE {$where}
         GROUP BY page ORDER BY views DESC LIMIT 8"
    )->fetchAll();

    $top_pages = array_map(fn($r) => [
        'page'  => $r['page'],
        'views' => (int)$r['views'],
    ], $page_rows);

    // ── Sources ───────────────────────────────────────────
    $src_rows = $pdo->query(
        "SELECT source, COUNT(*) AS cnt FROM analytics WHERE {$where} GROUP BY source"
    )->fetchAll();

    $sources = ['direct' => 0, 'search' => 0, 'social' => 0, 'referral' => 0];
    foreach ($src_rows as $r) {
        if (isset($sources[$r['source']])) $sources[$r['source']] = (int)$r['cnt'];
    }

    // ── Appareils ─────────────────────────────────────────
    $dev_rows = $pdo->query(
        "SELECT device, COUNT(*) AS cnt FROM analytics WHERE {$where} GROUP BY device"
    )->fetchAll();

    $devices = ['desktop' => 0, 'mobile' => 0, 'tablet' => 0];
    foreach ($dev_rows as $r) {
        if (isset($devices[$r['device']])) $devices[$r['device']] = (int)$r['cnt'];
    }

    echo json_encode([
        'success'   => true,
        'period'    => $period,
        'stats'     => $stats,
        'daily'     => $daily,
        'top_pages' => $top_pages,
        'sources'   => $sources,
        'devices'   => $devices,
    ]);

} catch (PDOException $e) {
    error_log('[NB] analytics-data.php DB error: ' . $e->getMessage());
    http_response_code(500);
    echo json_encode(['success' => false, 'error' => 'Erreur de lecture']);
}
