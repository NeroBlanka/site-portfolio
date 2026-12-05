const STATE = { answers: {}, selectedOptions: [], currentStep: 1, totalSteps: 8 };
const FIELD_KEYS = { 1:'prestation', 2:'complexite', 3:'secteur', 4:'supports', 5:'urgence', 6:'existant', 7:'options', 8:'contact' };
const CASE_STUDY_MAP = {
  startup: { href: 'case-study-4.html', title: 'Retail experience — Gliss & Amir Clean', reason: 'Deux dispositifs d’expérience en point de vente, du concept aux rendus.' },
  pme: { href: 'case-study-3.html', title: 'Programme Lesieur — 3 dispositifs', reason: 'Un stand, de la PLV et un food truck conçus avec la même direction artistique.' },
  agence: { href: 'case-study-4.html', title: 'Retail experience — Gliss & Amir Clean', reason: 'Un exemple de dispositif pensé pour être fabriqué et activé.' },
  autre: { href: 'case-study-2.html', title: 'Stands 100 m² — Tayal & SATPA', reason: 'Deux façons d’organiser 100 m² selon le nombre de marques à représenter.' }
};

function selectOpt(el) {
  const parent = el.closest('.options');
  parent.querySelectorAll('.option').forEach(o => o.classList.remove('selected'));
  el.classList.add('selected');
  document.getElementById('nextBtn').disabled = false;
}

function toggleOpt(el) {
  el.classList.toggle('selected');
  /* Activer le bouton "Suivant" quand au moins une option est cochée */
  const stepEl = el.closest('.step');
  const hasSelection = stepEl && stepEl.querySelector('.opt-toggle.selected');
  document.getElementById('nextBtn').disabled = !hasSelection;
}

function getSelectedValue(step) {
  const stepEl = document.querySelector(`.step[data-step="${step}"]`);
  if (step === 7) {
    return Array.from(stepEl.querySelectorAll('.opt-toggle.selected')).map(el => el.dataset.value);
  }
  const sel = stepEl?.querySelector('.option.selected');
  return sel ? sel.dataset.value : null;
}

function nextStep() {
  const val = getSelectedValue(STATE.currentStep);

  // Étape 8 (contact) : validation spéciale
  if (STATE.currentStep === 8) {
    const email = document.getElementById('calcEmail')?.value?.trim();
    const phone = document.getElementById('calcPhone')?.value?.trim();
    const consent = document.getElementById('calcConsent')?.checked;

    const wantsEmail = !!email;
    if (wantsEmail && !email.includes('@')) {
      alert('Veuillez entrer une adresse email valide.');
      return;
    }
    if (wantsEmail && !consent) {
      alert('Veuillez accepter la politique de confidentialité.');
      return;
    }

    STATE.answers.contact = wantsEmail ? { email, phone: phone || null } : null;
    calculatePrice(!wantsEmail);
    return;
  }

  // Options (étape 7) sont facultatives — tableau vide accepté
  if (val === null || (STATE.currentStep === 7 && Array.isArray(val))) {
    // Si on est à l'étape 7 sans options, on continue quand même
    STATE.answers[FIELD_KEYS[STATE.currentStep]] = val || [];
    STATE.currentStep++;
    document.querySelector(`.step[data-step="7"]`).classList.remove('active');
    document.querySelector(`.step[data-step="8"]`).classList.add('active');
    updateProgress();
    document.getElementById('nextBtn').disabled = false;
    document.getElementById('nextBtn').textContent = 'Envoyer →';
    return;
  }
  if (val === null) return;

  STATE.answers[FIELD_KEYS[STATE.currentStep]] = val;

  if (STATE.currentStep < STATE.totalSteps) {
    const currentEl = document.querySelector(`.step[data-step="${STATE.currentStep}"]`);
    if (currentEl) currentEl.classList.remove('active');
    STATE.currentStep++;
    const nextEl = document.querySelector(`.step[data-step="${STATE.currentStep}"]`);
    if (nextEl) nextEl.classList.add('active');
    updateProgress();
    document.getElementById('prevBtn').style.visibility = 'visible';
    if (STATE.currentStep === 8) {
      document.getElementById('nextBtn').disabled = false;
      document.getElementById('nextBtn').textContent = 'Envoyer →';
    } else {
      document.getElementById('nextBtn').disabled = (STATE.currentStep === 7 || STATE.currentStep === STATE.totalSteps) ? false : true;
      document.getElementById('nextBtn').textContent = STATE.currentStep === STATE.totalSteps ? 'Estimer →' : 'Suivant →';
    }
  } else {
    calculatePrice();
  }
}

