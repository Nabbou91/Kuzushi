/* Tako · interface/rendu.js
   Dessiner l'écran ouvert : trouver sa page, l'écrire, et l'annoncer.
   Ce fichier ne connaît aucune page : il cherche celle de l'adresse (page, registre.js), l'écrit (peindre.js), puis
   annonce « dessine » : les courbes, l'affiche, la vidéo et le reste se remettent en place d'eux-mêmes. */
"use strict";
let PAGE = null; /* la page ouverte : {ou, dessine, seul} */
/* Une page rend son texte, ou l'écrit elle-même avec ecris quand elle a quelque chose à faire juste après. La même page redessinée n'est pas
   réécrite : seules ses différences changent. */
const ecris = html => { const c = !PAGE?.seul && !state.onb && CADRES[state.tab]; return peindre(view(), c ? c(html) : html, render.k + "~" + (state.mode || "")); };
function dessinePage(){
  clearTimeout(apresToucher.t);
  if (RG.el) { RG.again = true; return; } /* 2.146 : une ligne est tenue du doigt : on redessinera quand elle sera posée (glisser.js) */
  const debut = !!state.onb; document.body.classList.toggle("onb-on", debut);
  if (debut) { aniTeinte(); PAGE = PAGES.get("onb"); render.k = "onb/" + (state.onb.step || 0); PAGE.dessine(); frTypo(view()); if (state.onb?.step) ambPose(); return; }
  annonce("route"); /* une adresse d'avant, une séance supprimée : chaque page sait corriger les siennes */
  PAGE = pageDe(state.tab, state.sub);
  if (!PAGE) { /* une adresse inconnue mène au Jour ; un onglet dont le fichier ne s'est pas lu se dit, au lieu de mener ailleurs en silence */
    if (!PAGES.has(state.tab)) { if (state.tab === "profil" || TABS.some(z => z[0] === TAB_OF(state.tab))) throw new Error(`« ${state.tab} » ne s'est pas chargé`); state.tab = "jour"; }
    state.sub = null; PAGE = PAGES.get(state.tab);
  }
  /* 2.136 : l'écran qui part est mis de côté avant que le nouveau s'écrive (mouvements.js) */
  const t = state.tab, nk = t + "/" + navSub(), pk = render.k, sens = pk === nk ? null : filPas(nk); if (pk && sens) mvTake(pk, nk);
  aniTeinte(); themeColor(); /* 4.3 : les couleurs du héros de cette page, avant de l'écrire (l'ancienne vient de partir avec les siennes), et le tout haut de l'écran avec */
  document.body.dataset.tab = state.sub ? t + "-sub" : t; annonce("avant");
  document.querySelectorAll(".tabbar button").forEach(b => b.setAttribute("aria-current", b.dataset.tab === TAB_OF(t) ? "page" : "false"));
  render.k = nk; if (!sens) NAV.last = null;
  const suite = state.sub && PAGE.ou !== t ? state.sub.slice(PAGE.ou.length - t.length - 1) : "", h = PAGE.dessine(PAGE.suite = suite); if (typeof h === "string") ecris(h);
  /* le haut des onglets : les cinq titres au même endroit, et toi ; la loupe seulement quand l'écran est trop étroit pour le bouton rond */
  const hd = view().querySelector(".screen>header.top:first-child, header.top:first-child"), nu = !state.sub && !state.mode, hs = t === "profil" ? view().querySelector(":scope>header.top") : hd;
  if (hd && nu && TABS.some(z => z[0] === t)) hd.classList.add("top-tab");
  if (hs && nu && innerWidth < 360 && !navSub() && !hs.querySelector("[data-act=ec-search]")) { hs.classList.add("loupe"); hs.insertAdjacentHTML("beforeend", `<button class="ibtn" data-act="ec-search" aria-label="Chercher ou faire">${I.search}</button>`); }
  if (hd && nu && TABS.some(z => z[0] === t) && !hd.querySelector(".avatar")) hd.insertAdjacentHTML("beforeend", `<button class="avatar" data-act="me" aria-label="Profil et réglages"><i class="oct" aria-hidden="true"></i></button>`);
  const rep = !!view().querySelector(":scope>.cd-bas"); document.body.classList.toggle("rep-on", rep); document.body.classList.toggle("bas-on", rep || !!view().querySelector(":scope>.fk-flip")); /* le bas de l'écran est pris (des réponses, les flèches d'une fiche) : la barre s'efface */
  tbTrait(); if (pk && sens) navFx(sens);
  annonce("dessine");
}
/* 2.67.3 : si un écran plante (par exemple des fichiers de deux versions mélangés juste après une mise à jour), on le dit au lieu d'afficher une
   page à moitié vide, avec un bouton qui recharge l'app proprement */
