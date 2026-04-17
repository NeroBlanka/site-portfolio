<?php
/* ═══════════════════════════════════════════════
   NERO BLANKA DESIGN · Sauvegarde automatique CMS
   POST /api/save-cms.php
   Écrit cms-data.json à la racine du site.
   Auth : Header X-Api-Key (même clé que API_KEY)
   ═══════════════════════════════════════════════ */

declare(strict_types=1);

header('Content-Type: application/json; charset=utf-8');
header('X-Content-Type-Options: nosniff');

require_once __DIR__ . '/config.php';

/* ── CORS ── */
$origin = $_SERVER['HTTP_ORIGIN'] ?? '';
$allowed = ['https://neroblanka.com', 'https://www.neroblanka.com', 'http://localhost:8080', 'http://localhost'];
if (in_array($origin, $allowed, true)) {
    header("Access-Control-Allow-Origin: $origin");
    header('Access-Control-Allow-Methods: POST, OPTIONS');
    header('Access-Control-Allow-Headers: Content-Type, X-Api-Key');
}
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') { http_response_code(204); exit; }

/* ── Auth ── */
$key = $_SERVER['HTTP_X_API_KEY'] ?? '';
if (!hash_equals(API_KEY, $key)) {
    http_response_code(403);
    echo json_encode(['success' => false, 'error' => 'Clé API incorrecte — vérifiez vos Réglages admin']);
    exit;
}

/* ── Méthode ── */
if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(['success' => false, 'error' => 'Méthode non autorisée']);
    exit;
}

/* ── Lecture du body ── */
$body = file_get_contents('php://input');
$data = json_decode($body, true);
if (!is_array($data)) {
    http_response_code(400);
    echo json_encode(['success' => false, 'error' => 'JSON invalide']);
    exit;
}

/* ── Ajouter un timestamp de version pour permettre la détection de mises à jour ── */
$data['_version'] = time();

/* ── Écriture sécurisée de cms-data.json ── */
$cmsFile = realpath(__DIR__ . '/..') . '/cms-data.json';
$json    = json_encode($data, JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES);

$written = file_put_contents($cmsFile, $json, LOCK_EX);
if ($written === false) {
    http_response_code(500);
    echo json_encode(['success' => false, 'error' => 'Impossible d\'écrire cms-data.json — vérifiez les permissions du dossier']);
    exit;
}

echo json_encode(['success' => true, 'bytes' => $written]);
