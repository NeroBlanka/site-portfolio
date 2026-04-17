'use strict';

/* ═══════════════════════════════════════
   NERO BLANKA — Page Projet (style Behance)
   ═══════════════════════════════════════ */

/* ── Données CMS chargées depuis le serveur ── */
let _projectCmsData = null;

/* ── Récupère un chemin photo : localStorage → cms-data.json → null ── */
function getPhotoSrc(key) {
  try {
    const local = localStorage.getItem(key);
    if (local) return local;
  } catch (_) {}
  if (_projectCmsData && _projectCmsData[key]) return _projectCmsData[key];
  return null;
}

/* ── Récupère le nombre de mocks depuis cms-data.json ou localStorage ── */
function getMockCount(projectId) {
  const key = 'nb_cms_photo_project_' + projectId + '_mock_count';
  try {
    const local = localStorage.getItem(key);
    if (local) return Math.max(3, parseInt(local));
  } catch (_) {}
  if (_projectCmsData && _projectCmsData[key]) return Math.max(3, parseInt(_projectCmsData[key]));
  return 3;
}

/* ── Échappement HTML — protège contre XSS dans innerHTML ── */
function esc(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#x27;');
}

const PROJECTS = [
  {
    id: '001', num: '001',
    title: 'Identité Visuelle Complète',
    category: 'Branding',
    tags: ['Logo', 'Charte graphique', 'Print'],
    tools: ['Adobe Illustrator', 'Adobe InDesign', 'Photoshop'],
    date: '2025',
    desc: 'Conception d\'un système d\'identité visuelle complet : logotype, palette chromatique, typographie et déclinaisons print/digital.',
    challenge: 'Créer une identité mémorable et intemporelle, aussi efficace en noir et blanc qu\'en couleur, du badge au panneau d\'affichage.',
    solution: 'Un logotype modulaire construit sur une grille stricte, déclinable en plusieurs formats sans perte de lisibilité.',
    heroClass: 'pv-dark',
    heroType: 'logo',
  },
  {
    id: '002', num: '002',
    title: 'Visualisation de Marque 3D',
    category: '3D',
    tags: ['Modélisation', 'Rendu', 'Mockup'],
    tools: ['Blender', 'Cinema 4D', 'Substance Painter'],
    date: '2025',
    desc: 'Mockups 3D réalistes et rendus produit pour amplifier l\'impact visuel d\'une identité de marque sur tous les supports.',
    challenge: 'Donner vie à une identité de marque dans l\'espace tridimensionnel, avec des matériaux et éclairages réalistes.',
    solution: 'Un pipeline de production 3D optimisé, du modèle brut aux rendus finaux retouchés, adaptables à chaque support.',
    heroClass: 'pv-gray',
    heroType: '3d',
  },
  {
    id: '003', num: '003',
    title: 'Direction Artistique IA',
    category: 'IA Générative',
    tags: ['Midjourney', 'Workflow', 'Direction artistique'],
    tools: ['Midjourney', 'Adobe Firefly', 'Photoshop'],
    date: '2025',
    desc: 'Création d\'une série de visuels par IA générative avec direction artistique cohérente et intégration dans une charte de communication.',
    challenge: 'Maintenir une cohérence artistique et une identité de marque forte dans une production générée par IA.',
    solution: 'Un système de prompts structurés et une phase de curation rigoureuse pour garantir cohérence et qualité éditoriale.',
    heroClass: 'pv-dark',
    heroType: 'ia',
  },
  {
    id: '004', num: '004',
    title: 'Supports Print & Digital',
    category: 'Print',
    tags: ['Carte de visite', 'Letterhead', 'Réseaux sociaux'],
    tools: ['Adobe InDesign', 'Illustrator', 'Photoshop'],
    date: '2024',
    desc: 'Conception de carte de visite, letterhead, templates réseaux sociaux et supports de communication unifiés autour d\'une identité forte.',
    challenge: 'Décliner une identité visuelle existante sur une gamme complète de supports print et digital sans perte de cohérence.',
    solution: 'Un système de grilles et de gabarits réutilisables, garantissant la cohérence sur tous les formats et médiums.',
    heroClass: 'pv-light',
    heroType: 'print',
  },
  {
    id: '005', num: '005',
    title: 'Brand Identity System',
    category: 'Branding · Design System',
    tags: ['Logotype', 'Charte graphique', 'Design System', 'Figma', 'Print & Digital'],
    tools: ['Adobe Illustrator', 'Figma', 'Adobe InDesign', 'Photoshop'],
    date: '2026',
    desc: 'La construction complète de l\'identité Nero Blanka — du naming à la charte graphique, en passant par le système de design, les déclinaisons print et digital, et les guidelines d\'utilisation. Un projet fondateur, conçu pour incarner une philosophie autant qu\'une esthétique.',
    challenge: 'Créer un système d\'identité qui incarne la philosophie Nero/Blanka — contraste absolu, intemporalité, universalité — applicable de la carte de visite au format 80×120, en noir et blanc comme en couleur, en Algérie comme à l\'international.',
    solution: 'Un logotype modulaire construit sur grille, une palette de 4 couleurs (Nero #0A0A0A, Blanka #FFFFFF, Gris #888780, Perle #E8E7E2), une typographie unique — Montserrat — et un design system documenté sous Figma avec tokens et composants réutilisables.',
    result: 'Une identité immédiatement reconnaissable. Cohérente sur tous les supports, en noir ou en couleur, du badge au panneau d\'affichage — validée au premier jet, déployée sur l\'ensemble des outils de communication du studio.',
    heroClass: 'pv-dark',
    heroType: 'wide',
  },
  {
    id: '006', num: '006',
    title: 'Fusion 3D & Intelligence Artificielle',
    category: '3D + IA',
    tags: ['3D', 'IA', 'Expérimental'],
    tools: ['Blender', 'Midjourney', 'Runway ML'],
    date: '2025',
    desc: 'Hybridation des workflows 3D et IA générative pour produire des visuels uniques, inimaginables par les méthodes traditionnelles.',
    challenge: 'Trouver un équilibre entre la précision du 3D et l\'organicité de l\'IA pour créer des visuels hybrides cohérents.',
    solution: 'Un workflow itératif alternant phases de modélisation 3D et génération IA, avec des passes de retouche pour harmoniser les deux.',
    heroClass: 'pv-gray',
    heroType: 'ai3d',
  }
];

