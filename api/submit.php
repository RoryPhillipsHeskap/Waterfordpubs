<?php
// WaterfordPubs.ie form handler: gigs go live at once, newsletter sign-ups are stored privately.
header('Content-Type: application/json');
if ($_SERVER['REQUEST_METHOD'] !== 'POST') { http_response_code(405); exit('{"ok":false}'); }
$in = json_decode(file_get_contents('php://input'), true);
if (!is_array($in)) { http_response_code(400); exit('{"ok":false}'); }
function clean($s, $max) { return mb_substr(trim(strip_tags((string)$s)), 0, $max); }
function fail($code) { http_response_code($code); exit('{"ok":false}'); }

// Simple rate limit: 5 submissions per IP per hour.
$dir = __DIR__ . '/../private';
if (!is_dir($dir)) { mkdir($dir, 0750, true); }
$rl = $dir . '/rate-' . md5($_SERVER['REMOTE_ADDR'] ?? '') . '.txt';
$hits = array_filter(file_exists($rl) ? explode("\n", file_get_contents($rl)) : [], fn($t) => (int)$t > time() - 3600);
if (count($hits) >= 5) { fail(429); }
$hits[] = time();
file_put_contents($rl, implode("\n", $hits), LOCK_EX);

if (($in['type'] ?? '') === 'newsletter') {
    $email = filter_var($in['email'] ?? '', FILTER_VALIDATE_EMAIL);
    if (!$email) { fail(400); }
    file_put_contents($dir . '/subscribers.csv', $email . ',' . date('c') . "\n", FILE_APPEND | LOCK_EX);
    exit('{"ok":true}');
}

if (($in['type'] ?? '') === 'gig') {
    if (!empty($in['hp'])) { exit('{"ok":true}'); } // honeypot: pretend success for bots
    $g = $in['gig'] ?? [];
    $date = clean($g['s'] ?? '', 10);
    if (!preg_match('/^\d{4}-\d{2}-\d{2}$/', $date) || $date < date('Y-m-d')) { fail(400); }
    $title = clean($g['t'] ?? '', 120);
    if ($title === '') { fail(400); }
    $src = clean($g['src'] ?? '', 300);
    $ev = [
        't' => $title,
        'v' => clean($g['v'] ?? '', 80),
        's' => $date,
        'time' => clean($g['time'] ?? '', 10),
        'c' => 'Live music',
        'src' => preg_match('#^https?://#', $src) ? $src : '',
        'added' => date('c'),
    ];
    $file = __DIR__ . '/../data/user-events.json';
    $data = file_exists($file) ? json_decode(file_get_contents($file), true) : ['events' => []];
    $data['events'] = array_values(array_filter($data['events'] ?? [], fn($e) => ($e['s'] ?? '') >= date('Y-m-d')));
    $data['events'][] = $ev;
    file_put_contents($file, json_encode($data, JSON_UNESCAPED_UNICODE), LOCK_EX);
    exit('{"ok":true}');
}
if (($in['type'] ?? '') === 'alerts') {
    // Gig alerts: one record per email with the pubs they follow and an unsubscribe token.
    $email = filter_var($in['email'] ?? '', FILTER_VALIDATE_EMAIL);
    $pubs = array_values(array_unique(array_filter(array_map(fn($x) => clean($x, 80), (array)($in['pubs'] ?? [])))));
    if (!$email || !$pubs || count($pubs) > 60) { fail(400); }
    $file = $dir . '/alerts.json';
    $all = file_exists($file) ? (json_decode(file_get_contents($file), true) ?: []) : [];
    $key = strtolower($email);
    $all[$key] = [
        'email' => $email,
        'pubs' => $pubs,
        'newsletter' => !empty($in['newsletter']),
        'token' => $all[$key]['token'] ?? bin2hex(random_bytes(16)),
        'updated' => date('c'),
    ];
    file_put_contents($file, json_encode($all, JSON_UNESCAPED_UNICODE), LOCK_EX);
    if (!empty($in['newsletter'])) {
        file_put_contents($dir . '/subscribers.csv', $email . ',' . date('c') . "\n", FILE_APPEND | LOCK_EX);
    }
    exit('{"ok":true}');
}

if (($in['type'] ?? '') === 'claim') {
    $email = filter_var($in['email'] ?? '', FILTER_VALIDATE_EMAIL);
    if (!$email) { fail(400); }
    $row = [clean($in['pub'] ?? '', 80), clean($in['name'] ?? '', 80), $email, clean($in['phone'] ?? '', 30), date('c')];
    $fh = fopen($dir . '/claims.csv', 'a');
    flock($fh, LOCK_EX); fputcsv($fh, $row); fclose($fh);
    exit('{"ok":true}');
}
fail(400);
