/* Tako · interface/navigation.js
   Aller d'un écran à l'autre, revenir, garder sa place. */
"use strict";
/* 2.50 : quatre onglets. Progrès vit dans Entraînement, le profil derrière la pieuvre en haut à droite. */
const TABS = [["jour","Le jour","tjour"],["seances","Séances","tseances"],["jeu","Mon jeu","tjeu"],["ecole","Dojo","tecole"],["nutrition","Forme","tcorps"]];
const TAB_OF = t => t === "progres" ? "seances" : t;
/* 4.0 : la barre du bas dit cinq mots ; une pastille glisse sous celui qui est ouvert */
function tbTrait(){
  const tb = document.querySelector(".tabbar"), b = tb?.querySelector('button[aria-current="page"]'), p = tb?.querySelector(".tb-pill"); if (!p) return;
  tb.classList.toggle("tb-none", !b); if (!b || !b.offsetWidth) return; /* cachée pendant qu'on lit : tbRo la reprend quand elle revient */
  const col = matchMedia("(min-width:1000px)").matches /* la même limite que la feuille de style : un iPad couché a le menu à gauche lui aussi */, k = col ? `translateY(${b.offsetTop}px)` : `translateX(${b.offsetLeft}px)`, neuf = !p.style.transform; if (neuf) p.style.transition = "none"; p.style.width = col ? "" : b.offsetWidth + "px"; p.style.transform = k; if (neuf) { void p.offsetWidth; p.style.transition = ""; }
}
ecoute(window, "resize", () => requestAnimationFrame(tbTrait)); quand("pret", () => document.fonts?.ready.then(tbTrait));
const tbRo = () => { const tb = document.querySelector(".tabbar"); if (tb && window.ResizeObserver) new ResizeObserver(() => tbTrait()).observe(tb); };
/* 2.56.1 : le bouton retour reste à portée de pouce. Dès que le lien « ‹ … » du haut de l'écran sort de la vue (on a défilé),
   un bouton flottant le remplace en haut à gauche (sous la vidéo quand une fiche joue son extrait). */
function navBackSync(){
  let nb = document.getElementById("navback");
  if (!nb) { nb = document.createElement("button"); nb.id = "navback"; nb.type = "button"; nb.hidden = true; document.body.appendChild(nb);
    nb.addEventListener("click", () => { const b = view()?.querySelector(".back"); if (b) { NAV.hint = "pop"; b.click(); } });
    /* 2.121 : en lisant (on descend), le bouton s'efface pour ne pas couvrir le texte ; il revient dès qu'on remonte un peu */
    const sc = $("#scroller"); let y0 = 0, main = -1e4; /* 6.5 : la barre des onglets (barre-off) ne s'en va que si c'est le doigt ou la molette qui descend, jamais quand l'app va d'elle-même à un endroit */
    for (const e of ["touchmove", "wheel"]) sc?.addEventListener(e, () => { main = performance.now(); }, {passive:true}); sc?.addEventListener("scroll", () => { const y = clamp(sc.scrollTop, 0, Math.max(0, sc.scrollHeight - sc.clientHeight)) /* sans le rebond de l'iPhone, qui ferait croire qu'on remonte */, d = y - y0; document.body.classList.toggle("scr", y > 6); if (Math.abs(d) < 8) return; const bas = d > 0 && y > 80; document.body.classList.toggle("nb-down", bas); if (!bas || performance.now() - main < 4000) document.body.classList.toggle("barre-off", bas); y0 = y; }, {passive:true}); }
  navBackSync.io?.disconnect(); nb.classList.remove("on");
  const b = view()?.querySelector(".back"); /* 2.124.1 : pas de bouton flottant sur une fiche (rien par-dessus le texte) */
  if (!b || b.matches(".fk-back,.di-x") || typeof IntersectionObserver !== "function") { nb.hidden = true; return; }
  nb.hidden = false; nb.innerHTML = `${I.back}<span>${esc(b.textContent.trim())}</span>`; nb.setAttribute("aria-label", "Revenir : " + b.textContent.trim());
  const top = () => navBackSync.st ??= parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--safe-t")) || 0; /* relu seulement quand l'écran tourne */
  /* 2.66.1 : le bouton flottant apparaît dès que « Retour » n'est plus entièrement visible. À moitié sous la barre d'état,
     il était presque intouchable : sur iPhone, cette zone appartient à iOS (toucher la barre remonte la page). */
  navBackSync.io = new IntersectionObserver(([en]) => nb.classList.toggle("on", en.intersectionRatio < .98 && en.boundingClientRect.top < innerHeight / 2), {threshold:[0, .98, 1], root:$("#scroller") || null, rootMargin:`-${Math.round(top() + (document.body.classList.contains("studying") ? document.getElementById("vstudy")?.offsetHeight || 0 : 0))}px 0px 0px 0px`});
  navBackSync.io.observe(b);
}
ecoute(window, "resize", () => { navBackSync.st = null; });
/* 2.137 : dans Mon jeu, le plan d'un cours et ton jeu ouvert sont des pages à part entière : elles glissent, et chacune garde sa place */
const navSub = () => state.sub && state.mode === "direct" ? state.sub + "~direct" : state.sub || (state.tab === "jeu" ? state.crf ? "plan:" + state.crf : state.jxEdit ? "mien" : "" : "");
const navKeep = () => { if (render.k) state.scroll[render.k] = scrTop(); };
/* Aller à une adresse. Un onglet peut lire la sienne à sa façon (quand("va") rend la sous-page à garder : Mon jeu et ses plans) */
function allerA(tab, sub = null, garde){
  if (updGo(tab, sub)) return; const pk = render.k, t = state.tab, z = annonce("va", tab, sub); navKeep(); if (z !== undefined) sub = z;
  state.tab = tab; state.sub = sub; state.mode = null; state.forD = state.newD = state.edJ = null; $("#toast")?.remove(); closeSheet(); render(); arrive(pk, t, garde);
}
/* La page est ouverte : tout en haut, ou là où on l'avait laissée (garde) ; puis chacun pose ce qu'il a à poser (quand("arrive")) */
function arrive(pk, t, garde){
  garde ||= NAV.last === "pop";
  toTop(); const nk = render.k, y = garde && pk !== nk ? state.scroll[nk] : 0, s = scroller(); if (y) { s.scrollTop = y; if (s.scrollTop < y - 2) requestAnimationFrame(() => { if (render.k === nk) s.scrollTop = y; }); }
  /* VoiceOver et le clavier suivent : la page qui arrive commence à son titre */
  if (pk && pk !== nk) { const h = view().querySelector(".pf-main h1") || view().querySelector("h1"); if (h) { h.tabIndex = -1; h.focus({preventScroll:true}); } }
  if (pk !== nk) annonce("arrive", pk, nk, NAV.last); mvCover(); enterFx(t !== state.tab);
}
/* 2.50 : les écrans glissent comme sur iPhone. On avance : le nouvel écran arrive de la droite ; on revient : il revient de la gauche ;
   on change d'onglet : fondu. Dans Safari, chaque écran avancé est une page de l'historique : le geste « retour » du navigateur marche. */
