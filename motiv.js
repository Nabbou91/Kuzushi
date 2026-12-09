/* ============================== MOTIVATION ==============================
   Semaines tenues d'affilée, jalons (séances, cours de tapis, semaines), et un principe par jour. Rien de bruyant :
   les jalons s'annoncent une fois, puis restent dans Progrès. */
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
const MILES = [
  ...[10, 25, 50, 100, 150, 200, 300, 500].map(v => ({id:"s" + v, k:"seances", v, t:`${v} séances`})),
  ...[10, 25, 50, 100, 200].map(v => ({id:"t" + v, k:"tapis", v, t:`${v} cours de tapis`})),
  ...[4, 8, 12, 26, 52].map(v => ({id:"w" + v, k:"semaines", v, t:`${v} semaines tenues d'affilée`}))
];
function mileVals(){ const c = allLogs().map(logCounts).filter(Boolean); return {seances:c.length, tapis:c.filter(t => t === "combat").length, semaines:weekStreak().n}; }
function milesCheck(){
  const V = mileVals(), got = (DB.meta.miles ||= {}), fresh = MILES.filter(m => !got[m.id] && V[m.k] >= m.v);
  if (!fresh.length) return; const first = !Object.keys(got).length; fresh.forEach(m => got[m.id] = today()); persist();
  /* au premier lancement, on enregistre sans annoncer ce qui était déjà acquis */
  if (!first || fresh.length === 1) setTimeout(() => toast(`Jalon : ${fresh[fresh.length - 1].t}.`, "Voir", () => go("progres", null)), 1400);
}
function streakCard(){
  const S_ = weekStreak(); if (!S_.marks.length || S_.marks.every(m => m === "x")) return "";
  const c = S_.cur, left = c && !c.ok ? Math.max(0, Math.ceil(c.plan * .75) - c.done) : 0;
  return `<div class="card streak"><div class="streak-h"><div><span class="eyebrow">Semaines tenues</span><b>${S_.n}<small> d'affilée</small></b></div>
    <div class="streak-m" aria-hidden="true">${S_.marks.map(m => `<i class="m-${m}"></i>`).join("")}</div></div>
    <p class="small">${c?.ok ? "Cette semaine est déjà tenue." : c ? `Encore ${left} séance${left > 1 ? "s" : ""} pour tenir cette semaine (${c.done} sur ${c.plan} prévues).` : ""} Une semaine tenue : 3 séances sur 4 prévues, salle et tapis.</p></div>`;
}
function milesSection(){
  const V = mileVals(), got = DB.meta.miles || {}, kinds = [["seances", "Séances"], ["tapis", "Tapis"], ["semaines", "Régularité"]];
  return `<section class="sec"><h2>Jalons</h2><div class="card miles">${kinds.map(([k, n]) => { const L = MILES.filter(m => m.k === k), done = L.filter(m => got[m.id] || V[k] >= m.v), next = L.find(m => !(got[m.id] || V[k] >= m.v)), prev = done.length ? done[done.length - 1].v : 0;
    return `<div class="mile"><div class="mile-h"><span>${n}</span><b>${V[k]}</b></div>
      <div class="mile-seals">${L.map(m => `<span class="seal${got[m.id] || V[k] >= m.v ? " on" : ""}" title="${esc(m.t)}">${m.v}</span>`).join("")}</div>
      ${next ? `<div class="mile-bar"><i style="width:${Math.round((V[k] - prev) / (next.v - prev) * 100)}%"></i></div><small>Prochain : ${esc(next.t)}</small>` : `<small>Tous les jalons sont atteints.</small>`}</div>`; }).join("")}</div></section>`;
}
/* Un principe par jour, toujours le même pour une date donnée. */
const PRINCIPES = [
  ["Seiryoku zen'yō", "Le meilleur usage de l'énergie. Ce qui marche avec moins de force est ce qui marchera encore fatigué."],
  ["Jita kyōei", "Progresser ensemble. Un partenaire qui progresse te fait progresser."],
  ["Kuzushi", "Déséquilibrer avant d'attaquer. Une technique sans déséquilibre demande deux fois plus de force."],
  ["Position avant soumission", "Contrôle d'abord. La soumission vient d'une position qui tient."],
  ["Lent, c'est propre", "Une technique répétée lentement et juste se fera vite et juste le jour venu."],
  ["Le corps apprend en dormant", "La technique du jour se fixe pendant la nuit. Le sommeil fait partie de l'entraînement."],
  ["Tape tôt", "Taper ne coûte rien. Une blessure coûte des semaines."],
  ["La régularité gagne", "Trois séances par semaine pendant un an valent mieux que six pendant un mois."],
  ["Garde des reps en réserve", "La force se construit loin de l'échec. L'échec se garde pour les jours où il compte."],
  ["Le fondamental d'abord", "Les meilleurs font les mêmes choses que les débutants, mieux et plus tôt."],
  ["Respire", "Une expiration longue sous la pression calme le cœur et la tête."],
  ["Coudes collés", "Ce qui est loin du corps se fait prendre. Ce qui est près protège."],
  ["Les hanches font le travail", "Les bras guident, les hanches bougent. Un escape commence au bassin."],
  ["Un seul détail par cours", "Retiens une chose précise par séance. Douze détails par trimestre changent un jeu."],
  ["Perds pour apprendre", "Commence les rounds dans tes mauvaises positions. C'est là que tu progresses le plus."],
  ["Le cadre avant l'escape", "On ne sort pas d'une position écrasé : on crée l'espace, puis on bouge."],
  ["La force sert la technique", "La salle donne de la marge. Le tapis décide comment s'en servir."],
  ["Mange pour t'entraîner", "Une séance dure se prépare au repas d'avant et se récupère au repas d'après."],
  ["Récupérer, c'est gagner", "La progression se fait entre les séances, pas pendant."],
  ["Note ce que tu apprends", "Une technique écrite le soir est une technique qui revient la semaine suivante."],
  ["Reste curieux", "Demande pourquoi une technique marche. Le principe vaut plus que le mouvement."],
  ["Une grip à la fois", "Gagne la bataille des prises avant de lancer quoi que ce soit."],
  ["Patience", "Les ceintures se comptent en années. Chaque semaine tenue en est une brique."],
  ["Shoshin", "L'esprit du débutant. Arrive à chaque cours comme si tu ne savais rien."]
];
function principe(d = today()){ const n = Math.floor(pd(d).getTime() / 864e5); return PRINCIPES[((n % PRINCIPES.length) + PRINCIPES.length) % PRINCIPES.length]; }
function principeCard(){ const [t, x] = principe(); return `<figure class="principe"><figcaption>Principe du jour</figcaption><blockquote><b>${esc(t)}.</b> ${esc(x)}</blockquote></figure>`; }
