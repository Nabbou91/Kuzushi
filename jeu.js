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
const JLC = {maitrise:"var(--tapis)", cours:"var(--cardio)", retravailler:"var(--warn)", apprendre:"var(--ink3)", perso:"var(--c)"};
const JORD = {maitrise:0, cours:1, perso:2, retravailler:3, apprendre:4};
const jLvl = e => { const f = jFiche(jTechOf(e)); return f ? vkStatus(fkey(f.v, f.i)) : "perso"; };
const jBadge = e => { const l = jLvl(e); return l === "perso" ? "" : VST[l][0].toLowerCase(); };
const jPlay = e => { const f = jFiche(jTechOf(e)); return f ? `<button class="jc-pl" data-act="fk-at" data-k="${esc(f.v.id)}" data-v="${f.v.ch[f.i].t || 0}" aria-label="Revoir le passage">${I.play}</button>` : ""; };
/* Dessus, dessous, debout : deviné depuis le nom de la situation */
function jTag(s){
  if (!s || s.x) return ""; if (s.id === JROOT) return "debout"; if (jEnd(s)) return "fin";
  const N = typeof NODE !== "undefined" ? NODE[nodeGuess(s.n)] : null; if (!N) return "";
  return N.s === "dom" || N.s === "top" ? "dessus" : N.s === "bot" || N.s === "inf" ? "dessous" : N.k === "debout" ? "debout" : "au sol";
}
/* Où mène une branche, en une ligne */
function jWhere(e){
  const b = jS(e.b); if (!b) return "";
  if (!b.x) return "→ " + b.n;
  const n = jOut(b.id).length; return n ? `puis ${n} suite${n > 1 ? "s" : ""}` : "";
}
/* La situation où l'on est, et le chemin depuis le check */
function jPathTo(id){
  const T = jTree(), p = []; let cur = id, guard = 0;
  while (cur && cur !== JROOT && guard++ < 200) { p.unshift(cur); const e = jE(T.home[cur]); cur = e ? e.a : null; }
  return [JROOT, ...p];
}
function jHere(){
  let id = P().jeuAt; if (!id || !jS(id)) id = JROOT;
  let path = state.jxPath; if (!path || path[path.length - 1] !== id || path.some(x => !jS(x))) path = state.jxPath = jPathTo(id);
  return {id, path};
}
function jGoTo(id, dir){
  const cur = jHere(); let path = cur.path; const i = path.indexOf(id);
  if (i >= 0) { path = path.slice(0, i + 1); dir ||= "back"; }
  else if (jOut(cur.id).some(e => e.b === id)) { path = [...path, id]; dir ||= "fwd"; }
  else { path = jPathTo(id); dir ||= "fwd"; }
  state.jxPath = path; state.jxDir = dir; state.jxView = "sit"; P().jeuAt = id; persist();
}
function jCard(e){
  const lv = jLvl(e), b = jS(e.b), bd = jBadge(e);
  if (e.w === "moi") return `<div class="jc${lv === "maitrise" ? " pr" : ""}" style="--k:${JLC[lv]}"><button class="jc-go" data-act="jx-go" data-k="${e.b}"><span class="jc-1"><b>${esc(jCap(e.n))}</b>${bd ? `<span class="jc-bd">${esc(bd)}</span>` : ""}</span>${jWhere(e) ? `<small>${esc(jWhere(e))}</small>` : ""}</button>${jPlay(e)}<button class="jc-ed" data-act="jx-e" data-k="${e.id}" aria-label="Modifier">${I.pencil}</button></div>`;
  const ans = b ? jOut(b.id).filter(x => x.w === "moi").sort((x, y) => JORD[jLvl(x)] - JORD[jLvl(y)]) : [];
  return `<div class="jc lui" style="--k:var(--warn)"><button class="jc-go" data-act="jx-go" data-k="${e.b}"><span class="jc-1"><b>S'il ${esc(e.n)}</b></span>${b && !b.x ? `<small>→ ${esc(b.n)}</small>` : ""}
    ${ans.length ? `<span class="jc-a">→ Je ${esc(jLow(ans[0].n))}${ans.length > 1 ? ` <small>(+${ans.length - 1})</small>` : ""}</span>` : `<span class="jc-a q">Ta réponse ?</span>`}</button><button class="jc-ed" data-act="jx-e" data-k="${e.id}" aria-label="Modifier">${I.pencil}</button></div>`;
}
function jSitView(){
  const {id, path} = jHere(), s = jS(id), out = jOut(id), mine = out.filter(e => e.w === "moi").sort((a, b) => JORD[jLvl(a)] - JORD[jLvl(b)]);
  const his = out.filter(e => e.w === "lui"), ans = e => { const b = jS(e.b); return b && jOut(b.id).some(x => x.w === "moi"); };
  his.sort((a, b) => ans(a) - ans(b)); const cov = his.filter(ans).length, st = path.length > 4 ? path.length - 4 : 0, tag = jTag(s);
  const dir = state.jxDir; state.jxDir = null;
  return `<div class="jv${dir === "fwd" ? " in-r" : dir === "back" ? " in-l" : ""}">
    ${path.length > 1 ? `<div class="jv-cr">${st ? `<button class="chip" data-act="jx-go" data-k="${path[st - 1]}">…</button>` : ""}${path.slice(st, -1).map(p => `<button class="chip" data-act="jx-go" data-k="${p}">${esc(jS(p)?.x ? jCap(jS(p).n) : jS(p)?.n.replace(/ : on checke$/, ""))}</button>`).join("")}</div>` : ""}
    <div class="jv-h"><h2>${esc(jLbl(s))}</h2>${tag ? `<span class="jv-tag">${tag}</span>` : ""}<button class="jc-ed" data-act="${s.x ? "jx-e" : "jx-s"}" data-k="${s.x ? jIn(id)[0]?.id || "" : id}" aria-label="Modifier la situation">${I.pencil}</button></div>
    ${his.length ? `<div class="jv-g"><i style="width:${Math.round(cov / his.length * 100)}%"></i></div><p class="jv-s">${cov} sur ${his.length} de ses réactions ont une réponse</p>` : ""}
    ${s.note ? `<p class="jv-s jv-n">${esc(s.note)}</p>` : ""}
    ${jEnd(s) ? `<p class="jv-s" style="margin-top:14px">La fin de la branche. Bravo.</p>` : `
    <div class="jv-l"><span class="jv-ic" style="--k:var(--tapis)">${I.bolt}</span>Tes options</div>
    ${mine.map(jCard).join("") || `<p class="jv-s jv-e">${id === JROOT ? "Vous checkez, debout. Qu'est-ce que tu fais ?" : "Aucune option ici pour l'instant."}</p>`}
    <button class="btn sm block line jv-add" data-act="jx-add" data-k="${id}" data-v="moi">${I.add}Une option</button>
    <div class="jv-l"><span class="jv-ic" style="--k:var(--warn)">${I.warn || I.bolt}</span>Ses réactions</div>
    ${his.map(jCard).join("") || `<p class="jv-s jv-e">Qu'est-ce qu'il peut faire ici ? Prévois-le.</p>`}
    <button class="btn sm block line jv-add" data-act="jx-add" data-k="${id}" data-v="lui">${I.add}Une réaction</button>
    ${jSugHtml(id)}`}</div>`;
}
/* La vue d'ensemble : l'arbre replié, une ligne par situation, un point par option */
function jAllView(){
  const T = jTree(), rows = [], seen = new Set();
  const walk = (id, d) => { if (seen.has(id)) return; seen.add(id); rows.push([id, d]);
    [...jOut(id)].sort((a, b) => (a.w === "lui") - (b.w === "lui")).forEach(e => { if (T.home[e.b] === e.id) walk(e.b, d + 1); }); };
  walk(JROOT, 0);
  return `<div class="card jo">${rows.map(([id, d]) => { const s = jS(id), mine = jOut(id).filter(e => e.w === "moi"), his = jOut(id).filter(e => e.w === "lui");
    const lbl = s.x ? `${jIn(id)[0]?.w === "lui" ? "S'il" : "Je"} ${s.n}` : s.n;
    return `<button class="jo-r${s.x ? " x" : ""}" style="--d:${Math.min(d, 6)}" data-act="jx-go" data-k="${id}"><span class="jo-n">${esc(lbl)}</span><span class="jo-d">${mine.map(e => `<i style="--k:${JLC[jLvl(e)]}"></i>`).join("")}</span>
      <span class="jo-m">${jEnd(s) ? `<em class="ok">fin</em>` : jImp(s) ? `<em class="q">sans réponse</em>` : his.length ? `${his.length} réac.` : ""}</span></button>`; }).join("")}</div>
    <div class="pg-lg"><span><i style="--k:var(--tapis)"></i>Fiche maîtrisée</span><span><i style="--k:var(--cardio)"></i>En cours</span><span><i style="--k:var(--ink3)"></i>À apprendre</span><span><i style="--k:var(--c)"></i>À toi</span></div>`;
}
function renderJeu(){
  if (jGc()) persist();
  const j = jeu(), v = state.jxView === "all" ? "all" : "sit", mineN = j.e.filter(e => e.w === "moi").length, imps = j.s.filter(jImp);
  const free = (DB.techs || []).filter(t => !jPlaced(t.id) && !t.nojeu);
  const nS = j.s.filter(s => !s.x).length;
  view().innerHTML = H("Mon jeu", j.e.length ? `${pl(nS, "situation")} · ${pl(mineN, "option")} · ${imps.length} sans réponse` : "Ton combat depuis le check : tes options, ses réactions, tes réponses.") + `
    ${jRevCard("jeu")}
    <div class="jv-sw">${seg("jx-view", v, [["sit", "Une situation"], ["all", "Vue d'ensemble"]])}</div>
    ${v === "sit" ? jSitView() : jAllView()}
    ${v === "sit" && imps.length ? `<section class="sec"><h2>Sans réponse</h2><div class="chips">${imps.slice(0, 8).map(s => `<button class="chip" data-act="jx-go" data-k="${s.id}">${esc(jLbl(s))}</button>`).join("")}</div></section>` : ""}
    ${free.length ? `<section class="sec"><h2>Pas encore dans ton jeu</h2><p class="small">Tes techniques (de l'École ou ajoutées à la main). Place-les : depuis quelle situation ?</p><div class="list">${free.slice(0, 30).map(t => `<div class="jx-fr"><button class="li noic" data-act="jx-place" data-k="${t.id}"><span><b>${esc(t.n)}</b><span>${esc(t.src ? "De l'École" : "Ajoutée à la main")}</span></span><span class="chev">${I.chev}</span></button><button class="linkbtn" data-act="jx-nojeu" data-k="${t.id}">Ignorer</button></div>`).join("")}</div></section>` : ""}`;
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
      ${e && w === "moi" && t0 ? (f => `<p class="small" style="margin:0">${f ? `De la fiche « ${esc(f.v.ch[f.i].n)} » · ${esc(VST[vkStatus(fkey(f.v, f.i))][0].toLowerCase())}. <button class="linkbtn" data-act="go" data-tab="ecole" data-sub="fiche:${esc(f.v.id)}:${f.i}">Ouvrir la fiche</button>` : `<button class="linkbtn" data-act="tech-edit" data-k="${t0.id}">Note et vidéo de la technique</button>`}</p>`)(jFiche(t0)) : ""}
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
  else if (a === "jx-go") { if (!jS(k)) return true; closeSheet(); jGoTo(k); if (state.tab !== "jeu" || state.sub) go("jeu"); else { render(); $("#scroller")?.scrollTo({top:0, behavior:"smooth"}); } }
  else if (a === "jx-view") { state.jxView = v; render(); }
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
    jPrune(); jGc(); persist(); closeSheet(); render();
    toast(z.id ? "Branche modifiée." : !jEnd(dest) && !jOut(dest.id).length ? (z.w === "lui" ? "Ajouté. Et là, ta réponse ?" : "Ajouté. Et s'il réagit ?") : "Branche ajoutée.", "Annuler", jUndo(snap), 5000); }
  else if (a === "jx-del") { const snap = jSnap(); j.e = j.e.filter(e => e.id !== k); jPrune(); jGc(); persist(); closeSheet(); render(); toast("Branche supprimée.", "Annuler", jUndo(snap), 6000); }
  else if (a === "jx-ssave") { const s = jS(k), n = String($("#jq-sn")?.value || "").trim().slice(0, 50); if (!s) return true;
    if (n) { const other = jFind(n); if (other && other.id !== s.id) { toast("Une autre situation porte déjà ce nom."); return true; } s.n = n; }
    s.note = String($("#jq-note")?.value || "").slice(0, 600); persist(); closeSheet(); render(); }
  else if (a === "jx-sdel") { const snap = jSnap(); j.e = j.e.filter(e => e.b !== k && e.a !== k); j.s = j.s.filter(s => s.id !== k); jPrune(); jGc(); persist(); closeSheet(); render(); toast("Situation supprimée.", "Annuler", jUndo(snap), 6000); }
  else if (a === "jx-place") jPlaceSheet(k);
  else if (a === "jx-more") { state.jxMore = k || null; render(); }
  else if (a === "jx-sugf") { const p = v.split(":"), i = +p.pop(), vid = p.join(":"), c = vidOf(vid)?.ch[i]; if (!c) return true; const t = ficheTechObj(vid, i); t.jeu = 1; jAddFrom(k, "moi", c.n, t); }
  else if (a === "jx-sugr") { const p = v.split(":"), r = +p.pop(), i = +p.pop(); jReactAdd(k, p.join(":"), i, r, true); }
  else if (a === "jx-suga") { const p = v.split(":"), r = +p.pop(), i = +p.pop(), vid = p.join(":"), V = vidOf(vid), z = crSplit(crTx(V?.ch[i]?.react?.[r])); if (!z.moi) return true;
    const moi = jClean(z.moi, "moi"), fr = nodeGuess(jS(k)?.n) || "garde"; jAddFrom(k, "moi", moi, {id:uid("tech"), created:today(), updated:today(), n:jCap(moi), from:fr, to:toGuess(moi), pos:NODE2POS[fr], disc:"both", status:"decouverte", review:false, video:null, note:"", jeu:1, srcR:{v:vid, c:i, r}}); }
  else if (a === "jx-rev") { const L = jRevDue().sort(() => Math.random() - .5).slice(0, 12); sheetState.jr = {L, i:0, ok:0, shown:false}; jRevSheet(); }
  else if (a === "jx-rshow") { if (sheetState.jr) { sheetState.jr.shown = true; jRevSheet(); } }
  else if (a === "jx-rok" || a === "jx-rko") jRevMark(a === "jx-rok");
  else if (a === "jx-react") { const [i, r] = v.split(":").map(Number); jReactSheet(k, i, r); }
  else if (a === "jx-reactat") { const p = v.split(":"), r = +p.pop(), i = +p.pop(); jReactAdd(k, p.join(":"), i, r); }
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
  if (state.crOpen?.v !== v.id) state.crOpen = {v:v.id, s:new Set()};
  const O = state.crOpen.s, G = crGroups(v), tf = i => typeof techOfFiche === "function" ? techOfFiche(v, i) : null, placed = i => tf(i) && jPlaced(tf(i).id);
  const ref = (i, tx) => { const j = crRef(v, i, tx); return j >= 0 ? `<button class="cr-ref" data-act="cr-go" data-k="${j}">${I.chev}Fiche « ${esc(v.ch[j].n)} »</button>` : ""; };
  const fiche = i => { const c = v.ch[i], R = (c.react || []).map(crTx).filter(Boolean), N = (c.next || []).map(crTx).filter(Boolean), open = O.has(i);
    const cnt = [R.length ? pl(R.length, "réaction") : "", N.length ? pl(N.length, "suite") : ""].filter(Boolean).join(" · ");
    return `<div class="cr-f${open ? " open" : ""}" id="cr-f${i}"><div class="cr-fh"><button class="cr-t" data-act="cr-tg" data-k="${i}" aria-expanded="${open}"><b>${esc(c.n)}</b>${c.idee ? `<small>${esc(c.idee)}</small>` : ""}${cnt ? `<small class="cr-c">${cnt}</small>` : ""}</button>
      <button class="cr-play" data-act="fk-at" data-k="${esc(v.id)}" data-v="${c.t || 0}" aria-label="Lancer le passage">${I.play}${mmss(c.t || 0)}</button></div>
      ${open ? `<div class="cr-b">${c.pos ? `<p class="cr-pos">Départ : ${esc(c.pos)}</p>` : ""}
        ${R.map((tx, r) => { const z = crSplit(tx), j = crRef(v, i, tx); return `<div class="cr-p"><div><span class="cr-who l">${I.warn}S'il</span> ${esc(z.lui)}</div>
          ${z.moi ? `<div class="cr-a"><span class="cr-who m">${I.bolt}Je</span> ${esc(z.moi)}</div>` : ""}${ref(i, tx)}
          <button class="linkbtn cr-add" data-act="jx-react" data-k="${esc(v.id)}" data-v="${i}:${r}">${I.add}Dans mon jeu</button></div>`; }).join("")}
        ${N.map(tx => `<div class="cr-p nx"><div><span class="cr-who m">${I.chev}Ensuite</span> ${esc(tx)}</div>${ref(i, tx)}</div>`).join("")}
        <div class="cr-ft">${placed(i) ? `<button class="cr-in" data-act="jx-go" data-k="${jeu().e.find(e => e.t === tf(i).id).a}">${I.check}Dans ton jeu</button>` : `<button class="btn sm sec" data-act="jx-placef" data-k="${esc(v.id)}" data-v="${i}">${I.add}Dans mon jeu</button>`}
          <button class="linkbtn" data-act="go" data-tab="ecole" data-sub="fiche:${esc(v.id)}:${i}">Toute la fiche</button></div></div>` : ""}</div>`; };
  const nR = v.ch.reduce((a, c) => a + (c.react?.length || 0), 0), nN = v.ch.reduce((a, c) => a + (c.next?.length || 0), 0);
  view().innerHTML = backTo("ecole", esc(v.n.length > 26 ? v.n.slice(0, 24) + "…" : v.n), "video:" + v.id) + H("Carte du cours", `${esc(v.n)} · ${pl(v.ch.length, "fiche")}, ${pl(nR, "réaction")} de l'adversaire, ${pl(nN, "enchaînement")}.`) + `
    <div class="row cr-tools"><button class="linkbtn" data-act="cr-all" data-v="${O.size ? 0 : 1}">${O.size ? "Tout replier" : "Tout déplier"}</button></div>
    ${G.map(g => `<section class="cr-g"><h2 class="cr-gh"><span>${esc(g.n)}</span>${(t => t ? `<span class="jv-tag">${t}</span>` : "")(NODE[g.k] ? (NODE[g.k].s === "dom" || NODE[g.k].s === "top" ? "dessus" : NODE[g.k].s === "bot" || NODE[g.k].s === "inf" ? "dessous" : g.k === "debout" ? "debout" : "") : "")}</h2>${g.L.map(fiche).join("")}</section>`).join("")}`;
  if (state.crFocus != null) { const i = state.crFocus; state.crFocus = null; requestAnimationFrame(() => { const el = document.getElementById("cr-f" + i); el?.scrollIntoView({block:"start", behavior:"smooth"}); el?.classList.add("cr-fl"); setTimeout(() => el?.classList.remove("cr-fl"), 1500); }); }
}
/* Une réaction d'un cours dans ton jeu : « s'il … » puis ta réponse, depuis la situation de ton choix */
function jReactSheet(vid, i, r){
  const v = vidOf(vid), tx = crTx(v?.ch[i]?.react?.[r]); if (!tx) return; const z = crSplit(tx), T = jTree();
  const L = jeu().s.filter(s => !jEnd(s) && s.id in T.home).sort((a, b) => T.depth[a.id] - T.depth[b.id]);
  openSheet(`<h2>Dans mon jeu</h2><p class="small"><b>S'il</b> ${esc(z.lui)}${z.moi ? ` → <b>je</b> ${esc(z.moi)}` : ""}</p><p class="small">Depuis quelle situation de ton jeu ?</p>
    <div class="list" style="margin-top:10px">${L.map(s => `<button class="li noic" data-act="jx-reactat" data-k="${s.id}" data-v="${esc(vid)}:${i}:${r}"><span><b>${esc(jLbl(s))}</b></span><span class="chev">${I.chev}</span></button>`).join("")}</div>`);
}
function jReactAdd(sid, vid, i, r, here){
  const v = vidOf(vid), tx = crTx(v?.ch[i]?.react?.[r]); if (!tx || !jS(sid)) return; const z = crSplit(tx), j = jeu(), snap = jSnap();
  const lui = jClean(z.lui, "lui"), mid = {id:uid("js"), n:lui, note:"", x:1}; j.s.push(mid); j.e.push({id:uid("je"), a:sid, b:mid.id, w:"lui", n:lui});
  if (z.moi) { const moi = jClean(z.moi, "moi"), end = {id:uid("js"), n:moi, note:"", x:1}, t = {id:uid("tech"), created:today(), updated:today(), n:jCap(moi), from:nodeGuess(jS(sid).n) || "garde", to:toGuess(moi), pos:NODE2POS[nodeGuess(jS(sid).n) || "garde"], disc:"both", status:"decouverte", review:false, video:null, note:"", jeu:1, srcR:{v:v.id, c:i, r}};
    j.s.push(end); DB.techs.push(t); j.e.push({id:uid("je"), a:mid.id, b:end.id, w:"moi", n:moi, t:t.id}); }
  persist(); closeSheet(); render();
  if (here) toast(z.moi ? "Ajouté : sa réaction et ta réponse." : "Ajouté. Il te reste à trouver ta réponse.", "Annuler", jUndo(snap), 5000);
  else toast(z.moi ? "Ajouté à ton jeu : sa réaction et ta réponse." : "Ajouté à ton jeu. Il te reste à trouver ta réponse.", "Voir", () => { jGoTo(sid); go("jeu"); }, 6000);
  return snap;
}

