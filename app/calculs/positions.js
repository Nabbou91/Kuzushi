/* Tako · calculs/positions.js
   Deviner d'où part une fiche ou une action, et fabriquer l'exercice de position d'une situation. */
"use strict";
/* ============================== POSITIONS ET FICHES (2.68 → 2.73) ==============================
   Ce qui reste de la « progression » depuis la 2.73 : ton jeu (jeu.js) se construit à partir de ce que tu écris et de tes cours.
   Le sparring express, les chantiers, l'objectif du mois, « à tester au prochain cours » et les statuts prouvés en sparring
   sont retirés (les données déjà notées restent dans les sauvegardes, l'app ne les affiche plus).
   Ici : les 14 positions (pour deviner d'où part une fiche ou une situation), le lien fiche → technique,
   et la séance positionnelle d'une situation de ton jeu.
   Une technique : {id, n, note, video, from, to (positions), pos (ancien nom), src:{v, c, n} (sa fiche), srcR (une réaction d'une fiche), jeu:1 (née d'une branche)} */

/* ---------- Les positions : de la soumission (en haut) à la plus mauvaise (en bas) ---------- */
const NODES = [
  ["sub", "Soumission", 0, "dom", {dep:"Toi en montée, au dos ou au côté, une prise engagée", toi:"isoler, contrôler, finir", lui:"défendre et sortir"}],
  ["dos", "Son dos", 1, "dom", {dep:"Toi dans son dos, crochets ou seat belt", toi:"étrangler", lui:"sortir"}],
  ["montee", "Montée", 1, "dom", {dep:"Toi en montée", toi:"soumettre ou prendre le dos", lui:"sortir"}],
  ["cote", "Côté", 1, "dom", {dep:"Toi en side control", toi:"monter, prendre le dos ou soumettre", lui:"remettre la garde ou se relever"}],
  ["sagarde", "Sa garde", 2, "top", {dep:"Toi face à sa garde (ouverte ou fermée)", toi:"passer et tenir 3 secondes", lui:"garder, renverser ou soumettre"}],
  ["sademi", "Sa demi-garde", 2, "top", {dep:"Toi au-dessus de sa demi-garde", toi:"l'aplatir et passer", lui:"revenir en garde ou renverser"}],
  ["jambes", "Jambes emmêlées", 2, "neu", {dep:"Jambes emmêlées (ashi garami)", toi:"contrôler et finir la clé, ou dégager et passer", lui:"pareil"}],
  ["debout", "Debout", 3, "neu", {dep:"Debout, face à face, prises libres", toi:"amener au sol au-dessus, ou prendre le dos", lui:"pareil"}],
  ["garde", "Ma garde", 4, "bot", {dep:"Toi en garde ouverte, lui debout ou à genoux", toi:"renverser, prendre le dos ou soumettre", lui:"passer"}],
  ["gardef", "Ma garde fermée", 4, "bot", {dep:"Lui dans ta garde fermée", toi:"renverser, soumettre ou prendre le dos", lui:"tenir sa posture, ouvrir et passer"}],
  ["demi", "Ma demi-garde", 4, "bot", {dep:"Toi en demi-garde dessous", toi:"te mettre sur le côté, revenir en garde ou renverser", lui:"t'aplatir et passer"}],
  ["scote", "Sous le côté", 5, "inf", {dep:"Lui en side control sur toi", toi:"faire de l'espace, remettre la garde ou te relever", lui:"monter, prendre le dos ou soumettre"}],
  ["smontee", "Sous la montée", 5, "inf", {dep:"Lui en montée sur toi", toi:"sortir (pont, coude-genou) et remettre la garde", lui:"rester monté ou soumettre"}],
  ["sdos", "Dos pris", 5, "inf", {dep:"Lui dans ton dos, crochets en place", toi:"défendre le cou, sortir du côté du bras bas", lui:"étrangler"}]
];
const NODE = Object.fromEntries(NODES.map(([k, n, r, s, d]) => [k, {k, n, r, s, d}]));
const nodeN = k => NODE[k]?.n || "à préciser";
/* L'ancien nom de position d'une technique → sa position de départ */
const LEGP = {"Debout":"debout", "Garde fermée":"gardef", "Demi-garde":"demi", "Garde ouverte":"garde", "Passage":"sagarde", "Montée":"montee", "Côté":"cote", "Dos":"dos", "Leg locks":"jambes", "Sorties et défense":"scote"};
const NODE2POS = {sub:"Montée", dos:"Dos", montee:"Montée", cote:"Côté", sagarde:"Passage", sademi:"Passage", jambes:"Leg locks", debout:"Debout", garde:"Garde ouverte", gardef:"Garde fermée", demi:"Demi-garde", scote:"Sorties et défense", smontee:"Sorties et défense", sdos:"Sorties et défense"};
/* Deviner une position d'après un texte (français et anglais). L'ordre compte : le plus précis d'abord. */
const NODEW = [["debout", /(?:under|over)hook debout|body lock debout|collar tie|russian tie|sa jambe en main|il tient ta jambe/i], /* 3.1 : les prises de la lutte debout, avant le passage de garde (« body lock ») */
  ["jambes", /ashi|heel ?hook|clé de (cheville|pied|genou)|toe ?hold|kneebar|leg ?lock|saddle|50.?50|inside sankaku|leg entangle/i],
  ["sdos", /dos pris|back escape|sortie (du|de) dos|défense du dos|back defen/i],
  ["smontee", /sous la montée|mount escape|sortie de (la )?montée/i],
  ["scote", /sous le côté|side ?control escape|sortie (du|de) côté|sortie de side|bottom side/i],
  ["dos", /\bdos\b|back ?take|back control|rear naked|body ?triangle|seat ?belt/i],
  ["montee", /montée|\bmount\b/i],
  ["cote", /\bcôté\b|side ?control|north.?south|nord.?sud|kesa|knee on belly|genou sur le ventre/i],
  ["sademi", /\bsa demi.?garde|passage de (la )?demi|half ?guard pass|contre la demi|face à la demi|au.?dessus de (la )?demi|top half/i],
  ["demi", /demi.?garde|half ?guard|lockdown|knee ?shield|z.?guard/i],
  ["sagarde", /\bsa garde|\bdans sa garde|\bhis guard/i],
  ["gardef", /garde fermée|closed guard/i],
  ["sagarde", /\bsa garde|passage|passer|guard pass|toreando|knee ?cut|leg ?drag|smash|over.?under|body ?lock|stack/i],
  ["debout", /debout|takedown|projection|single leg(?! ?x)|double ?leg|snap ?down|collar tie|wrestl|lutte|tirer la garde|guard pull/i],
  ["garde", /garde|guard|butterfly|papillon|de la riva|x.?guard|\bslx\b|spider|lasso|seated|assis|sweep|renvers/i]];
