/* ═══════════════════════════════════════════════
   NERO BLANKA DESIGN · Admin Panel JS
   Gestion complète des modifications du site
   Stockage : localStorage (clé "nb_cms_data")
   ═══════════════════════════════════════════════ */

'use strict';

/* ── GUARD AUTH ── Exécuté immédiatement avant tout le reste ── */
(function () {
  var SESSION_KEY = 'nb_admin_session';
  var SESSION_VAL = 'granted';
  if (sessionStorage.getItem(SESSION_KEY) !== SESSION_VAL) {
    window.location.replace('login.html');
  }
  // Bind logout button
  document.addEventListener('DOMContentLoaded', function () {
    var btn = document.getElementById('sbLogout');
    if (btn) {
      btn.addEventListener('click', function () {
        sessionStorage.removeItem(SESSION_KEY);
        // Invalider aussi le cookie HttpOnly côté serveur : sans cet appel,
        // « Se déconnecter » ne fermait que l'onglet, la session restait valide.
        try {
          fetch('api/logout.php', { method: 'POST', credentials: 'same-origin', keepalive: true });
        } catch (_) {}
        window.location.replace('login.html');
      });
    }
  });
})();

const STORAGE_KEY     = 'nb_cms_data';
const SUBMISSIONS_KEY = 'nb_submissions';

/* ── L'auth se fait via le cookie HttpOnly (nb_session) ── */
/* ── Plus besoin de clé API côté client ── */

/* ══════════════════════════════════════════════════════
   TOKEN CSRF ADMIN — requis pour tous les appels POST
   ══════════════════════════════════════════════════════ */
let _csrfToken = null; // token CSRF admin HMAC (rafraîchi au démarrage)

async function _refreshCsrfToken() {
  try {
    const res = await fetch('api/csrf-token.php', { credentials: 'same-origin', cache: 'no-cache' });
    if (res.ok) {
      const json = await res.json();
      _csrfToken = json.token || null;
    }
  } catch (_) { _csrfToken = null; }
}

/* ══════════════════════════════════════════════════════
   UPLOAD IMAGE VERS SERVEUR
   Envoie l'image compressée à api/upload-image.php.
   Retourne l'URL serveur (ex: "uploads/images/hero.jpg")
   ou null si le serveur n'est pas configuré (fallback localStorage).
   ══════════════════════════════════════════════════════ */
let _serverAvailable = null; // null = pas encore testé, true/false = résultat du 1er test

async function uploadImageToServer(storageKey, dataUri, _retries) {
  // Si le serveur a déjà été détecté indisponible, ne pas réessayer
  if (_serverAvailable === false) return null;

  _retries = _retries || 0;
  try {
    // Convertir le data URI en Blob
    const [meta, b64] = dataUri.split(',');
    if (!meta || !b64) return null;
    const mime  = (meta.match(/:(.*?);/) || [])[1] || 'image/jpeg';
    const bytes = Uint8Array.from(atob(b64), c => c.charCodeAt(0));
    const blob  = new Blob([bytes], { type: mime });
    const extMap = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'image/gif': 'gif' };
    const ext  = extMap[mime] || 'jpg';
    const safeKey = (storageKey || 'img').replace(/[^a-zA-Z0-9_\-]/g, '_').slice(0, 80);

    // ── Rafraîchir le token CSRF avant chaque upload ──
    await _refreshCsrfToken();
    console.log('[Upload] CSRF token après refresh:', _csrfToken ? _csrfToken.substring(0, 30) + '...' : 'NULL');

    const fd = new FormData();
    fd.append('file', blob, safeKey + '.' + ext);
    fd.append('key', safeKey);

    const controller = new AbortController();
    const timeout    = setTimeout(() => controller.abort(), 10000);
    const headers = {};
    if (_csrfToken) headers['X-Csrf-Token'] = _csrfToken;
    console.log('[Upload] Envoi vers upload-image.php, key:', safeKey, 'headers:', JSON.stringify(headers));
    const res = await fetch('api/upload-image.php', {
      method:  'POST',
      body:    fd,
      headers: headers,
      signal:  controller.signal,
      credentials: 'same-origin',
    });
    clearTimeout(timeout);

    // Marquer le serveur disponible si la requête aabouti
    if (res.ok) _serverAvailable = true;

    // ── Rate limit — réessayer ──
    if (res.status === 429 && _retries < 3) {
      await new Promise(r => setTimeout(r, 2000 * (_retries + 1)));
      return uploadImageToServer(storageKey, dataUri, _retries + 1);
    }

    // ── CSRF invalide — rafraîchir le token et réessayer une fois ──
    if (res.status === 403 && _retries < 1) {
      console.warn('[Upload] CSRF invalide, rafraîchissement du token...');
      await _refreshCsrfToken();
      return uploadImageToServer(storageKey, dataUri, _retries + 1);
    }

    if (!res.ok) {
      // Erreur serveur réelle (pas CSRF/rate limit) → marquer indisponible
      if (res.status !== 429 && res.status !== 403) _serverAvailable = false;
      const errBody = await res.json().catch(() => ({}));
      console.warn('[Upload] HTTP ' + res.status + ':', errBody.error || errBody);
      return null;
    }
    const json = await res.json();
    return json.url || null;
  } catch (e) {
    // Erreur réseau = serveur injoignable
    _serverAvailable = false;
    console.warn('[Upload] Erreur:', e.message);
    return null;
  }
}

// Clé API pour l'accès aux endpoints protégés
// Doit correspondre à API_KEY dans api/config.php
const NB_API_BASE = 'api';

/* ── DONNÉES PAR DÉFAUT ── */
const DEFAULTS = {
  // Hero
  'hero.eyebrow':   'Branding · Identité visuelle · Algérie & Remote',
  'hero.title1':    'Votre marque,',
  'hero.title2':    'reconnue entre mille.',
  'hero.subtitle':  "Identités visuelles conçues pour s'imposer — livrées et validées dès la première présentation.",
  'hero.cta1':      'Démarrer un projet →',
  'hero.cta2':      'Voir les projets',
  'hero.stat1num':  '39',
  'hero.stat1lbl':  'Projets publiés',
  'hero.stat2num':  '7+',
  'hero.stat2lbl':  "Années d'exp.",
  'hero.stat3num':  '',
  'hero.stat3lbl':  '',
  'hero.tag1':      'Design graphique · 7 ans',
  'hero.tag2':      'Design 3D · 6 ans',
  'hero.tag3':      'Planning sur devis · Jours ouvrables',
  // About
  'about.title':    'Senior chez Ubik. — Freelance pour le reste du monde.',
  'about.p1':       "Je suis Nadir — designer graphique senior chez Ubik Communication, et freelance pour des clients en Algérie, en Europe et au-delà.",
  'about.p2':       "Ce qui revient dans les retours de mes clients ? Ils valident au premier essai. Pas parce que je leur donne ce qu'ils demandent — mais parce que je comprends ce dont leur marque a vraiment besoin, souvent avant qu'ils puissent le formuler eux-mêmes.",
  'pillar0.title':  'Contraste comme langage',
  'pillar0.text':   'Le noir et le blanc sont les deux notes fondamentales. Tout le reste est variation.',
  'pillar1.title':  'Intemporel par principe',
  'pillar1.text':   'Les identités qui durent jouent sur la clarté, pas sur la tendance.',
  'pillar2.title':  'Universel par nature',
  'pillar2.text':   "Comme l'espéranto, le design de Nero Blanka transcende les frontières.",
  // Expertises
  'exp.sectionTitle': "Tout ce dont une marque a besoin pour s'imposer.",
  'exp1.title':     'Design Graphique',
  'exp1.years':     '7',
  'exp1.desc':      "Identité visuelle, typographie, mise en page. Un œil formé aux fondamentaux du Swiss design, Bauhaus et affiche polonaise.",
  'exp1.tags':      'Branding, Logo, Print, Charte',
  'exp2.title':     'Design 3D',
  'exp2.years':     '6',
  'exp2.desc':      "Modélisation, rendu, visualisation 3D au service de l'identité visuelle et de la communication de marque.",
  'exp2.tags':      'Modélisation, Rendu, Motion',
  'exp3.title':     'IA Générative',
  'exp3.years':     '5',
  'exp3.desc':      "Spécialiste en création par IA : image, workflow créatif, intégration dans les processus de design pour une production augmentée.",
  'exp3.tags':      'Midjourney, Stable Diffusion, Workflow',
  // Services
  'svc1.domain':    'Design Graphique',
  'svc1.title':     'Identité Visuelle',
  'svc1.desc':      "Conception complète de votre identité de marque : logo, palette, typographie, charte graphique et déclinaisons.",
  'svc1.price':     'dès 110 000 DA',
  'svc1.priceMention': 'À partir de',
  'svc1.items':     "Logotype + variations\nCharte graphique complète · volume selon le projet\nDéclinaisons print & digital\nFichiers sources (AI, PDF, PNG)\nGuide d'utilisation",
  'svc2.domain':    'Pack Complet',
  'svc2.title':     'Dispositifs retail',
  'svc2.desc':      "L'offre tout-en-un : identité visuelle, visualisation 3D et création IA pour une marque cohérente sur tous les fronts.",
  'svc2.price':     'dès 120 000 DA',
  'svc2.priceMention': 'À partir de',
  'svc2.items':     "Identité visuelle complète\nCharte graphique · volume selon le projet\nMockups & rendus 3D\nVisuels IA personnalisés\nSupports print & digital\nTemplates réseaux sociaux\nSuivi 30 jours inclus",
  'svc3.domain':    'Sur mesure',
  'svc3.title':     'Prestation Unitaire',
  'svc3.desc':      "Besoin d'une prestation spécifique ? Design 3D, visuels IA, refonte logo, templates… Discutons-en.",
  'svc3.price':     'Personnalisé',
  'svc3.priceMention': 'Sur devis',
  'svc3.items':     "Design 3D · À partir de 35 000 DA\nCréation IA · À partir de 25 000 DA\nRefonte logo · À partir de 40 000 DA\nSocial media kit · 18 000 DA\nDevis gratuit sous 24h",
  // Contact
  'contact.title':  'Parlons de votre marque.',
  'contact.intro':  'Envoyez-moi votre brief ou vos questions. Je vous réponds personnellement dans les 24 heures.',
  'contact.email':  'contact@neroblanka.com',
  'contact.website':'www.neroblanka.com',
  'contact.phone':  '+213 00 000 000',
  'contact.location': 'Suidania, Algérie · Remote disponible',
  'contact.availability': 'Projets freelance · Mars 2026',
  'contact.delays': 'Jours ouvrables · Planning sur devis',
  // Services section header
  'services.sectionTitle': 'Investissez dans votre image. Pas dans les frais d\'agence.',
  'services.sectionSub':   'Une agence facture 3 à 5× ce prix — ici, vous travaillez directement avec le créatif.',
  // Photos overlays
  'hero.photo.name':     'Nadir Allek',
  'hero.photo.role':     'Fondateur · Nero Blanka Design',
  'about.photo.year':    '2024',
  'about.photo.caption': 'Nadir Allek · Fondateur',
  'about.photo.tag':     'Design · 3D · IA',
  // References
  'references.title':    'Des marques nous ont déjà confié leur image',
  'references.brands':   'Expensimed, Tayal, SATPA, Lesieur, Douchekom, Schwarzkopf, Afia, Président',
  'references.subtitle': '+60 marques accompagnées depuis 2020 · secteurs startup, PME et industrie',
  // Problem
  'probleme.label':     'LE PROBLÈME',
  'probleme.title':     'Votre logo tout seul ne fait pas une marque.',
  'probleme.desc':      'Un logo sans système, sans stratégie, sans cohérence — c\'est juste une image. Ce qui transforme une entreprise en marque, c\'est une identité visuelle complète, pensées pour être reconnue partout, tout le temps.',
  'probleme.before.title': 'SANS STRATÉGIE',
  'probleme.before.desc':  'Un logo que personne ne reconnaît, des couleurs qui changent, des supports qui ne se ressemblent pas.',
  'probleme.after.title':  'AVEC NERO BLANKA',
  'probleme.after.desc':   'Une identité cohérente, reconnue instantanément. Du badge au panneau d\'affichage, du print au digital.',
  'probleme.cta':       'Construire mon identité →',
  // FAQ
  'faq.label':          'Questions fréquentes',
  'faq.title':          'Tout ce que vous voulez savoir avant de nous contacter.',
  // Footer
  'footer.brand':   'Nero Blanka',
  'footer.brandSuffix': 'Design',
  'footer.sub':     'Studio freelance · Nadir Allek',
  'footer.copy':    '© 2026 Nero Blanka Design · Nadir Allek · Tous droits réservés',
  'footer.expertise': 'Design graphique · 3D · IA générative',
  // Meta
  'meta.title':     'Nero Blanka · Designer Graphique & Branding | Algérie & International',
  'meta.desc':      "Designer graphique & branding senior. Identités visuelles validées du premier coup. Basé à Alger — disponible en remote international. Fiverr · LinkedIn · Instagram.",
  // Colors
  'colors.nero':    '#0a0a0a',
  'colors.nero_hex':'#0a0a0a',
  'colors.blanka':  '#ffffff',
  'colors.blanka_hex':'#ffffff',
  'colors.gris':    '#888780',
  'colors.gris_hex':'#888780',
  'colors.perle':   '#e8e7e2',
  'colors.perle_hex':'#e8e7e2',
  // Projects
  '_projects': [
    { id: 'p1', num: '001', title: 'Identité Visuelle Complète', categoryDisplay: 'Branding', desc: "Conception d'un système d'identité visuelle complet : logotype, palette chromatique, typographie et déclinaisons print/digital.", challenge: "Créer une identité mémorable et intemporelle, aussi efficace en noir et blanc qu'en couleur, du badge au panneau d'affichage.", solution: "Un logotype modulaire construit sur une grille stricte, déclinable en plusieurs formats sans perte de lisibilité.", tools: 'Adobe Illustrator, Adobe InDesign, Photoshop', date: '2025', heroType: 'logo', category: 'branding', tags: 'Logo, Charte, Print' },
    { id: 'p2', num: '002', title: 'Visualisation de Marque 3D', categoryDisplay: '3D', desc: "Mockups 3D réalistes et rendus produit pour amplifier l'impact visuel d'une identité de marque sur tous les supports.", challenge: "Donner vie à une identité de marque dans l'espace tridimensionnel, avec des matériaux et éclairages réalistes.", solution: "Un pipeline de production 3D optimisé, du modèle brut aux rendus finaux retouchés, adaptables à chaque support.", tools: 'Blender, Cinema 4D, Substance Painter', date: '2025', heroType: '3d', category: '3d', tags: 'Modélisation, Rendu, Mockup' },
    { id: 'p3', num: '003', title: 'Direction Artistique IA', categoryDisplay: 'IA Générative', desc: "Création d'une série de visuels par IA générative avec direction artistique cohérente et intégration dans une charte de communication.", challenge: "Maintenir une cohérence artistique et une identité de marque forte dans une production générée par IA.", solution: "Un système de prompts structurés et une phase de curation rigoureuse pour garantir cohérence et qualité éditoriale.", tools: 'Midjourney, Adobe Firefly, Photoshop', date: '2025', heroType: 'ia', category: 'ia', tags: 'Midjourney, Workflow, Direction artistique' },
    { id: 'p4', num: '004', title: 'Supports Print & Digital', categoryDisplay: 'Print', desc: "Conception de carte de visite, letterhead, templates réseaux sociaux et supports de communication unifiés autour d'une identité forte.", challenge: "Décliner une identité visuelle existante sur une gamme complète de supports print et digital sans perte de cohérence.", solution: "Un système de grilles et de gabarits réutilisables, garantissant la cohérence sur tous les formats et médiums.", tools: 'Adobe InDesign, Illustrator, Photoshop', date: '2024', heroType: 'print', category: 'print', tags: 'Carte de visite, Letterhead, Réseaux' },
    { id: 'p5', num: '005', title: 'Brand Identity System', categoryDisplay: 'Branding · Design System', desc: "Projet d'envergure : définition de la plateforme de marque, création du système d'identité visuelle complet et déploiement multi-supports.", challenge: "Construire un système de design scalable, capable d'évoluer avec la marque tout en restant cohérent à chaque point de contact.", solution: "Une architecture de design system documentée, avec des tokens de design, des composants réutilisables et des guidelines exhaustives.", tools: 'Figma, Adobe Illustrator, Adobe InDesign', date: '2026', heroType: 'wide', category: 'branding', tags: 'Stratégie, Charte, Design System, Multi-support' },
    { id: 'p6', num: '006', title: 'Fusion 3D & Intelligence Artificielle', categoryDisplay: '3D + IA', desc: "Hybridation des workflows 3D et IA générative pour produire des visuels uniques, inimaginables par les méthodes traditionnelles.", challenge: "Trouver un équilibre entre la précision du 3D et l'organicité de l'IA pour créer des visuels hybrides cohérents.", solution: "Un workflow itératif alternant phases de modélisation 3D et génération IA, avec des passes de retouche pour harmoniser les deux.", tools: 'Blender, Midjourney, Runway ML', date: '2025', heroType: 'ai3d', category: '3d ia', tags: '3D, IA, Expérimental' },
  ],
  '_temoignages': [
    { id: 't1', name: 'S. Khelil', role: 'Fondateur · Startup Alger', initials: 'SK', text: "Nadir a su capturer exactement l'essence de notre marque. Notre identité visuelle est maintenant reconnue instantanément par nos clients.", active: true },
    { id: 't2', name: 'M. Bensalem', role: 'Directeur · Entreprise textile', initials: 'MB', text: "Un travail impeccable, livré en 12 jours. Les mockups 3D ont transformé la façon dont nous présentons nos produits. Le ROI a été immédiat.", active: true },
    { id: 't3', name: 'R. Amrani', role: 'CEO · Agence de communication', initials: 'RA', text: "Professionnalisme, réactivité et créativité. Notre charte graphique est moderne, cohérente, et nos équipes l'adorent. Je recommande sans hésiter.", active: true },
  ],
  'cal.brief':      'neroblanka/brief-projet-identite-visuelle-3d-ia-neroblanka',
  'cal.decouverte': 'neroblanka/appel-decouverte-gratuit-neroblanka',
  '_faq': [
    { id: 'q1', q: "Quel budget prévoir pour un stand ou un dispositif ?", a: "Un stand compact démarre à 110 000 DA et un dispositif retail à 120 000 DA, en création. La fabrication et le montage sont sur devis.", active: true },
    { id: 'q2', q: "Combien de propositions sont présentées ?", a: "Une. La bonne. Pas 15 logos au hasard — une direction stratégique, argumentée, contextualisée.", active: true },
    { id: 'q3', q: "Quels fichiers sont livrés ?", a: "Logo (SVG, PNG, PDF), charte graphique complète, fichiers print et digital, guide d'utilisation.", active: true },
    { id: 'q4', q: "Travaillez-vous avec des clients hors d'Algérie ?", a: "Oui. Basé à Alger, je travaille avec des clients en Europe, au Moyen-Orient et en Afrique.", active: true },
    { id: 'q5', q: "Utilisez-vous l'IA pour créer les logos ?", a: "L'IA est un outil d'exploration et de prototypage. Chaque logo est conçu par un designer humain.", active: true },
  ]
};

