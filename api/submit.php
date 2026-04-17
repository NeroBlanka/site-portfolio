<?php
// ═══════════════════════════════════════════════════════════
//  NERO BLANKA DESIGN — Endpoint soumission formulaire
//  POST /api/submit.php
//  Accès : public (formulaire de contact)
// ═══════════════════════════════════════════════════════════

require_once __DIR__ . '/config.php';

// ── CORS ─────────────────────────────────────────────────
$origin  = $_SERVER['HTTP_ORIGIN'] ?? '';
$allowed = array_filter([ALLOWED_ORIGIN, DEV_ORIGIN]);
if (in_array($origin, $allowed, true)) {
    header('Access-Control-Allow-Origin: ' . $origin);
}
header('Access-Control-Allow-Methods: POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');
header('Content-Type: application/json; charset=utf-8');
header('X-Content-Type-Options: nosniff');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') { http_response_code(204); exit; }
if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(['success' => false, 'error' => 'Method not allowed']);
    exit;
}

// ── Vérification taille requête avant tout traitement ─────
// 520 Mo max = 500 Mo fichier + 20 Mo overhead formulaire
$content_length = (int)($_SERVER['CONTENT_LENGTH'] ?? 0);
if ($content_length > 520 * 1024 * 1024) {
    http_response_code(413);
    echo json_encode(['success' => false, 'error' => 'Fichiers trop volumineux (max 500 Mo)']);
    exit;
}

// ── Validation des champs ────────────────────────────────
function clean(string $val, int $max): string {
    return mb_substr(trim(strip_tags($val)), 0, $max);
}
function valid_email(string $email): bool {
    return (bool) filter_var($email, FILTER_VALIDATE_EMAIL);
}

$name          = clean($_POST['name']          ?? '', 100);
$email         = clean($_POST['email']         ?? '', 254);
$company       = clean($_POST['company']       ?? '', 150);
$project_type  = clean($_POST['project_type']  ?? '', 100);
$message       = clean($_POST['message']       ?? '', 3000);
// Lien SwissTransfer : URL https uniquement, max 500 chars
$transfer_link_raw = trim($_POST['transfer_link'] ?? '');
$transfer_link = '';
if ($transfer_link_raw !== '') {
    $validated = filter_var($transfer_link_raw, FILTER_VALIDATE_URL);
    if ($validated && strpos($validated, 'https://') === 0) {
        $transfer_link = mb_substr($validated, 0, 500);
    }
}

if (empty($name) || !valid_email($email) || empty($message)) {
    http_response_code(422);
    echo json_encode(['success' => false, 'error' => 'Champs requis manquants ou invalides']);
    exit;
}

// ── Rate limiting atomique (1 soumission / IP / 60s) ─────
$ip_hash   = hash('sha256', $_SERVER['REMOTE_ADDR'] ?? 'unknown');
$rate_file = sys_get_temp_dir() . '/nb_rate_' . $ip_hash;
$fh = fopen($rate_file, 'c+');
if ($fh !== false) {
    if (flock($fh, LOCK_EX)) {
        $last_ts = (int) stream_get_contents($fh);
        if ($last_ts > 0 && (time() - $last_ts) < 60) {
            flock($fh, LOCK_UN);
            fclose($fh);
            http_response_code(429);
            echo json_encode(['success' => false, 'error' => 'Trop de tentatives. Réessayez dans une minute.']);
            exit;
        }
        rewind($fh);
        ftruncate($fh, 0);
        fwrite($fh, (string) time());
        flock($fh, LOCK_UN);
    }
    fclose($fh);
}

// ── Connexion PDO ────────────────────────────────────────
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
} catch (PDOException $e) {
    http_response_code(500);
    echo json_encode(['success' => false, 'error' => 'Erreur de connexion base de données']);
    exit;
}

// ── Traitement des fichiers joints ───────────────────────
// MIME autorisés — SVG exclu (risque XSS stocké)
$MIME_TO_EXT = [
    'image/jpeg'      => 'jpg',
    'image/png'       => 'png',
    'image/webp'      => 'webp',
    'image/gif'       => 'gif',
    'application/pdf' => 'pdf',
];
$MAX_FILE_BYTES = 500 * 1024 * 1024; // 500 Mo
$saved_count    = 0;
$upload_dir     = null;

