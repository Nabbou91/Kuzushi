/* Tako · pages/jour/jour.js
   Le jour : ce que tu fais maintenant, puis le reste. */
"use strict";
/* La ligne du dimanche soir. Elle a sa propre case dans « Choisir les cartes » (2.145) : avant, elle suivait la carte Yagura, masquée par défaut. */
function bilanCard(){
  if (!bilanTime() || wday() !== today() || YG().bilans?.[bilanMon()]?.seen) return "";
  const B = bilanWeek(), n = B.rec.length, q = bilanProps(B).filter(p => p.act.type !== "none" && p.st == null).length; if (!B.tot && !q) return "";
  const T = [B.tot ? `${suH(B.tot)} d'entraînement` : "", n ? `${n} record${suPl(n)}` : "", q ? `${q} réglage${suPl(q)} à valider` : ""].filter(Boolean).join(", ");
  return `<button class="sm-l yg-bil" data-act="go" data-tab="jour" data-sub="bilan"><span><b>Ta semaine</b><small>${esc(T)}</small></span>${I.chev}</button>`;
}
/* La carte de Le jour, pour qui l'affiche (« Choisir ce que cette page affiche ») */
function ygCard(){
  const st = ygState(), m = etMesure(st, etJours(st)), n = ygDecisions().filter(d => d.on && d.type !== "sommeil").length;
  return `<button class="card yg-card" data-act="go" data-tab="jour" data-sub="yagura"><span class="et-m">${anneau("etat-m", m.v / m.n, {n:m.n, w:7, or:false})}<b>${m.n === YG_JOURS ? "…" : m.v}</b></span><span class="yg-hd"><b>${esc(ygTitre(st))}</b><span>${esc(ygLead(st))}</span>${n ? `<small>${n} réglage${suPl(n)} dans tes séances du jour</small>` : ""}</span>${I.chev}</button>`;
}

