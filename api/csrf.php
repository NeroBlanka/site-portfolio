<?php
// Accès direct interdit : ces fichiers ne sont que des dépendances incluses.
// Indépendant du serveur (.htaccess ignoré par nginx, etc.).
if (isset($_SERVER['SCRIPT_FILENAME'])
    && realpath($_SERVER['SCRIPT_FILENAME']) === realpath(__FILE__)) {
    http_response_code(404);
    exit;
}
/* ═══════════════════════════════════════════════════════════
   NERO BLANKA DESIGN — Protection CSRF
   Génère et valide les tokens CSRF pour les formulaires publics
════════════════════════════════════════════════════════════ */

header('X-Content-Type-Options: nosniff');
header('X-Frame-Options: DENY');

if (session_status() === PHP_SESSION_NONE) {
    session_set_cookie_params([
        'lifetime' => 0,
        'path'     => '/',
        'secure'   => !empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off',
        'httponly' => true,
        'samesite' => 'Lax',
    ]);
    session_start();
}

function nb_csrf_token(): string {
    if (empty($_SESSION['csrf_token'])) {
        $_SESSION['csrf_token'] = bin2hex(random_bytes(32));
    }
    return $_SESSION['csrf_token'];
}

function nb_csrf_validate(string $token): bool {
    if (empty($_SESSION['csrf_token'])) return false;
    return hash_equals($_SESSION['csrf_token'], $token);
}

/* Validation CSRF des formulaires PUBLICS : jeton de session, ou jeton admin.
   Cas couvert : un administrateur connecté remplit un formulaire public ;
   api/csrf-token.php lui renvoie alors un jeton admin (HMAC de session). */
function nb_csrf_public_valid(string $token): bool {
    if (nb_csrf_validate($token)) return true;
    if (function_exists('nb_admin_csrf_validate')) return nb_admin_csrf_validate($token);
    return false;
}
