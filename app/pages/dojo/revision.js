/* Tako · pages/dojo/revision.js
   Réviser : la série du jour, et les cartes. */
"use strict";
/* Les 7 jours de la semaine : un point plein les jours de révision (un jour sans ne casse rien) */
function revStrip(){ const D = P().revDays || {}, m = mondayOf(today());
  return `<span class="rv-wk" aria-label="Jours de révision cette semaine">${Array.from({length:7}, (_, i) => { const d = addDays(m, i); return `<i class="${D[d] ? "on" : ""}${d === today() ? " td" : ""}${d > today() ? " fut" : ""}"><b>${"LMMJVSD"[i]}</b></i>`; }).join("")}</span>`; }
/* Sur Le jour : une ligne discrète, seulement quand des fiches sont dues (au Dojo, c'est le bouton « Réviser ») */
function revCard(){
  const due = revQueue().length, going = state.qz?.rev && state.qz.day === today() && (state.qz.scope || "tout") === "tout" && state.qz.at > 0 && state.qz.at < (state.qz.items?.length || 0);
  return due || going ? `<button class="card rv-mini" data-act="rev-day"><span><span class="eyebrow">Révision du jour</span><b>${going ? `Reprendre · exercice ${state.qz.at + 1} sur ${state.qz.items.length}` : `${Math.min(REV_MAX, due)} fiche${due > 1 ? "s" : ""} à revoir · 5 min`}</b></span>${I.chev}</button>` : "";
}

/* ---------- Séance de révision ----------
   2.49 : plus de « réponds de tête » ; chaque fiche due revient sous la forme d'un exercice (devine la suite, que fais-tu ?,
   remets dans l'ordre), noté tout seul : réussi, l'intervalle s'allonge ; raté, la fiche revient demain. */
