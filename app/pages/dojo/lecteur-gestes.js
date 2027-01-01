/* Tako · pages/dojo/lecteur-gestes.js
   Les doigts sur la vidéo d'une fiche : toucher, glisser, pincer, chercher sur la barre, et la même chose quand l'image est tournée. */
"use strict";
/* ---------- Le repère des doigts ----------
   Quand l'app dessine elle-même le paysage (body.vs-fake), toute la page est tournée d'un quart de tour, mais l'iPhone donne
   toujours la position du doigt sur l'écran droit. Jusqu'à la 6.1, la barre menait donc toujours au milieu et le double toucher
   reculait des deux côtés. Tout geste sur la vidéo passe par vsPt (le doigt) et vsBox (un élément), dans le sens de l'image. */
const vsTour = () => !document.body.classList.contains("vs-fake") || innerWidth > innerHeight ? 0 : document.body.classList.contains("rot-l") ? -1 : 1;
const vsPt = e => { const t = vsTour(); return t > 0 ? {x:e.clientY, y:innerWidth - e.clientX} : t < 0 ? {x:innerHeight - e.clientY, y:e.clientX} : {x:e.clientX, y:e.clientY}; };
const vsBox = el => { const r = el.getBoundingClientRect(), t = vsTour(); return t > 0 ? {x:r.top, y:innerWidth - r.right, w:r.height, h:r.width} : t < 0 ? {x:innerHeight - r.bottom, y:r.left, w:r.height, h:r.width} : {x:r.left, y:r.top, w:r.width, h:r.height}; };
/* Passer en plein écran ou en sortir : la vidéo tourne et grandit depuis sa place, au lieu de sauter */
function vsTourne(f){
  const el = document.getElementById("vstudy"); if (!el || calm() || !el.animate) return f();
  const t0 = vsTour(), a = el.getBoundingClientRect(); f(); const t1 = vsTour(); if (t0 === t1) return;
  const b = el.getBoundingClientRect(), X = a.left + a.width / 2 - b.left - b.width / 2, Y = a.top + a.height / 2 - b.top - b.height / 2;
  const [x, y] = t1 > 0 ? [Y, -X] : t1 < 0 ? [-Y, X] : [X, Y], k = (t0 ? a.height : a.width) / (t1 ? b.height : b.width);
  el.animate([{transform:`translate(${x}px,${y}px) rotate(${(t0 - t1) * 90}deg) scale(${k})`}, {transform:"none"}], {duration:340, easing:"cubic-bezier(.3,.8,.2,1)"});
}
/* un mot au milieu de l'image, le temps du geste */
function vsSay(t, ms = 700){ const s = document.querySelector("#vstudy .vs-say"); if (!s) return; if (s._t !== t) { s._t = t; s.innerHTML = t; } s.classList.add("on"); clearTimeout(vsSay.t); vsSay.t = setTimeout(() => s.classList.remove("on"), ms); }

/* ---------- Agrandir l'image ----------
   Pincer pour voir une prise de près (jusqu'à cinq fois), un doigt pour se déplacer dedans. En plein écran, l'image s'arrête
   d'elle-même au moment où elle remplit l'écran, et ce choix est gardé. Changer de fiche rend l'image entière. */
