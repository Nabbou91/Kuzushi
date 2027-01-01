/* Tako · noyau/peindre.js
   Écrire une page sans la refaire : seul ce qui change est touché.
   (6.0) Chaque page est un texte HTML ; avant, toucher un bouton jetait toute la page et la réécrivait : le
   clavier se fermait, un volet se repliait, VoiceOver repartait du début, les courbes se retraçaient. Les bons outils d'aujourd'hui comparent
   ce qui était voulu et ce qui l'est maintenant, et ne touchent que la différence (React, et pour du HTML simple : idiomorph, Turbo 8).

   peindre(el, html, cle) : même clé que la fois d'avant = on ajuste ; autre clé = une page neuve.
   On compare les deux textes voulus entre eux (le modèle d'avant, gardé, et le nouveau), jamais la page vivante : ce que le reste de l'app y a
   ajouté (une affiche, une courbe, une espace insécable, un volet ouvert au doigt) n'est pas une différence, et reste.
   Un élément venu d'ailleurs qui doit survivre même quand on refait tout porte data-tenu. */
"use strict";
const MODELES = new WeakMap(), GERES = new WeakSet();
/* le modèle m et sa copie vivante v avancent ensemble : chaque nœud du modèle sait lequel il a donné */
function peintLie(m, v){ m._v = v; GERES.add(v); let a = m.firstChild, b = v.firstChild; while (a) { peintLie(a, b); a = a.nextSibling; b = b.nextSibling; } }
function peintNeuf(m){ const v = document.importNode(m, true); peintLie(m, v); return v; }
function peindre(el, html, cle = ""){
  const t = document.createElement("template"), M = MODELES.get(el), meme = !!M && M.cle === cle; t.innerHTML = html; const N = t.content;
  if (meme) peintFusion(el, M.n, N); else peintTout(el, N, true);
  MODELES.set(el, {cle, n:N}); return meme;
}
/* tout réécrire ; ce qui est tenu reste, en tête, sauf pour une page neuve */
function peintTout(el, N, neuve){
  const garde = neuve ? [] : [...el.children].filter(x => x.dataset.tenu != null), f = document.createDocumentFragment(); for (const m of N.childNodes) f.appendChild(peintNeuf(m));
  for (const x of [...el.childNodes]) if (!garde.includes(x)) x.remove(); el.appendChild(f);
}
/* l'identité d'un nœud : ce qui fait que c'est « le même » d'un dessin à l'autre */
const peintSorte = n => n.nodeName + "." + (n.getAttribute("class") || "").split(" ")[0];
function peintQui(n){
  if (n.nodeType !== 1) return "#" + n.nodeType; if (n.id) return "i:" + n.id; const d = n.dataset || {}; if (d.cle) return "c:" + d.cle;
  const a = [d.act, d.k, d.v, d.sub, d.tab, d.i, d.f, d.d, d.rgi, d.rgl, d.key].filter(x => x != null).join("|"), titre = /^(SECTION|DETAILS|ARTICLE|FIELDSET)$/.test(n.nodeName) ? n.querySelector("h1,h2,h3,summary b,legend")?.textContent || "" : "";
  return peintSorte(n) + "|" + a + "|" + titre.slice(0, 40);
}
/* v : la page vivante ; A : le modèle d'avant ; B : le nouveau */
function peintFusion(v, A, B){
  const a = [...A.childNodes], b = [...B.childNodes];
  for (const n of a) if (n._v?.parentNode !== v) return peintTout(v, B); /* un morceau réécrit à la main (innerHTML) : on ne sait plus qui est qui */
  const de = new Array(b.length).fill(null); let i = 0, x = a.length, y = b.length;
  while (i < x && i < y && a[i].isEqualNode(b[i])) { de[i] = a[i]; i++; }
  while (x > i && y > i && a[x - 1].isEqualNode(b[y - 1])) de[--y] = a[--x];
  /* au milieu : d'abord ceux qui ont la même identité, puis, pour ce qui reste, le premier libre de la même sorte */
  const libres = a.slice(i, x), prend = (k, j) => { de[k] = libres[j]; libres.splice(j, 1); };
  if (libres.length && i < y) {
    const Q = new Map(); for (const n of libres) { const q = peintQui(n); (Q.get(q) || Q.set(q, []).get(q)).push(n); }
    for (let k = i; k < y; k++) { const L = Q.get(peintQui(b[k])); if (L?.length) prend(k, libres.indexOf(L.shift())); }
    for (let k = i; k < y; k++) if (!de[k] && b[k].nodeType === 1 && !b[k].id) { const s = peintSorte(b[k]), j = libres.findIndex(n => n.nodeType === 1 && !n.id && peintSorte(n) === s); if (j >= 0) prend(k, j); }
  }
  for (const n of libres) n._v.remove();
  /* chacun à sa place, dans l'ordre ; ce qui vient d'ailleurs ne compte pas, et on ne déplace que ce qui doit l'être (un nœud déplacé
     recommence ses animations, une vidéo se recharge) */
  let avant = null; const suite = n => { let s = n ? n.nextSibling : v.firstChild; while (s && !GERES.has(s)) s = s.nextSibling; return s; };
  for (let k = 0; k < b.length; k++) {
    const m = b[k], o = de[k]; let n;
    if (!o) { n = peintNeuf(m); v.insertBefore(n, avant ? avant.nextSibling : suite(null)); }
    else { n = m._v = o._v; if (suite(avant) !== n) v.insertBefore(n, suite(avant));
      if (m.nodeType !== 1) { if (n.nodeValue !== m.nodeValue && n.nodeValue.replace(/\u00a0/g, " ") !== m.nodeValue) n.nodeValue = m.nodeValue; }
      else { peintAttributs(n, o, m); if (n.nodeName === "TEXTAREA") peintTexte(n, o, m); else if (m.firstChild || o.firstChild) peintFusion(n, o, m); } }
    avant = n;
  }
}
/* un champ de texte long : son contenu est sa valeur, et on ne change jamais ce que tu es en train d'écrire */
function peintTexte(n, o, m){ if (o.textContent !== m.textContent && n !== document.activeElement) { n.textContent = m.textContent; n.value = m.textContent; } }
/* La page vivante finit comme si on l'avait réécrite : chaque attribut voulu y est. Ceux que la main ou l'app font vivre (un volet ouvert, une
   image déjà chargée, un champ rempli, un style) ne changent que si ce qui est voulu a changé. */
