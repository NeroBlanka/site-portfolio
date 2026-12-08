<?php
/* ═══════════════════════════════════════════════
   NERO BLANKA DESIGN · Sauvegarde automatique CMS
   POST /api/save-cms.php
   Écrit cms-data.json à la racine du site.
   Auth : Cookie HttpOnly (nb_session) ou header X-Api-Key
   ═══════════════════════════════════════════════ */

declare(strict_types=1);

header('Content-Type: application/json; charset=utf-8');
header('X-Content-Type-Options: nosniff');
header('X-Frame-Options: DENY');

require_once __DIR__ . '/config.php';
require_once __DIR__ . '/auth_guard.php';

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
$key = $_COOKIE['nb_session'] ?? $_SERVER['HTTP_X_API_KEY'] ?? '';
if (!nb_verify_token($key)) {
    http_response_code(403);
    echo json_encode(['success' => false, 'error' => 'Session invalide — reconnecte-toi']);
    exit;
}

/* ── Rate limiting (10 sauvegardes / IP / 60s) ── */
require_once __DIR__ . '/rate_limit.php';
if (!nb_rate_limit('admin_save', 10)) {
    http_response_code(429);
    echo json_encode(['success' => false, 'error' => 'Trop de requêtes, réessayez dans une minute.']);
    exit;
}

/* ── Méthode ── */
if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(['success' => false, 'error' => 'Méthode non autorisée']);
    exit;
}

