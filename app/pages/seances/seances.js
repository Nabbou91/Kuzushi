/* Tako · pages/seances/seances.js
   Séances : la semaine, jour par jour, et déplacer une séance. */
"use strict";
function semHtml(){
  const W = semWeek(), t = today(), pl = n => n > 1 ? "s" : "";
  /* 2.146 : ce qui n'est pas fait se glisse vers un autre jour (appui maintenu, glisser.js) : ça ne change que cette semaine.
     4.0 : l'heure des cours à droite, une coche sur ce qui est fait */
  const row = (s, d, done, fixe, L, court, tete) => { const enCours = d === t && !done && sessStarted(s), h = L && d >= t && heureDe(s, L);
    return `<button class="sm-r${done ? " ok" : ""}${tete ? " tete" : ""}${petite(s) ? " pt" : ""}"${fixe || done || enCours ? "" : ` data-rgi="${s.id}"`} data-act="open" data-k="${s.id}" data-d="${d}"${court && motDe(s.name)[1] ? ` aria-label="${esc(s.name)}, fait"` : ""}${kSt(s)}><i aria-hidden="true"></i><b>${esc(court ? motDe(s.name)[0] : s.name)}</b>${done ? tamp() : enCours ? `<span>en cours</span>` : d < t && s.type === "combat" && matOff(d, s.id) ? `<span>pas venu</span>` : `<span>${h || (durDe(s, d) ? durDe(s, d) + " min" : "")}</span>`}</button>`; };
  /* un jour est fini quand ses vraies séances le sont : un étirement oublié ne le laisse pas ouvert */
  const fini = R => (g => (g.length ? g : R).every(x => x.done))(R.filter(x => !petite(x.s)));
  return `<section class="sec sm-s"><div class="sm-n"><p>${W.plan ? (W.ok ? `${W.ok} séance${pl(W.ok)}<span> faite${pl(W.ok)}</span> sur ${W.plan}` : `${W.plan} séance${pl(W.plan)} prévue${pl(W.plan)}<span> cette semaine</span>`) : "Rien de prévu<span> cette semaine</span>"}${debute() ? "" : `<small>semaine ${Math.max(1, blockWeek())}<span> sur 12</span></small>`}</p><button class="tbtn" data-act="go" data-tab="seances" data-sub="semaine">Semaine type</button></div>
    <h2 class="vh">Jour par jour</h2><div class="rg-z" data-rg="cette" data-rg-long><div class="smw">${W.days.map(({d, dw, R}) => `<div class="sm-d${d === t ? " now" : d < t ? " av" : ""}${d < t && R.length && fini(R) ? " fini" : ""}${R.length || compOn(d) ? "" : " rep"}" data-rgs><h3><b>${d === t ? "auj." : DAYN[dw].slice(0, 3)}</b><span>${pd(d).getDate()}</span></h3>${compOn(d) ? compRow() : ""}<div data-rgl="${d}">${(T => R.map(x => row(x.s, d, x.done, false, R.map(y => y.s), d < t && R.length > 1 && fini(R), x === T)).join(""))(R.find(x => !petite(x.s) && x.done && d < t) || R.find(x => !petite(x.s)) || R[0])}${compOn(d) ? "" : `<p class="rg-v">Repos</p>`}</div></div>`).join("")}</div></div>
    ${W.plan > W.ok && hintOnce("rgs") ? `<p class="small rg-n">${PC() ? "Glisse une séance" : "Garde le doigt sur une séance pour la glisser"} vers un autre jour, cette semaine seulement.</p>` : ""}
    ${W.chaque.length ? `<div class="sm-t"><h3>Chaque jour</h3>${W.chaque.map(s => row(s, t, sessDone(s, t), true)).join("")}</div>` : ""}</section>`;
}
function renderSeances(){
  if (sessRename()) persist();
  /* un jour ouvert depuis la semaine se referme en revenant : on ne reste pas à « hier » sans le vouloir */
  if (state.dayVia) { state.day = null; state.dayVia = false; } decAuto();
  const days = id => daily(id) ? "chaque jour" : dowsOf(id).map(d => DAYN[d].slice(0, 3).toLowerCase()).join(", ");
  const all = DB.order.map(S).filter(Boolean), loose = all.filter(x => !dowsOf(x.id).length), pl = n => n > 1 ? "s" : "";
  const rl = Object.entries(CATALOG.ROUTINES).filter(([rk, R]) => !(rk === "hanche" && S(HX_ID)) && !sessions("mobilite").some(x => (x.items || []).join() === R.items.join()));
  ecris(`<header class="top"><div><h1 class="mot">Séances</h1></div><div style="display:flex;gap:8px"><button class="ibtn" data-act="new-sess" aria-label="Nouvelle séance">${I.add}</button></div></header>
  ${pastBanner()}
  ${all.length ? semHtml() : `<div class="card empty-st"><b>Aucune séance</b><p>Touche + pour créer la première.</p></div>`}
  ${blocs("seances")}
  <div class="sm-b">
  ${progCard()}
  <button class="sm-l" data-act="rnd-open"><span><b>Chrono de rounds</b><small>${esc(rndTxt(rndSet()))}</small></span>${I.chev}</button>
  ${all.length ? `<details class="cmore sm-all" data-k="sess"${state.cmore?.sess ? " open" : ""}><summary><b>Toutes tes séances</b><small>${all.length} séance${pl(all.length)}${loose.length ? `, dont ${loose.length} hors de ta semaine` : ""}</small></summary>
    ${Object.entries(TYPES).map(([k, T]) => { const L = sessions(k); return L.length ? `<section class="sec"><h2>${T.n}</h2><div class="list">${L.map(x => swipe(sessRow(x, dowsOf(x.id).length ? " · " + days(x.id) : " · hors semaine"), "sess", x.id)).join("")}</div></section>` : ""; }).join("")}
    <p class="small">Glisse une séance vers la gauche pour la supprimer.</p></details>` : ""}
  ${rl.length && !debute() ? `<details class="rt-more"><summary><b>Ajouter une routine toute prête</b><small>${rl.length} routines de mobilité et de prévention</small></summary><div class="list rt-list">${rl.map(([rk, R]) => `<button class="li" data-act="routine-add" data-k="${rk}"><span class="ic" style="--k:var(--souple)">${I.add}</span><span><b>${esc(R.name)}</b><span>${R.dur} min · ${R.items.length} étirements</span></span></button>`).join("")}</div></details>` : ""}
  ${debute() && !(P().myEx || []).length && !(P().mySt || []).length ? "" : `<button class="sm-l" data-act="go-perso"><span><b>Mes exercices</b><small>Ceux que tu as créés toi-même</small></span>${I.chev}</button>`}
  </div>`);
}
function decTo(id, from, to, ids){
  const s = S(id); if (!s) return;
  geste(to ? `${s.name} : ${decJour(to)}, cette fois seulement.` : `${s.name} : pas cette fois.`, () => { decMove(id, from || null, to || null, ids); if (from && state.day === from) { state.day = null; state.dayVia = false; } state.forD = to && to > today() ? to : null; });
}
/* L'ordre d'une journée : pour ce jour-là, et d'un toucher pour tous les mêmes jours de la semaine */
function decOrdre(id, d, ids){
  const L = rgPut(idsOn(d), id, ids), dow = pd(d).getDay(); decSet(d, L); persist(); render();
  toast(`Ordre changé pour ${decJour(d)}.`, `Tous les ${DAYN[dow].toLowerCase()}s`, () => { const W = dayIds(dow); DB.week[dow] = [...L.filter(x => W.includes(x)), ...W.filter(x => !L.includes(x))]; decSet(d, L); persist(); render(); toast(`Ce sera l'ordre de tous les ${DAYN[dow].toLowerCase()}s.`); });
}
const decDrop = (id, from, to, i, ids) => from === to ? from < today() ? render() : decOrdre(id, from, ids) : decTo(id, from, to, ids);
RGZ.jour = {ok:(id, to) => !idsOn(to).includes(id), drop:decDrop};
RGZ.cette = {ok:(id, to) => to >= today() && !compOn(to) && !idsOn(to).includes(id), drop:decDrop};
function decSheet(id, from){
  const s = S(id), t = today(); if (!s) return;
  const row = d => { const on = idsOn(d).includes(id) || compOn(d), ici = d === from, L = sessOn(d).filter(z => z.id !== id && !daily(z.id));
    return `<button class="li noic dc-r" ${on ? `disabled${ici ? ' aria-current="true"' : ""}` : `data-act="dec-to" data-k="${id}" data-from="${from || ""}" data-d="${d}"`}><span><b>${decCap(decJour(d))}</b><span>${esc(compOn(d) ? "Compétition" : on && !ici ? "Déjà prévue ce jour-là" : L.map(z => z.name).join(", ") || "Repos")}</span></span>${ici ? `<span class="chev"><span class="okmark">${I.check}</span></span>` : ""}</button>`; };
  openSheet(`<h2>${esc(s.name)}, quand ?</h2><div class="list" style="margin-top:12px">${Array.from({length:7}, (_, i) => row(addDays(t, i))).join("")}</div>
    ${from ? `<button class="btn block sec" style="margin-top:10px" data-act="dec-to" data-k="${id}" data-from="${from}" data-d="">Pas cette fois</button>` : ""}
    <p class="small" style="margin-top:12px">Ça ne change que cette fois. <button class="linkbtn" data-act="go" data-tab="seances" data-sub="semaine">Changer toutes les semaines</button></p>`);
}
/* Une séance qu'on vient de créer : le message mène tout droit à ses jours */
const joursToast = (m, id) => dowsOf(id).length ? toast(m) : toast(m, "Choisir ses jours", () => typeSheet(id), 8000);
/* La séance de salle prévue hier et pas faite : une ligne sous la journée, et un bouton pour la caser. Rien à répondre, elle s'efface demain. */
function decHier(){
  const t = today(), h = addDays(t, -1); if (!allLogs().some(l => l.date >= addDays(t, -28) && SL(l)?.type === "salle")) return null;
  const s = sessOn(h).find(s => s.type === "salle" && !decFait(s, h) && !getLog(t, s.id) && !idsOn(t).includes(s.id)); if (!s) return null;
  const ici = !sessOn(t).some(z => z.type === "salle");
  return {s, b:`<div class="mt-b"><button class="btn sm sec" data-act="${ici ? "dec-to" : "dec-open"}" data-k="${s.id}" data-from="${h}" data-d="${ici ? t : h}">${ici ? "La faire aujourd'hui" : "La faire un autre jour"}</button></div>`};
}

