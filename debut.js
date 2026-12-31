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
const obSafari = () => /iP(hone|ad|od)/.test(navigator.userAgent) && !standalone();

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
/* L'accueil : la laque entière, sa baie sous la pleine lune, puis le nom, une phrase, un bouton */
function obAccueil(o){
  const wait = obSafari() && !o.web, inv = AJ.lien?.c || (ajInv() ? clCfg() : null);
  return `<div class="ob0"><div class="ob0-i" aria-hidden="true"><div class="fin-oe"><div class="oe-s"></div></div></div><div class="ob0-c">${flPerdu()}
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
  view().innerHTML = !o.step ? obAccueil(o) : o.step === 1 ? obToi(o, d) : o.step === 2 ? obBut(o, d) : o.step === 3 ? obSemaine(o, d) : obGym(o, d);
  { const e = view().querySelector(".ob0 .oe-s"); if (e && aniOn()) aniDebut(e.parentNode); /* 4.4 : le héros de la toute première page */ else if (e) oePose(e, [["poudre", -92, 38, 560, 0, .9, "or"], ["lune", 214, 44, 118, 0, 1, "or"], ["baie-mer", -46, 128, 392, 0, 1, "or"], ["baie-pins", 74, 196, 400, 0, 1, "or"]], true).then(ok => { if (ok) { void e.offsetWidth; e.classList.add("la"); } }); }
}

/* ============================== LES TOUCHERS ============================== */
function obClick(b){
  const o = state.onb, a = b.dataset.act, v = b.dataset.v;
  if (a === "onb-restart") return startOnb();
  if (!o) return;
  const d = o.d;
  if (a === "onb-web") { o.web = 1; render(); if (AJ.lien) ajIci(); }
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
  sessRename(); DB.meta.onboarded = true; DB.meta.neuf = NEUF_V; DB.meta.created = DB.meta.created || today();
  if (cours) p.launch = "ecole"; else if (!state.onb.had && p.launch === "ecole") p.launch = "jour";
  obQuitte(); state.tab = cours ? "ecole" : "jour"; state.sub = null; persist(); render();
  toast(cours ? "Bienvenue. Tes cours sont ici." : "Ta semaine est prête."); if (incoming) importShareSheet(incoming);
  toTop();
}

/* ============================== L'AIDE ==============================
   2.148 : des questions repliées, rangées par ce qu'on veut faire (avant : quinze cartes de texte à la suite, « 3 bis, 3 ter »).
   Une seule ouverte à la fois. Les noms de boutons sont ceux de l'app : en changer un, c'est le changer ici aussi. */
const aideL = L => `<ol class="steps">${L.map(x => `<li>${x}</li>`).join("")}</ol>`;
const AIDE_INST = aideL(["Ouvre la page de Tako dans <b>Safari</b>.", "Touche <b>Partager</b> (le carré avec une flèche, parfois rangé dans le menu •••), puis <b>Sur l'écran d'accueil</b>.", "Laisse <b>Ouvrir comme app web</b> activé et touche <b>Ajouter</b>."]) + `<p>Passe ensuite toujours par l'icône : Safari et l'icône ont chacun leurs données.</p><p>Android : <b>Chrome</b>, menu ⋮, <b>Installer l'application</b>. Ordinateur : <b>Chrome</b> ou <b>Edge</b>, l'icône d'installation au bout de la barre d'adresse.</p>`;
const AIDE = [
  ["Pour commencer", [
    ["Installer l'app", AIDE_INST],
    ["Passer en sombre ou en clair", `<p>Touche la tête jaune, en haut à droite : le <b>Thème</b> est en haut du Profil. <b>Clair</b> et <b>Sombre</b> restent comme tu les mets ; <b>Auto</b> suit ton téléphone.</p><p>Avec un fond d'écran comme le moine, c'est lui qui décide.</p>`],
    ["Les cinq onglets", `<p><b>Le jour</b> : ta séance, ce qui suit, ce qui t'attend demain.</p><p><b>Séances</b> : ta semaine, la salle, le tapis, le cardio, tes progrès.</p><p><b>Mon jeu</b> : ce que tu fais au combat, et le plan de chaque cours.</p><p><b>Dojo</b> : les cours vidéo, leurs fiches, la révision, la Bibliothèque.</p><p><b>Forme</b> : ton poids et tes calories.</p><p>La loupe cherche partout : une technique, un mot entendu en cours, un exercice, un réglage, en français ou en anglais.</p>`]]],
  ["T'entraîner", [
    ["Faire ta séance de salle", `<p>Sur <b>Le jour</b>, touche <b>Commencer</b> et pose le téléphone à côté de toi : un exercice à la fois, la charge et les reps en grand. La charge est déjà proposée.</p><p>Après chaque série, touche combien de reps il te <b>restait</b>. Tout part de là : c'est noté, le repos démarre, la série suivante arrive seule, et les charges de la prochaine fois se règlent.</p><p>Machine prise ? Glisse l'écran de côté. Remplacer, sauter, raccourcir : <b>Plus</b>.</p>`],
    ["Comment tes charges se décident", `<p>Tako estime ta force sur chaque mouvement d'après <b>toutes</b> tes séries : la charge, les reps, la réserve. Peu à peu, il apprend ce que te coûte une rep, et une série de plus.</p><p><b>Elle monte</b> quand la charge suivante tient dans ta fourchette. Si elle est trop loin, tu montes d'abord en reps. <b>Elle baisse</b> seulement si plusieurs séances le confirment : un jour sans ne change rien.</p><p><b>Un mouvement bloque vraiment ?</b> Tako change une chose pendant quatre semaines (les reps, puis une série, puis une variante), et revient. <b>La décharge</b> tombe en semaine 7, plus tôt si tout recule, plus tard si tout monte.</p><p>La raison est toujours écrite, et tout s'annule d'un toucher.</p>`],
    ["Tapis, cardio, étirements", `<p><b>Au tapis, rien à remplir.</b> Un cours prévu se compte tout seul le lendemain. Le jour te le dit, et <b>Corriger</b> l'enlève si tu n'y étais pas. Avant d'y aller, ouvre-le : échauffement, drill à deux, chrono de rounds.</p><p><b>Cardio et étirements</b> : <b>Commencer</b> guide la séance, une étape à la fois. Tu peux verrouiller le téléphone. La <b>voix</b>, en haut à droite, annonce les étapes.</p>`],
    ["Changer un jour", `<p>Dans <b>Séances</b>, garde le doigt sur une séance et glisse-la vers un autre jour : seule cette semaine change. Le petit calendrier à côté de <b>Commencer</b> fait pareil.</p><p>Pour toutes les semaines : <b>Semaine type</b>.</p>`],
    ["Savoir quand lever le pied", `<p><b>Récupération</b>, dans Séances, lit tes séances : des jours plus durs que d'habitude, des séries plus près de l'échec, une semaine sans repos, une douleur. Après deux semaines, Tako dit si tu suis ton plan ou si tu allèges, et il règle la séance du jour. Tu peux toujours annuler.</p><p>Le cercle montre ta <b>fraîcheur</b> sur 10. Dessous, une colonne par jour : tu vois quand tu seras le plus frais, d'après ce qui est prévu. Sur la silhouette, touche un muscle pour savoir ce qui l'a fatigué.</p><p>Du dimanche soir au lundi midi, <b>Ta semaine</b> arrive sur Le jour : tes heures, tes records, ce qui coince.</p>`],
    ["Préparer une compétition", `<p><b>Profil</b> › <b>Compétition</b> : donne la date et ta catégorie. Tako allège les derniers jours, suit ton poids, et <b>Le jour J</b> garde ton plan de jeu et quoi faire entre deux combats.</p>`]]],
  ["Apprendre", [
    ["Prendre un cours dans la Bibliothèque", `<p>Dans <b>Dojo</b>, touche un cours sous <b>Chez tes amis</b>, puis <b>Prendre ce cours</b>. Pas de compte à créer. Tes notes et tes révisions restent à toi.</p><p><b>Nouvelle version</b> s'affiche quand un cours a été amélioré. La liste ne vient pas ? Vérifie ta connexion, puis <b>Réessayer</b>.</p>`],
    ["Lire une fiche", `<p>Les étapes sont dans l'ordre du mouvement, la raison ou l'erreur juste sous l'étape concernée, puis ses réactions et ta réponse. Touche une étape : la vidéo y va. Garde le doigt sur la vidéo pour la ralentir.</p><p>Une ligne est fausse ? Garde le doigt dessus, puis <b>C'est faux</b>.</p>`],
    ["Réviser", `<p>Une fiche étudiée revient le lendemain, puis de moins en moins souvent. <b>Réviser</b> te pose des questions, <b>En cartes</b> te laisse répondre à voix haute, <b>En vidéo</b> s'arrête juste avant la suite du mouvement.</p><p>Dès le deuxième cours, <b>Par position</b> réunit tout ce que tu sais faire depuis une position.</p>`],
    ["Le plan d'un cours et ton jeu", `<p>Le plan nomme chaque position, avec une flèche vers celles où tes options mènent. En vert, ce qui finit. Touche une option pour voir ses réactions, ta réponse et la fiche. <b>Réviser</b> cache les options : essaie de les retrouver.</p><p><b>Partir d'un cours</b> remplit <b>Mon jeu</b> avec son plan, que tu modifies ensuite.</p>`],
    ["Driller à deux", `<p>Sur un plan, une fiche ou un cours de tapis, touche <b>Driller</b>, coche des techniques et pose le téléphone au bord du tapis. L'extrait tourne en boucle sans le son, l'étape du moment s'écrit en gros, et Tako dit quand changer de rôle.</p>`],
    ["Te comparer en vidéo", `<p>Filme-toi pendant un drill. Sur la fiche de la technique, ouvre <b>Plus</b>, puis <b>Te comparer en vidéo</b>, et choisis ta vidéo : elle se pose sous celle de l'instructeur.</p><p>Glisse-la jusqu'au même geste que lui : elles jouent alors ensemble, étape par étape. À l'étape suivante, recale-la si tu vas plus vite ou plus lentement. Deux doigts agrandissent, un toucher arrête. Rien n'est gardé.</p>`],
    ["Ajouter un cours", `<p>Dans <b>Dojo</b>, touche <b>+</b>. Colle le lien d'une vidéo YouTube, ou choisis une vidéo de ton téléphone, puis <b>Faire le cours</b>. Tako l'écoute en entier, écrit les fiches et te prévient. Une demi-heure en général, même l'app fermée.</p><p><b>Une liste YouTube</b> devient un seul cours. <b>Instagram, TikTok, Bilibili</b> : enregistre d'abord la vidéo, puis choisis-la.</p><p>Si un ami a déjà fait ce cours, tu l'as tout de suite.</p>`],
    ["Avec l'invitation d'un ami", `<p>Les cours se font avec le compte de celui qui t'a donné Tako. Son <b>invitation</b> est un lien, à ouvrir une seule fois.</p><p><b>Tu n'as pas encore Tako ?</b> Ouvre le lien dans <b>Safari</b> et pose l'icône sur ton écran d'accueil : tout est déjà branché dedans.</p><p><b>Tu as déjà Tako ?</b></p>` + aideL(["Copie le message reçu.", "Dans <b>Dojo</b>, touche <b>+</b>, puis <b>Coller</b>."]) + `<p>Tes fiches sont écrites par <b>Gemini</b>, l'IA de Google, avec ta clé gratuite. Tako t'accompagne pour la mettre : trois étapes, une seule fois. Elle se change dans <b>Profil</b> › <b>Ton invitation</b>.</p><p>Sans invitation, colle quand même ton lien YouTube : <b>Envoyer la vidéo</b> la lui donne, et le cours arrive tout seul dans ton Dojo.</p><p>Pour un lien YouTube, son PC doit être allumé.</p>`],
    ["La clé Gemini", `<p>Gemini est l'IA de Google. Sa clé est gratuite, sans carte bancaire : <b>Profil</b> › <b>Ton invitation</b> (ou <b>Claude pour les fiches</b>) › <b>Gemini</b>, puis suis les trois étapes.</p><p>Il te faut un compte Google personnel et 18 ans. Le gratuit suffit pour plusieurs cours par jour ; s'il est fini, Tako reprend le lendemain vers 9 h.</p><p>La clé reste sur ton appareil, jamais dans tes sauvegardes.</p>`],
    ["Inviter un ami", `<p><b>Profil</b> › <b>Inviter un ami</b> lui envoie Tako.</p><p>Si c'est toi qui fais les cours, il peut aussi faire les siens avec ton compte : envoie l'invitation depuis l'appareil où tu ajoutes tes cours. Ses fiches s'écrivent avec Gemini et sa clé gratuite, ou avec ton Claude si tu le choisis. Elle contient ta clé : envoie-la en privé, à quelqu'un de confiance. Pour couper l'accès, supprime la clé sur GitHub.</p>`]]],
  ["Garder tes données", [
    ["Sauvegarder", `<p>Tout est sur ton appareil. Tako en garde une copie chaque jour : <b>Profil</b> › <b>Sauvegardes</b> › <b>Revenir à un autre jour</b>.</p><p>Mais si tu changes de téléphone ou supprimes l'app, il te faut un fichier : <b>Sauvegarder mes données</b>, à ranger dans iCloud Drive. <b>Sauvegarde complète</b> ajoute les vidéos et les images. Pour tout remettre : <b>Restaurer un fichier</b>.</p>`],
    ["Les mises à jour", `<p>Elles s'installent seules, jamais pendant une séance ou une vidéo. Tes données restent. Ne supprime pas l'app pour la mettre à jour.</p>`],
    ["Un souci ?", `<p><b>Un écran vide</b> : ferme et rouvre l'app, ou touche <b>Recharger l'app</b> si elle le propose.</p><p><b>La révision est vide</b> : étudie d'abord une fiche, elle revient le lendemain.</p><p><b>Un cours sans vidéo</b> : c'est normal pour un cours pris chez un ami, ses fiches sont là.</p><p><b>Pas de réseau</b> : tout ce qui est déjà sur ton appareil marche. Seule la Bibliothèque a besoin d'Internet.</p>`]]]
];
const appLink = () => `${location.origin}${location.pathname.replace(/index\.html$/, "")}`;
async function appShare(){
  const text = "Installe Tako sur ton iPhone : ouvre ce lien dans Safari, touche Partager, puis « Sur l'écran d'accueil ». Les cours sont dans l'onglet Dojo.", url = appLink();
  try { if (navigator.share) { await navigator.share({title:"Tako", text, url}); return; } } catch (e) { if (e?.name === "AbortError") return; }
  try { await navigator.clipboard.writeText(text + "\n" + url); toast("Message copié : colle-le à ton ami."); } catch { toast("Copie impossible."); }
}
function renderGuide(){
  view().innerHTML = backTo("profil", "Profil") + H("Aide", "") + AIDE.map(([t, L]) => `<section class="sec ai-g"><h2>${t}</h2><div class="ai-l">${L.map(([q, r]) => `<details name="aide"><summary>${q}</summary><div>${r}</div></details>`).join("")}</div></section>`).join("")
    + `<div class="list pf-l" style="margin-top:26px">${PM("regles")}</div><button class="btn block" style="margin-top:14px" data-act="app-share">${I.share}Envoyer Tako à un ami</button>`;
}

