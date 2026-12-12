"use strict";
/* ============================== PROGRESSION DU COMBATTANT (2.68, refaite en 2.69) ==============================
   Un combat passe d'une position à l'autre : ton A-game est un dessin de 14 positions (dessus, dessous, debout), et
   chacune de tes techniques est une flèche d'une position de départ à une position d'arrivée.
   La boucle : sparring express → chantier (une situation où ça coince, ou une technique à faire passer) → séance
   positionnelle (tirée de tes techniques et des fiches de l'École) dont tu notes le résultat → nouvelle mesure.
   Un seul « travail en cours » : chantiers, cours travaillé, point à tester ce soir ; sur Aujourd'hui et avant le cours.
   Données :
   - séance tapis : d.sp = {ok:[id de technique], ko:[clé de KO], sub:[…], subd:[…], lvl:"+"|"="|"-"}
   - P().chant : [{id, k (clé de KO, ou "t:" + id de technique), from, closed, end}] (3 ouverts au plus)
   - P().focus : {v (cours), since} ; P().drl : [{d, k (séance positionnelle), n (départs), ok (réussis)}]
   - technique : from et to (positions), pos (l'ancien nom de position, gardé pour le reste de l'app), src:{v, c, n} */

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
const NODEW = [["jambes", /ashi|heel ?hook|clé de (cheville|pied|genou)|toe ?hold|kneebar|leg ?lock|saddle|50.?50|inside sankaku|leg entangle/i],
  ["sdos", /dos pris|back escape|sortie (du|de) dos|défense du dos|back defen/i],
  ["smontee", /sous la montée|mount escape|sortie de (la )?montée/i],
  ["scote", /sous le côté|side ?control escape|sortie (du|de) côté|sortie de side|bottom side/i],
  ["dos", /\bdos\b|back ?take|back control|rear naked|body ?triangle|seat ?belt/i],
  ["montee", /montée|\bmount\b/i],
  ["cote", /\bcôté\b|side ?control|north.?south|nord.?sud|kesa|knee on belly|genou sur le ventre/i],
  ["sademi", /passage de (la )?demi|half ?guard pass|contre la demi|face à la demi|au.?dessus de (la )?demi|top half/i],
  ["demi", /demi.?garde|half ?guard|lockdown|knee ?shield|z.?guard/i],
  ["gardef", /garde fermée|closed guard/i],
  ["sagarde", /passage|passer|guard pass|toreando|knee ?cut|leg ?drag|smash|over.?under|body ?lock|stack/i],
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

/* ---------- Là où ça coince (sparring express) ---------- */
const KO = [
  ["sol", "Mis au sol", "debout", {dep:"Debout, face à face, prises libres", toi:"ne pas tomber : sprawl, cadre, retrouver les prises", lui:"t'amener au sol"}],
  ["passe", "Garde passée", "garde", {dep:"Toi en garde ouverte, lui debout ou à genoux", toi:"garder : cadres, pieds sur les hanches, recomposer", lui:"passer et tenir 3 secondes"}],
  ["demi", "Écrasé en demi-garde", "demi", null],
  ["cote", "Coincé sous le côté", "scote", null],
  ["mont", "Coincé sous la montée", "smontee", null],
  ["dos", "Dos pris", "sdos", null],
  ["jambes", "Pris aux jambes", "jambes", {dep:"Lui en ashi garami sur une de tes jambes", toi:"cacher le talon, dégager la jambe ou passer", lui:"finir la clé"}],
  ["passer", "Pas réussi à passer", "sagarde", null],
  ["gardef", "Bloqué dans sa garde fermée", "sagarde", {dep:"Toi dans sa garde fermée", toi:"posture, ouvrir la garde, commencer à passer", lui:"casser ta posture, renverser ou soumettre"}],
  ["finir", "Pas réussi à finir", "sub", null]
];
const KOK = Object.fromEntries(KO.map(([k, n, p, d]) => [k, {k, n, node:p, d:d || NODE[p].d}]));
const SUBS = ["Étranglement arrière", "Guillotine", "Triangle", "Clé de bras", "Kimura", "D'Arce", "Col ou Ezékiel", "Clé de cheville", "Heel hook", "Autre"];
const SUB2KO = {"Étranglement arrière":"dos", "Clé de cheville":"jambes", "Heel hook":"jambes"};

/* ---------- Sparring : journaux et preuves ---------- */
const spLogs = (from, to) => allLogs().filter(l => l.sp && S(l.kind)?.type === "combat" && (!from || l.date >= from) && (!to || l.date <= to));
const spHas = sp => !!(sp && (sp.ok?.length || sp.ko?.length || sp.sub?.length || sp.subd?.length || sp.lvl));
/* Une technique : les jours où elle a marché (sparring express ou « à tester » de sa fiche, un jour ne compte qu'une fois).
   Prouvée : 2 jours dont un contre un partenaire au moins de ton niveau, ou 3 jours. Déclarée réussie avant le suivi : prouvée,
   jamais « à reprendre » faute de preuve ; à reprendre seulement si sa dernière réussite notée date de plus de 6 semaines. */
function tEv(t){
  const from = addDays(today(), -41), D = new Map();
  allLogs().forEach(l => { if (l.sp?.ok?.includes(t.id)) D.set(l.date, (D.get(l.date) || 0) | (l.sp.lvl === "+" || l.sp.lvl === "=" ? 2 : 1)); });
  if (t.src) Object.entries(typeof vtRes === "function" ? vtRes() : {}).forEach(([d, r]) => { if (r.v === t.src.v && r.c === t.src.c && r.r === "ok") D.set(d, (D.get(d) || 0) | 1); });
  const days = [...D.keys()].sort(), last = days[days.length - 1] || null, rec = days.filter(d => d >= from), ok = rec.length, strong = rec.filter(d => D.get(d) & 2).length;
  const drill = allLogs().some(l => l.date >= from && l.techs?.includes(t.id));
  const proven = ok >= 3 || (ok >= 2 && strong >= 1);
  const lvl = proven ? "prouvee" : t.status === "sparring" ? (!last || last >= from ? "prouvee" : "rouille") : t.status === "drill" || drill || ok ? "drill" : "decouverte";
  return {ok, strong, last, lvl, decl:t.status === "sparring" && !last};
}
const TLV = {prouvee:["Prouvée en sparring", "var(--tapis)"], drill:["En drill", "var(--cardio)"], decouverte:["Découverte", "var(--ink3)"], rouille:["À reprendre", "var(--warn)"]};
const pgRusty = t => tEv(t).lvl === "rouille";
const pl = (n, w) => `${n} ${w}${n > 1 ? "s" : ""}`;
const evTxt = e => `${TLV[e.lvl][0]}${e.decl ? " (avant le suivi)" : ""}${e.ok ? ` · ${e.ok} jour${e.ok > 1 ? "s" : ""} en 6 semaines${e.strong ? `, dont ${e.strong} contre plus fort ou égal` : ""}` : ""}`;

/* ---------- Chantiers : une situation (KO) ou une technique ("t:<id>") ---------- */
const chOpen = () => (P().chant || []).filter(c => !c.closed);
const chTech = c => c.k.startsWith("t:") ? techOf(c.k.slice(2)) : null;
const chName = c => { const t = chTech(c); return t ? `Faire passer « ${t.n} »` : KOK[c.k]?.n || "Chantier"; };
const chNode = c => { const t = chTech(c); return t ? t.from : KOK[c.k]?.node; };
function chSuggest(){
  if (chOpen().length >= 3) return null; const L = spLogs(addDays(today(), -20)), cnt = {};
  L.forEach(l => { (l.sp.ko || []).forEach(k => (cnt[k] ||= new Set()).add(l.date)); (l.sp.subd || []).forEach(s => { const k = SUB2KO[s]; if (k) (cnt[k] ||= new Set()).add(l.date); }); });
  const open = new Set(chOpen().map(c => c.k)), no = P().chNo || {};
  const best = Object.entries(cnt).filter(([k, s]) => s.size >= 2 && !open.has(k) && KOK[k] && !(no[k] && no[k] > addDays(today(), -21))).sort((a, b) => b[1].size - a[1].size)[0];
  return best ? {k:best[0], n:best[1].size} : null;
}
/* Sur 4 semaines contre les 4 d'avant : combien de séances notées où ça a coincé (ou où la technique a marché) */
function chRate(c, end = today()){
  const t = chTech(c), hit = l => t ? l.sp.ok?.includes(t.id) : (l.sp.ko?.includes(c.k) || (l.sp.subd || []).some(s => SUB2KO[s] === c.k));
  const now = spLogs(addDays(end, -27), end).filter(l => spHas(l.sp)), was = spLogs(addDays(end, -55), addDays(end, -28)).filter(l => spHas(l.sp));
  return {n:now.length, hit:now.filter(hit).length, pn:was.length, phit:was.filter(hit).length, good:!!t};
}
function chLine(c){
  const r = chRate(c);
  if (r.n < 2) return "Note tes sparrings pour le mesurer";
  const now = r.hit / r.n, was = r.pn >= 2 ? r.phit / r.pn : null, d = was == null ? 0 : now - was;
  const tr = was == null ? "" : Math.abs(d) <= .1 ? " · stable" : (d < 0) !== r.good ? " · ça s'améliore" : " · ça empire";
  return `${r.good ? "Réussie" : "Coincé"} ${r.hit} séance${r.hit > 1 ? "s" : ""} sur ${r.n} ces 4 semaines${was != null ? ` (avant : ${r.phit} sur ${r.pn})` : ""}${tr}`;
}
const drlOf = k => (P().drl || []).filter(x => x.k === k).sort((a, b) => a.d < b.d ? -1 : 1);
const drlLine = k => { const L = drlOf(k).slice(-3); return L.length ? "Séances positionnelles : " + L.map(x => `${x.ok}/${x.n}`).join(" → ") : ""; };
const chDrill = c => chTech(c) ? "n:" + chTech(c).from : "ch:" + c.k;
function chCard(c){
  const r = chRate(c), better = r.pn >= 2 && r.n >= 3 && (r.good ? r.hit / r.n > r.phit / r.pn + .1 : r.hit / r.n < r.phit / r.pn - .1), dl = drlLine(chDrill(c));
  return `<div class="pg-ch"><span class="eyebrow">Chantier depuis le ${esc(fmtDate(c.from, {day:"numeric", month:"long"}))}</span><b>${esc(chName(c))}</b><p class="small">${esc(chLine(c))}${dl ? `<br>${esc(dl)}` : ""}</p>
    <div class="row pg-ch-a"><button class="btn sm sec" data-act="pg-drill" data-k="${esc(chDrill(c))}">Séance positionnelle</button><button class="linkbtn" data-act="pg-ch-close" data-k="${c.id}">${better ? "C'est réglé" : "Fermer"}</button></div></div>`;
}

/* ---------- Le cours que tu travailles ---------- */
/* Un cours refait garde son ancien identifiant dans P().valias : on le retrouve quand même */
const vidAny = id => vidOf(id) || VIDEOS.find(v => (P().valias || {})[v.id] === id) || null;
const focusV = () => { const f = P().focus; return f ? vidAny(f.v) : null; };
const ficheIdx = (v, src) => { const i = v.ch.findIndex(c => c.n === src.n); return i >= 0 ? i : v.ch[src.c] ? src.c : -1; };
const techSrc = t => { const v = t?.src && vidAny(t.src.v); const i = v ? ficheIdx(v, t.src) : -1; return v && i >= 0 ? {v, i} : null; };
const techOfFiche = (v, i) => techs().find(t => t.src && (t.src.v === v.id || (P().valias || {})[v.id] === t.src.v) && (t.src.n === v.ch[i]?.n || (!v.ch.some(c => c.n === t.src.n) && t.src.c === i)));
function courseState(v){
  const R = v.ch.map((c, i) => { const k = fkey(v, i), st = vkStatus(k), t = techOfFiche(v, i), e = t ? tEv(t) : null, vt = typeof vtStats === "function" ? vtStats(v.id, i) : {ok:0};
    return {c, i, st, t, lvl:e?.lvl || (vt.ok >= 2 ? "prouvee" : st === "maitrise" ? "drill" : st === "apprendre" ? null : "decouverte"), node:t?.from || nodeFiche(c) || nodeGuess(v.n)}; });
  return {R, seen:R.filter(x => x.st !== "apprendre").length, m:R.filter(x => x.st === "maitrise").length, pr:R.filter(x => x.lvl === "prouvee").length, n:R.length};
}
function courseDrill(v){
  const R = courseState(v).R, cand = R.filter(x => x.st !== "apprendre" && x.lvl !== "prouvee"), L = cand.length ? cand : R.filter(x => x.lvl !== "prouvee");
  if (!L.length) return null; const by = {};
  L.forEach(x => (by[x.node || "garde"] ||= []).push(x));
  const [node, F] = Object.entries(by).sort((a, b) => b[1].length - a[1].length)[0];
  return {node, F:F.slice(0, 3), v};
}
/* Les fiches de l'École qui partent d'une position (celles du cours travaillé d'abord, puis celles déjà vues) */
function nodeFiches(node, max = 4){
  const out = [], fv = focusV();
  [fv, ...VIDEOS.filter(v => v !== fv)].filter(Boolean).forEach(v => v.ch.forEach((c, i) => { if (nodeFiche(c) === node && (v === fv || vkStatus(fkey(v, i)) !== "apprendre")) out.push([v.id, i, c.n]); }));
  return out.slice(0, max);
}

/* ---------- Séances positionnelles : construites, puis notées ---------- */
function drillVol(){ const e = typeof ygState === "function" ? ygState()?.etat : null; return e === "recup" ? "3 rounds de 2 min, sans forcer" : e === "allege" ? "4 rounds de 2 min" : "5 rounds de 3 min"; }
const ord = {prouvee:0, drill:1, rouille:2, decouverte:3};
const optsFrom = node => techs().filter(t => t.from === node).map(t => [t, tEv(t)]).sort((a, b) => ord[a[1].lvl] - ord[b[1].lvl]);
function drillOf(id){
  const [kind, key] = [id.slice(0, id.indexOf(":")), id.slice(id.indexOf(":") + 1)];
  if (kind === "ch") { const K = KOK[key]; if (!K) return null; return {id, t:K.n, why:"Ton chantier", node:K.node, ...K.d}; }
  if (kind === "n") { const N = NODE[key]; if (!N) return null; return {id, t:N.n, why:"Depuis cette position", node:key, ...N.d}; }
  if (kind === "c") { const v = vidAny(key), cd = v && courseDrill(v); if (!cd) return null; const N = NODE[cd.node] || NODE.garde;
    return {id, t:`${N.n} · ${v.n}`, why:"Le cours que tu travailles", node:cd.node, ...N.d, toi:`placer ${cd.F.map(x => `« ${x.c.n} »`).join(" ou ")} ; sinon, ${N.d.toi}`,
      test:cd.F.map(x => x.c.test).filter(Boolean)[0] || "", fiches:cd.F.map(x => [v.id, x.i, x.c.n])}; }
  return null;
}
function drills(){
  const ids = [...chOpen().map(chDrill)], fv = focusV(); if (fv && courseDrill(fv)) ids.push("c:" + fv.id);
  return [...new Set(ids)].map(drillOf).filter(Boolean);
}
function drillHtml(d, j){
  const O = optsFrom(d.node).slice(0, 4), F = d.fiches || nodeFiches(d.node, 3), H0 = drlOf(d.id).slice(-3);
  return `<div class="pg-dr"><span class="eyebrow">${esc(d.why)}</span><b>${esc(d.t)}</b>
    <dl><dt>Départ</dt><dd>${esc(d.dep)}</dd><dt>Toi</dt><dd>${esc(d.toi)}</dd><dt>Partenaire</dt><dd>${esc(d.lui)}</dd><dt>Volume</dt><dd>${esc(drillVol())}. À chaque fin d'action, on repart de la position.</dd></dl>
    ${d.test ? `<p class="small"><b>À tenter :</b> ${esc(d.test)}</p>` : ""}
    ${O.length ? `<p class="small pg-o"><b>Tes options d'ici :</b> ${O.map(([t, e]) => `<button class="linkbtn" data-act="tech-edit" data-k="${t.id}">${esc(t.n)}</button> <i style="--k:${TLV[e.lvl][1]}"></i>`).join(" · ")}</p>` : ""}
    ${F.length ? `<div class="pg-fl"><span class="small">Fiches :</span>${F.map(([vid, i, n]) => `<button class="linkbtn" data-act="go" data-tab="ecole" data-sub="fiche:${esc(vid)}:${i}">${esc(n)}</button>`).join("")}</div>` : ""}
    <div class="pg-log"><span class="small">Après la séance : sur combien de départs, combien de réussis ?</span>
      <div class="row"><input class="input" id="drl-n-${j}" inputmode="numeric" placeholder="Départs" aria-label="Départs"><input class="input" id="drl-ok-${j}" inputmode="numeric" placeholder="Réussis" aria-label="Réussis"><button class="btn sm" data-act="pg-drl" data-k="${esc(d.id)}" data-v="${j}">Noter</button></div>
      ${H0.length ? `<span class="small">Dernières fois : ${H0.map(x => `${x.ok}/${x.n} le ${esc(fmtDate(x.d, {day:"numeric", month:"short"}))}`).join(" · ")}</span>` : ""}</div></div>`;
}
function drillSheet(id){
  const D = id ? [drillOf(id)].filter(Boolean) : drills();
  openSheet(`<h2>Séance${D.length > 1 ? "s" : ""} positionnelle${D.length > 1 ? "s" : ""}</h2><p class="small">Une position de départ, un but pour chacun, et on recommence. Note combien de départs tu as réussis : c'est la mesure la plus honnête de ta progression.</p>
    ${D.length ? D.map(drillHtml).join("") : `<p class="small">Ouvre un chantier ou choisis un cours à travailler : les séances se construisent à partir de là.</p>`}`);
}

/* ---------- Ton travail en cours (Aujourd'hui, avant le cours, École, A-game) ---------- */
function pgWork(where){
  const C = chOpen(), v = focusV(), g = typeof goalNow === "function" ? goalNow() : null, T = typeof VT === "function" ? VT() : null, vtc = typeof vtCard === "function" ? vtCard(wday()) : "", L = drills();
  if (!C.length && !v && !g && !T) return where === "before" ? `<div class="bc-sec pg-w0"><span class="eyebrow">Ton travail en cours</span><p class="small">Rien pour l'instant. Note ton sparring après le cours : quand une situation revient, Tako te propose d'en faire un chantier. Ou choisis un cours à travailler dans l'École.</p></div>` : "";
  const tv = T && !vtc ? vidOf(T.v)?.ch[T.c] : null;
  return `<div class="${where === "before" ? "bc-sec" : "card"} pg-w"><div class="row" style="justify-content:space-between;flex-wrap:nowrap"><span class="eyebrow">Ton travail en cours</span><button class="linkbtn" data-act="go" data-tab="ecole" data-sub="techniques">Mon A-game</button></div>
    ${C.map(c => `<div class="pg-q"><b>${esc(chName(c))}</b><span>${esc(chLine(c))}</span></div>`).join("")}
    ${v ? `<button class="pg-q pg-qb" data-act="go" data-tab="ecole" data-sub="video:${esc(v.id)}"><b>Cours : ${esc(v.n)}</b><span>${(s => `${s.seen} fiche${s.seen > 1 ? "s" : ""} vue${s.seen > 1 ? "s" : ""} sur ${s.n} · ${pl(s.pr, "prouvée")} en sparring`)(courseState(v))}</span></button>` : ""}
    ${vtc ? `<div class="pg-vt">${vtc}</div>` : tv?.test ? `<div class="pg-q"><b>À tester au prochain cours</b><span>${esc(tv.test)}</span></div>` : ""}
    ${g && typeof goalCard === "function" ? `<div class="pg-g0">${goalCard(true)}</div>` : ""}
    ${L.length ? `<button class="btn sm block sec" style="margin-top:8px" data-act="pg-drill">Séance${L.length > 1 ? "s" : ""} positionnelle${L.length > 1 ? "s" : ""} (${L.length})</button>` : ""}</div>`;
}

/* ---------- Sparring express ---------- */
function spCard(x, d){
  const sp = d.sp || {}, has = (a, v) => (sp[a] || []).includes(v), open = new Set(chOpen().map(c => c.k)), from = addDays(today(), -41);
  if (x.mode === "technique" && !spHas(sp) && !state.spOpen) return `<button class="btn block line pg-sp0" data-act="pg-sp-open">Il y a eu du sparring ? Note-le</button>`;
  const T = techs().filter(t => t.disc === "both" || t.disc === x.disc), fv = focusV(), score = t => (chOpen().some(c => c.k === "t:" + t.id) ? 8 : 0) + (fv && t.src?.v === fv.id ? 4 : 0)
    + (allLogs().some(l => l.date >= from && l.sp?.ok?.includes(t.id)) ? 2 : 0) + ((d.techs || []).includes(t.id) ? 3 : 0) + (has("ok", t.id) ? 20 : 0);
  const TS = T.map(t => [t, score(t)]).sort((a, b) => b[1] - a[1] || (a[0].updated < b[0].updated ? 1 : -1)).map(z => z[0]), shownT = state.spAll ? TS : TS.slice(0, 8);
  const usedKo = new Set(spLogs(from).flatMap(l => l.sp.ko || [])), KS = [...KO].sort((a, b) => (has("ko", b[0]) * 4 + open.has(b[0]) * 2 + usedKo.has(b[0])) - (has("ko", a[0]) * 4 + open.has(a[0]) * 2 + usedKo.has(a[0]))), shownK = state.spKo ? KS : KS.slice(0, 6);
  const chip = (a, v, l, on, mark) => `<button class="chip${mark ? " pg-mk" : ""}" data-act="pg-sp" data-f="${a}" data-v="${esc(v)}" aria-pressed="${on}">${esc(l)}</button>`;
  const sug = chSuggest(), ns = (sp.sub || []).length, nd = (sp.subd || []).length;
  return `<div class="card pg-sp"><h3 class="h3">Sparring</h3><p class="small">Quelques secondes après le cours : c'est ce qui mesure tes progrès.</p>
    <div class="field"><label>Surtout contre</label>${seg("pg-lvl", sp.lvl || "", [["+", "Plus fort"], ["=", "Même niveau"], ["-", "Moins fort"]])}</div>
    <div class="field"><label>Ça a marché</label>${TS.length ? `<div class="chips">${shownT.map(t => chip("ok", t.id, t.n, has("ok", t.id), chOpen().some(c => c.k === "t:" + t.id))).join("")}${TS.length > 8 && !state.spAll ? `<button class="chip" data-act="pg-sp-all">${TS.length - 8} autres</button>` : ""}<button class="chip" data-act="tech-new" data-v="link">${I.add}Technique</button></div>` : `<p class="small" style="margin:0">Ajoute tes techniques (depuis une fiche, ou ${`<button class="linkbtn" data-act="tech-new" data-v="link">ici</button>`}) pour les cocher quand elles marchent.</p>`}</div>
    <div class="field"><label>Ça a coincé</label><div class="chips">${shownK.map(([k, n]) => chip("ko", k, n, has("ko", k), open.has(k))).join("")}${!state.spKo ? `<button class="chip" data-act="pg-sp-ko">Autres</button>` : ""}</div></div>
    <details class="pg-subs"${ns + nd || state.pgSubs ? " open" : ""}><summary>Soumissions${ns + nd ? ` · ${ns} réussie${ns > 1 ? "s" : ""}, ${nd} subie${nd > 1 ? "s" : ""}` : ""}</summary>
    <div class="field"><label>J'ai soumis avec</label><div class="chips">${SUBS.map(s => chip("sub", s, s, has("sub", s))).join("")}</div></div>
    <div class="field"><label>Soumis par</label><div class="chips">${SUBS.map(s => chip("subd", s, s, has("subd", s))).join("")}</div></div></details>
    ${sug ? `<div class="note pg-sug"><b>${esc(KOK[sug.k].n)}</b> : ${sug.n} séances en 3 semaines. En faire un chantier ? Tu auras une séance positionnelle pour ça, et la mesure semaine après semaine.
      <div class="row" style="margin-top:8px"><button class="btn sm" data-act="pg-ch-new" data-k="${sug.k}">En faire un chantier</button><button class="linkbtn" data-act="pg-ch-no" data-k="${sug.k}">Pas maintenant</button></div></div>` : ""}</div>`;
}
function spToggle(x, f, v){
  const d = getLog(wday(), x.id) || {kind:x.id, date:wday()}, sp = d.sp = {...(d.sp || {})};
  if (f === "lvl") sp.lvl = sp.lvl === v ? "" : v;
  else { const s = new Set(sp[f] || []); s.has(v) ? s.delete(v) : s.add(v); sp[f] = [...s]; }
  putLog(d);
  (f === "ok" ? [techOf(v)] : f === "lvl" ? (sp.ok || []).map(techOf) : []).forEach(t => { if (t && t.status !== "sparring" && tEv(t).lvl === "prouvee") { t.status = "sparring"; t.updated = today(); persist(); toast(`« ${t.n} » est prouvée en sparring.`); } });
}

/* ---------- École : « Je travaille ce cours », fiche → technique ---------- */
function pgCourse(v){
  if (P().focus?.v !== v.id && focusV() !== v) return `<button class="btn block line pg-fo" data-act="pg-focus" data-k="${esc(v.id)}">${I.bolt}Je travaille ce cours</button>`;
  const s = courseState(v), cd = courseDrill(v), by = {};
  s.R.forEach(x => (by[x.node || "?"] ||= []).push(x));
  return `<div class="card pg-co"><div class="row" style="justify-content:space-between;flex-wrap:nowrap"><span class="eyebrow">Tu travailles ce cours</span><button class="linkbtn" data-act="pg-focus" data-k="${esc(v.id)}">Arrêter</button></div>
    <div class="pg-nums"><span><b>${s.seen}</b>vue${s.seen > 1 ? "s" : ""}</span><span><b>${s.m}</b>maîtrisée${s.m > 1 ? "s" : ""}</span><span><b>${s.pr}</b>prouvée${s.pr > 1 ? "s" : ""} en sparring</span><span><b>${s.n}</b>fiche${s.n > 1 ? "s" : ""}</span></div>
    <div class="pg-pos">${Object.entries(by).map(([k, L]) => `<div><small>${esc(nodeN(k))}</small><span>${L.map(x => `<i title="${esc(x.c.n)}" style="--k:${x.lvl ? TLV[x.lvl][1] : "var(--line)"}"></i>`).join("")}</span></div>`).join("")}</div>
    ${cd ? `<button class="btn sm block" style="margin-top:10px" data-act="pg-drill" data-k="c:${esc(v.id)}">Séance positionnelle : ${esc(nodeN(cd.node))}</button>` : `<p class="small">Toutes les fiches de ce cours sont prouvées en sparring. Choisis-en un autre.</p>`}</div>`;
}
function pgFicheTech(v, i){
  const t = techOfFiche(v, i);
  if (t) { const e = tEv(t); return `<button class="pg-ft" data-act="tech-edit" data-k="${t.id}"><i style="--k:${TLV[e.lvl][1]}"></i><span><b>Dans ton A-game</b><small>${esc(nodeN(t.from))} → ${esc(nodeN(t.to))} · ${esc(TLV[e.lvl][0])}</small></span>${I.chev}</button>`; }
  return `<button class="btn sm block sec pg-ft-add" data-act="pg-fiche-tech" data-k="${esc(v.id)}" data-v="${i}">${I.add}Ajouter à mon A-game</button>`;
}
function ficheToTech(vid, i){
  const v = vidOf(vid), c = v?.ch[i]; if (!c || techOfFiche(v, i)) return;
  const disc = /no.?gi|grappling/i.test(v.disc || "") ? "nogi" : /jjb|\bgi\b|kimono/i.test(v.disc || "") ? "jjb" : "both";
  const from = nodeFiche(c) || nodeGuess(v.n) || "garde", to = toGuess(c.n) || toGuess(c.idee) || (c.next?.length ? nodeGuess(c.next[0]) : null);
  const t = {id:uid("tech"), created:today(), updated:today(), n:String(c.n).slice(0, 60), from, to:to && to !== from ? to : null, pos:NODE2POS[from], disc, status:"decouverte", review:true, video:null, note:"", src:{v:v.id, c:i, n:c.n}};
  DB.techs.push(t); persist(); render(); toast(`« ${t.n} » ajoutée : ${nodeN(t.from)} → ${nodeN(t.to)}.`, "Corriger", () => techSheet(t), 6000);
}

/* ---------- L'A-game : le dessin ---------- */
const GW = 360, GX = {1:[180], 3:[62, 180, 298]}, gy = r => 26 + r * 66, NW = 106, NH = 34;
function gPos(){ const P0 = {}, rows = {}; NODES.forEach(([k, , r]) => (rows[r] ||= []).push(k)); Object.entries(rows).forEach(([r, ks]) => ks.forEach((k, i) => { P0[k] = [(GX[ks.length] || GX[3])[i], gy(+r)]; })); return P0; }
function gEdge(a, b, bend){
  const [x1, y1] = a, [x2, y2] = b, dx = x2 - x1, dy = y2 - y1, L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L;
  const cx = (x1 + x2) / 2 + nx * bend, cy = (y1 + y2) / 2 + ny * bend;
  const cut = (x, y, tx, ty) => { const ux = tx - x, uy = ty - y, s = Math.min((NW / 2 + 3) / Math.abs(ux || 1e-6), (NH / 2 + 3) / Math.abs(uy || 1e-6)); return [x + ux * Math.min(s, 1), y + uy * Math.min(s, 1)]; };
  const [sx, sy] = cut(x1, y1, cx, cy), [ex, ey] = cut(x2, y2, cx, cy);
  return {d:`M${sx.toFixed(1)},${sy.toFixed(1)} Q${cx.toFixed(1)},${cy.toFixed(1)} ${ex.toFixed(1)},${ey.toFixed(1)}`, mx:(sx + 2 * cx + ex) / 4, my:(sy + 2 * cy + ey) / 4};
}
function agSvg(){
  const T = techs(), Pn = gPos(), E = {}, ko = koByNode();
  T.forEach(t => { if (!t.from || !t.to || t.from === t.to || !NODE[t.from] || !NODE[t.to]) return; const k = t.from + ">" + t.to, e = tEv(t); const x = E[k] ||= {a:t.from, b:t.to, n:0, lvl:"decouverte"}; x.n++; if (ord[e.lvl] < ord[x.lvl]) x.lvl = e.lvl; });
  const exits = k => Object.values(E).filter(e => e.a === k), proven = k => exits(k).some(e => e.lvl === "prouvee");
  const LC = {prouvee:"var(--tapis)", drill:"var(--cardio)", rouille:"var(--warn)", decouverte:"var(--ink3)"};
  const edges = Object.values(E).map((e, i) => { const back = E[e.b + ">" + e.a], g = gEdge(Pn[e.a], Pn[e.b], back ? 16 : (i % 2 ? 12 : -12));
    return `<path d="${g.d}" class="pg-e ${e.lvl}" style="stroke:${LC[e.lvl]}" marker-end="url(#pg-a-${e.lvl})"/>${e.n > 1 ? `<text x="${g.mx.toFixed(0)}" y="${(g.my + 4).toFixed(0)}" class="pg-en">${e.n}</text>` : ""}`; }).join("");
  const nodes = NODES.map(([k, n, , s]) => { const [x, y] = Pn[k], st = k === "sub" ? "goal" : proven(k) ? "ok" : exits(k).length ? "some" : "none";
    return `<g class="pg-n ${s} ${st}" data-act="pg-node" data-k="${k}" role="button" tabindex="0" aria-label="${esc(n)}"><rect x="${x - NW / 2}" y="${y - NH / 2}" width="${NW}" height="${NH}" rx="10"/><text x="${x}" y="${y + 4}">${esc(n)}</text>
      ${ko[k] ? `<circle cx="${x + NW / 2 - 4}" cy="${y - NH / 2 + 2}" r="9" class="pg-kb"/><text x="${x + NW / 2 - 4}" y="${y - NH / 2 + 6}" class="pg-kt">${ko[k]}</text>` : ""}</g>`; }).join("");
  const mk = Object.entries(LC).map(([k, c]) => `<marker id="pg-a-${k}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" style="fill:${c}"/></marker>`).join("");
  return `<svg class="pg-g" viewBox="0 0 ${GW} ${gy(5) + 26}" role="img" aria-label="Ton A-game : positions et techniques qui les relient"><defs>${mk}</defs>
    <text x="4" y="${gy(1) - 22}" class="pg-zone">Dessus</text><text x="4" y="${gy(4) - 22}" class="pg-zone">Dessous</text>${edges}${nodes}</svg>`;
}
/* Combien de fois ça a coincé dans chaque position ces 4 semaines (KO et soumissions subies) */
function koByNode(){ const o = {}; spLogs(addDays(today(), -27)).forEach(l => { (l.sp.ko || []).forEach(k => { const n = KOK[k]?.node; if (n) o[n] = (o[n] || 0) + 1; }); (l.sp.subd || []).forEach(s => { const n = KOK[SUB2KO[s]]?.node; if (n) o[n] = (o[n] || 0) + 1; }); }); return o; }
function subStats(){
  const from = addDays(today(), -55), a = {}, b = {}; spLogs(from).forEach(l => { (l.sp.sub || []).forEach(s => a[s] = (a[s] || 0) + 1); (l.sp.subd || []).forEach(s => b[s] = (b[s] || 0) + 1); });
  const top = o => Object.entries(o).sort((x, y) => y[1] - x[1]).slice(0, 3);
  return {a:top(a), b:top(b)};
}
function renderAgame(){
  const T = techs(), E = new Map(T.map(t => [t.id, tEv(t)])), ko = koByNode(), L = spLogs(addDays(today(), -27)).filter(l => spHas(l.sp));
  const nP = [...E.values()].filter(e => e.lvl === "prouvee").length;
  const holes = NODES.filter(([k]) => k !== "sub" && !T.some(t => t.from === k && t.to && E.get(t.id).lvl === "prouvee")).map(([k]) => k).sort((a, b) => (ko[b] || 0) - (ko[a] || 0)).filter(k => ko[k] || NODE[k].s === "bot" || NODE[k].s === "inf").slice(0, 4);
  const ss = subStats(), closed = (P().chant || []).filter(c => c.closed).slice(-6).reverse();
  const byFrom = NODES.map(([k]) => [k, T.filter(t => t.from === k).sort((a, b) => ord[E.get(a.id).lvl] - ord[E.get(b.id).lvl])]).filter(x => x[1].length);
  view().innerHTML = backTo(state.tab, state.tab === "ecole" ? "École" : "Séances") + H("Mon A-game", "Ton jeu : d'une position à l'autre. Chaque flèche est une de tes techniques ; elle est verte quand tu la réussis en sparring.") + `
    <div class="card pg-gc">${agSvg()}
      <div class="pg-lg"><span><i style="--k:var(--tapis)"></i>Prouvée</span><span><i style="--k:var(--cardio)"></i>En drill</span><span><i style="--k:var(--ink3)"></i>Découverte</span><span><i class="ko"></i>Ça coince (4 sem.)</span></div>
      <p class="small" style="margin:6px 0 0">Touche une position pour voir tes options, les fiches qui en partent et sa séance positionnelle.</p></div>
    <div class="pg-nums card"><span><b>${nP}</b>prouvée${nP > 1 ? "s" : ""}</span><span><b>${T.length}</b>technique${T.length > 1 ? "s" : ""}</span><span><b>${T.filter(t => !t.to).length}</b>sans arrivée</span><span><b>${L.length}</b>sparring${L.length > 1 ? "s" : ""} noté${L.length > 1 ? "s" : ""} (4 sem.)</span></div>
    ${holes.length ? `<section class="sec"><h2>Tes trous</h2><div class="list">${holes.map(k => `<button class="li noic" data-act="pg-node" data-k="${k}"><span><b>${esc(nodeN(k))}</b><span>${ko[k] ? `Coincé ${ko[k]} fois en 4 semaines · ` : ""}${optsFrom(k).length ? "aucune option prouvée" : "aucune option"}</span></span><span class="chev">${I.chev}</span></button>`).join("")}</div></section>` : ""}
    <section class="sec">${pgWork("agame") || `<div class="card pg-w"><span class="eyebrow">Ton travail en cours</span><p class="small">Rien pour l'instant : note ton sparring, ou choisis un cours à travailler dans l'École.</p></div>`}
      ${chOpen().length ? `<div style="margin-top:10px">${chOpen().map(c => `<div class="card">${chCard(c)}</div>`).join("")}</div>` : ""}
      ${chSuggest() ? (s => `<div class="note pg-sug"><b>${esc(KOK[s.k].n)}</b> revient souvent (${s.n} séances en 3 semaines). <button class="linkbtn" data-act="pg-ch-new" data-k="${s.k}">En faire un chantier</button></div>`)(chSuggest()) : ""}</section>
    ${ss.a.length || ss.b.length ? `<section class="sec"><h2>Soumissions (8 semaines)</h2><div class="card pg-ss"><div><span class="eyebrow">Tu finis avec</span>${ss.a.map(([s, n]) => `<p>${esc(s)} <b>${n}</b></p>`).join("") || `<p class="small">Rien de noté</p>`}</div><div><span class="eyebrow">On te finit avec</span>${ss.b.map(([s, n]) => `<p>${esc(s)} <b>${n}</b></p>`).join("") || `<p class="small">Rien de noté</p>`}</div></div></section>` : ""}
    ${closed.length ? `<details class="sec pg-done"><summary>Chantiers réglés (${closed.length})</summary>${closed.map(c => `<div class="pg-q"><b>${esc(chName(c))}</b><span>Du ${esc(fmtDate(c.from, {day:"numeric", month:"short"}))} au ${esc(fmtDate(c.closed, {day:"numeric", month:"short"}))}${c.end ? " · " + esc(c.end) : ""}</span></div>`).join("")}</details>` : ""}
    <section class="sec"><div class="h2row"><h2>Toutes tes techniques</h2><button class="btn sm sec" data-act="tech-new">${I.add}Nouvelle</button></div>
      ${byFrom.length ? byFrom.map(([k, ts]) => `<h3 class="pg-h3">${esc(nodeN(k))}</h3><div class="list">${ts.map(t => { const e = E.get(t.id);
        return swipe(`<button class="li" data-act="tech-edit" data-k="${t.id}"><span class="ic" style="--k:${TLV[e.lvl][1]}">${e.lvl === "prouvee" ? I.check : e.lvl === "drill" ? I.bolt : I.add}</span><span><b>${esc(t.n)}</b><span>→ ${esc(nodeN(t.to))} · ${esc(evTxt(e))}</span></span></button>`, "tech", t.id); }).join("")}</div>`).join("") : `<p class="small">Pas encore de technique. Ajoute-en depuis une fiche de l'École (« Ajouter à mon A-game ») ou ici.</p>`}</section>`;
}
function nodeSheet(k){
  const N = NODE[k]; if (!N) return; const out = optsFrom(k), inn = techs().filter(t => t.to === k).map(t => [t, tEv(t)]), F = nodeFiches(k, 5), ko = koByNode()[k];
  const row = ([t, e], dir) => `<button class="bc-t" data-act="tech-edit" data-k="${t.id}"><i style="--k:${TLV[e.lvl][1]}"></i><b>${esc(t.n)}</b><span>${dir === "out" ? "→ " + esc(nodeN(t.to)) : "depuis " + esc(nodeN(t.from))}</span></button>`;
  openSheet(`<h2>${esc(N.n)}</h2>${ko ? `<p class="small pg-kol">Ça a coincé ici ${ko} fois ces 4 semaines.</p>` : ""}
    <div class="bc-sec"><span class="eyebrow">D'ici, tu peux</span>${out.length ? out.map(z => row(z, "out")).join("") : `<p class="small">Aucune option : c'est une impasse dans ton jeu.</p>`}</div>
    ${inn.length ? `<div class="bc-sec"><span class="eyebrow">Ce qui t'amène ici</span>${inn.map(z => row(z, "in")).join("")}</div>` : ""}
    ${F.length ? `<div class="bc-sec"><span class="eyebrow">Fiches de l'École</span><div class="pg-fl">${F.map(([vid, i, n]) => `<button class="linkbtn" data-act="go" data-tab="ecole" data-sub="fiche:${esc(vid)}:${i}">${esc(n)}</button>`).join("")}</div></div>` : ""}
    <div class="grid2" style="margin-top:12px"><button class="btn sm sec" data-act="pg-tech-from" data-k="${k}">${I.add}Technique d'ici</button>${k !== "sub" ? `<button class="btn sm" data-act="pg-drill" data-k="n:${k}">Séance positionnelle</button>` : ""}</div>`);
}

/* ---------- Actions ---------- */
function pgAct(a, k, v, b){
  const x = state.sub ? S(state.sub) : null;
  if (a === "pg-sp") { if (!x) return true; if (b.closest(".pg-subs")) state.pgSubs = 1; spToggle(x, b.dataset.f, v); render(); }
  else if (a === "pg-lvl") { if (!x) return true; spToggle(x, "lvl", v); render(); }
  else if (a === "pg-sp-open") { state.spOpen = 1; render(); }
  else if (a === "pg-sp-all") { state.spAll = 1; render(); }
  else if (a === "pg-sp-ko") { state.spKo = 1; render(); }
  else if (a === "pg-ch-new" || a === "pg-ch-tech") { const key = a === "pg-ch-tech" ? "t:" + k : k;
    if (chOpen().some(c => c.k === key)) { toast("C'est déjà un chantier."); return true; }
    if (chOpen().length >= 3) { toast("Trois chantiers à la fois, pas plus : ferme-en un d'abord."); return true; }
    const c = {id:uid("ch"), k:key, from:today(), closed:null}; (P().chant ||= []).push(c); persist(); closeSheet(); render();
    toast(`Chantier ouvert : ${chName(c)}. Sa séance positionnelle t'attend avant le cours.`, "Voir", () => drillSheet(chDrill(c)), 7000); }
  else if (a === "pg-ch-no") { (P().chNo ||= {})[k] = today(); persist(); render(); }
  else if (a === "pg-ch-close") { const c = (P().chant || []).find(z => z.id === k); if (c) { c.end = chLine(c); c.closed = today(); persist(); render(); toast(`Chantier fermé : ${chName(c)}.`); } }
  else if (a === "pg-drill") drillSheet(k || null);
  else if (a === "pg-drl") { const n = Math.round(num($("#drl-n-" + v)?.value) || 0), ok = Math.round(num($("#drl-ok-" + v)?.value) || 0);
    if (!(n > 0) || ok < 0 || ok > n) { toast("Écris le nombre de départs, puis combien tu en as réussi."); return true; }
    (P().drl ||= []).push({d:today(), k, n, ok}); P().drl = P().drl.slice(-200); persist(); const sc = $(".sheet")?.scrollTop; drillSheet(k); if ($(".sheet") && sc) $(".sheet").scrollTop = sc; render(); toast(`Noté : ${ok} sur ${n}.`); }
  else if (a === "pg-focus") { const cur = focusV(); if (cur && (cur.id === k || P().focus?.v === k)) delete P().focus; else P().focus = {v:k, since:today()}; persist(); render(); if (P().focus) toast("C'est ton cours du moment : tes séances positionnelles en viennent, et tu vois où tu en es avant chaque cours."); }
  else if (a === "pg-fiche-tech") ficheToTech(k, +v);
  else if (a === "pg-node") nodeSheet(k);
  else if (a === "pg-tech-from") { closeSheet(); setTimeout(() => techSheet(null, null, k), 60); }
  else return false;
  return true;
}
