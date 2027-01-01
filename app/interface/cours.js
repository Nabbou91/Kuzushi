/* Tako · interface/cours.js
   Ce qu'on montre d'un cours partout pareil : sa plaque, son avancement, son nom en grand. */
"use strict";
/* 4.0 : un cours a une plaque (cadran.js : sa teinte, le nom de l'instructeur) au lieu d'une vignette. Elle remplit sa case, quelle que
   soit sa forme. 4.2 : dessus, sa peinture (oeuvres.js) en encre noire, qui la remplit comme une affiche, et un trait pour son avancée. */
function cvImg(v, p){
  const g = v.ch?.length ? cvProg(v) : null, L = cvLignes(cvNom(v)); if (p == null) p = g ? g.seen / g.n : 0;
  const H = aniOn() && aniHero(v.id); /* 4.3 : son héros, qui dépasse du haut de la carte */
  return `<span class="cvz${H ? " he" : ""}" style="${pigSt(v.id)}" aria-hidden="true">${H ? aniHIm(H, "k") : ""}${p ? `<i class="cv-av${p >= 1 ? " or" : ""}" style="--p:${(p * 100).toFixed(1)}%"></i>` : ""}<b style="--f:${cvTaille(L)}">${L.map(esc).join("<br>")}</b></span>`;
}
const cvProg = v => { const ks = v.ch.map((c, i) => fkey(v, i)); return {n:ks.length, seen:ks.filter(k => vkStatus(k) !== "apprendre").length, m:ks.filter(k => vkStatus(k) === "maitrise").length}; };
/* Un grand titre qui tient toujours : plus il est long, plus il est petit, et aucun mot n'est coupé */
function bigT(t, max){ const n = t.length, w = Math.max(...t.split(/[\s-]+/).map(x => x.length)), f = Math.round(Math.min(max * (n <= 16 ? 1 : n <= 28 ? .88 : n <= 44 ? .74 : .6), 350 / (.5 * w))); return `font-size:min(${f}px,${(f / 3.9).toFixed(1)}vw)`; }
/* « Tout le corps · puissance » : sur une ligne, le point sépare les deux ; quand le nom passe à la ligne, il s'efface au lieu de pendre au bout */
const nomT = n => { const L = String(n).split(" · "); return L.length < 2 ? esc(n) : L.map((x, i) => `<span class="nt">${i ? "<i> · </i>" : ""}${esc(x)}</span>`).join(""); };
/* Le mot du Dojo : le nom de famille du maître ; un cours sans nom de maître garde « Dojo » */
function djNom(v){ const a = vAuthor(v), n = a.split(/\s+/).pop() || ""; return n.length > 1 && n.length <= 14 ? n : a && a.length <= 26 ? a : "Dojo"; }
