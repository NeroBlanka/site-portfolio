'use strict';

/* ═══════════════════════════════════════
   NERO BLANKA — Page Projet · Marketplace Storefront
   ═══════════════════════════════════════ */

/* ── CMS data ── */
let _projectCmsData = null;

function getPhotoSrc(key) {
  try { const local = localStorage.getItem(key); if (local) return local; } catch (_) {}
  if (_projectCmsData && _projectCmsData[key]) return _projectCmsData[key];
  return null;
}

function getMockCount(projectId) {
  const prefix = 'nb_cms_photo_project_' + projectId + '_mock';
  const counts = [3];
  const addCount = value => {
    const count = Number.parseInt(value, 10);
    if (Number.isFinite(count)) counts.push(Math.min(50, Math.max(3, count)));
  };
  try {
    addCount(localStorage.getItem(prefix + '_count'));
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key && key.startsWith(prefix) && /^\d+$/.test(key.slice(prefix.length))) {
        addCount(key.slice(prefix.length));
      }
    }
  } catch (_) {}
  if (_projectCmsData) {
    addCount(_projectCmsData[prefix + '_count']);
    Object.keys(_projectCmsData).forEach(key => {
      if (key.startsWith(prefix) && /^\d+$/.test(key.slice(prefix.length))) {
        addCount(key.slice(prefix.length));
      }
    });
  }
  return Math.max(...counts);
}

function esc(str) {
  return String(str || '').replace(/&/g, '&amp;').replace(/</g, '&lt;')
    .replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#x27;');
}

/* Variante WebP 800 px générée à côté du JPEG d'origine. */
function webpVariant(src) {
  return /\.jpe?g$/i.test(src) ? src.replace(/\.jpe?g$/i, '-800.webp') : src;
}

/* <picture> avec source WebP et repli JPEG. */
function picTag(src, alt, width, height, extra) {
  const webp = webpVariant(src);
  const source = webp !== src ? '<source srcset="' + esc(webp) + '" type="image/webp">' : '';
  return '<picture>' + source + '<img src="' + esc(src) + '" alt="' + esc(alt) +
    '"' + (extra ? ' ' + extra : '') + ' width="' + width + '" height="' + height + '"></picture>';
}

/* ── Brand-system previews: real logo, palette and type, not repeated empty mockups. ── */
function buildBrandDeliverables() {
  const previews = [
    { name: 'Logotype', kind: 'logo', html: '<div class="pj-brand-logo" data-logo="#ffffff"></div><span>Nero Blanka Design</span>' },
    { name: 'Palette', kind: 'palette', html: '<div class="pj-brand-colors"><div style="background:#0a0a0a;color:#fff">Nero<small>#0A0A0A</small></div><div style="background:#fff;color:#0a0a0a">Blanka<small>#FFFFFF</small></div><div style="background:#888780;color:#0a0a0a">Gris<small>#888780</small></div><div style="background:#e8e7e2;color:#0a0a0a">Perle<small>#E8E7E2</small></div></div>' },
    { name: 'Typographie', kind: 'type', html: '<strong class="pj-brand-sample">Aa</strong><span>Montserrat</span><small>Light · Bold · Black</small>' }
  ];
  return previews.map(p => `<div class="pj-product pj-system-preview"><div class="pj-product-visual pj-brand-preview pj-brand-preview--${p.kind}">${p.html}</div><div class="pj-product-info"><div class="pj-product-name">${p.name}</div><div class="pj-product-type">Élément du système graphique</div></div></div>`).join('');
}

