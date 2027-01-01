/* Tako · noyau/prises.js
   Ce que les couches du bas demandent à l'écran sans le connaître : dire quelque chose, redessiner, changer de page, ouvrir une feuille.
   L'interface y branche ses vraies fonctions (brancher). Sans elle, par exemple dans les essais qui font tourner les calculs hors du
   navigateur, ces demandes ne font rien. */
"use strict";
const PRISES = {};
const brancher = o => { Object.assign(PRISES, o); };
/* redessiner : tout de suite ; quand la main est libre (ce qui arrive tout seul) ; après le toucher en cours (un champ qu'on quitte) */
function render(){ return PRISES.render?.(); }
function renderLibre(){ return PRISES.renderLibre?.(); }
function renderSoon(){ return PRISES.renderSoon?.(); }
/* aller ailleurs, et revenir en haut */
function go(tab, sub = null){ return PRISES.go?.(tab, sub); }
function toTop(){ return PRISES.toTop?.(); }
/* un message, avec un bouton s'il le faut : toast("Séance effacée.", "Annuler", () => …) */
function toast(...a){ return PRISES.toast?.(...a); }
/* une feuille qui monte du bas */
function openSheet(...a){ return PRISES.openSheet?.(...a); }
function closeSheet(...a){ return PRISES.closeSheet?.(...a); }
/* une vibration : "tap", "set", "coche"… */
function hap(k){ return PRISES.hap?.(k); }
