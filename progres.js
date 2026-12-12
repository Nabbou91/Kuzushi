"use strict";
/* ============================== PROGRESSION DU COMBATTANT (2.68) ==============================
   La boucle : sparring express → chantier → séances positionnelles (tirées des chantiers et du cours que tu travailles)
   → nouvelle mesure au sparring → technique prouvée → ton A-game.
   Rien de nouveau à remplir à part le sparring express (15 secondes après le cours) : le reste se calcule.
   Données :
   - journal d'une séance tapis : d.sp = {ok:[id de technique], ko:[clé de KO], sub:[soumission réussie], subd:[soumission subie], lvl:"+"|"="|"-"}
   - P().chant : [{id, k (clé de KO), from, closed}] (3 ouverts au plus)
   - P().focus : {v (id du cours), since} : le cours que tu travailles
   - technique : src:{v, c, n} quand elle vient d'une fiche de l'École */

/* Là où ça coince, vu de ton côté. Chaque cas a sa séance positionnelle. */
const KO = [
  ["sol", "Mis au sol", "Debout", {dep:"Debout, face à face, prises libres", toi:"ne pas tomber : sprawl, cadre, retrouver les prises", lui:"t'amener au sol"}],
  ["passe", "Garde passée", "Garde ouverte", {dep:"Toi en garde ouverte, lui debout ou à genoux", toi:"garder : cadres, pieds sur les hanches, recomposer", lui:"passer et tenir 3 secondes"}],
  ["demi", "Écrasé en demi-garde", "Demi-garde", {dep:"Toi en demi-garde dessous, lui à plat sur toi", toi:"te mettre sur le côté, sous-crochet, revenir en garde ou renverser", lui:"t'aplatir et passer"}],
  ["mont", "Coincé sous la montée", "Sorties et défense", {dep:"Lui en montée sur toi", toi:"sortir (pont, coude-genou) et remettre la garde", lui:"rester monté ou soumettre"}],
  ["cote", "Coincé sous le côté", "Sorties et défense", {dep:"Lui en side control sur toi", toi:"cadrer, faire de l'espace, remettre la garde ou te relever", lui:"monter, prendre le dos ou soumettre"}],
  ["dos", "Dos pris", "Sorties et défense", {dep:"Lui dans ton dos, crochets en place", toi:"défendre le cou, enlever un crochet, sortir du côté du bras bas", lui:"étrangler"}],
  ["jambes", "Pris aux jambes", "Leg locks", {dep:"Lui en ashi garami sur une de tes jambes", toi:"cacher le talon, dégager la jambe ou passer", lui:"finir la clé"}],
  ["passer", "Pas réussi à passer", "Passage", {dep:"Toi face à sa garde ouverte", toi:"passer et tenir 3 secondes", lui:"garder, renverser ou se relever"}],
  ["gardef", "Bloqué dans sa garde fermée", "Garde fermée", {dep:"Toi dans sa garde fermée", toi:"posture, ouvrir la garde, commencer à passer", lui:"casser ta posture, renverser ou soumettre"}],
  ["finir", "Pas réussi à finir", null, {dep:"Toi en position dominante (montée, dos ou côté), au choix", toi:"isoler, contrôler, finir", lui:"défendre et sortir"}]
];
const KOK = Object.fromEntries(KO.map(([k, n, p, d]) => [k, {k, n, pos:p, d}]));
const SUBS = ["Étranglement arrière", "Guillotine", "Triangle", "Clé de bras", "Kimura", "D'Arce", "Col ou Ezékiel", "Clé de cheville", "Heel hook", "Autre"];
/* Une position travaillée en attaque (fiches d'un cours) */
const POSD = {
  "Debout":{dep:"Debout, face à face", toi:"amener au sol ou prendre le dos", lui:"défendre et contrer"},
  "Garde fermée":{dep:"Lui dans ta garde fermée", toi:"renverser, soumettre ou prendre le dos", lui:"tenir sa posture, ouvrir et passer"},
  "Demi-garde":{dep:"Toi en demi-garde dessous", toi:"revenir en garde ou renverser", lui:"t'aplatir et passer"},
  "Garde ouverte":{dep:"Toi en garde ouverte, lui debout ou à genoux", toi:"renverser ou entrer sur les jambes", lui:"passer"},
  "Passage":{dep:"Toi face à sa garde ouverte", toi:"passer et tenir 3 secondes", lui:"garder ou renverser"},
  "Montée":{dep:"Toi en montée", toi:"soumettre ou prendre le dos", lui:"sortir"},
  "Côté":{dep:"Toi en side control", toi:"monter, prendre le dos ou soumettre", lui:"remettre la garde ou se relever"},
  "Dos":{dep:"Toi dans son dos, crochets en place", toi:"étrangler", lui:"sortir"},
  "Leg locks":{dep:"Entrée en ashi garami", toi:"contrôler et finir la clé", lui:"dégager la jambe ou passer"},
  "Sorties et défense":{dep:"Lui en position dominante", toi:"sortir et remettre la garde", lui:"tenir ou soumettre"}
};
/* La position d'une fiche, devinée depuis son texte (français et anglais) */
const POSW = [["Leg locks", /ashi|heel ?hook|clé de (cheville|pied|genou)|toe ?hold|kneebar|leg ?lock|saddle|50.?50|inside sankaku/i],
  ["Dos", /\bdos\b|back (take|control|mount)|crochets|hooks|rear naked|body ?triangle/i],
  ["Montée", /montée|\bmount\b|s.?mount/i],
  ["Côté", /\bcôté\b|side ?control|cent?re|north.?south|nord.?sud|kesa|knee on belly|genou sur le ventre/i],
  ["Demi-garde", /demi.?garde|half ?guard|lockdown|knee ?shield|z.?guard/i],
  ["Garde fermée", /garde fermée|closed guard/i],
  ["Passage", /passage|passer|pass(ing)?\b|toreando|knee ?cut|leg ?drag|smash|over.?under|body ?lock/i],
  ["Debout", /debout|takedown|projection|single|double ?leg|snap ?down|collar tie|wrestl|lutte|guard pull|tirer la garde/i],
  ["Sorties et défense", /sortie|escape|défense|defen[cs]e|survie/i],
  ["Garde ouverte", /garde|guard|butterfly|papillon|de la riva|\bx.?guard|spider|lasso|seated|assis|sweep|renvers/i]];