/* ── ÉTAT ── */
let data = {};
let hasChanges = false;

/* ── VALIDATION DU SCHÉMA (sécurité : rejette tout ce qui n'est pas attendu) ── */

// Longueurs maximales par type de champ
const FIELD_LIMITS = {
  title:    200,
  text:     1000,
  desc:     600,
  items:    2000,
  tag:      120,
  url:      300,
  email:    254,
  phone:    30,
  price:    60,
  eyebrow:  200,
  subtitle: 400,
  copy:     300,
  meta:     160,
  default:  300,
};

// Clés avec leurs limites de caractères
const KEY_MAX_LENGTHS = {
  'hero.eyebrow':      FIELD_LIMITS.eyebrow,
  'hero.title1':       FIELD_LIMITS.title,
  'hero.title2':       FIELD_LIMITS.title,
  'hero.subtitle':     FIELD_LIMITS.subtitle,
  'hero.cta1':         80,
  'hero.cta2':         80,
  'hero.stat1num':     10,
  'hero.stat1lbl':     60,
  'hero.stat2num':     10,
  'hero.stat2lbl':     60,
  'hero.stat3num':     10,
  'hero.stat3lbl':     60,
  'hero.tag1':         FIELD_LIMITS.tag,
  'hero.tag2':         FIELD_LIMITS.tag,
  'hero.tag3':         FIELD_LIMITS.tag,
  'about.title':       FIELD_LIMITS.title,
  'about.p1':          FIELD_LIMITS.text,
  'about.p2':          FIELD_LIMITS.text,
  'exp.sectionTitle':  FIELD_LIMITS.title,
  'meta.title':        80,
  'meta.desc':         160,
  'contact.email':     FIELD_LIMITS.email,
  'contact.website':   FIELD_LIMITS.url,
  'contact.phone':     FIELD_LIMITS.phone,
  // References
  'references.title':    FIELD_LIMITS.title,
  'references.brands':   500,
  'references.subtitle': FIELD_LIMITS.subtitle,
  // Problem
  'probleme.label':     80,
  'probleme.title':     FIELD_LIMITS.title,
  'probleme.desc':      FIELD_LIMITS.text,
  'probleme.before.title': 80,
  'probleme.before.desc':  FIELD_LIMITS.text,
  'probleme.after.title':  80,
  'probleme.after.desc':   FIELD_LIMITS.text,
  'probleme.cta':       80,
  // FAQ
  'faq.label':          80,
  'faq.title':          FIELD_LIMITS.title,
};

/**
 * sanitizeData(raw) — valide et nettoie un objet chargé depuis localStorage.
 * - Rejette les types incorrects (non-string pour les champs texte)
 * - Tronque les champs trop longs
 * - Valide _projects : vérifie que c'est un tableau d'objets valides
 * - Valide les couleurs hex
 * - Ignore les clés inconnues (whitelist implicite via DEFAULTS merge)
 * @param {object} raw — données brutes depuis JSON.parse
 * @returns {object} données nettoyées
 */
function sanitizeData(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};

  const clean = {};

  for (const key of Object.keys(raw)) {
    // Clé spéciale : projets
    if (key === '_projects') {
      clean['_projects'] = sanitizeProjects(raw['_projects']);
      continue;
    }

    // Clé spéciale : témoignages
    if (key === '_temoignages') {
      clean['_temoignages'] = sanitizeTemoignages(raw['_temoignages']);
      continue;
    }

    // Clé spéciale : FAQ
    if (key === '_faq') {
      clean['_faq'] = sanitizeFaq(raw['_faq']);
      continue;
    }

    // Clé spéciale : projets supprimés (tombstones — empêchent la résurrection
    // d'un projet supprimé dans l'admin lors de la fusion avec projects.json)
    if (key === '_projectsDeleted') {
      clean['_projectsDeleted'] = Array.isArray(raw['_projectsDeleted'])
        ? raw['_projectsDeleted'].filter(x => typeof x === 'string').slice(0, 100)
        : [];
      continue;
    }

    const val = raw[key];

    // Couleurs : validation hex stricte
    if (key.startsWith('colors.')) {
      if (typeof val === 'string' && /^#[0-9A-Fa-f]{3,8}$/.test(val)) {
        clean[key] = val;
      }
      // Sinon ignoré → DEFAULTS prendra le relais
      continue;
    }

    // Champs années : doit être un entier entre 0 et 99
    if (key.match(/^exp\d+\.years$/)) {
      const num = parseInt(String(val), 10);
      clean[key] = (!isNaN(num) && num >= 0 && num <= 99) ? String(num) : DEFAULTS[key] || '0';
      continue;
    }

    // Champs texte standard : doit être string, tronqué si trop long
    if (typeof val === 'string') {
      const maxLen = KEY_MAX_LENGTHS[key] || FIELD_LIMITS.default;
      clean[key] = val.slice(0, maxLen);
    }
    // Valeur non-string pour clé connue → ignorée, DEFAULTS prendra le relais
  }

  return clean;
}

/**
 * sanitizeProjects(arr) — valide le tableau de projets.
 * @param {any} arr
 * @returns {Array} tableau de projets validés
 */
function sanitizeProjects(arr) {
  if (!Array.isArray(arr)) return DEFAULTS['_projects'].map(p => ({ ...p }));

  // Max 50 projets
  return arr.slice(0, 50).map(p => {
    if (!p || typeof p !== 'object' || Array.isArray(p)) return null;

    // ID : doit être une string alphanumérique (sans injection)
    const id = typeof p.id === 'string' && /^[a-zA-Z0-9_-]{1,40}$/.test(p.id)
      ? p.id : 'p' + Math.random().toString(36).slice(2, 10);

    // « standard » est le type hero le plus utilisé du CMS : sans lui,
    // chaque chargement réassignait ces projets à « logo » puis sauvegardait
    // la fausse valeur (perte de données silencieuse).
    const HERO_TYPES = new Set(['standard','logo','3d','ia','print','wide','ai3d']);
    return {
      id,
      num:             typeof p.num === 'string'             ? p.num.slice(0, 10)    : '',
      title:           typeof p.title === 'string'           ? p.title.slice(0, 200)  : '',
      categoryDisplay: typeof p.categoryDisplay === 'string' ? p.categoryDisplay.slice(0, 80) : '',
      desc:            typeof p.desc === 'string'            ? p.desc.slice(0, 600)   : '',
      challenge:       typeof p.challenge === 'string'       ? p.challenge.slice(0, 600) : '',
      solution:        typeof p.solution === 'string'        ? p.solution.slice(0, 600) : '',
      tools:           typeof p.tools === 'string'           ? p.tools.slice(0, 300)   : '',
      date:            typeof p.date === 'string'            ? p.date.slice(0, 10)    : '',
      heroType:        typeof p.heroType === 'string' && HERO_TYPES.has(p.heroType) ? p.heroType : 'logo',
      category:        typeof p.category === 'string'        ? p.category.slice(0, 40) : 'branding',
      tags:            typeof p.tags === 'string'            ? p.tags.slice(0, 300)   : '',
      // Champs édités hors admin : ils doivent survivre au cycle
      // chargement → sauvegarde, sinon « Appliquer » les efface.
      status:          typeof p.status === 'string'          ? p.status.slice(0, 20)  : '',
      result:          typeof p.result === 'string'          ? p.result.slice(0, 600) : '',
      credit:          typeof p.credit === 'string'          ? p.credit.slice(0, 40)  : '',
    };
  }).filter(Boolean);
}

/**
 * sanitizeTemoignages(arr) — valide le tableau de témoignages.
 */
function sanitizeTemoignages(arr) {
  if (!Array.isArray(arr)) return DEFAULTS['_temoignages'].map(t => ({ ...t }));
  return arr.slice(0, 50).map(t => {
    if (!t || typeof t !== 'object' || Array.isArray(t)) return null;
    const id = typeof t.id === 'string' && /^[a-zA-Z0-9_-]{1,40}$/.test(t.id)
      ? t.id : 't' + Math.random().toString(36).slice(2, 10);
    return {
      id,
      // num/href : design « Preuves » v52 (numéro de carte + lien fiche projet)
      num:      typeof t.num === 'string'  ? t.num.slice(0, 4) : '',
      href:     (typeof t.href === 'string' && /^[a-zA-Z0-9._\-\/]{1,120}$/.test(t.href)) ? t.href : '',
      name:     typeof t.name === 'string'     ? t.name.slice(0, 100)     : '',
      role:     typeof t.role === 'string'     ? t.role.slice(0, 150)     : '',
      initials: typeof t.initials === 'string' ? t.initials.slice(0, 4)   : '',
      text:     typeof t.text === 'string'     ? t.text.slice(0, 600)     : '',
      active:   t.active !== false,
    };
  }).filter(Boolean);
}

/**
 * sanitizeFaq(arr) — valide le tableau FAQ.
 */
function sanitizeFaq(arr) {
  if (!Array.isArray(arr)) return DEFAULTS['_faq'].map(q => ({ ...q }));
  return arr.slice(0, 50).map(q => {
    if (!q || typeof q !== 'object' || Array.isArray(q)) return null;
    const id = typeof q.id === 'string' && /^[a-zA-Z0-9_-]{1,40}$/.test(q.id)
      ? q.id : 'q' + Math.random().toString(36).slice(2, 10);
    return {
      id,
      q:      typeof q.q === 'string' ? q.q.slice(0, 200) : '',
      a:      typeof q.a === 'string' ? q.a.slice(0, 1000) : '',
      active: q.active !== false,
    };
  }).filter(Boolean);
}

/* ── Fusion des projets déployés (projects.json) avec les overrides admin ──
   projects.json = base livrée avec le site ; cms-data.json = éditions admin
   (prioritaires) ; _projectsDeleted = tombstones des suppressions admin. */
async function mergeDeployedProjectsInto(target) {
  if (!target || typeof target !== 'object') return target;
  try {
    const res = await fetch('projects.json', { cache: 'no-cache' });
    if (!res.ok) return target;
    const deployed = await res.json();
    if (!Array.isArray(deployed) || !deployed.length) return target;
    const overrides  = Array.isArray(target['_projects']) ? target['_projects'] : [];
    const tombstones = Array.isArray(target['_projectsDeleted']) ? target['_projectsDeleted'].map(String) : [];
    const overs = new Map();
    overrides.forEach(o => { if (o && o.id != null) overs.set(String(o.id), o); });
    const seen = new Set();
    const out  = [];
    deployed.forEach(p => {
      if (!p || p.id == null) return;
      const k = String(p.id);
      if (tombstones.includes(k)) return;
      out.push(overs.has(k) ? overs.get(k) : p);
      seen.add(k);
    });
    overrides.forEach(o => {
      if (o && o.id != null && !seen.has(String(o.id)) && !tombstones.includes(String(o.id))) {
        out.push(o); seen.add(String(o.id));
      }
    });
    target['_projects'] = out;
  } catch (_) {}
  return target;
}

/* ── LOAD / SAVE ── */
async function loadData() {
  // Fonction interne pour charger depuis localStorage
  function loadFromLocalStorage() {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      const raw   = JSON.parse(saved);
      const clean = sanitizeData(raw);
      data = { ...DEFAULTS, ...clean };
      if (clean['_projects'])    data['_projects']    = clean['_projects'];
      if (clean['_temoignages']) data['_temoignages'] = clean['_temoignages'];
      if (clean['_faq']) data['_faq']         = clean['_faq'];
      if (clean['_projectsDeleted']) data['_projectsDeleted'] = clean['_projectsDeleted'];
      return true;
    }
    return false;
  }

  // Vérification rapide de la disponibilité du serveur PHP (2s max)
  // + récupération du token CSRF admin
  try {
    const ctrl = new AbortController();
    const tid  = setTimeout(() => ctrl.abort(), 2000);
    const res  = await fetch('api/csrf-token.php', { signal: ctrl.signal, cache: 'no-cache', credentials: 'same-origin' });
    clearTimeout(tid);
    if (res.ok) {
      const json = await res.json();
      _csrfToken = json.token || null;
      _serverAvailable = true;
    } else {
      _serverAvailable = false;
    }
  } catch (_) {
    _serverAvailable = false;
  }

  try {
    data = { ...DEFAULTS };
    // 1. Toujours essayer le serveur en priorité (source de vérité pour la sync cross-navigateur)
    let serverOk = false;
    try {
      const ctrl = new AbortController();
      const tid  = setTimeout(() => ctrl.abort(), 5000);
      const res  = await fetch('cms-data.json', { signal: ctrl.signal, cache: 'no-cache' });
      clearTimeout(tid);
      if (res.ok) {
        const raw = await res.json();
        if (raw && typeof raw === 'object') {
          const clean = sanitizeData(raw);
          data = { ...DEFAULTS, ...clean };
          if (clean['_projects'])    data['_projects']    = clean['_projects'];
          if (clean['_temoignages']) data['_temoignages'] = clean['_temoignages'];
          if (clean['_faq']) data['_faq'] = clean['_faq'];
          if (clean['_projectsDeleted']) data['_projectsDeleted'] = clean['_projectsDeleted'];
          // Restaurer les chemins photos serveur dans localStorage
          Object.keys(raw).forEach(k => {
            if (k.startsWith('nb_cms_photo_') && typeof raw[k] === 'string' && raw[k].startsWith('uploads/')) {
              try { localStorage.setItem(k, raw[k]); } catch (_) {}
            }
          });
          // Mettre en cache pour les accès suivants
          try { localStorage.setItem(STORAGE_KEY, JSON.stringify(data)); } catch (_) {}
          serverOk = true;
        }
      }
    } catch (_) {}
    // 2. Serveur indisponible ou échec → fallback localStorage
    if (!serverOk) {
      loadFromLocalStorage();
    }
  } catch (e) {
    console.warn('[Admin] Impossible de charger les données, réinitialisation.', e);
    data = { ...DEFAULTS };
  }

  // Fusion avec projects.json (base livrée avec le site) : les overrides admin
  // et les tombstones de cms-data.json restent prioritaires.
  await mergeDeployedProjectsInto(data);
}

async function saveData() {
  // 1. localStorage (best effort — peut être plein)
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch (e) {
    clearBase64FromStorage();
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(data)); } catch (_) {}
  }
  hasChanges = false;
  // 2. Serveur — await pour avoir le vrai résultat avant d'afficher "Sauvegardé"
  await saveToCmsJson();
}

async function saveToCmsJson() {
  // Si le serveur est déjà connu indisponible, ne pas perdre de temps
  if (_serverAvailable === false) return;

  try {
    // Inclure les chemins photos serveur dans le payload (jamais les base64)
    const payload = { ...data };
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (!key || !key.startsWith('nb_cms_photo_')) continue;
      const val = localStorage.getItem(key);
      if (val && val.startsWith('uploads/')) payload[key] = val;
    }

    // Rafraîchir le token CSRF avant de sauvegarder
    await _refreshCsrfToken();

    const headers = { 'Content-Type': 'application/json' };
    if (_csrfToken) headers['X-Csrf-Token'] = _csrfToken;
    const res = await fetch(NB_API_BASE + '/save-cms.php', {
      method: 'POST',
      headers: headers,
      body: JSON.stringify(payload),
      credentials: 'same-origin',
    });
    if (!res.ok) {
      // Si 403 CSRF, rafraîchir le token et réessayer une fois
      if (res.status === 403 && _csrfToken) {
        await _refreshCsrfToken();
        if (_csrfToken) {
          headers['X-Csrf-Token'] = _csrfToken;
          const retry = await fetch(NB_API_BASE + '/save-cms.php', {
            method: 'POST',
            headers: headers,
            body: JSON.stringify(payload),
            credentials: 'same-origin',
          });
          if (retry.ok) {
            const retryJson = await retry.json();
            if (retryJson.success) {
              clearBase64FromStorage();
              try { localStorage.removeItem(DRAFT_KEY); } catch (e) {}
              showToast('✓ Sauvegardé sur le serveur — stockage libéré !');
              updateStorageBar();
              return;
            }
          }
        }
      }
      _serverAvailable = false;
      return;
    }
    const json = await res.json();
    if (res.ok && json.success) {
      // Succès serveur → supprimer les base64 du localStorage (libère de la place)
      clearBase64FromStorage();
      // Le brouillon n'a plus lieu d'être : les données sont publiées
      try { localStorage.removeItem(DRAFT_KEY); } catch (e) {}
      showToast('✓ Sauvegardé sur le serveur — stockage libéré !');
      updateStorageBar();
    } else {
      showToast('⚠️ ' + (json.error || 'Erreur serveur'));
    }
  } catch (e) {
    _serverAvailable = false;
    showToast('⚠️ Serveur indisponible — modifications visibles sur ce navigateur uniquement');
  }
}

