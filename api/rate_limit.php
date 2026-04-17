<?php
// ═══════════════════════════════════════════════════════════
//  NERO BLANKA DESIGN — Helper rate limiting
//  Usage : nb_rate_limit('admin_subs', 30, 60)
//  Retourne false si la limite est dépassée
// ═══════════════════════════════════════════════════════════

function nb_rate_limit(string $prefix, int $max = 30, int $window = 60): bool {
    $ip_hash   = hash('sha256', $_SERVER['REMOTE_ADDR'] ?? 'unknown');
    $rate_file = sys_get_temp_dir() . '/nb_' . $prefix . '_' . $ip_hash;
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