/* ============================== CE QUE TES COURS MONTRENT D'ICI (2.73) ==============================
   Dans une situation de ton jeu : les fiches de tes cours qui en partent, et les réactions de l'adversaire que tes
   instructeurs y traitent. Jamais un cours entier : une fiche, ou une ligne « S'il … : … », avec le cours en petit.
   Après une action de l'autre (« s'il sprawl ») : les réponses que tes cours donnent à cette action. */
const JSTOP = new Set(["dans", "avec", "pour", "sous", "depuis", "contre", "quand", "puis", "alors", "position", "ton", "son", "sur", "les", "des", "une", "ses", "tes", "mon", "ma", "sa", "il", "je", "tu", "le", "la", "de", "du", "et", "en", "au", "aux"]);
const jWords = t => new Set(jNorm(t).split(/[^a-z0-9]+/).filter(w => w.length > 3 && !JSTOP.has(w)));
const jOver = (A, t) => { const B = jWords(t); let n = 0; A.forEach(w => { if (B.has(w)) n++; }); return n; };
function jSugs(sid){
  const s = jS(sid); if (!s || jEnd(s)) return {F:[], R:[], A:[]};
  const out = jOut(sid), has = n => out.some(e => jNorm(e.n) === jNorm(n)), F = [], R = [], A = [];
  const lui = s.x && jIn(sid).some(e => e.w === "lui");
  if (lui) { /* ses actions → les réponses des cours */
    const W = jWords(s.n); if (!W.size) return {F, R, A};
    VIDEOS.forEach(v => v.ch.forEach((c, i) => (c.react || []).forEach((z0, r) => { const z = crSplit(crTx(z0)); if (!z.moi || has(jClean(z.moi, "moi"))) return;
      const sc = jOver(W, z.lui); if (sc) A.push({v, i, r, z, sc}); })));
    A.sort((a, b) => b.sc - a.sc); return {F, R, A};
  }
  const node = s.id === JROOT ? "debout" : nodeGuess(s.n), W = jWords(s.id === JROOT ? "" : s.n);
  VIDEOS.forEach(v => v.ch.forEach((c, i) => {
    const t = typeof techOfFiche === "function" ? techOfFiche(v, i) : null; const here = nodeFiche(c) === node;
    const sc = (here ? 10 : 0) + 3 * jOver(W, (c.pos || "") + " " + c.n);
    if ((here || sc >= 9) && !(t && jPlaced(t.id)) && !has(c.n)) F.push({v, i, c, sc, seen:vkStatus(fkey(v, i)) !== "apprendre"});
    if (here || sc >= 9) (c.react || []).forEach((z0, r) => { const z = crSplit(crTx(z0)), n = jClean(z.lui, "lui");
      if (!out.some(e => e.w === "lui" && (jNorm(e.n) === jNorm(n) || jOver(jWords(e.n), n) >= 2))) R.push({v, i, r, z, sc}); });
  }));
  F.sort((a, b) => b.sc - a.sc || b.seen - a.seen); R.sort((a, b) => b.sc - a.sc);
  return {F, R, A};
}
function jSugHtml(sid){
  const {F, R, A} = jSugs(sid), more = state.jxMore === sid, tot = F.length + R.length + A.length; if (!tot) return "";
  const play = (v, i) => `<button class="jc-pl" data-act="fk-at" data-k="${esc(v.id)}" data-v="${v.ch[i].t || 0}" aria-label="Voir le passage">${I.play}</button>`;
  const add = (act, val) => `<button class="sg-add" data-act="${act}" data-k="${sid}" data-v="${esc(val)}" aria-label="Ajouter à mon jeu">${I.add}</button>`;
  const rowF = x => `<div class="sg"><span class="sg-t"><b><em class="m">Je</em> ${esc(x.c.n)}</b><small>${esc(x.v.n)}${x.c.pos ? ` · départ : ${esc(x.c.pos)}` : ""}</small></span>${play(x.v, x.i)}${add("jx-sugf", x.v.id + ":" + x.i)}</div>`;
  const rowR = x => `<div class="sg"><span class="sg-t"><b><em class="l">S'il</em> ${esc(x.z.lui)}</b>${x.z.moi ? `<small class="sg-a">→ Je ${esc(jLow(x.z.moi))}</small>` : ""}<small>${esc(x.v.n)} · ${esc(x.v.ch[x.i].n)}</small></span>${play(x.v, x.i)}${add("jx-sugr", x.v.id + ":" + x.i + ":" + x.r)}</div>`;
  const rowA = x => `<div class="sg"><span class="sg-t"><b><em class="m">Je</em> ${esc(x.z.moi)}</b><small>S'il ${esc(x.z.lui)} · ${esc(x.v.n)}</small></span>${play(x.v, x.i)}${add("jx-suga", x.v.id + ":" + x.i + ":" + x.r)}</div>`;
  const L = [...A.map(rowA), ...F.slice(0, more ? 40 : 3).map(rowF), ...R.slice(0, more ? 40 : 2).map(rowR)], hidden = tot - L.length;
  return `<div class="jv-l"><span class="jv-ic" style="--k:var(--c)">${I.play}</span>Dans tes cours</div><div class="sg-l">${L.slice(0, more ? 80 : 5).join("")}</div>
    ${hidden > 0 || (!more && L.length > 5) ? `<button class="linkbtn sg-more" data-act="jx-more" data-k="${sid}">Voir plus (${tot - Math.min(L.length, 5)})</button>` : more ? `<button class="linkbtn sg-more" data-act="jx-more" data-k="">Voir moins</button>` : ""}`;
}
/* Ajouter depuis un cours, sans rien taper : l'action seule (l'arrivée s'ajoute plus tard avec le crayon) */
function jAddFrom(sid, w, n, tech){
  const j = jeu(), snap = jSnap(), d = {id:uid("js"), n, note:"", x:1}; j.s.push(d);
  const e = {id:uid("je"), a:sid, b:d.id, w, n}; if (tech) { DB.techs.push(tech); e.t = tech.id; } j.e.push(e);
  persist(); render(); toast("Ajouté à ton jeu.", "Annuler", jUndo(snap), 5000);
}

