/* Tako · interface/ecran.js
   La page et son défilement, la couleur de la barre d'état, les espaces insécables. */
"use strict";
const view = () => $("#view");
/* Les pages défilent dans leur propre conteneur : la barre du bas et le chrono, posés au-dessus, ne bougent jamais (iOS fait trembler les éléments fixes quand toute la page défile). */
const scroller = () => $("#scroller") || document.scrollingElement;
const scrTop = () => scroller().scrollTop;
brancher({toTop(){ scroller().scrollTop = 0; }});
const chartW = () => Math.min(588, Math.max(260, document.documentElement.clientWidth - 64));
/* 4.0 : une page n'a plus de teinte à elle. La barre d'état de l'iPhone prend la couleur de la feuille, ou celle qu'on lui donne
   (la plaque d'un cours) ; sur le fond d'écran, c'est fond.js qui la lit dans l'image. */
const setAccent = () => themeColor();
function themeColor(c){ if (document.body.classList.contains("bg-on")) return; const v = c || getComputedStyle(document.body).getPropertyValue("--haut").trim(); if (v) setTop(v); }
/* Barre d'état opaque (app de l'écran d'accueil) : iOS la peint avec la couleur theme-color. Le haut de la page reçoit un
   fondu de cette même couleur, pour que barre et page ne fassent qu'un. */
function setTop(col){ const i = $("#intro"); if (i && !i.classList.contains("out")) { setTop.k = col; return; } /* 4.5.1 : tant que l'ouverture est là, la barre d'état garde sa couleur ; la page derrière lui donnait la sienne, et une bande se voyait en haut */ document.querySelectorAll('meta[name="theme-color"]').forEach(m => m.setAttribute("content", col)); document.documentElement.style.setProperty("--topc", col); }
/* Les espaces insécables du français : jamais un « : », un « kg » ou un « ? » seul en début de ligne. 2.142 : écrites en \u00a0, car une
   espace insécable tapée telle quelle avait été remplacée par une espace normale, et la fonction ne faisait rien depuis la 2.107. */
function frTypo(root){
  const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT); let n;
  while ((n = w.nextNode())) { const p = n.parentNode && n.parentNode.nodeName; if (p === "SCRIPT" || p === "STYLE" || p === "TEXTAREA") continue;
    const v = n.nodeValue; if (!v.includes(" ")) continue;
    const r = v.replace(/ ([:;?!»·])/g, "\u00a0$1").replace(/« /g, "«\u00a0").replace(/(\d) (kg|kcal|min|s|reps|bpm|m|g|%|h|cm|W|j)(?=[\s.,;:)!?/]|$)/g, "$1\u00a0$2").replace(/(\d)\u00a0h (\d\d)(?!\d)/g, "$1\u00a0h\u00a0$2").replace(/(\d) × (\d)/g, "$1\u00a0×\u00a0$2");
    if (r !== v) n.nodeValue = r; }
}
