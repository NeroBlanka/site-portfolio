/* ═══════════════════════════════════════════════
   NERO BLANKA DESIGN · Portfolio Vitrine
   JavaScript Principal
   ═══════════════════════════════════════════════ */

'use strict';

const MAX_REVEAL_DELAY = 4; // Classes CSS reveal-delay-1 … reveal-delay-4

/* ── LOGO SVG HELPER ── */
function createLogo(fill, size) {
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('viewBox', '0 0 115 92');
  svg.style.display = 'block';
  svg.style.width = '100%';
  svg.style.height = 'auto';

  const tpl = document.getElementById('T');
  if (!tpl) return svg;
  const pathData = tpl.content.querySelector('path').getAttribute('d');

  const path = document.createElementNS(ns, 'path');
  path.setAttribute('d', pathData);
  path.setAttribute('fill', fill || '#0a0a0a');
  svg.appendChild(path);
  return svg;
}

/* ── INITIALISER LES LOGOS ── */
function initLogos() {
  document.querySelectorAll('[data-logo]').forEach(el => {
    el.innerHTML = '';
    el.appendChild(createLogo(el.dataset.logo));
  });
}

/* ── CUSTOM CURSOR ── */
function initCursor() {
  if (window.innerWidth <= 768) return;
  const cursor   = document.getElementById('cursor');
  const follower = document.getElementById('cursorFollower');
  if (!cursor || !follower) return;

  let fx = 0, fy = 0, cx = 0, cy = 0, dirty = false;
  let _isScrolling = false, _scrollEnd;
  window.addEventListener('scroll', () => {
    _isScrolling = true;
    clearTimeout(_scrollEnd);
    _scrollEnd = setTimeout(() => { _isScrolling = false; }, 150);
  }, { passive: true });

  function isDarkBackground(x, y) {
    const el = document.elementFromPoint(x, y);
    let node = el;
    while (node && node !== document.body) {
      const bg = getComputedStyle(node).backgroundColor;
      if (bg && bg !== 'rgba(0, 0, 0, 0)' && bg !== 'transparent') {
        const m = bg.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)/);
        if (m) {
          const alpha = m[4] !== undefined ? parseFloat(m[4]) : 1;
          // Fond quasi-transparent (ex: rgba(255,255,255,0.06)) → ignorer et remonter
          if (alpha < 0.5) { node = node.parentElement; continue; }
          const lum = (parseInt(m[1]) * 299 + parseInt(m[2]) * 587 + parseInt(m[3]) * 114) / 1000;
          return lum < 80;
        }
      }
      node = node.parentElement;
    }
    return false;
  }

  // Positionner curseur via transform (pas left/top) → pas de layout recalculation
  cursor.style.left   = '0';
  cursor.style.top    = '0';
  follower.style.left = '0';
  follower.style.top  = '0';

  let _bgThrottle = 0;
  document.addEventListener('mousemove', e => {
    cx = e.clientX; cy = e.clientY;
    cursor.style.transform = `translate(${cx}px,${cy}px)`;
    dirty = true;
    const now = Date.now();
    if (now - _bgThrottle > 120 && !_isScrolling) {
      _bgThrottle = now;
      document.body.classList.toggle('cursor-dark', isDarkBackground(cx, cy));
    }
  }, { passive: true });

  function animFollower() {
    if (dirty && document.visibilityState === 'visible') {
      fx += (cx - fx) * 0.12;
      fy += (cy - fy) * 0.12;
      follower.style.transform = `translate(${fx}px,${fy}px)`;
      if (Math.abs(cx - fx) < 0.1 && Math.abs(cy - fy) < 0.1) dirty = false;
    }
    requestAnimationFrame(animFollower);
  }
  animFollower();
}

