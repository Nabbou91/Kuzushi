/* ============================== LE PLAN (2.137) ==============================
   Un seul dessin pour le plan d'un cours et pour ton jeu (avant : « une étape », « tout le plan », « liste », et deux vues dans Mon jeu).
   Comme un plan de métro : chaque position a son numéro et sa couleur, repris partout où l'on y va.
   Comme un arbre de coups aux échecs : une ligne par option, qui se déplie sur place (ses réactions, ta réponse, la fiche).
   Rien à zoomer, rien à faire glisser. Sur PC, les positions se rangent en colonnes, de gauche à droite.
   Le modèle : {src, st:[{id, num, h (teinte), n, from, col, notes, rows:[{id, w:"moi"|"lui"|"dit"|"suite", n, cond, to:[{st, o}], fin, lv, fi, kids}]}]} */
"use strict";
const PN = {m:null, art:new WeakMap(), cur:null, raf:0, until:0};
const pnPc = () => matchMedia("(min-width:1000px)").matches; /* la même limite que dans styles.css */
const pnFold = () => state.pnF ||= new Set(), pnOpen = () => state.pnO ||= new Set(), pnShow = () => state.cxShow ||= new Set();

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
/* Pour les dessins de la page Mon jeu : relu seulement si les fiches ou leur état ont changé */
function pnCoursLu(v){ const k = v.ch.length + "|" + v.ch.map((c, i) => vkStatus(fkey(v, i))[0]).join(""), c = PN.art.get(v.ch); if (c?.k === k) return c.M; const M = pnCours(v); PN.art.set(v.ch, {k, M}); return M; }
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
/* Numéros, teintes (du violet au vert, dans l'ordre), par où l'on arrive, colonnes sur PC */
function pnFin(M){
  const n = M.st.length; M.by = new Map(M.st.map(s => [s.id, s])); M.rows = new Map(); M.links = []; M.nO = M.nR = M.nQ = 0;
  M.st.forEach((s, i) => { s.num = i + 1; s.h = Math.round(285 - (n > 1 ? i / (n - 1) : 0) * 135); s.from = new Set(); });
  const walk = (s, top, r, w) => { M.rows.set(r.id, {r, s, top}); if (r.w === "moi" && (r === top || (M.src === "j" && !w))) M.nO++; if (r.w === "lui") M.nR++; if (r.q) M.nQ++;
    r.to = r.to.filter(t => M.by.has(t.st)); r.to.forEach(t => { if (t.st !== s.id) { M.by.get(t.st).from.add(s.id); M.links.push({a:s.id, b:t.st, r:top.id, w:r === top ? r.w : w || r.w}); } });
    r.kids.forEach(k => walk(s, top, k, r.w === "lui" ? "lui" : w)); };
  M.st.forEach(s => { s.rows.forEach(r => walk(s, r, r, "")); s.flow = s.flow.filter(t => M.by.has(t.st)); s.flow.forEach(t => { M.by.get(t.st).from.add(s.id); M.links.push({a:s.id, b:t.st, r:null, w:"moi"}); }); if (s.q) M.nQ++; });
  /* colonnes (PC) : une position se range après toutes celles qui y mènent ; un retour en arrière ne compte pas, un autre départ se range juste avant sa suite */
  const O = new Map(M.st.map(s => [s.id, [...new Set(M.links.filter(l => l.a === s.id).map(l => l.b))]])), done = new Set(), way = new Set(), topo = [];
  const visit = id => { way.add(id); O.set(id, O.get(id).filter(b => { if (way.has(b)) return false; if (!done.has(b)) visit(b); return true; })); way.delete(id); done.add(id); topo.unshift(id); };
  M.st.filter(s => !s.from.size).concat(M.st).forEach(s => { if (!done.has(s.id)) visit(s.id); });
  M.st.forEach(s => { s.col = 0; }); topo.forEach(id => O.get(id).forEach(b => { const s = M.by.get(b); s.col = Math.max(s.col, M.by.get(id).col + 1); }));
  M.st.forEach(s => { if (!s.from.size && O.get(s.id).length) s.col = Math.max(0, Math.min(...O.get(s.id).map(b => M.by.get(b).col)) - 1); });
  return M;
}

/* ---------- L'affiche : chaque position est un rond, chaque option un tentacule ----------
   Il va jusqu'à la position où l'option mène ; une option qui finit le travail se dresse, le bout vert. En orange : c'est sa réaction qui t'y emmène. */
