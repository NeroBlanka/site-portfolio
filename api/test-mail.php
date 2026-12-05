<?php
// ═══════════════════════════════════════════════════════════
//  NERO BLANKA DESIGN — Endpoint de test d'envoi email
//  POST /api/test-mail.php
//  Accès : admin uniquement (cookie nb_session ou X-Api-Key)
//
//  Envoie un message de test à NOTIF_EMAIL (contact@neroblanka.com)
//  et retourne le résultat de mail(), le chemin sendmail et la
//  dernière erreur PHP — permet de vérifier la livraison en
//  production depuis cPanel sans toucher au site.
// ═══════════════════════════════════════════════════════════

require_once __DIR__ . '/config.php';
require_once __DIR__ . '/auth_guard.php';

header('Content-Type: application/json; charset=utf-8');
header('X-Content-Type-Options: nosniff');
header('X-Frame-Options: DENY');
header('Cache-Control: no-store');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') { http_response_code(204); exit; }
if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(['success' => false, 'error' => 'Method not allowed']);
    exit;
}

$key = $_COOKIE['nb_session'] ?? $_SERVER['HTTP_X_API_KEY'] ?? '';
if (!nb_verify_token($key)) {
    http_response_code(401);
    echo json_encode(['success' => false, 'error' => 'Non autorisé']);
    exit;
}

$subject = 'Test envoi email — ' . date('Y-m-d H:i:s');
$encoded = '=?UTF-8?B?' . base64_encode($subject) . '?=';
$body = "Message de test envoyé depuis /api/test-mail.php\n\n"
      . "Date    : " . date('Y-m-d H:i:s') . " (heure serveur)\n"
      . "Site    : " . (defined('ALLOWED_ORIGIN') ? ALLOWED_ORIGIN : 'Nero Blanka') . "\n"
      . "PHP     : " . PHP_VERSION . "\n"
      . "OS      : " . PHP_OS . "\n\n"
      . "Si vous recevez ce message, mail() fonctionne depuis le serveur.\n"
      . "Sinon, vérifier : boîte contact@neroblanka.com, SPF/DKIM, logs cPanel.\n";

$ok = @mail(
    NOTIF_EMAIL,
    $encoded,
    $body,
    'From: ' . NOTIF_FROM . "\r\n"
    . 'Reply-To: ' . NOTIF_EMAIL . "\r\n"
    . "MIME-Version: 1.0\r\n"
    . "Content-Type: text/plain; charset=utf-8\r\n"
    . 'Message-ID: <' . bin2hex(random_bytes(12)) . '@neroblanka.com>',
    '-f' . NOTIF_FROM
);

$err = error_get_last();
echo json_encode([
    'success'       => $ok,
    'to'            => NOTIF_EMAIL,
    'from'          => NOTIF_FROM,
    'sendmail_path' => ini_get('sendmail_path'),
    'error'         => $err ? $err['message'] : null,
]);