/* ── Build hero visual ── */
function buildHeroInner(project) {
  switch (project.heroType) {
    case 'logo':
      return `<div class="projet-logo-display" data-logo="#1a1a1a"></div>`;
    case '3d':
      return `<div class="projet-3d-visual">
        <div class="cube-3d"><div class="face face-front"></div><div class="face face-back"></div><div class="face face-left"></div><div class="face face-right"></div><div class="face face-top"></div><div class="face face-bottom"></div></div>
      </div>`;
    case 'ia':
      return `<div class="projet-ia-visual">
        <div class="ia-grid"><div class="ia-cell"></div><div class="ia-cell"></div><div class="ia-cell"></div><div class="ia-cell"></div><div class="ia-cell ia-center"></div><div class="ia-cell"></div><div class="ia-cell"></div><div class="ia-cell"></div><div class="ia-cell"></div></div>
      </div>`;
    case 'print':
      return `<div class="projet-print-visual">
        <div class="print-card-mock"><div class="pcm-recto"><div class="pcm-logo" data-logo="#0a0a0a"></div></div><div class="pcm-verso"></div></div>
      </div>`;
    case 'wide':
      return `<div class="projet-wide-content pj-brand-board">
        <div class="pwc-text">
          <div class="pwc-label">Projet phare · 2026</div>
          <div class="pwc-title">Brand Identity System</div>
          <div class="pwc-desc">Identité visuelle complète — logo, palette, typographie, charte graphique et design system livré sous Figma.</div>
        </div>
        <div class="pwc-charter">
          <div class="pwc-charter-logos">
            <div class="pcl-tile pcl-dark"><div class="pcl-logo" data-logo="#ffffff"></div><div class="pcl-tag">Version noire</div></div>
            <div class="pcl-tile pcl-light"><div class="pcl-logo" data-logo="#0a0a0a"></div><div class="pcl-tag pcl-tag--dark">Version blanche</div></div>
          </div>
          <div class="pwc-charter-palette">
            <div class="pcp-swatch" style="background:#0a0a0a;border:0.5px solid rgba(255,255,255,0.1)"><div class="pcp-name">Nero</div><div class="pcp-hex">#0A0A0A</div></div>
            <div class="pcp-swatch pcp-light" style="background:#ffffff"><div class="pcp-name">Blanka</div><div class="pcp-hex">#FFFFFF</div></div>
            <div class="pcp-swatch" style="background:#888780"><div class="pcp-name">Gris</div><div class="pcp-hex">#888780</div></div>
            <div class="pcp-swatch pcp-light" style="background:#e8e7e2"><div class="pcp-name">Perle</div><div class="pcp-hex">#E8E7E2</div></div>
          </div>
          <div class="pwc-charter-type">
            <div class="pct-left"><div class="pct-family">Montserrat</div><div class="pct-weights"><span style="font-weight:300">Light</span><span style="font-weight:700">Bold</span><span style="font-weight:900">Black</span></div></div>
            <div class="pct-sample">Aa</div>
          </div>
        </div>
      </div>`;
    case 'ai3d':
      return `<div class="projet-ai3d-visual" style="position:relative;width:100%;height:100%;display:flex;align-items:center;justify-content:center;">
        <div class="grid-pattern"></div>
        <div class="ai3d-text" style="font-size:100px;letter-spacing:-6px;">AI<span>+</span>3D</div>
      </div>`;
    default:
      return '';
  }
}

const LIVRABLE_NAMES = {
  logo:  ['Logotype', 'Charte graphique', 'Print', 'Déclinaison digital', 'Signalétique', 'Packaging', 'Papeterie', 'Réseaux sociaux', 'Animations', 'Guide d’utilisation', 'Supports web', 'Merchandising', 'Édition'],
  '3d':  ['Modèle 3D', 'Rendus', 'Assets', 'Vue d’ensemble', 'Détail technique', 'Aménagement', 'Éclairage', 'Textures', 'Animations 3D', 'Vues annexes', 'Mise en situation', 'Déclinaisons', 'Présentation'],
  ia:    ['Interface UI', 'Prototype', 'Design System', 'Écrans mobile', 'Écrans desktop', 'Composants', 'States & toasts', 'Accessibilité', 'Micro-interactions', 'Sitemap', 'Wireframes', 'Tests utilisateurs', 'Handoff'],
  print: ['Carte de visite', 'Flyer', 'Brochure', 'Affiche', 'Catalogue', 'Plaquette', 'Roll-up', 'Goodies', 'Invitations', 'Carton d’invitation', 'Menu', 'Rapport annuel', 'Dossier de presse'],
  wide:  ['Logo', 'Palette', 'Typographie', 'Design system', 'Applications', 'Signalétique', 'Packaging', 'Print', 'Digital', 'Brand book', 'Merchandising', 'Événementiel', 'Extensions'],
  ai3d:  ['Scene IA', 'Rendu 3D', 'Vidéo', 'Concept art', 'Explorations', 'Modélisation', 'Texturing', 'Compositing', 'Motion design', 'Vues 360', 'Éclairage studio', 'Post-production', 'Résolution finale'],
};

