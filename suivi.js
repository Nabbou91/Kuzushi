/* Kuzushi · suivi (2.142) : les courbes qui se lisent au doigt, la page Progrès, la page d'un mouvement, le calendrier,
   le bilan du mois et la page Forme.
   Règle : la phrase d'abord (« 9 mouvements montent »), le dessin ensuite, et le détail seulement si on touche. */
"use strict";

/* ============================== LES COURBES ==============================
   Un seul composant pour tous les dessins. La grande valeur est au-dessus : le doigt posé sur le dessin la fait avancer d'un point
   à l'autre (rien n'est caché dessous), et elle revient à aujourd'hui quand on le lève. Au clavier : ← et →.
   crv(id, s) rend le bloc pendant l'écriture de la page ; crvAll(), appelé par render(), dessine à la vraie largeur.
   s = {h, label, big:[valeur, unité], sub, keys?, pts:[{x, y, big, sub}], raw?, goal?:{y, t}, to?:{x, y}, x0?, d0}   une courbe dans le temps
     ou {h, label, big, sub, keys?, cols:[{v:[[n, couleur]…], big, sub, l}], ref?:{y, t}, u, n?}                        des colonnes empilées ; n : leur nombre, sinon 8 places au moins */
const CRV = {};
const crvN = s => (s.pts || s.cols).length, crvB = ([v, u]) => esc(v) + (u ? `<small> ${esc(u)}</small>` : "");
function crv(id, s){
  CRV[id] = s; s.i = null;
  return `<div class="crv" data-c="${id}"><p class="crv-r"><b>${crvB(s.big)}</b><span>${esc(s.sub)}</span></p>
    <div class="crv-g" style="height:${s.h}px" role="slider" tabindex="0" aria-label="${esc(s.label)}" aria-valuemin="1" aria-valuemax="${crvN(s)}" aria-valuenow="${crvN(s)}" aria-valuetext="${esc(s.big.join(" ") + ", " + s.sub)}"></div>
    ${s.keys ? `<p class="crv-k">${s.keys.map(([n, c]) => `<span><i style="--k:${c}"></i>${esc(n)}</span>`).join("")}</p>` : ""}</div>`;
}
/* Des graduations rondes : 0, 5, 10 */
function crvTicks(mn, mx, n = 3){
  const raw = (mx - mn) / n; if (!(raw > 0)) return [mn]; const p = 10 ** Math.floor(Math.log10(raw)), st = [1, 2, 2.5, 5, 10].map(k => k * p).find(v => v >= raw - 1e-9), out = [];
  for (let v = Math.ceil(mn / st - 1e-6) * st; v <= mx + 1e-9; v += st) out.push(Math.round(v * 1000) / 1000); return out;
}
const crvGut = 34, crvPx = v => v.toFixed(1);
/* Les mois sous l'axe : un nom au début de chaque mois, jamais deux qui se touchent */
function crvMois(d0, days, X, W, H){
  const out = [], a = pd(d0), t = (x, l, k) => out.push({x, l, k});
  if (days < 50) return `<text x="0" y="${H - 4}">${esc(fmtDate(d0, {day:"numeric", month:"short"}))}</text><text x="${crvPx(X(days))}" y="${H - 4}" text-anchor="end">${esc(fmtDate(addDays(d0, days), {day:"numeric", month:"short"}))}</text>`;
  for (let m = new Date(a.getFullYear(), a.getMonth() + 1, 1); ; m = new Date(m.getFullYear(), m.getMonth() + 1, 1)) { const x = dayDiff(ds(m), d0); if (x > days) break; t(X(x), m.toLocaleDateString("fr-FR", {month:"short"}).replace(".", ""), m.getMonth()); }
  const step = Math.ceil(36 / Math.max(1, (X(days) - X(0)) / Math.max(1, days / 30.4)));
  return out.filter((z, i) => i % step === 0 && z.x < W - crvGut - 18).map(z => `<text x="${crvPx(z.x)}" y="${H - 4}" text-anchor="${z.x < 12 ? "start" : "middle"}">${esc(z.l)}</text>`).join("");
}
function crvLine(s, W){
  const H = s.h, T = 12, B = 24, P_ = s.pts, xm = P_[P_.length - 1].x, x1 = Math.max(xm, s.to ? s.to.x : 0, 1), R = W - crvGut;
  const ys = [...P_.map(p => p.y), ...(s.raw || []).map(p => p.y), ...(s.goal ? [s.goal.y] : []), ...(s.to ? [s.to.y] : [])];
  let mn = Math.min(...ys), mx = Math.max(...ys); const pad = Math.max((mx - mn) * .08, s.pad || .3); mn -= pad; mx += pad;
  const X = x => 5 + x / x1 * (R - 12), Y = y => T + (1 - (y - mn) / (mx - mn)) * (H - T - B);
  s.X = P_.map(p => X(p.x)); s.Y = P_.map(p => Y(p.y));
  const tk = crvTicks(mn, mx, H > 170 ? 4 : 3), e = P_.length - 1, line = P_.map((p, i) => (i ? "L" : "M") + crvPx(s.X[i]) + " " + crvPx(s.Y[i])).join("");
  const gy = s.goal ? Y(s.goal.y) : null;
  /* le nom de la ligne visée se pose là où la courbe ne passe pas (2.145) : à gauche ou à droite, au-dessus ou en dessous */
  const gw = s.goal ? s.goal.t.length * 7 + 6 : 0, libre = ([x, dy]) => { for (let i = 1; i < P_.length; i++) for (let t = 0; t <= 1; t += .125) { const px = s.X[i - 1] + (s.X[i] - s.X[i - 1]) * t, py = s.Y[i - 1] + (s.Y[i] - s.Y[i - 1]) * t; if (px > x - 3 && px < x + gw && py > gy + dy - 14 && py < gy + dy + 5) return false; } return true; };
  const gp = s.goal ? (z => z.find(libre) || z[0])([[0, -7], [R - gw, -7], [0, 17], [R - gw, 17]]) : null;
  return `<svg class="chart" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" aria-hidden="true">
    ${tk.map(v => { const y = Y(v), near = gy != null && Math.abs(y - gy) < 13; return `<line class="crv-h" x1="0" x2="${R}" y1="${crvPx(y)}" y2="${crvPx(y)}"/>${near ? "" : `<text x="${W}" y="${crvPx(y + 4)}" text-anchor="end">${esc(fk(v))}</text>`}`; }).join("")}
    ${gy != null ? `<line class="crv-ref" x1="0" x2="${R}" y1="${crvPx(gy)}" y2="${crvPx(gy)}"/><text class="crv-t" x="${W}" y="${crvPx(gy + 4)}" text-anchor="end">${esc(fk(s.goal.y))}</text><text class="crv-t" x="${crvPx(gp[0])}" y="${crvPx(gy + gp[1])}">${esc(s.goal.t)}</text>` : ""}
    ${crvMois(s.d0, x1, X, W, H)}
    <g>${(s.raw || []).map(p => `<circle class="crv-w" cx="${crvPx(X(p.x))}" cy="${crvPx(Y(p.y))}" r="2"/>`).join("")}
    ${s.to ? `<path class="crv-to" d="M${crvPx(s.X[e])} ${crvPx(s.Y[e])}L${crvPx(X(s.to.x))} ${crvPx(Y(s.to.y))}"/>` : ""}
    <linearGradient id="crvg" x1="0" x2="0" y1="0" y2="1"><stop offset="0" class="crv-g0"/><stop offset="1" class="crv-g1"/></linearGradient><path class="crv-a" d="${line}L${crvPx(s.X[e])} ${H - B}L${crvPx(s.X[0])} ${H - B}Z"/>
    <path class="crv-l" pathLength="1" d="${line}"/>${s.dots && P_.length <= 30 ? P_.map((p, i) => i < e ? `<circle class="crv-d" cx="${crvPx(s.X[i])}" cy="${crvPx(s.Y[i])}" r="3"/>` : "").join("") : ""}
    <circle class="crv-e" cx="${crvPx(s.X[e])}" cy="${crvPx(s.Y[e])}" r="5"/></g>
    <g class="crv-c" hidden><line y1="0" y2="${H - B + 4}"/><circle r="6"/></g></svg>`;
}
const crvBar = (x, y, w, h) => { const r = Math.min(4, w / 2, h); return `M${crvPx(x)} ${crvPx(y + h)}V${crvPx(y + r)}Q${crvPx(x)} ${crvPx(y)} ${crvPx(x + r)} ${crvPx(y)}H${crvPx(x + w - r)}Q${crvPx(x + w)} ${crvPx(y)} ${crvPx(x + w)} ${crvPx(y + r)}V${crvPx(y + h)}Z`; };
function crvCols(s, W){
  const H = s.h, T = 14, B = 24, C = s.cols, R = W - crvGut, N = s.n || Math.max(C.length, 8), sl = R / N, w = Math.min(24, sl - (sl > 12 ? 4 : 2)), tot = c => c.v.reduce((a, z) => a + z[0], 0);
  const mx = Math.max(1, s.ref ? s.ref.y : 0, ...C.map(tot)) * 1.04, Y = v => T + (1 - v / mx) * (H - T - B), y0 = H - B;
  s.X = C.map((c, i) => sl * (N - C.length + i + .5));
  const tk = crvTicks(0, mx, 3).filter(v => v > 0 && !(s.ref && Math.abs(Y(v) - Y(s.ref.y)) < 16)); let lx = -99;
  return `<svg class="chart" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" aria-hidden="true">
    ${tk.map(v => `<line class="crv-h" x1="0" x2="${R}" y1="${crvPx(Y(v))}" y2="${crvPx(Y(v))}"/><text x="${W}" y="${crvPx(Y(v) + 4)}" text-anchor="end">${esc(fk(v) + (s.u ? " " + s.u : ""))}</text>`).join("")}
    <line class="crv-h" x1="0" x2="${R}" y1="${y0 + .5}" y2="${y0 + .5}"/>
    ${C.map((c, i) => { let y = y0; const x = s.X[i] - w / 2, L = c.v.filter(z => z[0] > 0);
      const seg = L.map(([n, k], j) => { const h = Math.max(1.5, n / mx * (H - T - B)), g = j && h > 4 ? 2 : 0; y -= h; return j === L.length - 1 ? `<path d="${crvBar(x, y, w, h - g)}" fill="${k}"/>` : `<rect x="${crvPx(x)}" y="${crvPx(y)}" width="${crvPx(w)}" height="${crvPx(h - g)}" fill="${k}"/>`; }).join("");
      const lab = c.l && s.X[i] - lx > 34 && s.X[i] < R - 6 ? (lx = s.X[i], `<text x="${crvPx(Math.max(12, s.X[i]))}" y="${H - 4}" text-anchor="middle">${esc(c.l)}</text>`) : "";
      return `<g class="crv-b${c.now ? " now" : ""}" style="--i:${i}">${seg}</g>${lab}`; }).join("")}
    ${s.ref ? `<line class="crv-ref" x1="0" x2="${R}" y1="${crvPx(Y(s.ref.y))}" y2="${crvPx(Y(s.ref.y))}"/><text class="crv-t" x="${W}" y="${crvPx(Y(s.ref.y) + 4)}" text-anchor="end">${esc(s.ref.t)}</text>` : ""}</svg>`;
}
let crvRO = null;
function crvDraw(el){ const s = CRV[el.dataset.c], g = el.querySelector(".crv-g"), W = g?.clientWidth; if (!s || !W || s.w === W && g.firstChild) return; s.w = W; g.innerHTML = s.pts ? crvLine(s, W) : crvCols(s, W); frTypo(g); }
function crvAll(){
  const page = state.tab + "/" + (state.sub || ""), neuf = page !== crvAll.page; crvAll.page = page;
  crvRO?.disconnect(); crvOff(); const L = view()?.querySelectorAll(".crv") || []; if (!L.length) return;
  L.forEach(el => { CRV[el.dataset.c] && (CRV[el.dataset.c].w = 0); crvDraw(el); if (neuf && !calm()) { el.classList.add("crv-in"); setTimeout(() => el.classList.remove("crv-in"), 1600); } });
  if (typeof ResizeObserver === "function") { crvRO ||= new ResizeObserver(E => E.forEach(e => { const el = e.target.closest(".crv"); if (el?.isConnected) crvDraw(el); })); L.forEach(el => crvRO.observe(el.querySelector(".crv-g"))); }
}

