/* ============================== S'ENTRAÎNER (anciennement quiz) ==============================
   À faire quand on veut, pour valider ses fiches. Exercices tirés uniquement du contenu des fiches :
   la bonne réponse vient de la fiche, les mauvaises d'autres fiches (jamais d'un texte proche de la bonne).
   Fiche réussie à chaque question du quiz → « je sais l'expliquer » validé. Fiche ratée → elle revient dès demain en révision. */
const QZ_SCOPES = [["etudiees", "Fiches étudiées"], ["cours", "Ce cours"], ["retravailler", "À retravailler"], ["fav", "Favoris"], ["tout", "Tout"]];
const norm = t => String(t || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9 ]/g, " ").replace(/\s+/g, " ").trim();
const close_ = (a, b) => { a = norm(a); b = norm(b); return !a || !b || a === b || (a.length > 12 && b.includes(a)) || (b.length > 12 && a.includes(b)); };
const shuf = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
function qzPool(scope, id){
  const A = allFiches();
  return A.filter(z => !z.v.chk).filter(z => scope === "tout" ? true : scope === "cours" ? z.v.id === id : scope === "fiche" ? z.k === id : scope === "fav" ? vk(z.k).fav : scope === "retravailler" ? vkStatus(z.k) === "retravailler" : vkStatus(z.k) !== "apprendre");
}
/* Trois mauvaises réponses : d'abord le même cours, puis les autres ; aucune proche de la bonne ni d'un texte de la fiche elle-même */
function qzWrong(right, from, own){
  const out = [];
  for (const t of from) { if (out.length >= 3) break; if (close_(t, right) || own.some(o => close_(o, t)) || out.some(o => close_(o, t))) continue; out.push(t); }
  return out.length === 3 ? out : null;
}
/* 2.48 : trois exercices à la place des questions sur le texte.
   « Devine la suite » : l'extrait de la vidéo s'arrête juste avant un détail ; on choisit ce qui vient, puis la vidéo le montre.
   « Que fais-tu ? » : une situation (la position de départ d'une fiche, ou une réaction de l'adversaire) ; on choisit la réponse.
   « Remets dans l'ordre » : les étapes d'une fiche mélangées ; on les touche dans l'ordre. */
