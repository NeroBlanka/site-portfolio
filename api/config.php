<?php
// Accès direct interdit : ces fichiers ne sont que des dépendances incluses.
// Indépendant du serveur (.htaccess ignoré par nginx, etc.).
if (isset($_SERVER['SCRIPT_FILENAME'])
    && realpath($_SERVER['SCRIPT_FILENAME']) === realpath(__FILE__)) {
    http_response_code(404);
    exit;
}
// Ne jamais exposer les erreurs PHP aux clients en production.
error_reporting(0);
ini_set('display_errors', '0');
ini_set('log_errors', '1');
header('X-Content-Type-Options: nosniff');
header('X-Frame-Options: DENY');

// ═══════════════════════════════════════════════════════════
//  NERO BLANKA DESIGN — Configuration base de données
//  ⚠️  Remplir avec vos vrais identifiants cPanel
//  ⚠️  Ne jamais committer ce fichier sur un dépôt public
// ═══════════════════════════════════════════════════════════

// ── Charger le fichier .env s'il existe (développement local) ──
// NB_CONFIG_LOADED autorise l'inclusion de .env.php depuis ce fichier.
// Sans ce marqueur, .env.php répond 403 (protection contre l'accès direct).
if (!defined('NB_CONFIG_LOADED')) {
    define('NB_CONFIG_LOADED', true);
}

// Recherche du fichier de configuration, du plus sûr au plus historique :
// 1. chemin explicite via la variable d'environnement NB_ENV_FILE ;
// 2. hors racine web : /home/<compte>/nb-config/.env.php (recommandé) ;
// 3. historique : dans public_html (protégé par .htaccess/nginx).
$envCandidates = [];
$envExplicit = getenv('NB_ENV_FILE');
if (is_string($envExplicit) && $envExplicit !== '') {
    $envCandidates[] = $envExplicit;
}
$docRoot = rtrim((string)($_SERVER['DOCUMENT_ROOT'] ?? ''), '/');
if ($docRoot !== '') {
    $envCandidates[] = dirname($docRoot) . '/nb-config/.env.php';
}
// 4. équivalent CLI (DOCUMENT_ROOT absent en ligne de commande / cron) :
//    <parent du site>/nb-config/.env.php
$envCandidates[] = dirname(dirname(__DIR__)) . '/nb-config/.env.php';
$envCandidates[] = dirname(__DIR__) . '/.env.php';

$envFile = dirname(__DIR__) . '/.env';
$envPhpFile = '';
foreach ($envCandidates as $candidate) {
    if (!is_string($candidate) || $candidate === '') continue;

    $real = realpath($candidate);
    if ($real === false || !is_file($real) || !is_readable($real)) continue;

    // Un .env classique inclus par require_once viderait ses secrets dans la
    // réponse HTTP. On n'accepte qu'un fichier .php commençant par <?php.
    if (strtolower(pathinfo($real, PATHINFO_EXTENSION)) !== 'php') {
        error_log('[NB] config: fichier ignoré (extension non .php)');
        continue;
    }
    // Tolérer un BOM UTF-8 ou des espaces/retours avant la balise : un
    // .env.php édité sur le serveur peut commencer par un BOM, ce qui ne doit
    // pas provoquer un 403 global après déploiement.
    $head = (string) file_get_contents($real, false, null, 0, 24);
    $head = preg_replace('/^\xEF\xBB\xBF/', '', $head);
    $head = ltrim($head);
    if (strncmp($head, '<?php', 5) !== 0) {
        error_log('[NB] config: fichier ignoré (ne commence pas par <?php)');
        continue;
    }

    $envPhpFile = $real;
    break;
}

