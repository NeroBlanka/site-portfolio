/* Filters for the dedicated portfolio listing. Native card links open details. */
(function () {
  'use strict';
  const buttons = document.querySelectorAll('.portfolio-filter');
  const count = document.getElementById('portfolioCount');
  const empty = document.getElementById('portfolioEmpty');
  buttons.forEach(button => button.addEventListener('click', function () {
    const filter = button.dataset.filter;
    // les cartes 3D sont ajoutées après ce script : on relit la grille à chaque clic
    const cards = document.querySelectorAll('.portfolio-card');
    buttons.forEach(item => {
      const active = item === button;
      item.classList.toggle('active', active);
      item.setAttribute('aria-pressed', String(active));
    });
    let visible = 0;
    cards.forEach(card => {
      const matches = filter === 'all' || (card.dataset.category || '').split(/\s+/).includes(filter);
      card.hidden = !matches;
      if (matches) visible++;
    });
    if (count) count.textContent = visible + ' projet' + (visible === 1 ? '' : 's');
    if (empty) empty.hidden = visible !== 0;
  }));
})();
