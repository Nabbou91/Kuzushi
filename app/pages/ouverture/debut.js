/* Tako · pages/ouverture/debut.js
   La première ouverture : ta semaine et ta salle, en deux pages. */
"use strict";
/* ============================== LA PREMIÈRE OUVERTURE ==============================
   2.148. Une image et trois chemins : s'entraîner avec Tako, venir seulement pour les cours, retrouver ses données.
   Puis deux pages courtes : ta semaine, ta salle (sautée sans jour de salle). 4.11 : l'âge, le poids et l'objectif ne servent qu'aux
   calories : Forme les demande quand on y va (« le moins de choses possible à mettre lui-même »). Refaire la configuration garde les
   quatre pages (toi, ton objectif, ta semaine, ta salle).
   - Dans Safari sur iPhone, Tako propose d'abord l'écran d'accueil : Safari et l'app installée gardent chacun leurs
     données, et tout serait à refaire.
   - La semaine se remplit en touchant les jours de chaque activité ; la dernière page montre les vraies séances avant de valider.
   - Rien d'inventé : sans réponse, l'âge, la taille et le poids restent vides (avant, « Passer » notait 70 kg ce matin-là).
   - Refaire la configuration commence à « toi », se quitte sans rien changer, et dit ce qui sera remplacé.
   state.onb = {step, re, had, web, plus, d} ; re : l'app est déjà configurée ; had : elle a déjà une semaine ; web : il continue dans Safari. */
const obActs = () => [["salle", "Salle", "var(--salle)"], ...CATALOG.DISC.map(x => [x.id, x.n, "var(--tapis)"]), ["cardio", "Cardio", "var(--cardio)"]];
const obN = (d, k) => ORDER.filter(w => (d.week[w] || []).includes(k)).length;
const obDisc = d => CATALOG.DISC.map(x => x.id).filter(k => obN(d, k));

/* refaire part de la semaine actuelle */
const obWeek = () => Object.fromEntries(ORDER.map(w => [w, [...new Set(daySess(w).map(s => s.type === "salle" || s.type === "cardio" ? s.type : s.type === "combat" ? discOf(s).id : "").filter(Boolean))]]));

function startOnb(){
  const p = P(), w = weightStats(), re = !!DB.meta.onboarded;
  state.onb = {step:re ? 1 : 0, re, had:Object.values(DB.week).flat().length > 0, d:{classStart:p.classStart || "19:00", nClassEnd:p.nClassEnd || "21:00", name:p.name || "", sex:p.sex || "h", age:p.age ?? "", height:p.height ?? "", w:w.last ?? p.startW ?? "", activity:p.activity || "assis", goal:re ? p.goal || "masse" : "maintien", rate:num(p.rate) || .5, goalW:p.goalW ?? "",
    week:re ? obWeek() : emptyWeek(), level:re ? p.level || "inter" : "debutant", equip:p.equip || "complete", likes:p.likes || "", dislikes:p.dislikes || ""}};
  render(); toTop();
}

/* Les séances de salle que Tako prépare avec ces réponses : montrées à la dernière page, créées à la fin */
function obSalle(d){
  const n = obN(d, "salle"); if (!n) return [];
  const avoid = tokens(d.dislikes), L = genSalle(n, d.equip, d.level, avoid);
  tokens(d.likes).forEach(t => { const c = CATALOG.EX.find(e => e.id.includes(t) && !avoid.some(a => e.id.includes(a))); if (!c || L.some(s => s.ex.some(e => e.k === c.id))) return;
    const s = L.slice().sort((a, b) => a.ex.length - b.ex.length)[0]; if (s) { const at = s.ex.findIndex(e => e.k === "cou-a-l-elastique"); s.ex.splice(at < 0 ? s.ex.length : at, 0, exFromCat(c.id)); } });
  return L;
}

