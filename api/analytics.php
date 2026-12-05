<?php
// ═══════════════════════════════════════════════════════════
//  NERO BLANKA DESIGN — Endpoint analytics
//  POST /api/analytics.php
//  Actions : 'view' (INSERT), 'duration' (UPDATE)
//  Accès : public (tracker frontend)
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
header('X-Frame-Options: DENY');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') { http_response_code(204); exit; }
if ($_SERVER['REQUEST_METHOD'] !== 'POST')    { http_response_code(405); exit; }

// ── Parse JSON ────────────────────────────────────────────
$body   = json_decode(file_get_contents('php://input'), true) ?: [];
$action = $body['action'] ?? '';

// ── Validation de l'action AVANT la connexion DB ───────────
// (permet de distinguer 422 = requête invalide de 500 = DB en panne)
if (!in_array($action, ['view', 'duration'], true)) {
    http_response_code(422);
    echo json_encode(['success' => false, 'error' => 'Action invalide']);
    exit;
}

// ── Rate limiting (10 hits / IP / 60s) ───────────────────
$ip_hash   = nb_ip_hash($_SERVER['REMOTE_ADDR'] ?? 'unknown');
$rate_file = sys_get_temp_dir() . '/nb_anl_rate_' . $ip_hash;
$fh = fopen($rate_file, 'c+');
if ($fh !== false) {
    if (flock($fh, LOCK_EX)) {
        $rdata = json_decode(stream_get_contents($fh), true) ?: ['ts' => 0, 'n' => 0];
        $now   = time();
        if ($now - $rdata['ts'] > 60) { $rdata = ['ts' => $now, 'n' => 0]; }
        $rdata['n']++;
        if ($rdata['n'] > 10) {
            flock($fh, LOCK_UN); fclose($fh);
            http_response_code(429); echo json_encode(['success' => false]); exit;
        }
        rewind($fh); ftruncate($fh, 0); fwrite($fh, json_encode($rdata));
        flock($fh, LOCK_UN);
    }
    fclose($fh);
}

// ── Connexion PDO ────────────────────────────────────────
try {
    $pdo = new PDO(
        'mysql:host=' . DB_HOST . ';dbname=' . DB_NAME . ';charset=utf8mb4',
        DB_USER, DB_PASS,
        [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION, PDO::ATTR_EMULATE_PREPARES => false]
    );
} catch (PDOException $e) {
    error_log('[NB] analytics.php DB connect error: ' . $e->getMessage());
    http_response_code(500); echo json_encode(['success' => false]); exit;
}

// ── Action : vue ─────────────────────────────────────────
if ($action === 'view') {
    $view_id    = substr(preg_replace('/[^a-f0-9_]/', '', $body['view_id']    ?? ''), 0, 80);
    $session_id = substr(preg_replace('/[^a-f0-9_]/', '', $body['session_id'] ?? ''), 0, 80);
    $page       = mb_substr(trim($body['page']     ?? '/'), 0, 255) ?: '/';
    $referrer   = mb_substr(trim($body['referrer'] ?? ''), 0, 255);
    $source_val = $body['source'] ?? 'direct';
    $device_val = $body['device'] ?? 'desktop';

    if (!in_array($source_val, ['direct','search','social','referral'], true)) $source_val = 'direct';
    if (!in_array($device_val, ['desktop','mobile','tablet'], true))           $device_val = 'desktop';

    if (empty($view_id) || empty($session_id)) {
        http_response_code(422); echo json_encode(['success' => false]); exit;
    }

    try {
        $stmt = $pdo->prepare(
            'INSERT IGNORE INTO analytics (view_id, page, referrer, source, device, session_id, ip_hash)
             VALUES (:vid, :page, :ref, :src, :dev, :sid, :ip)'
        );
        $stmt->execute([
            ':vid'  => $view_id,
            ':page' => $page,
            ':ref'  => $referrer,
            ':src'  => $source_val,
            ':dev'  => $device_val,
            ':sid'  => $session_id,
            ':ip'   => $ip_hash,
        ]);
        echo json_encode(['success' => true]);
    } catch (PDOException $e) {
        error_log('[NB] analytics.php INSERT error: ' . $e->getMessage());
        http_response_code(500); echo json_encode(['success' => false]);
    }

// ── Action : mise à jour durée ────────────────────────────
} elseif ($action === 'duration') {
    $view_id  = substr(preg_replace('/[^a-f0-9_]/', '', $body['view_id'] ?? ''), 0, 80);
    $duration = min(max((int)($body['duration'] ?? 0), 0), 3600);

    if (empty($view_id) || $duration < 1) {
        echo json_encode(['success' => false]); exit;
    }

    try {
        // UPDATE uniquement si duration est encore NULL (éviter double-update)
        $stmt = $pdo->prepare('UPDATE analytics SET duration = :d WHERE view_id = :v AND duration IS NULL');
        $stmt->execute([':d' => $duration, ':v' => $view_id]);
        echo json_encode(['success' => true]);
    } catch (PDOException $e) {
        error_log('[NB] analytics.php UPDATE error: ' . $e->getMessage());
        http_response_code(500); echo json_encode(['success' => false]);
    }
}