const posGuess = s => (POSW.find(([, re]) => re.test(String(s || ""))) || [null])[0];
/* Le titre d'abord (« Passage knee cut » face à la demi-garde est un passage), puis la position de départ, le chapitre, l'objectif */
const posFiche = c => { const a = posGuess(c.n), b = posGuess(c.pos);
  /* « Garde ouverte » ramasse tout ce qui parle de garde ou de renversement : la position de départ, plus précise, passe devant */
  return (a && a !== "Garde ouverte" ? a : b || a) || posGuess(c.chap) || posGuess(c.idee); };

/* ---------- Sparring : les journaux et les chiffres ---------- */
const spLogs = (from, to) => allLogs().filter(l => l.sp && S(l.kind)?.type === "combat" && (!from || l.date >= from) && (!to || l.date <= to));
const spHas = sp => !!(sp && (sp.ok?.length || sp.ko?.length || sp.sub?.length || sp.subd?.length || sp.lvl));
/* Un KO sur 4 semaines, contre les 4 d'avant */
function koRate(k, end = today()){
  const a = addDays(end, -27), b = addDays(end, -55), c = addDays(end, -28);
  const now = spLogs(a, end).filter(l => spHas(l.sp)), was = spLogs(b, c).filter(l => spHas(l.sp));
  return {n:now.length, hit:now.filter(l => l.sp.ko?.includes(k)).length, pn:was.length, phit:was.filter(l => l.sp.ko?.includes(k)).length};
}
/* Une technique : réussie combien de fois en sparring ces 6 semaines (sparring express et « à tester » de sa fiche) */
function tEv(t){
  const from = addDays(today(), -41); let ok = 0, last = null;
  allLogs().forEach(l => { if (l.sp?.ok?.includes(t.id)) { if (l.date >= from) ok++; if (!last || l.date > last) last = l.date; } });
  if (t.src) Object.entries(typeof vtRes === "function" ? vtRes() : {}).forEach(([d, r]) => { if (r.v === t.src.v && r.c === t.src.c && r.r === "ok") { if (d >= from) ok++; if (!last || d > last) last = d; } });
  const drill = allLogs().some(l => l.date >= from && l.techs?.includes(t.id));
  const lvl = ok >= 2 ? "prouvee" : t.status === "sparring" ? (last && last >= from ? "prouvee" : "rouille") : t.status === "drill" || drill ? "drill" : "decouverte";
  return {ok, last, lvl};
}
const pl = (n, w) => `${n} ${w}${n > 1 ? "s" : ""}`;
const TLV = {prouvee:["Prouvée en sparring", "var(--tapis)"], drill:["En drill", "var(--cardio)"], decouverte:["Découverte", "var(--ink3)"], rouille:["À reprendre", "var(--warn)"]};
const pgRusty = t => tEv(t).lvl === "rouille";

