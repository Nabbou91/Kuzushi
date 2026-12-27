/* ============================== LE PLAN (2.137, redessiné en 2.138) ==============================
   Un seul dessin pour le plan d'un cours et pour ton jeu.
   En haut, la carte : chaque position par son nom, et des flèches vers celles où ses options mènent. Toucher un nom y descend.
   Dessous, chaque position avec toutes ses options, rangées par l'endroit où elles mènent (« ↓ Nord-sud », « Pour finir ») :
   c'est la question qu'on se pose dans le combat. Une option se déplie sur place : « S'il… », « Toi… », la fiche.
   Aucun numéro ni code couleur à apprendre : le bleu mène quelque part, le vert finit, l'orange est sa réaction.
   Le modèle : {src, st:[{id, num, n, from, notes, rows:[…], gr:[{k, rows}]}]}, une ligne : {id, w:"moi"|"lui"|"dit"|"suite", n, cond, to:[{st, o}], fin, lv, fi, kids} */
"use strict";
const PN = {m:null, lu:new WeakMap(), cur:null};
const pnPc = () => matchMedia("(min-width:1000px)").matches; /* la même limite que dans styles.css */
const pnOpen = () => state.pnO ||= new Set(), pnShow = () => state.cxShow ||= new Set();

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
function pnCoursLu(v){ const k = v.ch.length + "|" + v.ch.map((c, i) => vkStatus(fkey(v, i))[0]).join(""), c = PN.lu.get(v.ch); if (c?.k === k) return c.M; const M = pnCours(v); PN.lu.set(v.ch, {k, M}); return M; }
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

/* ---------- La carte : les noms des positions, et où elles mènent ----------
   Une position se range sous toutes celles qui y mènent (un retour en arrière ne compte pas) ; trois au plus par ligne, pour que les noms restent lisibles. */