/* ============================== SUPPRIMER : sans demander, avec « Annuler » (geste) ============================== */
function delItem(type, id){
  closeSheet(); sheetState.cb = sheetState.mob = null;
  if (type === "sess") { const s = S(id); if (s) geste(`« ${s.name} » supprimée.`, () => { removeSession(id); if (state.sub === id) { state.sub = null; state.mode = null; state.tab = "seances"; } }); }
  else if (type === "tech") { const t = DB.techs.find(t => t.id === id); if (t) geste(`« ${t.n} » supprimée.`, () => { DB.techs = DB.techs.filter(x => x !== t); }); }
  else if (type === "course") courseRemove(id);
  else if (type === "fiche") { const j = id.lastIndexOf(":"); ficheRemove(id.slice(0, j), +id.slice(j + 1)); }
  else if (type === "pain") { geste("Douleur supprimée.", () => { DB.pains = DB.pains.filter(p => p.id !== id); state.draft = {}; }); }
}

/* ============================== ACTIONS ============================== */
function openSession(id){ const x = S(id); if (!x) return; if (x.type === "salle") { state.sel = id; state.open = null; state.edit = null; state.quick = undefined; state.qd = null; } navKeep(); state.tab = "seances"; state.sub = id; state.mode = null; closeSheet(); render(); toTop(); enterFx(false); if (x.type === "salle") keepAwake(); }