/* ── Supprime les images base64 du localStorage (garde uniquement les chemins serveur) ── */
function clearBase64FromStorage() {
  const toDelete = [];
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i);
    if (!key || !key.startsWith('nb_cms_photo_')) continue;
    const val = localStorage.getItem(key);
    // Supprimer uniquement les data URI base64 — garder les chemins uploads/
    if (val && val.startsWith('data:')) toDelete.push(key);
  }
  toDelete.forEach(k => localStorage.removeItem(k));
  return toDelete.length;
}

/* ── Affiche l'utilisation du localStorage dans la barre de statut ── */
function updateStorageBar() {
  const el  = document.getElementById('storageBar');
  const txt = document.getElementById('storageBarText');
  if (!el || !txt) return;
  let total = 0;
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i);
    total += (key || '').length + (localStorage.getItem(key) || '').length;
  }
  const kb  = Math.round(total / 1024);
  const pct = Math.min(100, Math.round(kb / 5120 * 100));
  // Nouvelle barre : transform (aucun layout). Ancienne page admin : width.
  if (el.dataset.scaled === '1') {
    el.style.transform = 'scaleX(' + (pct / 100) + ')';
  } else {
    el.style.width = pct + '%';
  }
  el.style.background = pct > 80 ? '#e55' : pct > 50 ? '#e90' : '#4c4';
  txt.textContent = kb > 0
    ? kb + ' KB utilisés / ~5 MB'
    : '✓ Stockage vide — images sur le serveur';
}

function resetData() {
  localStorage.removeItem(STORAGE_KEY);
  data = { ...DEFAULTS };
  fillAllFields();
  updateStatus('saved');
  showToast('Données réinitialisées');
}

/* ── REMPLISSAGE DES CHAMPS ── */
function fillAllFields() {
  document.querySelectorAll('[data-key]').forEach(el => {
    const key = el.dataset.key;
    const val = data[key] ?? '';
    if (el.type === 'color') {
      el.value = val || '#0a0a0a';
    } else {
      el.value = val;
    }
    el.classList.remove('changed');
  });
  renderProjects();
  renderTemoignages();
  renderFaq();
  refreshDispoPreview();
}

/* ── ÉCOUTE DES CHAMPS ── */
function bindFields() {
  document.querySelectorAll('[data-key]').forEach(el => {
    const key = el.dataset.key;
    const isColor = el.type === 'color';

    el.addEventListener('input', () => {
      data[key] = el.value;
      el.classList.add('changed');
      scheduleDraft(); // auto-save brouillon

      // BUG-04 : suppression de la variable hexKey morte (no-op)
      // BUG-05 : .color-input-wrap remplace par .csc-inputs (nouveau CSS v3)
      if (isColor) {
        const hexInput = el.closest('.csc-inputs')?.querySelector('.color-hex');
        if (hexInput) {
          hexInput.value = el.value.toUpperCase();
          data[hexInput.dataset.key] = el.value.toUpperCase();
        }
        // Mettre à jour l'aperçu de la swatch couleur
        const swatch = el.closest('.color-swatch-card')?.querySelector('.csc-swatch');
        if (swatch) swatch.style.background = el.value;
      }
      if (el.classList.contains('color-hex')) {
        const picker = el.closest('.csc-inputs')?.querySelector('.color-picker');
        if (picker && /^#[0-9A-Fa-f]{6}$/.test(el.value)) {
          picker.value = el.value;
          data[picker.dataset.key] = el.value;
          const swatch = el.closest('.color-swatch-card')?.querySelector('.csc-swatch');
          if (swatch) swatch.style.background = el.value;
        }
      }

      markModified();

      // Aperçu live badge disponibilité
      if (['dispo.status','dispo.month','dispo.slots'].includes(key)) {
        refreshDispoPreview();
      }
    });
  });
}

function refreshDispoPreview() {
  const preview = document.getElementById('dispoPreview');
  if (!preview) return;
  const status = data['dispo.status'] || 'available';
  const month  = (data['dispo.month'] || 'Bientôt').replace(/[<>"'&]/g, '');
  const slots  = parseInt(data['dispo.slots'], 10) || 0;
  if (status === 'full') {
    preview.textContent = '🔴 Complet — Aucun créneau disponible';
  } else {
    const label = slots > 0 ? ` — ${slots} créneau${slots > 1 ? 'x' : ''} restant${slots > 1 ? 's' : ''}` : '';
    preview.textContent = `🟢 Disponible · ${month}${label}`;
  }
}

function markModified() {
  if (!hasChanges) {
    hasChanges = true;
    updateStatus('modified');
  }
}

/* ── NAVIGATION SIDEBAR ── */
function initNav() {
  // Support les deux classes : ancienne (.nav-item) et nouvelle (.sb-item)
  const items = document.querySelectorAll('.sb-item[data-section], .nav-item[data-section]');
  const panels = document.querySelectorAll('.panel');
  const topbarSection = document.getElementById('topbarSection');

  function activateSection(item) {
    const section = item.dataset.section;

    items.forEach(i => {
      i.classList.remove('active');
      i.setAttribute('aria-current', 'false');
    });
    item.classList.add('active');
    item.setAttribute('aria-current', 'true');

    panels.forEach(p => p.classList.remove('active'));
    const target = document.getElementById('panel-' + section);
    if (target) target.classList.add('active');

    // Mise à jour breadcrumb topbar
    if (topbarSection) {
      const label = item.querySelector('.sb-item-label, span:not(.sb-item-icon):not(.sb-item-tag)');
      topbarSection.textContent = label?.textContent?.trim() || section;
    }

    // Mobile: fermer sidebar
    if (window.innerWidth <= 900) {
      document.getElementById('sidebar')?.classList.remove('mobile-open');
    }
  }

  items.forEach(item => {
    // Click
    item.addEventListener('click', e => {
      e.preventDefault();
      activateSection(item);
    });
    // Clavier : Enter ou Space
    item.addEventListener('keydown', e => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        activateSection(item);
      }
    });
    // Rendre focusable si pas déjà un lien/bouton natif
    if (!item.getAttribute('tabindex')) item.setAttribute('tabindex', '0');
  });
}

/* ── SIDEBAR COLLAPSE ── */
function initSidebar() {
  const sidebar = document.getElementById('sidebar');
  const main = document.getElementById('adminMain');
  const collapseBtn = document.getElementById('sidebarCollapse');
  const toggleBtn = document.getElementById('sidebarToggle');

  collapseBtn?.addEventListener('click', () => {
    sidebar?.classList.toggle('collapsed');
    main?.classList.toggle('expanded');
  });

  toggleBtn?.addEventListener('click', () => {
    if (window.innerWidth <= 900) {
      sidebar?.classList.toggle('mobile-open');
    } else {
      sidebar?.classList.toggle('collapsed');
      main?.classList.toggle('expanded');
    }
  });
}

/* ── BOUTON SAUVEGARDER ── */
function initSaveBtn() {
  const btn = document.getElementById('saveBtn');
  if (!btn) return;
  btn.addEventListener('click', async () => {
    btn.disabled = true;
    btn.textContent = 'Sauvegarde en cours…';
    await saveData();
    btn.disabled = false;
    btn.innerHTML = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M19 21H5a2 2 0 01-2-2V5a2 2 0 012-2h11l5 5v11a2 2 0 01-2 2z"/></svg>Appliquer les changements`;
    document.querySelectorAll('.field-input.changed').forEach(el => el.classList.remove('changed'));
    updateStatus('saved');
  });
}

/* ── RESET ── */
function initReset() {
  const resetBtn = document.getElementById('resetBtn');
  const overlay = document.getElementById('modalOverlay');
  const cancelBtn = document.getElementById('modalCancel');
  const confirmBtn = document.getElementById('modalConfirm');

  resetBtn?.addEventListener('click', e => {
    e.preventDefault();
    overlay?.classList.add('show');
  });
  cancelBtn?.addEventListener('click', () => overlay?.classList.remove('show'));
  overlay?.addEventListener('click', e => {
    if (e.target === overlay) overlay.classList.remove('show');
  });
  confirmBtn?.addEventListener('click', () => {
    overlay?.classList.remove('show');
    resetData();
  });
  // Escape ferme le modal (audit admin a11y)
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') overlay?.classList.remove('show');
  });
}

/* ── PHOTOS & MÉDIAS ── */
const PHOTO_KEYS = {
  hero:  'nb_cms_photo_hero',
  about: 'nb_cms_photo_about',
};

/**
 * Compresse une image via canvas (max largeur 900px, qualité 0.82)
 * et retourne une data URI JPEG.
 */
function compressImage(file, maxW, quality) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = e => {
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, maxW / img.width);
        const canvas = document.createElement('canvas');
        canvas.width  = Math.round(img.width  * scale);
        canvas.height = Math.round(img.height * scale);
        canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.onerror = reject;
      img.src = e.target.result;
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

function initPhotoUploads() {
  const configs = [
    {
      inputId:   'heroPhotoInput',
      previewId: 'heroPhotoPreview',
      resetId:   'heroPhotoReset',
      storageKey: PHOTO_KEYS.hero,
      defaultSrc: 'images/nadir-allek.jpg',
    },
    {
      inputId:   'aboutPhotoInput',
      previewId: 'aboutPhotoPreview',
      resetId:   'aboutPhotoReset',
      storageKey: PHOTO_KEYS.about,
      defaultSrc: 'images/nadir-allek.jpg',
    },
  ];

  configs.forEach(cfg => {
    const input   = document.getElementById(cfg.inputId);
    const preview = document.getElementById(cfg.previewId);
    const resetBtn = document.getElementById(cfg.resetId);
    if (!input || !preview) return;

    // Charger photo existante depuis localStorage
    const stored = localStorage.getItem(cfg.storageKey);
    if (stored) preview.src = stored;

    // Upload
    input.addEventListener('change', async () => {
      const file = input.files[0];
      if (!file) return;
      if (file.size > 8 * 1024 * 1024) {
        showToast('Photo trop lourde (max 8 Mo)');
        input.value = '';
        return;
      }
      try {
        const dataUri   = await compressImage(file, 900, 0.82);
        const serverUrl = await uploadImageToServer(cfg.storageKey, dataUri);
        if (serverUrl) {
          // Image sur serveur : stocker uniquement le chemin (quelques octets)
          localStorage.setItem(cfg.storageKey, serverUrl);
          preview.src = serverUrl;
          markModified();
          // Sauvegarder dans cms-data.json pour le site public
          try { await saveToCmsJson(); } catch (_) {}
          showToast('✓ Photo enregistrée sur le serveur !');
        } else {
          showToast('⚠️ Impossible d\'uploader sur le serveur. Vérifiez votre connexion.');
        }
      } catch (err) {
        showToast('Erreur lors du traitement de l\'image');
      }
      input.value = '';
    });

    // Réinitialiser
    resetBtn?.addEventListener('click', () => {
      localStorage.removeItem(cfg.storageKey);
      preview.src = cfg.defaultSrc;
      markModified();
      showToast('Photo réinitialisée');
    });
  });
}

/* ── IMPORT JSON ── */
function initImport() {
  const input = document.getElementById('importFileInput');
  if (!input) return;
  input.addEventListener('change', () => {
    const file = input.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = e => {
      try {
        const raw = JSON.parse(e.target.result);
        const clean = sanitizeData(raw);
        data = { ...DEFAULTS, ...clean };
        if (clean['_projects']) data['_projects'] = clean['_projects'];
        if (clean['_temoignages']) data['_temoignages'] = clean['_temoignages'];
        if (clean['_faq']) data['_faq'] = clean['_faq'];
        // Sauvegarder immédiatement en localStorage
        try {
          localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
        } catch (saveErr) {
          console.warn('[Import] localStorage plein:', saveErr);
        }
        fillAllFields();
        updateStorageBar();
        markModified();
        updateStatus('modified');
        // Sauvegarder sur le serveur pour que le site public puisse afficher les données
        saveToCmsJson().then(() => {
          showToast('JSON importé et sauvegardé sur le serveur !');
        }).catch(() => {
          showToast('JSON importé (sauvegarde serveur en attente).');
        });
      } catch (err) {
        showToast('Erreur : fichier JSON invalide');
      }
      input.value = '';
    };
    reader.readAsText(file);
  });
}

/* ── EXPORT JSON ── */
function initExport() {
  const exportBtn = document.getElementById('exportBtn');
  exportBtn?.addEventListener('click', e => {
    e.preventDefault();
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = 'nero_blanka_cms.json';
    a.click(); URL.revokeObjectURL(url);
    showToast('Export JSON téléchargé !');
  });
}

/* ── EXPORT IMAGES PROJETS (ZIP pur JS) ── */

/**
 * Table CRC-32 pré-calculée (PKZIP spec)
 */
const _CRC32_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let j = 0; j < 8; j++) c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1);
    t[i] = c;
  }
  return t;
})();

function _crc32(data) {
  let crc = 0xFFFFFFFF;
  for (let i = 0; i < data.length; i++) {
    crc = _CRC32_TABLE[(crc ^ data[i]) & 0xFF] ^ (crc >>> 8);
  }
  return (crc ^ 0xFFFFFFFF) >>> 0;
}

/**
 * Encode une chaîne UTF-8 en Uint8Array
 */
function _encStr(str) {
  return new TextEncoder().encode(str);
}

/**
 * Écrit un entier little-endian dans un DataView
 */
function _writeLE(view, offset, value, byteSize) {
  for (let i = 0; i < byteSize; i++) {
    view.setUint8(offset + i, (value >>> (8 * i)) & 0xFF);
  }
}

/**
 * Crée un fichier ZIP (méthode STORED — pas de compression) à partir d'un
 * tableau de { name: string, data: Uint8Array }.
 * Retourne un Uint8Array du fichier ZIP complet.
 */
function _createZip(files) {
  // Date/heure DOS courante (pour les en-têtes ZIP)
  const now = new Date();
  const dosDate = ((now.getFullYear() - 1980) << 9) | ((now.getMonth() + 1) << 5) | now.getDate();
  const dosTime = (now.getHours() << 11) | (now.getMinutes() << 5) | Math.floor(now.getSeconds() / 2);

  const localHeaders = [];   // Uint8Array de chaque local file header + data
  const centralDirs  = [];   // Uint8Array de chaque central directory entry
  let   offset       = 0;

  for (const file of files) {
    const nameBytes = _encStr(file.name);
    const fileData  = file.data;
    const crc       = _crc32(fileData);
    const size      = fileData.length;

    // ── Local file header (30 octets + nom) ──
    const lhSize = 30 + nameBytes.length;
    const lhBuf  = new ArrayBuffer(lhSize);
    const lhView = new DataView(lhBuf);
    _writeLE(lhView, 0,  0x04034b50, 4); // signature
    _writeLE(lhView, 4,  20,         2); // version nécessaire
    _writeLE(lhView, 6,  0,          2); // flag général
    _writeLE(lhView, 8,  0,          2); // méthode (0 = STORED)
    _writeLE(lhView, 10, dosTime,    2);
    _writeLE(lhView, 12, dosDate,    2);
    _writeLE(lhView, 14, crc,        4);
    _writeLE(lhView, 18, size,       4); // taille compressée
    _writeLE(lhView, 22, size,       4); // taille originale
    _writeLE(lhView, 26, nameBytes.length, 2);
    _writeLE(lhView, 28, 0,          2); // extra field length
    new Uint8Array(lhBuf, 30).set(nameBytes);

    localHeaders.push(new Uint8Array(lhBuf));

    // ── Central directory entry (46 octets + nom) ──
    const cdSize = 46 + nameBytes.length;
    const cdBuf  = new ArrayBuffer(cdSize);
    const cdView = new DataView(cdBuf);
    _writeLE(cdView, 0,  0x02014b50, 4); // signature
    _writeLE(cdView, 4,  20,         2); // version made by
    _writeLE(cdView, 6,  20,         2); // version needed
    _writeLE(cdView, 8,  0,          2); // flag
    _writeLE(cdView, 10, 0,          2); // méthode STORED
    _writeLE(cdView, 12, dosTime,    2);
    _writeLE(cdView, 14, dosDate,    2);
    _writeLE(cdView, 18, crc,        4);
    _writeLE(cdView, 22, size,       4);
    _writeLE(cdView, 26, size,       4);
    _writeLE(cdView, 28, nameBytes.length, 2);
    _writeLE(cdView, 30, 0,          2); // extra
    _writeLE(cdView, 32, 0,          2); // comment
    _writeLE(cdView, 34, 0,          2); // disk start
    _writeLE(cdView, 36, 0,          2); // int attributes
    _writeLE(cdView, 38, 0,          4); // ext attributes
    _writeLE(cdView, 42, offset,     4); // relative offset of local header
    new Uint8Array(cdBuf, 46).set(nameBytes);

    centralDirs.push(new Uint8Array(cdBuf));
    offset += lhSize + size;
  }

  // ── End of central directory record ──
  const cdOffset    = offset;
  const cdTotalSize = centralDirs.reduce((s, cd) => s + cd.length, 0);
  const eocdBuf  = new ArrayBuffer(22);
  const eocdView = new DataView(eocdBuf);
  _writeLE(eocdView, 0,  0x06054b50,        4); // signature
  _writeLE(eocdView, 4,  0,                 2); // disk number
  _writeLE(eocdView, 6,  0,                 2); // disk with CD
  _writeLE(eocdView, 8,  files.length,      2); // entries on disk
  _writeLE(eocdView, 10, files.length,      2); // total entries
  _writeLE(eocdView, 12, cdTotalSize,       4); // size of CD
  _writeLE(eocdView, 16, cdOffset,          4); // offset of CD
  _writeLE(eocdView, 20, 0,                 2); // comment length

  // ── Assemblage final ──
  const parts = [];
  for (let i = 0; i < files.length; i++) {
    parts.push(localHeaders[i]);
    parts.push(files[i].data);
  }
  centralDirs.forEach(cd => parts.push(cd));
  parts.push(new Uint8Array(eocdBuf));

  const totalLen = parts.reduce((s, p) => s + p.length, 0);
  const result   = new Uint8Array(totalLen);
  let pos = 0;
  for (const p of parts) { result.set(p, pos); pos += p.length; }
  return result;
}

