<?php
// Accès direct interdit : ces fichiers ne sont que des dépendances incluses.
// Indépendant du serveur (.htaccess ignoré par nginx, etc.).
if (isset($_SERVER['SCRIPT_FILENAME'])
    && realpath($_SERVER['SCRIPT_FILENAME']) === realpath(__FILE__)) {
    http_response_code(404);
    exit;
}
header('X-Content-Type-Options: nosniff');
header('X-Frame-Options: DENY');

// ═══════════════════════════════════════════════════════════
//  NERO BLANKA DESIGN — Helper rate limiting
//  Usage : nb_rate_limit('admin_subs', 30, 60)
//  Retourne false si la limite est dépassée
// ═══════════════════════════════════════════════════════════

function nb_rate_limit(string $prefix, int $max = 30, int $window = 60): bool {
    $ip_raw    = $_SERVER['REMOTE_ADDR'] ?? 'unknown';
    // HMAC avec le secret serveur (voir config.php) : jamais un SHA-256 nu.
    $ip_hash   = function_exists('nb_ip_hash') ? nb_ip_hash($ip_raw) : hash('sha256', $ip_raw);
    $rate_dir  = sys_get_temp_dir();
    $rate_file = $rate_dir . '/nb_' . $prefix . '_' . $ip_hash;

    // Nettoyage périodique : supprimer les fichiers rate_limit de plus de 10 min
    static $cleaned = false;
    if (!$cleaned) {
        $cleaned = true;
        $files = glob($rate_dir . '/nb_*');
        if ($files !== false && count($files) > 500) {
            $now = time();
            foreach ($files as $f) {
                if (is_file($f) && ($now - filemtime($f)) > 600) {
                    @unlink($f);
                }
            }
        }
    }

    $fh = fopen($rate_file, 'c+');
    if ($fh === false) return true; // Fail open si fichier inaccessible

    if (!flock($fh, LOCK_EX)) { fclose($fh); return true; }

    $raw  = stream_get_contents($fh);
    $data = json_decode($raw ?: '{}', true);
    if (!is_array($data) || !isset($data['ts'], $data['n'])) {
        $data = ['ts' => 0, 'n' => 0];
    }

    $now = time();
    if ($now - (int)$data['ts'] > $window) {
        $data = ['ts' => $now, 'n' => 0];
    }
    $data['n']++;

    $allowed = $data['n'] <= $max;

    rewind($fh);
    ftruncate($fh, 0);
    fwrite($fh, json_encode($data));
    flock($fh, LOCK_UN);
    fclose($fh);

    return $allowed;
}
