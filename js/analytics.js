/* ═══════════════════════════════════════════════
   NERO BLANKA DESIGN — Tracker Analytics
   RGPD-friendly : pas de cookies, pas de données
   personnelles, DNT respecté
   ═══════════════════════════════════════════════ */
(function () {
  'use strict';

  // Respecter Do Not Track
  if (navigator.doNotTrack === '1' || window.doNotTrack === '1') return;

  // Ne pas traquer l'admin
  if (location.pathname.toLowerCase().includes('admin')) return;

  // Vérifier le consentement Loi 18-07 (cookie_consent_v2)
  try {
    const consent = JSON.parse(localStorage.getItem('cookie_consent_v2'));
    if (!consent || !consent.analytics) return; // Pas de consentement analytiques → ne pas traquer
  } catch(_) {
    // Pas de consentement v2 → vérifier l'ancien format
    try {
      const old = localStorage.getItem('cookie_consent');
      if (old !== 'accepted') return;
    } catch(_) { return; }
  }

  const API = '/api/analytics.php'; // chemin absolu : marche aussi depuis /en/, /blog/...

  /* ── Session ID — nouveau par onglet / session navigateur ── */
  function getSessionId() {
    let sid = sessionStorage.getItem('_nb_sid');
    if (!sid) {
      const buf = new Uint8Array(16);
      crypto.getRandomValues(buf);
      sid = Array.from(buf).map(b => b.toString(16).padStart(2, '0')).join('');
      sessionStorage.setItem('_nb_sid', sid);
    }
    return sid;
  }

  /* ── Détection appareil ── */
  function getDevice() {
    const ua = navigator.userAgent;
    if (/tablet|ipad|playbook|silk|(android(?!.*mobi))/i.test(ua)) return 'tablet';
    if (/mobi|android|iphone|ipod|blackberry|opera mini|iemobile|wpdesktop/i.test(ua)) return 'mobile';
    return 'desktop';
  }

  /* ── Source de trafic ── */
  function getSource() {
    const ref = document.referrer;
    if (!ref) return 'direct';
    let refHost;
    try { refHost = new URL(ref).hostname.replace(/^www\./, ''); } catch (_) { return 'referral'; }
    const cur = location.hostname.replace(/^www\./, '');
    if (refHost === cur) return 'internal'; // navigation interne
    if (/google|bing|yahoo|duckduckgo|baidu|yandex|qwant|ecosia/i.test(refHost)) return 'search';
    if (/facebook|instagram|twitter|x\.com|linkedin|tiktok|youtube|pinterest|snapchat|whatsapp|telegram/i.test(refHost)) return 'social';
    return 'referral';
  }

  // Source de la visite : la 1re page vue dans l'onglet fixe l'attribution
  // (conservée en sessionStorage), la navigation interne suivante la réutilise.
  // Sans ça, seule la page d'entrée serait comptée et tout le trafic faussé.
  let source = getSource();
  if (source === 'internal') {
    try { source = sessionStorage.getItem('_nb_src') || 'direct'; } catch (_) { source = 'direct'; }
  } else {
    try { sessionStorage.setItem('_nb_src', source); } catch (_) {}
  }

  const startTime = Date.now();
  const sessionId = getSessionId();
  const viewId    = sessionId + '_' + Date.now();
  let   durationSent = false;

  /* ── Envoi de la vue ── */
  function sendView() {
    const ref = document.referrer;
    let refHost = '';
    try { if (ref) refHost = new URL(ref).hostname; } catch (_) {}

    var ctrl = new AbortController();
    var tid  = setTimeout(function () { ctrl.abort(); }, 5000);
    fetch(API, {
      method:    'POST',
      headers:   { 'Content-Type': 'application/json' },
      body:      JSON.stringify({
        action:     'view',
        view_id:    viewId,
        page:       location.pathname,
        referrer:   refHost,
        source:     source,
        device:     getDevice(),
        session_id: sessionId,
      }),
      keepalive: true,
      signal:    ctrl.signal,
    }).then(function () { clearTimeout(tid); }).catch(function () { clearTimeout(tid); });
  }

  /* ── Envoi de la durée à la sortie ── */
  function sendDuration() {
    if (durationSent) return;
    durationSent = true;
    const duration = Math.min(Math.round((Date.now() - startTime) / 1000), 3600);
    if (duration < 1) return;
    const payload = JSON.stringify({ action: 'duration', view_id: viewId, duration: duration });
    if (navigator.sendBeacon) {
      navigator.sendBeacon(API, payload);
    } else {
      fetch(API, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: payload, keepalive: true })
        .catch(function () {});
    }
  }

  // Démarrer
  sendView();
  window.addEventListener('beforeunload', sendDuration);
  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState === 'hidden') sendDuration();
  });
})();