/**
 * Convertit un Data URL (base64) en Uint8Array
 */
function _dataUrlToBytes(dataUrl) {
  const base64 = dataUrl.split(',')[1];
  const binary  = atob(base64);
  const bytes   = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

/**
 * Déduit une extension de fichier à partir d'un Data URL MIME type
 */
function _extFromDataUrl(dataUrl) {
  const m = dataUrl.match(/^data:image\/([a-zA-Z0-9+]+);/);
  if (!m) return '.jpg';
  const mime = m[1].toLowerCase();
  if (mime === 'jpeg') return '.jpg';
  if (mime === 'png')  return '.png';
  if (mime === 'webp') return '.webp';
  if (mime === 'gif')  return '.gif';
  return '.' + mime;
}

/**
 * Nom de fichier lisible à partir d'une clé localStorage photo
 * ex: "nb_cms_photo_project_p3_mock2" → "p3_mock2.jpg"
 * Supporte les Data URLs et les chemins serveur (uploads/...)
 */
function _photoKeyToFilename(key, val) {
  const suffix = key.replace(/^nb_cms_photo_project_/, '') || key;
  if (val && val.startsWith('data:image/')) {
    return suffix + _extFromDataUrl(val);
  }
  // Chemin serveur : extraire l'extension du nom de fichier
  if (val && val.startsWith('uploads/')) {
    const parts = val.split('/');
    const fname = parts[parts.length - 1] || '';
    const dotIdx = fname.lastIndexOf('.');
    if (dotIdx > 0) return suffix + fname.slice(dotIdx);
  }
  return suffix + '.jpg';
}

function initExportImages() {
  const btn = document.getElementById('exportImagesBtn');
  if (!btn) return;

  btn.addEventListener('click', async e => {
    e.preventDefault();

    // 1. Scanner localStorage pour toutes les clés photo projet
    const photoPrefix = 'nb_cms_photo_project_';
    const base64Files = [];  // images en data:image/
    const serverFiles = [];  // images en uploads/ (à fetch)

    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (!key || !key.startsWith(photoPrefix) || key.endsWith('_mock_count')) continue;

      const val = localStorage.getItem(key);
      if (!val) continue;

      if (val.startsWith('data:image/')) {
        const filename = _photoKeyToFilename(key, val);
        try {
          const bytes = _dataUrlToBytes(val);
          base64Files.push({ name: filename, data: bytes });
        } catch (_) { /* image corrompue — on skip */ }
      } else if (val.startsWith('uploads/')) {
        const filename = _photoKeyToFilename(key, val);
        serverFiles.push({ key, name: filename, url: val });
      }
    }

    const totalFound = base64Files.length + serverFiles.length;
    if (totalFound === 0) {
      showToast('Aucune image projet trouvée dans le stockage local.');
      return;
    }

    // Feedback visuel pendant la création du ZIP
    const origLabel = btn.querySelector('.sb-item-label');
    const origText  = origLabel ? origLabel.textContent : '';
    if (origLabel) origLabel.textContent = 'Création ZIP…';
    btn.style.opacity = '0.6';
    btn.style.pointerEvents = 'none';

    // Laisser le navigateur re-rendre avant le traitement lourd
    await new Promise(r => setTimeout(r, 30));

    try {
      // 2. Fetch les images serveur en batch
      const serverBytes = [];
      if (serverFiles.length > 0) {
        if (origLabel) origLabel.textContent = `Téléchargement ${serverFiles.length} image(s)…`;
        const BATCH = 5;
        for (let i = 0; i < serverFiles.length; i += BATCH) {
          const batch = serverFiles.slice(i, i + BATCH);
          const results = await Promise.allSettled(
            batch.map(async (sf) => {
              const res = await fetch(sf.url);
              if (!res.ok) throw new Error(res.status);
              const blob = await res.blob();
              const ab = await blob.arrayBuffer();
              return { name: sf.name, data: new Uint8Array(ab) };
            })
          );
          for (const r of results) {
            if (r.status === 'fulfilled') serverBytes.push(r.value);
          }
          if (i + BATCH < serverFiles.length) {
            if (origLabel) origLabel.textContent = `Téléchargement ${Math.min(i + BATCH, serverFiles.length)}/${serverFiles.length}…`;
            await new Promise(r => setTimeout(r, 200));
          }
        }
      }

      // 3. Fusionner base64 + serveur
      const allFiles = [...base64Files, ...serverBytes];
      allFiles.sort((a, b) => a.name.localeCompare(b.name));

      if (allFiles.length === 0) {
        showToast('Impossible de récupérer les images serveur.');
        return;
      }

      if (origLabel) origLabel.textContent = 'Création ZIP…';
      await new Promise(r => setTimeout(r, 20));

      const zipBytes = _createZip(allFiles);
      const blob = new Blob([zipBytes], { type: 'application/zip' });
      const url  = URL.createObjectURL(blob);
      const a    = document.createElement('a');
      const today = new Date().toISOString().slice(0, 10).replace(/-/g, '');
      a.href     = url;
      a.download = `images-projets-${today}.zip`;
      a.click();
      URL.revokeObjectURL(url);
      showToast(`${allFiles.length} image${allFiles.length > 1 ? 's' : ''} téléchargée${allFiles.length > 1 ? 's' : ''} en ZIP !`);
    } catch (err) {
      showToast('Erreur lors de la création du ZIP.');
      console.error('[ExportImages]', err);
    } finally {
      if (origLabel) origLabel.textContent = origText;
      btn.style.opacity = '';
      btn.style.pointerEvents = '';
    }
  });
}

/* ── IMPORT IMAGES PROJETS (lire un ZIP) ── */

/**
 * Lit un fichier ZIP (ArrayBuffer) et retourne un tableau de
 * { name: string, data: Uint8Array }.
 * Supporte STORED (0) et DEFLATE (8). Ignore les métadonnées macOS.
 */
async function _readZip(arrayBuffer) {
  const view  = new DataView(arrayBuffer);
  const bytes = new Uint8Array(arrayBuffer);
  const len   = bytes.length;

  // ── Trouver l'EOCD ──
  let eocdOffset = -1;
  const maxSearch = Math.min(len, 65557 + 22);
  for (let i = len - 22; i >= len - maxSearch && i >= 0; i--) {
    if (view.getUint32(i, true) === 0x06054b50) { eocdOffset = i; break; }
  }
  if (eocdOffset === -1) throw new Error('EOCD introuvable — fichier invalide ou pas un ZIP');

  const cdCount  = view.getUint16(eocdOffset + 8,  true);
  const cdOffset = view.getUint32(eocdOffset + 16, true);

  const files = [];
  let pos = cdOffset;

  for (let i = 0; i < cdCount; i++) {
    if (pos + 46 > len) break;
    if (view.getUint32(pos, true) !== 0x02014b50) break;

    const method      = view.getUint16(pos + 10, true);
    const compSize    = view.getUint32(pos + 20, true);
    const nameLen     = view.getUint16(pos + 28, true);
    const extraLen    = view.getUint16(pos + 30, true);
    const commentLen  = view.getUint16(pos + 32, true);
    const localOffset = view.getUint32(pos + 42, true);

    const name = new TextDecoder().decode(bytes.slice(pos + 46, pos + 46 + nameLen));
    pos += 46 + nameLen + extraLen + commentLen;

    // Ignorer dossiers, métadonnées macOS (__MACOSX, ._xxx), fichiers non-image
    if (!name || name.endsWith('/')) continue;
    if (name.includes('__MACOSX/') || name.split('/').pop().startsWith('._')) continue;
    if (!/\.(jpe?g|png|webp|gif)$/i.test(name)) continue;

    // Lire les données depuis le local file header
    if (localOffset + 30 > len) continue;
    const lhNameLen  = view.getUint16(localOffset + 26, true);
    const lhExtraLen = view.getUint16(localOffset + 28, true);
    const dataStart  = localOffset + 30 + lhNameLen + lhExtraLen;
    const compData   = bytes.slice(dataStart, dataStart + compSize);

    let fileData;
    if (method === 0) {
      fileData = compData;
    } else if (method === 8) {
      // DEFLATE — DecompressionStream avec fallback graceful
      try {
        if (typeof DecompressionStream === 'undefined') continue;
        const ds     = new DecompressionStream('deflate-raw');
        const writer = ds.writable.getWriter();
        const reader = ds.readable.getReader();
        writer.write(compData).catch(() => {});
        writer.close();
        const chunks = [];
        let total = 0;
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          chunks.push(value);
          total += value.length;
        }
        fileData = new Uint8Array(total);
        let off = 0;
        for (const c of chunks) { fileData.set(c, off); off += c.length; }
      } catch (_) {
        continue; // décompression échouée → ignorer cette image
      }
    } else {
      continue; // méthode non supportée
    }

    if (fileData && fileData.length > 0) {
      files.push({ name, data: fileData });
    }
  }
  return files;
}

/**
 * Convertit un Uint8Array en data URL via FileReader (non-bloquant).
 * Évite le freeze UI causé par btoa() synchrone sur de grosses images.
 */
function _bytesToDataUrl(bytes, mime) {
  return new Promise((resolve, reject) => {
    const blob   = new Blob([bytes], { type: mime });
    const reader = new FileReader();
    reader.onload  = () => resolve(reader.result);
    reader.onerror = () => reject(new Error('Lecture image échouée'));
    reader.readAsDataURL(blob);
  });
}

/** Retourne le MIME type depuis l'extension d'un nom de fichier */
function _mimeFromFilename(filename) {
  const ext = (filename.split('.').pop() || 'jpg').toLowerCase();
  const map = { jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp', gif: 'image/gif' };
  return map[ext] || 'image/jpeg';
}

/**
 * Déduit la clé localStorage depuis le nom de fichier du ZIP
 * "p1_hero.jpg"    → "nb_cms_photo_project_p1_hero"
 * "path/p2_mock1.png" → "nb_cms_photo_project_p2_mock1"
 */
function _filenameToStorageKey(filename) {
  const base = filename.split('/').pop().replace(/\.[^.]+$/, '');
  // Mapping : le hero n'a PAS de suffixe, le showcase garde _showcase, les mocks gardent _mockN
  // "p1_hero.jpg"    → "nb_cms_photo_project_p1"
  // "p1_showcase.jpg" → "nb_cms_photo_project_p1_showcase"
  // "p1_mock1.jpg"    → "nb_cms_photo_project_p1_mock1"
  const cleaned = base.replace(/_hero$/i, '');
  return 'nb_cms_photo_project_' + cleaned;
}

/**
 * Recompresse des bytes image via canvas avant stockage localStorage.
 * Utilise exactement les mêmes paramètres que l'upload manuel :
 * max 1200px, qualité JPEG 0.85 — via la fonction compressImage() existante.
 * Retourne une data URL JPEG, ou null si l'image est invalide.
 */
function _compressImageBytesForStorage(bytes, mime) {
  // Convertir les bytes en File pour réutiliser compressImage() sans duplication
  const blob = new Blob([bytes], { type: mime });
  const file = new File([blob], 'import.jpg', { type: mime });
  return compressImage(file, 1200, 0.85).catch(() => null);
}

function initImportImages() {
  const input = document.getElementById('importImagesInput');
  const label = document.getElementById('importImagesBtn');
  if (!input) return;

  input.addEventListener('change', async () => {
    const file = input.files && input.files[0];
    if (!file) return;
    input.value = '';

    const origLabel = label ? label.querySelector('.sb-item-label') : null;
    const origText  = origLabel ? origLabel.textContent : '';

    const setStatus = (txt) => { if (origLabel) origLabel.textContent = txt; };
    const setLoading = (on) => {
      if (label) { label.style.opacity = on ? '0.6' : ''; label.style.pointerEvents = on ? 'none' : ''; }
    };

    setStatus('Lecture ZIP…');
    setLoading(true);

    try {
      const buffer  = await file.arrayBuffer();
      const entries = await _readZip(buffer);

      if (entries.length === 0) {
        showToast('Aucune image reconnue dans ce ZIP.');
        return;
      }

      let imported = 0;
      let failed   = 0;
      let quotaHit = false;
      const mockMaxPerProject = {}; // { projId: maxMockNum }

      for (let idx = 0; idx < entries.length; idx++) {
        const entry = entries[idx];
        setStatus(`Import ${idx + 1}/${entries.length}…`);

        // Laisser respirer le thread entre chaque image
        await new Promise(r => setTimeout(r, 0));

        const key  = _filenameToStorageKey(entry.name);
        const mime = _mimeFromFilename(entry.name);

        try {
          // Recompresser via canvas (max 1400px, 0.82 JPEG)
          const dataUrl = await _compressImageBytesForStorage(entry.data, mime);
          if (!dataUrl) { failed++; continue; }

          // Upload serveur avec fallback localStorage en dev local
          const serverUrl = await uploadImageToServer(key, dataUrl);
          const storageValue = serverUrl || dataUrl;

          try {
            localStorage.setItem(key, storageValue);
          } catch (_) {
            // Quota localStorage dépassé (images trop grosses en base64)
            quotaHit = true;
            failed++;
            continue;
          }
          imported++;

          // Détecter les mocks pour restaurer _mock_count
          const base = entry.name.split('/').pop().replace(/\.[^.]+$/, '');
          const m = base.match(/^(p\d+)_mock(\d+)$/);
          if (m) {
            const projId = m[1];
            const num    = parseInt(m[2], 10);
            if (!mockMaxPerProject[projId] || num > mockMaxPerProject[projId]) {
              mockMaxPerProject[projId] = num;
            }
          }
        } catch (entryErr) {
          console.warn('[ImportImages] échec entrée', entry.name, entryErr);
          failed++;
        }
      }

      // Restaurer les _mock_count pour que les grilles s'affichent correctement
      for (const [projId, maxNum] of Object.entries(mockMaxPerProject)) {
        const countKey = 'nb_cms_photo_project_' + projId + '_mock_count';
        const existing = parseInt(localStorage.getItem(countKey) || '0', 10);
        if (maxNum > existing) localStorage.setItem(countKey, String(maxNum));
      }

      // Rafraîchir les zones photo déjà ouvertes dans le DOM
      document.querySelectorAll('.pez-wrap[data-storage-key]').forEach(wrap => {
        const k = wrap.dataset.storageKey;
        const v = localStorage.getItem(k);
        if (v && v.startsWith('data:image/')) {
          const img = wrap.querySelector('.pez-img');
          if (img) img.src = v;
          wrap.classList.add('pez-has-image');
        }
      });

      const modeLabel = imported > 0 ? 'sur le serveur' : 'en local';
      if (quotaHit) {
        showToast(`⚠️ Stockage local plein — ${imported} image${imported > 1 ? 's' : ''} importée${imported > 1 ? 's' : ''}, ${failed} ignorée${failed > 1 ? 's' : ''}. Connecte-toi au serveur pour stocker les images.`);
      } else if (failed > 0) {
        showToast(`${imported} image${imported > 1 ? 's' : ''} importée${imported > 1 ? 's' : ''} ${modeLabel}, ${failed} échouée${failed > 1 ? 's' : ''}.`);
      } else {
        showToast(`✓ ${imported} image${imported > 1 ? 's' : ''} importée${imported > 1 ? 's' : ''} ${modeLabel}.`);
      }

      // Sauvegarder les URLs serveur dans cms-data.json pour le site public
      if (imported > 0) {
        try { await saveToCmsJson(); } catch (_) {}
      }

    } catch (err) {
      console.error('[ImportImages]', err);
      showToast('Erreur ZIP : ' + (err.message || 'fichier invalide ou corrompu'));
    } finally {
      setStatus(origText);
      setLoading(false);
    }
  });
}

/* ══════════════════════════════════════════════════════
   SYNC IMAGES → CMS-DATA.JSON
   Parcourt localStorage, upload les images base64 vers
   le serveur, puis sauvegarde TOUTES les URLs dans
   cms-data.json pour que le site public les affiche.
   ══════════════════════════════════════════════════════ */
async function syncImagesToServer() {
  if (_serverAvailable === false) {
    console.warn('[SyncImages] Serveur indisponible, sync annulée.');
    return;
  }

  const PHOTO_PREFIX = 'nb_cms_photo_project_';
  const toUpload = [];   // clés base64 à uploader
  const serverUrls = {}; // clés déjà serveur → juste sauvegarder

  // 1. Collecter les images depuis localStorage
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i);
    if (!key) continue;
    if (key.endsWith('_mock_count')) continue;
    if (!(key.startsWith(PHOTO_PREFIX) || key === 'nb_cms_photo_hero' || key === 'nb_cms_photo_about')) continue;
    const val = localStorage.getItem(key);
    if (!val) continue;
    if (val.startsWith('data:image/')) {
      toUpload.push(key);
    } else if (val.startsWith('uploads/')) {
      serverUrls[key] = val;
    }
  }

  // 2. Lire cms-data.json actuel
  let cmsData = {};
  try {
    const cmsRes = await fetch('cms-data.json?v=' + Date.now(), { cache: 'no-store' });
    if (cmsRes.ok) cmsData = await cmsRes.json();
  } catch (_) {}

  let cmsUpdated = false;

  // 3. Sauvegarder les URLs serveur déjà connues
  for (const [k, v] of Object.entries(serverUrls)) {
    if (cmsData[k] !== v) { cmsData[k] = v; cmsUpdated = true; }
  }

  if (toUpload.length === 0) {
    if (cmsUpdated) await saveToCmsJson();
    console.log(`[SyncImages] Rien à upload (${Object.keys(serverUrls).length} déjà serveur).`);
    return;
  }

  console.log(`[SyncImages] ${toUpload.length} image(s) base64 à uploader...`);

  // 4. Upload par batch de 3 avec delay entre chaque
  const BATCH_SIZE = 3;
  const DELAY_MS = 1500; // 1.5s entre chaque batch
  let uploaded = 0, failed = 0;

  for (let i = 0; i < toUpload.length; i += BATCH_SIZE) {
    const batch = toUpload.slice(i, i + BATCH_SIZE);
    const results = await Promise.allSettled(
      batch.map(async (key) => {
        const val = localStorage.getItem(key);
        if (!val) return null;
        const url = await uploadImageToServer(key, val);
        return { key, url };
      })
    );
    for (const r of results) {
      if (r.status === 'fulfilled' && r.value?.url) {
        localStorage.setItem(r.value.key, r.value.url);
        cmsData[r.value.key] = r.value.url;
        uploaded++;
      } else {
        failed++;
      }
    }
    cmsUpdated = true;
    // Delay entre les batches (sauf dernier)
    if (i + BATCH_SIZE < toUpload.length) {
      await new Promise(r => setTimeout(r, DELAY_MS));
    }
  }

  // 5. Sauvegarder
  if (cmsUpdated) {
    try {
      await saveToCmsJson();
      console.log(`[SyncImages] Terminé: ${uploaded} uploadées, ${failed} échouées, ${Object.keys(serverUrls).length} déjà serveur.`);
    } catch (e) {
      console.warn('[SyncImages] Erreur sauvegarde:', e.message);
    }
  }
}

