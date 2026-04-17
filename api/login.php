<?php
/* ═══════════════════════════════════════════════════════════
   NERO BLANKA DESIGN · Auth serveur
   POST /api/login.php
   Vérifie les identifiants (hash SHA-256) et retourne la clé API.
   Appelé automatiquement depuis auth.js après validation côté client.
   ═══════════════════════════════════════════════════════════ */

declare(strict_types=1);

header('Content-Type: application/json; charset=utf-8');
header('X-Content-Type-Options: nosniff');
header('X-Frame-Options: DENY');

require_once __DIR__ . '/config.php';

/* ── CORS ── */
$origin   = $_SERVER['HTTP_ORIGIN'] ?? '';
$allowed  = ['https://neroblanka.com', 'https://www.neroblanka.com', 'http://localhost:8080', 'http://localhost'];
if (in_array($origin, $allowed, true)) {
    header("Access-Control-Allow-Origin: $origin");
    header('Access-Control-Allow-Methods: POST, OPTIONS');
    header('Access-Control-Allow-Headers: Content-Type');
}
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') { http_response_code(204); exit; }
if ($_SERVER['REQUEST_METHOD'] !== 'POST')    { http_response_code(405); echo json_encode(['success' => false]); exit; }

/* ── Hashes SHA-256 des identifiants (identiques à auth.js) ── */
$LOGIN_HASH = '528c291e315592e6c54795d834f5cd08a45f46249fae5eb5ce2ee976485e9edf';
$PASS_HASH  = 'e8a4e779c3c3c7316d7e932808c9ce2f1a45d858b7a2c53eaf144690a6b1f8bc';

/* ── Lecture du body ── */
$body      = json_decode(file_get_contents('php://input'), true);
$loginHash = strtolower(trim($body['loginHash'] ?? ''));
$passHash  = strtolower(trim($body['passHash']  ?? ''));

/* ── Vérification (hash_equals pour éviter timing attacks) ── */
if (!hash_equals($LOGIN_HASH, $loginHash) || !hash_equals($PASS_HASH, $passHash)) {
    http_response_code(401);
    echo json_encode(['success' => false, 'error' => 'Identifiants incorrects']);
    exit;
}

/* ── Succès : retourner la clé API ── */
echo json_encode(['success' => true, 'apiKey' => API_KEY]);
