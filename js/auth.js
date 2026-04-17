/* ═══════════════════════════════════════════════
   NERO BLANKA DESIGN · Auth
   Gestion session admin (côté client)
   Accès : login.html → admin.html
═══════════════════════════════════════════════ */

'use strict';

(function () {
  const SESSION_KEY  = 'nb_admin_session';
  const SESSION_VAL  = 'granted';

  // Hash SHA-256 des credentials (login + password)
  const CRED_LOGIN_HASH = '528c291e315592e6c54795d834f5cd08a45f46249fae5eb5ce2ee976485e9edf';
  const CRED_PASS_HASH  = 'e8a4e779c3c3c7316d7e932808c9ce2f1a45d858b7a2c53eaf144690a6b1f8bc';

  /* ── Hash SHA-256 d'une chaîne ── */
  async function sha256(str) {
    const buf = await crypto.subtle.digest(
      'SHA-256',
      new TextEncoder().encode(str)
    );
    return Array.from(new Uint8Array(buf))
      .map(b => b.toString(16).padStart(2, '0'))
      .join('');
  }

  /* ── Vérifier les credentials et créer la session ── */
  async function login(loginVal, passVal) {
    const loginHash = await sha256(loginVal.trim());
    const passHash  = await sha256(passVal);
    if (loginHash === CRED_LOGIN_HASH && passHash === CRED_PASS_HASH) {
      sessionStorage.setItem(SESSION_KEY, SESSION_VAL);
      // Récupérer la clé API automatiquement — plus besoin de la saisir manuellement
      // Les images iront directement sur le serveur, localStorage ne se remplit plus
      try {
        const res = await fetch('api/login.php', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ loginHash, passHash }),
        });
        if (res.ok) {
          const data = await res.json();
          if (data.success && data.apiKey) {
            localStorage.setItem('nb_api_key', data.apiKey);
          }
        }
      } catch (e) { /* serveur indisponible — l'admin peut saisir la clé manuellement */ }
      return true;
    }
    return false;
  }

  /* ── Détruire la session et rediriger ── */
  function logout() {
    sessionStorage.removeItem(SESSION_KEY);
    window.location.replace('login.html');
  }

  /* ── Vérifier si l'utilisateur est connecté ── */
  function isAuthenticated() {
    return sessionStorage.getItem(SESSION_KEY) === SESSION_VAL;
  }

  /* ── Requiert une session — redirige si absente ── */
  function requireAuth() {
    if (!isAuthenticated()) {
      window.location.replace('login.html');
    }
  }

  /* ── Exposer l'API publique ── */
  window.NbAuth = { login, logout, isAuthenticated, requireAuth };

  /* ── Auto-protect : si chargé sur admin.html sans session → login ── */
  const path = window.location.pathname;
  if (path.endsWith('admin.html') || path.endsWith('/admin')) {
    requireAuth();
    // Bind bouton logout dès que le DOM est prêt
    document.addEventListener('DOMContentLoaded', () => {
      const btn = document.getElementById('sbLogout');
      if (btn) btn.addEventListener('click', logout);
    });
  }

})();
