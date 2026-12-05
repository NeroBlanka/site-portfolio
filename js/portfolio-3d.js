/* Nero Blanka — page Projets & rendus 3D
   Ajoute les 40 projets 3D à la grille de cartes du site (39 fiches déjà en
   place), filtre l'ensemble avec les puces existantes, et ouvre la galerie
   complète d'un projet dans une fiche, sans défilement interminable. */
(() => {
  "use strict";

  const DATA = window.PORTFOLIO;
  const FONDS = window.FONDS;
  if (!DATA || !FONDS) return;

  const PROJECTS = DATA.projects;
  const CATS = DATA.cats;
  const fmt = new Intl.NumberFormat("fr-FR");

  const SERIES_MAP = {
    "samsung-airport": ["samsung-airport"],
    "amir": ["amir-2025", "amir-2026"],
    "lesieur": ["lesieur-2025", "lesieur-2023", "lesieur-ramdane"],
    "camel-ramadhan": ["camel-ramdane-2024", "camel-ramadan-2025"],
    "winston": ["winston-ramadan", "winston-bureau"],
    "aaa": ["aaa"],
    "bref": ["bref-2026"],
    "douchekom": ["douchekom"],
    "textil-tayal": ["textil-tayal"],
    "garden": ["garden"],
    "tabac-camel": ["tabac-camel"],
    "camel-summer": ["camel-summer-2024", "camel-summer-2025"],
    "bic": ["bic"],
    "afia": ["afia-2026", "afia-bottle"],
    "isis": ["isis"],
    "jti": ["jti"],
    "fruits-secs": ["fruits-secs"],
    "lactel": ["lactel"],
    "venus": ["venus"],
    "tabat": ["tabat"],
    "frico-president": ["frico-president"],
    "formats": ["camel-12m2", "camel-dj", "camel-2022", "comptoirs", "product-3d", "divers-ai", "tests"],
    "mir": ["mir"],
    "gliss": ["gliss-popup", "gliss-ai"]
  };

  const FONDS_BY_ID = {};
  FONDS.series.forEach((s) => (FONDS_BY_ID[s.id] = s));

  function allImagesFor(p) {
    const ids = SERIES_MAP[p.id] || (p.series && p.series.length ? p.series : []);
    const out = [];
    const seen = new Set();
    ids.forEach((id) => {
      const s = FONDS_BY_ID[id];
      if (!s) return;
      s.items.forEach((it) => {
        if (seen.has(it.n)) return;
        seen.add(it.n);
        out.push(it);
      });
    });
    return out;
  }

  function galleryFor(p) {
    if (p.video) return [];
    const all = allImagesFor(p);
    if (all.length) return all;
    return (p.images || []).map((im) => ({ t: im.t, f: im.f, n: "", status: "pub" }));
  }

  function totalViews(p) {
    if (p.video) return 0;
    return allImagesFor(p).length || p.images.length;
  }

  function formatDur(sec) {
    const s = Math.round(sec * 10) / 10;
    const m = Math.floor(s / 60);
    const r = (s - m * 60).toFixed(1).replace(".", ",");
    return `${m}:${r.padStart(4, "0")}`;
  }

  /* ---------- les 40 cartes 3D rejoignent la grille du site ---------- */
  const grid = document.querySelector(".portfolio-grid");
  if (!grid) return;

  const siteCards = grid.querySelectorAll(".portfolio-card").length; // 39 fiches

  function cardFor(p) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "portfolio-card p3d-card";
    // « 3d » pour la puce 3D, la catégorie réelle pour les autres puces
    btn.dataset.category = "3d " + p.cat;
    btn.dataset.id = p.id;
    btn.setAttribute("aria-label", `${p.title} — ${p.subtitle} : ouvrir la galerie`);

    const views = totalViews(p);
    const cover = p.cover || { t: "", f: "" };
    btn.innerHTML = `
      <div class="portfolio-visual">
        <picture><img src="${cover.t}" alt="${p.title} — ${p.subtitle}" loading="lazy" decoding="async" width="640" height="360"></picture>
        <span class="p3d-card__count">${p.video ? "film " + formatDur(p.video.dur) : views + " vues"}</span>
      </div>
      <div class="portfolio-info">
        <p class="portfolio-category">${CATS[p.cat]} · ${p.year}</p>
        <h2>${p.title} — ${p.subtitle}</h2>
        <p class="portfolio-desc">${p.blurb}</p>
        <span class="portfolio-link">${p.video ? "Lire le film →" : "Voir les " + views + " vues →"}</span>
      </div>`;

    btn.addEventListener("click", () => openSheet(p));
    return btn;
  }

  PROJECTS.forEach((p) => grid.append(cardFor(p)));

  const countEl = document.getElementById("portfolioCount");
  const totalProjects = siteCards + PROJECTS.length; // 79
  if (countEl) countEl.textContent = totalProjects + " projets";

  /* ---------- fiche projet (galerie complète, sans scroll de page) ---------- */
  const sheet = document.getElementById("p3dSheet");
  const sheetScroll = sheet && sheet.querySelector(".p3d-sheet-scroll");
  const sheetIndex = document.getElementById("p3dSheetIndex");
  const sheetKicker = document.getElementById("p3dSheetKicker");
  const sheetTitle = document.getElementById("p3dSheetTitle");
  const sheetBlurb = document.getElementById("p3dSheetBlurb");
  const sheetMeta = document.getElementById("p3dSheetMeta");
  const sheetGallery = document.getElementById("p3dSheetGallery");
  const sheetClose = document.getElementById("p3dSheetClose");
  let sheetFocus = null;

  function shotFor(im, p, i, imgs) {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "p3d-shot";
    b.setAttribute("aria-label", `Agrandir ${im.n || "la vue " + (i + 1)}`);
    b.innerHTML = `
      <span class="p3d-frame">
        <img src="${im.t}" alt="${p.title} — ${p.subtitle}, vue ${i + 1}" loading="lazy" decoding="async">
        ${im.status === "pub" ? '<span class="p3d-tag">Sélection</span>' : ""}
      </span>`;

    const frame = b.querySelector(".p3d-frame");
    const img = b.querySelector("img");
    if (im.w && im.h) frame.style.aspectRatio = `${im.w} / ${im.h}`;
    const fit = () => {
      if (img.naturalWidth && img.naturalHeight) {
        frame.style.aspectRatio = `${img.naturalWidth} / ${img.naturalHeight}`;
      }
    };
    if (img.complete) fit();
    else img.addEventListener("load", fit, { once: true });

    b.addEventListener("click", () => openLightbox(imgs, i));
    return b;
  }

  function openSheet(p) {
    if (!sheet) return;
    const imgs = galleryFor(p);
    const pos = PROJECTS.indexOf(p) + 1;

    sheetIndex.textContent = `${String(pos).padStart(2, "0")} / ${PROJECTS.length}`;
    sheetKicker.textContent = `${CATS[p.cat]} · ${p.client} · ${p.year}`;
    sheetTitle.innerHTML = `${p.title} <span>— ${p.subtitle}</span>`;
    sheetBlurb.textContent = p.blurb;
    sheetMeta.textContent = p.video
      ? `film ${formatDur(p.video.dur)} · ${p.video.w} × ${p.video.h}`
      : `${imgs.length} vues, toutes affichées`;

    sheetGallery.innerHTML = "";
    if (p.video) {
      const fig = document.createElement("figure");
      fig.className = "p3d-sheet-film";
      fig.innerHTML = `
        <video class="p3d-video" controls playsinline preload="none"
          poster="${p.video.poster}" width="${p.video.w}" height="${p.video.h}"
          style="aspect-ratio:${p.video.w} / ${p.video.h}">
          <source src="${p.video.mp4}" type="video/mp4">
          Votre navigateur ne lit pas le MP4.
        </video>
        <figcaption class="p3d-filmcap">
          <span>${formatDur(p.video.dur)} · ${p.video.w} × ${p.video.h} · ${p.video.size ? p.video.size + " Mo" : "MP4"}</span>
          <span>${p.video.source}</span>
        </figcaption>`;
      sheetGallery.append(fig);
    } else {
      imgs.forEach((im, i) => sheetGallery.append(shotFor(im, p, i, imgs)));
    }

    if (!sheet.open) {
      sheetFocus = document.activeElement;
      sheet.showModal();
    }
    document.body.style.overflow = "hidden";
    if (sheetScroll) sheetScroll.scrollTop = 0;
    if (sheetClose) sheetClose.focus({ preventScroll: true });
  }

  function closeSheet() {
    if (!sheet || !sheet.open) return;
    sheet.close();
    document.body.style.overflow = "";
    if (sheetFocus && document.contains(sheetFocus)) {
      sheetFocus.focus({ preventScroll: true });
      sheetFocus = null;
    }
  }

  if (sheetClose) sheetClose.addEventListener("click", closeSheet);
  if (sheet) {
    sheet.addEventListener("click", (e) => { if (e.target === sheet) closeSheet(); });
    sheet.addEventListener("cancel", (e) => { e.preventDefault(); closeSheet(); });
  }

  /* ---------- visionneuse d'image ---------- */
  const lb = document.getElementById("p3dLightbox");
  const lbImg = document.getElementById("p3dLbImg");
  const lbCount = document.getElementById("p3dLbCount");
  const lbName = document.getElementById("p3dLbName");
  let current = [];
  let pos = 0;
  let lbFocus = null;

  function paint() {
    const im = current[pos];
    if (!im) return;
    lbImg.src = im.f || im.t;
    lbImg.alt = im.n ? `Vue : ${im.n}` : "Vue agrandie";
    lbCount.textContent = `${pos + 1} / ${current.length}`;
    lbName.textContent = im.n || "";
  }

  function openLightbox(imgs, i) {
    if (!lb.open) lbFocus = document.activeElement;
    current = imgs;
    pos = i;
    paint();
    if (!lb.open) lb.showModal();
    document.body.style.overflow = "hidden";
  }

  function closeLightbox() {
    if (lb.open) lb.close();
    document.body.style.overflow = sheet && sheet.open ? "hidden" : "";
    if (lbFocus && document.contains(lbFocus)) {
      lbFocus.focus({ preventScroll: true });
      lbFocus = null;
    }
  }

  function step(dir) {
    if (!current.length) return;
    pos = (pos + dir + current.length) % current.length;
    paint();
  }

  document.getElementById("p3dLbClose").addEventListener("click", closeLightbox);
  document.getElementById("p3dLbPrev").addEventListener("click", () => step(-1));
  document.getElementById("p3dLbNext").addEventListener("click", () => step(1));
  lb.addEventListener("click", (e) => { if (e.target === lb) closeLightbox(); });
  lb.addEventListener("cancel", (e) => { e.preventDefault(); closeLightbox(); });
  lb.addEventListener("keydown", (e) => {
    if (e.key === "ArrowRight") step(1);
    if (e.key === "ArrowLeft") step(-1);
  });

  /* ---------- hero ---------- */
  const years = PROJECTS.map((p) => parseInt(String(p.year), 10)).filter((y) => !isNaN(y));
  const totalVues = PROJECTS.reduce((n, p) => n + totalViews(p), 0);
  const totalFilms = PROJECTS.filter((p) => p.video).length;

  const statProjects = document.getElementById("p3dStatProjects");
  const statViews = document.getElementById("p3dStatViews");
  const statFilms = document.getElementById("p3dStatFilms");
  const statYears = document.getElementById("p3dStatYears");
  if (statProjects) statProjects.textContent = totalProjects;
  if (statViews) statViews.textContent = fmt.format(totalVues);
  if (statFilms) statFilms.textContent = totalFilms;
  if (statYears) statYears.textContent = `${Math.min(...years)} — ${Math.max(...years)}`;

  /* ---------- retour en haut de la grille ---------- */
  const topBtn = document.getElementById("p3dTop");
  if (topBtn) {
    const onScroll = () => {
      const y = window.scrollY || document.documentElement.scrollTop || document.body.scrollTop || 0;
      topBtn.classList.toggle("is-on", y > 1400);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    topBtn.addEventListener("click", () => {
      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      const target = document.getElementById("fiches");
      (target || document.body).scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
    });
  }

  /* ---------- lien profond #p-<id> : ouvre la fiche ---------- */
  if (location.hash.startsWith("#p-")) {
    const id = location.hash.slice(3);
    const p = PROJECTS.find((x) => x.id === id);
    if (p) setTimeout(() => openSheet(p), 150);
  }
})();
