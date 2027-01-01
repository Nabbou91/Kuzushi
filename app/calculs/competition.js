/* Tako · calculs/competition.js
   La préparation d'une compétition : dans combien de jours, quelle phase. */
"use strict";
/* ============================== COMPÉTITION ============================== */
function compPlan(){
  const p = P(); if (!p.comp) return null; const days = dayDiff(p.comp, today()); if (days < 0) return null;
  const w = curW(), lim = num(p.compClass), gi = p.compGi ? 2 : 0, target = lim ? lim - gi - .3 : null, need = target != null ? w - target : null;
  const weeks = days / 7, rate = need > 0 ? need / Math.max(weeks, .3) : 0, pct = rate / w * 100;
  const phase = days <= 7 ? "semaine" : days <= 21 ? "affutage" : days <= 56 ? "prepa" : "loin";
  return {days, weeks, w, lim, gi, target, need, rate, pct, phase};
}
/* Les quatre étapes d'une préparation : leur nom, et ce qu'on fait */
const PHASES = {
  loin:["Construction", [["Séances", "Ton programme normal : force, cardio, technique."], ["À essayer", "Une pesée en kimono, un matin, pour savoir où tu en es."]]],
  prepa:["Préparation", [["Cardio", "Des rounds à la durée de tes combats, à la place du 4×4."], ["Tapis", "Rounds durs, départ debout, mené au score."], ["Salle", "On garde la force, pas de nouvel exercice."]]],
  affutage:["Affûtage", [["Salle", "Deux séances au plus, une série de moins par exercice. La dernière lourde, 5 jours avant."], ["Tapis", "Des rounds courts et intenses."], ["En tout", "30 à 40 % de travail en moins, même intensité."]]],
  semaine:["Dernière semaine", [["Tapis", "Technique, drills, quelques rounds courts."], ["Salle", "Une seule séance légère, au moins 3 jours avant."], ["Repos", "Le sommeil d'abord. Pas de nouvel aliment, pas de régime de dernière minute."]]]
};
const COMP_LIST = ["Inscription validée et horaire de ta catégorie","Pièce d'identité et licence","Kimono propre et réglementaire, ceinture","Rashguard et short (no-gi)","Ongles des mains et des pieds coupés","Protège-dents","Gourde, banane, riz ou pain pour la journée","Élastique pour les cheveux, strap","Une tenue chaude entre les combats","Échauffement prêt : 15 min avant le premier combat"];
