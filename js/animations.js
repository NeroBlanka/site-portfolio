/* ═══════════════════════════════════════════════
   NERO BLANKA DESIGN · Animations Motion.js
   Complète main.js — se rejoue à chaque entrée viewport
   ═══════════════════════════════════════════════ */

(function () {
  'use strict';

  if (!window.Motion) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const { animate } = Motion;

  function ready(fn) {
    if (document.readyState !== 'loading') fn();
    else document.addEventListener('DOMContentLoaded', fn);
  }

  /* ── Observer répétable (entre + sort) ── */
  function onInView(el, onEnter, threshold) {
    if (!el) return;
    new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) onEnter();
      });
    }, { threshold: threshold || 0.15 }).observe(el);
  }

  /* ──────────────────────────────────────────────
     1. HERO — entrée séquentielle au chargement
  ────────────────────────────────────────────── */
  function animateHero() {
    const seq = [
      { sel: '.hero-dispo',    delay: 0.05 },
      { sel: '.hero-eyebrow',  delay: 0.15 },
      { sel: '.hero-title',    delay: 0.28 },
      { sel: '.hero-subtitle', delay: 0.42 },
      { sel: '.hero-tags',     delay: 0.54 },
      { sel: '.hero-ctas',     delay: 0.66 },
      { sel: '.hero-photo-wrap, .hero-visual', delay: 0.22 },
      { sel: '.hero-stats',    delay: 0.78 },
    ];

    seq.forEach(({ sel, delay }) => {
      const el = document.querySelector(sel);
      if (!el) return;
      animate(el,
        { opacity: [0, 1], y: [20, 0] },
        { duration: 0.6, delay, easing: [0.25, 0.1, 0.25, 1] }
      );
    });
  }

  /* ──────────────────────────────────────────────
     2. STATS — compteur 0 → valeur (se rejoue)
  ────────────────────────────────────────────── */
  function animateStats() {
    const statsBlock = document.querySelector('.hero-stats');
    if (!statsBlock) return;

    // Stocker les valeurs finales une seule fois
    const statEls = [...statsBlock.querySelectorAll('.stat-num')];
    const finals  = statEls.map(el => {
      const raw    = el.textContent.trim();
      const suffix = raw.replace(/[\d.]/g, '');
      const num    = parseFloat(raw);
      return { el, suffix, num, raw };
    });

    onInView(statsBlock, () => {
      finals.forEach(({ el, suffix, num, raw }) => {
        if (isNaN(num)) return;
        animate(0, num, {
          duration: 1.2,
          delay: 0.1,
          easing: [0.25, 0.1, 0.25, 1],
          onUpdate: v => { el.textContent = Math.round(v) + suffix; },
          onComplete: () => { el.textContent = raw; } // remet la valeur exacte
        });
      });
    }, 0.5);
  }

  /* ──────────────────────────────────────────────
     3. TÉMOIGNAGES — fondu latéral (se rejoue)
  ────────────────────────────────────────────── */
  function animateTemoignages() {
    const section = document.querySelector('.temoignages');
    if (!section) return;

    onInView(section, () => {
      section.querySelectorAll('.temoignage-item, .temoignage-card, .testimonial-card').forEach((el, i) => {
        animate(el,
          { opacity: [0, 1], x: [16, 0] },
          { duration: 0.5, delay: i * 0.12, easing: 'ease-out' }
        );
      });
    }, 0.15);
  }

  /* ──────────────────────────────────────────────
     INIT
  ────────────────────────────────────────────── */
  ready(() => {
    animateHero();
    animateStats();
    animateTemoignages();
  });

})();