/* ═══════════════════════════════════════
   NAV — scroll shadow
═══════════════════════════════════════ */
function initNavScroll() {
  const nav = document.getElementById('pjNav');
  if (!nav) return;
  const onScroll = () => nav.classList.toggle('is-scrolled', window.scrollY > 10);
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();
}

/* ═══════════════════════════════════════
   LIGHTBOX — images + CSS art produits
═══════════════════════════════════════ */
function initLightbox() {
  const imgs = Array.from(document.querySelectorAll(
    '#pjHeroImage img, .pj-gallery-item img, .pj-products img'
  ));
  /* Produits CSS art (pas d'image) */
  const cssProducts = Array.from(document.querySelectorAll('.pj-product'))
    .filter(el => !el.querySelector('img'));

  if (!imgs.length && !cssProducts.length) return;

  const overlay = document.createElement('div');
  overlay.className = 'lb-overlay' + (imgs.length + cssProducts.length <= 1 ? ' lb-single' : '');
  overlay.setAttribute('role', 'dialog');
  overlay.setAttribute('aria-modal', 'true');
  overlay.setAttribute('aria-label', 'Vue agrandie');
  overlay.innerHTML = `
    <div class="lb-img-wrap" id="lbWrap"></div>
    <button class="lb-btn lb-close" id="lbClose" aria-label="Fermer"><svg viewBox="0 0 24 24"><path d="M18 6L6 18M6 6l12 12"/></svg></button>
    <button class="lb-btn lb-arrow lb-prev" id="lbPrev" aria-label="Précédent"><svg viewBox="0 0 24 24"><path d="M19 12H5M12 19l-7-7 7-7"/></svg></button>
    <button class="lb-btn lb-arrow lb-next" id="lbNext" aria-label="Suivant"><svg viewBox="0 0 24 24"><path d="M5 12h14M12 5l7 7-7 7"/></svg></button>
    <div class="lb-counter" id="lbCounter"></div>
    <div class="lb-name" id="lbName"></div>
  `;
  document.body.appendChild(overlay);

  const lbWrap   = overlay.querySelector('#lbWrap');
  const lbCounter = overlay.querySelector('#lbCounter');
  const lbName    = overlay.querySelector('#lbName');
  let current = 0, isOpen = false;

  /* Tous les éléments cliquables: images + CSS art */
  const allItems = [];

  imgs.forEach(img => {
    allItems.push({ type: 'img', el: img, src: img.src, alt: img.alt || '', name: '' });
  });
  cssProducts.forEach(card => {
    const vis = card.querySelector('.pj-product-visual');
    const nameEl = card.querySelector('.pj-product-name');
    allItems.push({
      type: 'css',
      el: card,
      src: null,
      alt: '',
      name: nameEl ? nameEl.textContent : '',
      html: vis ? vis.innerHTML : '',
      visualClass: vis ? vis.className : '',
    });
  });

  function show(idx) {
    current = ((idx % allItems.length) + allItems.length) % allItems.length;
    const item = allItems[current];
    lbWrap.innerHTML = '';
    if (item.type === 'img') {
      const img = document.createElement('img');
      img.src = item.src;
      img.alt = item.alt;
      img.id = 'lbImg';
      if (img.complete) {
        img.classList.add('lb-loaded');
      } else {
        img.onload = () => img.classList.add('lb-loaded');
      }
      lbWrap.appendChild(img);
    } else {
      /* CSS art en grand */
      const container = document.createElement('div');
      container.className = 'lb-css-art ' + item.visualClass;
      container.innerHTML = item.html;
      lbWrap.appendChild(container);
      if (typeof initLogos === 'function') initLogos(container);
    }
    lbCounter.textContent = (current + 1) + ' / ' + allItems.length;
    lbName.textContent = item.name || item.alt || '';
  }
  function open(idx) { isOpen = true; overlay.classList.add('is-open'); document.body.style.overflow = 'hidden'; show(idx); overlay.querySelector('#lbClose').focus(); }
  function close() { isOpen = false; overlay.classList.remove('is-open'); document.body.style.overflow = ''; lbWrap.innerHTML = ''; }

  /* Attacher les clicks */
  imgs.forEach((img, i) => {
    img.classList.add('lb-trigger');
    img.addEventListener('click', (e) => { e.stopPropagation(); open(i); });
  });
  cssProducts.forEach((card, i) => {
    const idx = imgs.length + i;
    card.style.cursor = 'zoom-in';
    card.classList.add('lb-trigger');
    card.addEventListener('click', (e) => { e.stopPropagation(); open(idx); });
  });

  overlay.querySelector('#lbClose').addEventListener('click', close);
  overlay.querySelector('#lbPrev').addEventListener('click', (e) => { e.stopPropagation(); show(current - 1); });
  overlay.querySelector('#lbNext').addEventListener('click', (e) => { e.stopPropagation(); show(current + 1); });
  overlay.addEventListener('click', (e) => { if (e.target === overlay) close(); });
  lbWrap.addEventListener('click', (e) => e.stopPropagation());
  document.addEventListener('keydown', (e) => {
    if (!isOpen) return;
    if (e.key === 'Escape') close();
    if (e.key === 'ArrowLeft') show(current - 1);
    if (e.key === 'ArrowRight') show(current + 1);
  });
  let touchX = 0;
  overlay.addEventListener('touchstart', (e) => { touchX = e.touches[0].clientX; }, { passive: true });
  overlay.addEventListener('touchend', (e) => { const dx = e.changedTouches[0].clientX - touchX; if (Math.abs(dx) > 50) dx < 0 ? show(current + 1) : show(current - 1); });
}