/* ============================== LES PAGES ============================== */
function obPage(st, t, p, body, cta){
  const o = state.onb;
  return `<div class="onb"><div class="ob-h"><button class="ibtn" data-act="onb-prev" aria-label="${o.re && st === 1 ? "Quitter" : "Retour"}">${o.re && st === 1 ? I.close : I.back}</button><span class="ob-bar" role="progressbar" aria-label="Avancée" aria-valuemin="1" aria-valuemax="${o.re ? 4 : 2}" aria-valuenow="${o.re ? st : st - 2}"><i style="width:${o.re ? st * 25 : (st - 2) * 50}%"></i></span></div>
    <h1 class="onb-h">${t}</h1>${p ? `<p class="onb-p">${p}</p>` : ""}<div class="ob-f">${body}</div><div class="ob-go">${cta || `<button class="btn block cta" data-act="onb-next">Continuer</button>`}</div></div>`;
}
/* L'accueil : une affiche, puis le nom, une phrase, un bouton */
function obAccueil(o){
  const wait = obSafari() && !o.web, inv = annonce("invitation") || null;
  return `<div class="ob0"><div class="ob0-i" aria-hidden="true"><div class="fin-oe"></div></div><div class="ob0-c">${blocs("accueil")}
    <h1>Tako</h1><p>${inv ? `Avec l'invitation ${esc(ajD(inv.de || "ton ami"))}, tes vidéos deviennent des cours.` : "Ta salle, ton tapis et tes cours de grappling, au même endroit."}</p>
    ${wait ? `<div class="ob0-a"><b>Mets-le d'abord sur ton écran d'accueil</b><ol><li>${I.share}<span>Touche Partager, en bas de Safari (ou dans son menu •••)</span></li><li>${I.add}<span>Choisis « Sur l'écran d'accueil »</span></li></ol><p>Puis ouvre Tako depuis son icône : ${inv ? "tout est déjà branché, rien à coller." : "c'est là que tes données seront gardées."}</p></div>
      <button class="btn block" data-act="onb-web">Continuer dans Safari</button>`
    : `<button class="btn block cta" data-act="onb-next">Commencer</button><button class="btn block" data-act="onb-skip">Je viens pour les cours</button>`}
    <button class="ob0-l" data-act="import">J'ai déjà une sauvegarde</button><input type="file" id="importIn" hidden></div></div>`;
}
function obToi(o, d){
  return obPage(1, "Toi", "Pour tes calories et tes zones de cœur. Tu peux laisser vide.", `
    ${field("ob-name", "Prénom", d.name, `data-ob="name" maxlength="30" autocomplete="given-name"`)}
    <div class="field"><label>Sexe</label>${seg("ob-set", d.sex, [["h","Homme"],["f","Femme"]], `data-f="sex"`)}</div>
    <div class="grid3">${field("ob-age", "Âge", d.age, `data-ob="age" inputmode="numeric"`, "ans")}${field("ob-h", "Taille", d.height, `data-ob="height" inputmode="numeric"`, "cm")}${field("ob-w", "Poids", d.w, `data-ob="w" inputmode="decimal"`, "kg")}</div>
    <div class="field"><label>En dehors du sport, tu es plutôt</label>${seg("ob-set", d.activity, [["assis","Assis"],["debout","Debout"],["physique","Physique"]], `data-f="activity"`)}</div>`);
}
const OB_GOALS = [["masse","Prendre du muscle","Monter de catégorie, gagner en puissance"],["seche","Perdre du gras","Descendre de catégorie en gardant ta force"],["maintien","Rester à ton poids","Progresser sans changer de catégorie"],["perf","Performance","La compétition d'abord, le poids passe après"]];
function obBut(o, d){
  return obPage(2, "Ton objectif", "Il règle tes calories. Tu le changes quand tu veux dans Forme.", `
    <div class="ob-r" role="group" aria-label="Ton objectif">${OB_GOALS.map(([k, t, s]) => `<button data-act="ob-set" data-f="goal" data-v="${k}" aria-pressed="${d.goal === k}"><span><b>${t}</b><small>${s}</small></span><i aria-hidden="true">${I.check}</i></button>`).join("")}</div>
    ${d.goal === "masse" || d.goal === "seche" ? `<div class="field"><label>Rythme par semaine</label>${seg("ob-set", d.rate, [[.25,"0,25 kg"],[.5,"0,5 kg"],[.75,"0,75 kg"]], `data-f="rate"`)}</div>${field("ob-goalW", "Poids visé", d.goalW, `data-ob="goalW" inputmode="decimal" placeholder="Facultatif"`, "kg")}` : ""}`);
}
/* Une ligne par activité, les sept jours à toucher : la colonne d'un jour se lit de haut en bas */
function obSemaine(o, d){
  const mat = obDisc(d), ns = obN(d, "salle"), nm = mat.reduce((a, k) => a + obN(d, k), 0);
  return obPage(3, "Ta semaine", "Touche les jours où tu t'entraînes.", `
    <div class="ob-w">${obActs().map(([k, n, c]) => { const x = obN(d, k); return `<div class="ob-a" style="--k:${c}"><p><b>${esc(n)}</b>${x ? `<span>${x} fois</span>` : ""}</p><div class="rg-dj" role="group" aria-label="${esc(n)}">${ORDER.map(w => `<button data-act="ob-day" data-d="${w}" data-v="${k}" aria-pressed="${(d.week[w] || []).includes(k)}" aria-label="${DAYN[w]}">${DAYN[w][0]}</button>`).join("")}</div></div>`; }).join("")}</div>
    ${ns > 3 && nm > 1 ? `<p class="ob-t">Avec autant de tapis, 2 ou 3 jours de salle suffisent.</p>` : ""}
    ${mat.length ? `<div class="field"><label>Tes cours commencent vers</label>${seg("ob-set", d.classStart, CLS_START, `data-f="classStart"`)}</div><div class="field"><label>et finissent vers</label>${seg("ob-set", d.nClassEnd, CLS_END, `data-f="nClassEnd"`)}</div>` : ""}`,
    ns ? "" : obFin(o));
}
const obFin = o => `<button class="btn block cta" data-act="onb-finish">${o.re && o.had ? "Remplacer mes séances" : "C'est parti"}</button>${o.re && o.had ? `<p class="ob-t">Tes séances et ta semaine d'avant s'en vont. Ton historique, tes charges et tes pesées restent.</p>` : ""}`;
function obGym(o, d){
  const L = obSalle(d);
  return obPage(4, "Ta salle", "", `
    <div class="field"><label>Ton niveau</label>${seg("ob-set", d.level, [["debutant","Débutant"],["inter","Intermédiaire"],["avance","Avancé"]], `data-f="level"`)}</div>
    <div class="field"><label>Ton matériel</label>${seg("ob-set", d.equip, [["complete","Salle complète"],["basique","Salle basique"],["maison","Maison"]], `data-f="equip"`)}</div>
    <section class="ob-s"><h2>${L.length > 1 ? `Tes ${L.length} séances` : "Ta séance"}</h2>${L.map(s => `<div><b>${esc(sAutoName(s.ex, s.name))}</b><p>${s.ex.map(e => esc(e.n)).join(", ")}</p></div>`).join("")}<p class="ob-t">Tu pourras changer chaque exercice.</p></section>
    <details class="fk-plus ob-p"${o.plus ? " open" : ""}><summary>Un exercice à garder ou à éviter</summary>
      <div class="field"><label for="ob-likes">Tu y tiens</label><textarea id="ob-likes" data-ob="likes" placeholder="Soulevé de terre, tractions">${esc(d.likes || "")}</textarea></div>
      <div class="field"><label for="ob-dislikes">Tu l'évites</label><textarea id="ob-dislikes" data-ob="dislikes" placeholder="Squat, à cause d'un genou">${esc(d.dislikes || "")}</textarea></div></details>`, obFin(o));
}
function renderOnb(){
  const o = state.onb, d = o.d;
  document.body.dataset.tab = "onb"; if (o.step || aniOn()) setAccent("var(--salle)"); else setTop("#01040b");
  ecris(!o.step ? obAccueil(o) : o.step === 1 ? obToi(o, d) : o.step === 2 ? obBut(o, d) : o.step === 3 ? obSemaine(o, d) : obGym(o, d));
  { const e = view().querySelector(".ob0-i>.fin-oe"); if (e && aniOn()) plMonte(e, aniOnb().k, {mot:null, sc:null, quoi:"debut"}); else plOte(); }
}