/* ce que font ses boutons */
agir({
  open: (b, {k}) => { const d = b.dataset.d; state.forD = d > today() ? d : null; if (d) { const n = d < today() ? d : null; if (n !== (state.day || null)) { state.day = n; state.dayAt = Date.now(); state.draft = {}; } state.dayVia = !!n; state.dayPick = false; } openSession(k); },
  "new-sess": (b, {v}) => {
      if (!v) return newSessSheet();
      closeSheet();
      if (v === "salle") { const s = addSession({id:uid("salle"), type:"salle", name:"Nouvelle séance", dur:60, ex:[]}); openSession(s.id); state.mode = "edit"; render(); }
      else if (v === "combat") combatSheet(null);
      else if (v === "cardio") { const s = addSession({id:uid("cardio"), type:"cardio", name:"Cardio", proto:"4x4", machine:"Vélo", dur:38}); openSession(s.id); }
      else { const s = addSession({id:uid("mob"), type:"mobilite", name:"Ma routine", items:[], dur:0}); openSession(s.id); mobSheet(s); } },
  "wk-tog": (b, {k}) => { const d = b.dataset.d, arr = DB.week[d] = dayIds(+d), i = arr.indexOf(k); if (i >= 0) arr.splice(i, 1); else dayInsert(arr, k); persist(); hap("tap"); render(); b.setAttribute("aria-pressed", String(i < 0)); },
  "day-ord": () => { state.reorder = !state.reorder; render(); },
  del: (b, {k, v}) => delItem(v, k)
});
page("seances", renderSeances, {affiche: s => aniG("seances", !s)});
/* une séance : sa page dépend de sa sorte, et chaque sorte se branche (sorte, interface/seance.js) */
page("seances/", id => { const x = S(id); return (SORTES["#" + id] || SORTES[x.type])(x); },
  {nom: id => S(id)?.name, affiche: id => state.mode === "direct" ? aniR(aniPg("chrono"), "chrono", diRest()) : S(id) ? aniR(aniPg(aniGenre(S(id))), "seance", !state.mode && !pastDay()) : aniG("seances", false)});
