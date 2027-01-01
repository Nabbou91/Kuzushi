/* Tako · calculs/programme.js
   Un programme mieux réparti, et le nom qu'une séance mérite d'après ses exercices. */
"use strict";
/* ---------- Programme rééquilibré (2.45) ----------
   Trois séances de salle dont les séries par muscle sortent des cibles (ou de plus de 6 exercices) : Yagura propose le
   programme à trois séances du catalogue, posé sur les mêmes jours. La séance la plus tôt dans la semaine devient « Volume »,
   la suivante « Lutteur » (haut du corps, léger), la dernière « Force » (la plus lourde, avant le repos). Charges et
   historique suivent l'exercice ; l'ancien programme est gardé pour revenir en arrière. */
/* 2.107 : un nom de séance qui dit ce qu'on y fait. « Puissance », « Lutteur », « Volume » ou « Force » (les noms des
   premiers programmes) décrivaient le rôle de la séance dans la semaine, pas son contenu. Le nom dit maintenant la zone
   travaillée (jambes, haut du corps, tout le corps, d'après les séries par muscle) puis le rôle : « Jambes · force ». */
const SROLE = {"Puissance":"puissance", "Lutteur":"léger", "Volume":"volume", "Force":"force", "Full body":"", "Athlète":"athlète"};
/* « Lutteur » : dans le programme rééquilibré, le haut du corps léger ; dans le tout premier programme, une séance de force pour la lutte */
function sAutoName(ex, role, light){
  const m = {}; (ex || []).forEach(e => Object.entries(exMus(e)).forEach(([k, w]) => m[k] = (m[k] || 0) + w * (num(e.s) || 3)));
  const lo = ["cuisses", "ischios", "fessiers", "adduct"].reduce((a, k) => a + (m[k] || 0), 0), up = ["dos", "epaules", "biceps", "triceps", "pecs"].reduce((a, k) => a + (m[k] || 0), 0);
  const r = lo + up ? lo / (lo + up) : .5, zone = r >= .62 ? "Jambes" : r <= .38 ? "Haut du corps" : "Tout le corps", q = role === "Lutteur" && P().prog245 !== "on" && !light ? "lutte" : SROLE[role] ?? String(role || "").toLowerCase();
  return q ? `${zone} · ${q}` : zone;
}
function sessRename(){
  let n = 0; const L = sessions("salle");
  L.forEach(s => { if (s.role || s.nameSet || !(s.name in SROLE) || !Array.isArray(s.ex)) return; s.role = s.name; s.name = sAutoName(s.ex, s.role); n++; });
  /* deux séances au même nom : on les distingue par leur jour */
  const seen = {}; L.forEach(s => { if (!s.role || s.nameSet) return; const k = s.name; if (seen[k]) { const d = dowsOf(s.id)[0]; s.name = k + (d != null ? " · " + DAYN[d].toLowerCase() : " B"); } seen[k] = 1; });
  return n;
}
function progDay(s){ const d = dowsOf(s.id); return d.length ? Math.min(...d.map(x => ORDER.indexOf(x))) : 9; }
function progPlan(){
  const p = P(), L = sessions("salle").slice().sort((a, b) => progDay(a) - progDay(b) || DB.order.indexOf(a.id) - DB.order.indexOf(b.id));
  if (L.length !== 3) return null;
  const N = genSalle(3, p.equip || "complete", p.level || "inter", tokens(p.dislikes));
  return L.map((s, i) => { const old = Object.fromEntries(s.ex.map(e => [e.k, e]));
    return {s, role:N[i].name, name:sAutoName(N[i].ex, N[i].name, true), ex:N[i].ex.map(e => old[e.k] ? {...old[e.k], s:e.s, r:[...e.r], rir:[...e.rir], ss:null} : e)}; });
}
/* Séries par muscle avec un plan donné, sans rien enregistrer */
function progMus(plan){ const keep = plan.map(x => [x.s.ex, x.s.name]); plan.forEach(x => { x.s.ex = x.ex; }); try { return musWeek(); } finally { plan.forEach((x, i) => { x.s.ex = keep[i][0]; }); } }
/* Version du programme proposé : quand elle change, qui avait appliqué l'ancienne se voit proposer la nouvelle. */
const PROG_V = 3;
function progOffer(){
  const p = P(); if (p.prog245 === "no" || (p.prog245 && p.progV === PROG_V) || (p.equip && p.equip !== "complete")) return null;
  const L = sessions("salle"); if (L.length !== 3) return null;
  const off = musWeek().filter(m => m.plan < m.lo || m.plan > m.hi), upd = p.prog245 === "on";
  if (!upd && !off.length && L.every(s => s.ex.length <= 6)) return null;
  const plan = progPlan(); if (!plan || plan.every(x => x.ex.map(e => e.k).join() === x.s.ex.map(e => e.k).join())) return null;
  return {off, plan, upd};
}
