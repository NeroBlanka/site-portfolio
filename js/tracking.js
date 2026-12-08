/* ═══════════════════════════════════════════════
   NERO BLANKA DESIGN · Plan de mesure GA4
   ═══════════════════════════════════════════════ */
window.dataLayer = window.dataLayer || [];

function trackEvent(eventName, eventData = {}) {
  window.dataLayer.push({
    event: eventName,
    ...eventData
  });
  // Envoi direct à GA4 (gtag défini par consent-gate.js après consentement).
  try {
    if (typeof window.gtag === 'function') {
      window.gtag('event', eventName, eventData);
    }
  } catch (_) {}
}

/* Conversions — toute réponse 2xx des endpoints de formulaire = lead généré.
   Couvre le formulaire de contact, le calculateur d'estimation et la newsletter. */
(function () {
  'use strict';
  if (window.__nbFetchTracked) return;
  window.__nbFetchTracked = 1;
  var origFetch = window.fetch;
  if (typeof origFetch !== 'function') return;
  window.fetch = function (input, init) {
    var url = typeof input === 'string' ? input : (input && input.url) || '';
    return origFetch.apply(this, arguments).then(function (res) {
      try {
        if (res && res.ok) {
          if (/\/api\/submit-estimation\.php/.test(url)) {
            trackEvent('generate_lead', { form: 'estimation' });
          } else if (/\/api\/subscribe\.php/.test(url)) {
            trackEvent('generate_lead', { form: 'newsletter' });
          } else if (/\/api\/submit\.php/.test(url)) {
            trackEvent('generate_lead', { form: 'contact' });
          }
        }
      } catch (_) {}
      return res;
    });
  };
})();

document.addEventListener('DOMContentLoaded', function() {
  document.querySelectorAll('.btn-primary, .hero-actions a, .nav-cta').forEach(btn => {
    btn.addEventListener('click', () => {
      trackEvent('click_cta', {
        cta_text: btn.textContent.trim(),
        cta_location: btn.closest('section')?.id || 'unknown'
      });
    });
  });

  const whatsappBtn = document.querySelector('.whatsapp-btn');
  if (whatsappBtn) {
    whatsappBtn.addEventListener('click', () => {
      trackEvent('click_whatsapp', { source: 'floating_button' });
    });
  }

  document.querySelectorAll('a[href^="tel:"]').forEach(link => {
    link.addEventListener('click', () => {
      trackEvent('click_phone', { phone_number: link.href });
    });
  });

  document.querySelectorAll('a[href*="wa.me"]').forEach(link => {
    if (link.classList.contains('whatsapp-btn')) return;
    link.addEventListener('click', () => {
      trackEvent('click_whatsapp', { source: 'inline' });
    });
  });

  document.querySelectorAll('a[href^="mailto:"]').forEach(link => {
    link.addEventListener('click', () => {
      trackEvent('click_email', { source: 'inline' });
    });
  });

  const form = document.getElementById('contactForm');
  if (form) {
    form.addEventListener('focusin', () => {
      trackEvent('start_form', { form_name: 'contact' });
    }, { once: true });
  }

  if (form) {
    form.addEventListener('submit', () => {
      trackEvent('form_submit_attempt', {
        form_id: 'contact',
        project_type: document.getElementById('contactType')?.value || 'unknown'
      });
    });
  }

  document.querySelectorAll('.projet-card').forEach(card => {
    card.addEventListener('click', () => {
      trackEvent('view_project', {
        project_id: card.dataset.id,
        project_title: card.querySelector('.projet-title')?.textContent || 'unknown'
      });
    });
  });

  const calEmbed = document.getElementById('rendez-vous') || document.querySelector('[data-cal-embed]');
  if (calEmbed) {
    if ('IntersectionObserver' in window) {
      const calObserver = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            trackEvent('cal_section_view', { call_type: 'brief' });
            calObserver.disconnect();
          }
        });
      }, { threshold: 0.3 });
      calObserver.observe(calEmbed);
    }
    document.querySelectorAll('a[href*="app.cal.eu"], a[href*="cal.eu"]').forEach(function (link) {
      link.addEventListener('click', function () {
        trackEvent('cal_booking_intent', {
          meeting_type: /decouverte|discovery/i.test(link.href) ? 'decouverte_20' : 'brief_45',
          source: 'link'
        });
      });
    });
    document.querySelectorAll('.rdv-tab').forEach(function (tab) {
      tab.addEventListener('click', function () {
        trackEvent('cal_booking_intent', { meeting_type: tab.dataset.tab || 'brief_45', source: 'tab' });
      });
    });
  }

  document.querySelectorAll('.problem-section a').forEach(link => {
    link.addEventListener('click', () => {
      trackEvent('click_problem_solution', { cta_text: link.textContent.trim() });
    });
  });
});
