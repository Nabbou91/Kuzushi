/* Tako · calculs/bilan.js
   Le bilan de la semaine et celui du mois, en chiffres, et ce que Tako propose. */
"use strict";
function monthReport(off = 0){
  const t = new Date(), a = new Date(t.getFullYear(), t.getMonth() + off, 1), z = new Date(t.getFullYear(), t.getMonth() + off + 1, 0), A = ds(a), Z = ds(z) > today() ? today() : ds(z);
  const L = allLogs().filter(l => l.date >= A && l.date <= Z && logMin(l) > 0), of = k => L.filter(l => SL(l)?.type === k), hr = k => of(k).reduce((x, l) => x + logMin(l), 0) / 60;
  const ws = weights().filter(([d]) => d >= A && d <= Z), wa = ws.length ? ws[0][1] : null, wz = ws.length ? ws[ws.length - 1][1] : null, gain = [];
  allExercises().forEach(ex => { const B = allLogs().filter(l => l.sets?.[ex.k] && l.date <= Z), top = f => Math.max(0, ...B.filter(f).map(l => bestOf(l, ex)));
    const m = top(l => l.date >= A), b = top(l => l.date < A); if (m && b && m > b * 1.01) { const d = suDelta(ex, m - b); if (d) gain.push({n:ex.n, k:ex.k, g:ex.g, t:d, p:m / b}); } });
  gain.sort((x, y) => y.p - x.p);
  const pains = (DB.pains || []).filter(p => p.start <= Z && (!p.end || p.end >= A)).map(p => ZONES[p.zone].n.toLowerCase());
  return {label:a.toLocaleDateString("fr-FR", {month:"long", year:"numeric"}), salle:of("salle").length, tapis:of("combat").length, cardio:of("cardio").length, matH:hr("combat"), gymH:hr("salle"), carH:hr("cardio"), wa, wz, gain, pains};
}
const reportText = r => [`Bilan de ${r.label} (Tako)`, r.tapis ? `Tapis : ${r.tapis} cours, ${n0(r.matH)} h` : "", r.salle ? `Salle : ${r.salle} séance${r.salle > 1 ? "s" : ""}, ${n0(r.gymH)} h` : "", r.cardio ? `Cardio : ${r.cardio} séance${r.cardio > 1 ? "s" : ""}, ${n0(r.carH)} h` : "",
  r.wa != null ? `Poids : ${f1(r.wa)} → ${f1(r.wz)} kg` : "", r.gain.length ? `Ça a monté : ${r.gain.slice(0, 8).map(g => `${g.n} ${g.t}`).join(", ")}` : "", r.pains.length ? `Douleurs : ${r.pains.join(", ")}` : ""].filter(Boolean).join("\n");

/* ============================== LE BILAN DE LA SEMAINE ==============================
   Du dimanche 16 h au lundi 14 h, « Le jour » propose le résumé de la semaine et les réglages de la suivante. Chaque proposition s'accepte ou se
   refuse ; ce qui est accepté s'applique au programme et s'écrit dans le journal. Depuis la 2.145 : en heures et par noms, rien à remplir. */