/* ── NAVIGATION ── */
function initNav() {
  const nav = document.getElementById('mainNav');
  const toggle = document.getElementById('navToggle');
  const mobileMenu = document.getElementById('navMobile');

  // Scroll effect → géré par initScrollMaster()

  // Mobile toggle
  if (toggle && mobileMenu) {
    toggle.addEventListener('click', () => {
      toggle.classList.toggle('open');
      mobileMenu.classList.toggle('open');
    });
  }

  // Close mobile on link click
  document.querySelectorAll('.nav-mobile-link, .nav-mobile-cta').forEach(link => {
    link.addEventListener('click', () => {
      toggle?.classList.remove('open');
      mobileMenu?.classList.remove('open');
    });
  });

  // Active link on scroll
  const sections = document.querySelectorAll('section[id]');
  const navLinks = document.querySelectorAll('.nav-link');
  const observer = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        const id = entry.target.id;
        navLinks.forEach(link => {
          link.classList.toggle('active', link.getAttribute('href') === '#' + id);
        });
      }
    });
  }, { threshold: 0.3 });
  sections.forEach(s => observer.observe(s));
}

/* ── SCROLL REVEAL ── */
function initReveal() {
  const reveals = document.querySelectorAll('.reveal');
  if (!reveals.length) return;

  const observer = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('visible');
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.12 });

  reveals.forEach(el => observer.observe(el));
}

/* ── ADD REVEAL CLASSES ── */
function addRevealClasses() {
  // About
  document.querySelectorAll('.about-left > *, .about-right > *').forEach((el, i) => {
    el.classList.add('reveal');
    if (i > 0) el.classList.add('reveal-delay-' + Math.min(i, MAX_REVEAL_DELAY));
  });

  // Expertises cards
  document.querySelectorAll('.exp-card').forEach((el, i) => {
    el.classList.add('reveal', 'reveal-delay-' + (i + 1));
  });

  // Projet cards
  document.querySelectorAll('.projet-card').forEach((el, i) => {
    el.classList.add('reveal');
    if (i % 3 > 0) el.classList.add('reveal-delay-' + (i % 3));
  });

  // Processus steps
  document.querySelectorAll('.processus-step').forEach((el, i) => {
    el.classList.add('reveal', 'reveal-delay-' + (i + 1));
  });

  // Services
  document.querySelectorAll('.service-card').forEach((el, i) => {
    el.classList.add('reveal', 'reveal-delay-' + (i + 1));
  });

  // Section headers
  document.querySelectorAll('.section-header, .section-header-dark').forEach(el => {
    el.classList.add('reveal');
  });

  // Contact elements
  document.querySelectorAll('.contact-left > *, .contact-right > *').forEach((el, i) => {
    el.classList.add('reveal');
    if (i > 0) el.classList.add('reveal-delay-' + Math.min(i, MAX_REVEAL_DELAY));
  });
}

/* ── STRIP DUPLICATION ── */
function initStrip() {
  const strip = document.querySelector('.strip-inner');
  if (!strip) return;

  const originalChildren = Array.from(strip.children);
  if (originalChildren.length === 0) return;
  originalChildren.forEach(child => strip.appendChild(child.cloneNode(true)));
}

/* ── FILTRE PROJETS ── */
function initFilter() {
  const buttons = document.querySelectorAll('.filter-btn');
  const cards = document.querySelectorAll('.projet-card');

  if (!buttons.length || !cards.length) return;

  const hideTimers = new WeakMap(); // annule les transitions si un nouveau filtre arrive

  buttons.forEach(btn => {
    btn.addEventListener('click', () => {
      const filter = btn.dataset.filter;

      buttons.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');

      cards.forEach(card => {
        // Annuler tout timer d'occultation en cours sur cette card
        const prev = hideTimers.get(card);
        if (prev) clearTimeout(prev);

        const cats = card.dataset.category || '';
        if (filter === 'all' || cats.includes(filter)) {
          card.style.display = '';
          card.classList.remove('hidden');
        } else {
          card.classList.add('hidden');
          // Masquer après l'animation CSS, annulable si un clic rapide arrive
          const timer = setTimeout(() => {
            if (card.classList.contains('hidden')) card.style.display = 'none';
          }, 300);
          hideTimers.set(card, timer);
        }
      });
    });
  });
}

/* ══════════════════════════════════════════════════
   UPLOAD FICHIERS — Drag & Drop + Preview + Validation
   ══════════════════════════════════════════════════ */