if (!empty($_FILES['attachments']['name'][0])) {
    $id_tmp      = bin2hex(random_bytes(16)); // ID temporaire pour le dossier
    $upload_dir  = dirname(__DIR__) . '/uploads/' . $id_tmp . '/';

    if (!is_dir($upload_dir)) {
        mkdir($upload_dir, 0755, true);
        // Bloquer l'exécution PHP dans ce sous-dossier
        file_put_contents($upload_dir . '.htaccess',
            "Options -Indexes\nphp_flag engine off\n" .
            "<FilesMatch \"\\.php$\">\n  Require all denied\n</FilesMatch>\n"
        );
    }

    $finfo     = new finfo(FILEINFO_MIME_TYPE); // Une seule instance
    $files_arr = $_FILES['attachments'];
    $count     = count($files_arr['name']);

    for ($i = 0; $i < min($count, 6); $i++) {
        if ($files_arr['error'][$i] !== UPLOAD_ERR_OK)   continue;
        if ($files_arr['size'][$i]  >  $MAX_FILE_BYTES)  continue;

        // Vérification MIME réelle (pas l'extension déclarée)
        $mime = $finfo->file($files_arr['tmp_name'][$i]);
        if (!isset($MIME_TO_EXT[$mime]))                  continue;

        // Nom sécurisé : base sanitisée + index + extension canonique issue du MIME réel
        $orig_base = preg_replace('/[^a-zA-Z0-9_-]/', '_',
            mb_substr(pathinfo(basename($files_arr['name'][$i]), PATHINFO_FILENAME), 0, 40)
        ) ?: 'file';
        $safe_name = $orig_base . '_' . $i . '.' . $MIME_TO_EXT[$mime];
        $dest      = $upload_dir . $safe_name;

        if (move_uploaded_file($files_arr['tmp_name'][$i], $dest)) {
            $saved_count++;
        }
    }
}

// ── Insertion en base avec le vrai nombre de fichiers ────
$id = 'sub_' . bin2hex(random_bytes(12)); // ID entièrement aléatoire (pas de timestamp)

// Renommer le dossier upload temporaire avec l'ID final
if ($upload_dir && is_dir($upload_dir)) {
    $final_dir = dirname(__DIR__) . '/uploads/' . $id . '/';
    rename($upload_dir, $final_dir);
}

try {
    $stmt = $pdo->prepare(
        'INSERT INTO submissions (id, status, name, email, company, project_type, message, files_count, transfer_link, ip_hash)
         VALUES (:id, :status, :name, :email, :company, :project_type, :message, :files_count, :transfer_link, :ip_hash)'
    );
    $stmt->execute([
        ':id'            => $id,
        ':status'        => 'nouveau',
        ':name'          => $name,
        ':email'         => $email,
        ':company'       => $company,
        ':project_type'  => $project_type,
        ':message'       => $message,
        ':files_count'   => $saved_count, // Valeur réelle, pas celle du POST
        ':transfer_link' => $transfer_link ?: null,
        ':ip_hash'       => $ip_hash,
    ]);
} catch (PDOException $e) {
    error_log('[NB] submit.php DB error: ' . $e->getMessage());
    http_response_code(500);
    echo json_encode(['success' => false, 'error' => 'Erreur lors de l\'enregistrement']);
    exit;
}

// ── Notification email ───────────────────────────────────
// Suppression CR/LF pour éviter l'injection d'en-têtes mail
$subject = str_replace(["\r", "\n"], '', '🔔 Nouvelle demande — ' . ($project_type ?: 'Nero Blanka'));
$body    = "Nouvelle demande de contact\n\n"
         . "Nom     : {$name}\n"
         . "Email   : {$email}\n"
         . "Société : {$company}\n"
         . "Projet  : {$project_type}\n"
         . "Fichiers: {$saved_count}\n"
         . ($transfer_link ? "Transfert: {$transfer_link}\n" : '')
         . "\nMessage :\n{$message}\n\n"
         . "---\nID : {$id}";

@mail(
    NOTIF_EMAIL,
    $subject,
    $body,
    "From: " . NOTIF_FROM . "\r\nContent-Type: text/plain; charset=utf-8"
);

// ── Réponse 201 Created ──────────────────────────────────
http_response_code(201);
echo json_encode(['success' => true, 'id' => $id]);
