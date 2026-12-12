"use strict";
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
function jeu(){
  const p = P(); let j = p.jeu;
  if (!j || !Array.isArray(j.s) || !Array.isArray(j.e)) j = p.jeu = {s:[], e:[]};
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
const jPlaced = id => jeu().e.some(e => e.t === id);
/* L'arbre : chaque situation s'affiche en entier là où on l'atteint le plus tôt ; ailleurs, un lien vers elle */
function jTree(){
  const home = {[JROOT]:null}, depth = {[JROOT]:0}, q = [JROOT];
  while (q.length) { const a = q.shift(); jOut(a).forEach(e => { if (!(e.b in home) && jS(e.b)) { home[e.b] = e.id; depth[e.b] = depth[a] + 1; q.push(e.b); } }); }
  return {home, depth};
}
/* Supprimer ce qu'on ne peut plus atteindre depuis le départ */
function jPrune(){
  const j = jeu(), {home} = jTree();
  j.s = j.s.filter(s => s.id in home); j.e = j.e.filter(e => (e.a in home) && (e.b in home));
}
const jSnap = () => JSON.stringify({j:jeu(), t:DB.techs || []});
const jUndo = snap => () => { const o = JSON.parse(snap); P().jeu = o.j; DB.techs = o.t; persist(); render(); };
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
const jClean = (n, w) => String(n || "").trim().replace(w === "moi" ? /^(je|j')\s*/i : /^(s'il|il)\s+/i, "").slice(0, 60);
const jCap = n => String(n).replace(/^./, c => c.toUpperCase());

/* ---------- Le dessin ---------- */
let jEv = new Map();
const jEvOf = t => { if (!t || typeof tEv !== "function") return null; if (!jEv.has(t.id)) jEv.set(t.id, tEv(t)); return jEv.get(t.id); };
function jEdgeColor(e){
  if (e.w === "lui") return "var(--ink3)";
  const ev = jEvOf(jTechOf(e)); return ev ? TLV[ev.lvl][1] : "var(--ink3)";
}
function jRender(id, T, seen){
  const s = jS(id); if (!s) return ""; seen.add(id);
  const out = jOut(id), mine = out.filter(e => e.w === "moi"), his = out.filter(e => e.w === "lui"), closed = state.jxc?.has(id);
  const imp = jImp(s), nb = n => `<span class="jx-c">${n}</span>`;
  const edge = e => { const b = jS(e.b), ev = jEvOf(jTechOf(e));
    const child = T.home[e.b] === e.id && !seen.has(e.b) ? jRender(e.b, T, seen) : `<button class="jx-ln" data-act="jx-go" data-k="${e.b}">→ ${esc(jLbl(b) || "?")}</button>`;
    return `<div class="jx-e ${e.w}" style="--k:${jEdgeColor(e)}"><button class="jx-en" data-act="jx-e" data-k="${e.id}"><b>${e.w === "moi" ? "Je" : "S'il"}</b> ${esc(e.n)}${ev && ev.ok ? ` <small>${ev.ok}× en sparring</small>` : ""}</button>${child}</div>`; };
  if (s.x) return `<div class="jx-s jx-x${imp ? " imp" : ""}" id="js-${id}"><div class="jx-k">${mine.map(edge).join("")}${his.map(edge).join("")}
      <div class="jx-add"><button class="chip" data-act="jx-add" data-k="${id}" data-v="moi">${I.add}${jIn(id).some(e => e.w === "lui") ? "Ma réponse" : "Je fais ensuite"}</button><button class="chip" data-act="jx-add" data-k="${id}" data-v="lui">${I.add}S'il réagit</button>${imp ? `<span class="jx-im">Ta réponse ?</span>` : ""}</div></div></div>`;
  return `<div class="jx-s${jEnd(s) ? " end" : ""}${imp ? " imp" : ""}${id === JROOT ? " root" : ""}" id="js-${id}">
    <div class="jx-h"><button class="jx-sn" data-act="jx-s" data-k="${id}">${esc(s.n)}</button>${out.length ? `<button class="jx-tg" data-act="jx-tg" data-k="${id}" aria-label="${closed ? "Déplier" : "Replier"}">${closed ? nb(out.length) : "–"}</button>` : ""}</div>
    ${closed ? "" : `<div class="jx-k">${mine.map(edge).join("")}${his.map(edge).join("")}
      ${jEnd(s) ? "" : `<div class="jx-add"><button class="chip" data-act="jx-add" data-k="${id}" data-v="moi">${I.add}Je fais</button><button class="chip" data-act="jx-add" data-k="${id}" data-v="lui">${I.add}S'il fait</button>${imp && out.length ? `<span class="jx-im">Ta réponse ?</span>` : ""}</div>`}</div>`}</div>`;
}
function renderJeu(){
  jEv = new Map(); if (jGc()) persist();
  const j = jeu(), T = jTree(), seen = new Set(), mineN = j.e.filter(e => e.w === "moi").length;
  const imps = j.s.filter(jImp);
  const free = (DB.techs || []).filter(t => !jPlaced(t.id) && !t.nojeu);
  const proven = j.e.filter(e => e.w === "moi" && jEvOf(jTechOf(e))?.lvl === "prouvee").length;
  view().innerHTML = H("Mon jeu", "Ton combat, depuis le check. Ce que tu fais, ce qu'il peut faire, et ta réponse : branche par branche, c'est toi qui le construis.") + `
    ${j.e.length ? `<div class="pg-nums card"><span><b>${mineN}</b>option${mineN > 1 ? "s" : ""}</span><span><b>${proven}</b>prouvée${proven > 1 ? "s" : ""} en sparring</span><span><b>${j.e.length - mineN}</b>réaction${j.e.length - mineN > 1 ? "s" : ""} de l'autre</span><span><b>${imps.length}</b>sans réponse</span></div>` : `<div class="note" style="margin-top:12px">Pars du début : vous checkez, debout. Qu'est-ce que tu fais ? Ajoute ton entrée, puis ce que l'autre peut faire, et ta réponse. Ce sont tes options, pas celles d'un manuel.</div>`}
    <div class="card jx">${jRender(JROOT, T, seen)}</div>
    <div class="pg-lg"><span><i style="--k:var(--tapis)"></i>Prouvée en sparring</span><span><i style="--k:var(--cardio)"></i>En drill</span><span><i style="--k:var(--ink3)"></i>Pas encore</span><span><i class="lui"></i>Ce qu'il fait</span></div>
    ${imps.length ? `<section class="sec"><h2>Sans réponse</h2><p class="small">Des situations où tu n'as pas encore d'option : c'est là que tu te fais avoir.</p><div class="chips">${imps.slice(0, 8).map(s => `<button class="chip" data-act="jx-go" data-k="${s.id}">${esc(jLbl(s))}</button>`).join("")}</div></section>` : ""}
    <section class="sec">${typeof pgWork === "function" ? pgWork("jeu") || "" : ""}
      ${typeof chOpen === "function" && chOpen().length ? `<div style="margin-top:10px">${chOpen().map(c => `<div class="card">${chCard(c)}</div>`).join("")}</div>` : ""}
      ${typeof chSuggest === "function" && chSuggest() ? (s => `<div class="note pg-sug"><b>${esc(KOK[s.k].n)}</b> revient souvent (${s.n} séances en 3 semaines). <button class="linkbtn" data-act="pg-ch-new" data-k="${s.k}">En faire un chantier</button></div>`)(chSuggest()) : ""}</section>
    ${typeof subStats === "function" ? (ss => ss.a.length || ss.b.length ? `<section class="sec"><h2>Soumissions (8 semaines)</h2><div class="card pg-ss"><div><span class="eyebrow">Tu finis avec</span>${ss.a.map(([s, n]) => `<p>${esc(s)} <b>${n}</b></p>`).join("") || `<p class="small">Rien de noté</p>`}</div><div><span class="eyebrow">On te finit avec</span>${ss.b.map(([s, n]) => `<p>${esc(s)} <b>${n}</b></p>`).join("") || `<p class="small">Rien de noté</p>`}</div></div></section>` : "")(subStats()) : ""}
    ${free.length ? `<section class="sec"><h2>Pas encore dans ton jeu</h2><p class="small">Tes techniques (de l'École ou ajoutées à la main). Place-les : depuis quelle situation ?</p><div class="list">${free.slice(0, 30).map(t => `<div class="jx-fr"><button class="li noic" data-act="jx-place" data-k="${t.id}"><span><b>${esc(t.n)}</b><span>${esc(t.src ? "De l'École · " : "")}${esc(typeof evTxt === "function" ? evTxt(jEvOf(t)) : "")}</span></span><span class="chev">${I.chev}</span></button><button class="linkbtn" data-act="jx-nojeu" data-k="${t.id}">Ignorer</button></div>`).join("")}</div></section>` : ""}
    ${(P().chant || []).some(c => c.closed) ? `<details class="sec pg-done"><summary>Chantiers réglés (${P().chant.filter(c => c.closed).length})</summary>${P().chant.filter(c => c.closed).slice(-6).reverse().map(c => `<div class="pg-q"><b>${esc(chName(c))}</b><span>Du ${esc(fmtDate(c.from, {day:"numeric", month:"short"}))} au ${esc(fmtDate(c.closed, {day:"numeric", month:"short"}))}${c.end ? " · " + esc(c.end) : ""}</span></div>`).join("")}</details>` : ""}`;
  if (state.jxFocus) { const id = state.jxFocus; state.jxFocus = null; requestAnimationFrame(() => jFlash(id)); }
}
function jFlash(id){
  const el = document.getElementById("js-" + id); if (!el) return;
  el.scrollIntoView({block:"center", behavior:"smooth"}); const h = el.querySelector(".jx-sn"); h?.classList.add("jx-fl"); setTimeout(() => h?.classList.remove("jx-fl"), 1600);
}

/* ---------- Les feuilles ---------- */
const jChips = (L, tgt) => L.map(n => `<button class="chip" data-act="jx-fill" data-k="${tgt}" data-v="${esc(n)}">${esc(n)}</button>`).join("");
function jEdgeSheet(a, w, eid, tech, fiche){
  const e = eid ? jE(eid) : null, s = jS(a), b = e ? jS(e.b) : null; w = e?.w || w;
  const t0 = tech ? techOf(tech) : e ? jTechOf(e) : null, fc = fiche ? vidOf(fiche[0])?.ch[fiche[1]] : null;
  sheetState.jx = {a, w, id:e?.id || null, t:t0?.id || null, f:fc ? fiche : null};
  const known = jeu().s.filter(x => x.id !== a && !x.x).map(x => x.n), sug = JSUG.filter(n => !known.some(k => jNorm(k) === jNorm(n)));
  const free = w === "moi" && !fc ? (DB.techs || []).filter(t => (!jPlaced(t.id) && !t.nojeu) || t.id === t0?.id).slice(0, 12).map(t => t.n) : [];
  openSheet(`<h2>${w === "moi" ? "Ce que tu fais" : "Ce qu'il peut faire"}</h2><p class="small">${s?.x ? esc(jLbl(s)) : `Depuis « ${esc(s?.n || "")} »`}</p>
    <div style="display:flex;flex-direction:column;gap:12px;margin-top:12px">
      ${field("jq-n", w === "moi" ? "Je fais" : "Il fait", e?.n || t0?.n || fc?.n || "", `maxlength="60" placeholder="${w === "moi" ? "Ex. : single leg, sous-crochet, garde papillon" : "Ex. : il sprawl, il casse ma posture, il passe en knee cut"}"`)}
      ${free.length ? `<div class="chips">${jChips(free, "jq-n")}</div>` : ""}
      ${field("jq-b", (w === "moi" ? "Et ça t'amène à" : "Et là, tu te retrouves") + " <small>(facultatif)</small>", b && !b.x ? b.n : "", `maxlength="50" placeholder="Une position, si ça change : ${w === "moi" ? "son dos, soumission…" : "sous le côté…"}"`)}
      <p class="small" style="margin:-6px 0 0">Laisse vide si c'est juste une action : la suite s'accroche à elle.</p>
      ${known.length ? `<div class="field"><label>Déjà dans ton jeu (pour relier)</label><div class="chips">${jChips(known, "jq-b")}</div></div>` : ""}
      <details class="jx-more"><summary>Idées de situations</summary><div class="chips">${jChips(sug, "jq-b")}</div></details>
      ${e && w === "moi" && t0 && typeof tEv === "function" ? `<p class="small" style="margin:0">${esc(evTxt(tEv(t0)))}. <button class="linkbtn" data-act="tech-edit" data-k="${t0.id}">Sa fiche technique</button></p>` : ""}
    </div>
    <button class="btn block" style="margin-top:14px" data-act="jx-save">Enregistrer</button>
    ${e ? `<button class="btn block line" style="margin-top:8px;color:var(--warn)" data-act="jx-del" data-k="${e.id}">${I.trash}Supprimer cette branche</button>` : ""}`);
}
function jSitSheet(id){
  const s = jS(id); if (!s) return; const out = jOut(id), inn = jIn(id), node = typeof nodeGuess === "function" ? nodeGuess(s.n) : null, F = node && typeof nodeFiches === "function" ? nodeFiches(node, 4) : [];
  openSheet(`<h2>${esc(s.n)}</h2>
    ${inn.length ? `<p class="small">On y arrive par : ${inn.map(e => `${e.w === "moi" ? "" : "s'il "}${esc(e.n)}`).join(" · ")}</p>` : ""}
    <div style="display:flex;flex-direction:column;gap:12px;margin-top:12px">
      ${field("jq-sn", "Nom de la situation", s.n, `maxlength="50"`)}
      <div class="field"><label for="jq-note">Ce qu'il faut retenir ici</label><textarea id="jq-note" placeholder="Ex. : d'abord la tête, ne jamais rester à plat.">${esc(s.note || "")}</textarea></div></div>
    <div class="grid2" style="margin-top:12px"><button class="btn sm sec" data-act="jx-add" data-k="${id}" data-v="moi">${I.add}Je fais</button><button class="btn sm sec" data-act="jx-add" data-k="${id}" data-v="lui">${I.add}S'il fait</button></div>
    ${!jEnd(s) && id !== JROOT ? `<button class="btn sm block" style="margin-top:8px" data-act="pg-drill" data-k="j:${id}">Séance positionnelle d'ici</button>` : ""}
    ${F.length ? `<div class="bc-sec"><span class="eyebrow">Fiches de l'École</span><div class="pg-fl">${F.map(([vid, i, n]) => `<button class="linkbtn" data-act="go" data-tab="ecole" data-sub="fiche:${esc(vid)}:${i}">${esc(n)}</button>`).join("")}</div></div>` : ""}
    <button class="btn block" style="margin-top:14px" data-act="jx-ssave" data-k="${id}">Enregistrer</button>
    ${id !== JROOT ? `<button class="btn block line" style="margin-top:8px;color:var(--warn)" data-act="jx-sdel" data-k="${id}">${I.trash}Supprimer la situation${out.length ? " et sa suite" : ""}</button>` : ""}`);
}
function jPlaceSheet(tid, fiche){
  const t = tid ? techOf(tid) : null, n = t?.n || (fiche ? vidOf(fiche[0])?.ch[fiche[1]]?.n : ""); if (!n) return;
  const T = jTree(), L = jeu().s.filter(s => !jEnd(s) && s.id in T.home).sort((a, b) => T.depth[a.id] - T.depth[b.id]);
  openSheet(`<h2>Placer « ${esc(n)} »</h2><p class="small">Depuis quelle situation tu la fais ? Tu choisiras ensuite où elle t'amène.</p>
    <div class="list" style="margin-top:10px">${L.map(s => `<button class="li noic" data-act="jx-placeat" data-k="${s.id}" data-v="${t ? t.id : "f:" + fiche.join(":")}"><span><b>${esc(jLbl(s))}</b>${s.id === JROOT ? "" : `<span>${"· ".repeat(Math.min(T.depth[s.id], 4))}${esc(jIn(s.id)[0]?.n || "")}</span>`}</span><span class="chev">${I.chev}</span></button>`).join("")}</div>`);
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

/* ---------- Actions ---------- */
function jAct(a, k, v, b){
  const j = jeu();
  if (a === "jx-add") { closeSheet(); setTimeout(() => jEdgeSheet(k, v), 60); }
  else if (a === "jx-e") { const e = jE(k); if (e) jEdgeSheet(e.a, e.w, e.id); }
  else if (a === "jx-s") jSitSheet(k);
  else if (a === "jx-go") { closeSheet(); if (state.tab !== "jeu" || state.sub) { state.jxFocus = k; go("jeu"); } else { state.jxc?.delete(k); jFlash(k); } }
  else if (a === "jx-tg") { const c = state.jxc ||= new Set(); c.has(k) ? c.delete(k) : c.add(k); render(); }
  else if (a === "jx-fill") { const el = $("#" + k); if (el) { el.value = v; if (k === "jq-n") { const t = (DB.techs || []).find(t => t.n === v); if (t) sheetState.jx.t = t.id; } } }
  else if (a === "jx-save") { const z = sheetState.jx; let n = String($("#jq-n")?.value || "").trim().slice(0, 60), bn = String($("#jq-b")?.value || "").trim().slice(0, 50);
    if (!n) { toast(z.w === "moi" ? "Écris ce que tu fais." : "Écris ce qu'il fait."); return true; }
    if (!z.t && !z.f) n = jClean(n, z.w);
    const snap = jSnap(); let e = z.id ? jE(z.id) : null; const old = e ? jS(e.b) : null, only = old && jIn(old.id).length === 1;
    let dest;
    if (!bn) { /* juste une action : la suite s'accroche à elle */
      if (old && (old.x || only)) { dest = old; old.x = 1; old.n = n; }
      else { dest = {id:uid("js"), n, note:"", x:1}; j.s.push(dest); } }
    else { dest = jFind(bn);
      if (old && only && (old.x || jNorm(old.n) !== jNorm(bn))) {
        if (dest && dest.id !== old.id) { /* rejoint une situation existante : la suite de l'action part avec */
          j.e.forEach(x => { if (x.a === old.id) x.a = dest.id; if (x.b === old.id && x !== e) x.b = dest.id; }); j.s = j.s.filter(x => x.id !== old.id); }
        else { delete old.x; old.n = bn; dest = old; } }
      if (!dest) { dest = {id:uid("js"), n:bn, note:""}; j.s.push(dest); } }
    if (!e) { e = {id:uid("je"), a:z.a, w:z.w}; j.e.push(e); }
    e.n = n; e.b = dest.id;
    if (z.w === "moi") { let t = z.t ? techOf(z.t) : jTechOf(e);
      if (t && t.n !== jCap(n) && !z.t) t.n = jCap(n);
      if (!t && z.f && typeof ficheTechObj === "function") { t = ficheTechObj(z.f[0], z.f[1]); if (t) { t.n = jCap(n); DB.techs.push(t); } }
      if (!t) { const fr = typeof nodeGuess === "function" ? nodeGuess(jS(z.a)?.n) || nodeGuess(n) || "debout" : null, to = typeof nodeGuess === "function" ? (JEND.test(bn) ? "sub" : nodeGuess(bn) || toGuess(n)) : null;
        t = {id:uid("tech"), created:today(), updated:today(), n:jCap(n), from:fr, to, pos:typeof NODE2POS !== "undefined" ? NODE2POS[fr] || "Debout" : "Debout", disc:"both", status:"decouverte", review:false, video:null, note:"", jeu:1}; DB.techs.push(t); }
      e.t = t.id; }
    jPrune(); jGc(); persist(); closeSheet(); state.jxc?.delete(z.a); state.jxFocus = dest.id; render();
    toast(z.id ? "Branche modifiée." : !jEnd(dest) && !jOut(dest.id).length ? (z.w === "lui" ? "Ajouté. Et là, ta réponse ?" : "Ajouté. Et s'il réagit ?") : "Branche ajoutée.", "Annuler", jUndo(snap), 5000); }
  else if (a === "jx-del") { const snap = jSnap(); j.e = j.e.filter(e => e.id !== k); jPrune(); jGc(); persist(); closeSheet(); render(); toast("Branche supprimée.", "Annuler", jUndo(snap), 6000); }
  else if (a === "jx-ssave") { const s = jS(k), n = String($("#jq-sn")?.value || "").trim().slice(0, 50); if (!s) return true;
    if (n) { const other = jFind(n); if (other && other.id !== s.id) { toast("Une autre situation porte déjà ce nom."); return true; } s.n = n; }
    s.note = String($("#jq-note")?.value || "").slice(0, 600); persist(); closeSheet(); render(); }
  else if (a === "jx-sdel") { const snap = jSnap(); j.e = j.e.filter(e => e.b !== k && e.a !== k); j.s = j.s.filter(s => s.id !== k); jPrune(); jGc(); persist(); closeSheet(); render(); toast("Situation supprimée.", "Annuler", jUndo(snap), 6000); }
  else if (a === "jx-place") jPlaceSheet(k);
  else if (a === "jx-placef") jPlaceSheet(null, [k, +v]);
  else if (a === "jx-placeat") { closeSheet(); const f = v.startsWith("f:") ? [v.slice(2, v.lastIndexOf(":")), +v.slice(v.lastIndexOf(":") + 1)] : null; setTimeout(() => jEdgeSheet(k, "moi", null, f ? null : v, f), 60); }
  else if (a === "jx-nojeu") { const t = techOf(k); if (t) { const snap = jSnap(); t.nojeu = 1; persist(); render(); toast(`« ${t.n} » ne sera plus proposée ici.`, "Annuler", jUndo(snap), 5000); } }
  else return false;
  return true;
}

/* ============================== LA CARTE D'UN COURS (2.71) ==============================
   Les fiches d'un cours, reliées comme ton jeu : par position de départ, chaque technique (« Je »), les réactions de
   l'adversaire qu'il montre (« S'il… » → ta réponse) et les enchaînements (« Ensuite »). Une réaction ou un enchaînement
   qui nomme une autre fiche y renvoie. Tout se calcule depuis les fiches : rien à payer, rien à attendre. */
const CRX = /^(?:s'ils?|si l'adversaire|si ton adversaire|si (?:le partenaire|ton partenaire|l'autre)|si il|quand il|quand l'adversaire|lorsqu'il|if (?:he|they|your opponent))\s+(.+?)\s*(?:\s[:;→]|[:;→]|,\s*(?:alors\s+)?|\s+-\s+|\s+—\s+)\s*(.+)$/i;
function crSplit(tx){
  const s = String(tx || "").trim(), m = s.match(CRX);
  if (m && m[2].length > 2) return {lui:m[1].replace(/[,.]$/, ""), moi:m[2].replace(/^(tu|on)\s+/i, "").replace(/\.$/, "")};
  return {lui:s.replace(/^(s'il|si il|quand il|il)\s+/i, "").replace(/\.$/, ""), moi:""};
}
/* Une autre fiche du cours nommée dans un texte (son nom, ou ses mots principaux) */
function crRef(v, i, tx){
  const t = jNorm(tx); let best = -1, sc = 0;
  v.ch.forEach((c, j) => { if (j === i) return; const n = jNorm(c.n); if (n.length > 3 && t.includes(n)) { if (n.length + 100 > sc) { best = j; sc = n.length + 100; } return; }
    const W = n.split(/[^a-z0-9]+/).filter(w => w.length > 3 && !/^(depuis|contre|avec|dans|pour|sous|garde|position)$/.test(w)); const hit = W.filter(w => t.includes(w)).length;
    if (W.length && hit >= Math.min(2, W.length) && hit * 10 > sc) { best = j; sc = hit * 10; } });
  return best;
}
const crTx = z => Array.isArray(z) ? z[0] : z;
function crGroups(v){
  const G = new Map();
  v.ch.forEach((c, i) => { const k = (typeof nodeFiche === "function" && nodeFiche(c)) || "?"; if (!G.has(k)) G.set(k, []); G.get(k).push(i); });
  return [...G.entries()].map(([k, L]) => ({k, n:k === "?" ? "Autres situations" : nodeN(k), L}));
}
function renderCarte(id){
  const v = vidOf(id); if (!v) return go("ecole");
  const G = crGroups(v), placed = i => typeof techOfFiche === "function" && techOfFiche(v, i) && jPlaced(techOfFiche(v, i).id);
  const fb = (i, cls = "") => `<button class="jx-en${cls}" data-act="go" data-tab="ecole" data-sub="fiche:${esc(v.id)}:${i}"><b>Je</b> ${esc(v.ch[i].n)}</button>`;
  const ref = (i, tx) => { const j = crRef(v, i, tx); return j >= 0 ? `<button class="jx-ln" data-act="go" data-tab="ecole" data-sub="fiche:${esc(v.id)}:${j}">→ ${esc(v.ch[j].n)}</button>` : ""; };
  const fiche = i => { const c = v.ch[i], R = (c.react || []).map(crTx).filter(Boolean), N = (c.next || []).map(crTx).filter(Boolean);
    return `<div class="jx-e moi" style="--k:var(--tapis)">${fb(i)}
      <div class="jx-s jx-x"><div class="jx-k">
        ${c.pos ? `<p class="cr-pos">${esc(c.pos)}</p>` : ""}
        ${R.map(tx => { const r = crSplit(tx); return `<div class="jx-e lui" style="--k:var(--warn)"><span class="jx-en"><b>S'il</b> ${esc(r.lui)}</span>
          ${r.moi ? `<div class="jx-s jx-x"><div class="jx-k"><div class="jx-e moi" style="--k:var(--cardio)"><span class="jx-en"><b>Je</b> ${esc(r.moi)}</span>${ref(i, tx)}</div></div></div>` : ref(i, tx)}</div>`; }).join("")}
        ${N.map(tx => `<div class="jx-e moi" style="--k:var(--cardio)"><span class="jx-en"><b>Ensuite</b> ${esc(tx)}</span>${ref(i, tx)}</div>`).join("")}
        <div class="jx-add">${placed(i) ? `<span class="cr-in">${I.check}Dans ton jeu</span>` : `<button class="chip" data-act="jx-placef" data-k="${esc(v.id)}" data-v="${i}">${I.add}Ajouter à mon jeu</button>`}</div>
      </div></div></div>`; };
  const nR = v.ch.reduce((a, c) => a + (c.react?.length || 0), 0), nN = v.ch.reduce((a, c) => a + (c.next?.length || 0), 0);
  view().innerHTML = backTo("ecole", esc(v.n.length > 26 ? v.n.slice(0, 24) + "…" : v.n), "video:" + v.id) + H("Carte du cours", `${esc(v.n)} · ${pl(v.ch.length, "fiche")}, ${pl(nR, "réaction")} de l'adversaire, ${pl(nN, "enchaînement")}. Touche une technique pour ouvrir sa fiche.`) + `
    <div class="card jx">${G.map(g => `<div class="jx-s" id="cr-${esc(g.k)}"><div class="jx-h"><span class="jx-sn">${esc(g.n)}</span></div><div class="jx-k">${g.L.map(fiche).join("")}</div></div>`).join("")}</div>
    <div class="pg-lg"><span><i style="--k:var(--tapis)"></i>La technique</span><span><i class="lui"></i>Sa réaction</span><span><i style="--k:var(--cardio)"></i>Ta réponse, ou la suite</span></div>
    ${v.ch.some((c, i) => !placed(i)) ? `<p class="small" style="margin-top:12px">« Ajouter à mon jeu » place la technique dans ton jeu, depuis la situation de ton choix.</p>` : ""}`;
}