/* ── PROJETS ── */

/* Échappement HTML — protection XSS pour tout contenu dynamique en innerHTML */
function escHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#x27;');
}

/* QC-02 : toujours retourner une copie, jamais la référence directe à DEFAULTS */
function getProjects() {
  const arr = data['_projects'] || DEFAULTS['_projects'];
  // Merge each saved project with its default to fill any missing new fields
  const defById = {};
  DEFAULTS['_projects'].forEach(d => { defById[d.id] = d; });
  return arr.map(p => ({ ...(defById[p.id] || {}), ...p }));
}

function renderProjects() {
  const list = document.getElementById('projectsList');
  if (!list) return;
  const projects = getProjects();
  list.innerHTML = '';
  projects.forEach((proj, idx) => {
    list.appendChild(createProjectCard(proj, idx));
  });
  // Mise à jour compteur
  const counter = document.getElementById('projectsCount');
  if (counter) counter.textContent = projects.length;
}

/* ══════════════════════════════════════════════
   TÉMOIGNAGES — CRUD
══════════════════════════════════════════════ */
function getTemoignages() {
  const arr = data['_temoignages'];
  if (Array.isArray(arr) && arr.length) return arr;
  return DEFAULTS['_temoignages'].map(t => ({ ...t }));
}

function saveTemoignages(arr) {
  data['_temoignages'] = arr;
  markModified();
}

function renderTemoignages() {
  const list = document.getElementById('temoignagesList');
  if (!list) return;
  const tems = getTemoignages();
  list.innerHTML = '';
  tems.forEach((t, idx) => list.appendChild(createTemoignageCard(t, idx)));
  const total = document.getElementById('temoignagesCount');
  const active = document.getElementById('temoignagesActiveCount');
  if (total) total.textContent = tems.length;
  if (active) active.textContent = tems.filter(t => t.active).length;
}

function createTemoignageCard(t, idx) {
  const card = document.createElement('div');
  card.className = 'project-edit-card' + (t.active ? '' : ' pec-inactive');
  card.dataset.id = t.id;

  /* ── En-tête ── */
  const head = document.createElement('div');
  head.className = 'pec-head';

  const headLeft = document.createElement('div');
  headLeft.className = 'pec-head-left';

  const numEl = document.createElement('div');
  numEl.className = 'pec-num';
  numEl.textContent = String(idx + 1).padStart(2, '0');

  const titleEl = document.createElement('div');
  titleEl.className = 'pec-title';
  titleEl.textContent = t.name || 'Nouveau témoignage';

  const statusBadge = document.createElement('span');
  statusBadge.className = 'pec-status-badge' + (t.active ? ' pec-status-active' : ' pec-status-inactive');
  statusBadge.textContent = t.active ? 'Actif' : 'Inactif';

  headLeft.appendChild(numEl);
  headLeft.appendChild(titleEl);
  headLeft.appendChild(statusBadge);

  const headRight = document.createElement('div');
  headRight.className = 'pec-head-right';

  /* Toggle actif/inactif */
  const toggleBtn = document.createElement('button');
  toggleBtn.type = 'button';
  toggleBtn.className = 'btn-toggle-active';
  toggleBtn.title = t.active ? 'Désactiver' : 'Activer';
  toggleBtn.innerHTML = t.active
    ? `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M17.94 17.94A10.07 10.07 0 0112 20c-7 0-11-8-11-8a18.45 18.45 0 015.06-5.94"/><path d="M9.9 4.24A9.12 9.12 0 0112 4c7 0 11 8 11 8a18.5 18.5 0 01-2.16 3.19"/><line x1="1" y1="1" x2="23" y2="23"/></svg>`
    : `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>`;
  toggleBtn.addEventListener('click', () => {
    const arr = getTemoignages();
    const item = arr.find(x => x.id === t.id);
    if (item) { item.active = !item.active; saveTemoignages(arr); renderTemoignages(); }
  });

  /* Supprimer */
  const delBtn = document.createElement('button');
  delBtn.type = 'button';
  delBtn.className = 'pec-del';
  delBtn.title = 'Supprimer';
  delBtn.innerHTML = `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6"/><path d="M10 11v6M14 11v6"/><path d="M9 6V4h6v2"/></svg>`;
  delBtn.addEventListener('click', () => {
    const arr = getTemoignages().filter(x => x.id !== t.id);
    saveTemoignages(arr);
    renderTemoignages();
    showToast('Témoignage supprimé');
  });

  headRight.appendChild(toggleBtn);
  headRight.appendChild(delBtn);
  head.appendChild(headLeft);
  head.appendChild(headRight);
  card.appendChild(head);

  /* ── Corps ── */
  const body = document.createElement('div');
  body.className = 'pec-body open';

  // Clic sur l'en-tête pour replier/déplier
  head.style.cursor = 'pointer';
  head.addEventListener('click', e => {
    if (e.target.closest('button')) return;
    body.classList.toggle('open');
  });

  function makeField(labelText, fieldKey, placeholder, isTextarea) {
    const wrap = document.createElement('div');
    wrap.className = 'field-wrap' + (isTextarea ? ' full' : '');
    const lbl = document.createElement('label');
    lbl.className = 'field-label';
    lbl.textContent = labelText;
    const input = isTextarea
      ? document.createElement('textarea')
      : document.createElement('input');
    input.className = 'field-input' + (isTextarea ? ' field-textarea' : '');
    input.placeholder = placeholder;
    input.value = t[fieldKey] || '';
    if (!isTextarea) input.type = 'text';
    input.addEventListener('input', () => {
      const arr = getTemoignages();
      const item = arr.find(x => x.id === t.id);
      if (item) { item[fieldKey] = input.value; saveTemoignages(arr); }
      if (fieldKey === 'name') {
        titleEl.textContent = input.value || 'Nouveau témoignage';
      }
    });
    wrap.appendChild(lbl);
    wrap.appendChild(input);
    return wrap;
  }

  const row1 = document.createElement('div');
  row1.className = 'field-row';
  row1.appendChild(makeField('Nom du client', 'name', 'Prénom Nom'));
  row1.appendChild(makeField('Initiales', 'initials', 'AB'));
  body.appendChild(row1);

  const row2 = document.createElement('div');
  row2.className = 'field-row';
  row2.appendChild(makeField('Rôle / Entreprise', 'role', 'CEO · Startup Alger'));
  body.appendChild(row2);

  body.appendChild(makeField('Témoignage', 'text', 'Ce que le client a dit...', true));

  card.appendChild(body);
  return card;
}

/* ══════════════════════════════════════════════
   FAQ — CRUD
══════════════════════════════════════════════ */
function getFaq() {
  const arr = data['_faq'];
  if (Array.isArray(arr) && arr.length) return arr;
  return DEFAULTS['_faq'].map(q => ({ ...q }));
}

function saveFaq(arr) {
  data['_faq'] = arr;
  markModified();
}

function renderFaq() {
  const list = document.getElementById('faqList');
  if (!list) return;
  const faqs = getFaq();
  list.innerHTML = '';
  faqs.forEach((q, idx) => list.appendChild(createFaqCard(q, idx)));
}

function createFaqCard(q, idx) {
  const card = document.createElement('div');
  card.className = 'project-edit-card' + (q.active ? '' : ' pec-inactive');
  card.dataset.id = q.id;

  const head = document.createElement('div');
  head.className = 'pec-head';
  const headLeft = document.createElement('div');
  headLeft.className = 'pec-head-left';
  const numEl = document.createElement('div');
  numEl.className = 'pec-num';
  numEl.textContent = String(idx + 1).padStart(2, '0');
  const titleEl = document.createElement('div');
  titleEl.className = 'pec-title';
  titleEl.textContent = q.q || 'Nouvelle question';
  const statusBadge = document.createElement('span');
  statusBadge.className = 'pec-status-badge' + (q.active ? ' pec-status-active' : ' pec-status-inactive');
  statusBadge.textContent = q.active ? 'Actif' : 'Inactif';
  headLeft.appendChild(numEl);
  headLeft.appendChild(titleEl);
  headLeft.appendChild(statusBadge);
  const headRight = document.createElement('div');
  headRight.className = 'pec-head-right';
  const toggleBtn = document.createElement('button');
  toggleBtn.type = 'button';
  toggleBtn.className = 'btn-toggle-active';
  toggleBtn.title = q.active ? 'Désactiver' : 'Activer';
  toggleBtn.setAttribute('aria-label', q.active ? 'Désactiver cette question' : 'Activer cette question');
  toggleBtn.innerHTML = q.active
    ? `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>`
    : `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M17.94 17.94A10.07 10.07 0 0112 20c-7 0-11-8-11-8a18.45 18.45 0 015.06-5.94"/><path d="M9.9 4.24A9.12 9.12 0 0112 4c7 0 11 8 11 8a18.5 18.5 0 01-2.16 3.19"/><line x1="1" y1="1" x2="23" y2="23"/></svg>`;
  toggleBtn.addEventListener('click', () => {
    const arr = getFaq();
    const item = arr.find(x => x.id === q.id);
    if (item) { item.active = !item.active; saveFaq(arr); renderFaq(); }
  });
  const delBtn = document.createElement('button');
  delBtn.type = 'button';
  delBtn.className = 'pec-del';
  delBtn.title = 'Supprimer';
  delBtn.setAttribute('aria-label', 'Supprimer cette question');
  delBtn.innerHTML = `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6"/><path d="M10 11v6M14 11v6"/><path d="M9 6V4h6v2"/></svg>`;
  delBtn.addEventListener('click', () => {
    const arr = getFaq().filter(x => x.id !== q.id);
    saveFaq(arr);
    renderFaq();
    showToast('Question supprimée');
  });
  headRight.appendChild(toggleBtn);
  headRight.appendChild(delBtn);
  head.appendChild(headLeft);
  head.appendChild(headRight);
  card.appendChild(head);

  const body = document.createElement('div');
  body.className = 'pec-body open';
  head.style.cursor = 'pointer';
  head.addEventListener('click', e => {
    if (e.target.closest('button')) return;
    body.classList.toggle('open');
  });

  function makeFaqField(labelText, fieldKey, placeholder, isTextarea, maxLen) {
    const wrap = document.createElement('div');
    wrap.className = 'field-wrap' + (isTextarea ? ' full' : '');
    const lbl = document.createElement('label');
    lbl.className = 'field-label';
    const fid = 'ff_' + q.id.replace(/[^a-z0-9]/gi, '_') + '_' + fieldKey;
    lbl.htmlFor = fid;
    lbl.textContent = labelText;
    const input = isTextarea ? document.createElement('textarea') : document.createElement('input');
    input.id = fid;
    input.className = 'field-input' + (isTextarea ? ' field-textarea' : '');
    input.placeholder = placeholder;
    input.value = q[fieldKey] || '';
    if (maxLen) input.maxLength = maxLen;
    if (!isTextarea) input.type = 'text';
    input.addEventListener('input', () => {
      const arr = getFaq();
      const item = arr.find(x => x.id === q.id);
      if (item) { item[fieldKey] = input.value; saveFaq(arr); }
      if (fieldKey === 'q') titleEl.textContent = input.value || 'Nouvelle question';
    });
    wrap.appendChild(lbl);
    wrap.appendChild(input);
    return wrap;
  }

  body.appendChild(makeFaqField('Question', 'q', 'Votre question ?', false, 200));
  body.appendChild(makeFaqField('Réponse', 'a', 'La réponse honnête...', true, 1000));
  card.appendChild(body);
  return card;
}

function initAddFaq() {
  const btn = document.getElementById('addFaq');
  btn?.addEventListener('click', () => {
    const arr = getFaq();
    const newId = 'q' + Date.now();
    arr.push({ id: newId, q: 'Nouvelle question ?', a: '', active: true });
    saveFaq(arr);
    renderFaq();
    const cards = document.querySelectorAll('#faqList .project-edit-card');
    cards[cards.length - 1]?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    showToast('Question ajoutée');
  });
}

const PROJ_HERO_CLASS = { logo:'pv-dark', '3d':'pv-gray', ia:'pv-dark', print:'pv-light', wide:'pv-dark', ai3d:'pv-gray' };

function makePhotoZone(storageKey, labelText, proj, aspectRatio, onDelete) {
  /* ── ID unique pour associer <label> à <input> ── */
  const uid = 'pez_' + storageKey.replace(/[^a-z0-9]/gi, '_');

  const section = document.createElement('div');
  section.className = 'pec-photo-zone';

  /* ── Label ── */
  const lbl = document.createElement('div');
  lbl.className = 'pec-photo-label';
  lbl.textContent = labelText;
  section.appendChild(lbl);

  /* ── Input fichier (caché, partagé par empty + filled) ── */
  const fileInput = document.createElement('input');
  fileInput.type = 'file';
  fileInput.id = uid;
  fileInput.accept = 'image/jpeg,image/png,image/webp';
  fileInput.style.display = 'none';
  section.appendChild(fileInput);

  const existingData = localStorage.getItem(storageKey);

  /* ── Wrap principal ── */
  const wrap = document.createElement('div');
  wrap.className = 'pez-wrap' + (existingData ? ' pez-has-image' : '');
  wrap.style.aspectRatio = aspectRatio || '16/7';
  wrap.dataset.storageKey = storageKey; // permet le refresh externe post-import

  /* ── État vide : zone visible avec bouton Importer ── */
  const emptyDiv = document.createElement('div');
  emptyDiv.className = 'pez-empty';
  emptyDiv.innerHTML = `
    <svg class="pez-upload-icon" width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
      <path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4"/>
      <polyline points="17 8 12 3 7 8"/>
      <line x1="12" y1="3" x2="12" y2="15"/>
    </svg>
    <div class="pez-empty-hint">Glisser une image ici</div>`;
  const importBtn = document.createElement('label');
  importBtn.className = 'pez-import-btn';
  importBtn.htmlFor = uid;
  importBtn.innerHTML = `<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
    <path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4"/><polyline points="17 8 12 3 7 8"/>
    <line x1="12" y1="3" x2="12" y2="15"/>
  </svg> Importer une image`;
  emptyDiv.appendChild(importBtn);
  wrap.appendChild(emptyDiv);

  /* ── État rempli : aperçu + overlay hover ── */
  const filledDiv = document.createElement('div');
  filledDiv.className = 'pez-filled';

  const imgEl = document.createElement('img');
  imgEl.className = 'pez-img';
  imgEl.alt = labelText;
  if (existingData) imgEl.src = existingData;
  filledDiv.appendChild(imgEl);

  const filledOverlay = document.createElement('div');
  filledOverlay.className = 'pez-overlay';

  const changeLabel = document.createElement('label');
  changeLabel.className = 'pez-overlay-btn';
  changeLabel.htmlFor = uid;
  changeLabel.innerHTML = `<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
    <path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4"/>
    <polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/>
  </svg> Changer`;

  const deleteBtn = document.createElement('button');
  deleteBtn.type = 'button';
  deleteBtn.className = 'pez-overlay-del';
  deleteBtn.innerHTML = `<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
    <polyline points="3 6 5 6 21 6"/>
    <path d="M19 6l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6"/>
  </svg> Supprimer`;

  filledOverlay.appendChild(changeLabel);
  filledOverlay.appendChild(deleteBtn);
  filledDiv.appendChild(filledOverlay);
  wrap.appendChild(filledDiv);
  section.appendChild(wrap);

  /* ── Indicateur de chargement ── */
  const loadingBar = document.createElement('div');
  loadingBar.className = 'pez-loading';
  wrap.appendChild(loadingBar);

  /* ── Fonctions état ── */
  function setState(src) {
    wrap.classList.toggle('pez-has-image', !!src);
    if (src) imgEl.src = src;
  }

  /* ── Traitement fichier (upload + drag&drop) ── */
  async function processFile(file) {
    if (!file || !file.type.startsWith('image/')) {
      showToast('Format non supporté (JPG, PNG, WEBP uniquement)');
      return;
    }
    if (file.size > 8 * 1024 * 1024) {
      showToast('Image trop lourde — max 8 Mo');
      return;
    }
    wrap.classList.add('pez-loading-active');
    try {
      const dataUri   = await compressImage(file, 1200, 0.85);
      const serverUrl = await uploadImageToServer(storageKey, dataUri);
      if (serverUrl) {
        localStorage.setItem(storageKey, serverUrl);
        setState(serverUrl);
        markModified();
        // Sauvegarder dans cms-data.json pour le site public
        try { await saveToCmsJson(); } catch (_) {}
        showToast('✓ Image enregistrée sur le serveur !');
      } else if (!navigator.onLine) {
        showToast('⚠️ Hors ligne — images stockées localement');
      } else {
        showToast('⚠️ Impossible d\'uploader sur le serveur. Vérifiez votre connexion.');
      }
    } catch {
      showToast('Erreur lors du traitement de l\'image');
    }
    wrap.classList.remove('pez-loading-active');
    fileInput.value = '';
  }

  /* ── Upload via input ── */
  fileInput.addEventListener('change', () => processFile(fileInput.files[0]));

  /* ── Suppression ── */
  deleteBtn.addEventListener('click', () => {
    if (typeof onDelete === 'function') {
      onDelete();
    } else {
      localStorage.removeItem(storageKey);
      setState(null);
      markModified();
      showToast('Image supprimée');
    }
  });

  /* ── Drag & Drop ── */
  wrap.addEventListener('dragover', (e) => {
    e.preventDefault();
    wrap.classList.add('pez-drag-over');
  });
  ['dragleave', 'dragend'].forEach(ev =>
    wrap.addEventListener(ev, () => wrap.classList.remove('pez-drag-over'))
  );
  wrap.addEventListener('drop', (e) => {
    e.preventDefault();
    wrap.classList.remove('pez-drag-over');
    processFile(e.dataTransfer.files[0]);
  });

  return section;
}

