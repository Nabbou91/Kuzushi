/* ============================== MOUVEMENTS (2.136) ==============================
   Une page ne disparaît plus d'un coup : l'ancienne s'efface pendant que la nouvelle arrive, la couverture d'un cours s'ouvre
   jusqu'à devenir sa page (et revient à sa place), une fenêtre redescend par où elle est montée, et le geste
   « retour » laisse voir la page d'avant dessous. Tout s'arrête si l'iPhone demande de réduire les animations.
   Pas de « view transitions » : elles gèlent la page et avalent les touchers pendant l'animation ; ici rien n'attend. */
"use strict";
const MV = {old:null, fly:null, cov:null, still:false, pages:new Map(), swp:null};
const mvCourse = k => /^ecole\/video:(.+)$/.exec(k || "")?.[1] || null;
const mvRay = e => parseFloat(getComputedStyle(e).borderTopLeftRadius) || 0;
const mvCov = (root, id) => [...root.querySelectorAll("[data-cov]")].find(e => e.dataset.cov === id && e.getBoundingClientRect().width) || null;

/* Juste avant qu'un nouvel écran s'écrive : l'ancien est mis de côté tel quel, à sa place et à sa hauteur de défilement */
/* Une copie qui s'en va ne répond plus à rien ; « data-was » garde le style qui dépend de l'action jusqu'au bout */
const mvMort = x => { x.removeAttribute("id"); if (x.dataset.act) x.dataset.was = x.dataset.act; x.removeAttribute("data-act"); };
function mvTake(pk, nk){
  MV.old?.el.remove(); MV.old = null; MV.cov = null; mvLand();
  const v = view(), s = scroller(); if (!v || !v.firstElementChild || calm() || document.hidden) return;
  const V = v.getBoundingClientRect(), S = s.getBoundingClientRect(), to = mvCourse(nk), from = mvCourse(pk), id = to || from;
  /* la plaque du cours : d'où elle part */
  if (id) { const e = to ? mvCov(v, to) : v.querySelector(".cv-hero"), r = e?.getBoundingClientRect();
    if (r && r.width && r.bottom > S.top + 40 && r.top < S.bottom - 40) MV.cov = {id, open:!!to, r, ry:mvRay(e), el:e, g:e.querySelector(".tsu")?.getBoundingClientRect()}; }
  const el = document.createElement("div"), p = document.createElement("div");
  el.className = "mv-old"; el.inert = true; el.setAttribute("aria-hidden", "true");
  p.className = v.className.replace(/\b(nav-\w+|enter)\b/g, ""); p.style.cssText = `position:absolute;margin:0;max-width:none;box-sizing:border-box;padding:${getComputedStyle(v).padding};left:${V.left - S.left}px;top:${V.top - S.top}px;width:${V.width}px;min-height:${V.height}px`;
  p.append(...v.childNodes); p.querySelectorAll("[id],[data-act]").forEach(mvMort);
  el.append(p); MV.old = {el, pk};
}
/* L'ancienne page s'en va dans le sens du geste ; celle d'où l'on part est gardée pour le geste « retour » */
function mvGo(dir){
  const O = MV.old; MV.old = null; if (!O) return;
  if (dir === "push") { MV.pages.set(O.pk, O.el); if (MV.pages.size > 4) MV.pages.delete(MV.pages.keys().next().value); }
  if (MV.still || (dir === "pop" && NAV.fromPop)) return;
  O.el.classList.add("mv-" + dir); scroller().after(O.el);
  setTimeout(() => { O.el.remove(); O.el.classList.remove("mv-" + dir); }, 190);
}
/* 4.0 : la plaque s'ouvre. C'est la vraie, avec sa matière et sa gravure : une fenêtre part de sa case et devient le haut de la page
   du cours (ou l'inverse) ; dedans, le petit nom grandit et laisse la place au grand. La fenêtre et les deux plaques suivent la même
   courbe, le téléphone n'a rien à remettre en page pendant le trajet. */
