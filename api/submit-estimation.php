<?php
/**
 * NERO BLANKA — Endpoint sauvegarde estimation
 * POST /api/submit-estimation.php
 * Sauvegarde les données du calculateur de budget + contact
 */

header('Content-Type: application/json; charset=utf-8');
header('X-Content-Type-Options: nosniff');
header('X-Frame-Options: DENY');

require_once __DIR__ . '/config.php';
require_once __DIR__ . '/csrf.php';
require_once __DIR__ . '/auth_guard.php'; // jeton CSRF admin accepté aussi (admin connecté sur formulaire public)

// CORS
$origin = $_SERVER['HTTP_ORIGIN'] ?? '';
$allowed = array_filter([ALLOWED_ORIGIN, DEV_ORIGIN]);
if (in_array($origin, $allowed, true)) {
    header("Access-Control-Allow-Origin: $origin");
}
header('Access-Control-Allow-Methods: POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') { http_response_code(204); exit; }
if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(['success' => false, 'error' => 'Méthode non autorisée']);
    exit;
}

// Rate limiting
require_once __DIR__ . '/rate_limit.php';
if (!nb_rate_limit('estimation', 10, 60)) {
    http_response_code(429);
    echo json_encode(['success' => false, 'error' => 'Trop de requêtes']);
    exit;
}

// Validation CSRF
$csrf_token = $_POST['csrf_token'] ?? $_SERVER['HTTP_X_CSRF_TOKEN'] ?? '';
if (!nb_csrf_public_valid($csrf_token)) {
    http_response_code(403);
    echo json_encode(['success' => false, 'error' => 'Token CSRF invalide. Rechargez la page.']);
    exit;
}

// Lire les données
$body = json_decode(file_get_contents('php://input'), true) ?: [];

// Validation
$email = filter_var($body['contact']['email'] ?? '', FILTER_VALIDATE_EMAIL);
if (!$email) {
    http_response_code(400);
    echo json_encode(['success' => false, 'error' => 'Email invalide']);
    exit;
}

$phone = preg_replace('/[^0-9+\s\-]/', '', $body['contact']['phone'] ?? '');

// Préparer les données
$estimation = [
    'email'        => $email,
    'phone'        => $phone ?: null,
    'prestation'   => $body['prestation'] ?? '',
    'complexite'   => $body['complexite'] ?? '',
    'secteur'      => $body['secteur'] ?? '',
    'supports'     => $body['supports'] ?? '',
    'urgence'      => $body['urgence'] ?? '',
    'existant'     => $body['existant'] ?? '',
    'options'      => $body['options'] ?? [],
    'source'       => $body['source'] ?? 'calculator',
    'created_at'   => date('Y-m-d H:i:s'),
];

// Sauvegarder en JSON (backup fichier), hors racine web (PII : emails, téléphones).
// Si le stockage privé est indisponible, on NE perd pas le lead : l'email de
// notification ci-dessous reste envoyé (le fichier n'est qu'un backup).
$dataDir = nb_data_dir();
if ($dataDir !== '') {
    $estFile = $dataDir . '/estimations.json';
    $fh = @fopen($estFile, 'c+');
    if ($fh !== false) {
        if (flock($fh, LOCK_EX)) {
            $raw = stream_get_contents($fh);
            $estimations = json_decode($raw ?: '[]', true);
            if (!is_array($estimations)) $estimations = [];
            $estimations[] = $estimation;
            $estimations = array_slice($estimations, -1000); // garder les 1000 dernières
            rewind($fh);
            ftruncate($fh, 0);
            fwrite($fh, json_encode($estimations, JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT));
            fflush($fh);
            flock($fh, LOCK_UN);
        }
        fclose($fh);
        @chmod($estFile, 0600);
    } else {
        error_log('[NB] submit-estimation: backup JSON indisponible, email seul');
    }
}

// Email de notification
$subject = str_replace(["\r", "\n"], '', '📊 Nouvelle estimation — ' . ($estimation['prestation'] ?: 'Branding'));
$body = "Nouvelle estimation calculée\n\n"
     . "Email    : {$email}\n"
     . "Téléphone: {$phone}\n"
     . "Prestation: {$estimation['prestation']}\n"
     . "Secteur  : {$estimation['secteur']}\n"
     . "Urgence  : {$estimation['urgence']}\n"
     . "Options  : " . implode(', ', $estimation['options']) . "\n";

@mail(NOTIF_EMAIL, $subject, $body, "From: " . NOTIF_FROM . "\r\nContent-Type: text/plain; charset=utf-8");

echo json_encode(['success' => true]);