try { VS.zf = localStorage.getItem("kuzushi.vsplein") === "1"; } catch {}
function vsCadre(){ const md = document.querySelector("#vstudy .vs-media"), W = md?.offsetWidth || 1, H = md?.offsetHeight || 1, vd = VS.vd, r = vd?.videoWidth ? vd.videoWidth / vd.videoHeight : 16 / 9, w = Math.min(W, H * r); return {W, H, w, h:w / r}; }
const vsZoomPlein = () => { const c = vsCadre(); return Math.max(c.W / c.w, c.H / c.h); };
function vsZoomPose(k, x = 0, y = 0, doux){
  const el = document.getElementById("vstudy"), z = el?.querySelector(".vs-z"); if (!z) return; const c = vsCadre(), mx = Math.max(0, (c.w * k - c.W) / 2), my = Math.max(0, (c.h * k - c.H) / 2);
  Object.assign(VS.z, {k, x:clamp(x, -mx, mx), y:clamp(y, -my, my)}); z.style.transition = doux && !calm() ? "transform .24s cubic-bezier(.2,.8,.2,1)" : "";
  z.style.transform = k === 1 ? "" : `translate3d(${VS.z.x}px,${VS.z.y}px,0) scale(${k})`;
  el.classList.toggle("zoom", k > 1.01); const b = el.querySelector(".vs-zm"); if (b && k > 1.01) b.textContent = VS.zf ? "Image entière" : vsX(Math.round(k * 10) / 10);
}
function vsZoomFin(){
  const p = vsZoomPlein(), {k, x, y} = VS.z, plein = VS.wide && p > 1.03 && k > 1.04 && k < p + .12;
  VS.zf = plein; try { if (VS.wide) localStorage.setItem("kuzushi.vsplein", plein ? "1" : ""); } catch {}
  if (plein) { vsZoomPose(p, 0, 0, true); vsSay("Plein écran"); } else if (k < 1.06) { vsZoomPose(1, 0, 0, true); vsSay("Image entière"); } else vsZoomPose(k, x, y, true);
}

/* ---------- Chercher ---------- */
/* le doigt prend la vidéo, l'image le suit, et la lecture reprend si elle tournait */
function vsPrend(m = true){ const was = !VS.vd.paused; VS.drag = m; VS.vd.pause(); document.getElementById("vstudy")?.classList.add("drag"); return was; }
const vsVers = () => vdSeek(VS.vd, VS.dragT);
function vsLache(was){ vsVers(); VS.drag = false; document.getElementById("vstudy")?.classList.remove("drag"); if (was) VS.vd.play().catch(() => {}); vsUi(); if (was) vsShowUi(); }
/* glisser sur l'image : à l'arrêt, image par image (toute la largeur vaut 6 s) ; en lecture, plus vite (au plus une minute) */
function vsImage(im, dx){
  const [a, b] = vsRange(), L = im.fin ? 6 : clamp(b - a, 15, 60), n = dx - im.x; VS.dragT = clamp(im.t + n / im.w * L, a, Math.max(a, b - .05)); vsVers(); vsDraw();
  const e = VS.dragT - im.t, v = Math.abs(e); vsSay(`<b>${vsMm(VS.dragT)}</b><small>${e < 0 ? "−" : "+"}${(im.fin || v < 10 ? v.toFixed(1) : String(Math.round(v))).replace(".", ",")} s</small><i style="background-position-x:${n.toFixed(1)}px"></i>`);
}
/* 2.128 : glisser sur la barre. Le doigt pose le curseur où il est ; en montant le doigt au-dessus de la barre, le curseur
   avance deux, quatre puis dix fois moins vite (comme sur l'iPhone) pour tomber sur l'image exacte. Près d'un repère
   d'étape, le curseur s'y pose de lui-même. */
