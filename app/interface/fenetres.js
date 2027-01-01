/* Tako · interface/fenetres.js
   Les feuilles qui montent du bas et les messages. */
"use strict";
/* Modifier une séance, la fiche d'un exercice, le catalogue, la semaine type : ranger.js (2.146) */
const sheetState = {};

/* Une fenêtre redescend par où elle est montée. Elle ne répond plus et n'a plus de nom : le reste de l'app la croit déjà partie. */
function mvSheetOut(s, drag){
  s.removeAttribute("id"); s.inert = true; s.className = "scrim-out" + (drag ? " drag" : ""); s.querySelectorAll("[id],[data-act]").forEach(mvMort);
  setTimeout(() => s.remove(), drag ? 210 : 270);
}
/* Un message s'en va en fondu */
function mvToastOut(t){ if (!t?.isConnected) return; if (calm()) return t.remove(); t.removeAttribute("id"); t.inert = true; t.classList.add("out"); setTimeout(() => t.remove(), 200); }

/* ============================== FEUILLES ET MESSAGES ============================== */
function ouvreFeuille(html, closable = true){ const was = $("#scrim"); document.querySelectorAll(".scrim-out").forEach(x => x.remove()); closeSheet(true); const s = document.createElement("div"); s.className = "scrim" + (was ? " swap" : ""); s.id = "scrim"; s.innerHTML = `<div class="sheet" role="dialog" aria-modal="true"><div class="grab"></div>${html}${closable ? `<button class="btn block sec" style="margin-top:12px" data-act="close-sheet">Fermer</button>` : ""}</div>`; document.body.appendChild(s); frTypo(s); anAfter(s); }
/* 2.136 : elle redescend par où elle est montée ; remplacée par une autre, elle part tout de suite */
function fermeFeuille(now){ const s = $("#scrim"); state.pick = null; if (!s) return; if (now === true || calm()) s.remove(); else mvSheetOut(s, now === "drag"); }
let toastT = null;
function message(msg, action, fn, ms){
  $("#toast")?.remove(); clearTimeout(toastT);
  const t = document.createElement("div"); t.className = "toast"; t.id = "toast"; t.setAttribute("role", "status");
  t.innerHTML = `<span>${esc(msg)}</span>${action ? `<button>${esc(action)}</button>` : ""}`;
  if (action) t.querySelector("button").onclick = () => { fn(); t.remove(); };
  document.body.appendChild(t); toastT = setTimeout(() => mvToastOut(t), ms || (action ? 5000 : 2600));
}
function feuilleDit(m, bad){ const b = $("#g-fst"); if (b?.isConnected) { b.hidden = !m; b.textContent = m || ""; b.classList.toggle("bad", !!bad); frTypo(b); } else if (m) toast(m); }

brancher({openSheet:ouvreFeuille, closeSheet:fermeFeuille, toast:message});

/* ce que font ses boutons */
agir({
  "close-sheet": () => closeSheet()
});
