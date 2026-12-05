<?php
// ═══════════════════════════════════════════════════════════
//  NERO BLANKA DESIGN — Désinscription newsletter
//  GET  /api/unsubscribe.php?e=…&t=…  → redirection vers la page
//  POST /api/unsubscribe.php          → JSON
//  Le jeton HMAC fait office d'authentification.
// ═══════════════════════════════════════════════════════════

require_once __DIR__ . '/config.php';
require_once __DIR__ . '/rate_limit.php';
require_once __DIR__ . '/newsletter_token.php';

header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');
header('X-Frame-Options: DENY');
header('Referrer-Policy: no-referrer');

$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
if (!in_array($method, ['GET', 'HEAD', 'POST'], true)) {
    header('Allow: GET, HEAD, POST');
    http_response_code(405);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode(['success' => false, 'error' => 'Méthode non autorisée']);
    exit;
}

function nb_unsub_param(string $key): string {
    $v = $_POST[$key] ?? ($_GET[$key] ?? '');
    return is_string($v) ? trim($v) : '';
}

$email = mb_substr(nb_unsub_param('email') !== '' ? nb_unsub_param('email') : nb_unsub_param('e'), 0, 254);
$token = mb_substr(nb_unsub_param('token') !== '' ? nb_unsub_param('token') : nb_unsub_param('t'), 0, 64);

$isPost = $method === 'POST';

function nb_unsub_fail(bool $isPost, int $status = 403): void {
    if ($isPost) {
        header('Content-Type: application/json; charset=utf-8');
        http_response_code($status);
        echo json_encode(['success' => false, 'error' => 'Lien de désinscription invalide.']);
    } else {
        header('Location: /desinscription.html?erreur=1', true, 303);
    }
    exit;
}

if (!filter_var($email, FILTER_VALIDATE_EMAIL) || !nb_unsub_valid($email, $token)) {
    nb_unsub_fail($isPost);
}

if (!nb_rate_limit('unsub', 10, 60)) {
    if ($isPost) {
        header('Retry-After: 60');
        header('Content-Type: application/json; charset=utf-8');
        http_response_code(429);
        echo json_encode(['success' => false, 'error' => 'Trop de tentatives.']);
    } else {
        header('Location: /desinscription.html?erreur=1', true, 303);
    }
    exit;
}

// GET ne modifie RIEN : les aperçus d'email et les scanners déclenchent des GET.
// Il renvoie vers la page de confirmation ; seul le POST désinscrit.
if (!$isPost) {
    header('Location: /desinscription.html?e=' . rawurlencode($email) . '&t=' . rawurlencode($token), true, 303);
    exit;
}

$updated = 0;
if (DB_NAME !== '' && DB_USER !== '') {
    try {
        $pdo = new PDO(
            'mysql:host=' . DB_HOST . ';dbname=' . DB_NAME . ';charset=utf8mb4',
            DB_USER, DB_PASS,
            [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION]
        );
        // Périmètre volontaire : une adresse = une liste, donc newsletter et
        // lead magnet sont désinscrits ensemble. Ne JAMAIS brancher la réponse
        // sur rowCount() : cela créerait un oracle « cette adresse est-elle inscrite ».
        // 'archive' est un statut connu de l'admin ; la trace reste dans le message.
        $stmt = $pdo->prepare(
            "UPDATE submissions
                SET status = 'archive',
                    message = CONCAT(COALESCE(message, ''), '\n---\nDésinscription enregistrée le ', UTC_TIMESTAMP())
              WHERE email = :email AND project_type LIKE 'Newsletter%'"
        );
        $stmt->execute([':email' => $email]);
        $updated = $stmt->rowCount();
    } catch (Throwable $e) {
        error_log('[NB] unsubscribe.php DB error: ' . $e->getMessage());
    }
}

// Pas d'email en clair dans les logs : empreinte courte pour le diagnostic.
error_log('[NB] unsubscribe: ' . substr(hash('sha256', strtolower($email)), 0, 12) . ' — lignes mises à jour: ' . $updated);

header('Content-Type: application/json; charset=utf-8');
http_response_code(201);
echo json_encode(['success' => true]);
