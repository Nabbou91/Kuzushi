/* Tako · interface/seance.js
   Ce qu'on montre d'une séance partout pareil : sa ligne, son heure, sa durée, le bouton pour la déplacer. */
"use strict";
/* la page de chaque sorte de séance : sorte("combat", renderCombat) ; « #id » pour une séance qui a la sienne */
const SORTES = {}, sorte = (quoi, dessine) => { SORTES[quoi] = dessine; };
function sessRow(s, extra = ""){
  const done = sessDone(s), started = !done && sessStarted(s), yd = !done && !extra ? (s.type === "combat" ? ygMat(s.id) : s.type === "cardio" ? ygCardio(s.id) : s.type === "salle" && ygGym(s.id) ? ygDecisions().find(z => z.sid === s.id && z.type === "salle") : null) : null;
  if (yd) extra = ` · <span class="yg-sub">Tako : ${esc(yd.t.split(" : ").slice(1).join(" : "))}</span>`;
  return `<button class="li" data-act="open" data-k="${s.id}"><span class="ic" style="--k:${colOf(s)}">${icOf(s)}</span><span><b>${esc(s.name)}</b><span>${esc(subOf(s))}${extra}</span></span><span class="chev">${done ? `<span class="okmark">${I.check}</span>` : started ? `<span class="small">en cours</span>` : I.chev}</span></button>`;
}
/* Saisie d'un jour passé : bandeau rappel sur tous les écrans de séance. */
const dayLabel = (d = wday()) => { const n = dayDiff(today(), d); return n === 0 ? "aujourd'hui" : n === 1 ? "hier" : fmtDate(d, {weekday:"long", day:"numeric", month:"long"}); };
function pastBanner(){
  if (!pastDay()) return "";
  return `<div class="note daynote"><span>Tu remplis <b>${esc(dayLabel())}</b>${dayDiff(today(), wday()) === 1 ? ` (${esc(fmtDate(wday(), {weekday:"long", day:"numeric"}))})` : ""}. Ce que tu notes s'enregistre à cette date.</span><button class="btn sm sec" data-act="day-set" data-v="">Revenir à aujourd'hui</button></div>`;
}
/* 2.139 : les premiers exercices, par leur nom : on sait ce qui attend sans ouvrir la séance */
function exNames(s, n = 3){
  const L = exsToday(s, getLog(wday(), s.id)).map(e => e.n), r = L.length - n; if (!L.length) return "";
  return r > 1 ? `${L.slice(0, n).join(", ")} et ${r} autres` : L.length > 1 ? `${L.slice(0, -1).join(", ")} et ${L[L.length - 1]}` : L[0];
}
/* 4.0 : derrière la date, deux semaines : la dernière et celle-ci. Un jour passé se touche pour le
   compléter, un jour à venir pour voir ce qui est prévu. */
function weekDots(){
  const t = today(), m = addDays(mondayOf(t), -7), did = new Set(allLogs().filter(l => l.date >= m && SL(l) && SL(l).type !== "mobilite" && (l.done || l.rpe || l.minutes || l.watch || Object.values(l.sets || {}).some(A => (A || []).some(x => x?.done)))).map(l => l.date));
  return `<div class="jw" role="group" aria-label="Deux semaines">${["L","M","M","J","V","S","D"].map(x => `<span aria-hidden="true">${x}</span>`).join("")}${Array.from({length:14}, (_, i) => { const d = addDays(m, i), dw = pd(d).getDay(), rest = isRestOn(d), ok = did.has(d), n = pd(d).getDate();
    return `<button class="${[ok ? "f" : "", d === t ? "n" : "", d === wday() && d !== t ? "s" : "", d > t ? "v" : "", rest && !ok ? "z" : ""].filter(Boolean).join(" ")}" data-act="${d > t ? "jw-see" : "day-set"}" data-v="${d === t ? "" : d}"${d > t ? ` aria-expanded="${state.jwD === d}"` : ""} aria-label="${esc(DAYN[dw])} ${n}${d === t ? ", aujourd'hui" : ""} : ${ok ? "fait" : rest ? "repos" : d > t ? "prévu" : "rien de noté"}">${ok ? `<i class="tamp"></i>` : ""}<b>${n}</b></button>`; }).join("")}</div>`;
}
/* 2.139 : un jour à venir se touche : ce qui est prévu ce jour-là, par le nom des séances. En bas de page, la même chose pour demain.
   Ce qui revient tous les jours (la souplesse du soir) n'apprend rien : il n'est pas répété. */