/* une séance supprimée ou un vieux lien : la page de l'onglet, entière */
quand("route", () => { if (state.tab === "seances" && state.sub && !S(state.sub) && !PAGES.has("seances/" + state.sub)) state.sub = null; }, 20);
/* Dans la recherche : « demain jambes », « grappling vendredi », « pas de jambes » : cette fois seulement */
const SQ_JOUR = {"apres demain":2, "aujourd'hui":0, aujourdhui:0, "ce soir":0, demain:1}, SQ_VIDE = /\b(le|la|les|l'|mettre|mets?|deplacer?|decaler?|bouger?|passer?|faire|fais|seance|a|au|pour|de|du|en|je|veux|plutot)\b/g;
const SQ_TYPE = {combat:/^(tapis|cours|grappling|jjb|lutte|combat)$/, salle:/^(salle|muscu|musculation)$/, cardio:/^(cardio|course)$/};
offre("faire", ({brut}) => {
  let t = " " + brut + " ", to = null, non = /^(pas de|pas d'|sans|sauter?|saute|annuler?)\s/.test(brut); const jour = Object.keys(SQ_JOUR).find(j => t.includes(" " + j + " ")), dow = [0, 1, 2, 3, 4, 5, 6].find(d => t.includes(` ${DAYN[d].toLowerCase()} `));
  if (jour != null) { to = addDays(today(), SQ_JOUR[jour]); t = t.replace(" " + jour + " ", " "); } else if (dow != null) { to = addDays(today(), (dow - pd(today()).getDay() + 7) % 7); t = t.replace(` ${DAYN[dow].toLowerCase()} `, " "); }
  if (!to && !non) return; const W = norm(t.replace(/^ (pas de|pas d'|sans|sauter?|saute|annuler?)\s/, " ").replace(SQ_VIDE, " ")).split(" ").filter(Boolean); if (!W.length) return;
  const tot = id => { for (let i = 0; i < 7; i++) { const d = addDays(today(), i); if (idsOn(d).includes(id) && !decFait(S(id), d)) return d; } return null; };
  const T = Object.values(DB.sessions).filter(s => !daily(s.id)), nom = T.filter(s => W.every(w => (" " + norm(s.name)).includes(" " + w))); /* le nom d'abord ; « tapis », « muscu », seulement si aucune ne s'appelle ainsi */
  const L = (nom.length ? nom : T.filter(s => W.length === 1 && SQ_TYPE[s.type]?.test(W[0]))).map(s => ({s, d:tot(s.id)})).filter(z => non && !to ? z.d : z.d !== to && !idsOn(to).includes(z.s.id)).sort((a, b) => (a.d || "9") < (b.d || "9") ? -1 : 1), z = L[0]; if (!z) return;
  return non && !to ? {t:`${z.s.name} : pas ${decJour(z.d)}`, s:"Cette fois seulement", fort:1, fait:() => decTo(z.s.id, z.d, null)}
    : {t:`${z.s.name} : ${decJour(to)}`, s:z.d ? `Au lieu ${/^[aeiouh]/.test(decJour(z.d)) ? "d'" : "de "}${decJour(z.d)}, cette fois seulement` : "En plus, cette fois seulement", fort:1, fait:() => decTo(z.s.id, z.d, to)};
}, 50);
offre("exemple", () => { const s = sessOn(today()).find(s => !daily(s.id) && !decFait(s, today())) || Object.values(DB.sessions).find(s => !daily(s.id) && decFrom(s.id)); return s && `demain ${motDe(s.name)[0].toLowerCase()}`; }, 40);
tenir("onglet:seances", () => [{t:"Ta semaine type", a:`data-act="go" data-tab="seances" data-sub="semaine"`}, {t:"Progrès", a:`data-act="go" data-tab="progres"`}, {t:"Chrono de rounds", a:`data-act="rnd-open"`}, {t:"Nouvelle séance", a:`data-act="new-sess"`}]);
