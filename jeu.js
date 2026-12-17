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
  let id = jeu().at; if (!id || !jS(id)) id = JROOT;
  let path = state.jxPath; if (!path || path[path.length - 1] !== id || path.some(x => !jS(x))) path = state.jxPath = jPathTo(id);
  return {id, path};
}
function jGoTo(id, dir){
  const cur = jHere(); let path = cur.path; const i = path.indexOf(id);
  if (i >= 0) { path = path.slice(0, i + 1); dir ||= "back"; }
  else if (jOut(cur.id).some(e => e.b === id)) { path = [...path, id]; dir ||= "fwd"; }
  else { path = jPathTo(id); dir ||= "fwd"; }
  state.jxPath = path; state.jxDir = dir; state.jxView = "sit"; state.jxFull = false; state.crf = null; state.jxEdit = true; jeu().at = id; persist();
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
    ${id === JROOT && jDeps().length ? `<div class="jv-l"><span class="jv-ic" style="--k:var(--ink3)">${I.chev}</span>Autres départs</div><div class="chips">${jDeps().map(d => `<button class="chip" data-act="jx-go" data-k="${d.id}">${esc(d.n)}</button>`).join("")}</div>` : ""}
    <button class="btn sm block line jv-add" data-act="jx-add" data-k="${id}" data-v="moi">${I.add}Une option</button>
    <div class="jv-l"><span class="jv-ic" style="--k:var(--warn)">${I.warn || I.bolt}</span>Ses réactions</div>
    ${his.map(jCard).join("") || `<p class="jv-s jv-e">Qu'est-ce qu'il peut faire ici ? Prévois-le.</p>`}
    <button class="btn sm block line jv-add" data-act="jx-add" data-k="${id}" data-v="lui">${I.add}Une réaction</button>`}</div>`;
}
/* La vue d'ensemble (2.74, refaite en 2.75) : un arbre dessiné, de haut en bas. Une carte par situation ; une action sans arrivée est sa propre carte.
   Cartes teintées (vert : tes options, orange : ses réactions, foncé : le départ), flèches, + sous chaque carte, branches repliables,
   plein écran, pincement pour zoomer. Deux branches qui arrivent au même endroit : une seule carte, deux traits. */