/* ── Build hero visual HTML ── */
function buildHeroInner(project) {
  switch (project.heroType) {
    case 'logo':
      return `<div class="projet-logo-display pj-hero-logo" data-logo="#ffffff"></div>`;
    case '3d':
      return `<div class="projet-3d-visual pj-scale-3d">
        <div class="cube-3d">
          <div class="face face-front"></div><div class="face face-back"></div>
          <div class="face face-left"></div><div class="face face-right"></div>
          <div class="face face-top"></div><div class="face face-bottom"></div>
        </div>
      </div>`;
    case 'ia':
      return `<div class="projet-ia-visual pj-scale-ia">
        <div class="ia-grid">
          <div class="ia-cell"></div><div class="ia-cell"></div><div class="ia-cell"></div>
          <div class="ia-cell"></div><div class="ia-cell ia-center"></div><div class="ia-cell"></div>
          <div class="ia-cell"></div><div class="ia-cell"></div><div class="ia-cell"></div>
        </div>
      </div>`;
    case 'print':
      return `<div class="projet-print-visual pj-scale-print">
        <div class="print-card-mock">
          <div class="pcm-recto"><div class="pcm-logo" data-logo="#0a0a0a"></div></div>
          <div class="pcm-verso"></div>
        </div>
      </div>`;
    case 'wide':
      return `<div class="projet-wide-content">
        <div class="pwc-text">
          <div class="pwc-label">Projet phare · 2026</div>
          <div class="pwc-title">Brand Identity<br>System</div>
          <div class="pwc-desc">Identité visuelle complète — logo, palette, typographie, charte graphique et design system livré sous Figma.</div>
        </div>
        <div class="pwc-charter">
          <div class="pwc-charter-logos">
            <div class="pcl-tile pcl-dark">
              <div class="pcl-logo" data-logo="#ffffff"></div>
              <div class="pcl-tag">Version noire</div>
            </div>
            <div class="pcl-tile pcl-light">
              <div class="pcl-logo" data-logo="#0a0a0a"></div>
              <div class="pcl-tag pcl-tag--dark">Version blanche</div>
            </div>
          </div>
          <div class="pwc-charter-palette">
            <div class="pcp-swatch" style="background:#0a0a0a;border:0.5px solid rgba(255,255,255,0.1)">
              <div class="pcp-name">Nero</div><div class="pcp-hex">#0A0A0A</div>
            </div>
            <div class="pcp-swatch pcp-light" style="background:#ffffff">
              <div class="pcp-name">Blanka</div><div class="pcp-hex">#FFFFFF</div>
            </div>
            <div class="pcp-swatch" style="background:#888780">
              <div class="pcp-name">Gris</div><div class="pcp-hex">#888780</div>
            </div>
            <div class="pcp-swatch pcp-light" style="background:#e8e7e2">
              <div class="pcp-name">Perle</div><div class="pcp-hex">#E8E7E2</div>
            </div>
          </div>
          <div class="pwc-charter-type">
            <div class="pct-left">
              <div class="pct-family">Montserrat</div>
              <div class="pct-weights">
                <span style="font-weight:300">Light</span>
                <span style="font-weight:700">Bold</span>
                <span style="font-weight:900">Black</span>
              </div>
            </div>
            <div class="pct-sample">Aa</div>
          </div>
        </div>
      </div>`;
    case 'ai3d':
      return `<div class="projet-ai3d-visual" style="position:relative;width:100%;height:100%;display:flex;align-items:center;justify-content:center;">
        <div class="grid-pattern"></div>
        <div class="ai3d-text" style="font-size:120px;letter-spacing:-6px;">AI<span>+</span>3D</div>
      </div>`;
    default:
      return '';
  }
}

