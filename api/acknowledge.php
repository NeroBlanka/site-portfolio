<?php
// ═══════════════════════════════════════════════════════════
//  NERO BLANKA DESIGN — Accusés de réception automatiques
//  Inclus par submit.php et subscribe.php. Jamais appelé seul.
//  Envoie un email transactionnel à la personne qui écrit,
//  pour que chaque demande ait une trace immédiate.
// ═══════════════════════════════════════════════════════════

// Accès direct au fichier : aucune sortie, aucun traitement.
if (isset($_SERVER['SCRIPT_FILENAME'])
    && realpath($_SERVER['SCRIPT_FILENAME']) === realpath(__FILE__)) {
    http_response_code(404);
    exit;
}

/**
 * Sujet au format RFC 2047 quand il contient des accents.
 * mail() n'encode pas les en-têtes : sans ça, les accents cassent le sujet.
 */
function nb_mail_subject(string $subject): string
{
    $subject = str_replace(["\r", "\n"], ' ', $subject);

    if (preg_match('/^[\x20-\x7E]*$/', $subject) === 1) {
        return $subject;
    }

    $encoded = [];
    $chunk   = '';
    $len     = strlen($subject);

    for ($i = 0; $i < $len; $i++) {
        $chunk .= $subject[$i];
        if (strlen($chunk) >= 30) {
            // Ne jamais couper au milieu d'un caractère UTF-8 multi-octets.
            while ($i + 1 < $len && (ord($subject[$i + 1]) & 0xC0) === 0x80) {
                $i++;
                $chunk .= $subject[$i];
            }
            $encoded[] = '=?UTF-8?B?' . base64_encode($chunk) . '?=';
            $chunk     = '';
        }
    }
    if ($chunk !== '') {
        $encoded[] = '=?UTF-8?B?' . base64_encode($chunk) . '?=';
    }

    return implode("\r\n ", $encoded);
}

/**
 * Envoi d'un email transactionnel avec en-têtes propres.
 * Retourne true si mail() a accepté le message.
 */
function nb_send_mail(string $to, string $subject, string $body, array $opt = []): bool
{
    if (!filter_var($to, FILTER_VALIDATE_EMAIL)) {
        return false;
    }

    // Expéditeur validé au point d'émission, jamais concaténé brut.
    $from = (string) ($opt['from'] ?? (defined('NOTIF_FROM') ? NOTIF_FROM : ''));
    if (!filter_var($from, FILTER_VALIDATE_EMAIL)) {
        $from = 'noreply@neroblanka.com';
    }

    $replyTo = (string) ($opt['reply_to'] ?? (defined('NOTIF_EMAIL') ? NOTIF_EMAIL : ''));

    $headers = 'From: Nero Blanka Design <' . $from . ">\r\n";
    if ($replyTo !== '' && filter_var($replyTo, FILTER_VALIDATE_EMAIL)) {
        $headers .= 'Reply-To: ' . $replyTo . "\r\n";
    }
    $headers .= 'Message-ID: <' . bin2hex(random_bytes(12)) . "@neroblanka.com>\r\n"
             . "MIME-Version: 1.0\r\n"
             . "Content-Type: text/plain; charset=utf-8\r\n"
             . "Content-Transfer-Encoding: 8bit\r\n"
             . "Auto-Submitted: auto-replied\r\n"
             . "X-Auto-Response-Suppress: All\r\n";

    $unsub = (string) ($opt['list_unsubscribe'] ?? '');
    if ($unsub !== ''
        && filter_var($unsub, FILTER_VALIDATE_URL) !== false
        && strpbrk($unsub, "\r\n") === false) {
        $headers .= 'List-Unsubscribe: <' . $unsub . ">\r\n";
    }

    // RFC 5322 : le corps se termine par CRLF, pas par LF seul.
    $body = str_replace(["\r\n", "\r"], "\n", $body);
    $body = str_replace("\n", "\r\n", $body);

    $ok = @mail($to, nb_mail_subject($subject), $body, $headers, '-f' . $from);

    if (!$ok) {
        error_log('[NB] acknowledge: échec mail() vers ' . substr(hash('sha256', strtolower($to)), 0, 12));
    }

    return (bool) $ok;
}

