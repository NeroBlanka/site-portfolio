/* ══════════════════════════════════════════════
   dispo.js — Badge disponibilité (depuis CMS)
   Lit les données dispo depuis cms-data.json
   mis à jour via le panneau admin
══════════════════════════════════════════════ */

(function () {

  function updateBadge(status, month, slots) {
    const badge = document.querySelector('.hero-dispo-badge');
    if (!badge) return;

    const dot    = badge.querySelector('.hero-dispo-dot');
    const strong = badge.querySelector('strong');

    let nodeBefore = strong ? strong.previousSibling : null;
    while (nodeBefore && nodeBefore.nodeType !== Node.TEXT_NODE) nodeBefore = nodeBefore.previousSibling;
    let nodeAfter = strong ? strong.nextSibling : null;
    while (nodeAfter && nodeAfter.nodeType !== Node.TEXT_NODE) nodeAfter = nodeAfter.nextSibling;

    if (status === 'full') {
      if (dot)        { dot.style.background = '#f87171'; dot.style.boxShadow = '0 0 0 3px rgba(248,113,113,0.2)'; }
      if (strong)     strong.textContent = 'Complet';
      if (nodeBefore) nodeBefore.textContent = '\u00a0';
      if (nodeAfter)  nodeAfter.textContent  = ' \u2014 Aucun créneau disponible';
      badge.style.pointerEvents = 'none';
    } else {
      const m = (month || 'Bientôt').trim();
      const n = parseInt(slots, 10) || 0;
      const label = n === 0
        ? ''
        : (' \u2014 ' + n + (n === 1 ? '\u00a0créneau restant' : '\u00a0créneaux restants'));

      if (dot)        { dot.style.background = '#4ade80'; dot.style.boxShadow = '0 0 0 3px rgba(74,222,128,0.2)'; }
      if (strong)     strong.textContent = m;
      if (nodeBefore) nodeBefore.textContent = '\u00a0Disponible \u00b7 ';
      if (nodeAfter)  nodeAfter.textContent  = label;
    }
  }

  async function init() {
    try {
      const data = await fetch('/cms-data.json?t=' + Date.now())
        .then(r => r.ok ? r.json() : null)
        .catch(() => null);

      if (!data) return;

      const status = data['dispo.status'] || 'available';
      const month  = data['dispo.month']  || '';
      const slots  = data['dispo.slots']  || 0;

      if (status || month || slots) {
        updateBadge(status, month, slots);
      }
    } catch (_) {
      // Silently fail — texte statique conservé
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

})();
