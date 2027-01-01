/* Tako · calculs/plan.js
   Le plan en données : les positions, leurs options, où chacune mène. Le même modèle pour un cours, pour ton jeu, et pour tous tes cours réunis. */
"use strict";
/* ---------- Le modèle : d'un cours ---------- */
function pnCours(v){
  const ch = crfChart(v), D = cxData(v, ch), fl = D.fl, alt = b => !!fl.steps.find(x => x.g.base === b)?.alt; state.cxChart = {v:v.id, ch};
  const bases = fl.steps.map(x => x.g.base).filter(b => fl.stageMap.has(b)).map((b, k) => [b, +D.num(b) || 1e3 + k]).sort((a, b) => a[1] - b[1]).map(x => x[0]);
  const at = j => ({st:"p:" + fl.B[j], o:"o:" + j});
  const row = i => { const c = v.ch[i], idee = String(crTx(c.idee) || "").trim(), lab = jCap(D.lab(i));
    const kids = D.rxs(i).map((z, k) => z.note ? {id:`r:${i}:${k}`, w:"dit", n:jCap(z.note), to:[], kids:[]}
      : {id:`r:${i}:${k}`, w:"lui", n:z.lui, to:[], kids:z.j >= 0 ? [{id:`a:${i}:${k}`, w:"moi", n:jCap(D.lab(z.j)), to:[at(z.j)], kids:[]}] : z.moi ? [{id:`a:${i}:${k}`, w:"moi", n:jCap(z.moi), to:[], kids:[], txt:1}] : []});
    D.nexts(i).forEach((n, k) => kids.push({id:`s:${i}:${k}`, w:"suite", n:jCap(n.j >= 0 ? D.lab(n.j) : n.tx), to:n.j >= 0 ? [at(n.j)] : [], kids:[]}));
    return {id:"o:" + i, w:"moi", n:lab, cond:jCap(D.cond(i) || ""), to:D.dests(i).map(d => ({st:"p:" + d})), fin:crfFin(c), lv:vkStatus(fkey(v, i)), fi:[v.id, i], idee:jNorm(idee) === jNorm(lab) ? "" : idee, kids}; };
  return pnFin({src:"c", v, st:bases.map(b => { const g = fl.stageMap.get(b), P0 = ch.placed.get(b);
    return {id:"p:" + b, k:b, n:b, sub:P0?.sub || "", alt:alt(b), root:b === fl.root, notes:(g.items || []).concat(g.notes || []).filter((i, k, L) => crfIsNote(v.ch[i]) && L.indexOf(i) === k).map(i => ({i, n:crfTitle(v.ch[i].n)})),
      /* une position décrite comme venant d'une autre (anciens cours) : la suite du cours, sans option qui la porte */
      flow:[...D.outs(b)].filter(([, L]) => !L.length).map(([d]) => ({st:"p:" + d})), rows:D.opts(b).map(row)}; })});
}
/* Pour la page Mon jeu : relu seulement si les fiches ou leur état ont changé */
const PN_LU = new WeakMap();
function pnCoursLu(v){ const k = v.ch.length + "|" + v.ch.map((c, i) => vkStatus(fkey(v, i))[0]).join(""), c = PN_LU.get(v.ch); if (c?.k === k) return c.M; const M = pnCours(v); PN_LU.set(v.ch, {k, M}); return M; }
/* ---------- Le modèle : de ton jeu ---------- */
function pnJeu(id){
  if (id && id !== P().jeuId && jGames()[id]) { const cur = P().jeuId; P().jeuId = id; try { return pnJeu(); } finally { P().jeuId = cur; } }
  const j = jeu(), out = id => j.e.filter(e => e.a === id), S = new Map(j.s.map(s => [s.id, s])), end = s => jEnd(s) && !out(s.id).length;
  const L = [], seen = new Set();
  const comp = id => { const q = [id]; while (q.length) { const a = q.shift(); if (seen.has(a) || !S.has(a)) continue; seen.add(a); const s = S.get(a); if (!s.x && !end(s)) L.push(s); q.push(...out(a).map(e => e.b)); } };
  const real = j.s.filter(s => !s.x), arr = new Set(j.e.map(e => e.b)), root = S.get(JROOT), empty = !out(JROOT).length;
  if (!empty) comp(JROOT); real.filter(s => s.id !== JROOT && !arr.has(s.id)).forEach(s => comp(s.id)); real.forEach(s => { if (s.id !== JROOT) comp(s.id); });
  if (empty && !L.length) L.push(root); /* un jeu parti d'un cours : le début du combat reste à écrire, tout en bas */
  const row = (e, path) => { const b = S.get(e.b), f = jFiche(jTechOf(e)), R = {id:"e:" + e.id, e:e.id, w:e.w, n:e.w === "moi" ? jCap(e.n) : e.n, to:[], kids:[], fin:"", lv:e.w === "moi" ? jLvl(e) : "", fi:f ? [f.v.id, f.i] : null};
    if (!b) return R;
    if (!b.x) { if (end(b)) R.fin = b.n; else R.to = [{st:"p:" + b.id}]; return R; }
    const k = path.includes(b.id) ? [] : [...out(b.id)]; k.sort((x, y) => (x.w === "lui") - (y.w === "lui"));
    R.node = b.id; R.fin = /^Fin : (.+)/.exec(b.note || "")?.[1] || ""; R.kids = k.map(x => row(x, [...path, b.id])); R.q = e.w === "lui" && !k.some(x => x.w === "moi"); return R; };
  return pnFin({src:"j", root0:empty && L[0] !== root, st:L.map(s => ({id:"p:" + s.id, k:s.id, n:s.n, sub:"", note:s.note || "", root:s.id === JROOT, tag:jTag(s), q:jImp(s) && j.e.some(e => e.b === s.id && e.w === "lui"), notes:[], flow:[], rows:[...out(s.id)].sort((x, y) => (x.w === "lui") - (y.w === "lui")).map(e => row(e, []))}))});
}
/* L'ordre, par où l'on arrive, les liens, et les options rangées par l'endroit où elles mènent */
function pnFin(M){
  M.by = new Map(M.st.map(s => [s.id, s])); M.rows = new Map(); M.links = []; M.nO = M.nR = M.nQ = 0; M.st.forEach((s, i) => { s.num = i + 1; s.from = new Set(); });
  const walk = (s, top, r, w) => { M.rows.set(r.id, {r, s, top}); if (r.w === "moi" && (r === top || (M.src === "j" && !w))) M.nO++; if (r.w === "lui") M.nR++; if (r.q) M.nQ++;
    r.to = r.to.filter(t => M.by.has(t.st)); r.to.forEach(t => { if (t.st !== s.id) { M.by.get(t.st).from.add(s.id); M.links.push({a:s.id, b:t.st, r:top.id, w:r === top ? r.w : w || r.w}); } });
    r.kids.forEach(k => walk(s, top, k, r.w === "lui" ? "lui" : w)); };
  M.st.forEach(s => { s.rows.forEach(r => walk(s, r, r, "")); s.flow = s.flow.filter(t => M.by.has(t.st)); s.flow.forEach(t => { M.by.get(t.st).from.add(s.id); M.links.push({a:s.id, b:t.st, r:null, w:"moi"}); }); if (s.q) M.nQ++;
    const G = new Map(), F = s.rows.filter(r => r.w === "moi" && !r.to.length && r.fin).map(r => jNorm(pnTete(r.fin))), n1 = [...new Set(F)].filter(h => F.filter(x => x === h).length === 1).length,
      /* les options qui finissent pareil ensemble ; celles qui finissent chacune à leur façon, sous « Pour finir » */
      fin = r => { const h = jNorm(pnTete(r.fin)); return pnTete(r.fin).length < 24 && (F.filter(x => x === h).length > 1 || n1 === 1) ? "fin:" + h : "fin"; },
      k = r => r.w === "lui" ? "rx" : r.to[0]?.st || (r.fin ? fin(r) : ""), rang = k => k === "" ? 0 : k.startsWith("fin:") ? 2 : k === "fin" ? 3 : k === "rx" ? 4 : 1;
    s.rows.forEach(r => (G.get(k(r)) || G.set(k(r), []).get(k(r))).push(r)); s.gr = [...G].map(([k, rows]) => ({k, rows})).sort((a, b) => rang(a.k) - rang(b.k)); });
  return M;
}
/* « passage, poitrine contre poitrine » : ce que toutes les options d'un groupe ont en commun passe dans son titre */
const pnTete = f => String(f || "").split(/,\s|\s\(/)[0].trim();
/* L'ordre du combat, et ses quatre moments. Une position hors de la liste (un ancien cours) va avec les passages. */
const AT_FAM = [
  ["Lutte", ["Debout", "Collar tie", "Russian tie", "Underhook debout", "Overhook debout", "Body lock debout", "Sa jambe en main", "Front headlock", "Il tient ta jambe"]],
  ["Passer sa garde", ["Garde ouverte adverse", "Garde assise adverse", "Sa garde fermée", "Chevilles contrôlées", "Contrôle des tibias", "Toreando", "Headquarters", "Adversaire sur le dos", "Jambes en l'air", "Stack", "Leg drag", "Back step", "Adversaire inversé", "Demi-garde", "Jambes emmêlées"]],
  ["Contrôler et finir", ["Side control", "Nord-sud", "Knee on belly", "Mount", "Tortue adverse", "Son dos"]],
  ["En dessous", ["Ta garde fermée", "Ta garde ouverte", "Ta demi-garde", "Ta tortue", "Sit out", "Sous le side control", "Sous le mount", "Il a ton dos"]]];
const AT_ORD = new Map(AT_FAM.flatMap(([, L], f) => L.map((n, i) => [jNorm(n), f * 100 + i])));
const atRang = n => AT_ORD.get(jNorm(n)) ?? 190;
const atCours = () => VIDEOS.filter(v => (v.ch || []).length > 1);
/* L'instructeur, sinon le nom du cours : ce qui distingue deux cours */
const atQui = v => vAuthor(v) || v.n;
/* « Smash pass depuis headquarters », rangé sous Headquarters, est le même que « Smash pass » */
const atCle = (n, base) => jNorm(n).replace(/\([^)]*\)/g, " ").replace(new RegExp("\\s(?:depuis|en|sur)\\s+(?:l[ae]s?\\s+|l['’])?" + jNorm(base).replace(/[^a-z0-9 ]/g, ".") + "\\b.*$"), "").replace(/[^a-z0-9]+/g, " ").trim();