/* ============================== LES TOUCHERS ============================== */
function obClick(b){
  const o = state.onb, a = b.dataset.act, v = b.dataset.v;
  if (a === "onb-restart") return startOnb();
  if (!o) return;
  const d = o.d;
  if (a === "onb-web") { o.web = 1; render(); annonce("invitation-prendre"); }
  else if (a === "onb-prev") { if (o.re && o.step === 1) { obQuitte(); render(); } else { o.step = !o.re && o.step === 3 ? 0 : Math.max(0, o.step - 1); render(); } toTop(); }
  else if (a === "onb-next") {
    const x = o.step === 1 ? [[d.age, 8, 99, "ton âge"], [d.height, 120, 230, "ta taille, en cm"], [d.w, 30, 250, "ton poids, en kg"]].find(([z, lo, hi]) => String(z ?? "").trim() && !(num(z) >= lo && num(z) <= hi)) : null;
    if (x) return toast(`Vérifie ${x[3]}.`);
    o.step = o.step || o.re ? o.step + 1 : 3; render(); toTop();
  }
  else if (a === "onb-skip") finishOnb(true);
  else if (a === "onb-finish") { if (!Object.values(d.week).some(z => z.length)) return toast("Touche au moins un jour."); finishOnb(); }
  else if (a === "ob-set") { const f = b.dataset.f; d[f] = f === "rate" ? +v : v; render(); }
  else if (a === "ob-day") { const L = d.week[b.dataset.d], i = L.indexOf(v); if (i >= 0) L.splice(i, 1); else L.push(v); render(); }
}
const obQuitte = () => { state.onb = null; document.body.classList.remove("onb-on"); };

