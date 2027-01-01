/* Tako · interface/gestes.js
   Les gestes : glisser une ligne pour la supprimer, revenir depuis le bord, tirer une feuille vers le bas. */
"use strict";
/* Glisser une ligne vers la gauche fait apparaître « Supprimer ». */
const swp = {el:null, x:0, y:0, dx:0, on:false, moved:false};
function swipeStart(e){ const el = e.target.closest(".sw"); document.querySelectorAll(".sw.open").forEach(o => { if (o !== el) o.classList.remove("open"); }); if (!el) return; const t = e.touches[0]; Object.assign(swp, {el, x:t.clientX, y:t.clientY, dx:0, on:false, moved:false, base:el.classList.contains("open") ? -96 : 0}); }
function swipeMove(e){ if (!swp.el) return; const t = e.touches[0], dx = t.clientX - swp.x, dy = t.clientY - swp.y;
  if (!swp.on) { if (Math.abs(dx) > 10 && Math.abs(dx) > Math.abs(dy) * 1.5) { swp.on = true; swp.el.classList.add("drag"); } else if (Math.abs(dy) > 10) { swp.el = null; return; } else return; }
  swp.moved = true; swp.dx = clamp(swp.base + dx, -130, 0); swp.el.querySelector(":scope > .li, :scope > .swc").style.transform = `translateX(${swp.dx}px)`; }
function swipeEnd(){ if (!swp.el) return; const el = swp.el; el.classList.remove("drag"); el.querySelector(":scope > .li, :scope > .swc").style.transform = ""; if (swp.on) { el.classList.toggle("open", swp.dx < -48); swp.block = Date.now(); } swp.el = null; }
/* Retour au toucher, comme sur iOS : le bouton s'éclaire après un court instant (rien ne s'allume pendant un défilement),
   et un toucher bref clignote quand même. */
const PRS = {el:null, t:0, x:0, y:0};
function prsOff(){ clearTimeout(PRS.t); PRS.el?.classList.remove("prs"); PRS.el = null; }
function prsStart(e){ prsOff(); const el = e.target.closest?.("button:not([disabled]),label.btn,[data-act]"); if (!el || e.touches.length > 1) return;
  const t = e.touches[0]; Object.assign(PRS, {el, x:t.clientX, y:t.clientY, t:setTimeout(() => el.classList.add("prs"), 70)}); }
function prsMove(e){ if (!PRS.el) return; const t = e.touches[0]; if (Math.abs(t.clientX - PRS.x) > 8 || Math.abs(t.clientY - PRS.y) > 8) prsOff(); }
function prsEnd(){ const el = PRS.el; if (!el) return; clearTimeout(PRS.t); PRS.el = null; el.classList.add("prs"); setTimeout(() => el.classList.remove("prs"), 110); }
/* Gestes d'iPhone : une feuille se ferme en la tirant vers le bas (contenu en haut) ; depuis le bord gauche de l'écran,
   glisser vers la droite revient en arrière (app installée seulement : dans Safari, ce geste appartient au navigateur). */
const SHD = {el:null, y:0, t:0, dy:0, on:false};
function shStart(e){ const sh = e.target.closest?.(".sheet"); if (!sh || sh.classList.contains("sr") || e.touches.length > 1 || sh.scrollTop > 0 || e.target.closest("input,textarea,select") || !sh.querySelector('[data-act="close-sheet"]')) return;
  Object.assign(SHD, {el:sh, y:e.touches[0].clientY, t:Date.now(), dy:0, on:false}); }
function shMove(e){ const sh = SHD.el; if (!sh) return; const dy = e.touches[0].clientY - SHD.y;
  if (!SHD.on) { if (dy > 8 && sh.scrollTop <= 0) { SHD.on = true; sh.style.transition = "none"; prsOff(); } else if (Math.abs(dy) > 8) { SHD.el = null; return; } else return; }
  SHD.dy = Math.max(0, dy); sh.style.transform = `translateY(${SHD.dy}px)`; }
function shEnd(){ const sh = SHD.el; SHD.el = null; if (!sh || !SHD.on) return; const v = SHD.dy / Math.max(1, Date.now() - SHD.t);
  sh.style.transition = "transform .22s cubic-bezier(.2,.8,.2,1)";
  if (SHD.dy > 110 || (v > .5 && SHD.dy > 30)) { sh.style.transform = "translateY(110%)"; closeSheet("drag"); } else sh.style.transform = ""; }
const EDG = {b:null, x:0, y:0, dx:0, on:false};
function edgeStart(e){ const t = e.touches[0]; if (t.clientX > 34 || e.touches.length > 1 || !standalone() || coucheOuverte() || state.onb || $("#scrim") || $("#vplay") || $("#peekout") || e.target.closest?.("#vstudy,.tabbar,.timer,#toast,.crv-g")) return;
  if (document.body.classList.contains("studying") && innerWidth > innerHeight) return;
  const b = view()?.querySelector(".back"); if (!b) return; Object.assign(EDG, {b, x:t.clientX, y:t.clientY, dx:0, on:false, t:Date.now()}); }
function edgeMove(e){ if (!EDG.b) return; const t = e.touches[0], dx = t.clientX - EDG.x, dy = t.clientY - EDG.y;
  if (!EDG.on) { if (dx > 8 && dx > Math.abs(dy) * 1.2) { EDG.on = true; prsOff(); swp.el = null; view().style.transition = "none"; } else if (Math.abs(dy) > 10 || dx < -10) { EDG.b = null; return; } else return; }
  EDG.dx = Math.max(0, dx); view().style.transform = `translateX(${Math.round(EDG.dx)}px)`; mvEdge(EDG.b, Math.round(EDG.dx)); }
function edgeEnd(){ const b = EDG.b, v = view(); EDG.b = null; if (!b || !EDG.on || !v) return;
  v.style.transition = "transform .2s cubic-bezier(.2,.8,.2,1)";
  if (EDG.dx > 70 || EDG.dx > 50 && EDG.dx / Math.max(1, Date.now() - EDG.t) > .5) { v.style.transform = "translateX(100%)"; mvEdge(b, innerWidth, true);
    /* la page d'avant est déjà là : l'écran suivant s'affiche sans rejouer le retour */
    setTimeout(() => { v.style.transition = v.style.transform = ""; swp.block = 0; MV.still = true; try { b.click(); } finally { MV.still = false; mvEdgeOff(); } }, 200); }
  else { v.style.transform = ""; mvEdge(b, 0, true); setTimeout(() => { v.style.transition = ""; mvEdgeOff(); }, 220); } }
