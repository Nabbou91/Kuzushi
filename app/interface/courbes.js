/* Tako · interface/courbes.js
   Un seul composant pour toutes les courbes : crv(id, spec) ; la grande valeur au-dessus suit le doigt. */
"use strict";
/* ============================== LES COURBES ==============================
   Un seul composant pour tous les dessins. La grande valeur est au-dessus : le doigt posé sur le dessin la fait avancer d'un point
   à l'autre (rien n'est caché dessous), et elle revient à aujourd'hui quand on le lève. Au clavier : ← et →.
   crv(id, s) rend le bloc pendant l'écriture de la page ; crvAll(), appelé par render(), dessine à la vraie largeur.
   s = {h, label, big:[valeur, unité], sub, keys?, pts:[{x, y, big, sub}], raw?, goal?:{y, t}, to?:{x, y}, x0?, d0}   une courbe dans le temps
     ou {h, label, big, sub, keys?, cols:[{v:[[n, couleur]…], big, sub, l}], ref?:{y, t}, u, n?}                        des colonnes empilées ; n : leur nombre, sinon 8 places au moins */
const CRV = {};
const crvN = s => (s.pts || s.cols).length;
function crv(id, s){
  CRV[id] = s; s.i = null;
  return `<div class="crv" data-c="${id}"><p class="crv-r"><b>${crvB(s.big)}</b><span>${esc(s.sub)}</span></p>
    <div class="crv-g" style="height:${s.h}px" role="slider" tabindex="0" aria-label="${esc(s.label)}" aria-valuemin="1" aria-valuemax="${crvN(s)}" aria-valuenow="${crvN(s)}" aria-valuetext="${esc((p => p.big.join(" ") + ", " + p.sub)((s.pts || s.cols)[crvN(s) - 1]))}"></div>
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
function suSpark(H){
  const v = H.slice(-10).map(h => h.y); if (v.length < 3) return `<span></span>`; const W = 54, h = 26, mn = Math.min(...v), mx = Math.max(...v), r = Math.max(mx - mn, mx * .05), X = i => 3 + i / (v.length - 1) * (W - 8), Y = y => h - 5 - (y - mn) / r * (h - 10);
  return `<svg class="su-sp" width="${W}" height="${h}" viewBox="0 0 ${W} ${h}" aria-hidden="true"><path d="${v.map((y, i) => (i ? "L" : "M") + crvPx(X(i)) + " " + crvPx(Y(y))).join("")}"/><circle cx="${crvPx(X(v.length - 1))}" cy="${crvPx(Y(v[v.length - 1]))}" r="3"/></svg>`;
}
quand("dessine", crvAll, 10);
