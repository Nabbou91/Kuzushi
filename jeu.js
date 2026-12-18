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
/* 2.105 : la pieuvre qui avance. La situation où tu es au centre ; une tentacule part vers chacune de tes options (au-dessus)
   et vers chacune de ses réactions (en dessous). Toucher le bout d'une tentacule amène cette case au centre.
   Les cartes sont posées en grille (deux colonnes, les plus importantes près du centre) ; les tentacules sont dessinées
   après coup par jOx(), d'après la place réelle des cartes. */
function jSitView(){
  const {id, path} = jHere(), s = jS(id), out = jOut(id), mine = out.filter(e => e.w === "moi").sort((a, b) => JORD[jLvl(a)] - JORD[jLvl(b)]);
  const his = out.filter(e => e.w === "lui"), ans = e => { const b = jS(e.b); return b && jOut(b.id).some(x => x.w === "moi"); };
  his.sort((a, b) => ans(a) - ans(b)); const cov = his.filter(ans).length, st = path.length > 4 ? path.length - 4 : 0, tag = jTag(s);
  const dir = state.jxDir, end = jEnd(s); state.jxDir = null;
  const arm = e => `<div class="ox-a ${e.w}">${jCard(e)}</div>`;
  const ghost = w => `<div class="ox-a ${w} add"><button class="ox-g jv-add" data-act="jx-add" data-k="${id}" data-v="${w}">${I.add}${w === "moi" ? "Une option" : "Une réaction"}</button></div>`;
  /* rangées de deux ; une carte seule dans sa rangée se met au milieu */
  const rows = L => { const R = []; for (let i = 0; i < L.length; i += 2) R.push(L.slice(i, i + 2)); return R; };
  const put = R => R.map(r => r.length === 1 ? r[0].replace('class="ox-a ', 'class="ox-a solo ') : r.join("")).join("");
  /* au départ, les autres départs sont aussi des tentacules (en pointillés) */
  const deps = id === JROOT ? jDeps().map(d => { const o = jOut(d.id).filter(e => e.w === "moi").length;
    return `<div class="ox-a dep"><button class="ox-dp" data-act="jx-go" data-k="${d.id}"><i class="jt-p s">Autre départ</i><b>${esc(d.n)}</b><small>${pl(o, "option")}</small></button></div>`; }) : [];
  const up = end ? [] : rows([...mine.map(arm), ...deps, ghost("moi")]).reverse(), dn = end ? [] : rows([...his.map(arm), ghost("lui")]);
  return `<div class="jv${dir === "fwd" ? " in-r" : dir === "back" ? " in-l" : ""}">
    ${path.length > 1 ? `<div class="jv-cr">${st ? `<button class="chip" data-act="jx-go" data-k="${path[st - 1]}">…</button>` : ""}${path.slice(st, -1).map(p => `<button class="chip" data-act="jx-go" data-k="${p}">${esc(jS(p)?.x ? jCap(jS(p).n) : jS(p)?.n.replace(/ : on checke$/, ""))}</button>`).join("")}</div>` : ""}
    <div class="ox" id="ox"><svg class="ox-s" aria-hidden="true"></svg>
      ${up.length ? `<p class="ox-l moi">Tes options</p><div class="ox-g2 ox-up">${put(up)}</div>` : ""}
      <div class="ox-c${id === JROOT ? " root" : ""}">
        <div class="jv-h">${tag ? `<span class="jv-tag">${tag}</span>` : ""}<button class="jc-ed" data-act="${s.x ? "jx-e" : "jx-s"}" data-k="${s.x ? jIn(id)[0]?.id || "" : id}" aria-label="Modifier la situation">${I.pencil}</button></div>
        <h2>${esc(jLbl(s))}</h2>
        ${id === JROOT && !mine.length && !deps.length ? `<p class="jv-s">Vous checkez, debout. Qu'est-ce que tu fais ?</p>` : ""}
        ${his.length ? `<div class="jv-g"><i style="width:${Math.round(cov / his.length * 100)}%"></i></div><p class="jv-s">${cov} sur ${his.length} de ses réactions ont une réponse</p>` : ""}
        ${jIn(id).length > 1 ? `<p class="jv-s ox-in">Tu y arrives par : ${esc(cxList(jIn(id).map(e => (e.w === "lui" ? "s'il " : "je ") + jLow(e.n)), 4))}</p>` : ""}
        ${s.note ? `<p class="jv-s jv-n">${esc(s.note)}</p>` : ""}
        ${end ? `<p class="jv-s">La fin de la branche. Bravo.</p>` : ""}
      </div>
      ${dn.length ? `<p class="ox-l lui dn">Ses réactions</p><div class="ox-g2 ox-dn">${put(dn)}</div>` : ""}
    </div>
    </div>`;
}
/* Les tentacules de la pieuvre : du bord du centre, par le couloir du milieu, jusqu'au côté intérieur de chaque carte */
addEventListener("resize", () => { if ($("#ox")) jOx(); });
function jOx(){
  const box = $("#ox"); if (!box) return; const svg = box.querySelector(".ox-s"), c = box.querySelector(".ox-c"); if (!svg || !c) return;
  const B = box.getBoundingClientRect(), C = c.getBoundingClientRect(), W = B.width, mid = W / 2;
  svg.setAttribute("width", W); svg.setAttribute("height", B.height); svg.setAttribute("viewBox", `0 0 ${W} ${B.height}`);
  let n = 0;
  const P = [...box.querySelectorAll(".ox-a")].map(a => {
    const r = a.getBoundingClientRect(), up = !!a.closest(".ox-up"), w = a.classList.contains("lui") ? "lui" : a.classList.contains("dep") ? "dep" : a.classList.contains("pos") ? "pos" : "moi", add = a.classList.contains("add");
    const x = r.left - B.left, y = r.top - B.top, cx = x + r.width / 2, y0 = up ? C.top - B.top : C.bottom - B.top;
    const x0 = Math.max(C.left - B.left + 26, Math.min(C.right - B.left - 26, mid + (cx - mid) * .45)), d = up ? -1 : 1;
    let path, tx, ty;
    if (a.classList.contains("solo")) { tx = cx; ty = up ? y + r.height : y; path = `M${x0},${y0} C${x0},${y0 + d * 30} ${tx},${ty - d * 30} ${tx},${ty}`; }
    else { const left = cx < mid; tx = left ? x + r.width : x; ty = y + Math.min(r.height / 2, 34); const xc = mid + (left ? -5 : 5);
      path = `M${x0},${y0} C${x0},${y0 + d * 34} ${xc},${ty} ${tx},${ty}`; }
    const k = w === "lui" ? "var(--warn)" : w === "dep" ? "color-mix(in srgb,var(--ink) 45%,transparent)" : w === "pos" ? "var(--c)" : "var(--tapis)";
    return `<g class="ox-t ${w}${add ? " add" : ""}" style="--k:${k};--i:${n++}"><path d="${path}" class="ox-b" pathLength="1"/><path d="${path}" class="ox-f" pathLength="1"/><circle cx="${tx}" cy="${ty}" r="4.5"/></g>`;
  });
  svg.innerHTML = P.join("");
}
/* 2.105 : la grande pieuvre. Tout le jeu en étoile : le départ au centre, une tentacule vers chaque suite, et ainsi de suite
   vers l'extérieur. Chaque branche reçoit une part du tour proportionnelle à ce qu'elle porte ; les anneaux s'écartent
   jusqu'à ce qu'aucune carte n'en chevauche une autre. Les autres départs pendent au centre en pointillés. */
let JW = 190; const JH = 104, JZ0 = .75;
/* La disposition en étoile, commune à ton jeu et aux plans des cours : `root` au centre, `kids(id)` donne les enfants
   dans l'arbre (chaque case une seule fois). Chaque branche reçoit une part du tour proportionnelle à ce qu'elle porte ;
   les anneaux s'écartent tant que deux cartes se touchent. */
function oxLayout(root, kids){
  const leaves = {}, lv = id => leaves[id] ??= Math.max(1, kids(id).reduce((n, x) => n + lv(x), 0));
  const node = {[root]:{a:0, d:0, p:null}};
  const share = (id, a0, a1) => { let a = a0; const tot = lv(id); kids(id).forEach(x => { if (node[x]) return; const span = (a1 - a0) * lv(x) / tot;
    node[x] = {a:a + span / 2, d:node[id].d + 1, p:id}; share(x, a, a + span); a += span; }); };
  share(root, -Math.PI / 2, Math.PI * 1.5);
  const ids = Object.keys(node), maxD = Math.max(0, ...ids.map(i => node[i].d));
  const R = [0]; for (let d = 1; d <= maxD; d++) R[d] = R[d - 1] + 150;
  const xy = id => { const n = node[id]; return [Math.cos(n.a) * R[n.d] * .85, Math.sin(n.a) * R[n.d] * 1.15]; };
  for (let it = 0; it < 90; it++) {
    let bump = 0; const P = ids.map(xy);
    for (let i = 0; i < ids.length && !bump; i++) for (let j = i + 1; j < ids.length; j++)
      if (Math.abs(P[i][0] - P[j][0]) < JW + 16 && Math.abs(P[i][1] - P[j][1]) < JH + 16) { bump = Math.max(node[ids[i]].d, node[ids[j]].d) || 1; break; }
    if (!bump) break; for (let d = bump; d <= maxD; d++) R[d] += 30;
  }
  const raw = {}; ids.forEach(id => raw[id] = xy(id));
  const pad = 30, X = ids.map(i => raw[i][0]), Y = ids.map(i => raw[i][1]);
  const ox = pad + JW / 2 - Math.min(...X), oy = pad + JH / 2 - Math.min(...Y);
  const W = Math.max(...X) + ox + JW / 2 + pad, Hh = Math.max(...Y) + oy + JH / 2 + pad;
  const pos = {}; ids.forEach(id => pos[id] = {x:raw[id][0] + ox - JW / 2, y:raw[id][1] + oy - JH / 2, cx:raw[id][0] + ox, cy:raw[id][1] + oy});
  return {ids, node, pos, R, ox, oy, W, Hh};
}
/* le point où une tentacule qui arrive de (fx, fy) touche le bord de la carte */
function oxEdge(q, fx, fy){ const dx = q.cx - fx, dy = q.cy - fy, L = Math.hypot(dx, dy) || 1, ux = dx / L, uy = dy / L;
  const s = Math.min((JW / 2 + 3) / (Math.abs(ux) || 1e-6), (JH / 2 + 3) / (Math.abs(uy) || 1e-6)); return [q.cx - ux * s, q.cy - uy * s]; }
/* une tentacule de l'arbre : elle part dans la direction de sa branche, s'enroule un peu, finit au bord de la carte */
function oxTent(L, id){
  const n = L.node[id], pp = L.pos[n.p], q = L.pos[id], pa = L.node[n.p].d ? L.node[n.p].a : n.a, rm = (L.R[L.node[n.p].d] + L.R[n.d]) / 2;
  const c1 = [Math.cos(pa) * rm * .85 + L.ox, Math.sin(pa) * rm * 1.15 + L.oy], c2 = [Math.cos(n.a + .18) * rm * .85 + L.ox, Math.sin(n.a + .18) * rm * 1.15 + L.oy];
  const [ex, ey] = oxEdge(q, c2[0], c2[1]);
  return `M${pp.cx},${pp.cy} C${c1[0]},${c1[1]} ${c2[0]},${c2[1]} ${ex},${ey}`;
}
/* 2.106 : une tentacule qui rejoint une case déjà dessinée ailleurs (plusieurs chemins mènent au même résultat) */
function oxConv(L, a, b){
  const p = L.pos[a], q = L.pos[b]; if (!p || !q) return "";
  const mx = (p.cx + q.cx) / 2, my = (p.cy + q.cy) / 2, cx = L.ox, cy = L.oy, dx = mx - cx, dy = my - cy, d = Math.hypot(dx, dy) || 1, k = 60;
  const c = [mx + dx / d * k, my + dy / d * k], [ex, ey] = oxEdge(q, c[0], c[1]);
  return `M${p.cx},${p.cy} Q${c[0]},${c[1]} ${ex},${ey}`;
}
const oxDefs = () => `<defs>${["moi", "lui", "pos"].map(w => `<marker id="jt-a-${w}" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="3.2" markerHeight="3.2" markerUnits="strokeWidth"><circle cx="5" cy="5" r="4.2" class="jt-ah ${w}"/></marker>`).join("")}</defs>`;
function jAllView(){
  const T = jTree(), kids = {}, F = state.jxFold ||= new Set();
  Object.entries(T.home).forEach(([b, eid]) => { if (!eid) return; const e = jE(eid); (kids[e.a] ||= []).push(e); });
  Object.values(kids).forEach(L => L.sort((a, b) => (a.w === "lui") - (b.w === "lui")));
  const under = id => (kids[id] || []).reduce((n, e) => n + 1 + under(e.b), 0);
  const deps = jDeps().map(s => s.id).filter(id => jS(id));
  /* l'arbre visible : enfants (repliés exclus), départs annexes accrochés au centre */
  const ch = id => F.has(id) ? [] : [...(kids[id] || []).map(e => e.b), ...(id === JROOT ? deps : [])].filter(x => jS(x));
  const L = oxLayout(JROOT, ch), ids = L.ids, pos = L.pos, W = L.W, Hh = L.Hh;
  const lines = ids.filter(id => L.node[id].p).map(id => {
    const n = L.node[id], e = T.home[id] ? jE(T.home[id]) : null, w = e && e.a === n.p ? e.w : "dep", sw = Math.max(2.2, 7 - n.d * 1.6);
    return `<path d="${oxTent(L, id)}" class="jt-l ${w}" style="stroke-width:${sw}"${w !== "dep" ? ` marker-end="url(#jt-a-${w})"` : ""}/>`;
  }).join("") +
    /* 2.106 : les autres chemins vers une situation déjà dessinée (deux options qui mènent au même endroit) */
    jeu().e.filter(e => pos[e.a] && pos[e.b] && T.home[e.b] !== e.id).map(e => `<path d="${oxConv(L, e.a, e.b)}" class="jt-l conv ${e.w}"/>`).join("");
  const at = jeu().at;
  const cards = ids.map((id, n) => { const s = jS(id), ein = T.home[id] ? jE(T.home[id]) : null, imp = jImp(s), end = jEnd(s), tag = jTag(s);
    const k = ein?.w === "moi" ? JLC[jLvl(ein)] : ein?.w === "lui" ? "var(--warn)" : "var(--ink)";
    const pill = id === JROOT ? `<i class="jt-p r">Départ</i>` : s.dep ? `<i class="jt-p r">Autre départ</i>` : s.x ? `<i class="jt-p ${ein?.w}">${ein?.w === "lui" ? "S'il" : "Je"}</i>` : `<i class="jt-p s">${esc(tag || "situation")}</i>`;
    const via = ein && !s.x ? `<small>${ein.w === "lui" ? "s'il" : "je"} ${esc(ein.n)}</small>` : "";
    const nm = s.x ? (ein?.w === "lui" ? s.n : jLow(s.n)) : s.n, nk = (kids[id] || []).length, hid = F.has(id) ? under(id) : 0, nin = jIn(id).length;
    return `<div class="jt-w${id === at ? " at" : ""}" data-id="${id}" style="left:${pos[id].x}px;top:${pos[id].y}px;width:${JW}px;height:${JH}px;--i:${Math.min(L.node[id].d * 4 + n % 4, 30)}">
      <button class="jo-r jt-c${s.x ? " x" : " sit"}${ein?.w ? " " + ein.w : ""}${id === JROOT || s.dep ? " root" : ""}${imp ? " q" : ""}${end ? " end" : ""}" style="--k:${k}" data-act="jx-go" data-k="${id}">${pill}${via}<b>${esc(jCap(nm))}</b>${nin > 1 ? `<i class="jt-n">${nin} chemins y mènent</i>` : ""}${imp ? `<i class="jt-q">? ta réponse</i>` : end ? `<i class="jt-e">fin</i>` : ""}</button>
      ${end ? "" : `<button class="jt-plus" data-act="jx-tadd" data-k="${id}" aria-label="Ajouter depuis ici">${I.add}</button>`}
      ${nk ? `<button class="jt-f" data-act="jx-fold" data-k="${id}" aria-label="${hid ? "Déplier" : "Replier"}">${hid ? `+${hid} ▸` : "▾"}</button>` : ""}</div>`; }).join("");
  const full = !!state.jxFull;
  return `<div class="jt-tb">${full ? `<b class="jt-ti">${esc(jGames()[P().jeuId].n)}</b>` : ""}<button class="btn sm sec" data-act="jx-zoom" data-v="0">Recentrer</button><button class="btn sm sec" data-act="jx-full">${full ? "Fermer" : "Plein écran"}</button></div>
    <div class="jt ox-big${full ? " full" : ""}" id="jt"><div class="jt-in" style="width:${W}px;height:${Hh}px;zoom:${state.jxZoom || JZ0}"><svg width="${W}" height="${Hh}" aria-hidden="true">${oxDefs()}${lines}</svg>${cards}</div></div>
    <p class="small jt-hint">Ton départ au centre, une tentacule par suite ; les fines rejoignent une situation où mène aussi un autre chemin. Glisse pour te déplacer, pince pour zoomer, touche une case pour y aller.</p>`;
}
/* Recentrer l'arbre sur la situation où tu en es ; pincer pour zoomer (ou Ctrl + molette) */
function jTreeFocus(fid){
  const box = $("#jt"), c = box && ((fid && box.querySelector(`.jt-w[data-id="${fid}"]`)) || box.querySelector(".jt-w.at") || box.querySelector(".jt-w")); if (!box || !c) return;
  const inn = box.firstElementChild, z0 = () => state.jxZoom || JZ0;
  /* iOS : après un passage en plein écran, la taille du cadre n'est pas encore connue au premier passage.
     On recentre donc aussi juste après, sinon l'écran reste sur une zone vide (tout blanc). */
  const center = () => { if (!box.isConnected) return;
    box.scrollLeft = Math.max(0, (c.offsetLeft + JW / 2) * z0() - box.clientWidth / 2); box.scrollTop = Math.max(0, (c.offsetTop + JH / 2) * z0() - box.clientHeight / 2); };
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
      <section class="sec"><h2>Ton jeu</h2>${(() => {
        /* 2.104 : un jeu déjà commencé s'ouvre directement, avec où il en est */
        const G = Object.entries(typeof jGames === "function" ? jGames() : {}).filter(([, g]) => (g.e || []).length);
        if (!G.length) return `<p class="small">Ton propre jeu : depuis le check, tes options, ses réactions et tes réponses.</p><button class="btn block" data-act="jx-edit">${I.tjeu}Créer mon jeu</button>`;
        return `<div class="list">${G.map(([id, g]) => { const o = g.e.filter(e => e.w === "moi").length, q = id === P().jeuId ? jeu().s.filter(jImp).length : 0;
          return `<button class="li" data-act="jx-open" data-k="${esc(id)}"><span class="ic" style="--k:var(--tapis)">${I.tjeu}</span><span><b>${esc(g.n || "Mon jeu")}</b><span>${pl(o, "option")}${q ? ` · <em class="jx-q">${q} sans réponse</em>` : ""}</span></span><span class="chev">${I.chev}</span></button>`; }).join("")}</div>`;
      })()}</section>`;
    return;
  }
  if (state.jxView === "all") requestAnimationFrame(jTreeFocus);
  else { requestAnimationFrame(jOx); setTimeout(jOx, 200); }
  if (typeof vSync === "function") vSync();
  const j = jeu(), v = state.jxView === "all" ? "all" : "sit", mineN = j.e.filter(e => e.w === "moi").length, imps = j.s.filter(jImp);
  const nS = j.s.filter(s => !s.x).length, gname = jGames()[P().jeuId].n;
  view().innerHTML = `<button class="back" data-act="jx-home">${I.back}Mon jeu</button>` + H(esc(gname), j.e.length ? `${pl(nS, "situation")} · ${pl(mineN, "option")} · ${imps.length} sans réponse` : "Ton combat depuis le check : tes options, ses réactions, tes réponses.") + `
    ${jGameBar()}
    <div class="jv-sw">${seg("jx-view", v, [["sit", "Une situation"], ["all", "Vue d'ensemble"]])}</div>
    ${v === "sit" ? jSitView() : jAllView()}
    ${v === "sit" && imps.length ? `<section class="sec"><h2>Sans réponse</h2><p class="small">Ce qu'il peut faire, et ta réponse n'est pas encore là. Touche pour l'ajouter.</p><div class="list jx-imps">${imps.slice(0, 8).map(s => { const lui = jIn(s.id)[0]?.w === "lui", n = String(s.x ? s.n : jLbl(s));
      return `<button class="li" data-act="jx-go" data-k="${s.id}"><span class="jx-imp-t"><i class="jt-p ${lui ? "lui" : "moi"}">${s.x ? (lui ? "S'il" : "Je") : "Situation"}</i>${esc(n)}${n.length >= 58 ? "…" : ""}</span><span class="jx-imp-q">Ta réponse ?</span></button>`; }).join("")}</div></section>` : ""}`;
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
  if (a === "jx-open") { if (jGames()[k]) P().jeuId = k; persist(); a = "jx-edit"; }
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
  else if (a === "jx-zoom") { const z = state.jxZoom || JZ0; state.jxZoom = +v ? Math.min(1.6, Math.max(.4, Math.round((z + .2 * +v) * 10) / 10)) : null; render(); }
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
/* Lien vers une étape, position retenue d'une visite à l'autre. */
function crfShareUrl(v, idx){
  return location.origin + location.pathname + "#plan=" + encodeURIComponent(v.id) + ":" + Math.max(0, Math.round(+idx || 0));
}
function crfHash(){ const m = /^#plan=([^:]+)(?::(\d+))?$/.exec(location.hash || ""); if (!m) return null; let id = m[1]; try { id = decodeURIComponent(id); } catch {} return {id, step:+m[2] || 0}; }
function crfPosRead(id){ try { const o = JSON.parse(localStorage.getItem("kuzushi.crfs") || "{}"); return o[id] || null; } catch { return null; } }
function crfPosSave(id, o){ try { const all = JSON.parse(localStorage.getItem("kuzushi.crfs") || "{}"); all[id] = {...(all[id] || {}), ...o}; const ks = Object.keys(all); if (ks.length > 40) ks.slice(0, ks.length - 40).forEach(k => delete all[k]); localStorage.setItem("kuzushi.crfs", JSON.stringify(all)); } catch {} }
function crfOpen(id, o = {}){
  const cv = vidOf(id); if (!cv?.ch?.length) return false;
  const fl = crfFlow(cv), steps = crfFlowList(fl), saved = crfPosRead(id);
  const step = o.step != null && steps[+o.step] ? steps[+o.step].g.base : null;
  const stage = o.stage != null ? o.stage : step;
  state.tab = "jeu"; state.sub = null; state.jxEdit = false; state.crfAdv = false;
  state.crf = id; state.cxFitFor = null; state.jxFull = false; state.crfZoom = 1; state.crfZoomPos = null; state.crfPdfMode = "full"; state.crfPdfFull = false; state.crfHist = []; state.crfFrom = false;
  state.crfHide = false; state.cxFold = new Set(); state.cxShow = new Set(); state.cxFit = false; state.cxFocusBase = stage;
  state.cxAt = stage != null ? {t:"p", v:stage} : null; state.cxPath = [];
  /* 2.119 : un plan s'ouvre toujours au départ du cours (avant : à la dernière étape vue, ce qui paraissait au hasard) */
  state.crfStage = stage != null ? stage : undefined;
  state.crfScroll = saved?.scroll || 0; state.crfScrollY = saved?.scrollY || 0;
  render(); $("#scroller")?.scrollTo({top:0});
  return true;
}
/* Le retour du plan recule d'un cran (plein écran) avant de refermer le plan. */
function crfSnap(){ return {stage:state.crfStage, full:!!state.jxFull, zoom:+state.crfZoom || 1, zoomPos:state.crfZoomPos ? {...state.crfZoomPos} : null, scroll:state.crfScroll || 0, scrollY:state.crfScrollY || 0}; }
function crfPush(){ state.crfHist ||= []; state.crfHist.push(crfSnap()); if (state.crfHist.length > 30) state.crfHist.shift(); }
function crfPop(){ const h = state.crfHist || []; if (!h.length) return false; const s = h.pop(); Object.assign(state, {crfStage:s.stage, jxFull:s.full, crfZoom:s.zoom, crfZoomPos:s.zoomPos, crfScroll:s.scroll, crfScrollY:s.scrollY}); render(); return true; }
function crfClose(save = true){ const cvid = state.crf; if (cvid && save) crfPosSave(cvid, {stage:state.crfStage || undefined, scroll:state.crfScroll || 0, scrollY:state.crfScrollY || 0}); state.crf = null; state.crfAdv = false; state.jxFull = false; state.crfStage = null; state.crfScroll = 0; state.crfScrollY = 0; state.crfZoom = 1; state.crfZoomPos = null; state.crfPdfFull = false; state.crfHist = []; state.crfFrom = false; state.crfHide = false; state.cxFold = new Set(); state.cxShow = new Set(); state.cxFocus = null; state.cxFocusBase = null; render(); }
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
function crfCenterOn(box, el, z, y){ if (!box || !el) return; z = z || 1;
  box.scrollLeft = Math.max(0, (el.offsetLeft + el.offsetWidth / 2) * z - box.clientWidth / 2);
  if (y) box.scrollTop = Math.max(0, (el.offsetTop + el.offsetHeight / 2) * z - box.clientHeight / 2); }
function crfPinch(box){
  let p0 = null; const dist = t => Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY) || 1;
  box.addEventListener("touchstart", e => { if (e.touches.length === 2) { const z = +state.crfZoom || 1; p0 = {d:dist(e.touches), z, cx:(box.scrollLeft + box.clientWidth / 2) / z, cy:(box.scrollTop + box.clientHeight / 2) / z}; } }, {passive:true});
  box.addEventListener("touchmove", e => { if (e.touches.length === 2 && p0) { e.preventDefault(); const z = Math.max(.35, Math.min(2.2, p0.z * dist(e.touches) / p0.d));
    const inn = box.querySelector(".cf-map-in"), fit = box.querySelector(".cf-map-fit"); if (inn && fit) { inn.style.transform = `scale(${z})`; fit.style.width = Math.ceil(inn.offsetWidth * z) + "px"; fit.style.height = Math.ceil(inn.offsetHeight * z) + "px"; box.dataset.pz = z; box.scrollLeft = Math.max(0, p0.cx * z - box.clientWidth / 2); box.scrollTop = Math.max(0, p0.cy * z - box.clientHeight / 2); } } }, {passive:false});
  const end = e => { if (p0 && e.touches.length < 2) { const z = +(box.dataset.pz || p0.z), pos = {x:p0.cx, y:p0.cy}; delete box.dataset.pz; p0 = null;
    if (Math.abs(z - (+state.crfZoom || 1)) > .01) { state.crfZoom = z; state.crfZoomPos = pos; render(); } } };
  box.addEventListener("touchend", end, {passive:true}); box.addEventListener("touchcancel", end, {passive:true});
  box.addEventListener("wheel", e => { if (!e.ctrlKey) return; e.preventDefault(); const cur = +state.crfZoom || 1, z = Math.max(.35, Math.min(2.2, cur * (e.deltaY < 0 ? 1.12 : 1 / 1.12)));
    if (Math.abs(z - cur) < .001) return; state.crfZoom = z; state.crfZoomPos = {x:(box.scrollLeft + box.clientWidth / 2) / cur, y:(box.scrollTop + box.clientHeight / 2) / cur}; render(); }, {passive:false});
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
const CX_W = {pos:184, opt:168, rx:156, ans:156, go:148, ref:148, base:156, nx:156, start:150};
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
function crfCxNode(v, nd, ch){
  const hide = !!state.crfHide && (nd.t === "opt" || nd.t === "ans") && !(state.cxShow ||= new Set()).has(nd.id);
  const fold = (state.cxFold ||= new Set()).has(nd.id), nk = nd.kids.length;
  const st = nd.t === "opt" ? VST[vkStatus(fkey(v, nd.is[0]))] : null;
  const tag = {pos:nd.alt ? "Autre départ" : "Position", opt:"Tu fais", rx:"S'il…", ans:"Tu réponds", go:nd.pre || "Voir l'option", ref:"Va à la position", base:"La base", nx:nd.pre || "Ensuite", start:""}[nd.t];
  const label = nd.t === "ref" ? `${ch.num.get(nd.base) || ""}. ${nd.base}` : nd.label;
  return `<div class="cx-n cx-${nd.t}${nd.alt ? " alt" : ""}${hide ? " hid" : ""}" id="cx-${nd.id}" data-id="${nd.id}" style="width:${CX_W[nd.t]}px"${nd.t === "pos" || nd.t === "ref" ? ` data-k="${esc(nd.base)}"` : ""}>
    ${nd.cond ? `<span class="cx-cond">${esc(nd.cond)}</span>` : ""}
    <button class="cx-b${nd.t === "pos" || nd.t === "ref" ? ` cf-c${((ch.num.get(nd.base) || 1) - 1) % 8}` : ""}" data-act="crf-cx" data-k="${nd.id}">
      ${nd.t === "pos" ? `<span class="cx-num">${nd.num}</span>` : ""}<span class="cx-tx">${tag ? `<small>${esc(tag)}</small>` : ""}<b>${hide ? "?" : esc(label)}</b>${nd.sub ? `<em>${esc(nd.sub)}</em>` : ""}</span>${st && vkStatus(fkey(v, nd.is[0])) !== "apprendre" ? `<i class="cx-st" title="${esc(st[0])}" style="background:${st[1]}" title="${esc(st[0])}"></i>` : ""}
    </button>${nk && nd.t === "pos" ? `<button class="cx-f" data-act="crf-cxf" data-k="${nd.id}" aria-expanded="${!fold}" aria-label="${fold ? "Déplier" : "Replier"} la suite">${fold ? `+${nk}` : "−"}</button>` : ""}
  </div>`;
}
function crfChartHtml(v, ch, full){
  const z = Math.max(.35, Math.min(2.2, +state.crfZoom || 1)), F = state.cxFold ||= new Set(), out = [];
  const walk = nd => { out.push(nd); if (!F.has(nd.id)) nd.kids.forEach(walk); };
  ch.roots.forEach(walk);
  const zoom = `<span class="cx-zoom"><button class="btn sm sec" data-act="crf-zoom" data-v="out" aria-label="Dézoomer">−</button><button class="btn sm sec" data-act="crf-zoom" data-v="fit" aria-label="Voir tout le plan">${Math.round(z * 100)} %</button><button class="btn sm sec" data-act="crf-zoom" data-v="in" aria-label="Zoomer">+</button></span>`;
  const bar = full ? `<div class="cf-fsbar"><button class="btn sm sec" data-act="crf-full">${I.back}Quitter</button><b class="cf-fs-t">${esc(v.n || "Plan du cours")}</b>${zoom}</div>`
    : `<div class="cx-bar"><button class="chip" data-act="crf-hide" aria-pressed="${!!state.crfHide}">${state.crfHide ? "Tout montrer" : "Réviser"}</button><button class="chip" data-act="crf-full">Plein écran</button>${zoom}</div>`;
  return `${bar}<div class="cf-map cx-map${full ? " full" : ""}" id="jt"><div class="cf-map-fit"><div class="cf-map-in cx-in">
      <svg class="cx-svg" width="10" height="10" aria-hidden="true"></svg>
      <div class="cx-start">Début du combat</div>
      ${out.map(nd => crfCxNode(v, nd, ch)).join("")}
    </div></div></div>
    ${full ? "" : `<p class="cf-hint">Touche une option pour ouvrir sa fiche. « − » replie une branche. Glisse pour te déplacer, pince pour zoomer.</p>`}`;
}
/* Placement : un arbre vertical, fait pour un téléphone. Chaque case descend sous la précédente, décalée d'un cran par niveau ;
   un rail part de chaque case et une flèche à elle va vers chacune de ses suites. Une flèche n'appartient qu'à une case,
   et les rails de deux niveaux ne se croisent jamais (un cran de décalage). */
const CX_MAX = {pos:340, opt:320, rx:300, ans:300, go:280, ref:280, base:300, nx:300};
function crfChartLayout(box, ch){
  const inner = box?.querySelector(".cx-in"); if (!inner || !box.isConnected) return;
  const F = state.cxFold || new Set(), el = new Map([...inner.querySelectorAll(".cx-n")].map(e => [e.dataset.id, e]));
  const IND = 22, GAP = 12, PAD = 12, TOP = 52, avail = Math.max(300, (box.clientWidth || 360) - PAD * 2);
  const kids = nd => F.has(nd.id) ? [] : nd.kids.filter(k => el.has(k.id));
  const pos = new Map(); let d = "", y = TOP, Wd = 0;
  const cls = k => `cx-e${k.t === "rx" ? " rx" : k.t === "ref" || k.t === "go" ? " ref" : ""}`, mark = k => `url(#cx-ah${k.t === "rx" ? "r" : ""})`;
  const walk = (nd, depth) => {
    const e = el.get(nd.id), x = PAD + depth * IND, w = Math.max(150, Math.min(CX_MAX[nd.t] || 300, avail - depth * IND));
    e.style.width = w + "px"; const c = e.querySelector(".cx-cond"); if (c) y += c.offsetHeight + 3;
    e.style.left = x + "px"; e.style.top = y + "px"; const h = e.offsetHeight, p = {x, y, w, h, my:y + Math.min(h / 2, 24)}; pos.set(nd.id, p);
    Wd = Math.max(Wd, x + w + PAD); y += h + GAP;
    const ks = kids(nd); if (!ks.length) return;
    y += 4; const rail = x + 12, sub = [];
    ks.forEach(k => { walk(k, depth + 1); sub.push([k, pos.get(k.id)]); });
    const last = sub[sub.length - 1][1];
    d += `<path d="M${rail},${p.y + h} V${last.my}" class="cx-e rail"/>`;
    sub.forEach(([k, q]) => { d += `<path d="M${rail},${q.my} H${q.x - 2}" class="${cls(k)}" marker-end="${mark(k)}"/>`; });
    y += 6;
  };
  ch.roots.forEach((r, k) => { if (!el.has(r.id)) return; if (k) y += 26; walk(r, 0); });
  const Hd = y + 30; Wd = Math.max(Wd, 300);
  const r0 = ch.roots[0] && pos.get(ch.roots[0].id), st = inner.querySelector(".cx-start");
  if (st && r0) { st.style.left = PAD + "px"; st.style.top = "10px"; d = `<path d="M${PAD + 22},${10 + st.offsetHeight} V${TOP - 2}" class="cx-e" marker-end="url(#cx-ah)"/>` + d; }
  inner.style.width = Wd + "px"; inner.style.height = Hd + "px";
  const svg = inner.querySelector(".cx-svg");
  svg.setAttribute("width", Wd); svg.setAttribute("height", Hd); svg.setAttribute("viewBox", `0 0 ${Wd} ${Hd}`);
  svg.innerHTML = `<defs><marker id="cx-ah" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" class="cx-ah"/></marker><marker id="cx-ahr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" class="cx-ah rx"/></marker></defs>` + d;
  return {W:Wd, H:Hd, pos};
}
/* Ce que fait une case touchée */
function crfCxTap(v, id){
  const ch = state.cxChart?.v === v.id ? state.cxChart.ch : crfChart(v), nd = ch.nodes.find(x => x.id === id); if (!nd) return;
  if (state.crfHide && (nd.t === "opt" || nd.t === "ans") && !(state.cxShow ||= new Set()).has(id)) { state.cxShow.add(id); render(); return; }
  if (nd.t === "opt") return crfAct("crf-go", null, String(nd.is[0]));
  if (nd.t === "ref" || nd.t === "go") {
    const tg = nd.t === "ref" ? ch.placed.get(nd.base) : ch.optOf.get(nd.fi);
    if (!tg) return nd.fi != null ? crfAct("crf-go", null, String(nd.fi)) : null;
    /* la cible est peut-être dans une branche repliée : on la déplie */
    const par = new Map(); ch.nodes.forEach(p => p.kids.forEach(k => par.set(k.id, p)));
    for (let p = par.get(tg.id); p; p = par.get(p.id)) state.cxFold?.delete(p.id);
    state.cxFocus = tg.id; render(); return;
  }
  if (nd.i != null) return crfAct("crf-go", null, String(nd.i));
  if (nd.t === "pos") { (state.cxFold ||= new Set()); state.cxFold.has(nd.id) ? state.cxFold.delete(nd.id) : state.cxFold.add(nd.id); render(); }
}
/* ============================== 2.106 : LE PLAN D'UN COURS EN PIEUVRE ==============================
   Comme ton jeu : « Une étape » (la pieuvre qui avance), « Vue d'ensemble » (la grande pieuvre) et « Liste » (le flowchart 2.102).
   Une position au centre : ses options au-dessus, et en dessous les positions où elles mènent, avec toutes les options
   qui y mènent (« par : cheville-nuque, cheville-poignet… ») : plusieurs chemins, un seul résultat.
   Une option au centre : où elle mène au-dessus (et quelles autres options y mènent aussi), ses réactions en dessous. */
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
const cxList = (L, n = 3) => L.length > n ? L.slice(0, n).join(", ") + ` et ${L.length - n} autre${L.length - n > 1 ? "s" : ""}` : L.join(", ");
function cxHere(v, D){
  let at = state.cxAt; const fl = D.fl;
  if (!at || (at.t === "p" && !fl.stageMap.has(at.v)) || (at.t === "o" && (!v.ch[at.v] || crfIsNote(v.ch[at.v])))) at = state.cxAt = {t:"p", v:state.crfStage && fl.stageMap.has(state.crfStage) ? state.crfStage : fl.root};
  return at;
}
function cxGo(t, val){
  const key = t + ":" + val, P0 = state.cxPath ||= [], k = P0.indexOf(key);
  if (k >= 0) { P0.length = k + 1; state.jxDir = "back"; } else { P0.push(key); state.jxDir = "fwd"; }
  state.cxAt = {t, v:t === "o" ? +val : val}; if (t === "p") state.crfStage = val; render(); $("#scroller")?.scrollTo({top:0});
}
function cxSitView(v, ch){
  const D = cxData(v, ch), at = cxHere(v, D), fl = D.fl, marks = st => { const k = vkStatus(fkey(v, st)); return k !== "apprendre" ? `<i class="cx-st" title="${esc(VST[k][0])}" style="background:${VST[k][1]}"></i>` : ""; };
  const hide = !!state.crfHide, H0 = i => hide && !(state.cxShow ||= new Set()).has("o" + i);
  const rows = L => { const R = []; for (let i = 0; i < L.length; i += 2) R.push(L.slice(i, i + 2)); return R; };
  const put = R => R.map(r => r.length === 1 ? r[0].replace('class="ox-a ', 'class="ox-a solo ') : r.join("")).join("");
  const optCard = i => { const ds = D.dests(i);
    return `<div class="ox-a moi"><button class="ox-k" style="--k:var(--tapis)" data-act="cx-at" data-k="o" data-v="${i}">${D.cond(i) ? `<small>${esc(D.cond(i))}</small>` : ""}<b>${H0(i) ? "?" : esc(D.lab(i))}</b>${ds.length ? `<span class="ox-to">→ ${esc(ds.join(" · "))}</span>` : crfFin(v.ch[i]) && !H0(i) ? `<span class="ox-to fin">✓ ${esc(crfFin(v.ch[i]))}</span>` : ""}${marks(i)}</button></div>`; };
  const posCard = (b, via, also) => `<div class="ox-a pos"><button class="ox-k" style="--k:var(--c)" data-act="cx-at" data-k="p" data-v="${esc(b)}"><i class="jt-p s">Étape ${D.num(b)}</i><b>${esc(b)}</b>${via ? `<small>${esc(via)}</small>` : ""}${also ? `<span class="ox-to">${esc(also)}</span>` : ""}</button></div>`;
  const P0 = state.cxPath ||= []; if (!P0.length || P0[P0.length - 1] !== at.t + ":" + at.v) { const k = P0.indexOf(at.t + ":" + at.v); if (k >= 0) P0.length = k + 1; else P0.push(at.t + ":" + at.v); }
  const crumb = P0.length > 1 ? `<div class="jv-cr">${P0.slice(-5, -1).map(key => { const [t, ...r] = key.split(":"), val = r.join(":");
    return `<button class="chip" data-act="cx-at" data-k="${t}" data-v="${esc(val)}">${esc(t === "o" ? D.lab(+val) : val)}</button>`; }).join("")}</div>` : "";
  let up = [], dn = [], lu = "", ld = "", center = "";
  if (at.t === "p") {
    const b = at.v, g = fl.stageMap.get(b), outs = D.outs(b), inc = D.ins(b), step = fl.steps.find(x => x.g.base === b);
    up = rows(D.opts(b).map(optCard)).reverse(); lu = "Tes options";
    dn = rows([...outs].map(([d, L]) => posCard(d, L.length ? "par : " + cxList(L.map(D.lab), 5) : "la suite du cours"))); ld = "Ça mène à";
    center = `<div class="ox-c${step?.alt || b === fl.root ? " root" : ""}"><div class="jv-h"><span class="jv-tag">${step?.alt ? "Autre départ" : b === fl.root ? "Départ" : "Étape " + D.num(b)}</span></div><h2>${esc(b)}</h2>
      ${inc.length ? `<p class="jv-s ox-in">Tu y arrives par : ${esc(cxList(inc.map(D.lab), 4))}</p>` : ""}
      ${!D.opts(b).length ? `<p class="jv-s">Le cours s'arrête ici : il ne montre pas de suite depuis cette position.</p>` : ""}
      ${(g.notes || []).length ? `<div class="ox-notes">${g.notes.map(i => `<button class="chip" data-act="crf-go" data-v="${i}">${esc(crfTitle(v.ch[i].n))}</button>`).join("")}</div>` : ""}</div>`;
  } else {
    const i = at.v, ds = D.dests(i), rx = D.rxs(i), nx = D.nexts(i);
    up = rows([...ds.map(d => { const oth = D.ins(d).filter(j => j !== i).map(D.lab); return posCard(d, "", oth.length ? "aussi par : " + cxList(oth) : ""); }),
      ...nx.map(n => n.j >= 0 ? `<div class="ox-a moi"><button class="ox-k" style="--k:var(--tapis)" data-act="cx-at" data-k="o" data-v="${n.j}"><small>Ensuite</small><b>${esc(D.lab(n.j))}</b></button></div>`
        : `<div class="ox-a dep"><div class="ox-k ox-txt"><small>Ensuite</small><b>${esc(jCap(n.tx))}</b></div></div>`)]).reverse(); lu = "Ça mène à";
    dn = rows(rx.map(z => z.note ? `<div class="ox-a dep"><div class="ox-k ox-txt"><small>À savoir</small><b>${esc(jCap(z.note))}</b></div></div>`
      : `<div class="ox-a lui"><button class="ox-k" style="--k:var(--warn)" data-act="${z.j >= 0 ? "cx-at" : "crf-go"}" data-k="o" data-v="${z.j >= 0 ? z.j : i}"><small>S'il…</small><b>${esc(jCap(z.lui))}</b>${z.j >= 0 ? `<span class="ox-to">→ ${esc(D.lab(z.j))}</span>` : z.moi ? `<span class="ox-to">→ ${hide ? "?" : esc(jCap(z.moi))}</span>` : ""}</button></div>`)); ld = "Ses réactions";
    center = `<div class="ox-c"><div class="jv-h"><span class="jv-tag">Tu fais · depuis ${esc(fl.B[i])}</span></div>${D.cond(i) ? `<p class="jv-s">${esc(D.cond(i))}</p>` : ""}<h2>${H0(i) ? "?" : esc(D.lab(i))}</h2>
      <div class="ox-cb">${H0(i) ? `<button class="btn sm" data-act="cx-show" data-v="${i}">Montrer</button>` : ""}<button class="btn sm sec" data-act="crf-go" data-v="${i}">${I.play || ""}Ouvrir la fiche</button><button class="btn sm sec" data-act="cx-at" data-k="p" data-v="${esc(fl.B[i])}">${esc(fl.B[i])}</button></div></div>`;
  }
  const dir = state.jxDir; state.jxDir = null;
  /* les autres départs du cours, à part (rien ne les atteint dans le cours) */
  const alts = at.t === "p" && at.v === fl.root ? fl.steps.filter(x => x.alt) : [];
  /* 2.119 : toutes les étapes du plan, dans l'ordre, pour aller où l'on veut */
  const curB = at.t === "p" ? at.v : fl.B[at.v];
  const stOrd = b0 => { const st = fl.steps.find(x => x.g.base === b0); return b0 === fl.root ? -1 : st?.alt ? 1e4 : +D.num(b0) || 1e3; };
  const picker = `<div class="cx-steps" role="group" aria-label="Les étapes du plan">${fl.steps.map(x => x.g.base).sort((a, b) => stOrd(a) - stOrd(b)).map(b0 => { const st = fl.steps.find(x => x.g.base === b0), n = st?.alt ? "Autre départ" : b0 === fl.root ? "Départ" : D.num(b0) || "Arrivée";
    return `<button class="chip" data-act="cx-at" data-k="p" data-v="${esc(b0)}" aria-pressed="${b0 === curB}"><i>${esc(String(n))}</i> ${esc(b0)}</button>`; }).join("")}</div>`;
  return `${picker}<div class="jv${dir === "fwd" ? " in-r" : dir === "back" ? " in-l" : ""}">${crumb}
    <div class="ox" id="ox"><svg class="ox-s" aria-hidden="true"></svg>
      ${up.length ? `<p class="ox-l moi">${lu}</p><div class="ox-g2 ox-up">${put(up)}</div>` : ""}
      ${center}
      ${dn.length ? `<p class="ox-l lui dn">${ld}</p><div class="ox-g2 ox-dn">${put(dn)}</div>` : ""}
    </div>
    ${alts.length ? `<div class="jv-l"><span class="jv-ic" style="--k:var(--ink3)">${I.chev}</span>Autres départs du cours</div><div class="chips">${alts.map(x => `<button class="chip" data-act="cx-at" data-k="p" data-v="${esc(x.g.base)}">${esc(x.g.base)}</button>`).join("")}</div>` : ""}</div>`;
}
/* La grande pieuvre d'un cours (2.119) : tout le plan d'un coup. Le départ au centre ; chaque position porte ses options,
   et chaque option porte la position où elle mène (ou sa fin, « ✓ soumission »). Une position déjà dessinée est rejointe
   par une tentacule fine : plusieurs chemins, un même résultat. Les réactions sont dans « Une étape ». */
function cxBigView(v, ch){
  const D = cxData(v, ch), fl = D.fl, at = cxHere(v, D), F = state.cxFold ||= new Set();
  const PK = b => "p:" + b, OK = i => "o:" + i, alts = fl.steps.filter(x => x.alt).map(x => x.g.base);
  const curK = at.t === "p" ? PK(at.v) : OK(at.v);
  const kidsAll = {}, placed = new Set([PK(fl.root)]), q = [fl.root], conv = [];
  const reach = (from, d) => { const k = PK(d); if (placed.has(k)) { conv.push([from, k]); return; } placed.add(k); (kidsAll[from] ||= []).push(k); q.push(d); };
  const visit = () => { while (q.length) { const b = q.shift(), pk = PK(b); kidsAll[pk] ||= [];
    D.opts(b).forEach(i => { const ok = OK(i); if (placed.has(ok)) return; placed.add(ok); kidsAll[pk].push(ok); kidsAll[ok] = []; D.dests(i).forEach(d => reach(ok, d)); });
    for (const [d, L] of D.outs(b)) if (!L.length) reach(pk, d); } };
  visit(); alts.forEach(a => { if (!placed.has(PK(a))) { placed.add(PK(a)); (kidsAll[PK(fl.root)] ||= []).push(PK(a)); q.push(a); visit(); } });
  const under = id => (kidsAll[id] || []).reduce((n, x) => n + 1 + under(x), 0);
  const kids = id => F.has(id) ? [] : kidsAll[id] || [];
  const L = oxLayout(PK(fl.root), kids), pos = L.pos;
  /* la première fois, le plan entier tient au mieux dans le cadre (sans descendre sous le zoom lisible) */
  if (state.cxFitFor !== v.id) { state.cxFitFor = v.id; state.jxZoom = Math.round(Math.min(JZ0, Math.max(.4, Math.min(358 / L.W, 600 / L.Hh))) * 100) / 100; }
  const isAlt = id => id.startsWith("p:") && alts.includes(id.slice(2)) && L.node[id].p === PK(fl.root);
  const lines = L.ids.filter(id => L.node[id].p).map(id => { const n = L.node[id], alt = isAlt(id), w = alt ? "dep" : id.startsWith("o:") ? "moi" : "pos", sw = Math.max(2.2, 7 - n.d * 1.2);
    return `<path d="${oxTent(L, id)}" class="jt-l ${w}" style="stroke-width:${sw}"${alt ? "" : ` marker-end="url(#jt-a-${w})"`}/>`; }).join("")
    + conv.filter(([a, b]) => pos[a] && pos[b]).map(([a, b]) => `<path d="${oxConv(L, a, b)}" class="jt-l conv pos"/>`).join("");
  const nin = {}; conv.forEach(([, b]) => nin[b] = (nin[b] || 1) + 1);
  const cards = L.ids.map((id, n) => { const nk = (kidsAll[id] || []).length, hid = F.has(id), box = (inner, k) => `<div class="jt-w${id === curK ? " at" : ""}" data-id="${esc(id)}" style="left:${pos[id].x}px;top:${pos[id].y}px;width:${JW}px;height:${JH}px;--i:${Math.min(L.node[id].d * 4 + n % 4, 30)}">${inner}
      ${nk ? `<button class="jt-f" data-act="cx-fold" data-k="${esc(id)}" aria-label="${hid ? "Déplier" : "Replier"}">${hid ? `+${under(id)} ▸` : "▾"}</button>` : ""}</div>`;
    if (id.startsWith("o:")) { const i = +id.slice(2), fin = crfFin(v.ch[i]), ds = D.dests(i);
      return box(`<button class="jo-r jt-c x moi" style="--k:var(--tapis)" data-act="cx-at" data-k="o" data-v="${i}"><i class="jt-p moi">Option</i>${D.cond(i) ? `<small>${esc(D.cond(i))}</small>` : ""}<b>${esc(jCap(D.lab(i)))}</b>${!ds.length && fin ? `<small class="cx-fin">✓ ${esc(fin)}</small>` : ""}</button>`); }
    const b = id.slice(2), st = fl.steps.find(x => x.g.base === b), o = D.opts(b);
    return box(`<button class="jo-r jt-c sit root" style="--k:var(--ink)" data-act="cx-at" data-k="p" data-v="${esc(b)}"><i class="jt-p r">${st?.alt ? "Autre départ" : b === fl.root ? "Départ" : "Étape " + D.num(b)}</i><b>${esc(b)}</b><small>${o.length ? pl(o.length, "option") : "arrivée"}</small>${nin[id] > 1 ? `<i class="jt-n cx-conv">${nin[id]} chemins y mènent</i>` : ""}</button>`); }).join("");
  const full = !!state.jxFull;
  return `<div class="jt-tb">${full ? `<b class="jt-ti">${esc(v.n)}</b>` : ""}<button class="btn sm sec" data-act="jx-zoom" data-v="0">Recentrer</button><button class="btn sm sec" data-act="crf-full">${full ? "Fermer" : "Plein écran"}</button></div>
    <div class="jt ox-big${full ? " full" : ""}" id="jt"><div class="jt-in" style="width:${L.W}px;height:${L.Hh}px;zoom:${state.jxZoom || JZ0}"><svg width="${L.W}" height="${L.Hh}" aria-hidden="true">${oxDefs()}${lines}</svg>${cards}</div></div>
    <p class="small jt-hint">Tout le plan : le départ au centre, chaque position avec ses options, et chaque option vers la position où elle mène (✓ quand elle finit le travail). Les tentacules fines rejoignent une position où l'on arrive aussi par ailleurs. Touche une case pour la voir en détail.</p>`;
}
function crfPlanView(v){
  const fl = crfFlow(v), steps = crfFlowList(fl), full = !!state.jxFull, marks = crfMarksRead(v.id);
  const pdfMode = state.crfPdfMode === "plan" || state.crfPdfMode === "steps" ? state.crfPdfMode : "full";
  if (state.crfStage === undefined) state.crfStage = fl.root;
  const nR = crRxN(v), nOpt = steps.reduce((a, x) => a + x.g.items.length, 0);
  /* 2.102 : une seule vue, le flowchart (une info par case) ; l'ancienne carte, le pas à pas et le dépliage sont retirés */
  const ch = crfChart(v); state.cxChart = {v:v.id, ch};
  if (state.cxFocusBase) { const P0 = ch.placed.get(state.cxFocusBase); if (P0) state.cxFocus = P0.id; state.cxFocusBase = null; }
  const mode = ["sit", "all", "list"].includes(P().cxMode) ? P().cxMode : "sit";
  const mapBlock = `<div class="jv-sw">${seg("cx-mode", mode, [["sit", "Une étape"], ["all", "Tout le plan"], ["list", "Liste"]])}</div>`
    + (mode === "list" ? crfChartHtml(v, ch, full) : mode === "all" ? cxBigView(v, ch) : `<div class="cx-bar"><button class="chip" data-act="crf-hide" aria-pressed="${!!state.crfHide}">${state.crfHide ? "Tout montrer" : "Réviser"}</button></div>` + cxSitView(v, ch));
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
    ${mapBlock}
    <details class="cf-adv"${state.crfAdv ? " open" : ""}><summary>Plus d'options <small>· valider le plan, l'envoyer dans ton jeu, PDF</small></summary>
    ${validHtml}
    <section class="sec"><h2>Ce plan dans ton jeu</h2><p class="small">Chaque étape reliée devient une situation, chaque fiche ton option (les options d'un même départ restent côte à côte), chaque réaction « s'il… → je… ». Rien n'est écrasé.</p><button class="btn block" data-act="crf-jeu">${I.tjeu}Placer des fiches dans « ${esc(jGames()[P().jeuId].n)} »</button></section>
    <section class="sec"><h2>Le plan en PDF</h2><p class="small">Le PDF reprend le flowchart du plan, puis toutes les options, réactions et suites de chaque étape. Il ajoute un sommaire, des signets, des liens cliquables et, à l'annexe, un lien pour revenir au plan. Tu peux l'enregistrer dans Fichiers ou l'envoyer.</p>${pdfModes}<p class="small cf-pdfprev" id="cf-pdfprev"></p><button class="btn block sec" data-act="crf-print" data-k="${pdfMode}">Télécharger le PDF</button></section>
    </details>`;
  const box = mode === "list" ? $("#jt") : null;
  if (mode === "all") requestAnimationFrame(() => jTreeFocus());
  if (mode === "sit") { requestAnimationFrame(jOx); setTimeout(jOx, 200); }
  const advEl = view().querySelector(".cf-adv");
  if (advEl) advEl.addEventListener("toggle", () => { state.crfAdv = advEl.open; });
  if (box) {
    const L = crfChartLayout(box, ch); let z = Math.max(.35, Math.min(2.2, +state.crfZoom || 1));
    if (state.cxFit && L) { state.cxFit = false; z = Math.max(.35, Math.min(1, (box.clientWidth - 8) / L.W)); state.crfZoom = z; state.crfZoomPos = null; state.crfScroll = 0; state.crfScrollY = 0; box.scrollLeft = 0; box.scrollTop = 0; }
    crfApplyZoom(box, z);
    document.querySelectorAll('[data-act="crf-zoom"][data-v="fit"]').forEach(b => { b.textContent = Math.round(z * 100) + " %"; });
    if (state.crfZoomPos) { const p = state.crfZoomPos; state.crfZoomPos = null; box.scrollLeft = Math.max(0, p.x * z - box.clientWidth / 2); box.scrollTop = Math.max(0, p.y * z - box.clientHeight / 2); }
    else if (state.cxFocus) { const e = box.querySelector("#cx-" + state.cxFocus); state.cxFocus = null;
      if (e) { crfCenterOn(box, e, z, full); if (!full) { const r = e.getBoundingClientRect(); scroller().scrollTop += r.top - 180; } e.classList.add("cf-hi"); setTimeout(() => e.classList.remove("cf-hi"), 1800); } }
    else { box.scrollLeft = state.crfScroll || 0; box.scrollTop = state.crfScrollY || 0; }
    box.addEventListener("scroll", () => { state.crfScroll = box.scrollLeft; state.crfScrollY = box.scrollTop; clearTimeout(state.crfScrollT); state.crfScrollT = setTimeout(() => crfPosSave(v.id, {scroll:state.crfScroll, scrollY:state.crfScrollY}), 200); }, {passive:true});
    crfPinch(box);
  }
  const pv = $("#cf-pdfprev");
  if (pv) requestAnimationFrame(() => { const t = crfPdfPreview(v, pdfMode), e2 = $("#cf-pdfprev"); if (e2 && e2.isConnected) e2.textContent = t; });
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
  const hidden = (n, note = "") => { const s = {id:uid("js"), n, note, x:1, cr:v.id}; j.s.push(s); return s; };
  const has = (a, n, w) => j.e.some(e => e.a === a && e.w === w && jNorm(e.n) === jNorm(n));
  const techFor = i => { let t = typeof techOfFiche === "function" ? techOfFiche(v, i) : null; if (!t && typeof ficheTechObj === "function") { t = ficheTechObj(v.id, i); if (t) DB.techs.push(t); } return t; };
  const arrival = i => { const d = (fl.dests[i] || [])[0]; return d && d !== stepOf[i].g.base ? sit(d) : null; };
  const placed = i => { const t = typeof techOfFiche === "function" ? techOfFiche(v, i) : null; return t && j.e.some(e => e.t === t.id); };
  S.forEach(i => {
    const c = v.ch[i], from = sit(stepOf[i].g.base), nm = String(c.n).slice(0, 60);
    if (!has(from.id, nm, "moi") && !placed(i)) {
      const to = arrival(i) || hidden(nm, crfFin(c) ? "Fin : " + crfFin(c) : ""), t = techFor(i); /* 2.118 : la fin de l'option suit dans le jeu */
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
- "n" : le titre, l'action en quelques mots (« Knee cut sur la jambe du dessous »), jamais une phrase de situation ni une explication (« Pourquoi le mettre sur le dos » devient « Mettre l'adversaire sur le dos »). Garde le titre d'origine s'il est déjà bon.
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
function crfAct(a, k, v){
  if (a === "crf-open") return crfOpen(k), true;
  if (a === "crf-at") return crfOpen(v, {stage:k}), true;
  if (a === "cx-mode") { P().cxMode = v; persist(); state.jxFull = false; render(); return true; }
  if (a === "cx-at") { const cv = vidOf(state.crf); if (!cv) return true;
    if (P().cxMode === "all" && !state.jxFull) P().cxMode = "sit";
    state.jxFull = false; cxGo(k === "o" ? "o" : "p", v); return true; }
  if (a === "cx-show") { (state.cxShow ||= new Set()).add("o" + v); render(); return true; }
  if (a === "cx-fold") { const F = state.cxFold ||= new Set(); F.has(k) ? F.delete(k) : F.add(k); render(); return true; }
  if (a === "crf-hide") { state.crfHide = !state.crfHide; state.cxShow = new Set(); render(); return true; }
  if (a === "crf-cx") { const cv = vidOf(state.crf); if (cv) crfCxTap(cv, k); return true; }
  if (a === "crf-cxf") { const F = state.cxFold ||= new Set(); F.has(k) ? F.delete(k) : F.add(k); render(); return true; }
  if (a === "crf-back") { if (!crfPop()) crfClose(false); return true; }
  if (a === "crf-go-back") { state.crfFrom = false; go("jeu"); return true; }
  if (a === "crf-full") { if (!state.jxFull) crfPush(); state.jxFull = !state.jxFull; render(); return true; }
  if (a === "crf-zoom" && v === "fit") { state.cxFit = true; render(); return true; }
  if (a === "crf-zoom") { const cur = +state.crfZoom || 1, zz = v === "in" ? Math.min(2.2, cur * 1.25) : v === "out" ? Math.max(.35, cur / 1.25) : 1; if (Math.abs(zz - cur) < .001) return true; const b = $("#jt"); if (b) state.crfZoomPos = {x:(b.scrollLeft + b.clientWidth / 2) / cur, y:(b.scrollTop + b.clientHeight / 2) / cur}; state.crfZoom = zz; render(); return true; }
  if (a === "crf-pdfmode") { state.crfPdfMode = v === "plan" || v === "steps" ? v : "full"; render(); return true; }
  if (a === "crf-pdffull") { state.crfPdfFull = !state.crfPdfFull; crfPdfPreview.c = {}; render(); return true; }
  if (a === "crf-go") { state.crfFrom = true; state.jxFull = false; go("ecole", "fiche:" + state.crf + ":" + (+v || 0)); return true; }
  if (a === "crf-jeu") { crfSheet(); return true; }
  if (a === "crf-tidy") { closeSheet(); setTimeout(crfTidySheet, 60); return true; }
  if (a === "crf-tidy-go") { crfTidyGo(); return true; }
  if (a === "crf-jeu-go") {
    const chap = document.getElementById("crf-chap")?.value || "";
    const rx = document.getElementById("crf-rx")?.checked !== false, redo = document.getElementById("crf-redo")?.checked === true;
    closeSheet(); const cv = vidOf(state.crf); if (cv) crfToJeu(cv, {chap, rx, rebuild:redo}); return true;
  }
  if (a === "crf-ok") { const cv = vidOf(state.crf); if (cv) { crfValidSave(cv.id, true); render(); toast("Plan validé."); } return true; }
  if (a === "crf-ok-del") { const cv = vidOf(state.crf); if (cv) { crfValidSave(cv.id, false); render(); toast("Validation retirée."); } return true; }
  if (a === "crf-print") { closeSheet(); const cv = vidOf(state.crf); if (cv) crfPdfGo(cv, state.crfPdfMode || "full", !!state.crfPdfFull); return true; }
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
