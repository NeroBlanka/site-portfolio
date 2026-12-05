<?php
/**
 * NERO BLANKA — Pricing Engine Algorithm
 * Algorithme de calcul de devis intelligent
 * POST /api/price-engine.php
 * Input: JSON { prestation, complexite, secteur, supports, urgence, existant, options }
 * Output: JSON { price_min, price_max, price_mid, offer, profile, case_study, details }
 */

header('Content-Type: application/json; charset=utf-8');
header('X-Content-Type-Options: nosniff');
header('X-Frame-Options: DENY');

// CORS — restreint aux origines autorisées (pas de wildcard)
require_once __DIR__ . '/config.php';
$origin = $_SERVER['HTTP_ORIGIN'] ?? '';
$allowed = array_filter([ALLOWED_ORIGIN, DEV_ORIGIN]);
if (in_array($origin, $allowed, true)) {
    header('Access-Control-Allow-Origin: ' . $origin);
}
header('Access-Control-Allow-Methods: POST, OPTIONS');
header('Vary: Origin');
header('Cache-Control: no-store');
header('Access-Control-Allow-Headers: Content-Type');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') { http_response_code(204); exit; }

// Endpoint de calcul : POST uniquement, corps JSON limité.
if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    header('Allow: POST, OPTIONS');
    echo json_encode(['error' => 'Méthode non autorisée']);
    exit;
}

$ctype = $_SERVER['CONTENT_TYPE'] ?? '';
if (stripos($ctype, 'application/json') !== 0) {
    http_response_code(415);
    echo json_encode(['error' => 'Content-Type application/json requis']);
    exit;
}

$raw = file_get_contents('php://input');
if (strlen($raw) > 8192) {
    http_response_code(413);
    echo json_encode(['error' => 'Requête trop volumineuse']);
    exit;
}

$input = json_decode($raw, true, 8);
if (!is_array($input) || json_last_error() !== JSON_ERROR_NONE) {
    http_response_code(400);
    echo json_encode(['error' => 'JSON invalide']);
    exit;
}

// ─── CONFIGURATION BASE ───
$base_prices = [
    'stand_compact'   => ['min' => 110000, 'max' => 180000, 'offer' => 'Stand compact'],
    'stand_signature' => ['min' => 250000, 'max' => 350000, 'offer' => 'Stand signature'],
    'stand_biniveau'  => ['min' => 400000, 'max' => 650000, 'offer' => 'Stand bi-niveau'],
    'pop_store'       => ['min' => 180000, 'max' => 300000, 'offer' => 'Pop store / corner'],
    'plv'             => ['min' => 120000, 'max' => 220000, 'offer' => 'PLV / présentoirs'],
    'mobile'          => ['min' => 120000, 'max' => 200000, 'offer' => 'Mobile retail'],
    'mascotte'        => ['min' => 110000, 'max' => 180000, 'offer' => 'Mascotte 3D + kit'],
    'packaging'       => ['min' => 30000,  'max' => 80000,  'offer' => 'Rendus packaging'],
    'dispositif'      => ['min' => 120000, 'max' => 220000, 'offer' => 'Dispositifs retail'],
    'identite_retail' => ['min' => 180000, 'max' => 280000, 'offer' => 'Identité + retail'],
];

// ─── MULTIPLICATEURS ───
$complexite_map = ['simple' => 0.8, 'standard' => 1.0, 'complexe' => 1.3];
$secteur_map    = ['startup' => 1.0, 'pme' => 1.1, 'agence' => 0.9, 'industriel' => 1.2, 'autre' => 1.0];
$supports_map   = ['digital' => 1.0, 'print' => 1.0, 'mixte' => 1.2, 'event' => 1.4];
$urgence_map    = ['urgent' => 1.4, 'normal' => 1.15, 'large' => 1.0, 'flexible' => 0.9];
$existant_map   = ['rien' => 1.1, 'logo' => 1.0, 'charte' => 0.85, 'refonte' => 1.15];