/* ── Build showcase mini-visual (same types, smaller) ── */
function buildShowcaseItem(heroType, bgClass) {
  return `<div class="pj-showcase-item ${bgClass}">${buildHeroInner({ heroType })}</div>`;
}

/* ── Build content stream ── */
function buildStream(project) {
  const isDark = project.heroClass === 'pv-dark';
  const isLight = project.heroClass === 'pv-light';
  const bgAlt = isDark ? 'pv-dark' : isLight ? 'pv-light' : 'pv-gray';

  return `
    <!-- Brief -->
    <div class="pj-block">
      <div class="pj-block-label">Le projet</div>
      <p class="pj-block-desc">${esc(project.desc)}</p>
    </div>

    <!-- Challenge / Solution -->
    <div class="pj-two-col">
      <div class="pj-col">
        <div class="pj-block-label">Le challenge</div>
        <p>${esc(project.challenge)}</p>
      </div>
      <div class="pj-col">
        <div class="pj-block-label">La solution</div>
        <p>${esc(project.solution)}</p>
      </div>
    </div>

    <!-- Full-bleed showcase -->
    <div class="pj-bleed ${project.heroClass} pj-showcase-full" id="pjShowcaseFull">
      ${buildHeroInner(project)}
    </div>

    <!-- Mockup grid -->
    <div class="pj-block-label" style="margin-top:48px">Aperçu des livrables</div>
    <div class="pj-mock-grid" id="pjMockGrid">
      ${(() => {
        const cnt = getMockCount(project.id);
        return Array.from({length: cnt}, (_, i) =>
          `<div class="pj-showcase-item ${bgAlt}" id="pjMock${i+1}">${buildHeroInner({heroType:project.heroType})}</div>`
        ).join('');
      })()}
    </div>

    <!-- Result block -->
    <div class="pj-result">
      <div class="pj-result-label">Résultat</div>
      <p class="pj-result-text">${esc(project.result) || 'Une identité cohérente, livrée en formats print et digital, prête à être déployée sur l\'ensemble des supports de communication.'}</p>
    </div>
  `;
}

