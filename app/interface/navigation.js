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
addEventListener("resize", () => requestAnimationFrame(tbTrait)); document.fonts?.ready.then(tbTrait);
const tbRo = () => { const tb = document.querySelector(".tabbar"); if (tb && window.ResizeObserver) new ResizeObserver(() => tbTrait()).observe(tb); };
/* 2.56.1 : le bouton retour reste à portée de pouce. Dès que le lien « ‹ … » du haut de l'écran sort de la vue (on a défilé),
   un bouton flottant le remplace en haut à gauche (sous la vidéo quand une fiche joue son extrait). */
function navBackSync(){
  let nb = document.getElementById("navback");
  if (!nb) { nb = document.createElement("button"); nb.id = "navback"; nb.type = "button"; nb.hidden = true; document.body.appendChild(nb);
    nb.addEventListener("click", () => { const b = view()?.querySelector(".back"); if (b) { NAV.hint = "pop"; b.click(); } });
    /* 2.121 : en lisant (on descend), le bouton s'efface pour ne pas couvrir le texte ; il revient dès qu'on remonte un peu */
    const sc = $("#scroller"); let y0 = 0; sc?.addEventListener("scroll", () => { const y = sc.scrollTop, d = y - y0; document.body.classList.toggle("scr", y > 6); if (Math.abs(d) < 8) return; document.body.classList.toggle("nb-down", d > 0 && y > 80); y0 = y; }, {passive:true}); }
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
addEventListener("resize", () => { navBackSync.st = null; });
/* 2.137 : dans Mon jeu, le plan d'un cours et ton jeu ouvert sont des pages à part entière : elles glissent, et chacune garde sa place */
const navSub = () => state.sub && state.mode === "direct" ? state.sub + "~direct" : state.sub || (state.tab === "jeu" ? state.crf ? "plan:" + state.crf : state.jxEdit ? "mien" : "" : "");
const navKeep = () => { if (render.k) state.scroll[render.k] = scrTop(); };
function allerA(tab, sub = null){ if (updGo(tab, sub)) return; const tabChange = tab !== state.tab; navKeep(); if (!/^fiche:/.test(sub || "")) state.crfFrom = state.atFrom = null;
  /* 2.145 : Récupération et le bilan de la semaine s'ouvrent de plusieurs endroits, et « retour » y ramène */
  if (tab === "jour" && sub === "yagura" && state.sub !== "bilan") state.ygVia = state.tab; if (tab === "jour" && sub === "bilan") state.bilVia = state.sub;
  state.tab = tab; state.sub = sub; state.mode = null; state.forD = state.newD = state.edJ = null; $("#toast")?.remove(); closeSheet(); const pk0 = render.k; render(); toTop();
  /* 2.136 : revenir rouvre la page d'avant là où on l'avait laissée */
  if (NAV.last === "pop" && pk0 !== render.k) { const y = state.scroll[render.k]; if (y) scroller().scrollTop = y; }
  navLand(pk0, render.k); mvCover(); enterFx(tabChange); }
/* 2.127 : en revenant d'une fiche à la page du cours, la liste s'ouvre sur cette fiche, qui s'allume un instant */
function navLand(pk, nk){
  const m = /^ecole\/fiche:([^:]+):(\d+)$/.exec(pk || ""), n = /^ecole\/video:(.+)$/.exec(nk || ""); if (!m || !n || m[1] !== n[1]) return;
  const r = document.getElementById("vc" + m[2]), s = scroller(); if (!r || !s) return;
  s.scrollTop = Math.max(0, r.getBoundingClientRect().top - s.getBoundingClientRect().top + s.scrollTop - s.clientHeight * .4);
  r.classList.add("vc-was"); setTimeout(() => r.classList.remove("vc-was"), 1600);
}
/* Barre d'onglets : chaque onglet garde l'écran et la position où on l'a laissé. Retoucher l'onglet ouvert ramène à son accueil. */
const TAB_KEEP = /^(yagura|bilan|semaine|techniques|video:|fiche:|[a-z0-9_-]+$)/;
function goTab(tab){
  if (tab === state.tab) { if (tab === "jeu" && navSub()) { navKeep(); state.crf = null; state.jxEdit = false; NAV.hint = "pop"; go(tab); } else if (state.sub) go(tab); else scroller().scrollTo?.({top:0, behavior:calm() ? "auto" : "smooth"}); return; }
  const L = (state.lastSub ||= {}); L[state.tab] = state.sub && TAB_KEEP.test(state.sub) && !["quiz", "revision", "import", "analyse"].includes(state.sub) ? state.sub : null;
  const sub = L[tab] && (tab !== "seances" || S(L[tab]) || /^semaine$/.test(L[tab])) ? L[tab] : null;
  go(tab, sub);
  const y = state.scroll[render.k]; if (y) requestAnimationFrame(() => { scroller().scrollTop = y; });
}
/* 2.50 : les écrans glissent comme sur iPhone. On avance : le nouvel écran arrive de la droite ; on revient : il revient de la gauche ;
   on change d'onglet : fondu. Dans Safari, chaque écran avancé est une page de l'historique : le geste « retour » du navigateur marche. */
const NAV = {hint:null, last:null, fromPop:false, skip:false};
function navFx(pk, nk){
  const [pt, ps] = pk.split("/"), [nt, ns] = nk.split("/");
  let dir = NAV.hint || (pt !== nt ? (["progres", "profil"].includes(nt) || ns ? "push" : "tab") : !ns ? "pop" : "push");
  /* 2.127 : d'une fiche à l'autre du même cours, la page glisse dans le sens de la lecture */
  { const fa = /^fiche:([^:]+):(\d+)$/.exec(ps || ""), fb = /^fiche:([^:]+):(\d+)$/.exec(ns || ""); if (pt === nt && fa && fb && fa[1] === fb[1] && dir !== "pop") dir = +fb[2] > +fa[2] ? "next" : "prev"; }
  NAV.hint = null; NAV.last = dir;
  if (!standalone()) {
    if (dir === "push" || dir === "next" || dir === "prev") { try { history.pushState({kz:1}, ""); } catch {} }
    else if (dir === "pop" && !NAV.fromPop && history.state?.kz) { NAV.skip = true; history.back(); }
  }
  const v = view(); if (!v || calm()) return; mvGo(dir); if (MV.still || (dir === "pop" && NAV.fromPop)) return;
  v.classList.remove("nav-push", "nav-pop", "nav-tab", "nav-next", "nav-prev"); void v.offsetWidth; v.classList.add("nav-" + dir);
  clearTimeout(navFx.t); navFx.t = setTimeout(() => v.classList.remove("nav-push", "nav-pop", "nav-tab", "nav-next", "nav-prev"), 460);
}
/* 2.127 : un volet ouvert au doigt déplie son contenu en douceur */
document.addEventListener("click", e => { const d = e.target.closest?.("summary")?.parentElement; if (d?.tagName !== "DETAILS" || d.open || calm()) return;
  d.classList.add("d-anim"); clearTimeout(d._da); d._da = setTimeout(() => d.classList.remove("d-anim"), 450); }, true);
/* Les volets repliables gardent leur état quand l'écran se redessine */
document.addEventListener("toggle", e => { const d = e.target; if (d?.matches?.("details.cmore[data-k]")) (state.cmore ||= {})[d.dataset.k] = d.open; else if (d?.matches?.("details.k-calc")) state.kCalc = d.open; else if (d?.matches?.("details.vc-plus")) state.vcPlus = d.open ? (state.sub || "").split(":")[1] : null; else if (d?.matches?.("details.ga-plus")) state.gaPlus = d.open; else if (d?.matches?.("details.fk-plus")) state.fkPlus = d.open ? (state.sub || "") : null; else if (d?.matches?.("details.fk-more")) state.fkMore = d.open; else if (d?.matches?.("details.v-about")) state.vAbout = d.open; }, true);
addEventListener("popstate", () => {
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
  v.classList.toggle("boot", !!boot); if (boot && typeof ANI !== "undefined" && ANI.el) { ANI.el.classList.remove("neuf"); void ANI.el.offsetWidth; ANI.el.classList.add("neuf"); } /* 4.3 : le héros s'avance quand le voile s'ouvre */
  v.classList.remove("enter"); void v.offsetWidth; [...v.children].forEach((c, i) => c.style.setProperty("--i", Math.min(i, 9)));
  v.classList.add("enter"); clearTimeout(enterFx.t); enterFx.t = setTimeout(() => v.classList.remove("enter", "boot"), 1300);
  if (tabChange) { const b = document.querySelector('.tabbar button[aria-current="page"]'); if (b) { b.classList.remove("bump"); void b.offsetWidth; b.classList.add("bump"); } }
}

/* ce que font ses boutons */
agir({
  tab: b => { if (b.closest(".tabbar")) goTab(b.dataset.tab); else go(b.dataset.tab); },
  me: () => { state.profBack = TAB_OF(state.tab); go("profil"); },
  go: b => go(b.dataset.tab, b.dataset.sub || null)
});
brancher({go:allerA});
quand("dessine", navBackSync, 60);