function initUpload() {
  const zone      = document.getElementById('uploadZone');
  const input     = document.getElementById('fileInput');
  const previews  = document.getElementById('uploadPreviews');
  const errorBox  = document.getElementById('uploadError');
  if (!zone || !input || !previews || !errorBox) return;

  const MAX_FILES    = 6;
  const MAX_SIZE_MB  = 500;
  const MAX_SIZE_B   = MAX_SIZE_MB * 1024 * 1024;
  const ALLOWED_TYPES = new Set([
    'image/jpeg', 'image/png', 'image/webp',
    'image/gif', 'image/svg+xml', 'application/pdf'
  ]);

  // Tableau interne des fichiers sélectionnés + Map uid → File
  let selectedFiles = [];
  const fileUids = new Map();

  // Bloc SwissTransfer (présent uniquement sur la page avec le formulaire)
  const transferBox   = document.getElementById('uploadTransferBox');
  const transferClose = document.getElementById('uploadTransferClose');
  if (transferClose) {
    transferClose.addEventListener('click', () => {
      if (transferBox) transferBox.hidden = true;
    });
  }

  /* ── Helpers ── */
  function formatSize(bytes) {
    if (bytes < 1024)        return bytes + ' o';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' Ko';
    if (bytes < 1024 * 1024 * 1024) return (bytes / (1024 * 1024)).toFixed(1) + ' Mo';
    return (bytes / (1024 * 1024 * 1024)).toFixed(2) + ' Go';
  }

  function showError(msg) {
    errorBox.textContent = msg;
    // Auto-effacement après 6 s
    clearTimeout(errorBox._timer);
    errorBox._timer = setTimeout(() => { errorBox.textContent = ''; }, 6000);
  }

  function clearError() { errorBox.textContent = ''; }

  function showTransferBox() {
    if (transferBox) transferBox.hidden = false;
  }

  function updateZoneState() {
    zone.classList.toggle('is-full', selectedFiles.length >= MAX_FILES);
    // Met à jour le compteur affiché dans les previews
    renderBadge();
  }

  /* ── Badge compteur ── */
  function renderBadge() {
    let badge = previews.querySelector('.upload-count-badge');
    if (selectedFiles.length === 0) {
      if (badge) badge.remove();
      return;
    }
    if (!badge) {
      badge = document.createElement('div');
      badge.className = 'upload-count-badge';
      previews.insertBefore(badge, previews.firstChild);
    }
    badge.innerHTML = '';
    const n = document.createElement('span');
    n.className = 'upload-count-num';
    n.textContent = selectedFiles.length;
    badge.appendChild(n);
    badge.appendChild(document.createTextNode(
      '\u00a0' + selectedFiles.length + ' fichier' + (selectedFiles.length > 1 ? 's' : '') + ' · ' +
      formatSize(selectedFiles.reduce((a, f) => a + f.size, 0))
    ));
  }

  /* ── Créer la card preview d'un fichier ── */
  function createPreviewCard(file, uid) {
    const item = document.createElement('div');
    item.className = 'upload-item';
    item.dataset.uid = uid;

    // Thumbnail
    const isPDF = file.type === 'application/pdf';
    const thumbWrap = document.createElement('div');

    if (isPDF) {
      thumbWrap.className = 'upload-thumb-pdf';
      // Icône PDF SVG statique
      thumbWrap.innerHTML =
        '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true">' +
        '<path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/>' +
        '<polyline points="14 2 14 8 20 8"/>' +
        '<line x1="16" y1="13" x2="8" y2="13"/>' +
        '<line x1="16" y1="17" x2="8" y2="17"/>' +
        '<polyline points="10 9 9 9 8 9"/>' +
        '</svg>';
    } else {
      thumbWrap.className = 'upload-thumb';
      const img = document.createElement('img');
      img.alt = file.name;
      // Lecture async pour le thumbnail
      const reader = new FileReader();
      reader.onload  = e => { img.src = e.target.result; };
      reader.onerror = () => { thumbWrap.className = 'upload-thumb-pdf'; }; // fallback icône si lecture échoue
      reader.readAsDataURL(file);
      thumbWrap.appendChild(img);
    }
    item.appendChild(thumbWrap);

    // Infos
    const info = document.createElement('div');
    info.className = 'upload-info';

    const nameEl = document.createElement('div');
    nameEl.className = 'upload-name';
    nameEl.title = file.name;
    nameEl.textContent = file.name;

    const metaEl = document.createElement('div');
    metaEl.className = 'upload-meta';
    metaEl.textContent = formatSize(file.size) + ' · ' +
      (isPDF ? 'PDF' : file.type.replace('image/', '').toUpperCase());

    // Barre de progression (simulée)
    const progWrap = document.createElement('div');
    progWrap.className = 'upload-progress-wrap';
    const progBar = document.createElement('div');
    progBar.className = 'upload-progress-bar';
    progWrap.appendChild(progBar);

    info.appendChild(nameEl);
    info.appendChild(metaEl);
    info.appendChild(progWrap);
    item.appendChild(info);

    // Bouton supprimer
    const removeBtn = document.createElement('button');
    removeBtn.type = 'button';
    removeBtn.className = 'upload-remove';
    removeBtn.setAttribute('aria-label', 'Supprimer ' + file.name);
    removeBtn.innerHTML =
      '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" aria-hidden="true">' +
      '<line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>' +
      '</svg>';
    removeBtn.addEventListener('click', () => removeFile(uid, item));
    item.appendChild(removeBtn);

    // Animation de la barre de progression (simulée 0→100% en 0.8s)
    requestAnimationFrame(() => {
      progBar.style.width = '0%';
      setTimeout(() => { progBar.style.width = '100%'; }, 60);
    });

    return item;
  }

  /* ── Ajouter des fichiers ── */
  function addFiles(fileList) {
    clearError();
    const files = Array.from(fileList);

    for (const file of files) {
      // Limite totale
      if (selectedFiles.length >= MAX_FILES) {
        showError('Limite atteinte : ' + MAX_FILES + ' fichiers maximum.');
        break;
      }
      // Type
      if (!ALLOWED_TYPES.has(file.type)) {
        showError('"' + file.name + '" : format non supporté. Utilisez JPG, PNG, WEBP, SVG ou PDF.');
        continue;
      }
      // Taille — si > 500 Mo : redirection SwissTransfer
      if (file.size > MAX_SIZE_B) {
        showError('"' + file.name + '" dépasse ' + MAX_SIZE_MB + ' Mo. Utilisez SwissTransfer ci-dessous.');
        showTransferBox();
        continue;
      }
      // Doublon (même nom + même taille)
      const isDuplicate = selectedFiles.some(f => f.name === file.name && f.size === file.size);
      if (isDuplicate) {
        showError('"' + file.name + '" est déjà ajouté.');
        continue;
      }

      // UID unique par fichier pour la suppression ciblée (Map évite la mutation de l'objet File natif)
      const uid = 'f_' + Date.now() + '_' + Math.random().toString(36).slice(2, 7);
      fileUids.set(file, uid);
      selectedFiles.push(file);

      const card = createPreviewCard(file, fileUids.get(file));
      previews.appendChild(card);
    }

    updateZoneState();
    // Reset l'input pour permettre re-sélection du même fichier
    input.value = '';
  }

  /* ── Supprimer un fichier ── */
  function removeFile(uid, card) {
    selectedFiles = selectedFiles.filter(f => fileUids.get(f) !== uid);
    // Animation sortie
    card.style.opacity = '0';
    card.style.transform = 'translateX(8px)';
    card.style.transition = 'opacity 0.18s ease, transform 0.18s ease';
    setTimeout(() => card.remove(), 200);
    updateZoneState();
    clearError();
  }

  /* ── Events : sélection via input ── */
  input.addEventListener('change', () => addFiles(input.files));

  /* ── Events : clic sur la zone (délègue à l'input) ── */
  zone.addEventListener('click', e => {
    // Évite double-déclenchement si clic sur l'input lui-même
    if (e.target !== input) input.click();
  });

  /* ── Keyboard : Entrée / Espace sur la zone ── */
  zone.addEventListener('keydown', e => {
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); input.click(); }
  });

  /* ── Drag & Drop ── */
  zone.addEventListener('dragenter', e => {
    e.preventDefault();
    zone.classList.add('is-dragging');
  });
  zone.addEventListener('dragover',  e => { e.preventDefault(); });
  zone.addEventListener('dragleave', e => {
    // Ignore les dragleave des enfants
    if (!zone.contains(e.relatedTarget)) zone.classList.remove('is-dragging');
  });
  zone.addEventListener('drop', e => {
    e.preventDefault();
    zone.classList.remove('is-dragging');
    if (e.dataTransfer?.files?.length) addFiles(e.dataTransfer.files);
  });

  // Exposer selectedFiles pour initForm
  zone._getFiles = () => selectedFiles.slice();
}

