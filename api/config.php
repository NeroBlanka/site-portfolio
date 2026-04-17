<?php
// ═══════════════════════════════════════════════════════════
//  NERO BLANKA DESIGN — Configuration base de données
//  ⚠️  Remplir avec vos vrais identifiants cPanel
//  ⚠️  Ne jamais committer ce fichier sur un dépôt public
// ═══════════════════════════════════════════════════════════

// Identifiants MySQL (disponibles dans cPanel > MySQL Databases)
define('DB_HOST', 'localhost');
define('DB_NAME', 'votre_nom_de_base');    // ex: neroblanka_db
define('DB_USER', 'votre_utilisateur_db'); // ex: neroblanka_user
define('DB_PASS', 'votre_mot_de_passe');

// Clé secrète pour l'API admin — générez une chaîne aléatoire longue
// Exemple : openssl rand -hex 32
define('API_KEY', '33ebda758b936ad4514d06f7de20b68977cad06fa151133d01ff73d482eb494c');

// Domaine autorisé pour les requêtes CORS (votre site)
define('ALLOWED_ORIGIN', 'https://www.neroblanka.com');

// Origine de développement local — mettre '' ou null pour désactiver en production
// En production : laisser vide pour accepter uniquement ALLOWED_ORIGIN
define('DEV_ORIGIN', 'http://localhost:8080');

// Email pour les notifications (doit correspondre à votre email cPanel)
define('NOTIF_EMAIL', 'contact@neroblanka.com');
define('NOTIF_FROM',  'noreply@neroblanka.com');

// ── Validation de la clé API uniquement ───────────────────
// Les credentials DB sont validés dans getDb() uniquement quand la DB est nécessaire
if (API_KEY === 'changez-cette-cle-secrete-longue-et-aleatoire') {
    http_response_code(503);
    header('Content-Type: application/json; charset=utf-8');
    die(json_encode(['success' => false, 'error' => 'Clé API non configurée — remplissez API_KEY dans api/config.php']));
}

// ── Rappel : désactiver DEV_ORIGIN en production ──────────
// define('DEV_ORIGIN', '');  ← décommenter cette ligne avant de déployer
