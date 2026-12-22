/* ============================== RÉGULARITÉ ==============================
   Semaines tenues d'affilée, sur les 12 dernières semaines. (Jalons et principe du jour retirés en 2.20 : du bruit à la longue.) */
function logCounts(l){ const s = S(l.kind); if (!s) return null; if (s.type === "salle") return Object.values(l.sets || {}).some(a => (a || []).some(x => x && x.done)) ? "salle" : null; return l.done || l.rpe || l.minutes || l.watch ? s.type : null; }
const planWeek = () => ORDER.reduce((a, d) => a + daySess(d).filter(s => s.type === "salle" || s.type === "combat").length, 0);
/* Une semaine est « tenue » quand au moins 3 séances sur 4 prévues (salle et tapis) sont faites. */
function weekHeld(mon){ const end = addDays(mon, 6), plan = planWeek(); if (!plan) return null;
  const done = allLogs().filter(l => l.date >= mon && l.date <= end).map(logCounts).filter(t => t === "salle" || t === "combat").length;
  return {done, plan, ok:done / plan >= .75}; }
function weekStreak(){
  const first = allLogs().map(l => l.date).sort()[0]; if (!first) return {n:0, cur:null, marks:[]};
  const mon0 = mondayOf(today()), cur = weekHeld(mon0); let n = 0, m = addDays(mon0, -7);
  while (m >= mondayOf(first) && weekHeld(m)?.ok) { n++; m = addDays(m, -7); }
  const marks = Array.from({length:12}, (_, i) => { const w = addDays(mon0, -7 * (11 - i)); return w < mondayOf(first) ? "x" : i === 11 ? (cur?.ok ? "y" : "c") : weekHeld(w)?.ok ? "y" : "n"; });
  return {n:n + (cur?.ok ? 1 : 0), cur, marks};
}
function streakCard(){
  const S_ = weekStreak(); if (!S_.marks.length || S_.marks.every(m => m === "x")) return "";
  const c = S_.cur, left = c && !c.ok ? Math.max(0, Math.ceil(c.plan * .75) - c.done) : 0;
  return `<div class="card streak"><div class="streak-h"><div><span class="eyebrow">Semaines tenues</span><b>${S_.n}<small> d'affilée</small></b></div>
    <div class="streak-m" aria-hidden="true">${S_.marks.map(m => `<i class="m-${m}"></i>`).join("")}</div></div>
    <p class="small">${c?.ok ? "Cette semaine est déjà tenue." : c ? `Encore ${left} séance${left > 1 ? "s" : ""} pour tenir cette semaine (${c.done} sur ${c.plan} prévues).` : ""}${hintOnce("streak") ? " Une semaine tenue : 3 séances sur 4 prévues, salle et tapis." : ""}</p></div>`;
}

/* 2.59 : titres, trophées et vitrine retirés (P().troph reste dans les anciennes données, sans effet). */
