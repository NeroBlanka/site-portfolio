<?php
// Accès direct interdit : ces fichiers ne sont que des dépendances incluses.
// Indépendant du serveur (.htaccess ignoré par nginx, etc.).
if (isset($_SERVER['SCRIPT_FILENAME'])
    && realpath($_SERVER['SCRIPT_FILENAME']) === realpath(__FILE__)) {
    http_response_code(404);
    exit;
}
// ═══════════════════════════════════════════════════════════
//  NERO BLANKA DESIGN — Jeton de désinscription newsletter
//  HMAC déterministe : même email → même lien, sans stockage.
//  Échoue fermé si AUTH_SECRET est absent.
// ═══════════════════════════════════════════════════════════

function nb_unsub_secret(): string {
    $secret = defined('AUTH_SECRET') && is_string(AUTH_SECRET) ? AUTH_SECRET : '';
    if ($secret === '') {
        error_log('[NB] newsletter_token: AUTH_SECRET manquant — jetons refusés');
        return '';
    }
    // Clé dédiée, dérivée : une fuite de session n'expose pas les jetons.
    return hash_hmac('sha256', 'unsub-key-v1', $secret, true);
}

function nb_unsub_token(string $email): string {
    $key = nb_unsub_secret();
    if ($key === '') return '';
    return substr(hash_hmac('sha256', 'unsub|' . strtolower(trim($email)), $key), 0, 32);
}

function nb_unsub_valid(string $email, string $token): bool {
    $expected = nb_unsub_token($email);
    return $expected !== '' && $token !== '' && hash_equals($expected, $token);
}

function nb_unsub_url(string $email): string {
    $token = nb_unsub_token($email);
    if ($token === '') return '';
    $base = defined('ALLOWED_ORIGIN') && ALLOWED_ORIGIN !== ''
        ? rtrim(ALLOWED_ORIGIN, '/')
        : 'https://www.neroblanka.com';
    return $base . '/desinscription.html?e=' . rawurlencode($email) . '&t=' . $token;
}
