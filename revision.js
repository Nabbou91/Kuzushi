/* ============================== RÉVISION DU JOUR ==============================
   Répétition espacée sur les fiches des vidéos. Une fiche entre en révision le lendemain du jour où on l'a étudiée.
   Chaque révision : une question tirée de la fiche (étapes, erreur, suite, objectif, points de contrôle), on répond de tête,
   on révèle, on note Difficile / Moyen / Facile. L'intervalle s'allonge (×1,5 ou ×2,5) ou revient à 1 jour.
   Les fiches « à retravailler » ne s'espacent pas au-delà de 3 jours. La série compte les semaines, pas les jours :
   un jour manqué ne casse rien. */
const REV_MAX = 8, IV_MAX = 90;
const allFiches = () => (typeof vSync === "function" && vSync(), VIDEOS).flatMap(v => v.ch.map((c, i) => ({v, c, i, k:fkey(v, i)})));
/* sr : {due, iv (jours), n (révisions), last, g (dernière note : 0 difficile, 1 moyen, 2 facile)} */
const srOf = k => vk(k).sr || null;
/* Une fiche entre en révision le lendemain du jour où on l'a travaillée (pas seulement ouverte) */
function srDue(k){ const x = vk(k), sr = x.sr; if (sr) return sr.due; if (vkStatus(k) === "apprendre") return null; const d = x.stAt || x.seen || today(); return d < today() ? d : addDays(d, 1); }
function revQueue(d = today()){
  return allFiches().map(z => ({...z, due:srDue(z.k)})).filter(z => z.due && z.due <= d)
    .sort((a, b) => (vkStatus(b.k) === "retravailler") - (vkStatus(a.k) === "retravailler") || (a.due < b.due ? -1 : a.due > b.due ? 1 : 0));
}
function revGrade(k, g){
  const x = vk(k), sr = x.sr || {iv:0, n:0}, first = !sr.n;
  let iv = g === 0 ? 1 : g === 1 ? (first ? 2 : Math.max(2, Math.round(sr.iv * 1.5))) : (first ? 4 : Math.max(4, Math.round(sr.iv * 2.5)));
  if (vkStatus(k) === "retravailler") iv = Math.min(iv, 3);
  iv = Math.min(iv, IV_MAX);
  const log = [...(x.rl || []), [today(), g]].slice(-40);
  vkSet(k, {sr:{due:addDays(today(), iv), iv, n:(sr.n || 0) + 1, last:today(), g}, rl:log});
  if (typeof crfAutoMark === "function") { if (g === 0) crfAutoMark(k, "rev"); else if (g === 2) crfAutoMark(k, "done"); }
  const days = (P().revDays ||= {}); days[today()] = (days[today()] || 0) + 1; persist();
}
/* Ce que la fiche dit de la mémorisation : fragile, en place, solide */
function memText(k){ const sr = srOf(k); if (!sr) return null; const lv = sr.iv >= 14 ? "Solide" : sr.iv >= 4 ? "En place" : "Fragile";
  return `${lv} · ${["difficile", "moyen", "facile"][sr.g]} la dernière fois · ${sr.n} révision${sr.n > 1 ? "s" : ""} · prochaine le ${fmtDate(sr.due, {day:"numeric", month:"short"})}`; }
