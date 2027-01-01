/* Tako · calculs/energie.js
   Calories, protéines, poids et sa tendance. */
"use strict";
const GOALS = {masse:"Prise de masse", seche:"Sèche", maintien:"Maintien", perf:"Performance"};
/* MET moyens sur toute la séance, pauses comprises (Compendium 2024 : musculation 3,5 à 6 ; un cours de tapis mêle échauffement, technique et rounds). */
function sessMet(s){ if (s.type === "salle") return 4; if (s.type === "combat") return (CATALOG.MODES[s.mode] || CATALOG.MODES.normal).met; if (s.type === "cardio") return ({"4x4":8, z2:6, rounds:9, frac:9, libre:7})[s.proto] || 7; return 2.3; }
const sessKcal = (s, kg) => Math.max(0, sessMet(s) - 1) * kg * (num(s.dur) || 60) / 60;
/* 2.147 : le poids du moment se calcule une fois, puis se passe d'une fonction à l'autre (kg). Avant, chaque séance de la semaine
   retriait toutes les pesées : avec trois ans d'historique, la page Forme mettait un tiers de seconde. */
function curW(){ return avgWin(0, 6) ?? lastW() ?? num(P().startW) ?? 75; }
function lastW(){ const W = P().weights || {}; let k = ""; for (const d in W) if (d > k && num(W[d])) k = d; return k ? num(W[k]) : null; }
function bmr(w = curW()){ const p = P(), h = num(p.height) || (p.sex === "f" ? 165 : 177), a = num(p.age) || 28; return 10*w + 6.25*h - 5*a + (p.sex === "f" ? -161 : 5); }
const dayEx = (dow, kg = curW()) => sessOn(dowOn(dow)).reduce((a, s) => a + sessKcal(s, kg), 0);
const weekAvgEx = (kg = curW()) => ORDER.reduce((a, d) => a + dayEx(d, kg), 0) / 7;
function goalDelta(){ const p = P(), r = num(p.rate) || .5; return p.goal === "masse" ? r * 1100 : p.goal === "seche" ? -r * 1100 : p.goal === "perf" ? 150 : 0; }
/* Besoin du jour : métabolisme de base × activité quotidienne + séances (moitié du jour, moitié de la moyenne de la semaine, pour lisser) + objectif. */
function kcalParts(dow, kg = curW()){
  const p = P(), base = bmr(kg) * (PAL[p.activity] || 1.35), de = dayEx(dow, kg), wa = weekAvgEx(kg);
  return {base, sport:.5 * de + .5 * wa, day:de, goal:goalDelta(), adj:num(p.kcalAdj) || 0};
}
function kcalFor(dow, kg = curW()){
  const p = P(), k = kcalParts(dow, kg);
  if (num(p.kcalManual)) return Math.round((num(p.kcalManual) + .5 * (k.day - weekAvgEx(kg))) / 50) * 50;
  /* plancher de sécurité : jamais sous le métabolisme de base + 10 % */
  return Math.round(Math.max(bmr(kg) * 1.1, k.base + k.sport + k.goal + k.adj) / 50) * 50;
}
function protFor(kg = curW()){ const p = P(); if (num(p.protManual)) return num(p.protManual); return Math.round(kg * ({masse:2, seche:2.2, maintien:1.8, perf:1.8}[p.goal] || 2) / 5) * 5; }
function macros(dow){ const kg = curW(), k = kcalFor(dow, kg), pr = protFor(kg), fat = Math.round(Math.max(kg * .8, k * .35 / 9) / 5) * 5; return {k, pr, fat, carb:Math.max(0, Math.round((k - pr*4 - fat*9) / 4 / 5) * 5)}; }

/* ============================== POIDS ============================== */
function weights(){ return Object.entries(P().weights || {}).map(([d, v]) => [d, num(v)]).filter(x => x[1]).sort((a, b) => a[0] < b[0] ? -1 : 1); }
/* Moyenne des pesées faites il y a « from » à « to » jours (trois au moins) */
function avgWin(from, to){ const W = P().weights || {}, a = addDays(today(), -to), b = addDays(today(), -from); let n = 0, t = 0; for (const d in W) if (d >= a && d <= b) { const v = num(W[d]); if (v) { t += v; n++; } } return n >= 3 ? t / n : null; }
function weightStats(){
  const p = P(), a1 = avgWin(0, 6), a0 = avgWin(7, 13), w = weights(), last = w.length ? w[w.length-1][1] : null;
  const r = num(p.rate) || .5, t = p.goal === "masse" ? r : p.goal === "seche" ? -r : 0, tol = p.goal === "masse" || p.goal === "seche" ? Math.max(.15, r * .5) : .3;
  let msg = "Pèse-toi chaque matin à jeun, après les toilettes. La tendance apparaît après deux semaines.", d = null, tone = "", adj = 0;
  if (a1 != null && a0 != null) {
    d = a1 - a0; const v = (d >= 0 ? "+" : "−") + f1(Math.abs(d)), obj = t ? `l'objectif de ${t > 0 ? "+" : "−"}${f1(Math.abs(t))} kg` : "le maintien";
    if (d < t - tol) { adj = 150; msg = `${v} kg en une semaine : en dessous de ${obj}. Ajoute environ 150 kcal par jour.`; tone = "warn"; }
    else if (d > t + tol) { adj = -150; msg = `${v} kg en une semaine : au-dessus de ${obj}. Enlève environ 150 kcal par jour.`; tone = "warn"; }
    else msg = `${v} kg en une semaine : dans ${obj}. Ne change rien.`;
  }
  return {a1, a0, last, d, msg, tone, adj};
}
/* Noter un poids, d'où qu'il vienne : la page Forme, Le jour, la recherche */
function pesee(w, d = today()){ const v = Math.round(w * 10) / 10; return geste(`Pesée notée : ${f1(v)} kg.`, () => { P().weights = {...(P().weights || {}), [d]:v}; if (!P().startW) { P().startW = v; P().startD = today(); } if (d === today()) annonce("pesee", v); }); }