/* ---------- Chantiers ---------- */
const chOpen = () => (P().chant || []).filter(c => !c.closed);
function chSuggest(){
  if (chOpen().length >= 3) return null; const from = addDays(today(), -20), L = spLogs(from), cnt = {};
  L.forEach(l => (l.sp.ko || []).forEach(k => { (cnt[k] ||= new Set()).add(l.date); }));
  const open = new Set(chOpen().map(c => c.k)), no = P().chNo || {};
  const best = Object.entries(cnt).filter(([k, s]) => s.size >= 2 && !open.has(k) && KOK[k] && !(no[k] && no[k] > addDays(today(), -21))).sort((a, b) => b[1].size - a[1].size)[0];
  return best ? {k:best[0], n:best[1].size} : null;
}
function chLine(c){
  const r = koRate(c.k), K = KOK[c.k];
  if (r.n < 2) return `${esc(K.n)} · note tes sparrings pour le mesurer`;
  const now = r.hit / r.n, was = r.pn >= 2 ? r.phit / r.pn : null, tr = was == null ? "" : now < was - .1 ? " · en baisse" : now > was + .1 ? " · en hausse" : " · stable";
  return `${r.hit} séance${r.hit > 1 ? "s" : ""} sur ${r.n} ces 4 semaines${was != null ? ` (avant : ${r.phit} sur ${r.pn})` : ""}${tr}`;
}
function chCard(c, act = true){
  const K = KOK[c.k], r = koRate(c.k), down = r.pn >= 2 && r.n >= 3 && r.hit / r.n < r.phit / r.pn - .1;
  return `<div class="pg-ch"><span class="eyebrow">Chantier depuis le ${esc(fmtDate(c.from, {day:"numeric", month:"long"}))}</span><b>${esc(K.n)}</b><p class="small">${chLine(c)}</p>
    ${act ? `<div class="row pg-ch-a"><button class="btn sm sec" data-act="pg-drill" data-k="ch:${c.k}">Séance positionnelle</button><button class="linkbtn" data-act="pg-ch-close" data-k="${c.id}">${down ? "C'est réglé" : "Fermer"}</button></div>` : ""}</div>`;
}

/* ---------- Le cours que tu travailles ---------- */
const focusV = () => { const f = P().focus; const v = f && vidOf(f.v); return v || null; };
const techOfFiche = (v, i) => (DB.techs || []).find(t => t.src && t.src.v === v.id && (t.src.c === i || t.src.n === v.ch[i]?.n));
function courseState(v){
  const R = v.ch.map((c, i) => { const k = fkey(v, i), st = vkStatus(k), t = techOfFiche(v, i), e = t ? tEv(t) : null, vt = typeof vtStats === "function" ? vtStats(v.id, i) : {ok:0};
    return {c, i, st, t, ok:(e?.ok || 0) + (t ? 0 : vt.ok), lvl:e?.lvl || (vt.ok >= 2 ? "prouvee" : st === "maitrise" ? "drill" : st === "apprendre" ? null : "decouverte"), pos:t?.pos || posFiche(c) || posGuess(v.n)}; });
  return {R, seen:R.filter(x => x.st !== "apprendre").length, m:R.filter(x => x.st === "maitrise").length, pr:R.filter(x => x.lvl === "prouvee").length, n:R.length};
}
/* Les fiches à amener au sparring : vues, pas encore prouvées ; la position qui en a le plus */
function courseDrill(v){
  const S0 = courseState(v), cand = S0.R.filter(x => x.st !== "apprendre" && x.lvl !== "prouvee"), L = cand.length ? cand : S0.R.filter(x => x.lvl !== "prouvee");
  if (!L.length) return null; const by = {};
  L.forEach(x => { const p = x.pos || "Garde ouverte"; (by[p] ||= []).push(x); });
  const [pos, F] = Object.entries(by).sort((a, b) => b[1].length - a[1].length)[0];
  return {pos, F:F.slice(0, 3), v};
}

