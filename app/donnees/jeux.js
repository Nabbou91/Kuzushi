/* Tako · donnees/jeux.js
   Mon jeu : les positions et les actions de ton arbre, et le lien entre une fiche et une technique. */
"use strict";
const techOf = id => (DB.techs || []).find(t => t.id === id);

/* ---------- Les fiches ---------- */
/* Un cours refait garde son ancien identifiant dans P().valias : on le retrouve quand même */
const vidAny = id => vidOf(id) || VIDEOS.find(v => (P().valias || {})[v.id] === id) || null;
const ficheIdx = (v, src) => { const i = v.ch.findIndex(c => c.n === src.n); return i >= 0 ? i : v.ch[src.c] ? src.c : -1; };
const techSrc = t => { const v = t?.src && vidAny(t.src.v); const i = v ? ficheIdx(v, t.src) : -1; return v && i >= 0 ? {v, i} : null; };
/* ============================== MON JEU (2.70) ==============================
   Ton jeu, construit par toi, depuis le début du combat (« on checke »).
   Une situation → ce que TU fais (une option, qui t'amène dans une autre situation)
                → ce que LUI peut faire (une réaction, qui t'amène dans une autre situation, où tu prépares ta réponse).
   L'arrivée est facultative (2.70.1) : « je tire la garde » peut juste se décrire, et la suite s'accroche à l'action elle-même
   (une situation cachée, x:1, qui porte le nom de l'action).
   Rien n'est pré-rempli : il n'y a que le départ. Une situation qui porte le nom d'une autre déjà dans ton jeu y est reliée :
   c'est comme ça que tout se relie.
   Données : P().jeu = {s:[{id, n, note}], e:[{id, a (situation de départ), b (d'arrivée), w:"moi"|"lui", n, t (id de technique, pour « moi »)}]}
   Une option « moi » est aussi une technique de DB.techs (pour le sparring express et la preuve en sparring). */

const JROOT = "start";
const JEND = /soumission|soumettre|finir|finish|tap|victoire|points/i;
const JSUG = ["Debout, on checke", "Il tire la garde", "Je tire la garde", "Front headlock", "Single leg", "Double leg", "Sa garde", "Sa garde fermée", "Sa demi-garde",
  "Ma garde", "Ma garde fermée", "Ma demi-garde", "Butterfly", "Jambes emmêlées", "Côté", "Montée", "Son dos", "Sous le côté", "Sous la montée", "Dos pris", "Soumission"];
/* Plusieurs jeux (2.75) : P().jeux = {id: {n, s, e, at}}, P().jeuId le jeu ouvert. L'ancien P().jeu devient « Mon jeu ». */
function jGames(){
  const p = P();
  if (!p.jeux || typeof p.jeux !== "object") { p.jeux = {}; const o = p.jeu; p.jeux.g1 = {n:"Mon jeu", s:Array.isArray(o?.s) ? o.s : [], e:Array.isArray(o?.e) ? o.e : [], at:p.jeuAt || null}; p.jeuId = "g1"; delete p.jeu; delete p.jeuAt; }
  if (!Object.keys(p.jeux).length) p.jeux.g1 = {n:"Mon jeu", s:[], e:[]};
  if (!p.jeux[p.jeuId]) p.jeuId = Object.keys(p.jeux)[0];
  return p.jeux;
}
function jeu(){
  const j = jGames()[P().jeuId];
  if (!Array.isArray(j.s)) j.s = []; if (!Array.isArray(j.e)) j.e = [];
  if (!j.s.some(s => s.id === JROOT)) j.s.unshift({id:JROOT, n:"Début du combat : on checke", note:""});
  return j;
}
const jS = id => jeu().s.find(s => s.id === id) || null;
const jE = id => jeu().e.find(e => e.id === id) || null;
const jOut = id => jeu().e.filter(e => e.a === id);
const jIn = id => jeu().e.filter(e => e.b === id);
const jEnd = s => s && s.id !== JROOT && !s.x && JEND.test(s.n);
const jLbl = s => s?.x ? `Après « ${jIn(s.id)[0]?.w === "lui" ? "il" : "je"} ${s.n} »` : s?.n || "";
/* Une situation sans option à toi : une vraie situation, ou juste après une action de l'autre */
const jImp = s => s.id !== JROOT && !jEnd(s) && !jOut(s.id).some(e => e.w === "moi") && (!s.x || jIn(s.id).some(e => e.w === "lui"));
const jNorm = s => String(s || "").trim().toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/\s+/g, " ");
const jFind = n => jeu().s.find(s => !s.x && jNorm(s.n) === jNorm(n)) || null;
const jTechOf = e => e.t ? techOf(e.t) : null;
/* où une technique est placée : dans le jeu ouvert d'abord, sinon dans un autre (4.14 : une fiche placée dans un autre jeu faisait planter la carte du cours) */
const jOu = tid => { for (const g of [P().jeuId, ...Object.keys(jGames())]) { const e = (jGames()[g]?.e || []).find(e => e.t === tid); if (e) return {g, a:e.a}; } return null; };
const jPlaced = id => Object.values(jGames()).some(g => (g.e || []).some(e => e.t === id));
/* L'arbre : chaque situation s'affiche en entier là où on l'atteint le plus tôt ; ailleurs, un lien vers elle */
/* 2.99 : un jeu peut avoir d'autres départs (`dep:1`), par exemple un chapitre d'un cours qui commence ailleurs :
   ils ne sont pas reliés au départ par une fausse option, ils sont des points d'entrée à part. */