function pnTent(p0, c1, c2, p1, w0, w1){
  const A = [], B = [], N = 26, at = (t, k) => { const u = 1 - t; return u * u * u * p0[k] + 3 * u * u * t * c1[k] + 3 * u * t * t * c2[k] + t * t * t * p1[k]; };
  for (let i = 0; i <= N; i++) { const t = i / N, e = .01, dx = at(Math.min(1, t + e), 0) - at(Math.max(0, t - e), 0), dy = at(Math.min(1, t + e), 1) - at(Math.max(0, t - e), 1), L = Math.hypot(dx, dy) || 1, w = (w0 + (w1 - w0) * t) / 2, x = at(t, 0), y = at(t, 1);
    A.push(`${(x - dy / L * w).toFixed(1)},${(y + dx / L * w).toFixed(1)}`); B.unshift(`${(x + dy / L * w).toFixed(1)},${(y - dx / L * w).toFixed(1)}`); }
  return `M${A.join("L")}L${B.join("L")}Z`;
}
function pnArt(M, W, H, o = {}){
  const n = M.st.length, r = o.r || 13, pad = o.pad || r + 9, gap = n > 1 ? Math.min(o.max || 118, Math.max(o.min || 0, (W - pad * 2) / (n - 1))) : 0, tw = Math.max(o.left ? 0 : W, pad * 2 + gap * (n - 1)), x0 = (tw - gap * (n - 1)) / 2, y = H - r - 5, id = "pa" + (pnArt.n = (pnArt.n || 0) + 1);
  const X = {}; M.st.forEach((s, i) => X[s.id] = x0 + i * gap); const top = y - r - 4, defs = [], back = [], front = [];
  const col = s => `oklch(var(--pnl) var(--pnk) ${s.h})`, seen = new Map();
  M.links.forEach(l => { const k = l.a + ">" + l.b + (l.w === "lui" ? "!" : ""); seen.set(k, {...l, c:(seen.get(k)?.c || 0) + 1}); });
  [...seen.values()].sort((a, b) => Math.abs(X[b.a] - X[b.b]) - Math.abs(X[a.a] - X[a.b])).forEach((l, i) => { const a = X[l.a], b = X[l.b], d = Math.abs(a - b), h = Math.min(top, 26 + d * .62) * 1.3, lui = l.w === "lui";
    if (!lui) defs.push(`<linearGradient id="${id}-${i}" gradientUnits="userSpaceOnUse" x1="${a}" x2="${b}" y1="0" y2="0"><stop offset=".1" stop-color="${col(M.by.get(l.a))}"/><stop offset=".9" stop-color="${col(M.by.get(l.b))}"/></linearGradient>`);
    back.push(`<path class="pa-l${lui ? " lui" : ""}" style="--i:${i}" fill="${lui ? "var(--warn)" : `url(#${id}-${i})`}" d="${pnTent([a, y - r + 3], [a, y - r - h], [b, y - r - h], [b, y - r - 1], lui ? 3.4 : Math.min(9, 4.4 + l.c * 1.2), 1.8)}"/>`); });
  M.st.forEach((s, i) => { const F = s.rows.filter(z => z.w === "moi" && !z.to.length), k = F.length, sp = Math.min(gap || 60, 46) * .4; if (!k) return;
    F.forEach((z, m) => { const q = k === 1 ? .35 * (i % 2 ? -1 : 1) : m / (k - 1) * 2 - 1, x = X[s.id], tx = x + q * sp, ty = y - r - Math.min(top - 4, (o.tip || 34) - Math.abs(q) * 11);
      front.push(`<path class="pa-f" style="--i:${i}" fill="${col(s)}" d="${pnTent([x + q * r * .5, y - r + 4], [x + q * r * .5, y - r - 12], [tx - q * 5, ty + 12], [tx, ty], 3.8, 1.5)}"/><circle class="pa-t${z.fin ? "" : " nf"}" cx="${tx.toFixed(1)}" cy="${ty.toFixed(1)}" r="2.5"/>`); }); });
  const dots = M.st.map(s => `<g class="pa-s" data-st="${esc(s.id)}"><circle cx="${X[s.id]}" cy="${y}" r="${r}" fill="${col(s)}"/>${r > 9 ? `<text x="${X[s.id]}" y="${y}" dy=".36em" font-size="${r}">${s.num}</text>` : ""}</g>`).join("");
  return {w:tw, y, r, X, svg:`<svg class="pa" viewBox="0 0 ${tw} ${H}" width="${tw}" height="${H}" aria-hidden="true"><defs>${defs.join("")}</defs>${back.join("")}${front.join("")}${dots}</svg>`};
}

/* ---------- Les lignes ---------- */
const pnNum = (M, t, cls = "") => { const s = M.by.get(t.st); return s ? `<button class="pn-p${cls}" style="--hu:${s.h}" data-act="pn-go" data-k="${esc(s.id)}"${t.o ? ` data-v="${esc(t.o)}"` : ""} aria-label="Aller à : ${esc(s.n)}"><i>${s.num}</i></button>` : ""; };
const pnHid = r => !!state.crfHide && r.w === "moi" && !pnShow().has(r.id);
/* Ce qu'une ligne repliée laisse voir : sa situation, son nom, où elle mène, et combien de réactions attendent dessous */
function pnRow(M, r, d = 0){
  const open = pnOpen().has(r.id), hid = pnHid(r), lui = r.w === "lui", J = M.src === "j", nrx = r.kids.filter(k => k.w === "lui").length, nk = r.kids.length - nrx;
  const via = lui || hid ? [] : r.kids.filter(k => k.w === "lui").flatMap(k => k.kids.flatMap(x => x.to)).concat(r.kids.filter(k => k.w === "lui").flatMap(k => k.to)).filter((t, i, L) => !r.to.some(z => z.st === t.st) && L.findIndex(z => z.st === t.st) === i && M.rows.get(r.id)?.s.id !== t.st);
  const where = r.to.map(t => t.o ? "" : M.by.get(t.st).n).filter(Boolean).join(" ou "), dest = where ? `<span class="pn-go">→ ${esc(where)}</span>` : r.fin && !hid ? `<span class="pn-fin">✓ ${esc(r.fin)}</span>` : "";
  const more = lui || open ? "" : (nrx ? `<span class="pn-rx" title="${pl(nrx, "réaction")}"><i></i>${nrx}<span class="vh"> ${nrx > 1 ? "réactions" : "réaction"}</span></span>` : "") + (J && nk ? `<span class="pn-sx">puis ${pl(nk, "suite")}</span>` : "");
  const plain = r.txt || r.w === "dit" || (r.w === "suite") || (d && !J), tap = hid || !plain;
  const name = hid ? `<b class="pn-q">Tu fais quoi ?</b>` : lui ? `<b><em>S'il</em> ${esc(r.n)}</b>` : r.w === "moi" && d ? `<b><em>Toi :</em> ${esc(jLow(r.n))}</b>` : r.w === "suite" ? `<b><em>Ensuite :</em> ${esc(jLow(r.n))}</b>` : `<b>${esc(r.n)}</b>`;
  const inner = `<i class="pn-n ${r.lv || ""}"${r.lv && VST[r.lv] ? ` title="${esc(VST[r.lv][0])}"` : ""}></i><span class="pn-t">${r.cond ? `<small class="pn-c">${esc(r.cond)}</small>` : ""}${name}${dest || more ? `<small class="pn-d">${dest}${more}</small>` : ""}${r.lv && VST[r.lv] ? `<span class="vh">${esc(VST[r.lv][0])}</span>` : ""}</span>`;
  const ask = r.q ? `<button class="pn-ask" data-act="jx-add" data-k="${r.node}" data-v="moi">Ta réponse ?</button>` : "";
  return `<div class="pn-r ${r.w}${open ? " open" : ""}${d ? " in" : ""}${hid ? " hid" : ""}" data-id="${esc(r.id)}">
    ${tap ? `<button class="pn-b" data-act="pn-x" data-k="${esc(r.id)}"${hid ? "" : ` aria-expanded="${open}"`}>${inner}</button>` : `<div class="pn-b">${inner}</div>`}
    <span class="pn-ps">${ask}${r.to.map(t => pnNum(M, t)).join("")}${open ? "" : via.map(t => pnNum(M, t, " lui")).join("")}</span>
    ${lui && r.kids.length ? `<div class="pn-kids">${r.kids.map(k => pnRow(M, k, d + 1)).join("")}</div>` : ""}
    ${open && !hid ? pnX(M, r, d) : ""}</div>`;
}
function pnX(M, r, d = 0){
  const J = M.src === "j", v = r.fi && vidOf(r.fi[0]), c = v?.ch[r.fi[1]], idee = r.idee || (J && c?.idee ? String(crTx(c.idee)) : ""), t = !J && c && typeof techOfFiche === "function" ? techOfFiche(v, r.fi[1]) : null, inJ = t && jPlaced(t.id);
  const acts = [c ? `<button class="btn sm pn-f" data-act="pn-f" data-k="${esc(v.id)}" data-v="${r.fi[1]}">${I.play}La fiche</button>` : "",
    J && r.node ? `<button class="btn sm sec" data-act="jx-add" data-k="${r.node}" data-v="${r.w === "lui" ? "moi" : "lui"}">${I.add}${r.w === "lui" ? "Une réponse" : "S'il réagit"}</button>` : "",
    J && r.node && r.w === "moi" ? `<button class="btn sm sec" data-act="jx-add" data-k="${r.node}" data-v="moi">${I.add}La suite</button>` : "",
    J ? `<button class="btn sm sec pn-ed" data-act="jx-e" data-k="${r.e}">${I.pencil}Modifier</button>` : "",
    !J && c ? inJ ? `<span class="pn-in">${I.check}Dans ton jeu</span>` : `<button class="btn sm sec" data-act="jx-placef" data-k="${esc(v.id)}" data-v="${r.fi[1]}">${I.add}Mon jeu</button>` : ""].filter(Boolean).join("");
  return `<div class="pn-x"><div class="pn-xi">${idee ? `<p class="pn-i">${esc(idee)}</p>` : ""}${r.w === "lui" ? "" : r.kids.map(k => pnRow(M, k, d + 1)).join("")}${acts ? `<div class="pn-a">${acts}</div>` : ""}</div></div>`;
}
function pnSt(M, s){
  const J = M.src === "j", his = J && s.q, fold = pnFold().has(s.id), outs = [...new Set(M.links.filter(l => l.a === s.id && l.b !== s.id).map(l => l.b))], hisN = s.rows.filter(r => r.w === "lui").length, mine = s.rows.length - hisN;
  const from = [...s.from], sub = from.length ? `<span class="pn-from">depuis ${from.map(id => pnNum(M, {st:id}, " mini")).join("")}</span>` : s.rows.length || !J ? (s.num === 1 && (s.root || J) ? "Départ" : "Autre départ") : "";
  const cnt = [mine ? pl(mine, "option") : "", hisN ? pl(hisN, "réaction") : ""].filter(Boolean).join(" · ");
  return `<section class="pn-s${fold ? " fold" : ""}" data-id="${esc(s.id)}" style="--hu:${s.h}">
    <header class="pn-h"><button class="pn-hb" data-act="pn-fold" data-k="${esc(s.id)}" aria-expanded="${!fold}"><i class="pn-o">${s.num}</i><span><b>${esc(s.n)}</b></span></button>
      ${fold ? outs.length ? `<span class="pn-ps">${outs.map(id => pnNum(M, {st:id})).join("")}</span>` : "" : J ? `<button class="pn-e" data-act="jx-s" data-k="${s.k}" aria-label="Modifier « ${esc(s.n)} »">${I.pencil}</button>` : ""}
      <p class="pn-u">${[sub, s.sub && !fold ? esc(s.sub) : "", fold && cnt ? `<span class="k">${cnt}</span>` : ""].filter(Boolean).join(" · ")}</p></header>
    ${fold ? "" : `<div class="pn-c0"><div>
      ${s.note ? `<p class="pn-note">${esc(s.note)}</p>` : ""}
      ${s.notes.map(z => `<div class="pn-r base"><button class="pn-b" data-act="pn-f" data-k="${esc(M.v.id)}" data-v="${z.i}"><i class="pn-n"></i><span class="pn-t"><small class="pn-c">La base</small><b>${esc(z.n)}</b></span></button>${I.chev}</div>`).join("")}
      ${s.rows.map(r => pnRow(M, r)).join("")}
      ${s.flow.length ? `<div class="pn-r suite"><div class="pn-b"><i class="pn-n"></i><span class="pn-t"><b>La suite du cours</b><small class="pn-d"><span class="pn-go">→ ${esc(s.flow.map(t => M.by.get(t.st).n).join(" ou "))}</span></small></span></div><span class="pn-ps">${s.flow.map(t => pnNum(M, t)).join("")}</span></div>` : ""}
      ${!s.rows.length && !J && !s.flow.length ? `<p class="pn-end">Le cours s'arrête ici : il ne montre pas de suite depuis cette position.</p>` : ""}
      ${J ? `${s.root && !s.rows.length ? `<p class="pn-end">Vous checkez, debout. Qu'est-ce que tu fais ?</p>` : ""}<div class="pn-add"><button class="jv-add" data-act="jx-add" data-k="${s.k}" data-v="moi">${I.add}${his ? "Ta réponse ?" : "Une option"}</button><button class="jv-add" data-act="jx-add" data-k="${s.k}" data-v="lui">${I.add}Une réaction</button></div>` : ""}</div></div>`}</section>`;
}
/* Le plan entier : l'affiche, les deux réglages, les positions, et la ligne des numéros qui prend le relais en bas quand on descend */
function pnHtml(M){
  const W = Math.round(Math.min(view().clientWidth - parseFloat(getComputedStyle(view()).paddingLeft) * 2, 1180)) || 358, A = pnArt(M, W, 132, {min:40, tip:42, left:pnPc()}), key = M.src + (M.v?.id || P().jeuId), neuf = PN.key !== key, pc = pnPc(), cols = pc ? Math.max(0, ...M.st.map(s => s.col)) + 1 : 1, all = pnFold().size >= M.st.length && M.st.length > 0;
  const hit = M.st.map(s => `<button class="pa-b" style="left:${A.X[s.id] - 20}px;top:${A.y - 22}px" data-act="pn-go" data-k="${esc(s.id)}" aria-label="${s.num} : ${esc(s.n)}"></button>`).join("");
  PN.m = M; PN.cur = null; PN.key = key; PN.pc = pc;
  return `<div class="pn" id="pn">${M.st.length > 1 ? `<div class="pn-art${neuf ? " neuf" : ""}" id="pn-art"><div style="width:${A.w}px">${A.svg}${hit}</div></div>` : ""}
    <div class="pn-tools"><button class="chip" data-act="crf-hide" aria-pressed="${!!state.crfHide}">${I.eye}${state.crfHide ? "Tout montrer" : "Réviser"}</button>${M.st.length > 1 ? `<button class="chip" data-act="pn-all" data-v="${all ? 0 : 1}">${all ? "Tout déplier" : "Tout replier"}</button>` : ""}${M.nQ ? `<button class="chip pn-miss" data-act="pn-miss">${M.nQ} sans réponse</button>` : ""}</div>
    <div class="pn-l" id="pn-l" style="--cols:${cols}"><svg class="pn-w" aria-hidden="true"></svg>${Array.from({length:cols}, (_, c) => `<div class="pn-col">${M.st.filter(s => !pc || s.col === c).map(s => pnSt(M, s)).join("")}</div>`).join("")}${M.root0 ? `<button class="pn-root" data-act="jx-add" data-k="${JROOT}" data-v="moi">${I.add}Depuis le début du combat</button>` : ""}</div>
    ${M.st.length > 1 ? `<div class="pn-dock" id="pn-dock" inert><button class="pn-back" data-act="pn-back" hidden aria-label="Revenir où j'étais">${I.back}</button><div class="pn-line">${M.st.map(s => pnNum(M, {st:s.id})).join("")}</div></div><i class="pn-fade"></i>` : ""}</div>`;
}
/* Après l'affichage : les fils, le repère, et l'endroit demandé (une position ouverte depuis une fiche, un ajout…) */
function pnAfter(){
  requestAnimationFrame(() => { pnDraw(); pnSpy(); const to = state.pnTo; state.pnTo = null; if (to) pnLand(to.st, to.o, true); }); setTimeout(pnDraw, 260);
  document.fonts?.ready?.then(pnDraw);
}

/* ---------- Les fils : d'une option à la position où elle mène ---------- */
function pnDraw(){
  const box = $("#pn-l"), M = PN.m, svg = box?.querySelector(".pn-w"); if (!svg || !M) return;
  const pc = getComputedStyle(box).display === "grid", B = box.getBoundingClientRect(), ox = B.left - box.scrollLeft, S = new Map();
  box.querySelectorAll(".pn-s").forEach(e => { const r = e.getBoundingClientRect(), h = e.querySelector(".pn-o").getBoundingClientRect(); S.set(e.dataset.id, {l:r.left - ox, r:r.right - ox, y:h.top + h.height / 2 - B.top}); });
  const P = [...box.querySelectorAll(".pn-ps>.pn-p")].map(b => { const r = b.firstElementChild.getBoundingClientRect(), s = b.closest(".pn-s").dataset.id, row = b.closest(".pn-r"); return {a:s, b:b.dataset.k, lui:b.classList.contains("lui") || !!row?.closest(".pn-r.lui"), id:row?.dataset.id || "", x:r.right - ox, y:r.top + r.height / 2 - B.top}; }).filter(p => p.a !== p.b && S.has(p.b));
  let out = "";
  if (pc) out = P.map(p => { const A = S.get(p.a), D = S.get(p.b), x1 = p.x + 1, fw = D.l > A.r, x2 = fw ? D.l - 7 : D.r + 7, k = fw ? Math.max(46, (x2 - A.r) * .55) : 54;
    return pnWire(M, p, fw ? `M${x1},${p.y}H${A.r}C${A.r + k},${p.y} ${x2 - k},${D.y} ${x2},${D.y}` : `M${x1},${p.y}H${A.r}C${A.r + k},${p.y} ${x2 + k},${D.y} ${x2},${D.y}`, x2, D.y, fw ? 1 : -1); }).join("");
  else {
    /* un couloir par position d'arrivée, à droite des cartes ; deux couloirs qui ne se croisent pas partagent la même place */
    const G = new Map(); P.forEach(p => { (G.get(p.b) || G.set(p.b, []).get(p.b)).push(p); });
    const L = [...G].map(([b, ps]) => { const ys = [S.get(b).y, ...ps.map(p => p.y)]; return {b, ps, y0:Math.min(...ys), y1:Math.max(...ys)}; }).sort((a, b) => (a.y1 - a.y0) - (b.y1 - b.y0)), lanes = [];
    L.forEach(g => { let k = lanes.findIndex(z => z.every(q => q.y1 + 16 < g.y0 || q.y0 - 16 > g.y1)); if (k < 0) k = lanes.push([]) - 1; lanes[k].push(g); g.k = Math.min(k, 4); });
    const n = Math.min(5, lanes.length), was = +box.dataset.ln || 0; if (n > was) { box.dataset.ln = n; box.style.setProperty("--ln", n); return pnDraw(); }
    out = L.map(g => { const D = S.get(g.b), x = D.r + 9 + g.k * 7; return g.ps.map((p, i) => { const s = Math.sign(D.y - p.y) || 1, r = Math.min(7, Math.abs(D.y - p.y) / 2);
      return pnWire(M, p, `M${p.x + 1},${p.y}H${x - r}Q${x},${p.y} ${x},${p.y + s * r}V${D.y - s * r}Q${x},${D.y} ${x - r},${D.y}H${D.r + 7}`, i ? 0 : D.r + 7, D.y, -1); }).join(""); }).join("");
  }
  svg.setAttribute("width", pc ? box.scrollWidth : B.width); svg.setAttribute("height", box.scrollHeight); svg.innerHTML = out;
}
const pnWire = (M, p, d, ax, ay, dir) => `<g class="pn-wi${p.lui ? " lui" : ""}${Math.abs(M.by.get(p.a).num - M.by.get(p.b).num) > 2 ? " far" : ""}" style="--hu:${M.by.get(p.b).h}" data-r="${esc(p.id)}" data-a="${esc(p.a)}" data-b="${esc(p.b)}"><path d="${d}" pathLength="1"/>${ax ? `<path class="ar" d="M${ax + dir * 6},${ay}L${ax - dir * 1.5},${ay - 4.6}V${ay + 4.6}Z"/>` : ""}</g>`;
/* Pendant qu'une ligne se déplie, les fils suivent */
function pnFlow(ms = 280){ PN.until = performance.now() + ms; if (PN.raf) return; const step = () => { pnDraw(); PN.raf = performance.now() < PN.until ? requestAnimationFrame(step) : 0; }; PN.raf = requestAnimationFrame(step); }
addEventListener("resize", () => { if ($("#pn")) { clearTimeout(PN.rz); PN.rz = setTimeout(() => { const l = $("#pn-l"); if (l && pnPc() !== PN.pc) return render(); if (l) { l.dataset.ln = 0; l.style.removeProperty("--ln"); pnDraw(); } }, 120); } });

/* ---------- Se repérer : la position à l'écran s'allume, la ligne des numéros prend le relais de l'affiche ---------- */
function pnSpy(){
  const box = $("#pn-l"), dock = $("#pn-dock"); if (!box || !dock) return; const sc = scroller().getBoundingClientRect(), mid = sc.top + sc.height * .38;
  let cur = null, best = -1e9; box.querySelectorAll(".pn-s").forEach(e => { const t = e.getBoundingClientRect().top; if (t <= mid && t > best) { best = t; cur = e.dataset.id; } });
  const art = $("#pn-art")?.getBoundingClientRect(), end = box.getBoundingClientRect().bottom, on = !!art && art.bottom < sc.top + 40 && end > sc.top + 160;
  if (dock.classList.contains("on") !== on) { dock.classList.toggle("on", on); dock.inert = !on; }
  if (cur === PN.cur) return; PN.cur = cur;
  dock.querySelectorAll(".pn-line .pn-p").forEach(b => { const me = b.dataset.k === cur; b.classList.toggle("cur", me); if (me) { b.setAttribute("aria-current", "true"); const l = b.parentElement; l.scrollTo({left:b.offsetLeft - l.clientWidth / 2 + 20, behavior:calm() ? "auto" : "smooth"}); } else b.removeAttribute("aria-current"); });
}
document.addEventListener("scroll", e => { if (e.target?.id !== "scroller" || !$("#pn") || pnSpy.r) return; pnSpy.r = requestAnimationFrame(() => { pnSpy.r = 0; pnSpy(); }); }, {capture:true, passive:true});
const pnEl = id => [...($("#pn-l")?.querySelectorAll("[data-id]") || [])].find(e => e.dataset.id === id) || null;
/* Amener une position (ou une ligne) sous les yeux, et l'allumer un instant */
function pnLand(st, o, jump){
  if (pnFold().delete(st)) pnRedo(st); const s = pnEl(st), r = o ? pnEl(o) : null, el = r || s, sc = scroller(); if (!el) return;
  const y = el.getBoundingClientRect().top - sc.getBoundingClientRect().top + sc.scrollTop - (r ? sc.clientHeight * .3 : (parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--safe-t")) || 0) + 62);
  sc.scrollTo({top:Math.max(0, y), behavior:jump || calm() ? "auto" : "smooth"}); const l = $("#pn-l"); if (l.scrollWidth > l.clientWidth + 4) l.scrollTo({left:s.offsetLeft - 60, behavior:jump || calm() ? "auto" : "smooth"});
  el.classList.remove("hl"); void el.offsetWidth; el.classList.add("hl"); setTimeout(() => el.classList.remove("hl"), 1500);
}
/* De retour d'une fiche : son option s'allume ; si on a changé de fiche en route, l'écran la suit */
function pnWas(o){ const e = pnEl(o), z = PN.m?.rows.get(o); if (!z) return; const r = e?.getBoundingClientRect(), s = scroller().getBoundingClientRect(); if (r && r.top > s.top + 50 && r.bottom < s.bottom - 90) { e.classList.add("hl"); setTimeout(() => e.classList.remove("hl"), 1500); } else pnLand(z.s.id, o, true); }
/* Redessiner une seule position, sans toucher au reste de l'écran */
function pnRedo(st){ const e = pnEl(st), M = PN.m, s = M?.by.get(st); if (!e || !s) return null; const t = document.createElement("template"); t.innerHTML = pnSt(M, s).trim(); const n = t.content.firstElementChild; e.replaceWith(n); frTypo(n); pnDraw(); return n; }
function pnGrow(el, open, done){
  if (!el) return done?.(); if (calm() || !el.animate) { done?.(); return pnDraw(); } const h = el.scrollHeight, K = [{height:"0px", opacity:0}, {height:h + "px", opacity:1}]; el.style.overflow = "hidden"; pnFlow(300);
  const a = el.animate(open ? K : K.reverse(), {duration:open ? 260 : 200, easing:"cubic-bezier(.3,.8,.3,1)", fill:open ? "none" : "forwards"}); a.onfinish = () => { el.style.overflow = ""; done?.(); pnDraw(); };
}

/* ---------- Actions ---------- */
function pnClick(a, k, v, b){
  const M = PN.m; if (!M) return false;
  if (a === "pn-x") { const z = M.rows.get(k), el = b.closest(".pn-r"); if (!z || !el) return true; const O = pnOpen();
    const swap = () => { const d = el.classList.contains("in") ? 1 : 0, t = document.createElement("template"); t.innerHTML = pnRow(M, z.r, d).trim(); const n = t.content.firstElementChild; el.replaceWith(n); frTypo(n); pnDraw(); return n; };
    if (pnHid(z.r)) { pnShow().add(k); const n = swap(); if (!calm()) n.querySelector(".pn-t").animate([{opacity:0, transform:"translateY(4px)"}, {opacity:1, transform:"none"}], {duration:220, easing:"ease-out"}); return true; }
    if (O.has(k)) { O.delete(k); b.setAttribute("aria-expanded", "false"); el.classList.remove("open"); const f = document.activeElement === b; pnGrow([...el.children].find(e => e.classList.contains("pn-x")), false, () => { const n = swap(); if (f) n.querySelector(".pn-b").focus({preventScroll:true}); }); }
    else { O.add(k); const f = document.activeElement === b, n = swap(); if (f) n.querySelector(".pn-b").focus({preventScroll:true}); pnGrow([...n.children].find(e => e.classList.contains("pn-x")), true); }
    return true; }
  if (a === "pn-fold") { const F = pnFold(), e = pnEl(k); if (F.has(k)) { F.delete(k); pnGrow(pnRedo(k)?.querySelector(".pn-c0"), true); } else pnGrow(e?.querySelector(".pn-c0"), false, () => { F.add(k); pnRedo(k); }); return true; }
  if (a === "pn-all") { state.pnF = new Set(+v ? M.st.map(s => s.id) : []); state.pnO = new Set(); render(); return true; }
  if (a === "pn-go") { const from = b.closest(".pn-s"), row = b.closest(".pn-r"), top = row && M.rows.get(row.dataset.id)?.top.id;
    if (from && from.dataset.id !== k) { PN.back = {st:from.dataset.id, o:top || null}; const bk = $("#pn-dock .pn-back"); if (bk) { bk.hidden = false; bk.style.setProperty("--hu", M.by.get(PN.back.st).h); } }
    const w = [...($("#pn-l")?.querySelectorAll(".pn-wi") || [])].find(g => g.dataset.b === k && row && g.dataset.r === row.dataset.id); if (w) { w.parentNode.append(w); w.classList.add("go"); setTimeout(() => w.classList.remove("go"), 1400); }
    if (typeof hap === "function") hap("tap"); pnLand(k, v || null); return true; }
  if (a === "pn-back") { const z = PN.back; PN.back = null; b.hidden = true; if (z) pnLand(z.st, z.o); return true; }
  if (a === "pn-miss") { const z = [...M.rows.values()].filter(x => x.r.q), S0 = M.st.filter(s => s.q), n = z.length + S0.length; if (!n) return true; const i = (PN.miss = ((PN.miss ?? -1) + 1) % n);
    if (i < z.length) { const {r, s, top} = z[i]; if (r !== top && !pnOpen().has(top.id)) { pnOpen().add(top.id); pnFold().delete(s.id); pnRedo(s.id); } pnLand(s.id, r.id); } else pnLand(S0[i - z.length].id); return true; }
  if (a === "pn-f") { state.crfFrom = k; go("ecole", `fiche:${k}:${+v || 0}`); return true; }
  return false;
}
/* Sur PC, survoler une option allume son fil */
document.addEventListener("pointerover", e => { if (e.pointerType !== "mouse" || !PN.m) return; const l = $("#pn-l"); if (!l) return; const r = e.target.closest?.(".pn-r[data-id]"), id = r && l.contains(r) ? PN.m.rows.get(r.dataset.id)?.top.id : ""; if (PN.hov === id) return; PN.hov = id;
  l.classList.toggle("hov", !!id && !!l.querySelector(`.pn-wi[data-r="${CSS.escape(id)}"]`)); l.querySelectorAll(".pn-wi").forEach(g => g.classList.toggle("on", !!id && g.dataset.r === id)); }, {passive:true});