// ─── OPTIONS SUPPLÉMENTAIRES ───
$option_prices = [
    '3d'            => ['min' => 12000,  'max' => 12000,  'label' => 'Rendus supplémentaires'],
    'ia'            => ['min' => 20000,  'max' => 40000,  'label' => 'Visuels IA dirigés'],
    'templates'     => ['min' => 8000,   'max' => 15000,  'label' => 'Templates réseaux sociaux'],
    'charte_etendue'=> ['min' => 15000,  'max' => 30000,  'label' => 'Plans détaillés'],
    'photographie'  => ['min' => 30000,  'max' => 80000,  'label' => 'Direction photo / shooting'],
    'motion'        => ['min' => 20000,  'max' => 100000, 'label' => 'Motion design / animation'],
];

// ─── VALIDATION ───
$prestation  = $input['prestation'] ?? 'stand_compact';
$complexite  = $input['complexite'] ?? 'standard';
$secteur     = $input['secteur'] ?? 'autre';
$supports    = $input['supports'] ?? 'digital';
$urgence     = $input['urgence'] ?? 'normal';
$existant    = $input['existant'] ?? 'rien';
$options     = $input['options'] ?? [];
if (!is_array($options)) { $options = []; }
$options = array_slice(array_values(array_filter($options, 'is_string')), 0, 6);

// Les champs de choix doivent être des chaînes : un tableau ou un objet
// (type confus, requête hostile) recevait sinon un TypeError → erreur 500.
foreach (['prestation', 'complexite', 'secteur', 'supports', 'urgence', 'existant'] as $field) {
    if (isset($input[$field]) && !is_string($input[$field])) {
        http_response_code(422);
        echo json_encode(['error' => 'Types de champs invalides']);
        exit;
    }
}

if (!isset($base_prices[$prestation])) {
    http_response_code(400);
    echo json_encode(['error' => 'Prestation invalide']);
    exit;
}

// ─── ALGORITHME DE CALCUL ───
$base = $base_prices[$prestation];

$mult_complexite = $complexite_map[$complexite] ?? 1.0;
$mult_secteur    = $secteur_map[$secteur] ?? 1.0;
$mult_supports   = $supports_map[$supports] ?? 1.0;
$mult_urgence    = $urgence_map[$urgence] ?? 1.0;
$mult_existant   = $existant_map[$existant] ?? 1.0;

// Score de confiance (ajuste en fonction de la clarté du brief)
$trust_score = match(true) {
    $existant === 'rien' && $prestation === 'identite_retail' => 0.95,
    $existant === 'refonte' => 1.05,
    $existant === 'charte' => 0.90,
    default => 1.0
};

// Prix de base ajusté
$adjusted_min = $base['min'] * $mult_complexite * $mult_secteur * $mult_existant * $trust_score;
$adjusted_max = $base['max'] * $mult_complexite * $mult_secteur * $mult_supports;

// Appliquer l'urgence APRÈS le calcul de base
$price_min = round($adjusted_min * $mult_urgence);
$price_max = round($adjusted_max * $mult_urgence);
// Les multiplicateurs affinent la lecture, jamais la fourchette publiée.
$price_min = max($base['min'], min($base['max'], $price_min));
$price_max = max($base['min'], min($base['max'], $price_max));
if ($price_max < $price_min) $price_max = $price_min;
$price_mid = round(($price_min + $price_max) / 2);

// Options supplémentaires
$options_detail = [];

foreach ($options as $opt) {
    if (isset($option_prices[$opt])) {
        // Les options sont des choix de périmètre, pas des prix unitaires.
        // Elles ne modifient pas la fourchette : le devis les chiffre.
        $options_detail[] = [
            'key'   => $opt,
            'label' => $option_prices[$opt]['label'],
        ];
    }
}

$total_min = $price_min;
$total_max = $price_max;

// ─── DÉTERMINER L'OFFRE RECOMMANDÉE ───
function recommend_offer($prestation, $options, $price_mid) {
    $labels = [
        'stand_compact'   => 'Stand compact',
        'stand_signature' => 'Stand signature',
        'stand_biniveau'  => 'Stand bi-niveau',
        'pop_store'       => 'Pop store / corner',
        'plv'             => 'PLV / présentoirs',
        'mobile'          => 'Mobile retail',
        'mascotte'        => 'Mascotte 3D + kit',
        'packaging'       => 'Rendus packaging',
        'dispositif'      => 'Dispositifs retail',
        'identite_retail' => 'Identité + retail',
    ];
    $label = $labels[$prestation] ?? 'Dispositif retail';
    if (in_array('charte_etendue', $options, true)) $label .= ' + plans détaillés';
    return $label;
}