/* ============================== AUJOURD'HUI ============================== */
function blockNote(){
  const w = blockWeek(); if (compOn(today()) || !sessions("salle").length) return ""; /* le jour d'une compétition, rien d'autre ne compte */
  if (reprise() && w <= 2) return `<div class="note"><b>Reprise après une pause.</b> Semaine 1 à 70 % de tes charges d'avant, semaine 2 à 85 %, puis retour progressif. Tako calcule tout.</div>`;
  const k = dechSem(), y = foDechDit(); /* 4.8 : en semaine 7, ou quand Tako l'a décidé (force.js, foDecharge) */
  if (w === k) return `<div class="alert"><b>Semaine ${w} : décharge.</b> ${y?.tot && y.w === w ? `${esc(y.t.split(" : ")[0])}. ` : ""}Moitié des séries, charges −10 %. Tako ajuste tout seul.</div>`;
  if (y?.t && y.w > w && w === 7) return `<div class="note"><b>Pas de décharge cette semaine.</b> ${esc(y.t)} <button class="linkbtn" data-act="fo-dech" data-v="${w}">La faire maintenant</button></div>`;
  if (w === k + 1 && k <= 10) return `<div class="note"><b>Semaine ${w}.</b> La décharge est faite : tes charges repartent de là où elles étaient.</div>`;
  if (w === 12) return `<div class="note"><b>Semaine 12 : dernière du bloc.</b> Lundi, un nouveau bloc repart tout seul à la semaine 1, avec sa décharge en semaine 7.</div>`;
  return "";
}
function compLine(){
  const c = compPlan(); if (!c) return "";
  if (!c.days) return ""; /* le jour même, la compétition est en haut (compHero) */
  return `<button class="note notebtn" data-act="go" data-tab="profil" data-sub="comp"><b>Compétition ${c.days > 1 ? `dans ${c.days} jours · ${PHASES[c.phase][0]}` : "demain"}</b>${c.need != null && c.need > 0 ? `<br>Encore ${f1(c.need)} kg à perdre.` : ""}</button>`;
}
function weighCard(){
  const p = P(), st = weightStats(), dd = wday(), past = pastDay(), v = num(p.weights?.[dd]) ?? st.last ?? num(p.startW) ?? 70, has = p.weights?.[dd] != null;
  return `<div class="card wcard"><div class="row" style="justify-content:space-between;flex-wrap:nowrap"><h3 class="h3">${past ? "Pesée " + (dayDiff(today(), dd) === 1 ? "d'hier" : "du " + esc(fmtDate(dd, {weekday:"long", day:"numeric"}))) : "Pesée du matin"}</h3><button class="pbtn" data-act="tab" data-tab="nutrition">Tendance</button></div>
    <div class="wtop"><label class="wval"><input id="wIn" inputmode="decimal" value="${esc(f1(v))}" style="--len:${lenOf(f1(v))}" aria-label="Poids ce matin en kg"><span class="u">kg</span></label>${st.d != null ? `<p class="wtr"><b>${st.d >= 0 ? "+" : "−"}${f1(Math.abs(st.d))} kg</b><span>en une semaine</span></p>` : ""}</div>
    <div class="wrow"><button data-act="w-step" data-d="-0.1" aria-label="Moins 100 g">${I.minus}</button><button data-act="w-step" data-d="0.1" aria-label="Plus 100 g">${I.add}</button>
    <button class="btn wsave${has ? " sec" : ""}" data-act="w-save" data-d="${dd}" aria-label="${has ? "Mettre à jour la pesée" : past ? "Noter la pesée de ce jour" : "Noter la pesée du jour"}">${has ? I.check + "Notée" : "Noter"}</button></div></div>`;
}
function installCard(){
  return !standalone() && !DB.meta.hideInstall ? `<div class="card hint-card"><div class="row" style="justify-content:space-between;align-items:flex-start;flex-wrap:nowrap"><div><b>Installe Tako sur ton téléphone</b><p class="small" style="margin-top:4px">Sur iPhone, dans Safari : bouton Partager, puis « Sur l'écran d'accueil ». L'app s'ouvre en plein écran et marche hors ligne.</p></div><button class="ibtn" data-act="hide-install" aria-label="Masquer">${I.close}</button></div></div>` : "";
}
/* Cartes d'Aujourd'hui que l'on peut masquer (le bilan du matin et la séance restent toujours) */
const JOUR_CARDS = [["bilan","Ta semaine","Le résumé, du dimanche soir au lundi midi"],["yagura","Récupération","Ta fraîcheur du jour, et ce que Tako a réglé"],["kcal","Calories du jour","Ton objectif de calories et de protéines"],["revision","Révision des fiches","Les fiches à revoir aujourd'hui"],["video","Cours du jour","Le cours lié à ta séance de tapis"],["pesee","Pesée du matin","Aussi dans Forme"],["checkin","Ce matin","Sommeil, forme et douleurs au réveil"]];
/* 2.97 : par défaut, Aujourd'hui garde la séance du jour, Reprendre et la révision. Les autres cartes se rallument dans « Choisir les cartes ». */
const JH_OFF = ["video", "yagura", "kcal", "pesee", "checkin"];
const jh = k => (P().jourHide || JH_OFF).includes(k);
function jourCardsSheet(){
  openSheet(`<h2>Ce que Le jour affiche</h2><p class="small">La séance du jour, la carte Reprendre et la révision restent toujours affichées.</p>
    <div class="list" style="margin-top:12px">${JOUR_CARDS.map(([k, t, d]) => `<button class="li noic" data-act="jour-card" data-v="${k}" aria-pressed="${!jh(k)}"><span><b>${t}</b><span>${d}</span></span><span class="tgl${jh(k) ? "" : " on"}" aria-hidden="true"></span></button>`).join("")}</div>`);
}
/* 5.0 : la séance du jour. Un mot, géant, au bas de l'affiche (plans.js) ; dessous, le reste de son nom et ce qui attend, un bouton, puis la
   journée d'un coup d'œil. Le mot ouvre la séance. */