/* ── FORMULAIRE DE CONTACT ── */
function initForm() {
  const form = document.getElementById('contactForm');
  const zone = document.getElementById('uploadZone');
  if (!form) return;

  form.addEventListener('submit', async e => {
    e.preventDefault();
    const btn          = form.querySelector('.form-submit');
    const originalHTML = btn.innerHTML;

    btn.innerHTML = 'Envoi en cours…';
    btn.disabled  = true;

    const files = zone?._getFiles?.() ?? [];

    // Collecter les données du formulaire
    const name_val         = form.querySelector('[name="name"]')?.value         || '';
    const email_val        = form.querySelector('[name="email"]')?.value        || '';
    const company_val      = form.querySelector('[name="company"]')?.value      || '';
    const project_type_val = form.querySelector('[name="project_type"]')?.value || '';
    const message_val      = form.querySelector('[name="message"]')?.value      || '';
    const transfer_link_val = (document.getElementById('transferLink')?.value || '').trim();

    // Sauvegarder en cache local (visible même sans connexion au serveur)
    const localSubId = 'sub_' + Date.now();
    try {
      const sub = {
        id: localSubId,
        date: new Date().toISOString(),
        status: 'nouveau',
        name:          name_val,
        email:         email_val,
        company:       company_val,
        project_type:  project_type_val,
        message:       message_val,
        files_count:   files.length,
        transfer_link: transfer_link_val || null,
      };
      const subs = JSON.parse(localStorage.getItem('nb_submissions') || '[]');
      subs.unshift(sub);
      try {
        localStorage.setItem('nb_submissions', JSON.stringify(subs.slice(0, 200)));
      } catch (storageErr) {
        // Quota dépassé : on vide les anciennes entrées et on réessaie
        if (storageErr.name === 'QuotaExceededError') {
          try {
            localStorage.setItem('nb_submissions', JSON.stringify([sub]));
          } catch (_) {}
        }
      }
    } catch (_) {}

    // Sauvegarder les fichiers en base64 (fallback téléchargement admin sans serveur)
    // Ignoré si fichiers trop gros (> 20 Mo total) pour éviter de saturer le stockage
    const totalSize = files.reduce((acc, f) => acc + f.size, 0);
    if (files.length > 0 && totalSize <= 20 * 1024 * 1024) {
      try {
        const fileDataArr = [];
        for (const f of files) {
          const b64 = await new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload  = () => resolve(reader.result);
            reader.onerror = reject;
            reader.readAsDataURL(f);
          });
          fileDataArr.push({ name: f.name, size: f.size, type: f.type, data: b64 });
        }
        try {
          localStorage.setItem('nb_files_' + localSubId, JSON.stringify(fileDataArr));
        } catch (storageErr) {
          if (storageErr.name === 'QuotaExceededError') {
            // Quota dépassé : on purge les anciens fichiers en cache
            Object.keys(localStorage)
              .filter(k => k.startsWith('nb_files_'))
              .forEach(k => localStorage.removeItem(k));
            try { localStorage.setItem('nb_files_' + localSubId, JSON.stringify(fileDataArr)); } catch (_) {}
          }
        }
      } catch (_) {}
    }

    // Envoyer au backend PHP (cPanel) — principal
    try {
      const apiData = new FormData();
      apiData.append('name',          name_val);
      apiData.append('email',         email_val);
      apiData.append('company',       company_val);
      apiData.append('project_type',  project_type_val);
      apiData.append('message',       message_val);
      apiData.append('files_count',   String(files.length));
      if (transfer_link_val) apiData.append('transfer_link', transfer_link_val);
      files.forEach(f => apiData.append('attachments[]', f, f.name));

      const controller = new AbortController();
      const timeoutId  = setTimeout(() => controller.abort(), 10000);
      const res = await fetch('api/submit.php', {
        method: 'POST',
        body:   apiData,
        signal: controller.signal,
      });
      clearTimeout(timeoutId);
      if (!res.ok) throw new Error('HTTP ' + res.status);
    } catch (_) {
      // Fallback : FormSubmit.co (email de notification)
      try {
        const fd2 = new FormData(form);
        const c2  = new AbortController();
        const t2  = setTimeout(() => c2.abort(), 8000);
        await fetch('https://formsubmit.co/ajax/contact@neroblanka.com', {
          method: 'POST',
          headers: { 'Accept': 'application/json' },
          body: fd2,
          signal: c2.signal,
        });
        clearTimeout(t2);
      } catch (_2) {
        // Dernier fallback : client mail
        const subject = encodeURIComponent('Demande de projet — ' + project_type_val);
        const body    = encodeURIComponent('De : ' + name_val + '\n\n' + message_val);
        window.location.href = 'mailto:contact@neroblanka.com?subject=' + subject + '&body=' + body;
      }
    }

    const successEl = document.getElementById('formSuccess');
    if (successEl) {
      const pEl = successEl.querySelector('p');
      if (pEl) {
        if (transfer_link_val) {
          pEl.textContent = 'Merci pour votre demande ! Votre lien SwissTransfer a bien été transmis. Je vous répondrai dans les 24 heures.';
        } else if (files.length > 0) {
          pEl.textContent =
            'Merci pour votre demande et vos ' + files.length +
            ' fichier' + (files.length > 1 ? 's' : '') +
            ' de référence. Je vous répondrai personnellement dans les 24 heures.';
        }
      }
      successEl.style.display = 'flex';
    }

    form.style.display = 'none';
  });
}