/* ── Validation CSRF admin ── */
$csrf = $_SERVER['HTTP_X_CSRF_TOKEN'] ?? '';
if (!nb_admin_csrf_validate($csrf)) {
    http_response_code(403);
    echo json_encode(['success' => false, 'error' => 'Token CSRF invalide']);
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

/* ── Validation et sanitisation côté serveur ── */
function sanitize_cms_text($val, int $max = 500): string {
    if (!is_string($val)) return '';
    $val = strip_tags($val);
    $val = preg_replace('/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/', '', $val);
    return mb_substr(trim($val), 0, $max);
}

function sanitize_cms_array(array $data): array {
    $whitelist = [
        'meta.title', 'meta.desc', 'hero.eyebrow', 'hero.title1', 'hero.title2',
        'hero.subtitle', 'hero.cta1', 'hero.cta2', 'hero.stat1num', 'hero.stat1lbl',
        'hero.stat2num', 'hero.stat2lbl', 'hero.stat3num', 'hero.stat3lbl',
        'hero.tag1', 'hero.tag2', 'hero.tag3', 'hero.photo.name', 'hero.photo.role',
        'about.title', 'about.p1', 'about.p2', 'about.photo.year', 'about.photo.caption',
        'about.photo.tag', 'pillar0.title', 'pillar0.text', 'pillar1.title', 'pillar1.text',
        'pillar2.title', 'pillar2.text', 'exp.sectionTitle',
        'exp1.title', 'exp1.years', 'exp1.desc', 'exp1.tags',
        'exp2.title', 'exp2.years', 'exp2.desc', 'exp2.tags',
        'exp3.title', 'exp3.years', 'exp3.desc', 'exp3.tags',
        'svc1.domain', 'svc1.title', 'svc1.desc', 'svc1.price', 'svc1.priceMention', 'svc1.items',
        'svc2.domain', 'svc2.title', 'svc2.desc', 'svc2.price', 'svc2.priceMention', 'svc2.items',
        'svc3.domain', 'svc3.title', 'svc3.desc', 'svc3.price', 'svc3.priceMention', 'svc3.items',
        'contact.title', 'contact.intro', 'contact.email', 'contact.website',
        'contact.phone', 'contact.location', 'contact.availability', 'contact.delays',
        // Liens de prise de rendez-vous (panneau Couleurs & SEO)
        'cal.brief', 'cal.decouverte',
        'services.sectionTitle', 'services.sectionSub',
        'footer.brand', 'footer.brandSuffix', 'footer.sub', 'footer.copy', 'footer.expertise',
        'dispo.status', 'dispo.month', 'dispo.slots',
        'colors.nero', 'colors.nero_hex', 'colors.blanka', 'colors.blanka_hex',
        'colors.gris', 'colors.gris_hex', 'colors.perle', 'colors.perle_hex',
        // References
        'references.title', 'references.brands', 'references.subtitle',
        // Problem
        'probleme.label', 'probleme.title', 'probleme.desc',
        'probleme.before.title', 'probleme.before.desc',
        'probleme.after.title', 'probleme.after.desc',
        'probleme.cta',
        // FAQ
        'faq.label', 'faq.title',
    ];
    $clean = [];
    foreach ($data as $k => $v) {
        if (in_array($k, $whitelist, true)) {
            $clean[$k] = is_string($v) ? sanitize_cms_text($v, 1000) : $v;
        } elseif (strpos($k, '_') === 0 || strpos($k, 'nb_cms_photo_') === 0) {
            $clean[$k] = $v; // internal keys, photos
        }
    }
    if (isset($data['_projects']) && is_array($data['_projects'])) {
        $clean['_projects'] = array_slice(array_map(function($p) {
            return [
                'id' => sanitize_cms_text($p['id'] ?? '', 40),
                'num' => sanitize_cms_text($p['num'] ?? '', 10),
                'title' => sanitize_cms_text($p['title'] ?? '', 200),
                'categoryDisplay' => sanitize_cms_text($p['categoryDisplay'] ?? '', 100),
                'desc' => sanitize_cms_text($p['desc'] ?? '', 1000),
                'challenge' => sanitize_cms_text($p['challenge'] ?? '', 1000),
                'solution' => sanitize_cms_text($p['solution'] ?? '', 1000),
                'tools' => sanitize_cms_text($p['tools'] ?? '', 200),
                'date' => sanitize_cms_text($p['date'] ?? '', 20),
                'heroType' => sanitize_cms_text($p['heroType'] ?? '', 20),
                'category' => sanitize_cms_text($p['category'] ?? '', 50),
                'tags' => sanitize_cms_text($p['tags'] ?? '', 200),
                // Champs du projet non édités dans l'admin : conservés tels quels
                'status' => sanitize_cms_text($p['status'] ?? '', 20),
                'result' => sanitize_cms_text($p['result'] ?? '', 600),
                'credit' => sanitize_cms_text($p['credit'] ?? '', 40),
            ];
        }, $data['_projects']), 0, 50);
    }
    if (isset($data['_temoignages']) && is_array($data['_temoignages'])) {
        $clean['_temoignages'] = array_slice(array_map(function($t) {
            return [
                'id' => sanitize_cms_text($t['id'] ?? '', 40),
                // num/href : design « Preuves » v52 (numéro de carte + lien fiche projet)
                'num' => sanitize_cms_text($t['num'] ?? '', 4),
                'href' => (is_string($t['href'] ?? null) && preg_match('/^[a-zA-Z0-9._\-\/]{1,120}$/', $t['href'])) ? $t['href'] : '',
                'name' => sanitize_cms_text($t['name'] ?? '', 100),
                'role' => sanitize_cms_text($t['role'] ?? '', 200),
                'initials' => sanitize_cms_text($t['initials'] ?? '', 10),
                'text' => sanitize_cms_text($t['text'] ?? '', 1000),
                'active' => !empty($t['active']),
            ];
        }, $data['_temoignages']), 0, 20);
    }
    $clean['_version'] = time();
    return $clean;
}

$cleaned = sanitize_cms_array($data);

/* ── Ajouter un timestamp de version pour permettre la détection de mises à jour ── */
$cleaned['_version'] = time();

/* ── Écriture sécurisée de cms-data.json ── */
$cmsFile = realpath(__DIR__ . '/..') . '/cms-data.json';
$json    = json_encode($cleaned, JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES);

$written = file_put_contents($cmsFile, $json, LOCK_EX);
if ($written === false) {
    http_response_code(500);
    echo json_encode(['success' => false, 'error' => 'Impossible d\'écrire cms-data.json — vérifiez les permissions du dossier']);
    exit;
}

echo json_encode(['success' => true, 'bytes' => $written]);
