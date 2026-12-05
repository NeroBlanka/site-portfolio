<?php
// ═══════════════════════════════════════════════════════════
//  NERO BLANKA DESIGN — Endpoint inscription newsletter
//  POST /api/subscribe.php
//  Accès : public (newsletter.html, lead-magnet.html)
//  Enregistre l'abonné dans `submissions` et notifie par email.
// ═══════════════════════════════════════════════════════════

require_once __DIR__ . '/config.php';
require_once __DIR__ . '/csrf.php';
require_once __DIR__ . '/auth_guard.php'; // jeton CSRF admin accepté aussi (admin connecté sur formulaire public)
require_once __DIR__ . '/rate_limit.php';
require_once __DIR__ . '/newsletter_token.php';
require_once __DIR__ . '/acknowledge.php';

// ── CORS ─────────────────────────────────────────────────
$origin  = is_string($_SERVER['HTTP_ORIGIN'] ?? null) ? $_SERVER['HTTP_ORIGIN'] : '';
$allowed = array_filter([ALLOWED_ORIGIN, DEV_ORIGIN]);
header('Vary: Origin');
if ($origin !== '' && in_array($origin, $allowed, true)) {
    header('Access-Control-Allow-Origin: ' . $origin);
}
header('Access-Control-Allow-Methods: POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, X-CSRF-Token');
header('Content-Type: application/json; charset=utf-8');
header('X-Content-Type-Options: nosniff');
header('X-Frame-Options: DENY');
header('Cache-Control: no-store');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') { http_response_code(204); exit; }
if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    header('Allow: POST, OPTIONS');
    http_response_code(405);
    echo json_encode(['success' => false, 'error' => 'Méthode non autorisée']);
    exit;
}

// Garde-fou configuration : sans destinataire ni base, aucune inscription fiable.
if (NOTIF_EMAIL === '') {
    error_log('[NB] subscribe.php: NOTIF_EMAIL manquant — configuration incomplète');
    http_response_code(503);
    echo json_encode(['success' => false, 'error' => 'Service momentanément indisponible.']);
    exit;
}

// ── Lecture stricte des champs (aucun tableau accepté) ───
function nb_post_str(string $key, int $max, string $default = ''): string {
    $v = $_POST[$key] ?? $default;
    if (!is_string($v)) return $default;
    return mb_substr(trim(strip_tags($v)), 0, $max);
}

// ── Validation CSRF ─────────────────────────────────────
$csrf_token = $_POST['csrf_token'] ?? ($_SERVER['HTTP_X_CSRF_TOKEN'] ?? '');
$csrf_token = is_string($csrf_token) ? $csrf_token : '';
if (!nb_csrf_public_valid($csrf_token)) {
    http_response_code(403);
    echo json_encode(['success' => false, 'error' => 'Token CSRF invalide. Rechargez la page.']);
    exit;
}

// ── Honeypot anti-spam (ancien nom conservé) ─────────────
if (nb_post_str('nb_hp', 100) !== '' || nb_post_str('website_url', 100) !== '') {
    http_response_code(200); // 200 pour ne pas révéler la protection
    echo json_encode(['success' => true, 'duplicate' => false]);
    exit;
}

// ── Validation des champs ────────────────────────────────
$email  = nb_post_str('email', 254);
$name   = nb_post_str('name', 100);
$source = nb_post_str('source', 40);

if (!in_array($source, ['newsletter', 'lead-magnet', 'site'], true)) {
    $source = 'site';
}

if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
    http_response_code(422);
    echo json_encode(['success' => false, 'error' => 'Adresse email invalide.']);
    exit;
}

// ── Rate limiting APRÈS validation : 5 inscriptions / IP / minute ──
if (!nb_rate_limit('subscribe', 5, 60)) {
    header('Retry-After: 60');
    http_response_code(429);
    echo json_encode(['success' => false, 'error' => 'Trop de tentatives. Réessayez dans une minute.']);
    exit;
}

// ── Contexte de la demande ───────────────────────────────
$ip_raw  = $_SERVER['REMOTE_ADDR'] ?? 'unknown';
$ip_hash = nb_ip_hash($ip_raw);

// Référent réduit à origine + chemin : pas de query string (utm, emails).
$referer = '';
$ref_raw = $_SERVER['HTTP_REFERER'] ?? '';
if (is_string($ref_raw) && $ref_raw !== '') {
    $p = parse_url($ref_raw);
    if (is_array($p) && !empty($p['host'])) {
        $referer = ($p['scheme'] ?? 'https') . '://' . $p['host'] . ($p['path'] ?? '/');
        $referer = mb_substr($referer, 0, 300);
    }
}

$label   = $source === 'lead-magnet' ? 'Checklist brief PLV & stand' : 'Newsletter';
$type    = $source === 'lead-magnet' ? 'Newsletter:lead-magnet' : 'Newsletter';
$message = "Inscription : {$label}\n"
         . "Source   : {$source}\n"
         . "Page     : {$referer}\n"
         . "Consentement : implicite (mention affichée sous le formulaire)\n"
         . "Date     : " . gmdate('Y-m-d H:i:s') . " UTC";

$stored    = false;
$duplicate = false;