function prevStep() {
  if (STATE.currentStep <= 1) return;
  document.querySelector(`.step[data-step="${STATE.currentStep}"]`)?.classList.remove('active');
  if (document.querySelector(`.step[data-step="result"]`)) {
    document.querySelector(`.step[data-step="result"]`).classList.remove('active');
    document.getElementById('nextBtn').style.display = 'inline-block';
  }
  STATE.currentStep--;
  document.querySelector(`.step[data-step="${STATE.currentStep}"]`)?.classList.add('active');
  updateProgress();
  document.getElementById('nextBtn').disabled = false;
  document.getElementById('prevBtn').style.visibility = STATE.currentStep <= 1 ? 'hidden' : 'visible';
}

function updateProgress() {
  // Les options de l'étape 7 sont facultatives : on ne bloque pas le passage.
  const nextBtn = document.getElementById('nextBtn');
  if (nextBtn && STATE.currentStep === 7) nextBtn.disabled = false;
  document.querySelectorAll('.progress-dot').forEach((dot, i) => {
    if (i + 1 < STATE.currentStep) dot.className = 'progress-dot done';
    else if (i + 1 === STATE.currentStep) dot.className = 'progress-dot active';
    else dot.className = 'progress-dot';
  });
}

function calculatePrice(skipSave) {
  document.querySelector(`.step[data-step="8"]`).classList.remove('active');
  document.querySelector(`.step[data-step="result"]`).classList.add('active');
  document.getElementById('prevBtn').style.display = 'none';
  document.getElementById('nextBtn').style.display = 'none';
  document.getElementById('resultLoading').style.display = 'block';
  document.getElementById('resultContent').style.display = 'none';

  const options = getSelectedValue(7);
  STATE.answers['options'] = options;

  // Envoyer les données au serveur (estimation + contact)
  const payload = {
    ...STATE.answers,
    source: 'calculator',
    timestamp: Date.now()
  };

  // Sauvegarder l'estimation côté serveur (avec CSRF) — seulement si un email a été laissé
  if (!skipSave) fetch('/api/csrf-token.php', { credentials: 'same-origin' })
    .then(r => r.json())
    .then(d => d.token || '')
    .catch(() => '')
    .then(csrfToken => {
      fetch('/api/submit-estimation.php', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': csrfToken },
        body: JSON.stringify(payload)
      }).catch(() => {});
    });

  // Try API first, fallback to client-side algorithm
  fetch('/api/price-engine.php', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(STATE.answers)
  })
  .then(r => r.ok ? r.json() : Promise.reject())
  .then(data => {
    // Garde-fou : si le serveur répond encore avec l'ancien moteur (offres identité),
    // on n'affiche pas ses prix — le calcul retail local fait foi.
    const retailKeys = ['stand_compact', 'stand_signature', 'stand_biniveau', 'pop_store', 'plv', 'mobile', 'mascotte', 'packaging', 'dispositif', 'identite_retail'];
    const serverIsRetail = data && data.success && retailKeys.includes(data.prestation);
    if (serverIsRetail) renderResult(data);
    else renderFallback();
  })
  .catch(() => renderFallback());

  // Track
  window.dataLayer = window.dataLayer || [];
  window.dataLayer.push({ event: 'price_estimate', estimation: STATE.answers });
  if (typeof gtag === 'function') {
    gtag('event', 'estimator_complete', {
      prestation: STATE.answers.prestation || '',
      urgence: STATE.answers.urgence || ''
    });
  }
}

