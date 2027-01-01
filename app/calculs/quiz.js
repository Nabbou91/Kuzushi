/* Tako · calculs/quiz.js
   Les questions d'entraînement, fabriquées depuis les fiches. */
"use strict";
/* ============================== S'ENTRAÎNER (anciennement quiz) ==============================
   À faire quand on veut, pour valider ses fiches. Exercices tirés uniquement du contenu des fiches :
   la bonne réponse vient de la fiche, les mauvaises d'autres fiches (jamais d'un texte proche de la bonne).
   Fiche réussie à chaque question du quiz → « je sais l'expliquer » validé. Fiche ratée → elle revient dès demain en révision. */
const QZ_SCOPES = [["etudiees", "Fiches étudiées"], ["cours", "Ce cours"], ["retravailler", "À retravailler"], ["fav", "Favoris"], ["tout", "Tout"]];
const close_ = (a, b) => { a = norm(a); b = norm(b); return !a || !b || a === b || (a.length > 12 && b.includes(a)) || (b.length > 12 && a.includes(b)); };
function qzPool(scope, id){
  const A = allFiches();
  return A.filter(z => !z.v.chk).filter(z => scope === "tout" ? true : scope === "cours" ? z.v.id === id : scope === "fiche" ? z.k === id : scope === "fav" ? vk(z.k).fav : scope === "retravailler" ? vkStatus(z.k) === "retravailler" : vkStatus(z.k) !== "apprendre");
}
/* Trois mauvaises réponses : d'abord le même cours, puis les autres ; aucune proche de la bonne ni d'un texte de la fiche elle-même */
function qzWrong(right, from, own){
  const out = [];
  for (const t of from) { if (out.length >= 3) break; if (close_(t, right) || own.some(o => close_(o, t)) || out.some(o => close_(o, t))) continue; out.push(t); }
  return out.length === 3 ? out : null;
}
/* 2.48 : trois exercices à la place des questions sur le texte.
   « Devine la suite » : l'extrait de la vidéo s'arrête juste avant un détail ; on choisit ce qui vient, puis la vidéo le montre.
   « Que fais-tu ? » : une situation (la position de départ d'une fiche, ou une réaction de l'adversaire) ; on choisit la réponse.
   « Remets dans l'ordre » : les étapes d'une fiche mélangées ; on les touche dans l'ordre. */
const QZ_SIT = /^(s['’]il|si l['’]adversaire|si ton adversaire|si ton partenaire|quand il|quand l['’]adversaire|s['’]ils?)\s+(.{6,}?)\s*[,:;]\s*(.{6,})$/i;
function qzQuestions(z, vidOk = () => false){
  const {v, c, i} = z, A = allFiches(), others = shuf(A.filter(y => y.k !== z.k)).sort((a, b) => (b.v.id === v.id) - (a.v.id === v.id));
  const own = [c.n, c.idee, c.pos, ...(c.det || []).map(d => d[0]), ...(c.err || []), ...(c.ctrl || []), ...(c.grip || [])].filter(Boolean), Q = [];
  const mk = (o, right, pool) => { const w = qzWrong(right, pool, own.filter(x => x !== right)); if (w) Q.push({...o, opts:shuf([{t:right, ok:true}, ...w.map(t => ({t, ok:false}))])}); };
  const det = (c.det || []).filter(d => d[0] && d[1] != null);
  /* Devine la suite : un détail qui n'est pas le premier, avec la vidéo si elle est là, sinon le détail d'avant en texte */
  if (det.length >= 2) { const j = 1 + Math.floor(Math.random() * (det.length - 1)), d = det[j], t = d[1];
    const pool = det.filter((_, x) => x !== j && x !== j - 1).map(x => x[0]).concat(others.flatMap(y => (y.c.det || []).map(x => x[0])));
    if (vidOk(v)) mk({type:"suite", q:"Qu'est-ce qui vient juste après ?", sub:`« ${c.n} »`, vid:v.id, clip:[Math.max(c.t || 0, t - 8), Math.max(c.t || 0, t - .4)], rev:[Math.max(0, t - .4), t + 6], why:`À ${vMm(v, t)} : « ${d[0]} ».`}, d[0], pool);
    else mk({type:"suite", q:"Qu'est-ce qui vient ensuite ?", sub:`Dans « ${c.n} », juste après : « ${det[j - 1][0]} »`, why:`À ${vMm(v, t)} : « ${d[0]} ».`}, d[0], pool); }
  /* Que fais-tu ? : une réaction de l'adversaire écrite dans la fiche, sinon la situation de départ */
  const re = (c.react || []).map(r => QZ_SIT.exec(r)).filter(Boolean);
  if (re.length) { const m = shuf(re)[0], ans = cap1(m[3].replace(/[.;]\s*$/, ""));
    mk({type:"sit", q:`${cap1(m[1] + " " + m[2])}… que fais-tu ?`, sub:`« ${c.n} »`, why:`La fiche « ${c.n} » : « ${m[0]} »`}, ans, others.flatMap(y => (y.c.react || []).map(r => QZ_SIT.exec(r)).filter(Boolean).map(x => cap1(x[3].replace(/[.;]\s*$/, "")))).concat(others.flatMap(y => (y.c.det || []).map(x => x[0])))); }
  else if (c.pos) { const np = norm(c.pos);
    mk({type:"sit", q:/^(il|elle|contre|s['’]il)\b/i.test(c.pos) ? `${cap1(c.pos)}. Que fais-tu ?` : `Tu es dans cette situation : ${c.pos.charAt(0).toLowerCase() + c.pos.slice(1)}. Que fais-tu ?`, why:`« ${c.n} » part de : ${c.pos}.`}, c.n, others.filter(y => norm(y.c.pos) !== np).map(y => y.c.n)); }
  /* Remets dans l'ordre : 3 à 5 étapes qui se suivent */
  if (det.length >= 3) { const L = Math.min(5, det.length), s0 = Math.floor(Math.random() * (det.length - L + 1)), steps = det.slice(s0, s0 + L).map(d => d[0]);
    if (new Set(steps.map(norm)).size === steps.length) { let sh; do { sh = shuf(steps.map((_, x) => x)); } while (sh.every((x, y) => x === y));
      Q.push({type:"ordre", q:"Remets les étapes dans l'ordre", sub:`« ${c.n} »`, steps, sh, why:"L'ordre de la fiche, comme l'instructeur le montre."}); } }
  return shuf(Q);
}
