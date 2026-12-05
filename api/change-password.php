<?php
// ═══════════════════════════════════════════════════════════
//  NERO BLANKA — Changement de mot de passe admin
//  POST /api/change-password.php
//  Nécessite : authentification admin valide
//  Vérifie l'ancien mot de passe, valide le nouveau,
//  met à jour le hash dans la configuration.
// ═══════════════════════════════════════════════════════════

declare(strict_types=1);

header('Content-Type: application/json; charset=utf-8');
header('X-Content-Type-Options: nosniff');
header('X-Frame-Options: DENY');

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
if ($_SERVER['REQUEST_METHOD'] !== 'POST')    { http_response_code(405); echo json_encode(['success' => false, 'error' => 'Méthode non autorisée']); exit; }

/* ── Vérifier authentification admin ── */
nb_require_admin();

/* ── Validation CSRF admin ── */
$csrf = $_SERVER['HTTP_X_CSRF_TOKEN'] ?? '';
if (!nb_admin_csrf_validate($csrf)) {
    http_response_code(403);
    echo json_encode(['success' => false, 'error' => 'Token CSRF invalide']);
    exit;
}

/* ── Anti-bruteforce : 3 tentatives / 10 min / IP ── */
if (!nb_rate_limit('change_password', 3, 600)) {
    http_response_code(429);
    echo json_encode(['success' => false, 'error' => 'Trop de tentatives. Réessayez dans 10 minutes.']);
    exit;
}

/* ── Lire les données JSON ── */
$body = json_decode(file_get_contents('php://input'), true) ?: [];
$currentPassword = is_string($body['current_password'] ?? null) ? $body['current_password'] : '';
$newPassword     = is_string($body['new_password'] ?? null) ? $body['new_password'] : '';
$confirmPassword = is_string($body['confirm_password'] ?? null) ? $body['confirm_password'] : '';

/* ── Validation des champs ── */
if (empty($currentPassword) || empty($newPassword) || empty($confirmPassword)) {
    http_response_code(400);
    echo json_encode(['success' => false, 'error' => 'Tous les champs sont requis']);
    exit;
}

/* ── Vérifier que le nouveau mot de passe est différent de l'ancien ── */
if ($currentPassword === $newPassword) {
    http_response_code(400);
    echo json_encode(['success' => false, 'error' => 'Le nouveau mot de passe doit être différent de l\'ancien']);
    exit;
}

/* ── Vérifier la confirmation ── */
if ($newPassword !== $confirmPassword) {
    http_response_code(400);
    echo json_encode(['success' => false, 'error' => 'Les mots de passe ne correspondent pas']);
    exit;
}

/* ── Valider la complexité du nouveau mot de passe ── */
if (strlen($newPassword) < 12) {
    http_response_code(400);
    echo json_encode(['success' => false, 'error' => 'Le mot de passe doit contenir au moins 12 caractères']);
    exit;
}
// bcrypt tronque silencieusement à 72 octets : refuser plutôt que tronquer.
if (strlen($newPassword) > 72) {
    http_response_code(400);
    echo json_encode(['success' => false, 'error' => 'Le mot de passe ne doit pas dépasser 72 octets']);
    exit;
}

/* ── Vérifier l'ancien mot de passe ── */
if (!password_verify($currentPassword, ADMIN_PASS_HASH)) {
    http_response_code(401);
    echo json_encode(['success' => false, 'error' => 'Mot de passe actuel incorrect']);
    exit;
}

/* ── Générer le nouveau hash ── */
$newHash = password_hash($newPassword, PASSWORD_BCRYPT, ['cost' => 12]);

/* ── Mettre à jour le hash dans un fichier dédié (pas de modification de PHP) ── */
// Emplacement : TOUJOURS hors racine web si inscriptible (ADMIN_HASH_WRITE_FILE,
// voir config.php) — jamais (re)créer le hash dans le docroot par défaut.
// Écriture atomique + permissions 0600.
$hashFile = ADMIN_HASH_WRITE_FILE;
$hashDir  = dirname($hashFile);
if (!is_dir($hashDir)) {
    @mkdir($hashDir, 0700, true);
}
$tmpFile = @tempnam($hashDir, '.nbhash');
$written = false;
if ($tmpFile !== false) {
    $written = (file_put_contents($tmpFile, $newHash) !== false);
    if ($written) {
        @chmod($tmpFile, 0600);
        $written = @rename($tmpFile, $hashFile);
    }
    if (!$written) { @unlink($tmpFile); }
}

if (!$written) {
    http_response_code(500);
    echo json_encode(['success' => false, 'error' => 'Impossible de sauvegarder le hash. Vérifiez les permissions.']);
    exit;
}
@chmod($hashFile, 0600);

/* ── Incrémenter le compteur de rotation (révocation durable des jetons) ── */
$rotation = (int) nb_admin_rotation() + 1;
if (@file_put_contents(ADMIN_ROTATION_FILE, (string) $rotation, LOCK_EX) !== false) {
    @chmod(ADMIN_ROTATION_FILE, 0600);
} else {
    error_log('[NB] change-password: impossible d’écrire le compteur de rotation');
}

/* ── Révoquer le jeton courant (le hash et la version viennent de changer) ── */
setcookie('nb_session', '', [
    'expires'  => time() - 3600,
    'path'     => '/',
    'secure'   => true,
    'httponly' => true,
    'samesite' => 'Strict',
]);

/* ── Succès ── */
echo json_encode([
    'success' => true,
    'message' => 'Mot de passe modifié avec succès. Toutes les sessions ont été révoquées, reconnectez-vous.'
]);