const JW = 176, JH = 98, JGX = 18, JGY = 62;
function jAllView(){
  const T = jTree(), kids = {}, pos = {}, F = state.jxFold ||= new Set();
  Object.entries(T.home).forEach(([b, eid]) => { if (!eid) return; const e = jE(eid); (kids[e.a] ||= []).push(e); });
  Object.values(kids).forEach(L => L.sort((a, b) => (a.w === "lui") - (b.w === "lui")));
  const under = id => (kids[id] || []).reduce((n, e) => n + 1 + under(e.b), 0);
  let x = 0, maxD = 0;
  const place = (id, d) => { maxD = Math.max(maxD, d); const K = F.has(id) ? [] : kids[id] || [];
    if (!K.length) { pos[id] = {x, d}; x++; return; }
    K.forEach(e => place(e.b, d + 1)); pos[id] = {x:(pos[K[0].b].x + pos[K[K.length - 1].b].x) / 2, d}; };
  place(JROOT, 0); jDeps().forEach(d => { if (!pos[d.id]) { x += .35; place(d.id, 0); } });
  const W = Math.max(1, x) * (JW + JGX) + JGX, Hh = (maxD + 1) * (JH + JGY) + 24;
  const cx = id => JGX + pos[id].x * (JW + JGX), cy = id => 18 + pos[id].d * (JH + JGY);
  const lines = jeu().e.filter(e => pos[e.a] && pos[e.b] && !F.has(e.a)).map(e => {
    const x1 = cx(e.a) + JW / 2, y1 = cy(e.a) + JH, x2 = cx(e.b) + JW / 2, y2 = cy(e.b) - 3, m = (y1 + y2) / 2, home = T.home[e.b] === e.id;
    const d = y2 > y1 ? `M${x1},${y1} C${x1},${m} ${x2},${m} ${x2},${y2}` : `M${x1},${y1} C${x1},${y1 + 70} ${x2 + JW + 40},${y2 + JH / 2} ${x2 + JW + 3},${y2 + JH / 2}`;
    return `<path d="${d}" class="jt-l ${e.w}${home ? "" : " ln"}" marker-end="url(#jt-a-${e.w})"/>`; }).join("");
  const at = jeu().at;
  const cards = Object.keys(pos).map((id, n) => { const s = jS(id), ein = T.home[id] ? jE(T.home[id]) : null, imp = jImp(s), end = jEnd(s), tag = jTag(s);
    const k = ein?.w === "moi" ? JLC[jLvl(ein)] : ein?.w === "lui" ? "var(--warn)" : "var(--ink)";
    const pill = id === JROOT ? `<i class="jt-p r">Départ</i>` : s.dep ? `<i class="jt-p r">Autre départ</i>` : s.x ? `<i class="jt-p ${ein?.w}">${ein?.w === "lui" ? "S'il" : "Je"}</i>` : `<i class="jt-p s">${esc(tag || "situation")}</i>`;
    const via = ein && !s.x ? `<small>${ein.w === "lui" ? "s'il" : "je"} ${esc(ein.n)}</small>` : "";
    const nm = s.x ? (ein?.w === "lui" ? s.n : jLow(s.n)) : s.n, nk = (kids[id] || []).length, hid = F.has(id) ? under(id) : 0;
    return `<div class="jt-w${id === at ? " at" : ""}" style="left:${cx(id)}px;top:${cy(id)}px;--i:${Math.min(n, 30)}">
      <button class="jo-r jt-c${s.x ? " x" : " sit"}${ein?.w ? " " + ein.w : ""}${id === JROOT || s.dep ? " root" : ""}${imp ? " q" : ""}${end ? " end" : ""}" style="--k:${k}" data-act="jx-go" data-k="${id}">${pill}${via}<b>${esc(jCap(nm))}</b>${imp ? `<i class="jt-q">? ta réponse</i>` : end ? `<i class="jt-e">fin</i>` : jIn(id).length > 1 ? `<i class="jt-n">${jIn(id).length} chemins</i>` : ""}</button>
      ${end ? "" : `<button class="jt-plus" data-act="jx-tadd" data-k="${id}" aria-label="Ajouter depuis ici">${I.add}</button>`}
      ${nk ? `<button class="jt-f" data-act="jx-fold" data-k="${id}" aria-label="${hid ? "Déplier" : "Replier"}">${hid ? `+${hid} ▸` : "▾"}</button>` : ""}</div>`; }).join("");
  const j = jeu(), nO = j.e.filter(e => e.w === "moi").length, nR = j.e.filter(e => e.w === "lui").length, nQ = j.s.filter(jImp).length;
  const full = !!state.jxFull;
  return `<div class="jt-tb">${full ? `<b class="jt-ti">${esc(jGames()[P().jeuId].n)}</b>` : ""}<button class="btn sm sec" data-act="jx-zoom" data-v="0">Recentrer</button><button class="btn sm sec" data-act="jx-full">${full ? "Fermer" : "Plein écran"}</button></div>
    <div class="jt${full ? " full" : ""}" id="jt"><div class="jt-in" style="width:${W}px;height:${Hh}px;zoom:${state.jxZoom || 1}"><svg width="${W}" height="${Hh}" aria-hidden="true"><defs>${["moi", "lui"].map(w => `<marker id="jt-a-${w}" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" class="jt-ah ${w}"/></marker>`).join("")}</defs>${lines}</svg>${cards}</div></div>
    <p class="jt-sum">${pl(nO, "option")} · ${pl(nR, "réaction")}${nQ ? ` · <b>${nQ} sans réponse</b>` : ""} · pince pour zoomer</p>`;
}
/* Recentrer l'arbre sur la situation où tu en es ; pincer pour zoomer (ou Ctrl + molette) */
function jTreeFocus(fid){
  const box = $("#jt"), c = box && ((fid && box.querySelector(`.jt-w[data-id="${fid}"]`)) || box.querySelector(".jt-w.at") || box.querySelector(".jt-w")); if (!box || !c) return;
  const inn = box.firstElementChild, z0 = () => state.jxZoom || 1;
  /* iOS : après un passage en plein écran, la taille du cadre n'est pas encore connue au premier passage.
     On recentre donc aussi juste après, sinon l'écran reste sur une zone vide (tout blanc). */
  const center = () => { if (!box.isConnected) return;
    box.scrollLeft = Math.max(0, (c.offsetLeft + JW / 2) * z0() - box.clientWidth / 2); box.scrollTop = Math.max(0, c.offsetTop * z0() - 60); };
  center(); requestAnimationFrame(center); setTimeout(center, 160);
  let d0 = 0, zs = 1;
  const dist = t => Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY);
  const setZ = z => { z = Math.min(1.6, Math.max(.4, z)); const r = z / z0(); const cxs = box.scrollLeft + box.clientWidth / 2, cys = box.scrollTop + box.clientHeight / 2;
    state.jxZoom = z; inn.style.zoom = z; box.scrollLeft = cxs * r - box.clientWidth / 2; box.scrollTop = cys * r - box.clientHeight / 2; };
  box.addEventListener("touchstart", e => { if (e.touches.length === 2) { d0 = dist(e.touches); zs = z0(); } }, {passive:true});
  box.addEventListener("touchmove", e => { if (e.touches.length === 2 && d0) { e.preventDefault(); setZ(zs * dist(e.touches) / d0); } }, {passive:false});
  box.addEventListener("touchend", () => { d0 = 0; });
  box.addEventListener("wheel", e => { if (e.ctrlKey) { e.preventDefault(); setZ(z0() * (e.deltaY < 0 ? 1.1 : .9)); } }, {passive:false});
}
/* Le choix du jeu : une puce par jeu, + pour en créer un, ⋯ pour renommer ou supprimer */
function jGameBar(){
  const G = jGames(), cur = P().jeuId;
  return `<div class="jg">${Object.entries(G).map(([id, g]) => `<button class="jg-c" data-act="jx-game" data-k="${id}" aria-pressed="${id === cur}">${esc(g.n)}</button>`).join("")}<button class="jg-c jg-add" data-act="jx-gnew" aria-label="Nouveau jeu">${I.add}</button><button class="jg-c jg-add" data-act="jx-gedit" aria-label="Renommer ou supprimer ce jeu">${I.pencil}</button></div>`;
}
function jGameSheet(id){
  const g = id ? jGames()[id] : null;
  openSheet(`<h2>${g ? "Ce jeu" : "Nouveau jeu"}</h2><p class="small">${g ? "" : "Un autre arbre, qui part de son propre départ : en gi, en no-gi, ton jeu de garde, ton jeu debout…"}</p>
    <div style="margin-top:12px">${field("jg-n", "Nom", g?.n || "", `maxlength="30" placeholder="Ex. : No-gi, Jeu de garde, Debout"`)}</div>
    ${g ? "" : field("jg-r", "Le départ", "", `maxlength="50" placeholder="Début du combat : on checke"`)}
    <button class="btn block" style="margin-top:14px" data-act="jx-gsave" data-k="${id || ""}">${g ? "Renommer" : "Créer"}</button>
    ${g && Object.keys(jGames()).length > 1 ? `<button class="btn block line" style="margin-top:8px;color:var(--warn)" data-act="jx-gdel" data-k="${id}">${I.trash}Supprimer ce jeu</button>` : ""}`);
}
/* 2.97 : la page Mon jeu ne garde que l'essentiel — les jeux des vidéos (le plan de chaque cours) et un bouton
   pour créer son propre jeu. L'arbre personnel (situations, options, réactions, vue d'ensemble) s'ouvre à part. */
function renderJeu(){
  if (jGc()) persist();
  /* 2.77 : le plan d'un cours (son flowchart) ouvre par-dessus, jusqu'au retour */
  if (state.crf) { const cv = vidOf(state.crf); if (cv && (cv.ch || []).length) return crfPlanView(cv); state.crf = null; }
  const plans = VIDEOS.filter(x => (x.ch || []).length > 1);
  const planList = plans.length ? `<div class="list">${plans.map(x => `<button class="li" data-act="crf-open" data-k="${esc(x.id)}"><span class="ic" style="--k:var(--c)">${I.tjeu}</span><span><b>${esc(x.n)}</b><span>${pl(x.ch.length, "fiche")} · ${pl(crRxN(x), "réaction")}</span></span><span class="chev">${I.chev}</span></button>`).join("")}</div>` : `<p class="small">Les cours de l'École apparaissent ici avec leur plan.</p>`;
  if (!state.jxEdit) {
    view().innerHTML = H("Mon jeu", "Les jeux des vidéos et ton propre jeu.") + `
      <section class="sec"><h2>Les jeux des vidéos</h2><p class="small">Le plan de chaque cours : les options par position, les réactions et les suites. Touche un cours pour l'ouvrir.</p>${planList}</section>
      <section class="sec"><h2>Ton jeu</h2><p class="small">Ton propre jeu : depuis le check, tes options, ses réactions et tes réponses.</p><button class="btn block" data-act="jx-edit">${I.tjeu}Créer mon jeu</button></section>`;
    return;
  }
  if (state.jxView === "all") requestAnimationFrame(jTreeFocus);
  if (typeof vSync === "function") vSync();
  const j = jeu(), v = state.jxView === "all" ? "all" : "sit", mineN = j.e.filter(e => e.w === "moi").length, imps = j.s.filter(jImp);
  const nS = j.s.filter(s => !s.x).length, gname = jGames()[P().jeuId].n;
  view().innerHTML = `<button class="back" data-act="jx-home">${I.back}Mon jeu</button>` + H(esc(gname), j.e.length ? `${pl(nS, "situation")} · ${pl(mineN, "option")} · ${imps.length} sans réponse` : "Ton combat depuis le check : tes options, ses réactions, tes réponses.") + `
    ${jGameBar()}
    <div class="jv-sw">${seg("jx-view", v, [["sit", "Une situation"], ["all", "Vue d'ensemble"]])}</div>
    ${v === "sit" ? jSitView() : jAllView()}
    ${v === "sit" && imps.length ? `<section class="sec"><h2>Sans réponse</h2><div class="chips">${imps.slice(0, 8).map(s => `<button class="chip" data-act="jx-go" data-k="${s.id}">${esc(jLbl(s))}</button>`).join("")}</div></section>` : ""}`;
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
    ${e ? "" : `<button class="btn block sec" style="margin-top:8px" data-act="jx-save" data-v="again">${I.add}Enregistrer et ${w === "lui" ? "ajouter une autre réaction" : "ajouter une autre option"}</button>`}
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
  if (a === "jx-edit") { state.jxEdit = true; state.crf = null; state.jxFull = false; render(); $("#scroller")?.scrollTo({top:0}); }
  else if (a === "jx-home") { state.jxEdit = false; state.jxFull = false; closeSheet(); render(); $("#scroller")?.scrollTo({top:0}); }
  else if (a === "jx-add") { closeSheet(); setTimeout(() => jEdgeSheet(k, v), 60); }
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
    if (v === "again") { jEdgeSheet(z.a, z.w); setTimeout(() => $("#jq-n")?.focus(), 50); toast(`« ${n} » ajouté. ${z.w === "lui" ? "Une autre réaction ?" : "Une autre option ?"}`, "Annuler", () => { closeSheet(); jUndo(snap)(); }, 4000); return true; }
    toast(z.id ? "Branche modifiée." : !jEnd(dest) && !jOut(dest.id).length ? (z.w === "lui" ? "Ajouté. Et là, ta réponse ?" : "Ajouté. Et s'il réagit ?") : "Branche ajoutée.", "Annuler", jUndo(snap), 5000); }
  else if (a === "jx-del") { const snap = jSnap(); j.e = j.e.filter(e => e.id !== k); jPrune(); jGc(); persist(); closeSheet(); render(); toast("Branche supprimée.", "Annuler", jUndo(snap), 6000); }
  else if (a === "jx-ssave") { const s = jS(k), n = String($("#jq-sn")?.value || "").trim().slice(0, 50); if (!s) return true;
    if (n) { const other = jFind(n); if (other && other.id !== s.id) { toast("Une autre situation porte déjà ce nom."); return true; } s.n = n; }
    s.note = String($("#jq-note")?.value || "").slice(0, 600); persist(); closeSheet(); render(); }
  else if (a === "jx-sdel") { const snap = jSnap(); j.e = j.e.filter(e => e.b !== k && e.a !== k); j.s = j.s.filter(s => s.id !== k); jPrune(); jGc(); persist(); closeSheet(); render(); toast("Situation supprimée.", "Annuler", jUndo(snap), 6000); }
  else if (a === "jx-place") jPlaceSheet(k);
  else if (a === "jx-game") { P().jeuId = k; state.jxPath = null; persist(); render(); }
  else if (a === "jx-gnew") jGameSheet(null);
  else if (a === "jx-gedit") jGameSheet(P().jeuId);
  else if (a === "jx-gsave") { const n = String($("#jg-n")?.value || "").trim().slice(0, 30); if (!n) { toast("Donne un nom à ce jeu."); return true; }
    if (k) jGames()[k].n = n;
    else { const id = uid("g"), r = String($("#jg-r")?.value || "").trim().slice(0, 50); jGames()[id] = {n, s:[{id:JROOT, n:r || "Début du combat : on checke", note:""}], e:[]}; P().jeuId = id; state.jxPath = null; }
    persist(); closeSheet(); render(); }
  else if (a === "jx-gdel") { const snap = jSnap(), n = jGames()[k]?.n; delete P().jeux[k]; P().jeuId = Object.keys(P().jeux)[0]; state.jxPath = null; jGc(); persist(); closeSheet(); render(); toast(`« ${n} » supprimé.`, "Annuler", jUndo(snap), 8000); }
  else if (a === "jx-zoom") { const z = state.jxZoom || 1; state.jxZoom = +v ? Math.min(1.6, Math.max(.4, Math.round((z + .2 * +v) * 10) / 10)) : 1; render(); }
  else if (a === "jx-full") { state.jxFull = !state.jxFull; render(); }
  else if (a === "jx-fold") { const F = state.jxFold ||= new Set(); F.has(k) ? F.delete(k) : F.add(k); render(); }
  else if (a === "jx-tadd") { const s = jS(k); openSheet(`<h2>Depuis « ${esc(jLbl(s))} »</h2><div class="grid2" style="margin-top:14px"><button class="btn" data-act="jx-add" data-k="${k}" data-v="moi">${I.add}Une option</button><button class="btn sec" data-act="jx-add" data-k="${k}" data-v="lui">${I.add}Une réaction</button></div>`); }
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
function renderCarte(id){
  const v = vidOf(id); if (!v) return go("ecole");
  if (state.crOpen?.v !== v.id) state.crOpen = {v:v.id, s:new Set()};
  const O = state.crOpen.s, G = crGroups(v), tf = i => typeof techOfFiche === "function" ? techOfFiche(v, i) : null, placed = i => tf(i) && jPlaced(tf(i).id);
  const ref = (i, tx) => { const j = crRef(v, i, tx); return j >= 0 ? `<button class="cr-ref" data-act="cr-go" data-k="${j}">${I.chev}Fiche « ${esc(v.ch[j].n)} »</button>` : ""; };
  const fiche = i => { const c = v.ch[i], R = (c.react || []).map((tx, r) => ({tx, r})).filter(x => crSplit(crTx(x.tx)).lui), N = (c.next || []).map(crTx).filter(Boolean), open = O.has(i);
    const cnt = [R.length ? pl(R.length, "réaction") : "", N.length ? pl(N.length, "suite") : ""].filter(Boolean).join(" · ");
    return `<div class="cr-f${open ? " open" : ""}" id="cr-f${i}"><div class="cr-fh"><button class="cr-t" data-act="cr-tg" data-k="${i}" aria-expanded="${open}"><b>${esc(c.n)}</b>${c.idee ? `<small>${esc(c.idee)}</small>` : ""}${cnt ? `<small class="cr-c">${cnt}</small>` : ""}</button>
      <button class="cr-play" data-act="fk-at" data-k="${esc(v.id)}" data-v="${c.t || 0}" aria-label="Lancer le passage">${I.play}${mmss(c.t || 0)}</button></div>
      ${open ? `<div class="cr-b">${c.pos ? `<p class="cr-pos">Départ : ${esc(c.pos)}</p>` : ""}
        ${R.map(({tx, r}) => { const z = crSplit(tx), j = crRef(v, i, tx); return `<div class="cr-p"><div><span class="cr-who l">${I.warn}S'il</span> ${esc(z.lui)}</div>
          ${z.moi ? `<div class="cr-a"><span class="cr-who m">${I.bolt}Je</span> ${esc(z.moi)}</div>` : ""}<button class="linkbtn cr-eq" data-act="fk-at" data-k="${esc(v.id)}" data-v="${c.t || 0}">${I.play}Écouter ce passage · ${mmss(c.t || 0)}</button>${ref(i, tx)}
          <button class="linkbtn cr-add" data-act="jx-react" data-k="${esc(v.id)}" data-v="${i}:${r}">${I.add}Dans mon jeu</button></div>`; }).join("")}
        ${N.map(tx => `<div class="cr-p nx"><div><span class="cr-who m">${I.chev}Ensuite</span> ${esc(tx)}</div><button class="linkbtn cr-eq" data-act="fk-at" data-k="${esc(v.id)}" data-v="${c.t || 0}">${I.play}Écouter ce passage · ${mmss(c.t || 0)}</button>${ref(i, tx)}</div>`).join("")}
        <div class="cr-ft">${placed(i) ? `<button class="cr-in" data-act="jx-go" data-k="${jeu().e.find(e => e.t === tf(i).id).a}">${I.check}Dans ton jeu</button>` : `<button class="btn sm sec" data-act="jx-placef" data-k="${esc(v.id)}" data-v="${i}">${I.add}Dans mon jeu</button>`}
          <button class="linkbtn" data-act="go" data-tab="ecole" data-sub="fiche:${esc(v.id)}:${i}">Toute la fiche</button></div></div>` : ""}</div>`; };
  const nR = crRxN(v), nN = v.ch.reduce((a, c) => a + (c.next?.length || 0), 0);
  view().innerHTML = backTo("ecole", esc(v.n.length > 26 ? v.n.slice(0, 24) + "…" : v.n), "video:" + v.id) + H("Carte du cours", `${esc(v.n)} · ${pl(v.ch.length, "fiche")}, ${pl(nR, "réaction")} de l'adversaire, ${pl(nN, "enchaînement")}.`) + `
    <div class="row cr-tools"><button class="linkbtn" data-act="cr-all" data-v="${O.size ? 0 : 1}">${O.size ? "Tout replier" : "Tout déplier"}</button></div>
    ${G.map(g => `<section class="cr-g"><h2 class="cr-gh"><span>${esc(g.n)}</span>${(t => t ? `<span class="jv-tag">${t}</span>` : "")(NODE[g.k] ? (NODE[g.k].s === "dom" || NODE[g.k].s === "top" ? "dessus" : NODE[g.k].s === "bot" || NODE[g.k].s === "inf" ? "dessous" : g.k === "debout" ? "debout" : "") : "")}</h2>${g.L.map(fiche).join("")}</section>`).join("")}`;
  if (state.crFocus != null) { const i = state.crFocus; state.crFocus = null; requestAnimationFrame(() => { const el = document.getElementById("cr-f" + i); el?.scrollIntoView({block:"start", behavior:"smooth"}); el?.classList.add("cr-fl"); setTimeout(() => el?.classList.remove("cr-fl"), 1500); }); }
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
function crSitLegacy(raw){ const p = crSitLegacyParts(raw); return p ? p.label : null; }
/* 2.95 : la liste fermée des positions de départ. Une fiche commence à une position de cette liste
   (« Adversaire sur le dos, la jambe tendue » : la position, puis un détail court). */
const CRF_POS = ["Garde assise adverse", "Demi-garde", "Sa garde fermée", "Nord-sud", "Headquarters", "Toreando", "Jambes en l'air", "Stack", "Adversaire inversé", "Chevilles contrôlées", "Contrôle des tibias", "Back step", "Leg drag", "Adversaire sur le dos", "Debout", "Ta garde fermée", "Ta demi-garde", "Ta garde ouverte", "Garde ouverte adverse", "Mount", "Sous le mount", "Side control", "Sous le side control", "Knee on belly", "Son dos", "Il a ton dos", "Tortue adverse", "Ta tortue", "Sit out", "Front headlock", "Jambes emmêlées"];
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
function crSitNames(v){ return crSitMeta(v).labels; }
const crSitKey = s => jNorm(s).replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "sit";
const crSitId = s => "cf:sit:" + crSitKey(s);
/* Une explication n'est pas une action : « Pourquoi… », « Objectif… », « Principe… » restent dans l'École, pas comme case du plan. */
/* Une fiche qui n'est pas une option : une explication, ou (2.99) les bases d'une position (`type:"base"` : posture, distance…).
   Elle reste dans le plan, sous « Les bases de cette étape », jamais comme une option. */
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
function crfDests(c, fromBase, bases, strict){
  let out = [];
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
  const strict = !!meta.fixed || v.ch.some(c => [...(c.next || []), ...(c.react || [])].some(t => /^\s*(?:→\s*)?Suite\s*:/i.test(String(crTx(t) || ""))));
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
    const from = B[i], ds = crfDests(c, from, bases, strict).filter(b => canGo(i, b)); dests[i] = ds;
    ds.forEach(b => addEdge(from, b, i));
    [...(c.next || []), ...(c.react || [])].map(crTx).filter(Boolean).forEach(tx => {
      const r = crRef(v, i, tx, strict);
      if (r >= 0 && r !== i && B[r] && B[r] !== from && !ds.includes(B[r]) && !crfIsNote(v.ch[r]) && canGo(i, B[r])) addEdge(from, B[r], i);
    });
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
  return {meta, S, B, stages, stageMap, bases, root, edges, dests, children, steps};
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
function crfIssues(v){
  const fl = crfFlow(v), out = [], meta = fl.meta;
  const noPos = v.ch.filter((c, i) => !crfIsNote(c) && !String(c.pos || "").trim()).length;
  if (noPos) out.push(`${pl(noPos, "fiche")} sans position de départ (« pos »).`);
  if (!meta.fixed) out.push("Les positions de départ sont du texte libre : Tako doit les deviner.");
  let noAns = 0, badSuite = 0;
  v.ch.forEach(c => { if (crfIsNote(c)) return;
    (c.react || []).map(crTx).filter(Boolean).forEach(tx => { const z = crSplit(tx); if (z.lui && !z.moi) noAns++; });
    [...(c.next || []), ...(c.react || [])].map(t => String(crTx(t) || "").trim()).forEach(t => {
      const m = t.match(/^(?:→\s*)?Suite\s*:\s*(.+)$/i); if (!m) return;
      const want = jNorm(m[1].split(/[.!?;(]/)[0].trim());
      if (![...fl.bases.keys()].some(b => { const nb = jNorm(b); return nb === want || want.startsWith(nb + " ") || want.startsWith(nb + ","); })) badSuite++;
    }); });
  if (noAns) out.push(`${pl(noAns, "réaction")} de l'adversaire sans réponse de ta part dans la fiche.`);
  if (badSuite) out.push(`${pl(badSuite, "suite")} « Suite : … » ne correspond à aucune situation du plan.`);
  const isol = fl.steps.filter(s => !s.parent).length;
  if (isol > 1) out.push(`${pl(isol - 1, "étape")} sans lien avec le départ.`);
  return out;
}
/* La place de chaque étape dans le flowchart : les feuilles sont côte à côte, un parent se centre au-dessus
   de ses suites. Le même calcul sert à l'écran et au PDF. */
function crfLayout(fl, o = {}){
  const W = o.w || 164, H = o.h || 96, GX = o.gx || 18, GY = o.gy || 36, PAD = o.pad || 18, OFF = PAD * 2;
  const roots = (fl.steps || []).filter(s => !s.parent).map(s => s.g.base);
  const pos = new Map(); let cursor = 0, maxD = 0;
  const place = (base, depth, parent) => {
    const kids = (fl.children[base] || []).filter(b => fl.stageMap.has(b));
    let x;
    if (!kids.length) { x = cursor; cursor += W + GX; }
    else { const xs = kids.map(k => place(k, depth + 1, base)); x = (xs[0] + xs[xs.length - 1]) / 2; }
    pos.set(base, {x, y:PAD + depth * (H + GY), depth, parent});
    maxD = Math.max(maxD, depth);
    return x;
  };
  /* 2.99.1 : un autre départ se place à droite du plan, sur la rangée de l'étape qu'on travaille à ce moment du cours
     (celle dont la première fiche le précède juste), et pas tout en bas comme s'il venait à la fin. */
  const firstOf = b => fl.stageMap.get(b)?.first ?? 1e9;
  roots.forEach((r, i) => { const before = new Set(pos.keys());
    let d0 = 0;
    if (i) { let best = -1; pos.forEach((p, k) => { if (!p.alt) { const f = firstOf(k); if (f < firstOf(r) && f > best) { best = f; d0 = p.depth; } } }); }
    place(r, 0, null); pos.forEach((p, k) => { if (!before.has(k)) { p.depth += d0; p.y = PAD + p.depth * (H + GY); p.alt = i > 0; } });
    maxD = Math.max(...[...pos.values()].map(p => p.depth)); });
  /* Marge à gauche et à droite : les liens hors arbre contournent le plan par ces voies sans toucher les boîtes. */
  pos.forEach(p => { p.x += OFF; });
  const width = Math.max(1, cursor - GX) + OFF * 2, height = PAD * 2 + (maxD + 1) * H + maxD * GY;
  const nodes = [...pos.entries()].map(([base, p]) => ({base, ...p, g:fl.stageMap.get(base)}));
  const edges = [];
  pos.forEach((p, base) => {
    const kids = fl.children[base] || [];
    kids.forEach(k => { const q = pos.get(k); if (!q) return;
      edges.push({from:base, to:k, x1:p.x + W / 2, y1:p.y + H, x2:q.x + W / 2, y2:q.y, multi:kids.length > 1}); });
  });
  const extraEdges = [];
  if (fl.edges) fl.edges.forEach((m, a) => {
    if (!pos.has(a)) return;
    m.forEach((_, b) => { if (pos.has(b) && !(fl.children[a] || []).includes(b)) extraEdges.push({from:a, to:b}); });
  });
  return {W, H, GX, GY, PAD, OFF, maxD, width, height, nodes, edges, extraEdges, pos};
}
/* Le trajet d'une flèche hors arbre : un chemin à angles droits. Il passe par le vide entre deux rangées,
   et par une voie sur le côté du plan quand les étapes sont loin. Il ne traverse jamais une boîte. */
function crfLinkGeom(a, b, lay, idx = 0){
  const p = lay.pos.get(a), q = lay.pos.get(b); if (!p || !q) return null;
  const {W, H, GY, PAD, width, maxD} = lay, OFF = lay.OFF || PAD * 2;
  const rowTop = d => PAD + d * (H + GY);
  const corridor = d => rowTop(d) + H + GY / 2;   /* milieu du vide entre la rangée d et la rangée d + 1 */
  const dp = p.depth, dq = q.depth, dir = q.x >= p.x ? 1 : -1;
  const sx = p.x + W / 2, tx = q.x + W / 2, k = W * .3, pts = [];
  const add = (x, y) => { const l = pts[pts.length - 1]; if (!l || Math.abs(l[0] - x) > .01 || Math.abs(l[1] - y) > .01) pts.push([x, y]); };
  if (dp === dq || Math.abs(dp - dq) === 1) {
    let c;
    if (dp === dq) {
      if (dp > 0) { c = corridor(dp - 1); add(sx + dir * k, p.y); add(sx + dir * k, c); add(tx - dir * k, c); add(tx - dir * k, q.y); }
      else { c = corridor(0); add(sx + dir * k, p.y + H); add(sx + dir * k, c); add(tx - dir * k, c); add(tx - dir * k, q.y + H); }
    } else if (dp === dq + 1) {
      c = corridor(dq); add(sx + dir * k, p.y); add(sx + dir * k, c); add(tx - dir * k, c); add(tx - dir * k, q.y + H);
    } else {
      c = corridor(dp); add(sx + dir * k, p.y + H); add(sx + dir * k, c); add(tx - dir * k, c); add(tx - dir * k, q.y);
    }
  } else {
    const lane = dir > 0 ? width - OFF / 2 - (idx % 3) * 6 : OFF / 2 + (idx % 3) * 6;
    let cs, sy; if (dp < maxD) { cs = corridor(dp); sy = p.y + H; } else { cs = corridor(dp - 1); sy = p.y; }
    let ct, ty; if (dq > 0) { ct = corridor(dq - 1); ty = q.y; } else { ct = corridor(dq); ty = q.y + H; }
    add(sx + dir * k, sy); add(sx + dir * k, cs); add(lane, cs); add(lane, ct); add(tx + dir * k, ct); add(tx + dir * k, ty);
  }
  return pts.length > 1 ? {pts} : null;
}
function crfGraph(v){
  const N = new Map(), E = [], branch = [], S = crSitNames(v), seen = new Set();
  const add = (id, o) => { if (!N.has(id)) N.set(id, {id, ...o}); return N.get(id); };
  add("cf:root", {n: v.n || "Cours", kind:"root"});
  S.forEach(label => {
    const id = crSitId(label); if (seen.has(id)) return; seen.add(id);
    add(id, {n: label, kind:"sit"});
    E.push({id:"st:" + id, a:"cf:root", b:id, w:"moi", n:"", sit:1});
  });
  v.ch.forEach((c, i) => {
    const id = "cf:" + i, sid = crSitId(S[i]);
    add(id, {n: c.n, kind:"fiche", i, t: c.t});
    branch.push({id:"op" + i, a:sid, b:id, w:"moi", n:"", opt:1});
    (c.next || []).map(crTx).filter(Boolean).forEach((tx, x) => {
      const r = crRef(v, i, tx), to = r >= 0 && r !== i ? "cf:" + r : "cf:n" + i + "_" + x;
      if (to.startsWith("cf:n")) add(to, {n: tx, kind:"act", src:i});
      branch.push({id:"nx" + i + "_" + x, a:id, b:to, w:"moi", n:"", br:1});
    });
    (c.react || []).map(crTx).filter(Boolean).forEach((tx, x) => {
      const z = crSplit(tx); if (!z.lui) return;
      const r = crRef(v, i, tx), rid = "cf:r" + i + "_" + x;
      add(rid, {n: z.lui, kind:"reac", src:i, r:x});
      branch.push({id:"rc" + i + "_" + x, a:id, b:rid, w:"lui", n:"", br:1});
      if (z.moi) {
        const aid = "cf:a" + i + "_" + x;
        add(aid, {n: z.moi, kind:"ans", src:i});
        branch.push({id:"an" + i + "_" + x, a:rid, b:aid, w:"moi", n:z.moi.slice(0, 40), br:1});
        if (r >= 0 && r !== i) branch.push({id:"rf" + i + "_" + x, a:aid, b:"cf:" + r, w:"moi", n:"", br:1});
      } else if (r >= 0 && r !== i) branch.push({id:"rf" + i + "_" + x, a:rid, b:"cf:" + r, w:"lui", n:"", br:1});
    });
  });
  const all = [...E, ...branch];
  const home = {"cf:root": null};
  const q = ["cf:root"], seenN = new Set(q);
  while (q.length) { const a = q.shift(); all.forEach(e => { if (e.a !== a || !N.has(e.b) || seenN.has(e.b)) return;
    seenN.add(e.b); if (!(e.b in home)) home[e.b] = e; q.push(e.b); }); }
  return {N, E: all, home, firstSit: S.length ? crSitId(S[0]) : "cf:root"};
}
/* Le plan en vrai flowchart (2.85) : des boîtes placées en arbre, des flèches qui se séparent, et un panneau
   sous le plan pour les options de l'étape choisie. Le même dessin sert au PDF. */
function crfMapCenter(){
  const box = document.getElementById("jt"); if (!box) return;
  const root = box.querySelector(".cf-box.root") || box.querySelector(".cf-box"); if (!root) return;
  const z = +state.crfZoom || 1;
  box.scrollLeft = Math.max(0, (root.offsetLeft + root.offsetWidth / 2) * z - box.clientWidth / 2);
  box.scrollTop = 0;
}
/* 2.87 : lien vers une étape, position retenue d'une visite à l'autre, mode pas à pas. */
function crfShareUrl(v, idx){
  return location.origin + location.pathname + "#plan=" + encodeURIComponent(v.id) + ":" + Math.max(0, Math.round(+idx || 0));
}
function crfHash(){ const m = /^#plan=([^:]+)(?::(\d+))?$/.exec(location.hash || ""); if (!m) return null; let id = m[1]; try { id = decodeURIComponent(id); } catch {} return {id, step:+m[2] || 0}; }
function crfPosRead(id){ try { const o = JSON.parse(localStorage.getItem("kuzushi.crfs") || "{}"); return o[id] || null; } catch { return null; } }
function crfPosSave(id, o){ try { const all = JSON.parse(localStorage.getItem("kuzushi.crfs") || "{}"); all[id] = {...(all[id] || {}), ...o}; const ks = Object.keys(all); if (ks.length > 40) ks.slice(0, ks.length - 40).forEach(k => delete all[k]); localStorage.setItem("kuzushi.crfs", JSON.stringify(all)); } catch {} }
function crfOpen(id, o = {}){
  const cv = vidOf(id); if (!cv?.ch?.length) return false;
  const fl = crfFlow(cv), steps = crfFlowList(fl), saved = crfPosRead(id);
  /* 2.99.1 : en flowchart, on ne reprend pas un « pas à pas » laissé ouvert : le flowchart s'ouvre en entier */
  const step = o.step != null ? +o.step : ((P().crfMode || "flow") !== "flow" && saved && saved.step != null && steps[saved.step] ? saved.step : null);
  state.tab = "jeu"; state.sub = null; state.jxEdit = false; state.crfAdv = false;
  state.crf = id; state.jxFull = false; state.jxZoom = 1; state.crfOpen = new Set(); state.crfLink = null; state.crfAll = false; state.crfBoxCenter = false; state.crfZoom = 1; state.crfZoomPos = null; state.crfSearch = ""; state.crfJump = null; state.crfPdfMode = "full"; state.crfPdfFull = false; state.crfHist = []; state.crfFrom = false;
  state.crfStep = step != null && steps[step] ? step : null;
  state.crfStage = o.stage != null ? o.stage : (state.crfStep != null ? steps[state.crfStep].g.base : (saved && fl.stageMap.has(saved.stage) ? saved.stage : undefined));
  state.crfCenter = state.crfStep == null && !(saved && typeof saved.scroll === "number");
  state.crfScroll = saved?.scroll || 0; state.crfScrollY = 0;
  render(); $("#scroller")?.scrollTo({top:0});
  return true;
}
/* 2.90 : le retour du plan recule d'un cran (étape, suite, plein écran, dépliage) avant de refermer le plan. */
function crfSnap(){ return {stage:state.crfStage, step:state.crfStep ?? null, link:state.crfLink ? {...state.crfLink} : null, all:!!state.crfAll, full:!!state.jxFull, open:[...(state.crfOpen || [])], zoom:+state.crfZoom || 1, zoomPos:state.crfZoomPos ? {...state.crfZoomPos} : null, search:state.crfSearch || "", scroll:state.crfScroll || 0, scrollY:state.crfScrollY || 0, boxCenter:!!state.crfBoxCenter, center:!!state.crfCenter}; }
function crfPush(){ state.crfHist ||= []; state.crfHist.push(crfSnap()); if (state.crfHist.length > 30) state.crfHist.shift(); }
function crfPop(){ const h = state.crfHist || []; if (!h.length) return false; const s = h.pop(); Object.assign(state, {crfStage:s.stage, crfStep:s.step, crfLink:s.link, crfAll:s.all, jxFull:s.full, crfOpen:new Set(s.open), crfZoom:s.zoom, crfZoomPos:s.zoomPos, crfSearch:s.search, crfScroll:s.scroll, crfScrollY:s.scrollY, crfBoxCenter:s.boxCenter, crfCenter:s.center, crfJump:null}); render(); return true; }
function crfClose(save = true){ const cvid = state.crf; if (cvid && save) crfPosSave(cvid, {stage:state.crfStage || undefined, step:state.crfStep != null ? state.crfStep : null, scroll:state.crfScroll || 0, scrollY:state.crfScrollY || 0}); state.crf = null; state.crfAdv = false; state.crfMoreOpen = false; state.jxFull = false; state.crfOpen = new Set(); state.crfStage = null; state.crfStep = null; state.crfCenter = false; state.crfScroll = 0; state.crfScrollY = 0; state.crfLink = null; state.crfAll = false; state.crfBoxCenter = false; state.crfZoom = 1; state.crfZoomPos = null; state.crfSearch = ""; state.crfJump = null; state.crfPdfFull = false; state.crfHist = []; state.crfFrom = false; render(); }
/* 2.90 : les marques du plan suivent la révision : ratée au quiz ou en révision → « À revoir », maîtrisée → « Faite ». */
function crfAutoMark(k, st){
  if (!st || typeof fkey !== "function" || typeof VIDEOS === "undefined") return;
  for (const v of VIDEOS) { const ch = v.ch || []; for (let i = 0; i < ch.length; i++) if (fkey(v, i) === k) {
    const m = crfMarksRead(v.id); if (m[i] === st) return; m[i] = st; crfMarksSave(v.id, m); crfPdfPreview.c = {}; return;
  } }
}
/* 2.89 : le plan se zoome (boutons et pincement), se cherche, et chaque fiche peut être marquée « à revoir » ou « faite ». */
function crfMarksRead(id){ try { return (JSON.parse(localStorage.getItem("kuzushi.crfm") || "{}"))[id] || {}; } catch { return {}; } }
function crfMarksSave(id, o){ try { const all = JSON.parse(localStorage.getItem("kuzushi.crfm") || "{}"); all[id] = o; const ks = Object.keys(all); if (ks.length > 40) ks.slice(0, ks.length - 40).forEach(k => delete all[k]); localStorage.setItem("kuzushi.crfm", JSON.stringify(all)); } catch {} }
function crfApplyZoom(box, z){
  const inn = box?.querySelector(".cf-map-in"), fit = box?.querySelector(".cf-map-fit"); if (!inn || !fit) return;
  z = z || 1; inn.style.transform = z === 1 ? "" : `scale(${z})`;
  fit.style.width = Math.ceil(inn.offsetWidth * z) + "px"; fit.style.height = Math.ceil(inn.offsetHeight * z) + "px";
}
function crfMapFind(box, base){ return box ? [...box.querySelectorAll(".cf-xbox,.cf-box")].find(el => el.dataset.k === base) || null : null; }
function crfCenterOn(box, el, z, y){ if (!box || !el) return; z = z || 1;
  box.scrollLeft = Math.max(0, (el.offsetLeft + el.offsetWidth / 2) * z - box.clientWidth / 2);
  if (y) box.scrollTop = Math.max(0, (el.offsetTop + el.offsetHeight / 2) * z - box.clientHeight / 2); }
/* Le plan déplié : chaque étape est une grande boîte qui montre toutes ses options, réactions et suites.
   La hauteur des boîtes est mesurée après l'affichage, puis les flèches sont tracées. */
function crfAllLayout(box, z, extras){
  const inner = box?.querySelector(".cf-map-in"); if (!inner || !box.isConnected) return;
  const els = [...inner.querySelectorAll(".cf-xbox")]; if (!els.length) return;
  const meta = els.map(el => ({el, base:el.dataset.k, depth:+el.dataset.depth || 0, parent:el.dataset.parent || null, x:0, y:0, w:el.offsetWidth, h:el.offsetHeight}));
  const mm = new Map(meta.map(m => [m.base, m])), kidOf = new Map();
  meta.forEach(m => { if (m.parent && mm.has(m.parent)) { if (!kidOf.has(m.parent)) kidOf.set(m.parent, []); kidOf.get(m.parent).push(m.base); } });
  const PX = 24, GX = 30, VGY = 50, TOP = 22;
  let cursor = PX;
  const place = b => { const m = mm.get(b), kids = kidOf.get(b) || []; let x;
    if (!kids.length) { x = cursor; cursor += m.w + GX; } else { const xs = kids.map(place); x = (xs[0] + xs[xs.length - 1]) / 2; }
    m.x = x; return x; };
  meta.filter(m => !m.parent || !mm.has(m.parent)).forEach(m => place(m.base));
  const rowH = []; meta.forEach(m => { rowH[m.depth] = Math.max(rowH[m.depth] || 0, m.h); });
  const rowY = []; let yy = TOP; for (let d = 0; d < rowH.length; d++) { rowY[d] = yy; yy += (rowH[d] || 0) + VGY; }
  meta.forEach(m => { m.y = rowY[m.depth] || TOP; m.el.style.left = Math.round(m.x) + "px"; m.el.style.top = Math.round(m.y) + "px"; });
  const W = Math.max(1, cursor - GX + PX), H = Math.max(1, yy - VGY + 34);
  inner.style.width = W + "px"; inner.style.height = H + "px";
  const svg = inner.querySelector("svg.cf-allsvg");
  if (svg) {
    svg.setAttribute("width", W); svg.setAttribute("height", H); svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
    let d = "";
    kidOf.forEach((kids, pb) => { const p = mm.get(pb); if (!p) return;
      kids.forEach(kb => { const k = mm.get(kb); if (!k) return;
        const x1 = p.x + p.w / 2, y1 = p.y + p.h, x2 = k.x + k.w / 2, y2 = k.y - 3, mid = (y1 + y2) / 2;
        d += `<path d="${kids.length > 1 ? `M${x1},${y1} V${mid} H${x2} V${y2}` : `M${x1},${y1} V${y2}`}" class="cf-edge${kids.length > 1 ? " multi" : ""}" marker-end="url(#cf-ah)"/>`; }); });
    (extras || []).forEach((e, xi) => { const a = mm.get(e.from), b = mm.get(e.to); if (!a || !b) return;
      const right = b.x >= a.x, lane = right ? W - 9 - (xi % 3) * 5 : 9 + (xi % 3) * 5;
      const cs = rowY[a.depth] + rowH[a.depth] + VGY / 2, ct = rowY[b.depth] - VGY / 2;
      const sx = a.x + a.w / 2, tx = b.x + b.w / 2, pts = [[sx, a.y + a.h], [sx, cs], [lane, cs], [lane, ct], [tx, ct], [tx, b.y - 3]];
      d += `<path d="M${pts.map(q => q.map(v2 => Math.round(v2)).join(",")).join(" L")}" class="cf-edge extra" marker-end="url(#cf-ah)"/>`; });
    svg.innerHTML = `<defs><marker id="cf-ah" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" class="cf-ah"/></marker></defs>` + d;
  }
  crfApplyZoom(box, z);
  if (state.crfZoomPos) { const p = state.crfZoomPos; state.crfZoomPos = null; box.scrollLeft = Math.max(0, p.x * z - box.clientWidth / 2); box.scrollTop = Math.max(0, p.y * z - box.clientHeight / 2); }
  else if (state.crfBoxCenter) { state.crfBoxCenter = false; crfCenterOn(box, crfMapFind(box, state.crfStage) || crfMapFind(box, meta[0].base), z, !!state.jxFull); }
  else if (state.crfCenter) { state.crfCenter = false; box.scrollTop = 0; const r = crfMapFind(box, meta[0].base); if (r) box.scrollLeft = Math.max(0, (r.offsetLeft + r.offsetWidth / 2) * z - box.clientWidth / 2); }
  else { box.scrollLeft = state.crfScroll || 0; box.scrollTop = state.crfScrollY || 0; }
}
function crfPinch(box){
  let p0 = null; const dist = t => Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY) || 1;
  box.addEventListener("touchstart", e => { if (e.touches.length === 2) { const z = +state.crfZoom || 1; p0 = {d:dist(e.touches), z, cx:(box.scrollLeft + box.clientWidth / 2) / z, cy:(box.scrollTop + box.clientHeight / 2) / z}; } }, {passive:true});
  box.addEventListener("touchmove", e => { if (e.touches.length === 2 && p0) { e.preventDefault(); const z = Math.max(.45, Math.min(2.5, p0.z * dist(e.touches) / p0.d));
    const inn = box.querySelector(".cf-map-in"), fit = box.querySelector(".cf-map-fit"); if (inn && fit) { inn.style.transform = `scale(${z})`; fit.style.width = Math.ceil(inn.offsetWidth * z) + "px"; fit.style.height = Math.ceil(inn.offsetHeight * z) + "px"; box.dataset.pz = z; box.scrollLeft = Math.max(0, p0.cx * z - box.clientWidth / 2); box.scrollTop = Math.max(0, p0.cy * z - box.clientHeight / 2); } } }, {passive:false});
  const end = e => { if (p0 && e.touches.length < 2) { const z = +(box.dataset.pz || p0.z), pos = {x:p0.cx, y:p0.cy}; delete box.dataset.pz; p0 = null;
    if (Math.abs(z - (+state.crfZoom || 1)) > .01) { state.crfZoom = z; state.crfZoomPos = pos; render(); } } };
  box.addEventListener("touchend", end, {passive:true}); box.addEventListener("touchcancel", end, {passive:true});
  box.addEventListener("wheel", e => { if (!e.ctrlKey) return; e.preventDefault(); const cur = +state.crfZoom || 1, z = Math.max(.45, Math.min(2.5, cur * (e.deltaY < 0 ? 1.12 : 1 / 1.12)));
    if (Math.abs(z - cur) < .001) return; state.crfZoom = z; state.crfZoomPos = {x:(box.scrollLeft + box.clientWidth / 2) / cur, y:(box.scrollTop + box.clientHeight / 2) / cur}; render(); }, {passive:false});
}
function crfSearchHits(v, fl, q){
  const nq = String(q || "").trim().toLowerCase(); if (nq.length < 2) return [];
  const steps = crfFlowList(fl), out = [], seen = new Set();
  const add = o => { if (out.length < 40 && !seen.has(o.key)) { seen.add(o.key); out.push(o); } };
  const has = s => String(s || "").toLowerCase().includes(nq);
  steps.forEach((st, si) => { const g = st.g;
    if (has(g.base)) add({key:"s" + si, si, base:g.base, i:null, kind:"Étape", txt:g.base});
    g.items.forEach(i => { const c = v.ch[i];
      if (has(c.n)) add({key:"f" + i, si, base:g.base, i, kind:"Option", txt:c.n});
      (c.react || []).map(crTx).filter(Boolean).forEach((tx, r) => { if (has(tx)) add({key:"r" + i + "_" + r, si, base:g.base, i, kind:"Réaction", txt:tx}); });
      (c.next || []).map(crTx).filter(Boolean).forEach((tx, r) => { if (has(tx)) add({key:"n" + i + "_" + r, si, base:g.base, i, kind:"Suite", txt:tx}); });
    }); });
  return out;
}
function crfSearchDraw(v){
  const el = document.getElementById("cf-res"); if (!el) return;
  const q = state.crfSearch || ""; if (String(q).trim().length < 2) { el.innerHTML = ""; el.hidden = true; return; }
  const hits = crfSearchHits(v, crfFlow(v), q); el.hidden = false;
  el.innerHTML = hits.length ? hits.map(h => `<button class="cf-resi" data-act="crf-jump" data-k="${esc(h.base)}" data-v="${h.i == null ? "" : h.i}"><span class="cf-resk">${h.kind} · ${esc(h.base)}</span><b>${esc(h.txt)}</b></button>`).join("")
    : `<p class="small" style="margin:8px 10px">Aucun résultat pour « ${esc(q)} ».</p>`;
}
function crfPdfHasNL(v){ try { return /[^\x00-\xff]/.test(JSON.stringify(v)); } catch { return false; } }
function crfPdfPreview(v, mode){
  const k = [v.id, mode, JSON.stringify(crfMarksRead(v.id)), v.ch?.length, !!state.crfPdfFull, CRF_F.ready].join("|"), c = crfPdfPreview.c ||= {};
  if (c.k === k) return c.t;
  if (crfPdfHasNL(v) && !CRF_F.ready) { crfFontLoad().then(ok => { if (ok) { crfPdfPreview.c = {}; const e = document.getElementById("cf-pdfprev"); if (e && e.isConnected && state.crf && vidOf(state.crf) === v) e.textContent = crfPdfPreview(v, state.crfPdfMode || "full"); } }); }
  const m = {}; try { crfPdf(v, {mode, meta:m, full:!!state.crfPdfFull}); } catch { return ""; }
  c.k = k; c.t = `Aperçu : ${pl(m.pages, "page")} · ${m.plan} de plan` + (m.som ? ` · sommaire` : "") + (m.annex ? ` · ${m.annex} d'annexe` : "") + (m.links ? ` · ${m.links} de liens` : "") + (state.crfPdfFull && m.annex ? ` · fiches complètes` : "");
  return c.t;
}
/* ============================== 2.99.1 : LE FLOWCHART DE RÉVISION ==============================
   Le cours en une colonne qu'on lit de haut en bas : « Début du combat », puis chaque étape avec ses options,
   reliées par des flèches qui disent quelle option y mène. Les variantes d'une même technique (« Seal off… » ×2)
   sont réunies sous un seul nom. Un autre départ (que le cours ne relie à rien) se place à son moment du cours,
   en tirets, sans flèche inventée. « Cacher les options » : on revoit le cours de tête, étape par étape. */
const CRF_SW = /^(?:pour|de|du|des|d|contre|depuis|sur|quand|et|vers|avec|dans|apres|en|a|au|aux|sous|par|si|le|la|les|l)$/;
/* le titre d'une option sans le nom de son étape devant (« Nord-sud : position intérieure » → « position intérieure ») */
function crfOptTitle(n, base){
  const t = String(n || "").trim(), b = String(base || "").trim();
  if (b && jNorm(t).startsWith(jNorm(b)) && /^\s*[:,–—-]/.test(t.slice(b.length))) { const r = t.slice(b.length).replace(/^\s*[:,–—-]\s*/, ""); if (r.length > 2) return r.replace(/^./, c => c.toUpperCase()); }
  return t;
}
/* la technique d'une option : ses deux premiers mots (ou le premier, si le second est un petit mot) ; une réaction (« S'il… ») reste seule */
function crfTechKey(t){
  const w = jNorm(t).replace(/['’]/g, " ").split(/[^a-z0-9-]+/).filter(Boolean);
  if (!w.length || /^(?:s|si|il|quand|lorsqu|lorsque)$/.test(w[0])) return null;
  return w.length > 1 && !CRF_SW.test(w[1]) ? w[0] + " " + w[1] : w[0];
}
function crfOptGroups(v, g){
  const items = g.items.map(i => ({i, t:crfOptTitle(v.ch[i].n, g.base)})), out = [], byKey = new Map();
  items.forEach(it => { const k = crfTechKey(it.t); if (k && byKey.has(k)) byKey.get(k).its.push(it); else { const grp = {k, its:[it]}; if (k) byKey.set(k, grp); out.push(grp); } });
  out.forEach(grp => { if (grp.its.length < 2) return;
    const W = grp.its.map(x => x.t.split(/\s+/)); let n = 0; while (W.every(w => w[n] && jNorm(w[n]) === jNorm(W[0][n]))) n++;
    grp.head = W[0].slice(0, Math.max(1, n)).join(" ").replace(/[:,]$/, "");
    grp.its.forEach((x, j) => { const rest = W[j].slice(Math.max(1, n)).join(" ").replace(/^[:,–—-]\s*/, ""); x.sub = rest ? rest.replace(/^./, c => c.toUpperCase()) : "La base"; }); });
  return out;
}
/* l'ordre de lecture : le plan principal en profondeur (les suites dans l'ordre du cours), et chaque autre départ
   inséré juste après l'étape qu'on travaille à ce moment-là du cours (ses suites gardent leur flèche « depuis … ») */
function crfFlowOrder(fl){
  const first = b => fl.stageMap.get(b)?.first ?? 1e9, seen = new Set(), list = [];
  const dfs = (b, depth) => { if (seen.has(b) || !fl.stageMap.has(b)) return; seen.add(b); list.push({b, depth});
    (fl.children[b] || []).filter(k => fl.stageMap.has(k)).sort((x, y) => first(x) - first(y)).forEach(k => dfs(k, depth + 1)); };
  const roots = (fl.steps || []).filter(s => !s.parent).map(s => s.g.base);
  dfs(roots[0], 0);
  roots.slice(1).sort((x, y) => first(x) - first(y)).forEach(r => {
    const sub = []; const keep = list.splice(0); dfs(r, 0); sub.push(...list.splice(0)); list.push(...keep);
    let at = 0; list.forEach((x, k) => { if (first(x.b) < first(r)) at = k + 1; });
    /* juste après cette étape (avant ses suites) : on le révise au moment où le cours le montre */
    list.splice(at, 0, ...sub.map(x => ({...x, alt:true})));
  });
  return list;
}
function crfFlowHtml(v, fl){
  const ord = crfFlowOrder(fl), num = new Map(ord.map((x, k) => [x.b, k + 1])), hide = !!state.crfHide;
  const color = b => (num.get(b) - 1) % 8;
  /* ce qui mène à une étape : les options de l'étape d'avant qui y arrivent (pas les fiches de l'étape elle-même) */
  const into = b => { const L = []; fl.edges.forEach((m, a) => { if (a !== b && m.has(b) && num.has(a)) { const ga = fl.stageMap.get(a);
    L.push({a, its:(ga?.items || []).filter(i => (fl.dests?.[i] || []).includes(b))}); } }); return L; };
  const optRow = (x, g, inner) => { const dest = (fl.dests?.[x.i] || []).filter(d => d !== g.base && num.has(d));
    return `<button class="cfl-opt${inner ? " sub" : ""}" data-act="crf-go" data-v="${x.i}"><span>${esc(inner ? x.sub : x.t)}</span>${dest.map(d => `<em class="cf-c${color(d)}">→ ${num.get(d)}</em>`).join("")}</button>`; };
  const cards = ord.map((x, k) => {
    const g = fl.stageMap.get(x.b), prev = k ? ord[k - 1].b : null, ins = into(x.b), groups = crfOptGroups(v, g);
    let link = "";
    if (k === 0) link = `<div class="cfl-start">Début du combat</div><div class="cfl-arrow"></div>`;
    else if (x.alt && !ins.length) link = `<div class="cfl-gap"><span>Autre départ : le cours ne dit pas comment on y arrive</span></div>`;
    else if (ins.length) {
      /* la flèche principale : depuis l'étape juste au-dessus (ou la première source), avec les options qui y mènent ; les autres sources en numéros */
      const main = ins.find(e => e.a === prev) || ins.slice().sort((p1, p2) => num.get(p1.a) - num.get(p2.a))[0], rest = ins.filter(e => e !== main);
      const nm = main.its.map(i => crfOptTitle(v.ch[i].n, main.a)), nmT = nm.slice(0, 2).join(" · ") + (nm.length > 2 ? ` +${nm.length - 2}` : "");
      const lab = `${main.a === prev ? "" : `depuis <b>${num.get(main.a)}. ${esc(main.a)}</b>${nmT ? " : " : ""}`}${esc(nmT)}${rest.length ? `<small>aussi depuis ${rest.map(e => num.get(e.a)).sort((p1, p2) => p1 - p2).join(" · ")}</small>` : ""}`;
      link = `<div class="cfl-arrow${main.a === prev ? "" : " far"}">${lab ? `<span>${lab}</span>` : ""}</div>`;
    } else link = `<div class="cfl-arrow"></div>`;
    const notes = (g.notes || []).filter(i => v.ch[i]);
    const opts = groups.map(grp => grp.its.length > 1
      ? `<div class="cfl-grp"><span class="cfl-gh">${esc(grp.head)} <small>${grp.its.length} variantes</small></span>${grp.its.map(it => optRow(it, g, true)).join("")}</div>`
      : optRow(grp.its[0], g)).join("");
    const body = `${notes.length ? `<div class="cfl-bases"><span>Les bases</span>${notes.map(i => `<button data-act="crf-go" data-v="${i}">${esc(v.ch[i].n)}</button>`).join("")}</div>` : ""}
      ${g.items.length ? (hide ? `<details class="cfl-hid"><summary>Quelles options ? Dis-les de tête, puis touche</summary>${opts}</details>` : `<div class="cfl-opts">${opts}</div>`) : `<p class="small cfl-none">Pas d'option dans le cours : la fin de cette branche.</p>`}`;
    return `${link}<section class="cfl-card cf-c${color(x.b)}${k === 0 ? " root" : ""}${x.alt ? " alt" : ""}" id="cfl-${k + 1}" style="--lv:${Math.min(x.depth, 3)}">
      <header><span class="cfl-n">${k + 1}</span><h3>${esc(x.b)}</h3><button class="cfl-more" data-act="crf-pick" data-k="${esc(x.b)}" aria-label="Ouvrir l'étape sur la carte">${I.chev}</button></header>${body}</section>`;
  }).join("");
  return `<div class="cfl-bar"><button class="chip" data-act="crf-hide" aria-pressed="${hide}">${hide ? "Montrer les options" : "Cacher les options (réviser)"}</button></div>
    <div class="cfl" id="cfl">${cards}<div class="cfl-end">Fin du plan · ${pl(ord.length, "étape")}</div></div>`;
}
function crfPlanView(v){
  const fl = crfFlow(v), steps = crfFlowList(fl), O = state.crfOpen ||= new Set(), all = !!state.crfAll, full = !!state.jxFull;
  const z = Math.max(.45, Math.min(2.5, +state.crfZoom || 1)), marks = crfMarksRead(v.id);
  const pdfMode = state.crfPdfMode === "plan" || state.crfPdfMode === "steps" ? state.crfPdfMode : "full";
  if (state.crfStage === undefined) state.crfStage = fl.root;
  const nR = crRxN(v), nN = v.ch.reduce((a, c) => a + (c.next?.length || 0), 0);
  const nOpt = steps.reduce((a, x) => a + x.g.items.length, 0), nSit = new Set(fl.S).size;
  const lay = crfLayout(fl), outN = base => fl.edges.get(base)?.size || 0;
  const siOf = new Map(steps.map((st, i) => [st.g.base, i]));
  const stepIx = Number.isInteger(state.crfStep) && steps[state.crfStep] ? state.crfStep : null;
  const selBase = stepIx != null ? steps[stepIx].g.base : state.crfStage;
  const sel = selBase ? fl.stageMap.get(selBase) : null;
  /* 2.91 : mode déplié, chaque boîte reste petite comme une case du plan et ne montre que le nom de ses actions. */
  const fiche = (i) => {
    const c = v.ch[i], oid = "cf:" + i, open = O.has(oid), st = VST[vkStatus(fkey(v, i))], mk = marks[i];
    const R = (c.react || []).map((tx, r) => ({tx, r})).filter(x => x.tx && crSplit(crTx(x.tx)).lui);
    const N = (c.next || []).map(crTx).filter(Boolean), nb = R.length + N.length, DS = fl.dests[i] || [];
    return `<article class="cf-f${open ? " open" : ""}" id="cf-f${i}">
      <div class="cf-fh">
        <button class="cf-go" data-act="crf-go" data-v="${i}"><span class="cf-meta"><span class="cf-time">${mmss(c.t || 0)}</span><span class="cf-st" style="color:${st[1]}">${st[0].toLowerCase()}</span>${mk ? `<span class="cf-mkbadge ${mk}">${mk === "rev" ? "À revoir" : "Faite"}</span>` : ""}</span><b>${esc(c.n)}</b></button>
        <button class="cf-plus" data-act="jx-placef" data-k="${esc(v.id)}" data-v="${i}" aria-label="Ajouter cette fiche à mon jeu">${I.add}</button>
      </div>
      ${(open || !nb) ? `<div class="cf-mkb"><button class="cf-mk ${mk === "rev" ? "on rev" : ""}" data-act="crf-mark" data-v="${i}:rev" aria-pressed="${mk === "rev"}">À revoir</button><button class="cf-mk ${mk === "done" ? "on done" : ""}" data-act="crf-mark" data-v="${i}:done" aria-pressed="${mk === "done"}">Faite</button></div>` : ""}
      ${DS.length ? `<div class="cf-out"><span>Suite</span> → ${DS.map(b => `<b>${esc(b)}</b>`).join(" ou ")}</div>` : ""}
      ${nb ? `<button class="cf-more" data-act="crf-fold" data-k="${oid}" aria-expanded="${open}">${open ? "Masquer" : "Voir"} les réactions et la suite (${nb})</button>` : ""}
      ${open ? `<div class="cf-br">
        ${R.map(({tx, r}) => { const z = crSplit(crTx(tx)), j = crRef(v, i, tx);
          if (!z.lui) return `<div class="cf-b cf-raw"><div class="cf-line"><span class="cf-tag lui">Réaction</span><span>${esc(crTx(tx))}</span></div>${j >= 0 ? `<button class="cf-ref" data-act="crf-go" data-v="${j}">Fiche « ${esc(v.ch[j].n)} »</button>` : ""}</div>`;
          return `<div class="cf-b">
            <div class="cf-line"><span class="cf-tag lui">S'il</span><span>${esc(z.lui)}</span></div>
            ${z.moi ? `<div class="cf-line"><span class="cf-tag moi">Je</span><span>${esc(z.moi)}</span></div>` : `<div class="cf-line cf-miss">Ta réponse n'est pas dite dans cette fiche.</div>`}
            ${j >= 0 ? `<button class="cf-ref" data-act="crf-go" data-v="${j}">Fiche « ${esc(v.ch[j].n)} »</button>` : ""}
            <button class="linkbtn cf-eq" data-act="fk-at" data-k="${esc(v.id)}" data-v="${c.t || 0}">${I.play}Écouter ce passage · ${mmss(c.t || 0)}</button>
            <button class="cf-add" data-act="jx-react" data-k="${esc(v.id)}" data-v="${i}:${r}">${I.add}Dans mon jeu</button>
          </div>`; }).join("")}
        ${N.map(tx => { const j = crRef(v, i, tx);
          return `<div class="cf-b cf-nx"><div class="cf-line"><span class="cf-tag moi">Ensuite</span><span>${esc(tx)}</span></div>
            <button class="linkbtn cf-eq" data-act="fk-at" data-k="${esc(v.id)}" data-v="${c.t || 0}">${I.play}Écouter ce passage · ${mmss(c.t || 0)}</button>
            ${j >= 0 ? `<button class="cf-ref" data-act="crf-go" data-v="${j}">Fiche « ${esc(v.ch[j].n)} »</button>` : ""}</div>`; }).join("")}
      </div>` : ""}
    </article>`;
  };
  const LK = state.crfLink && fl.stageMap.get(state.crfLink.a) && fl.stageMap.get(state.crfLink.b) ? state.crfLink : null;
  const nodes = lay.nodes.map(n => {
    const g = n.g, si = siOf.get(g.base) || 0, isRoot = g.base === fl.root, kids = outN(g.base), lk = LK ? (LK.a === g.base ? " lnk-src" : LK.b === g.base ? " lnk-dst" : "") : "";
    return `<button class="cf-box cf-c${si % 8}${isRoot ? " root" : !n.parent ? " alt" : ""}${g.base === state.crfStage && stepIx == null ? " sel" : ""}${lk}" data-act="crf-pick" data-k="${esc(g.base)}" style="left:${n.x}px;top:${n.y}px;width:${lay.W}px;height:${lay.H}px" aria-pressed="${g.base === state.crfStage}">
      <span class="cf-box-top"><i class="cf-badge"><span class="cf-num">${si + 1}</span>${isRoot ? "Départ" : !n.parent ? "Autre départ" : (n.parent === fl.root ? "Étape" : "Suite")}</i><span class="cf-count">${pl(g.items.length, "option")}${(() => { const r = g.items.filter(i2 => marks[i2] === "rev").length, dn = g.items.filter(i2 => marks[i2] === "done").length; return (r ? ` · ${r} à revoir` : "") + (dn ? ` · ${dn} faite${dn > 1 ? "s" : ""}` : ""); })()}</span></span>
      <b>${esc(g.base)}</b>
      <span class="cf-box-foot"><span>${kids ? pl(kids, "suite") : "Fin de branche"}</span><i>›</i></span>
    </button>`;
  }).join("");
  const edges = lay.edges.map(e => {
    const mid = (e.y1 + e.y2) / 2, d = e.multi ? `M${e.x1},${e.y1} V${mid} H${e.x2} V${e.y2 - 3}` : `M${e.x1},${e.y1} V${e.y2 - 3}`;
    return `<path d="${d}" class="cf-edge${e.multi ? " multi" : ""}" marker-end="url(#cf-ah)"/>`;
  }).join("") + lay.extraEdges.map((e, xi) => {
    const g = crfLinkGeom(e.from, e.to, lay, xi); if (!g) return "";
    const d = "M" + g.pts.map(q => q[0].toFixed(1) + "," + q[1].toFixed(1)).join(" L"), on = LK && LK.a === e.from && LK.b === e.to;
    return `<path d="${d}" class="cf-edge extra${on ? " on" : ""}" marker-end="url(#cf-ah)"/><path d="${d}" class="cf-hit" data-act="crf-link" data-k="${esc(e.from)}" data-v="${esc(e.to)}"/>`;
  }).join("");
  const casesOf = g => !g ? "" : g.cases.map(cs => {
    const multiCase = g.cases.length > 1;
    return `<div class="cf-case">${multiCase ? `<div class="cf-case-h"><span>${esc(cs.label)}</span><span>${pl(cs.items.length, "option")}</span></div>` : ""}<div class="cf-opts">${cs.items.map(ix => fiche(ix)).join("")}</div></div>`;
  }).join("");
  /* 2.99 : autour d'une étape : d'où tu y arrives, où tu en sors, et les fiches de base (posture, distance…) qui ne sont pas des options */
  const ctxOf = g => {
    const inn = [...fl.edges].filter(([a, m]) => a !== g.base && m.has(g.base)).map(([a]) => a).filter(a => siOf.has(a));
    const out = [...(fl.edges.get(g.base) || new Map()).keys()].filter(b => b !== g.base && siOf.has(b));
    const chip = b => `<button class="cf-chip cf-c${(siOf.get(b) || 0) % 8}" data-act="crf-pick" data-k="${esc(b)}">${esc(b)}</button>`;
    const notes = (g.notes || []).filter(i => v.ch[i]);
    return (inn.length || out.length ? `<div class="cf-ctx">${inn.length ? `<p><span>Tu y arrives par</span>${inn.map(chip).join("")}</p>` : g.base === fl.root ? `<p><span>Tu y arrives par</span><em>le début du combat</em></p>` : ""}${out.length ? `<p><span>Tu en sors vers</span>${out.map(chip).join("")}</p>` : ""}</div>` : "")
      + (notes.length ? `<div class="cf-bases"><h3>Les bases de cette étape</h3>${notes.map(i => `<button class="cf-base" data-act="crf-go" data-v="${i}"><b>${esc(v.ch[i].n)}</b>${v.ch[i].idee ? `<small>${esc(crTx(v.ch[i].idee))}</small>` : ""}</button>`).join("")}</div>` : "");
  };
  const detail = all ? "" : sel ? `<section class="cf-detail" id="cf-detail">
    <div class="cf-detail-h"><div><span class="cf-detail-k">${sel.base === fl.root ? "Départ" : "Étape"} ${(siOf.get(sel.base) || 0) + 1} sur ${steps.length}</span><h2>${esc(sel.base)}</h2><p>${pl(sel.items.length, "option")}${outN(sel.base) ? ` · ${pl(outN(sel.base), "suite")}` : ""}</p></div><button class="cf-detail-x" data-act="crf-pick" data-k="" aria-label="Fermer les options">×</button></div>
    <div class="cf-detail-b"><button class="btn sm sec" data-act="crf-share" data-v="${siOf.get(sel.base) || 0}">${I.share}Partager cette étape</button></div>
    ${ctxOf(sel)}${casesOf(sel)}</section>` : `<p class="cf-hint">Touche une boîte du plan pour ouvrir ses options.</p>`;
  const stG = stepIx != null ? steps[stepIx] : null;
  const stepPanel = stG ? (() => {
    const g = stG.g, si = stepIx, nexts = (fl.children[g.base] || []).filter(b => fl.stageMap.has(b) && siOf.has(b));
    const prevIx = si > 0 ? si - 1 : null, nextIx = si < steps.length - 1 ? si + 1 : null;
    return `<section class="cf-detail cf-step" id="cf-detail">
      <div class="cf-detail-h"><div><span class="cf-detail-k">Étape ${si + 1} sur ${steps.length}</span><h2>${esc(g.base)}</h2><p>${pl(g.items.length, "option")}${outN(g.base) ? ` · ${pl(outN(g.base), "suite")}` : ""}</p></div></div>
      <div class="cf-stepnav">
        <button class="btn sec" data-act="crf-step" data-v="${prevIx == null ? "" : prevIx}"${prevIx == null ? " disabled" : ""}>${I.back}Précédent</button>
        <button class="btn" data-act="crf-step" data-v="${nextIx == null ? "" : nextIx}"${nextIx == null ? " disabled" : ""}>Suivant${I.chev}</button>
      </div>
      ${nexts.length ? `<div class="cf-nexts"><span>Ensuite</span>${nexts.map(b => `<button class="cf-chip cf-c${(siOf.get(b) || 0) % 8}" data-act="crf-step" data-v="${siOf.get(b)}">${esc(b)} ›</button>`).join("")}</div>` : ""}
      ${ctxOf(g)}${casesOf(g)}
      <div class="cf-stepfoot"><button class="btn sm sec" data-act="crf-share" data-v="${si}">${I.share}Partager cette étape</button></div>
    </section>`;
  })() : "";
  const mapHint = [LK ? `Pointillés : de « ${esc(LK.a)} » vers « ${esc(LK.b)} ».` : "", lay.extraEdges.length ? "Les pointillés relient une étape déjà placée : touche-en un pour voir son départ et son arrivée." : ""].filter(Boolean).join(" ");
    const zoomRow = `<span class="cf-zoomrow"><button class="btn sm sec" data-act="crf-zoom" data-v="out" aria-label="Dézoomer">−</button><button class="btn sm sec cf-zp" data-act="crf-zoom" data-v="reset" aria-label="Revenir à 100 %">${Math.round(z * 100)} %</button><button class="btn sm sec" data-act="crf-zoom" data-v="in" aria-label="Zoomer">+</button></span>`;
  const fsBar = full ? `<div class="cf-fsbar"><button class="btn sm sec" data-act="crf-full">${I.back}Quitter</button><b class="cf-fs-t">${esc(v.n || "Plan de cours")}</b><button class="btn sm sec cf-fs-more" data-act="crf-more" aria-label="Recentrer, zoom, PDF">…</button></div>` : "";
  const selIx = sel ? (siOf.get(sel.base) || 0) : null;
  /* 2.92 : en plein écran, le pied ne s'affiche que quand une étape est choisie. */
  const fsFoot = full && sel ? `<div class="cf-fsfoot">
    <div class="cf-fsf1"><span><span class="cf-num">${selIx + 1}</span><b>${esc(sel.base)}</b></span><button class="btn sm" data-act="crf-fsdone">Voir les options</button></div>
    <div class="cf-fsf2"><button class="btn sm sec" data-act="crf-fstep" data-v="${selIx > 0 ? selIx - 1 : ""}"${selIx === 0 ? " disabled" : ""}>${I.back}Précédent</button><button class="btn sm sec" data-act="crf-fstep" data-v="${selIx < steps.length - 1 ? selIx + 1 : ""}"${selIx >= steps.length - 1 ? " disabled" : ""}>Suivant${I.chev}</button>${zoomRow}</div>
  </div>` : "";
  const legendHtml = `<p class="cf-legend"><span><svg viewBox="0 0 26 8" aria-hidden="true"><path class="cf-leg" d="M1 4 H22"/><path class="cf-leg-ah" d="M20 1 L25 4 L20 7 z"/></svg>Suite</span>${lay.extraEdges.length ? `<span><svg viewBox="0 0 26 8" aria-hidden="true"><path class="cf-leg dash" d="M1 4 H22"/><path class="cf-leg-ah" d="M20 1 L25 4 L20 7 z"/></svg>Lien vers une étape déjà placée</span>` : ""}</p>`;
  const gMarker = `<defs><marker id="cf-ah" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" class="cf-ah"/></marker></defs>`;
  let mapBlock;
  if (stepIx == null && all) {
    /* 2.91 : « Tout déplier » déplie le flowchart lui-même avec de petites cases de la taille du plan.
       Chaque case montre juste le nom de ses actions ; en toucher une ouvre sa fiche. */
    const XW = 164;
    /* 2.92 : une case garde 4 actions au plus ; « + n autres » déplie le reste. */
    const xOpts = g => { const its = g.cases.flatMap(cs => cs.items); if (!its.length) return "";
      const XO = state.crfXOpen ||= new Set(), open = XO.has(g.base), many = its.length > 6;
      return `<div class="cf-xopts">${its.slice(0, many && !open ? 4 : its.length).map(ix => `<button class="cf-xopt" data-act="crf-go" data-v="${ix}" aria-label="Ouvrir la fiche : ${esc(v.ch[ix].n)}">${esc(v.ch[ix].n)}</button>`).join("")}${many ? `<button class="cf-xopt cf-xmore" data-act="crf-xmore" data-k="${esc(g.base)}">${open ? "Réduire" : `+ ${its.length - 4} autres`}</button>` : ""}</div>`; };
    mapBlock = `${fsBar}<div class="cf-steps" id="cf-steps">${steps.map((st, si) => `<button class="cf-chip cf-c${si % 8}" data-act="crf-jump" data-k="${esc(st.g.base)}"><span class="cf-num">${si + 1}</span>${esc(st.g.base)}</button>`).join("")}</div>
    <div class="cf-map cf-allmap${full ? " full" : ""}" id="jt"><div class="cf-map-fit"><div class="cf-map-in" style="width:${XW + 48}px">
      <svg class="cf-allsvg" width="10" height="10" aria-hidden="true">${gMarker}</svg>
      ${steps.map((st, si) => { const g = st.g, isRoot = g.base === fl.root, rev = g.items.filter(i2 => marks[i2] === "rev").length, dn = g.items.filter(i2 => marks[i2] === "done").length;
        return `<section class="cf-xbox cf-c${si % 8}${isRoot ? " root" : !st.parent ? " alt" : ""}" data-k="${esc(g.base)}" data-depth="${st.depth}" data-parent="${esc(st.parent || "")}" id="cf-xb-${si}" style="left:0;top:0;width:${XW}px">
          <button class="cf-xh" data-act="crf-pick" data-k="${esc(g.base)}"><span class="cf-box-top"><i class="cf-badge"><span class="cf-num">${si + 1}</span>${isRoot ? "Départ" : !st.parent ? "Autre départ" : (st.parent === fl.root ? "Étape" : "Suite")}</i><span class="cf-count">${pl(g.items.length, "option")}${rev ? ` · ${rev} à revoir` : ""}${dn ? ` · ${dn} faite${dn > 1 ? "s" : ""}` : ""}</span></span><b class="cf-xt">${esc(g.base)}</b></button>
          ${xOpts(g)}
        </section>`; }).join("")}
    </div></div></div>
    ${mapHint ? `<p class="cf-hint">${mapHint}</p>` : ""}${legendHtml}
    <section class="cf-allfoot"><button class="btn block sec" data-act="crf-print">Télécharger le PDF de tout le plan</button></section>${fsFoot}`;
  } else if (stepIx == null) {
    mapBlock = `${fsBar}<div class="cf-map${full ? " full" : ""}" id="jt"><div class="cf-map-fit"><div class="cf-map-in" style="width:${lay.width}px;height:${lay.height}px;${z !== 1 ? `transform:scale(${z})` : ""}">
      <svg width="${lay.width}" height="${lay.height}" aria-hidden="true">${gMarker}${edges}</svg>${nodes}
    </div></div></div>
    ${mapHint ? `<p class="cf-hint">${mapHint}</p>` : ""}
    ${legendHtml}
    ${detail}${fsFoot}`;
  } else mapBlock = stepPanel;
  const flowMode = (P().crfMode || "flow") === "flow" && stepIx == null && !all && !full;
  if (flowMode) mapBlock = crfFlowHtml(v, fl);
  const modeBar = `<div class="cfl-mode" role="group" aria-label="Vue du plan"><button class="chip" data-act="crf-mode" data-v="flow" aria-pressed="${flowMode}">Flowchart</button><button class="chip" data-act="crf-mode" data-v="carte" aria-pressed="${!flowMode}">Carte zoomable</button></div>`;
  const nRev = steps.filter(st => st.g.items.some(i2 => marks[i2] === "rev")).length;
  const pdfModes = `<div class="cf-pdfmodes" role="group" aria-label="Ce que contient le PDF">
      <button class="chip" data-act="crf-pdfmode" data-v="full" aria-pressed="${pdfMode === "full"}">Tout le plan</button>
      <button class="chip" data-act="crf-pdfmode" data-v="plan" aria-pressed="${pdfMode === "plan"}">Plan seul</button>
      <button class="chip" data-act="crf-pdfmode" data-v="steps" aria-pressed="${pdfMode === "steps"}"${nRev ? "" : " disabled"}>Étapes à revoir${nRev ? ` (${nRev})` : ""}</button>
      <button class="chip" data-act="crf-pdffull" aria-pressed="${!!state.crfPdfFull}">Fiches complètes</button>
    </div>`;
  const vRec = crfValidRead(v.id), vOk = !!(vRec && vRec.sig === crfSig(v)), vIss = vOk ? [] : crfIssues(v);
  const validHtml = `<section class="sec cf-valid" id="cf-valid"><h2>Le plan est-il juste ?</h2>
    ${vOk ? `<p class="small cf-vok">${I.check}Plan validé le ${esc(vRec.at || "")}. Le jeu et la carte suivent ce plan. Une nouvelle analyse le redemandera.</p><button class="linkbtn" data-act="crf-ok-del">Annuler la validation</button>`
      : `<p class="small">Vérifie les cases et les flèches. Si tout est juste, valide : le jeu utilisera ce plan tel quel.</p>${vIss.length ? `<ul class="small cf-vlist">${vIss.map(x => `<li>${esc(x)}</li>`).join("")}</ul>` : `<p class="small cf-vok">${I.check}Aucun défaut repéré.</p>`}<button class="btn block" data-act="crf-ok">Oui, ce plan est juste</button>`}
    ${vIss.length ? `<button class="btn block sec cf-tidy" style="margin-top:8px" data-act="crf-tidy">Remettre ce plan au propre</button><p class="small">${v.tidy ? `Déjà remis au propre le ${esc(v.tidy)}. ` : ""}Sans réanalyser la vidéo : l'IA de ton téléphone range les positions, réécrit les réactions et ajoute les suites écrites dans les fiches.</p>` : ""}</section>`;
  view().innerHTML = `<button class="back" data-act="crf-back">${I.back}${(state.crfHist && state.crfHist.length) ? "Retour" : "Mon jeu"}</button>` + H(esc(v.n), `Plan du cours · ${pl(steps.length, "étape")} · ${pl(nOpt, "option")} · ${pl(nR, "réaction")}`) + ` 
    <details class="cf-sum"><summary>Le détail</summary>${pl(v.ch.length, "fiche")}, ${pl(nSit, "situation")} de départ, ${pl(nN, "enchaînement")}${(() => { const d = steps.filter(x => !x.parent && x.g.base !== fl.root).length; return d ? `, ${d > 1 ? d + " autres départs" : "1 autre départ"} (une étape que le cours ne relie à rien : en tirets)` : ""; })()}.</details>
    ${modeBar}${flowMode ? "" : `<div class="cf-mapbar"><span>${stepIx != null ? "Pas à pas" : all ? "Tout le plan est déplié dans le flowchart" : "Glisse ↔ pour voir les branches, pince pour zoomer"}</span><span class="cf-mapbar-b">${steps.length > 1 ? `<button class="btn sm sec" data-act="crf-stepmode">${stepIx != null ? "Voir le plan" : "Pas à pas"}</button>` : ""}${stepIx == null ? `<button class="btn sm sec" data-act="crf-all" aria-pressed="${all}">${all ? "Tout replier" : "Tout déplier"}</button><button class="btn sm sec" data-act="crf-full">Plein écran</button><button class="btn sm sec" data-act="crf-more" aria-label="Recentrer, zoom, PDF">…</button>` : ""}</span></div>
    ${stepIx == null ? `<div class="cf-tools"><input class="input cf-search" id="cf-search" type="search" placeholder="Chercher une étape, une option, une réaction" value="${esc(state.crfSearch || "")}" autocomplete="off"></div><div id="cf-res" class="cf-res" hidden></div>` : ""}`}
    ${mapBlock}
    <details class="cf-adv"${state.crfAdv ? " open" : ""}><summary>Plus d'options <small>· valider le plan, l'envoyer dans ton jeu, PDF</small></summary>
    ${validHtml}
    <section class="sec"><h2>Ce plan dans ton jeu</h2><p class="small">Chaque étape reliée devient une situation, chaque fiche ton option (les options d'un même départ restent côte à côte), chaque réaction « s'il… → je… ». Rien n'est écrasé.</p><button class="btn block" data-act="crf-jeu">${I.tjeu}Placer des fiches dans « ${esc(jGames()[P().jeuId].n)} »</button></section>
    <section class="sec"><h2>Le plan en PDF</h2><p class="small">Le PDF reprend le flowchart du plan, puis toutes les options, réactions et suites de chaque étape. Il ajoute un sommaire, des signets, des liens cliquables et, à l'annexe, un lien pour revenir au plan. Tu peux l'enregistrer dans Fichiers ou l'envoyer.</p>${pdfModes}<p class="small cf-pdfprev" id="cf-pdfprev"></p><button class="btn block sec" data-act="crf-print" data-k="${pdfMode}">Télécharger le PDF</button></section>
    </details>`;
  const box = $("#jt");
  const advEl = view().querySelector(".cf-adv");
  if (advEl) advEl.addEventListener("toggle", () => { state.crfAdv = advEl.open; });
  if (box) {
    if (all) crfAllLayout(box, z, lay.extraEdges.map(e => ({from:e.from, to:e.to})));
    else {
      crfApplyZoom(box, z);
      if (state.crfZoomPos) { const p = state.crfZoomPos; state.crfZoomPos = null; box.scrollLeft = Math.max(0, p.x * z - box.clientWidth / 2); box.scrollTop = Math.max(0, p.y * z - box.clientHeight / 2); }
      else if (state.crfCenter) { state.crfCenter = false; state.crfScroll = 0; state.crfScrollY = 0; crfMapCenter(); state.crfScroll = box.scrollLeft; state.crfScrollY = box.scrollTop; }
      else { box.scrollLeft = state.crfScroll || 0; box.scrollTop = state.crfScrollY || 0; }
      if (full && state.crfBoxCenter) { state.crfBoxCenter = false; crfCenterOn(box, crfMapFind(box, selBase) || box.querySelector(".cf-box.root") || box.querySelector(".cf-box"), z, true); state.crfScroll = box.scrollLeft; state.crfScrollY = box.scrollTop; }
    }
    box.addEventListener("scroll", () => { state.crfScroll = box.scrollLeft; state.crfScrollY = box.scrollTop; clearTimeout(state.crfScrollT); state.crfScrollT = setTimeout(() => crfPosSave(v.id, {scroll:state.crfScroll, scrollY:state.crfScrollY}), 200); }, {passive:true});
    crfPinch(box);
    const se = $("#cf-search");
    if (se) { se.addEventListener("input", () => { state.crfSearch = se.value; crfSearchDraw(v); }); crfSearchDraw(v); }
    if (state.crfJump) { const j = state.crfJump; state.crfJump = null;
      if (all) { const tb = crfMapFind(box, j.base); if (full) crfCenterOn(box, tb, z, true); else if (tb) scroller().scrollTop += tb.getBoundingClientRect().top - 132; }
      const fe = j.i != null ? box.querySelector("#cf-f" + j.i) : null, hi = fe || crfMapFind(box, j.base);
      if (fe) fe.scrollIntoView({block:"nearest"});
      if (hi) { hi.classList.add("cf-hi"); setTimeout(() => hi.classList.remove("cf-hi"), 1800); if (j.i != null && all && !full) { const tb = crfMapFind(box, j.base); if (tb) scroller().scrollTop += tb.getBoundingClientRect().top - 132; } }
    }
  }
  const pv = $("#cf-pdfprev");
  if (pv) requestAnimationFrame(() => { const t = crfPdfPreview(v, pdfMode), e2 = $("#cf-pdfprev"); if (e2 && e2.isConnected) e2.textContent = t; });
  if (state.crfMoreOpen) crfMoreSheet();
}
/* 2.92 : les actions rares du plan (recentrer, zoom, PDF) sont rangées dans un seul menu « … ». */
function crfMoreSheet(){
  const z = Math.max(.45, Math.min(2.5, +state.crfZoom || 1));
  openSheet(`<h2>Plan : plus d'actions</h2><p class="small">Recentrer, zoomer ou emporter le plan en PDF.</p>
    <div class="list" style="margin-top:12px">
      <button class="li" data-act="crf-center"><span class="ic" style="--k:var(--c)">${I.search}</span><span><b>Recentrer le plan</b><span>Revenir sur le départ ou l'étape choisie</span></span><span class="chev">${I.chev}</span></button>
      <button class="li" data-act="crf-print"><span class="ic" style="--k:var(--tapis)">${I.save}</span><span><b>Télécharger le PDF</b><span>Le plan et ses fiches, à garder ou à envoyer</span></span><span class="chev">${I.chev}</span></button>
    </div>
    <div class="field" style="margin-top:14px"><label>Zoom</label><div class="cf-zoomrow" style="display:flex;justify-content:center"><button class="btn sec" data-act="crf-zoom" data-v="out" aria-label="Dézoomer">−</button><button class="btn sec cf-zp" data-act="crf-zoom" data-v="reset" aria-label="Revenir à 100 %">${Math.round(z * 100)} %</button><button class="btn sec" data-act="crf-zoom" data-v="in" aria-label="Zoomer">+</button></div></div>`);
}
/* Les fiches d'un cours dans ton jeu : les positions en situations, les fiches en options (leur technique), les réactions
   en « s'il… » puis la réponse. `o.chap` limite à un chapitre, `o.rx === false` n'ajoute pas les réactions.
   Ce qui existe déjà ne bouge pas ; un deuxième export n'ajoute rien en double. */
/* 2.95 : retirer de mon jeu ce qui vient de ce cours (pour le replacer proprement avec « Refaire »). */
function crfJeuRemove(v){
  const j = jeu(), techIds = new Set((DB.techs || []).filter(t => t.src?.v === v.id || t.srcR?.v === v.id).map(t => t.id));
  const rxSet = new Set();
  (v.ch || []).forEach(c => (c.react || []).map(crTx).filter(Boolean).forEach(tx => { const z = crSplit(tx); if (z.lui) { const nl = jNorm(jClean(z.lui, "lui")); if (nl) rxSet.add(nl); } }));
  const killSit = new Set(), before = j.e.length;
  j.e = j.e.filter(e => {
    if (e.t && techIds.has(e.t)) return false;
    if (e.cr === v.id) return false;
    if (e.w === "lui" && rxSet.has(jNorm(e.n)) && jS(e.b)?.x) { killSit.add(e.b); return false; }
    return true;
  });
  if (killSit.size) j.e = j.e.filter(e => !killSit.has(e.a));
  j.s.forEach(s => { if (s.cr === v.id && s.dep && !j.e.some(e => e.a === s.id)) delete s.dep; });
  jPrune();
  return before - j.e.length;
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
/* 2.99 : l'envoi d'un plan dans ton jeu suit le plan lui-même. Chaque étape devient une situation, ses fiches des options
   qui mènent à l'étape écrite dans le cours ; une étape que rien n'atteint devient un autre départ (jamais une fausse option
   au check) ; une réponse qui nomme une fiche du cours devient cette fiche ; aucun doublon (même fiche, même nom au même endroit).
   o.dry : seulement compter ce qui serait ajouté (aperçu), sans rien changer. */
function crfToJeu(v, o = {}){
  const snap = jSnap();
  if (o.rebuild) crfJeuRemove(v);
  const j = jeu(), gn = jGames()[P().jeuId].n, fl = crfFlow(v), stepOf = {};
  fl.steps.forEach(st => st.g.items.forEach(i => { stepOf[i] = st; }));
  const inChap = i => !o.chap || String(v.ch[i].chap || "").trim() === o.chap;
  const S = v.ch.map((c, i) => i).filter(i => !crfIsNote(v.ch[i]) && stepOf[i] && inChap(i));
  if (!S.length) return o.dry ? {sit:0, opt:0, rx:0, dep:0} : 0;
  const made = new Set(), C = {sit:0, opt:0, rx:0, dep:0};
  const sit = base => { const nm = String(base || "Départ").slice(0, 60), f = jeu().s.find(s => !s.x && jNorm(s.n) === jNorm(nm)); if (f) return f;
    const s = {id:uid("js"), n:nm, note:"", cr:v.id}; j.s.push(s); made.add(s.id); C.sit++; return s; };
  const hidden = n => { const s = {id:uid("js"), n, note:"", x:1, cr:v.id}; j.s.push(s); return s; };
  const has = (a, n, w) => j.e.some(e => e.a === a && e.w === w && jNorm(e.n) === jNorm(n));
  const techFor = i => { let t = typeof techOfFiche === "function" ? techOfFiche(v, i) : null; if (!t && typeof ficheTechObj === "function") { t = ficheTechObj(v.id, i); if (t) DB.techs.push(t); } return t; };
  const arrival = i => { const d = (fl.dests[i] || [])[0]; return d && d !== stepOf[i].g.base ? sit(d) : null; };
  const placed = i => { const t = typeof techOfFiche === "function" ? techOfFiche(v, i) : null; return t && j.e.some(e => e.t === t.id); };
  S.forEach(i => {
    const c = v.ch[i], from = sit(stepOf[i].g.base), nm = String(c.n).slice(0, 60);
    if (!has(from.id, nm, "moi") && !placed(i)) {
      const to = arrival(i) || hidden(nm), t = techFor(i);
      j.e.push({id:uid("je"), a:from.id, b:to.id, w:"moi", n:nm, cr:v.id, ...(t ? {t:t.id} : {})}); C.opt++;
    }
    if (o.rx === false) return;
    (c.react || []).map(crTx).forEach(tx => {
      const z = crfRxClean(tx); if (!z || has(from.id, z.lui, "lui")) return;
      const mid = hidden(z.lui); j.e.push({id:uid("je"), a:from.id, b:mid.id, w:"lui", n:z.lui, cr:v.id}); C.rx++;
      if (!z.moi) return;
      const r = crRef(v, i, z.moi);
      if (r >= 0 && r !== i && !crfIsNote(v.ch[r])) { const t = techFor(r), nm2 = String(v.ch[r].n).slice(0, 60), to = (stepOf[r] ? arrival(r) : null) || hidden(nm2);
        j.e.push({id:uid("je"), a:mid.id, b:to.id, w:"moi", n:nm2, cr:v.id, ...(t ? {t:t.id} : {})}); }
      else j.e.push({id:uid("je"), a:mid.id, b:hidden(z.moi).id, w:"moi", n:z.moi, cr:v.id});
    });
  });
  /* Ce que rien n'atteint depuis le check devient un autre départ. */
  { const T = jTree(); made.forEach(id => { if (!(id in T.home)) { const s = jS(id); if (s) { s.dep = 1; C.dep++; } } }); }
  if (o.dry) { const z = JSON.parse(snap); P().jeux = z.g; P().jeuId = z.id; DB.techs = z.t; return C; }
  jPrune(); persist(); render();
  const ne = C.opt + C.rx;
  if (ne || C.sit) toast(`Ajouté à « ${gn} » : ${pl(C.opt, "option")}, ${pl(C.rx, "réaction")}${C.dep ? `, ${C.dep > 1 ? C.dep + " autres départs" : "1 autre départ"}` : ""}.`, "Annuler", jUndo(snap), 8000);
  else toast("Ce plan est déjà dans ton jeu.");
  return ne;
}
/* ============================== 2.99 : REMETTRE UN PLAN AU PROPRE, SANS RÉANALYSER ==============================
   Pour un cours fait avant la 2.95 : positions en texte libre, réactions mal écrites, liens absents. On donne les fiches
   existantes à une IA (celle du téléphone, n'importe laquelle) avec des règles strictes ; elle ne fait que réécrire ce qui
   existe : la position de départ (liste fermée), le titre, « base », les réactions (une par ligne d'origine, jamais une de plus)
   et les liens (« Suite : <position> » ou titre exact d'une autre fiche). Tako vérifie tout, applique, et permet d'annuler. */
const crfLines = (c, k) => (c[k] || []).map(crTx).filter(Boolean);
function crfTidyPrompt(v){
  const F = v.ch.map((c, i) => {
    const L = [`#${i} « ${c.n} »${c.chap ? ` (chapitre : ${c.chap})` : ""}`, `pos : ${c.pos || "(aucune)"}`];
    if (c.idee) L.push(`idée : ${crTx(c.idee)}`);
    const et = (c.det || []).map(d => crTx(Array.isArray(d) ? d[0] : d)).filter(Boolean).slice(0, 6); if (et.length) L.push(`étapes : ${et.join(" / ")}`);
    crfLines(c, "react").forEach((t, k) => L.push(`react ${k} : ${t}`));
    crfLines(c, "next").forEach(t => L.push(`next : ${t}`));
    return L.join("\n");
  }).join("\n\n");
  return `Tu remets au propre le plan d'un cours de grappling dans l'app Tako. Tu n'inventes RIEN : tu réécris seulement ce qui est écrit ci-dessous.
Réponds UNIQUEMENT par un objet JSON : {"fiches":[{"i":0,"n":"…","pos":"…","type":"base","react":["…",null],"next":["…"]}]}, une entrée par fiche.

Règles :
- "pos" : la position de départ, un nom EXACT de cette liste, puis si besoin un détail court après une virgule : ${CRF_POS.map(x => `« ${x} »`).join(", ")}. Lis la position d'origine et les étapes pour choisir.
- "n" : le titre, l'action en quelques mots (« Knee cut sur la jambe du dessous »), jamais une phrase de situation. Garde le titre d'origine s'il est déjà bon.
- "type":"base" seulement pour une fiche qui enseigne les bases d'une position (posture, distance, prises de base) et non une action ; sinon, pas de "type".
- "react" : EXACTEMENT une case par ligne « react » d'origine, dans le même ordre. Réécris-la « S'il <ce qu'il fait> : <ce que tu fais> », ou « S'il <ce qu'il fait> » si la ligne ne dit pas ta réponse. Si ta réponse est une autre fiche, écris son titre exact. Mets null pour une ligne qui n'est pas une réaction de l'adversaire. N'ajoute aucune réaction.
- "next" : garde les suites d'origine (un titre exact d'une autre fiche si c'en est une). Ajoute « Suite : <nom de la liste> » seulement si l'idée ou les étapes de la fiche disent clairement que l'action t'amène à cette position. Ne relie jamais deux fiches parce qu'elles se suivent dans la vidéo.

Le cours : « ${v.n} »${v.a ? ` (${v.a})` : ""}, ${v.ch.length} fiches.

${F}`;
}
function crfTidyApply(v, text){
  const objs = typeof gJsonAll === "function" ? gJsonAll(text) : (() => { try { return [JSON.parse(text)]; } catch { return []; } })();
  const R = objs.find(o => Array.isArray(o?.fiches)); if (!R) return {err:"Je ne trouve pas de réponse au bon format (elle commence par « { » et contient \"fiches\")."};
  const nv = JSON.parse(JSON.stringify(v)), titles = new Set(v.ch.map(c => jNorm(c.n))), C = {pos:0, n:0, rx:0, nx:0, base:0, out:0};
  R.fiches.forEach(f => {
    const i = +f?.i, c = nv.ch[i]; if (!c || !Number.isInteger(i)) return;
    const pf = typeof f.pos === "string" ? crfPosFixed(f.pos.trim().slice(0, 90)) : null;
    if (pf && f.pos.trim() !== c.pos) { c.pos = f.pos.trim().slice(0, 90); C.pos++; }
    const n = typeof f.n === "string" ? f.n.trim() : "";
    if (n && n !== c.n && n.length <= 60 && !/^(?:tu|quand|lorsque|lorsqu)\b/i.test(n) && !titles.has(jNorm(n))) { c.n = n; C.n++; }
    if (f.type === "base" && c.type !== "base") { c.type = "base"; C.base++; } else if (f.type == null && c.type === "base") delete c.type;
    const orig = c.react || [];
    if (Array.isArray(f.react) && f.react.length === orig.length) {
      const out = [];
      orig.forEach((o, k) => { const t = f.react[k];
        if (t === null) { C.out++; return; }
        if (typeof t === "string" && crfRxClean(t.trim())) { const tt = t.trim().slice(0, 240); if (tt !== crTx(o)) C.rx++; out.push(o && typeof o === "object" ? {...o, texte:tt} : tt); }
        else out.push(o); });
      c.react = out;
    }
    if (Array.isArray(f.next)) {
      const old = new Set(crfLines(v.ch[i], "next").map(jNorm)), out = [];
      f.next.filter(t => typeof t === "string").map(t => t.trim()).filter(Boolean).forEach(t => {
        const m = t.match(/^(?:→\s*)?Suite\s*:\s*(.+)$/i);
        if (m) { if (crfPosFixed(m[1])) { out.push(`Suite : ${m[1].trim()}`); if (!old.has(jNorm(t))) C.nx++; } return; }
        if (old.has(jNorm(t)) || titles.has(jNorm(t)) || nv.ch.some(x => jNorm(x.n) === jNorm(t))) out.push(t);
      });
      /* une suite d'origine non reprise reste */
      crfLines(v.ch[i], "next").forEach(t => { if (!out.some(x => jNorm(x) === jNorm(t)) && !/^(?:→\s*)?Suite\s*:/i.test(t) && !f.next.some(x => typeof x === "string" && jNorm(x) === jNorm(t))) out.push(t); });
      c.next = out;
    }
  });
  if (!C.pos && !C.n && !C.rx && !C.nx && !C.base && !C.out) return {err:"La réponse ne change rien au plan."};
  nv.tidy = today();
  return {nv, C};
}
function crfTidySheet(){
  const v = vidOf(state.crf); if (!v) return;
  openSheet(`<h2>Remettre ce plan au propre</h2>
    <p class="small">Pour un cours fait avant la 2.95 : l'IA range chaque fiche à sa position de départ, réécrit les réactions en « S'il … : … » et ajoute les suites que les fiches disent. Elle ne réécoute pas la vidéo et n'ajoute aucun enseignement ; Tako vérifie sa réponse et tu peux annuler.</p>
    <p class="small" style="margin-top:12px"><b>1.</b> Copie ce texte dans l'IA de ton téléphone (Claude, ChatGPT…).</p>
    <textarea id="gm-prompt" readonly spellcheck="false" style="height:120px;font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:16px"></textarea>
    <button class="btn block" style="margin-top:8px" data-act="gm-copy">Copier le texte</button>
    <p class="small" style="margin-top:16px"><b>2.</b> Colle ici sa réponse (elle commence par « { »).</p>
    <textarea id="crf-tidy-rep" placeholder="Colle la réponse de l'IA" spellcheck="false" style="height:110px;font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:16px"></textarea>
    <button class="btn block" style="margin-top:8px" data-act="crf-tidy-go">Appliquer</button>
    <p class="small" id="crf-tidy-msg"></p>`);
  const t = $("#gm-prompt"); if (t) t.value = crfTidyPrompt(v);
}
function crfTidyGo(){
  const v = vidOf(state.crf); if (!v) return;
  const r = crfTidyApply(v, $("#crf-tidy-rep")?.value || "");
  if (r.err) { const m = $("#crf-tidy-msg"); if (m) m.textContent = r.err; return; }
  const old = JSON.parse(JSON.stringify(v)), C = r.C;
  courseSave(r.nv, old); closeSheet(); render();
  toast(`Plan remis au propre : ${pl(C.pos, "position")}, ${pl(C.rx, "réaction")} réécrite${C.rx > 1 ? "s" : ""}, ${pl(C.nx, "suite")}${C.base ? `, ${pl(C.base, "fiche")} de base` : ""}.`, "Annuler", () => { courseSave(old, r.nv); render(); }, 10000);
}
/* Un vrai PDF écrit sur le téléphone : aucune impression navigateur, aucun service extérieur.
   2.87 : sommaire, liens cliquables, annexe compacte sur deux colonnes, repères de coupe et liste des liens. */
/* 2.90 : police du PDF pour les caracteres non latins (japonais, cyrillique, grec, latin etendu).
   Le fichier pdffont.js n'est charge que si un PDF en a besoin. Le repere TrueType est lu a la demande. */
const CRF_F = {ready:false, loading:null, cmap:new Map(), adv:new Uint16Array(0), nH:0, upem:1000, asc:880, desc:-120, cap:700, bbox:[0,0,0,0], bytes:null};
function crfFontLoad(){
  if (CRF_F.ready) return Promise.resolve(true);
  if (CRF_F.loading) return CRF_F.loading;
  CRF_F.loading = new Promise(resolve => {
    const decode = () => { try {
      const bin = atob(CRF_PDF_FONT.b64), u8 = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
      if (typeof DecompressionStream !== "function") { resolve(false); return; }
      new Response(new Blob([u8]).stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer().then(buf => { crfFontParse(new Uint8Array(buf)); resolve(CRF_F.ready); }).catch(() => resolve(false));
    } catch { resolve(false); } };
    if (typeof CRF_PDF_FONT !== "undefined") { decode(); return; }
    const s = document.createElement("script"); s.src = "pdffont.js" + (typeof VERSION !== "undefined" ? "?v=" + VERSION : ""); s.async = true;
    s.onload = decode; s.onerror = () => resolve(false); document.head.appendChild(s);
  });
  return CRF_F.loading;
}
function crfFontParse(b){
  const dv = new DataView(b.buffer, b.byteOffset, b.byteLength), u16 = o => dv.getUint16(o), i16 = o => dv.getInt16(o), u32 = o => dv.getUint32(o);
  const T = {}, n = u16(4);
  for (let i = 0; i < n; i++) { const o = 12 + i * 16; let tag = ""; for (let k = 0; k < 4; k++) tag += String.fromCharCode(b[o + k]); T[tag] = {o:u32(o + 8), l:u32(o + 12)}; }
  if (!T.head || !T.hhea || !T.hmtx || !T.cmap || !T.maxp) return;
  const upem = u16(T.head.o + 18), asc = i16(T.hhea.o + 4), desc = i16(T.hhea.o + 6), nH = u16(T.hhea.o + 34), nG = u16(T.maxp.o + 4);
  const bbox = [i16(T.head.o + 36), i16(T.head.o + 38), i16(T.head.o + 40), i16(T.head.o + 42)];
  const adv = new Uint16Array(nG); for (let g = 0; g < nG; g++) adv[g] = u16(T.hmtx.o + 4 * Math.min(g, nH - 1));
  const cmapOff = T.cmap.o, nt = u16(cmapOff + 2); let sub = 0, fmt = 0;
  for (let i = 0; i < nt; i++) { const o = cmapOff + 4 + i * 8, pid = u16(o), eid = u16(o + 2), so = cmapOff + u32(o + 4), f = u16(so); if ((pid === 3 && eid === 10 && f === 12) || (pid === 3 && eid === 1 && f === 4 && !sub)) { sub = so; fmt = f; if (f === 12) break; } }
  const map = new Map();
  if (fmt === 12) { const ng = u32(sub + 12); for (let i = 0; i < ng; i++) { const o = sub + 16 + i * 12, s0 = u32(o), e0 = u32(o + 4), g0 = u32(o + 8); for (let c = s0; c <= e0; c++) map.set(c, g0 + c - s0); } }
  else if (fmt === 4) { const seg = u16(sub + 6) / 2; for (let i = 0; i < seg; i++) { const end = u16(sub + 14 + i * 2), st = u16(sub + 16 + seg * 2 + i * 2), delta = i16(sub + 16 + seg * 4 + i * 2), ro = sub + 16 + seg * 6 + i * 2, rof = u16(ro); if (st === 0xFFFF) continue; for (let c = st; c <= end && c !== 0xFFFF; c++) { let g; if (!rof) g = (c + delta) & 0xFFFF; else { g = u16(ro + rof + (c - st) * 2); if (g) g = (g + delta) & 0xFFFF; } if (g) map.set(c, g); } } }
  Object.assign(CRF_F, {cmap:map, adv, nH, upem, asc, desc, cap:Math.round(asc * .72), bbox, bytes:b, ready:map.size > 0});
}
const crfFontGid = cp => CRF_F.cmap.get(cp) ?? CRF_F.cmap.get(63) ?? 0;
const crfFontAdv = gid => CRF_F.adv[Math.min(gid, CRF_F.nH - 1)] / CRF_F.upem;
const CRF_COLS = [[.11,.52,.31],[.345,.337,.839],[.741,.341,.027],[.749,.235,.455],[.067,.502,.478],[.722,.212,.122],[.58,.435,0],[.478,.247,.69]];
function crfPdf(v, opt = {}){
  const mode = opt.mode === "plan" || opt.mode === "steps" ? opt.mode : "full", META = opt.meta || null, marks = crfMarksRead(v.id), fullF = !!opt.full;
  const MAP = {"’":"'", "‘":"'", "“":'"', "”":'"', "–":"-", "—":"-", "…":"...", "œ":"oe", "Œ":"OE", "→":"->", "←":"<-", "\u00a0":" ", "\u202f":" "};
  const txt = s => String(s ?? "").replace(/[’‘“”–—…œŒ→←\u00a0\u202f]/g, c => MAP[c] || " ").replace(/[^\x00-\xff]/g, "?");
  const escPdf = s => txt(s).replace(/\\/g, "\\\\").replace(/\(/g, "\\(").replace(/\)/g, "\\)");
  /* Texte non latin : glyphes de la police integree (identifiants 16 bits), sinon la police Helvetica habituelle. */
  let usedG = new Set();
  const nl = s => { s = String(s ?? ""); if (!CRF_F.ready || !/[^\x00-\xff]/.test(s)) return null; const g = []; for (const ch of s) g.push(crfFontGid(ch.codePointAt(0))); return g; };
  const enc = s => { const a = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) a[i] = s.charCodeAt(i) & 255; return a; };
  const fl = crfFlow(v), steps = crfFlowList(fl), lay = crfLayout(fl, {w:130, h:78, gx:10, gy:22, pad:16});
  const siOf = new Map(steps.map((st, si) => [st.g.base, si]));
  const colOf = base => CRF_COLS[(siOf.get(base) || 0) % CRF_COLS.length];
  const nN = v.ch.reduce((a, c) => a + (c.next?.length || 0), 0);
  const M = 34, BOT = 42, A4P = [595.28, 841.89], A4L = [841.89, 595.28], MIN_SCALE = .8;
  const INK = [.12, .14, .2], MUTED = [.42, .45, .52], ACCENT = [.11, .52, .31], BORDER = [.82, .84, .88], WHITE = [1, 1, 1], BADGE = [.9, .96, .92], BADGEINK = [.08, .38, .23], ROOTBADGE = [.08, .32, .21], EDGE = [.55, .6, .66];
  const rgb = c => c.map(x => x.toFixed(3)).join(" ");
  const text = (arr, s, x, y, size, bold, color) => {
    const g = nl(s);
    if (!g) { arr.push(`${rgb(color)} rg BT /${bold ? "F2" : "F1"} ${size.toFixed(2)} Tf 1 0 0 1 ${x.toFixed(2)} ${y.toFixed(2)} Tm (${escPdf(s)}) Tj ET`); return; }
    g.forEach(id => usedG.add(id));
    const hex = g.map(id => id.toString(16).toUpperCase().padStart(4, "0")).join("");
    arr.push(`${rgb(color)} rg ${bold ? "0.03 w " : ""}BT /F3 ${size.toFixed(2)} Tf${bold ? " 2 Tr" : ""} 1 0 0 1 ${x.toFixed(2)} ${y.toFixed(2)} Tm <${hex}> Tj ET${bold ? " 0 Tr" : ""}`);
  };
  const tw = (s, size, bold) => { const g = nl(s); if (!g) return txt(s).length * size * (bold ? .56 : .52); return g.reduce((a, x) => a + crfFontAdv(x) * size, 0) + (bold ? g.length * size * .02 : 0); };
  const wrap = (s, size, bold, maxW) => {
    const raw = String(s ?? "").replace(/\s+/g, " ").trim(); if (!raw) return [""];
    const out = []; let cur = "";
    const cut = w => { let part = ""; for (const ch of w) { if (part && tw(part + ch, size, bold) > maxW) { out.push(part); part = ch; } else part += ch; } return part; };
    raw.split(" ").forEach(w => {
      const z = cur ? cur + " " + w : w;
      if (tw(z, size, bold) <= maxW) { cur = z; return; }
      if (cur) { out.push(cur); cur = ""; }
      cur = tw(w, size, bold) > maxW ? cut(w) : w;
    });
    if (cur || !out.length) out.push(cur); return out;
  };
  const lines = (s, size, bold, maxW, maxLines) => {
    let L = wrap(s, size, bold, maxW);
    if (L.length > maxLines) { L = L.slice(0, maxLines); L[maxLines - 1] = L[maxLines - 1].replace(/\s+\S*$/, "") + "..."; }
    return L;
  };
  const rr = (arr, x, y, w, h, r, fill, stroke, lw = 1) => {
    const k = .5522847498 * r;
    arr.push(`${rgb(fill)} rg`); if (stroke) arr.push(`${rgb(stroke)} RG ${lw} w`);
    arr.push(`${(x + r).toFixed(2)} ${y.toFixed(2)} m ${(x + w - r).toFixed(2)} ${y.toFixed(2)} l ${(x + w - r + k).toFixed(2)} ${y.toFixed(2)} ${(x + w).toFixed(2)} ${(y + r - k).toFixed(2)} ${(x + w).toFixed(2)} ${(y + r).toFixed(2)} c ${(x + w).toFixed(2)} ${(y + h - r).toFixed(2)} l ${(x + w).toFixed(2)} ${(y + h - r + k).toFixed(2)} ${(x + w - r + k).toFixed(2)} ${(y + h).toFixed(2)} ${(x + w - r).toFixed(2)} ${(y + h).toFixed(2)} c ${(x + r).toFixed(2)} ${(y + h).toFixed(2)} l ${(x + r - k).toFixed(2)} ${(y + h).toFixed(2)} ${x.toFixed(2)} ${(y + h - r + k).toFixed(2)} ${x.toFixed(2)} ${(y + h - r).toFixed(2)} c ${x.toFixed(2)} ${(y + r).toFixed(2)} l ${x.toFixed(2)} ${(y + r - k).toFixed(2)} ${(x + r - k).toFixed(2)} ${y.toFixed(2)} ${(x + r).toFixed(2)} ${y.toFixed(2)} c h ${stroke ? "B" : "f"}`);
  };
  /* Légende sous le plan : trait plein = suite, trait pointillé = lien vers une étape déjà placée. */
  const legend = ops => {
    const y = M + 19.5;
    ops.push(`${rgb(EDGE)} RG 1.3 w 1 J ${M.toFixed(2)} ${y.toFixed(2)} m ${(M + 18).toFixed(2)} ${y.toFixed(2)} l S`);
    ops.push(`${rgb(EDGE)} rg ${(M + 16).toFixed(2)} ${(y - 2.4).toFixed(2)} m ${(M + 21).toFixed(2)} ${y.toFixed(2)} l ${(M + 16).toFixed(2)} ${(y + 2.4).toFixed(2)} l f`);
    text(ops, "Suite", M + 25, y - 2.6, 7.6, false, MUTED);
    const x = M + 25 + tw("Suite", 7.6, false) + 16;
    if (lay.extraEdges.length) {
      ops.push(`${rgb(EDGE)} RG 1.3 w 1 J [3 2.4] 0 d ${x.toFixed(2)} ${y.toFixed(2)} m ${(x + 18).toFixed(2)} ${y.toFixed(2)} l S [] 0 d`);
      ops.push(`${rgb(EDGE)} rg ${(x + 16).toFixed(2)} ${(y - 2.4).toFixed(2)} m ${(x + 21).toFixed(2)} ${y.toFixed(2)} l ${(x + 16).toFixed(2)} ${(y + 2.4).toFixed(2)} l f`);
      text(ops, "Lien vers une étape déjà placée", x + 25, y - 2.6, 7.6, false, MUTED);
    }
  };
  const titleP = lines(v.n || "Plan de cours", 17, true, A4P[0] - 2 * M, 2), titleL = lines(v.n || "Plan de cours", 17, true, A4L[0] - 2 * M, 2);
  const topOf = T => 58 + (T.length - 1) * 20;
  const fit = ([pw, ph], top) => Math.min(1, (pw - 2 * M) / lay.width, (ph - M - top - BOT) / lay.height);
  const fp = fit(A4P, topOf(titleP)), fls = fit(A4L, topOf(titleL));
  const makePage = (nodes, one) => {
    if (!nodes.length) return {nodes, bx0:0, by0:0, bw:lay.width, bh:lay.height};
    const bx0 = Math.min(...nodes.map(n => n.x)), by0 = Math.min(...nodes.map(n => n.y));
    const bw = Math.max(...nodes.map(n => n.x + lay.W)) - bx0, bh = Math.max(...nodes.map(n => n.y + lay.H)) - by0;
    return one ? {nodes, bx0:0, by0:0, bw:lay.width, bh:lay.height} : {nodes, bx0, by0, bw, bh};
  };
  let W, H, titleLines, TOP, scale, pageDefs;
  if (!lay.nodes.length || Math.max(fp, fls) >= MIN_SCALE) {
    const land = fls > fp;
    [W, H] = land ? A4L : A4P; titleLines = land ? titleL : titleP; TOP = topOf(titleLines); scale = land ? fls : fp;
    pageDefs = [makePage(lay.nodes, true)];
  } else {
    const tilePlan = ([pw, ph], tl) => {
      const top = topOf(tl), cw = pw - 2 * M, ch = ph - M - top - BOT;
      const capW = cw / MIN_SCALE, capH = ch / MIN_SCALE, xs = lay.nodes.map(n => n.x), ys = lay.nodes.map(n => n.y);
      const x0 = Math.min(...xs), y0 = Math.min(...ys), stepX = Math.max(1, capW - lay.W), stepY = Math.max(1, capH - lay.H);
      const cols = Math.max(1, Math.floor((Math.max(...xs) - x0) / stepX) + 1), rows = Math.max(1, Math.floor((Math.max(...ys) - y0) / stepY) + 1);
      return {pw, ph, tl, top, cw, ch, x0, y0, stepX, stepY, cols, rows, count:cols * rows};
    };
    const pp = tilePlan(A4P, titleP), pl = tilePlan(A4L, titleL), P = pl.count < pp.count ? pl : pp;
    [W, H] = [P.pw, P.ph]; titleLines = P.tl; TOP = P.top; scale = MIN_SCALE;
    const grid = new Map();
    lay.nodes.forEach(n => {
      const c = Math.min(P.cols - 1, Math.max(0, Math.floor((n.x - P.x0) / P.stepX)));
      const r = Math.min(P.rows - 1, Math.max(0, Math.floor((n.y - P.y0) / P.stepY))), k = r + ":" + c;
      if (!grid.has(k)) grid.set(k, []); grid.get(k).push(n);
    });
    pageDefs = [];
    for (let r = 0; r < P.rows; r++) for (let c = 0; c < P.cols; c++) { const L = grid.get(r + ":" + c); if (L?.length) pageDefs.push(makePage(L, false)); }
    if (!pageDefs.length) pageDefs = [makePage(lay.nodes, true)];
  }
  const mainCount = pageDefs.length;
  /* 1. Sommaire (juste après le plan) : une ligne par étape, cliquable, avec le numéro de page de son annexe. */
  const rowH = 22, somY0 = H - M - 56;
  const rowsPerPage = Math.max(1, Math.floor((somY0 - (M + BOT + 18)) / rowH));
  const allPL = steps.map((st, si) => ({st, si})), revPL = allPL.filter(({st}) => st.g.items.some(i => marks[i] === "rev"));
  const planOnly = mode === "plan", PL = planOnly ? [] : (mode === "steps" && revPL.length ? revPL : allPL);
  const somCount = planOnly ? 0 : Math.max(1, Math.ceil(PL.length / rowsPerPage));
  const annexBase = mainCount + somCount;
  /* 2. L'annexe compacte : deux colonnes par page ; une étape trop longue continue avec « (suite 2) ». */
  const CG = 18, colW = (W - 2 * M - CG) / 2, colX = [M, M + colW + CG], colBot = M + BOT + 4;
  const annexPages = [], annexStart = {};
  let curAP = null, colAP = 0, yAP = 0;
  const annexHead = (g, si, part) => {
    const pg = {ops: [], annots: [], late: []};
    annexPages.push(pg);
    const ops = pg.ops, col = colOf(g.base);
    ops.push(`1 1 1 rg 0 0 ${W} ${H} re f`);
    const title = `${si + 1}. ${g.base}` + (part > 1 ? ` (suite ${part - 1})` : "");
    const TL = lines(title, 15.5, true, W - 2 * M - 82, 2), topY = H - M - 16;
    TL.forEach((ln, i) => text(ops, ln, M, topY - i * 18.5, 15.5, true, col));
    pg.annots.push({toBase:g.base, rect:[M - 3, topY - 13 - (TL.length - 1) * 18.5, M + Math.max(...TL.map(ln => tw(ln, 15.5, true))) + 3, topY + 5]});
    const sub = `Annexe · étape ${si + 1}/${PL.length} · ${pl(g.items.length, "option")} · ${pl(fl.edges.get(g.base)?.size || 0, "suite")}`;
    const hy = topY - 15 - (TL.length - 1) * 18.5;
    text(ops, sub, M, hy, 8.6, false, MUTED);
    const somTxt = "Sommaire p. " + (mainCount + 1), sx = W - M - tw(somTxt, 8.2, false);
    text(ops, somTxt, sx, hy, 8.2, false, ACCENT);
    pg.annots.push({to: mainCount, rect: [sx - 3, hy - 3, W - M, hy + 10]});
    const plTxt = "Plan p. 1", px = sx - tw(plTxt, 8.2, false) - 12;
    text(ops, plTxt, px, hy, 8.2, false, ACCENT);
    pg.annots.push({toBase:g.base, rect: [px - 3, hy - 3, px + tw(plTxt, 8.2, false) + 3, hy + 10]});
    const ly = hy - 9;
    ops.push(`${rgb(BORDER)} RG .7 w ${M.toFixed(2)} ${ly.toFixed(2)} m ${(W - M).toFixed(2)} ${ly.toFixed(2)} l S`);
    pg.late.push((ops2, total, idx) => {
      const footL = "Annexe · toutes les options, réactions et suites de chaque étape";
      text(ops2, footL, M, M + 8, 7.4, false, MUTED);
      const footR = `Tako · p. ${idx + 1}/${total}`;
      text(ops2, footR, W - M - tw(footR, 7.4, false), M + 8, 7.4, false, MUTED);
    });
    return {pg, top:ly - 21, part};
  };
  PL.forEach(({st, si}) => {
    const g = st.g, blocks = [];
    const bl = (s, size, bold, color, indent, lh, linkSi) => wrap(s, size, bold, colW - indent).map(t => ({t, size, bold, color, indent, lh, linkSi:linkSi ?? null}));
    const tgtOf = (i, tx, fromBase) => {
      const j = crRef(v, i, tx), b = j >= 0 && j !== i && !crfIsNote(v.ch[j]) ? fl.B[j] : null;
      return b && b !== fromBase && siOf.has(b) ? siOf.get(b) : null;
    };
    g.cases.forEach(cs => {
      if (g.cases.length > 1) blocks.push({lines:bl(cs.label, 10.2, true, colOf(g.base), 0, 13.2), gap:1, keepNext:true});
      cs.items.forEach(i => {
        const c = v.ch[i], L = [];
        L.push(...bl("- " + c.n + (marks[i] === "rev" ? "  [À revoir]" : marks[i] === "done" ? "  [Faite]" : ""), 9.6, true, INK, 2, 12));
        const DS = (fl.dests[i] || []).filter(b => siOf.has(b));
        if (DS.length) L.push(...bl("Suite : " + DS.join(" ou "), 8.5, false, MUTED, 13, 10.8, siOf.get(DS[0])));
        const R = (c.react || []).map(crTx).filter(Boolean), N = (c.next || []).map(crTx).filter(Boolean);
        R.forEach(tx => {
          const z = crSplit(tx);
          if (z.lui) L.push(...bl("S'il : " + z.lui, 8.6, false, INK, 13, 10.8));
          L.push(...bl(z.moi ? "Je : " + z.moi : "Ta réponse n'est pas dite dans cette fiche.", 8.6, false, z.moi ? INK : MUTED, 19, 10.8, z.moi ? tgtOf(i, tx, g.base) : null));
        });
        N.forEach(tx => L.push(...bl("Ensuite : " + tx, 8.6, false, INK, 13, 10.8, tgtOf(i, tx, g.base))));
        if (!R.length && !N.length) L.push(...bl("Aucune réaction ni suite.", 8.5, false, MUTED, 13, 10.8));
        /* 2.90 : mode « Fiches complètes », tout le texte de la fiche suit ses réactions et ses suites. */
        if (fullF) {
          const secP = (lab, arr) => { const A = (arr || []).map(x => Array.isArray(x) ? x[0] : x).map(x => String(x ?? "").trim()).filter(Boolean); if (!A.length) return;
            L.push(...bl(lab, 8.4, true, MUTED, 13, 10.4)); A.forEach(x => L.push(...bl((A.length > 1 ? "- " : "") + x, 8.6, false, INK, 19, 10.8))); };
          if (c.idee) secP("Objectif", [c.idee]);
          if (c.pos) secP("Position de départ", [c.pos]);
          secP(c.steps ? "Étapes" : "Étapes et détails", c.steps || c.det);
          secP("Pourquoi ça marche", c.pourquoi);
          secP("Points de contrôle", c.ctrl);
          secP("Prises et contrôles", c.grip);
          secP("Appuis et déplacements", c.appui);
          secP("Détails de l'instructeur", c.instr);
          secP("À éviter", c.err);
          if (c.test) secP("À tenter en sparring", [c.test]);
        }
        blocks.push({lines:L, gap:4});
      });
    });
    /* Une nouvelle étape commence sur la page en cours s'il reste de la place ; sinon dans la colonne suivante ou sur une nouvelle page. */
    if (!curAP) { curAP = annexHead(g, si, 1); colAP = 0; yAP = curAP.top; }
    else if (yAP - 46 < colBot) {
      if (colAP === 0) { colAP = 1; yAP = curAP.top; }
      else { curAP = annexHead(g, si, 1); colAP = 0; yAP = curAP.top; }
    }
    annexStart[si] = annexPages.length - 1;
    const nextCol = () => { if (colAP === 0) { colAP = 1; yAP = curAP.top; } else { const next_ = annexHead(g, si, curAP.part + 1); curAP = next_; colAP = 0; yAP = curAP.top; } };
    const drawLine = l => {
      text(curAP.pg.ops, l.t, colX[colAP] + l.indent, yAP - l.lh + 2, l.size, l.bold, l.color);
      if (l.linkSi != null) curAP.pg.annots.push({toStep:l.linkSi, rect:[colX[colAP] + l.indent - 2, yAP - l.lh, colX[colAP] + colW, yAP + 1]});
      yAP -= l.lh;
    };
    blocks.forEach(b => {
      const bh = b.lines.reduce((a, l) => a + l.lh, 0), colH = curAP.top - colBot;
      if (bh + b.gap > colH) { b.lines.forEach(l => { if (yAP - l.lh < colBot) nextCol(); drawLine(l); }); }
      else {
        if (yAP - bh - b.gap - (b.keepNext ? 20 : 0) < colBot) nextCol();
        b.lines.forEach(drawLine);
      }
      yAP -= b.gap;
    });
  });
  const annexCount = annexPages.length;
  /* 3. La liste des liens entre étapes (pointillés du plan). */
  const linkRows = lay.extraEdges.map(e => ({si:siOf.get(e.from), di:siOf.get(e.to)})).filter(r => annexStart[r.si] != null && annexStart[r.di] != null);
  const linkTop = H - M - 56, linkRowH = 30;
  const linkPer = Math.max(1, Math.floor((linkTop - (M + BOT + 18)) / linkRowH));
  const linksBase = annexBase + annexCount, linkCount = linkRows.length ? Math.ceil(linkRows.length / linkPer) : 0;
  const pages_n = mainCount + somCount + annexCount + linkCount;
  const somPages = [];
  for (let p = 0; p < somCount; p++) {
    const pg = {ops: [], annots: [], late: []}; somPages.push(pg);
    const ops = pg.ops;
    ops.push(`1 1 1 rg 0 0 ${W} ${H} re f`);
    text(ops, p === 0 ? "Sommaire" : "Sommaire (suite)", M, H - M - 16, 17, true, INK);
    text(ops, p === 0 ? `Plan du cours · ${pl(steps.length, "étape")} · touche une ligne pour ouvrir l'annexe de l'étape` : "Suite du sommaire", M, H - M - 32, 9, false, MUTED);
    let y = somY0;
    for (let r = 0; r < rowsPerPage; r++) {
      const row = PL[p * rowsPerPage + r]; if (!row) break;
      const {st, si} = row, g = st.g, c = colOf(g.base), pgNo = annexBase + annexStart[si] + 1, yb = y - 11;
      rr(ops, M, yb - 2, 5, 11, 2, c, null);
      text(ops, `${si + 1}.`, M + 11, yb, 10, true, c);
      text(ops, lines(g.base, 10, true, W - 2 * M - 40 - 90, 1)[0] || "", M + 40, yb, 10, true, INK);
      const rt = `${pl(g.items.length, "option")} · p. ${pgNo}`;
      text(ops, rt, W - M - tw(rt, 8.4, false), yb + .5, 8.4, false, MUTED);
      ops.push(`${rgb(BORDER)} RG .6 w ${M.toFixed(2)} ${(y - 22).toFixed(2)} m ${(W - M).toFixed(2)} ${(y - 22).toFixed(2)} l S`);
      pg.annots.push({to:annexBase + annexStart[si], rect:[M, y - 22, W - M, y]});
      y -= rowH;
    }
    pg.late.push((ops2, total, idx) => {
      const lft = `Plan p. 1 · annexe p. ${annexBase + 1} à ${annexBase + annexCount}` + (linkCount ? ` · liens entre étapes p. ${linksBase + 1}` : "");
      text(ops2, lft, M, M + 8, 7.5, false, MUTED);
      if (linkCount) pg.annots.push({to:linksBase, rect:[M, M + 3, M + tw(lft, 7.5, false), M + 14]});
      const ftr = `Tako · p. ${idx + 1}/${total}`;
      text(ops2, ftr, W - M - tw(ftr, 7.5, false), M + 8, 7.5, false, MUTED);
    });
  }
  const linkPages = [];
  for (let p = 0; p < linkCount; p++) {
    const pg = {ops: [], annots: [], late: []}; linkPages.push(pg);
    const ops = pg.ops;
    ops.push(`1 1 1 rg 0 0 ${W} ${H} re f`);
    text(ops, p === 0 ? "Liens entre étapes" : "Liens entre étapes (suite)", M, H - M - 16, 17, true, INK);
    text(ops, "Chaque pointillé du plan, de son étape de départ vers son étape d'arrivée · touche une ligne pour ouvrir l'arrivée", M, H - M - 32, 9, false, MUTED);
    let y = linkTop;
    for (let r = 0; r < linkPer; r++) {
      const row = linkRows[p * linkPer + r]; if (!row) break;
      const A = steps[row.si]?.g.base || "?", Bs = steps[row.di]?.g.base || "?";
      const pa = annexBase + annexStart[row.si] + 1, pb = annexBase + annexStart[row.di] + 1;
      rr(ops, M, y - 20, 5, 18, 2.5, colOf(A), null);
      text(ops, lines(`${row.si + 1}. ${A}`, 10, true, W - 2 * M - 22 - 74, 1)[0] || "", M + 13, y - 10, 10, true, INK);
      text(ops, lines(`vers ${row.di + 1}. ${Bs}`, 9.4, false, W - 2 * M - 22 - 74, 1)[0] || "", M + 13, y - 21.5, 9.4, false, colOf(Bs));
      const rt = `p. ${pa} → p. ${pb}`;
      text(ops, rt, W - M - tw(rt, 8.4, false), y - 15, 8.4, false, MUTED);
      ops.push(`${rgb(BORDER)} RG .6 w ${M.toFixed(2)} ${(y - 29).toFixed(2)} m ${(W - M).toFixed(2)} ${(y - 29).toFixed(2)} l S`);
      pg.annots.push({to:annexBase + annexStart[row.di], rect:[M, y - 29, W - M, y]});
      y -= linkRowH;
    }
    pg.late.push((ops2, total, idx) => {
      const lft = `Sommaire p. ${mainCount + 1} · plan p. 1`;
      text(ops2, lft, M, M + 8, 7.5, false, MUTED);
      const ftr = `Tako · p. ${idx + 1}/${total}`;
      text(ops2, ftr, W - M - tw(ftr, 7.5, false), M + 8, 7.5, false, MUTED);
    });
  }
  /* 4. Les pages du plan : boîtes numérotées et colorées comme leur annexe, boîtes et pointillés cliquables, repères de coupe. */
  const pageOfBase = new Map();
  pageDefs.forEach((pg, pi) => pg.nodes.forEach(n => pageOfBase.set(n.base, pi)));
  const mainPages = pageDefs.map((pg, idx) => {
    const page = {ops: [], annots: [], late: []}, ops = page.ops;
    ops.push(`1 1 1 rg 0 0 ${W} ${H} re f`);
    titleLines.forEach((ln, i) => text(ops, ln, M, H - M - 16 - i * 20, 17, true, INK));
    const ox = M + Math.max(0, (W - 2 * M - pg.bw * scale) / 2), oy = H - M - TOP;
    const X = x => ox + (x - pg.bx0) * scale, Y = y => oy - (y - pg.by0) * scale;
    const on = new Set(pg.nodes.map(n => n.base));
    lay.edges.forEach(e => {
      if (!on.has(e.from) || !on.has(e.to)) return;
      const x1 = X(e.x1), y1 = Y(e.y1), x2 = X(e.x2), y2 = Y(e.y2), mid = (y1 + y2) / 2, lw = Math.max(.8, 1.35 * scale);
      ops.push(`${rgb(EDGE)} RG ${lw.toFixed(2)} w 1 J 1 j`);
      if (e.multi) ops.push(`${x1.toFixed(2)} ${y1.toFixed(2)} m ${x1.toFixed(2)} ${mid.toFixed(2)} l ${x2.toFixed(2)} ${mid.toFixed(2)} l ${x2.toFixed(2)} ${(y2 + 6 * scale).toFixed(2)} l S`);
      else ops.push(`${x1.toFixed(2)} ${y1.toFixed(2)} m ${x1.toFixed(2)} ${(y2 + 6 * scale).toFixed(2)} l S`);
      const aw = Math.max(2.2, 3.2 * scale), tip = y2 + 1.4 * scale, base = y2 + 7 * scale;
      ops.push(`${rgb(EDGE)} rg ${x2.toFixed(2)} ${tip.toFixed(2)} m ${(x2 - aw).toFixed(2)} ${base.toFixed(2)} l ${(x2 + aw).toFixed(2)} ${base.toFixed(2)} l f`);
    });
    lay.extraEdges.forEach((e, xi) => {
      if (!on.has(e.from) || !on.has(e.to)) return;
      const g = crfLinkGeom(e.from, e.to, lay, xi); if (!g) return;
      const P = g.pts.map(q => [X(q[0]), Y(q[1])]), lw = Math.max(.8, 1.15 * scale);
      ops.push(`${rgb(EDGE)} RG ${lw.toFixed(2)} w 1 J 1 j [${(3 * scale).toFixed(2)} ${(2.2 * scale).toFixed(2)}] 0 d ${P[0][0].toFixed(2)} ${P[0][1].toFixed(2)} m ` + P.slice(1).map(q => `${q[0].toFixed(2)} ${q[1].toFixed(2)} l`).join(" ") + ` S [] 0 d`);
      const [ax, ay] = P[P.length - 2], [x2, y2] = P[P.length - 1];
      const dx = x2 - ax, dy = y2 - ay, len = Math.hypot(dx, dy) || 1, ux = dx / len, uy = dy / len, aw = Math.max(2.2, 3 * scale), al = Math.max(5, 7 * scale);
      const bx = x2 - ux * al, by = y2 - uy * al, px = -uy * aw, py = ux * aw;
      ops.push(`${rgb(EDGE)} rg ${x2.toFixed(2)} ${y2.toFixed(2)} m ${(bx + px).toFixed(2)} ${(by + py).toFixed(2)} l ${(bx - px).toFixed(2)} ${(by - py).toFixed(2)} l f`);
      for (let k = 1; k < P.length; k++) {
        const [sx, sy] = P[k - 1], [tx, ty] = P[k];
        page.annots.push({toStep:siOf.get(e.to), rect:[Math.min(sx, tx) - 4, Math.min(sy, ty) - 4, Math.max(sx, tx) + 4, Math.max(sy, ty) + 4]});
      }
    });
    pg.nodes.forEach(n => {
      const g = n.g, si = siOf.get(g.base) || 0, isRoot = g.base === fl.root, kids = fl.edges.get(g.base)?.size || 0, sc = colOf(g.base);
      const x = X(n.x), y = Y(n.y + lay.H), w = lay.W * scale, h = lay.H * scale, r = 8 * scale, pad = 7 * scale;
      rr(ops, x, y, w, h, r, isRoot ? sc : WHITE, isRoot ? null : BORDER, 1);
      if (!isRoot) rr(ops, x + 4 * scale, y + 8 * scale, 3 * scale, h - 16 * scale, 1.5 * scale, sc, null);
      const badge = `${si + 1} · ${isRoot ? "DÉPART" : (n.parent === fl.root ? "ÉTAPE" : "SUITE")}`, bs = 6.2 * scale, bh = 10 * scale;
      const bw = Math.max(24 * scale, tw(badge, bs, true) + 8 * scale);
      rr(ops, x + pad, y + h - pad - bh, bw, bh, 3 * scale, isRoot ? ROOTBADGE : BADGE, null);
      text(ops, badge, x + pad + 4 * scale, y + h - pad - bh + 3 * scale, bs, true, isRoot ? WHITE : BADGEINK);
      const cnt = `${g.items.length} option${g.items.length > 1 ? "s" : ""}`, cs = 6.2 * scale;
      text(ops, cnt, x + w - pad - tw(cnt, cs, false), y + h - pad - 7 * scale, cs, false, isRoot ? WHITE : MUTED);
      const TL = lines(g.base, 9.2 * scale, true, w - 2 * pad, 2), ty = y + h - pad - bh - 4 * scale - 7 * scale;
      TL.forEach((ln, i) => text(ops, ln, x + pad, ty - i * 10.5 * scale, 9.2 * scale, true, isRoot ? WHITE : INK));
      const OL = [];
      for (const i of g.items) { if (OL.length >= 2) break; const L = lines(v.ch[i].n, 6.2 * scale, false, w - 2 * pad, 1); if (L[0]) OL.push(L[0]); }
      const oy2 = ty - TL.length * 10.5 * scale - 2 * scale;
      OL.forEach((ln, i) => text(ops, ln, x + pad, oy2 - i * 7.5 * scale, 6.2 * scale, false, isRoot ? WHITE : MUTED));
      const foot = kids ? `${kids} suite${kids > 1 ? "s" : ""}` : "Fin de branche";
      text(ops, foot, x + pad, y + pad + 2 * scale, 6.2 * scale, false, isRoot ? WHITE : MUTED);
      page.annots.push({toStep:si, rect:[x, y, x + w, y + h]});
    });
    legend(ops);
    page.late.push((ops2, total, pidx) => {
      const sub = `Plan du cours · ${pl(v.ch.length, "fiche")} · ${pl(steps.length, "étape")} · ${pl(crRxN(v), "réaction")} · ${pl(nN, "enchaînement")}${total > 1 ? ` · page ${pidx + 1}/${total} · liens entre pages non tracés` : ""}`;
      text(ops2, sub, M, H - M - 32 - (titleLines.length - 1) * 20, 9, false, MUTED);
      if (mainCount > 1 && pg.nodes.length) {
        const fromP = new Map(), toP = new Map();
        const addTo = (m, k, b) => { if (!m.has(k)) m.set(k, new Set()); m.get(k).add(b); };
        const link = (a, b) => { const pa = pageOfBase.get(a), pb = pageOfBase.get(b); if (pa == null || pb == null || pa === pb) return;
          if (on.has(b) && pb === idx) addTo(fromP, pa, b);
          if (on.has(a) && pa === idx) addTo(toP, pb, a); };
        lay.edges.forEach(e => link(e.from, e.to));
        lay.extraEdges.forEach(e => link(e.from, e.to));
        const cut = [];
        if (fromP.size) cut.push("De " + [...fromP.entries()].map(([p, s]) => `p. ${p + 1} : ${[...s].join(", ")}`).join(" · "));
        if (toP.size) cut.push("Vers " + [...toP.entries()].map(([p, s]) => `p. ${p + 1} : ${[...s].join(", ")}`).join(" · "));
        if (cut.length) text(ops2, lines("Suite du plan · " + cut.join("  |  "), 7.2, false, W - 2 * M, 1)[0] || "", M, M + 32, 7.2, false, ACCENT);
      }
      const footL = planOnly ? (total > 1 ? `Plan en ${total} pages` : "Chaque boîte est une étape. Les flèches suivent le résultat des actions.") : total > 1 ? `Plan en ${total} pages · sommaire p. ${mainCount + 1} · annexe p. ${annexBase + 1} à ${annexBase + annexCount}${linkCount ? ` · liens p. ${linksBase + 1}` : ""}` : "Chaque boîte est une étape. Les flèches suivent le résultat des actions.";
      text(ops2, footL, M, M + 8, 7.5, false, MUTED);
      const footR = "Tako · plan du cours";
      text(ops2, footR, W - M - tw(footR, 7.5, false), M + 8, 7.5, false, MUTED);
    });
    return page;
  });
  const pages = [...mainPages, ...somPages, ...annexPages, ...linkPages];
  /* Textes et liens ajoutés en dernier, quand le nombre total de pages est connu. */
  pages.forEach((pg, pi) => pg.late.forEach(fn => fn(pg.ops, pages.length, pi, pg)));
  const annotsObjs = [], pageAnnotIds = pages.map(() => []);
  pages.forEach((pg, pi) => {
    pg.annots.forEach(a => {
      const tgt = a.to != null ? a.to : (a.toStep != null && annexStart[a.toStep] != null ? annexBase + annexStart[a.toStep] : (a.toBase != null && pageOfBase.has(a.toBase) ? pageOfBase.get(a.toBase) : null));
      if (tgt == null || tgt < 0 || tgt >= pages_n) return;
      const r = a.rect, x1 = Math.max(0, Math.min(r[0], r[2])), y1 = Math.max(0, Math.min(r[1], r[3])), x2 = Math.min(W, Math.max(r[0], r[2])), y2 = Math.min(H, Math.max(r[1], r[3]));
      if (x2 - x1 < 2 || y2 - y1 < 2) return;
      const id = 5 + pages_n * 2 + annotsObjs.length;
      annotsObjs.push(`<< /Type /Annot /Subtype /Link /Rect [${x1.toFixed(2)} ${y1.toFixed(2)} ${x2.toFixed(2)} ${y2.toFixed(2)}] /Border [0 0 0] /Dest [${6 + tgt * 2} 0 R /Fit] >>`);
      pageAnnotIds[pi].push(id);
    });
  });
  const fontUse = usedG.size > 0 && !!CRF_F.ready;
  const objs = [
    `<< /Type /Catalog /Pages 2 0 R >>`, "",
    `<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>`,
    `<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>`
  ];
  pages.forEach((pg, i) => {
    const stream = pg.ops.join("\n"), cid = objs.length + 1;
    objs.push(`<< /Length ${enc(stream).length} >>\nstream\n${stream}\nendstream`);
    const an = pageAnnotIds[i].length ? ` /Annots [${pageAnnotIds[i].map(x => x + " 0 R").join(" ")}]` : "";
    objs.push(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${W} ${H}] /Resources << /Font << /F1 3 0 R /F2 4 0 R${fontUse ? " /F3 @F3@ 0 R" : ""} >> >> /Contents ${cid} 0 R${an} >>`);
  });
  annotsObjs.forEach(a => objs.push(a));
  /* 2.90 : police non latine intégrée au PDF, seulement si le document en a besoin. */
  if (fontUse) {
    const fId = objs.length + 1, fB = CRF_F.bytes, k = 1000 / CRF_F.upem, sc = x => Math.round(x * k);
    const gids = [...usedG].sort((a, b2) => a - b2), wParts = []; let grp = [];
    const flush = () => { if (grp.length) wParts.push(grp[0] + " [" + grp.map(x => sc(CRF_F.adv[Math.min(x, CRF_F.nH - 1)])).join(" ") + "]"); };
    gids.forEach(g2 => { if (grp.length && g2 === grp[0] + grp.length) grp.push(g2); else { flush(); grp = [g2]; } }); flush();
    const rev = new Map(); CRF_F.cmap.forEach((g2, cp) => { if (usedG.has(g2) && !rev.has(g2)) rev.set(g2, cp); });
    const hx = cp => { const s2 = String.fromCodePoint(cp); let o2 = ""; for (let j2 = 0; j2 < s2.length; j2++) o2 += s2.charCodeAt(j2).toString(16).toUpperCase().padStart(4, "0"); return o2; };
    const pairs = [...rev.entries()].sort((a, b2) => a[0] - b2[0]).map(([g2, cp]) => "<" + g2.toString(16).toUpperCase().padStart(4, "0") + "> <" + hx(cp) + ">");
    const chunks2 = []; for (let i = 0; i < pairs.length; i += 100) chunks2.push(pairs.slice(i, i + 100));
    const cm = "/CIDInit /ProcSet findresource begin\n12 dict begin\nbegincmap\n/CIDSystemInfo << /Registry (Adobe) /Ordering (UCS) /Supplement 0 >> def\n/CMapName /Adobe-Identity-UCS def\n/CMapType 2 def\n1 begincodespacerange\n<0000> <FFFF>\nendcodespacerange\n" + chunks2.map(ch => ch.length + " beginbfchar\n" + ch.join("\n") + "\nendbfchar").join("\n") + "\nendcmap\nCMapName currentdict /CMap defineresource pop\nend\nend";
    let fb = ""; for (let i = 0; i < fB.length; i += 8192) fb += String.fromCharCode.apply(null, fB.subarray(i, i + 8192));
    objs.push(`<< /Type /Font /Subtype /Type0 /BaseFont /NotoSansJP /Encoding /Identity-H /DescendantFonts [${fId + 1} 0 R] /ToUnicode ${fId + 3} 0 R >>`);
    objs.push(`<< /Type /Font /Subtype /CIDFontType2 /BaseFont /NotoSansJP /CIDSystemInfo << /Registry (Adobe) /Ordering (Identity) /Supplement 0 >> /FontDescriptor ${fId + 2} 0 R /CIDToGIDMap /Identity /DW 1000 /W [${wParts.join(" ")}] >>`);
    objs.push(`<< /Type /FontDescriptor /FontName /NotoSansJP /Flags 4 /FontBBox [${CRF_F.bbox.map(sc).join(" ")}] /ItalicAngle 0 /Ascent ${sc(CRF_F.asc)} /Descent ${sc(CRF_F.desc)} /CapHeight ${sc(CRF_F.cap)} /StemV 80 /FontFile2 ${fId + 4} 0 R >>`);
    objs.push(`<< /Length ${cm.length} >>\nstream\n${cm}\nendstream`);
    objs.push(`<< /Length ${fB.length} /Length1 ${fB.length} >>\nstream\n${fb}\nendstream`);
    for (let i = 0; i < objs.length; i++) if (typeof objs[i] === "string" && objs[i].includes("/F3 @F3@")) objs[i] = objs[i].replace("/F3 @F3@ 0 R", "/F3 " + fId + " 0 R");
  }
  /* 2.89 : signets du PDF (titre, sommaire, chaque étape) et titre du document. */
  const u16 = s => "<FEFF" + Array.from({length:String(s).length}, (_, i) => String(s).charCodeAt(i).toString(16).toUpperCase().padStart(4, "0")).join("") + ">";
  const ol = [{t:"Plan du cours", p:0}];
  pageDefs.forEach((_, i) => { if (i) ol.push({t:`Plan du cours · page ${i + 1}`, p:i}); });
  if (somCount) ol.push({t:"Sommaire", p:mainCount});
  PL.forEach(({st, si}) => { if (annexStart[si] != null) ol.push({t:`${si + 1}. ${st.g.base}`, p:annexBase + annexStart[si]}); });
  if (linkCount) ol.push({t:"Liens entre étapes", p:linksBase});
  const rootId = objs.length + 1, ids = ol.map((_, i) => rootId + 1 + i);
  objs.push(`<< /Type /Outlines /First ${ids[0]} 0 R /Last ${ids[ids.length - 1]} 0 R /Count ${ol.length} >>`);
  ol.forEach((o, i) => objs.push(`<< /Title ${u16(o.t)} /Parent ${rootId} 0 R /Dest [${6 + o.p * 2} 0 R /Fit]${i ? ` /Prev ${ids[i - 1]} 0 R` : ""}${i < ol.length - 1 ? ` /Next ${ids[i + 1]} 0 R` : ""} >>`));
  const infoId = objs.length + 1;
  objs.push(`<< /Title ${u16(v.n || "Plan de cours")} /Producer (Tako) /Creator (Tako) >>`);
  objs[0] = `<< /Type /Catalog /Pages 2 0 R /Outlines ${rootId} 0 R /PageMode /UseOutlines >>`;
  objs[1] = `<< /Type /Pages /Kids [${pages.map((_, i) => `${6 + i * 2} 0 R`).join(" ")}] /Count ${pages.length} >>`;
  if (META) { META.pages = pages.length; META.plan = mainCount; META.som = somCount; META.annex = annexCount; META.links = linkCount; META.full = fullF; META.font = fontUse; }
  const chunks = []; let len = 0;
  const push = s => { const b = enc(s); chunks.push(b); len += b.length; };
  push("%PDF-1.4\n"); push("%" + String.fromCharCode(0xE2, 0xE3, 0xCF, 0xD3) + "\n");
  const offsets = [0];
  objs.forEach((o, i) => { offsets.push(len); push(`${i + 1} 0 obj\n${o}\nendobj\n`); });
  const xref = len;
  let x = `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n`;
  for (let i = 1; i < offsets.length; i++) x += String(offsets[i]).padStart(10, "0") + " 00000 n \n";
  push(x + `trailer\n<< /Size ${objs.length + 1} /Root 1 0 R /Info ${infoId} 0 R >>\nstartxref\n${xref}\n%%EOF\n`);
  const out = new Uint8Array(len); let p = 0; chunks.forEach(b => { out.set(b, p); p += b.length; }); return out;
}
const crfPdfName = v => (String(v?.n || "plan").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/gi, "-").replace(/^-|-$/g, "").toLowerCase().slice(0, 48) || "plan") + ".pdf";
function crfPdfDownload(blob, name){
  try { const url = URL.createObjectURL(blob), a = document.createElement("a"); a.href = url; a.download = name; a.rel = "noopener"; a.style.display = "none"; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 60000); }
  catch (e) { toast("Impossible de créer le PDF : " + (e?.message || e)); }
}
async function crfPdfGo(v, mode, full){
  if (crfPdfHasNL(v) && !CRF_F.ready) await crfFontLoad();
  const blob = new Blob([crfPdf(v, {mode:mode || "full", full:!!full})], {type: "application/pdf"}), name = crfPdfName(v);
  let file = null; try { file = new File([blob], name, {type: "application/pdf"}); } catch {}
  if (file && navigator.canShare && navigator.canShare({files: [file]})) {
    navigator.share({files: [file], title: v.n || "Plan de cours"}).catch(e => { if (e?.name !== "AbortError") crfPdfDownload(blob, name); });
    return;
  }
  crfPdfDownload(blob, name);
}
function crfPrevTxt(v, chap, rx, redo){
  const C = crfToJeu(v, {chap, rx, rebuild:redo, dry:true});
  return C.opt + C.rx + C.sit ? `<b>Aperçu :</b> ${pl(C.sit, "situation")}, ${pl(C.opt, "option")}, ${pl(C.rx, "réaction")}${C.dep ? `, ${C.dep > 1 ? C.dep + " autres départs" : "1 autre départ"}` : ""}.` : "Tout ce plan est déjà dans ton jeu.";
}
function crfSheet(){
  const v = vidOf(state.crf); if (!v) return;
  const chaps = [...new Set(v.ch.map(c => String(c.chap || "").trim()).filter(Boolean))];
  const nRx = crRxN(v);
  openSheet(`<h2>Placer dans « ${esc(jGames()[P().jeuId].n)} » ?</h2>
    <p class="small">Chaque étape du plan devient une situation, chaque fiche une option qui mène là où le cours le dit, et chaque réaction bien écrite devient « s'il… → je… ». Une étape que rien ne relie devient un autre départ. Ce qui est déjà dans ton jeu ne bouge pas.</p>
    <p class="small cf-prev" id="crf-prev">${crfPrevTxt(v, chaps.length > 1 ? chaps[0] : "", true)}</p>
    ${chaps.length > 1 ? `<div class="field" style="margin-top:12px"><label for="crf-chap">Quelles fiches</label><select class="input" id="crf-chap">
      ${chaps.map((c, i) => `<option value="${esc(c)}"${i === 0 ? " selected" : ""}>${esc(c)} (${pl(v.ch.filter(x => String(x.chap || "").trim() === c).length, "fiche")})</option>`).join("")}
      <option value="">Tout le cours (${pl(v.ch.length, "fiche")})</option>
    </select><p class="small" style="margin-top:6px">Un chapitre suffit pour commencer : « tout le cours » relie sept chapitres et fait un jeu très large.</p></div>` : ""}
    ${nRx ? `<label class="row" style="margin-top:12px;align-items:center;gap:9px"><input type="checkbox" id="crf-rx" checked> Ajouter ses réactions « s'il… → je… » (${pl(nRx, "réaction")})</label>` : ""}
    <label class="row" style="margin-top:12px;align-items:center;gap:9px"><input type="checkbox" id="crf-redo"> Refaire : retirer d'abord de ce jeu ce qui vient de ce cours</label>
    <button class="btn block" style="margin-top:14px" data-act="crf-jeu-go">${I.add}Placer</button>`);
  /* L'aperçu suit les choix (chapitre, réactions, refaire). */
  setTimeout(() => document.querySelector(".sheet")?.addEventListener("change", () => { const el = $("#crf-prev"); if (el) el.innerHTML = crfPrevTxt(v, $("#crf-chap")?.value || "", $("#crf-rx")?.checked !== false, $("#crf-redo")?.checked === true); }), 0);
}
function crfAct(a, k, v, b){
  if (a === "crf-open") { return crfOpen(k), true; }
  if (a === "crf-at") { crfOpen(v, {stage:k}); return true; }
  if (a === "crf-mode") { P().crfMode = v === "carte" ? "carte" : "flow"; state.crfAll = false; state.crfStep = null; persist(); render(); return true; }
  if (a === "crf-hide") { state.crfHide = !state.crfHide; render(); return true; }
  else if (a === "crf-close") { state.crfMoreOpen = false; closeSheet(); crfClose(); return true; }
  else if (a === "crf-more") { state.crfMoreOpen = true; crfMoreSheet(); return true; }
  else if (a === "crf-xmore") { const XO = state.crfXOpen ||= new Set(); XO.has(k) ? XO.delete(k) : XO.add(k); render(); return true; }
  else if (a === "crf-back") { if (!crfPop()) crfClose(false); return true; }
  else if (a === "crf-go-back") { state.crfFrom = false; go("jeu"); return true; }
  else if (a === "crf-pick") { if ((k || "") !== (state.crfStage || "") || state.crfStep != null) crfPush(); state.crfStage = k || null; state.crfStep = null; state.crfLink = null; if (state.crf) crfPosSave(state.crf, {stage:k || undefined, step:null}); render(); requestAnimationFrame(() => { const b = $("#jt"), zz = +state.crfZoom || 1; if (state.crfAll && k && b) { const tb = crfMapFind(b, k); if (tb) { crfCenterOn(b, tb, zz, !!state.jxFull); if (!state.jxFull) scroller().scrollTop += tb.getBoundingClientRect().top - 132; state.crfScroll = b.scrollLeft; state.crfScrollY = b.scrollTop; } } else if (!state.jxFull) { const d = k ? $("#cf-detail") : $("#jt"); if (d) scroller().scrollTop += d.getBoundingClientRect().top - 64; } }); return true; }
  else if (a === "crf-link") { const cur = state.crfLink; state.crfLink = cur && cur.a === k && cur.b === v ? null : {a:k, b:v}; render(); return true; }
  else if (a === "crf-center") { if (state.crfAll) { state.crfBoxCenter = true; render(); return true; } crfMapCenter(); state.crfScroll = $("#jt")?.scrollLeft || 0; if (state.crf) crfPosSave(state.crf, {scroll:state.crfScroll}); return true; }
  else if (a === "crf-step") {
    const cv = vidOf(state.crf); if (!cv) return true;
    const fl = crfFlow(cv), steps = crfFlowList(fl), ix = v === "" || v == null ? null : Math.max(0, Math.min(steps.length - 1, +v || 0));
    if (ix !== (state.crfStep ?? null) || state.crfAll) crfPush();
    state.crfStep = ix; state.crfLink = null; state.crfAll = false; state.jxFull = false;
    if (ix != null && steps[ix]) { state.crfStage = steps[ix].g.base; crfPosSave(cv.id, {step:ix, stage:state.crfStage}); }
    render(); $("#scroller")?.scrollTo({top:0}); return true;
  }
  else if (a === "crf-stepmode") {
    const cv = vidOf(state.crf); if (!cv) return true;
    const fl = crfFlow(cv), steps = crfFlowList(fl);
    crfPush();
    state.crfAll = false; state.jxFull = false;
    if (Number.isInteger(state.crfStep) && steps[state.crfStep]) {
      state.crfStage = steps[state.crfStep].g.base; state.crfStep = null; state.crfCenter = true;
      crfPosSave(cv.id, {step:null, stage:state.crfStage});
    } else {
      const ix = Math.max(0, steps.findIndex(st => st.g.base === state.crfStage));
      state.crfStep = ix; state.crfStage = steps[ix]?.g.base;
      crfPosSave(cv.id, {step:ix, stage:state.crfStage});
    }
    state.crfLink = null; render(); $("#scroller")?.scrollTo({top:0}); return true;
  }
  else if (a === "crf-all") { if (!state.crfAll) crfPush(); state.crfAll = !state.crfAll; state.crfStep = null; state.crfLink = null; state.jxFull = false; state.crfCenter = state.crfAll; state.crfBoxCenter = state.crfAll; state.crfScroll = 0; state.crfScrollY = 0; state.crfZoomPos = null; render(); return true; }
  else if (a === "crf-full") { if (!state.jxFull) crfPush(); state.jxFull = !state.jxFull; state.crfBoxCenter = state.jxFull; render(); return true; }
  else if (a === "crf-zoom") { const cur = +state.crfZoom || 1, zz = v === "in" ? Math.min(2.5, cur * 1.25) : v === "out" ? Math.max(.45, cur / 1.25) : 1; if (Math.abs(zz - cur) < .001) return true; const b = $("#jt"); if (b) state.crfZoomPos = {x:(b.scrollLeft + b.clientWidth / 2) / cur, y:(b.scrollTop + b.clientHeight / 2) / cur}; state.crfZoom = zz; render(); return true; }
  else if (a === "crf-mark") { const cv = vidOf(state.crf); if (!cv) return true; const [is, st] = String(v || "").split(":"), i = +is; if (!(i >= 0)) return true; const m = crfMarksRead(cv.id), old = m[i]; if (old === st) delete m[i]; else m[i] = st; crfMarksSave(cv.id, m); crfPdfPreview.c = {}; render(); return true; }
  else if (a === "crf-pdfmode") { state.crfPdfMode = v === "plan" || v === "steps" ? v : "full"; render(); return true; }
  else if (a === "crf-pdffull") { state.crfPdfFull = !state.crfPdfFull; crfPdfPreview.c = {}; render(); return true; }
  else if (a === "crf-fstep") { const cv = vidOf(state.crf); if (!cv) return true; const steps = crfFlowList(crfFlow(cv)), ix = v === "" || v == null ? null : Math.max(0, Math.min(steps.length - 1, +v || 0)); if (ix == null || !steps[ix]) return true; crfPush(); state.crfStage = steps[ix].g.base; state.crfBoxCenter = true; state.crfJump = {base:state.crfStage, i:null}; crfPosSave(cv.id, {stage:state.crfStage}); render(); return true; }
  else if (a === "crf-jump") { const cv = vidOf(state.crf); if (!cv) return true; const steps = crfFlowList(crfFlow(cv)); if (!steps.some(st => st.g.base === k)) return true; const fi = v !== "" && v != null ? +v : null; crfPush(); state.crfStage = k; state.crfStep = null; state.crfLink = null; state.crfSearch = ""; if (fi != null && !state.crfAll) state.crfOpen.add(fi); state.crfBoxCenter = true; state.crfJump = {base:k, i:fi}; crfPosSave(cv.id, {stage:k, step:null}); render(); return true; }
  else if (a === "crf-fsdone") { state.jxFull = false; state.crfAll = false; render(); requestAnimationFrame(() => { const d = $("#cf-detail"); if (d) scroller().scrollTop += d.getBoundingClientRect().top - 64; }); return true; }
  else if (a === "crf-share") {
    const cv = vidOf(state.crf); if (!cv) return true;
    const url = crfShareUrl(cv, +v || 0), fl = crfFlow(cv), st = crfFlowList(fl)[+v || 0], title = st ? `${st.g.base} · ${cv.n}` : (cv.n || "Plan de cours");
    if (navigator.share) navigator.share({title, url}).catch(() => {});
    else if (navigator.clipboard?.writeText) navigator.clipboard.writeText(url).then(() => toast("Lien copié : il ouvre le plan sur cette étape.")).catch(() => toast("Lien : " + url, null, null, 8000));
    else toast("Lien : " + url, null, null, 8000);
    return true;
  }
  else if (a === "crf-fold") { const O = state.crfOpen ||= new Set(); O.has(k) ? O.delete(k) : O.add(k); render(); return true; }
  else if (a === "crf-go") { state.crfFrom = true; state.jxFull = false; go("ecole", "fiche:" + state.crf + ":" + (+v || 0)); return true; }
  else if (a === "crf-jeu") { crfSheet(); return true; }
  else if (a === "crf-tidy") { state.crfMoreOpen = false; closeSheet(); setTimeout(crfTidySheet, 60); return true; }
  else if (a === "crf-tidy-go") { crfTidyGo(); return true; }
  else if (a === "crf-jeu-go") {
    const chap = document.getElementById("crf-chap")?.value || "";
    const rx = document.getElementById("crf-rx")?.checked !== false, redo = document.getElementById("crf-redo")?.checked === true;
    closeSheet(); const cv = vidOf(state.crf); if (cv) crfToJeu(cv, {chap, rx, rebuild:redo}); return true;
  }
  else if (a === "crf-ok") { const cv = vidOf(state.crf); if (cv) { crfValidSave(cv.id, true); render(); toast("Plan validé."); } return true; }
  else if (a === "crf-ok-del") { const cv = vidOf(state.crf); if (cv) { crfValidSave(cv.id, false); render(); toast("Validation retirée."); } return true; }
  else if (a === "crf-print") { state.crfMoreOpen = false; closeSheet(); const cv = vidOf(state.crf); if (cv) crfPdfGo(cv, state.crfPdfMode || "full", !!state.crfPdfFull); return true; }
  return false;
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
  const lui = jClean(z.lui, "lui"), mid = {id:uid("js"), n:lui, note:"", x:1}; j.s.push(mid); j.e.push({id:uid("je"), a:sid, b:mid.id, w:"lui", n:lui, cr:v.id});
  if (z.moi) { const moi = jClean(z.moi, "moi"), end = {id:uid("js"), n:moi, note:"", x:1}, t = {id:uid("tech"), created:today(), updated:today(), n:jCap(moi), from:nodeGuess(jS(sid).n) || "garde", to:toGuess(moi), pos:NODE2POS[nodeGuess(jS(sid).n) || "garde"], disc:"both", status:"decouverte", review:false, video:null, note:"", jeu:1, srcR:{v:v.id, c:i, r}};
    j.s.push(end); DB.techs.push(t); j.e.push({id:uid("je"), a:mid.id, b:end.id, w:"moi", n:moi, t:t.id, cr:v.id}); }
  persist(); closeSheet(); render();
  if (here) toast(z.moi ? "Ajouté : sa réaction et ta réponse." : "Ajouté. Il te reste à trouver ta réponse.", "Annuler", jUndo(snap), 5000);
  else toast(z.moi ? "Ajouté à ton jeu : sa réaction et ta réponse." : "Ajouté à ton jeu. Il te reste à trouver ta réponse.", "Voir", () => { jGoTo(sid); go("jeu"); }, 6000);
  return snap;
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