/* ── Build sidebar HTML ── */
function buildSidebar(project) {
  const toolsHTML = project.tools.map(t => `<span class="pj-tool">${esc(t)}</span>`).join('');
  const tagsHTML  = project.tags.map(t => `<span class="pj-tag">${esc(t)}</span>`).join('');
  return `
    <div class="pj-meta-block">
      <div class="pj-meta-label">Catégorie</div>
      <div class="pj-meta-val">${esc(project.category)}</div>
    </div>
    <div class="pj-meta-block">
      <div class="pj-meta-label">Année</div>
      <div class="pj-meta-val">${esc(project.date)}</div>
    </div>
    <div class="pj-meta-block">
      <div class="pj-meta-label">Outils</div>
      <div class="pj-tools-list">${toolsHTML}</div>
    </div>
    <div class="pj-meta-block">
      <div class="pj-meta-label">Livrables</div>
      <div class="pj-tags-list">${tagsHTML}</div>
    </div>
    <a href="index.html#contact" class="pj-cta-btn">
      Démarrer un projet similaire
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M5 12h14M12 5l7 7-7 7"/></svg>
    </a>
  `;
}

/* ── Build "Next project" section ── */
function buildNext(current, all) {
  const idx  = all.findIndex(p => p.id === current.id);
  const next = all[(idx + 1) % all.length];
  // Valider l'id pour l'href (alphanumérique uniquement)
  const safeId = /^[a-zA-Z0-9_-]{1,40}$/.test(next.id) ? next.id : '';
  return `
    <div class="pj-next-inner">
      <div class="pj-next-label">Projet suivant</div>
      <div class="pj-next-num">${esc(next.num)}</div>
      <h2 class="pj-next-title">${esc(next.title)}</h2>
      <a href="project.html?id=${esc(safeId)}" class="pj-next-link">
        Voir le projet
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M5 12h14M12 5l7 7-7 7"/></svg>
      </a>
    </div>
    <div class="pj-next-visual ${next.heroClass}">
      ${buildHeroInner(next)}
    </div>
  `;
}

/* ── Normalize un projet (API ou localStorage) ── */
const HERO_CLASS_MAP = { logo:'pv-dark', '3d':'pv-gray', ia:'pv-dark', print:'pv-light', wide:'pv-dark', ai3d:'pv-gray' };

function normalizeProject(p) {
  const heroType = p.heroType || p.hero_type || 'logo';
  return {
    id:        p.id || '001',
    num:       p.num || '001',
    title:     p.title || 'Projet',
    category:  p.categoryDisplay || p.category_display || p.category || '',
    tags:      typeof p.tags === 'string'
                 ? p.tags.split(',').map(t => t.trim()).filter(Boolean)
                 : (Array.isArray(p.tags) ? p.tags : []),
    tools:     typeof p.tools === 'string'
                 ? p.tools.split(',').map(t => t.trim()).filter(Boolean)
                 : (Array.isArray(p.tools) ? p.tools : []),
    date:      p.date || '2025',
    desc:      p.desc || p.description || '',
    challenge: p.challenge || '',
    solution:  p.solution || '',
    result:    p.result || '',
    heroType:  heroType,
    heroClass: p.heroClass || p.hero_class || HERO_CLASS_MAP[heroType] || 'pv-dark',
  };
}

