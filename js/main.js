/* ═══════════════════════════════════════════════
   NERO BLANKA DESIGN · Portfolio Vitrine
   JavaScript Principal
   ═══════════════════════════════════════════════ */

'use strict';

const MAX_REVEAL_DELAY = 4; // Classes CSS reveal-delay-1 … reveal-delay-4

// Une seule lecture : le CSS coupe déjà les transitions, mais le parallaxe,
// les compteurs et le défilement doux sont pilotés en JS et doivent aussi
// se calmer.
const REDUCED_MOTION = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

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

  if (!buttons.length) return;

  const hideTimers = new WeakMap(); // annule les transitions si un nouveau filtre arrive

  buttons.forEach(btn => {
    btn.setAttribute('aria-pressed', btn.classList.contains('active') ? 'true' : 'false');
    btn.addEventListener('click', () => {
      const filter = btn.dataset.filter;

      buttons.forEach(b => {
        b.classList.remove('active');
        b.setAttribute('aria-pressed', 'false');
      });
      btn.classList.add('active');
      btn.setAttribute('aria-pressed', 'true');

      // Les cartes sont re-rendues par le CMS : on les relit à chaque clic.
      const cards = Array.from(document.querySelectorAll('.projet-card'));
      cards.forEach(card => {
        // Annuler tout timer d'occultation en cours sur cette card
        const prev = hideTimers.get(card);
        if (prev) clearTimeout(prev);

        const cats = card.dataset.category || '';
        if (filter === 'all' || cats.includes(filter)) {
          const wasHidden = card.style.display === 'none';
          card.style.display = '';
          // Réafficher d'abord, puis relâcher l'opacité à la frame suivante :
          // sans ça, le passage display:none → block empêche le fondu.
          if (wasHidden) requestAnimationFrame(() => card.classList.remove('hidden'));
          else card.classList.remove('hidden');
        } else {
          card.classList.add('hidden');
          // Fondu de 220 ms, puis retrait du flux. Annulable si un clic rapide arrive.
          const timer = setTimeout(() => {
            if (card.classList.contains('hidden')) card.style.display = 'none';
          }, 220);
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

  const MAX_FILES    = 3;
  const MAX_SIZE_MB  = 10;
  const MAX_SIZE_B   = MAX_SIZE_MB * 1024 * 1024;
  const ALLOWED_TYPES = new Set([
    'image/jpeg', 'image/png', 'image/webp',
    'image/gif', 'application/pdf'
  ]);

  // Tableau interne des fichiers sélectionnés + Map uid → File
  let selectedFiles = [];
  const fileUids = new Map();

  // Bloc SwissTransfer (présent uniquement sur la page avec le formulaire)
  const transferBox    = document.getElementById('uploadTransferBox');
  const transferClose  = document.getElementById('uploadTransferClose');
  const transferToggle = document.getElementById('uploadTransferToggle');
  const transferInput  = document.getElementById('transferLink');

  // Ouvre/ferme l'encart et garde le bouton + l'aria synchronisés
  function setTransferBox(open) {
    if (transferBox)    transferBox.hidden = !open;
    if (transferToggle) transferToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
  }

  if (transferClose) {
    transferClose.addEventListener('click', () => setTransferBox(false));
  }
  if (transferToggle) {
    transferToggle.addEventListener('click', () => {
      const willOpen = transferBox ? transferBox.hidden : true;
      setTransferBox(willOpen);
      if (willOpen && transferInput) transferInput.focus();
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
    setTransferBox(true);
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
    // transform plutôt que width : aucun recalcul de layout.
    requestAnimationFrame(() => {
      progBar.style.transform = 'scaleX(0)';
      setTimeout(() => { progBar.style.transform = 'scaleX(1)'; }, 60);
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
        showError('"' + file.name + '" : format non supporté. Utilisez JPG, PNG, WEBP, GIF ou PDF.');
        continue;
      }
      // Taille — si > 25 Mo : redirection SwissTransfer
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

  const isEn = (document.documentElement.lang || 'fr').toLowerCase().startsWith('en');
  const MSG = {
    sending: isEn ? 'Sending…' : 'Envoi en cours…',
    csrf: isEn ? 'Unable to secure the form. Please reload the page and try again.' : 'Impossible de sécuriser le formulaire. Veuillez recharger la page et réessayer.',
    transfer: isEn ? 'Thank you! Your SwissTransfer link has been received. I will reply within 24 hours.' : 'Merci pour votre demande ! Votre lien SwissTransfer a bien été transmis. Je vous répondrai dans les 24 heures.',
    files: n => isEn
      ? 'Thank you for your request and your ' + n + ' reference file' + (n > 1 ? 's' : '') + '. I will reply personally within 24 hours.'
      : 'Merci pour votre demande et vos ' + n + ' fichier' + (n > 1 ? 's' : '') + ' de référence. Je vous répondrai personnellement dans les 24 heures.',
    error: isEn ? 'Sending failed. Please try again or contact us by email.' : "Erreur lors de l’envoi. Veuillez réessayer ou nous contacter par email."
  };

  // Charger le token CSRF — cache mémoire + refetch si la session a expiré.
  const csrfInput = document.getElementById('csrfToken');
  let csrfTokenCache = null;

  async function getCsrfToken(force) {
    if (!csrfInput) return null;
    if (!force && csrfTokenCache) return csrfTokenCache;
    try {
      const r = await fetch('/api/csrf-token.php', { credentials: 'same-origin', cache: 'no-store' });
      if (!r.ok) return null;
      const data = await r.json();
      if (!data || typeof data.token !== 'string' || !data.token) return null;
      csrfInput.value = data.token;
      csrfTokenCache = data.token;
      return data.token;
    } catch (_) {
      return null;
    }
  }

  getCsrfToken(false);

  form.addEventListener('submit', async e => {
    e.preventDefault();
    const btn          = form.querySelector('.form-submit');
    const originalHTML = btn.innerHTML;

    btn.innerHTML = MSG.sending;
    btn.disabled  = true;

    let csrfToken = await getCsrfToken(false);
    if (!csrfToken) csrfToken = await getCsrfToken(true);
    if (!csrfToken) {
      btn.innerHTML = originalHTML;
      btn.disabled  = false;
      let errorEl = form.querySelector('.form-error');
      if (!errorEl) {
        errorEl = document.createElement('div');
        errorEl.className = 'form-error';
        errorEl.setAttribute('role', 'alert');
        errorEl.style.cssText = 'color:#e53e3e;text-align:center;margin-top:1rem;font-size:0.95rem;';
        btn.parentElement.insertBefore(errorEl, btn);
      }
      errorEl.textContent = MSG.csrf;
      return;
    }

    const files = zone?._getFiles?.() ?? [];

    // Collecter les données du formulaire
    const name_val         = form.querySelector('[name="name"]')?.value         || '';
    const email_val        = form.querySelector('[name="email"]')?.value        || '';
    const company_val      = form.querySelector('[name="company"]')?.value      || '';
    const project_type_val = form.querySelector('[name="project_type"]')?.value || '';
    const budget_val       = form.querySelector('[name="budget"]')?.value       || '';
    const deadline_val     = form.querySelector('[name="deadline"]')?.value     || '';
    const message_val      = form.querySelector('[name="message"]')?.value      || '';
    const transfer_link_val = (document.getElementById('transferLink')?.value || '').trim();

    // Envoyer au backend PHP (cPanel)
    const apiData = new FormData();
    apiData.append('name',          name_val);
    apiData.append('email',         email_val);
    apiData.append('company',       company_val);
    apiData.append('project_type',  project_type_val);
    apiData.append('budget',        budget_val);
    apiData.append('deadline',      deadline_val);
    apiData.append('message',       message_val);
    apiData.append('files_count',   String(files.length));
    // Traçabilité : le consentement affiché est transmis tel qu'il a été coché,
    // et la langue permet d'envoyer l'accusé de réception dans la bonne version.
    const consentEl = form.querySelector('[name="consent"]');
    if (consentEl) apiData.append('consent', consentEl.checked ? 'on' : '');
    apiData.append('lang', isEn ? 'en' : 'fr');
    if (transfer_link_val) apiData.append('transfer_link', transfer_link_val);
    if (csrfInput && csrfInput.value) apiData.append('csrf_token', csrfInput.value);
    files.forEach(f => apiData.append('attachments[]', f, f.name));

    let success = false;
    try {
      const send = () => {
        const controller = new AbortController();
        const timeoutId  = setTimeout(() => controller.abort(), 10000);
        return fetch('/api/submit.php', {
          method: 'POST',
          body:   apiData,
          signal: controller.signal,
        }).finally(() => clearTimeout(timeoutId));
      };
      let res = await send();
      if (res.status === 403) {
        const fresh = await getCsrfToken(true);
        if (fresh) {
          apiData.set('csrf_token', fresh);
          res = await send();
        }
      }
      success = res.ok;
    } catch (_) {
      success = false;
    }

    if (success) {
      const successEl = document.getElementById('formSuccess');
      if (successEl) {
        const pEl = successEl.querySelector('p');
        if (pEl) {
          if (transfer_link_val) {
            pEl.textContent = MSG.transfer;
          } else if (files.length > 0) {
            pEl.textContent = MSG.files(files.length);
          }
        }
        successEl.style.display = 'flex';
      }
      form.style.display = 'none';
      // Après le succès, rediriger
      setTimeout(() => {
        window.location.href = 'thank-you.html';
      }, 1500);
    } else {
      // Afficher le message d'erreur
      btn.innerHTML = originalHTML;
      btn.disabled  = false;

      let errorEl = form.querySelector('.form-error');
      if (!errorEl) {
        errorEl = document.createElement('div');
        errorEl.className = 'form-error';
        errorEl.setAttribute('role', 'alert');
        errorEl.style.cssText = 'color:#e53e3e;text-align:center;margin-top:1rem;font-size:0.95rem;';
        btn.parentElement.insertBefore(errorEl, btn);
      }
      errorEl.textContent = MSG.error;
    }
  });
}

/* ── PARALLAXE HERO ── */
function initParallax() {
  const bgText = document.querySelector('.hero-bg-text');
  if (!bgText || REDUCED_MOTION) return;

  let ticking = false;
  const update = () => {
    bgText.style.transform = `translateY(calc(-50% + ${window.scrollY * 0.25}px))`;
    ticking = false;
  };

  window.addEventListener('scroll', () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(update);
  }, { passive: true });
}

/* ── STATS COUNTER ANIMATION ── */
function initCounters() {
  const stats = document.querySelectorAll('.stat-num');
  if (!stats.length || REDUCED_MOTION) return;

  const observer = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        const el = entry.target;
        const finalText = el.textContent;
        const finalNum = parseInt(finalText);
        if (isNaN(finalNum)) return;
        const suffix = finalText.replace(/[0-9]/g, '');
        // Progression liée au temps réel de l'écran, avec une décélération
        // douce : plus régulière qu'un intervalle de 50 ms.
        const duration = 900;
        const start = performance.now();
        const tick = now => {
          const t = Math.min(1, (now - start) / duration);
          const eased = 1 - Math.pow(1 - t, 3);
          el.textContent = Math.round(finalNum * eased) + suffix;
          if (t < 1) requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
        observer.unobserve(el);
      }
    });
  }, { threshold: 0.5 });

  stats.forEach(s => observer.observe(s));
}

/* ── PROJET CARDS → PAGE PROJET ── */
function initProjectLinks() {
  document.querySelectorAll('.projet-card[data-id]').forEach(card => {
    if (card.dataset.projectLinkBound === 'true') return;
    card.dataset.projectLinkBound = 'true';
    const rawId = card.dataset.id;
    const id = /^00[1-6]$/.test(rawId) ? 'p' + Number(rawId) : rawId;
    card.style.cursor = 'pointer';

    card.addEventListener('click', e => {
      // Ne pas déclencher si clic sur un lien interne dans la card
      if (e.target.closest('a, button')) return;
      if (/^[a-zA-Z0-9_-]{1,40}$/.test(id)) window.location.href = '/projets.html';
    });

    card.addEventListener('keydown', e => {
      if (e.key === 'Enter' || e.key === ' ') {
        // Les liens natifs gardent leur comportement clavier.
        if (e.target.closest('a, button')) return;
        e.preventDefault();
        if (/^[a-zA-Z0-9_-]{1,40}$/.test(id)) window.location.href = '/projets.html';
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
        window.scrollTo({ top, behavior: REDUCED_MOTION ? 'auto' : 'smooth' });
      }
    });
  });
}

/* ── INIT ── */
document.addEventListener('DOMContentLoaded', () => {
  initLogos();
  addRevealClasses();
  initReveal();
  initStrip();
  initFilter();
  initProjectLinks();
  initUpload();
  initForm();
  initParallax();
  initCounters();
  initSmoothScroll();

  // Mark nav link as active on click
  document.querySelectorAll('.nav-link').forEach(link => {
    link.addEventListener('click', () => {
      document.querySelectorAll('.nav-link').forEach(l => l.classList.remove('active'));
      link.classList.add('active');
    });
  });

  /* ── POPUP CALCULATEUR DE BUDGET ── */
  initBudgetPopup();
});

/* ── POPUP CALCULATEUR DE BUDGET ── */
function initBudgetPopup() {
  const dialog = document.getElementById('budgetPopup');
  if (!dialog) return;

  const iframe     = document.getElementById('budgetPopupFrame');
  const loading    = document.getElementById('budgetPopupLoading');
  const CALC_URL   = 'estimation-prix.html?embed=1';
  let lastTrigger  = null;
  let isLoaded     = false;

  function openPopup(trigger) {
    lastTrigger = trigger || document.activeElement;
    dialog.showModal();
    document.body.style.overflow = 'hidden';
    if (!isLoaded && iframe) {
      iframe.src = CALC_URL;
      iframe.addEventListener('load', function onLoad() {
        isLoaded = true;
        if (loading) loading.hidden = true;
        iframe.removeEventListener('load', onLoad);
      });
    }
    // Focus trap: focus first focusable inside panel
    const panel = dialog.querySelector('.budget-popup-panel');
    const focusable = panel?.querySelectorAll('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])');
    if (focusable?.length) focusable[0].focus();
    else dialog.querySelector('.budget-popup-close')?.focus();
  }

  let closing = false;

  function closePopup() {
    if (closing) return;
    closing = true;

    // Sortie symétrique à l'entrée : 180 ms, ou immédiate si mouvement réduit.
    const panel = dialog.querySelector('.budget-popup-panel');
    const delay = REDUCED_MOTION ? 0 : 180;
    if (panel) panel.classList.add('is-closing');

    setTimeout(() => {
      dialog.close();
      document.body.style.overflow = '';
      if (panel) panel.classList.remove('is-closing');
      if (lastTrigger && typeof lastTrigger.focus === 'function') lastTrigger.focus();
      // Reset iframe to stop scripts
      if (iframe) { iframe.src = 'about:blank'; isLoaded = false; if (loading) loading.hidden = false; }
      closing = false;
    }, delay);
  }

  // Close buttons
  dialog.querySelectorAll('[data-close]').forEach(btn => {
    btn.addEventListener('click', closePopup);
  });

  // Backdrop click
  dialog.addEventListener('click', e => {
    if (e.target === dialog) closePopup();
  });

  // Escape
  dialog.addEventListener('cancel', e => {
    e.preventDefault();
    closePopup();
  });

  // Message from iframe close button
  window.addEventListener('message', e => {
    if (e.data && e.data.type === 'close-budget-popup') closePopup();
  });

  // Attach to budget popup triggers
  document.querySelectorAll('[data-budget-popup]').forEach(el => {
    el.addEventListener('click', e => {
      e.preventDefault();
      openPopup(el);
    });
  });
}

/* ── WINDOW RESIZE ── */
window.addEventListener('resize', () => {
  if (window.innerWidth > 768) {
    const mobileMenu = document.getElementById('navMobile');
    const toggle = document.getElementById('navToggle');
    if (mobileMenu) mobileMenu.classList.remove('open');
    if (toggle) toggle.classList.remove('open');
  }
});