/* cours : il ne vient que pour les cours. Pas de semaine, l'app s'ouvre sur le Dojo, et tout reste à portée dans Séances. */
function finishOnb(cours){
  if (DB.meta.onboarded) flGarde("avant:" + Date.now()); /* refaire la configuration remplace les séances : l'état d'avant reste dans le filet */
  const d = state.onb.d, p = P(), last = weightStats().last, all = Object.values(d.week).flat(), mat = obDisc(d);
  Object.assign(p, {name:String(d.name || "").trim(), sex:d.sex, age:num(d.age), height:num(d.height), goal:d.goal, rate:num(d.rate) || .5, goalW:num(d.goalW), activity:d.activity, level:d.level, equip:d.equip, likes:d.likes, dislikes:d.dislikes, blockStart:mondayOf(today()), reprise:false, kcalAdj:0});
  if (mat.length) { p.classStart = d.classStart || "19:00"; p.nClassEnd = d.nClassEnd || "21:00"; }
  const w = num(d.w); if (w) { if (!p.startW || DB.meta.onboarded) { p.startW = w; p.startD = today(); } if (w !== last) p.weights = {...(p.weights || {}), [today()]:w}; }
  sVieux(Object.values(DB.sessions)); DB.sessions = {}; DB.order = []; DB.week = emptyWeek();
  const salle = obSalle(d); salle.forEach(addSession);
  const disc = {}; mat.forEach(id => { disc[id] = addSession({id:uid("combat"), type:"combat", name:CATALOG.DISC.find(x => x.id === id).n.replace(/ \(.*\)/, ""), disc:id, mode:"normal", dur:90}).id; });
  const z2 = d.goal === "seche", car = all.includes("cardio") ? addSession({id:uid("cardio"), type:"cardio", name:z2 ? "Endurance" : "4×4 norvégien", proto:z2 ? "z2" : "4x4", machine:"Vélo", dur:z2 ? 45 : 38}).id : null;
  const soup = addSession({id:uid("mob"), type:"mobilite", name:"Souplesse du soir", items:[...CATALOG.ROUTINES.fin.items], dur:12}).id;
  addSession({id:uid("mob"), type:"mobilite", name:"Échauffement mobilité", items:[...CATALOG.ROUTINES.debut.items], dur:5});
  if (mat.length) addSession({id:"avant-tapis", type:"mobilite", name:"Avant le tapis", items:[...CATALOG.ROUTINES.tapis.items], dur:7});
  DB.meta.tapisWarm = true;
  let si = 0;
  if (all.length) ORDER.forEach(dw => { const day = d.week[dw] || [], ids = [];
    if (day.includes("salle") && salle.length) ids.push(salle[si++ % salle.length].id);
    mat.forEach(id => { if (day.includes(id)) ids.push(disc[id]); });
    if (day.includes("cardio") && car) ids.push(car);
    DB.week[dw] = [...ids, soup]; }); /* la souplesse revient tous les jours : l'app la dit une seule fois */
  sessRename(); DB.meta.onboarded = true; DB.meta.created = DB.meta.created || today();
  if (cours) p.launch = "ecole"; else if (!state.onb.had && p.launch === "ecole") p.launch = "jour";
  obQuitte(); state.tab = cours ? "ecole" : "jour"; state.sub = null; persist(); render();
  toast(cours ? "Bienvenue. Tes cours sont ici." : "Ta semaine est prête."); annonce("configure");
  toTop();
}
famille(/^(onb|ob)-/, (a, b) => { obClick(b); return true; }); /* la première ouverture */

champ("[data-ob]", {frappe: t => { if (state.onb) state.onb.d[t.dataset.ob] = t.value; }, fini: t => { if (!state.onb || !/likes$/.test(t.dataset.ob)) return false; state.onb.plus = 1; renderSoon(); }});
page("onb", renderOnb);
