<?php
/* ═══════════════════════════════════════════════
   NERO BLANKA DESIGN · API Projets
   GET    /api/projects.php          → liste complète
   GET    /api/projects.php?id=p1    → projet unique
   POST   /api/projects.php          → créer / modifier  [admin]
   DELETE /api/projects.php?id=p1    → supprimer         [admin]
   Auth admin : Header  X-Api-Key: <NB_API_KEY>
   ═══════════════════════════════════════════════ */

declare(strict_types=1);

header('Content-Type: application/json; charset=utf-8');
header('X-Content-Type-Options: nosniff');
header('X-Frame-Options: DENY');

require_once __DIR__ . '/config.php';
require_once __DIR__ . '/auth_guard.php';
require_once __DIR__ . '/rate_limit.php';

/* ── CORS : autoriser seulement le domaine du site ── */
$origin = $_SERVER['HTTP_ORIGIN'] ?? '';
$allowed_origins = [
    'https://neroblanka.com',
    'https://www.neroblanka.com',
    'http://localhost:8080',
    'http://localhost',
];
if (in_array($origin, $allowed_origins, true)) {
    header("Access-Control-Allow-Origin: $origin");
    header('Access-Control-Allow-Methods: GET, POST, DELETE, OPTIONS');
    header('Access-Control-Allow-Headers: Content-Type, X-Api-Key');
}
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') { http_response_code(204); exit; }

/* ── Connexion DB ── */
function getDb(): PDO {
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
        return $pdo;
    } catch (PDOException $e) {
        // Retourner un tableau vide plutôt qu'une erreur 503
        // Le front fallback sur cms-data.json si la DB est indisponible
        http_response_code(200);
        header('Content-Type: application/json; charset=utf-8');
        echo json_encode([]);
        exit;
    }
}

/* ── Vérification clé admin ── */
function isAdmin(): bool {
    $key = $_COOKIE['nb_session'] ?? $_SERVER['HTTP_X_API_KEY'] ?? '';
    return nb_verify_token($key);
}

/* ── Formater un projet pour le front ── */
function formatProject(array $row): array {
    return [
        'id'              => $row['id'],
        'num'             => $row['num'],
        'sort_order'      => (int)$row['sort_order'],
        'title'           => $row['title'],
        'category'        => $row['category'],
        'categoryDisplay' => $row['category_display'],
        'tags'            => $row['tags'] ?? '',
        'tools'           => $row['tools'] ?? '',
        'date'            => $row['date'],
        'desc'            => $row['description'] ?? '',
        'challenge'       => $row['challenge'] ?? '',
        'solution'        => $row['solution'] ?? '',
        'result'          => $row['result'] ?? '',
        'heroType'        => $row['hero_type'],
        'heroClass'       => $row['hero_class'],
        'isPublished'     => (bool)$row['is_published'],
        'updatedAt'       => $row['updated_at'],
    ];
}

/* ── Sanitize input ── */
function clean(?string $v, int $max = 500): string {
    return mb_substr(trim($v ?? ''), 0, $max);
}

/* ════════════════════════════════════
   ROUTEUR
════════════════════════════════════ */
$method = $_SERVER['REQUEST_METHOD'];
$id     = clean($_GET['id'] ?? '', 20);

