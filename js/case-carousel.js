/* Nero Blanka — survol des cartes portfolio : défilement des visuels v2 */
(function () {
  'use strict';

  var cards = document.querySelectorAll('.portfolio-card[data-images]');
  if (!cards.length) return;

  var canHover = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!canHover || reduced) return;

  var INTERVAL = 1100;
  var stoppers = [];

  cards.forEach(function (card) {
    var visual = card.querySelector('.portfolio-visual');
    var img = visual && visual.querySelector('img');
    var source = visual && visual.querySelector('picture source[srcset]');
    var list = (card.getAttribute('data-images') || '').split('|').filter(Boolean);
    if (!img || !list.length) return;

    var origSrc = img.getAttribute('src');
    var origSrcset = source ? source.getAttribute('srcset') : null;
    list = list.filter(function (src) { return src !== origSrc && src !== origSrcset; });
    var total = list.length + 1;
    if (total < 2) return;

    var index = 0;
    var timer = null;
    var cache = [];
    var restoreTimer = null;

    var count = document.createElement('span');
    count.className = 'portfolio-shot-count';
    count.setAttribute('aria-hidden', 'true');
    visual.appendChild(count);

    function preload() {
      if (cache.length) return;
      list.forEach(function (src) {
        var im = new Image();
        im.src = src;
        cache.push(im);
      });
    }

    function apply(src, srcset) {
      if (img.getAttribute('src') !== src) img.setAttribute('src', src);
      if (source) {
        var value = srcset || src;
        if (source.getAttribute('srcset') !== value) source.setAttribute('srcset', value);
      }
    }

    function show(n) {
      index = (n + total) % total;
      if (index === 0) {
        apply(origSrc, origSrcset);
      } else {
        apply(list[index - 1], list[index - 1]);
      }
      count.textContent = (index + 1) + ' / ' + total;
    }

    function start() {
      clearTimeout(restoreTimer);
      preload();
      show(0);
      count.classList.add('is-on');
      if (timer) clearInterval(timer);
      timer = setInterval(function () {
        if (card.hidden || document.hidden) { stop(); return; }
        show(index + 1);
      }, INTERVAL);
    }

    function stop() {
      if (timer) { clearInterval(timer); timer = null; }
      count.classList.remove('is-on');
      clearTimeout(restoreTimer);
      restoreTimer = setTimeout(function () {
        if (!timer) show(0);
      }, 260);
    }

    stoppers.push(stop);
    card.addEventListener('mouseenter', start);
    card.addEventListener('mouseleave', stop);
  });

  if (stoppers.length) {
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) stoppers.forEach(function (fn) { fn(); });
    });
  }
})();