/* ── PARALLAXE HERO — fusionné dans initScrollMaster() ── */
function initParallax() {}

/* ── STATS COUNTER ANIMATION ── */
function initCounters() {
  const stats = document.querySelectorAll('.stat-num, .exp-years');
  if (!stats.length) return;

  const observer = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        const el = entry.target;
        const finalText = el.textContent;
        const finalNum = parseInt(finalText);
        if (isNaN(finalNum)) return;
        const suffix = finalText.replace(/[0-9]/g, '');
        const duration = 900;
        const startTime = performance.now();
        function step(now) {
          const elapsed = now - startTime;
          const progress = Math.min(elapsed / duration, 1);
          const eased = 1 - Math.pow(1 - progress, 3); // ease-out cubic
          el.textContent = Math.round(eased * finalNum) + suffix;
          if (progress < 1) requestAnimationFrame(step);
        }
        requestAnimationFrame(step);
        observer.unobserve(el);
      }
    });
  }, { threshold: 0.5 });

  stats.forEach(s => observer.observe(s));
}

/* ── BARRE DE PROGRESSION LECTURE — fusionnée dans initScrollMaster() ── */
function initReadProgress() {}

/* ── SCROLL MASTER — 1 listener + 1 rAF tick pour nav/parallax/progress ── */
function initScrollMaster() {
  const nav    = document.getElementById('mainNav');
  const bar    = document.getElementById('readProgress');
  const bgText = document.querySelector('.hero-bg-text');

  let ticking = false;
  let lastY   = window.scrollY;
  let _total  = document.documentElement.scrollHeight - window.innerHeight;

  window.addEventListener('resize', () => {
    _total = document.documentElement.scrollHeight - window.innerHeight;
  }, { passive: true });

  function tick() {
    const y = lastY;
    if (nav)    nav.classList.toggle('scrolled', y > 40);
    if (bar)    bar.style.width = (_total > 0 ? (y / _total * 100) : 0) + '%';
    if (bgText) bgText.style.transform = `translateY(calc(-50% + ${y * 0.25}px))`;
    ticking = false;
  }

  window.addEventListener('scroll', () => {
    lastY = window.scrollY;
    if (!ticking) {
      requestAnimationFrame(tick);
      ticking = true;
    }
  }, { passive: true });

  tick(); // état initial
}