/* ── Charger depuis l'API DB ── */
async function loadApiProjects() {
  try {
    const controller = new AbortController();
    const timeoutId  = setTimeout(() => controller.abort(), 4000);
    const res = await fetch('api/projects.php', {
      signal: controller.signal,
      headers: { 'Accept': 'application/json' }
    });
    clearTimeout(timeoutId);
    if (!res.ok) return null;
    const list = await res.json();
    if (!Array.isArray(list) || !list.length) return null;
    return list.map(normalizeProject);
  } catch (e) { return null; }
}

/* ── Charger depuis localStorage (fallback) ── */
function loadStorageProjects() {
  try {
    const raw = localStorage.getItem('nb_cms_data');
    if (!raw) return null;
    const d = JSON.parse(raw);
    if (!Array.isArray(d._projects) || !d._projects.length) return null;
    return d._projects.map(normalizeProject);
  } catch (e) { return null; }
}

/* ═══════════════════════════════════════
   LIGHTBOX
═══════════════════════════════════════ */
function initLightbox() {
  // Collect all real <img> on the page (hero photo, showcase, mock grid)
  const imgs = Array.from(document.querySelectorAll(
    '#pjHero img, #pjShowcaseFull img, .pj-mock-grid img'
  ));
  if (!imgs.length) return;

  // Build overlay
  const overlay = document.createElement('div');
  overlay.className = 'lb-overlay' + (imgs.length === 1 ? ' lb-single' : '');
  overlay.setAttribute('role', 'dialog');
  overlay.setAttribute('aria-modal', 'true');
  overlay.setAttribute('aria-label', 'Galerie images');
  overlay.innerHTML = `
    <div class="lb-img-wrap" id="lbWrap">
      <img id="lbImg" src="data:," alt="">
    </div>
    <button class="lb-btn lb-close" id="lbClose" aria-label="Fermer">
      <svg viewBox="0 0 24 24"><path d="M18 6L6 18M6 6l12 12"/></svg>
    </button>
    <button class="lb-btn lb-arrow lb-prev" id="lbPrev" aria-label="Image précédente">
      <svg viewBox="0 0 24 24"><path d="M19 12H5M12 19l-7-7 7-7"/></svg>
    </button>
    <button class="lb-btn lb-arrow lb-next" id="lbNext" aria-label="Image suivante">
      <svg viewBox="0 0 24 24"><path d="M5 12h14M12 5l7 7-7 7"/></svg>
    </button>
    <div class="lb-counter" id="lbCounter"></div>
  `;
  document.body.appendChild(overlay);

  const lbImg     = overlay.querySelector('#lbImg');
  const lbCounter = overlay.querySelector('#lbCounter');
  let current = 0;
  let isOpen  = false;

  function show(idx) {
    current = ((idx % imgs.length) + imgs.length) % imgs.length;
    lbImg.classList.remove('lb-loaded');
    lbImg.onload = () => lbImg.classList.add('lb-loaded');
    lbImg.src = imgs[current].src;
    lbImg.alt = imgs[current].alt || '';
    lbCounter.textContent = (current + 1) + ' / ' + imgs.length;
  }

  function open(idx) {
    isOpen = true;
    overlay.classList.add('is-open');
    document.body.style.overflow = 'hidden';
    show(idx);
    overlay.querySelector('#lbClose').focus();
  }

  function close() {
    isOpen = false;
    overlay.classList.remove('is-open');
    document.body.style.overflow = '';
  }

  // Make each image clickable
  imgs.forEach((img, i) => {
    img.classList.add('lb-trigger');
    img.addEventListener('click', (e) => { e.stopPropagation(); open(i); });
  });

  // Buttons
  overlay.querySelector('#lbClose').addEventListener('click', close);
  overlay.querySelector('#lbPrev').addEventListener('click', (e) => { e.stopPropagation(); show(current - 1); });
  overlay.querySelector('#lbNext').addEventListener('click', (e) => { e.stopPropagation(); show(current + 1); });

  // Click backdrop → close; click image → no close
  overlay.addEventListener('click', (e) => { if (e.target === overlay) close(); });
  overlay.querySelector('#lbWrap').addEventListener('click', (e) => e.stopPropagation());

  // Keyboard navigation
  document.addEventListener('keydown', (e) => {
    if (!isOpen) return;
    if (e.key === 'Escape')     close();
    if (e.key === 'ArrowLeft')  show(current - 1);
    if (e.key === 'ArrowRight') show(current + 1);
  });

  // Swipe (mobile)
  let touchX = 0;
  overlay.addEventListener('touchstart', (e) => { touchX = e.touches[0].clientX; }, { passive: true });
  overlay.addEventListener('touchend',   (e) => {
    const dx = e.changedTouches[0].clientX - touchX;
    if (Math.abs(dx) > 50) dx < 0 ? show(current + 1) : show(current - 1);
  });
}