/* ---------- Lire au doigt, à la souris ou au clavier ---------- */
const CRVT = {el:null, down:false, t:0};
function crvShow(el, i){
  const s = CRV[el.dataset.c]; if (!s?.X) return; const g = el.querySelector(".crv-g"), r = el.querySelector(".crv-r"), p = i == null ? s : (s.pts || s.cols)[i];
  if (CRVT.el && CRVT.el !== el) crvOff(); clearTimeout(CRVT.t); CRVT.el = i == null ? null : el; if (s.i === i) return; s.i = i;
  r.firstChild.innerHTML = crvB(p.big); r.lastChild.textContent = p.sub; frTypo(r); el.classList.toggle("lit", i != null);
  g.setAttribute("aria-valuenow", (i ?? crvN(s) - 1) + 1); g.setAttribute("aria-valuetext", p.big.join(" ") + ", " + p.sub);
  if (s.pts) { const c = g.querySelector(".crv-c"); if (!c) return; c.toggleAttribute("hidden", i == null); if (i != null) { const [l, o] = c.children; l.setAttribute("x1", s.X[i]); l.setAttribute("x2", s.X[i]); o.setAttribute("cx", s.X[i]); o.setAttribute("cy", s.Y[i]); } }
  else g.querySelectorAll(".crv-b").forEach((b, j) => b.classList.toggle("ici", j === i));
}
function crvOff(){ clearTimeout(CRVT.t); const el = CRVT.el; CRVT.el = null; CRVT.down = false; if (el?.isConnected) crvShow(el, null); }
function crvAt(g, x){ const s = CRV[g.parentElement.dataset.c]; if (!s?.X) return; const px = x - g.getBoundingClientRect().left; let k = 0; s.X.forEach((v, i) => { if (Math.abs(v - px) < Math.abs(s.X[k] - px)) k = i; }); crvShow(g.parentElement, k); }
document.addEventListener("pointerdown", e => { const g = e.target.closest?.("#view .crv-g"); if (!g) { if (CRVT.el) crvOff(); return; } CRVT.down = true; crvAt(g, e.clientX); }, {passive:true});
document.addEventListener("pointermove", e => {
  if (CRVT.down && CRVT.el) return crvAt(CRVT.el.querySelector(".crv-g"), e.clientX);
  if (e.pointerType !== "mouse") return; const g = e.target.closest?.("#view .crv-g"); if (g) crvAt(g, e.clientX); else if (CRVT.el && !CRVT.kb) crvOff();
}, {passive:true});
document.addEventListener("pointerup", e => { if (!CRVT.down) return; CRVT.down = false; if (e.pointerType !== "mouse") { clearTimeout(CRVT.t); CRVT.t = setTimeout(crvOff, 1800); } }, {passive:true});
document.addEventListener("pointercancel", () => { if (CRVT.down) crvOff(); }, {passive:true});
document.addEventListener("keydown", e => {
  const g = e.target.closest?.(".crv-g"); if (!g || !["ArrowLeft", "ArrowRight", "Home", "End", "Escape"].includes(e.key)) return; e.preventDefault(); e.stopPropagation();
  const s = CRV[g.parentElement.dataset.c], n = crvN(s), i = s.i ?? n - 1; CRVT.kb = e.key !== "Escape";
  crvShow(g.parentElement, e.key === "Escape" ? null : e.key === "Home" ? 0 : e.key === "End" ? n - 1 : clamp(i + (e.key === "ArrowLeft" ? -1 : 1), 0, n - 1));
}, true);
document.addEventListener("focusout", e => { if (e.target.matches?.(".crv-g") && CRVT.kb) { CRVT.kb = false; crvOff(); } });