const heroMot = (m, x = "", at = "") => `<${at ? "button" : "div"} class="hs-head"${at}>${motHtml(m)}</${at ? "button" : "div"}>${x ? `<p class="hs-x">${x}</p>` : ""}`;
/* ce qu'on fait de la séance du moment, et le bouton qui le fait */
const jrVerbe = s => s.type === "salle" ? (sessStarted(s) ? "Reprendre" : "Commencer") : s.type === "combat" ? (matSoon(s) ? "Préparer" : "C'est fait") : pastDay() || !(s.type === "cardio" ? cardioPhases(s) : mobPhases(s)).length ? "Ouvrir" : "Commencer";
const jrAct = (s, verb) => `data-act="${verb === "C'est fait" ? "mat-ok" : s.type === "salle" && !pastDay() ? "di-open" : s.type !== "combat" && verb === "Commencer" ? "run" : "open"}" data-k="${s.id}"`;
function heroSess(s, verb){
  const yd = s.type === "combat" ? ygMat(s.id) : s.type === "cardio" ? ygCardio(s.id) : s.type === "salle" && ygGym(s.id) ? ygDecisions().find(z => z.sid === s.id && z.type === "salle") : null, past = pastDay();
  const [m, reste] = motDe(s.name), min = durDe(s), deb = sessStarted(s), chg = s.type === "salle" && !past && !deb ? foResume(s, {kind:s.id, date:today(), sets:{}, forme:ygGym(s.id) === "fatigue" ? "fatigue" : "normal"}) : "";
  const quoi = s.type === "salle" ? exNames(s, 2) : s.type === "combat" ? `${heureDe(s)}, ${s.dur || 60} min` : isRestOn(wday()) && s.type === "mobilite" ? "Jour de repos" : "";
  const x = [deb ? "<b>En cours</b>" : "", reste ? `<b>${esc(reste)}</b>` : "", quoi ? `<span>${esc(quoi)}</span>` : "", chg ? `<b>${esc(chg)}</b>` : ""].filter(Boolean).join(" ");
  const go = `<button class="btn block cta hs-go" ${jrAct(s, verb)}>${verb}${verb === "Commencer" && min ? `<small>${min} min</small>` : ""}</button>`, dec = decBtn(s, "ibtn hs-dec");
  return `<div class="hero-s">${heroMot(m, x, ` data-act="open" data-k="${s.id}" aria-label="${esc(`${s.name}, ouvrir la séance`)}"`)}
    ${yd ? `<button class="hs-yg" data-act="go" data-tab="jour" data-sub="yagura"><b>${esc(ygNet(yd)[1] || yd.t)}.</b> <u>Pourquoi ?</u></button>` : ""}
    ${dec ? `<div class="hs-a">${go}${dec}</div>` : go}</div>`;
}
/* La journée sur un fil : l'heure, le nom, une coche sur ce qui est fait. La prochaine est allumée */
function jrFil(L, main){
  return `<section class="jr-next"><h2 class="vh">${L.some(s => !sessDone(s) && s !== main) ? "Ensuite" : "Fait"}</h2><div class="jr-f" data-car="jour" style="--n:${L.length}">${L.map(s => { const ok = sessDone(s), enCours = !ok && sessStarted(s), yd = ok ? null : s.type === "combat" ? ygMat(s.id) : s.type === "cardio" ? ygCardio(s.id) : null;
    return `<button class="jr-row${ok ? " jr-ok" : ""}${s === main ? " ici" : ""}" data-act="open" data-k="${s.id}"${kSt(s)}><i aria-hidden="true">${ok ? I.check : ""}</i><small>${ok ? "Fait" : enCours ? "En cours" : esc(quandDe(s))}</small><b>${esc(s === main && s.type === "salle" ? motDe(s.name)[0] : s.name.replace(/ · /g, " "))}</b>${yd ? `<span class="yg-sub">${esc(ygNet(yd)[1] || yd.t)}</span>` : ""}</button>`; }).join("")}</div></section>`;
}
function aheadCard(d, close){
  const L = planOf(d), t = dayDiff(d, today()) === 1 ? "Demain" : DAYN[pd(d).getDay()];
  return `<div class="jw-c"><div class="h2row"><h2>${t}</h2>${close ? `<button class="tbtn" data-act="jw-see" data-v="${d}">Fermer</button>` : `<button class="tbtn" data-act="go" data-tab="seances">Ta semaine</button>`}</div>
    ${compOn(d) ? compRow() : L.length ? L.map(s => `<button class="sm-r" data-act="open" data-k="${s.id}" data-d="${d}" style="--k:${colOf(s)}"><i aria-hidden="true"></i><b>${esc(s.name)}</b><span>${durDe(s, d) ? durDe(s, d) + " min" : ""}</span></button>`).join("") : `<p>Repos.</p>`}</div>`;
}
/* Un jour sans séance : deux chiffres qui servent, et de quoi réviser */
function jrRepos(){
  const st = ygState(), J = etJours(st), m = etMesure(st, J), due = revQueue().length, L = [];
  if (J.length || m.n === 10) L.push(["yagura", `${m.v} sur ${m.n}`, "fraîcheur"]); if (due) L.push(["rev", `${Math.min(REV_MAX, due)} fiche${due > 1 ? "s" : ""}`, "à revoir, 5 min"]);
  return `${L.length ? `<div class="jr-2">${L.map(([k, v, t]) => `<button ${k === "rev" ? `data-act="rev-day"` : `data-act="go" data-tab="jour" data-sub="yagura"`}><b>${v}</b><small>${t}</small></button>`).join("")}</div>` : ""}${due ? `<button class="btn block cta hs-go" data-act="rev-day">Réviser</button>` : ""}`;
}
/* la dernière fiche ouverte, pour la reprendre où tu en étais */
function reprendreCard(){
  const A = derniereFiche(); if (!A) return "";
  return `<button class="card ec-last" data-act="go" data-tab="ecole" data-sub="fiche:${A.v.id}:${A.i}"><span class="ec-th">${cvImg(A.v)}</span><span><b>${esc(A.c.n)}</b><small>Reprendre, fiche ${A.i + 1} sur ${A.v.ch.length}</small></span></button>`;
}
function renderJour(){
  if (state.dayVia) { state.day = null; state.dayVia = false; } decAuto();
  const past = pastDay(), d = pd(wday()), dow = d.getDay(), list = sessOn(wday()), w = blockWeek(), W = semWeek(), m = macros(dow), title = past ? dayLabel() : "Aujourd'hui";
  setAccent("var(--nuit2)");
  const jourJ = !past && compOn(today()), main = jourJ ? null : list.find(s => s.type === "salle" && sessStarted(s) && !sessDone(s)) || list.find(s => !sessDone(s)); /* ce qui est commencé d'abord, même prévu un autre jour */
  const next = jourJ ? [] : list.filter(s => s !== main && !sessDone(s)), big = (m, x) => `<div class="hero-s">${heroMot(m, x)}${past ? "" : jrRepos()}</div>`;
  const vide = !past && !Object.values(DB.week).flat().length; /* 2.148 : il est venu pour les cours, ou il a tout enlevé */
  const tm = addDays(today(), 1), see = !past && state.jwD > today() && state.jwD <= addDays(mondayOf(today()), 6) ? state.jwD : null;
  /* 2.139 : dans l'ordre des questions du matin : ce que je fais, ce qui suit, ce qui m'attend demain. Les rappels passent après.
     Sur PC, la journée est à gauche, le reste à droite. */
  const ouvert = state.dayPick || past;
  const z = {past, jourJ, main, vide, see, tm, m, dow}; /* ce que les cartes ont besoin de savoir de la journée */
  ecris(`<header class="top jr-top"><div>${past ? `<h1${dayDiff(today(), wday()) === 1 ? "" : ` class="vh"`}>${esc(title.charAt(0).toUpperCase() + title.slice(1))}</h1>` : `<h1 class="vh">Aujourd'hui</h1>`}<button class="daybtn" data-act="day-pick" aria-expanded="${!!ouvert}"><b>${esc((d => d.charAt(0).toUpperCase() + d.slice(1))(fmtDate(wday(), {weekday:"long", day:"numeric", month:"long"})))}${I.chev}</b><small>${past || !W.plan ? `Semaine ${Math.max(1, w)} sur 12` : W.ok >= W.plan ? "Semaine complète" : `${W.ok || "Aucune"} séance${W.ok > 1 ? "s" : ""} sur ${W.plan}<span> cette semaine</span>`}</small></button>${past ? "" : ckLigne()}</div></header>
  ${ouvert ? weekDots() : ""}${see ? aheadCard(see, true) : ""}${pastBanner()}
  <div class="jo"><div class="jo-a">
  ${past ? "" : installCard() + (jh("checkin") ? "" : checkinCard())}
  <section class="sec jr-prog"><h2 class="vh">Au programme</h2>
    ${jourJ ? compHero() : state.reorder ? rangeJour()
      : vide ? `<div class="hero-s">${heroMot("Ta semaine", "Dis tes jours de tapis et de salle : Tako prépare les séances.")}<button class="btn block cta hs-go" data-act="onb-restart">Préparer ma semaine</button></div>`
      : !list.length ? big("Repos", past ? "Rien de prévu ce jour-là" : "") : main ? heroSess(main, jrVerbe(main)) : big(past ? "Tout est fait" : "C'est fait", past ? "" : list.length > 1 ? `Tes ${list.length} séances du jour` : esc(list[0].name))}
    ${state.reorder || jourJ || list.length < 2 && main ? "" : list.length ? jrFil(list, main) : ""}
  </section>
  ${blocs("jour/suite", z)}
  </div><div class="jo-b">
  ${blocs("jour", z)}
  ${(r => r ? `<div class="rappels">${r}</div>` : "")(past ? "" : compLine() + blockNote() + blocs("jour/rappels"))}
  ${past ? "" : `<p class="jr-cfg">${next.length && !state.reorder ? `<button class="tbtn" data-act="day-ord">Changer l'ordre du jour</button>` : ""}<button class="tbtn" data-act="jour-cards">Choisir ce que cette page affiche</button></p>`}
  </div></div>`);
}

/* ============================== BILAN DU MATIN, DOULEURS, CHARGE ============================== */
/* 6.2 : une fois la nuit et la forme dites, la carte s'en va et laisse voir l'image. Il reste une ligne sous la date ; un toucher
   rouvre la carte (corriger, noter une douleur), un autre la referme. */
function ckLigne(){
  const c = checkin() || {}; if (!ckDone(c) || jh("checkin")) return ""; const r = readiness(c), sl = sleepOf(c);
  return `<button class="ck-l1" data-act="ck-edit" aria-expanded="${!!state.ckEdit}" aria-label="Forme ce matin ${f1(r)} sur 5, modifier"><b${r <= 2.34 ? ` class="bas"` : ""}>Forme ${f1(r)}</b>${sl != null ? `, sommeil ${hh(sl)}` : ""}</button>`;
}
function checkinCard(){
  const c = checkin() || {}, done = ckDone(c);
  if (done && !state.ckEdit) return "";
  const som = `<div class="ck-q"><div class="ck-l"><b>Sommeil</b><small>${c.sleepSrc === "montre" ? `Cette nuit : ${hh(c.sleepReal || c.sleepH)} d'après ta montre` : c.sleepH != null ? "Cette nuit : " + hh(c.sleepH) : "Combien d'heures cette nuit ?"}</small></div><div class="ck-grid sl" role="group" aria-label="Heures de sommeil">${SLEEPS.map(h => `<button data-act="ck" data-f="sleepH" data-v="${h}" aria-pressed="${c.sleepH === h}">${h === 5 ? "≤ 5" : h === 9 ? "9 +" : String(h).replace(".5", "½")}</button>`).join("")}</div></div>`, forme = `<div class="ck-q"><div class="ck-l"><b>Forme</b><small>${c.forme ? esc(FORME[c.forme - 1]) : "Corps et tête, de 1 à 5"}</small></div><div class="ck-grid" role="group" aria-label="Forme">${[1,2,3,4,5].map(v => `<button data-act="ck" data-f="forme" data-v="${v}" aria-pressed="${c.forme === v}" aria-label="Forme : ${FORME[v-1]}">${v}</button>`).join("")}</div></div>`, edit = state.ckEdit || done;
  /* une question à la fois, sur une ligne basse : la nuit, puis la forme, puis plus rien */
  if (!edit) return `<div class="card ck-un">${sleepOf(c) == null ? som : forme}</div>`;
  return `<div class="card">${som}${forme}
    <button class="ck-pain" data-act="pain-new">Une douleur ? Note-la</button></div>`;
}
/* 2.145 : sous la séance du jour, pas avant elle. Une douleur qu'on n'a plus notée depuis une semaine demande si elle est guérie. */
function painsCard(){
  const L = activePains(); if (!L.length) return "";
  const dit = p => { const v = dayDiff(today(), Object.keys(p.lv || {}).sort().pop() || p.start), n = painDays(p), dep = n > 1 ? `Depuis ${n} jours` : "Depuis aujourd'hui"; return v >= 7 ? `${dep}. Toujours là, ou guérie ?` : v ? `${dep}, noté${v === 1 ? " hier" : ` il y a ${v} jours`}` : dep; };
  return `<section class="sec jr-mal"><div class="h2row"><h2>${L.length > 1 ? "Tes douleurs" : "Ta douleur"}</h2><button class="tbtn" data-act="pain-new">Ajouter</button></div>
    <div class="list">${L.map(p => `<button class="li noic" data-act="pain-edit" data-k="${p.id}"><span><b>${esc(painN(p))}, ${painLevel(p)}/10</b><span>${esc(dit(p))}</span></span><span class="chev">${I.chev}</span></button>`).join("")}${[...new Set(L.map(p => ZONE_ROUTINE[p.zone]).filter(Boolean))].map(k => `<button class="li noic" data-act="routine" data-k="${k}"><span><b>${esc(CATALOG.ROUTINES[k].name)}</b><span>${CATALOG.ROUTINES[k].dur} min, guidé</span></span><span class="chev">${I.play}</span></button>`).join("")}</div>
    ${L.filter(needsDoctor).map(p => `<div class="alert"><b>${esc(ZONES[p.zone].n)} :</b> ${painLevel(p) >= 7 ? "douleur forte" : "ça dure"}. Montre-la à un médecin ou à un kiné avant de forcer dessus.</div>`).join("")}</section>`;
}
/* Le matin même, la compétition prend la place de la séance du jour (Le jour) */
const compHero = () => `<div class="hero-s hero-j">${motHtml("Jour J")}<p class="hs-x">Ton plan de jeu, l'échauffement, et quoi faire entre deux combats.</p><button class="btn block cta hs-go" data-act="go" data-tab="profil" data-sub="jourj">Ouvrir</button></div>`;
/* Réorganiser sa journée, depuis Aujourd'hui : l'ordre, ou une séance posée sur demain */
function rangeJour(){
  const t = today(), jour = (d, h) => { const L = sessOn(d).filter(s => d === t || !daily(s.id)), M = L.filter(s => !decFait(s, d));
    return `<section class="rg-b" data-rgs><h2>${h}</h2><div class="rg-l" data-rgl="${d}">${L.filter(s => decFait(s, d)).map(s => `<div class="rg-r ok" style="--k:${colOf(s)}"><span class="rg-m"><i aria-hidden="true"></i><span><b>${esc(s.name)}</b></span></span><span class="okmark">${I.check}</span></div>`).join("")}${M.map((s, i) => rgRow(s.id, `data-act="dec-open" data-k="${s.id}" data-d="${d}"`, s.name, esc(subOf(s)), s.col ? colOf(s) : "", i, M.length)).join("")}<p class="rg-v">${d === t ? "Plus rien" : "Repos"}</p></div></section>`; };
  return `<div class="rg-z" data-rg="jour">${jour(t, "Aujourd'hui")}${jour(addDays(t, 1), "Demain")}</div>
    <p class="small rg-n">Glisse une séance pour changer l'ordre ou la poser sur demain. Un toucher propose les autres jours.</p><button class="btn block sec" data-act="day-ord">Terminé</button>`;
}

/* ce que font ses boutons */
agir({
  "jw-see": (b, {v}) => { state.jwD = state.jwD === v ? null : v; render(); },
  "jour-cards": () => jourCardsSheet(),
  "jour-card": (b, {v}) => { const H = new Set(P().jourHide || JH_OFF); H.has(v) ? H.delete(v) : H.add(v); P().jourHide = [...H]; persist(); b.setAttribute("aria-pressed", !H.has(v)); b.querySelector(".tgl")?.classList.toggle("on", !H.has(v)); render(); },
  "w-step": b => { const inp = $("#wIn"); inp.value = f1(Math.round(((num(inp.value) || 70) + +b.dataset.d) * 10) / 10); inp.style.setProperty("--len", lenOf(inp.value)); },
  "w-save": b => { const w = num($("#wIn").value); if (!w || w < 30 || w > 250) { toast("Poids invalide."); return; } SFX.chime(); state.suW = false; const wd = b.dataset.d && b.dataset.d <= today() ? b.dataset.d : today(); pesee(w, wd); },
  "day-pick": () => { state.dayPick = !state.dayPick; render(); },
  "day-set": (b, {v}) => { state.dayVia = false; state.jwD = null; state.day = v && v < today() ? v : null; state.dayAt = Date.now(); state.dayPick = !!state.day; state.draft = {}; state.quick = undefined; state.qd = null; state.open = null; state.edit = null; render(); if (state.day) toast(`Tu remplis ${dayLabel()}.`); },
  "hide-install": () => { DB.meta.hideInstall = true; persist(); render(); },
  ck: (b, {v}) => { const c = (DB.checkins[today()] ||= {}); const was = ckDone(c); c[b.dataset.f] = +v; if (b.dataset.f === "sleepH") { delete c.sleepSrc; delete c.sleepReal; } if (ckDone(c)) { if (b.dataset.f === "forme") state.ckEdit = false; /* en corrigeant la nuit, la forme reste à portée */ if (!was) { SFX.chime(); nRemind(); } } persist(); render(); },
  "ck-edit": () => { state.ckEdit = !state.ckEdit; render(); }
});
page("jour", renderJour, {affiche: s => aniR(aniJour(), "jour", !s && !state.reorder && !pastDay())});
/* vingt minutes plus tard, on ne reprend pas sur un jour passé ; et Le jour se relit toujours au retour */
quand("retour", ms => { if (!state.day || ms <= 20 * 6e4) return; state.day = null; state.dayPick = false; render(); }, 10);
quand("retour", () => { if (state.tab === "jour" && !$("#scrim") && !coucheOuverte()) render(); }, 90);
/* --- Les cartes de Le jour, dans l'ordre. « Choisir ce que cette page affiche » en masque (jh) ; les autres domaines posent la leur --- */
bloc("jour/suite", z => z.past || state.reorder ? "" : painsCard(), 10);
bloc("jour", z => z.past || jh("bilan") ? "" : bilanCard(), 10);
bloc("jour", z => z.past || jh("yagura") ? "" : ygCard(), 30);
bloc("jour", ({m, dow}) => jh("kcal") ? "" : `<button class="today" data-act="tab" data-tab="nutrition">
    <div class="kpis" style="margin-top:0"><div class="kpi"><span>À manger</span><b data-count="${m.k}">${n0(m.k)}<small> kcal</small></b></div><div class="kpi"><span>Protéines</span><b data-count="${m.pr}">${m.pr}<small> g</small></b></div></div>
    <p class="small">Glucides ${m.carb} g · lipides ${m.fat} g${dayEx(dow) > weekAvgEx() + 150 ? " · grosse journée, tu manges plus" : ""}</p></button>`, 40);
/* 6.0 : réviser passe tout de suite après la séance : les fiches à revoir, puis celle où tu en étais */
bloc("jour", z => { const h = z.past ? "" : blocs("jour/reviser", z); return h && `<section class="sec jr-rv"><h2>Réviser</h2>${h}</section>`; }, 50);
bloc("jour/reviser", reprendreCard, 20);
bloc("jour", () => jh("pesee") ? "" : `<section class="sec">${weighCard()}</section>`, 80);
bloc("jour", z => z.past || z.vide || z.see === z.tm ? "" : aheadCard(z.tm), 90);
/* dans Profil › Ouverture et sons */
bloc("reglages/app", () => `<div class="list pf-l" style="margin-top:14px"><button class="li noic" data-act="jour-cards"><span><b>Ce que Le jour affiche</b><span>${JOUR_CARDS.filter(([k]) => !jh(k)).map(z => z[1]).join(" · ") || "Seulement la séance du jour"}</span></span><span class="chev">${I.chev}</span></button></div>`);
/* En haut de la recherche : la séance du moment, la dernière fiche */
offre("maintenant", () => { const s = !pastDay() && !compOn(today()) && sessOn(today()).find(s => !sessDone(s)); if (!s || s.type === "salle" && sessStarted(s)) return; const v = jrVerbe(s), n = motDe(s.name)[0]; return {t:v === "C'est fait" ? `${n} : c'est fait` : `${v} ${n}`, s:s.type === "combat" ? `${heureDe(s)}, ${s.dur || 60} min` : durDe(s) ? `${durDe(s)} min` : TYPES[s.type].n, a:jrAct(s, v)}; }, 20);
offre("maintenant", () => { const A = derniereFiche(); return A && {t:A.c.n, s:`Reprendre la fiche ${A.i + 1} sur ${A.v.ch.length}, ${vAuthor(A.v) || A.v.n}`, a:`data-act="go" data-tab="ecole" data-sub="fiche:${esc(A.v.id)}:${A.i}"`}; }, 40);
tenir("onglet:jour", () => [...offres("maintenant").filter(z => z.a).slice(0, 3), {t:"Récupération", a:`data-act="go" data-tab="jour" data-sub="yagura"`}, {t:"Ta semaine", a:`data-act="go" data-tab="jour" data-sub="bilan"`}]);