function mvCover(){
  const C = MV.cov; MV.cov = null; if (!C || calm() || MV.still || NAV.fromPop) return;
  view().classList.add("nav-cov"); setTimeout(() => view()?.classList.remove("nav-cov"), 480); /* pas de glissement sous la plaque qui voyage */
  const to = C.open ? view().querySelector(".cv-hero") : mvCov(view(), C.id), S = scroller().getBoundingClientRect(), Z = to?.getBoundingClientRect();
  if (!Z || !Z.width || Z.bottom < S.top + 30 || Z.top > S.bottom - 30) return;
  const ry = mvRay(to), [A, B, ra, rb] = C.open ? [C.r, Z, C.ry, ry] : [Z, C.r, ry, C.ry], d = C.open ? 420 : 360, ease = "cubic-bezier(.32,.72,0,1)";
  const mk = (t, c) => { const x = document.createElement(t); x.className = c; return x; }, el = mk("div", "mv-fly"), w = mk("div", "mv-w"), om = mk("i", "mv-om"); el.setAttribute("aria-hidden", "true"); el.append(om, w);
  const cop = (e, r) => { const x = e.cloneNode(true), p = getComputedStyle(e).padding; [x, ...x.querySelectorAll("*")].forEach(mvMort); x.classList.remove("mv-hid"); x.removeAttribute("data-cov"); x.querySelectorAll(".gv").forEach(g => g.replaceChildren());
    Object.assign(x.style, {position:"absolute", inset:"0 auto auto 0", width:r.width + "px", height:r.height + "px", minHeight:0, margin:0, padding:p, boxShadow:"none", borderRadius:0}); w.append(x); return x; };
  const G = cop(C.open ? to : C.el, B), T = cop(C.open ? C.el : to, A); if (C.open) G.querySelectorAll(".an .lu").forEach(x => x.setAttribute("class", "et")); /* il s'allume en arrivant */
  /* 4.1 : la garde de sabre voyage d'une place à l'autre, d'un seul tenant : les copies n'en montrent pas, une seule traverse */
  const gi = to.querySelector(".tsu"), gz = gi?.getBoundingClientRect(); let gv = null;
  if (gz?.width && C.g?.width) { gv = gi.cloneNode(); [G, T].forEach(x => x.querySelectorAll(".tsu").forEach(g => { g.style.visibility = "hidden"; })); w.append(gv); }
  Object.assign(om.style, {width:B.width + "px", height:B.height + "px"}); document.body.append(el); anAfter(el, false);
  const mid = (r, W, H, s) => `translate(${(r.left + (r.width - W) / 2).toFixed(1)}px,${(r.top + (r.height - H) / 2).toFixed(1)}px) scale(${s.toFixed(3)})`, f = (b, r) => `inset(${b.top.toFixed(1)}px ${(innerWidth - b.right).toFixed(1)}px ${(innerHeight - b.bottom).toFixed(1)}px ${b.left.toFixed(1)}px round ${r}px)`;
  const va = (e, a, b) => e.animate(C.open ? [a, b] : [b, a], {duration:d, easing:ease, fill:"both"}), fondu = (e, q, de, t) => e.animate(q ? [{opacity:0}, {opacity:1}] : [{opacity:1}, {opacity:0}], {duration:t * d, delay:de * d, fill:"both"});
  const a = va(w, {clipPath:f(A, ra)}, {clipPath:f(B, rb)});
  va(om, {transform:`translate(${A.left}px,${A.top}px) scale(${A.width / B.width},${A.height / B.height})`}, {transform:`translate(${B.left}px,${B.top}px) scale(1,1)`});
  va(G, {transform:mid(A, B.width, B.height, Math.max(1, A.width / B.width, A.height / B.height))}, {transform:mid(B, B.width, B.height, 1)});
  va(T, {transform:mid(A, A.width, A.height, 1)}, {transform:mid(B, A.width, A.height, Math.max(B.width / A.width, B.height / A.height))});
  if (gv) { const [a, b] = C.open ? [C.g, gz] : [gz, C.g], k = r => `translate(${r.left.toFixed(1)}px,${r.top.toFixed(1)}px) scale(${(r.width / b.width).toFixed(4)})`; Object.assign(gv.style, {position:"absolute", left:0, top:0, width:b.width + "px", height:b.width + "px", transformOrigin:"0 0"}); va(gv, {transform:k(a)}, {transform:k(b)}); }
  fondu(T, !C.open, C.open ? .04 : .4, .36); G.querySelectorAll(".cv-t,.cv-ho").forEach(x => fondu(x, C.open, C.open ? .42 : 0, C.open ? .58 : .3));
  to.classList.add("mv-hid"); C.el.classList.add("mv-hid"); setTimeout(() => C.el.classList.remove("mv-hid"), 600);
  const F = MV.fly = {el, to, open:C.open}, fin = () => { if (MV.fly === F) mvLand(); }; a.onfinish = fin; setTimeout(fin, d + 240);
}
function mvLand(){ const F = MV.fly; if (!F) return; MV.fly = null; F.to.classList.remove("mv-hid"); F.el.remove(); if (F.open) F.to.getAnimations?.({subtree:true}).forEach(a => { a.currentTime = 0; }); }

/* Revenir : la page d'avant rouvre là où on l'avait laissée, rangées qui défilent de côté comprises */
document.addEventListener("scroll", e => { const c = e.target; if (c?.dataset?.car) (state.carX ||= {})[c.dataset.car] = c.scrollLeft; }, {capture:true, passive:true});
const mvCars = () => view()?.querySelectorAll("[data-car]").forEach(c => { const x = state.carX?.[c.dataset.car]; if (x) c.scrollLeft = x; });

