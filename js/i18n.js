/* ═══════════════════════════════════════════════════════════
   NERO BLANKA — Moteur de traduction FR/EN v4
   - texte + attributs (placeholder, aria-label, title, alt)
   - <title> et meta description/og/twitter
   - re-traduction après les rendus dynamiques (CMS cms-data.json)
   ═══════════════════════════════════════════════════════════ */

(function() {
  'use strict';

  // Les pages /en/ sont anglaises par nature : le moteur s'y lance toujours,
  // même sans localStorage (visite directe, lien partagé, moteur de recherche).
  var isEnPath = /^\/en(\/|$)/.test(location.pathname);
  var currentLang = isEnPath ? 'en' : 'fr';
  try { if (!isEnPath) currentLang = localStorage.getItem('nb_lang') || 'fr'; } catch (e) {}

  var textMap = {};
  var nMap = null;
  var HAS = Object.prototype.hasOwnProperty;

  // ── Charger les paires FR→EN (fichier compact, asynchrone) ──
  // Index normalisé construit une seule fois, réutilisé par chaque passe.
  function applyPairs(pairs) {
    for (var k in pairs) {
      if (!HAS.call(pairs, k)) continue;
      var f = String(k).trim();
      var e = String(pairs[k] || '').trim();
      if (f && e && f !== e) textMap[f] = e;
    }
    nMap = {};
    for (var key in textMap) {
      if (!HAS.call(textMap, key)) continue;
      nMap[norm(key)] = textMap[key];
    }
  }

  function norm(s) {
    return String(s).replace(/\s+/g, ' ').trim();
  }

  function lookup(t) {
    if (!nMap || !t) return '';
    var v = nMap[norm(t)];
    return v && norm(v) !== norm(t) ? v : '';
  }

  // ── Texte ──
  function walkDOM(node) {
    if (!node) return;
    if (node.nodeType === 3) { // TEXT
      var raw = node.textContent;
      var t = raw.trim();
      if (t.length > 2) {
        var translated = lookup(t);
        if (translated) {
          var leading = raw.match(/^(\s*)/)[1];
          var trailing = raw.match(/(\s*)$/)[1];
          node.textContent = leading + translated + trailing;
        }
      }
    } else if (node.nodeType === 1) { // ELEMENT
      var tag = node.tagName;
      if (tag === 'SCRIPT' || tag === 'STYLE' || tag === 'NOSCRIPT' || tag === 'TEXTAREA') return;
      var cn = typeof node.className === 'string' ? node.className : (node.getAttribute('class') || '');
      if (cn.indexOf('lang-switch') > -1 || cn.indexOf('cursor') > -1) return;
      if (node.hasAttribute && node.hasAttribute('data-no-i18n')) return;
      var children = node.childNodes;
      for (var i = 0; i < children.length; i++) {
        walkDOM(children[i]);
      }
    }
  }

  // ── Attributs (placeholder, aria-label, title, alt) ──
  var ATTRS = ['placeholder', 'aria-label', 'title', 'alt'];
  function translateAttrs(root) {
    var els = root.querySelectorAll('[placeholder],[aria-label],[title],[alt]');
    for (var i = 0; i < els.length; i++) {
      var el = els[i];
      var cn = (el.className || '').toString();
      if (cn.indexOf('lang-switch') > -1) continue;
      for (var a = 0; a < ATTRS.length; a++) {
        var v = el.getAttribute(ATTRS[a]);
        if (!v) continue;
        var tr = lookup(v);
        if (tr) el.setAttribute(ATTRS[a], tr);
      }
    }
  }

  // ── <title> et métadonnées ──
  function translateMeta() {
    if (document.title) {
      var t = lookup(document.title);
      if (t) document.title = t;
    }
    var metas = document.querySelectorAll('meta[name="description"],meta[property="og:title"],meta[property="og:description"],meta[name="twitter:title"],meta[name="twitter:description"]');
    for (var i = 0; i < metas.length; i++) {
      var m = metas[i];
      var c = m.getAttribute('content');
      if (!c) continue;
      var tr = lookup(c);
      if (tr) m.setAttribute('content', tr);
    }
  }

  function translate(lang) {
    if (lang !== 'en' || !nMap) return;

    // data-i18n (clés explicites)
    var els = document.querySelectorAll('[data-i18n]');
    for (var j = 0; j < els.length; j++) {
      var el = els[j];
      var key = el.getAttribute('data-i18n');
      var val = textMap[key] || lookup(key);
      if (val) {
        if (val.indexOf('<br') > -1 || val.indexOf('<em') > -1) {
          el.innerHTML = val;
        } else {
          el.textContent = val;
        }
      }
    }

    walkDOM(document.body);
    translateAttrs(document.body);
    translateMeta();

    document.documentElement.setAttribute('lang', 'en');
  }

  // ── Re-traduction après rendu dynamique (CMS cms-data.json, modales…) ──
  function observeDynamicContent() {
    if (typeof MutationObserver === 'undefined') return;
    var timer = null;
    var applying = false;
    function pass() {
      if (applying) return;
      applying = true;
      try {
        walkDOM(document.body);
        translateAttrs(document.body);
        translateMeta();
      } finally {
        applying = false;
      }
    }
    var observer = new MutationObserver(function() {
      if (applying) return;
      clearTimeout(timer);
      timer = setTimeout(pass, 180);
    });
    observer.observe(document.body, { childList: true, subtree: true, characterData: true });
    // Passages garantis aux moments où le CMS et les cartes projets se sont
    // rendus (le contenu dynamique arrive après le HTML statique).
    [300, 700, 1500, 3000, 6000].forEach(function(ms) { setTimeout(pass, ms); });
    setTimeout(function() { pass(); observer.disconnect(); }, 9000);
  }

  // ── Switcher UI ──
  function updateUI(lang) {
    var btns = document.querySelectorAll('.lang-switch, .lang-switch-mobile');
    for (var i = 0; i < btns.length; i++) {
      var btn = btns[i];
      var sp = btn.querySelector('.lang-current');
      if (sp) sp.textContent = lang.toUpperCase();
      // Le switch mobile affiche « FR → EN » : la cible doit suivre la langue.
      var spans = btn.querySelectorAll('span');
      if (spans.length > 1) {
        spans[spans.length - 1].textContent = lang === 'fr' ? 'EN' : 'FR';
      }
      if (lang === 'en') { btn.classList.add('is-en'); } else { btn.classList.remove('is-en'); }
      btn.title = lang === 'fr' ? 'Switch to English' : 'Passer en français';
    }
  }

  // ── Init ──
  function initTranslation() {
    if (currentLang !== 'en') return;
    // Pages /en/ : les textes statiques sont déjà en anglais ; seul un sous-ensemble
    // de paires (contenu CMS FR injecté, liens, boutons) est nécessaire. Le fichier
    // complet (487 Ko) reste utilisé pour le switch FR→EN depuis une page FR.
    var pairsUrl = isEnPath ? '/js/i18n-pairs-en.json?v=1' : '/js/i18n-pairs.json?v=3';
    fetch(pairsUrl, { credentials: 'same-origin' })
      .then(function(r) { if (!r.ok) throw new Error('i18n'); return r.json(); })
      .then(function(pairs) {
        applyPairs(pairs);
        translate('en');
        updateUI('en');
        observeDynamicContent();
      })
      .catch(function() { /* la page reste en FR si le fichier manque */ });
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initTranslation);
  } else {
    initTranslation();
  }

  // Click handler
  document.addEventListener('click', function(e) {
    var btn = e.target;
    while (btn && btn !== document.body) {
      if (btn.classList && (btn.classList.contains('lang-switch') || btn.classList.contains('lang-switch-mobile'))) {
        // Sur les pages /en/ le switcher est un LIEN vers la version FR :
        // on le laisse naviguer (et on fixe nb_lang=fr pour la page d'arrivée).
        if (btn.tagName === 'A' && btn.getAttribute('href')) {
          if (btn.getAttribute('hreflang') === 'fr') {
            try { localStorage.setItem('nb_lang', 'fr'); } catch (err) {}
          }
          return;
        }
        e.preventDefault();
        currentLang = currentLang === 'fr' ? 'en' : 'fr';
        try { localStorage.setItem('nb_lang', currentLang); } catch (err) {}
        location.reload();
        return;
      }
      btn = btn.parentElement;
    }
  });
})();