function vsScrubBind(sc){
  if (!sc) return; let was = false, bo = -1, ax = 0, a0 = 0, y0 = 0, tks = [];
  const pos = ev => { const r = vsBox(sc), [a, b] = vsRange(); return a + clamp((vsPt(ev).x - r.x) / Math.max(1, r.w), 0, 1) * (b - a); };
  const snap = t => { const [a, b] = vsRange(), px = 9 / Math.max(1, VS.trW) * (b - a); let sn = -1, best = px;
    if (VS.fine === 1) tks.forEach(([n, s]) => { const d = Math.abs(t - s); if (d < best) { best = d; sn = n; } });
    if (sn !== VS.snap) { VS.snap = sn; sc.querySelectorAll(".vs-tk").forEach(x => x.classList.toggle("on", +x.dataset.n === sn)); if (sn >= 0 && navigator.vibrate) try { navigator.vibrate(6); } catch {} }
    return sn >= 0 ? tks.find(z => z[0] === sn)[1] : t; };
  const at = ev => { const [a, b] = vsRange(), pt = vsPt(ev), up = Math.max(0, y0 - pt.y), fine = up < 60 ? 1 : up < 120 ? .5 : up < 180 ? .25 : .1;
    if (fine !== VS.fine) { VS.fine = fine; ax = pt.x; a0 = VS.dragT; }
    return snap(clamp(a0 + (pt.x - ax) / Math.max(1, VS.trW) * (b - a) * fine, a, b)); };
    sc.addEventListener("pointerdown", ev => { if (!VS.vd) return; ev.preventDefault(); try { sc.setPointerCapture(ev.pointerId); } catch {}
    const r = vsRoute(), [a, b] = vsRange(); tks = (r?.v && !r.dv ? drSteps(r.v.ch[r.i]) : []).map(([, t], n) => [n, +t]).filter(([, t]) => Number.isFinite(t) && t > a + .3 && t < b);
    Object.assign(VS, {drag:true, fine:1, snap:-1, dragAt:performance.now(), trW:sc.querySelector(".vs-track")?.offsetWidth || sc.offsetWidth, tipHint:hintOnce("vsfin")});
    vsNextHide(); sc.classList.add("on"); was = vsPrend(); const pt = vsPt(ev); y0 = pt.y; ax = pt.x; bo = -1;
    /* en réglage, le doigt prend la poignée la plus proche ; ailleurs sur la barre, il cherche comme d'habitude */
    if (VS.adj) { const px = (b - a) / Math.max(1, VS.trW), t = pos(ev), ds = Math.abs(t - VS.s), de = Math.abs(t - VS.e); if (Math.min(ds, de) < 26 * px) bo = ds < de || ds === de && t < VS.s ? 0 : 1; }
    VS.dragT = a0 = bo < 0 ? snap(pos(ev)) : bo ? VS.e : VS.s; vsVers(); vsDraw(); });
  sc.addEventListener("pointermove", ev => { if (!VS.drag) return; VS.dragT = at(ev); if (bo >= 0) { vsAdjPose(bo, VS.dragT); VS.dragT = bo ? VS.e : VS.s; } vsVers(); vsDraw(); });
  const up = () => { if (!VS.drag) return; VS.fine = 1; VS.snap = -1; sc.classList.remove("on"); sc.querySelectorAll(".vs-tk.on").forEach(x => x.classList.remove("on"));
    vsLache(bo >= 0 || was); if (bo >= 0) { const n = bo; bo = -1; vsAdjPose(n, n ? VS.e : VS.s, true); } };
  sc.addEventListener("pointerup", up); sc.addEventListener("pointercancel", up);
  sc.addEventListener("keydown", ev => { if (!VS.vd || !["ArrowLeft", "ArrowRight"].includes(ev.key)) return; ev.preventDefault(); ev.stopPropagation(); vsJump(ev.key === "ArrowLeft" ? -5 : 5, ev.key === "ArrowLeft" ? -1 : 1); });
}
/* Sur la vidéo : un toucher montre ou cache les commandes ; deux touchers à gauche ou à droite = 5 s en arrière ou en avant.
   À la souris, comme sur YouTube : bouger montre, un clic met en pause, deux clics le plein écran. */
