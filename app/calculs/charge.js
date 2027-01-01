/* Tako · calculs/charge.js
   La charge d'entraînement des derniers jours, le sommeil et la forme du matin. */
"use strict";
function loadStats(){
  const m = loadsByDay(), tot = d => d ? d.salle + d.combat + d.cardio : 0;
  const sum = (a, b) => { let x = 0; for (let i = a; i <= b; i++) x += tot(m[addDays(today(), -i)]); return x; };
  const acute = sum(0, 6), chronic = sum(0, 27) / 4, first = Object.keys(m).sort()[0], days = first ? dayDiff(today(), first) + 1 : 0;
  const ratio = chronic > 0 && days >= 21 ? acute / chronic : null;
  const weeks = [5,4,3,2,1,0].map(w => { const mon = addDays(mondayOf(today()), -7 * w), o = {mon, salle:0, combat:0, cardio:0}; for (let i = 0; i < 7; i++) { const d = m[addDays(mon, i)]; if (d) { o.salle += d.salle; o.combat += d.combat; o.cardio += d.cardio; } } return o; });
  let zone = "calibrage", msg = `Encore ${Math.max(1, 21 - days)} jour${21 - days > 1 ? "s" : ""} de séances notées pour comparer ta semaine à ton mois.`;
  if (ratio != null) {
    const pc = Math.round((ratio - 1) * 100);
    if (ratio > 1.5) { zone = "trop"; msg = `Charge des 7 derniers jours ${pc} % au-dessus de ta moyenne du mois : c'est dans ces hausses brutales que les blessures arrivent. Allège les 3 prochains jours : tapis en flow, salle en mode fatigué.`; }
    else if (ratio > 1.3) { zone = "haute"; msg = `Charge en hausse de ${pc} % sur ta moyenne du mois. Garde un tapis en flow cette semaine ou passe la salle en mode fatigué.`; }
    else if (ratio < .8) { zone = "basse"; msg = "Semaine plus légère que ton habitude : parfait si c'est voulu (décharge, compét, repos). Sinon, reprends progressivement."; }
    else { zone = "ok"; msg = "Charge stable par rapport à ton mois : ton corps suit. Continue."; }
  }
  return {acute, chronic, ratio, days, weeks, zone, msg};
}

/* ============================== BILAN DU MATIN ============================== */
/* Sommeil en heures (puces), puis trois notes sur 5 où 5 est toujours le mieux. Les anciens bilans notaient le sommeil sur 5. */
const SLEEPS = [5, 5.5, 6, 6.5, 7, 7.5, 8, 8.5, 9];
const sleepScore = c => c?.sleepH != null ? (c.sleepH < 5.25 ? 1 : c.sleepH < 6.25 ? 2 : c.sleepH < 7.25 ? 3 : c.sleepH < 7.75 ? 4 : 5) : c?.sleep || null;
/* Bilan du matin : sommeil (heures) + forme ressentie de 1 à 5. Avant la 2.20 : fraîcheur, énergie, stress (encore lus). */
const FORME = ["À plat", "Fatigué", "Moyen", "Bien", "Au top"];
const ckDone = c => !!c && sleepScore(c) != null && (!!c.forme || (!!c.fresh && !!c.energy && (!!c.stress || c.sleepH == null)));
const readiness = c => { if (!ckDone(c)) return null; if (c.forme) return (sleepScore(c) + 2 * c.forme) / 3; const v = [sleepScore(c), c.fresh, c.energy, c.stress].filter(Boolean); return v.reduce((a, b) => a + b, 0) / v.length; };
const ckText = c => c.forme ? `forme ${c.forme} sur 5 (${FORME[c.forme - 1].toLowerCase()})` : `fraîcheur ${c.fresh}, énergie ${c.energy}${c.stress ? `, stress ${c.stress} sur 5 où 5 = aucun` : ""}`;
const lowReady = () => { const r = readiness(checkin()); return r != null && r <= 2.34; };