function syncFinalCta() {
  var cta = document.getElementById('ctaFinal');
  if (!cta) return;
  var map = { stand_compact: 'stand', stand_signature: 'stand', stand_biniveau: 'stand', pop_store: 'pop', plv: 'plv', mobile: 'mobile', mascotte: 'mascotte', packaging: 'packaging', agencement: 'agencement', dispositif: 'pop', identite_retail: 'identite' };
  var t = map[STATE.answers.prestation] || 'stand';
  cta.href = 'contact.html?type=' + t;
}

function renderResult(data) {
  syncFinalCta();
  document.getElementById('resultLoading').style.display = 'none';
  const rc = document.getElementById('resultContent');
  rc.style.display = 'block';

  const formatDa = value => Number(value || 0).toLocaleString('fr-DZ') + ' DA';
  const row = (label, value) => {
    const el = document.createElement('div');
    el.className = 'breakdown-row';
    const labelEl = document.createElement('span');
    labelEl.textContent = label;
    const valueEl = document.createElement('span');
    valueEl.textContent = value;
    el.append(labelEl, valueEl);
    return el;
  };

  rc.replaceChildren();
  const priceEl = document.createElement('div');
  priceEl.className = 'result-price';
  priceEl.textContent = formatDa(data.price_mid);
  const rangeEl = document.createElement('div');
  rangeEl.className = 'result-range';
  rangeEl.textContent = 'Fourchette : ' + formatDa(data.total_min) + ' — ' + formatDa(data.total_max);
  const offerEl = document.createElement('div');
  offerEl.className = 'result-offer';
  const scope = estimationScopeCopy();
  offerEl.textContent = String(data.offer_reco || '') + ' · ' + scope.delayLabel + ' : ' + (scope.ranges[STATE.answers.urgence] || String(data.delai_estime || scope.toConfirm));
  const profileEl = document.createElement('p');
  profileEl.className = 'result-profile';
  const profile = buildProfile(data);
  profileEl.textContent = data.profile || profile;
  const caseStudy = data.case_study || CASE_STUDY_MAP[STATE.answers.secteur] || CASE_STUDY_MAP.autre;
  const caseEl = document.createElement('div');
  caseEl.className = 'result-case';
  caseEl.innerHTML = '<strong>Projet pertinent pour votre situation</strong><p>' + caseStudy.reason + '</p><a href="' + caseStudy.href + '">' + caseStudy.title + ' →</a>';
  const breakdown = document.createElement('div');
  breakdown.className = 'breakdown';
  breakdown.append(
    row('Base (' + String(data.prestation || '') + ')', formatDa(data.breakdown.base.min) + ' - ' + formatDa(data.breakdown.base.max)),
    row('Complexité (×' + String(data.breakdown.complexite.multiplier) + ')', '+' + Math.round((data.breakdown.complexite.multiplier - 1) * 100) + '%'),
    row('Secteur (×' + String(data.breakdown.secteur.multiplier) + ')', (data.breakdown.secteur.multiplier > 1 ? '+' : '') + Math.round((data.breakdown.secteur.multiplier - 1) * 100) + '%'),
    row('Urgence (×' + String(data.breakdown.urgence.multiplier) + ')', '+' + Math.round((data.breakdown.urgence.multiplier - 1) * 100) + '%')
  );
  if (Array.isArray(data.options)) {
    data.options.forEach(o => breakdown.appendChild(row('+ ' + String(o.label || ''), 'inclus')));
  }
  const total = row('Estimation', formatDa(data.price_mid));
  total.classList.add('total');
  breakdown.appendChild(total);
  rc.append(priceEl, rangeEl, offerEl, profileEl, caseEl, breakdown);
  appendEstimationScope(rc);
}

