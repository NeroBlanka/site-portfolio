/* ═══════════════════════════════════════════════
   NERO BLANKA DESIGN · Auth (côté client)
   Les identifiants sont vérifiés UNIQUEMENT côté serveur.
   Aucun hash ni secret n'est stocké dans ce fichier.
   Le jeton de session est dans un cookie HttpOnly (anti-XSS).
   login.html → login() → api/login.php → cookie HttpOnly → admin.html
═══════════════════════════════════════════════ */

'use strict';

(function () {
  const SESSION_KEY = 'nb_admin_session';
  const SESSION_VAL = 'granted';

  /* ── Authentifier auprès du serveur ── */
  async function login(loginVal, passVal) {
    try {
      const res = await fetch('api/login.php', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ login: (loginVal || '').trim(), password: passVal || '' }),
      });
      if (!res.ok) return false;
      const data = await res.json();
      if (data && data.success) {
        // Le token est maintenant dans un cookie HttpOnly — pas de localStorage
        sessionStorage.setItem(SESSION_KEY, SESSION_VAL);
        return true;
      }
      return false;
    } catch (e) {
      return false; // serveur indisponible
    }
  }

  /* ── Détruire la session et rediriger ── */
  async function logout() {
    sessionStorage.removeItem(SESSION_KEY);
    // Invalider le cookie côté serveur
    try { await fetch('api/logout.php', { method: 'POST' }); } catch (_) {}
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