/* ============================== UN MOUVEMENT ==============================
   Ce qu'on suit : ton max estimé (ce que tu soulèverais une fois), d'après toutes tes séries (force.js). La courbe ne saute plus d'une
   séance à l'autre ; les petits points sont la meilleure série de chaque séance, et les records viennent d'eux.
   4.8 : ça monte, ça tient, ça bloque ou ça baisse d'après la pente et les six dernières semaines, pas d'après le seul dernier record. Mesuré
   sur des athlètes simulés : « cinq séances sans record » accusait un progrès réel une fois sur quatre, et ne voyait jamais une vraie baisse. */
function suIndex(){
  const M = {}; allLogs().forEach(l => { if (l.sets) Object.keys(l.sets).forEach(k => (M[k] ||= []).push(l)); });
  Object.values(M).forEach(L => L.sort((a, b) => a.date < b.date ? -1 : 1)); return M;
}
function suHist(ex, L){
  const out = []; L.forEach(d => { let b = null; const D = doneSets(d, ex); D.forEach(x => { const e = scoreOf(ex, x, d.date); if (e && (!b || e > b.e)) b = {e, x}; }); if (!b) return;
    const p = out[out.length - 1], h = {date:d.date, kind:d.kind, e:b.e, y:b.e, x:b.x, sets:D}; if (p && p.date === d.date) { if (h.e > p.e) out[out.length - 1] = h; } else out.push(h); });
  return out;
}
/* Trop de réserve depuis quatre séances : la charge ne suit pas */
function suLeger(ex, H){ const R = H.slice(-4).flatMap(h => h.sets).map(x => x.rir).filter(v => v != null); return R.length > 3 && R.reduce((a, b) => a + b, 0) / R.length >= ex.rir[1] + .8; }
function suOf(ex, H){
  const n = H.length, o = {ex, H, n, st:"new"}; if (!n) return o;
  o.last = H[n - 1]; o.best = H.reduce((a, b) => b.e > a.e ? b : a);
  if (dayDiff(today(), o.last.date) > 28) return {...o, st:"rest"};
  const nl = noLoad(ex) || ex.t === "carry", q = foTend(ex); if (q && !nl) { const Y = Object.fromEntries(q.T.map(t => [t.d, t.y])); H.forEach(h => { if (Y[h.date] != null) h.y = Y[h.date]; }); }
  const W = o.W = H.filter(h => dayDiff(today(), h.date) <= 84), m = W.length; if (m < 3) return o;
  /* une décharge ou un jour de fatigue ne compte pas comme une séance « sans record » */
  const D = W.filter(h => !foMou(getLog(h.date, h.kind) || h)), V = D.length > 2 ? D : W; let top = V[0].e, at = 0; V.forEach((h, i) => { if (h.e > top * 1.005) { top = h.e; at = i; } });
  const cur = nl ? Math.max(...W.slice(-3).map(h => h.y)) : o.last.y, haut = Math.max(...W.map(h => h.y)), base = m > 4 ? (W[0].y + W[1].y) / 2 : W[0].y, v = q ? q.v : 0, p = q ? q.p : .5, d6 = q ? q.d6 : 0;
  o.since = V.length - 1 - at; o.cur = cur; o.d = cur - base; o.wk = Math.max(1, Math.round(dayDiff(o.last.date, W[0].date) / 7)); o.pc = Math.round((1 - cur / haut) * 100); o.q = q;
  o.st = (p > .7 && d6 > .3 || at && o.since <= 2 && p > .55 && d6 > .1) && o.since <= 5 && o.d > 0 ? "up" : (p < .4 || d6 < -1.2) && o.pc >= 2 ? inReprise() ? "back" : "down" : o.since >= 5 && (v < .06 || d6 < .3) || o.since >= 7 && (d6 < 1 || suLeger(ex, H)) ? "stuck" : "flat";
  return o;
}
/* Tous les mouvements du programme, puis ceux qu'on a faits et qui n'y sont plus */
function suAll(){
  const M = suIndex(), E = allExercises(), have = new Set(E.map(e => e.k)), L = E.map(ex => suOf(ex, suHist(ex, M[ex.k] || [])));
  const old = Object.keys(M).filter(k => !have.has(k)).map(k => exFromCat(k)).filter(Boolean).map(ex => ({...suOf(ex, suHist(ex, M[ex.k])), old:1})).filter(t => t.n);
  return {L, old};
}
const suVal = (ex, e) => noLoad(ex) ? [String(e), repsLabel(ex)] : ex.t === "carry" ? [fk(e), "kg"] : [(ex.load === "lest" ? "+" : "") + fk(Math.round(e * 2) / 2), "kg"];
const suDelta = (ex, d) => { const v = noLoad(ex) ? Math.round(d) : Math.round(d * 2) / 2; return v ? `${v > 0 ? "+" : "−"}${fk(Math.abs(v))} ${noLoad(ex) ? repsLabel(ex) : "kg"}` : ""; };
const suPl = n => n > 1 ? "s" : "", suCap = t => t.charAt(0).toUpperCase() + t.slice(1);
const suAgo = d => { const n = dayDiff(today(), d); return n < 14 ? `${n} jours` : n < 60 ? `${Math.round(n / 7)} semaines` : `${Math.round(n / 30.4)} mois`; };
function suSay(t){
  const s = t.since; return t.st === "up" ? suDelta(t.ex, t.d) ? `${suDelta(t.ex, t.d)} en ${t.wk} semaine${suPl(t.wk)}` : "record récent" : t.st === "flat" ? s ? `record il y a ${s} séance${suPl(s)}` : "stable" : t.st === "stuck" ? `${s} séances sans record`
    : t.st === "down" ? `${t.pc} % sous ton meilleur` : t.st === "back" ? `à ${100 - t.pc} % de ton niveau d'avant` : t.st === "rest" ? `pas fait depuis ${suAgo(t.last.date)}` : t.n ? `${t.n} séance${suPl(t.n)} notée${suPl(t.n)}` : "pas encore fait";
}
function suSpark(H){
  const v = H.slice(-10).map(h => h.y); if (v.length < 3) return `<span></span>`; const W = 54, h = 26, mn = Math.min(...v), mx = Math.max(...v), r = Math.max(mx - mn, mx * .05), X = i => 3 + i / (v.length - 1) * (W - 8), Y = y => h - 5 - (y - mn) / r * (h - 10);
  return `<svg class="su-sp" width="${W}" height="${h}" viewBox="0 0 ${W} ${h}" aria-hidden="true"><path d="${v.map((y, i) => (i ? "L" : "M") + crvPx(X(i)) + " " + crvPx(Y(y))).join("")}"/><circle cx="${crvPx(X(v.length - 1))}" cy="${crvPx(Y(v[v.length - 1]))}" r="3"/></svg>`;
}
function suRow(t){ const [v, u] = t.n ? suVal(t.ex, (t.st === "new" || t.st === "rest" ? t.last.y : t.cur)) : ["", ""];
  return `<button class="su-r" data-act="go" data-tab="progres" data-sub="m:${esc(t.ex.k)}"><span class="su-n"><b>${esc(t.ex.n)}</b><small>${esc(suSay(t))}</small></span>${suSpark(t.W || t.H)}<strong>${esc(v)}<small> ${esc(u)}</small></strong></button>`; }

/* Pourquoi ça bloque : une seule raison, la première que les chiffres montrent, et quoi en faire. k : « plateau » quand rien d'autre ne l'explique,
   et c'est alors Tako qui change quelque chose (force.js, foTick) */