function estimationScopeCopy() {
  let english = document.documentElement.lang.toLowerCase().startsWith('en');
  try { english = english || localStorage.getItem('nb_lang') === 'en'; } catch (_) {}
  return english ? {
    delayLabel: 'Indicative delivery estimate (business days)',
    toConfirm: 'To be confirmed in the quote',
    ranges: { urgent: '7–15 business days (indicative)', normal: '15–30 business days (indicative)', large: '30–60 business days (indicative)' },
    note: 'Brand-guideline page counts and delivery estimates are indicative, not universal. They vary with project type, scope, availability and approvals; the final length and schedule are confirmed in the quote.'
  } : {
    delayLabel: 'Délai indicatif (jours ouvrables)',
    toConfirm: 'À confirmer dans le devis',
    ranges: { urgent: '7–15 jours ouvrables (indicatif)', normal: '15–30 jours ouvrables (indicatif)', large: '30–60 jours ouvrables (indicatif)' },
    note: 'Le nombre de pages de la charte et les délais en jours ouvrables sont indicatifs, sans règle universelle. Ils varient selon le type de projet, le périmètre, les disponibilités et les validations ; le volume et le planning sont confirmés dans le devis.'
  };
}

function appendEstimationScope(container) {
  const note = document.createElement('p');
  note.className = 'result-scope-note';
  note.style.cssText = 'margin-top:1.25rem;color:rgba(255,255,255,0.8);font-size:0.9rem;line-height:1.8;';
  note.textContent = estimationScopeCopy().note;
  container.appendChild(note);
}

function buildProfile(data) {
  const labels = {
    prestation: { stand_compact: 'un stand compact à concevoir', stand_signature: 'un stand signature de 60 à 100 m²', stand_biniveau: 'un stand bi-niveau', pop_store: 'un pop store ou un corner', plv: 'une PLV ou un présentoir', mobile: 'une unité mobile', mascotte: 'une mascotte 3D et son kit', packaging: 'des rendus packaging', agencement: 'un agencement de boutique', dispositif: 'un dispositif retail', identite_retail: 'une identité prolongée dans un dispositif' },
    supports: { digital: 'un usage en point de vente', mixte: 'un usage salon et point de vente', event: 'un usage salon ou extérieur grand format' },
    urgence: { urgent: 'délai prioritaire', normal: 'rythme standard', large: 'temps de réflexion confortable', flexible: 'planning flexible' }
  };
  return 'Votre diagnostic : ' + (labels.prestation[STATE.answers.prestation] || 'projet de branding') + ', avec ' + (labels.supports[STATE.answers.supports] || 'des supports à préciser') + ' et un ' + (labels.urgence[STATE.answers.urgence] || 'délai à définir') + '. La fourchette ci-dessus repose sur ces hypothèses et sera affinée dans le brief.';
}

