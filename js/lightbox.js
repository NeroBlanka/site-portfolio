/* Nero Blanka — lightbox galerie projet v3 (séries) */
(function () {
  'use strict';

  var hero = document.querySelector('.pj-hero-image img');
  var rows = Array.prototype.slice.call(document.querySelectorAll('.pj-gallery-row'));
  var groups = rows.map(function (row) {
    return Array.prototype.slice.call(row.querySelectorAll('.pj-gallery-item img'));
  });
  if (hero) {
    if (groups.length) groups[0].unshift(hero);
    else groups = [[hero]];
  }
  groups = groups.filter(function (g) { return g.length; });
  if (!groups.length) return;

  function srcOf(img) {
    var src = img.currentSrc || img.src;
    var pic = img.closest ? img.closest('picture') : null;
    if (pic) {
      var source = pic.querySelector('source[srcset]');
      if (source && source.srcset) {
        src = source.srcset.split(',')[0].trim().split(/\s+/)[0];
      }
    }
    return src;
  }

  var entriesByGroup = groups.map(function (g) {
    return g.map(function (img) {
      return { src: srcOf(img), alt: img.alt || 'Visuel du projet' };
    });
  });

  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var overlay = document.createElement('div');
  overlay.className = 'nb-lb';
  overlay.hidden = true;
  overlay.setAttribute('role', 'dialog');
  overlay.setAttribute('aria-modal', 'true');
  overlay.setAttribute('aria-label', 'Galerie du projet');
  overlay.innerHTML =
    '<button type="button" class="nb-lb-close" aria-label="Fermer la galerie">' +
      '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>' +
    '</button>' +
    '<button type="button" class="nb-lb-nav nb-lb-prev" aria-label="Image précédente">' +
      '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>' +
    '</button>' +
    '<figure class="nb-lb-figure">' +
      '<img class="nb-lb-img" alt="" draggable="false">' +
      '<figcaption class="nb-lb-cap"><span class="nb-lb-count" aria-live="polite"></span><span class="nb-lb-text"></span></figcaption>' +
    '</figure>' +
    '<button type="button" class="nb-lb-nav nb-lb-next" aria-label="Image suivante">' +
      '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg>' +
    '</button>';
  document.body.appendChild(overlay);

  var imgEl = overlay.querySelector('.nb-lb-img');
  var countEl = overlay.querySelector('.nb-lb-count');
  var textEl = overlay.querySelector('.nb-lb-text');
  var btnClose = overlay.querySelector('.nb-lb-close');
  var btnPrev = overlay.querySelector('.nb-lb-prev');
  var btnNext = overlay.querySelector('.nb-lb-next');
  var focusables = [btnClose, btnPrev, btnNext];
  var currentGroup = 0;
  var current = 0;
  var entries = entriesByGroup[0];
  var lastFocus = null;
  var closeTimer = null;
  var isOpen = false;
  var inerted = [];

  function setBackgroundInert(on) {
    if (!('inert' in HTMLElement.prototype)) return;
    if (on) {
      inerted = Array.prototype.slice.call(document.body.children).filter(function (el) {
        return el !== overlay && el.tagName !== 'SCRIPT';
      });
      inerted.forEach(function (el) { el.setAttribute('inert', ''); });
    } else {
      inerted.forEach(function (el) { el.removeAttribute('inert'); });
      inerted = [];
    }
  }

  groups.forEach(function (g, gi) {
    var ge = entriesByGroup[gi];
    g.forEach(function (node, i) {
      node.classList.add('nb-zoomable');
      node.setAttribute('tabindex', '0');
      node.setAttribute('role', 'button');
      node.setAttribute('aria-label', 'Agrandir l’image ' + (i + 1) + ' sur ' + ge.length);
      function open() { openGroup(gi, i, node); }
      node.addEventListener('click', open);
      node.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ' || e.key === 'Spacebar') {
          e.preventDefault();
          open();
        }
      });
    });
  });

  function render() {
    var entry = entries[current];
    imgEl.src = entry.src;
    imgEl.alt = entry.alt;
    textEl.textContent = entry.alt;
    countEl.textContent = (current + 1) + ' / ' + entries.length;
  }

  function preload(i) {
    if (entries.length < 2) return;
    var entry = entries[(i + entries.length) % entries.length];
    if (!entry) return;
    var im = new Image();
    im.src = entry.src;
  }

  function openOverlay() {
    clearTimeout(closeTimer);
    isOpen = true;
    overlay.hidden = false;
    setBackgroundInert(true);
    document.documentElement.classList.add('nb-lb-lock');
    overlay.classList.add('is-open');
    document.removeEventListener('keydown', onKey);
    document.addEventListener('keydown', onKey);
    btnClose.focus({ preventScroll: true });
  }

  function openGroup(gi, i, node) {
    currentGroup = gi;
    entries = entriesByGroup[gi];
    lastFocus = node || null;
    var multi = entries.length > 1;
    btnPrev.hidden = !multi;
    btnNext.hidden = !multi;
    show(i);
  }

  function show(i) {
    clearTimeout(closeTimer);
    current = (i + entries.length) % entries.length;
    if (!isOpen || overlay.hidden) openOverlay();
    render();
    if (entries.length > 1) {
      preload(current + 1);
      preload(current - 1);
    }
  }

  function closeOverlay() {
    isOpen = false;
    overlay.classList.remove('is-open');
    document.documentElement.classList.remove('nb-lb-lock');
    document.removeEventListener('keydown', onKey);
    setBackgroundInert(false);
    if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
    lastFocus = null;
    if (reduced) {
      overlay.hidden = true;
    } else {
      clearTimeout(closeTimer);
      closeTimer = setTimeout(function () {
        if (!isOpen) overlay.hidden = true;
      }, 220);
    }
  }

  function visibleFocusables() {
    return focusables.filter(function (btn) { return !btn.hidden; });
  }

  function onKey(e) {
    var multi = entries.length > 1;
    if (e.key === 'Escape') { e.preventDefault(); closeOverlay(); return; }
    if (e.key === 'ArrowLeft' && multi) { e.preventDefault(); show(current - 1); return; }
    if (e.key === 'ArrowRight' && multi) { e.preventDefault(); show(current + 1); return; }
    if (e.key === 'Home') { e.preventDefault(); show(0); return; }
    if (e.key === 'End') { e.preventDefault(); show(entries.length - 1); return; }
    if (e.key === 'Tab') {
      var list = visibleFocusables();
      var first = list[0];
      var last = list[list.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault(); last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault(); first.focus();
      }
    }
  }

  btnClose.addEventListener('click', closeOverlay);
  btnPrev.addEventListener('click', function () { show(current - 1); });
  btnNext.addEventListener('click', function () { show(current + 1); });
  overlay.addEventListener('click', function (e) {
    if (e.target === overlay) closeOverlay();
  });

  var startX = null;
  var startId = null;
  function resetSwipe() { startX = null; startId = null; }

  overlay.addEventListener('pointerdown', function (e) {
    if (!e.target.closest || !e.target.closest('.nb-lb-figure')) return;
    startX = e.clientX;
    startId = e.pointerId;
  });
  overlay.addEventListener('pointerup', function (e) {
    if (startX === null || startId === null || e.pointerId !== startId) { resetSwipe(); return; }
    var delta = e.clientX - startX;
    resetSwipe();
    if (Math.abs(delta) < 45 || entries.length < 2) return;
    if (delta > 0) show(current - 1); else show(current + 1);
  });
  overlay.addEventListener('pointercancel', resetSwipe);
  overlay.addEventListener('dragstart', function (e) { e.preventDefault(); resetSwipe(); });
})();