function suWhy(t){
  const ex = t.ex, D = t.H.slice(-4).flatMap(h => h.sets), R = D.map(x => x.rir).filter(v => v != null), a = R.length ? R.reduce((x, y) => x + y, 0) / R.length : null, u = repsLabel(ex);
  const N = ygNorms(), ws = weightStats(), ls = loadStats(), gap = t.W && t.W.length > 2 ? dayDiff(t.last.date, t.W[0].date) / (t.W.length - 1) : 7;
  const S4 = foHist(ex, foMouv(ex), foJ7(today())).slice(-4).flatMap(h => h.S.slice(1).map(s => s.g)), g = S4.length > 4 ? S4.reduce((x, y) => x + y, 0) / S4.length : 1; /* 1,25 : des repos d'un tiers trop courts */
  if (D.length && D.filter(x => (num(x.r) || 0) < ex.r[0]).length >= D.length / 3) return {k:"dur", t:`Tes séries tombent sous ${ex.r[0]} ${u} : la charge est montée trop vite. Laisse Tako la redescendre un peu, elle remontera.`};
  if (g >= 1.25) return {k:"repos", t:`Tes repos durent ${mmss(Math.round(ex.rest / (g * g) / 5) * 5)} au lieu de ${mmss(ex.rest)} : les dernières séries n'ont pas de quoi progresser. Laisse le repos aller au bout.`};
  if (a != null && suLeger(ex, t.H)) return {k:"effort", t:`Tu gardes ${fk(Math.round(a * 2) / 2)} reps en réserve en moyenne, alors que la cible est ${ex.rir[0] === ex.rir[1] ? ex.rir[0] : `${ex.rir[0]} ou ${ex.rir[1]}`}. Tu as de la marge : pousse chaque série plus près de la cible.`};
  if (gap > 10) return {k:"rare", t:`Tu le fais tous les ${Math.round(gap)} jours environ. Une fois par semaine suffit pour repartir.`};
  if (P().goal === "seche" || (ws.d != null && ws.d < -.25)) return {k:"seche", t:"Tu perds du poids en ce moment : garder la même force, c'est déjà progresser."};
  if (ls.ratio > 1.3) return {k:"charge", t:"Ta semaine est plus chargée que d'habitude, et la fatigue cache le progrès. Attends la semaine prochaine avant de changer quoi que ce soit."};
  if (!N.calib && N.sleep < 6.8) return {k:"sommeil", t:`Tu dors ${hh(Math.round(N.sleep * 2) / 2)} en moyenne. C'est souvent là que la force se perd.`};
  if (t.st === "down") return {k:"baisse", t:"Tes chiffres ne montrent pas de raison claire. Repars de la charge proposée ci-dessous et remonte de séance en séance."};
  return {k:"plateau", t:"Même charge et même effort depuis des semaines : ton corps s'est habitué."};
}
/* La prochaine fois que ce mouvement est prévu, et la charge que Tako proposera ce jour-là */
function suNext(ex){
  for (let i = 0; i < 14; i++) { const d = addDays(today(), i);
    for (const s of sessOn(d)) { const e = s.type === "salle" && s.ex.find(z => z.k === ex.k); if (!e || !i && doneSets(getLog(d, s.id) || {}, e).length) continue;
      const c = {kind:s.id, date:d, sets:{}, forme:"normal"}, g = suggestAt(e, c), n = setsToday(e, c), day = !i ? "Aujourd'hui" : i === 1 ? "Demain" : DAYN[pd(d).getDay()];
      const w = noLoad(e) || g.kg == null ? "" : e.load === "lest" ? g.kg ? ` avec ${fk(g.kg)} kg de lest` : ", sans lest" : ` à ${fk(g.kg)} kg${e.load === "hal" ? " par haltère" : ""}`;
      return {t:`${day} : ${n} série${suPl(n)} de ${g.reps ?? rangeTxt(e)}${repsLabel(e) === "reps" ? "" : " " + repsLabel(e)}${w}`, why:g.why, s}; } }
  return null;
}
const suSets = (ex, L) => { const G = []; L.forEach(x => { const kg = noLoad(ex) ? null : num(x.kg), g = G[G.length - 1]; if (g && g.kg === kg) g.r.push(x.r); else G.push({kg, r:[x.r]}); });
  return G.map(g => (g.kg != null ? `${ex.load === "lest" ? "+" : ""}${fk(g.kg)} kg × ` : "") + g.r.join(", ")).join(" puis ") + (repsLabel(ex) === "reps" ? "" : " " + repsLabel(ex)); };
const suBest = (ex, x) => `${noLoad(ex) ? "" : `${ex.load === "lest" ? "+" : ""}${fk(num(x.kg))} kg × `}${x.r}${repsLabel(ex) === "reps" ? "" : " " + repsLabel(ex)}${x.rir != null ? ` (${x.rir} en réserve)` : ""}`;

function renderMouv(k){
  const ex = allExercises().find(e => e.k === k) || exFromCat(k); if (!ex) { state.sub = null; return renderProgres(); }
  const t = suOf(ex, suHist(ex, suIndex()[k] || [])), H = t.H, nl = noLoad(ex) || ex.t === "carry", where = sessions("salle").filter(s => s.ex.some(e => e.k === k)), nx = suNext(ex), d0 = H[0]?.date;
  const what = noLoad(ex) ? "ta meilleure série" : ex.t === "carry" ? "ta charge la plus lourde" : `ton max estimé${ex.load === "hal" ? " par haltère" : ex.load === "lest" ? ", en plus de ton poids" : ""}`;
  const line = {up:["Record à ta dernière séance.", "Record à ton avant-dernière séance.", "Record il y a 2 séances."][t.since], flat:`Ça tient : ${suSay(t)}.`, stuck:`Ça bloque : ${suSay(t)}.`, down:`Ça baisse : ${suSay(t)}.`, back:`Tu reviens de pause : ${suSay(t)}.`, rest:suCap(suSay(t)) + ".", new:H.length ? "Encore une ou deux séances, et la tendance se dessine." : ""}[t.st];
  const all = state.suAll === k, L = H.slice().reverse(), pres = t.q && !nl && t.q.pres >= 1 ? `, à ${fk(Math.max(1, Math.round(t.q.pres)))} kg près` : "";
  view().innerHTML = `${backTo("progres", "Progrès")}
  <header class="top sl-h co-h"><div><h1 style="${bigT(ex.n, 40)}">${esc(ex.n)}</h1><p class="sub">${where.length ? esc(where.map(s => s.name).join(", ")) : H.length ? "Plus dans ton programme" : "Pas dans ton programme"}</p></div><span class="co-gr">${coMini(ex)}</span></header>
  <div class="su-m"><div><div class="su-k">
  ${H.length > 1 ? crv("mouv", {h:200, label:`${suCap(what)} sur ${ex.n}, ${H.length} séances`, big:suVal(ex, (t.cur ?? t.last.y)), sub:[what + pres, t.d && suDelta(ex, t.d) ? `${suDelta(ex, t.d)} en ${t.wk} semaine${suPl(t.wk)}` : ""].filter(Boolean).join(" · "), pad:nl ? 1 : 1.5, dots:1, d0,
      raw:nl ? null : H.filter(h => Math.abs(h.e - h.y) > .4).map(h => ({x:dayDiff(h.date, d0), y:h.e})),
      pts:H.map(h => ({x:dayDiff(h.date, d0), y:h.y, big:suVal(ex, h.y), sub:`${fmtDate(h.date, {weekday:"long", day:"numeric", month:"long"})} · ${suBest(ex, h.x)}`}))})
    : H.length ? suUn(...suVal(ex, H[0].y), what) : `<p class="su-none">Note une séance avec ce mouvement : sa courbe commence là.</p>`}
  ${line ? `<p class="su-say">${esc(line)}</p>` : ""}
  ${!nl && H.length && hintOnce("max") ? `<p class="small">Le max estimé, c'est ce que tu soulèverais une fois, d'après toutes tes séries. Il sert à suivre, pas à tester.</p>` : ""}
  </div></div><div>
  ${!H.length && ex.cue ? `<section class="jw-c"><div class="h2row"><h2>Comment faire</h2></div><p>${esc(ex.cue)}</p></section>` : ""}
  ${!where.length && sessions("salle").length ? `<button class="btn block sec" style="margin-top:14px" data-act="su-add" data-k="${esc(k)}">${I.add}${H.length ? "Le remettre dans une séance" : "L'ajouter à une séance"}</button>` : ""}
  ${foBloqHtml(ex, t, where)}
  ${nx ? `<section class="jw-c"><div class="h2row"><h2>La prochaine fois</h2></div><p class="su-nx">${esc(nx.t)}</p><p>${diGras(nx.why)}</p></section>` : ""}
  ${foTable(ex)}
  ${H.length ? `<section class="sec"><h2>Tes séances</h2><div class="su-l">${(all ? L : L.slice(0, 6)).map(h => `<button class="su-s" data-act="open" data-k="${esc(h.kind)}" data-d="${h.date}" data-from="m:${esc(k)}"${S(h.kind) ? "" : " disabled"}><span>${esc(fmtDate(h.date))}</span><b>${esc(suSets(ex, h.sets))}${h === t.best && H.length > 2 ? `<small>record</small>` : ""}</b></button>`).join("")}</div>
    ${L.length > 6 && !all ? `<button class="btn block sm sec" style="margin-top:10px" data-act="su-tout" data-k="${esc(k)}">Voir les ${L.length} séances</button>` : ""}</section>` : ""}
  </div></div>`;
}