/** Clé et répertoire du compteur d'accusés. */
function nb_ack_store(): array
{
    $secret = '';
    if (defined('AUTH_SECRET') && is_string(AUTH_SECRET) && AUTH_SECRET !== '') {
        $secret = AUTH_SECRET;
    } elseif (defined('DB_PASS') && is_string(DB_PASS) && DB_PASS !== '') {
        $secret = 'db|' . DB_PASS;
    }

    if ($secret === '') {
        // Sans secret, la clé serait calculable par un tiers : on préfère
        // ne pas compter plutôt que d'exposer un oracle d'appartenance.
        error_log('[NB] acknowledge: aucun secret disponible — quota désactivé');
        return ['secret' => '', 'dir' => ''];
    }

    $dir = sys_get_temp_dir() . '/nb-ack-' . substr(hash('sha256', $secret), 0, 16);
    if (!is_dir($dir)) {
        @mkdir($dir, 0700, true);
    }

    return ['secret' => $secret, 'dir' => $dir];
}

/** Plafond par nature d'email sur 24 h. */
function nb_ack_limit(string $kind): int
{
    return $kind === 'newsletter' ? 1 : 2;
}

/**
 * Garde-fou : au maximum 2 accusés par adresse et par nature sur 24 h
 * (1 pour la newsletter). Empêche d'utiliser le formulaire pour inonder
 * une boîte tierce : le rate limit par IP ne suffit pas, les IP changent.
 * La clé ignore le sous-adressage (+tag) : toutes les variantes d'une
 * même boîte partagent le compteur.
 */
function nb_ack_allowed(string $email, string $kind): bool
{
    $store = nb_ack_store();
    if ($store['dir'] === '' || !is_dir($store['dir'])) {
        return true; // quota indisponible : on le signale, on ne bloque pas
    }

    $addr = strtolower(trim($email));
    $at   = strrchr($addr, '@');
    if ($at !== false) {
        $local = substr($addr, 0, -strlen($at));
        $local = preg_replace('/\+.*$/', '', $local);
        $addr  = ($local !== null ? $local : '') . $at;
    }

    $key  = hash_hmac('sha256', $addr . '|' . $kind, $store['secret']);
    $file = $store['dir'] . '/nb_ack_' . $key;
    $now  = time();

    // Nettoyage opportuniste des compteurs de plus de 48 h.
    if (mt_rand(1, 200) === 1) {
        $old = glob($store['dir'] . '/nb_ack_*');
        if (is_array($old)) {
            $cut = $now - 172800;
            foreach ($old as $f) {
                if (@filemtime($f) < $cut) {
                    @unlink($f);
                }
            }
        }
    }

    $fh = @fopen($file, 'c+');
    if ($fh === false) {
        error_log('[NB] acknowledge: quota indisponible (fopen) — envoi autorisé');
        return true;
    }
    if (!flock($fh, LOCK_EX)) {
        fclose($fh);
        error_log('[NB] acknowledge: quota indisponible (flock) — envoi autorisé');
        return true;
    }

    $raw    = stream_get_contents($fh);
    $stamps = json_decode($raw !== false ? $raw : '[]', true);
    if (!is_array($stamps)) {
        $stamps = [];
    }

    $recent = [];
    foreach ($stamps as $ts) {
        if (is_int($ts) && ($now - $ts) < 86400) {
            $recent[] = $ts;
        }
    }

    if (count($recent) >= nb_ack_limit($kind)) {
        flock($fh, LOCK_UN);
        fclose($fh);
        error_log('[NB] acknowledge: quota atteint (' . $kind . ') pour '
            . substr(hash('sha256', $addr), 0, 12));
        return false;
    }

    $recent[] = $now;
    rewind($fh);
    ftruncate($fh, 0);
    fwrite($fh, json_encode($recent));
    fflush($fh);
    flock($fh, LOCK_UN);
    fclose($fh);

    return true;
}