function renderFallback() {
  syncFinalCta();
  // Client-side algorithm (fallback)
  document.getElementById('resultLoading').style.display = 'none';
  const rc = document.getElementById('resultContent');
  rc.style.display = 'block';

  const a = STATE.answers;

  // Agencement de boutique : pas de fourchette publiée, chiffrage sur devis.
  if (a.prestation === 'agencement') {
    const formatDaQ = value => Number(value || 0).toLocaleString('fr-DZ') + ' DA';
    const scopeQ = estimationScopeCopy();
    rc.replaceChildren();
    const priceQ = document.createElement('div');
    priceQ.className = 'result-price';
    priceQ.textContent = 'Sur devis';
    const rangeQ = document.createElement('div');
    rangeQ.className = 'result-range';
    rangeQ.textContent = "La conception d'agencement est chiffrée selon la surface, le nombre de zones et le mobilier.";
    const offerQ = document.createElement('div');
    offerQ.className = 'result-offer';
    offerQ.textContent = 'Agencement de boutique · ' + scopeQ.delayLabel + ' : ' + (scopeQ.ranges[a.urgence] || scopeQ.toConfirm);
    const profileQ = document.createElement('p');
    profileQ.className = 'result-profile';
    profileQ.textContent = buildProfile({});
    const caseQ = document.createElement('div');
    caseQ.className = 'result-case';
    caseQ.innerHTML = '<strong>Projet pertinent pour votre situation</strong><p>Un commerce repensé de l’implantation au mobilier, avec plans et rendus exécutables par les artisans.</p><a href="agencement-boutique-alger.html">Agencement de boutique à Alger →</a>';
    rc.append(priceQ, rangeQ, offerQ, profileQ, caseQ);
    appendEstimationScope(rc);
    return;
  }
  const basePrices = { stand_compact: [110000,180000], stand_signature: [250000,350000], stand_biniveau: [400000,650000], pop_store: [180000,300000], plv: [120000,220000], mobile: [120000,200000], mascotte: [110000,180000], packaging: [30000,80000], dispositif: [120000,220000], identite_retail: [180000,280000] };
  const base = basePrices[a.prestation] || basePrices.stand_compact;
  const complexityMult = { simple:0.8, standard:1.0, complexe:1.3 };
  const sectorMult = { startup:1.0, pme:1.1, agence:0.9, autre:1.0 };
  const supportsMult = { digital:1.0, mixte:1.2, event:1.4 };
  const urgencyMult = { urgent:1.4, normal:1.15, large:1.0, flexible:0.9 };
  const existantMult = { rien:1.1, logo:1.0, charte:0.85, refonte:1.15 };

  const mComplex = complexityMult[a.complexite] || 1;
  const mSector = sectorMult[a.secteur] || 1;
  const mSupports = supportsMult[a.supports] || 1;
  const mUrgency = urgencyMult[a.urgence] || 1;
  const mExistant = existantMult[a.existant] || 1;

  // Les multiplicateurs affinent la lecture, jamais la fourchette publiée :
  // la fourchette affichée reste bornée par les prix publics de chaque format.
  let min = base[0] * mComplex * mSector * mExistant * mUrgency;
  let max = base[1] * mComplex * mSector * mSupports * mUrgency;
  min = Math.max(base[0], Math.min(base[1], min));
  max = Math.max(base[0], Math.min(base[1], max));
  if (max < min) max = min;

  const opts = a.options || [];
  // Les options cadrent le périmètre ; elles ne modifient pas la fourchette.

  const mid = Math.round((min + max) / 2);
  const offerNames = {
    stand_compact: 'Stand compact',
    stand_signature: 'Stand signature',
    stand_biniveau: 'Stand bi-niveau',
    pop_store: 'Pop store / corner',
    plv: 'PLV / présentoirs',
    mobile: 'Mobile retail',
    mascotte: 'Mascotte 3D + kit',
    packaging: 'Rendus packaging',
    dispositif: 'Dispositifs retail',
    identite_retail: 'Identité + retail'
  };

  const formatDa = value => Number(value || 0).toLocaleString('fr-DZ') + ' DA';
  const row = (label, value) => {
    const el = document.createElement('div');
    el.className = 'breakdown-row';
    const labelEl = document.createElement('span');
    labelEl.textContent = label;
    const valueEl = document.createElement('span');
    valueEl.textContent = value;
    el.append(labelEl, valueEl);
    return el;
  };

  rc.replaceChildren();
  const priceEl = document.createElement('div');
  priceEl.className = 'result-price';
  priceEl.textContent = formatDa(mid);
  const rangeEl = document.createElement('div');
  rangeEl.className = 'result-range';
  rangeEl.textContent = 'Fourchette : ' + formatDa(Math.round(min)) + ' — ' + formatDa(Math.round(max));
  const offerEl = document.createElement('div');
  offerEl.className = 'result-offer';
  const scope = estimationScopeCopy();
  offerEl.textContent = (offerNames[a.prestation] || 'Dispositif retail') + ' · ' + scope.delayLabel + ' : ' + (scope.ranges[a.urgence] || scope.toConfirm);
  const breakdown = document.createElement('div');
  breakdown.className = 'breakdown';
  breakdown.append(
    row('Prestation de base', formatDa(base[0]) + ' - ' + formatDa(base[1])),
    row('Multiplicateurs appliqués', String(opts.length + 4) + ' paramètres')
  );
  const total = row('Estimation', formatDa(mid));
  total.classList.add('total');
  breakdown.appendChild(total);
  const profileEl = document.createElement('p');
  profileEl.className = 'result-profile';
  profileEl.textContent = buildProfile({});
  const caseStudy = CASE_STUDY_MAP[a.secteur] || CASE_STUDY_MAP.autre;
  const caseEl = document.createElement('div');
  caseEl.className = 'result-case';
  caseEl.innerHTML = '<strong>Projet pertinent pour votre situation</strong><p>' + caseStudy.reason + '</p><a href="' + caseStudy.href + '">' + caseStudy.title + ' →</a>';
  rc.append(priceEl, rangeEl, offerEl, profileEl, caseEl, breakdown);
  appendEstimationScope(rc);
}

