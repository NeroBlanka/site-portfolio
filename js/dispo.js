/* ══════════════════════════════════════════════
   dispo.js — Badge disponibilité (depuis CMS)
   Lit les données dispo depuis cms-data.json
   mis à jour via le panneau admin.
   Réutilise le cache localStorage rempli par cms.js
   (pas de double fetch).
══════════════════════════════════════════════ */

(function () {

  function getNextMonth() {
    const months = ['Janvier', 'Février', 'Mars', 'Avril', 'Mai', 'Juin', 'Juillet', 'Août', 'Septembre', 'Octobre', 'Novembre', 'Décembre'];
    const now = new Date();
    const nextMonth = new Date(now.getFullYear(), now.getMonth() + 1, 1);
    return months[nextMonth.getMonth()] + ' ' + nextMonth.getFullYear();
  }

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
      if (dot)        { dot.style.background = '#888780'; dot.style.boxShadow = '0 0 0 3px rgba(136,135,128,0.2)'; }
      if (strong)     strong.textContent = 'Complet';
      if (nodeBefore) nodeBefore.textContent = ' ';
      if (nodeAfter)  nodeAfter.textContent  = ' — Aucun créneau disponible';
      badge.style.pointerEvents = 'none';
    } else {
      const m = (month || 'Bientôt').trim();
      const n = parseInt(slots, 10) || 0;
      const label = n === 0
        ? ''
        : (' — ' + n + (n === 1 ? ' créneau restant' : ' créneaux restants'));

      if (dot)        { dot.style.background = '#888780'; dot.style.boxShadow = '0 0 0 3px rgba(136,135,128,0.2)'; }
      if (strong)     strong.textContent = m;
      if (nodeBefore) nodeBefore.textContent = ' Disponible · ';
      if (nodeAfter)  nodeAfter.textContent  = label;
    }
  }

  function init() {
    // Lire depuis le cache localStorage (rempli par cms.js au chargement)
    // Pas de fetch supplémentaire — évite le double request
    let data = null;
    try {
      const saved = localStorage.getItem('nb_cms_data');
      if (saved) data = JSON.parse(saved);
    } catch (_) {}

    // Si pas de données CMS, utiliser getNextMonth() comme fallback
    if (!data) {
      const defaultMonth = getNextMonth();
      updateBadge('available', defaultMonth, 0);
      return;
    }

    const status = data['dispo.status'] || 'available';
    const month  = data['dispo.month']  || getNextMonth();
    const slots  = data['dispo.slots']  || 0;

    if (status || month || slots) {
      updateBadge(status, month, slots);
    }
  }

  // cms.js charge avant dispo.js (ordre dans index.html) et remplit localStorage
  // Donc on peut lire directement au DOMContentLoaded
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

})();