/**
 * Rend un créneau de quota quand l'envoi a échoué :
 * une panne sendmail ne doit pas priver la personne d'accusé pendant 24 h.
 */
function nb_ack_release(string $email, string $kind): void
{
    $store = nb_ack_store();
    if ($store['dir'] === '' || !is_dir($store['dir'])) {
        return;
    }

    $addr = strtolower(trim($email));
    $at   = strrchr($addr, '@');
    if ($at !== false) {
        $local = substr($addr, 0, -strlen($at));
        $local = preg_replace('/\+.*$/', '', $local);
        $addr  = ($local !== null ? $local : '') . $at;
    }

    $file = $store['dir'] . '/nb_ack_' . hash_hmac('sha256', $addr . '|' . $kind, $store['secret']);
    $fh   = @fopen($file, 'c+');
    if ($fh === false || !flock($fh, LOCK_EX)) {
        if ($fh !== false) {
            fclose($fh);
        }
        return;
    }

    $raw    = stream_get_contents($fh);
    $stamps = json_decode($raw !== false ? $raw : '[]', true);
    if (is_array($stamps) && $stamps !== []) {
        array_pop($stamps);
        rewind($fh);
        ftruncate($fh, 0);
        fwrite($fh, json_encode(array_values($stamps)));
        fflush($fh);
    }

    flock($fh, LOCK_UN);
    fclose($fh);
}

/**
 * Langue de l'accusé de réception.
 * Priorité : valeur explicite → champ `lang` → referer /en/ → Accept-Language.
 */
function nb_ack_lang(?string $preferred = null): string
{
    foreach ([$preferred, $_POST['lang'] ?? null] as $candidate) {
        if (is_string($candidate) && in_array(strtolower(substr($candidate, 0, 2)), ['fr', 'en'], true)) {
            return strtolower(substr($candidate, 0, 2));
        }
    }

    $ref = $_SERVER['HTTP_REFERER'] ?? '';
    if (is_string($ref) && $ref !== '') {
        $path = parse_url($ref, PHP_URL_PATH);
        if (is_string($path) && preg_match('#^/en(/|$)#', $path) === 1) {
            return 'en';
        }
    }

    $accept = $_SERVER['HTTP_ACCEPT_LANGUAGE'] ?? '';
    if (is_string($accept) && stripos($accept, 'en') === 0) {
        return 'en';
    }

    return 'fr';
}

/** Bloc signature commun. */
function nb_ack_signature(string $lang): string
{
    if ($lang === 'en') {
        return "\n-- \n"
             . "Nero Blanka Design\n"
             . "Retail & Brand Experience Design - Algiers, Algeria\n"
             . "https://www.neroblanka.com - contact@neroblanka.com\n";
    }

    return "\n-- \n"
         . "Nero Blanka Design\n"
         . "Retail & Brand Experience Design - Alger, Algérie\n"
         . "https://www.neroblanka.com - contact@neroblanka.com\n";
}

/** Libellé lisible d'un champ optionnel, omis s'il est vide. */
function nb_ack_line(string $label, string $value, string $sep = ': '): string
{
    $value = trim(str_replace(["\r", "\n"], ' ', $value));
    if ($value === '') {
        return '';
    }
    return '  ' . $label . $sep . mb_substr($value, 0, 200) . "\n";
}

/**
 * Accusé de réception d'une demande de contact.
 * Rappelle l'engagement affiché sur le site : réponse sous 24 h ouvrées.
 * Seuls le type de projet et le nombre de fichiers sont repris : si
 * l'adresse a été mal saisie, le brief complet ne part pas chez un tiers.
 */