function buildProjectPlaceholder(proj) {
  const hc = PROJ_HERO_CLASS[proj.heroType] || 'pv-dark';
  const div = document.createElement('div');
  div.className = 'pec-photo-placeholder ' + hc;
  const span = document.createElement('span');
  span.textContent = proj.title || 'Projet';
  div.appendChild(span);
  return div;
}

function createProjectCard(proj, idx) {
  const card = document.createElement('div');
  card.className = 'project-edit-card';
  card.dataset.id = proj.id;

  /* BUG-02 : construction entièrement par DOM — zéro interpolation de données user dans innerHTML */

  // ── En-tête (structure statique, SVG safe) ──
  const header = document.createElement('div');
  header.className = 'pec-header';
  // innerHTML ici ne contient QUE du HTML statique (pas de variables utilisateur)
  header.innerHTML = `
    <div class="pec-handle">
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
        <line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/>
        <line x1="3" y1="6" x2="3.01" y2="6"/><line x1="3" y1="12" x2="3.01" y2="12"/><line x1="3" y1="18" x2="3.01" y2="18"/>
      </svg>
    </div>
    <span class="pec-preview-title"></span>
    <span class="pec-preview-cat"></span>
    <button class="pec-toggle" title="Développer">
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="6 9 12 15 18 9"/></svg>
    </button>
    <button class="pec-delete" title="Supprimer ce projet">
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6m3 0V4a1 1 0 011-1h4a1 1 0 011 1v2"/></svg>
    </button>
  `;
  // Injection sécurisée des données via textContent uniquement
  header.querySelector('.pec-preview-title').textContent = proj.title || 'Nouveau projet';
  header.querySelector('.pec-preview-cat').textContent   = proj.category || 'branding';
  card.appendChild(header);

  // ── Corps (champs construits par DOM, .value pour les inputs) ──
  const body = document.createElement('div');
  body.className = 'pec-body';

  // ── Images du projet ──
  const imagesLabel = document.createElement('div');
  imagesLabel.className = 'pec-section-title';
  imagesLabel.textContent = 'Images du projet';
  body.appendChild(imagesLabel);

  const photoInfo = document.createElement('div');
  photoInfo.className = 'pec-photo-info';
  photoInfo.textContent = 'JPG · PNG · WEBP · Max 8 Mo · Survoler pour modifier';
  body.appendChild(photoInfo);

  body.appendChild(makePhotoZone('nb_cms_photo_project_' + proj.id, 'Bandeau principal (hero)', proj, '16/7'));
  body.appendChild(makePhotoZone('nb_cms_photo_project_' + proj.id + '_showcase', 'Aperçu plein écran (section milieu)', proj, '16/7'));

  const mockCountKey = 'nb_cms_photo_project_' + proj.id + '_mock_count';
  let mockCount = Math.max(3, parseInt(localStorage.getItem(mockCountKey) || '3'));

  const mocksLabel = document.createElement('div');
  mocksLabel.className = 'pec-photo-label';
  mocksLabel.style.cssText = 'margin-top:10px;';
  mocksLabel.textContent = 'Grille livrables';
  body.appendChild(mocksLabel);

  const mocksGrid = document.createElement('div');
  mocksGrid.style.cssText = 'display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-bottom:8px;';

  function rebuildMocks() {
    mocksGrid.innerHTML = '';
    for (let i = 1; i <= mockCount; i++) {
      const key = 'nb_cms_photo_project_' + proj.id + '_mock' + i;
      mocksGrid.appendChild(makePhotoZone(key, 'Livrable ' + i, proj, '1/1', () => {
        // Collect all current photos
        const photos = [];
        for (let j = 1; j <= mockCount; j++) {
          photos.push(localStorage.getItem('nb_cms_photo_project_' + proj.id + '_mock' + j));
        }
        photos.splice(i - 1, 1); // remove slot i
        // Clear all existing mock keys
        for (let j = 1; j <= mockCount; j++) {
          localStorage.removeItem('nb_cms_photo_project_' + proj.id + '_mock' + j);
        }
        mockCount = Math.max(3, mockCount - 1);
        // Re-save shifted photos
        photos.slice(0, mockCount).forEach((p, idx) => {
          if (p) localStorage.setItem('nb_cms_photo_project_' + proj.id + '_mock' + (idx + 1), p);
        });
        localStorage.setItem(mockCountKey, mockCount);
        rebuildMocks();
        markModified();
        showToast('Livrable supprimé');
      }));
    }
  }
  rebuildMocks();
  body.appendChild(mocksGrid);

  const addMockBtn = document.createElement('button');
  addMockBtn.type = 'button';
  addMockBtn.className = 'pec-add-mock-btn';
  addMockBtn.textContent = '+ Ajouter un livrable';
  addMockBtn.addEventListener('click', () => {
    mockCount++;
    localStorage.setItem(mockCountKey, mockCount);
    rebuildMocks();
    markModified();
  });
  body.appendChild(addMockBtn);

  const formGrid = document.createElement('div');
  formGrid.className = 'form-grid';

  function makeGroup(labelText, inputEl, full) {
    const g = document.createElement('div');
    g.className = full ? 'field-group field-group-full' : 'field-group';
    const lbl = document.createElement('div');
    lbl.className = 'field-label';
    lbl.textContent = labelText; // textContent = safe
    g.appendChild(lbl);
    g.appendChild(inputEl);
    return g;
  }

  // Numéro
  const numInput = document.createElement('input');
  numInput.type = 'text'; numInput.className = 'field-input proj-field';
  numInput.dataset.field = 'num';
  numInput.value = proj.num || ''; // .value ne parse pas le HTML
  formGrid.appendChild(makeGroup('Numéro (ex: 001)', numInput, false));

  // Catégorie (options statiques, valeurs contrôlées — pas de data user)
  const catSelect = document.createElement('select');
  catSelect.className = 'field-input proj-field'; catSelect.dataset.field = 'category';
  [['branding','Branding'],['3d','3D'],['ia','IA'],['print','Print'],['3d ia','3D + IA']].forEach(([val, lbl]) => {
    const opt = document.createElement('option');
    opt.value = val; opt.textContent = lbl;
    if (proj.category === val) opt.selected = true;
    catSelect.appendChild(opt);
  });
  formGrid.appendChild(makeGroup('Catégorie', catSelect, false));

  // Titre
  const titleInput = document.createElement('input');
  titleInput.type = 'text'; titleInput.className = 'field-input proj-field';
  titleInput.dataset.field = 'title'; titleInput.value = proj.title || '';
  formGrid.appendChild(makeGroup('Titre du projet', titleInput, true));

  // Description
  const descTa = document.createElement('textarea');
  descTa.className = 'field-input field-textarea proj-field';
  descTa.dataset.field = 'desc'; descTa.rows = 3;
  descTa.value = proj.desc || '';
  formGrid.appendChild(makeGroup('Description', descTa, true));

  // Tags
  const tagsInput = document.createElement('input');
  tagsInput.type = 'text'; tagsInput.className = 'field-input proj-field';
  tagsInput.dataset.field = 'tags'; tagsInput.value = proj.tags || '';
  formGrid.appendChild(makeGroup('Livrables / Tags (séparés par des virgules)', tagsInput, true));

  // Catégorie affichée sur la page projet
  const catDisplayInput = document.createElement('input');
  catDisplayInput.type = 'text'; catDisplayInput.className = 'field-input proj-field';
  catDisplayInput.dataset.field = 'categoryDisplay'; catDisplayInput.value = proj.categoryDisplay || '';
  catDisplayInput.placeholder = 'Ex: Branding · Design System';
  formGrid.appendChild(makeGroup('Catégorie affichée (page projet)', catDisplayInput, false));

  // Date / Année
  const dateInput = document.createElement('input');
  dateInput.type = 'text'; dateInput.className = 'field-input proj-field';
  dateInput.dataset.field = 'date'; dateInput.value = proj.date || '';
  dateInput.placeholder = '2025';
  formGrid.appendChild(makeGroup('Année', dateInput, false));

  // Outils
  const toolsInput = document.createElement('input');
  toolsInput.type = 'text'; toolsInput.className = 'field-input proj-field';
  toolsInput.dataset.field = 'tools'; toolsInput.value = proj.tools || '';
  toolsInput.placeholder = 'Illustrator, Figma, Photoshop';
  formGrid.appendChild(makeGroup('Outils (séparés par des virgules)', toolsInput, true));

  // Type de visuel
  const heroTypeSelect = document.createElement('select');
  heroTypeSelect.className = 'field-input proj-field'; heroTypeSelect.dataset.field = 'heroType';
  [['logo','Logo NB (fond noir)'],['3d','Cube 3D (fond gris)'],['ia','Grille IA (fond noir)'],['print','Carte de visite (fond blanc)'],['wide','Tableau de marque (fond noir)'],['ai3d','AI+3D (fond gris)']].forEach(([val, lbl]) => {
    const opt = document.createElement('option');
    opt.value = val; opt.textContent = lbl;
    if (proj.heroType === val) opt.selected = true;
    heroTypeSelect.appendChild(opt);
  });
  formGrid.appendChild(makeGroup('Type de visuel', heroTypeSelect, true));

  // Challenge
  const challengeTa = document.createElement('textarea');
  challengeTa.className = 'field-input field-textarea proj-field';
  challengeTa.dataset.field = 'challenge'; challengeTa.rows = 2;
  challengeTa.value = proj.challenge || '';
  challengeTa.placeholder = 'Le défi créatif à relever…';
  formGrid.appendChild(makeGroup('Le Challenge', challengeTa, true));

  // Solution
  const solutionTa = document.createElement('textarea');
  solutionTa.className = 'field-input field-textarea proj-field';
  solutionTa.dataset.field = 'solution'; solutionTa.rows = 2;
  solutionTa.value = proj.solution || '';
  solutionTa.placeholder = 'L\'approche et la solution apportée…';
  formGrid.appendChild(makeGroup('La Solution', solutionTa, true));

  body.appendChild(formGrid);
  card.appendChild(body);

  // ── Listeners ──

  // Toggle open/close
  const toggle = card.querySelector('.pec-toggle');
  toggle?.addEventListener('click', () => {
    body.classList.toggle('open');
    toggle.classList.toggle('open');
  });

  // Delete — opère sur data['_projects'] directement (pas la copie de getProjects)
  const del = card.querySelector('.pec-delete');
  del?.addEventListener('click', () => {
    const current = data['_projects'] || DEFAULTS['_projects'].map(p => ({ ...p }));
    data['_projects'] = current.filter(p => p.id !== proj.id);
    // Tombstone : empêche projects.json (base déployée) de faire réapparaître le projet
    const del = Array.isArray(data['_projectsDeleted']) ? data['_projectsDeleted'] : [];
    if (!del.includes(proj.id)) del.push(proj.id);
    data['_projectsDeleted'] = del;
    markModified();
    renderProjects();
    showToast('Projet supprimé');
  });

  // Modifications de champs — opère sur data['_projects'] directement
  card.querySelectorAll('.proj-field').forEach(input => {
    input.addEventListener('input', () => {
      const current = data['_projects'] || DEFAULTS['_projects'].map(p => ({ ...p }));
      const p = current.find(p => p.id === proj.id);
      if (p) {
        p[input.dataset.field] = input.value;
        // Mise à jour du preview header via textContent (safe)
        if (input.dataset.field === 'title') {
          card.querySelector('.pec-preview-title').textContent = input.value || 'Nouveau projet';
        }
        if (input.dataset.field === 'category') {
          card.querySelector('.pec-preview-cat').textContent = input.value;
        }
        data['_projects'] = current;
      }
      markModified();
    });
  });

  return card;
}

function initAddProject() {
  const btn = document.getElementById('addProject');
  btn?.addEventListener('click', () => {
    // Opérer sur data['_projects'] directement (pas la copie immuable de getProjects)
    const current = data['_projects'] || DEFAULTS['_projects'].map(p => ({ ...p }));
    const newId = 'p' + Date.now();
    if (Array.isArray(data['_projectsDeleted'])) {
      data['_projectsDeleted'] = data['_projectsDeleted'].filter(x => x !== newId);
    }
    const num = String(current.length + 1).padStart(3, '0');
    current.push({ id: newId, num, title: 'Nouveau projet', desc: '', category: 'branding', tags: '' });
    data['_projects'] = current;
    markModified();
    renderProjects();
    // Ouvrir le dernier
    const cards = document.querySelectorAll('.project-edit-card');
    const last = cards[cards.length - 1];
    last?.querySelector('.pec-body')?.classList.add('open');
    last?.querySelector('.pec-toggle')?.classList.add('open');
    last?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    showToast('Nouveau projet ajouté');
  });
}

function initAddTemoignage() {
  const btn = document.getElementById('addTemoignage');
  btn?.addEventListener('click', () => {
    const arr = getTemoignages();
    const newId = 't' + Date.now();
    arr.push({ id: newId, name: 'Nouveau client', role: '', initials: 'NC', text: '', active: true });
    saveTemoignages(arr);
    renderTemoignages();
    const cards = document.querySelectorAll('#temoignagesList .project-edit-card');
    cards[cards.length - 1]?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    showToast('Témoignage ajouté');
  });
}

/* ── STATUS ── */
function updateStatus(state) {
  const dot = document.getElementById('statusDot');
  const text = document.getElementById('statusText');
  const indicator = document.getElementById('saveIndicator');

  if (state === 'saved') {
    dot?.classList.add('saved');
    dot?.classList.remove('modified');
    if (text) text.textContent = 'Sauvegardé';
    indicator?.classList.remove('modified');
    indicator?.classList.remove('saving');
    if (indicator) indicator.innerHTML = `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M19 21H5a2 2 0 01-2-2V5a2 2 0 012-2h11l5 5v11a2 2 0 01-2 2z"/></svg><span>Sauvegardé</span>`;
  } else if (state === 'modified') {
    dot?.classList.remove('saved');
    dot?.classList.add('modified');
    if (text) text.textContent = 'Modifié';
    indicator?.classList.add('modified');
    if (indicator) indicator.innerHTML = `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg><span>Modifié</span>`;
  }
}

/* ── TOAST ── */
function showToast(msg) {
  const toast = document.getElementById('toast');
  const msgEl = document.getElementById('toastMsg');
  if (!toast || !msgEl) return;
  msgEl.textContent = msg;
  toast.classList.add('show');
  setTimeout(() => toast.classList.remove('show'), 3000);
}

/* ── LIVE PREVIEW ── */
function initPreview() {
  const toggleBtn = document.getElementById('previewToggle');
  const panel = document.getElementById('previewPanel');
  const reloadBtn = document.getElementById('previewReload');
  const iframe = document.getElementById('previewIframe');

  if (!toggleBtn || !panel) return;

  // Afficher par défaut sur grands écrans
  if (window.innerWidth > 1100) {
    panel.classList.remove('hidden');
    toggleBtn.classList.add('active');
  } else {
    panel.classList.add('hidden');
  }

  toggleBtn.addEventListener('click', () => {
    const isHidden = panel.classList.toggle('hidden');
    toggleBtn.classList.toggle('active', !isHidden);
  });

  reloadBtn?.addEventListener('click', () => {
    if (iframe) {
      iframe.src = iframe.src;
    }
  });

  // Recharger l'iframe lors d'une sauvegarde
  document.getElementById('saveBtn')?.addEventListener('click', () => {
    setTimeout(() => {
      if (iframe && !panel.classList.contains('hidden')) {
        iframe.src = 'index.html?_t=' + Date.now();
      }
    }, 700);
  });
}

/* ── AUTO-SAVE BROUILLON (debounce 2 s) ── */
const DRAFT_KEY = 'nb_cms_draft';
let draftTimer = null;

function scheduleDraft() {
  clearTimeout(draftTimer);
  draftTimer = setTimeout(() => {
    try {
      localStorage.setItem(DRAFT_KEY, JSON.stringify(data));
    } catch (e) { /* quota dépassé ou mode privé */ }
  }, 2000);
}

/* ── COMPTEURS DE CARACTÈRES ── */
function initCharCounters() {
  // meta.title — limite recommandée 60
  const titleInput = document.querySelector('[data-key="meta.title"]');
  const titleCount = document.getElementById('metaTitleCount');
  const titleCounter = document.getElementById('metaTitleCounter');
  if (titleInput && titleCount) {
    const updateTitle = () => {
      const len = titleInput.value.length;
      titleCount.textContent = len;
      titleCounter?.classList.toggle('warn', len > 60);
      titleCounter?.classList.toggle('over', len > 80);
    };
    titleInput.addEventListener('input', updateTitle);
    // Init avec valeur courante
    updateTitle();
  }

  // meta.desc — limite 155
  const descInput = document.querySelector('[data-key="meta.desc"]');
  const descCount = document.getElementById('metaDescCount');
  const descCounter = document.getElementById('metaDescCounter');
  if (descInput && descCount) {
    const updateDesc = () => {
      const len = descInput.value.length;
      descCount.textContent = len;
      descCounter?.classList.toggle('warn', len > 130);
      descCounter?.classList.toggle('over', len >= 155);
    };
    descInput.addEventListener('input', updateDesc);
    updateDesc();
  }
}