// ── Enregistrement en base ───────────────────────────────
if (DB_NAME !== '' && DB_USER !== '') {
    try {
        $pdo = new PDO(
            'mysql:host=' . DB_HOST . ';dbname=' . DB_NAME . ';charset=utf8mb4',
            DB_USER, DB_PASS,
            [
                PDO::ATTR_ERRMODE            => PDO::ERRMODE_EXCEPTION,
                PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
                PDO::ATTR_EMULATE_PREPARES   => false,
            ]
        );

        // Dédoublonnage par email ET par type : un inscrit newsletter
        // qui demande la grille doit quand même déclencher l'envoi.
        $check = $pdo->prepare(
            'SELECT id, status FROM submissions WHERE email = :email AND project_type = :type LIMIT 1'
        );
        $check->execute([':email' => $email, ':type' => $type]);

        $row = $check->fetch();
        if ($row) {
            $duplicate = true;
            $stored    = true;

            // Réinscription d'une personne désabonnée : on réactive et on notifie.
            if (in_array((string)($row['status'] ?? ''), ['archive', 'desabonne', 'annule'], true)) {
                $upd = $pdo->prepare(
                    "UPDATE submissions
                        SET status = 'nouveau',
                            message = CONCAT(COALESCE(message, ''), '\n---\nRéinscription le ', UTC_TIMESTAMP())
                      WHERE id = :id"
                );
                $upd->execute([':id' => $row['id']]);
                $duplicate = false;
            }
        } else {
            $id   = 'sub_' . bin2hex(random_bytes(12));
            $stmt = $pdo->prepare(
                'INSERT INTO submissions (id, status, name, email, company, project_type, budget, deadline, message, files_count, transfer_link, ip_hash)
                 VALUES (:id, :status, :name, :email, :company, :project_type, :budget, :deadline, :message, :files_count, :transfer_link, :ip_hash)'
            );
            $stmt->execute([
                ':id'            => $id,
                ':status'        => 'nouveau',
                ':name'          => $name !== '' ? $name : 'Abonné',
                ':email'         => $email,
                ':company'       => '',
                ':project_type'  => $type,
                ':budget'        => '',
                ':deadline'      => '',
                ':message'       => $message,
                ':files_count'   => 0,
                ':transfer_link' => null,
                ':ip_hash'       => $ip_hash,
            ]);
            $stored = true;
        }
    } catch (Throwable $e) {
        // Course entre deux requêtes : l'index unique (email, type) rejette
        // la seconde insertion. Ce n'est pas une erreur, c'est un doublon.
        if ($e instanceof PDOException && (string)$e->getCode() === '23000') {
            $duplicate = true;
            $stored    = true;
        } else {
            error_log('[NB] subscribe.php DB error: ' . $e->getMessage());
        }
    }
} else {
    error_log('[NB] subscribe.php: configuration DB absente — inscription non stockée');
}

// ── Notification email ───────────────────────────────────
// On notifie toujours, sauf doublon newsletter. Un doublon lead magnet
// doit être notifié : la personne attend la grille.
$mailed = false;
$unsubUrl = nb_unsub_url($email);
if (!$duplicate || $source === 'lead-magnet') {
    // Sujet en ASCII : mail() n'encode pas les en-têtes non ASCII.
    $subjectLabel = str_replace(['—', '–'], '-', $label);
    $subject = 'Nouvelle inscription - ' . $subjectLabel . ' (' . $email . ')';
    $body    = "Nouvelle inscription\n\n"
             . "Email   : {$email}\n"
             . ($name !== '' ? "Nom     : {$name}\n" : '')
             . "Source  : {$source}\n"
             . "Page    : {$referer}\n\n"
             . ($source === 'lead-magnet' ? "ACTION : envoyer la checklist PDF « Brief PLV & stand » à cet email (sous 2 jours ouvrés).\n\n" : '')
             . ($duplicate ? "NOTE : adresse déjà inscrite, demande répétée.\n\n" : '');

    $headers = 'From: ' . NOTIF_FROM . "\r\n"
             . 'Reply-To: ' . $email . "\r\n"
             . "MIME-Version: 1.0\r\n"
             . "Content-Type: text/plain; charset=utf-8\r\n"
             . 'Message-ID: <' . bin2hex(random_bytes(12)) . '@neroblanka.com>';

    $body .= "\n"
          . ($unsubUrl !== ''
                ? "Lien de désinscription à inclure dans les emails :\n{$unsubUrl}\n"
                : "ATTENTION : AUTH_SECRET manquant, aucun lien de désinscription généré.\n")
          . "\n---\nConsentement implicite, mention affichée sous le formulaire.";

    $mailed = @mail(
        NOTIF_EMAIL,
        $subject,
        $body,
        $headers,
        '-f' . NOTIF_FROM
    );

    if (!$mailed) {
        error_log('[NB] subscribe.php: échec mail() pour ' . substr(hash('sha256', strtolower($email)), 0, 12));
    }
}

// ── Accusé de réception à l'abonné ──────────────────────
// Appel inconditionnel : le doublon est absorbé par le quota (1 accusé
// newsletter / 24 h), pas par une branche. Le chemin de code reste
// identique pour une première inscription et une réinscription.
try {
    nb_ack_subscribe([
        'email'     => $email,
        'source'    => $source,
        'unsub_url' => $unsubUrl,
    ]);
} catch (Throwable $e) {
    error_log('[NB] subscribe.php ack error: ' . $e->getMessage());
}

// ── Réponse ──────────────────────────────────────────────
if (!$stored && !$mailed) {
    http_response_code(500);
    echo json_encode(['success' => false, 'error' => "Inscription impossible pour le moment. Écrivez à contact@neroblanka.com."]);
    exit;
}

http_response_code(201);
// Réponse volontairement non discriminante : ne révèle pas si l'adresse
// est déjà inscrite (énumération de liste).
echo json_encode(['success' => true]);