/* ═══════════════════════════════════════
   NORMALIZE + LOAD
═══════════════════════════════════════ */
/* Attribution : projets réalisés au sein de l'agence Ubik Communication.
   Le champ `credit` du CMS fait foi ; cette table sert de repli quand l'API
   projets ne renvoie pas encore la colonne. */
const CREDIT_BY_ID = {
  p1: 'ubik', p2: 'ubik', p3: 'ubik', p4: 'ubik', p6: 'ubik',
  p1775071542498: 'ubik', p1775075695185: 'ubik', p1775076586341: 'ubik',
  p1775081060728: 'ubik', p1775083116572: 'ubik', p1775088850052: 'ubik',
  p5: 'interne',
  p1775086307905: 'freelance', p1775087972203: 'freelance', p1775088552306: 'freelance'
};

/* Projets dont les visuels sont des concepts, non produits à ce jour. */
const STATUS_BY_ID = { p2: 'concept', p1775071542498: 'concept' };

function normalizeProject(p) {
  const heroType = p.heroType || p.hero_type || 'logo';
  return {
    id: p.id || '001', num: p.num || '001', title: p.title || 'Projet',
    category: p.categoryDisplay || p.category_display || p.category || '',
    tags: typeof p.tags === 'string' ? p.tags.split(',').map(t => t.trim()).filter(Boolean) : (Array.isArray(p.tags) ? p.tags : []),
    tools: typeof p.tools === 'string' ? p.tools.split(',').map(t => t.trim()).filter(Boolean) : (Array.isArray(p.tools) ? p.tools : []),
    date: p.date || '2025', desc: p.desc || p.description || '',
    challenge: p.challenge || '', solution: p.solution || '', result: p.result || '',
    heroType,
    heroClass: p.heroClass || p.hero_class || '',
    credit: p.credit || CREDIT_BY_ID[p.id] || 'freelance',
    status: p.status || STATUS_BY_ID[p.id] || 'livre',
  };
}

async function loadApiProjects() {
  try {
    const ctrl = new AbortController();
    const tid = setTimeout(() => ctrl.abort(), 4000);
    const res = await fetch('/api/projects.php', { signal: ctrl.signal, headers: { 'Accept': 'application/json' } });
    clearTimeout(tid);
    if (!res.ok) return null;
    const list = await res.json();
    if (!Array.isArray(list) || !list.length) return null;
    return list.map(normalizeProject);
  } catch (_) { return null; }
}

function loadStorageProjects() {
  try {
    const raw = localStorage.getItem('nb_cms_data');
    if (!raw) return null;
    const d = JSON.parse(raw);
    if (!Array.isArray(d._projects) || !d._projects.length) return null;
    return d._projects.map(normalizeProject);
  } catch (_) { return null; }
}

async function loadDeployedProjects() {
  try {
    const ctrl = new AbortController();
    const tid  = setTimeout(() => ctrl.abort(), 4000);
    const res  = await fetch('/projects.json', { signal: ctrl.signal, cache: 'no-cache', headers: { 'Accept': 'application/json' } });
    clearTimeout(tid);
    if (!res.ok) return null;
    const list = await res.json();
    return Array.isArray(list) && list.length ? list : null;
  } catch (_) { return null; }
}