function nb_ack_contact(array $ctx): bool
{
    $email = (string) ($ctx['email'] ?? '');
    if (!nb_ack_allowed($email, 'contact')) {
        return false;
    }

    $lang = nb_ack_lang(isset($ctx['lang']) ? (string) $ctx['lang'] : null);
    $name = trim((string) ($ctx['name'] ?? ''));
    $type = trim((string) ($ctx['project_type'] ?? ''));
    $files = (int) ($ctx['files_count'] ?? 0);

    // Le prénom suffit : pas de formule qui sonne automatisée.
    $first = '';
    if ($name !== '') {
        $parts = preg_split('/\s+/u', $name);
        $first = is_array($parts) && isset($parts[0]) ? (string) $parts[0] : $name;
    }

    if ($lang === 'en') {
        $lines = nb_ack_line('Project', $type)
               . ($files > 0 ? "  Attachments: {$files} file(s) received\n" : '');

        $subject = 'We received your request - Nero Blanka Design';
        $body = ($first !== '' ? "Hello {$first},\n\n" : "Hello,\n\n")
              . "Thank you for your request sent from neroblanka.com. It has been received and logged.\n\n"
              . ($lines !== '' ? "Your request\n" . $lines . "\n" : '')
              . "Next step\n"
              . "I read every request myself and reply personally within 24 business hours, to this address.\n\n"
              . "Useful references\n"
              . "  - Design price grid (page in French): https://www.neroblanka.com/tarifs.html\n"
              . "  - Case studies (in French): https://www.neroblanka.com/projets.html\n\n"
              . "Scope\n"
              . "Design is scoped and quoted from the public grid. Fabrication, printing, transport and installation are always quoted separately by the manufacturer or supplier concerned.\n\n"
              . "To add a file, simply reply to this email.\n\n"
              . "Your data is used only to handle this request. Privacy policy (in French): https://www.neroblanka.com/privacy.html\n"
              . nb_ack_signature('en');
    } else {
        $lines = nb_ack_line('Projet', $type, ' : ')
               . ($files > 0 ? nb_ack_line('Pièces jointes', "{$files} fichier(s) reçu(s)", ' : ') : '');

        $subject = 'Votre demande a bien été reçue — Nero Blanka Design';
        $body = ($first !== '' ? "Bonjour {$first},\n\n" : "Bonjour,\n\n")
              . "Merci pour votre demande envoyée depuis neroblanka.com. Elle est bien reçue et enregistrée.\n\n"
              . ($lines !== '' ? "Votre demande\n" . $lines . "\n" : '')
              . "Prochaine étape\n"
              . "Je lis chaque demande moi-même et je vous réponds personnellement sous 24 heures ouvrées, à cette adresse.\n\n"
              . "Repères utiles\n"
              . "  - Grille de prix de conception (DZD) : https://www.neroblanka.com/tarifs.html\n"
              . "  - Études de cas : https://www.neroblanka.com/projets.html\n\n"
              . "Périmètre\n"
              . "La conception est cadrée sur devis, à partir de la grille publique. La fabrication, l'impression, le transport et l'installation sont toujours chiffrés séparément par le fabricant ou le prestataire concerné.\n\n"
              . "Pour ajouter un fichier, répondez simplement à cet email.\n\n"
              . "Vos données servent uniquement au traitement de cette demande. Politique de confidentialité : https://www.neroblanka.com/privacy.html\n"
              . nb_ack_signature('fr');
    }

    $ok = nb_send_mail($email, $subject, $body, [
        'from'     => defined('NOTIF_EMAIL') ? NOTIF_EMAIL : '',
        'reply_to' => defined('NOTIF_EMAIL') ? NOTIF_EMAIL : '',
    ]);

    if (!$ok) {
        nb_ack_release($email, 'contact');
    }

    return $ok;
}

/**
 * Accusé de réception d'une inscription (newsletter ou checklist).
 * Le lien de désinscription signé est fourni par newsletter_token.php.
 */
