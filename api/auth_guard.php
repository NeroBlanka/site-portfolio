<?php
// Accès direct interdit : ces fichiers ne sont que des dépendances incluses.
// Indépendant du serveur (.htaccess ignoré par nginx, etc.).
if (isset($_SERVER['SCRIPT_FILENAME'])
    && realpath($_SERVER['SCRIPT_FILENAME']) === realpath(__FILE__)) {
    http_response_code(404);
    exit;
}
// ═══════════════════════════════════════════════════════════
//  NERO BLANKA — Garde d'authentification admin
//  Identifiants vérifiés 100% côté serveur (password_verify) →
//  émission d'un JETON HMAC court transmis via cookie HttpOnly.
//  Fallback : en-tête X-Api-Key pour les appels API externes.
//  Aucun secret permanent ni hash d'identifiant ne transite par
//  le client. Inclus par login.php et par tous les endpoints admin.
// ═══════════════════════════════════════════════════════════

require_once __DIR__ . '/config.php';

// Défense en profondeur pour tout endpoint qui inclut ce garde.
header('X-Content-Type-Options: nosniff');
header('X-Frame-Options: DENY');

if (!defined('NB_TOKEN_TTL')) {
    define('NB_TOKEN_TTL', 43200); // durée de validité du jeton : 12 h
}

/* La config admin est-elle réellement renseignée ? (sinon : fail closed) */
function nb_auth_configured(): bool {
    if (!defined('AUTH_SECRET') || !defined('ADMIN_PASS_HASH') || !defined('ADMIN_USERNAME')) {
        return false;
    }
    if (!is_string(AUTH_SECRET) || strlen(AUTH_SECRET) < 32) return false;
    if (ADMIN_USERNAME === '') return false;
    if (!is_string(ADMIN_PASS_HASH) || ADMIN_PASS_HASH === '') return false; // hash absent → fail closed
    if (strncmp(ADMIN_PASS_HASH, 'REMPLACER', 9) === 0) return false; // placeholder non remplacé
    return true;
}

/* Version du jeton, dérivée du hash du mot de passe courant.
   Changer le mot de passe change la version et invalide INSTANTANÉMENT
   tous les jetons émis avec l'ancien hash (révocation). */
function nb_token_version(): string {
    if (!defined('ADMIN_PASS_HASH') || ADMIN_PASS_HASH === '') return 'v0';
    // Le compteur de rotation (hors racine web) rend la révocation durable,
    // même si le fichier de hash est supprimé/restauré avec une ancienne valeur.
    $rotation = function_exists('nb_admin_rotation') ? nb_admin_rotation() : '0';
    return substr(hash_hmac('sha256', 'nb-token-ver|' . $rotation . '|' . ADMIN_PASS_HASH, AUTH_SECRET), 0, 16);
}

/* Émettre un jeton signé : "admin.<exp>.<ver>.<hmac>" */
function nb_issue_token(int $ttl = NB_TOKEN_TTL): string {
    $exp     = time() + $ttl;
    $payload = 'admin.' . $exp . '.' . nb_token_version();
    $sig     = hash_hmac('sha256', $payload, AUTH_SECRET);
    return $payload . '.' . $sig;
}

/* Vérifier un jeton : signature (comparaison constante) + expiration + version */
function nb_verify_token($token): bool {
    // Un cookie ou en-tête hostile peut arriver en tableau (nb_session[]=x) :
    // on refuse sans lever de TypeError (sinon erreur 500).
    if (!is_string($token) || $token === '') return false;
    if (!nb_auth_configured()) return false;
    $parts = explode('.', $token);
    if (count($parts) !== 4) return false;
    list($sub, $exp, $ver, $sig) = $parts;
    if ($sub !== 'admin' || !ctype_digit($exp)) return false;
    if ((int) $exp < time()) return false; // expiré
    if (!hash_equals(nb_token_version(), $ver)) return false; // mot de passe changé → jeton révoqué
    $expected = hash_hmac('sha256', $sub . '.' . $exp . '.' . $ver, AUTH_SECRET);
    return hash_equals($expected, $sig);
}

/* Garde stricte pour endpoint admin : 401 + arrêt si jeton invalide */
function nb_require_admin(): void {
    // Lecture du token : cookie HttpOnly en priorité, fallback en-tête X-Api-Key
    $token = $_COOKIE['nb_session'] ?? $_SERVER['HTTP_X_API_KEY'] ?? '';
    if (!nb_verify_token($token)) {
        http_response_code(401);
        header('Content-Type: application/json; charset=utf-8');
        echo json_encode(['success' => false, 'error' => 'Non autorisé']);
        exit;
    }
}

/* ── CSRF Admin : nonce par requête signé avec le token admin ── */
function nb_admin_csrf_token(): string {
    $token = $_COOKIE['nb_session'] ?? $_SERVER['HTTP_X_API_KEY'] ?? '';
    if (!is_string($token)) $token = '';
    $nonce = bin2hex(random_bytes(16));
    $ts = time();
    $payload = $nonce . '.' . $ts;
    $sig = hash_hmac('sha256', $payload, $token);
    return $payload . '.' . $sig;
}

function nb_admin_csrf_validate(string $csrf): bool {
    $token = $_COOKIE['nb_session'] ?? $_SERVER['HTTP_X_API_KEY'] ?? '';
    if (!is_string($token) || $token === '') return false;
    $parts = explode('.', $csrf);
    if (count($parts) !== 3) return false;
    list($nonce, $ts, $sig) = $parts;
    if (!ctype_digit($ts)) return false;
    if ((time() - (int)$ts) > 300) return false; // 5 min max
    if ((int)$ts > time() + 30) return false;    // horodatage futur refusé
    $expected = hash_hmac('sha256', $nonce . '.' . $ts, $token);
    return hash_equals($expected, $sig);
}