function mergeProjectLists(base, overrides) {
  const overs = new Map();
  (overrides || []).forEach(o => { if (o && o.id != null) overs.set(String(o.id), o); });
  const seen = new Set();
  const out  = [];
  (base || []).forEach(p => {
    if (!p || p.id == null) { out.push(p); return; }
    const k = String(p.id);
    out.push(overs.has(k) ? overs.get(k) : p);
    seen.add(k);
  });
  (overrides || []).forEach(o => {
    if (o && o.id != null && !seen.has(String(o.id))) { out.push(o); seen.add(String(o.id)); }
  });
  return out;
}

/* ═══════════════════════════════════════
   MAIN INIT
═══════════════════════════════════════ */
document.addEventListener('DOMContentLoaded', async () => {
  const params = new URLSearchParams(window.location.search);
  const id = params.get('id') || 'p1';

  // Load cms-data.json
  try {
    const ctrl = new AbortController();
    const tid = setTimeout(() => ctrl.abort(), 5000);
    const res = await fetch('/cms-data.json', { signal: ctrl.signal, cache: 'no-cache' });
    clearTimeout(tid);
    if (res.ok) { const raw = await res.json(); if (raw && typeof raw === 'object') _projectCmsData = raw; }
  } catch (_) {}

  // API → projects.json (base déployée + overrides cms-data) → cms-data → localStorage
  const deployed = await loadDeployedProjects();
  let mergedProjects = null;
  if (deployed) {
    const tombstones = (_projectCmsData && Array.isArray(_projectCmsData._projectsDeleted)) ? _projectCmsData._projectsDeleted.map(String) : [];
    const cmsList    = (_projectCmsData && Array.isArray(_projectCmsData._projects))
      ? _projectCmsData._projects.filter(o => o && !tombstones.includes(String(o.id)))
      : [];
    const base       = deployed.filter(p => p && !tombstones.includes(String(p.id)));
    mergedProjects   = mergeProjectLists(base, cmsList);
  }
  const allProjects = (await loadApiProjects())
    || (mergedProjects && mergedProjects.length ? mergedProjects.map(normalizeProject) : null)
    || (_projectCmsData && Array.isArray(_projectCmsData._projects) && _projectCmsData._projects.length ? _projectCmsData._projects.map(normalizeProject) : null)
    || loadStorageProjects()
    || [];
  // Legacy numeric card ids must resolve to their own project, never silently to p1.
  const resolvedId = /^00[1-6]$/.test(id) ? 'p' + Number(id) : id;
  const project = allProjects.find(p => p.id === resolvedId);
  if (!project) {
    document.title = 'Projet introuvable — Nero Blanka';
    const title = document.getElementById('pjHeroTitle');
    if (title) title.textContent = 'Ce projet est introuvable.';
    const description = document.getElementById('pjHeroDesc');
    if (description) description.textContent = 'Retrouvez les réalisations disponibles dans la galerie.';
    const link = document.getElementById('pjHeroCta');
    if (link) { link.href = 'projets.html'; link.textContent = 'Voir tous les projets →'; }
    document.querySelectorAll('.pj-section, .pj-cta-section, .pj-next').forEach(el => { el.hidden = true; });
    document.querySelector('.pj-hero')?.classList.add('nb-visible');
    return;
  }

  document.title = `${project.title} · Nero Blanka Design`;

  /* ── SEO ── */
  (function injectSeo() {
    const BASE = 'https://www.neroblanka.com';
    const pageUrl = BASE + '/project.html?id=' + encodeURIComponent(project.id);
    const photoSrc = getPhotoSrc('nb_cms_photo_project_' + project.id);
    const ogImage = photoSrc && photoSrc.startsWith('uploads/') ? BASE + '/' + photoSrc : BASE + '/images/nadir-allek.jpg';
    const desc = project.desc ? project.desc.substring(0, 155) : 'Projet de design graphique & branding par Nadir Allek — Nero Blanka Design.';
    function setMeta(sel, attr, val) { let el = document.head.querySelector(sel); if (!el) { el = document.createElement('meta'); document.head.appendChild(el); } el.setAttribute(attr, val); }
    setMeta('meta[name="description"]', 'content', desc);
    setMeta('meta[property="og:title"]', 'content', project.title + ' · Nero Blanka Design');
    setMeta('meta[property="og:description"]', 'content', desc);
    setMeta('meta[property="og:url"]', 'content', pageUrl);
    setMeta('meta[property="og:image"]', 'content', ogImage);
    setMeta('meta[name="twitter:title"]', 'content', project.title + ' · Nero Blanka Design');
    setMeta('meta[name="twitter:description"]', 'content', desc);
    setMeta('meta[name="twitter:image"]', 'content', ogImage);
    const schema = document.getElementById('projectSchema');
    if (schema) {
      schema.textContent = JSON.stringify({
        '@context': 'https://schema.org', '@type': 'CreativeWork',
        'name': project.title, 'description': desc, 'url': pageUrl, 'image': ogImage,
        'datePublished': project.date || '2025', 'keywords': (project.tags || []).join(', '),
        'genre': project.category || '',
        'creator': { '@type': 'Person', 'name': 'Nadir Allek', 'url': BASE },
        'publisher': { '@type': 'Organization', 'name': 'Nero Blanka Design', 'url': BASE }
      });
    }
  })();

  /* ── Header nav ── */
  const navNum = document.getElementById('pjNavNum');
  const navTitle = document.getElementById('pjNavTitle');
  if (navNum) navNum.textContent = project.num;
  if (navTitle) navTitle.textContent = project.title;

  /* ── HERO — two-column product detail ── */
  const heroImage = document.getElementById('pjHeroImage');
  if (heroImage) {
    const projectPhoto = getPhotoSrc('nb_cms_photo_project_' + project.id);
    if (projectPhoto) {
      heroImage.innerHTML = picTag(projectPhoto, project.title, 800, 600, '');
    } else {
      heroImage.innerHTML = buildHeroInner(project);
      heroImage.classList.add('pj-hero-image--generated');
      if (project.heroType === 'wide') heroImage.classList.add('pj-hero-image--brand');
    }
  }

  const heroTags = document.getElementById('pjHeroTags');
  const heroNum = document.getElementById('pjHeroNum');
  const heroTitle = document.getElementById('pjHeroTitle');
  const heroMeta = document.getElementById('pjHeroMeta');
  const heroDesc = document.getElementById('pjHeroDesc');

  if (heroTags) heroTags.innerHTML = project.tags.slice(0, 4).map(t => `<span class="pj-hero-tag">${esc(t)}</span>`).join('');
  if (heroNum) heroNum.textContent = project.num;
  if (heroTitle) heroTitle.textContent = project.title;

  /* ── CRÉDIT (agence / freelance) + STATUT (concept) ── */
  const creditEl = document.getElementById('pjCredit');
  if (creditEl) {
    const lang = (document.documentElement.getAttribute('lang') || localStorage.getItem('nb_lang') || 'fr').slice(0, 2);
    const creditLabels = {
      ubik: { fr: "Projet réalisé au sein de l'agence Ubik Communication", en: 'Project created at Ubik Communication agency' },
      freelance: { fr: 'Projet freelance Nero Blanka', en: 'Nero Blanka freelance project' },
      interne: { fr: 'Projet interne du studio Nero Blanka', en: 'Nero Blanka in-house project' }
    };
    const credit = creditLabels[project.credit] ? creditLabels[project.credit][lang === 'en' ? 'en' : 'fr'] : '';
    creditEl.textContent = credit;
    creditEl.hidden = !credit;

    // Un visuel de conception ne doit jamais passer pour un dispositif livré.
    if (project.status === 'concept') {
      const badge = document.createElement('span');
      badge.className = 'pj-concept';
      badge.textContent = lang === 'en'
        ? 'Concept — design visual, not produced'
        : 'Concept — visuel de conception, non produit';
      creditEl.insertAdjacentElement('afterend', badge);
    }
  }

  if (heroDesc) heroDesc.textContent = project.desc;
  if (heroMeta) {
    const items = [];
    if (project.category) items.push(`<span class="pj-hero-meta-item"><strong>${esc(project.category)}</strong></span>`);
    if (project.date) items.push(`<span class="pj-hero-meta-item">${esc(project.date)}</span>`);
    if (project.tools.length) items.push(`<span class="pj-hero-meta-item">${esc(project.tools.join(' · '))}</span>`);
    heroMeta.innerHTML = items.map((item, i) => (i > 0 ? '<span class="pj-hero-meta-sep"></span>' : '') + item).join('');
  }

  /* ── DESCRIPTION ── */
  const descEl = document.getElementById('pjDescText');
  if (descEl) descEl.textContent = project.desc;

  /* ── CHALLENGE / SOLUTION ── */
  const cardsEl = document.getElementById('pjCards');
  if (cardsEl) {
    cardsEl.innerHTML = `
      <div class="pj-card"><div class="pj-card-label">Le challenge</div><p class="pj-card-text">${esc(project.challenge)}</p></div>
      <div class="pj-card"><div class="pj-card-label">La solution</div><p class="pj-card-text">${esc(project.solution)}</p></div>
    `;
  }

  /* ── GALLERY ── */
  const galleryRow = document.getElementById('pjGalleryRow');
  const gallerySec = document.getElementById('pjSectionGallery');
  if (galleryRow) {
    const showcasePhoto = getPhotoSrc('nb_cms_photo_project_' + project.id + '_showcase');
    let html = '';
    if (showcasePhoto) html += `<div class="pj-gallery-item">${picTag(showcasePhoto, 'Vue galerie — ' + project.title, 800, 450, 'loading="lazy"')}</div>`;
    galleryRow.innerHTML = html;
    if (gallerySec) gallerySec.style.display = html ? '' : 'none';
  }

  /* ── LIVRABLES ── */
  const productsEl = document.getElementById('pjProducts');
  if (productsEl) {
    const cnt = getMockCount(project.id);
    const names = LIVRABLE_NAMES[project.heroType] || LIVRABLE_NAMES.logo;
    let html = '';
    for (let i = 0; i < cnt; i++) {
      const mockPhoto = getPhotoSrc('nb_cms_photo_project_' + project.id + '_mock' + (i + 1));
      const livName = names[i] || 'Livrable ' + (i + 1);
      // Missing image slots are not deliverables: do not fabricate duplicate previews.
      if (!mockPhoto) continue;
      const visual = picTag(mockPhoto, livName + ' — ' + project.title, 800, 450, 'loading="lazy"');
      html += `<div class="pj-product"><div class="pj-product-visual">${visual}</div><div class="pj-product-info"><div class="pj-product-name">${esc(livName)}</div><div class="pj-product-type">Visuel du projet</div></div></div>`;
    }
    // The Nero Blanka system has no uploaded photos, but its actual graphic elements exist.
    if (!html && project.id === 'p5' && project.heroType === 'wide') html = buildBrandDeliverables();
    productsEl.innerHTML = html;
    const productsSection = document.getElementById('pjSectionProducts');
    if (productsSection) productsSection.hidden = !html;
  }

  /* ── RÉSULTAT ── */
  const resultEl = document.getElementById('pjResultText');
  if (resultEl) resultEl.textContent = project.result || "Une identité cohérente, livrée en formats print et digital, prête à être déployée sur l'ensemble des supports de communication.";

  /* ── PROJET SUIVANT ── */
  const nextEl = document.getElementById('pjNext');
  if (nextEl && allProjects.length > 1) {
    const idx = allProjects.findIndex(p => p.id === project.id);
    const next = allProjects[(idx + 1) % allProjects.length];
    const safeId = /^[a-zA-Z0-9_-]{1,40}$/.test(next.id) ? next.id : '';
    nextEl.innerHTML = `
      <a href="/projets.html" class="pj-next-card">
        <div class="pj-next-text">
          <div class="pj-next-label">Projet suivant</div>
          <div class="pj-next-num">${esc(next.num)}</div>
          <h2 class="pj-next-title">${esc(next.title)}</h2>
          <span class="pj-next-link">
            Voir le projet
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M5 12h14M12 5l7 7-7 7"/></svg>
          </span>
        </div>
        <div class="pj-next-visual">${buildHeroInner(next)}</div>
      </a>
    `;
  }

  /* ── Init ── */
  if (typeof initLogos === 'function') initLogos();
  if (typeof initCursor === 'function') initCursor();
  initNavScroll();
  initLightbox();

  /* ── Scroll Reveal ── */
  initProjectReveal();
});

function initProjectReveal() {
  var reveals = document.querySelectorAll('.nb-reveal');
  if (!reveals.length) return;
  if (!('IntersectionObserver' in window)) {
    reveals.forEach(function(el) { el.classList.add('nb-visible'); });
    return;
  }
  var observer = new IntersectionObserver(function(entries) {
    entries.forEach(function(entry) {
      if (entry.isIntersecting) {
        entry.target.classList.add('nb-visible');
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.08 });
  reveals.forEach(function(el) { observer.observe(el); });
}
