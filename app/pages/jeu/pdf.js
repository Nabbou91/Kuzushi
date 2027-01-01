/* Tako · pages/jeu/pdf.js
   Le plan d'un cours en PDF, fabriqué sur le téléphone. */
"use strict";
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
function crfPdfHasNL(v){ try { return /[^\x00-\xff]/.test(JSON.stringify(v)); } catch { return false; } }
function crfPdfPreview(v, mode){
  const k = [v.id, mode, JSON.stringify(crfMarksRead(v.id)), v.ch?.length, !!state.crfPdfFull, CRF_F.ready].join("|"), c = crfPdfPreview.c ||= {};
  if (c.k === k) return c.t;
  if (crfPdfHasNL(v) && !CRF_F.ready) { crfFontLoad().then(ok => { if (ok) { crfPdfPreview.c = {}; const e = document.getElementById("cf-pdfprev"); if (e && e.isConnected && state.crf && vidOf(state.crf) === v) e.textContent = crfPdfPreview(v, state.crfPdfMode || "full"); } }); }
  const m = {}; try { crfPdf(v, {mode, meta:m, full:!!state.crfPdfFull}); } catch { return ""; }
  c.k = k; c.t = `Aperçu : ${pl(m.pages, "page")} · ${m.plan} de plan` + (m.som ? ` · sommaire` : "") + (m.annex ? ` · ${m.annex} d'annexe` : "") + (m.links ? ` · ${m.links} de liens` : "") + (state.crfPdfFull && m.annex ? ` · fiches complètes` : "");
  return c.t;
}
/* Un vrai PDF écrit sur le téléphone : aucune impression navigateur, aucun service extérieur.
   2.87 : sommaire, liens cliquables, annexe compacte sur deux colonnes, repères de coupe et liste des liens. */
/* 2.90 : police du PDF pour les caracteres non latins (japonais, cyrillique, grec, latin etendu).
   Le fichier pdf-police.js n'est charge que si un PDF en a besoin. Le repere TrueType est lu a la demande. */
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
    const s = document.createElement("script"); s.src = "app/pages/jeu/pdf-police.js" + (typeof VERSION !== "undefined" ? "?v=" + VERSION : ""); s.async = true;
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
          secP("L'essentiel", c.ctrl);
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
quand("plan-coche", () => { crfPdfPreview.c = {}; });