/* ============================== À PROPOS, QUOI DE NEUF (3.0) ==============================
   Les mises à jour se font toutes seules : sans cette page, on ne saurait jamais qu'une nouveauté existe. Seulement ce qui change
   quelque chose pour toi, chaque ligne mène à l'endroit. À une prochaine grande version : changer NEUF_V et la liste. */
const NEUF_V = "4.11";
const NEUF = () => [
  ["Un lien, et le cours se fait", "Dans le Dojo, touche +, colle un lien YouTube ou choisis une vidéo. Tako l'écoute, écrit les fiches et te prévient. Pour un ami, un seul lien suffit : Profil, Inviter un ami.", 'data-act="c-add"'],
  ["Récupération, à la place de Yagura", "Ta fraîcheur sur 10, le jour où tu seras le plus frais, et ce qui change dans tes séances. Tout vient de ce que tu fais, rien à remplir.", 'data-act="go" data-tab="jour" data-sub="yagura"'],
  ["Ton corps, à toucher", "Touche un muscle pour savoir s'il est reposé, ou l'endroit qui te fait mal pour le noter. Et chaque exercice montre ce qu'il travaille.", 'data-act="go" data-tab="profil" data-sub="corps"'],
  ["Ta semaine, d'un coup d'œil", "Ce que tu as fait, jour par jour, et ce qui reste. Le dimanche soir, ce qui peut changer.", 'data-act="go" data-tab="jour" data-sub="bilan"'],
  ["Tes charges, vraiment calculées", "Tako estime ta force d'après toutes tes séries. Chaque charge dit pourquoi elle monte, tient ou baisse, et la fin d'une séance annonce la prochaine.", 'data-act="tab" data-tab="seances"'],
  ["Il décide aussi sur plusieurs semaines", "Un mouvement qui bloque change une chose pendant quatre semaines, puis revient. La décharge vient plus tôt si tout recule, plus tard si tout monte. Tu peux toujours annuler.", 'data-act="go" data-tab="progres"'],
  aniOn() ? ["Un héros par page", "Il annonce ta séance, change d'un jour à l'autre, et la page prend ses couleurs. Le cercle autour de lui, c'est ta semaine : un segment par séance.", 'data-act="go" data-tab="profil" data-sub="oeuvres"']
    : ["Ta semaine est une lune", "Elle se remplit à chaque séance, pleine quand tout est fait. Le jour, c'est un soleil qui se lève. Autour, un segment par séance.", 'data-act="tab" data-tab="jour"'],
  ["Clair ou sombre, au choix", "En haut du Profil : Clair, Sombre, ou Auto pour suivre ton téléphone.", 'data-act="tab" data-tab="profil"'],
  ...(aniOn() ? [["Chaque cours a son héros", "Il sort de la carte, et donne ses couleurs au cours. Touche-le sur la page du cours pour en changer.", 'data-act="tab" data-tab="ecole"']]
    : [["Une œuvre par page", "De vraies peintures et laques du Japon, en or le soir, à l'encre le jour. Sur Le jour, elle annonce ta séance et change d'une fois à l'autre.", 'data-act="go" data-tab="profil" data-sub="oeuvres"'],
      ["Chaque cours a son affiche", "Une peinture japonaise à l'encre, sur la couleur du cours. Touche-la sur la page du cours pour la voir en entier ou en changer.", 'data-act="tab" data-tab="ecole"']]),
  ["Ton fond d'écran, si tu préfères", `Le moine, la pagode ou ta photo se mettent toujours sur Le jour, à la place ${aniOn() ? "du héros" : "de l'œuvre"}.`, 'data-act="go" data-tab="profil" data-sub="fond"']
];
function renderNeuf(){
  neufVu(); view().innerHTML = backTo("profil", "À propos", "installer") + H("Quoi de neuf") + `<div class="list pf-l">${NEUF().map(([t, d, a]) => `<button class="li noic" ${a}><span><b>${t}</b><span>${d}</span></span><span class="chev">${I.chev}</span></button>`).join("")}</div>`;
}
function renderApropos(){
  const st = standalone(), px = v => Math.round(v);
  view().innerHTML = backTo("profil", "Profil") + H(st ? "À propos" : "Installer l'app") + (st ? `<img class="ap-g" src="icons/icon-192.png" alt="" width="192" height="192">` : `<div class="card ap-i">${AIDE_INST}</div>`) + `
    <section class="sec${st ? " pf-first" : ""}"><p class="ap-v">Tako ${VERSION}</p><p class="ap-d">Les mises à jour se font toutes seules, jamais pendant une séance ou une vidéo.</p>
      <div class="list pf-l"><button class="li noic" data-act="go" data-tab="profil" data-sub="neuf"><span><b>Quoi de neuf</b><span>Ce que la ${aniOn() ? VERSION.split(".").slice(0, 2).join(".") : NEUF_V} change pour toi</span></span><span class="chev">${I.chev}</span></button><button class="li noic" data-act="go" data-tab="profil" data-sub="oeuvres"><span>${aniOn() ? "<b>Les personnages</b><span>Le héros de chaque page, et son animé</span>" : "<b>Les œuvres</b><span>Ce que tu vois derrière chaque page, et d'où ça vient</span>"}</span><span class="chev">${I.chev}</span></button></div>
      <button class="btn block sec" style="margin-top:12px" data-act="upd-check">${UPD.w ? "Installer la nouvelle version" : "Chercher une mise à jour"}</button></section>
    <details class="fk-plus"${state.fkPlus === "installer" ? " open" : ""}><summary>Plus</summary><div class="fk-pl">
      <p class="small">Tako (蛸) : la pieuvre, huit bras pour tout contrôler. L'app s'appelait d'abord Kuzushi (崩し) : en judo, l'art de déséquilibrer l'adversaire avant de le projeter.</p>
      <p class="small">Son visage est celui de Koro-sensei, le professeur-pieuvre d'<i>Assassination Classroom</i>, de Yūsei Matsui.</p>
      <p class="small">Police Geist, sous licence SIL Open Font. Silhouette du corps d'Hicham Elabbassi, sous licence MIT. ${NATIVE ? "App iPhone (AltStore)" : "Version web"}. Écran : ${px(innerHeight)} / ${px(Math.max(screen.height, screen.width))} pt, écart ${getComputedStyle(document.documentElement).getPropertyValue("--vgap").trim() || "0px"}, fond ${px($("#aura")?.getBoundingClientRect().bottom || 0)}.</p></div></details>`;
}
function neufVu(){ if (DB.meta.neuf !== NEUF_V) { DB.meta.neuf = NEUF_V; persist(); } }
/* À qui se servait déjà de l'app (qui la configure ici ne le voit pas : finishOnb pose le repère), quand Le jour ou le Dojo est là et que rien d'autre ne parle.
   Une fois par ouverture au plus ; lu (touché, ou resté cinq secondes à l'écran), il ne revient plus. */
function neufDit(n = 0){
  let dit = null; try { dit = sessionStorage.getItem("kz-neuf"); } catch {}
  if (DB.meta.neuf === NEUF_V || !DB.meta.onboarded || dit) return;
  if (!["jour", "ecole"].includes(state.tab) || state.sub || run || CM.on || $("#scrim") || $("#toast") || document.hidden) { if (n < 20) setTimeout(() => neufDit(n + 1), 3000); return; }
  try { sessionStorage.setItem("kz-neuf", "1"); } catch {}
  toast(`Tako ${NEUF_V} : beaucoup de choses ont changé.`, "Voir", () => go("profil", "neuf"), 9000); const t = $("#toast"); setTimeout(() => { if (t.isConnected && !document.hidden) neufVu(); }, 5000);
}