/* ---------- Séances positionnelles ---------- */
function drillVol(){ const e = typeof ygState === "function" ? ygState()?.etat : null; return e === "recup" ? "3 rounds de 2 min, sans forcer" : e === "allege" ? "4 rounds de 2 min" : "5 rounds de 3 min"; }
function drills(){
  const out = [];
  chOpen().forEach(c => { const K = KOK[c.k]; out.push({id:"ch:" + c.k, t:K.n, why:"Ton chantier", ...K.d}); });
  const v = focusV(), cd = v && courseDrill(v);
  if (cd) { const D = POSD[cd.pos] || POSD["Garde ouverte"];
    out.push({id:"c:" + v.id, t:`${cd.pos} · ${v.n}`, why:"Le cours que tu travailles", ...D, toi:`placer ${cd.F.map(x => `« ${x.c.n} »`).join(" ou ")} ; sinon, ${D.toi}`, test:cd.F.map(x => x.c.test).filter(Boolean)[0] || "", fiches:cd.F.map(x => [v.id, x.i, x.c.n])}); }
  return out;
}
function drillHtml(d){
  return `<div class="pg-dr"><span class="eyebrow">${esc(d.why)}</span><b>${esc(d.t)}</b>
    <dl><dt>Départ</dt><dd>${esc(d.dep)}</dd><dt>Toi</dt><dd>${esc(d.toi)}</dd><dt>Partenaire</dt><dd>${esc(d.lui)}</dd><dt>Volume</dt><dd>${esc(drillVol())}, on repart de la position à chaque fin d'action. Change de rôle à la moitié si ton partenaire le veut.</dd></dl>
    ${d.test ? `<p class="small"><b>À tenter :</b> ${esc(d.test)}</p>` : ""}
    ${d.fiches?.length ? `<div class="pg-fl">${d.fiches.map(([vid, i, n]) => `<button class="linkbtn" data-act="go" data-tab="ecole" data-sub="fiche:${esc(vid)}:${i}">${esc(n)}</button>`).join("")}</div>` : ""}</div>`;
}
function drillSheet(id){
  const L = drills(), D = id ? L.filter(d => d.id === id) : L;
  openSheet(`<h2>Séances positionnelles</h2><p class="small">Une position de départ, un but pour chacun, et on recommence. C'est le moyen le plus rapide de régler un problème précis.</p>
    ${D.length ? D.map(drillHtml).join("") : `<p class="small">Ouvre un chantier ou choisis un cours à travailler : les séances se construisent à partir de là.</p>`}`);
}

/* ---------- Avant le cours ---------- */
function pgBefore(x){
  const C = chOpen(), v = focusV(), L = drills();
  if (!C.length && !v) return "";
  return `<div class="bc-sec pg-bc"><span class="eyebrow">Ce soir, observe</span>
    ${C.map(c => `<div class="pg-q"><b>${esc(KOK[c.k].n)}</b><span>${chLine(c)}</span></div>`).join("")}
    ${v ? `<div class="pg-q"><b>Tu travailles « ${esc(v.n)} »</b><span>${(s => `${s.seen} fiche${s.seen > 1 ? "s" : ""} vue${s.seen > 1 ? "s" : ""} sur ${s.n} · ${pl(s.pr, "prouvée")} en sparring`)(courseState(v))}</span></div>` : ""}
    ${L.length ? `<button class="btn sm block sec" data-act="pg-drill">Séance${L.length > 1 ? "s" : ""} positionnelle${L.length > 1 ? "s" : ""} (${L.length})</button>` : ""}</div>`;
}