/* Les questions qu'une fiche permet, sans rien inventer : seulement ce qu'elle contient */
const maj = t => { const s = String(t || "").trim(); return s ? s[0].toUpperCase() + s.slice(1) : s; };
function revAsks(z){
  const {v, c, i} = z, A = [];
  if (c.det?.length) A.push({st:1, q:c.det.length > 1 ? `Retrouve les ${c.det.length} étapes de « ${c.n} », dans l'ordre.` : `Comment fais-tu « ${c.n} » ?`, a:c.det.length > 1 ? `<ol class="cd-ol">${c.det.map(([t]) => `<li>${esc(t)}</li>`).join("")}</ol>` : `<p class="fs-p">${esc(c.det[0][0])}</p>`});
  if (c.err?.length) A.push({q:`Quelles erreurs faut-il éviter dans « ${c.n} » ?`, a:`<div class="vc-e">${c.err.map(e => `<p>${esc(e)}</p>`).join("")}</div>`});
  /* 2.132 : ce qu'il faut savoir répondre en roulant : sa réaction, ta réponse ; et où l'action te mène */
  (c.react || []).forEach(t => { const r = typeof crSplit === "function" ? crSplit(typeof crTx === "function" ? crTx(t) : t) : {}; if (r.lui && r.moi) A.push({q:`« ${c.n} » : s'il ${r.lui}, que fais-tu ?`, a:`<p class="fs-p">${esc(maj(r.moi))}</p>`}); });
  if (c.vers) A.push({q:`Où te mène « ${c.n} » ?`, a:`<p class="fs-p">${esc(maj(String(c.vers).replace(/^\s*fin\s*:\s*/i, "")))}</p>`});
  else if (!A.length && v.ch[i + 1]) A.push({q:`Après « ${c.n} », quelle est la suite dans le cours ?`, a:`<p class="fs-p">${esc(v.ch[i + 1].n)}</p><p class="small">${esc(v.ch[i + 1].idee || "")}</p>`});
  if (c.idee) A.push({q:`Explique en une phrase à quoi sert « ${c.n} » ${c.pos ? `(${c.pos.toLowerCase()})` : ""}.`, a:`<p class="fs-p">${esc(c.idee)}</p>`});
  if (c.ctrl?.length) A.push({q:`Qu'est-ce qui décide si « ${c.n} » marche ?`, a:`<ul class="fs-l">${c.ctrl.map(x => `<li>${esc(x)}</li>`).join("")}</ul>`});
  if (c.pourquoi?.length) A.push({q:`Pourquoi « ${c.n} » marche-t-il ? Retrouve les raisons données.`, a:`<ul class="fs-l">${c.pourquoi.map(x => `<li>${esc(x)}</li>`).join("")}</ul>`});
  if (c.test) A.push({q:`Dans « ${c.n} », que dois-tu chercher à placer en sparring ?`, a:`<p class="fs-p">${esc(c.test)}</p>`});
  return A;
}
/* 2.133 : une carte note toute la fiche, alors sa question compte. Au hasard, une fiche sur deux devenait « Solide » sans qu'on ait jamais
   demandé ses étapes. Une révision sur deux les demande ; entre deux, les autres questions passent chacune leur tour. */
function revAskNext(z){ const A = revAsks(z), n = vk(z.k).sr?.n || 0, E = A.filter(q => q.st), R = A.filter(q => !q.st); return E.length && (n % 2 === 0 || !R.length) ? E[0] : R[(n >> 1) % R.length]; }
/* Semaines d'affilée avec au moins un jour de révision (la semaine en cours compte dès qu'elle a commencé) */
function revWeeks(){ const D = P().revDays || {}; let n = 0, m = mondayOf(today());
  const has = mon => Object.keys(D).some(d => d >= mon && d <= addDays(mon, 6));
  if (!has(m)) m = addDays(m, -7); while (has(m)) { n++; m = addDays(m, -7); } return n; }

/* Les 7 jours de la semaine : un point plein les jours de révision (un jour sans ne casse rien) */
function revStrip(){ const D = P().revDays || {}, m = mondayOf(today());
  return `<span class="rv-wk" aria-label="Jours de révision cette semaine">${Array.from({length:7}, (_, i) => { const d = addDays(m, i); return `<i class="${D[d] ? "on" : ""}${d === today() ? " td" : ""}${d > today() ? " fut" : ""}"><b>${"LMMJVSD"[i]}</b></i>`; }).join("")}</span>`; }
/* ---------- Carte de la révision du jour ----------
   2.52 : toujours là dès qu'une fiche est travaillée. Les fiches dues d'abord ; s'il en manque, des fiches déjà
   étudiées complètent jusqu'à 5 exercices, la plus anciennement revue d'abord. Jamais une fiche pas encore travaillée. */