const pnTw = (() => { let c; return x => { c ||= document.createElement("canvas").getContext("2d"); c.font = "600 15px Geist, system-ui, sans-serif"; return c.measureText(x).width; }; })();
/* combien de lignes prend ce nom dans cette largeur */
const pnLn = (n, w) => { let l = 1, x = 0; n.split(/\s+/).forEach(m => { const k = pnTw(m); if (x && x + 4 + k > w) { l++; x = k; } else x += (x ? 4 : 0) + k; }); return l; };
function pnRange(M, W, cap = 3){
  const S = M.st, E = new Map(), at = new Map(S.map((s, i) => [s.id, i])); M.links.forEach(l => { const k = l.a + ">" + l.b, e = E.get(k); if (e) { if (l.w !== "lui") e.w = l.w; } else E.set(k, {a:l.a, b:l.b, w:l.w}); });
  const edges = [...E.values()], way = new Set(), done = new Set(), topo = [];
  const visit = id => { way.add(id); edges.filter(e => e.a === id).forEach(e => { if (way.has(e.b)) e.back = 1; else if (!done.has(e.b)) visit(e.b); }); way.delete(id); done.add(id); topo.unshift(id); };
  S.filter(s => !edges.some(e => e.b === s.id)).concat(S).forEach(s => { if (!done.has(s.id)) visit(s.id); });
  const fw = edges.filter(e => !e.back), seul = S.filter(s => !edges.some(e => e.a === s.id || e.b === s.id)), L = new Map(), cnt = [], put = (id, l) => { while ((cnt[l] || 0) >= cap) l++; L.set(id, l); cnt[l] = (cnt[l] || 0) + 1; };
  topo.forEach(id => { if (seul.some(s => s.id === id)) return; const p = fw.filter(e => e.b === id).map(e => L.get(e.a)); put(id, p.length ? Math.max(...p) + 1 : 0); });
  /* un autre départ se range juste au-dessus de sa suite */
  [...L.keys()].forEach(id => { if (fw.some(e => e.b === id)) return; const k = fw.filter(e => e.a === id).map(e => L.get(e.b)); for (let l = Math.min(...k) - 1; l > L.get(id); l--) if ((cnt[l] || 0) < cap) { cnt[L.get(id)]--; cnt[l] = (cnt[l] || 0) + 1; L.set(id, l); break; } });
  /* une position sans lien se range à côté des dernières */
  if (seul.length) { const l = Math.max(0, ...L.values()); seul.forEach(s => put(s.id, l)); }
  let R = []; [...L].sort((a, b) => at.get(a[0]) - at.get(b[0])).forEach(([id, l]) => (R[l] ||= []).push({id, s:M.by.get(id)})); R = Array.from(R, r => r || []); const vide = R.map((r, i) => r.length ? -1 : i).filter(i => i >= 0); if (vide.length) { R = R.filter(r => r.length); L.forEach((l, id) => L.set(id, l - vide.filter(i => i < l).length)); }
  /* une flèche qui saute une ligne y garde un passage étroit ; 3.1.1 : toutes celles qui vont au même endroit prennent le même */
  fw.forEach(e => { e.p = [e.a]; for (let l = L.get(e.a) + 1; l < L.get(e.b); l++) { const id = `·${e.w === "lui" ? "l" : ""}>${e.b}:${l}`; if (!R[l].some(n => n.id === id)) R[l].push({id, d:1}); e.p.push(id); } e.p.push(e.b); });
  const seg = [...new Map(fw.flatMap(e => e.p.slice(1).map((b, i) => [e.p[i] + "|" + b, [e.p[i], b]]))).values()], up = id => seg.filter(s => s[1] === id).map(s => s[0]), dn = id => seg.filter(s => s[0] === id).map(s => s[1]);
  /* l'ordre de chaque ligne : celui qui croise le moins de flèches */
  const pos = () => new Map(R.flatMap(r => r.map((n, i) => [n.id, r.length > 1 ? i / (r.length - 1) : .5]))), croise = () => { const m = new Map(R.flatMap((r, l) => r.map((n, i) => [n.id, [l, i]]))); let c = 0; seg.forEach((a, i) => seg.slice(i + 1).forEach(b => { const x = m.get(a[0]), y = m.get(b[0]); if (x[0] === y[0] && (x[1] - y[1]) * (m.get(a[1])[1] - m.get(b[1])[1]) < 0) c++; })); return c; };
  let best = R.map(r => [...r]), bc = croise();
  for (let k = 0; k < 16 && bc; k++) { const f = k % 2 ? dn : up, P = pos(); (k % 2 ? [...R].reverse() : R).forEach(r => { const v = new Map(r.map(n => { const z = f(n.id).map(x => P.get(x)); return [n.id, z.length ? z.reduce((a, b) => a + b) / z.length : P.get(n.id)]; })); r.sort((a, b) => v.get(a.id) - v.get(b.id)); r.forEach((n, i) => P.set(n.id, r.length > 1 ? i / (r.length - 1) : .5)); }); const c = croise(); if (c < bc) { bc = c; best = R.map(r => [...r]); } }
  R = best; const dw = 6, g = (a, b) => a.d || b.d ? 8 : 10, vides = r => r.slice(1).reduce((n, b, i) => n + g(r[i], b), 0), libre = r => (W - vides(r) - dw * r.filter(n => n.d).length) / Math.max(1, r.filter(n => !n.d).length), base = Math.floor(Math.min(150, ...R.map(libre)));
  /* le plus long mot du nom, et le compte dessous, tiennent toujours entiers : sinon, moins de positions par ligne */
  const min = n => Math.ceil(Math.max(...n.s.n.split(/\s+/).map(m => pnTw(m) + 18), pnTw(pnCompte(M, n.s)[0].replace(/<svg.*<\/svg>/, "")) * .87 + (/<svg/.test(pnCompte(M, n.s)[0]) ? 24 : 8)));
  const serre = R.some(r => { const P = r.filter(n => !n.d); return P.reduce((a, n) => a + min(n), 0) > libre(r) * P.length; }); if (serre && cap > 1) return pnRange(M, W, cap - 1);
  R.forEach(r => r.forEach(n => { if (n.d) { n.w = dw; return; } const t = pnTw(n.s.n) + 24, max = Math.min(200, libre(r)); n.w = Math.floor(Math.max(base, min(n), Math.min(max, t <= 156 ? t : t / 2 + 26))); }));
  /* une ligne trop pleine rend d'abord ce que ses positions ont de plus que leur minimum */
  R.forEach(r => { const P = r.filter(n => !n.d), trop = P.reduce((a, n) => a + n.w, 0) - Math.floor(libre(r) * P.length); if (trop > 0) { const jeu = P.reduce((a, n) => a + n.w - min(n), 0) || 1; P.forEach(n => { n.w = Math.max(min(n), Math.floor(n.w - (n.w - min(n)) * Math.min(1, trop / jeu))); }); } P.forEach(n => { n.l = pnLn(n.s.n, n.w - 18); }); });
  const N = new Map(R.flat().map(n => [n.id, n])); R.forEach(r => { let x = (W - r.reduce((a, n) => a + n.w, 0) - vides(r)) / 2; r.forEach((n, i) => { n.x = x + n.w / 2; x += n.w + (r[i + 1] ? g(n, r[i + 1]) : 0); }); });
  /* chacun sous ce qui y mène, sans se toucher ni sortir de l'écran */
  const cale = r => { const e = i => (r[i - 1].w + r[i].w) / 2 + g(r[i - 1], r[i]); r[0].x = Math.max(r[0].x, r[0].w / 2); for (let i = 1; i < r.length; i++) r[i].x = Math.max(r[i].x, r[i - 1].x + e(i)); const z = r.length - 1; r[z].x = Math.min(r[z].x, W - r[z].w / 2); for (let i = z; i > 0; i--) r[i - 1].x = Math.min(r[i - 1].x, r[i].x - e(i)); };
  for (let k = 0; k < 9; k++) (k % 2 ? [...R].reverse() : R).forEach(r => { r.forEach(n => { const z = [...(k > 5 ? up(n.id) : (k % 2 ? dn : up)(n.id))].map(i => N.get(i).x); if (z.length) n.x = z.reduce((a, b) => a + b) / z.length; }); cale(r); });
  return {R, N, fw, back:edges.filter(e => e.back)};
}
/* Ce qu'une position offre, en deux mots */
const pnCompte = (M, s) => { const k = s.rows.filter(r => r.w === "moi").length, q = s.rows.length - k; return !k ? M.src === "j" ? ["à compléter", "q"] : [s.notes.length ? pl(s.notes.length, "fiche") : "arrivée", ""] : s.rows.every(r => r.w === "lui" || (!r.to.length && r.fin)) ? [`${PNF.ok}${pl(k, "option")}`, "ok"] : [pl(k, "option"), ""]; };
function pnMap(M, W, ici){
  const C = pnRange(M, W), H = 34 + 17 * Math.min(3, Math.max(...C.R.flat().map(n => n.l || 1))), G = 36, y = new Map(), T = C.R.length * (H + G) - G; C.R.forEach((r, l) => r.forEach(n => y.set(n.id, l * (H + G))));
  /* plusieurs flèches sur une même position : chacune son point de départ et d'arrivée */
  const port = new Map(); C.fw.forEach(e => [["b", e.a], ["t", e.b]].forEach(([c, id]) => (port.get(c + id) || port.set(c + id, []).get(c + id)).push(e))); port.forEach((L, k) => L.sort((a, b) => k[0] === "b" ? C.N.get(a.p[1]).x - C.N.get(b.p[1]).x : C.N.get(a.p.at(-2)).x - C.N.get(b.p.at(-2)).x));
  const px = (c, id, e) => { const v = e => c === "b" ? e.p[1] : e.p.at(-2), L = [...new Set(port.get(c + id).map(v))], n = C.N.get(id), k = L.length; return n.x + (k > 1 ? (L.indexOf(v(e)) / (k - 1) - .5) * Math.min(n.w - 36, (k - 1) * 18) : 0); }, f = x => x.toFixed(1);
  const fil = (e, d, ar) => `<g class="pn-wi${e.w === "lui" ? " lui" : ""}${e.back ? " ret" : ""}" data-a="${esc(e.a)}" data-b="${esc(e.b)}"><path d="${d}"/><path class="ar" d="${ar}"/></g>`;
  const W1 = C.fw.map(e => { let d = "", u, v; e.p.forEach((id, i) => { const n = C.N.get(id), z = i === e.p.length - 1, x = !i ? px("b", id, e) : z ? px("t", id, e) : n.x, t = !i ? H : y.get(id) - (z ? 6 : 0); if (!i) { d = `M${f(x)},${y.get(id) + H}`; v = y.get(id) + H; } else { const m = (v + t) / 2; d += `C${f(u)},${f(m)} ${f(x)},${f(m)} ${f(x)},${f(t)}`; if (!z) d += `V${y.get(id) + H}`; v = z ? t : y.get(id) + H; } u = x; }); return fil(e, d, `M${f(u)},${v + 5}l-4.6,-7h9.2Z`); });
  const W2 = C.back.map(e => { const a = C.N.get(e.a), b = C.N.get(e.b), x1 = a.x + a.w / 2, x2 = b.x + b.w / 2, y1 = y.get(e.a) + H / 2 - 6, y2 = y.get(e.b) + H / 2 + 6, k = Math.max(x1, x2) + 15; return fil(e, `M${f(x1)},${y1}C${f(k)},${y1} ${f(k)},${y2} ${f(x2 + 5)},${y2}`, `M${f(x2 + 1)},${y2}l7,-4.6v9.2Z`); });
  return `<div class="pn-map" style="width:${W}px;height:${T}px"><svg width="${W}" height="${T}" aria-hidden="true">${W2.join("")}${W1.join("")}</svg>${C.R.flat().filter(n => !n.d).sort((a, b) => a.s.num - b.s.num).map(n => { const [c, k] = pnCompte(M, n.s); return `<button class="pn-nd ${k}${n.id === ici ? " ici" : ""}" data-act="pn-go" data-k="${esc(n.id)}" style="left:${f(n.x - n.w / 2)}px;top:${y.get(n.id)}px;width:${n.w}px;height:${H}px;--l:${y.get(n.id) / (H + G)}"${n.id === ici ? ` aria-current="true"` : ""}><b>${esc(n.s.n)}</b><small class="${k}">${c}</small></button>`; }).join("")}</div>`;
}

