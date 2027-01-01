/* Tako · interface/glisser.js
   Ranger du doigt : tenir une ligne, la déplacer, la poser. */
"use strict";
/* ---------- 1. Le geste ---------- */
const RG = {el:null, w:null}, RGZ = {};
const rgItems = l => [...l.children].filter(n => n.hasAttribute("data-rgi"));
const rgIds = l => rgItems(l).map(n => n.dataset.rgi);
const rgLists = (z, Z, id, from) => [...z.querySelectorAll("[data-rgl]")].filter(l => l === from || !Z.ok || Z.ok(id, l.dataset.rgl, from.dataset.rgl));
/* La place d'un bloc dans la zone, sans tenir compte des mouvements en cours (offsetTop ignore les transformations) */
function rgBox(n){ let x = 0, y = 0; for (let e = n; e && e !== RG.z; e = e.offsetParent) { x += e.offsetLeft; y += e.offsetTop; } return {x, y, w:n.offsetWidth, h:n.offsetHeight}; }

function rgWaitOff(){ if (RG.w) clearTimeout(RG.w.t); RG.w = null; }
function rgWait(t, x, y, touch){
  rgWaitOff(); if (RG.el) return;
  const it = t.closest?.("[data-rgi]"), z = it?.closest("[data-rg]"); if (!z || !RGZ[z.dataset.rg]) return;
  const h = !!t.closest(".rg-h"); if (!h && !z.hasAttribute("data-rg-long")) return;
  RG.w = {it, h, touch, x, y, cx:x, cy:y, t:touch ? setTimeout(rgLift, h ? 150 : 300) : 0};
}
/* Le doigt bouge avant que la ligne soit prise : sur la poignée, on la prend ; ailleurs, c'est la page qu'on fait défiler */
function rgWaitMove(x, y){
  const w = RG.w, d = Math.hypot(x - w.x, y - w.y); w.cx = x; w.cy = y;
  if (w.touch && !w.h) { if (d > 9) rgWaitOff(); } else if (d > (w.touch ? 3 : 5)) rgLift();
}
function rgLift(){
  const w = RG.w; rgWaitOff(); if (!w?.it.isConnected) return;
  const it = w.it, z = it.closest("[data-rg]"), Z = z && RGZ[z.dataset.rg], from = it.closest("[data-rgl]"); if (!Z || !from) return;
  /* les autres gestes lâchent prise : retour au bord, ligne qui glisse, feuille, retour au toucher */
  prsOff(); swp.el = null; EDG.b = null; SHD.el = null; $("#toast")?.remove();
  const r = it.getBoundingClientRect(), b = z.getBoundingClientRect(), id = it.dataset.rgi, f = it.cloneNode(true), L = [...z.querySelectorAll("[data-rgl]")], free = rgLists(z, Z, id, from);
  [f, ...f.querySelectorAll("*")].forEach(n => ["data-rgi", "data-act", "id"].forEach(a => n.removeAttribute(a)));
  /* la copie garde l'allure qu'elle a dans son jour : deux boîtes sans existence propre portent les mêmes classes */
  const box = [from.closest("[data-rgs]"), from].reduce((p, n) => { const d = document.createElement("div"); d.className = (n?.className || "").replace(/\b(av|now)\b/g, ""); d.style.display = "contents"; p?.append(d); return d; }, null), top = box.parentNode || box; box.append(f);
  f.classList.add("rg-fly"); f.setAttribute("aria-hidden", "true"); f.inert = true; f.style.width = r.width + "px"; f.style.height = r.height + "px";
  L.forEach(l => (l.closest("[data-rgs]") || l).classList.toggle("rg-no", !free.includes(l)));
  const B = L.map(l => (l.closest("[data-rgs]") || l).getBoundingClientRect());
  Object.assign(RG, {el:it, f, box:top, z, Z, id, from, i0:rgItems(from).indexOf(it), home:[it.parentNode, it.nextSibling], free, dx:w.x - r.left, dy:w.y - r.top, x:w.cx, y:w.cy, y0:w.y, w0:r.width, h:r.height, left:r.left - b.left,
    /* des listes côte à côte (les jours, sur PC) : la ligne suit aussi à gauche et à droite */
    side:B.some(a => B.some(c => Math.abs(a.left - c.left) > 40 && Math.abs(a.top - c.top) < 20)), dirty:true, end:false, again:false});
  it.classList.add("rg-gap"); z.classList.add("rg-act"); z.append(top); document.body.classList.add("rg-on"); hap("set"); rgLoop();
}
function rgLoop(){
  if (!RG.el || RG.end) return;
  const sc = scroller(), H = innerHeight, top = 90, bot = PC() ? 70 : 150;
  /* au bord de l'écran, la page défile ; pas tant que le doigt n'est pas parti dans ce sens */
  const v = RG.y < top && RG.y < RG.y0 - 6 ? (RG.y - top) / top : RG.y > H - bot && RG.y > RG.y0 + 6 ? (RG.y - H + bot) / bot : 0;
  if (v) { const s = sc.scrollTop; sc.scrollTop = s + Math.sign(v) * Math.max(1, Math.min(1, Math.abs(v)) ** 1.6 * 14); if (sc.scrollTop !== s) RG.dirty = true; }
  if (RG.dirty) { RG.dirty = false; rgFly(); rgSlot(); }
  RG.raf = requestAnimationFrame(rgLoop);
}
function rgFly(){
  const b = RG.z.getBoundingClientRect(); RG.px = RG.x - b.left;
  RG.fx = RG.side ? RG.px - RG.dx : RG.left; RG.fy = clamp(RG.y - RG.dy - b.top, -24, RG.z.offsetHeight - RG.h + 24);
  RG.f.style.transform = `translate(${RG.fx.toFixed(1)}px,${RG.fy.toFixed(1)}px) scale(1.02)`;
}
/* Où elle tomberait : la liste sous le doigt, puis la première ligne dont le milieu est plus bas */
function rgSlot(){
  const cy = RG.fy + RG.h / 2; let l = null, best = Infinity;
  for (const n of RG.free) { const b = rgBox(n.closest("[data-rgs]") || n), dx = RG.side ? Math.max(b.x - RG.px, RG.px - b.x - b.w, 0) : 0, dy = Math.max(b.y - cy, cy - b.y - b.h, 0), d = dx * 3 + dy; if (d < best) { best = d; l = n; } }
  if (!l) return;
  const L = rgItems(l).filter(n => n !== RG.el), next = L.find(n => { const b = rgBox(n); return cy < b.y + b.h / 2; }) || null, was = rgItems(RG.el.parentNode), after = was[was.indexOf(RG.el) + 1] || null;
  if (RG.el.parentNode === l && after === next) return;
  rgFlip(() => { if (next) l.insertBefore(RG.el, next); else if (L.length) L[L.length - 1].after(RG.el); else l.append(RG.el); });
  RG.z.querySelectorAll(".rg-in").forEach(n => n.classList.remove("rg-in")); if (l !== RG.from) (l.closest("[data-rgs]") || l).classList.add("rg-in");
  hap("tick");
}
/* Les blocs déplacés glissent vers leur nouvelle place au lieu de sauter. Une ligne ne compte que son mouvement dans son bloc. */
function rgFlip(fn){
  const U = [...RG.z.querySelectorAll("[data-rgs],[data-rgi]")].filter(n => n !== RG.el), A = U.map(n => n.getBoundingClientRect());
  fn(); if (calm()) return;
  U.forEach(n => n.rgA?.cancel());
  const D = new Map(U.map((n, i) => { const b = n.getBoundingClientRect(); return [n, [A[i].left - b.left, A[i].top - b.top]]; }));
  D.forEach(([x, y], n) => { const p = D.get(n.parentElement.closest("[data-rgs]")); if (p) { x -= p[0]; y -= p[1]; } if (Math.abs(x) + Math.abs(y) > .5) n.rgA = n.animate([{transform:`translate(${x}px,${y}px)`}, {transform:"none"}], {duration:190, easing:"cubic-bezier(.2,.8,.2,1)"}); });
}
function rgDrop(){
  rgWaitOff(); if (!RG.el || RG.end) return; RG.end = true; cancelAnimationFrame(RG.raf); swp.block = Date.now(); /* le clic qui suit n'ouvre rien */
  const {el, f, Z, id, from, i0, again} = RG, to = el.closest("[data-rgl]"), ids = rgIds(to), i = ids.indexOf(id), moved = to !== from || i !== i0, b = rgBox(el), a = [from.dataset.rgl, to.dataset.rgl];
  let done = false; const fin = () => { if (done) return; done = true; rgClear(); if (moved) { hap("soft"); Z.drop(id, a[0], a[1], i, ids); } else if (again || RG.again) render(); };
  if (calm()) return fin();
  f.animate([{transform:f.style.transform}, {transform:`translate(${b.x}px,${b.y}px)`}], {duration:170, easing:"cubic-bezier(.2,.8,.2,1)", fill:"forwards"}).onfinish = fin; setTimeout(fin, 320);
}
function rgAbort(){ rgWaitOff(); if (!RG.el || RG.end) return; cancelAnimationFrame(RG.raf); const [p, n] = RG.home, again = RG.again; p.insertBefore(RG.el, n?.parentNode === p ? n : null); rgClear(); if (again) render(); }
function rgClear(){
  RG.box.remove(); RG.el.classList.remove("rg-gap"); RG.z.classList.remove("rg-act"); RG.z.querySelectorAll(".rg-in,.rg-no").forEach(n => n.classList.remove("rg-in", "rg-no"));
  document.body.classList.remove("rg-on"); RG.el = null; RG.end = false; swp.block = Date.now();
}
/* Au clavier, sur la poignée : haut et bas dans la liste puis d'un jour à l'autre, gauche et droite d'un jour à l'autre */
function rgKey(h, key){
  const it = h.closest("[data-rgi]"), z = it?.closest("[data-rg]"), Z = z && RGZ[z.dataset.rg]; if (!Z) return;
  const id = it.dataset.rgi, from = it.closest("[data-rgl]"), L = rgLists(z, Z, id, from), c = L.indexOf(from), ids = rgIds(from), i = ids.indexOf(id); let n = c, j = i;
  if (key === "ArrowUp") { if (i) j--; else { n--; j = 1e3; } } else if (key === "ArrowDown") { if (i < ids.length - 1) j++; else { n++; j = 0; } } else n += key === "ArrowRight" ? 1 : -1;
  if (!L[n]) return; const to = L[n].dataset.rgl, R = rgIds(L[n]).filter(k => k !== id); R.splice(j, 0, id);
  Z.drop(id, from.dataset.rgl, to, R.indexOf(id), R);
  const l = [...document.querySelectorAll(`[data-rg="${z.dataset.rg}"] [data-rgl]`)].find(x => x.dataset.rgl === to); (l && rgItems(l).find(x => x.dataset.rgi === id))?.querySelector(".rg-h")?.focus();
}
/* touchmove doit pouvoir bloquer le défilement : l'écouteur est posé sur les zones seulement, pas sur toute l'app */
function rgAfter(){ document.querySelectorAll("#view [data-rg]").forEach(z => { if (z.rgOn) return; z.rgOn = true; z.addEventListener("touchmove", e => {
  const t = e.touches[0]; if (RG.el) { RG.x = t.clientX; RG.y = t.clientY; RG.dirty = true; } else if (RG.w) { const h = RG.w.h; rgWaitMove(t.clientX, t.clientY); if (!h && !RG.el) return; } else return;
  if (e.cancelable) e.preventDefault(); e.stopPropagation(); }, {passive:false}); }); }