if ($envPhpFile !== '') {
    // .env.php contient des appels putenv() — on l'exécute directement.
    // Toute sortie parasite (BOM, espace avant <?php) est capturée puis jetée :
    // sinon elle précède le JSON des endpoints et casse les réponses.
    ob_start();
    require_once $envPhpFile;
    $nbEnvNoise = ob_get_clean();
    if (is_string($nbEnvNoise) && $nbEnvNoise !== '') {
        error_log('[NB] config: sortie parasite ignorée depuis .env.php (' . strlen($nbEnvNoise) . ' octet(s))');
    }
} elseif (file_exists($envFile)) {
    // .env brut en KEY=VALUE
    foreach (file($envFile, FILE_IGNORE_NEW_LINES | FILE_SKIP_EMPTY_LINES) as $line) {
        $line = trim($line);
        if ($line === '' || $line[0] === '#') continue;
        if (strpos($line, '=') === false) continue;
        [$key, $value] = explode('=', $line, 2);
        $key = trim($key);
        $value = trim($value, " \t\n\r\0\x0B\"'");
        if (!getenv($key)) {
            putenv("$key=$value");
            $_ENV[$key] = $value;
        }
    }
}

// ── Production : définir ces variables d'environnement dans cPanel
//    (Variable d'environnement) ou via .htaccess :
//      SetEnv DB_HOST "votre_hôte"
//      SetEnv DB_NAME "votre_nom_de_base"
//      SetEnv DB_USER "votre_utilisateur_db"
//      SetEnv DB_PASS "votre_mot_de_passe"
//      SetEnv ADMIN_USERNAME "admin"
//      SetEnv ADMIN_PASS_HASH "$2y$12$..."
//      SetEnv AUTH_SECRET "votre_secret_hex"

// Identifiants MySQL (disponibles dans cPanel > MySQL Databases)
define('DB_HOST', getenv('DB_HOST') ?: 'localhost');
define('DB_NAME', getenv('DB_NAME') ?: '');
define('DB_USER', getenv('DB_USER') ?: '');
define('DB_PASS', getenv('DB_PASS') ?: '');

// ── Authentification admin (vérifiée 100% côté serveur) ───────────────
define('ADMIN_USERNAME', getenv('ADMIN_USERNAME') ?: '');

// Le hash du mot de passe est stocké dans .admin_hash (priorité) ou en variable d'environnement.
// Emplacements, du plus sûr au plus historique :
// 1. chemin explicite NB_ADMIN_HASH_FILE ;
// 2. hors racine web : <parent du site>/nb-config/.admin_hash (recommandé) ;
// 3. historique : à la racine du site (protégé par .htaccess/nginx).
$hashCandidates = [];
$hashExplicit = getenv('NB_ADMIN_HASH_FILE');
if (is_string($hashExplicit) && $hashExplicit !== '') {
    $hashCandidates[] = $hashExplicit;
}
$preferredHashFile = dirname(dirname(__DIR__)) . '/nb-config/.admin_hash';
$hashCandidates[] = $preferredHashFile;
$hashCandidates[] = dirname(__DIR__) . '/.admin_hash';

$adminHashFile = '';
foreach ($hashCandidates as $candidate) {
    if (is_file($candidate) && is_readable($candidate)) {
        $adminHashFile = $candidate;
        break;
    }
}
if ($adminHashFile === '') {
    // Aucun fichier existant : destination d'écriture préférée, hors racine web.
    $adminHashFile = $preferredHashFile;
}
define('ADMIN_HASH_FILE', $adminHashFile);

// Destination d'ÉCRITURE du prochain changement de mot de passe : toujours
// l'emplacement hors racine web si son dossier est inscriptible (jamais le
// docroot par défaut). Repli sur l'emplacement actif sinon.
$adminHashWriteFile = $hashExplicit !== '' && is_string($hashExplicit) ? $hashExplicit : $preferredHashFile;
$adminHashWriteDir  = dirname($adminHashWriteFile);
if (!is_dir($adminHashWriteDir)) {
    @mkdir($adminHashWriteDir, 0700, true);
}
if (!is_writable($adminHashWriteDir)) {
    $adminHashWriteFile = $adminHashFile;
}
define('ADMIN_HASH_WRITE_FILE', $adminHashWriteFile);

// Compteur de rotation du mot de passe (hors racine web). Incrémenté à chaque
// changement : il rend la révocation des jetons durable, même si le fichier
// de hash est supprimé ou remplacé par un ancien déploiement.
define('ADMIN_ROTATION_FILE', getenv('NB_ADMIN_ROTATION_FILE')
    ?: dirname(dirname(__DIR__)) . '/nb-config/.admin_rotation');