function dessine(){
  if (!view()) return; /* l'app n'a pas encore posé sa page */
  try { return dessinePage(); }
  catch (e) { console.error(e); panneNote(e, "page " + state.tab + (state.sub ? "/" + state.sub : "")); const v = view(); if (!v) return;
    v.innerHTML = `${state.sub ? backTo(state.tab, "Retour") : ""}<div class="card" style="margin-top:12px"><b>Cette page n'a pas pu s'afficher</b>
      <p class="small" style="margin:6px 0 10px">Souvent, c'est une mise à jour arrivée à moitié. Recharger l'app règle ça ; tes données ne bougent pas.</p>
      <button class="btn block" data-act="hard-reload">Recharger l'app</button><p class="small" style="margin-top:8px;opacity:.7">${esc(String(e?.message || e).slice(0, 160))} · ${VERSION}</p></div>`;
    /* 2.123.2 : l'app se recharge d'elle-même, une fois toutes les 5 minutes au plus */
    try { if (navigator.serviceWorker?.controller && !(Date.now() - +(sessionStorage.getItem("kz-autofix") || 0) < 300000)) { sessionStorage.setItem("kz-autofix", String(Date.now())); setTimeout(() => document.querySelector('[data-act="hard-reload"]')?.click(), 400); } } catch {} }
}
/* 2.140 : un champ perd la main quand on touche un bouton. Redessiner à cet instant remplaçait le bouton avant la fin du toucher :
   il ne se passait rien, il fallait toucher deux fois. On redessine après le toucher, et jamais pendant qu'on écrit dans un autre champ. */
let tapOn = false;
document.addEventListener("pointerdown", () => { tapOn = true; }, {capture:true, passive:true});
["pointerup", "pointercancel"].forEach(t => document.addEventListener(t, () => { tapOn = false; }, {capture:true, passive:true}));
function apresToucher(){ clearTimeout(apresToucher.t); apresToucher.t = setTimeout(() => { if (tapOn) return apresToucher(); if (document.activeElement?.matches?.("#view input,#view textarea")) return; dessine(); }, 80); }
/* 4.14 : ce qui arrive tout seul (la Bibliothèque lue, un cours envoyé, les minutes comptées) ne redessine jamais pendant un toucher ni pendant
   qu'on écrit : la page repartait de zéro et le texte tapé disparaissait. On attend que la main soit libre. */
const ecrit = () => !!document.activeElement?.matches?.("#view textarea,#view input:not([type=checkbox],[type=radio],[type=range],[type=file],[type=button])");
function mainLibre(){ clearTimeout(mainLibre.t); if (tapOn || ecrit()) mainLibre.t = setTimeout(mainLibre, 250); else dessine(); }
brancher({render:dessine, renderSoon:apresToucher, renderLibre:mainLibre});
quand("dessine", () => frTypo(view()), 14);

/* ce que font ses boutons */
agir({
  /* l'app se relit en entier ; les affiches et les fonds, qui ne changent pas, restent sur l'appareil */
  "hard-reload": () => { (async () => { try { const ks = await caches.keys(); await Promise.all(ks.filter(x => x.startsWith("kuzushi-")).map(x => caches.delete(x))); const rg = await navigator.serviceWorker?.getRegistration(); await rg?.update(); } catch {} location.reload(); })(); }
});