/* ── BOUTON FLOTTANT RDV ── */
function initFloatRdv() {
  const btn = document.getElementById('floatRdv');
  const hero = document.querySelector('.hero');
  if (!btn || !hero) return;
  const observer = new IntersectionObserver(entries => {
    btn.classList.toggle('visible', !entries[0].isIntersecting);
  }, { threshold: 0.1 });
  observer.observe(hero);
}

/* ── PROJET CARDS → PAGE PROJET ── */
function initProjectLinks() {
  document.querySelectorAll('.projet-card[data-id]').forEach(card => {
    const id = card.dataset.id;
    card.style.cursor = 'pointer';

    card.addEventListener('click', e => {
      // Ne pas déclencher si clic sur un lien interne dans la card
      if (e.target.closest('a, button')) return;
      if (/^[a-zA-Z0-9_-]{1,40}$/.test(id)) window.location.href = 'project.html?id=' + id;
    });

    card.addEventListener('keydown', e => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        if (/^[a-zA-Z0-9_-]{1,40}$/.test(id)) window.location.href = 'project.html?id=' + id;
      }
    });

    // Ajouter un lien visuel "Voir le projet" dans projet-info
    const info = card.querySelector('.projet-info');
    if (info && !info.querySelector('.projet-voir')) {
      const link = document.createElement('div');
      link.className = 'projet-voir';
      link.textContent = 'Voir le projet →';
      info.appendChild(link);
    }
  });
}