/* ---------- Sparring express, dans la séance tapis ---------- */
function spCard(x, d){
  const sp = d.sp || {}, has = a => v => (sp[a] || []).includes(v), open = new Set(chOpen().map(c => c.k));
  const T = techsFor(x), fv = focusV(), fT = fv ? (DB.techs || []).filter(t => t.src?.v === fv.id) : [];
  const techs = [...new Map([...fT, ...T].map(t => [t.id, t])).values()].slice(0, 16);
  const kos = [...KO.filter(([k]) => open.has(k)), ...KO.filter(([k]) => !open.has(k))];
  const chip = (a, v, l, on, mark) => `<button class="chip${mark ? " pg-mk" : ""}" data-act="pg-sp" data-f="${a}" data-v="${esc(v)}" aria-pressed="${on}">${esc(l)}</button>`;
  const sug = chSuggest();
  return `<div class="card pg-sp"><h3 class="h3">Sparring</h3><p class="small">15 secondes, juste après le cours : c'est ce qui mesure tes progrès.</p>
    <div class="field"><label>Surtout contre</label>${seg("pg-lvl", sp.lvl || "", [["+", "Plus fort"], ["=", "Même niveau"], ["-", "Moins fort"]])}</div>
    <div class="field"><label>Réussi en sparring</label><div class="chips">${techs.map(t => chip("ok", t.id, t.n, has("ok")(t.id))).join("")}<button class="chip" data-act="tech-new" data-v="link">${I.add}Technique</button></div></div>
    <div class="field"><label>Ça a coincé</label><div class="chips">${kos.map(([k, n]) => chip("ko", k, n, has("ko")(k), open.has(k))).join("")}</div></div>
    <details class="pg-subs"${(sp.sub || []).length + (sp.subd || []).length || state.pgSubs ? " open" : ""}><summary>Soumissions${(sp.sub || []).length + (sp.subd || []).length ? ` · ${(sp.sub || []).length} réussie${(sp.sub || []).length > 1 ? "s" : ""}, ${(sp.subd || []).length} subie${(sp.subd || []).length > 1 ? "s" : ""}` : ""}</summary>
    <div class="field"><label>J'ai soumis avec</label><div class="chips">${SUBS.map(s => chip("sub", s, s, has("sub")(s))).join("")}</div></div>
    <div class="field"><label>Soumis par</label><div class="chips">${SUBS.map(s => chip("subd", s, s, has("subd")(s))).join("")}</div></div></details>
    ${sug ? `<div class="note pg-sug"><b>${esc(KOK[sug.k].n)}</b> : ${sug.n} séances en 3 semaines. En faire un chantier ? Tu auras une séance positionnelle pour ça, et la mesure semaine après semaine.
      <div class="row" style="margin-top:8px"><button class="btn sm" data-act="pg-ch-new" data-k="${sug.k}">En faire un chantier</button><button class="linkbtn" data-act="pg-ch-no" data-k="${sug.k}">Pas maintenant</button></div></div>` : ""}</div>`;
}
function spToggle(x, f, v){
  const d = getLog(wday(), x.id) || {kind:x.id, date:wday()}, sp = d.sp = {...(d.sp || {})};
  if (f === "lvl") sp.lvl = sp.lvl === v ? "" : v;
  else { const s = new Set(sp[f] || []); s.has(v) ? s.delete(v) : s.add(v); sp[f] = [...s]; }
  putLog(d);
  if (f === "ok" && (sp.ok || []).includes(v)) { const t = techOf(v); if (t && t.status !== "sparring" && tEv(t).ok >= 2) { t.status = "sparring"; t.updated = today(); persist(); toast(`« ${t.n} » passe en réussie en sparring : 2 fois en 6 semaines.`); } }
}

