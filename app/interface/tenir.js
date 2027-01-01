/* Tako · interface/tenir.js
   Garder le doigt : les raccourcis d'un onglet, d'un cours ou d'une fiche.
   ============================== GARDER LE DOIGT (6.0) ==============================
   Le doigt gardé sur un onglet, un cours ou une fiche ouvre ses raccourcis juste à côté : un toucher au lieu de trois. Le doigt peut glisser
   jusqu'à l'un d'eux et se lever dessus, comme sur l'écran d'accueil de l'iPhone. Sur un ordinateur, c'est le clic droit. Rien n'est caché
   là : chaque raccourci existe aussi dans sa page.
   Dans la page : data-tenir="cours:<id>". Dans le fichier du domaine : tenir("cours:", id => [{t:"Réviser en cartes", a:`data-act="…"`}]). */
"use strict";
const TN = {t:0, el:null, x:0, y:0, on:null, L:[], lache:0}; /* on : le menu ouvert ; lache : le clic qui suit le doigt levé ne compte pas */
const tnItems = k => TENIR.filter(([d]) => k === d || d.endsWith(":") && k.startsWith(d)).flatMap(([d, f]) => { try { return [f(k.slice(d.length))].flat().filter(Boolean); } catch (e) { erreur(e, "raccourcis " + k); return []; } }).slice(0, 5);
function tnOuvre(el){
  const L = TN.L = tnItems(el.dataset.tenir); if (!L.length) return false; tnFerme(true); hap("coche");
  const m = document.createElement("div"); m.className = "mdoigt"; m.setAttribute("role", "dialog"); m.setAttribute("aria-modal", "true"); m.setAttribute("aria-label", "Raccourcis"); m.innerHTML = `<div class="mdoigt-m" role="menu" aria-label="Raccourcis">${L.map((z, i) => `<button role="menuitem" ${z.a || `data-act="tn-fait" data-k="${i}"`}><b>${esc(z.t)}</b>${z.s ? `<small>${esc(z.s)}</small>` : ""}</button>`).join("")}</div>`;
  document.body.append(m); frTypo(m); el.classList.add("mdoigt-de"); TN.on = m; TN.de = el;
  const M = m.firstChild, r = el.getBoundingClientRect(), w = M.offsetWidth, h = M.offsetHeight, haut = r.top > innerHeight / 2, x = clamp(r.left + r.width / 2 - w / 2, 12, innerWidth - w - 12), y = clamp(haut ? r.top - h - 12 : r.bottom + 12, 12, innerHeight - h - 12);
  M.style.cssText = `left:${x}px;top:${y}px;transform-origin:${r.left + r.width / 2 - x}px ${haut ? "100%" : "0"}`; void M.offsetWidth; m.classList.add("on");
  m.addEventListener("click", e => { e.target.closest(".mdoigt-m button") ? setTimeout(tnFerme, 0) : tnFerme(); }); if (!TN.doigt) M.querySelector("button").focus({preventScroll:true}); return true;
}
function tnFerme(vite){ const m = TN.on; if (!m) return; TN.on = null; TN.de?.classList.remove("mdoigt-de"); TN.de = null; m.inert = true; if (vite === true || calm()) return m.remove(); m.classList.remove("on"); setTimeout(() => m.remove(), 180); }
/* le bouton du menu qui est sous le doigt */
const tnSous = t => { const b = document.elementFromPoint(t.clientX, t.clientY)?.closest?.(".mdoigt-m button") || null; TN.on.querySelectorAll(".mdoigt-m button").forEach(z => z.classList.toggle("sous", z === b)); return b; };
document.addEventListener("touchstart", e => {
  clearTimeout(TN.t); TN.el = null; if (TN.on || e.touches.length > 1) return; const el = e.target.closest?.("[data-tenir]"), t = e.touches[0]; if (!el || $("#scrim")) return;
  Object.assign(TN, {el, x:t.clientX, y:t.clientY, doigt:true}); TN.t = setTimeout(() => { if (TN.el !== el || RG.el || !el.isConnected) return; prsOff(); if (tnOuvre(el)) { TN.glisse = true; swp.el = null; } else TN.el = null; }, 380);
}, {passive:true});
document.addEventListener("touchmove", e => { const t = e.touches[0]; if (TN.on && TN.glisse) { if (e.cancelable) e.preventDefault(); tnSous(t); return; } if (TN.el && Math.hypot(t.clientX - TN.x, t.clientY - TN.y) > 9) { clearTimeout(TN.t); TN.el = null; } }, {passive:false});
document.addEventListener("touchend", e => { clearTimeout(TN.t); TN.el = null; if (!TN.on || !TN.glisse) return; TN.glisse = false; TN.lache = Date.now(); if (e.cancelable) e.preventDefault(); const b = tnSous(e.changedTouches[0]); if (b) { b.classList.remove("sous"); TN.lache = 0; b.click(); } }, {passive:false});
document.addEventListener("touchcancel", () => { clearTimeout(TN.t); TN.el = null; TN.glisse = false; }, {passive:true});
document.addEventListener("click", e => { if (TN.lache && Date.now() - TN.lache < 500) { TN.lache = 0; e.stopPropagation(); e.preventDefault(); } }, true);
document.addEventListener("contextmenu", e => { const el = e.target.closest?.("[data-tenir]"); if (!el) return; e.preventDefault(); if (TN.on || TN.el) return; TN.doigt = false; tnOuvre(el); });
couche({ouverte:() => !!TN.on, ferme:tnFerme, devant:true});

/* ce que font ses boutons */
agir({ "tn-fait": (b, {k}) => { const z = TN.L[+k]; tnFerme(true); z?.fait(); } });
touche(4, ev => {
  if (!TN.on) return false; const B = [...TN.on.querySelectorAll(".mdoigt-m button")], i = B.indexOf(document.activeElement);
  if (ev.key === "Escape") { const d = TN.de; tnFerme(); d?.focus?.({preventScroll:true}); } else if (ev.key === "ArrowDown" || ev.key === "ArrowUp") B[(i + (ev.key === "ArrowDown" ? 1 : B.length - 1)) % B.length]?.focus(); else return ev.key !== "Enter" && ev.key !== " " && ev.key !== "Tab";
  ev.preventDefault(); return true;
});