const REV_MIN = 5;
const revStudied = () => allFiches().filter(z => vkStatus(z.k) !== "apprendre");
function revPlan(scope, id){
  const inC = z => scope === "cours" && id ? z.v.id === id : true;
  const Q = revQueue().filter(inC).slice(0, REV_MAX); if (Q.length >= REV_MIN) return Q;
  const inQ = new Set(Q.map(z => z.k)), last = z => vk(z.k).sr?.last || vk(z.k).seen || "";
  return Q.concat(revStudied().filter(z => inC(z) && !inQ.has(z.k)).sort((a, b) => last(a) < last(b) ? -1 : last(a) > last(b) ? 1 : 0).slice(0, REV_MIN - Q.length));
}
const revScopeWanted = () => state.revScope?.scope === "cours" && state.revScope.id ? {scope:"cours", id:state.revScope.id} : {scope:"tout", id:null};
function revNextNew(){ return allFiches().find(z => vkStatus(z.k) === "apprendre") || null; }
function revCard(mini){
  const S = revStudied(), done = (P().revDays || {})[today()] || 0, due = revQueue().length;
  /* Sur Aujourd'hui : une ligne discrète, seulement quand des fiches sont dues */
  const going = state.qz?.rev && state.qz.day === today() && (state.qz.scope || "tout") === "tout" && state.qz.at > 0 && state.qz.at < (state.qz.items?.length || 0);
  if (mini) return due || going ? `<button class="card rv-mini" data-act="rev-day"><span><span class="eyebrow">Révision du jour</span><b>${going ? `Reprendre · exercice ${state.qz.at + 1} sur ${state.qz.items.length}` : `${Math.min(REV_MAX, due)} fiche${due > 1 ? "s" : ""} à revoir · 5 min`}</b></span>${I.chev}</button>` : "";
  if (!S.length) { const z = revNextNew(); if (!z) return "";
    return `<button class="card rv-card rv-hero" data-act="go" data-tab="ecole" data-sub="fiche:${z.v.id}:${z.i}"><span class="rv-k">Pour commencer</span><b class="rv-t">Ta première fiche</b><small>${esc(z.c.n)} · ${esc(z.v.n)}</small><span class="rv-go">Étudier ${I.chev}</span></button>`; }
  const n = Math.min(REV_MAX, Math.max(due, Math.min(REV_MIN, S.length))), wk = revWeeks(), inProg = state.qz?.rev && state.qz.day === today() && (state.qz.scope || "tout") === "tout" && state.qz.at < (state.qz.items?.length || 0) && state.qz.at > 0;
  return `<div class="card rv-card rv-hero"><span class="rv-k">Révision du jour${done && !due ? " · faite" : ""}</span>
    <b class="rv-t">${done && !due ? `${done} fiche${done > 1 ? "s" : ""} revue${done > 1 ? "s" : ""}` : `5 minutes · ${n} fiche${n > 1 ? "s" : ""}`}</b>
    <small>${due ? `${due} à revoir aujourd'hui${n > due ? `, et ${n - due} de tes fiches pour garder la main` : ""}` : done ? "Tes fiches sont à jour. Tu peux en refaire une série." : "Rien d'urgent : une série sur tes fiches pour garder la main."}</small>
    <div class="rv-foot">${revStrip()}<button class="btn sm rv-btn" data-act="${done && !due && !inProg ? "rev-again" : inProg ? "rev-resume" : "rev-day"}">${inProg ? "Reprendre" : done && !due ? "Encore 5 min" : "Commencer"}</button></div>
    ${wk ? `<small class="rv-wkn">${wk} semaine${wk > 1 ? "s" : ""} de suite avec des révisions</small>` : ""}</div>`;
}

/* ---------- Séance de révision ----------
   2.49 : plus de « réponds de tête » ; chaque fiche due revient sous la forme d'un exercice (devine la suite, que fais-tu ?,
   remets dans l'ordre), noté tout seul : réussi, l'intervalle s'allonge ; raté, la fiche revient demain. */
async function revBegin(){
  const W = revScopeWanted(), Q = revPlan(W.scope, W.id), V = await qzVids(W.scope, W.id), TY = ["suite", "sit", "ordre"], items = [];
  Q.forEach(z => { const qs = qzQuestions(z, v => V.has(v.id)); if (!qs.length) return; const q = qs.find(x => x.type === TY[items.length % 3]) || qs[0]; items.push({...q, k:z.k, vid:z.v.id, i:z.i, n:z.c.n}); });
  state.qz = {items, at:0, pick:null, res:[], ord:[], rev:true, day:today(), scope:W.scope, id:W.id}; if (typeof QZV === "object") QZV.el = null;
  if (state.tab === "ecole" && state.sub === "revision") render();
}
function renderRevision(){
  const W = revScopeWanted(), Z = state.qz, B = backTo("ecole", "Dojo");
  const cur = Z?.rev && Z.day === today() && (Z.scope || "tout") === W.scope && (Z.id || null) === W.id;
  if (!cur) { view().innerHTML = B + H(W.scope === "cours" ? "Révision de ce cours" : "Révision du jour", "Je prépare tes exercices…"); if (!revBegin.busy) { revBegin.busy = true; revBegin().finally(() => { revBegin.busy = false; }); } return; }
  if (Z.rev && !Z.items.length && Z.scope === "cours") {
    const v = vidOf(Z.id); view().innerHTML = B + H("Rien à revoir dans ce cours", "La révision espacée reprend les fiches déjà travaillées. Pour réviser tout ce cours maintenant, passe en cartes.") + `<button class="btn block" style="margin-top:14px" data-act="cards" data-k="cours" data-v="${esc(Z.id)}">Réviser ce cours en cartes</button>` + (v ? `<button class="btn block line" style="margin-top:8px" data-act="go" data-tab="ecole" data-sub="video:${v.id}">Retour au cours</button>` : ""); return;
  }
  if (Z.at >= Z.items.length) {
    const Q = revQueue(addDays(today(), 1)), nx = allFiches().map(z => srDue(z.k)).filter(d => d && d > today()).sort()[0], ok = Z.res.filter(Boolean).length, ko = Z.items.length - ok;
    view().innerHTML = B + H(Z.items.length ? "Révision terminée" : "Rien à revoir", Z.items.length ? `${Z.items.length} fiche${Z.items.length > 1 ? "s" : ""} revue${Z.items.length > 1 ? "s" : ""} : ${ok} réussie${ok > 1 ? "s" : ""}, ${ko} à revoir.` : "Travaille une fiche (statut, connaissance ou exercice réussi) : elle revient ici le lendemain.") + `
      <div class="card"><div class="kv"><div><span>Demain</span><b>${Q.length} fiche${Q.length > 1 ? "s" : ""}</b></div><div><span>Prochaine révision</span><b>${nx ? esc(fmtDate(nx, {weekday:"long", day:"numeric", month:"long"})) : "aucune prévue"}</b></div><div><span>Semaines de suite</span><b>${revWeeks()}</b></div></div></div>
      ${ko ? `<p class="small" style="margin-top:12px">Les fiches ratées reviennent demain. Revois leur extrait en boucle d'ici là.</p>` : ""}
      ${revStudied().length ? `<button class="btn block" style="margin-top:14px" data-act="rev-again">Encore 5 minutes</button>` : (z => z ? `<button class="btn block" style="margin-top:14px" data-act="go" data-tab="ecole" data-sub="fiche:${z.v.id}:${z.i}">Étudier « ${esc(z.c.n)} »</button>` : "")(revNextNew())}
      ${Z.scope === "cours" && Z.id ? `<button class="btn block line" style="margin-top:8px" data-act="go" data-tab="ecole" data-sub="video:${Z.id}">Retour au cours</button>` : ""}
      <button class="btn block line" style="margin-top:8px" data-act="cards" data-k="${Z.scope === "cours" ? "cours" : "tout"}" data-v="${esc(Z.id || "")}">Réviser en cartes, sans attendre</button>
      <button class="btn block line" style="margin-top:8px" data-act="tab" data-tab="ecole">Retour au Dojo</button>`;
    return;
  }
  qzStepView(Z, B, Z.scope === "cours" ? "Révision du cours · " : "Révision · ");
}
/* « dans 4 j » : ce que donnera la note, pour que le choix soit concret */
function revAct(a, v){
  const R = state.rev; if (!R) return;
  if (a === "rv-show") R.show = true;
  else if (a === "rv-grade") { const g = +v; revGrade(R.keys[R.i], g); R.res[R.i] = g; R.i++; R.show = false; }
  render(); toTop();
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
  if (!C || !C.items.length) { view().innerHTML = B + H("Réviser en cartes", "Aucune fiche à mettre en cartes pour l'instant : ajoute un cours.") ; return; }
  if (C.at >= C.items.length) { const n = C.n ?? C.items.length, ok = C.res.slice(0, n).filter(Boolean).length;
    view().innerHTML = B + H("Série terminée", `${n} carte${n > 1 ? "s" : ""} : ${ok} sue${ok > 1 ? "s" : ""}, ${n - ok} à revoir.`) + `
      ${n - ok ? `<div class="card cd-ko"><h2 class="cd-h2">À revoir</h2><div class="list">${C.items.slice(0, n).map((it, j) => C.res[j] ? "" : (z => z ? `<button class="li" data-act="go" data-tab="ecole" data-sub="fiche:${it.vid}:${it.i}"><span><b>${esc(z.ch[it.i].n)}</b><small>${esc(z.n)}</small></span>${I.chev}</button>` : "")(vidOf(it.vid))).join("")}</div></div>` : ""}
      <p class="small" style="margin-top:12px">Ce que tu as noté « à revoir » revient demain dans la révision du jour ; ce que tu savais, plus tard.</p>
      <button class="btn block" style="margin-top:14px" data-act="cd-again">Encore ${CARD_N} cartes</button>
      <button class="btn block line" style="margin-top:8px" data-act="go" data-tab="ecole" data-sub="${v0 ? "video:" + v0.id : dr ? "drill:" + C.id : ""}">${v0 ? "Retour au cours" : dr ? "Retour au drill" : "Retour au Dojo"}</button>`;
    return; }
  const it = C.items[C.at], v = vidOf(it.vid), c = v?.ch[it.i];
  if (!c) { C.at++; return renderCartes(); }
  view().innerHTML = B + `<div class="cd-top"><span class="eyebrow">${v0 ? "Cartes du cours" : dr ? "Cartes du drill" : "Cartes · tous tes cours"} · ${C.items[C.at].re ? "encore une fois" : `${C.at + 1} sur ${C.n ?? C.items.length}`}</span>
      <span class="ec-p cd-p"><i style="--p:${C.at / C.items.length}"></i></span></div>
    <article class="card cd-card"${fkZoom()}${C.show ? "" : ' data-act="cd-show"'}><span class="cd-src">${esc([v0 ? "" : v.n, c.chap].filter(Boolean).join(" · "))}</span><h1 class="cd-q">${esc(it.q.q)}</h1>
      ${C.show ? `<div class="cd-a">${it.q.a}</div>` : `<p class="small cd-hint">Réponds de tête, ou à voix haute, puis regarde.</p>`}
      ${C.show ? `<button class="linkbtn cd-open" data-act="go" data-tab="ecole" data-sub="fiche:${v.id}:${it.i}">Ouvrir la fiche</button>` : ""}</article>
    ${C.show ? `<div class="cd-btns"><button class="btn line cd-b" data-act="cd-grade" data-v="0">À revoir</button><button class="btn cd-b" data-act="cd-grade" data-v="2">Je savais</button></div>`
      : `<button class="btn block cd-b" data-act="cd-show">Voir la réponse</button>`}`;
}
function cardsAct(a, v){
  const C = state.cards; if (a === "cd-again") { const s = C?.scope || "tout", id = C?.id || null; return cardsStart(s, id, C?.keys); }
  if (!C) return;
  if (a === "cd-show") C.show = true;
  else if (a === "cd-grade") { const it = C.items[C.at], g = +v; /* 2.133 : une carte ratée revient en fin de série, jusqu'à ce qu'elle soit sue (deux fois au plus) ; seule la première réponse compte pour la suite */
    if (it) { if (!it.re) revGrade(it.k, g); C.res[C.at] = g === 2; if (g !== 2 && (it.re || 0) < 2) C.items.push({...it, re:(it.re || 0) + 1}); } C.at++; C.show = false; }
  render(); toTop();
}
