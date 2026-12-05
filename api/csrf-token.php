<?php
/* ═══════════════════════════════════════════════════════════
   NERO BLANKA DESIGN — Endpoint CSRF token
   GET /api/csrf-token.php → { "token": "..." }
   Retourne le token admin HMAC si connecté, sinon le token session.
════════════════════════════════════════════════════════════ */

require_once __DIR__ . '/csrf.php';
require_once __DIR__ . '/auth_guard.php';

header('Content-Type: application/json; charset=utf-8');
header('X-Content-Type-Options: nosniff');
header('X-Frame-Options: DENY');
header('Cache-Control: no-store');
header('Vary: Cookie');

/* Si l'utilisateur est connecté (cookie nb_session valide), retourner le token admin HMAC */
$key = $_COOKIE['nb_session'] ?? '';
if (nb_verify_token($key)) {
    echo json_encode(['token' => nb_admin_csrf_token()]);
} else {
    echo json_encode(['token' => nb_csrf_token()]);
}