/* ---------- Les lignes ---------- */
const pnHid = r => !!state.crfHide && r.w === "moi" && !pnShow().has(r.id);
const PNF = {d:`<svg class="fl" viewBox="0 0 16 16" aria-hidden="true"><path d="M8 2.5v11M3.5 9 8 13.5 12.5 9"/></svg>`, u:`<svg class="fl" viewBox="0 0 16 16" aria-hidden="true"><path d="M8 13.5v-11M3.5 7 8 2.5 12.5 7"/></svg>`, ok:`<svg class="fl" viewBox="0 0 16 16" aria-hidden="true"><path d="M2.5 8.5 6.5 12.5 13.5 4"/></svg>`, x:`<svg class="fl pn-cv" viewBox="0 0 16 16" aria-hidden="true"><path d="M3.5 6 8 10.5 12.5 6"/></svg>`};
/* « Aller là » : une flèche vers le bas ou vers le haut, et le nom de la position */
const pnGo = (M, s, t) => { const z = M.by.get(t.st), ici = z === s; return `<button class="pn-go" data-act="pn-go" data-k="${esc(t.st)}"${t.o ? ` data-v="${esc(t.o)}"` : ""} aria-label="Aller à : ${esc(z.n)}">${PNF[z.num < s.num ? "u" : "d"]}${ici ? "Voir l'option" : esc(z.n)}</button>`; };
/* « passage, poitrine contre poitrine » : ce que toutes les options d'un groupe ont en commun passe dans son titre */
const pnTete = f => String(f || "").split(/,\s|\s\(/)[0].trim();
function pnRow(M, r, d = 0, tete = ""){
  const open = pnOpen().has(r.id), hid = pnHid(r), lui = r.w === "lui", J = M.src === "j", s = M.rows.get(r.id).s, nrx = r.kids.filter(k => k.w === "lui").length, nk = r.kids.length - nrx, voir = lui || ((open || (state.pnRx && !d)) && !hid);
  const ligne = d > 0 || lui, tap = hid || J || (!d && !r.txt), mot = {lui:"S'il", moi:"Toi", suite:"Puis"}[r.w] || "";
  const reste = tete && r.fin ? r.fin.slice(tete.length).replace(/^[,\s]+/, "").replace(/^\((.*)\)$/, "$1") : r.fin;
  const bas = [r.par && !hid ? `<span>${esc(r.par.join(", "))}</span>` : "", !voir && !hid && nrx ? `<span class="pn-rx">${pl(nrx, "réaction")}</span>` : "", !voir && !hid && nk && (J || d) ? `<span>${pl(nk, "suite")}</span>` : "", (r.lv === "retravailler" || r.lv === "maitrise") && !hid ? `<span>${VST[r.lv][0]}</span>` : ""].filter(Boolean).join(" · ");
  const nom = hid ? `<b class="pn-q">Tu fais quoi ?</b>` : `<b>${esc(ligne && r.w === "lui" ? r.n : ligne ? jCap(r.n) : r.n)}</b>`;
  const inner = `${ligne ? `<em class="pn-w">${mot}</em>` : ""}<span class="pn-t">${r.cond ? `<small class="pn-c">${esc(r.cond)}</small>` : ""}${nom}${reste && !hid ? `<small class="pn-d">${esc(jCap(reste))}</small>` : ""}${bas ? `<small class="pn-d">${bas}</small>` : ""}</span>${tap && !hid && (!d || !J) ? PNF.x : ""}`;
  const to = hid ? [] : ligne ? r.to : r.to.slice(1); /* la première arrivée d'une option est le titre de son bloc */
  return `<div class="pn-r ${r.w}${open ? " open" : ""}${d ? " in" : ""}${hid ? " hid" : ""}" data-id="${esc(r.id)}">
    ${tap ? `<button class="pn-b" data-act="pn-x" data-k="${esc(r.id)}"${hid ? "" : ` aria-expanded="${open}"`}>${inner}</button>` : `<div class="pn-b">${inner}</div>`}
    ${to.length ? `<div class="pn-ps">${to.map(t => pnGo(M, s, t)).join("")}</div>` : ""}
    ${r.q ? `<div class="pn-r in moi"><div class="pn-b"><em class="pn-w">Toi</em><button class="pn-ask" data-act="jx-add" data-k="${r.node}" data-v="moi">Ta réponse ?</button></div></div>` : ""}
    ${lui ? r.kids.map(k => pnRow(M, k, d + 1)).join("") : ""}
    ${voir && !lui || (open && lui) ? pnX(M, r, d, open) : ""}</div>`;
}
/* Ce qu'une option déplie : l'idée, ses réactions et ta réponse, la fiche */
function pnX(M, r, d, open){
  const J = M.src === "j", v = r.fi && vidOf(r.fi[0]), c = v?.ch[r.fi[1]], idee = r.idee || (J && c?.idee ? String(crTx(c.idee)) : ""), t = !J && c && typeof techOfFiche === "function" ? techOfFiche(v, r.fi[1]) : null, inJ = t && jPlaced(t.id), kids = r.w === "lui" ? "" : r.kids.map(k => pnRow(M, k, d + 1)).join("");
  const acts = !open ? "" : [c && r.fis?.length > 1 ? r.fis.map(([id, i], n) => `<button class="btn sm${n ? " sec" : ""} pn-f" data-act="pn-f" data-k="${esc(id)}" data-v="${i}">${I.play}${esc(atQui(vidOf(id)))}</button>`).join("") : c ? `<button class="btn sm pn-f" data-act="pn-f" data-k="${esc(v.id)}" data-v="${r.fi[1]}">${I.play}La fiche</button>` : "",
    J && r.node ? `<button class="btn sm sec" data-act="jx-add" data-k="${r.node}" data-v="${r.w === "lui" ? "moi" : "lui"}">${I.add}${r.w === "lui" ? "Une réponse" : "S'il réagit"}</button>` : "",
    J && r.node && r.w === "moi" ? `<button class="btn sm sec" data-act="jx-add" data-k="${r.node}" data-v="moi">${I.add}La suite</button>` : "",
    J ? `<button class="btn sm sec pn-ed" data-act="jx-e" data-k="${r.e}">${I.pencil}Modifier</button>` : "",
    !J && c ? inJ ? `<span class="pn-in">${I.check}Dans ton jeu</span>` : `<button class="btn sm sec" data-act="jx-placef" data-k="${esc(v.id)}" data-v="${r.fi[1]}">${I.add}Mon jeu</button>` : ""].filter(Boolean).join("");
  return !kids && !acts && !(open && idee) ? "" : `<div class="pn-x"><div class="pn-xi">${open && idee ? `<p class="pn-i">${esc(idee)}</p>` : ""}${kids}${acts ? `<div class="pn-a">${acts}</div>` : ""}</div></div>`;
}
/* Une position : son nom (il reste en haut de l'écran tant qu'on lit ses options), puis un bloc par destination */
const pnTit = g => g?.k.startsWith("fin:") ? pnTete(g.rows[0].fin) : "";
function pnGrp(M, s, g){
  const z = M.by.get(g.k), tete = pnTit(g);
  const h = z ? `<button class="pn-gh" data-act="pn-go" data-k="${esc(g.k)}" aria-label="Aller à : ${esc(z.n)}">${PNF[z.num < s.num ? "u" : "d"]}<b>${esc(z.n)}</b></button>` : g.k.startsWith("fin") ? `<p class="pn-gh ok">${PNF.ok}<b>${tete ? "Fin : " + esc(jLow(tete)) : "Pour finir"}</b></p>` : g.k === "rx" ? `<p class="pn-gh lui"><b>S'il réagit</b></p>` : s.gr.length > 1 ? `<p class="pn-gh"><b>Tes actions</b></p>` : "";
  return `<div class="pn-g">${h}${g.rows.map(r => pnRow(M, r, 0, tete)).join("")}</div>`;
}
/* Sur PC, les blocs se partagent deux colonnes de même longueur ; déplier une option n'allonge que la sienne */
function pnCols(L){
  L = L.filter(Boolean); if (!pnPc() || L.length < 2) return `<div class="pn-gs">${L.join("")}</div>`;
  const C = [[], []], h = [0, 0], n = (x, r) => (x.match(r) || []).length; L.forEach(x => { const c = h[1] < h[0] ? 1 : 0; C[c].push(x); h[c] += 60 + n(x, /class="pn-b"/g) * 52 + n(x, /<small/g) * 20; });
  return `<div class="pn-gs deux">${C.map(c => `<div>${c.join("")}</div>`).join("")}</div>`;
}
/* Les blocs d'une position : ce qu'il faut savoir d'abord, puis ses options, un bloc par destination */
const pnBlocs = (M, s) => pnCols([s.notes.length ? `<div class="pn-g base"><p class="pn-gh nt"><b>À savoir d'abord</b></p>${s.notes.map(z => `<div class="pn-r"><button class="pn-b" data-act="pn-f" data-k="${esc(z.v || M.v.id)}" data-v="${z.i}"><span class="pn-t"><b>${esc(z.n)}</b></span>${I.chev}</button></div>`).join("")}</div>` : "", ...s.gr.map(g => pnGrp(M, s, g)),
      s.flow.length ? `<div class="pn-g">${s.flow.map(t => `<button class="pn-gh" data-act="pn-go" data-k="${esc(t.st)}">${PNF[M.by.get(t.st).num < s.num ? "u" : "d"]}<b>La suite du cours : ${esc(M.by.get(t.st).n)}</b></button>`).join("")}</div>` : ""]);
function pnSt(M, s){
  const J = M.src === "j", from = [...s.from].map(id => M.by.get(id).n), sub = J && s.root ? (s.num === 1 ? "Le départ" : "") : from.length ? `Depuis : ${esc(from.map((n, i) => i ? jLow(n) : n).join(", "))}` : s.rows.length || !J ? (s.num === 1 ? "Le départ" : "Un autre départ") : "";
  return `<section class="pn-s" data-id="${esc(s.id)}">
    <header class="pn-h"><h2>${esc(s.n)}</h2>${M.st.length > 1 ? `<button class="pn-m" data-act="pn-map" data-k="${esc(s.id)}" aria-label="Voir la carte du plan">${I.tjeu}</button>` : ""}${J ? `<button class="pn-e" data-act="jx-s" data-k="${s.k}" aria-label="Modifier « ${esc(s.n)} »">${I.pencil}</button>` : ""}</header>
    ${sub || s.sub ? `<p class="pn-u">${[s.sub ? esc(s.sub) : "", sub].filter(Boolean).join("<br>")}</p>` : ""}
    ${s.note ? `<p class="pn-note">${esc(s.note)}</p>` : ""}
    ${pnBlocs(M, s)}
    ${!s.rows.length && !J && !s.flow.length ? `<p class="pn-end">Le cours s'arrête ici : il ne montre pas de suite depuis cette position.</p>` : ""}
    ${J ? `${s.root && !s.rows.length ? `<p class="pn-end">Vous checkez, debout. Qu'est-ce que tu fais ?</p>` : ""}<div class="pn-add"><button class="jv-add" data-act="jx-add" data-k="${s.k}" data-v="moi">${I.add}${s.q ? "Ta réponse ?" : "Une option"}</button><button class="jv-add" data-act="jx-add" data-k="${s.k}" data-v="lui">${I.add}Une réaction</button></div>` : ""}</section>`;
}
/* Le plan entier. Téléphone : la carte puis les positions, l'une sous l'autre. PC : la carte reste à gauche, les positions défilent à droite. */
function pnHtml(M){
  const pc = pnPc(), W = pc ? 392 : Math.min(560, Math.round(view().clientWidth - parseFloat(getComputedStyle(view()).paddingLeft) * 2) || 358), key = M.src + (M.v?.id || P().jeuId), carte = M.st.length > 1, rx = M.st.some(s => s.rows.some(r => r.w !== "lui" && r.kids.length)), neuf = PN.key !== key; if (PN.key === "t") state.crfHide = false;
  PN.m = M; PN.cur = null; PN.key = key; PN.pc = pc; PN.w = innerWidth;
  return `<div class="pn${carte ? "" : " seul"}${neuf ? " neuf" : ""}" id="pn"><div class="pn-side"><div>${carte ? pnMap(M, W, M.st[0].id) : ""}
    <div class="pn-tools">${M.nO ? `<button class="chip" data-act="crf-hide" aria-pressed="${!!state.crfHide}">${I.eye}${state.crfHide ? "Tout montrer" : "Réviser"}</button>` : ""}${rx ? `<button class="chip" data-act="pn-rx" aria-pressed="${!!state.pnRx}">Réactions</button>` : ""}${M.nO ? `<button class="chip" data-act="dg-open">Driller</button>` : ""}${M.nQ ? `<button class="chip pn-miss" data-act="pn-miss">${M.nQ} sans réponse</button>` : ""}</div></div></div>
    <div class="pn-l" id="pn-l">${M.st.map(s => pnSt(M, s)).join("")}${M.root0 ? `<button class="pn-root" data-act="jx-add" data-k="${JROOT}" data-v="moi">${I.add}Depuis le début du combat</button>` : ""}</div>
    <button class="pn-ret" id="pn-ret" data-act="pn-back" hidden></button></div>`;
}
/* Après l'affichage : le repère, et l'endroit demandé (une position ouverte depuis une fiche, un ajout…) */
function pnAfter(){ PN.hov = null; /* la page vient d'être réécrite : la flèche survolée se rallume (4.9) */ requestAnimationFrame(() => { pnSpy(); const to = state.pnTo; state.pnTo = null; if (to) pnLand(to.st, to.o, true); }); pnRet(); }
/* Les noms sont mesurés : la carte se refait si la police arrive après, ou si la fenêtre change de largeur */
const pnRefait = () => { const m = $("#pn .pn-map"), M = PN.m; if (!m || !M) return; if (pnPc() !== PN.pc || Math.abs(innerWidth - PN.w) > 1) return render(); m.outerHTML = pnMap(M, m.offsetWidth, M.st[0].id); PN.cur = null; pnSpy(); };
document.fonts?.load?.("600 15px Geist").then(pnRefait).catch(() => {});
addEventListener("resize", () => { if ($("#pn")) { clearTimeout(PN.rz); PN.rz = setTimeout(() => { if ($("#pn") && Math.abs(innerWidth - PN.w) > 1) pnRefait(); }, 140); } });

/* ---------- Se repérer : le nom de la position reste en haut ; sur PC, elle s'allume dans la carte ---------- */
const pnTop = () => { const h = $("#pn-l .pn-h"); return h ? parseFloat(getComputedStyle(h).top) || 0 : 0; };
function pnSpy(){
  const box = $("#pn-l"); if (!box) return; const sc = scroller().getBoundingClientRect().top + pnTop(), L = [...box.querySelectorAll(".pn-s")]; let cur = null;
  L.forEach(e => { const r = e.getBoundingClientRect(), on = r.top < sc - 1 && r.bottom > sc + 60; if (e.firstElementChild.matches(".pn-h")) e.firstElementChild.classList.toggle("col", on); if (r.top <= sc + 130) cur = e.dataset.id; }); cur ||= L[0]?.dataset.id;
  const ret = $("#pn-ret"); if (ret && !ret.hidden && Date.now() > (PN.back?.t || 0) && Math.abs(scroller().scrollTop - (PN.back?.y ?? 0)) > innerHeight * 1.6) { PN.back = null; pnRet(); }
  if (cur === PN.cur || !PN.pc) return; PN.cur = cur; const M = $("#pn .pn-side .pn-map");
  M?.querySelectorAll(".pn-nd").forEach(b => { const me = b.dataset.k === cur; b.classList.toggle("ici", me); if (me) { b.setAttribute("aria-current", "true"); const s = b.closest(".pn-side"); if (b.offsetTop < s.scrollTop || b.offsetTop + b.offsetHeight > s.scrollTop + s.clientHeight - 80) s.scrollTo({top:b.offsetTop - s.clientHeight / 2, behavior:calm() ? "auto" : "smooth"}); } else b.removeAttribute("aria-current"); });
  M?.querySelectorAll(".pn-wi").forEach(g => g.classList.toggle("cur", g.dataset.a === cur));
}
document.addEventListener("scroll", e => { if (e.target?.id !== "scroller" || !$("#pn") || pnSpy.r) return; pnSpy.r = requestAnimationFrame(() => { pnSpy.r = 0; pnSpy(); }); }, {capture:true, passive:true});
const pnEl = id => [...($("#pn-l")?.querySelectorAll("[data-id]") || [])].find(e => e.dataset.id === id) || null;
/* Après un saut : de quoi revenir à l'option d'où l'on vient */
function pnRet(){ const b = $("#pn-ret"), z = PN.back, s = z && PN.m?.by.get(z.st); if (!b) return; b.hidden = !s; if (s) { b.innerHTML = `${I.back}<span>${esc(s.n)}</span>`; b.setAttribute("aria-label", `Revenir à : ${s.n}`); } }
/* Amener une position (ou une ligne) sous les yeux, et l'allumer un instant */
function pnLand(st, o, jump){
  const s = pnEl(st), r = o ? pnEl(o) : null, el = r || s, sc = scroller(); if (!el) return;
  const y = Math.max(0, el.getBoundingClientRect().top - sc.getBoundingClientRect().top + sc.scrollTop - (r ? sc.clientHeight * .3 : pnTop() + 2)); if (PN.back) { PN.back.y = y; PN.back.t = Date.now() + 1200; }
  sc.scrollTo({top:y, behavior:jump || calm() ? "auto" : "smooth"}); el.classList.remove("hl"); void el.offsetWidth; el.classList.add("hl"); setTimeout(() => el.classList.remove("hl"), 1500);
}
/* De retour d'une fiche : son option s'allume ; si on a changé de fiche en route, l'écran la suit */
function pnWas(o){ const e = pnEl(o), z = PN.m?.rows.get(o); if (!z) return; const r = e?.getBoundingClientRect(), s = scroller().getBoundingClientRect(); if (r && r.top > s.top + 50 && r.bottom < s.bottom - 90) { e.classList.add("hl"); setTimeout(() => e.classList.remove("hl"), 1500); } else pnLand(z.s.id, o, true); }
/* Redessiner une seule position, sans toucher au reste de l'écran */
function pnRedo(st){ const e = pnEl(st), M = PN.m, s = M?.by.get(st); if (!e || !s) return null; const t = document.createElement("template"); t.innerHTML = pnSt(M, s).trim(); const n = t.content.firstElementChild; e.replaceWith(n); frTypo(n); pnSpy(); return n; }
function pnGrow(el, open, done, h0 = 0){
  if (!el) return done?.(); if (calm() || !el.animate) return done?.(); const h = el.scrollHeight, K = [{height:h0 + "px", opacity:h0 ? 1 : 0}, {height:h + "px", opacity:1}]; el.style.overflow = "hidden";
  const a = el.animate(open ? K : K.reverse(), {duration:open ? 260 : 200, easing:"cubic-bezier(.3,.8,.3,1)", fill:open ? "none" : "forwards"}); a.onfinish = () => { el.style.overflow = ""; done?.(); };
}

/* ---------- Actions ---------- */
function pnClick(a, k, v, b){
  const M = PN.m; if (!M) return false;
  if (a === "pn-x") { const z = M.rows.get(k), el = b.closest(".pn-r"); if (!z || !el) return true; const O = pnOpen(), x = e => [...e.children].find(c => c.classList.contains("pn-x"));
    const swap = () => { const d = el.classList.contains("in") ? 1 : 0, g = !d && z.s.gr.find(g => g.rows.includes(z.r)), t = document.createElement("template"); t.innerHTML = pnRow(M, z.r, d, pnTit(g || null)).trim(); const n = t.content.firstElementChild; el.replaceWith(n); frTypo(n); return n; };
    if (pnHid(z.r)) { pnShow().add(k); const n = swap(); if (!calm()) n.querySelector(".pn-t").animate([{opacity:0, transform:"translateY(4px)"}, {opacity:1, transform:"none"}], {duration:220, easing:"ease-out"}); return true; }
    const f = document.activeElement === b, h0 = x(el)?.offsetHeight || 0, foc = n => { if (f) n.querySelector(".pn-b").focus({preventScroll:true}); };
    if (O.has(k)) { O.delete(k); if (state.pnRx) { foc(swap()); return true; } b.setAttribute("aria-expanded", "false"); el.classList.remove("open"); pnGrow(x(el), false, () => foc(swap())); }
    else { O.add(k); const n = swap(); foc(n); pnGrow(x(n), true, null, h0); }
    return true; }
  if (a === "pn-rx") { state.pnRx = !state.pnRx; const y = $("#pn-l").getBoundingClientRect().top, S = pnSeen(); render(); if (y < 0 && S) { const e = pnEl(S.id); if (e) scroller().scrollTop += e.getBoundingClientRect().top - S.y; } return true; }
  if (a === "pn-map") { openSheet(`<h2>Où aller</h2><div id="pn-mapbox"></div>`); const x = $("#pn-mapbox"); if (x) x.innerHTML = pnMap(M, Math.min(560, x.clientWidth), k); return true; }
  if (a === "pn-go" && M.src === "t") return atGo(k, v), true;
  if (a === "pn-go") { const from = b.closest(".pn-s"), row = b.closest(".pn-r"), top = row && M.rows.get(row.dataset.id)?.top.id, map = !!b.closest("#pn-mapbox"), deja = map ? $("#pn-mapbox .ici")?.dataset.k : null;
    if (map) closeSheet(); const src = from?.dataset.id || deja; PN.back = src && src !== k ? {st:src, o:top || b.closest(".pn-g")?.querySelector(".pn-r[data-id]")?.dataset.id || null} : null;
    if (typeof hap === "function") hap("tap"); pnLand(k, v || null); pnRet(); return true; }
  if (a === "pn-back") { const z = PN.back; PN.back = null; if (z) pnLand(z.st, z.o); pnRet(); return true; }
  if (a === "pn-miss") { const z = [...M.rows.values()].filter(x => x.r.q), S0 = M.st.filter(s => s.q), n = z.length + S0.length; if (!n) return true; const i = (PN.miss = ((PN.miss ?? -1) + 1) % n);
    if (i < z.length) { const {r, s, top} = z[i]; if (r !== top && !pnOpen().has(top.id)) { pnOpen().add(top.id); pnRedo(s.id); } pnLand(s.id, r.id); } else pnLand(S0[i - z.length].id); return true; }
  if (a === "pn-f") { if (M.src === "t") { state.atFrom = state.sub; state.crfFrom = null; } else state.crfFrom = k; go("ecole", `fiche:${k}:${+v || 0}`); return true; }
  return false;
}
/* La première ligne visible : montrer les réactions ne doit pas faire sauter la lecture */
const pnSeen = () => { const t = scroller().getBoundingClientRect().top + pnTop() + 60, e = [...($("#pn-l")?.querySelectorAll(".pn-r[data-id]:not(.in)") || [])].find(e => e.getBoundingClientRect().bottom > t); return e ? {id:e.dataset.id, y:e.getBoundingClientRect().top} : null; };
/* Sur PC, survoler une option allume sa flèche dans la carte */
document.addEventListener("pointerover", e => { if (e.pointerType !== "mouse" || !PN.pc || !PN.m) return; const l = $("#pn-l"); if (!l) return; const s = e.target.closest?.(".pn-s")?.dataset.id, r = e.target.closest?.(".pn-r[data-id]"), g = e.target.closest?.(".pn-g"), id = r && l.contains(r) ? PN.m.rows.get(r.dataset.id)?.top.id : g ? g.querySelector(".pn-gh[data-k]")?.dataset.k : ""; if (PN.hov === id) return; PN.hov = id;
  const to = new Set(PN.m.links.filter(x => x.a === s && (x.r === id || x.b === id)).map(x => x.b)), M = $("#pn .pn-side .pn-map"); if (!M) return; M.classList.toggle("hov", !!to.size); M.querySelectorAll(".pn-wi").forEach(w => w.classList.toggle("on", w.dataset.a === s && to.has(w.dataset.b))); M.querySelectorAll(".pn-nd").forEach(n => n.classList.toggle("on", to.has(n.dataset.k))); }, {passive:true});