const jDeps = () => jeu().s.filter(s => s.dep && s.id !== JROOT);
function jTree(){
  const D = jDeps().map(s => s.id), home = {[JROOT]:null}, depth = {[JROOT]:0}, q = [JROOT, ...D];
  D.forEach(id => { home[id] = null; depth[id] = 0; });
  while (q.length) { const a = q.shift(); jOut(a).forEach(e => { if (!(e.b in home) && jS(e.b)) { home[e.b] = e.id; depth[e.b] = depth[a] + 1; q.push(e.b); } }); }
  return {home, depth};
}
/* Supprimer ce qu'on ne peut plus atteindre depuis le départ */
function jPrune(){
  const j = jeu(), {home} = jTree();
  j.s = j.s.filter(s => s.id in home); j.e = j.e.filter(e => (e.a in home) && (e.b in home));
}
const jSnap = () => JSON.stringify({g:jGames(), id:P().jeuId, t:DB.techs || []});
const jUndo = snap => () => { const o = JSON.parse(snap); P().jeux = o.g; P().jeuId = o.id; DB.techs = o.t; persist(); render(); };
/* Une technique née d'une branche du jeu, qui n'est plus dans le jeu et n'a rien d'à elle (sparring, séance, chantier, note, vidéo) : elle part avec.
   « jeu:1 » la marque depuis 2.70.2 ; avant, on la reconnaît : review:false, sans source, sans note ni vidéo, créée depuis la 2.70. */
function jGc(){
  const used = new Set(); allLogs().forEach(l => { (l.sp?.ok || []).forEach(id => used.add(id)); (l.techs || []).forEach(id => used.add(id)); });
  (P().chant || []).forEach(c => { if (c.k.startsWith("t:")) used.add(c.k.slice(2)); });
  const mine = t => t.jeu || (t.review === false && !t.src && !t.note && !t.video && t.status === "decouverte" && t.created >= "2026-12-11");
  const before = (DB.techs || []).length;
  DB.techs = (DB.techs || []).filter(t => !(mine(t) && !jPlaced(t.id) && !used.has(t.id)));
  return before - DB.techs.length;
}
/* « Je tire la garde » sous l'étiquette « Je » : on enlève le pronom en trop */
const jClean = (n, w) => String(n || "").trim().replace(w === "moi" ? /^(je|j')\s*/i : /^(s'il|il)\s+/i, "").slice(0, 90);
const jCap = n => String(n).replace(/^./, c => c.toUpperCase());
/* Après « Je » : « je recompose », pas « Je Recompose » (sauf un sigle ou un nom propre : « je DLR ») */
const jLow = n => String(n).replace(/^(\p{Lu})(?=\p{Ll})/u, c => c.toLowerCase());

/* ---------- L'affichage : une situation à la fois (2.72), ou la vue d'ensemble ---------- */
/* Depuis la 2.73, une option se lit avec sa fiche de l'École : où tu en es (à apprendre, en cours, maîtrisé) et ▶ pour revoir le passage */
function jFiche(t){
  if (!t) return null;
  if (t.src && typeof techSrc === "function") return techSrc(t);
  if (t.srcR) { const v = vidAny(t.srcR.v); return v && v.ch[t.srcR.c] ? {v, i:t.srcR.c} : null; }
  return null;
}
const jLvl = e => { const f = jFiche(jTechOf(e)); return f ? vkStatus(fkey(f.v, f.i)) : "perso"; };