const QZ_SIT = /^(s['’]il|si l['’]adversaire|si ton adversaire|si ton partenaire|quand il|quand l['’]adversaire|s['’]ils?)\s+(.{6,}?)\s*[,:;]\s*(.{6,})$/i;
const cap1 = t => { t = String(t || "").trim(); return t ? t[0].toUpperCase() + t.slice(1) : t; };
function qzQuestions(z, vidOk = () => false){
  const {v, c, i} = z, A = allFiches(), others = shuf(A.filter(y => y.k !== z.k)).sort((a, b) => (b.v.id === v.id) - (a.v.id === v.id));
  const own = [c.n, c.idee, c.pos, ...(c.det || []).map(d => d[0]), ...(c.err || []), ...(c.ctrl || []), ...(c.grip || [])].filter(Boolean), Q = [];
  const mk = (o, right, pool) => { const w = qzWrong(right, pool, own.filter(x => x !== right)); if (w) Q.push({...o, opts:shuf([{t:right, ok:true}, ...w.map(t => ({t, ok:false}))])}); };
  const det = (c.det || []).filter(d => d[0] && d[1] != null);
  /* Devine la suite : un détail qui n'est pas le premier, avec la vidéo si elle est là, sinon le détail d'avant en texte */
  if (det.length >= 2) { const j = 1 + Math.floor(Math.random() * (det.length - 1)), d = det[j], t = d[1];
    const pool = det.filter((_, x) => x !== j && x !== j - 1).map(x => x[0]).concat(others.flatMap(y => (y.c.det || []).map(x => x[0])));
    if (vidOk(v)) mk({type:"suite", q:"Qu'est-ce qui vient juste après ?", sub:`« ${c.n} »`, vid:v.id, clip:[Math.max(c.t || 0, t - 8), Math.max(c.t || 0, t - .4)], rev:[Math.max(0, t - .4), t + 6], why:`À ${vMm(v, t)} : « ${d[0]} ».`}, d[0], pool);
    else mk({type:"suite", q:"Qu'est-ce qui vient ensuite ?", sub:`Dans « ${c.n} », juste après : « ${det[j - 1][0]} »`, why:`À ${vMm(v, t)} : « ${d[0]} ».`}, d[0], pool); }
  /* Que fais-tu ? : une réaction de l'adversaire écrite dans la fiche, sinon la situation de départ */
  const re = (c.react || []).map(r => QZ_SIT.exec(r)).filter(Boolean);
  if (re.length) { const m = shuf(re)[0], ans = cap1(m[3].replace(/[.;]\s*$/, ""));
    mk({type:"sit", q:`${cap1(m[1] + " " + m[2])}… que fais-tu ?`, sub:`« ${c.n} »`, why:`La fiche « ${c.n} » : « ${m[0]} »`}, ans, others.flatMap(y => (y.c.react || []).map(r => QZ_SIT.exec(r)).filter(Boolean).map(x => cap1(x[3].replace(/[.;]\s*$/, "")))).concat(others.flatMap(y => (y.c.det || []).map(x => x[0])))); }
  else if (c.pos) { const np = norm(c.pos);
    mk({type:"sit", q:/^(il|elle|contre|s['’]il)\b/i.test(c.pos) ? `${cap1(c.pos)}. Que fais-tu ?` : `Tu es dans cette situation : ${c.pos.charAt(0).toLowerCase() + c.pos.slice(1)}. Que fais-tu ?`, why:`« ${c.n} » part de : ${c.pos}.`}, c.n, others.filter(y => norm(y.c.pos) !== np).map(y => y.c.n)); }
  /* Remets dans l'ordre : 3 à 5 étapes qui se suivent */
  if (det.length >= 3) { const L = Math.min(5, det.length), s0 = Math.floor(Math.random() * (det.length - L + 1)), steps = det.slice(s0, s0 + L).map(d => d[0]);
    if (new Set(steps.map(norm)).size === steps.length) { let sh; do { sh = shuf(steps.map((_, x) => x)); } while (sh.every((x, y) => x === y));
      Q.push({type:"ordre", q:"Remets les étapes dans l'ordre", sub:`« ${c.n} »`, steps, sh, why:"L'ordre de la fiche, comme l'instructeur le montre."}); } }
  return shuf(Q);
}
/* La séance : les fiches les moins validées d'abord, les trois exercices en alternance */
function qzStart(scope, id, n, vids = new Set()){
  const P_ = qzPool(scope, id), score = z => { const q = vk(z.k).qz || []; return q.length ? q.slice(-3).reduce((a, x) => a + x[1], 0) / Math.min(3, q.length) : -1; };
  const F = shuf(P_).sort((a, b) => score(a) - score(b)), items = [], ok = v => vids.has(v.id), TY = ["suite", "sit", "ordre"];
  for (let round = 0; round < 2 && items.length < n; round++) for (const z of F) { if (items.length >= n) break;
    const qs = qzQuestions(z, ok); if (!qs.length) continue; const want = TY[items.length % 3], pick = qs.find(q => q.type === want) || qs[round % qs.length];
    if (round && items.some(x => x.k === z.k && x.type === pick.type)) continue; items.push({...pick, k:z.k, vid:z.v.id, i:z.i, n:z.c.n}); }
  if (!items.length) return null;
  state.qz = {items, at:0, pick:null, res:[], ord:[], scope, id}; return state.qz;
}
function qzSheet(id){
  const has = s => qzPool(s, id).length, sc = state.qzScope && has(state.qzScope) ? state.qzScope : id && has("cours") ? "cours" : has("etudiees") ? "etudiees" : "tout";
  state.qzScope = sc; state.qzId = id || null;
  openSheet(`<h2>S'entraîner</h2><p class="small">Trois exercices tirés de tes fiches : deviner la suite dans la vidéo, choisir quoi faire face à une situation, remettre des étapes dans l'ordre. Une fiche réussie est validée ; ratée, elle revient demain en révision.</p>
    <div class="field" style="margin-top:12px"><label>Sur quelles fiches</label><div class="chips">${QZ_SCOPES.filter(([k]) => k !== "cours" || id).map(([k, l]) => { const n = has(k); return `<button class="chip" data-act="qz-scope" data-v="${k}" aria-pressed="${sc === k}" ${n ? "" : "disabled"}>${l} · ${n}</button>`; }).join("")}</div></div>
    <div class="field" style="margin-top:12px"><label>Nombre d'exercices</label>${seg("qz-n", state.qzN || 10, [[5, "5"], [10, "10"], [20, "20"]])}</div>
    <button class="btn block" style="margin-top:16px" data-act="qz-go">Commencer</button>`);
}
/* Les vidéos disponibles : sur le téléphone, ou sur YouTube */
async function qzVids(scope, id){ const S_ = new Set(); for (const v of new Set(qzPool(scope, id).map(z => z.v))) { if (v.yt || await vBlob(v.id)) S_.add(v.id); } return S_; }
const QZ_LAB = {suite:"Devine la suite", sit:"Que fais-tu ?", ordre:"Remets dans l'ordre"};
function renderQuiz(){
  const Z = state.qz; if (!Z) { state.sub = null; return renderVideos(); }
  const B = backTo("ecole", "Dojo");
  /* 2.121 : aucun exercice (cours sans vidéo, fiches trop courtes) : on le dit, au lieu d'un « NaN % · Sans faute » */
  if (!Z.items?.length) { view().innerHTML = B + H("Pas d'exercice ici", "Ces fiches ne permettent pas encore d'exercices (il faut l'extrait vidéo ou plusieurs étapes). Tu peux les réviser en cartes.") + `
      <button class="btn block" style="margin-top:14px" data-act="cards" data-k="${Z.scope === "cours" ? "cours" : "tout"}" data-v="${esc(Z.id || "")}">Réviser en cartes</button>
      <button class="btn block line" style="margin-top:8px" data-act="tab" data-tab="ecole">Retour au Dojo</button>`; return; }
  if (Z.at >= Z.items.length) {
    const by = {}; Z.items.forEach((q, j) => { (by[q.k] ||= {q, ok:0, n:0}); by[q.k].n++; if (Z.res[j]) by[q.k].ok++; });
    const L = Object.values(by), good = L.filter(x => x.ok === x.n), bad = L.filter(x => x.ok < x.n), sc = Z.res.filter(Boolean).length;
    const row = x => `<button class="li" data-act="go" data-tab="ecole" data-sub="fiche:${x.q.vid}:${x.q.i}"><span class="ic" style="--k:${x.ok === x.n ? "var(--tapis)" : "var(--warn)"}">${x.ok === x.n ? I.check : I.play}</span><span><b>${esc(x.q.n)}</b><span>${x.ok} sur ${x.n}</span></span><span class="chev">${I.chev}</span></button>`;
    view().innerHTML = B + H("Entraînement terminé", `${sc} réussi${sc > 1 ? "s" : ""} sur ${Z.items.length}.`) + `
      <div class="qz-score"><b>${Math.round(sc / Z.items.length * 100)} %</b><span>${sc === Z.items.length ? "Sans faute." : bad.length ? `${bad.length} fiche${bad.length > 1 ? "s" : ""} à revoir : elle${bad.length > 1 ? "s reviennent" : " revient"} demain en révision.` : ""}</span></div>
      ${good.length ? `<section class="sec"><h2>Validées · ${good.length}</h2><div class="list">${good.map(row).join("")}</div></section>` : ""}
      ${bad.length ? `<section class="sec"><h2>À revoir · ${bad.length}</h2><div class="list">${bad.map(row).join("")}</div></section>` : ""}
      ${Z.scope === "fiche" && Z.items[0] ? `<div class="grid2" style="margin-top:16px"><button class="btn" data-act="qz-fiche" data-k="${esc(Z.items[0].vid)}" data-v="${Z.items[0].i}">Encore</button><button class="btn sec" data-act="go" data-tab="ecole" data-sub="fiche:${esc(Z.items[0].vid)}:${Z.items[0].i}">Retour à la fiche</button></div>` : `<div class="grid2" style="margin-top:16px"><button class="btn" data-act="qz-open" data-k="${esc(Z.id || "")}">Recommencer</button><button class="btn sec" data-act="tab" data-tab="ecole">Retour au Dojo</button></div>`}`;
    return;
  }
  qzStepView(Z, B, "");
}
/* Un exercice à l'écran : entraînement ou révision du jour */
function qzStepView(Z, B, pre){
  const q = Z.items[Z.at], done = Z.pick != null, okNow = Z.res[Z.at];
  const head = `<header class="top" style="padding-top:2px"><div><div class="eyebrow">${pre}${QZ_LAB[q.type] || "Exercice"} · ${Z.at + 1} sur ${Z.items.length}</div><h1 class="qz-q">${esc(q.q)}</h1>${q.sub ? `<p class="qz-sub">${esc(q.sub)}</p>` : ""}</div></header>
    <div class="rv-dots">${Z.items.map((_, j) => `<i class="${j < Z.at ? (Z.res[j] ? "d2" : "d0") : j === Z.at ? "on" : ""}"></i>`).join("")}</div>`;
  const media = q.clip ? `<div class="qz-vid"><div class="qz-media" id="qz-media"></div><button class="btn sm sec" data-act="qz-clip" data-v="${done ? "rev" : "clip"}">${I.play}${done ? "Voir la suite en vidéo" : "Revoir l'extrait"}</button></div>` : "";
  let body;
  if (q.type === "ordre") {
    const ord = Z.ord || [], all = ord.length === q.steps.length;
    body = `<p class="small" style="margin:4px 0 10px">${done ? "" : "Touche les étapes dans l'ordre où elles se font."}</p><div class="qz-ord">${q.sh.map(x => { const at = ord.indexOf(x), good = done && at === x;
      return `<button class="qz-oi${at >= 0 ? " on" : ""}${done ? (good ? " ok" : " no") : ""}" data-act="qz-ord" data-v="${x}" ${done || at >= 0 ? "disabled" : ""}><span class="nb">${at >= 0 ? at + 1 : ""}</span><span class="tx">${esc(q.steps[x])}${done && !good ? `<small>C'est l'étape ${x + 1}</small>` : ""}</span></button>`; }).join("")}</div>
      ${done ? "" : `<div class="grid2" style="margin-top:12px"><button class="btn sec" data-act="qz-ord-reset" ${ord.length ? "" : "disabled"}>Recommencer</button><button class="btn" data-act="qz-ord-check" ${all ? "" : "disabled"}>Vérifier</button></div>`}`;
  } else body = `<div class="qz-opts">${q.opts.map((o, j) => `<button class="qz-o${done ? (o.ok ? " ok" : j === Z.pick ? " no" : " off") : ""}" data-act="qz-pick" data-v="${j}" ${done ? "disabled" : ""}><span>${"ABCD"[j]}</span>${esc(o.t)}</button>`).join("")}</div>`;
  view().innerHTML = B + head + media + body + (done ? `<div class="card qz-why"><b>${okNow ? "Bien vu." : "Pas tout à fait."}</b><p>${esc(q.why)}</p>
      <button class="linkbtn" data-act="go" data-tab="ecole" data-sub="fiche:${q.vid}:${q.i}">Voir la fiche « ${esc(q.n)} »</button></div>
      <button class="btn block" style="margin-top:12px" data-act="qz-next">${Z.at + 1 < Z.items.length ? "Exercice suivant" : "Voir le résultat"}</button>` : "");
  if (q.clip) qzMedia(q, done);
}
/* Le petit lecteur de « Devine la suite » : il joue l'extrait puis s'arrête, et après la réponse il montre la suite */
const QZV = {el:null, vd:null, vid:null, stop:0, raf:0};
async function qzMedia(q, done){
  const host = document.getElementById("qz-media"); if (!host) return;
  const v = vidOf(q.vid); if (!v) return;
  if (QZV.vid !== v.id || !QZV.el) { QZV.el = document.createElement("div"); QZV.el.className = "qz-pl"; QZV.vid = v.id;
    const blob = await vBlob(v.id);
    if (blob) { QZV.el.innerHTML = `<video playsinline preload="auto" src="${(vPlayer.urls ||= {})[v.id] ||= URL.createObjectURL(blob)}"></video>`; QZV.vd = QZV.el.querySelector("video"); }
    else if (v.yt) { QZV.el.innerHTML = `<div class="vs-yt"><div></div></div>`; QZV.vd = ytPlayer(QZV.el.querySelector(".vs-yt>div"), v, {t:(done ? q.rev : q.clip)[0]}); }
    else { QZV.el = null; return; } }
  const h2 = document.getElementById("qz-media"); if (!h2) return; h2.appendChild(QZV.el);
  qzPlay(done ? q.rev : q.clip);
}
function qzPlay(r){
  const vd = QZV.vd; if (!vd || !r) return; QZV.stop = r[1]; cancelAnimationFrame(QZV.raf);
  const go_ = () => { try { vd.currentTime = r[0]; } catch {} vd.play().catch(() => {}); const tick = () => { if (!vd.isConnected) return; if (!vd.paused && vd.currentTime >= QZV.stop) { vd.pause(); return; } QZV.raf = requestAnimationFrame(tick); }; QZV.raf = requestAnimationFrame(tick); };
  if (vd.readyState >= 1) go_(); else vd.addEventListener("loadedmetadata", go_, {once:true});
}
function qzOrd(x){ const Z = state.qz; if (!Z || Z.pick != null) return; Z.ord ||= []; if (!Z.ord.includes(x)) Z.ord.push(x); render(); }
function qzOrdCheck(){ const Z = state.qz; if (!Z || Z.pick != null) return; const q = Z.items[Z.at]; if ((Z.ord || []).length !== q.steps.length) return;
  qzMark(Z.ord.every((x, y) => x === y), -1); }
function qzPick(j){ const Z = state.qz; if (!Z || Z.pick != null) return; qzMark(!!Z.items[Z.at].opts[j].ok, j); }
function qzMark(ok, j){
  const Z = state.qz, q = Z.items[Z.at]; Z.pick = j; Z.res[Z.at] = ok;
  /* Chaque réponse est notée sur la fiche, tout de suite : un entraînement interrompu compte quand même */
  const x = vk(q.k); vkSet(q.k, {qz:[...(x.qz || []), [today(), ok ? 1 : 0]].slice(-30)});
  if (!ok && typeof crfAutoMark === "function") crfAutoMark(q.k, "rev");
  /* Révision du jour : la réponse fait la note de la répétition espacée (réussi : l'intervalle s'allonge ; raté : demain) */
  if (Z.rev && typeof revGrade === "function") revGrade(q.k, ok ? 2 : 0);
  if (ok && typeof SFX === "object") try { SFX.chime ? SFX.chime() : SFX.set?.(); } catch {}
  render();
}
function qzNext(){
  const Z = state.qz; if (!Z) return; Z.at++; Z.pick = null; Z.ord = [];
  if (Z.at >= Z.items.length && !Z.rev) {
    const by = {}; Z.items.forEach((q, j) => { (by[q.k] ||= []).push(Z.res[j]); });
    Object.entries(by).forEach(([k, R]) => { const x = vk(k);
      if (R.every(Boolean)) { if ((x.know || 0) < 2) vkSet(k, {know:2}); if (typeof crfAutoMark === "function") crfAutoMark(k, "done"); }
      else if (x.sr) vkSet(k, {sr:{...x.sr, due:addDays(today(), 1)}});
      else vkSet(k, {sr:{due:addDays(today(), 1), iv:1, n:0, last:today(), g:0}}); });
  }
  render(); toTop();
}
/* Sur la fiche : le dernier quiz */
function qzLine(k){ const q = vk(k).qz; if (!q?.length) return ""; const L = q.slice(-5), ok = L.reduce((a, x) => a + x[1], 0);
  return ` · exercices : ${ok} sur ${L.length}${L.length < q.length ? " (dernières)" : ""}, le ${fmtDate(q[q.length - 1][0], {day:"numeric", month:"short"})}`; }
