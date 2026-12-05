<?php
/* ═══════════════════════════════════════════════════════════
   NERO BLANKA DESIGN · Auth serveur
   POST /api/login.php
   Vérifie les identifiants BRUTS côté serveur (password_verify)
   et renvoie un JETON de session signé court (HMAC, 12 h).
   Aucun hash d'identifiant ni secret permanent ne transite par
   le client. Émission/validation : voir auth_guard.php.
   ═══════════════════════════════════════════════════════════ */

declare(strict_types=1);

header('Content-Type: application/json; charset=utf-8');
header('X-Content-Type-Options: nosniff');
header('X-Frame-Options: DENY');
header('Cache-Control: no-store');

require_once __DIR__ . '/config.php';
require_once __DIR__ . '/auth_guard.php';
require_once __DIR__ . '/rate_limit.php';

/* ── CORS ── */
$origin  = $_SERVER['HTTP_ORIGIN'] ?? '';
$allowed = ['https://neroblanka.com', 'https://www.neroblanka.com', 'http://localhost:8080', 'http://localhost'];
if (in_array($origin, $allowed, true)) {
    header("Access-Control-Allow-Origin: $origin");
    header('Vary: Origin');
    header('Access-Control-Allow-Methods: POST, OPTIONS');
    header('Access-Control-Allow-Headers: Content-Type');
}
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') { http_response_code(204); exit; }
if ($_SERVER['REQUEST_METHOD'] !== 'POST')    { http_response_code(405); echo json_encode(['success' => false]); exit; }

/* ── Auth non configurée → 503 explicite (uniquement sur ce chemin admin) ── */
if (!nb_auth_configured()) {
    http_response_code(503);
    echo json_encode(['success' => false, 'error' => 'Authentification admin non configurée (api/config.php).']);
    exit;
}

/* ── Anti-bruteforce : 5 tentatives / 5 min / IP ── */
if (!nb_rate_limit('login', 5, 300)) {
    http_response_code(429);
    echo json_encode(['success' => false, 'error' => 'Trop de tentatives. Réessayez dans quelques minutes.']);
    exit;
}

/* ── Lecture des identifiants bruts (transmis via HTTPS) ── */
$body = json_decode(file_get_contents('php://input'), true) ?: [];
$user = is_string($body['login']    ?? null) ? trim($body['login']) : '';
$pass = is_string($body['password'] ?? null) ? $body['password']    : '';

/* ── Vérification côté serveur (timing-safe sur le nom, bcrypt sur le pass) ── */
$userOk = hash_equals(ADMIN_USERNAME, $user);
$passOk = password_verify($pass, ADMIN_PASS_HASH);
if (!$userOk || !$passOk) {
    http_response_code(401);
    echo json_encode(['success' => false, 'error' => 'Identifiants incorrects']);
    exit;
}

/* ── Succès : émettre un jeton signé court via cookie HttpOnly ── */
$token = nb_issue_token();
setcookie('nb_session', $token, [
    'expires'  => time() + 43200,  // 12 h
    'path'     => '/',
    'secure'   => true,            // HTTPS uniquement
    'httponly'  => true,            // inaccessible au JS (anti-XSS)
    'samesite'  => 'Strict',        // pas de requêtes cross-origin
]);
echo json_encode(['success' => true]);
