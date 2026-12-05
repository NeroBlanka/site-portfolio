/* ══════════════════════════════════════
   NERO BLANKA — Cal.com integration
══════════════════════════════════════ */

const NB_CAL_DEFAULTS = {
  brief:      'neroblanka/brief-projet-identite-visuelle-3d-ia-neroblanka',
  decouverte: 'neroblanka/appel-decouverte-gratuit-neroblanka',
};

function nbCalLinks() {
  // Liens éditables depuis l'admin (cms-data.json) — fallback constantes
  // Source 1 : mémoire partagée de cms.js (déjà chargée) ; source 2 : localStorage
  const clean = v => (typeof v === 'string' ? v.replace(/[<>"'&\s]/g, '').slice(0, 120) : '');
  try {
    if (typeof window !== 'undefined' && window._nbCmsData && typeof window._nbCmsData === 'object') {
      const d = window._nbCmsData;
      const b = clean(d['cal.brief']), dc = clean(d['cal.decouverte']);
      if (b || dc) return { brief: b || NB_CAL_DEFAULTS.brief, decouverte: dc || NB_CAL_DEFAULTS.decouverte };
    }
  } catch (_) {}
  try {
    const saved = localStorage.getItem('nb_cms_data');
    if (saved) {
      const d = JSON.parse(saved);
      return {
        brief:      clean(d['cal.brief'])      || NB_CAL_DEFAULTS.brief,
        decouverte: clean(d['cal.decouverte']) || NB_CAL_DEFAULTS.decouverte,
      };
    }
  } catch (_) {}
  return { ...NB_CAL_DEFAULTS };
}
// NB_CAL_LINKS figé supprimé : nbCalLinks() est appelé à chaque usage
// (le CMS remplit localStorage après le chargement des scripts defer)

function nbCalInit(namespace, calLink, divId) {
  (function (C, A, L) {
    let p = function (a, ar) { a.q.push(ar); };
    let d = C.document;
    C.Cal = C.Cal || function () {
      let cal = C.Cal; let ar = arguments;
      if (!cal.loaded) {
        cal.ns = {}; cal.q = cal.q || [];
        d.head.appendChild(d.createElement('script')).src = A;
        cal.loaded = true;
      }
      if (ar[0] === L) {
        const api = function () { p(api, arguments); };
        const ns = ar[1];
        api.q = api.q || [];
        if (typeof ns === 'string') { cal.ns[ns] = cal.ns[ns] || api; p(cal.ns[ns], ar); p(cal, ['initNamespace', ns]); }
        else p(cal, ar);
        return;
      }
      p(cal, ar);
    };
  })(window, 'https://app.cal.eu/embed/embed.js', 'init');

  Cal('init', namespace, { origin: 'https://app.cal.eu' });
  Cal.ns[namespace]('inline', {
    elementOrSelector: '#' + divId,
    config: { layout: 'month_view', useSlotsViewOnSmallScreen: 'true' },
    calLink: calLink,
  });
  Cal.ns[namespace]('ui', { hideEventTypeDetails: false, layout: 'month_view', theme: 'dark' });
}

function nbCalShowFallback(wrap, link) {
  if (!wrap || wrap.querySelector('.rdv-fallback')) return;
  const isEn = ((document.documentElement.lang || 'fr') + '').toLowerCase().indexOf('en') === 0;
  const url = 'https://app.cal.eu/' + link;
  const box = document.createElement('div');
  box.className = 'rdv-fallback';
  box.style.cssText = 'text-align:center;padding:56px 24px;';
  const msg = document.createElement('p');
  msg.style.cssText = 'color:rgba(255,255,255,0.7);margin-bottom:20px;font-size:0.95rem;line-height:1.7;';
  msg.textContent = isEn
    ? 'The calendar is taking too long to load. Book directly on Cal.com :'
    : 'Le calendrier met trop de temps à charger. Réservez directement sur Cal.com :';
  const btn = document.createElement('a');
  btn.href = url;
  btn.target = '_blank';
  btn.rel = 'noopener';
  btn.className = 'btn-white';
  btn.textContent = isEn ? 'Open the calendar →' : 'Ouvrir le calendrier →';
  box.appendChild(msg);
  box.appendChild(btn);
  wrap.innerHTML = '';
  wrap.appendChild(box);
}

function nbCalWatch(wrap, link, divId) {
  setTimeout(function () {
    const box = (divId && document.getElementById(divId)) || wrap;
    if (!box || !document.contains(box)) return;
    const frame = box.querySelector('iframe') || wrap.querySelector('iframe');
    let ok = false;
    try {
      if (frame) {
        const cs = window.getComputedStyle(frame);
        const r = frame.getBoundingClientRect();
        ok = cs.visibility !== 'hidden' && cs.display !== 'none' && r.height > 60 && r.width > 60;
      }
    } catch (_) { ok = false; }
    if (!ok) nbCalShowFallback(wrap, link);
  }, 9000);
}

document.addEventListener('DOMContentLoaded', function () {
  // Lazy load : ne charger le calendrier que quand la section #rendez-vous est visible
  const rdvSection = document.getElementById('rendez-vous');
  if (!rdvSection) return;

  let done = false;
  const load = () => {
    if (done) return;
    done = true;
    try { observer.disconnect(); } catch (_) {}

        // Init embed par défaut (brief)
        const defaultDiv = document.getElementById('cal-embed-brief');
        const defaultWrap = document.getElementById('rdvEmbed');
        if (defaultDiv) {
          const briefLink = nbCalLinks().brief;
          nbCalInit('brief-projet-neroblanka', briefLink, 'cal-embed-brief');
          nbCalWatch(defaultWrap || defaultDiv.parentNode, briefLink, 'cal-embed-brief');
        }

        // Onglets
        const tabs = document.querySelectorAll('.rdv-tab');
        const wrap = document.getElementById('rdvEmbed');
        if (tabs.length && wrap) {
          tabs.forEach(function (tab) {
            tab.addEventListener('click', function () {
              tabs.forEach(function (t) { t.classList.remove('rdv-tab--active'); });
              tab.classList.add('rdv-tab--active');

              const type  = tab.dataset.tab;
              const links = nbCalLinks();
              const link  = links[type] || links.brief;
              const ns    = 'rdv-' + type;
              const divId = 'cal-embed-' + type;

              wrap.innerHTML = '<div style="width:100%" id="' + divId + '"></div>';

              if (window.Cal) {
                nbCalInit(ns, link, divId);
                nbCalWatch(wrap, link, divId);
              } else {
                nbCalShowFallback(wrap, link);
              }
            });
          });
        }
  };

  const observer = ('IntersectionObserver' in window)
    ? new IntersectionObserver((entries) => {
        entries.forEach(entry => {
          if (entry.isIntersecting) load();
        });
      }, { rootMargin: '200px' })
    : null;
  if (observer) {
    observer.observe(rdvSection);
    // Sécurité : si déjà visible ou observer inactif, charger après 3 s
    setTimeout(load, 3000);
  } else {
    load();
  }
});