function vsTapBind(tp){
  if (!tp) return; let last = 0, side = 0, tm = null, hold = null, hx = 0, hy = 0, run = null;
  const el = tp.closest("#vstudy");
  /* 2.127 : garder le doigt sur la vidéo la passe au ralenti tant qu'on appuie ; elle reprend sa vitesse en lâchant */
  const holdEnd = () => { clearTimeout(hold); hold = null; if (!VS.hold) return; const h = VS.hold; VS.hold = null; try { VS.vd.playbackRate = h.r; if (h.p) VS.vd.pause(); } catch {} el.classList.remove("slow"); vsUi(); return true; };
  VS.holdEnd = holdEnd;
  tp.addEventListener("pointerdown", ev => { if (!VS.vd || ev.pointerType === "mouse") return; hx = ev.clientX; hy = ev.clientY; clearTimeout(hold);
    hold = setTimeout(() => { hold = null; if (VS.swiped || VS.pinch || !VS.vd) return; const r = VS.vd.playbackRate, q = r > .5 ? .5 : .25; VS.hold = {r, p:VS.vd.paused}; try { VS.vd.playbackRate = q; } catch {}
      if (VS.vd.paused) VS.vd.play().catch(() => {}); el.querySelector(".vs-slow").textContent = `Ralenti ${vsX(q)}`; el.classList.add("slow"); vsHideUi(); }, 420); });
  tp.addEventListener("pointermove", ev => { if (ev.pointerType === "mouse") { if (VS.vd) vsShowUi(); return; } if (hold && Math.hypot(ev.clientX - hx, ev.clientY - hy) > 10) { clearTimeout(hold); hold = null; } });
  tp.addEventListener("pointercancel", holdEnd); tp.addEventListener("contextmenu", ev => ev.preventDefault());
  /* 2.128 : les commandes apparaissent dès le premier toucher (avant, elles attendaient 0,3 s de voir si un deuxième venait).
     Après un double toucher, chaque toucher du même côté ajoute 5 s, comme sur YouTube : 10 s, 15 s… */
  tp.addEventListener("pointerup", ev => { if (holdEnd()) { last = 0; return; } if (!VS.vd || ev.pointerType === "mouse" && ev.button) return; vsMotionAsk();
    if (VS.pinch || performance.now() - (VS.pinchAt || 0) < 260) { last = 0; return; }
    if (VS.swiped) { VS.swiped = false; return; }
    if (VS.dv && state.dv?.ph === "cut") { last = 0; dvReplay(); return; }
    const r = vsBox(tp), sd = vsPt(ev).x - r.x < r.w / 2 ? -1 : 1, now = performance.now();
    if (ev.pointerType === "mouse") { vsAct("vs-play"); if (now - last < 300) { last = 0; vsAct("vs-rot"); } else last = now; return; }
    if (run && now - run.at < 700) { if (sd !== run.sd) run = {sd, n:0}; run.n++; run.at = now; clearTimeout(tm); tm = null; last = 0; vsJump(sd * 5, sd, run.n); vsShowUi(); return; }
    if (now - last < 300 && sd === side) { clearTimeout(tm); tm = null; last = 0; run = {sd, n:1, at:now}; vsJump(sd * 5, sd, 1); vsShowUi(); return; }
    run = null; last = now; side = sd; clearTimeout(tm);
    /* les boutons qui viennent d'apparaître ne prennent pas le deuxième toucher d'un double toucher */
    if (!el.classList.contains("ui")) { vsShowUi(); el.classList.add("ui-new"); clearTimeout(vsTapBind.t); vsTapBind.t = setTimeout(() => el.classList.remove("ui-new"), 320); return; }
    tm = setTimeout(() => { tm = null; vsHideUi(); }, 300); });
}
/* 2.65 : comme YouTube, glisser la vidéo vers le bas la quitte (retour à la liste du cours) ; en plein écran, ça sort du plein écran.
   La vidéo suit le doigt ; lâchée trop tôt, elle reprend sa place. */
