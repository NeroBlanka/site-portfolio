/* ═══════════════════════════════════════════════
   NERO BLANKA DESIGN · Gestion cookie consent v3
   Modale : aria-modal, piège de focus, verrou de scroll.
   ═══════════════════════════════════════════════ */
document.addEventListener('DOMContentLoaded', function() {
  var banner   = document.getElementById('cookieConsent');
  var reopen   = document.getElementById('cookieReopen');
  var accept   = document.getElementById('cookieAccept');
  var reject   = document.getElementById('cookieReject');
  var save     = document.getElementById('cookieSave');
  var close    = document.getElementById('cookieClose');
  var analyticsCk = document.getElementById('ccAnalytics');
  var functionalCk = document.getElementById('ccFunctional');
  var isOpen = false;
  var inerted = [];
  var lastFocus = null;

  function loadConsent() {
    try { return JSON.parse(localStorage.getItem('cookie_consent_v2')); } catch(_) { return null; }
  }

  function applyConsent(c) {
    if (!c) return;
    if (c.analytics) { window._nbAnalyticsAllowed = true; }
    if (c.functional) { window._nbFunctionalAllowed = true; }
    // Pont vers Google Consent Mode V2 : débloque GA4 si analytiques acceptés
    try {
      window.dataLayer = window.dataLayer || [];
      function gtag(){ window.dataLayer.push(arguments); }
      gtag('consent', 'update', {
        'ad_storage': c.analytics ? 'granted' : 'denied',
        'ad_user_data': c.analytics ? 'granted' : 'denied',
        'ad_personalization': c.analytics ? 'granted' : 'denied',
        'analytics_storage': c.analytics ? 'granted' : 'denied'
      });
    } catch (_) {}
  }

  /* Bandeau non bloquant (2026-12) : il s'affiche en bas de page sans
     verrouiller le scroll ni désactiver le contenu. Le focus y est placé
     pour les lecteurs d'écran, sans piège de focus. */
  function focusables() {
    if (!banner) return [];
    return Array.prototype.slice.call(
      banner.querySelectorAll('a[href], button, input, select, textarea, summary, [tabindex]:not([tabindex="-1"])')
    ).filter(function(el) {
      return !el.disabled && el.offsetParent !== null;
    });
  }

  function showBanner(trigger) {
    if (!banner) return;
    lastFocus = trigger || document.activeElement;
    isOpen = true;
    banner.style.display = 'flex';
    if (reopen) reopen.style.display = 'none';
    var first = focusables()[0];
    if (first) first.focus({ preventScroll: true });
    else { banner.setAttribute('tabindex', '-1'); banner.focus({ preventScroll: true }); }
  }

  function hideBanner() {
    if (!banner) return;
    isOpen = false;
    banner.style.display = 'none';
    if (reopen) reopen.style.display = 'inline-flex';
    if (lastFocus && lastFocus.focus && lastFocus !== document.body) {
      lastFocus.focus({ preventScroll: true });
    }
    lastFocus = null;
  }

  // Le bouton de réouverture doit fonctionner même si le choix a été fait
  // pendant cette visite.
  if (reopen) reopen.addEventListener('click', function() { showBanner(reopen); });

  // Ancrage dans la ligne légale du footer : plus de pastille flottante sur le contenu.
  var legal = document.querySelector('.nb-footer-legal');
  if (legal && reopen) legal.appendChild(reopen);

  var existing = loadConsent();
  if (existing) {
    applyConsent(existing);
    if (analyticsCk) analyticsCk.checked = !!existing.analytics;
    if (functionalCk) functionalCk.checked = !!existing.functional;
    if (reopen) reopen.style.display = 'inline-flex';
  } else {
    showBanner(null);
  }

  function persist(opts) {
    var data = { analytics: !!opts.analytics, functional: !!opts.functional, ts: Date.now(), version: 1 };
    try { localStorage.setItem('cookie_consent_v2', JSON.stringify(data)); } catch(_) {}
    applyConsent(data);
    hideBanner();
    try { document.dispatchEvent(new CustomEvent('nb-consent', { detail: data })); } catch(_) {}
  }

  if (accept) accept.addEventListener('click', function() { persist({ analytics: true, functional: true }); });
  if (reject) reject.addEventListener('click', function() { persist({ analytics: false, functional: false }); });
  if (save) save.addEventListener('click', function() { persist({ analytics: analyticsCk && analyticsCk.checked, functional: functionalCk && functionalCk.checked }); });
  if (close) close.addEventListener('click', function() { hideBanner(); });

  // Legacy support: convert old consent format
  try {
    var old = localStorage.getItem('cookie_consent');
    if (old === 'accepted' && !existing) { persist({ analytics: true, functional: true }); localStorage.removeItem('cookie_consent'); }
    else if (old === 'rejected' && !existing) { persist({ analytics: false, functional: false }); localStorage.removeItem('cookie_consent'); }
  } catch(_) {}
});
