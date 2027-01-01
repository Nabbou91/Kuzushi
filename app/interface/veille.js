/* Tako · interface/veille.js
   Garder l'écran allumé quand il le faut, et seulement là. */
"use strict";
let wake = null;
function keepAwake(){ try { if (!wake && !keepAwake.on && navigator.wakeLock && !document.hidden) { keepAwake.on = true; /* une demande à la fois : la première perdue ne se rendait jamais */ navigator.wakeLock.request("screen").then(w => { keepAwake.on = false; wake = w; w.addEventListener?.("release", () => { if (wake === w) wake = null; }); }).catch(() => { keepAwake.on = false; }); } } catch { keepAwake.on = false; } }
/* Écran allumé tant qu'une séance de salle, de cardio ou de mobilité est ouverte, ou qu'un chrono tourne.
   iOS rend le verrou dès que l'app passe en arrière-plan : on le reprend au retour. */
function wakeWanted(){ const x = state.tab === "seances" && state.sub && S(state.sub), t = $("#timer"); return !!coucheOuverte() || (t && !t.hidden) || !!(x && ["salle", "cardio", "mobilite"].includes(x.type))
  || state.tab === "ecole" && /^(?:fiche:|devine$)/.test(state.sub || "") && Date.now() - (wakeSync.act || 0) < 6e5; }
/* 2.127 : sur une fiche, chaque toucher garde l'écran allumé dix minutes de plus */
document.addEventListener("pointerdown", () => { wakeSync.act = Date.now(); if (state.tab === "ecole" && /^(?:fiche:|devine$)/.test(state.sub || "")) wakeSync(); }, {passive:true, capture:true});
quand("minute", () => { if (wake && !wakeWanted()) wakeSync(); });
function wakeSync(){ if (document.hidden) return; const w = wakeWanted();
  if (NATIVE) { const K = CP("KeepAwake"); if (K && w !== wakeSync.on) { wakeSync.on = w; (w ? K.keepAwake() : K.allowSleep()).catch(() => {}); } return; }
  if (w) keepAwake(); else if (wake) { try { wake.release(); } catch {} wake = null; } }
quand("dessine", wakeSync, 30);
quand("occupe", wakeWanted); /* une mise à jour attend que tu aies fini */
quand("retour", wakeSync, 30);
