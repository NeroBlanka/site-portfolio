/* ═══════════════════════════════════════════════════════════
   NERO BLANKA — Navigation principale
   Chargé sur toutes les pages. Ne dépend d'aucun autre script.
   ═══════════════════════════════════════════════════════════ */
'use strict';

(function () {
  function initNav() {
    const nav = document.getElementById('mainNav');
    const toggle = document.getElementById('navToggle');
    const mobileMenu = document.getElementById('navMobile');

    // Ombre + fond plus dense après 40 px, une écriture par frame.
    if (nav) {
      let ticking = false;
      window.addEventListener('scroll', () => {
        if (ticking) return;
        ticking = true;
        requestAnimationFrame(() => {
          nav.classList.toggle('scrolled', window.scrollY > 40);
          ticking = false;
        });
      }, { passive: true });
    }

    if (!toggle || !mobileMenu) return;

    toggle.setAttribute('aria-controls', 'navMobile');

    const isOpen = () => mobileMenu.classList.contains('open');

    const setOpen = (open, returnFocus) => {
      toggle.classList.toggle('open', open);
      mobileMenu.classList.toggle('open', open);
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
      document.body.classList.toggle('nav-menu-open', open);

      if (open) {
        const first = mobileMenu.querySelector('a, button');
        if (first) first.focus();
      } else if (returnFocus) {
        toggle.focus();
      }
    };

    toggle.addEventListener('click', () => setOpen(!isOpen()));

    document.addEventListener('keydown', e => {
      if (e.key === 'Escape' && isOpen()) {
        e.preventDefault();
        setOpen(false, true);
      }
    });

    // Un clic hors du panneau ferme le menu.
    document.addEventListener('click', e => {
      const root = nav || toggle.parentElement;
      if (isOpen() && root && !root.contains(e.target)) {
        setOpen(false, false);
      }
    });

    // Fermer au clic sur un lien, sans reprendre le focus pendant la navigation.
    mobileMenu.querySelectorAll('a').forEach(link => {
      link.addEventListener('click', () => setOpen(false, false));
    });

    // Repasser en navigation complète au-delà du point de rupture.
    window.addEventListener('resize', () => {
      if (window.innerWidth > 940 && isOpen()) setOpen(false, false);
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initNav);
  } else {
    initNav();
  }

  // Onglet masqué : le CSS gèle les boucles décoratives (bandeau, pastilles).
  function syncPageVisibility() {
    document.documentElement.classList.toggle('is-page-hidden', document.hidden);
  }
  document.addEventListener('visibilitychange', syncPageVisibility);
  syncPageVisibility();
})();
