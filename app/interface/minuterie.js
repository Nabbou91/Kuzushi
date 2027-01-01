/* Tako · interface/minuterie.js
   Le repos entre deux séries. */
"use strict";
/* ============================== MINUTEUR DE REPOS ============================== */
const timer = {end:0, total:0, label:"", iv:null, done:false};
function startRest(sec, label, next = false, libre = false){
  audio(); keepAwake();
  /* la couleur de la séance en cours (state.sel est vide pendant une séance ouverte depuis la liste : le cercle restait gris) */
  { const ss = cs() || (state.tab === "seances" && state.sub && S(state.sub)); $("#timer").style.setProperty("--tc", ss ? colOf(ss) : "var(--c)"); }
  timer.end = Date.now() + sec*1000; timer.total = sec; timer.label = label; timer.next = next; timer.libre = libre; timer.done = false; timer.from = {tab:state.tab, sub:state.sub, mode:state.mode};
  const el = $("#timer"); el.hidden = false; el.classList.remove("done"); timerMini();
  clearInterval(timer.iv); timer.iv = setInterval(tickTimer, 250); tickTimer(); lbStart(sec);
}
function tickTimer(){
  const el = $("#timer"); if (!el || el.hidden) return;
  const left = (timer.end - Date.now()) / 1000, R = 21, C = 2 * Math.PI * R, pct = clamp(left / timer.total, 0, 1), say = timer.say && Date.now() < timer.say.until ? timer.say : (timer.say = null);
  el.classList.toggle("say", !!say);
  el.querySelector(".tn").textContent = (left < 0 ? "+" : "") + mmss(Math.abs(left));
  el.querySelector(".tl").innerHTML = say ? `<b>${esc(say.t)}</b><span>${esc(say.s)}</span>` : `<b>${timer.libre ? left > 0 ? "Minuteur" : "C'est fini" : left > 0 ? (timer.next ? "Exercice suivant" : "Repos") : "C'est reparti"}</b><span>${esc(timer.label)}</span>`;
  el.querySelector(".arc").setAttribute("stroke-dasharray", `${(C * pct).toFixed(1)} ${C.toFixed(1)}`);
  if (NATIVE && !document.hidden && left > 0 && left <= 1.5 && !timer.nOff) { timer.nOff = true; nCancel(); }
  if (left <= 0 && !timer.done) { timer.done = true; el.classList.add("done"); if (!lbOn() && !(NATIVE && left < -1.5)) beep(3); }
  annonce("repos", left);
}
/* Loin de la séance (Profil, École…), la minuterie se fait petite pastille à droite : elle ne cache plus les listes. La toucher ramène à la séance. */
function timerMini(){ const el = $("#timer"); if (el) el.classList.toggle("mini", !!timer.from && !(state.tab === timer.from.tab && state.sub === timer.from.sub)); }
function stopRest(){ clearInterval(timer.iv); timer.say = null; $("#timer").hidden = true; lbStop(); wakeSync(); annonce("repos-fini"); }

/* ce que font ses boutons */
agir({
  "rest-back": () => { const f = timer.from; if ($("#timer").classList.contains("mini") && f && !annonce("repos-retour", f)) go(f.tab, f.sub); },
  "rest-add": () => { timer.end = Math.max(timer.end, Date.now()) + 30000; timer.total += 30; timer.done = false; $("#timer").classList.remove("done"); tickTimer(); lbStart((timer.end - Date.now()) / 1000); },
  "rest-stop": () => stopRest(),
  "rest-undo": () => { const f = timer.say?.fn; timer.say = null; if (f) f(); }
});
quand("avant", timerMini, 10);
quand("retour", tickTimer, 20);
/* Dans la recherche : « minuteur 3 min », « 90 s », « 1:30 » ; il suit d'une page à l'autre */
offre("faire", ({brut}) => {
  const m = /^(?:(?:minuteur|timer|chrono|repos|compte a rebours)\s+(?:de\s+)?(.+)|(\d{1,3}:\d{2}|\d{1,4}(?:[.,]\d)?\s*(?:min(?:utes?)?|mn|s|sec|secondes?)(?:\s*\d{1,2})?))$/.exec(brut), d = m && litDuree(m[1] || m[2]); if (!d || d < 5 || d > 7200) return;
  return {t:`Minuteur : ${durTxt(d)}`, s:"Il reste en bas de l'écran, d'une page à l'autre", fort:1, fait:() => startRest(d, durTxt(d), false, true)};
}, 40);