const nodeGuess = s => (NODEW.find(([, re]) => re.test(String(s || ""))) || [null])[0];
/* Où une technique t'emmène, d'après son nom */
const TOW = [["sub", /étrangl|strangl|choke|\bclé\b|\block\b|triangle|armbar|kimura|guillotine|d.?arce|anaconda|ez[eé]kiel|heel ?hook|toe ?hold|kneebar|omoplata|americana|soumission|submission|finir|finish/i],
  ["dos", /\bdos\b|back ?take|prise de dos|seat ?belt/i], ["montee", /montée|\bmount\b/i],
  ["cote", /passage|\bpass|knee ?cut|toreando|leg ?drag|\bcôté\b|side|takedown|projection|single leg(?! ?x)|double ?leg|amener au sol/i],
  ["sagarde", /sweep|renvers|balayage/i], ["garde", /sortie|escape|recompos|retour en garde|remettre la garde|tirer la garde|guard pull/i]];
const toGuess = s => (TOW.find(([, re]) => re.test(String(s || ""))) || [null])[0];
/* Une fiche : le titre d'abord, sauf s'il ne dit que « garde » ; puis sa position de départ */
const nodeFiche = c => { const a = nodeGuess(c.n), b = nodeGuess(c.pos); return (a === "sagarde" && b === "sademi" ? b : a && a !== "garde" ? a : b || a) || nodeGuess(c.chap) || nodeGuess(c.idee); };

