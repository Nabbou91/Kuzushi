/* Tako · calculs/semaine.js
   La semaine, calculée : ce qui est prévu, ce qui est fait, et une séance faite un autre jour que le sien. */
"use strict";
/* 4.0 : l'heure d'une séance de tapis, tirée des réglages : la première à l'heure du cours, les suivantes à la file */
function heureDe(s, L = sessOn(wday())){
  if (s.type !== "combat") return ""; let [h, m] = clsStart().split(":").map(Number), t = h * 60 + (m || 0);
  for (const x of L.filter(x => x.type === "combat")) { if (x.id === s.id) break; t += x.dur || 60; }
  return `${Math.floor(t / 60) % 24} h${t % 60 ? " " + String(t % 60).padStart(2, "0") : ""}`;
}
/* Ce qui se lit devant une séance : son heure, sinon ce qu'elle est */
const quandDe = (s, L) => heureDe(s, L) || (s.type === "mobilite" ? /soir/i.test(s.name) ? "Ce soir" : "Souple" : TYPES[s.type].n);
/* 4.8 : la durée d'une séance de salle suit ses séries du jour et ton rythme (force.js) */
const durDe = (s, d = wday()) => s.type === "salle" ? foDuree(s, {kind:s.id, date:d, sets:{}, forme:"normal"}) : s.dur;
const daily = id => dowsOf(id).length === 7;
/* 6.5.1 : la séance du moment. Un échauffement ou des étirements n'occupent pas le grand titre devant une séance de salle, de tapis ou de cardio : ils
   restent à leur place dans la journée. Ce qui est commencé d'abord ; une fois la grosse séance faite, l'échauffement oublié ne revient pas */
const petite = s => s.type === "mobilite";
function sessTete(L){ const R = L.filter(s => !sessDone(s)), der = L.findLastIndex(s => !petite(s) && sessDone(s)); return R.find(s => s.type === "salle" && sessStarted(s)) || R.find(s => !petite(s)) || R.find(s => L.indexOf(s) > der); }
const planOf = d => sessOn(d).filter(s => s && !daily(s.id));

/* ============================== SÉANCES ============================== */
/* 2.139 : la semaine se lit comme un agenda : chaque jour, ses séances par leur nom (avant, des points de couleur, puis une liste
   par type où il fallait chercher « lun, mer, ven »). Ce qui revient tous les jours est dit une fois, en bas.
   Toucher une séance d'un jour passé l'ouvre à cette date : c'est là qu'on rattrape un oubli. */
function semWeek(){
  const t = today(), m = mondayOf(t), logs = allLogs();
  let plan = 0, ok = 0;
  const days = Array.from({length:7}, (_, i) => { const d = addDays(m, i), L = planOf(d);
    /* une séance notée ce jour-là sans être prévue compte aussi */
    logs.forEach(l => { const s = l.date === d && S(l.kind); if (s && !daily(s.id) && !L.includes(s) && sessDone(s, d)) L.push(s); });
    const R = L.map(s => { const done = d <= t && sessDone(s, d); if (s.type !== "mobilite") { plan++; if (done) ok++; } return {s, done}; });
    return {d, dw:pd(d).getDay(), R}; });
  return {days, plan, ok, chaque:DB.order.map(S).filter(s => s && daily(s.id))};
}
const matPlan = d => sessOn(d).filter(s => s && s.type === "combat");
/* La durée d'un cours, comme d'habitude : le milieu des cinq dernières notées à la main, sinon celle de la séance */
function matUsual(s){ const v = allLogs().filter(l => l.kind === s.id && !l.auto && num(l.minutes)).sort((a, b) => a.date < b.date ? 1 : -1).slice(0, 5).map(l => num(l.minutes)).sort((a, b) => a - b); return v.length ? v[Math.floor(v.length / 2)] : num(s.dur) || 90; }

/* ---------- « C'est fait » ---------- */
/* Un cours du jour se prépare avant l'heure, et se coche après. */
const matSoon = s => !pastDay() && matPlan(today()).some(z => z.id === s.id) && new Date().toTimeString().slice(0, 5) < clsStart();
function matFin(x, d){
  const a = wday().slice(0, 7) + "-01", n = matLogs(a, wday()).length, h = Math.round(matMin(a, wday()) / 60);
  return [[d.minutes, "min"], n > 1 ? [n, "cours ce mois-ci"] : [null], h > 1 && n > 1 ? [h, "h de tapis"] : [null]];
}
const decJour = d => { const n = dayDiff(d, today()); return !n ? "aujourd'hui" : n === 1 ? "demain" : n === -1 ? "hier" : n > 1 && n < 7 ? DAYN[pd(d).getDay()].toLowerCase() : fmtDate(d, {weekday:"long", day:"numeric", month:"long"}); };
const decJours = id => dowsOf(id).map(d => DAYN[d].toLowerCase()).join(", ");
/* Faite, même en partie : une séance de salle arrêtée en route n'est pas « pas faite » */
const decFait = (s, d) => { const l = getLog(d, s.id); return !!l && (s.type === "salle" ? Object.values(l.sets || {}).some(A => (A || []).some(x => x?.done)) : sessDone(s, d)); };
/* Rien à remplir : une séance de salle ou de cardio pas faite le jour prévu, mais faite un autre jour de la même semaine, c'est la même séance,
   décalée. Ce que Tako a rapproché (au) se défait tout seul si la séance est effacée. */
function decAuto(){
  const t = today(), lun = mondayOf(addDays(t, -7)); let n = false;
  Object.entries(DB.dec || {}).forEach(([d, z]) => Object.entries(z.au || {}).forEach(([id, from]) => { if (S(id) && !decFait(S(id), d)) { decMove(id, d, from); n = true; } }));
  const L = sessions().filter(s => (s.type === "salle" || s.type === "cardio") && dowsOf(s.id).length < 7);
  if (L.length) for (let d = lun; d <= t; d = addDays(d, 1)) L.forEach(s => {
    if (idsOn(d).includes(s.id) || !decFait(s, d)) return;
    const W = Array.from({length:7}, (_, i) => addDays(mondayOf(d), i)).filter(x => x !== d && idsOn(x).includes(s.id)), libre = x => !decFait(s, x);
    /* d'abord un jour passé où elle a manqué, le plus proche ; sinon la suivante, si elle n'est prévue qu'une fois dans la semaine */
    const from = W.filter(x => x < d && libre(x)).pop() || (W.length === 1 && W[0] > d && libre(W[0]) ? W[0] : null); if (!from) return;
    decMove(s.id, from, d); const z = DB.dec[d] ||= {}; (z.au ||= {})[s.id] = from; n = true; });
  if (n) persist(); return n;
}
/* D'où part une séance qu'on veut décaler : le jour où on l'a ouverte dans la semaine, sinon aujourd'hui, sinon le prochain jour où elle est prévue */
function decFrom(id){
  const f = state.forD || state.day; if (f && idsOn(f).includes(id)) return f;
  for (let i = 0; i < 7; i++) { const d = addDays(today(), i); if (idsOn(d).includes(id) && !decFait(S(id), d)) return d; } return null;
}
function matSkipSet(d, id, on){
  const M = P().matSkip ||= {}; let z = M[d]; if (z === true) z = Object.fromEntries(matPlan(d).map(s => [s.id, 1])); z = {...(z || {})};
  if (on) z[id] = 1; else delete z[id]; if (Object.keys(z).length) M[d] = z; else delete M[d];
  Object.keys(M).forEach(k => { if (k < addDays(today(), -60)) delete M[k]; });
}
