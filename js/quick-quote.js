/* Nero Blanka — formulaire de devis court (landings) v1 */
(function () {
  'use strict';
  var forms = document.querySelectorAll('form[data-quick-quote]');
  if (!forms.length) return;

  function status(form, text, ok) {
    var el = form.querySelector('[data-qq-status]');
    if (!el) return;
    el.textContent = text;
    el.style.color = ok ? '#b9f2c8' : '#ffb4a8';
  }

  async function token() {
    try {
      var r = await fetch('/api/csrf-token.php', { credentials: 'same-origin', cache: 'no-store' });
      if (!r.ok) return '';
      var d = await r.json();
      return d && d.token ? d.token : '';
    } catch (e) { return ''; }
  }

  forms.forEach(function (form) {
    var btn = form.querySelector('button[type="submit"]');
    form.addEventListener('submit', async function (e) {
      e.preventDefault();
      if (!form.checkValidity()) { form.reportValidity(); return; }
      var consent = form.querySelector('input[name="consent"]');
      if (consent && !consent.checked) {
        status(form, 'Merci de cocher la case de consentement.', false);
        return;
      }
      var original = btn ? btn.textContent : '';
      if (btn) { btn.disabled = true; btn.textContent = 'Envoi…'; }
      status(form, '', true);

      var fd = new FormData(form);
      fd.set('lang', 'fr');
      var t = await token();
      if (t) fd.set('csrf_token', t);

      try {
        var res = await fetch('/api/submit.php', { method: 'POST', body: fd, credentials: 'same-origin' });
        if (res.status === 403) {
          var t2 = await token();
          if (t2) fd.set('csrf_token', t2);
          res = await fetch('/api/submit.php', { method: 'POST', body: fd, credentials: 'same-origin' });
        }
        if (!res.ok) throw new Error('send');
        form.reset();
        form.querySelectorAll('input,textarea,button').forEach(function (el) { el.disabled = true; });
        status(form, 'Merci ! Votre demande est bien reçue. Réponse sous 24 h ouvrées.', true);
        window.dataLayer = window.dataLayer || [];
        window.dataLayer.push({ event: 'generate_lead', method: 'quick_quote', project_type: fd.get('project_type') || '' });
      } catch (err) {
        if (btn) { btn.disabled = false; btn.textContent = original; }
        status(form, 'Envoi impossible pour le moment. Écrivez à contact@neroblanka.com.', false);
      }
    });
  });
})();