/* Le geste depuis le bord gauche (app installée) : la page d'avant est dessous, un peu décalée, et rejoint sa place avec le doigt */
function mvEdge(b, dx, end){
  const w = innerWidth, k = clamp(dx / w, 0, 1); let P_ = MV.swp;
  if (!P_ && b) { const key = b.dataset.act === "go" ? `${b.dataset.tab}/${b.dataset.sub || ""}` : b.dataset.pk || null, el = key && MV.pages.get(key); P_ = MV.swp = {el:el || null}; if (el) { el.className = "mv-old mv-under"; scroller().before(el); } }
  const vs = document.getElementById("vstudy"); if (vs) { vs.style.transition = end ? "translate .2s cubic-bezier(.2,.8,.2,1)" : "none"; vs.style.translate = dx ? `${dx}px 0` : ""; }
  if (!P_?.el) return; const t = end ? "clip-path .2s cubic-bezier(.2,.8,.2,1)" : "none", tr = end ? "transform .2s cubic-bezier(.2,.8,.2,1),opacity .2s" : "none", p = P_.el.firstElementChild;
  P_.el.style.transition = t; P_.el.style.clipPath = `inset(0 ${(1 - k) * 100}% 0 0)`; p.style.transition = tr; p.style.transform = `translateX(${-(1 - k) * 26}%)`; p.style.opacity = .45 + .55 * k;
}
function mvEdgeOff(){ const E = MV.swp; MV.swp = null; const vs = document.getElementById("vstudy"); if (vs) vs.style.translate = vs.style.transition = "";
  if (E?.el) { E.el.remove(); E.el.className = "mv-old"; E.el.style.cssText = ""; const p = E.el.firstElementChild; p.style.transition = p.style.transform = p.style.opacity = ""; } }

/* Une fenêtre redescend par où elle est montée. Elle ne répond plus et n'a plus de nom : le reste de l'app la croit déjà partie. */
function mvSheetOut(s, drag){
  s.removeAttribute("id"); s.inert = true; s.className = "scrim-out" + (drag ? " drag" : ""); s.querySelectorAll("[id],[data-act]").forEach(mvMort);
  setTimeout(() => s.remove(), drag ? 210 : 270);
}
/* Un message s'en va en fondu */
function mvToastOut(t){ if (!t?.isConnected) return; if (calm()) return t.remove(); t.removeAttribute("id"); t.inert = true; t.classList.add("out"); setTimeout(() => t.remove(), 200); }

/* ---------- Fin de séance (4.0, 4.1) : un segment de plus s'allume, et la lune de la semaine grandit d'autant ----------
   Derrière, la laque entière. Semaine complète : la pleine lune, et la poudre d'or se pose. */
function finShow(x, F, undo, lbl = "Annuler la dernière série"){
  finHide(true); const W = semWeek(), plan = Math.max(W.plan, W.ok, 1), plein = W.ok >= plan, el = document.createElement("div"); el.id = "fin"; el.className = "fin" + (plein ? " plein" : ""); el.setAttribute("role", "dialog"); el.setAttribute("aria-modal", "true"); el.setAttribute("aria-label", `${x.name}, séance terminée`);
  const N = F.filter(z => z[0] != null && z[0] !== ""), pl = n => n > 1 ? "s" : "";
  el.innerHTML = `<div class="fin-oe" aria-hidden="true"><div class="oe-s"></div></div><div class="fin-c"><div class="rond${plein ? " or" : ""}"><span class="rd-d">${luneHtml(W.ok / plan, {de:Math.max(0, W.ok - 1) / plan})}</span>${anneau("sem", W.ok / plan, {n:plan, vif:1}).replace("<i ", `<i data-de="${Math.max(0, W.ok - 1)}" `)}</div>
    <h2><span>${esc(x.name)},</span> <span>c'est fait</span></h2>
    <p>${plein ? `Semaine complète : ${plan} séance${pl(plan)} sur ${plan}` : W.ok < 2 ? "Première séance de la semaine" : `${W.ok} séances sur ${plan} cette semaine`}</p>
    ${N.length ? `<div class="fin-n">${N.map(([v, u]) => `<div><b data-to="${v}">${calm() ? String(v).replace(".", ",") : 0}</b><span>${esc(u)}</span></div>`).join("")}</div>` : ""}
    <button class="btn block cta" data-act="fin-ok">Continuer</button>${undo ? `<button class="linkbtn" data-act="fin-undo">${lbl}</button>` : ""}</div>`;
  document.body.append(el); frTypo(el); finShow.undo = undo || null; void el.offsetWidth; el.classList.add("on"); anAfter(el); luneTout(el); oeGrande(el.querySelector(".oe-s")); setTimeout(() => hap("coche"), calm() ? 0 : 640);
  if (!calm()) setTimeout(() => el.querySelectorAll("[data-to]").forEach(e => { const to = +e.dataset.to, dec = String(to).includes("."), q = performance.now(); (function f(){ const k = Math.min(1, (performance.now() - q) / 700), z = to * (1 - (1 - k) ** 3); e.textContent = dec ? z.toFixed(1).replace(".", ",") : Math.round(z); if (k < 1) requestAnimationFrame(f); })(); }), 1100);
  return true;
}
function finHide(now){ const el = $("#fin"); if (!el) return; el.removeAttribute("id"); el.inert = true; if (now || calm()) return el.remove(); el.classList.add("out"); setTimeout(() => el.remove(), 260); }