const PEINT_VIT = /^(open|src|srcset|value|checked|selected|style)$/, PEINT_MAIN = ["disabled", "hidden", "aria-disabled", "aria-busy"]; /* éteint ou caché à la main en attendant : redessiner le rallume */
function peintAttributs(n, o, m){
  for (const a of PEINT_MAIN) if (n.hasAttribute(a) && !m.hasAttribute(a)) n.removeAttribute(a);
  for (const {name} of [...o.attributes]) if (!m.hasAttribute(name) && name !== "class" && name !== "style") { n.removeAttribute(name); if (name === "checked" || name === "selected") n[name] = false; }
  const c0 = o.getAttribute("class"), c1 = m.getAttribute("class"); if (c0 !== c1) for (const c of o.classList) if (!m.classList.contains(c)) n.classList.remove(c);
  if (c1) for (const c of m.classList) if (!n.classList.contains(c)) n.classList.add(c);
  if (o.getAttribute("style") !== m.getAttribute("style")) peintStyle(n, o.style, m.style);
  for (const {name, value} of m.attributes) { if (name === "class" || name === "style" || (PEINT_VIT.test(name) ? o : n).getAttribute(name) === value) continue;
    n.setAttribute(name, value); if (name === "value") { if (n !== document.activeElement) n.value = value; } else if (name === "checked" || name === "selected") n[name] = true; }
}
/* ce que l'app a posé elle-même dans le style (une largeur mesurée, un glissement) n'est pas au modèle : on n'y touche pas */
function peintStyle(n, P, N){ for (const p of P) if (!N.getPropertyValue(p)) n.style.removeProperty(p); for (const p of N) if (N.getPropertyValue(p) !== P.getPropertyValue(p)) n.style.setProperty(p, N.getPropertyValue(p), N.getPropertyPriority(p)); }
