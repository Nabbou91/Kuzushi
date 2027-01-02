/* Tako · interface/coque.js
   Ce qui entoure les pages : la barre du bas, le repos, la place de la page dans l'écran du téléphone. */
"use strict";
/* iOS (app installée) : il arrive que la fenêtre que voit la page s'arrête une soixantaine de points avant le bas de l'écran.
   On mesure l'écart et on prolonge le fond et le défilement jusqu'en bas, pour éviter la bande unie sous la barre.
   4.7.2 : seulement si la page commence tout en haut, derrière l'heure (sa marge du haut n'est pas nulle). Quand elle commence sous la barre
   d'état, comme sur l'iPhone de sa vidéo, elle finit bien au bas de l'écran : l'écart, c'est la barre d'état. L'app le comptait quand même, la barre
   d'onglets touchait le trait du bas et « Continuer » sortait de l'écran à la fin d'une séance. */
const hautSur = () => { const e = document.createElement("i"); e.style.cssText = "position:absolute;visibility:hidden;padding-top:env(safe-area-inset-top,0px)"; document.documentElement.append(e); const v = parseFloat(getComputedStyle(e).paddingTop) || 0; e.remove(); return v; };
function fitGap(){ const sa = standalone(), port = innerHeight >= innerWidth, sh = port ? Math.max(screen.height, screen.width) : Math.min(screen.height, screen.width), g = sa && (!port || hautSur() > 0) ? Math.round(sh - innerHeight) : 0;
  const gap = g > 0 && g < 140 ? g : 0, flou = sa && !NATIVE && /iP(hone|ad|od)/.test(navigator.userAgent) && innerHeight > 700 /* sur un petit écran, la place compte plus */ && hautSur() === 0, sig = gap + "|" + sa + "|" + flou;
  /* Safari renvoie un resize à chaque fois que sa barre d'adresse se replie : sans ce garde-fou, la page refaisait le fond à chaque fois. */
  if (fitGap.sig === sig) return; fitGap.sig = sig;
  document.documentElement.style.setProperty("--vgap", gap + "px");
  /* iOS (bug WebKit 301994) laisse une bande de 59 points sous la page dans l'app de l'écran d'accueil. Seul le fond de la
     page (html) s'y dessine : fond.js y prolonge la scène, la barre d'onglets reste flottante au-dessus. */
  /* 6.4 : iOS 26 floute les 35 premiers points de ce qui défile sous l'heure (vu sur sa capture : la date et Koro-sensei étaient flous). Quand la page
     commence sous la barre d'état, tout ce qui se lit en haut descend d'autant. */
  document.documentElement.classList.toggle("ios-flou", flou);
  document.body?.classList.toggle("band", gap > 0); document.body?.classList.toggle("sbar", sa && !NATIVE); bgBand(); }
ecoute(window, "resize", fitGap); ecoute(window, "orientationchange", () => setTimeout(fitGap, 300));
function shell(){
  fitGap(); setTimeout(fitGap, 1200); /* les marges de l'iPhone arrivent parfois après la page */
  document.body.insertAdjacentHTML("afterbegin", `<div id="aura" aria-hidden="true"><span class="veil"></span></div><div id="cvbg" aria-hidden="true"></div><div id="scroller"><main id="view" class="screen"></main></div><i class="tb-fade" aria-hidden="true"></i>
  <nav class="tabbar" aria-label="Navigation"><i class="tb-pill" aria-hidden="true"></i>${TABS.map(([k, l]) => `<button data-act="tab" data-tab="${k}" data-tenir="onglet:${k}"><span>${l}</span></button>`).join("")}<a class="tb-srch" data-act="ec-search" role="button" tabindex="0"><span>Chercher</span><kbd>/</kbd></a><a class="tb-prof" data-act="go" data-tab="profil" role="button" tabindex="0" aria-label="Profil"><span>Profil</span></a></nav>
  <button class="tb-rond" data-act="ec-search" aria-label="Chercher ou faire">${I.search}</button>
  <div class="timer" id="timer" hidden role="region" aria-label="Repos"><div class="tr" data-act="rest-back"><svg viewBox="0 0 50 50"><circle cx="25" cy="25" r="21" fill="none" stroke="var(--s3)" stroke-width="4"/><circle class="arc" cx="25" cy="25" r="21" fill="none" stroke="var(--tc,var(--c))" stroke-width="4" stroke-linecap="round"/></svg></div><span class="tn num" role="timer" data-act="rest-back">0:00</span><span class="tl"></span><button class="tundo" data-act="rest-undo">Annuler</button><button class="ibtn" data-act="rest-add" aria-label="Ajouter 30 secondes"><b style="font:700 14px var(--d)">+30</b></button><button class="ibtn" data-act="rest-stop" aria-label="Arrêter le repos">${I.close}</button></div>
  <button class="encours" id="encours" data-act="di-open" hidden></button>`);
  tbRo(); document.addEventListener("click", onClick);
  document.addEventListener("change", onChange);
  document.addEventListener("input", onInput);
  document.addEventListener("touchstart", audio, {once:true, passive:true});
  document.addEventListener("touchstart", swipeStart, {passive:true});
  document.addEventListener("touchmove", swipeMove, {passive:true});
  document.addEventListener("touchend", swipeEnd, {passive:true});
  document.addEventListener("touchcancel", swipeEnd, {passive:true});
  document.addEventListener("touchstart", prsStart, {passive:true});
  document.addEventListener("touchmove", prsMove, {passive:true});
  document.addEventListener("touchend", prsEnd, {passive:true});
  document.addEventListener("touchcancel", prsOff, {passive:true});
  document.addEventListener("touchstart", e => { shStart(e); edgeStart(e); }, {passive:true});
  document.addEventListener("touchmove", e => { shMove(e); edgeMove(e); }, {passive:true});
  document.addEventListener("touchend", () => { shEnd(); edgeEnd(); }, {passive:true});
  document.addEventListener("touchcancel", () => { shEnd(); edgeEnd(); }, {passive:true});
  addEventListener("pagehide", flush);
  document.addEventListener("visibilitychange", () => { if (document.hidden) { state.hiddenAt = Date.now(); annonce("cache"); } else annonce("retour", Date.now() - (state.hiddenAt || 0)); });
  setInterval(() => annonce("minute"), 60000);
}