function nb_ack_subscribe(array $ctx): bool
{
    $email  = (string) ($ctx['email'] ?? '');
    $source = (string) ($ctx['source'] ?? 'newsletter');
    $unsub  = (string) ($ctx['unsub_url'] ?? '');
    $isLead = $source === 'lead-magnet';
    $kind   = $isLead ? 'lead-magnet' : 'newsletter';

    if (!nb_ack_allowed($email, $kind)) {
        return false;
    }

    $lang = nb_ack_lang();

    if ($lang === 'en') {
        $subject = $isLead
            ? 'Your POS display & stand brief checklist is registered - Nero Blanka Design'
            : 'Your Nero Blanka newsletter subscription is confirmed';

        $body = "Hello,\n\n";
        if ($isLead) {
            $body .= "Your request for the checklist \"Brief PLV & stand\" (POS display and stand) is registered.\n\n"
                   . "The printable PDF is sent to this address within 2 business days. "
                   . "In the meantime the full checklist and the J-60 to J+7 timeline are available here:\n"
                   . "https://www.neroblanka.com/lead-magnet.html\n\n"
                   . "Reminder: the design price grid is public at https://www.neroblanka.com/tarifs.html (page in French). "
                   . "Fabrication amounts are always quoted separately.\n\n";
        } else {
            $body .= "Your subscription to the Nero Blanka newsletter is confirmed.\n\n"
                   . "You will receive occasional retail case studies and new pages from the site. "
                   . "No fixed frequency, and your address is never shared.\n\n";
        }
        $body .= ($unsub !== ''
                    ? "Unsubscribe at any time: {$unsub}\n\n"
                    : "To unsubscribe, reply to this email with \"unsubscribe\".\n\n")
               . "Your address is used only to send what you asked for. Privacy policy (in French): https://www.neroblanka.com/privacy.html\n"
               . nb_ack_signature('en');
    } else {
        $subject = $isLead
            ? 'Votre checklist brief PLV & stand est bien enregistrée — Nero Blanka Design'
            : 'Votre inscription à la newsletter Nero Blanka est confirmée';

        $body = "Bonjour,\n\n";
        if ($isLead) {
            $body .= "Votre demande de checklist « Brief PLV & stand » est bien enregistrée.\n\n"
                   . "La version PDF imprimable vous est envoyée à cette adresse sous 2 jours ouvrés. "
                   . "En attendant, la checklist complète et le rétroplanning J-60 → J+7 sont consultables ici :\n"
                   . "https://www.neroblanka.com/lead-magnet.html\n\n"
                   . "Rappel : la grille de prix de conception est publique sur https://www.neroblanka.com/tarifs.html. "
                   . "Les montants de fabrication sont toujours établis sur devis séparé.\n\n";
        } else {
            $body .= "Votre inscription à la newsletter Nero Blanka est confirmée.\n\n"
                   . "Vous recevrez occasionnellement des études de cas retail et les nouvelles pages du site. "
                   . "Pas de fréquence fixe, et votre adresse n'est jamais transmise.\n\n";
        }
        $body .= ($unsub !== ''
                    ? "Se désinscrire à tout moment : {$unsub}\n\n"
                    : "Pour vous désinscrire, répondez à cet email avec « désinscription ».\n\n")
               . "Votre adresse sert uniquement à recevoir ce que vous avez demandé. Politique de confidentialité : https://www.neroblanka.com/privacy.html\n"
               . nb_ack_signature('fr');
    }

    $ok = nb_send_mail($email, $subject, $body, [
        'from'             => defined('NOTIF_EMAIL') ? NOTIF_EMAIL : '',
        'reply_to'         => defined('NOTIF_EMAIL') ? NOTIF_EMAIL : '',
        'list_unsubscribe' => $unsub,
    ]);

    if (!$ok) {
        nb_ack_release($email, $kind);
    }

    return $ok;
}