function build_profile($prestation, $supports, $urgence) {
    $prestation_labels = [
        'stand_compact' => 'un stand compact à concevoir',
        'stand_signature' => 'un stand signature de 60 à 100 m²',
        'stand_biniveau' => 'un stand bi-niveau avec espace privé',
        'pop_store' => 'un pop store ou un corner',
        'plv' => 'une PLV ou un présentoir',
        'mobile' => 'une unité mobile',
        'mascotte' => 'une mascotte 3D et son kit',
        'packaging' => 'des rendus packaging',
        'dispositif' => 'un dispositif retail (pop store, PLV ou mobile)',
        'identite_retail' => 'une identité prolongée dans un dispositif',
    ];
    $support_labels = [
        'digital' => 'un usage en point de vente',
        'mixte' => 'un usage salon et point de vente',
        'event' => 'un usage salon ou extérieur grand format',
    ];
    $urgence_labels = [
        'urgent' => 'un délai prioritaire',
        'normal' => 'un rythme standard',
        'large' => 'un temps de réflexion confortable',
        'flexible' => 'un planning flexible',
    ];
    return 'Votre diagnostic : ' . ($prestation_labels[$prestation] ?? 'un dispositif retail') . ', avec ' . ($support_labels[$supports] ?? 'des supports à préciser') . ' et ' . ($urgence_labels[$urgence] ?? 'un délai à définir') . '. Cette lecture sert à cadrer la recommandation ; le devis final précisera les hypothèses.';
}

function match_case_study($secteur) {
    $cases = [
        'startup' => ['href' => 'case-study-4.html', 'title' => 'Retail experience — Gliss & Amir Clean', 'reason' => 'Deux dispositifs d’expérience en point de vente, du concept aux rendus.'],
        'pme' => ['href' => 'case-study-3.html', 'title' => 'Programme Lesieur — 3 dispositifs', 'reason' => 'Un stand, de la PLV et un food truck conçus avec la même direction artistique.'],
        'agence' => ['href' => 'case-study-4.html', 'title' => 'Retail experience — Gliss & Amir Clean', 'reason' => 'Un exemple de dispositif pensé pour être fabriqué et activé.'],
    ];
    return $cases[$secteur] ?? ['href' => 'case-study-2.html', 'title' => 'Stands 100 m² — Tayal & SATPA', 'reason' => 'Deux façons d’organiser 100 m² selon le nombre de marques à représenter.'];
}

// ─── RÉPONSE ───
echo json_encode([
    'success'     => true,
    'prestation'  => $prestation,
    'offer'       => $base['offer'],
    'offer_reco'  => recommend_offer($prestation, $options, $price_mid),
    'profile'     => build_profile($prestation, $supports, $urgence),
    'case_study'  => match_case_study($secteur),
    'price_min'   => $total_min,
    'price_max'   => $total_max,
    'price_mid'   => round(($total_min + $total_max) / 2),
    'breakdown'   => [
        'base'         => ['min' => $base['min'], 'max' => $base['max']],
        'complexite'   => ['multiplier' => $mult_complexite, 'label' => "$complexite"],
        'secteur'      => ['multiplier' => $mult_secteur, 'label' => "$secteur"],
        'supports'     => ['multiplier' => $mult_supports, 'label' => "$supports"],
        'urgence'      => ['multiplier' => $mult_urgence, 'label' => "$urgence"],
        'existant'     => ['multiplier' => $mult_existant, 'label' => "$existant"],
        'base_ajuste'  => ['min' => $price_min, 'max' => $price_max],
    ],
    'options'     => $options_detail,
    'total_min'   => $total_min,
    'total_max'   => $total_max,
    'currency'    => 'DA',
    'delai_indicatif' => true,
    'delai_unite' => 'jours_ouvrables',
    'delai_note' => 'Les délais de réalisation sont indicatifs et exprimés en jours ouvrables. Ils dépendent du périmètre, des disponibilités et des validations ; le planning est confirmé dans le devis, sans délai universel.',
    'delai_estime'=> match($urgence) {
        'urgent'  => '7-15 jours ouvrables (indicatif)',
        'normal'  => '15-30 jours ouvrables (indicatif)',
        'large'   => '30-60 jours ouvrables (indicatif)',
        default   => 'À définir',
    },
]);
