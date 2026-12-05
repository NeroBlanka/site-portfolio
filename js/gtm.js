/* ═══════════════════════════════════════════════
   NERO BLANKA DESIGN · Google Tag Manager
   Chargé uniquement après consentement analytique
   (loi 18-07) — événement "nb-consent" émis par
   js/cookie-consent.js.
═══════════════════════════════════════════════ */
(function (w, d, s, l, i) {
  'use strict';

  function granted() {
    try {
      var c = JSON.parse(localStorage.getItem('cookie_consent_v2'));
      if (c) return !!c.analytics;
    } catch (e) {}
    try {
      return localStorage.getItem('cookie_consent') === 'accepted';
    } catch (e) {
      return false;
    }
  }

  function loadGTM() {
    if (w.__nbGtm) return;
    w.__nbGtm = 1;
    w[l] = w[l] || [];
    w[l].push({ 'gtm.start': new Date().getTime(), event: 'gtm.js' });
    var f = d.getElementsByTagName(s)[0];
    var j = d.createElement(s);
    var dl = l !== 'dataLayer' ? '&l=' + l : '';
    j.async = true;
    j.src = 'https://www.googletagmanager.com/gtm.js?id=' + i + dl;
    f.parentNode.insertBefore(j, f);
  }

  if (granted()) loadGTM();
  d.addEventListener('nb-consent', function (e) {
    if (e && e.detail && e.detail.analytics) loadGTM();
  });
})(window, document, 'script', 'dataLayer', 'GTM-WZ64K5ZX');