/* ============================== LA PAGE PROGRÈS ============================== */
/* Une phrase pour la ligne « Progrès » de Séances */
function suResume(){ const L = suAll().L, n = k => L.filter(t => k.includes(t.st)).length, u = n(["up"]), b = n(["stuck", "down"]); return u || b ? [u ? `${u} mouvement${suPl(u)} monte${u > 1 ? "nt" : ""}` : "", b ? `${b} bloque${b > 1 ? "nt" : ""}` : ""].filter(Boolean).join(", ") : "Tes mouvements, tes semaines, ton calendrier"; }
const SU_COL = {combat:"var(--gt)", salle:"var(--gs)", cardio:"var(--gc)"}, SU_NOM = {combat:"tapis", salle:"salle", cardio:"cardio"};
const suH = m => (!m ? "0 h" : m >= 60 ? hh(Math.round(m / 5) * 5 / 60) : `${Math.round(m)} min`).replace(/ /g, "\u00a0");
/* Une valeur seule, quand il n'y a pas encore de quoi dessiner */
const suUn = (v, u, t) => `<p class="su-1"><b>${crvB([v, u])}</b><span>${esc(t)}</span></p>`;
/* Les heures de chaque semaine, par type ; « d'habitude » : la moyenne des 4 dernières */
function suWeeks(){
  const M = {}, Z = () => ({combat:0, salle:0, cardio:0, n:0}); let first = null, w7 = 0, w28 = 0;
  allLogs().forEach(l => { const v = logMin(l); if (!v) return; const o = M[mondayOf(l.date)] ||= Z(); o[SL(l).type] += v; o.n++; if (!first || l.date < first) first = l.date; const a = dayDiff(today(), l.date); if (a >= 0 && a < 7) w7 += v; if (a >= 0 && a < 28) w28 += v; });
  if (!first) return null; const mon = mondayOf(today()), n = clamp(Math.round(dayDiff(mon, mondayOf(first)) / 7) + 1, 1, 26);
  return {W:Array.from({length:n}, (_, i) => { const d = addDays(mon, -7 * (n - 1 - i)); return {d, ...(M[d] || Z())}; }), w7, usual:dayDiff(today(), first) >= 21 ? w28 / 4 : null};
}
function suSemaines(){
  const w = suWeeks(); if (!w) return ""; const ls = loadStats(), st = weekStreak(), c = st.cur, left = c && !c.ok ? Math.max(0, Math.ceil(c.plan * .75) - c.done) : 0, typ = ["combat", "salle", "cardio"].filter(k => w.W.some(x => x[k]));
  let mo = null; const cols = w.W.map((x, i) => { const m = pd(addDays(x.d, 6)).getMonth(), l = m !== mo ? fmtDate(addDays(x.d, 6), {month:"short"}) : ""; mo = m; const t = x.combat + x.salle + x.cardio, now = i === w.W.length - 1;
    return {v:typ.map(k => [x[k] / 60, SU_COL[k]]), l, now, big:[t ? suH(t) : "Rien", ""], sub:`${now ? "cette semaine, pas encore finie" : `semaine du ${fmtDate(x.d, {day:"numeric", month:"long"})}`}${t ? " · " + typ.filter(k => x[k]).map(k => `${SU_NOM[k]} ${suH(x[k])}`).join(", ") : ""}`}; });
  const sub = `sur les 7 derniers jours${w.usual ? `, ${suH(w.usual)} d'habitude` : ""}`;
  return `<section class="sec su-we"><h2>Tes semaines</h2><div class="su-k">
    ${cols.length < 3 ? suUn(suH(w.w7), "", sub) : crv("sem", {h:170, label:"Heures d'entraînement par semaine", big:[suH(w.w7), ""], sub, u:"h", cols, ref:w.usual ? {y:w.usual / 60, t:"moy."} : null, keys:typ.length > 1 ? typ.map(k => [suCap(SU_NOM[k]), SU_COL[k]]) : null})}
    <p class="su-say">${esc(ls.msg)}</p>
    ${st.n || c?.plan ? `<p class="streak">${st.n ? `${st.n} semaine${suPl(st.n)} tenue${suPl(st.n)} d'affilée. ` : ""}${c?.ok ? "Celle-ci est déjà tenue." : c ? `Encore ${left} séance${suPl(left)} pour tenir celle-ci.` : ""}${hintOnce("streak") ? " Une semaine tenue, c'est 3 séances sur 4 prévues, salle et tapis." : ""}</p>` : ""}</div></section>`;
}
function suTapis(){
  const p = P(), b = BELTS[p.belt] || BELTS.blanche, bf = num(p.matBefore) || 0, tot = matMin() / 60 + bf; if (!tot) return ""; const since = p.beltDate || null, hb = since ? matMin(since) / 60 : 0, first = matLogs().map(l => l.date).sort()[0] || today();
  const t = new Date(), n = clamp((t.getFullYear() - pd(first).getFullYear()) * 12 + t.getMonth() - pd(first).getMonth() + 1, 1, 12);
  const cols = Array.from({length:n}, (_, i) => { const a = new Date(t.getFullYear(), t.getMonth() - (n - 1 - i), 1), z = new Date(a.getFullYear(), a.getMonth() + 1, 0), h = matMin(ds(a), ds(z)) / 60, k = matLogs(ds(a), ds(z)).length;
    return {v:[[h, SU_COL.combat]], l:a.toLocaleDateString("fr-FR", {month:"short"}).replace(".", ""), now:i === n - 1, big:[n0(h), "h"], sub:`en ${a.toLocaleDateString("fr-FR", {month:"long", year:"numeric"})}, ${k} cours`}; });
  const big = [n0(since && hb >= 1 ? hb : tot), "h"], sub = since && hb >= 1 ? `depuis ta ceinture ${b[0].toLowerCase()}${tot - hb > 1 ? `, ${n0(tot)} h en tout` : ""}` : `de tapis${bf ? "" : ` depuis le ${fmtDate(first, {day:"numeric", month:"long"})}`}`;
  return `<section class="sec"><div class="h2row"><h2>Ton tapis</h2><button class="tbtn su-belt" data-act="go" data-tab="profil" data-sub="moi"><i style="--k:${b[1]}"></i>Ceinture ${b[0].toLowerCase()}</button></div><div class="su-k">
    ${cols.length < 3 ? suUn(...big, sub) : crv("tap", {h:130, label:"Heures de tapis par mois", big, sub, u:"h", cols})}</div></section>`;
}
function suCal(){
  const off = state.calM || 0, t = new Date(), m0 = new Date(t.getFullYear(), t.getMonth() + off, 1), y = m0.getFullYear(), mo = m0.getMonth(), first = ds(m0), nD = new Date(y, mo + 1, 0).getDate(), lead = (m0.getDay() + 6) % 7, by = {};
  allLogs().forEach(l => { if (!l.date.startsWith(first.slice(0, 7)) || !logMin(l)) return; const k = SL(l).type; (by[l.date] ||= []).push(k); });
  const n = Object.values(by).reduce((a, v) => a + v.length, 0), mm = matMin(first, ds(new Date(y, mo, nD)));
  const cell = i => { const d = ds(new Date(y, mo, i + 1)), c = by[d] || [], N = [...new Set(c)]; return `<button data-act="su-day" data-d="${d}" class="${d === today() ? "on" : ""}${c.length ? " has" : ""}"${d > today() ? " disabled" : ""} aria-label="${esc(fmtDate(d, {weekday:"long", day:"numeric", month:"long"}))}${N.length ? " : " + N.map(k => SU_NOM[k]).join(", ") : ""}"><b>${i + 1}</b><i>${["combat", "salle", "cardio"].filter(k => N.includes(k)).map(k => `<em style="--k:${SU_COL[k]}"></em>`).join("")}</i></button>`; };
  return `<details class="cmore sec" data-k="cal"${state.cmore?.cal ?? PC() ? " open" : ""}><summary><b>Calendrier</b><small>${n} séance${suPl(n)} en ${esc(m0.toLocaleDateString("fr-FR", {month:"long"}))}${mm ? `, ${n0(mm / 60)} h de tapis` : ""}</small></summary><div class="su-cal">
    <div class="su-calh"><button class="ibtn sm" data-act="cal" data-v="-1" aria-label="Mois précédent">${I.back}</button><h3>${esc(suCap(m0.toLocaleDateString("fr-FR", {month:"long", year:"numeric"})))}</h3><button class="ibtn sm" data-act="cal" data-v="1" aria-label="Mois suivant"${off >= 0 ? " disabled" : ""}>${I.chev}</button></div>
    <div class="cal">${["L","M","M","J","V","S","D"].map(l => `<span class="h">${l}</span>`).join("")}${"<span></span>".repeat(lead)}${Array.from({length:nD}, (_, i) => cell(i)).join("")}</div>
    <p class="crv-k">${["combat", "salle", "cardio"].map(k => `<span><i style="--k:${SU_COL[k]}"></i>${suCap(SU_NOM[k])}</span>`).join("")}</p></div></details>`;
}
function renderProgres(){
  setAccent("var(--tapis)"); if (state.dayVia) { state.day = null; state.dayVia = false; }
  if (state.sub?.startsWith("m:")) return renderMouv(state.sub.slice(2)); state.sub = null;
  const {L, old} = suAll(), G = k => L.filter(t => k.includes(t.st)), up = G(["up"]).sort((a, b) => b.d / b.cur - a.d / a.cur), ko = G(["stuck", "down"]), flat = G(["flat", "back"]), rest = [...G(["new", "rest"]).filter(t => t.n), ...old], seen = up.length + ko.length + flat.length;
  const grp = (h, T, max = 99) => { const more = T.length > max + 1 && !state.suPlus; return T.length ? `<section class="sec su-g"><h2>${h}</h2><div class="su-l">${(more ? T.slice(0, max) : T).map(suRow).join("")}${more ? `<button class="su-pl" data-act="su-plus">Voir les ${T.length - max} autres${I.chev}</button>` : ""}</div></section>` : ""; }, mois = new Date().toLocaleDateString("fr-FR", {month:"long"});
  view().innerHTML = `${backTo("seances", "Séances")}
  <header class="top"><div><h1 class="mot">Progrès</h1>${seen ? `<p class="su-hd">${up.length ? `${up.length} mouvement${suPl(up.length)} sur ${seen} monte${up.length > 1 ? "nt" : ""}.` : ko.length ? "Rien ne monte en ce moment." : "Tes mouvements tiennent."}</p>` : ""}</div></header>
  <div class="su-p"><div>
    ${seen ? "" : `<p class="su-none">${rest.length ? "Encore une ou deux séances de salle, et Tako te dira ce qui monte et ce qui bloque." : "Note ta première séance de salle : chaque mouvement aura sa courbe ici."}</p>`}
    ${grp("Ça bloque", ko)}${grp("Ça monte", up, PC() ? 12 : 6)}${grp("Ça tient", flat)}
    ${seen && hintOnce("max") ? `<p class="small">À droite, ton max estimé : ce que tu soulèverais une fois. Touche un mouvement pour voir sa courbe.</p>` : ""}
    ${rest.length ? `<details class="cmore sec" data-k="surest"${state.cmore?.surest ?? !seen ? " open" : ""}><summary><b>Pas encore de tendance</b><small>${rest.length} mouvement${suPl(rest.length)}</small></summary><div class="su-l">${rest.map(suRow).join("")}</div></details>` : ""}
  </div><div>
    ${suSemaines()}${suTapis()}${Object.keys(DB.logs).length ? suCal() : ""}
    ${Object.keys(DB.logs).length ? `<button class="sm-l" style="margin-top:10px" data-act="month"><span><b>Bilan ${/^[aeiouyéèêâîôû]/.test(mois) ? "d'" : "de "}${esc(mois)}</b><small>À garder ou à envoyer</small></span>${I.chev}</button>` : ""}
  </div></div>`;
}
/* Un jour du calendrier : ce qui a été fait, ce qui était prévu et n'est pas noté */
function suDay(d){
  const L = allLogs().filter(l => l.date === d && SL(l) && (logMin(l) || l.done)), miss = sessOn(d).filter(s => s.type !== "mobilite" && !L.some(l => l.kind === s.id) && !matOff(d, s.id));
  const say = l => { const s = SL(l); if (s.type === "salle") { const N = Object.keys(l.sets || {}).filter(k => doneSets(l, {k}).length).length; return `${N} mouvement${suPl(N)}, ${suH(logMin(l))}`; } return [l.minutes ? `${l.minutes} min` : s.dur ? `${s.dur} min` : "", l.km ? `${String(l.km).replace(".", ",")} km` : "", l.notes ? `« ${l.notes.slice(0, 60)}${l.notes.length > 60 ? "…" : ""} »` : ""].filter(Boolean).join(", "); };
  const row = (s, t) => `<button class="sm-l" data-act="open" data-k="${esc(s.id)}" data-d="${d}" data-from="p"${s.gone ? " disabled" : ""}><span><b>${esc(s.name)}</b><small>${esc(t)}</small></span>${s.gone ? "" : I.chev}</button>`;
  openSheet(`<h2>${esc(suCap(fmtDate(d, {weekday:"long", day:"numeric", month:"long"})))}</h2><div class="su-dl">${L.map(l => row(SL(l), say(l))).join("")}${miss.length && (d <= today()) ? miss.map(s => row(s, d === today() ? "prévue aujourd'hui" : "prévue, pas notée")).join("") : ""}${L.length || miss.length ? "" : `<p class="small">Rien ce jour-là.</p>`}</div>`);
}
/* Revenir d'une séance ouverte depuis Progrès ramène à Progrès (ou au mouvement) */
const sessBack = () => state.sfrom ? backTo("progres", state.sfrom === "p" ? "Progrès" : "Mouvement", state.sfrom === "p" ? "" : state.sfrom) : backTo("seances", "Séances");