/* ---------- Le modèle : tous les plans, position par position ---------- */
const AT = {k:null, M:null};
function pnTous(){
  const L = atCours(), k = L.map(v => v.id + v.ch.length + v.ch.map((c, i) => vkStatus(fkey(v, i))[0]).join("")).join("|"); if (AT.k === k && AT.L?.every((x, i) => x === L[i].ch)) return AT.M;
  const B = new Map(), id = (r, v) => ({...r, id:r.id + "@" + v.id, to:r.to.map(t => ({st:t.st, o:t.o ? t.o + "@" + v.id : undefined})), kids:r.kids.map(k => id(k, v))});
  L.forEach(v => pnCoursLu(v).st.forEach(s => {
    const z = B.get(s.id) || B.set(s.id, {id:s.id, k:s.k, n:s.n, sub:"", notes:[], flow:[], rows:[], cle:new Map()}).get(s.id);
    s.notes.forEach(x => z.notes.push({...x, v:v.id})); s.flow.forEach(t => { if (!z.flow.some(y => y.st === t.st)) z.flow.push({st:t.st}); });
    s.rows.forEach(r0 => { const r = {...id(r0, v), fis:[r0.fi], par:[atQui(v)]}, k = [atCle(r.n, s.n), r.to[0]?.st || "", jNorm(pnTete(r.fin)), jNorm(r.cond)].join("|"), m = z.cle.get(k);
      if (!m) { z.cle.set(k, r); z.rows.push(r); return; }
      m.fis.push(r0.fi); if (!m.par.includes(atQui(v))) m.par.push(atQui(v)); const vu = new Set(m.kids.map(x => x.w + jNorm(x.n))); r.kids.forEach(x => { if (!vu.has(x.w + jNorm(x.n))) m.kids.push(x); }); }); }));
  const M = pnFin({src:"t", st:[...B.values()].sort((a, b) => atRang(a.n) - atRang(b.n))}); M.nC = L.length;
  /* un seul instructeur à une position : son nom se dit une fois, en haut ; sinon chaque option porte le sien */
  M.st.forEach(s => { const P = new Set(s.rows.flatMap(r => r.par)); s.qui = P.size === 1 ? [...P][0] : ""; if (s.qui) s.rows.forEach(r => { r.par = null; }); });
  Object.assign(AT, {k, M, L:L.map(v => v.ch)}); return M;
}
/* À partir de deux cours : avec un seul, son plan dit déjà tout */
const atOn = () => atCours().length > 1;