/* ---------- École : « Je travaille ce cours », fiche → technique ---------- */
function pgCourse(v){
  const on = P().focus?.v === v.id;
  if (!on) return `<button class="btn block line pg-fo" data-act="pg-focus" data-k="${esc(v.id)}">${I.bolt}Je travaille ce cours</button>`;
  const s = courseState(v), cd = courseDrill(v), byPos = {};
  s.R.forEach(x => { const p = x.pos || "Autre"; (byPos[p] ||= []).push(x); });
  return `<div class="card pg-co"><div class="row" style="justify-content:space-between;flex-wrap:nowrap"><span class="eyebrow">Tu travailles ce cours</span><button class="linkbtn" data-act="pg-focus" data-k="${esc(v.id)}">Arrêter</button></div>
    <div class="pg-nums"><span><b>${s.seen}</b>vue${s.seen > 1 ? "s" : ""}</span><span><b>${s.m}</b>maîtrisée${s.m > 1 ? "s" : ""}</span><span><b>${s.pr}</b>prouvée${s.pr > 1 ? "s" : ""} en sparring</span><span><b>${s.n}</b>fiche${s.n > 1 ? "s" : ""}</span></div>
    <div class="pg-pos">${Object.entries(byPos).map(([p, L]) => `<div><small>${esc(p)}</small><span>${L.map(x => `<i title="${esc(x.c.n)}" style="--k:${x.lvl ? TLV[x.lvl][1] : "var(--line)"}"></i>`).join("")}</span></div>`).join("")}</div>
    ${cd ? `<button class="btn sm block" style="margin-top:10px" data-act="pg-drill" data-k="c:${esc(v.id)}">Séance positionnelle : ${esc(cd.pos)}</button>` : `<p class="small">Toutes les fiches de ce cours sont prouvées en sparring. Choisis-en un autre.</p>`}</div>`;
}
function pgFicheTech(v, i){
  const t = techOfFiche(v, i);
  if (t) { const e = tEv(t); return `<button class="pg-ft" data-act="tech-edit" data-k="${t.id}"><i style="--k:${TLV[e.lvl][1]}"></i><span><b>Dans ton A-game</b><small>${esc(t.pos)} · ${TLV[e.lvl][0]}${e.ok ? ` · réussie ${e.ok} fois en 6 semaines` : ""}</small></span>${I.chev}</button>`; }
  return `<button class="btn sm block sec pg-ft-add" data-act="pg-fiche-tech" data-k="${esc(v.id)}" data-v="${i}">${I.add}Ajouter à mon A-game</button>`;
}
function ficheToTech(vid, i){
  const v = vidOf(vid), c = v?.ch[i]; if (!c || techOfFiche(v, i)) return;
  const disc = /no.?gi|grappling/i.test(v.disc || "") ? "nogi" : /jjb|gi\b|kimono/i.test(v.disc || "") ? "jjb" : "both";
  const t = {id:uid("tech"), created:today(), updated:today(), n:String(c.n).slice(0, 60), pos:posFiche(c) || posGuess(v.n) || "Garde ouverte", disc, status:"decouverte", review:true, video:null, note:"", src:{v:v.id, c:i, n:c.n}};
  DB.techs.push(t); persist(); render(); toast(`« ${t.n} » ajoutée à ton A-game, en ${t.pos}.`, "Changer", () => techSheet(t), 6000);
}