/* ── DEMANDES CLIENTS ── */

// Lecture — API cPanel en priorité, localStorage en fallback
async function fetchSubmissions() {
  try {
    const controller = new AbortController();
    const tid = setTimeout(() => controller.abort(), 5000);
    const res = await fetch(NB_API_BASE + '/submissions.php?_t=' + Date.now(), {
      headers: {},
      signal: controller.signal,
      credentials: 'same-origin',
      cache: 'no-store',
    });
    clearTimeout(tid);
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const json = await res.json();
    if (json.success && Array.isArray(json.data)) {
      // Mettre en cache local
      localStorage.setItem(SUBMISSIONS_KEY, JSON.stringify(json.data));
      return { source: 'api', data: json.data };
    }
    throw new Error('Invalid response');
  } catch (_) {
    // Fallback localStorage
    try {
      const arr = JSON.parse(localStorage.getItem(SUBMISSIONS_KEY) || '[]');
      return { source: 'local', data: Array.isArray(arr) ? arr : [] };
    } catch (_2) { return { source: 'local', data: [] }; }
  }
}

// Mise à jour statut — API cPanel en priorité
async function apiUpdateStatus(id, status) {
  try {
    await _refreshCsrfToken();
    const res = await fetch(NB_API_BASE + '/update-status.php', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(_csrfToken ? { 'X-Csrf-Token': _csrfToken } : {})
      },
      credentials: 'same-origin',
      body: JSON.stringify({ id, status }),
    });
    return res.ok;
  } catch (_) { return false; }
}

// Suppression — API cPanel en priorité
async function apiDeleteSubmission(id) {
  try {
    await _refreshCsrfToken();
    const res = await fetch(NB_API_BASE + '/delete-submission.php', {
      method: 'DELETE',
      headers: {
        'Content-Type': 'application/json',
        ...(_csrfToken ? { 'X-Csrf-Token': _csrfToken } : {})
      },
      credentials: 'same-origin',
      body: JSON.stringify({ id }),
    });
    return res.ok;
  } catch (_) { return false; }
}

// Fallback localStorage uniquement
function getLocalSubmissions() {
  try {
    const arr = JSON.parse(localStorage.getItem(SUBMISSIONS_KEY) || '[]');
    return Array.isArray(arr) ? arr : [];
  } catch (_) { return []; }
}

function saveLocalSubmissions(subs) {
  localStorage.setItem(SUBMISSIONS_KEY, JSON.stringify(subs));
}

// ── Taille lisible ──
function formatFileSize(bytes) {
  if (bytes < 1024) return bytes + '\u00a0o';
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(0) + '\u00a0Ko';
  return (bytes / (1024 * 1024)).toFixed(1) + '\u00a0Mo';
}

// Récupère la liste des fichiers d'une soumission — API en priorité, base64 localStorage en fallback
async function fetchFileList(subId) {
  try {
    const controller = new AbortController();
    const tid = setTimeout(() => controller.abort(), 5000);
    const res = await fetch(NB_API_BASE + '/files.php?id=' + encodeURIComponent(subId) + '&_t=' + Date.now(), {
      headers: {},
      signal: controller.signal,
      credentials: 'same-origin',
      cache: 'no-store',
    });
    clearTimeout(tid);
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const json = await res.json();
    if (json.success && Array.isArray(json.files) && json.files.length > 0) {
      return { source: 'api', files: json.files };
    }
  } catch (_) {}

  // Fallback localStorage (base64 enregistré lors de la soumission)
  try {
    const stored = JSON.parse(localStorage.getItem('nb_files_' + subId) || '[]');
    if (Array.isArray(stored) && stored.length > 0) {
      return { source: 'local', files: stored };
    }
  } catch (_) {}

  return { source: 'none', files: [] };
}

function updateDemandesBadge() {
  const badge = document.getElementById('demandesBadge');
  if (!badge) return;
  const count = getLocalSubmissions().filter(s => s.status === 'nouveau').length;
  badge.textContent = count;
  badge.style.display = count > 0 ? 'inline-flex' : 'none';
}