const bilanMon = () => { const d = new Date(), dow = d.getDay(); return dow === 0 ? mondayOf(today()) : dow === 1 ? mondayOf(addDays(today(), -1)) : mondayOf(today()); };
const bilanTime = () => { const d = new Date(), dow = d.getDay(), h = d.getHours(); return (dow === 0 && h >= 16) || (dow === 1 && h < 14); };
function bilanWeek(mon = bilanMon()){
  decAuto();
  const days = Array.from({length:7}, (_, i) => addDays(mon, i)), sun = days[6], avg = a => a.length ? a.reduce((x, y) => x + y, 0) / a.length : null;
  const plan = {salle:[0, 0], combat:[0, 0], cardio:[0, 0]}, min = {salle:0, combat:0, cardio:0}, miss = {salle:[], combat:[], cardio:[]};
  days.forEach(d => { if (d > today()) return; sessOn(d).forEach(s => { const ok = sessDone(s, d); if (!plan[s.type] || !ok && d === today()) return; /* une séance de ce soir n'est pas manquée */ plan[s.type][1]++; if (ok) plan[s.type][0]++; else miss[s.type].push(`${s.name}, ${DAYN[pd(d).getDay()].toLowerCase()}`); }); });
  allLogs().forEach(l => { if (l.date >= mon && l.date <= sun) { const s = SL(l); if (min[s?.type] != null) min[s.type] += logMin(l); } });
  const wm = k => allLogs().reduce((a, l) => a + (l.date >= addDays(mon, -7 * k) && l.date <= addDays(sun, -7 * k) ? logMin(l) : 0), 0), prev = [1, 2, 3].map(wm).filter(v => v > 0);
  const rd = days.map(d => readiness(checkin(d))).filter(v => v != null), sl = days.map(d => sleepOf(checkin(d))).filter(v => v != null);
  /* Les records de la semaine, avec la série qui les a faits */
  const rec = [], seen = new Set(), wk = allLogs().filter(l => l.date >= mon && l.date <= sun && l.sets);
  wk.forEach(l => { const x = SL(l); Object.keys(l.sets).forEach(k => { if (seen.has(k)) return; seen.add(k); const ex = x?.ex?.find(e => e.k === k) || exFromCat(k); if (!ex) return;
    const top = suHist(ex, wk.filter(z => z.sets[k])).sort((a, b) => b.e - a.e)[0], before = Math.max(0, ...allLogs().filter(z => z.date < mon && z.sets?.[k]).map(z => bestOf(z, ex)));
    if (top && before && top.e > before * 1.005) rec.push({n:ex.n, v:suBest(ex, {...top.x, rir:null}), p:top.e / before}); }); });
  return {mon, sun, fin:today() >= sun, plan, min, miss, tot:min.salle + min.combat + min.cardio, usual:avg(prev), ready:avg(rd), sleep:avg(sl), N:ygNorms(), rec:rec.sort((a, b) => b.p - a.p), drop:ygPerfDrop(), ws:weightStats(), mus:musWeek(mon), pains:activePains().map(p => [ZONES[p.zone]?.n || "", `${painLevel(p)}/10`])};
}
/* Les propositions pour la semaine suivante */
function bilanProps(B = bilanWeek()){
  const P_ = [], Y = YG(), done = (Y.bilans || {})[B.mon]?.acc || {};
  const attended = B.plan.salle[1] ? B.plan.salle[0] / B.plan.salle[1] : 1;
  /* Trop de séances de salle manquées : les muscles sous la cible viennent de là, pas du programme. On ne touche à rien. */
  if (B.plan.salle[1] && attended < .67) P_.push({id:"assid", t:"Même programme, et toutes les séances", why:`${B.plan.salle[0]} séance${suPl(B.plan.salle[0])} de salle sur ${B.plan.salle[1]} prévue${suPl(B.plan.salle[1])}. Avant d'ajouter des séries, fais celles qui sont prévues.`, act:{type:"none"}});
  B.mus.filter(m => m.prio && m.done < m.lo && m.plan < m.lo && attended >= .67).slice(0, 2).forEach(m => {
    let best = null; ORDER.forEach(d => daySess(d).filter(s => s.type === "salle").forEach(s => s.ex.forEach(e => { const w = exMus(e)[m.k] || 0; if (w >= 1 && (!best || e.s < best.e.s)) best = {s, e}; })));
    if (best) P_.push({id:"mus-" + m.k, t:`Une série de plus sur ${best.e.n}`, why:`${m.n} : ${String(m.done).replace(".", ",")} séries faites, sous ta cible de ${m.lo} à ${m.hi}. Dans « ${best.s.name} ».`, act:{type:"sets", sid:best.s.id, k:best.e.k, d:1}}); });
  /* Une semaine plus légère : parce que tu l'as noté le matin, ou parce que tes séances le montrent (2.145) */
  const ls = loadStats(), bas = B.ready != null && !B.N.calib && B.ready <= B.N.ready - .5;
  if ((bas || B.drop.length >= 2 || ls.ratio > 1.4) && !decharge(addDays(B.mon, 7))) P_.push({id:"light", t:"Une semaine plus légère à la salle", why:`${bas ? `Forme moyenne ${f1(B.ready)} sur 5, sous ta normale (${f1(B.N.ready)}).` : B.drop.length >= 2 ? `En recul deux séances de suite : ${B.drop.slice(0, 3).join(", ")}.` : "Tu t'es entraîné bien plus que d'habitude ces 7 derniers jours."} Une série de moins partout, mêmes charges.`, act:{type:"light"}});
  if (B.ws.adj && (DB.meta.adjWeek !== mondayOf(today()) || done.kcal != null)) P_.push({id:"kcal", t:`${B.ws.adj > 0 ? "+" : "−"}${Math.abs(B.ws.adj)} kcal par jour`, why:B.ws.msg, act:{type:"kcal", v:B.ws.adj}});
  if (B.sleep != null && B.sleep < 7) P_.push({id:"sleep", t:"Vise 8 h de sommeil chaque nuit", why:`${hh(Math.round(B.sleep * 4) / 4)} en moyenne cette semaine. C'est ce qui récupère le plus, avant tout réglage d'entraînement.`, act:{type:"none"}});
  return P_.map(p => ({...p, st:done[p.id]}));
}
