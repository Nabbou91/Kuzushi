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
function revAsks(z){
  const {v, c, i} = z, A = [];
  if (c.det?.length) A.push({q:`Retrouve les étapes et les détails de « ${c.n} ».`, a:`<ul class="vc-d rv-a">${c.det.map(([t, s]) => `<li><span>${esc(t)}</span></li>`).join("")}</ul>`});
  if (c.err?.length) A.push({q:`Quelles erreurs faut-il éviter dans « ${c.n} » ?`, a:`<div class="vc-e">${c.err.map(e => `<p>${esc(e)}</p>`).join("")}</div>`});
  if (v.ch[i + 1]) A.push({q:`Après « ${c.n} », quelle est la suite dans le cours ?`, a:`<p class="fs-p">${esc(v.ch[i + 1].n)}</p><p class="small">${esc(v.ch[i + 1].idee || "")}</p>`});
  if (c.idee) A.push({q:`Explique en une phrase à quoi sert « ${c.n} » (${c.pos.toLowerCase()}).`, a:`<p class="fs-p">${esc(c.idee)}</p>`});
  if (c.ctrl?.length) A.push({q:`Quels sont les points de contrôle de « ${c.n} » ?`, a:`<ul class="fs-l">${c.ctrl.map(x => `<li>${esc(x)}</li>`).join("")}</ul>`});
  if (c.pourquoi?.length) A.push({q:`Pourquoi « ${c.n} » marche-t-il ? Retrouve les raisons données.`, a:`<ul class="fs-l">${c.pourquoi.map(x => `<li>${esc(x)}</li>`).join("")}</ul>`});
  if (c.test) A.push({q:`Dans « ${c.n} », que dois-tu chercher à placer en sparring ?`, a:`<p class="fs-p">${esc(c.test)}</p>`});
  return A;
}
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
  const W = revScopeWanted(), Z = state.qz, B = backTo("ecole", "École");
  const cur = Z?.rev && Z.day === today() && (Z.scope || "tout") === W.scope && (Z.id || null) === W.id;
  if (!cur) { view().innerHTML = B + H(W.scope === "cours" ? "Révision de ce cours" : "Révision du jour", "Je prépare tes exercices…"); if (!revBegin.busy) { revBegin.busy = true; revBegin().finally(() => { revBegin.busy = false; }); } return; }
  if (Z.rev && !Z.items.length && Z.scope === "cours") {
    const v = vidOf(Z.id); view().innerHTML = B + H("Rien à revoir dans ce cours", "Travaille d'abord une fiche de ce cours (statut, connaissance ou exercice) : elle reviendra ici.") + (v ? `<button class="btn block" style="margin-top:14px" data-act="go" data-tab="ecole" data-sub="video:${v.id}">Ouvrir « ${esc(v.n)} »</button>` : "") + `<button class="btn block line" style="margin-top:8px" data-act="tab" data-tab="ecole">Retour à l'École</button>`; return;
  }
  if (Z.at >= Z.items.length) {
    const Q = revQueue(addDays(today(), 1)), nx = allFiches().map(z => srDue(z.k)).filter(d => d && d > today()).sort()[0], ok = Z.res.filter(Boolean).length, ko = Z.items.length - ok;
    view().innerHTML = B + H(Z.items.length ? "Révision terminée" : "Rien à revoir", Z.items.length ? `${Z.items.length} fiche${Z.items.length > 1 ? "s" : ""} revue${Z.items.length > 1 ? "s" : ""} : ${ok} réussie${ok > 1 ? "s" : ""}, ${ko} à revoir.` : "Travaille une fiche (statut, connaissance ou exercice réussi) : elle revient ici le lendemain.") + `
      <div class="card"><div class="kv"><div><span>Demain</span><b>${Q.length} fiche${Q.length > 1 ? "s" : ""}</b></div><div><span>Prochaine révision</span><b>${nx ? esc(fmtDate(nx, {weekday:"long", day:"numeric", month:"long"})) : "aucune prévue"}</b></div><div><span>Semaines de suite</span><b>${revWeeks()}</b></div></div></div>
      ${ko ? `<p class="small" style="margin-top:12px">Les fiches ratées reviennent demain. Revois leur extrait en boucle d'ici là.</p>` : ""}
      ${revStudied().length ? `<button class="btn block" style="margin-top:14px" data-act="rev-again">Encore 5 minutes</button>` : (z => z ? `<button class="btn block" style="margin-top:14px" data-act="go" data-tab="ecole" data-sub="fiche:${z.v.id}:${z.i}">Étudier « ${esc(z.c.n)} »</button>` : "")(revNextNew())}
      ${Z.scope === "cours" && Z.id ? `<button class="btn block line" style="margin-top:8px" data-act="go" data-tab="ecole" data-sub="video:${Z.id}">Retour au cours</button>` : ""}
      <button class="btn block line" style="margin-top:8px" data-act="tab" data-tab="ecole">Retour à l'École</button>`;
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