function initDemandes() {
  const listEl   = document.getElementById('demandesList');
  const emptyEl  = document.getElementById('demandesEmpty');
  const filters  = document.querySelectorAll('.dem-filter');
  let   curFilter = 'all';
  let   _allSubs  = []; // cache en mémoire

  const STATUS_LABELS = { nouveau: 'Nouveau', lu: 'Lu', traite: 'Traité', archive: 'Archivé' };

  async function loadAndRender() {
    if (listEl) listEl.innerHTML = '<div class="dem-loading">Chargement…</div>';
    const { source, data } = await fetchSubmissions();
    _allSubs = data;
    updateDemandesBadge();
    renderList();
    // Indicateur source API vs local
    const srcEl = document.getElementById('demandesSource');
    if (srcEl) srcEl.textContent = source === 'api' ? '● Connecté (MySQL)' : '○ Mode local (localStorage)';
  }

  function renderList() {
    if (!listEl) return;
    const visible = curFilter === 'all' ? _allSubs : _allSubs.filter(s => s.status === curFilter);
    listEl.innerHTML = '';

    if (visible.length === 0) {
      if (emptyEl) emptyEl.style.display = 'flex';
      return;
    }
    if (emptyEl) emptyEl.style.display = 'none';

    visible.forEach(sub => listEl.appendChild(buildCard(sub)));
  }

  function buildCard(sub) {
    const card = document.createElement('div');
    card.className = 'dem-card dem-card--' + (sub.status || 'nouveau');
    card.dataset.id = sub.id;

    const d = new Date(sub.date);
    const dateStr = isNaN(d)
      ? sub.date
      : d.toLocaleDateString('fr-FR', { day: '2-digit', month: 'short', year: 'numeric' }) +
        ' · ' + d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });

    // ── En-tête ──
    const head = document.createElement('div');
    head.className = 'dem-card-head';

    const infoEl = document.createElement('div');
    infoEl.className = 'dem-card-info';

    const nameEl = document.createElement('div');
    nameEl.className = 'dem-card-name';
    nameEl.textContent = sub.name || '(Sans nom)';

    const metaEl = document.createElement('div');
    metaEl.className = 'dem-card-meta';
    metaEl.textContent = (sub.email || '') + (sub.company ? ' · ' + sub.company : '');

    infoEl.appendChild(nameEl);
    infoEl.appendChild(metaEl);

    const rightEl = document.createElement('div');
    rightEl.className = 'dem-card-right';

    const dateEl = document.createElement('div');
    dateEl.className = 'dem-card-date';
    dateEl.textContent = dateStr;

    const statusEl = document.createElement('span');
    statusEl.className = 'dem-status dem-status--' + (sub.status || 'nouveau');
    statusEl.textContent = STATUS_LABELS[sub.status] || sub.status;

    rightEl.appendChild(dateEl);
    rightEl.appendChild(statusEl);
    head.appendChild(infoEl);
    head.appendChild(rightEl);

    // ── Corps ──
    const body = document.createElement('div');
    body.className = 'dem-card-body';

    if (sub.project_type) {
      const typeEl = document.createElement('div');
      typeEl.className = 'dem-card-type';
      typeEl.textContent = 'Projet : ' + sub.project_type;
      body.appendChild(typeEl);
    }
    if (sub.budget || sub.deadline) {
      const briefEl = document.createElement('div');
      briefEl.className = 'dem-card-type';
      briefEl.textContent = [sub.budget && 'Budget : ' + sub.budget, sub.deadline && 'Délai : ' + sub.deadline].filter(Boolean).join(' · ');
      body.appendChild(briefEl);
    }

    const msgEl = document.createElement('div');
    msgEl.className = 'dem-card-msg';
    msgEl.textContent = sub.message || '';
    body.appendChild(msgEl);

    if (sub.files_count > 0) {
      const filesEl = document.createElement('div');
      filesEl.className = 'dem-card-files';
      // Placeholder pendant le chargement
      const loadingSpan = document.createElement('span');
      loadingSpan.className = 'dem-files-loading';
      loadingSpan.textContent = '📎 ' + sub.files_count + ' fichier' + (sub.files_count > 1 ? 's' : '') + '…';
      filesEl.appendChild(loadingSpan);
      body.appendChild(filesEl);

      // Charger les détails de fichiers de manière asynchrone
      fetchFileList(sub.id).then(({ source, files }) => {
        filesEl.innerHTML = '';
        if (files.length === 0) {
          filesEl.textContent = '📎 ' + sub.files_count + ' fichier' + (sub.files_count > 1 ? 's' : '') + ' joint' + (sub.files_count > 1 ? 's' : '');
          return;
        }
        const label = document.createElement('div');
        label.className = 'dem-files-label';
        label.textContent = '📎 Fichiers joints (' + files.length + ')';
        filesEl.appendChild(label);

        files.forEach(f => {
          const item = document.createElement('div');
          item.className = 'dem-file-item';

          const nameEl = document.createElement('span');
          nameEl.className = 'dem-file-name';
          nameEl.textContent = f.name;

          const sizeEl = document.createElement('span');
          sizeEl.className = 'dem-file-size';
          sizeEl.textContent = formatFileSize(f.size);

          const dlBtn = document.createElement('button');
          dlBtn.className = 'dem-file-dl';
          dlBtn.textContent = '↓';
          dlBtn.title = 'Télécharger ' + f.name;

          if (source === 'api') {
            // Téléchargement via fetch + blob (API key dans l'en-tête, pas dans l'URL)
            dlBtn.addEventListener('click', async () => {
              const prev = dlBtn.textContent;
              dlBtn.textContent = '…';
              dlBtn.disabled = true;
              try {
                const res = await fetch(
                  NB_API_BASE + '/download.php?id=' + encodeURIComponent(sub.id) +
                  '&file=' + encodeURIComponent(f.name) + '&_t=' + Date.now(),
                  { credentials: 'same-origin', cache: 'no-store' }
                );
                if (!res.ok) throw new Error('HTTP ' + res.status);
                const blob = await res.blob();
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = f.name;
                a.click();
                setTimeout(() => URL.revokeObjectURL(url), 2000);
              } catch (_) {
                alert('Erreur lors du téléchargement de "' + f.name + '"');
              }
              dlBtn.textContent = prev;
              dlBtn.disabled = false;
            });
          } else {
            // Fallback : base64 localStorage → blob
            dlBtn.addEventListener('click', () => {
              try {
                const arr  = f.data.split(',');
                const mime = (arr[0].match(/:(.*?);/) || [])[1] || 'application/octet-stream';
                const bstr = atob(arr[1]);
                const u8   = new Uint8Array(bstr.length);
                for (let i = 0; i < bstr.length; i++) u8[i] = bstr.charCodeAt(i);
                const blob = new Blob([u8], { type: mime });
                const url  = URL.createObjectURL(blob);
                const a    = document.createElement('a');
                a.href = url;
                a.download = f.name;
                a.click();
                setTimeout(() => URL.revokeObjectURL(url), 2000);
              } catch (_) {
                alert('Erreur lors du téléchargement de "' + f.name + '"');
              }
            });
          }

          item.appendChild(nameEl);
          item.appendChild(sizeEl);
          item.appendChild(dlBtn);
          filesEl.appendChild(item);
        });
      });
    }

    // ── Lien SwissTransfer (si présent) ──
    if (sub.transfer_link) {
      const tfEl = document.createElement('div');
      tfEl.className = 'dem-card-transfer';
      const tfLabel = document.createElement('span');
      tfLabel.className = 'dem-transfer-label';
      tfLabel.textContent = '🔗 Fichiers volumineux · SwissTransfer';
      const tfLink = document.createElement('a');
      tfLink.className = 'dem-transfer-link';
      tfLink.href = sub.transfer_link;
      tfLink.target = '_blank';
      tfLink.rel = 'noopener noreferrer';
      tfLink.textContent = sub.transfer_link;
      tfEl.appendChild(tfLabel);
      tfEl.appendChild(tfLink);
      body.appendChild(tfEl);
    }

    // ── Actions ──
    const actions = document.createElement('div');
    actions.className = 'dem-card-actions';

    // Boutons changement de statut
    ['nouveau', 'lu', 'traite', 'archive'].filter(s => s !== sub.status).forEach(s => {
      const btn = document.createElement('button');
      btn.className = 'dem-btn dem-btn--status';
      btn.textContent = STATUS_LABELS[s];
      btn.addEventListener('click', async () => {
        btn.disabled = true;
        // API en priorité
        const ok = await apiUpdateStatus(sub.id, s);
        // Aussi mettre à jour le cache local
        const local = getLocalSubmissions();
        const idx = local.findIndex(x => x.id === sub.id);
        if (idx > -1) { local[idx].status = s; saveLocalSubmissions(local); }
        // Mettre à jour le cache mémoire
        const mi = _allSubs.findIndex(x => x.id === sub.id);
        if (mi > -1) _allSubs[mi].status = s;
        updateDemandesBadge();
        renderList();
      });
      actions.appendChild(btn);
    });

    // Répondre
    const replyA = document.createElement('a');
    replyA.className = 'dem-btn dem-btn--reply';
    replyA.href = 'mailto:' + (sub.email || '') +
      '?subject=' + encodeURIComponent('Votre demande — Nero Blanka Design');
    replyA.textContent = 'Répondre';
    actions.appendChild(replyA);

    // Supprimer
    const delBtn = document.createElement('button');
    delBtn.className = 'dem-btn dem-btn--delete';
    delBtn.textContent = 'Supprimer';
    delBtn.addEventListener('click', async () => {
      if (!confirm('Supprimer cette demande ?')) return;
      delBtn.disabled = true;
      await apiDeleteSubmission(sub.id);
      // Mettre à jour cache local et mémoire
      saveLocalSubmissions(getLocalSubmissions().filter(x => x.id !== sub.id));
      _allSubs = _allSubs.filter(x => x.id !== sub.id);
      updateDemandesBadge();
      renderList();
    });
    actions.appendChild(delBtn);

    card.appendChild(head);
    card.appendChild(body);
    card.appendChild(actions);
    return card;
  }

  // Filtres
  filters.forEach(btn => {
    btn.addEventListener('click', () => {
      filters.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      curFilter = btn.dataset.filter;
      renderList();
    });
  });

  // Export JSON
  document.getElementById('exportDemandesJSON')?.addEventListener('click', () => {
    const subs = _allSubs.length ? _allSubs : getLocalSubmissions();
    const blob = new Blob([JSON.stringify(subs, null, 2)], { type: 'application/json' });
    const url  = URL.createObjectURL(blob);
    const a    = document.createElement('a');
    a.href     = url;
    a.download = 'neroblanka-demandes-' + new Date().toISOString().slice(0, 10) + '.json';
    a.click();
    URL.revokeObjectURL(url);
  });

  // Export CSV (UTF-8 BOM pour Excel)
  document.getElementById('exportDemandesCSV')?.addEventListener('click', () => {
    const subs    = _allSubs.length ? _allSubs : getLocalSubmissions();
    const headers = ['id', 'date', 'status', 'name', 'email', 'company', 'project_type', 'budget', 'deadline', 'message', 'files_count', 'transfer_link'];
    const rows    = [
      headers.join(';'),
      ...subs.map(s => headers.map(h => {
        const v = String(s[h] ?? '').replace(/"/g, '""').replace(/[\r\n]+/g, ' ');
        return '"' + v + '"';
      }).join(';')),
    ];
    const blob = new Blob(['\uFEFF' + rows.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
    const url  = URL.createObjectURL(blob);
    const a    = document.createElement('a');
    a.href     = url;
    a.download = 'neroblanka-demandes-' + new Date().toISOString().slice(0, 10) + '.csv';
    a.click();
    URL.revokeObjectURL(url);
  });

  loadAndRender();
}

/* ── ESTIMATIONS ── */

function initEstimations() {
  const listEl   = document.getElementById('estimationsList');
  const emptyEl  = document.getElementById('estimationsEmpty');
  const srcEl    = document.getElementById('estSource');
  const refreshBtn = document.getElementById('refreshEstimations');
  const exportBtn  = document.getElementById('exportEstimationsJSON');
  let   _est = [];

  const fmtDate = (v) => {
    const d = new Date(v);
    return isNaN(d) ? (v || '') :
      d.toLocaleDateString('fr-FR', { day: '2-digit', month: 'short', year: 'numeric' }) +
      ' · ' + d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
  };

  function buildEstCard(e) {
    const card = document.createElement('div');
    card.className = 'dem-card';

    const head = document.createElement('div');
    head.className = 'dem-card-head';
    const info = document.createElement('div');
    info.className = 'dem-card-info';
    const name = document.createElement('div');
    name.className = 'dem-card-name';
    name.textContent = e.prestation || 'Estimation';
    const meta = document.createElement('div');
    meta.className = 'dem-card-meta';
    meta.textContent = (e.email || '') + (e.phone ? ' · ' + e.phone : '');
    info.appendChild(name); info.appendChild(meta);

    const right = document.createElement('div');
    right.className = 'dem-card-right';
    const date = document.createElement('div');
    date.className = 'dem-card-date';
    date.textContent = fmtDate(e.created_at);
    right.appendChild(date);
    head.appendChild(info); head.appendChild(right);

    const body = document.createElement('div');
    body.className = 'dem-card-body';
    [['Secteur', e.secteur], ['Urgence', e.urgence], ['Complexité', e.complexite],
     ['Supports', e.supports], ['Existant', e.existant], ['Source', e.source]]
      .filter(r => r[1])
      .forEach(([label, val]) => {
        const el = document.createElement('div');
        el.className = 'dem-card-type';
        el.textContent = label + ' : ' + val;
        body.appendChild(el);
      });
    if (Array.isArray(e.options) && e.options.length) {
      const opt = document.createElement('div');
      opt.className = 'dem-card-type';
      opt.textContent = 'Options : ' + e.options
        .map(o => typeof o === 'string' ? o : (o && o.label ? o.label : ''))
        .filter(Boolean).join(', ');
      body.appendChild(opt);
    }

    const actions = document.createElement('div');
    actions.className = 'dem-card-actions';
    const reply = document.createElement('a');
    reply.className = 'dem-btn dem-btn--reply';
    reply.href = 'mailto:' + (e.email || '') + '?subject=' + encodeURIComponent('Votre estimation — Nero Blanka Design');
    reply.textContent = 'Répondre';
    actions.appendChild(reply);

    card.appendChild(head); card.appendChild(body); card.appendChild(actions);
    return card;
  }

  function renderEst() {
    if (!listEl) return;
    listEl.innerHTML = '';
    if (!_est.length) { if (emptyEl) emptyEl.style.display = 'flex'; return; }
    if (emptyEl) emptyEl.style.display = 'none';
    _est.forEach(e => listEl.appendChild(buildEstCard(e)));
  }

  async function loadEstimations() {
    if (srcEl) srcEl.textContent = '…';
    try {
      const res = await fetch(NB_API_BASE + '/estimations-data.php?_t=' + Date.now(), {
        credentials: 'same-origin',
        cache: 'no-store',
        headers: { Accept: 'application/json' },
      });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const json = await res.json();
      if (!json.success || !Array.isArray(json.data)) throw new Error('Invalid response');
      _est = json.data;
      if (srcEl) srcEl.textContent = '● Connecté (' + _est.length + ')';
    } catch (_) {
      _est = [];
      if (srcEl) srcEl.textContent = '○ Indisponible';
    }
    renderEst();
  }

  refreshBtn?.addEventListener('click', loadEstimations);
  exportBtn?.addEventListener('click', () => {
    const blob = new Blob([JSON.stringify(_est, null, 2)], { type: 'application/json' });
    const url  = URL.createObjectURL(blob);
    const a    = document.createElement('a');
    a.href     = url;
    a.download = 'neroblanka-estimations-' + new Date().toISOString().slice(0, 10) + '.json';
    a.click();
    URL.revokeObjectURL(url);
  });

  loadEstimations();
}

/* ── INIT ── */

document.addEventListener('DOMContentLoaded', async () => {
  await loadData();
  initNav();
  initSidebar();
  fillAllFields();
  bindFields();
  initSaveBtn();
  initReset();
  initPhotoUploads();
  initExport();
  initExportImages();
  initImport();
  initImportImages();
  initAddProject();
  initAddTemoignage();
  initAddFaq();
  initPreview();
  initCharCounters();
  initDemandes();
  initEstimations();
  initAnalytics();
  updateStatus('saved');

  // ── Auto-sync images base64 → serveur (non-bloquant) ──
  if (_serverAvailable !== false) {
    syncImagesToServer().catch(() => {});
  }

  // Afficher l'utilisation du localStorage au démarrage
  updateStorageBar();

  // Nettoyer les images base64 en cache (les chemins serveur sont suffisants)
  const freed = clearBase64FromStorage();
  if (freed > 0) { updateStorageBar(); showToast(`✓ ${freed} image(s) base64 supprimées du cache — stockage libéré !`); }

  // Bouton libérer le stockage
  const clearBtn = document.getElementById('clearStorageBtn');
  if (clearBtn) {
    clearBtn.addEventListener('click', () => {
      const n = clearBase64FromStorage();
      updateStorageBar();
      showToast(n > 0 ? `✓ ${n} image(s) en cache supprimée(s) — stockage libéré !` : 'Aucune image en cache à supprimer');
    });
  }

  // Brouillon local non sauvegardé : ne JAMAIS l'appliquer silencieusement
  // par-dessus les données du serveur (source de vérité). Un ancien brouillon
  // peut être obsolète (ex. valeurs d'avant une correction) : restauration
  // uniquement sur confirmation explicite.
  try {
    const draft = localStorage.getItem(DRAFT_KEY);
    const main  = localStorage.getItem(STORAGE_KEY);
    if (draft && draft !== main) {
      const restore = window.confirm(
        "Un brouillon local non sauvegardé a été détecté.\n\n" +
        "OK = restaurer ce brouillon (il remplacera les données du serveur À L'ÉCRAN).\n" +
        "Annuler = garder les données du serveur (recommandé si le brouillon est ancien)."
      );
      if (restore) {
        const cleanDraft = sanitizeData(JSON.parse(draft)); // sanitisation obligatoire
        data = { ...DEFAULTS, ...cleanDraft };
        if (cleanDraft['_projects']) data['_projects'] = cleanDraft['_projects'];
        if (cleanDraft['_temoignages']) data['_temoignages'] = cleanDraft['_temoignages'];
        fillAllFields();
        updateStatus('modified');
        showToast('Brouillon local restauré — vérifiez avant de publier');
      } else {
        showToast('Brouillon local ignoré — données du serveur affichées');
      }
    }
  } catch (e) { /* ignore */ }
});

/* ══════════════════════════════════════════════════════════
   ANALYTICS — Section 12
   ══════════════════════════════════════════════════════════ */
function initAnalytics() {
  const periodBtns = document.querySelectorAll('.anl-period-btn');
  let curPeriod    = 'today';
  let _anlCache    = {};

  // ── Formatage durée (secondes → "1m 23s") ────────────────
  function fmtDuration(sec) {
    if (!sec || sec < 1) return '—';
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return m > 0 ? m + 'min ' + s + 's' : s + 's';
  }

  // ── Formatage nombre (1234 → "1 234") ────────────────────
  function fmtNum(n) {
    return n == null ? '—' : Number(n).toLocaleString('fr-FR');
  }

  // ── Barre de progression HTML ─────────────────────────────
  function progressBar(pct, cls) {
    const d = document.createElement('div');
    d.className = 'anl-progress-bar';
    const fill = document.createElement('div');
    fill.className = 'anl-progress-fill ' + (cls || '');
    fill.style.width = pct + '%';
    d.appendChild(fill);
    return d;
  }

  // ── Render stats cards ────────────────────────────────────
  function renderStats(stats) {
    const el = id => document.getElementById(id);
    el('anlViews').textContent    = fmtNum(stats.views);
    el('anlSessions').textContent = fmtNum(stats.sessions);
    el('anlDuration').textContent = fmtDuration(stats.avg_duration);
    el('anlMobile').textContent   = (stats.mobile_pct ?? '—') + '%';
  }

  // ── Render graphique barres ───────────────────────────────
  function renderChart(daily) {
    const chart = document.getElementById('anlChart');
    if (!chart) return;
    chart.innerHTML = '';
    if (!daily || daily.length === 0) {
      chart.innerHTML = '<div class="anl-no-data">Aucune donnée</div>';
      return;
    }
    const maxVal = Math.max(...daily.map(d => d.views), 1);
    const wrap   = document.createElement('div');
    wrap.className = 'anl-bars';
    daily.forEach(d => {
      const pct  = Math.round((d.views / maxVal) * 100);
      const item = document.createElement('div');
      item.className = 'anl-bar-item';
      item.title = d.date + ' · ' + fmtNum(d.views) + ' vue' + (d.views > 1 ? 's' : '');

      const fill = document.createElement('div');
      fill.className = 'anl-bar-fill';
      fill.style.setProperty('--h', pct + '%');

      const lbl = document.createElement('div');
      lbl.className = 'anl-bar-lbl';
      // Afficher seulement jour/mois (pas l'année)
      lbl.textContent = d.date ? d.date.slice(5).replace('-', '/') : '';

      item.appendChild(fill);
      item.appendChild(lbl);
      wrap.appendChild(item);
    });
    chart.appendChild(wrap);
  }

  // ── Render top pages ──────────────────────────────────────
  function renderPages(top_pages) {
    const el = document.getElementById('anlPages');
    if (!el) return;
    el.innerHTML = '';
    if (!top_pages || top_pages.length === 0) {
      el.innerHTML = '<div class="anl-no-data">Aucune donnée</div>';
      return;
    }
    const maxV = Math.max(...top_pages.map(p => p.views), 1);
    top_pages.forEach(p => {
      const row  = document.createElement('div');
      row.className = 'anl-row';
      const lbl  = document.createElement('span');
      lbl.className = 'anl-row-label';
      lbl.textContent = p.page || '/';
      lbl.title = p.page || '/';
      const val  = document.createElement('span');
      val.className = 'anl-row-val';
      val.textContent = fmtNum(p.views);
      row.appendChild(lbl);
      row.appendChild(val);
      el.appendChild(row);
      el.appendChild(progressBar(Math.round(p.views / maxV * 100), 'anl-fill-primary'));
    });
  }

  // ── Render sources ────────────────────────────────────────
  const SRC_LABELS = { direct: 'Direct', search: 'Moteurs', social: 'Réseaux', referral: 'Référents' };
  function renderSources(sources) {
    const el = document.getElementById('anlSrcs');
    if (!el) return;
    el.innerHTML = '';
    const total = Object.values(sources).reduce((a, b) => a + b, 0);
    if (total === 0) { el.innerHTML = '<div class="anl-no-data">Aucune donnée</div>'; return; }
    Object.entries(sources).forEach(([key, val]) => {
      const pct  = Math.round(val / total * 100);
      const row  = document.createElement('div');
      row.className = 'anl-row';
      const lbl  = document.createElement('span');
      lbl.className = 'anl-row-label';
      lbl.textContent = SRC_LABELS[key] || key;
      const pctEl = document.createElement('span');
      pctEl.className = 'anl-row-val';
      pctEl.textContent = pct + '%';
      row.appendChild(lbl);
      row.appendChild(pctEl);
      el.appendChild(row);
      el.appendChild(progressBar(pct, 'anl-fill-' + key));
    });
  }

  // ── Render appareils ──────────────────────────────────────
  const DEV_LABELS = { desktop: '🖥 Bureau', mobile: '📱 Mobile', tablet: '⬜ Tablette' };
  function renderDevices(devices) {
    const el = document.getElementById('anlDevs');
    if (!el) return;
    el.innerHTML = '';
    const total = Object.values(devices).reduce((a, b) => a + b, 0);
    if (total === 0) { el.innerHTML = '<div class="anl-no-data">Aucune donnée</div>'; return; }
    Object.entries(devices).forEach(([key, val]) => {
      const pct  = Math.round(val / total * 100);
      const row  = document.createElement('div');
      row.className = 'anl-row';
      const lbl  = document.createElement('span');
      lbl.className = 'anl-row-label';
      lbl.textContent = DEV_LABELS[key] || key;
      const pctEl = document.createElement('span');
      pctEl.className = 'anl-row-val';
      pctEl.textContent = pct + '% (' + fmtNum(val) + ')';
      row.appendChild(lbl);
      row.appendChild(pctEl);
      el.appendChild(row);
      el.appendChild(progressBar(pct, 'anl-fill-device'));
    });
  }

  // ── Chargement des données ────────────────────────────────
  async function loadAnalytics(period) {
    // Afficher loading
    ['anlViews','anlSessions','anlDuration','anlMobile'].forEach(id => {
      const el = document.getElementById(id);
      if (el) el.textContent = '…';
    });
    const anlSource = document.getElementById('anlSource');
    if (anlSource) anlSource.textContent = '…';

    try {
      const controller = new AbortController();
      const tid = setTimeout(() => controller.abort(), 7000);
      const res = await fetch(NB_API_BASE + '/analytics-data.php?period=' + encodeURIComponent(period) + '&_t=' + Date.now(), {
        headers: {},
        signal: controller.signal,
        credentials: 'same-origin',
        cache: 'no-store',
      });
      clearTimeout(tid);

      if (!res.ok) throw new Error('HTTP ' + res.status);
      const json = await res.json();
      if (!json.success) throw new Error('API error');

      _anlCache[period] = json;

      renderStats(json.stats);
      renderChart(json.daily);
      renderPages(json.top_pages);
      renderSources(json.sources);
      renderDevices(json.devices);

      if (anlSource) anlSource.textContent = 'MySQL · ' + new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });

      const empty = document.getElementById('anlEmpty');
      const body  = document.getElementById('anlBody');
      const noData = json.stats.views === 0;
      if (empty) empty.style.display = noData ? 'flex' : 'none';

    } catch (err) {
      // API indisponible : distinguer 401 (session expirée) de 500 (DB en panne)
      const msg = String((err && err.message) || '');
      const isAuth = msg.includes('401');
      const hint = isAuth
        ? 'Session expirée — reconnectez-vous via login.html'
        : 'Base MySQL injoignable — vérifiez DB_HOST/DB_USER/DB_PASS dans .env.php (cPanel > MySQL) et que la table `analytics` existe (schema.sql)';
      ['anlViews','anlSessions','anlDuration','anlMobile'].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.textContent = '—';
      });
      ['anlChart','anlPages','anlSrcs','anlDevs'].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.innerHTML = '<div class="anl-no-data">API indisponible</div>';
      });
      if (anlSource) anlSource.textContent = 'erreur';
      const empty = document.getElementById('anlEmpty');
      if (empty) {
        empty.style.display = 'flex';
        const sub = empty.querySelector('.anl-empty-sub');
        if (sub) sub.innerHTML = 'Diagnostic : <code>' + hint.replace(/</g, '&lt;') + '</code>';
      }
    }
  }

  // ── Filtres période ───────────────────────────────────────
  periodBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      periodBtns.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      curPeriod = btn.dataset.period;
      if (_anlCache[curPeriod]) {
        // Données déjà chargées — re-render directement
        const d = _anlCache[curPeriod];
        renderStats(d.stats);
        renderChart(d.daily);
        renderPages(d.top_pages);
        renderSources(d.sources);
        renderDevices(d.devices);
      } else {
        loadAnalytics(curPeriod);
      }
    });
  });

  // ── Chargement initial au clic sur la section ─────────────
  const navItem = document.querySelector('[data-section="analytics"]');
  if (navItem) {
    navItem.addEventListener('click', () => {
      if (!_anlCache[curPeriod]) loadAnalytics(curPeriod);
    });
  }
}

/* ══════════════════════════════════════════════════════
   GESTION DU MOT DE PASSE ADMIN
   Permet de changer le mot de passe depuis l'interface
   ══════════════════════════════════════════════════════ */
function initPasswordManager() {
  const form = document.getElementById('passwordForm');
  if (!form) return;

  const currentPwd = document.getElementById('currentPassword');
  const newPwd = document.getElementById('newPassword');
  const confirmPwd = document.getElementById('confirmPassword');
  const strengthEl = document.getElementById('passwordStrength');
  const errorEl = document.getElementById('passwordError');
  const successEl = document.getElementById('passwordSuccess');
  const submitBtn = document.getElementById('passwordSubmitBtn');
  const spinner = document.getElementById('passwordSpinner');

  // ── Indicateur de force du mot de passe ─────────────
  function checkPasswordStrength(pwd) {
    if (!pwd) {
      strengthEl.textContent = '';
      return;
    }

    let score = 0;
    if (pwd.length >= 12) score++;
    if (pwd.length >= 16) score++;
    if (/[a-z]/.test(pwd) && /[A-Z]/.test(pwd)) score++;
    if (/\d/.test(pwd)) score++;
    if (/[^a-zA-Z0-9]/.test(pwd)) score++;

    const levels = [
      { text: 'Très faible', color: '#888780' },
      { text: 'Faible', color: '#888780' },
      { text: 'Moyen', color: '#888780' },
      { text: 'Fort', color: '#888780' },
      { text: 'Très fort', color: '#888780' }
    ];

    const level = levels[Math.min(score, levels.length - 1)];
    strengthEl.textContent = `Force : ${level.text}`;
    strengthEl.style.color = level.color;
  }

  if (newPwd) newPwd.addEventListener('input', () => checkPasswordStrength(newPwd.value));

  // ── Masquer les messages lors de la saisie ─────────────
  [currentPwd, newPwd, confirmPwd].forEach(input => {
    if (input) input.addEventListener('input', () => {
      errorEl.style.display = 'none';
      successEl.style.display = 'none';
    });
  });

  // ── Soumission du formulaire ─────────────
  form.addEventListener('submit', async (e) => {
    e.preventDefault();

    // Validation côté client
    if (newPwd.value !== confirmPwd.value) {
      errorEl.textContent = 'Les mots de passe ne correspondent pas';
      errorEl.style.display = 'block';
      return;
    }

    if (newPwd.value.length < 12) {
      errorEl.textContent = 'Le nouveau mot de passe doit contenir au moins 12 caractères';
      errorEl.style.display = 'block';
      return;
    }

    // Désactiver le bouton et afficher le spinner
    submitBtn.disabled = true;
    spinner.style.display = 'inline';

    try {
      // Jeton CSRF obligatoire côté serveur (HMAC de session, TTL 5 min)
      await _refreshCsrfToken();
      const response = await fetch('api/change-password.php', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(_csrfToken ? { 'X-Csrf-Token': _csrfToken } : {})
        },
        body: JSON.stringify({
          current_password: currentPwd.value,
          new_password: newPwd.value,
          confirm_password: confirmPwd.value
        })
      });

      const result = await response.json();

      if (response.ok && result.success) {
        // Succès
        successEl.textContent = result.message || 'Mot de passe modifié avec succès';
        successEl.style.display = 'block';
        form.reset();
        strengthEl.textContent = '';

        // Déconnecter après 2 secondes
        setTimeout(() => {
          sessionStorage.removeItem('nb_admin_session');
          window.location.replace('login.html?changed=1');
        }, 2000);
      } else {
        // Erreur
        errorEl.textContent = result.error || 'Erreur lors du changement de mot de passe';
        errorEl.style.display = 'block';
      }
    } catch (err) {
      errorEl.textContent = 'Erreur de connexion au serveur';
      errorEl.style.display = 'block';
    } finally {
      submitBtn.disabled = false;
      spinner.style.display = 'none';
    }
  });
}

// Initialiser le gestionnaire de mot de passe
initPasswordManager();