function vsSwipeBind(el){
  const md = el.querySelector(".vs-media"); if (!md) return; let y0 = 0, x0 = 0, t0 = 0, dy = 0, on = false, off = false, hz = 0, upd = 0, im = null, pan = null, pz = null;
  const wide = () => document.body.classList.contains("vs-wide"), deux = ev => { const a = vsPt(ev.touches[0]), b = vsPt(ev.touches[1]), r = vsBox(md); return {d:Math.max(20, Math.hypot(a.x - b.x, a.y - b.y)), x:(a.x + b.x) / 2 - r.x - r.w / 2, y:(a.y + b.y) / 2 - r.y - r.h / 2}; };
  /* rien en cours n'est laissé à moitié quand un deuxième doigt se pose */
  const annule = () => { if (im) { vsLache(im.was); im = null; el.classList.remove("img"); } hz = upd = 0; on = false; el.style.transform = el.style.opacity = md.style.transform = md.style.opacity = ""; el.querySelector(".vs-swp")?.classList.remove("on"); };
  md.addEventListener("touchstart", ev => {
    if (ev.touches.length === 2 && !VS.hold && !ev.target.closest(".vs-scrub,.vs-next")) { annule(); pan = null; VS.holdEnd?.(); pz = {...deux(ev), z:{...VS.z}}; VS.pinch = true; off = true; el.classList.add("pinch"); return; }
    const t = vsPt(ev.touches[0]); off = ev.touches.length > 1 || !!ev.target.closest(".vs-scrub,.vstudy.ui .vs-fr,.vs-next");
    y0 = t.y; x0 = t.x; t0 = performance.now(); dy = 0; on = false; hz = 0; upd = 0; pan = !off && VS.z.k > 1 && !VS.zf ? {x:VS.z.x, y:VS.z.y, on:false} : null; }, {passive:true});
  /* 2.128 : glisser de côté, la vidéo suit le doigt (freinée au bout du cours), puis part et la suivante arrive du bon côté */
  const nb = dx => { const r = vsRoute(), j = r?.v ? r.i + (dx < 0 ? 1 : -1) : -1; return r?.v && j >= 0 && j < r.v.ch.length ? {r, j} : null; };
  const follow = dx => { const ok = nb(dx), x = ok ? dx * .5 : dx * .14, sw = el.querySelector(".vs-swp");
    md.style.transform = `translate3d(${x}px,0,0)`; md.style.opacity = String(Math.max(.5, 1 - Math.abs(x) / 420));
    if (sw) { sw.textContent = !ok ? (dx < 0 ? "Dernière fiche du cours" : "Première fiche du cours") : dx < 0 ? "Fiche suivante ›" : "‹ Fiche précédente"; sw.classList.toggle("on", Math.abs(dx) > 70); } };
  md.addEventListener("touchmove", ev => {
    /* le point entre les deux doigts reste dessous, comme dans Photos */
    if (pz) { ev.preventDefault(); if (ev.touches.length < 2) return; const q = deux(ev), k = clamp(pz.z.k * q.d / pz.d, .8, 5), g = k / pz.z.k; VS.zf = false; vsZoomPose(k, q.x - (pz.x - pz.z.x) * g, q.y - (pz.y - pz.z.y) * g); vsSay(vsX(Math.round(Math.max(1, k) * 10) / 10)); return; }
    if (off) return; const t = vsPt(ev.touches[0]), d = t.y - y0, dx = t.x - x0;
    /* image agrandie : un doigt la déplace */
    if (pan) { if (pan.on || Math.hypot(dx, d) > 8) { pan.on = VS.swiped = true; ev.preventDefault(); vsZoomPose(VS.z.k, pan.x + dx, pan.y + d); } return; }
    if (im) { ev.preventDefault(); vsImage(im, dx); return; }
    if (hz) { hz = dx; ev.preventDefault(); follow(dx); return; }
    /* 2.129 : glisser vers le haut met en plein écran, comme sur YouTube ; la vidéo monte un peu sous le doigt */
    if (upd) { upd = Math.min(-1, d); ev.preventDefault(); el.style.transform = `translateY(${Math.max(-26, upd * .25)}px)`; return; }
    /* en plein écran, glisser de côté cherche dans la vidéo : l'image suit le doigt */
    if (!on && wide() && !VS.dv && Math.abs(dx) > 12 && Math.abs(dx) > Math.abs(d) * 1.4) { ev.preventDefault(); im = {x:dx, t:vsNow(), w:vsBox(md).w}; VS.swiped = true; VS.holdEnd?.(); im.fin = VS.vd.paused; im.was = vsPrend("img"); VS.dragT = im.t; el.classList.add("img"); vsImage(im, dx); return; }
    if (!on) { if (d > 12 && d > Math.abs(dx) * 1.4) { on = true; VS.swiped = true; el.style.transition = "none"; }
      else { if (!VS.dv && Math.abs(dx) > 12 && Math.abs(dx) > Math.abs(d) * 1.4 && !wide()) { hz = dx; VS.swiped = true; md.style.transition = "none"; ev.preventDefault(); follow(dx); return; }
        if (d < -12 && -d > Math.abs(dx) * 1.4 && !wide()) { upd = d; VS.swiped = true; el.style.transition = "none"; ev.preventDefault(); return; }
        if (Math.abs(dx) > 12 || d < -12) off = true; return; } }
    ev.preventDefault(); dy = Math.max(0, d - 12);
    el.style.transform = `translateY(${dy}px) scale(${Math.max(.82, 1 - dy / 1600)})`; el.style.opacity = Math.max(.35, 1 - dy / 600); }, {passive:false});
  const back = ms => { md.style.transition = `transform ${ms}ms cubic-bezier(.2,.8,.2,1),opacity ${ms}ms`; md.style.transform = ""; md.style.opacity = ""; setTimeout(() => { md.style.transition = ""; }, ms + 20); };
  const end = ev => {
    if (pz) { if (ev.touches.length > 1) return; pz = null; VS.pinch = false; VS.pinchAt = performance.now(); el.classList.remove("pinch"); vsZoomFin(); return; }
    if (pan) { if (pan.on) setTimeout(() => { VS.swiped = false; }, 60); pan = null; return; }
    if (im) { const w = im.was; im = null; el.classList.remove("img"); vsLache(w); setTimeout(() => { VS.swiped = false; }, 60); return; }
    if (upd) { const u = upd; upd = 0; el.style.transition = "transform .2s ease-out"; el.style.transform = ""; setTimeout(() => { el.style.transition = ""; VS.swiped = false; }, 220);
      if (u < -60) vsAct("vs-rot"); return; }
    if (hz) { const d = hz, sw = el.querySelector(".vs-swp"), ok = Math.abs(d) > 70 && nb(d); hz = 0; sw?.classList.remove("on"); setTimeout(() => { VS.swiped = false; }, 400);
      if (!ok || calm()) { back(220); if (ok) go("ecole", `fiche:${ok.r.v.id}:${ok.j}`); return; }
      const s = d < 0 ? -1 : 1; md.style.transition = "transform .14s ease-in,opacity .14s ease-in"; md.style.transform = `translate3d(${s * 40}%,0,0)`; md.style.opacity = "0";
      setTimeout(() => { go("ecole", `fiche:${ok.r.v.id}:${ok.j}`); md.style.transition = "none"; md.style.transform = `translate3d(${-s * 30}%,0,0)`; void md.offsetWidth; back(260); }, 140);
      return; }
    if (!on) return; on = false; const fast = dy / Math.max(1, performance.now() - t0) > .55;
    if (dy > 110 || fast && dy > 40) {
      if (wide()) { el.style.cssText = ""; vsAct("vs-rot"); return; }
      el.style.transition = "transform .18s ease-in,opacity .18s ease-in"; el.style.transform = `translateY(${innerHeight * .6}px) scale(.8)`; el.style.opacity = "0";
      setTimeout(() => { const b = document.querySelector("#view .back"); if (b) b.click(); else vsClose(); }, 170);
    } else { el.style.transition = "transform .2s ease-out,opacity .2s ease-out"; el.style.transform = ""; el.style.opacity = "";
      setTimeout(() => { el.style.transition = ""; }, 220); }
    setTimeout(() => { VS.swiped = false; }, 400); };
  md.addEventListener("touchend", end); md.addEventListener("touchcancel", end);
}
/* Image par image : un toucher avance (ou recule) d'une image ; le doigt gardé dessus les fait défiler, lentement */
function vsFrame(d){ const vd = VS.vd; if (!vd) return; vd.pause(); const [x, y] = vsRange(); vsSeekTo(clamp((vd._pend ?? vd.currentTime) + d / 30, x, y)); vsDraw(); }
function vsFrBind(el){
  el.querySelectorAll(".vs-fr").forEach(bt => { let t1 = null, t2 = null;
    const stop = () => { if (t2) VS.frEat = Date.now(); clearTimeout(t1); clearInterval(t2); t1 = t2 = null; };
    bt.addEventListener("pointerdown", () => { stop(); t1 = setTimeout(() => { VS.frEat = Infinity; vsFrame(+bt.dataset.v); t2 = setInterval(() => vsFrame(+bt.dataset.v), 90); }, 380); });
    ["pointerup", "pointercancel", "pointerleave"].forEach(e => bt.addEventListener(e, stop));
    bt.addEventListener("contextmenu", ev => ev.preventDefault()); });
}
