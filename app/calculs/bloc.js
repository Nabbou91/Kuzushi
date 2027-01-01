/* Tako · calculs/bloc.js
   Le bloc de douze semaines, ce que la séance du jour demande (séries, charges) et où elle en est. */
"use strict";
function subOf(s){
  if (s.type === "salle") return `${s.ex.length} exercice${s.ex.length > 1 ? "s" : ""}${foDuree(s) ? " · " + foDuree(s) + " min" : ""}`;
  if (s.type === "combat") return `${discOf(s).n} · ${(CATALOG.MODES[s.mode] || CATALOG.MODES.normal).n.toLowerCase()}${s.dur ? " · " + s.dur + " min" : ""}`;
  if (s.type === "cardio") return `${(CATALOG.CARDIO[s.proto] || CATALOG.CARDIO.libre).n}${s.machine ? " · " + s.machine.toLowerCase() : ""} · ${s.dur} min`;
  return `${(s.items || []).length} étirements · ${s.dur || 10} min`;
}
/* 2.58.1 : le bloc de 12 semaines repart tout seul (semaine 1, puis la décharge en semaine 7, et ainsi de suite), même si on
   oublie de le relancer : sinon, plus aucune décharge après la semaine 12. Le mode reprise ne vaut que pour le premier bloc. */
const block0 = () => P().blockStart || mondayOf(DB.meta.created || today());
const blockN = (d = wday()) => Math.max(0, Math.floor(dayDiff(d, block0()) / 84));
const blockStart = (d = wday()) => addDays(block0(), 84 * blockN(d));
const blockWeek = (d = wday()) => Math.floor(dayDiff(d, blockStart(d)) / 7) + 1;
const reprise = () => !!P().reprise && blockN() === 0;
const inReprise = () => reprise() && blockWeek() >= 1 && blockWeek() <= 6;
const hrmax = () => num(P().hrmax) || (num(P().age) ? 220 - num(P().age) : 190);
function cur(){ const s = state.sel; return getLog(wday(), s) || {kind:s, date:wday(), sets:{}, forme:ygGym(s) === "fatigue" || (wday() === today() && !ygState().etat && lowReady()) ? "fatigue" : "normal"}; }
/* 4.8 : la semaine de décharge du bloc, la 7e sauf si Tako l'a avancée ou reculée (force.js, foDecharge) */
const dechSem = (d = wday()) => P().dech?.[blockStart(d)] ?? 7;
const decharge = (d = wday()) => blockWeek(d) === dechSem(d);
/* Mode fatigué : une série de moins, charges gardées (on baisse le volume avant l'intensité). Une récupération (yagura.js) = décharge. */
function modifiers(c){ const yg = !!c && c.date === today() ? ygGym(c.kind) : null, recup = yg === "recup", taper = yg === "taper", deload = decharge(c?.date || wday()) || recup, tired = c?.forme === "fatigue"; return {deload, recup, taper, tired, f:deload ? .9 : 1}; }
function setsToday(ex, c){ const m = modifiers(c); return m.deload || m.taper ? Math.ceil(ex.s/2) : m.tired ? Math.max(2, ex.s - 1) : (foTrou(ex, c?.date || wday()) >= 21 ? Math.max(2, ex.s - 1) : ex.s) + (c && c.date === today() && typeof ygPlus === "function" && ygPlus(c.kind) === ex.k ? 1 : 0); }
/* Exercices du jour : remplacements « juste aujourd'hui » et mode express appliqués. */
function exsToday(x, c){ let L = x.ex.map(e => c?.swap?.[e.k] ? {...c.swap[e.k], ss:e.ss, from:e.k} : e); if (c?.express) L = L.slice(0, 3).map(e => ({...e, s:Math.min(e.s, 3), rest:Math.min(e.rest, 120), ss:null})); return L; }
/* 4.8 : la charge, les reps et la raison viennent de force.js, qui lit toutes tes séries et pas seulement les dernières */
function suggest(ex, c){ return painAdjust(ex, foCharge(ex, c)); }
/* La charge proposée un jour à venir, en comptant ce qui a été fait aujourd'hui */
const suggestAt = suggest;
/* Pendant l'exercice : la série suivante, d'après celles qu'on vient de faire */
function live(ex, c, sug){
  const u = repsLabel(ex), r = sug.R?.[0] ?? sug.reps; if (doneSets(c, ex).length) return foLive(ex, c, sug);
  return noLoad(ex) ? {t:`Série 1 : vise ${r ?? rangeTxt(ex)} ${u}, avec ${rirTxt(ex)} en réserve.`} : sug.kg != null ? {t:`Série 1 : ${fk(sug.kg)} ${unitOf(ex)}, vise ${r ?? rangeTxt(ex)} ${u}, avec ${rirTxt(ex)} en réserve.`} : {t:"Fais ta première série, puis touche la réserve qu'il te restait : je règle la suivante."};
}
/* Une série en un chiffre : le max estimé (force.js), les reps sans charge, la charge d'un porté */
const scoreOf = (ex, x, d) => noLoad(ex) ? num(x.r) : ex.t === "carry" ? num(x.kg) : foSerie(ex, x, d);
const bestOf = (d, ex) => { const v = ((d.sets || {})[ex.k] || []).filter(x => x && x.done).map(x => scoreOf(ex, x, d.date)).filter(Boolean); return v.length ? Math.max(...v) : 0; };
function sessDone(s, date = wday()){ const d = getLog(date, s.id); if (!d) return false; if (s.type === "salle") { const L = exsToday(s, d); return L.length > 0 && L.every(ex => exState(ex, d).done); } return !!(d.done || d.rpe || d.minutes || d.watch); }
function sessStarted(s){ const d = getLog(wday(), s.id); return !!d && (s.type !== "salle" || Object.values(d.sets || {}).some(a => (a || []).some(x => x && x.done))); }
/* ---------- Salle : séance en cours ---------- */
/* Un exercice sauté (ou arrêté en cours) compte comme fini : la séance peut se terminer, et la progression ne retient que les séries faites. */
function exState(ex, c){ const n = setsToday(ex, c), d = doneSets(c, ex).length; if (c?.skip?.[ex.k]) return {n:Math.min(d, n), d, done:true, skip:true, plan:n}; return {n, d, done:d >= n}; }
function currentEx(c, x = cs()){ return exsToday(x, c).findIndex(ex => !exState(ex, c).done); }
