/**
 * Nero Blanka — Pretext integration
 *
 * Equalise la hauteur des descriptions de projets (.projet-desc)
 * pour que les liens "Voir le projet →" s'alignent parfaitement
 * en bas de chaque carte, quelle que soit la longueur du texte.
 *
 * Pretext calcule les hauteurs en arithmétique pure (canvas measureText),
 * sans jamais lire offsetHeight/scrollHeight → zéro reflow de layout.
 */
import { prepare, layout } from './pretext.js';

// .projet-desc : font-size 11px, line-height 1.75
const PROJ_FONT       = '400 11px Montserrat';
const PROJ_LINE_H     = 11 * 1.75; // 19.25px

function equalizeProjetDesc() {
  const els = document.querySelectorAll('.projet-card:not(.hidden) .projet-desc');
  if (!els.length) return;

  // Phase 1 — écriture : reset des min-height (1 reflow regroupé)
  els.forEach(el => { el.style.minHeight = ''; });

  // Phase 2 — lecture : récupère toutes les largeurs en un seul batch
  const widths = Array.from(els).map(el => el.getBoundingClientRect().width);

  // Phase 3 — calcul Pretext (zéro DOM, zéro reflow)
  let maxH = 0;
  els.forEach((el, i) => {
    const w = widths[i];
    if (w <= 0) return;
    const text = el.textContent.trim();
    if (!text) return;
    const { height } = layout(prepare(text, PROJ_FONT), w, PROJ_LINE_H);
    if (height > maxH) maxH = height;
  });

  // Phase 4 — écriture : applique la hauteur maximale
  if (maxH > 0) {
    els.forEach(el => { el.style.minHeight = maxH + 'px'; });
  }
}

// Debounce resize pour éviter de recalculer à chaque pixel
let _resizeTimer = 0;
function onResize() {
  clearTimeout(_resizeTimer);
  _resizeTimer = setTimeout(equalizeProjetDesc, 120);
}

// Ré-égalise après un changement de filtre (les cartes .hidden changent)
function watchFilters() {
  const grid = document.getElementById('projetsGrid');
  if (!grid) return;
  const observer = new MutationObserver(() => {
    // Léger délai pour laisser le DOM appliquer display:none
    setTimeout(equalizeProjetDesc, 16);
  });
  observer.observe(grid, { attributes: true, subtree: true, attributeFilter: ['class', 'style'] });
}

async function init() {
  // Attend que Montserrat soit chargée pour que canvas mesure juste
  await document.fonts.ready;

  equalizeProjetDesc();
  watchFilters();
  window.addEventListener('resize', onResize, { passive: true });
}

init();