/* ============================== RÉVISER TON JEU (2.73) ==============================
   Des questions tirées de ton jeu : « tu es en demi-garde, il cherche le crossface : tu fais quoi ? », puis ta réponse
   (et le passage du cours). Révision espacée : su → l'intervalle double, à revoir → demain. P().jrev[clé] = {n (prochaine date), i (jours)} */
function jRevAll(){
  const j = jeu(), Q = [];
  j.e.filter(e => e.w === "lui").forEach(e => { const A = jOut(e.b).filter(x => x.w === "moi"); if (A.length) Q.push({k:"r:" + e.id, sit:jLbl(jS(e.a)), q:`S'il ${e.n}, tu fais quoi ?`, A}); });
  j.s.filter(s => !s.x && !jEnd(s)).forEach(s => { const A = jOut(s.id).filter(x => x.w === "moi"); if (A.length >= 2) Q.push({k:"s:" + s.id, sit:s.n, q:"Quelles sont tes options d'ici ?", A}); });
  return Q;
}
const jRevDue = () => { const R = P().jrev || {}, d = today(); return jRevAll().filter(q => !R[q.k] || R[q.k].n <= d); };
function jRevCard(where){
  const N = jRevDue().length; if (!N) return "";
  return `<${where === "before" ? "div" : "section"} class="${where === "before" ? "bc-sec" : "sec"}"><button class="${where === "before" ? "" : "card "}jr-c" data-act="jx-rev"><span class="jv-ic" style="--k:var(--c)">${I.tjeu}</span><span><b>Réviser ton jeu</b><small>${pl(N, "question")} · environ ${Math.max(1, Math.round(N * 0.3))} min</small></span>${I.chev}</button></${where === "before" ? "div" : "section"}>`;
}
function jRevSheet(){
  const z = sheetState.jr; if (!z) return; const q = z.L[z.i];
  if (!q) { openSheet(`<h2>C'est fait</h2><p class="small">${pl(z.ok, "réponse")} sue${z.ok > 1 ? "s" : ""} sur ${z.L.length}. Les autres reviendront demain.</p><button class="btn block" style="margin-top:14px" data-act="close-sheet">Fermer</button>`); render(); return; }
  openSheet(`<span class="eyebrow">Question ${z.i + 1} sur ${z.L.length}</span><p class="jr-sit">Tu es en « ${esc(q.sit)} »</p><h2 class="jr-q">${esc(q.q)}</h2>
    ${z.shown ? `<div class="jr-a">${q.A.map(e => `<div class="jr-r"><span><em>Je</em> ${esc(jLow(e.n))}${jS(e.b) && !jS(e.b).x ? ` <small>→ ${esc(jS(e.b).n)}</small>` : ""}</span>${jPlay(e)}</div>`).join("")}</div>
      <div class="grid2" style="margin-top:14px"><button class="btn sec" data-act="jx-rko">À revoir</button><button class="btn" data-act="jx-rok">Je savais</button></div>`
    : `<button class="btn block" style="margin-top:16px" data-act="jx-rshow">Voir ma réponse</button>`}`);
}
function jRevMark(ok){
  const z = sheetState.jr, q = z?.L[z.i]; if (!q) return; const R = P().jrev ||= {}, cur = R[q.k]?.i || 1, i = ok ? Math.min(60, cur * 2) : 1;
  R[q.k] = {n:addDays(today(), i), i}; if (ok) z.ok++; z.i++; z.shown = false; persist(); jRevSheet();
}
