/* Tako · depart.js
   Tout est chargé : Tako démarre. */
"use strict";
toutEstLa();
shell();
bgMount();
/* Rouverte peu après, l'app revient où tu étais et son ouverture ne dure qu'un éclair (fil.js) ; un lien ou un partage, lui, décide de la page */
const incoming = readShare(), fil = DB.meta.onboarded && !incoming && !/^#(seance|plan=)/.test(location.hash) ? filReprend() : null;
intro(fil?.vite);
quand("configure", () => { if (incoming) importShareSheet(incoming); }); if (incoming) history.replaceState(null, "", location.pathname);
if (DB.meta.migratedFrom === 1 && !DB.meta.migratedSaved) { DB.meta.migratedSaved = true; flush(); }
if (sessRename()) persist();
if (!DB.meta.onboarded) startOnb();
else {
  const started = sessOn(today()).find(s => s.type === "salle" && sessStarted(s) && !sessDone(s));
  /* Ouvrir sur la séance du jour : réglage « À l'ouverture » (ou lien …/#seance) ; la mobilité seulement s'il n'y a rien d'autre */
  const L_ = sessOn(today()).filter(s => !sessDone(s)), next = started || (P().launch === "seance" || /^#seance$/.test(location.hash) ? L_.find(s => s.type !== "mobilite") || L_[0] : null);
  if (/^#seance$/.test(location.hash)) history.replaceState(null, "", location.pathname);
  /* 2.140 : iOS a fermé l'app entre deux séries : on revient sur la série en cours, avec le repos qui reste */
  const direct = !incoming && diBoot();
  matTick(); foTick();
  if (fil && direct) FIL.p = fil.p.filter(z => z.k !== `seances/${state.sub}~direct`);
  else if (fil?.vif) filPose(fil.p);
  else if (next && !direct) { if (next.type === "salle") state.sel = next.id; state.tab = "seances"; state.sub = next.id; if (next.type === "salle") keepAwake(); }
  else if (P().launch === "ecole" && !direct) state.tab = "ecole"; /* 2.148 : ceux qui viennent pour les cours */
  /* 2.87 : un lien partagé « #plan=cours:étape » ouvre le plan sur cette étape. */
  const planLink = crfHash();
  let openedLink = false;
  if (planLink) { history.replaceState(null, "", location.pathname); openedLink = crfOpen(planLink.id, {step: planLink.step}); if (!openedLink) toast("Ce lien pointe vers un cours que tu n'as pas."); }
  if (!openedLink) render();
  /* 2.123.2 : rechargé par une mise à jour en changeant d'écran : on reprend le chemin, jusqu'à l'écran demandé */
  const af = updAfter(); if (af?.tab && !openedLink) go(af.tab, af.sub || null);
  else if (fil?.vif && !direct && state.scroll[render.k]) { const y = state.scroll[render.k], va = () => { scroller().scrollTop = y; }; va(); requestAnimationFrame(va); }
  if (direct && !openedLink) diBooted();
  if (!direct && !openedLink && !incoming) runBoot();
  if (!$("#intro")) setTimeout(() => enterFx(false, true), 0); /* sinon, c'est l'ouverture qui la fait entrer */
  if (incoming) importShareSheet(incoming);
  setTimeout(neufDit, 2500);
}
annonce("pret");
registerSW();
/* 2.122.3 : un bloqueur de pub peut empêcher un fichier de l'app de se charger (EasyPrivacy bloquait « analyse.js ») :
   on le dit clairement au lieu de laisser des pages planter avec « Recharger l'app ». */
setTimeout(() => { const ko = (window.TAKO_KO || []).map(u => String(u).split("/").pop().split("?")[0]); if (!ko.length) return;
  openSheet(`<h2>Une partie de Tako est bloquée</h2><p class="small">Ton navigateur n'a pas chargé ${ko.map(f => `<b>${esc(f)}</b>`).join(", ")}. C'est presque toujours un bloqueur de pub (uBlock, AdGuard, Brave, la protection d'Edge…).</p>
    <p class="small">Ajoute <b>${esc(location.hostname)}</b> aux sites autorisés du bloqueur, puis recharge la page. Tako n'a ni pub ni pisteur : tes données restent sur ton appareil.</p>`); }, 1500);
if (NATIVE) {
  nOrient(); /* portrait dès le lancement, avant même le premier écran */
  document.addEventListener("visibilitychange", () => { if (!document.hidden) nWake(); });
  setTimeout(nWake, 1500);
}
