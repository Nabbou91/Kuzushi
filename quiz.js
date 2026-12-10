/* ============================== QUIZ ==============================
   À faire quand on veut, pour valider ses fiches. Questions à choix, tirées uniquement du contenu des fiches :
   la bonne réponse vient de la fiche, les mauvaises d'autres fiches (jamais d'un texte proche de la bonne).
   Fiche réussie à chaque question du quiz → « je sais l'expliquer » validé. Fiche ratée → elle revient dès demain en révision. */
const QZ_SCOPES = [["etudiees", "Fiches étudiées"], ["cours", "Ce cours"], ["retravailler", "À retravailler"], ["fav", "Favoris"], ["tout", "Tout"]];
const norm = t => String(t || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9 ]/g, " ").replace(/\s+/g, " ").trim();
const close_ = (a, b) => { a = norm(a); b = norm(b); return !a || !b || a === b || (a.length > 12 && b.includes(a)) || (b.length > 12 && a.includes(b)); };
const shuf = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
function qzPool(scope, id){
  const A = allFiches();
  return A.filter(z => !z.v.chk).filter(z => scope === "tout" ? true : scope === "cours" ? z.v.id === id : scope === "fav" ? vk(z.k).fav : scope === "retravailler" ? vkStatus(z.k) === "retravailler" : (vkStatus(z.k) !== "apprendre" || vk(z.k).seen));
}
/* Trois mauvaises réponses : d'abord le même cours, puis les autres ; aucune proche de la bonne ni d'un texte de la fiche elle-même */
function qzWrong(right, from, own){
  const out = [];
  for (const t of from) { if (out.length >= 3) break; if (close_(t, right) || own.some(o => close_(o, t)) || out.some(o => close_(o, t))) continue; out.push(t); }
  return out.length === 3 ? out : null;
}
function qzQuestions(z){
  const {v, c, i} = z, A = allFiches(), others = shuf(A.filter(y => y.k !== z.k)).sort((a, b) => (b.v.id === v.id) - (a.v.id === v.id));
  const own = [c.n, c.idee, c.pos, ...(c.det || []).map(d => d[0]), ...(c.err || []), ...(c.ctrl || []), ...(c.grip || [])].filter(Boolean), Q = [];
  const mk = (type, q, right, pool, why) => { const w = qzWrong(right, pool, own.filter(o => o !== right)); if (w) Q.push({type, q, opts:shuf([{t:right, ok:true}, ...w.map(t => ({t, ok:false}))]), why}); };
  if (c.det?.length) { const d = shuf(c.det)[0]; mk("det", `Lequel de ces détails est enseigné dans « ${c.n} » ?`, d[0], others.flatMap(y => (y.c.det || []).map(x => x[0])), `Dans la fiche, à ${mmss(d[1])} : « ${d[0]} ».`); }
  if (c.idee) mk("idee", `Quelle fiche a pour objectif : « ${c.idee} » ?`, c.n, others.map(y => y.c.n), `C'est l'objectif de « ${c.n} ».`);
  if (c.err?.length) { const e = shuf(c.err)[0]; mk("err", `Quelle erreur faut-il éviter dans « ${c.n} » ?`, e, others.flatMap(y => y.c.err || []), `La fiche signale : « ${e} ».`); }
  if (v.ch[i + 1]) mk("next", `Dans le cours, qu'est-ce qui vient juste après « ${c.n} » ?`, v.ch[i + 1].n, others.filter(y => y.v.id === v.id && y.i !== i + 1).map(y => y.c.n).concat(others.map(y => y.c.n)), `Après « ${c.n} », le cours enchaîne sur « ${v.ch[i + 1].n} ».`);
  if (c.pos) mk("pos", `Depuis quelle position part « ${c.n} » ?`, c.pos, [...new Set(others.map(y => y.c.pos).filter(Boolean))], `« ${c.n} » part de : ${c.pos}.`);
  if (c.ctrl?.length) { const e = shuf(c.ctrl)[0]; mk("ctrl", `Quel point de contrôle appartient à « ${c.n} » ?`, e, others.flatMap(y => [...(y.c.ctrl || []), ...(y.c.err || [])]), `Point de contrôle de la fiche : « ${e} ».`); }
  return shuf(Q);
}
/* Le quiz : les fiches les moins validées d'abord, une question par fiche (deux si le quiz est plus long que la liste) */
function qzStart(scope, id, n){
  const P_ = qzPool(scope, id), score = z => { const q = vk(z.k).qz || []; return q.length ? q.slice(-3).reduce((a, x) => a + x[1], 0) / Math.min(3, q.length) : -1; };
  const F = shuf(P_).sort((a, b) => score(a) - score(b)), items = [];
  for (let round = 0; round < 2 && items.length < n; round++) for (const z of F) { if (items.length >= n) break; const qs = qzQuestions(z); const q = qs[round]; if (q) items.push({...q, k:z.k, vid:z.v.id, i:z.i, n:z.c.n}); }
  if (!items.length) return null;
  state.qz = {items:shuf(items), at:0, pick:null, res:[], scope, id}; return state.qz;
}
function qzSheet(id){
  const has = s => qzPool(s, id).length, sc = state.qzScope && has(state.qzScope) ? state.qzScope : id && has("cours") ? "cours" : has("etudiees") ? "etudiees" : "tout";
  state.qzScope = sc; state.qzId = id || null;
  openSheet(`<h2>Quiz</h2><p class="small">Questions à choix tirées de tes fiches. Une fiche réussie est validée ; une fiche ratée revient demain en révision.</p>
    <div class="field" style="margin-top:12px"><label>Sur quelles fiches</label><div class="chips">${QZ_SCOPES.filter(([k]) => k !== "cours" || id).map(([k, l]) => { const n = has(k); return `<button class="chip" data-act="qz-scope" data-v="${k}" aria-pressed="${sc === k}" ${n ? "" : "disabled"}>${l} · ${n}</button>`; }).join("")}</div></div>
    <div class="field" style="margin-top:12px"><label>Nombre de questions</label>${seg("qz-n", state.qzN || 10, [[5, "5"], [10, "10"], [20, "20"]])}</div>
    <button class="btn block" style="margin-top:16px" data-act="qz-go">Commencer</button>`);
}
function renderQuiz(){
  const Z = state.qz; if (!Z) { state.sub = null; return renderVideos(); }
  const B = backTo("ecole", "École");
  if (Z.at >= Z.items.length) {
    const by = {}; Z.items.forEach((q, j) => { (by[q.k] ||= {q, ok:0, n:0}); by[q.k].n++; if (Z.res[j]) by[q.k].ok++; });
    const L = Object.values(by), good = L.filter(x => x.ok === x.n), bad = L.filter(x => x.ok < x.n), sc = Z.res.filter(Boolean).length;
    const row = x => `<button class="li" data-act="go" data-tab="ecole" data-sub="fiche:${x.q.vid}:${x.q.i}"><span class="ic" style="--k:${x.ok === x.n ? "var(--tapis)" : "var(--warn)"}">${x.ok === x.n ? I.check : I.play}</span><span><b>${esc(x.q.n)}</b><span>${x.ok} sur ${x.n}</span></span><span class="chev">${I.chev}</span></button>`;
    view().innerHTML = B + H("Quiz terminé", `${sc} bonne${sc > 1 ? "s" : ""} réponse${sc > 1 ? "s" : ""} sur ${Z.items.length}.`) + `
      <div class="qz-score"><b>${Math.round(sc / Z.items.length * 100)} %</b><span>${sc === Z.items.length ? "Sans faute." : bad.length ? `${bad.length} fiche${bad.length > 1 ? "s" : ""} à revoir : elle${bad.length > 1 ? "s reviennent" : " revient"} demain en révision.` : ""}</span></div>
      ${good.length ? `<section class="sec"><h2>Validées · ${good.length}</h2><div class="list">${good.map(row).join("")}</div></section>` : ""}
      ${bad.length ? `<section class="sec"><h2>À revoir · ${bad.length}</h2><div class="list">${bad.map(row).join("")}</div></section>` : ""}
      <div class="grid2" style="margin-top:16px"><button class="btn" data-act="qz-open" data-k="${esc(Z.id || "")}">Nouveau quiz</button><button class="btn sec" data-act="tab" data-tab="ecole">École</button></div>`;
    return;
  }
  const q = Z.items[Z.at], done = Z.pick != null;
  view().innerHTML = B + `<header class="top" style="padding-top:2px"><div><div class="eyebrow">Question ${Z.at + 1} sur ${Z.items.length}</div><h1 class="qz-q">${esc(q.q)}</h1></div></header>
    <div class="rv-dots">${Z.items.map((_, j) => `<i class="${j < Z.at ? (Z.res[j] ? "d2" : "d0") : j === Z.at ? "on" : ""}"></i>`).join("")}</div>
    <div class="qz-opts">${q.opts.map((o, j) => `<button class="qz-o${done ? (o.ok ? " ok" : j === Z.pick ? " no" : " off") : ""}" data-act="qz-pick" data-v="${j}" ${done ? "disabled" : ""}><span>${"ABCD"[j]}</span>${esc(o.t)}</button>`).join("")}</div>
    ${done ? `<div class="card qz-why"><b>${q.opts[Z.pick].ok ? "Bonne réponse." : "Pas tout à fait."}</b><p>${esc(q.why)}</p>
      <button class="linkbtn" data-act="go" data-tab="ecole" data-sub="fiche:${q.vid}:${q.i}">Voir la fiche « ${esc(q.n)} »</button></div>
      <button class="btn block" style="margin-top:12px" data-act="qz-next">${Z.at + 1 < Z.items.length ? "Question suivante" : "Voir le résultat"}</button>` : ""}`;
}
function qzPick(j){
  const Z = state.qz; if (!Z || Z.pick != null) return; Z.pick = j; const q = Z.items[Z.at], ok = !!q.opts[j].ok; Z.res[Z.at] = ok;
  /* Chaque réponse est notée sur la fiche, tout de suite : un quiz interrompu compte quand même */
  const x = vk(q.k); vkSet(q.k, {qz:[...(x.qz || []), [today(), ok ? 1 : 0]].slice(-30)});
  render();
}
function qzNext(){
  const Z = state.qz; if (!Z) return; Z.at++; Z.pick = null;
  if (Z.at >= Z.items.length) {
    const by = {}; Z.items.forEach((q, j) => { (by[q.k] ||= []).push(Z.res[j]); });
    Object.entries(by).forEach(([k, R]) => { const x = vk(k);
      if (R.every(Boolean)) { if ((x.know || 0) < 2) vkSet(k, {know:2}); }
      else if (x.sr) vkSet(k, {sr:{...x.sr, due:addDays(today(), 1)}});
      else vkSet(k, {seen:today()}); });
  }
  render(); toTop();
}
/* Sur la fiche : le dernier quiz */
function qzLine(k){ const q = vk(k).qz; if (!q?.length) return ""; const L = q.slice(-5), ok = L.reduce((a, x) => a + x[1], 0);
  return ` · quiz : ${ok} sur ${L.length}${L.length < q.length ? " (dernières)" : ""}, le ${fmtDate(q[q.length - 1][0], {day:"numeric", month:"short"})}`; }
