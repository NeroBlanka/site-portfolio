/* ══════════════════════════════════════
   NERO BLANKA — Cal.com integration
══════════════════════════════════════ */

const NB_CAL_LINKS = {
  brief:      'neroblanka/brief-projet-identite-visuelle-3d-ia-neroblanka',
  decouverte: 'neroblanka/appel-decouverte-gratuit-neroblanka',
};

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

document.addEventListener('DOMContentLoaded', function () {
  // Init embed par défaut (brief)
  const defaultDiv = document.getElementById('cal-embed-brief');
  if (defaultDiv) {
    nbCalInit('brief-projet-neroblanka', NB_CAL_LINKS.brief, 'cal-embed-brief');
  }

  // Onglets
  const tabs = document.querySelectorAll('.rdv-tab');
  const wrap = document.getElementById('rdvEmbed');
  if (!tabs.length || !wrap) return;

  tabs.forEach(function (tab) {
    tab.addEventListener('click', function () {
      tabs.forEach(function (t) { t.classList.remove('rdv-tab--active'); });
      tab.classList.add('rdv-tab--active');

      const type  = tab.dataset.tab;
      const link  = NB_CAL_LINKS[type] || NB_CAL_LINKS.brief;
      const ns    = 'rdv-' + type;
      const divId = 'cal-embed-' + type;

      wrap.innerHTML = '<div style="width:100%" id="' + divId + '"></div>';

      if (window.Cal) {
        nbCalInit(ns, link, divId);
      }
    });
  });
});
