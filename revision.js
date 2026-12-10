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
function srDue(k){ const x = vk(k), sr = x.sr; if (sr) return sr.due; return x.seen && x.seen < today() ? x.seen : x.seen ? addDays(x.seen, 1) : null; }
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
/* ---------- Carte sur Aujourd'hui ---------- */
function revCard(){
  const Q = revQueue(), done = (P().revDays || {})[today()] || 0;
  if (!Q.length && !done) return "";
  const n = Math.min(REV_MAX, Q.length), wk = revWeeks();
  return `<div class="card rv-card"><div class="row" style="justify-content:space-between;flex-wrap:nowrap;gap:10px"><div><span class="eyebrow">Révision du jour</span>
    <b>${n ? `${n} fiche${n > 1 ? "s" : ""} à revoir · ${Math.max(2, Math.round(n * .8))} min` : `Fait : ${done} fiche${done > 1 ? "s" : ""} revue${done > 1 ? "s" : ""}`}</b>
    <small>${wk ? `${wk} semaine${wk > 1 ? "s" : ""} de suite avec des révisions` : "Les fiches étudiées reviennent ici le lendemain"}</small>${revStrip()}</div>
    ${n ? `<button class="btn sm" data-act="go" data-tab="ecole" data-sub="revision">${state.rev?.i ? "Reprendre" : "Commencer"}</button>` : ""}</div></div>`;
}

/* ---------- Séance de révision ---------- */
function renderRevision(){
  const R = state.rev && state.rev.day === today() ? state.rev : (state.rev = {day:today(), keys:revQueue().slice(0, REV_MAX).map(z => z.k), i:0, show:false, res:[]});
  const B = backTo("ecole", "École");
  if (R.i >= R.keys.length) {
    const Q = revQueue(addDays(today(), 1)), nx = allFiches().map(z => srDue(z.k)).filter(d => d && d > today()).sort()[0];
    const c = g => R.res.filter(x => x === g).length;
    view().innerHTML = B + H(R.keys.length ? "Révision terminée" : "Rien à revoir", R.keys.length ? `${R.keys.length} fiche${R.keys.length > 1 ? "s" : ""} revue${R.keys.length > 1 ? "s" : ""} : ${c(2)} facile${c(2) > 1 ? "s" : ""}, ${c(1)} moyenne${c(1) > 1 ? "s" : ""}, ${c(0)} difficile${c(0) > 1 ? "s" : ""}.` : "Étudie une fiche d'un de tes cours : elle reviendra ici le lendemain.") + `
      <div class="card"><div class="kv"><div><span>Demain</span><b>${Q.length} fiche${Q.length > 1 ? "s" : ""}</b></div><div><span>Prochaine révision</span><b>${nx ? esc(fmtDate(nx, {weekday:"long", day:"numeric", month:"long"})) : "aucune prévue"}</b></div><div><span>Semaines de suite</span><b>${revWeeks()}</b></div></div></div>
      ${c(0) ? `<p class="small" style="margin-top:12px">Les fiches difficiles reviennent demain. Revois leur extrait en boucle d'ici là.</p>` : ""}
      <button class="btn block" style="margin-top:14px" data-act="tab" data-tab="ecole">Retour à l'École</button>`;
    return;
  }
  const z = allFiches().find(f => f.k === R.keys[R.i]); if (!z) { R.i++; return renderRevision(); }
  const A = revAsks(z), sr = srOf(z.k), ask = A[(sr?.n || 0) % Math.max(1, A.length)], cap = capUrl[z.k];
  if (!capTried[z.v.id]) capLoad(z.v);
  view().innerHTML = B + `<header class="top" style="padding-top:2px"><div><div class="eyebrow">Révision ${R.i + 1} sur ${R.keys.length} · ${esc(z.v.n)}</div><h1>${esc(z.c.n)}</h1></div></header>
    <div class="rv-dots">${R.keys.map((_, j) => `<i class="${j < R.i ? ["d0", "d1", "d2"][R.res[j]] : j === R.i ? "on" : ""}"></i>`).join("")}</div>
    ${cap ? `<img class="fk-cap" src="${cap}" alt="">` : ""}
    <div class="card rv-q"><span class="eyebrow">${esc(z.c.pos)}</span><p class="rv-qt">${esc(ask ? ask.q : "Rappelle-toi cette fiche.")}</p>
      ${R.show ? `<div class="rv-ans">${ask ? ask.a : ""}</div>` : `<button class="btn block" data-act="rv-show">Voir la réponse</button><p class="small" style="margin:8px 0 0;text-align:center">Réponds de tête d'abord, même approximativement.</p>`}</div>
    ${R.show ? `<p class="small" style="margin:14px 0 6px">C'était comment ?</p><div class="rv-g">${[[0, "Difficile", "demain"], [1, "Moyen", ivTxt(z.k, 1)], [2, "Facile", ivTxt(z.k, 2)]].map(([g, l, w]) => `<button class="btn ${g === 2 ? "" : "sec"}" data-act="rv-grade" data-v="${g}"><b>${l}</b><small>${w}</small></button>`).join("")}</div>
      <button class="btn block line" style="margin-top:10px" data-act="go" data-tab="ecole" data-sub="fiche:${z.v.id}:${z.i}">${I.play}Revoir l'extrait</button>` : ""}`;
}
/* « dans 4 j » : ce que donnera la note, pour que le choix soit concret */
function ivTxt(k, g){ const sr = srOf(k), first = !sr?.n; let iv = g === 1 ? (first ? 2 : Math.max(2, Math.round(sr.iv * 1.5))) : (first ? 4 : Math.max(4, Math.round(sr.iv * 2.5)));
  if (vkStatus(k) === "retravailler") iv = Math.min(iv, 3); iv = Math.min(iv, IV_MAX); return iv === 1 ? "demain" : `dans ${iv} j`; }
function revAct(a, v){
  const R = state.rev; if (!R) return;
  if (a === "rv-show") R.show = true;
  else if (a === "rv-grade") { const g = +v; revGrade(R.keys[R.i], g); R.res[R.i] = g; R.i++; R.show = false; }
  render(); toTop();
}