function resetAll() {
  STATE.currentStep = 1;
  STATE.answers = {};
  document.querySelectorAll('.step').forEach(s => s.classList.remove('active'));
  document.querySelector(`.step[data-step="1"]`).classList.add('active');
  document.querySelectorAll('.option.selected').forEach(o => o.classList.remove('selected'));
  document.querySelectorAll('.opt-toggle.selected').forEach(o => o.classList.remove('selected'));
  document.getElementById('nextBtn').disabled = true;
  document.getElementById('nextBtn').style.display = 'inline-block';
  document.getElementById('nextBtn').textContent = 'Suivant →';
  document.getElementById('prevBtn').style.display = 'inline-block';
  document.getElementById('prevBtn').style.visibility = 'hidden';
  updateProgress();
}

document.addEventListener('DOMContentLoaded', function() {
  // Reveal au scroll (IntersectionObserver)
  var revealEls = document.querySelectorAll('.nb-reveal');
  if (revealEls.length && 'IntersectionObserver' in window) {
    var observer = new IntersectionObserver(function(entries) {
      entries.forEach(function(entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('nb-visible');
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.1 });
    revealEls.forEach(function(el) { observer.observe(el); });
  } else {
    revealEls.forEach(function(el) { el.classList.add('nb-visible'); });
  }
});

// Embed mode: masquer nav/footer quand ouvert dans une iframe (popup homepage)
(function(){
  if (new URLSearchParams(window.location.search).get('embed') === '1') {
    document.documentElement.classList.add('is-embed');
    document.querySelector('.nav')?.remove();
    document.querySelector('footer')?.remove();
    document.querySelector('.hero')?.remove();
    document.querySelector('h1')?.closest('.calc-wrap')?.insertAdjacentHTML('afterbegin', '<button type="button" class="embed-close" id="embedClose" aria-label="Fermer le calculateur"><svg width=\"18\" height=\"18\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\"><line x1=\"18\" y1=\"6\" x2=\"6\" y2=\"18\"/><line x1=\"6\" y1=\"6\" x2=\"18\" y2=\"18\"/></svg></button>');
    window.addEventListener('message', function(e) {
      if (e.data && e.data.type === 'close-budget-popup') window.close();
    });
  }
})();

document.addEventListener('DOMContentLoaded', function() {
  document.addEventListener('click', function(e) {
    var el = e.target.closest('[data-action]');
    if (!el) return;
    var action = el.getAttribute('data-action');
    if (action === 'selectOpt') selectOpt(el);
    else if (action === 'toggleOpt') toggleOpt(el);
    else if (action === 'resetAll') resetAll();
    else if (action === 'prevStep') prevStep();
    else if (action === 'nextStep') nextStep();
  });
});
document.addEventListener('DOMContentLoaded', function () {
  var skip = document.getElementById('skipLeadBtn');
  if (skip) skip.addEventListener('click', function () { calculatePrice(true); });
});
