/* ============================== THÈME DU MOIS ET OBJECTIF DU COURS ==============================
   Un thème pour 4 semaines, découpé en objectifs concrets. Chaque cours reçoit un seul objectif à tenter en sparring.
   Après le cours, un tap : réussi, tenté, ou pas eu l'occasion. Rien d'autre à remplir.
   Les objectifs sont écrits pour le no-gi ceinture blanche, style lutteur et passeur. Un thème perso reste possible. */
const THEMES = [
  {id:"passage", n:"Passer par l'extérieur", d:"Passer sans entrer dans ses jambes : contrôler les chevilles, tourner autour, finir en side control.", o:[
    "Contrôle les deux chevilles avant d'avancer", "Casse le premier crochet (pied sur ta hanche) avant d'entrer", "Toréando : plaque ses genoux d'un côté et tourne de l'autre",
    "Enchaîne toréando puis leg drag quand il suit", "Après le passage, tiens le side control 3 secondes", "Quand il assoit sa garde, recule et recommence plutôt que forcer"]},
  {id:"lutte", n:"Lutte : collar tie et poignet", d:"Commencer debout, prendre le contrôle des mains et de la tête, finir derrière ou au sol au-dessus.", o:[
    "Commence chaque round debout, sans tirer la garde", "Collar tie et contrôle du poignet sur chaque engagement", "Tente le duck under depuis le collar tie",
    "Snap down : fais-lui toucher le sol avec les mains", "Sprawl sur sa première entrée de jambe", "Après un duck under, arrive au dos"]},
  {id:"tete", n:"Front headlock et étranglements", d:"Le trou que tu as repéré : contrôler la tête, puis guillotine, anaconda, d'arce.", o:[
    "Snap down puis front headlock", "Contrôle la tête et un bras, pas seulement la tête", "Tente la guillotine (high elbow)",
    "Tente l'anaconda en roulant du côté du bras piégé", "Tente le d'arce depuis le front headlock", "S'il se relève, fais le tour pour prendre le dos (go-behind)"]},
  {id:"sorties", n:"Sorties sous la pression", d:"Tenir quand ça va mal : cadrer tôt, sortir des positions basses, ne plus cuire en dessous.", o:[
    "Mets tes frames avant que son passage soit fini", "Depuis le side control, récupère la garde : shrimp et genou entre vous", "Sors de la montée au moins une fois (upa ou coude-genou)",
    "Commence un round dans une mauvaise position et sors-en", "Protège ton cou dès qu'il est dans ton dos", "Respire par le nez quand tu es écrasé"]},
  {id:"jambes", n:"Ton jeu de jambes, jusqu'au bout", d:"Ce que tu as déjà : K-guard, single X, clé de cheville droite. On le rend fiable et on finit au-dessus.", o:[
    "Entre en single X depuis la garde assise", "Finis une clé de cheville droite", "Depuis la K-guard, arrive à une position de jambes",
    "Clé ratée : balaye et finis au-dessus", "Contrôle son genou avant d'attaquer la cheville", "Tirage de garde, puis entrée de jambes en moins de 10 secondes"]},
  {id:"dos", n:"Prendre et garder le dos", d:"La position qui gagne : y arriver depuis la tortue ou une lutte, la tenir, finir.", o:[
    "Prends le dos depuis la tortue", "Garde le seatbelt 10 secondes", "Contrôle ses mains avant de chercher l'étranglement",
    "Tente l'étranglement arrière (RNC)", "S'il s'échappe d'un côté, passe en montée", "Body triangle au lieu des crochets"]},
  {id:"energie", n:"Ne plus cuire en round", d:"Tenir le rythme jusqu'au dernier round : relâcher, respirer, ne pas forcer ce qui ne passe pas.", o:[
    "Respire par le nez pendant la première minute", "Lâche une prise qui ne mène à rien au bout de 10 secondes", "Relâche les épaules en position de contrôle",
    "Dernier round : même intensité qu'au premier", "En dessous, cadre et souffle avant de bouger", "Garde 20 % de réserve jusqu'à la dernière minute"]}
];
const TH_WEEKS = 4;
const THM = () => P().theme || null;
function themeOf(T = THM()){ if (!T) return null; const base = THEMES.find(t => t.id === T.id); return base ? {...base, o:T.o?.length ? T.o : base.o} : T.id === "perso" ? {id:"perso", n:T.n || "Thème perso", d:"", o:T.o || []} : null; }
const isClassDay = d => daySess(pd(d).getDay()).some(s => s.type === "combat");
const themeRes = () => (THM()?.res) || {};
/* Un objectif est acquis après 3 réussites : il sort de la rotation. */
function objStats(i){ const R = Object.values(themeRes()).filter(r => r.i === i); return {ok:R.filter(r => r.r === "ok").length, tr:R.filter(r => r.r === "try").length, no:R.filter(r => r.r === "no").length}; }
const acquired = i => objStats(i).ok >= 3;
/* L'objectif d'un jour de cours : la rotation dans l'ordre, sans les objectifs acquis. Stable pour une date donnée. */
function goalFor(d = today()){
  const T = THM(), th = themeOf(T); if (!th || !th.o.length || !isClassDay(d) || d < T.start) return null;
  const r = themeRes()[d]; if (r) return {i:r.i, t:th.o[r.i], r:r.r};
  const act = th.o.map((t, i) => i).filter(i => !acquired(i)), list = act.length ? act : th.o.map((t, i) => i);
  let n = 0; for (let x = T.start; x < d; x = addDays(x, 1)) if (isClassDay(x)) n++;
  const i = list[n % list.length]; return {i, t:th.o[i], r:null};
}
function goalResult(d, r){
  const T = THM(), g = goalFor(d); if (!T || !g || !["ok", "try", "no"].includes(r)) return;
  (T.res ||= {})[d] = {i:g.i, r}; persist();
}
const themeWeek = (T = THM()) => T ? Math.floor(dayDiff(today(), T.start) / 7) + 1 : 0;
function themeStart(id, custom){
  const p = P(), old = p.theme; if (old) (p.themes ||= []).push({...old, end:today()});
  p.theme = {id, start:today(), res:{}, ...(custom || {})}; persist();
}
/* La carte du cours (Aujourd'hui et écran du cours) */
function goalCardDay(d = wday(), sid){
  const T = THM();
  if (!T) return isClassDay(d) ? `<button class="card th-empty" data-act="go" data-tab="seances" data-sub="theme"><b>Choisis ton thème du mois</b><span>Un objectif précis à chaque cours, et tu vois ce qui progresse. Sans rien remplir.</span>${I.chev}</button>` : "";
  const g = goalFor(d); if (!g) return "";
  const res = [["ok", "Réussi"], ["try", "Tenté"], ["no", "Pas eu l'occasion"]];
  return `<div class="card th-goal"><div class="th-h"><span class="eyebrow">${d === today() ? "Ce soir au sparring" : "Objectif du cours"}</span><button class="linkbtn" data-act="go" data-tab="seances" data-sub="theme">${esc(themeOf().n)}</button></div>
    <p class="th-t">${esc(g.t)}</p>
    <div class="seg th-r" role="group" aria-label="Résultat">${res.map(([k, l]) => `<button data-act="th-res" data-d="${d}" data-v="${k}" aria-pressed="${g.r === k}">${l}</button>`).join("")}</div></div>`;
}
function renderTheme(){
  const T = THM(), th = themeOf(T);
  if (!th || state.thPick) {
    view().innerHTML = backTo("seances", "Séances") + H("Thème du mois", "Un thème pour 4 semaines. À chaque cours, Kuzushi te donne un seul objectif tiré de ce thème. Après le cours, un tap : réussi, tenté, ou pas eu l'occasion.") + `
      <div class="list">${THEMES.map(t => `<button class="li" data-act="th-pick" data-k="${t.id}"><span class="ic" style="--k:${T?.id === t.id ? "var(--tapis)" : "var(--s3)"}">${T?.id === t.id ? I.check : I.flame}</span><span><b>${esc(t.n)}</b><span>${esc(t.d)}</span></span><span></span></button>`).join("")}
      <button class="li" data-act="th-perso"><span class="ic" style="--k:var(--s3)">${I.pencil}</span><span><b>Thème perso</b><span>Ce que tu apprends en ce moment (un instructional, un cours), en 3 à 6 objectifs.</span></span><span></span></button></div>
      ${T ? `<button class="btn block line" style="margin-top:12px" data-act="th-cancel">Garder ${esc(th.n.toLowerCase())}</button>` : ""}`;
    return;
  }
  const w = themeWeek(T), R = Object.entries(T.res || {}), tot = {ok:R.filter(([, r]) => r.r === "ok").length, tr:R.filter(([, r]) => r.r === "try").length, no:R.filter(([, r]) => r.r === "no").length};
  const next = (() => { for (let i = 0; i < 14; i++) { const d = addDays(today(), i); const g = goalFor(d); if (g && !g.r) return [d, g]; } return null; })();
  view().innerHTML = backTo("seances", "Séances") + `<header class="top" style="padding-top:2px"><div><div class="eyebrow">Thème du mois · semaine ${Math.min(w, TH_WEEKS)} sur ${TH_WEEKS}</div><h1>${esc(th.n)}</h1></div></header>
    ${th.d ? `<p class="small" style="margin-top:-6px">${esc(th.d)}</p>` : ""}
    ${w > TH_WEEKS ? `<div class="note"><b>Les 4 semaines sont passées.</b> Continue si ça avance encore, ou choisis le suivant. <button class="linkbtn" data-act="th-change">Changer de thème</button></div>` : ""}
    ${next ? `<div class="card th-next"><span class="eyebrow">${next[0] === today() ? "Ce soir" : esc(fmtDate(next[0], {weekday:"long"}))}</span><p class="th-t">${esc(next[1].t)}</p></div>` : ""}
    <div class="tiles" style="margin-top:10px"><div class="tile"><span>Réussi</span><b style="color:var(--green-t)">${tot.ok}</b></div><div class="tile"><span>Tenté</span><b>${tot.tr}</b></div><div class="tile"><span>Pas l'occasion</span><b style="color:var(--ink2)">${tot.no}</b></div></div>
    <section class="sec"><h2>Les objectifs</h2><div class="card th-list">${th.o.map((t, i) => { const s = objStats(i), n = s.ok + s.tr; return `<div class="th-o${acquired(i) ? " acq" : ""}"><div><b>${esc(t)}</b><small>${acquired(i) ? "Acquis : sorti de la rotation" : n ? `${s.ok} réussi${s.ok > 1 ? "s" : ""} sur ${n} tentative${n > 1 ? "s" : ""}${s.no ? ` · ${s.no} sans occasion` : ""}` : s.no ? `${s.no} fois sans occasion` : "Pas encore travaillé"}</small></div>
      <span class="th-dots" aria-hidden="true">${[0, 1, 2].map(k => `<i class="${k < s.ok ? "on" : ""}"></i>`).join("")}</span></div>`; }).join("")}</div>
      <p class="small">Un objectif réussi 3 fois est acquis : il sort de la rotation et les autres reviennent plus souvent. « Pas eu l'occasion » ne compte pas contre toi.</p></section>
    ${R.length ? `<section class="sec"><h2>Derniers cours</h2><div class="card"><div class="kv">${R.sort((a, b) => a[0] < b[0] ? 1 : -1).slice(0, 8).map(([d, r]) => `<div><span>${esc(fmtDate(d, {weekday:"short", day:"numeric", month:"short"}))} · ${esc(th.o[r.i] || "")}</span><b>${{ok:"Réussi", try:"Tenté", no:"–"}[r.r]}</b></div>`).join("")}</div></div></section>` : ""}
    <div class="grid2" style="margin-top:14px"><button class="btn sm sec" data-act="th-change">Changer de thème</button><button class="btn sm sec" data-act="go" data-tab="seances" data-sub="techniques">Mes techniques</button></div>`;
}
function themePersoSheet(){
  const T = THM(), o = T?.id === "perso" ? T.o : [];
  openSheet(`<h2>Thème perso</h2><p class="small">Par exemple ce que tu apprends dans un instructional. Un objectif = une chose précise à tenter en sparring.</p>
    <div style="display:flex;flex-direction:column;gap:10px;margin-top:12px">${field("thq-n", "Nom du thème", T?.id === "perso" ? T.n : "", `maxlength="50" placeholder="Ex. : passages de Dorian Olivarez"`)}
    ${[0, 1, 2, 3, 4, 5].map(i => field("thq-" + i, `Objectif ${i + 1}${i >= 3 ? " (optionnel)" : ""}`, o[i] || "", `maxlength="90" placeholder="${["Ex. : contrôle les chevilles avant d'avancer", "Ex. : enchaîne toréando et leg drag", "Ex. : tiens le side control 3 secondes", "", "", ""][i]}"`)).join("")}</div>
    <button class="btn block" style="margin-top:14px" data-act="th-perso-save">Commencer ce thème</button>`);
}
/* Pour Progrès et le bilan du dimanche */
function themeWeekLine(mon){
  const T = THM(), th = themeOf(T); if (!th) return null; const sun = addDays(mon, 6), R = Object.entries(T.res || {}).filter(([d]) => d >= mon && d <= sun).map(([, r]) => r);
  if (!R.length) return null; const ok = R.filter(r => r.r === "ok").length, tr = R.filter(r => r.r === "try").length;
  return {n:th.n, ok, tr, txt:`${ok} réussi${ok > 1 ? "s" : ""}, ${tr} tenté${tr > 1 ? "s" : ""}`};
}
/* Pour Claude : le thème et ce qui marche */
function themeCtx(){
  const th = themeOf(); if (!th) return ""; const st = th.o.map((t, i) => { const s = objStats(i); return `${t} (réussi ${s.ok}, tenté ${s.tr}, sans occasion ${s.no})`; });
  return `Thème technique du mois (semaine ${themeWeek()} sur ${TH_WEEKS}) : ${th.n}. Objectifs en sparring : ${st.join(" ; ")}.\n`;
}
