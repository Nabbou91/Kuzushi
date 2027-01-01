/* Tako · calculs/plan-cours.js
   Le plan d'un cours, calculé depuis ses fiches : les positions, les options, où chacune mène. */
"use strict";
/* ============================== LA CARTE D'UN COURS (2.71) ==============================
   Les fiches d'un cours, reliées comme ton jeu : par position de départ, chaque technique (« Je »), les réactions de
   l'adversaire qu'il montre (« S'il… » → ta réponse) et les enchaînements (« Ensuite »). Une réaction ou un enchaînement
   qui nomme une autre fiche y renvoie. Tout se calcule depuis les fiches : rien à payer, rien à attendre. */
const CRX = /^(?:s'ils?|si l'adversaire|si ton adversaire|si (?:le partenaire|ton partenaire|l'autre)|si il|quand il|quand l'adversaire|lorsqu'il|if (?:he|they|your opponent))\s+(.+?)\s*(?:\s[:;→]|[:;→]|,\s*(?:alors\s+)?|\s+-\s+|\s+—\s+)\s*(.+)$/i;
/* Les fiches écrites par une IA commencent souvent par « Première réaction : », « Parfois, », « Le principal danger : »…
   On enlève ces habits pour ne garder que ce que fait l'adversaire. */
const CR_PRE = /^(?:(?:premi[eè]re|autre|deuxi[eè]me|derni[eè]re|une|la|sa)?\s*r[ée]action(?:\s+courante)?\s*[:\-–—]\s*|le principal danger\s*[:\-–—]\s*|parfois\s*,?\s*|souvent\s*,?\s*)/i;
/* Tout ce qui n'est pas une action de l'autre (une description, une action de toi) ne devient pas « S'il… ». */
const CR_PAS = /^(?:tu|je|j'|on|nous|vous)\b|^(?:ses|son|sa|leurs?|mon|ma|mes|ton|ta|tes|le|la|les|un|une|des|du|ce|cette|en\s+\w+ant|apr[eè]s|avant)\b/i;
function crSplit(tx){
  let s = String(tx || "").trim(), pre = "";
  for (let i = 0; i < 3; i++) s = s.replace(CR_PRE, "").trim();
  const m = s.match(CRX);
  if (m && m[2].length > 2) return {lui:m[1].replace(/[,.]$/, ""), moi:m[2].replace(/^(tu|on)\s+/i, "").replace(/\.$/, ""), pre};
  /* « Quand tu le contournes, il tend… » : la réaction, c'est ce qu'il fait après la virgule. */
  const q = s.match(/^(?:quand|si|lorsqu['e]|lorsque|if)\s+(?:tu|vous)\b[^,;]*[,;]\s*(.+)$/i);
  if (q) s = q[1].trim();
  /* « Comme tu tiens son trapèze, il essaie… », « Pendant le leg drag, il cherche… » */
  const c = s.match(/^(?:selon|comme|pendant|quand|si|lorsqu|alors que|d[eè]s que|une fois)[^,]{2,},\s*(?:il|elle)\s+(.+)$/i);
  if (c) s = c[1].trim();
  s = s.replace(/^(?:s'il|si il|quand il|quand l'adversaire|si l'adversaire|lorsqu'il|il|elle|le partenaire|ton partenaire|l'autre)\s+/i, "").replace(/\.$/, "").trim();
  if (CR_PAS.test(s)) return {lui:"", moi:"", pre, skip:1};
  /* « il garde le genou fort : tu essaies… » : avant les deux-points, sa réaction ; après, ta réponse. */
  const d = s.match(/^(.{3,}?)\s*[:—–]\s*(.{3,})$/);
  if (d) return {lui:d[1].replace(/[,.]$/, ""), moi:d[2].replace(/^(tu|on)\s+/i, "").replace(/\.$/, ""), pre};
  return {lui:s, moi:"", pre};
}
/* Le nombre de réactions qui deviennent vraiment une branche « S'il… ». */
const crRxN = v => v.ch.reduce((n, c) => n + (c.react || []).map(crTx).filter(t => t && crSplit(t).lui).length, 0);
/* Un nom de situation court, tiré du « pos » d'une fiche (souvent une phrase entière). */
function crPosLabel(n){
  let s = String(n || "").trim().replace(/\s+/g, " ");
  s = s.split(/\s*;\s*/)[0];
  const m = s.match(/^(.{8,}?),\s*(?:la tête|le buste|les jambes|le genou|les bras|tu |il |elle |qui |et |mais )/i);
  if (m) s = m[1];
  s = s.replace(/[.!?]+$/, "").trim();
  if (s.length > 56) { const c = s.slice(0, 56), k = c.lastIndexOf(" "); s = (k > 24 ? c.slice(0, k) : c).trim() + "…"; }
  return jCap(s);
}
/* Une autre fiche du cours nommée dans un texte (son nom, ou ses mots principaux) */
const crFlat = s => jNorm(s).replace(/[^a-z0-9]+/g, " ").trim();
function crRef(v, i, tx, exactOnly){
  const t = " " + crFlat(tx) + " "; let best = -1, sc = 0;
  v.ch.forEach((c, j) => { if (j === i) return; const n = crFlat(c.n); if (n.length > 3 && t.includes(n)) { if (n.length + 100 > sc) { best = j; sc = n.length + 100; } return; }
    if (exactOnly) return;
    /* Sans le titre exact, il faut au moins deux mots utiles du titre, entiers (pas « pass » dans « passage »). */
    const W = [...new Set(n.split(" ").filter(w => w.length > 3 && !/^(depuis|contre|avec|dans|pour|sous|vers|garde|position|cette|comme|quand|alors|apres|avant)$/.test(w)))];
    if (W.length >= 2 && W.every(w => t.includes(" " + w + " ")) && W.length * 10 > sc) { best = j; sc = W.length * 10; } });
  return best;
}
const crTx = z => Array.isArray(z) ? z[0] : z;
/* 2.99 : la place d'une fiche dans le combat, pour son fil d'Ariane : l'étape d'où elle part, et où elle t'amène (liens écrits seulement) */
function crfWhere(v, i){
  if (!v?.ch?.[i] || typeof crfFlow !== "function") return null;
  const fl = crfFlow(v), st = (fl.steps || []).find(x => x.g.items.includes(i) || (x.g.notes || []).includes(i));
  if (!st) return null;
  return {from:st.g.base, note:!st.g.items.includes(i), to:(fl.dests?.[i] || []).filter(b => b !== st.g.base)};
}
function crGroups(v){
  const G = new Map();
  v.ch.forEach((c, i) => { const k = (typeof nodeFiche === "function" && nodeFiche(c)) || "?"; if (!G.has(k)) G.set(k, []); G.get(k).push(i); });
  return [...G.entries()].map(([k, L]) => ({k, n:k === "?" ? "Autres situations" : nodeN(k), L}));
}
/* ============================== LE PLAN D'UN COURS DANS MON JEU (2.77, revu 2.81) ==============================
   Le flowchart de chaque cours, dessiné avec le même moteur d'arbre que la vue d'ensemble. Le cours est un ensemble
   de situations de départ ; une fiche est une option depuis sa situation. Plusieurs fiches du même départ sont donc
   des branches parallèles, jamais une chaîne dans l'ordre de la vidéo. Seules les réactions de l'adversaire
   (« s'il… » → « je… ») et les vraies suites (`next` qui nomme une autre fiche) relient les fiches.
   Touche une situation : elle montre ses options ; touche une fiche : + la place dans ton jeu (les feuilles existantes).
   Deux sorties : tout exporter dans ton jeu, ou la feuille imprimable (PDF de l'appareil) pour réviser. */
/* Le nom de la situation de départ d'une fiche. Les nouvelles fiches ont un « pos » court, réutilisé mot pour mot
   pour toutes les fiches qui partent du même endroit. Les anciennes fiches ont souvent une phrase descriptive par
   fiche : on reconnaît la situation de départ dans ce texte (même base + même détail), pour que les vraies sorties
   parallèles se regroupent sans chaîner les fiches dans l'ordre de la vidéo. */
const SIT_BASES = [
  /* 2.99.1 : toutes les positions de la liste fermée (pas seulement le passage de garde), les plus précises d'abord */
  [/\b(?:ta\s+demi-garde|demi-garde\s+(?:en\s+)?dessous)/i, "Ta demi-garde"],
  [/\b(?:ta\s+garde\s+ferm[ée]e|(?:dans|en)\s+ta\s+garde\s+ferm[ée]e)/i, "Ta garde fermée"],
  [/\bta\s+garde\s+ouverte/i, "Ta garde ouverte"],
  [/\bgarde\s+ouverte/i, "Garde ouverte adverse"],
  [/\b(?:sous\s+(?:le\s+)?mount|il\s+est\s+(?:en\s+)?mount|il\s+te\s+monte)/i, "Sous le mount"],
  [/\bmount\b/i, "Mount"],
  [/\b(?:sous\s+(?:le\s+)?(?:side\s*control|cross\s*side)|il\s+est\s+en\s+(?:side\s*control|cross\s*side))/i, "Sous le side control"],
  [/\b(?:side\s*control|cross\s*side)/i, "Side control"],
  [/\b(?:knee\s+on\s+belly|genou\s+sur\s+(?:le|son)\s+ventre)/i, "Knee on belly"],
  [/\b(?:il\s+(?:a|prend|tient)\s+ton\s+dos|il\s+est\s+dans\s+ton\s+dos)/i, "Il a ton dos"],
  [/\b(?:(?:tu\s+as|tu\s+prends|tu\s+tiens|dans)\s+son\s+dos|back\s*control|prise\s+de\s+dos)/i, "Son dos"],
  [/\b(?:il\s+est\s+en\s+tortue|tortue\s+adverse|sa\s+tortue)/i, "Tortue adverse"],
  [/\b(?:(?:tu\s+es\s+)?en\s+tortue|ta\s+tortue|tortue\s+classique|quad\s*pod)/i, "Ta tortue"],
  [/\b(?:sit\s*-?\s*out|panda)\b/i, "Sit out"],
  [/\bfront\s*headlock/i, "Front headlock"],
  [/\b(?:jambes?\s+emm[êe]l[ée]es|ashi\s*garami|saddle|50\s*\/\s*50|leg\s*entangle)/i, "Jambes emmêlées"],
  [/\b(?:garde\s+assis(?:e)?(?:\s+sur\s+les\s+fesses)?|adversaire(?:\s+est|\s*,\s*qui\s+est)?\s+assis)/i, "Garde assise adverse"],
  [/\b(?:demi-garde)/i, "Demi-garde"],
  [/\b(?:garde\s+ferm[ée]e)/i, "Sa garde fermée"],
  [/\b(?:nord-sud)/i, "Nord-sud"],
  [/\b(?:headquarters)/i, "Headquarters"],
  [/\b(?:toreando)/i, "Toreando"],
  [/\b(?:jambes?\s+en\s+l['’]air)/i, "Jambes en l'air"],
  [/\b(?:stack)/i, "Stack"],
  [/\b(?:(?:l['’]adversaire\s+est|adversaire|il\s+est)\s+invers[ée]|il\s+(?:commence|arrive)\s+[àa]\s+s['’]inverser|s['’]inverser)/i, "Adversaire inversé"],
  [/\b(?:chevilles?\s+(?:sont\s+)?(?:contr[oô]l[ée]es?|plaqu[ée]es?)|tu\s+contr[oô]les\s+ses\s+chevilles|contr[oô]le\s+ses\s+chevilles)/i, "Chevilles contrôlées"],
  [/\b(?:tu\s+contr[oô]les\s+ses\s+tibias|contr[oô]le\s+ses\s+tibias|contr[oô]le\s+des\s+tibias)/i, "Contrôle des tibias"],
  [/\b(?:back\s*step)/i, "Back step"],
  [/\b(?:leg\s*drag)/i, "Leg drag"],
  [/\b(?:(?:l['’]adversaire\s+est\s+|adversaire\s+|il\s+est\s+)?sur\s+le\s+dos)/i, "Adversaire sur le dos"],
  [/\b(?:adversaire.*?veut\s+se\s+relever)/i, "Adversaire veut se relever"],
  [/\b(?:debout)/i, "Debout"]
];
/* Ce qui suit la position reconnue : un détail court qui distingue deux départs (tête en avant, jambe tendue…). */
function crSitQual(q){
  q = String(q || "").replace(/\([^)]*\)/g, " ").replace(/\s+/g, " ").replace(/^[\s,;.:–—-]+/, "");
  q = q.split(/[;,]/).map(x => x.trim()).find(Boolean) || "";
  q = q.replace(/^(?:et|ou|mais|puis|alors|donc|qui|que|où|quand|si|pour)\s+/i, "");
  return q.replace(/\s+/g, " ").replace(/[\s,;.:–—-]+$/, "").trim();
}
function crSitLegacyParts(raw){
  const s = String(raw || "").replace(/\s+/g, " ").trim();
  if (!s) return null;
  for (const [re, base] of SIT_BASES) {
    const m = s.match(re); if (!m) continue;
    const q = crSitQual(s.slice(m.index + m[0].length));
    const full = q ? `${base}, ${q}` : base;
    const cut = full.length > 56 ? full.slice(0, 56).replace(/\s+\S*$/, "") + "…" : full;
    return {label: cut.replace(/^./, c => c.toUpperCase()), base};
  }
  let lab = s.split(/\s*;\s*/)[0].split(/,\s*(?:\bou\b|\bet\b|\bmais\b|\bpuis\b|\btu\b|\bil\b|\belle\b|\bqui\b|\bque\b|\boù\b|\bla\s+t[êe]te\b|\ble\s+buste\b|\bles\s+jambes\b|\ble\s+genou\b|\bles\s+bras\b)/i)[0].replace(/[.!?]+$/, "").trim();
  if (lab.length > 56) { const c = lab.slice(0, 56), k = c.lastIndexOf(" "); lab = (k > 24 ? c.slice(0, k) : c).trim() + "…"; }
  return {label: lab.replace(/^./, c => c.toUpperCase()), base: null};
}
/* 2.95 : la liste fermée des positions de départ. Une fiche commence à une position de cette liste
   (« Adversaire sur le dos, la jambe tendue » : la position, puis un détail court). */
const CRF_POS = ["Garde assise adverse", "Demi-garde", "Sa garde fermée", "Nord-sud", "Headquarters", "Toreando", "Jambes en l'air", "Stack", "Adversaire inversé", "Chevilles contrôlées", "Contrôle des tibias", "Back step", "Leg drag", "Adversaire sur le dos", "Debout", "Collar tie", "Russian tie", "Underhook debout", "Overhook debout", "Body lock debout", "Sa jambe en main", "Il tient ta jambe", "Ta garde fermée", "Ta demi-garde", "Ta garde ouverte", "Garde ouverte adverse", "Mount", "Sous le mount", "Side control", "Sous le side control", "Knee on belly", "Son dos", "Il a ton dos", "Tortue adverse", "Ta tortue", "Sit out", "Front headlock", "Jambes emmêlées"];
function crfPosFixed(s){
  const t = String(s || "").trim(); if (!t) return null;
  const head = jNorm(t.split(/[,;(:]/)[0]);
  const base = CRF_POS.find(b => jNorm(b) === head);
  return base ? {base, label: crPosLabel(t)} : null;
}
/* Pour chaque fiche : son libellé précis (situation de départ) et son étape (grande position).
   Pour un ancien cours, plusieurs libellés de la même grande position (sur le dos, jambe tendue / jambes écartées…)
   deviennent des cas dans la même étape ; un libellé sans position connue rejoint l'étape la plus présente de son chapitre. */
function crSitMeta(v){
  const n = v.ch.length, raw = v.ch.map(c => String(c.pos || "").trim());
  const base = raw.map(s => s ? crPosLabel(s).split(/\s*[,;(]\s*/)[0].replace(/…$/, "").trim() : "");
  /* 2.95 : « pos » pris dans la liste fermée des positions : c'est l'étape, sans rien deviner. */
  const fix = raw.map(s => crfPosFixed(s));
  if (fix.filter(Boolean).length >= Math.max(1, Math.ceil(n * .6))) {
    const chOf = i => String(v.ch[i].chap || "").trim(), fb = fix.findIndex(Boolean);
    const labels = v.ch.map((c, i) => fix[i] ? fix[i].label : (base[i] || crPosLabel(c.chap || c.pos || v.n || "Départ")));
    const bases = v.ch.map((c, i) => { if (fix[i]) return fix[i].base;
      for (let j = i - 1; j >= 0; j--) if (chOf(j) === chOf(i) && fix[j]) return fix[j].base;
      for (let j = i + 1; j < n; j++) if (chOf(j) === chOf(i) && fix[j]) return fix[j].base;
      for (let j = i - 1; j >= 0; j--) if (fix[j]) return fix[j].base;
      for (let j = i + 1; j < n; j++) if (fix[j]) return fix[j].base;
      return fix[fb].base; });
    return {labels, bases, legacy: false, fixed: true};
  }
  const chs = [...new Set(v.ch.map(c => String(c.chap || "").trim()).filter(Boolean))];
  /* 2.99.1 : on compte les positions écrites : des fiches sans position (explications) ne doivent pas cacher un ancien cours */
  const written = raw.filter(Boolean), distinct = new Set(written.map(jNorm)).size;
  const legacy = chs.length > 0 && written.length >= 3 && distinct >= Math.ceil(written.length * 0.8);
  if (!legacy) {
    const labels = v.ch.map((c, i) => base[i] || crPosLabel(c.chap || c.pos || v.n || "Départ"));
    return {labels, bases: labels.slice(), legacy: false, fixed: false};
  }
  /* Une fiche sans « pos » reprend la position voisine de son chapitre (elle reste dans le même bloc). */
  const filled = raw.slice(), chOf = i => String(v.ch[i].chap || "").trim();
  filled.forEach((s, i) => { if (s) return;
    for (let j = i - 1; j >= 0 && chOf(j) === chOf(i); j--) if (filled[j]) { filled[i] = filled[j]; return; }
    for (let j = i + 1; j < n && chOf(j) === chOf(i); j++) if (filled[j]) { filled[i] = filled[j]; return; }
  });
  const res = v.ch.map((c, i) => filled[i] ? (crSitLegacyParts(filled[i]) || {label: crPosLabel(c.chap || c.pos || v.n || "Départ"), base: null}) : {label: crPosLabel(c.chap || c.pos || v.n || "Départ"), base: null});
  const counts = {};
  res.forEach((r, i) => { if (!r.base) return; const ch = chOf(i), m = counts[ch] ||= {}; m[r.base] = (m[r.base] || 0) + 1; });
  res.forEach((r, i) => { if (r.base) return; const m = counts[chOf(i)]; const b = m ? Object.keys(m).sort((a, b) => m[b] - m[a])[0] : null; r.base = b || r.label; });
  return {labels: res.map(r => r.label), bases: res.map(r => r.base), legacy: true, fixed: false};
}
const crSitKey = s => jNorm(s).replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "sit";
const crSitId = s => "cf:sit:" + crSitKey(s);
/* Une explication n'est pas une action : « Pourquoi… », « Objectif… », « Principe… » restent dans l'École, pas comme case du plan. */
/* Une fiche qui n'est pas une option : une explication, ou (2.99) les bases d'une position (`type:"base"` : posture, distance…).
   Elle reste dans le plan, sous « Les bases de cette étape », jamais comme une option. */
/* 2.119 : un nom de case dit ce qu'on fait. Les anciens titres d'explication (« Pourquoi le mettre sur le dos »,
   « Objectif : … ») s'affichent comme l'action (« Le mettre sur le dos ») ; les nouveaux cours sont refusés par verifie.js. */
const crfTitle = n => { const t = String(n || "").trim(), m = t.match(/^(?:pourquoi|objectif|principe|but|[àa] retenir|comment|l'int[ée]r[êe]t de|l'importance de)\s*:?\s+(.+)$/i);
  if (!m) return t; const x = m[1].replace(/\s*\?$/, "").trim(); return x.length > 2 ? x.charAt(0).toUpperCase() + x.slice(1) : t; };
const crfIsNote = c => c?.type === "base" || /^(?:pourquoi|pour quelle raison|but|objectif|principe|id[eé]e cl[ée]|[àa] retenir|posture\b|g[ée]rer la distance|la distance\b|les limites\b|(?:\d+|deux|trois|quatre|cinq)\s+raisons\b|r[eè]gle\b|.+\bou\s+par-dessus$|.+\ben\s+mma$)/i.test(String(c?.n || "").trim());
const CRF_STAGE_KW = {
  "adversaire sur le dos": /\bsur\s+le\s+dos\b/i,
  "garde assise adverse": /\bgarde\s+assise\b|\badversaire\s+(?:est\s+|qui\s+est\s+)?assis\b/i,
  "jambes en l'air": /\bjambes?\s+en\s+l['’]air\b/i,
  "stack": /\bstack\b/i,
  "toreando": /\btoreandos?\b/i,
  "nord-sud": /\bnord[\s-]?sud\b/i,
  "headquarters": /\bheadquarters\b/i,
  "adversaire inverse": /(?:s['’]invers\w*|invers[ée]e?s?\b)/i,
  "back step": /\bback\s*step\b/i,
  "controle des tibias": /\b(?:contr[oô]le\s+(?:ses\s+|des\s+)?tibias?|tu\s+contr[oô]les\s+ses\s+tibias?)\b/i,
  "demi-garde": /\bdemi-garde\b/i,
  "leg drag": /\bleg\s*drag\b/i,
  "debout": /\bdebout\b/i,
  "sa garde fermee": /\bgarde\s+ferm[ée]e\b/i
};
function crfStageRe(base){
  const key = jNorm(base);
  if (CRF_STAGE_KW[key]) return CRF_STAGE_KW[key];
  const words = String(base).split(/\s+/).filter(w => w.length >= 3).map(w => w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  return words.length ? new RegExp("\\b" + words.join("[^.!?;]{0,24}") + "\\b", "i") : null;
}
function crfStageHits(txt, bases, exclude){
  const s = String(txt || ""), out = [];
  if (!s) return out;
  for (const base of bases.keys()) {
    if (base === exclude) continue;
    const re = crfStageRe(base); if (!re) continue;
    if (re.test(s) && !new RegExp("sans\\s+(?:" + re.source + ")", "i").test(s)) out.push(base);
  }
  return out;
}
/* L'étape d'arrivée d'une fiche : « Suite : <pos exact> » si l'auteur l'écrit, sinon l'idée (le résultat),
   sinon la suite, plus les réactions qui changent vraiment de position. */
/* 2.117 : l'arrivée écrite d'une fiche (« vers ») : une position de la liste fermée (« Fin : … » n'en est pas une) */
function crfVersBase(c){ const t = String(c?.vers || "").trim(); if (!t || /^fin\s*:/i.test(t)) return null; const h = jNorm(t.split(/[,;(:]/)[0]); return CRF_POS.find(b => jNorm(b) === h) || null; }
/* « Fin : soumission » → « soumission » : ce que l'option termine, montré sous la carte quand elle ne mène à aucune autre position */
const crfFin = c => { const m = String(c?.vers || "").match(/^fin\s*:\s*(.+)$/i); return m ? m[1].trim() : ""; };
function crfDests(c, fromBase, bases, strict){
  let out = [];
  const vb = crfVersBase(c); if (vb) return vb !== fromBase && bases.has(vb) ? [vb] : [];
  if (/^fin\s*:/i.test(String(c?.vers || ""))) return [];
  const tx = arr => (arr || []).map(crTx).filter(Boolean).join(" . ");
  for (const t of [...(c.next || []), ...(c.react || [])]) {
    const m = String(t || "").match(/^\s*(?:→\s*)?Suite\s*:\s*(.+)$/i); if (!m) continue;
    const want = jNorm(m[1].split(/[.!?;(]/)[0].trim());
    let best = null, bestLen = -1;
    for (const b of bases.keys()) { const nb = jNorm(b); if (nb === want || want.startsWith(nb + " ") || want.startsWith(nb + ",")) { if (nb.length > bestLen) { best = b; bestLen = nb.length; } } }
    if (best) out.push(best);
  }
  /* 2.95 : cours structuré (pos en liste fermée ou « Suite : » explicite) : seuls les liens écrits comptent. */
  if (!strict && !out.length) {
    const idea = c.idee ? crfStageHits(tx([c.idee]), bases, fromBase) : [];
    if (idea.length) out = idea;
    else {
      const nx = crfStageHits(tx(c.next || []), bases, fromBase);
      if (nx.length) out = nx; else out = crfStageHits(tx(c.react || []), bases, fromBase);
    }
    crfStageHits(tx(c.react || []), bases, fromBase).forEach(b => { if (!out.includes(b)) out.push(b); });
  }
  return [...new Set(out)].filter(b => b !== fromBase && bases.has(b));
}
/* Le parcours logique du cours : chaque étape est une grande position ; une fiche qui amène à une autre position
   crée une flèche vers cette étape (et non une nouvelle flèche depuis le début). */
function crfFlow(v){
  const meta = crSitMeta(v), S = meta.labels, B = meta.bases;
  const strict = !!meta.fixed || v.ch.some(c => c.vers) || v.ch.some(c => [...(c.next || []), ...(c.react || [])].some(t => /^\s*(?:→\s*)?Suite\s*:/i.test(String(crTx(t) || ""))));
  const stageMap = new Map(), order = [];
  const ensure = base => { if (!stageMap.has(base)) { const g = {id:"cf:st:" + crSitKey(base), base, cases:[], caseMap:new Map(), items:[], notes:[], first:1e9}; stageMap.set(base, g); order.push(g); } return stageMap.get(base); };
  const caseOf = (g, label) => { if (!g.caseMap.has(label)) { const cs = {id:crSitId(label), label, items:[]}; g.caseMap.set(label, cs); g.cases.push(cs); } return g.caseMap.get(label); };
  v.ch.forEach((c, i) => {
    const g = ensure(B[i]); g.first = Math.min(g.first, i);
    if (crfIsNote(c)) { g.notes.push(i); return; }
    g.items.push(i); caseOf(g, S[i]).items.push(i);
  });
  order.forEach(g => { g.cases = g.cases.filter(cs => cs.items.length); });
  const stages = order.filter(g => g.items.length);
  const bases = new Map(stages.map(g => [g.base, g]));
  /* 2.117 : une arrivée sans fiche à elle (le side control où finit un passage) devient une étape d'arrivée, au bout de sa flèche */
  v.ch.forEach((c, i) => { if (crfIsNote(c)) return; const t = crfVersBase(c); if (!t || bases.has(t)) return; const g = ensure(t); g.term = 1; g.first = Math.min(g.first, i); stages.push(g); bases.set(t, g); });
  const edges = new Map();
  const addEdge = (a, b, i) => { if (!a || !b || a === b || !bases.has(a) || !bases.has(b)) return; let m = edges.get(a); if (!m) edges.set(a, m = new Map()); let L = m.get(b); if (!L) m.set(b, L = []); if (i != null) L.push(i); };
  /* Une étape dont le « pos » décrit une autre position part de cette position-là (anciens cours seulement). */
  if (!meta.fixed) stages.forEach(g => {
    const i = g.items[0]; if (i == null) return;
    crfStageHits(String(v.ch[i].pos || ""), bases, g.base).forEach(src => addEdge(src, g.base, i));
  });
  const root = stages[0]?.base || null;
  const reach = () => { const seen = new Set(); if (!root) return seen; const q = [root]; seen.add(root); while (q.length) { const a = q.shift(), m = edges.get(a); if (m) for (const b of m.keys()) if (!seen.has(b)) { seen.add(b); q.push(b); } } return seen; };
  /* 2.95 : une flèche ne va que vers une étape plus loin dans la vidéo, ou déjà atteinte depuis le départ. */
  const canGo = (i, b) => { const g = stageMap.get(b); if (!g || !Number.isFinite(g.first)) return false; return g.first >= i || reach().has(b); };
  const dests = {};
  v.ch.forEach((c, i) => {
    if (crfIsNote(c)) return;
    /* 2.117 : une arrivée écrite (« vers ») est un fait du cours : sa flèche vaut même vers une étape vue plus tôt dans la vidéo */
    const from = B[i], vb = crfVersBase(c), ds = crfDests(c, from, bases, strict).filter(b => b === vb || canGo(i, b)); dests[i] = ds;
    ds.forEach(b => addEdge(from, b, i));
    [...(c.next || []), ...(c.react || [])].map(crTx).filter(Boolean).forEach(tx => {
      const r = crRef(v, i, tx, strict);
      if (r >= 0 && r !== i && B[r] && B[r] !== from && !ds.includes(B[r]) && !crfIsNote(v.ch[r]) && canGo(i, B[r])) addEdge(from, B[r], i);
    });
  });
  /* 2.106 : plusieurs façons d'arriver au même résultat. Une fiche sans arrivée écrite qui se dit « variante » (ou « tu es
     dans la même position ») mène là où mène la fiche précédente de la même étape : cheville-nuque, cheville-poignet et
     cheville-épaule mettent toutes l'adversaire sur le dos. */
  v.ch.forEach((c, i) => {
    if (crfIsNote(c) || dests[i]?.length || c.vers) return; /* 2.118 : une arrivée écrite (même « Fin : … ») ne s'hérite pas */
    const tx = [c.n, crTx(c.idee), ...(c.next || []).map(crTx)].filter(Boolean).join(" . ");
    if (!/\bvariantes?\b|m[êe]me position|m[êe]me r[ée]sultat|au m[êe]me endroit/i.test(tx)) return;
    for (let j = i - 1; j >= 0; j--) if (B[j] === B[i] && dests[j]?.length && !crfIsNote(v.ch[j])) { dests[i] = [...dests[j]]; dests[i].forEach(b => addEdge(B[i], b, i)); break; }
  });
  /* 2.99 : plus aucun lien inventé. Avant, une étape sans lien écrit était accrochée à l'étape précédente de la vidéo
     (« Headquarters » après « Adversaire inversé », ce que le cours ne dit jamais). Une étape que rien n'atteint
     devient un autre départ, montré à part. */
  const children = {}, used = new Set(), steps = [];
  if (root && bases.has(root)) {
    used.add(root);
    const q = [{base:root, depth:0, parent:null}];
    while (q.length) {
      const cur = q.shift(), g = stageMap.get(cur.base); if (!g) continue;
      steps.push({g, depth:cur.depth, parent:cur.parent}); children[cur.base] = [];
      const m = edges.get(cur.base), next = m ? [...m.keys()].filter(b => !used.has(b)).sort((a, b) => bases.get(a).first - bases.get(b).first) : [];
      next.forEach(b => { if (used.has(b)) return; used.add(b); children[cur.base].push(b); q.push({base:b, depth:cur.depth + 1, parent:cur.base}); });
    }
  }
  /* Les autres départs, chacun avec ses propres suites. */
  stages.filter(g => !used.has(g.base)).sort((a, b) => a.first - b.first).forEach(g0 => {
    if (used.has(g0.base)) return; used.add(g0.base); const q = [{base:g0.base, depth:0, parent:null}];
    while (q.length) { const cur = q.shift(), g = stageMap.get(cur.base); if (!g) continue;
      steps.push({g, depth:cur.depth, parent:cur.parent, alt:cur.depth === 0}); children[cur.base] = [];
      const m = edges.get(cur.base), next = m ? [...m.keys()].filter(b => !used.has(b)).sort((a, b) => bases.get(a).first - bases.get(b).first) : [];
      next.forEach(b => { if (used.has(b)) return; used.add(b); children[cur.base].push(b); q.push({base:b, depth:cur.depth + 1, parent:cur.base}); }); }
  });
  return {meta, S, B, stages, stageMap, bases, root, edges, dests, children, steps, strict};
}
function crfFlowList(f){ return f.steps || []; }
/* 2.95 : le plan est-il juste ? Défauts repérés, et validation gardée sur ce téléphone. */
function crfSig(v){
  const fl = crfFlow(v), o = {st:fl.steps.map(s => [s.g.base, s.g.items.map(i => v.ch[i].n)]), ed:[...fl.edges.entries()].map(([a, m]) => [a, [...m.keys()].sort()])};
  const s = JSON.stringify(o); let h = 5381; for (let i = 0; i < s.length; i++) h = ((h * 33) ^ s.charCodeAt(i)) >>> 0;
  return h.toString(36);
}
function crfValidRead(id){ try { const o = JSON.parse(localStorage.getItem("kuzushi.crfv") || "{}"); return o[id] || null; } catch { return null; } }
function crfValidSave(id, ok){
  try { const all = JSON.parse(localStorage.getItem("kuzushi.crfv") || "{}");
    if (ok) all[id] = {sig:crfSig(vidOf(id)), at:today()}; else delete all[id];
    const ks = Object.keys(all); if (ks.length > 60) ks.slice(0, ks.length - 60).forEach(k => delete all[k]);
    localStorage.setItem("kuzushi.crfv", JSON.stringify(all)); } catch {}
}
/* 2.90 : les marques du plan suivent la révision : ratée au quiz ou en révision → « À revoir », maîtrisée → « Faite ». */
function crfAutoMark(k, st){
  if (!st || typeof fkey !== "function" || typeof VIDEOS === "undefined") return;
  for (const v of VIDEOS) { const ch = v.ch || []; for (let i = 0; i < ch.length; i++) if (fkey(v, i) === k) {
    const m = crfMarksRead(v.id); if (m[i] === st) return; m[i] = st; crfMarksSave(v.id, m); annonce("plan-coche"); return;
  } }
}
/* Chaque fiche peut être marquée « à revoir » ou « faite » (lu par le PDF des étapes à revoir) */
function crfMarksRead(id){ try { return (JSON.parse(localStorage.getItem("kuzushi.crfm") || "{}"))[id] || {}; } catch { return {}; } }
function crfMarksSave(id, o){ try { const all = JSON.parse(localStorage.getItem("kuzushi.crfm") || "{}"); all[id] = o; const ks = Object.keys(all); if (ks.length > 40) ks.slice(0, ks.length - 40).forEach(k => delete all[k]); localStorage.setItem("kuzushi.crfm", JSON.stringify(all)); } catch {} }
/* le titre d'une option sans le nom de son étape devant (« Nord-sud : position intérieure » → « position intérieure ») */
function crfOptTitle(n, base){
  const t = String(n || "").trim(), b = String(base || "").trim();
  if (b && jNorm(t).startsWith(jNorm(b)) && /^\s*[:,–—-]/.test(t.slice(b.length))) { const r = t.slice(b.length).replace(/^\s*[:,–—-]\s*/, ""); if (r.length > 2) return r.replace(/^./, c => c.toUpperCase()); }
  return t;
}
/* ============================== 2.102 : LE FLOWCHART DU COURS ==============================
   Une case = une seule info : une position (où tu en es), une option (ce que tu fais), une réaction (ce qu'il fait),
   ta réponse, une base ou une suite. Chaque flèche relie une case à une seule autre case, depuis son propre point de sortie :
   les flèches ne s'empilent jamais. Une position déjà dessinée n'est pas redessinée : une petite case « Va à … » y renvoie.
   Les cases sont mesurées après l'affichage, puis placées en arbre vertical (chaque suite sous sa case, décalée d'un cran). */
function crfChart(v){
  const fl = crfFlow(v), nodes = [], placed = new Map(), num = new Map();
  let n = 0;
  const mk = (t, o) => { const nd = {id:"x" + (n++), t, kids:[], ...o}; nodes.push(nd); return nd; };
  const isSuite = tx => /^\s*(?:→\s*)?Suite\s*:/i.test(String(tx || ""));
  /* la situation précise d'une option : son « pos » sans la position, et sans ce que toutes les options de la position
     partagent (« Demi-garde, half butterfly, il fait des frames » → « S'il fait des frames » ; « half butterfly » va sous la position) */
  const segs = i => { const b = String(fl.B[i] || "").trim(), p0 = String(crTx(v.ch[i].pos) || "").trim();
    /* un ancien « pos » en phrase (« Tu passes un adversaire assis. ») : on prend la situation que le plan en a tirée */
    const raw = jNorm(p0).startsWith(jNorm(b)) ? p0 : String(fl.S[i] || p0).trim();
    let r = jNorm(raw).startsWith(jNorm(b)) ? raw.slice(b.length) : raw; r = r.replace(/^\s*[,:–—-]\s*/, "");
    return r ? r.split(/\s*,\s*/).map(x => x.trim()).filter(Boolean) : []; };
  const common = is => { const L = is.map(segs); if (!L.length) return 0; let n = 0; while (L.every(x => x[n] && jNorm(x[n]) === jNorm(L[0][n]))) n++; return n; };
  const say = q => { q = String(q || "").trim(); if (q.length < 2 || q.length > 70) return ""; if (/^(?:il|elle)\s/i.test(q)) return "S'il" + q.replace(/^(?:il|elle)/i, ""); return jCap(q); };
  const optOf = new Map();
  const pos = (base, alt) => {
    const g = fl.stageMap.get(base); num.set(base, num.size + 1);
    const nC = common(g.items), sub0 = g.items.length ? segs(g.items[0]).slice(0, nC).join(", ") : "";
    const P = mk("pos", {label:base, base, num:num.get(base), alt:!!alt, sub:sub0.length <= 60 ? jCap(sub0) : ""}); placed.set(base, P);
    (g.notes || []).forEach(i => P.kids.push(mk("base", {label:crfTitle(v.ch[i].n), i})));
    const later = [];
    /* une fiche, une case (deux techniques au début de titre commun ne sont pas des variantes) */
    g.items.forEach(i => {
      const t = crfOptTitle(v.ch[i].n, base), idee = String(crTx(v.ch[i].idee) || "").trim();
      /* un ancien titre écrit comme une situation (« S'il cache ses jambes ») : la situation au-dessus, l'action dans la case */
      const sit = /^(?:s['’]il|si\s|quand\s|lorsqu)/i.test(t) && idee && idee.length <= 120;
      const O = mk("opt", {label:sit ? jCap(idee.replace(/\.$/, "")) : t, is:[i], cond:sit ? t : say(segs(i).slice(nC).join(", "))});
      optOf.set(i, O); P.kids.push(O); later.push(O);
    });
    later.forEach(O => {
      const seen = new Set();
      O.is.forEach(i => {
        const c = v.ch[i];
        (c.react || []).forEach(r => { const tx = crTx(r); if (!tx || isSuite(tx)) return; const z = crfRx(tx); if (!z) return;
          const key = jNorm(z.lui || z.note); if (seen.has(key)) return; seen.add(key);
          if (z.note) { O.kids.push(mk("nx", {label:jCap(z.note), i, pre:"À savoir"})); return; }
          const R = mk("rx", {label:jCap(z.lui), i}); O.kids.push(R);
          const j = crRef(v, i, tx, fl.strict);
          if (j >= 0 && !O.is.includes(j) && !crfIsNote(v.ch[j])) {
            const bj = fl.B[j];
            if (bj && bj !== base && !placed.has(bj) && fl.stageMap.get(bj)?.items.length) R.kids.push(pos(bj));
            else R.kids.push(mk("go", {label:v.ch[j].n, fi:j}));
          } else if (z.moi) R.kids.push(mk("ans", {label:jCap(z.moi), i}));
        });
      });
      const ds = [...new Set(O.is.flatMap(i => fl.dests[i] || []))].filter(d => d !== base && fl.stageMap.get(d)?.items.length);
      ds.forEach(d => O.kids.push(placed.has(d) ? mk("ref", {base:d}) : pos(d)));
      O.is.forEach(i => (v.ch[i].next || []).forEach(r => { const tx = crTx(r); if (!tx || isSuite(tx) || /^\s*D[ée]part\s*:/i.test(tx)) return;
        const k = jNorm(tx); if (seen.has(k)) return; seen.add(k);
        const j = crRef(v, i, tx, fl.strict);
        if (j >= 0 && !O.is.includes(j) && !crfIsNote(v.ch[j])) O.kids.push(mk("go", {label:v.ch[j].n, fi:j, pre:"Ensuite"}));
        else O.kids.push(mk("nx", {label:jCap(tx.replace(/\.$/, "")), i})); }));
    });
    /* une position décrite comme venant d'une autre (anciens cours) : flèche directe de position à position */
    const m = fl.edges.get(base);
    if (m) for (const [b, L] of m) if (!placed.has(b) && L.length && L.every(i => fl.B[i] === b) && fl.stageMap.get(b)?.items.length) P.kids.push(pos(b));
    return P;
  };
  const roots = [];
  (fl.steps || []).filter(s => !s.parent).forEach((s, k) => { if (!placed.has(s.g.base)) roots.push(pos(s.g.base, k > 0)); });
  (fl.steps || []).forEach(s => { if (!placed.has(s.g.base)) roots.push(pos(s.g.base, true)); });
  return {fl, nodes, roots, placed, num, optOf};
}
/* Une réaction, lue strictement : « S'il <ce qu'il fait> : <ce que tu fais> ». Ta réponse n'est que ce qui suit les deux-points
   (« S'il arrache ton bras, puis attaque en kimura » reste entièrement à lui). Une ligne qui ne commence pas par « S'il… »
   n'est pas une réaction : c'est une remarque. */
function crfRx(tx){
  const t = String(tx || "").trim().replace(/\.$/, ""); if (!t) return null;
  if (!/^(?:s['’]ils?\b|si\s|quand\s|lorsqu|if\s)/i.test(t)) return {note:t};
  /* sa réaction, puis la tienne après « : » (ou une virgule, si la suite n'est pas encore lui : « , puis… », « , et… ») */
  let m = t.match(/^(.+?)\s*(?:\s[:—–;→]|[:;→])\s*(.+)$/);
  if (!m) { m = t.match(/^(.+?),\s*(?:alors\s+)?(.+)$/); if (m && /^(?:puis|et|ou|mais|ce qui|qui|pour|en|avec|sans|même|car|donc|tout en|jusqu|alors qu|parce|il|elle|ses?|sa|son|leurs?|presque|surtout|souvent|comme|à|au|aux|dans|sur|sous|par|de|du|des|d|les?|la|l|une?|ce|cette|ces|tes?|ta|ton|mes?|ma|mon|si|quand|lorsqu)\b/i.test(m[2])) m = null; }
  const a = m ? m[1] : t, b = m ? m[2].trim() : "";
  const lui = a.replace(/^(?:s['’]ils?|si\s+(?:il|elle|ils|l['’]adversaire|ton\s+partenaire|ton\s+adversaire)|quand\s+(?:il|elle|l['’]adversaire)|lorsqu['’](?:il|elle))\s+/i, "").replace(/[,;]$/, "").trim();
  return lui ? {lui, moi:b.replace(/^(?:tu|on)\s+/i, "")} : {note:t};
}
/* Ce que le plan sait de chaque option : son nom, sa situation, où elle mène, les réactions et les suites (lu par plan.js) */
function cxData(v, ch){
  const fl = ch.fl, lab = i => crfTitle(ch.optOf.get(i)?.label || v.ch[i].n), cond = i => ch.optOf.get(i)?.cond || "";
  const opts = b => (fl.stageMap.get(b)?.items || []).filter(i => !crfIsNote(v.ch[i]));
  const ok = b => fl.stageMap.has(b); /* 2.119 : une position d'arrivée (sans option à elle) est une vraie case */
  const dests = i => (fl.dests[i] || []).filter(b => ok(b) && b !== fl.B[i]);
  /* où mène une position : par ses options, ou par la position décrite (anciens cours) */
  const outs = b => { const m = new Map(); opts(b).forEach(i => dests(i).forEach(d => { if (!m.has(d)) m.set(d, []); m.get(d).push(i); }));
    const E = fl.edges.get(b); if (E) for (const [d, L] of E) if (ok(d) && d !== b && !m.has(d) && L.length && L.every(i => fl.B[i] === d)) m.set(d, []); return m; };
  const ins = b => v.ch.map((c, i) => i).filter(i => !crfIsNote(v.ch[i]) && fl.B[i] !== b && dests(i).includes(b));
  const isSuite = tx => /^\s*(?:→\s*)?(?:Suite|D[ée]part)\s*:/i.test(String(tx || ""));
  const rxs = i => { const seen = new Set(); return (v.ch[i].react || []).map(crTx).filter(tx => tx && !isSuite(tx)).map(tx => { const z = crfRx(tx); if (!z) return null;
    const key = jNorm(z.lui || z.note); if (seen.has(key)) return null; seen.add(key);
    const j = crRef(v, i, tx, fl.strict); return {...z, j:j >= 0 && j !== i && !crfIsNote(v.ch[j]) ? j : -1}; }).filter(Boolean); };
  const nexts = i => (v.ch[i].next || []).map(crTx).filter(tx => tx && !isSuite(tx)).map(tx => { const j = crRef(v, i, tx, fl.strict); return {tx:tx.replace(/\.$/, ""), j:j >= 0 && j !== i && !crfIsNote(v.ch[j]) ? j : -1}; });
  return {fl, lab, cond, opts, dests, outs, ins, rxs, nexts, num:b => ch.num.get(b) || ""};
}
/* 2.99 : une réaction propre, écrite « S'il … : … » (ou « Si l'adversaire … », « Quand il … ») et courte.
   Les anciennes lignes comme « Le principal danger : il essaie… » ou « Contre des adversaires plus forts… » restent dans la fiche. */
function crfRxClean(tx){
  const t = String(tx || "").trim();
  if (!/^(?:s['’]il|s['’]ils|si\s+(?:l['’]adversaire|il|ton\s+adversaire|ton\s+partenaire)|quand\s+(?:il|l['’]adversaire))\b/i.test(t)) return null;
  const z = crSplit(t); if (!z.lui) return null;
  const lui = jClean(z.lui, "lui"); if (!lui || lui.length > 80 || /^[A-ZÀ-Ý]/.test(lui) && !/^(?:S['’]il|Il)\b/.test(lui)) return null;
  return {lui, moi:z.moi ? jClean(z.moi, "moi") : ""};
}
quand("fiche-statut", (k, st) => { if (st === "maitrise" || st === "retravailler") crfAutoMark(k, st === "maitrise" ? "done" : "rev"); });
