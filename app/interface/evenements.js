/* Tako · interface/evenements.js
   Un toucher, une touche, un champ : trouver qui s'en charge (registre.js). Ce fichier ne connaît aucun écran. */
"use strict";
/* ce qu'une action reçoit en plus de son bouton : k et v (data-k, data-v), la séance ouverte, son nom, l'événement */
const contexte = (b, e) => ({a:b.dataset.act, k:b.dataset.k, v:b.dataset.v, e, get x(){ return state.sub ? S(state.sub) : null; }});
function onClick(e){
  if (e.target.id === "scrim") { closeSheet(); return; }
  if (swp.block && Date.now() - swp.block < 350) { swp.block = 0; return; }
  const sw = e.target.closest(".sw"); if (sw && sw.classList.contains("open") && !e.target.closest(".sw-del")) { sw.classList.remove("open"); return; }
  if (!sw) document.querySelectorAll(".sw.open").forEach(o => o.classList.remove("open"));
  const b = e.target.closest("[data-act]"); if (!b) return;
  b.closest("details[data-menu]")?.removeAttribute("open"); /* un menu se referme quand on a choisi */
  /* le sens du glissement, si ce bouton change de page */
  NAV.hint = b.classList.contains("back") ? "pop" : b.closest(".tabbar") ? "tab" : null;
  try { joue(b.dataset.act, b, contexte(b, e)); } catch (err) { erreur(err, "bouton " + b.dataset.act); toast("Ce bouton n'a pas marché. C'est noté dans Profil › À propos."); }
  NAV.hint = null;
}
const onInput = e => { const t = e.target; if (t.closest?.(".stepper,.wval")) t.style.setProperty("--len", lenOf(t.value)); saisie("frappe", t, contexte(t, e)); };
const onChange = e => { saisie("fini", e.target, contexte(e.target, e)); };
/* un fichier choisi : on le prend, et le champ se vide (le même fichier peut être repris) */
const fichier = t => { const f = t.files?.[0]; t.value = ""; return f; };

/* Au clavier (sur un ordinateur) : chaque écran a ses touches (touche, registre.js). Ici, celles de partout */
document.addEventListener("keydown", ev => {
  if (ev.ctrlKey || ev.metaKey || ev.altKey || /^(INPUT|TEXTAREA|SELECT)$/.test(ev.target?.tagName) || ev.target?.isContentEditable) return;
  for (const {f} of TOUCHES) if (f(ev, ev.key)) return;
});
const clic = sel => { const b = document.querySelector(sel); if (b) b.click(); return !!b; };
touche(20, (ev, k) => { if (!$("#fin") || $("#scrim")) return false; if (k === "Escape") { ev.preventDefault(); finHide(); } return true; }); /* la page « c'est fait » : les touches ne vont pas à celle de dessous */
touche(21, (ev, k) => { if (k !== "Escape") return !!$("#scrim"); if ($("#scrim")) closeSheet(); else if (view()?.querySelector(".back")) { ev.preventDefault(); clic("#view .back"); } return true; });
/* 2.124 : 1 à 5 changent d'onglet */
touche(60, (ev, k) => { if (!/^[1-5]$/.test(k) || ev.shiftKey) return false; const b = document.querySelectorAll(".tabbar button")[+k - 1]; if (b) { ev.preventDefault(); b.click(); } return true; });