/* Les techniques, avec leur départ et leur arrivée (déduits une fois pour les anciennes) */
function techs(){
  const T = DB.techs || []; let ch = false;
  T.forEach(t => { if (t.from === undefined) { t.from = LEGP[t.pos] || nodeGuess(t.n) || "garde"; t.to = toGuess(t.n) || (["dos", "montee", "cote", "jambes"].includes(t.from) ? "sub" : null); ch = true; } });
  if (ch) persist(); return T;
}
/* Les fiches de l'École qui partent d'une position (celles déjà vues d'abord) */
function nodeFiches(node, max = 4){
  const out = []; VIDEOS.forEach(v => v.ch.forEach((c, i) => { if (nodeFiche(c) === node) out.push([v.id, i, c.n, vkStatus(fkey(v, i)) === "apprendre" ? 1 : 0]); }));
  out.sort((a, b) => a[3] - b[3]);
  return out.slice(0, max);
}

/* ---------- Séance positionnelle d'une situation (rien à noter après) ---------- */
const drillRnd = () => { const e = typeof ygState === "function" ? ygState()?.etat : null; return e === "recup" ? {n:3, w:120, r:60} : e === "allege" ? {n:4, w:120, r:60} : {n:5, w:180, r:60}; };
function drillVol(){ const R = drillRnd(); return `${R.n} rounds de ${R.w / 60} min${R.n === 3 ? ", sans forcer" : ""}`; }
function drillOf(id){
  const kind = id.slice(0, id.indexOf(":")), key = id.slice(id.indexOf(":") + 1);
  if (kind === "j") return typeof jDrill === "function" ? jDrill(key) : null;
  if (kind === "n") { const N = NODE[key]; return N ? {id, t:N.n, why:"Depuis cette position", node:key, ...N.d} : null; }
  return null;
}
/* La technique d'une fiche (pas encore enregistrée) */
function ficheTechObj(vid, i){
  const v = vidOf(vid), c = v?.ch[i]; if (!c) return null;
  const disc = /no.?gi|grappling/i.test(v.disc || "") ? "nogi" : /jjb|\bgi\b|kimono/i.test(v.disc || "") ? "jjb" : "both";
  const from = nodeFiche(c) || nodeGuess(v.n) || "garde", to = toGuess(c.n) || toGuess(c.idee) || (c.next?.length ? nodeGuess(c.next[0]) : null);
  return {id:uid("tech"), created:today(), updated:today(), n:String(c.n).slice(0, 60), from, to:to && to !== from ? to : null, pos:NODE2POS[from], disc, status:"decouverte", review:true, video:null, note:"", src:{v:v.id, c:i, n:c.n}};
}

/* Une séance positionnelle tirée d'une situation de ton jeu */
function jDrill(id){
  const s = jS(id); if (!s) return null; const mine = jOut(id).filter(e => e.w === "moi"), his = jOut(id).filter(e => e.w === "lui");
  const N = typeof NODE !== "undefined" ? NODE[nodeGuess(s.n)] : null;
  return {id:"j:" + id, t:jLbl(s), why:"Depuis ton jeu", node:N?.k || null, dep:s.x ? `Juste après : ${s.n}` : s.n,
    toi:mine.length ? `placer ${mine.map(e => `« ${e.n} »`).join(" ou ")}` : N ? N.d.toi : "trouver une option et la noter dans ton jeu",
    lui:his.length ? `essayer ${his.map(e => `« ${e.n} »`).join(" ou ")}` : N ? N.d.lui : "t'en empêcher",
    test:"", fiches:N && typeof nodeFiches === "function" ? nodeFiches(N.k, 3) : []};
}
const techOfFiche = (v, i) => techs().find(t => t.src && (t.src.v === v.id || (P().valias || {})[v.id] === t.src.v) && (t.src.n === v.ch[i]?.n || (!v.ch.some(c => c.n === t.src.n) && t.src.c === i)));
/* Dessus, dessous, debout : deviné depuis le nom de la situation */
function jTag(s){
  if (!s || s.x) return ""; if (s.id === JROOT) return "debout"; if (jEnd(s)) return "fin";
  const N = typeof NODE !== "undefined" ? NODE[nodeGuess(s.n)] : null; if (!N) return "";
  return N.s === "dom" || N.s === "top" ? "dessus" : N.s === "bot" || N.s === "inf" ? "dessous" : N.k === "debout" ? "debout" : "au sol";
}