/* ============================== LE BILAN DU MOIS ============================== */
function monthSheet(off = 0){
  const r = monthReport(off), q = monthReport(off - 1), n = r.salle + r.tapis + r.cardio, m = q.salle + q.tapis + q.cardio, dif = n - m, pm = q.label.split(" ")[0]; state.monthOff = off;
  const row = (a, b) => b ? `<div><span>${a}</span><b>${esc(b)}</b></div>` : "";
  openSheet(`<div class="su-calh"><button class="ibtn sm" data-act="month" data-v="${off - 1}" aria-label="Mois précédent">${I.back}</button><h2>${esc(suCap(r.label))}</h2><button class="ibtn sm" data-act="month" data-v="${off + 1}" aria-label="Mois suivant"${off >= 0 ? " disabled" : ""}>${I.chev}</button></div>
    ${n ? `<p class="su-1 su-c"><b>${n}</b><span>séance${suPl(n)}${m && off < 0 ? dif ? `, ${Math.abs(dif)} de ${dif > 0 ? "plus" : "moins"} qu'en ${esc(pm)}` : `, autant qu'en ${esc(pm)}` : off === 0 ? " pour l'instant" : ""}</span></p>
    ${/* 4.9 : les heures d'abord, en grand ; le tableau ne garde que ce qui n'a pas de chiffre à montrer */ ""}<div class="sm-c mo-c">${[["Tapis", r.tapis, r.matH, "cours", "var(--gt)"], ["Salle", r.salle, r.gymH, "séance", "var(--gs)"], ["Cardio", r.cardio, r.carH, "séance", "var(--gc)"]].filter(z => z[1]).map(([t, k, h, u, c]) => `<div><i style="--k:${c}"></i><b>${suH(h * 60)}</b><span>${t}, ${k} ${u}${suPl(k) && u !== "cours" ? "s" : ""}</span></div>`).join("")}</div>
    <div class="kv su-kv">${row("Poids", r.wa != null && r.wz != null ? r.wa === r.wz ? f1(r.wz) + " kg" : `${f1(r.wa)} → ${f1(r.wz)} kg` : "")}${row("Douleurs", r.pains.join(", "))}</div>
    ${r.gain.length ? `<h3 class="su-h3">Ça a monté</h3><div class="mo-g">${r.gain.slice(0, 6).map(g => `<p>${coMini(g)}<span>${esc(g.n)}</span><b>${esc(g.t)}</b></p>`).join("")}</div>` : ""}
    <button class="btn block" style="margin-top:16px" data-act="month-share">${I.share}Envoyer le bilan</button>` : `<p class="su-none">Rien de noté ce mois-là.</p>`}`);
}

