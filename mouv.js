/* ============================== MOUVEMENTS (2.136) ==============================
   Une page ne disparaît plus d'un coup : l'ancienne s'efface pendant que la nouvelle arrive, l'image d'un cours grandit
   jusqu'à devenir sa couverture (et revient à sa place), une fenêtre redescend par où elle est montée, et le geste
   « retour » laisse voir la page d'avant dessous. Tout s'arrête si l'iPhone demande de réduire les animations.
   Pas de « view transitions » : elles gèlent la page et avalent les touchers pendant l'animation ; ici rien n'attend. */
"use strict";
const MV = {old:null, fly:null, cov:null, still:false, pages:new Map(), swp:null};
const mvCourse = k => /^ecole\/video:(.+)$/.exec(k || "")?.[1] || null;
const mvCov = (root, id) => [...root.querySelectorAll("[data-cov]")].find(e => e.dataset.cov === id && e.getBoundingClientRect().width) || null;

/* Juste avant qu'un nouvel écran s'écrive : l'ancien est mis de côté tel quel, à sa place et à sa hauteur de défilement */
/* Une copie qui s'en va ne répond plus à rien ; « data-was » garde le style qui dépend de l'action jusqu'au bout */
const mvMort = x => { x.removeAttribute("id"); if (x.dataset.act) x.dataset.was = x.dataset.act; x.removeAttribute("data-act"); };
function mvTake(pk, nk){
  MV.old?.el.remove(); MV.old = null; MV.cov = null; mvLand();
  const v = view(), s = scroller(); if (!v || !v.firstElementChild || calm() || document.hidden) return;
  const V = v.getBoundingClientRect(), S = s.getBoundingClientRect(), to = mvCourse(nk), from = mvCourse(pk), id = to || from;
  /* l'image du cours : d'où elle part */
  if (id) { const e = to ? mvCov(v, to) : v.querySelector(".cv-hero"), r = e?.getBoundingClientRect(), im = e && [...e.querySelectorAll("img")].filter(x => x.naturalWidth > 1).pop();
    if (r && r.width && r.bottom > S.top + 40 && r.top < S.bottom - 40) MV.cov = {id, open:!!to, r, html:im ? `<img${/hqdefault/.test(im.src) ? ` class="cv-hq"` : ""} src="${esc(im.currentSrc || im.src)}" alt="">` : e.querySelector(".ec-gen")?.outerHTML || "", el:e}; }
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
/* L'image du cours vole de la liste à la couverture, ou l'inverse. Elle est à la taille de la grande : on ne fait que la
   réduire et la recadrer, donc le téléphone n'a rien à recalculer pendant le trajet. */
function mvCover(){
  const C = MV.cov; MV.cov = null; if (!C || !C.html || calm() || MV.still || NAV.fromPop) return;
  view().classList.add("nav-cov"); setTimeout(() => view()?.classList.remove("nav-cov"), 480); /* pas de glissement sous l'image qui voyage */
  const to = C.open ? view().querySelector(".cv-hero") : mvCov(view(), C.id), S = scroller().getBoundingClientRect(), Z = to?.getBoundingClientRect();
  if (!Z || !Z.width || Z.bottom < S.top + 30 || Z.top > S.bottom - 30) return;
  const big = C.open ? Z : C.r, H = Math.max(big.height, big.width * 9 / 16), W = H * 16 / 9;
  const pose = (b, rd) => { const k = Math.max(b.width / W, b.height / H), ix = (W - b.width / k) / 2, iy = (H - b.height / k) / 2;
    return {transform:`translate(${b.left + b.width / 2 - W / 2}px,${b.top + b.height / 2 - H / 2}px) scale(${k})`, clipPath:`inset(${iy}px ${ix}px ${iy}px ${ix}px round ${rd / k}px)`}; };
  const el = document.createElement("div"), y0 = (H - big.height) / 2; el.className = "mv-fly"; el.setAttribute("aria-hidden", "true"); el.style.cssText = `width:${W}px;height:${H}px;--m0:${y0 + big.height * .36}px;--m1:${y0 + big.height * .76}px;--m2:${y0 + big.height}px`;
  el.innerHTML = `<span class="mv-m">${C.html}</span><span class="mv-n">${C.html}</span>`; document.body.append(el); MV.fly = {el, to};
  const o = {duration:C.open ? 440 : 380, easing:"cubic-bezier(.32,.72,0,1)", fill:"both"}, A = [pose(C.r, C.open ? 14 : 0), pose(Z, C.open ? 0 : 14)];
  to.classList.add("mv-hid"); C.el.classList.add("mv-hid"); setTimeout(() => C.el.classList.remove("mv-hid"), 600);
  if (C.open) view().classList.add("cv-in");
  const a = el.animate(A, o); el.querySelector(".mv-n").animate(C.open ? [{opacity:1}, {opacity:0}] : [{opacity:0}, {opacity:1}], {...o, easing:"linear"});
  a.onfinish = mvLand; setTimeout(mvLand, 700);
}
function mvLand(){ const F = MV.fly; if (!F) return; MV.fly = null; F.to.classList.remove("mv-hid"); F.el.remove(); setTimeout(() => view()?.classList.remove("cv-in"), 400); }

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

/* ---------- Fin de séance : la tour, une fenêtre allumée par séance de la semaine ---------- */
const FIN_W = [[-52, -144], [0, -144], [52, -144], [-38, -229], [38, -229], [-22, -291], [0, -291], [22, -291]];
const FIN_N = ["Première", "Deuxième", "Troisième", "Quatrième", "Cinquième", "Sixième", "Septième", "Huitième", "Neuvième", "Dixième"];
/* Les séances finies cette semaine (la mobilité ne compte pas) */
function finWeek(d = today()){ const m = mondayOf(d); return new Set(allLogs().filter(l => l.date >= m && l.date <= d && S(l.kind) && S(l.kind).type !== "mobilite" && (l.done || l.rpe || l.minutes || l.watch || Object.values(l.sets || {}).some(a => (a || []).some(x => x?.done)))).map(l => l.date + l.kind)).size; }
/* La tour de nuit, avec seulement les n premières fenêtres allumées */
function finTour(n){
  const keep = ygShot.c, ph = BGX.yph; let s; try { BGX.yph = "nuit"; ygShot.c = null; s = ygShot(); } finally { BGX.yph = ph; ygShot.c = keep; }
  const f = s.cv.width / 390, {P:pt, k} = s.geo, draw = m => { const c = document.createElement("canvas"); c.width = s.cv.width; c.height = s.cv.height; const x = c.getContext("2d"); x.drawImage(s.cv, 0, 0);
    FIN_W.slice(m).forEach(([a, z]) => { const [cx, cy] = pt(a, z), g = z === -144 ? 14 : z === -229 ? 12 : 10; x.fillStyle = "rgba(17,20,34,.92)"; x.beginPath(); x.roundRect ? x.roundRect((cx - g * k) * f, (cy - 12 * k) * f, 2 * g * k * f, 24 * k * f, 3 * f) : x.rect((cx - g * k) * f, (cy - 12 * k) * f, 2 * g * k * f, 24 * k * f); x.fill(); }); return c; };
  const at = pt(...FIN_W[clamp(n, 1, 8) - 1]); return {a:draw(clamp(n - 1, 0, 8)), b:draw(clamp(n, 0, 8)), x:at[0] / 390, y:at[1] / 844};
}
function finShow(x, F, undo, lbl = "Annuler la dernière série"){
  finHide(true); if (typeof TOUR === "undefined") return false; const n = finWeek(), el = document.createElement("div"); el.id = "fin"; el.className = "fin"; el.setAttribute("role", "dialog"); el.setAttribute("aria-modal", "true"); el.setAttribute("aria-label", `${x.name}, séance terminée`);
  const N = F.filter(z => z[0] != null && z[0] !== "");
  el.innerHTML = `<div class="fin-t"></div><div class="fin-c"><p>${n > 1 ? `${FIN_N[n - 1] || n + "e"} séance de la semaine` : "Première séance de la semaine"}</p><h2>${esc(x.name)}, <span>c'est fait</span></h2>
    ${N.length ? `<div class="fin-n">${N.map(([v, u]) => `<div><b data-to="${v}">${calm() ? String(v).replace(".", ",") : 0}</b><span>${esc(u)}</span></div>`).join("")}</div>` : ""}
    <button class="btn block" data-act="fin-ok">Continuer</button>${undo ? `<button class="linkbtn" data-act="fin-undo">${lbl}</button>` : ""}</div>`;
  const T = finTour(n), t = el.querySelector(".fin-t"); T.b.className = "lit"; t.append(T.a, T.b); t.insertAdjacentHTML("beforeend", `<i style="left:${T.x * 100}%;top:${T.y * 100}%"></i>`);
  document.body.append(el); frTypo(el); finShow.undo = undo || null; void el.offsetWidth; el.classList.add("on");
  if (!calm()) setTimeout(() => el.querySelectorAll("[data-to]").forEach(e => { const to = +e.dataset.to, dec = String(to).includes("."), q = performance.now(); (function f(){ const k = Math.min(1, (performance.now() - q) / 700), z = to * (1 - (1 - k) ** 3); e.textContent = dec ? z.toFixed(1).replace(".", ",") : Math.round(z); if (k < 1) requestAnimationFrame(f); })(); }), 820);
  return true;
}
function finHide(now){ const el = $("#fin"); if (!el) return; el.removeAttribute("id"); el.inert = true; if (now || calm()) return el.remove(); el.classList.add("out"); setTimeout(() => el.remove(), 260); }