const compRow = () => `<button class="sm-r cp-r" data-act="go" data-tab="profil" data-sub="comp" style="--k:var(--or)"><i aria-hidden="true"></i><b>Compétition</b></button>`;
/* 4.0 : ce qui est fait porte une coche, partout la même */
const tamp = (cl = "") => `<i class="tamp${cl ? " " + cl : ""}" aria-hidden="true"></i><span class="vh">fait</span>`;
/* La couleur d'une séance ne se montre que si tu l'as choisie (Couleur et icône) */
const kSt = s => ` style="--k:${colOf(s)}"${s.col ? " data-kc" : ""}`;
/* ============================== LES PAGES D'UNE SÉANCE GUIDÉE ============================== */
/* Ce qui est noté ce jour-là, en une ligne, et de quoi l'enlever */
function doneLine(x, d){
  const t = [d.minutes ? `${d.minutes} min` : "", d.km ? `${String(d.km).replace(".", ",")} km` : "", d.rounds ? `${d.rounds} rounds` : "", d.rpe ? `intensité ${d.rpe}/10` : "", d.auto ? "compté tout seul" : ""].filter(Boolean).join(" · ");
  return `<div class="dn-l"><span class="okmark">${I.check}</span><p><b>${x.type === "mobilite" ? "Faite" : "Fait"}${pastDay() ? "" : " aujourd'hui"}</b>${t ? `<span>${esc(t)}</span>` : ""}</p><button class="tbtn" data-act="log-off" data-k="${x.id}">Enlever</button></div>`;
}
function logOff(id){
  const x = S(id), k = logId(wday(), id), had = DB.logs[k], D = wday(); if (!x || !had) return;
  delete DB.logs[k]; if (x.type === "combat") matSkipSet(D, id, true); persist(); render();
  toast(`${x.name} n'est plus compté${x.type === "mobilite" ? "e" : ""}.`, "Annuler", () => { DB.logs[k] = had; if (x.type === "combat") matSkipSet(D, id, false); persist(); render(); });
}
/* Revenir d'une séance ouverte depuis Progrès ramène à Progrès (ou au mouvement) */
const sessBack = () => state.sfrom ? backTo("progres", state.sfrom === "p" ? "Progrès" : "Mouvement", state.sfrom === "p" ? "" : state.sfrom) : backTo("seances", "Séances");

/* « Un autre jour » : le bouton, et la semaine qui vient avec ce qui y est déjà */
function decBtn(x, cls = "ibtn"){ const f = decFrom(x.id); return daily(x.id) || pastDay() && decFait(x, wday()) || !f && decFait(x, today()) ? "" : `<button class="${cls}" data-act="dec-open" data-k="${x.id}"${f ? ` data-d="${f}"` : ""} aria-label="${f ? "La faire un autre jour" : "Choisir un jour"}">${I.jour}</button>`; }

/* ---------- Ta semaine type : l'agenda, en mode réglage ---------- */
const rgDots = id => `<div class="rg-dj" role="group" aria-label="Ses jours">${ORDER.map(d => `<button data-act="wk-tog" data-d="${d}" data-k="${id}" aria-pressed="${dayIds(d).includes(id)}" aria-label="${DAYN[d]}">${DAYN[d].slice(0, 1)}</button>`).join("")}</div>`;

/* ce que font ses boutons */
agir({
  "log-off": (b, {k}) => logOff(k)
});