const NAV = {hint:null, last:null, fromPop:false, skip:false};
function navFx(dir){
  NAV.last = dir;
  if (!standalone()) {
    if (dir === "push" || dir === "next" || dir === "prev") { try { history.pushState({kz:1}, ""); } catch {} }
    else if (dir === "pop" && !NAV.fromPop && history.state?.kz) { NAV.skip = true; history.back(); }
  }
  const v = view(); if (!v || calm()) return; mvGo(dir); if (MV.still || (dir === "pop" && NAV.fromPop)) return;
  v.classList.remove("nav-push", "nav-pop", "nav-tab", "nav-next", "nav-prev"); void v.offsetWidth; v.classList.add("nav-" + dir);
  clearTimeout(navFx.t); navFx.t = setTimeout(() => v.classList.remove("nav-push", "nav-pop", "nav-tab", "nav-next", "nav-prev"), 460);
}
/* 2.127 : un volet ouvert au doigt déplie son contenu en douceur */
ecoute(document, "click", e => { const d = e.target.closest?.("summary")?.parentElement; if (d?.tagName !== "DETAILS" || d.open || calm()) return;
  d.classList.add("d-anim"); clearTimeout(d._da); d._da = setTimeout(() => d.classList.remove("d-anim"), 450); }, true);
/* Les volets repliables gardent leur état quand l'écran se redessine */
ecoute(document, "toggle", e => { const d = e.target; if (d?.matches?.("details.cmore[data-k]")) (state.cmore ||= {})[d.dataset.k] = d.open; else if (d?.matches?.("details.k-calc")) state.kCalc = d.open; else if (d?.matches?.("details.vc-plus")) state.vcPlus = d.open ? (state.sub || "").split(":")[1] : null; else if (d?.matches?.("details.ga-plus")) state.gaPlus = d.open; else if (d?.matches?.("details.fk-plus")) state.fkPlus = d.open ? (state.sub || "") : null; else if (d?.matches?.("details.fk-more")) state.fkMore = d.open; else if (d?.matches?.("details.v-about")) state.vAbout = d.open; }, true);
ecoute(window, "popstate", () => {
  if (NAV.skip) { NAV.skip = false; return; }
  const c = coucheOuverte(); if (c && (c.devant || !$("#scrim"))) return c.ferme(); /* un plein écran se ferme ; la feuille ouverte devant lui, d'abord */
  if ($("#scrim")) { closeSheet(); return; }
  const b = view()?.querySelector(".back"); if (!b) return;
  NAV.fromPop = true; NAV.hint = "pop"; b.click(); NAV.fromPop = false;
});
/* 2.136 : les blocs n'arrivent plus un par un à chaque onglet (l'écran restait vide un quart de seconde) : seulement à l'ouverture de l'app */
function enterFx(tabChange, boot){
  if (calm()) return; const v = view(); if (!v) return;
  v.querySelectorAll("[data-count]").forEach(countUp);
  if (["push", "pop", "next", "prev"].includes(NAV.last)) return;
  v.classList.toggle("boot", !!boot); if (boot && ANI.el) { ANI.el.classList.remove("neuf"); void ANI.el.offsetWidth; ANI.el.classList.add("neuf"); } /* 4.3 : le héros s'avance quand le voile s'ouvre */
  v.classList.remove("enter"); void v.offsetWidth; [...v.children].forEach((c, i) => c.style.setProperty("--i", Math.min(i, 9)));
  v.classList.add("enter"); clearTimeout(enterFx.t); enterFx.t = setTimeout(() => v.classList.remove("enter", "boot"), 1300);
  if (tabChange) { const b = document.querySelector('.tabbar button[aria-current="page"]'); if (b) { b.classList.remove("bump"); void b.offsetWidth; b.classList.add("bump"); } }
}

/* ce que font ses boutons */
agir({
  me: () => go("profil"),
  go: b => go(b.dataset.tab, b.dataset.sub || null)
});
brancher({go:allerA});
quand("dessine", navBackSync, 60);
