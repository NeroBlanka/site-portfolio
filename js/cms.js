/* ═══════════════════════════════════════════════
   NERO BLANKA DESIGN · CMS Loader
   Applique les données du panneau admin sur le site
   Se charge AVANT main.js dans index.html
   ═══════════════════════════════════════════════ */

'use strict';

(function () {
  const STORAGE_KEY = 'nb_cms_data';

  /* ── Données CMS chargées (partagées entre les fonctions) ── */
  let _cmsData = null;

  /* ── SÉCURITÉ : validation MIME pour les data URIs ── */
  const SAFE_MIME_PREFIXES = ['data:image/jpeg;', 'data:image/png;', 'data:image/webp;', 'data:image/gif;'];
  function isSafeDataUri(str) {
    if (typeof str !== 'string') return false;
    return SAFE_MIME_PREFIXES.some(prefix => str.startsWith(prefix));
  }

  /* ── SÉCURITÉ : chemin serveur valide (uploads/images/) ── */
  function isServerImagePath(str) {
    if (typeof str !== 'string') return false;
    return /^uploads\/images\/[a-zA-Z0-9_\-]{1,100}\.(jpg|jpeg|png|webp|gif)$/.test(str);
  }

  /* ── Accepte data URI ou chemin serveur ── */
  function isSafeSrc(str) {
    return isSafeDataUri(str) || isServerImagePath(str);
  }

  /* ── SÉCURITÉ : échappement HTML pour éviter tout XSS ── */
  function esc(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#x27;');
  }

  /* ── Nettoyage sûr d'une couleur CSS (hex uniquement) ── */
  function safeColor(val) {
    return /^#[0-9A-Fa-f]{3,8}$/.test(String(val || '')) ? String(val) : null;
  }

  /* ── Créer un TextNode sécurisé ── */
  function txt(str) {
    return document.createTextNode(String(str || ''));
  }

  /* ── Setter textContent sécurisé ── */
  function set(selector, value) {
    const el = document.querySelector(selector);
    if (!el || !value) return;
    el.textContent = value;
  }

  function setAll(selector, value) {
    document.querySelectorAll(selector).forEach(el => { if (value) el.textContent = value; });
  }

  function getData() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      return saved ? JSON.parse(saved) : null;
    } catch (e) { return null; }
  }

  /* ── Construit le visuel d'une carte projet ── */
  const HERO_CLASS_MAP = { logo:'pv-dark', '3d':'pv-gray', ia:'pv-dark', print:'pv-light', wide:'pv-dark', ai3d:'pv-gray' };

  function buildCardVisual(p) {
    const heroType  = p.heroType  || 'logo';
    const heroClass = HERO_CLASS_MAP[heroType] || 'pv-dark';
    const badgeDark = heroClass === 'pv-light' ? ' dark' : '';

    const visual = document.createElement('div');
    visual.className = 'projet-visual ' + heroClass + (heroType === 'wide' ? ' projet-visual-wide' : '');

    // Badge catégorie
    const badge = document.createElement('div');
    badge.className = 'projet-category-badge' + badgeDark;
    badge.textContent = p.categoryDisplay || p.category || '';

    // Contenu visuel selon le type
    if (heroType === 'logo') {
      const logo = document.createElement('div');
      logo.className = 'projet-logo-display';
      logo.dataset.logo = '#ffffff';
      visual.appendChild(logo);
    } else if (heroType === '3d') {
      const wrap = document.createElement('div'); wrap.className = 'projet-3d-visual';
      const cube = document.createElement('div'); cube.className = 'cube-3d';
      ['front','back','left','right','top','bottom'].forEach(f => {
        const face = document.createElement('div'); face.className = 'face face-' + f; cube.appendChild(face);
      });
      wrap.appendChild(cube); visual.appendChild(wrap);
    } else if (heroType === 'ia') {
      const wrap = document.createElement('div'); wrap.className = 'projet-ia-visual';
      const grid = document.createElement('div'); grid.className = 'ia-grid';
      for (let i = 0; i < 9; i++) {
        const cell = document.createElement('div');
        cell.className = 'ia-cell' + (i === 4 ? ' ia-center' : '');
        grid.appendChild(cell);
      }
      wrap.appendChild(grid); visual.appendChild(wrap);
    } else if (heroType === 'print') {
      const wrap = document.createElement('div'); wrap.className = 'projet-print-visual';
      const mock = document.createElement('div'); mock.className = 'print-card-mock';
      const recto = document.createElement('div'); recto.className = 'pcm-recto';
      const logoEl = document.createElement('div'); logoEl.className = 'pcm-logo'; logoEl.dataset.logo = '#0a0a0a';
      recto.appendChild(logoEl); mock.appendChild(recto);
      const verso = document.createElement('div'); verso.className = 'pcm-verso'; mock.appendChild(verso);
      wrap.appendChild(mock); visual.appendChild(wrap);
    } else if (heroType === 'wide') {
      const wide = document.createElement('div'); wide.className = 'projet-wide-content';
      // Texte gauche
      const txt = document.createElement('div'); txt.className = 'pwc-text';
      const lbl = document.createElement('div'); lbl.className = 'pwc-label'; lbl.textContent = 'Projet phare · ' + (p.date || '2026');
      const ttl = document.createElement('div'); ttl.className = 'pwc-title'; ttl.textContent = p.title || '';
      const dsc = document.createElement('div'); dsc.className = 'pwc-desc'; dsc.textContent = p.desc || '';
      txt.appendChild(lbl); txt.appendChild(ttl); txt.appendChild(dsc);
      // Charte graphique Nero Blanka — droite
      const charter = document.createElement('div'); charter.className = 'pwc-charter';
      // Logos × 2 variantes
      const logosRow = document.createElement('div'); logosRow.className = 'pwc-charter-logos';
      [['pcl-dark','#ffffff','Version noire'],['pcl-light','#0a0a0a','Version blanche']].forEach(([cls,col,tag]) => {
        const tile = document.createElement('div'); tile.className = 'pcl-tile ' + cls;
        const lg = document.createElement('div'); lg.className = 'pcl-logo'; lg.dataset.logo = col;
        const tg = document.createElement('div'); tg.className = 'pcl-tag' + (cls === 'pcl-light' ? ' pcl-tag--dark' : ''); tg.textContent = tag;
        tile.appendChild(lg); tile.appendChild(tg); logosRow.appendChild(tile);
      });
      // Palette chromatique
      const palette = document.createElement('div'); palette.className = 'pwc-charter-palette';
      [['#0a0a0a','Nero','#0A0A0A',false],['#ffffff','Blanka','#FFFFFF',true],['#888780','Gris','#888780',false],['#e8e7e2','Perle','#E8E7E2',true]].forEach(([bg,name,hex,light]) => {
        const sw = document.createElement('div'); sw.className = 'pcp-swatch' + (light ? ' pcp-light' : '');
        sw.style.background = bg;
        if (!light) sw.style.border = '0.5px solid rgba(255,255,255,0.1)';
        const nm = document.createElement('div'); nm.className = 'pcp-name'; nm.textContent = name;
        const hx = document.createElement('div'); hx.className = 'pcp-hex'; hx.textContent = hex;
        sw.appendChild(nm); sw.appendChild(hx); palette.appendChild(sw);
      });
      // Typographie
      const type = document.createElement('div'); type.className = 'pwc-charter-type';
      const tLeft = document.createElement('div'); tLeft.className = 'pct-left';
      const tFam = document.createElement('div'); tFam.className = 'pct-family'; tFam.textContent = 'Montserrat';
      const tW = document.createElement('div'); tW.className = 'pct-weights';
      [['Light',300],['Bold',700],['Black',900]].forEach(([label,w]) => {
        const sp = document.createElement('span'); sp.textContent = label; sp.style.fontWeight = w; tW.appendChild(sp);
      });
      tLeft.appendChild(tFam); tLeft.appendChild(tW);
      const tSample = document.createElement('div'); tSample.className = 'pct-sample'; tSample.textContent = 'Aa';
      type.appendChild(tLeft); type.appendChild(tSample);
      charter.appendChild(logosRow); charter.appendChild(palette); charter.appendChild(type);
      wide.appendChild(txt); wide.appendChild(charter); visual.appendChild(wide);
    } else if (heroType === 'ai3d') {
      const wrap = document.createElement('div'); wrap.className = 'projet-ai3d-visual';
      const gp = document.createElement('div'); gp.className = 'grid-pattern'; wrap.appendChild(gp);
      const txt = document.createElement('div'); txt.className = 'ai3d-text';
      txt.textContent = 'AI'; const plus = document.createElement('span'); plus.textContent = '+3D'; txt.appendChild(plus);
      wrap.appendChild(txt); visual.appendChild(wrap);
    }

    visual.appendChild(badge);
    return visual;
  }

  /* ── Re-rend toute la grille de projets ── */
  function renderProjectGrid(projects) {
    const grid = document.getElementById('projetsGrid');
    if (!grid) return;
    grid.innerHTML = '';

    projects.forEach((p, idx) => {
      const article = document.createElement('article');
      article.className = 'projet-card reveal visible' + (p.heroType === 'wide' ? ' projet-card-wide' : '');
      article.dataset.category = p.category || 'branding';
      article.dataset.id       = p.id || p.num || String(idx + 1).padStart(3,'0');
      article.setAttribute('tabindex', '0');
      article.setAttribute('role', 'article');
      article.style.cursor = 'pointer';

      // Visuel
      article.appendChild(buildCardVisual(p));

      // Info
      const info = document.createElement('div'); info.className = 'projet-info';
      const numEl = document.createElement('div'); numEl.className = 'projet-num'; numEl.textContent = p.num || String(idx + 1).padStart(3,'0');
      const titleEl = document.createElement('h3'); titleEl.className = 'projet-title'; titleEl.textContent = p.title || '';
      const descEl = document.createElement('p'); descEl.className = 'projet-desc'; descEl.textContent = p.desc || '';
      const tagsWrap = document.createElement('div'); tagsWrap.className = 'projet-tags';
      String(p.tags || '').split(',').forEach(t => {
        if (!t.trim()) return;
        const span = document.createElement('span'); span.textContent = t.trim(); tagsWrap.appendChild(span);
      });
      const voir = document.createElement('div'); voir.className = 'projet-voir'; voir.textContent = 'Voir le projet →';
      info.appendChild(numEl); info.appendChild(titleEl); info.appendChild(descEl); info.appendChild(tagsWrap); info.appendChild(voir);
      article.appendChild(info);

      // Apply project photo — localStorage en priorité, sinon cms-data.json (visible sur tout navigateur)
      const photoKey = 'nb_cms_photo_project_' + (p.id || p.num);
      const storedPhoto = localStorage.getItem(photoKey) || (_cmsData && _cmsData[photoKey]) || null;
      if (storedPhoto && isSafeSrc(storedPhoto)) {
        const visual = article.querySelector('.projet-visual');
        if (visual) {
          const badge = visual.querySelector('.projet-category-badge');
          visual.innerHTML = '';
          visual.style.position = 'relative';
          const img = document.createElement('img');
          img.src = storedPhoto;
          img.style.cssText = 'width:100%;height:100%;object-fit:cover;position:absolute;inset:0;display:block;';
          img.alt = p.title || '';
          visual.appendChild(img);
          if (badge) visual.appendChild(badge);
        }
      }

      grid.appendChild(article);
    });

    // Re-init logos et liens projet après injection DOM
    if (typeof initLogos === 'function') initLogos();
    if (typeof initProjectLinks === 'function') initProjectLinks();
  }

  /* ── Rendu de la grille témoignages depuis _temoignages ── */
  function renderTemoignages(tems) {
    const grid = document.querySelector('.temoignages-grid');
    if (!grid) return;
    const actifs = tems.filter(t => t.active !== false);
    if (!actifs.length) {
      // Masquer toute la section si aucun actif
      const section = document.querySelector('.temoignages');
      if (section) section.style.display = 'none';
      return;
    }
    // S'assurer que la section est visible
    const section = document.querySelector('.temoignages');
    if (section) section.style.display = '';

    grid.innerHTML = '';
    actifs.forEach(t => {
      const card = document.createElement('div');
      card.className = 'temoignage-card';

      const quote = document.createElement('div');
      quote.className = 'temoignage-quote';
      quote.textContent = '"';

      const texte = document.createElement('p');
      texte.className = 'temoignage-text';
      texte.textContent = t.text || '';

      const author = document.createElement('div');
      author.className = 'temoignage-author';

      const initials = document.createElement('div');
      initials.className = 'temoignage-initials';
      initials.textContent = t.initials || (t.name || '').slice(0, 2).toUpperCase();

      const info = document.createElement('div');
      const name = document.createElement('div');
      name.className = 'temoignage-name';
      name.textContent = t.name || '';
      const role = document.createElement('div');
      role.className = 'temoignage-role';
      role.textContent = t.role || '';
      info.appendChild(name);
      info.appendChild(role);

      author.appendChild(initials);
      author.appendChild(info);
      card.appendChild(quote);
      card.appendChild(texte);
      card.appendChild(author);
      grid.appendChild(card);
    });
  }

  function applyData(d) {
    if (!d) return;

    /* ── META ── */
    // Ne pas écraser le titre sur les pages projet (project.js gère son propre titre)
    const isProjectPage = document.body.classList.contains('is-project-page');
    if (!isProjectPage && d['meta.title']) document.title = String(d['meta.title']).slice(0, 200);
    if (!isProjectPage && d['meta.desc']) {
      const meta = document.querySelector('meta[name="description"]');
      // setAttribute encode automatiquement les attributs : esc() en plus pour éviter le contournement
      if (meta) meta.setAttribute('content', esc(d['meta.desc']));
    }

    /* ── HERO ── */
    // Eyebrow (garde le .hero-dot, ajoute le texte en textNode)
    const eyebrow = document.querySelector('.hero-eyebrow');
    if (eyebrow && d['hero.eyebrow']) {
      const dot = eyebrow.querySelector('.hero-dot');
      eyebrow.innerHTML = '';
      if (dot) eyebrow.appendChild(dot);
      eyebrow.appendChild(txt(' ' + d['hero.eyebrow']));
    }

    // Titre hero — reconstruction sécurisée des nœuds DOM
    const heroTitle = document.querySelector('.hero-title');
    if (heroTitle && (d['hero.title1'] || d['hero.title2'])) {
      heroTitle.innerHTML = '';
      heroTitle.appendChild(txt(d['hero.title1'] || 'Design qui'));
      heroTitle.appendChild(document.createElement('br'));
      const em = document.createElement('em');
      em.textContent = d['hero.title2'] || 'marque.';
      heroTitle.appendChild(em);
    }

    // Sous-titre
    const heroSub = document.querySelector('.hero-subtitle');
    if (heroSub && d['hero.subtitle']) heroSub.textContent = d['hero.subtitle'];

    // CTA buttons
    const cta1 = document.querySelector('.hero-actions .btn-primary');
    const cta2 = document.querySelector('.hero-actions .btn-secondary');
    if (cta1 && d['hero.cta1']) cta1.textContent = d['hero.cta1'];
    if (cta2 && d['hero.cta2']) cta2.textContent = d['hero.cta2'];

    // Stats
    const statNums = document.querySelectorAll('.stat-num');
    const statLbls = document.querySelectorAll('.stat-lbl');
    const statData = [
      { num: d['hero.stat1num'], lbl: d['hero.stat1lbl'] },
      { num: d['hero.stat2num'], lbl: d['hero.stat2lbl'] },
      { num: d['hero.stat3num'], lbl: d['hero.stat3lbl'] },
    ];
    statData.forEach((s, i) => {
      if (statNums[i] && s.num) statNums[i].textContent = s.num;
      if (statLbls[i] && s.lbl) statLbls[i].textContent = s.lbl;
    });

    // Tags skills
    const skillTags = document.querySelectorAll('.skill-tag');
    ['hero.tag1', 'hero.tag2', 'hero.tag3'].forEach((k, i) => {
      if (skillTags[i] && d[k]) skillTags[i].textContent = d[k];
    });

    /* ── ABOUT ── */
    const aboutTitle = document.querySelector('.about-left .section-title');
    if (aboutTitle && d['about.title']) {
      // Reconstruction sécurisée avec <br> sur le tiret
      const parts = d['about.title'].split('—');
      aboutTitle.innerHTML = '';
      parts.forEach((part, i) => {
        if (i > 0) {
          aboutTitle.appendChild(txt('—'));
          aboutTitle.appendChild(document.createElement('br'));
        }
        aboutTitle.appendChild(txt(part));
      });
    }

    // Paragraphes about — textContent uniquement (pas de HTML riche nécessaire)
    const aboutTexts = document.querySelectorAll('.about-text');
    if (aboutTexts[0] && d['about.p1']) aboutTexts[0].textContent = d['about.p1'];
    if (aboutTexts[1] && d['about.p2']) aboutTexts[1].textContent = d['about.p2'];

    // Pillars
    const pillarItems = document.querySelectorAll('.pillar-item');
    [0, 1, 2].forEach(i => {
      if (!pillarItems[i]) return;
      const title = pillarItems[i].querySelector('.pillar-title');
      const text  = pillarItems[i].querySelector('.pillar-text');
      if (title && d[`pillar${i}.title`]) title.textContent = d[`pillar${i}.title`];
      if (text  && d[`pillar${i}.text`])  text.textContent  = d[`pillar${i}.text`];
    });

    /* ── EXPERTISES ── */
    const expSectionTitle = document.querySelector('.expertises .section-title');
    if (expSectionTitle && d['exp.sectionTitle']) {
      // Reconstruction sécurisée avec <br> sur la première virgule
      const parts = d['exp.sectionTitle'].split(',');
      expSectionTitle.innerHTML = '';
      parts.forEach((part, i) => {
        if (i > 0) {
          expSectionTitle.appendChild(txt(','));
          expSectionTitle.appendChild(document.createElement('br'));
        }
        expSectionTitle.appendChild(txt(part));
      });
    }

    const expCards = document.querySelectorAll('.exp-card');
    const expData = [
      { title: d['exp1.title'], years: d['exp1.years'], desc: d['exp1.desc'], tags: d['exp1.tags'] },
      { title: d['exp2.title'], years: d['exp2.years'], desc: d['exp2.desc'], tags: d['exp2.tags'] },
      { title: d['exp3.title'], years: d['exp3.years'], desc: d['exp3.desc'], tags: d['exp3.tags'] },
    ];
    expCards.forEach((card, i) => {
      const e = expData[i];
      if (!e) return;
      const titleEl   = card.querySelector('.exp-title');
      const yearsEl   = card.querySelector('.exp-years');
      const descEl    = card.querySelector('.exp-desc');
      const tagsWrap  = card.querySelector('.exp-tags');
      if (titleEl  && e.title) titleEl.textContent  = e.title;
      if (yearsEl  && e.years) yearsEl.textContent  = e.years;
      if (descEl   && e.desc)  descEl.textContent   = e.desc;
      if (tagsWrap && e.tags) {
        const isDark = card.classList.contains('exp-dark');
        // Reconstruction DOM sécurisée — pas d'innerHTML avec données user
        tagsWrap.innerHTML = '';
        e.tags.split(',').forEach(t => {
          const span = document.createElement('span');
          span.className = 'exp-tag';
          if (isDark) {
            span.style.borderColor = 'rgba(255,255,255,0.12)';
            span.style.color = 'rgba(255,255,255,0.35)';
          }
          span.textContent = t.trim();
          tagsWrap.appendChild(span);
        });
      }
    });

    /* ── PROJETS — rendu dynamique depuis _projects ── */
    const savedProjects = d['_projects'];
    if (savedProjects && Array.isArray(savedProjects) && savedProjects.length) {
      renderProjectGrid(savedProjects);
    }

    /* ── TÉMOIGNAGES — rendu dynamique depuis _temoignages ── */
    const savedTems = d['_temoignages'];
    if (savedTems && Array.isArray(savedTems)) {
      renderTemoignages(savedTems);
    }

    /* ── SERVICES ── */
    // En-tête section Services
    const svcSectionTitle = document.querySelector('.services .section-title, .services-section .section-title');
    if (svcSectionTitle && d['services.sectionTitle']) svcSectionTitle.textContent = d['services.sectionTitle'];
    const svcSectionSub = document.querySelector('.services .section-sub, .services-section .section-sub');
    if (svcSectionSub && d['services.sectionSub']) svcSectionSub.textContent = d['services.sectionSub'];

    const svcCards = document.querySelectorAll('.service-card');
    const svcData = [
      { domain: d['svc1.domain'], title: d['svc1.title'], desc: d['svc1.desc'], price: d['svc1.price'], mention: d['svc1.priceMention'], items: d['svc1.items'] },
      { domain: d['svc2.domain'], title: d['svc2.title'], desc: d['svc2.desc'], price: d['svc2.price'], mention: d['svc2.priceMention'], items: d['svc2.items'] },
      { domain: d['svc3.domain'], title: d['svc3.title'], desc: d['svc3.desc'], price: d['svc3.price'], mention: d['svc3.priceMention'], items: d['svc3.items'] },
    ];
    svcCards.forEach((card, i) => {
      const s = svcData[i];
      if (!s) return;
      const domainEl  = card.querySelector('.service-domain');
      const titleEl   = card.querySelector('.service-title');
      const descEl    = card.querySelector('.service-desc');
      const priceEl   = card.querySelector('.price-val');
      const mentionEl = card.querySelector('.price-from');
      const listEl    = card.querySelector('.service-list');
      if (domainEl  && s.domain)  domainEl.textContent  = s.domain;
      if (titleEl   && s.title)   titleEl.textContent   = s.title;
      if (descEl    && s.desc)    descEl.textContent    = s.desc;
      if (priceEl   && s.price)   priceEl.textContent   = s.price;
      if (mentionEl && s.mention) mentionEl.textContent = s.mention;
      if (listEl && s.items) {
        // DOM sécurisé — reconstruction avec createElement
        listEl.innerHTML = '';
        s.items.split('\n').filter(Boolean).forEach(item => {
          const li = document.createElement('li');
          li.textContent = item.trim();
          listEl.appendChild(li);
        });
      }
    });

    /* ── CONTACT ── */
    const contactTitle = document.querySelector('.contact .section-title');
    if (contactTitle && d['contact.title']) {
      // Reconstruction sécurisée — saut de ligne sur le premier espace
      const spaceIdx = d['contact.title'].indexOf(' ');
      contactTitle.innerHTML = '';
      if (spaceIdx > -1) {
        contactTitle.appendChild(txt(d['contact.title'].slice(0, spaceIdx)));
        contactTitle.appendChild(document.createElement('br'));
        const em = document.createElement('em');
        em.style.color = '#ccc';
        em.style.fontStyle = 'normal';
        em.textContent = d['contact.title'].slice(spaceIdx + 1);
        contactTitle.appendChild(em);
      } else {
        contactTitle.textContent = d['contact.title'];
      }
    }

    const contactIntro = document.querySelector('.contact-intro');
    if (contactIntro && d['contact.intro']) contactIntro.textContent = d['contact.intro'];

    // Liens de contact
    const clVals = document.querySelectorAll('.cl-val');
    const contactFields = ['contact.email', 'contact.website', 'contact.phone', 'contact.location'];
    clVals.forEach((el, i) => {
      if (contactFields[i] && d[contactFields[i]]) el.textContent = d[contactFields[i]];
    });

    // Section CTA — infos
    const ctaInfoItems = document.querySelectorAll('.cta-info-item');
    if (ctaInfoItems[0]) {
      const val = ctaInfoItems[0].querySelector('.cta-info-val');
      if (val && d['contact.availability']) val.textContent = d['contact.availability'];
    }
    if (ctaInfoItems[1]) {
      const val = ctaInfoItems[1].querySelector('.cta-info-val');
      if (val && d['contact.location']) val.textContent = d['contact.location'];
    }
    if (ctaInfoItems[2]) {
      const val = ctaInfoItems[2].querySelector('.cta-info-val');
      if (val && d['contact.delays']) val.textContent = d['contact.delays'];
    }

    /* ── PHOTOS OVERLAYS (textes uniquement — les images sont gérées séparément) ── */
    const heroPhotoName = document.querySelector('.hero-photo-name');
    const heroPhotoRole = document.querySelector('.hero-photo-role');
    if (heroPhotoName && d['hero.photo.name']) heroPhotoName.textContent = d['hero.photo.name'];
    if (heroPhotoRole && d['hero.photo.role']) heroPhotoRole.textContent = d['hero.photo.role'];

    const aboutYear    = document.querySelector('.about-photo-year');
    const aboutCaption = document.querySelector('.about-photo-caption');
    const aboutTag     = document.querySelector('.about-photo-tag');
    if (aboutYear    && d['about.photo.year'])    aboutYear.textContent    = d['about.photo.year'];
    if (aboutCaption && d['about.photo.caption']) aboutCaption.textContent = d['about.photo.caption'];
    if (aboutTag     && d['about.photo.tag'])     aboutTag.textContent     = d['about.photo.tag'];

    /* ── FOOTER ── */
    document.querySelectorAll('.footer-brand-name').forEach(el => {
      if (d['footer.brand'] || d['footer.brandSuffix']) {
        // DOM sécurisé
        el.innerHTML = '';
        el.appendChild(txt(d['footer.brand'] || 'Nero Blanka'));
        el.appendChild(txt(' '));
        const span = document.createElement('span');
        span.textContent = d['footer.brandSuffix'] || 'Design';
        el.appendChild(span);
      }
    });
    document.querySelectorAll('.footer-brand-sub').forEach(el => {
      if (d['footer.sub']) el.textContent = d['footer.sub'];
    });
    const footerCopy = document.querySelector('.footer-copy');
    if (footerCopy && d['footer.copy']) footerCopy.textContent = d['footer.copy'];
    const footerExp = document.querySelector('.footer-expertise');
    if (footerExp && d['footer.expertise']) footerExp.textContent = d['footer.expertise'];

    /* ── COULEURS CSS ── */
    // Validation stricte : seules les valeurs hex valides sont appliquées
    // Évite l'injection CSS via setProperty (ex: "; background: url(evil)")
    const root = document.documentElement;
    const nero   = safeColor(d['colors.nero']);
    const blanka = safeColor(d['colors.blanka']);
    const gris   = safeColor(d['colors.gris']);
    const perle  = safeColor(d['colors.perle']);
    if (nero)   root.style.setProperty('--nero',       nero);
    if (blanka) root.style.setProperty('--blanka',     blanka);
    if (gris)   root.style.setProperty('--gris-moyen', gris);
    if (perle)  root.style.setProperty('--gris-perle', perle);
  }

  /* ── Charger les projets depuis l'API DB (avec fallback localStorage) ── */
  async function loadProjectsFromApi() {
    try {
      const controller = new AbortController();
      const timeoutId  = setTimeout(() => controller.abort(), 4000);
      const res = await fetch('api/projects.php', {
        signal: controller.signal,
        headers: { 'Accept': 'application/json' }
      });
      clearTimeout(timeoutId);
      if (!res.ok) return null;
      const projects = await res.json();
      if (!Array.isArray(projects) || !projects.length) return null;
      return projects;
    } catch (e) { return null; }
  }

  /* ── EXÉCUTION AU CHARGEMENT (un seul listener) ── */
  document.addEventListener('DOMContentLoaded', async () => {
    // Priorité : toujours lire cms-data.json depuis le serveur (source de vérité)
    // localStorage = fallback uniquement si le serveur est inaccessible
    let d = null;
    try {
      const controller = new AbortController();
      const timeoutId  = setTimeout(() => controller.abort(), 5000);
      const res = await fetch('cms-data.json', {
        signal: controller.signal,
        cache: 'no-cache'          // valide le cache via ETag/Last-Modified à chaque visite
      });
      clearTimeout(timeoutId);
      if (res.ok) {
        const raw = await res.json();
        if (raw && typeof raw === 'object') {
          d = raw;
          // Mettre à jour localStorage avec les données fraîches du serveur
          try { localStorage.setItem('nb_cms_data', JSON.stringify(d)); } catch (e) {}
        }
      }
    } catch (e) {
      // Serveur inaccessible (file://, hors-ligne) → fallback localStorage
      d = getData();
    }
    if (d) { _cmsData = d; applyData(d); }

    // ── Projets : API DB en priorité, sinon localStorage/_projects
    const apiProjects = await loadProjectsFromApi();
    if (apiProjects) {
      renderProjectGrid(apiProjects);
    }
    // Si null → renderProjectGrid a déjà été appelé par applyData() via localStorage

    // ── Photos : localStorage en priorité, sinon chemins serveur dans cms-data.json
    // Permet l'affichage sur tous les navigateurs / appareils / visiteurs
    const heroPhotoData  = localStorage.getItem('nb_cms_photo_hero')
                        || (_cmsData && _cmsData['nb_cms_photo_hero'])
                        || null;
    const aboutPhotoData = localStorage.getItem('nb_cms_photo_about')
                        || (_cmsData && _cmsData['nb_cms_photo_about'])
                        || null;
    if (heroPhotoData && isSafeSrc(heroPhotoData)) {
      const heroImg = document.querySelector('.hero-photo');
      if (heroImg) heroImg.src = heroPhotoData;
    }
    if (aboutPhotoData && isSafeSrc(aboutPhotoData)) {
      const aboutImg = document.querySelector('.about-photo');
      if (aboutImg) aboutImg.src = aboutPhotoData;
    }

    // Bouton admin supprimé — accès via login.html uniquement
  });

})();