/* ============================== FORME ==============================
   Le poids d'abord (c'est ce qu'on vient faire le matin) : la moyenne sur 7 jours, où elle va, et quand elle y sera. */
/* La pente des 28 derniers jours (kg par jour), à partir de 8 pesées étalées sur 2 semaines */
function suPente(){
  const b0 = addDays(today(), -28), L = weights().filter(([d]) => d >= b0).map(([d, v]) => [dayDiff(today(), d), v]); if (L.length < 8 || L[0][0] - L[L.length - 1][0] < 14) return null;
  const n = L.length, mx = L.reduce((a, z) => a - z[0], 0) / n, my = L.reduce((a, z) => a + z[1], 0) / n; let a = 0, b = 0; L.forEach(([x, y]) => { a += (-x - mx) * (y - my); b += (-x - mx) ** 2; }); return b ? a / b : null;
}
/* Quand le poids visé sera atteint à ce rythme ; de loin, seulement le mois */
function suQuand(w){
  const g = num(P().goalW), k = suPente(); if (!g || w == null || k == null) return null; const r = g - w; if (Math.abs(r) < .3) return {ok:1};
  if (Math.abs(k) < .006 || Math.sign(k) !== Math.sign(r)) return {no:1}; const j = Math.round(r / k); if (j > 330) return {j, t:j > 430 ? "dans plus d'un an" : "dans un an environ"};
  const d = addDays(today(), j), D = pd(d).getDate(), m = fmtDate(d, {month:"long"}); return {j, t:j > 70 ? `vers ${m}` : `vers ${D <= 10 ? "début" : D <= 20 ? "la mi-" : "fin"}${D > 10 && D <= 20 ? "" : " "}${m}`};
}
function suPoids(st){
  const all = weights(), g = num(P().goalW), per = state.suPer || 42, span = all.length ? dayDiff(today(), all[0][0]) : 0; if (all.length < 4 || span < 5) return "";
  const days = clamp(span, 7, per), d0 = addDays(today(), -days), avgAt = d => { const b = addDays(d, -6), v = all.filter(([e]) => e >= b && e <= d).map(x => x[1]); return v.reduce((a, b) => a + b, 0) / v.length; };
  const L = all.filter(([d]) => d >= d0), step = days > 200 ? 7 : days > 80 ? 3 : 1, keep = L.filter((z, i) => (L.length - 1 - i) % step === 0); if (keep.length < 2) return "";
  const pts = keep.map(([d, v]) => { const a = avgAt(d); return {x:dayDiff(d, d0), y:a, big:[f1(a), "kg"], sub:`${fmtDate(d, {weekday:"long", day:"numeric", month:"long"})}, moyenne sur 7 jours${step === 1 ? ` · pesée ${f1(v)}` : ""}`}; });
  const now = st.a1 ?? pts[pts.length - 1].y, q = suQuand(now), Y = (step === 1 ? L.map(z => z[1]) : pts.map(z => z.y)), lo = Math.min(...Y), hi = Math.max(...Y), near = g && (hi - lo) / Math.max(.1, Math.max(hi, g) - Math.min(lo, g)) >= .28, w = q?.j ? Math.min(q.j, Math.max(21, Math.round(days * .6))) : 0;
  const dit = g ? q?.ok ? `Tu es à ton objectif, ${fk(g)} kg.` : q?.t ? `${fk(g)} kg ${q.t}, à ce rythme.` : q?.no ? `Objectif ${fk(g)} kg : le rythme actuel n'y mène pas.` : `Objectif ${fk(g)} kg.` : "";
  return `<div class="su-po">${crv("poids", {h:210, label:"Poids, moyenne sur 7 jours", big:[f1(now), "kg"], sub:"ta moyenne sur 7 jours", pad:.2, d0, pts,
      raw:step === 1 ? L.map(([d, v]) => ({x:dayDiff(d, d0), y:v})) : null, goal:near ? {y:g, t:"objectif"} : null, to:near && w ? {x:days + w, y:now + (g - now) * w / q.j} : null})}
    ${span > 60 ? `<div class="seg su-per" role="group" aria-label="Période">${[[42,"6 semaines"],[182,"6 mois"],[365,"1 an"]].filter(z => z[0] === 42 || span > z[0] * .4).map(([v, l]) => `<button data-act="su-per" data-v="${v}" aria-pressed="${per === v}">${l}</button>`).join("")}</div>` : ""}
    ${dit ? `<p class="su-say">${esc(dit)}</p>` : ""}</div>`;
}
function renderNutrition(){
  const p = P(), dow = new Date().getDay(), m = macros(dow), k = kcalParts(dow), st = weightStats(), manual = num(p.kcalManual), did = p.weights?.[today()] != null, val = f1(num(p.weights?.[today()]) ?? st.last ?? num(p.startW) ?? 70), chart = suPoids(st);
  const kg = curW(), low = Math.min(...ORDER.map(d => kcalFor(d, kg))), more = m.k - low, N = sessOn(today()).filter(s => s.type !== "mobilite").map(s => s.name), rate = p.goal === "masse" || p.goal === "seche" ? `, ${f1(num(p.rate) || .5).replace(",0", "")} kg par semaine` : "", edit = !did || state.suW, manque = manual ? [] : [num(p.age) ? "" : "ton âge", num(p.height) ? "" : "ta taille", st.last != null || num(p.startW) ? "" : "ton poids"].filter(Boolean);
  setAccent("var(--cardio)");
  const moy = st.last != null ? f1(st.a1 ?? st.last) : null; /* 5.0 : le poids est le mot de la page */
  view().innerHTML = `<header class="top"><div><h1 class="vh">Forme</h1>${motHtml(moy ?? "Forme", "div", moy ? "" : ` aria-hidden="true"`)}</div></header>
  ${moy ? `<p class="fo-l"><b>kg</b> <span>${st.a1 != null && weights().length > 1 ? "ta moyenne sur 7 jours" : `le ${fmtDate(weights()[weights().length - 1][0], {day:"numeric", month:"long"})}`}</span></p>` : ""}
  <section class="sec su-f"><h2 class="vh">Poids</h2><div class="su-k">
    ${edit ? `<div class="su-in"><span>Ce matin</span><div><button data-act="w-step" data-d="-0.1" aria-label="Moins 100 g">${I.minus}</button><label class="wval"><input id="wIn" inputmode="decimal" value="${esc(val)}" style="--len:${lenOf(val)}" aria-label="Poids ce matin en kg"><span class="u">kg</span></label><button data-act="w-step" data-d="0.1" aria-label="Plus 100 g">${I.add}</button></div><button class="btn cta" data-act="w-save">${did ? "Corriger" : "Noter"}</button></div>`
      : `<div class="su-ok"><span class="okmark">${I.check}</span><p><b>${esc(val)} kg ce matin</b></p><button class="tbtn" data-act="su-w">Corriger</button></div>`}
    ${chart || `<p class="su-none">${st.last != null ? "Encore quelques matins, et ta courbe commence." : "Pèse-toi le matin, à jeun : ta courbe commence en quelques jours."}</p>`}
    ${chart && st.a0 != null ? `<p class="small su-ms${st.tone ? " w" : ""}">${esc(st.msg)}</p>` : ""}
    ${st.adj && DB.meta.adjWeek !== mondayOf(today()) && !manual ? `<button class="btn sm sec" data-act="kcal-adj" data-v="${st.adj}">${st.adj > 0 ? "Ajouter" : "Enlever"} ${Math.abs(st.adj)} kcal par jour</button>` : ""}</div></section>
  <section class="sec su-eat"><h2>À manger aujourd'hui</h2><div class="jw-c"><p class="su-1"><b>${n0(m.k)}<small> kcal</small></b><span>dont ${m.pr} g de protéines</span></p>
    <p>${more >= 100 && N.length ? `${n0(more)} de plus qu'un jour de repos, pour ${esc(N.length > 1 ? N.slice(0, -1).join(", ") + " et " + N[N.length - 1] : N[0])}.` : N.length ? `Au programme : ${esc(N.join(", "))}.` : "Jour de repos."}</p>${manque.length ? `<p class="su-mq">Calculé avec des valeurs moyennes. <button class="linkbtn" data-act="go" data-tab="profil" data-sub="moi">Donne ${manque.length > 1 ? manque.slice(0, -1).join(", ") + " et " + manque[manque.length - 1] : manque[0]}</button> pour un vrai chiffre.</p>` : ""}</div>
  <details class="cmore sec k-calc"${state.kCalc ? " open" : ""}><summary><b>Objectif et calcul</b><small>${GOALS[p.goal]}${rate}</small></summary>
  <div class="card" style="display:flex;flex-direction:column;gap:14px">
    <div class="field"><label>Objectif</label>${seg("pf-goal", p.goal, Object.entries(GOALS).map(([k, v]) => [k, v.replace("Prise de masse", "Masse").replace("Performance", "Perf")]))}</div>
    ${p.goal === "masse" || p.goal === "seche" ? `<div class="field"><label>Rythme par semaine</label>${seg("pf-rate", num(p.rate) || .5, [[.25,"0,25 kg"],[.5,"0,5 kg"],[.75,"0,75 kg"]])}<p class="small">${p.goal === "masse" ? "0,25 à 0,5 kg par semaine limite la prise de gras." : "Au-delà de 0,75 kg par semaine, tu risques de perdre du muscle et de la force au tapis."}</p></div>` : ""}
    <div class="field"><label>En dehors du sport</label>${seg("pf-activity", p.activity, Object.entries(ACTN).map(([k, v]) => [k, v.split(",")[0].replace(" la plupart du temps", "")]))}</div>
    <div class="grid2">${field("pf-goalW", "Poids visé", num(p.goalW) ? fin(num(p.goalW)) : "", `data-pf="goalW" data-decimal="1" inputmode="decimal" placeholder="–"`, "kg")}${field("pf-kcalManual", "Calories fixes", manual ? fin(manual) : "", `data-pf="kcalManual" inputmode="numeric" placeholder="auto"`, "kcal")}</div>
    <p class="small" style="margin-top:-6px">Laisse les calories fixes vides pour le calcul automatique.${k.adj ? ` <button class="linkbtn" data-act="kcal-reset">Remettre l'ajustement à zéro</button>` : ""}</p>
  </div>
  <div class="card" style="margin-top:10px">
    ${manual ? `<p style="margin:0">Tu as fixé ${n0(manual)} kcal à la main. Tako ajoute ou retire un peu selon les séances du jour.</p>` : `<div class="kv">${[["Ton corps au repos", n0(bmr()) + " kcal"], ["Ta journée (" + ACTN[p.activity].toLowerCase() + ")", "+" + n0(k.base - bmr()) + " kcal"], ["Tes séances (" + (k.day ? n0(k.day) + " kcal aujourd'hui, lissées" : "repos, part de la semaine") + ")", "+" + n0(k.sport) + " kcal"], ["Ton objectif", (k.goal >= 0 ? "+" : "−") + n0(Math.abs(k.goal)) + " kcal"], ...(k.adj ? [["Ajusté selon ta balance", (k.adj > 0 ? "+" : "−") + n0(Math.abs(k.adj)) + " kcal"]] : []), ["Total", n0(m.k) + " kcal"], ["Protéines", m.pr + " g"], ["Glucides", m.carb + " g"], ["Lipides", m.fat + " g"]].map(([a, b]) => `<div><span>${a}</span><b>${b}</b></div>`).join("")}</div>
    <p class="small">Corps au repos : formule de Mifflin-St Jeor (poids, taille, âge, sexe). Séances : leur durée et leur intensité. Les jours chargés comptent pour moitié, l'autre moitié est répartie sur la semaine pour lisser.</p>`}
    <p class="small" style="margin-top:8px"><button class="linkbtn" data-act="go" data-tab="profil" data-sub="moi">Âge, taille et sexe</button></p>
  </div></details></section>`;
}

/* ============================== LES TOUCHERS ============================== */
function suClick(b){
  const a = b.dataset.act, k = b.dataset.k;
  if (a === "su-day") suDay(b.dataset.d);
  else if (a === "su-plus") { state.suPlus = true; render(); }
  else if (a === "su-tout") { state.suAll = k; render(); }
  else if (a === "su-per") { state.suPer = +b.dataset.v; crvAll.page = null; render(); }
  else if (a === "su-w") { state.suW = true; render(); $("#wIn")?.focus(); }
  else if (a === "su-swap") { const s = sessions("salle").find(x => x.ex.some(e => e.k === k)); if (s) { state.sel = s.id; swapSheet(s.ex.findIndex(e => e.k === k), true); } }
  /* un mouvement trouvé par la recherche, ou sorti du programme : il entre dans une séance d'ici */
  else if (a === "su-add") { const e = exFromCat(k); if (e) openSheet(`<h2>${esc(e.n)}</h2><p class="small">Dans quelle séance ? Il se met à la fin, avec ses séries et ses reps habituelles.</p><div class="list" style="margin-top:12px">${sessions("salle").map(s => `<button class="li noic" data-act="su-addto" data-k="${esc(k)}" data-v="${esc(s.id)}"><span><b>${esc(s.name)}</b><span>${[dowsOf(s.id).map(d => DAYN[d]).join(", ") || "Hors semaine", `${s.ex.length} exercice${suPl(s.ex.length)}`].join(" · ")}</span></span><span class="chev">${I.chev}</span></button>`).join("")}</div>`); }
  else if (a === "su-addto") { const s = S(b.dataset.v), e = exFromCat(k); if (s && e && !s.ex.some(x => x.k === k)) { s.ex.push(e); persist(); } closeSheet(); render(); if (s) toast(`« ${e.n} » ajouté à « ${s.name} ».`, "Voir", () => go("seances", s.id)); }
  else if (a === "month-share") { const t = reportText(monthReport(state.monthOff || 0)), cp = () => { try { navigator.clipboard.writeText(t).then(() => toast("Bilan copié.")).catch(() => toast("Copie impossible.")); } catch { toast("Copie impossible."); } }; if (navigator.share && !PC()) navigator.share({text:t}).catch(e => { if (e?.name !== "AbortError") cp(); }); else cp(); }
  else return false;
  return true;
}
