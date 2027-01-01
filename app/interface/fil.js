/* Tako · interface/fil.js
   Le fil : les pages par où tu es passé, pour revenir d'où tu viens et reprendre où tu en étais.
   ============================== LE FIL (6.0) ==============================
   Les pages par où tu es passé. « Retour » ramène là d'où tu viens, telle que tu l'as laissée (le jour ouvert, la hauteur de la page), quel que
   soit le chemin. Avant, chaque page avait son parent écrit en dur, et neuf variables retenaient les exceptions : une fiche ouverte depuis
   Le jour revenait au cours.
   Il se tient tout seul, au moment où une page différente se dessine (rendu.js) :
     une page de plus s'ajoute au bout ; celle d'où l'on vient y ramène ;
     finir (les cartes, un quiz) ou remonter à la page du dessus (d'une fiche à son cours) ramène aussi à celle qu'on avait ouverte plus tôt ;
     une fiche prend la place de la fiche d'avant du même cours ; la liste d'une séance, celle de son direct ; une page de passage, rien ne la garde ;
     l'accueil d'un onglet repart de zéro.
   Chaque onglet garde son bout de fil : la barre du bas rouvre la page où on l'avait laissé. Sans page d'avant (une notification, un lien),
   « retour » mène au parent que la page donne à backTo. */
"use strict";
const FIL = {p:[], t:{}, par:null}; /* par : la page du dessus, celle que la page ouverte donne à backTo */
/* de quoi rouvrir une page telle quelle */
const FIL_ETAT = ["tab", "sub", "mode", "crf", "jxEdit", "day", "dayVia", "forD", "sel"];
const filAvant = () => FIL.p[FIL.p.length - 2] || null;
const filRacine = () => !navSub() && TABS.some(z => z[0] === state.tab);

/* Une page différente va s'écrire : sa place dans le fil. Rend le sens du passage : push, pop, next, prev ou tab */
function filPas(nk){
  const L = FIL.p, der = L[L.length - 1], h = NAV.hint, F = k => /^(ecole\/fiche:.+):(\d+)$/.exec(k || ""), a = F(der?.k), b = F(nk), via = z => z.dayVia ? z.day : null, autre = z => /^seances\/./.test(nk) && via(z) !== via(state); let sens = h, i = L.length - 1;
  while (i >= 0 && (L[i].k !== nk || autre(L[i]))) i--; /* la même séance, un autre jour, est une autre page */
  if (filRacine()) { sens ||= L.some(z => TAB_OF(z.tab) === state.tab) ? "pop" : "tab"; L.length = 0; }
  else if (a && b && a[1] === b[1]) { if (h !== "pop") sens = +b[2] > +a[2] ? "next" : "prev"; L.pop(); }
  else if (i >= 0 && (h === "pop" || h === "tab" || i === L.length - 2 || der.par === nk || der.passe)) { sens ||= "pop"; L.length = i; }
  else { if (der && (h === "pop" || der.passe === 1 || der.k === nk + "~direct")) L.pop(); sens ||= "push"; }
  L.push({k:nk, tab:state.tab}); if (L.length > 20) L.shift(); NAV.hint = FIL.par = null; return sens;
}
/* La page est écrite : de quoi la rouvrir, et son nom pour le « retour » de la suivante */
function filNom(){
  const n = PAGE?.nom, t = (typeof n === "function" ? n(PAGE.suite || "") : n) || (filRacine() && TABS.find(z => z[0] === state.tab)[1]) || view()?.querySelector("h1")?.textContent.trim() || "Retour";
  return t.length > 26 ? t.slice(0, 24).trimEnd() + "…" : t;
}
function filNote(){
  const L = FIL.p, z = L[L.length - 1]; if (!z) return; z.k = render.k; for (const c of FIL_ETAT) z[c] = state[c] ?? null; z.nom = filNom(); z.passe = PAGE?.passe || 0; z.par = FIL.par;
  if (L[L.length - 2]?.k === z.k) L.splice(-2, 1);
}
/* Rouvrir une page du fil telle qu'on l'avait laissée. Par la barre du bas, le jour qu'on remplit reste celui qu'on remplissait */
function filOuvre(z, barre){
  const pk = render.k, t = state.tab, via = state.dayVia, d = state.day; navKeep(); $("#toast")?.remove(); closeSheet();
  for (const c of FIL_ETAT) state[c] = z[c] ?? null; if (barre && !z.dayVia) { state.day = via ? null : d; state.dayVia = false; }
  render(); arrive(pk, t, true);
}
function retour(){ const z = filAvant(); if (!z) return false; if (updGo(z.tab, z.sub)) return true; NAV.hint = "pop"; filOuvre(z); return true; }

