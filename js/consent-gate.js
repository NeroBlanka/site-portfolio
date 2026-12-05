/* Chargement conditionné au consentement (loi 18-07).
   Aucun script Google (gtag/GTM) avant une acceptation explicite.
   Déclenché au chargement si le consentement analytique existe déjà,
   ou par l'événement "nb-consent" émis par js/cookie-consent.js. */
(function () {
  'use strict';
  var IDS = { ga: 'G-R931HTNR4F', aw: 'AW-561405508', gtm: 'GTM-WZ64K5ZX' };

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

  function loadGtag() {
    if (window.__nbGtag) return;
    window.__nbGtag = 1;
    var s = document.createElement('script');
    s.async = true;
    s.src = 'https://www.googletagmanager.com/gtag/js?id=' + IDS.ga;
    document.head.appendChild(s);
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    gtag('js', new Date());
    gtag('consent', 'default', {
      ad_storage: 'denied', ad_user_data: 'denied',
      ad_personalization: 'denied', analytics_storage: 'denied'
    });
    gtag('consent', 'update', {
      ad_storage: 'granted', ad_user_data: 'granted',
      ad_personalization: 'granted', analytics_storage: 'granted'
    });
    gtag('config', IDS.ga);
    gtag('config', IDS.aw);
  }

  function loadGtm() {
    if (window.__nbGtm) return;
    window.__nbGtm = 1;
    (function (w, d, s, l, i) {
      w[l] = w[l] || [];
      w[l].push({ 'gtm.start': new Date().getTime(), event: 'gtm.js' });
      var f = d.getElementsByTagName(s)[0], j = d.createElement(s);
      var dl = l !== 'dataLayer' ? '&l=' + l : '';
      j.async = true;
      j.src = 'https://www.googletagmanager.com/gtm.js?id=' + i + dl;
      f.parentNode.insertBefore(j, f);
    })(window, document, 'script', 'dataLayer', IDS.gtm);
  }

  function start() { loadGtag(); loadGtm(); }

  if (granted()) {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, { once: true });
    else start();
  }
  document.addEventListener('nb-consent', function (e) {
    if (e && e.detail && e.detail.analytics) start();
  });
})();