switch ($method) {

    /* ────────────────────────────────
       GET — Lecture publique
    ──────────────────────────────── */
    case 'GET':
        $pdo = getDb();

        try {

        if ($id !== '') {
            /* Projet unique */
            $stmt = $pdo->prepare(
                'SELECT * FROM projects WHERE id = ? AND is_published = 1 LIMIT 1'
            );
            $stmt->execute([$id]);
            $project = $stmt->fetch();
            if (!$project) {
                http_response_code(404);
                echo json_encode(['error' => 'Projet introuvable']);
                break;
            }
            /* Photos associées */
            $photos = [];
            $stmtP  = $pdo->prepare('SELECT photo_type, file_path FROM project_photos WHERE project_id = ?');
            $stmtP->execute([$id]);
            foreach ($stmtP->fetchAll() as $p) {
                $photos[$p['photo_type']] = $p['file_path'];
            }
            $data = formatProject($project);
            $data['photos'] = $photos;
            echo json_encode($data);

        } else {
            /* Tous les projets publiés */
            $stmt = $pdo->prepare(
                'SELECT * FROM projects WHERE is_published = :published ORDER BY sort_order ASC, id ASC'
            );
            $stmt->bindParam(':published', $published, PDO::PARAM_INT);
            $published = 1;
            $stmt->execute();
            $projects = $stmt->fetchAll();
            echo json_encode(array_values(array_map('formatProject', $projects)));
        }

        } catch (PDOException $e) {
            // Table absente / schéma indisponible : le front retombe sur cms-data.json.
            error_log('[NB] projects.php GET error: ' . $e->getMessage());
            if ($id !== '') {
                http_response_code(404);
                echo json_encode(['error' => 'Projet introuvable']);
            } else {
                http_response_code(200);
                echo json_encode([]);
            }
        }
        break;

    /* ────────────────────────────────
       POST — Créer ou modifier [admin]
    ──────────────────────────────── */
    case 'POST':
        if (!isAdmin()) {
            http_response_code(403);
            echo json_encode(['error' => 'Accès refusé']);
            break;
        }
        $body = json_decode(file_get_contents('php://input'), true);
        if (!$body) {
            http_response_code(400);
            echo json_encode(['error' => 'Corps JSON invalide']);
            break;
        }

        $pid    = clean($body['id']   ?? '', 20);
        $title  = clean($body['title'] ?? '', 200);
        if (!$pid || !$title) {
            http_response_code(422);
            echo json_encode(['error' => 'id et title sont obligatoires']);
            break;
        }

        $validHeroTypes  = ['logo','3d','ia','print','wide','ai3d'];
        $validHeroClass  = ['pv-dark','pv-light','pv-gray'];
        $hero_type  = in_array($body['heroType']  ?? '', $validHeroTypes, true) ? $body['heroType']  : 'logo';
        $hero_class = in_array($body['heroClass'] ?? '', $validHeroClass, true) ? $body['heroClass'] : 'pv-dark';

        $pdo  = getDb();
        $stmt = $pdo->prepare('SELECT id FROM projects WHERE id = ?');
        $stmt->execute([$pid]);
        $exists = $stmt->fetch();

        if ($exists) {
            /* UPDATE */
            $upd = $pdo->prepare('
                UPDATE projects SET
                  num              = :num,
                  sort_order       = :sort,
                  title            = :title,
                  category         = :cat,
                  category_display = :catd,
                  tags             = :tags,
                  tools            = :tools,
                  date             = :date,
                  description      = :desc,
                  challenge        = :challenge,
                  solution         = :solution,
                  result           = :result,
                  hero_type        = :hero_type,
                  hero_class       = :hero_class,
                  is_published     = :pub
                WHERE id = :id
            ');
            $upd->execute([
                ':num'        => clean($body['num']             ?? '', 10),
                ':sort'       => (int)($body['sort_order']      ?? 0),
                ':title'      => $title,
                ':cat'        => clean($body['category']        ?? '', 50),
                ':catd'       => clean($body['categoryDisplay'] ?? '', 100),
                ':tags'       => clean($body['tags']            ?? '', 500),
                ':tools'      => clean($body['tools']           ?? '', 500),
                ':date'       => clean($body['date']            ?? '2025', 10),
                ':desc'       => mb_substr(trim($body['desc']       ?? ''), 0, 5000),
                ':challenge'  => mb_substr(trim($body['challenge']  ?? ''), 0, 5000),
                ':solution'   => mb_substr(trim($body['solution']   ?? ''), 0, 5000),
                ':result'     => mb_substr(trim($body['result']     ?? ''), 0, 5000),
                ':hero_type'  => $hero_type,
                ':hero_class' => $hero_class,
                ':pub'        => (int)($body['isPublished']     ?? 1),
                ':id'         => $pid,
            ]);
            echo json_encode(['success' => true, 'action' => 'updated', 'id' => $pid]);

        } else {
            /* INSERT */
            $ins = $pdo->prepare('
                INSERT INTO projects
                  (id, num, sort_order, title, category, category_display, tags, tools, date,
                   description, challenge, solution, result, hero_type, hero_class, is_published)
                VALUES
                  (:id, :num, :sort, :title, :cat, :catd, :tags, :tools, :date,
                   :desc, :challenge, :solution, :result, :hero_type, :hero_class, :pub)
            ');
            $ins->execute([
                ':id'         => $pid,
                ':num'        => clean($body['num']             ?? '001', 10),
                ':sort'       => (int)($body['sort_order']      ?? 99),
                ':title'      => $title,
                ':cat'        => clean($body['category']        ?? '', 50),
                ':catd'       => clean($body['categoryDisplay'] ?? '', 100),
                ':tags'       => clean($body['tags']            ?? '', 500),
                ':tools'      => clean($body['tools']           ?? '', 500),
                ':date'       => clean($body['date']            ?? '2025', 10),
                ':desc'       => mb_substr(trim($body['desc']       ?? ''), 0, 5000),
                ':challenge'  => mb_substr(trim($body['challenge']  ?? ''), 0, 5000),
                ':solution'   => mb_substr(trim($body['solution']   ?? ''), 0, 5000),
                ':result'     => mb_substr(trim($body['result']     ?? ''), 0, 5000),
                ':hero_type'  => $hero_type,
                ':hero_class' => $hero_class,
                ':pub'        => (int)($body['isPublished']     ?? 1),
            ]);
            http_response_code(201);
            echo json_encode(['success' => true, 'action' => 'created', 'id' => $pid]);
        }
        break;

    /* ────────────────────────────────
       DELETE — Supprimer [admin]
    ──────────────────────────────── */
    case 'DELETE':
        if (!isAdmin()) {
            http_response_code(403);
            echo json_encode(['error' => 'Accès refusé']);
            break;
        }
        if (!$id) {
            http_response_code(400);
            echo json_encode(['error' => 'id manquant']);
            break;
        }
        $pdo  = getDb();
        $stmt = $pdo->prepare('DELETE FROM projects WHERE id = ?');
        $stmt->execute([$id]);
        if ($stmt->rowCount() === 0) {
            http_response_code(404);
            echo json_encode(['error' => 'Projet introuvable']);
            break;
        }
        echo json_encode(['success' => true, 'action' => 'deleted', 'id' => $id]);
        break;

    default:
        http_response_code(405);
        header('Allow: GET, POST, DELETE');
        echo json_encode(['error' => 'Méthode non autorisée']);
        break;
}