/* ---------- L'A-game : tes options par position, prouvées ou pas ---------- */
function renderAgame(){
  const T = DB.techs || [], E = new Map(T.map(t => [t.id, tEv(t)])), from = addDays(today(), -27), L = spLogs(from).filter(l => spHas(l.sp));
  const koPos = {}; L.forEach(l => (l.sp.ko || []).forEach(k => { const p = KOK[k]?.pos; if (p) koPos[p] = (koPos[p] || 0) + 1; }));
  const nP = [...E.values()].filter(e => e.lvl === "prouvee").length, holes = CATALOG.POS.filter(p => !T.some(t => t.pos === p && E.get(t.id).lvl === "prouvee"));
  const C = chOpen(), sug = chSuggest(), fv = focusV();
  const ord = {prouvee:0, drill:1, rouille:2, decouverte:3};
  view().innerHTML = backTo(state.tab, state.tab === "ecole" ? "École" : "Séances") + H("Mon A-game", "Tes options position par position. Une technique est prouvée quand tu la réussis en sparring, pas quand tu la coches.") + `
    <div class="pg-nums card"><span><b>${nP}</b>prouvée${nP > 1 ? "s" : ""}</span><span><b>${T.length}</b>technique${T.length > 1 ? "s" : ""}</span><span><b>${CATALOG.POS.length - holes.length}</b>position${CATALOG.POS.length - holes.length > 1 ? "s" : ""} couverte${CATALOG.POS.length - holes.length > 1 ? "s" : ""}</span><span><b>${L.length}</b>sparring${L.length > 1 ? "s" : ""} noté${L.length > 1 ? "s" : ""} (4 sem.)</span></div>
    ${C.length || sug ? `<section class="sec"><h2>Chantiers</h2>${C.map(c => `<div class="card">${chCard(c)}</div>`).join("")}
      ${sug ? `<div class="note pg-sug"><b>${esc(KOK[sug.k].n)}</b> revient souvent (${sug.n} séances en 3 semaines). <button class="linkbtn" data-act="pg-ch-new" data-k="${sug.k}">En faire un chantier</button></div>` : ""}</section>` : ""}
    ${fv ? `<section class="sec"><h2>Cours que tu travailles</h2><button class="li card pg-fv" data-act="go" data-tab="ecole" data-sub="video:${esc(fv.id)}"><span><b>${esc(fv.n)}</b><span>${(s => `${s.seen} sur ${s.n} vue${s.seen > 1 ? "s" : ""} · ${pl(s.pr, "prouvée")} en sparring`)(courseState(fv))}</span></span>${I.chev}</button></section>` : ""}
    ${drills().length ? `<button class="btn block sec" style="margin-top:12px" data-act="pg-drill">Séances positionnelles (${drills().length})</button>` : ""}
    <button class="btn block line" style="margin-top:10px" data-act="tech-new">${I.add}Nouvelle technique</button>
    ${CATALOG.POS.map(p => { const ts = T.filter(t => t.pos === p).sort((a, b) => ord[E.get(a.id).lvl] - ord[E.get(b.id).lvl] || (a.updated < b.updated ? 1 : -1)), hole = holes.includes(p);
      return `<section class="sec pg-p"><div class="h2row"><h2>${esc(p)}</h2>${koPos[p] ? `<span class="pg-ko">Coincé ${koPos[p]} fois en 4 semaines</span>` : ""}</div>
        ${hole ? `<p class="small pg-hole">${ts.length ? "Aucune option prouvée ici." : "Aucune option ici."}${koPos[p] ? " Et ça coince : c'est ton trou le plus urgent." : ""}</p>` : ""}
        ${ts.length ? `<div class="list">${ts.map(t => { const e = E.get(t.id), nx = t.src ? vidOf(t.src.v)?.ch[t.src.c]?.next?.[0] : null;
          return swipe(`<button class="li" data-act="tech-edit" data-k="${t.id}"><span class="ic" style="--k:${TLV[e.lvl][1]}">${e.lvl === "prouvee" ? I.check : e.lvl === "drill" ? I.bolt : I.add}</span><span><b>${esc(t.n)}</b><span>${TLV[e.lvl][0]}${e.ok ? ` · ${e.ok} fois en 6 semaines` : ""}${nx ? ` · ensuite : ${esc(String(nx).slice(0, 70))}` : ""}</span></span></button>`, "tech", t.id); }).join("")}</div>` : ""}</section>`; }).join("")}`;
}

/* ---------- Actions ---------- */
function pgAct(a, k, v, b){
  if (a === "pg-sp") { const x = S(state.sub); if (!x) return true; if (b.closest(".pg-subs")) state.pgSubs = 1; spToggle(x, b.dataset.f, v); render(); }
  else if (a === "pg-lvl") { const x = S(state.sub); if (!x) return true; spToggle(x, "lvl", v); render(); }
  else if (a === "pg-ch-new") { if (chOpen().length >= 3) { toast("Trois chantiers à la fois, pas plus : ferme-en un d'abord."); return true; }
    (P().chant ||= []).push({id:uid("ch"), k, from:today(), closed:null}); persist(); render(); toast(`Chantier ouvert : ${KOK[k].n}. Sa séance positionnelle t'attend avant le cours.`, "Voir", () => drillSheet("ch:" + k), 7000); }
  else if (a === "pg-ch-no") { (P().chNo ||= {})[k] = today(); persist(); render(); }
  else if (a === "pg-ch-close") { const c = (P().chant || []).find(z => z.id === k); if (c) { c.closed = today(); c.end = chLine(c); persist(); render(); toast(`Chantier fermé : ${KOK[c.k].n}.`); } }
  else if (a === "pg-drill") drillSheet(k || null);
  else if (a === "pg-focus") { if (P().focus?.v === k) delete P().focus; else P().focus = {v:k, since:today()}; persist(); render(); if (P().focus) toast("C'est ton cours du moment : tes séances positionnelles en viennent, et tu vois où tu en es avant chaque cours."); }
  else if (a === "pg-fiche-tech") ficheToTech(k, +v);
  else return false;
  return true;
}