/* --- Les onglets : chacun garde la page et la hauteur où on l'a laissé ; retoucher celui qui est ouvert ramène à son accueil --- */
const filSain = L => { const Z = [...L]; while (Z.length && Z[Z.length - 1].passe === 1) Z.pop(); return Z; };
function goTab(tab){
  const ici = TAB_OF(state.tab), P_ = FIL.p; if (tab === ici) { if (filRacine()) scroller().scrollTo?.({top:0, behavior:calm() ? "auto" : "smooth"}); else go(tab); return; }
  let i = P_.length; while (i && TAB_OF(P_[i - 1].tab) === ici) i--; FIL.t[ici] = P_.slice(i);
  let j = P_.length; while (j && TAB_OF(P_[j - 1].tab) !== tab) j--; const L = filSain(j ? P_.slice(0, j) : FIL.t[tab] || []), z = L[L.length - 1]; delete FIL.t[tab];
  NAV.hint = "tab"; if (!z) return go(tab, null, true); if (updGo(z.tab, z.sub)) return; FIL.p = L.slice(0, -1); filOuvre(z, true);
}

/* --- Reprendre : iOS ferme l'app dès qu'on en ouvre quelques autres. Rouverte dans la demi-heure, elle revient à la page où tu étais, à la
   même hauteur, sans refaire toute l'ouverture. « kuzushi.ici » reste sur le téléphone, hors des sauvegardes --- */
const ICI_K = "kuzushi.ici", ICI_MS = 18e5;
function filGarde(){
  if (!DB.meta.onboarded || state.onb || !FIL.p.length) return; navKeep(); const p = FIL.p.slice(-8); while (p.length && p[p.length - 1].passe) p.pop();
  try { if (p.length) localStorage.setItem(ICI_K, JSON.stringify({at:Date.now(), p, y:p.map(z => Math.round(state.scroll[z.k] || 0))})); else localStorage.removeItem(ICI_K); } catch {}
}
/* Le fil d'avant : {p, vite, vif}. De moins d'une demi-heure, l'ouverture est vite faite, et vif, il rouvre la page où tu étais (Le jour, lui,
   laisse le réglage « À l'ouverture » décider) ; plus vieux, il ne sert qu'à quitter une séance en direct */
function filReprend(){
  let o = null; try { o = JSON.parse(localStorage.getItem(ICI_K) || "null"); localStorage.removeItem(ICI_K); } catch {} const d = Date.now() - +o?.at;
  const p = d >= 0 && d < 144e5 && Array.isArray(o.p) ? o.p.filter(z => z && typeof z.k === "string" && pageDe(z.tab, z.sub)) : []; if (!p.length) return null;
  p.forEach((z, i) => { if (+o.y?.[i]) state.scroll[z.k] = +o.y[i]; }); return {p, vite:d < ICI_MS, vif:d < ICI_MS && p[p.length - 1].k !== "jour/"};
}
/* La dernière page de ce fil redevient celle qu'on va dessiner */
function filPose(p){ const z = p[p.length - 1]; FIL.p = p.slice(0, -1); for (const c of FIL_ETAT) state[c] = z[c] ?? null; }
document.addEventListener("visibilitychange", () => { if (document.hidden) filGarde(); }); addEventListener("pagehide", filGarde);

/* ce que font ses boutons */
agir({
  retour: () => { if (!retour()) go("jour"); },
  tab: b => { if (b.closest(".tabbar")) goTab(b.dataset.tab); else go(b.dataset.tab); }
});
quand("dessine", filNote, 58);