/* ── Main init ── */
document.addEventListener('DOMContentLoaded', async () => {
  const params = new URLSearchParams(window.location.search);
  const id     = params.get('id') || 'p1';

  // Charger cms-data.json pour les photos (visible sur tous les navigateurs)
  try {
    const ctrl = new AbortController();
    const tid  = setTimeout(() => ctrl.abort(), 5000);
    const res  = await fetch('cms-data.json', { signal: ctrl.signal, cache: 'no-cache' });
    clearTimeout(tid);
    if (res.ok) {
      const raw = await res.json();
      if (raw && typeof raw === 'object') _projectCmsData = raw;
    }
  } catch (_) {}

  // API DB en priorité → cms-data.json → localStorage → hardcoded PROJECTS
  const allProjects = (await loadApiProjects())
    || (_projectCmsData && Array.isArray(_projectCmsData._projects) && _projectCmsData._projects.length ? _projectCmsData._projects.map(normalizeProject) : null)
    || loadStorageProjects()
    || PROJECTS;
  const project = allProjects.find(p => p.id === id) || allProjects[0];

  // Page title
  document.title = `${project.title} · Nero Blanka Design`;

  // ── SEO : balises dynamiques par projet ──
  (function injectSeo() {
    const BASE      = 'https://neroblanka.com';
    const pageUrl   = BASE + '/project.html?id=' + project.id;
    const photoKey  = 'nb_cms_photo_project_' + project.id;
    const photoSrc  = getPhotoSrc(photoKey);
    const ogImage   = photoSrc && photoSrc.startsWith('uploads/')
                    ? BASE + '/' + photoSrc
                    : BASE + '/images/og-image.jpg';
    const desc      = project.desc
                    ? project.desc.substring(0, 155)
                    : 'Projet de design graphique & branding par Nadir Allek — Nero Blanka Design.';

    function setMeta(sel, attr, val) {
      let el = document.head.querySelector(sel);
      if (!el) { el = document.createElement('meta'); document.head.appendChild(el); }
      el.setAttribute(attr, val);
    }

    // Balises classiques
    setMeta('meta[name="description"]',        'content', desc);
    setMeta('meta[name="keywords"]',           'name',    'name');
    setMeta('meta[name="keywords"]',           'content', [project.categoryDisplay, project.tags, 'design graphique', 'branding', 'Nero Blanka', 'Nadir Allek'].filter(Boolean).join(', '));

    // Canonical
    let canonical = document.head.querySelector('link[rel="canonical"]');
    if (!canonical) { canonical = document.createElement('link'); canonical.rel = 'canonical'; document.head.appendChild(canonical); }
    canonical.href = pageUrl;

    // Open Graph
    setMeta('meta[property="og:title"]',       'content', project.title + ' · Nero Blanka Design');
    setMeta('meta[property="og:description"]', 'content', desc);
    setMeta('meta[property="og:url"]',         'content', pageUrl);
    setMeta('meta[property="og:image"]',       'content', ogImage);

    // Twitter Card
    setMeta('meta[name="twitter:title"]',       'content', project.title + ' · Nero Blanka Design');
    setMeta('meta[name="twitter:description"]', 'content', desc);
    setMeta('meta[name="twitter:image"]',       'content', ogImage);

    // JSON-LD CreativeWork
    const schema = document.getElementById('projectSchema');
    if (schema) {
      schema.textContent = JSON.stringify({
        '@context': 'https://schema.org',
        '@type': 'CreativeWork',
        'name': project.title,
        'description': desc,
        'url': pageUrl,
        'image': ogImage,
        'datePublished': project.date || '2025',
        'keywords': project.tags || '',
        'genre': project.categoryDisplay || '',
        'creator': { '@type': 'Person', 'name': 'Nadir Allek', 'url': BASE },
        'publisher': { '@type': 'Organization', 'name': 'Nero Blanka Design', 'url': BASE }
      });
    }
  })();

  // Header
  const navNum   = document.getElementById('pjNavNum');
  const navTitle = document.getElementById('pjNavTitle');
  if (navNum)   navNum.textContent   = project.num;
  if (navTitle) navTitle.textContent = project.title;

  // Meta bar
  const metaCat   = document.getElementById('pjMetaCategory');
  const metaDate  = document.getElementById('pjMetaDate');
  const metaTools = document.getElementById('pjMetaTools');
  if (metaCat)   metaCat.textContent   = project.category;
  if (metaDate)  metaDate.textContent  = project.date;
  if (metaTools) metaTools.textContent = project.tools.slice(0, 2).join(' · ');

  // Hero — photo uploaded via admin, sinon CSS art
  const hero = document.getElementById('pjHero');
  if (hero) {
    hero.className = 'pj-hero ' + project.heroClass;
    const projectPhoto = getPhotoSrc('nb_cms_photo_project_' + project.id);
    if (projectPhoto) {
      const img = document.createElement('img');
      img.src = projectPhoto;
      img.alt = project.title;
      img.style.cssText = 'width:100%;height:100%;object-fit:cover;display:block;';
      hero.appendChild(img);
    } else {
      hero.innerHTML = buildHeroInner(project);
    }
  }

  // Content stream
  const content = document.getElementById('pjContent');
  if (content) {
    content.innerHTML = buildStream(project);

    // Apply showcase full-bleed photo
    const showcaseFull = document.getElementById('pjShowcaseFull');
    const showcasePhoto = getPhotoSrc('nb_cms_photo_project_' + project.id + '_showcase');
    if (showcaseFull && showcasePhoto) {
      const img = document.createElement('img');
      img.src = showcasePhoto; img.alt = project.title;
      img.style.cssText = 'width:100%;height:100%;object-fit:cover;display:block;';
      showcaseFull.innerHTML = ''; showcaseFull.appendChild(img);
    }

    // Apply mock grid photos
    const mockCount = getMockCount(project.id);
    Array.from({length: mockCount}, (_, i) => i + 1).forEach(i => {
      const mockEl   = document.getElementById('pjMock' + i);
      const mockPhoto = getPhotoSrc('nb_cms_photo_project_' + project.id + '_mock' + i);
      if (mockEl && mockPhoto) {
        const img = document.createElement('img');
        img.src = mockPhoto; img.alt = project.title;
        img.style.cssText = 'width:100%;height:100%;object-fit:cover;display:block;';
        mockEl.innerHTML = ''; mockEl.appendChild(img);
      }
    });
  }

  // Sidebar
  const sidebar = document.getElementById('pjSidebar');
  if (sidebar) sidebar.innerHTML = buildSidebar(project);

  // Next project
  const nextSec = document.getElementById('pjNext');
  if (nextSec) nextSec.innerHTML = buildNext(project, allProjects);

  // Re-run logo injection for dynamically added data-logo elements
  if (typeof initLogos === 'function') initLogos();
  if (typeof initCursor === 'function') initCursor();

  // Lightbox — init after all images are in the DOM
  initLightbox();

  // Re-appliquer le titre projet en dernier (cms.js peut l'avoir écrasé avec meta.title global)
  document.title = `${project.title} · Nero Blanka Design`;
});
