<?php
/* ═══════════════════════════════════════════════════════════
   NERO BLANKA DESIGN · Logout — invalide le cookie HttpOnly
   POST /api/logout.php
════════════════════════════════════════════════════════════ */

declare(strict_types=1);

header('Content-Type: application/json; charset=utf-8');
header('X-Content-Type-Options: nosniff');
header('X-Frame-Options: DENY');

// POST uniquement (pas de déconnexion par lien/GET depuis un tiers)
if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(['success' => false, 'error' => 'Méthode non autorisée']);
    exit;
}

// Supprimer le cookie de session
setcookie('nb_session', '', [
    'expires'  => time() - 3600,
    'path'     => '/',
    'secure'   => true,
    'httponly'  => true,
    'samesite'  => 'Strict',
]);

echo json_encode(['success' => true]);