/* ── SMOOTH ANCHOR SCROLL ── */
function initSmoothScroll() {
  document.querySelectorAll('a[href^="#"]').forEach(link => {
    link.addEventListener('click', e => {
      const href = link.getAttribute('href');

      // QC-03 : guard explicite — href='#' seul (ancre vide) ne doit pas
      // tenter un querySelector('#') qui retourne null et scroll en haut
      // de façon inattendue, ni lever d'exception sur getElementById('')
      if (!href || href === '#') return;

      const target = document.querySelector(href);
      if (target) {
        e.preventDefault();
        const navH = parseInt(getComputedStyle(document.documentElement).getPropertyValue('--nav-h')) || 0;
        const top = target.getBoundingClientRect().top + window.scrollY - navH;
        window.scrollTo({ top, behavior: 'smooth' });
      }
    });
  });
}

/* ── INIT ── */
document.addEventListener('DOMContentLoaded', () => {
  initLogos();
  initCursor();
  initNav();
  addRevealClasses();
  initReveal();
  initStrip();
  initFilter();
  initProjectLinks();
  initForm();
  initParallax();      // no-op, géré par initScrollMaster
  initCounters();
  initSmoothScroll();
  initReadProgress();  // no-op, géré par initScrollMaster
  initScrollMaster();  // nav + parallax + progress — 1 seul rAF
  initFloatRdv();

  // Mark nav link as active on click
  document.querySelectorAll('.nav-link').forEach(link => {
    link.addEventListener('click', () => {
      document.querySelectorAll('.nav-link').forEach(l => l.classList.remove('active'));
      link.classList.add('active');
    });
  });
});

/* ── WINDOW RESIZE ── */
window.addEventListener('resize', () => {
  if (window.innerWidth > 768) {
    const mobileMenu = document.getElementById('navMobile');
    const toggle = document.getElementById('navToggle');
    if (mobileMenu) mobileMenu.classList.remove('open');
    if (toggle) toggle.classList.remove('open');
  }
});