// Le hash de l'ENVIRONNEMENT ne sert que d'amorçage : dès qu'une rotation a eu
// lieu (compteur > 0), l'absence de fichier de hash fait échouer l'auth
// (fail-closed) au lieu de ressusciter l'ancien mot de passe.
$adminRotFile = ADMIN_ROTATION_FILE;
$adminRotated = is_file($adminRotFile) && trim((string) file_get_contents($adminRotFile)) !== '0'
    && trim((string) file_get_contents($adminRotFile)) !== '';

if (is_file($adminHashFile) && is_readable($adminHashFile)) {
    define('ADMIN_PASS_HASH', trim((string) file_get_contents($adminHashFile)));
} elseif ($adminRotated) {
    define('ADMIN_PASS_HASH', ''); // fail-closed : ne jamais retomber sur l'ancien hash
} else {
    define('ADMIN_PASS_HASH', getenv('ADMIN_PASS_HASH') ?: '');
}
define('AUTH_SECRET', getenv('AUTH_SECRET') ?: '');

/* Compteur de rotation courant (chaîne numérique). */
function nb_admin_rotation(): string {
    if (defined('ADMIN_ROTATION_FILE') && is_file(ADMIN_ROTATION_FILE)) {
        $v = trim((string) file_get_contents(ADMIN_ROTATION_FILE));
        if ($v !== '' && ctype_digit($v)) return $v;
    }
    return '0';
}

/* Empreinte d'adresse IP : HMAC-SHA256 avec un secret serveur.
   Jamais la valeur brute, jamais un simple SHA-256 réversible par force brute.
   Clé : AUTH_SECRET ; à défaut, un poivre aléatoire propre à l'installation
   conservé hors racine web (nb-config/.ip_pepper, créé au premier usage). */
function nb_ip_hash(string $ip): string {
    if (defined('AUTH_SECRET') && AUTH_SECRET !== '') {
        $key = hash_hmac('sha256', 'nb-ip-hash-v1', AUTH_SECRET);
    } else {
        $explicit = getenv('IP_HASH_PEPPER');
        if (is_string($explicit) && $explicit !== '') {
            $key = $explicit;
        } else {
            $pepperFile = dirname(dirname(__DIR__)) . '/nb-config/.ip_pepper';
            $stored = is_file($pepperFile) ? trim((string) file_get_contents($pepperFile)) : '';
            if ($stored === '') {
                $dir = dirname($pepperFile);
                if (!is_dir($dir)) { @mkdir($dir, 0700, true); }
                $stored = bin2hex(random_bytes(32));
                if (@file_put_contents($pepperFile, $stored, LOCK_EX) !== false) {
                    @chmod($pepperFile, 0600);
                }
            }
            $key = $stored !== '' ? hash_hmac('sha256', 'nb-ip-hash-v1', $stored) : 'nb-ip-hash-v1';
        }
    }
    return hash_hmac('sha256', $ip, $key);
}

/* Répertoire de données privées, hors racine web si possible.
   Retourne '' si aucun emplacement inscriptible n'a pu être créé. */
function nb_data_dir(): string {
    $dir = getenv('NB_DATA_DIR');
    if (!is_string($dir) || $dir === '') {
        $dir = dirname(dirname(__DIR__)) . '/nb-data';
    }
    if (!is_dir($dir)) {
        @mkdir($dir, 0700, true);
    }
    return is_dir($dir) ? $dir : '';
}

// Domaine autorisé pour les requêtes CORS (votre site)
define('ALLOWED_ORIGIN', 'https://www.neroblanka.com');

// Origine de développement local — vide en production pour n'accepter que ALLOWED_ORIGIN
define('DEV_ORIGIN', '');

// Email pour les notifications (doit correspondre à votre email cPanel)
define('NOTIF_EMAIL', 'contact@neroblanka.com');
define('NOTIF_FROM',  'noreply@neroblanka.com');

// ── Note sécurité ─────────────────────────────────────────
// L'état « auth configurée » est vérifié dans auth_guard.php (nb_auth_configured),
// UNIQUEMENT sur le chemin admin — pour ne jamais bloquer les endpoints publics
// (formulaire de contact, analytics) si l'admin n'est pas encore configuré.