async function revBegin(){
  const W = revScopeWanted(), Q = revPlan(W.scope, W.id), V = await qzVids(W.scope, W.id), TY = ["suite", "sit", "ordre"], items = [];
  Q.forEach(z => { const qs = qzQuestions(z, v => V.has(v.id)); if (!qs.length) return; const q = qs.find(x => x.type === TY[items.length % 3]) || qs[0]; items.push({...q, k:z.k, vid:z.v.id, i:z.i, n:z.c.n}); });
  state.qz = {items, at:0, pick:null, res:[], ord:[], rev:true, day:today(), scope:W.scope, id:W.id}; QZV.el = null;
  if (state.tab === "ecole" && state.sub === "revision") render();
}
function renderRevision(){
  const W = revScopeWanted(), Z = state.qz, B = backTo("ecole", "Dojo");
  const cur = Z?.rev && Z.day === today() && (Z.scope || "tout") === W.scope && (Z.id || null) === W.id;
  if (!cur) { ecris(B + H(W.scope === "cours" ? "Révision de ce cours" : "Révision du jour", "Je prépare tes exercices…")); if (!revBegin.busy) { revBegin.busy = true; revBegin().finally(() => { revBegin.busy = false; }); } return; }
  if (Z.rev && !Z.items.length && Z.scope === "cours") {
    const v = vidOf(Z.id); ecris(B + H("Rien à revoir dans ce cours", "La révision espacée reprend les fiches déjà travaillées. Pour réviser tout ce cours maintenant, passe en cartes.") + `<button class="btn block" style="margin-top:14px" data-act="cards" data-k="cours" data-v="${esc(Z.id)}">Réviser ce cours en cartes</button>` + (v ? `<button class="btn block line" style="margin-top:8px" data-act="go" data-tab="ecole" data-sub="video:${v.id}">Retour au cours</button>` : "")); return;
  }
  if (Z.at >= Z.items.length) {
    const Q = revQueue(addDays(today(), 1)), nx = allFiches().map(z => srDue(z.k)).filter(d => d && d > today()).sort()[0], ok = Z.res.filter(Boolean).length, ko = Z.items.length - ok;
    ecris(B + H(Z.items.length ? "Révision terminée" : "Rien à revoir", Z.items.length ? "" : "Étudie une fiche : elle revient ici le lendemain.") + `
      ${Z.items.length ? resRond("rv", ok, Z.items.length, `réussie${ok > 1 ? "s" : ""}`) : ""}
      ${nx || revWeeks() ? `<div class="card"><div class="kv">${nx ? `<div><span>Prochaine révision</span><b>${nx === addDays(today(), 1) ? `demain, ${Q.length} fiche${Q.length > 1 ? "s" : ""}` : esc(fmtDate(nx, {weekday:"long", day:"numeric", month:"long"}))}</b></div>` : ""}<div><span>Cette semaine</span>${revStrip()}</div>${revWeeks() > 1 ? `<div><span>D'affilée</span><b>${revWeeks()} semaines</b></div>` : ""}</div></div>` : ""}
      ${ko ? `<p class="small" style="margin-top:12px">${ko > 1 ? `Les ${ko} fiches ratées reviennent` : "La fiche ratée revient"} demain. Revois ${ko > 1 ? "leur" : "son"} extrait en boucle d'ici là.</p>` : ""}
      ${revStudied().length ? `<button class="btn block cta" style="margin-top:18px" data-act="rev-again">Encore 5 minutes</button>` : (z => z ? `<button class="btn block cta" style="margin-top:18px" data-act="go" data-tab="ecole" data-sub="fiche:${z.v.id}:${z.i}">Étudier « ${esc(z.c.n)} »</button>` : "")(revNextNew())}
      ${Z.scope === "cours" && Z.id ? `<button class="btn block line" style="margin-top:8px" data-act="go" data-tab="ecole" data-sub="video:${Z.id}">Retour au cours</button>` : ""}
      <button class="btn block line" style="margin-top:8px" data-act="cards" data-k="${Z.scope === "cours" ? "cours" : "tout"}" data-v="${esc(Z.id || "")}">Réviser en cartes, sans attendre</button>`);
    return;
  }
  qzStepView(Z, B, Z.scope === "cours" ? "Révision du cours · " : "Révision · ");
}

/* ---------- Réviser en cartes (2.121) ----------
   Pour une longue séance : toutes les fiches d'un cours ou de tous tes cours, même pas encore travaillées, en cartes :
   la question d'abord, la réponse d'un toucher, puis « À revoir » ou « Je savais ». La note entre dans la répétition espacée
   (une fiche vue en carte revient ensuite dans la révision du jour). Les fiches dues passent en premier, puis les moins revues. */
const CARD_N = 20;
function cardsStart(scope, id, keys){
  /* 2.123 : « drill » : seulement les fiches d'un drill du club (keys) */
  const K = scope === "drill" && keys ? new Set(keys) : null;
  const inC = z => K ? K.has(z.k) : scope === "cours" && id ? z.v.id === id : true, due = new Set(revQueue().map(z => z.k));
  const L = allFiches().filter(z => inC(z) && revAsks(z).length), sh = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const nRev = z => vk(z.k).sr?.n || 0;
  const pick = [...sh(L.filter(z => due.has(z.k))), ...sh(L.filter(z => !due.has(z.k))).sort((a, b) => nRev(a) - nRev(b))].slice(0, CARD_N);
  state.cards = {scope, id, keys:keys || null, n:pick.length, items:pick.map(z => ({vid:z.v.id, i:z.i, k:z.k, q:revAskNext(z)})), at:0, show:false, res:[]};
  go("ecole", "cartes");
}
function renderCartes(){
  const C = state.cards, v0 = C?.scope === "cours" ? vidOf(C.id) : null, dr = C?.scope === "drill";
  const B = v0 ? backTo("ecole", esc(v0.n.length > 26 ? v0.n.slice(0, 24) + "…" : v0.n), "video:" + v0.id) : dr ? backTo("ecole", "Le drill", "drill:" + C.id) : backTo("ecole", "Dojo");
  if (!C || !C.items.length) { ecris(B + H("Réviser en cartes", "Aucune fiche à mettre en cartes pour l'instant : ajoute un cours.")) ; return; }
  if (C.at >= C.items.length) { const n = C.n ?? C.items.length, ok = C.res.slice(0, n).filter(Boolean).length;
    ecris(B + H("Série terminée", "") + `${resRond("cd", ok, n, `carte${n > 1 ? "s" : ""} sue${ok > 1 ? "s" : ""}`)}
      ${n - ok ? `<section class="sec cd-ko"><h2>À revoir</h2><div class="list">${C.items.slice(0, n).map((it, j) => C.res[j] ? "" : (z => z ? `<button class="li noic" data-act="go" data-tab="ecole" data-sub="fiche:${it.vid}:${it.i}"><span><b>${esc(z.ch[it.i].n)}</b>${v0 ? "" : `<span>${esc(cvNom(z))}</span>`}</span><span class="chev">${I.chev}</span></button>` : "")(vidOf(it.vid))).join("")}</div></section>` : ""}
      <p class="small" style="margin-top:12px">Ce que tu as noté « à revoir » revient demain dans la révision du jour ; ce que tu savais, plus tard.</p>
      <button class="btn block cta" style="margin-top:18px" data-act="cd-again">Encore ${CARD_N} cartes</button>
      <button class="btn block line" style="margin-top:8px" data-act="go" data-tab="ecole" data-sub="${v0 ? "video:" + v0.id : dr ? "drill:" + C.id : ""}">${v0 ? "Retour au cours" : dr ? "Retour au drill" : "Retour au Dojo"}</button>`);
    return; }
  const it = C.items[C.at], v = vidOf(it.vid), c = v?.ch[it.i];
  if (!c) { C.at++; return renderCartes(); }
  ecris(B + `<div class="cd-top"><span class="eyebrow">${v0 ? "Cartes du cours" : dr ? "Cartes du drill" : "Cartes · tous tes cours"} · ${C.items[C.at].re ? "encore une fois" : `${C.at + 1} sur ${C.n ?? C.items.length}`}</span>
      <span class="ec-p cd-p"><i style="--p:${C.at / C.items.length}"></i></span></div>
    <article class="card cd-card"${fkZoom()}${C.show ? "" : ' data-act="cd-show"'}><span class="cd-src">${esc([v0 ? "" : v.n, c.chap].filter(Boolean).join(" · "))}</span><h1 class="cd-q" style="${grand(it.q.q, 316, 205, 36, 22)}">${esc(it.q.q)}</h1>
      ${C.show ? `<div class="cd-a">${it.q.a}</div>` : `<p class="small cd-hint">Réponds de tête, ou à voix haute, puis regarde.</p>`}
      ${C.show ? `<button class="linkbtn cd-open" data-act="go" data-tab="ecole" data-sub="fiche:${v.id}:${it.i}">Ouvrir la fiche</button>` : ""}</article>
    <div class="cd-bas">${C.show ? `<div class="cd-btns"><button class="btn line cd-b" data-act="cd-grade" data-v="0">À revoir</button><button class="btn cd-b" data-act="cd-grade" data-v="2">Je savais</button></div>`
      : `<button class="btn block cta cd-b" data-act="cd-show">Voir la réponse</button>`}</div>`);
}
function cardsAct(a, v){
  const C = state.cards; if (a === "cd-again") { const s = C?.scope || "tout", id = C?.id || null; return cardsStart(s, id, C?.keys); }
  if (!C) return;
  if (a === "cd-show") C.show = true;
  else if (a === "cd-grade") { const it = C.items[C.at], g = +v; /* 2.133 : une carte ratée revient en fin de série, jusqu'à ce qu'elle soit sue (deux fois au plus) ; seule la première réponse compte pour la suite */
    if (it) { if (!it.re) revGrade(it.k, g); C.res[C.at] = g === 2; if (g !== 2 && (it.re || 0) < 2) C.items.push({...it, re:(it.re || 0) + 1}); } C.at++; C.show = false; }
  render(); toTop();
}

/* ce que font ses boutons */
agir({
  cards: (b, {k, v}) => cardsStart(k === "cours" ? "cours" : "tout", v || null),
  "cd-show cd-grade cd-again": (b, {v, a}) => cardsAct(a, v)
});
/* 2.121 : les cartes au clavier : espace montre la réponse, 1 ou ← « à revoir », 2 ou → « je savais » */
touche(30, (ev, k) => { if (state.tab !== "ecole" || state.sub !== "cartes") return false; const v = k === "1" || k === "ArrowLeft" ? 0 : k === "2" || k === "ArrowRight" ? 2 : null, b = $(k === " " || k === "Enter" ? '[data-act="cd-show"]' : v == null ? "#rien" : `[data-act="cd-grade"][data-v="${v}"]`);
  if (b) { ev.preventDefault(); b.click(); } return true; });
page("ecole/revision", renderRevision, {nom:"La révision", passe:2});
page("ecole/cartes", renderCartes, {nom:"Les cartes", passe:2});
bloc("jour", z => { const r = !z.past && !(P().jourHide || []).includes("revision") && (z.jourJ || z.main || z.vide) ? revCard() : ""; return r && `<section class="sec">${r}</section>`; }, 50); /* un jour libre, elle est déjà en haut */
/* Dans la recherche : « réviser pression » met ce cours en cartes ; sans rien de plus, la révision du jour */
offre("faire", ({brut}) => { const m = /^(?:revise|reviser|revision|cartes?)\s+(.{2,})$/.exec(brut); if (!m) return; const W = norm(m[1]).split(" ").filter(w => w.length > 1 && !/^(le|la|les|de|du|des|mes|en|cartes?)$/.test(w)), v = W.length && VIDEOS.find(v => W.every(w => norm(v.n + " " + (v.a || "")).includes(w))); return v && {t:`Réviser en cartes : ${v.n}`, s:`${pl(Math.min(CARD_N, v.ch.length), "carte")}, les moins sues d'abord`, fort:1, fait:() => cardsStart("cours", v.id)}; }, 54);
offre("maintenant", () => { const n = Math.min(REV_MAX, revQueue().length); return n && {t:`Réviser ${pl(n, "fiche")}`, s:"Environ 5 min", a:`data-act="rev-day"`}; }, 30);
offre("trouver", () => revStudied().length && {t:"Réviser tes fiches", mots:"revision question quiz carte", a:`data-act="rev-day"`, s:() => { const n = revQueue().length; return n ? pl(n, "fiche") + " à revoir" : "Rien à revoir aujourd'hui"; }});