document.addEventListener("touchstart", e => { if (e.touches.length > 1) { rgAbort(); return; } const t = e.touches[0]; rgWait(e.target, t.clientX, t.clientY, true); }, {passive:true});
document.addEventListener("touchend", e => { if (RG.el) { if (e.cancelable) e.preventDefault(); rgDrop(); } else rgWaitOff(); }, {passive:false});
document.addEventListener("touchcancel", rgAbort, {passive:true});
document.addEventListener("pointerdown", e => { if (e.pointerType === "mouse" && !e.button) rgWait(e.target, e.clientX, e.clientY, false); });
document.addEventListener("pointermove", e => { if (e.pointerType !== "mouse") return; if (RG.el) { RG.x = e.clientX; RG.y = e.clientY; RG.dirty = true; } else if (RG.w) rgWaitMove(e.clientX, e.clientY); });
document.addEventListener("pointerup", e => { if (e.pointerType !== "mouse") return; if (RG.el) rgDrop(); else rgWaitOff(); });
document.addEventListener("visibilitychange", () => { if (document.hidden) rgAbort(); });
document.addEventListener("contextmenu", e => { if (RG.el || RG.w?.touch) e.preventDefault(); }); /* Android : l'appui long n'ouvre pas de menu */
document.addEventListener("keydown", e => {
  if (RG.el && e.key === "Escape") { e.preventDefault(); e.stopPropagation(); return rgAbort(); }
  const h = /^Arrow/.test(e.key) && e.target.closest?.(".rg-h"); if (h) { e.preventDefault(); e.stopPropagation(); rgKey(h, e.key); }
}, true);

/* La poignée ouvre la même chose que la ligne quand on la touche sans la tirer */
const rgGrip = (act, n, i, tot) => `<button class="rg-h" ${act} aria-label="Déplacer ${esc(n)}${tot > 1 ? `, ${i + 1} sur ${tot}` : ""}">${I.grip}</button>`;
const rgRow = (id, act, n, small, col, i, tot, cls = "", ic = "") => `<div class="rg-r${cls}" data-rgi="${esc(id)}"${col ? ` style="--k:${col}" data-kc` : ""}><button class="rg-m${ic ? " co-rm" : ""}" ${act}>${ic}<span><b>${esc(n)}</b>${small ? `<small>${small}</small>` : ""}</span></button>${rgGrip(act, n, i, tot)}</div>`;
quand("dessine", rgAfter, 18);
