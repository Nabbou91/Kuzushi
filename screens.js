/* Kuzushi · écrans */
"use strict";
const view = () => $("#view");
/* Les pages défilent dans leur propre conteneur : la barre du bas et le chrono, posés au-dessus, ne bougent jamais (iOS fait trembler les éléments fixes quand toute la page défile). */
const scroller = () => $("#scroller") || document.scrollingElement;
const scrTop = () => scroller().scrollTop;
const toTop = () => { const s = scroller(); s.scrollTop = 0; };
const chartW = () => Math.min(588, Math.max(260, document.documentElement.clientWidth - 64));
/* 4.0 : une page n'a plus de teinte à elle. La barre d'état de l'iPhone prend la couleur de la feuille, ou celle qu'on lui donne
   (la plaque d'un cours) ; sur le fond d'écran, c'est bg.js qui la lit dans l'image. */
const setAccent = () => themeColor();
function themeColor(c){ if (document.body.classList.contains("bg-on")) return; const v = c || getComputedStyle(document.body).getPropertyValue("--haut").trim(); if (v) setTop(v); }
/* Barre d'état opaque (app de l'écran d'accueil) : iOS la peint avec la couleur theme-color. Le haut de la page reçoit un
   fondu de cette même couleur, pour que barre et page ne fassent qu'un. */
function setTop(col){ const i = $("#intro"); if (i && !i.classList.contains("out")) { setTop.k = col; return; } /* 4.5.1 : tant que l'ouverture est là, la barre d'état garde sa couleur ; la page derrière lui donnait la sienne, et une bande se voyait en haut */ document.querySelectorAll('meta[name="theme-color"]').forEach(m => m.setAttribute("content", col)); document.documentElement.style.setProperty("--topc", col); }
const icOf = s => I[SICO.includes(s.ic) ? s.ic : TYPES[s.type].ic];
/* Les espaces insécables du français : jamais un « : », un « kg » ou un « ? » seul en début de ligne. 2.142 : écrites en \u00a0, car une
   espace insécable tapée telle quelle avait été remplacée par une espace normale, et la fonction ne faisait rien depuis la 2.107. */
function frTypo(root){
  const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT); let n;
  while ((n = w.nextNode())) { const p = n.parentNode && n.parentNode.nodeName; if (p === "SCRIPT" || p === "STYLE" || p === "TEXTAREA") continue;
    const v = n.nodeValue; if (!v.includes(" ")) continue;
    const r = v.replace(/ ([:;?!»·])/g, "\u00a0$1").replace(/« /g, "«\u00a0").replace(/(\d) (kg|kcal|min|s|reps|bpm|m|g|%|h|cm|W|j)(?=[\s.,;:)!?/]|$)/g, "$1\u00a0$2").replace(/(\d)\u00a0h (\d\d)(?!\d)/g, "$1\u00a0h\u00a0$2").replace(/(\d) × (\d)/g, "$1\u00a0×\u00a0$2");
    if (r !== v) n.nodeValue = r; }
}
/* 2.50 : quatre onglets. Progrès vit dans Entraînement, le profil derrière la pieuvre en haut à droite. */
const TABS = [["jour","Le jour","tjour"],["seances","Séances","tseances"],["jeu","Mon jeu","tjeu"],["ecole","Dojo","tecole"],["nutrition","Forme","tcorps"]];
const TAB_OF = t => t === "progres" ? "seances" : t;
function render(){
  if (typeof renderSoon === "function") clearTimeout(renderSoon.t);
  if (RG.el) { RG.again = true; return; } /* 2.146 : une ligne est tenue du doigt : on redessinera quand elle sera posée (ranger.js) */
  if (state.onb) { aniTeinte(); document.body.classList.add("onb-on"); renderOnb(); frTypo(view()); if (state.onb?.step) ambPose(); return; }
  document.body.classList.remove("onb-on");
  /* L'école a son onglet depuis la 2.37 : les anciens chemins (Séances › Mes vidéos, Aujourd'hui › révision) y mènent. */
  if ((state.tab === "seances" && /^(videos$|video:|fiche:|import$|analyse$)/.test(state.sub || "")) || (state.tab === "jour" && state.sub === "revision")) { state.tab = "ecole"; if (state.sub === "videos") state.sub = null; }
  /* une séance supprimée ou un vieux lien : la page de l'onglet, entière */
  if (state.tab === "seances" && state.sub && !S(state.sub) && !/^(semaine|perso|techniques)$/.test(state.sub)) state.sub = null;
  /* 2.136 : l'écran qui part est mis de côté avant que le nouveau s'écrive (mouv.js) */
  { const nk = state.tab + "/" + navSub(); if (render.k && render.k !== nk) mvTake(render.k, nk); }
  aniTeinte(); themeColor(); /* 4.3 : les couleurs du héros de cette page, avant de l'écrire (l'ancienne vient de partir avec les siennes), et le tout haut de l'écran avec : certaines pages l'oubliaient */
  const t = state.tab; document.body.dataset.tab = state.sub ? t + "-sub" : t; if (typeof timerMini === "function") timerMini();
  document.body.classList.toggle("di-on", typeof diOn === "function" && diOn());
  if (typeof bgFocus === "function") bgFocus(t === "seances" && S(state.sub)?.type === "salle" && state.mode !== "edit");
  document.querySelectorAll(".tabbar button").forEach(b => b.setAttribute("aria-current", b.dataset.tab === TAB_OF(t) ? "page" : "false"));
  const nk = t + "/" + navSub(), pk = render.k; render.k = nk; if (pk === nk) NAV.last = null;
  ({jour:renderJour, seances:renderSeances, jeu:typeof renderJeu === "function" ? renderJeu : renderJour, ecole:renderEcole, nutrition:renderNutrition, progres:renderProgres, profil:renderProfil}[t] || renderJour)();
  /* Vitrine : sur les onglets principaux, un bouton pour contempler le fond. */
  const hd = view().querySelector(".screen>header.top:first-child, header.top:first-child");
  if (hd && !state.sub && !state.mode && TABS.some(z => z[0] === t)) hd.classList.add("top-tab"); /* 2.136 : les cinq titres au même endroit */
  /* 2.143 : la loupe, au même endroit partout où il y a de quoi chercher (sur PC, elle est dans le menu de gauche) */
  const hs = t === "profil" ? view().querySelector(":scope>header.top") : hd;
  if (hs && !state.sub && !state.mode && ["seances", "jeu", "ecole", "profil"].includes(t) && !navSub() && !hs.querySelector("[data-act=ec-search]")) hs.insertAdjacentHTML("beforeend", `<button class="ibtn" data-act="ec-search" aria-label="Rechercher">${I.search}</button>`);
  if (hd && !state.sub && !state.mode && ["jour", "seances", "jeu", "ecole", "nutrition"].includes(t) && !hd.querySelector(".avatar")) hd.insertAdjacentHTML("beforeend", `<button class="avatar" data-act="me" aria-label="Profil et réglages"><i class="oct" aria-hidden="true"></i></button>`);
  document.body.classList.toggle("bas-on", !!view().querySelector(":scope>.fk-flip,:scope>.cd-bas")); /* le bas de l'écran est pris : la barre s'efface */
  tbTrait(); if (pk && pk !== nk) navFx(pk, nk);
  if (typeof crvAll === "function") crvAll();
  anAfter(); luneTout(view());
  frTypo(view()); mvCars(); rgAfter();
  if (typeof ygAfter === "function") ygAfter();
  if (typeof wakeSync === "function") wakeSync();
  if (typeof cvSync === "function") cvSync();
  if (typeof bgPage === "function") bgPage();
  if (typeof fkFond === "function") fkFond();
  if (typeof vStudySync === "function") vStudySync();
  if (typeof nAfter === "function") nAfter();
  navBackSync();
  /* la barre de la fiche se recolle et se resynchronise sur le nouvel écran */
  if (typeof fkSpy === "function") fkSpy();
  oeSync(); /* 4.1 : en dernier : l'œuvre s'accroche à la page une fois que celle-ci a sa forme (cvSync, vStudySync… la changent) */
}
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
function go(tab, sub = null){ if (typeof updGo === "function" && updGo(tab, sub)) return; const tabChange = tab !== state.tab; navKeep(); if (!/^fiche:/.test(sub || "")) state.crfFrom = state.atFrom = null;
  /* 2.145 : Yagura et le bilan de la semaine s'ouvrent de plusieurs endroits, et « retour » y ramène */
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
/* ============================== ANIMATIONS ==============================
   Discrètes : entrée des écrans, chiffres qui montent, courbes qui se tracent. Rien ne bouge si l'iPhone demande de réduire les animations. */
const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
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
  if (run && !$("#scrim")) { runClose(); return; }
  if (CM.on) { cmClose(); return; }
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
function countUp(el){
  const to = +el.dataset.count, t0 = performance.now(), dur = 750, node = el.firstChild; if (!node || !isFinite(to)) return;
  const step = t => { const k = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - k, 3); node.nodeValue = Math.round(to * e).toLocaleString("fr-FR"); if (k < 1) requestAnimationFrame(step); };
  requestAnimationFrame(step);
}
function popFx(sel){ if (calm()) return; const el = typeof sel === "string" ? document.querySelector(sel) : sel; if (!el) return; el.classList.remove("pop"); void el.offsetWidth; el.classList.add("pop"); }
function burst(host){
  if (calm() || !host) return; const b = document.createElement("div"); b.className = "burst";
  b.innerHTML = Array.from({length:16}, (_, i) => `<i style="--a:${(i / 16 * 360 + Math.random() * 14).toFixed(0)}deg;--d:${(60 + Math.random() * 50).toFixed(0)}px;--k:${["var(--c)","var(--act)","var(--cardio)","var(--tapis)"][i % 4]}"></i>`).join("");
  host.appendChild(b); setTimeout(() => b.remove(), 1400);
}
const backTo = (tab, label, sub = "") => `<button class="back" data-act="go" data-tab="${tab}"${sub ? ` data-sub="${sub}"` : ""}>${I.back}${label}</button>`;
const H = (t, sub = "", right = "") => `<header class="top" style="padding-top:2px"><div><h1>${t}</h1>${sub ? `<p class="sub">${sub}</p>` : ""}</div>${right}</header>`;
const stepper = (attr, val, unit, dec, inc, label, mode = "numeric", cls = "") => `<div class="stepper ${cls}"><button ${attr} data-d="${dec}" aria-label="Moins">${I.minus}</button><label class="val"><input ${attr.replace("data-act=\"", "data-x=\"")} inputmode="${mode}" value="${esc(val)}" style="--len:${lenOf(val)}" aria-label="${esc(label)}"><span class="u">${unit}</span></label><button ${attr} data-d="${inc}" aria-label="Plus">${I.add}</button></div>`;
const seg = (act, cur, opts, extra = "") => `<div class="seg" role="group">${opts.map(([v, l]) => `<button data-act="${act}" data-v="${v}" ${extra} aria-pressed="${String(cur) === String(v)}">${l}</button>`).join("")}</div>`;
const field = (id, label, val, attrs = "", unit = "") => `<div class="field"><label for="${id}">${label}</label><div style="position:relative"><input class="input" id="${id}" value="${esc(val ?? "")}" ${attrs}>${unit ? `<span class="unit-in">${unit}</span>` : ""}</div></div>`;

/* ============================== AUJOURD'HUI ============================== */
function blockNote(){
  const w = blockWeek(); if (compOn(today()) || !sessions("salle").length) return ""; /* le jour d'une compétition, rien d'autre ne compte */
  if (reprise() && w <= 2) return `<div class="note"><b>Reprise après une pause.</b> Semaine 1 à 70 % de tes charges d'avant, semaine 2 à 85 %, puis retour progressif. Tako calcule tout.</div>`;
  const k = dechSem(), y = foDechDit(); /* 4.8 : en semaine 7, ou quand Tako l'a décidé (force.js, foDecharge) */
  if (w === k) return `<div class="alert"><b>Semaine ${w} : décharge.</b> ${y?.tot && y.w === w ? `${esc(y.t.split(" : ")[0])}. ` : ""}Moitié des séries, charges −10 %. Tako ajuste tout seul.</div>`;
  if (y?.t && y.w > w && w === 7) return `<div class="note"><b>Pas de décharge cette semaine.</b> ${esc(y.t)} <button class="linkbtn" data-act="fo-dech" data-v="${w}">La faire maintenant</button></div>`;
  if (w === k + 1 && k <= 10) return `<div class="note"><b>Semaine ${w}.</b> La décharge est faite : tes charges repartent de là où elles étaient.</div>`;
  if (w === 12) return `<div class="note"><b>Semaine 12 : dernière du bloc.</b> Lundi, un nouveau bloc repart tout seul à la semaine 1, avec sa décharge en semaine 7.</div>`;
  return "";
}
function compLine(){
  const c = compPlan(); if (!c) return "";
  if (!c.days) return ""; /* le jour même, la compétition est en haut (compHero) */
  return `<button class="note notebtn" data-act="go" data-tab="profil" data-sub="comp"><b>Compétition ${c.days > 1 ? `dans ${c.days} jours · ${PHASES[c.phase][0]}` : "demain"}</b>${c.need != null && c.need > 0 ? `<br>Encore ${f1(c.need)} kg à perdre.` : ""}</button>`;
}
function sessDone(s, date = wday()){ const d = getLog(date, s.id); if (!d) return false; if (s.type === "salle") { const L = exsToday(s, d); return L.length > 0 && L.every(ex => exState(ex, d).done); } return !!(d.done || d.rpe || d.minutes || d.watch); }
function sessStarted(s){ const d = getLog(wday(), s.id); return !!d && (s.type !== "salle" || Object.values(d.sets || {}).some(a => (a || []).some(x => x && x.done))); }
const swipe = (html, type, id) => `<div class="sw"><button class="sw-del" data-act="del" data-v="${type}" data-k="${id}" tabindex="-1">${I.trash}Supprimer</button>${html}</div>`;
function sessRow(s, extra = ""){
  const done = sessDone(s), started = !done && sessStarted(s), yd = !done && !extra ? (s.type === "combat" ? ygMat(s.id) : s.type === "cardio" ? ygCardio(s.id) : s.type === "salle" && ygGym(s.id) ? ygDecisions().find(z => z.sid === s.id && z.type === "salle") : null) : null;
  if (yd) extra = ` · <span class="yg-sub">Yagura : ${esc(yd.t.split(" : ").slice(1).join(" : "))}</span>`;
  return `<button class="li" data-act="open" data-k="${s.id}"><span class="ic" style="--k:${colOf(s)}">${icOf(s)}</span><span><b>${esc(s.name)}</b><span>${esc(subOf(s))}${extra}</span></span><span class="chev">${done ? `<span class="okmark">${I.check}</span>` : started ? `<span class="small">en cours</span>` : I.chev}</span></button>`;
}
function weighCard(){
  const p = P(), st = weightStats(), dd = wday(), past = pastDay(), v = num(p.weights?.[dd]) ?? st.last ?? num(p.startW) ?? 70, has = p.weights?.[dd] != null;
  return `<div class="card wcard"><div class="row" style="justify-content:space-between;flex-wrap:nowrap"><h3 class="h3">${past ? "Pesée " + (dayDiff(today(), dd) === 1 ? "d'hier" : "du " + esc(fmtDate(dd, {weekday:"long", day:"numeric"}))) : "Pesée du matin"}</h3><button class="pbtn" data-act="tab" data-tab="nutrition">Tendance</button></div>
    <div class="wtop"><label class="wval"><input id="wIn" inputmode="decimal" value="${esc(f1(v))}" style="--len:${lenOf(f1(v))}" aria-label="Poids ce matin en kg"><span class="u">kg</span></label>${st.d != null ? `<p class="wtr"><b>${st.d >= 0 ? "+" : "−"}${f1(Math.abs(st.d))} kg</b><span>en une semaine</span></p>` : ""}</div>
    <div class="wrow"><button data-act="w-step" data-d="-0.1" aria-label="Moins 100 g">${I.minus}</button><button data-act="w-step" data-d="0.1" aria-label="Plus 100 g">${I.add}</button>
    <button class="btn wsave${has ? " sec" : ""}" data-act="w-save" data-d="${dd}" aria-label="${has ? "Mettre à jour la pesée" : past ? "Noter la pesée de ce jour" : "Noter la pesée du jour"}">${has ? I.check + "Notée" : "Noter"}</button></div></div>`;
}
/* Saisie d'un jour passé : bandeau rappel sur tous les écrans de séance. */
const dayLabel = (d = wday()) => { const n = dayDiff(today(), d); return n === 0 ? "aujourd'hui" : n === 1 ? "hier" : fmtDate(d, {weekday:"long", day:"numeric", month:"long"}); };
function pastBanner(){
  if (!pastDay()) return "";
  return `<div class="note daynote"><span>Tu remplis <b>${esc(dayLabel())}</b>${dayDiff(today(), wday()) === 1 ? ` (${esc(fmtDate(wday(), {weekday:"long", day:"numeric"}))})` : ""}. Ce que tu notes s'enregistre à cette date.</span><button class="btn sm sec" data-act="day-set" data-v="">Revenir à aujourd'hui</button></div>`;
}
function installCard(){
  return !standalone() && !DB.meta.hideInstall ? `<div class="card hint-card"><div class="row" style="justify-content:space-between;align-items:flex-start;flex-wrap:nowrap"><div><b>Installe Tako sur ton téléphone</b><p class="small" style="margin-top:4px">Sur iPhone, dans Safari : bouton Partager, puis « Sur l'écran d'accueil ». L'app s'ouvre en plein écran et marche hors ligne.</p></div><button class="ibtn" data-act="hide-install" aria-label="Masquer">${I.close}</button></div></div>` : "";
}
/* Cartes d'Aujourd'hui que l'on peut masquer (le bilan du matin et la séance restent toujours) */
const JOUR_CARDS = [["bilan","Ta semaine","Le résumé, du dimanche soir au lundi midi"],["yagura","Yagura","Ton état du jour et ce qu'elle a réglé"],["kcal","Calories du jour","Ton objectif de calories et de protéines"],["revision","Révision des fiches","Les fiches à revoir aujourd'hui"],["video","Cours du jour","Le cours lié à ta séance de tapis"],["pesee","Pesée du matin","Aussi dans Forme"],["checkin","Ce matin","Sommeil, forme et douleurs au réveil"]];
/* 2.97 : par défaut, Aujourd'hui garde la séance du jour, Reprendre et la révision. Les autres cartes se rallument dans « Choisir les cartes ». */
const JH_OFF = ["video", "yagura", "kcal", "pesee", "checkin"];
const jh = k => (P().jourHide || JH_OFF).includes(k);
function jourCardsSheet(){
  openSheet(`<h2>Cartes d'Aujourd'hui</h2><p class="small">La séance du jour, la carte Reprendre et la révision restent toujours affichées.</p>
    <div class="list" style="margin-top:12px">${JOUR_CARDS.map(([k, t, d]) => `<button class="li noic" data-act="jour-card" data-v="${k}" aria-pressed="${!jh(k)}"><span><b>${t}</b><span>${d}</span></span><span class="tgl${jh(k) ? "" : " on"}" aria-hidden="true"></span></button>`).join("")}</div>`);
}
/* 2.139 : les premiers exercices, par leur nom : on sait ce qui attend sans ouvrir la séance */
function exNames(s, n = 3){
  const L = exsToday(s, getLog(wday(), s.id)).map(e => e.n), r = L.length - n; if (!L.length) return "";
  return r > 1 ? `${L.slice(0, n).join(", ")} et ${r} autres` : L.length > 1 ? `${L.slice(0, -1).join(", ")} et ${L[L.length - 1]}` : L[0];
}
/* 4.0 : l'heure d'une séance de tapis, tirée des réglages : la première à l'heure du cours, les suivantes à la file */
function heureDe(s, L = sessOn(wday())){
  if (s.type !== "combat") return ""; let [h, m] = clsStart().split(":").map(Number), t = h * 60 + (m || 0);
  for (const x of L.filter(x => x.type === "combat")) { if (x.id === s.id) break; t += x.dur || 60; }
  return `${Math.floor(t / 60) % 24} h${t % 60 ? " " + String(t % 60).padStart(2, "0") : ""}`;
}
/* Ce qui se lit devant une séance : son heure, sinon ce qu'elle est */
const quandDe = (s, L) => heureDe(s, L) || (s.type === "mobilite" ? /soir/i.test(s.name) ? "Ce soir" : "Souple" : TYPES[s.type].n);
/* 4.8 : la durée d'une séance de salle suit ses séries du jour et ton rythme (force.js) */
const durDe = (s, d = wday()) => s.type === "salle" ? foDuree(s, {kind:s.id, date:d, sets:{}, forme:"normal"}) : s.dur;
/* Le nom d'une séance, en grand : une, deux ou trois lignes, à gauche de l'œuvre */
function rondNom(n){
  const D_ = n.split(" · "), L = D_.length === 2 && D_.every(x => x.length <= 11) ? D_.map((x, i) => i ? x.charAt(0).toUpperCase() + x.slice(1) : x) : cvLignes(n.replace(/ · /g, " "), 52, 246 / EM), m = Math.max(...L.map(x => x.length));
  return `<b class="rd-n" style="--f:${Math.min(L.length > 2 ? 42 : 52, 246 / EM / m).toFixed(1)}">${L.map(esc).join("<br>")}</b>`;
}
/* 4.1 : la semaine est une lune (oeuvres.js). Elle se remplit à chaque séance ; autour, un segment par séance, l'aiguille rouge sur la
   prochaine. Le jour, c'est un soleil qui se lève. Pleine, tout est en or. La toucher ouvre la semaine. */
function rondSem(){
  const W = semWeek(), plein = W.plan > 0 && W.ok >= W.plan, n = W.plan || 12, p = W.plan ? W.ok / W.plan : 0;
  return `<button class="rond${plein ? " or" : ""}" style="--pp:${p.toFixed(3)}" data-act="tab" data-tab="seances" aria-label="${W.plan ? `Ta semaine : ${W.ok} séance${W.ok > 1 ? "s" : ""} faite${W.ok > 1 ? "s" : ""} sur ${W.plan}` : "Ta semaine"}">${aniVu() ? "" : `<span class="rd-d">${luneHtml(p)}</span>`}${anneau("sem", p, {n, now:W.plan > 0, vif:1, w:aniVu() ? 2.6 : 0})}</button>`; /* 4.3 : le cercle seul, autour du poing du héros */
}
const heroNom = (haut, nom, at = "") => `<${at ? "button" : "div"} class="hs-head"${at}><span class="hs-k">${esc(haut)}</span>${rondNom(nom)}</${at ? "button" : "div"}>`;
/* 2.136, refait en 4.0 : la séance du jour dans le cadran, les exercices qui attendent, un bouton */
function heroSess(s, verb){
  const yd = s.type === "combat" ? ygMat(s.id) : s.type === "cardio" ? ygCardio(s.id) : s.type === "salle" && ygGym(s.id) ? ygDecisions().find(z => z.sid === s.id && z.type === "salle") : null, past = pastDay();
  const kick = sessStarted(s) ? "En cours" : s.type === "mobilite" && isRestOn(wday()) ? `Repos · ${s.dur || 10} min` : s.type === "combat" ? `${heureDe(s)} · ${s.dur || 60} min` : `${TYPES[s.type].n}${durDe(s) ? ` · ${durDe(s)} min` : ""}`;
  const chg = s.type === "salle" && !past && !sessStarted(s) ? foResume(s, {kind:s.id, date:today(), sets:{}, forme:ygGym(s.id) === "fatigue" ? "fatigue" : "normal"}) : "";
  const go = `<button class="btn block cta hs-go" data-act="${verb === "C'est fait" ? "mat-ok" : s.type === "salle" && !past ? "di-open" : s.type !== "combat" && verb === "Commencer" ? "run" : "open"}" data-k="${s.id}">${verb}</button>`, dec = decBtn(s, "ibtn hs-dec");
  return `<div class="hero-s">${past ? `<button class="hs-head" data-act="open" data-k="${s.id}"><span class="hs-k">${esc(kick)}</span><span class="hs-n" style="${bigT(s.name, 58)}">${nomT(s.name)}</span></button>` : rondSem() + heroNom(kick, s.name, ` data-act="open" data-k="${s.id}" aria-label="${esc(`${s.name}, ouvrir la séance`)}"`)}
    ${s.type === "salle" ? `<p class="hs-x">${esc(exNames(s))}${chg ? `. <b>${esc(chg)}.</b>` : ""}</p>` : ""}
    ${yd ? `<button class="hs-yg" data-act="go" data-tab="jour" data-sub="yagura"><b>${esc(ygNet(yd)[1] || yd.t)}.</b> <u>Pourquoi ?</u></button>` : ""}
    ${dec ? `<div class="hs-a">${go}${dec}</div>` : go}</div>`;
}
/* 4.0 : derrière la date, deux semaines : la dernière et celle-ci. Un jour passé se touche pour le
   compléter, un jour à venir pour voir ce qui est prévu. */
function weekDots(){
  const t = today(), m = addDays(mondayOf(t), -7), did = new Set(allLogs().filter(l => l.date >= m && S(l.kind) && S(l.kind).type !== "mobilite" && (l.done || l.rpe || l.minutes || l.watch || Object.values(l.sets || {}).some(A => (A || []).some(x => x?.done)))).map(l => l.date));
  return `<div class="jw" role="group" aria-label="Deux semaines">${["L","M","M","J","V","S","D"].map(x => `<span aria-hidden="true">${x}</span>`).join("")}${Array.from({length:14}, (_, i) => { const d = addDays(m, i), dw = pd(d).getDay(), rest = isRestOn(d), ok = did.has(d), n = pd(d).getDate();
    return `<button class="${[ok ? "f" : "", d === t ? "n" : "", d === wday() && d !== t ? "s" : "", d > t ? "v" : "", rest && !ok ? "z" : ""].filter(Boolean).join(" ")}" data-act="${d > t ? "jw-see" : "day-set"}" data-v="${d === t ? "" : d}"${d > t ? ` aria-expanded="${state.jwD === d}"` : ""} aria-label="${esc(DAYN[dw])} ${n}${d === t ? ", aujourd'hui" : ""} : ${ok ? "fait" : rest ? "repos" : d > t ? "prévu" : "rien de noté"}">${ok ? `<i class="tamp"></i>` : ""}<b>${n}</b></button>`; }).join("")}</div>`;
}
/* 2.139 : un jour à venir se touche : ce qui est prévu ce jour-là, par le nom des séances. En bas de page, la même chose pour demain.
   Ce qui revient tous les jours (la souplesse du soir) n'apprend rien : il n'est pas répété. */
const compRow = () => `<button class="sm-r cp-r" data-act="go" data-tab="profil" data-sub="comp" style="--k:var(--or)"><i aria-hidden="true"></i><b>Compétition</b></button>`;
const daily = id => dowsOf(id).length === 7;
const planOf = d => sessOn(d).filter(s => s && !daily(s.id));
function aheadCard(d, close){
  const L = planOf(d), t = dayDiff(d, today()) === 1 ? "Demain" : DAYN[pd(d).getDay()];
  return `<div class="jw-c"><div class="h2row"><h2>${t}</h2>${close ? `<button class="tbtn" data-act="jw-see" data-v="${d}">Fermer</button>` : `<button class="tbtn" data-act="go" data-tab="seances">Ta semaine</button>`}</div>
    ${compOn(d) ? compRow() : L.length ? L.map(s => `<button class="sm-r" data-act="open" data-k="${s.id}" data-d="${d}" style="--k:${colOf(s)}"><i aria-hidden="true"></i><b>${esc(s.name)}</b><span>${durDe(s, d) ? durDe(s, d) + " min" : ""}</span></button>`).join("") : `<p>Repos.</p>`}</div>`;
}
/* 4.0 : ce qui est fait porte une coche, partout la même */
const tamp = (cl = "") => `<i class="tamp${cl ? " " + cl : ""}" aria-hidden="true"></i><span class="vh">fait</span>`;
/* La couleur d'une séance ne se montre que si tu l'as choisie (Couleur et icône) */
const kSt = s => ` style="--k:${colOf(s)}"${s.col ? " data-kc" : ""}`;
/* 2.130 : une séance faite dit ce qui a été noté (comme une activité terminée dans Forme ou Strava), plus le programme prévu */
function doneSub(s){
  const d = getLog(wday(), s.id) || {}, n = Object.values(d.sets || {}).reduce((a, x) => a + (x || []).filter(z => z && z.done).length, 0);
  return ["Fait", s.type === "salle" && n ? `${n} série${n > 1 ? "s" : ""}` : null, d.minutes ? `${d.minutes} min` : null, d.rpe ? `intensité ${d.rpe}/10` : null, d.km ? `${String(d.km).replace(".", ",")} km` : null].filter(Boolean).join(" · ");
}
function jrRow(s){
  const done = sessDone(s), started = !done && sessStarted(s), yd = !done ? (s.type === "combat" ? ygMat(s.id) : s.type === "cardio" ? ygCardio(s.id) : null) : null;
  return `<button class="li noic jr-row${done ? " jr-ok" : ""}" data-act="open" data-k="${s.id}"${kSt(s)}><span class="jr-h">${esc(quandDe(s))}</span><span><b>${esc(s.name)}</b><span>${esc(done ? doneSub(s) : s.type === "combat" ? subOf(s).replace(/ · \d+ min$/, "") : subOf(s))}${yd ? ` · <span class="yg-sub">Yagura : ${esc(yd.t.split(" : ").slice(1).join(" : "))}</span>` : ""}</span></span>${done ? tamp() : started ? `<span class="chev"><span class="small">en cours</span></span>` : ""}</button>`;
}
function renderJour(){
  if (state.sub === "yagura") return renderYagura();
  if (state.sub === "bilan") return renderBilan();
  if (state.dayVia) { state.day = null; state.dayVia = false; } decAuto();
  const past = pastDay(), d = pd(wday()), dow = d.getDay(), list = sessOn(wday()), w = blockWeek(), W = semWeek(), m = macros(dow), title = past ? dayLabel() : "Aujourd'hui";
  setAccent("var(--nuit2)");
  const jourJ = !past && compOn(today()), main = jourJ ? null : list.find(s => !sessDone(s));
  const verb = s => s.type === "salle" ? (sessStarted(s) ? "Reprendre" : "Commencer") : s.type === "combat" ? (matSoon(s) ? "Préparer" : "C'est fait") : pastDay() || !(s.type === "cardio" ? cardioPhases(s) : mobPhases(s)).length ? "Ouvrir" : "Commencer";
  const rest_ = list.filter(s => s !== main), next = jourJ ? [] : rest_.filter(s => !sessDone(s)), did = rest_.filter(s => sessDone(s)), big = (k, t) => past ? `<div class="hero-s"><span class="hs-k">${k}</span><span class="hs-n" style="${bigT(t, 58)}">${t}</span></div>` : `<div class="hero-s">${rondSem()}${heroNom(k, t)}</div>`;
  const vide = !past && !Object.values(DB.week).flat().length; /* 2.148 : il est venu pour les cours, ou il a tout enlevé */
  const tm = addDays(today(), 1), see = !past && state.jwD > today() && state.jwD <= addDays(mondayOf(today()), 6) ? state.jwD : null;
  /* 2.139 : dans l'ordre des questions du matin : ce que je fais, ce qui suit, ce qui m'attend demain. Les rappels passent après.
     Sur PC, la journée est à gauche, le reste à droite. */
  const ouvert = state.dayPick || past;
  view().innerHTML = `<header class="top jr-top"><div>${past ? `<h1${dayDiff(today(), wday()) === 1 ? "" : ` class="vh"`}>${esc(title.charAt(0).toUpperCase() + title.slice(1))}</h1>` : `<h1 class="vh">Aujourd'hui</h1>`}<button class="daybtn" data-act="day-pick" aria-expanded="${!!ouvert}"><b>${esc((d => d.charAt(0).toUpperCase() + d.slice(1))(fmtDate(wday(), {weekday:"long", day:"numeric", month:"long"})))}${I.chev}</b><small>${past || !W.plan ? `Semaine ${Math.max(1, w)} sur 12` : W.ok >= W.plan ? "Semaine complète" : `${W.ok || "Aucune"} séance${W.ok > 1 ? "s" : ""} sur ${W.plan} cette semaine`}</small></button></div></header>
  ${ouvert ? weekDots() : ""}${see ? aheadCard(see, true) : ""}${pastBanner()}
  <div class="jo"><div class="jo-a">
  ${past ? "" : installCard() + (jh("checkin") ? "" : checkinCard())}
  <section class="sec jr-prog"><h2 class="vh">Au programme</h2>
    ${jourJ ? compHero() : state.reorder ? rangeJour()
      : vide ? `<div class="hero-s">${rondSem()}${heroNom("Aucune séance", "Ta semaine")}<p class="hs-x">Dis tes jours de tapis et de salle : Tako prépare les séances.</p><button class="btn block cta hs-go" data-act="onb-restart">Préparer ma semaine</button></div>`
      : !list.length ? big(`Rien de prévu ${past ? "ce jour-là" : "aujourd'hui"}`, "Repos") : main ? heroSess(main, verb(main)) : big(past ? "Ce jour-là" : "Aujourd'hui", past ? "Tout est fait" : "C'est fait")}
  </section>
  ${state.reorder || !(next.length + did.length) ? "" : `<section class="sec jr-next"><div class="h2row"><h2>${next.length ? "Ensuite" : "Fait"}</h2>${next.length && !past ? `<button class="tbtn" data-act="day-ord">Changer l'ordre</button>` : ""}</div><div class="list">${next.concat(did).map(s => jrRow(s)).join("")}</div></section>`}
  ${past || state.reorder ? "" : painsCard() + matHier()}
  </div><div class="jo-b">
  ${past || jh("bilan") ? "" : bilanCard()}
  ${past || typeof drJourCard !== "function" ? "" : drJourCard()}
  ${past || jh("yagura") ? "" : ygCard()}
  ${jh("kcal") ? "" : `<button class="today" data-act="tab" data-tab="nutrition">
    <div class="kpis" style="margin-top:0"><div class="kpi"><span>À manger</span><b data-count="${m.k}">${n0(m.k)}<small> kcal</small></b></div><div class="kpi"><span>Protéines</span><b data-count="${m.pr}">${m.pr}<small> g</small></b></div></div>
    <p class="small">Glucides ${m.carb} g · lipides ${m.fat} g${dayEx(dow) > weekAvgEx() + 150 ? " · grosse journée, tu manges plus" : ""}</p></button>`}
  ${(r => r ? `<section class="sec">${r}</section>` : "")(!past && !jh("revision") ? revCard() : "")}
  ${!past && typeof allFiches === "function" ? (() => { const A = allFiches().filter(z => vk(z.k).seen).sort((a, b) => vk(a.k).seen < vk(b.k).seen ? 1 : vk(a.k).seen > vk(b.k).seen ? -1 : (P().vlast?.[b.v.id] === b.i) - (P().vlast?.[a.v.id] === a.i))[0]; return A ? `<section class="sec"><h2>Reprendre</h2><button class="card ec-last" data-act="go" data-tab="ecole" data-sub="fiche:${A.v.id}:${A.i}"><span class="ec-th">${cvImg(A.v)}</span><span><b>${esc(A.c.n)}</b><small>${vAuthor(A.v) ? esc(vAuthor(A.v)) : esc(A.v.n)} · fiche ${A.i + 1} sur ${A.v.ch.length}</small></span></button></section>` : ""; })() : ""}
  ${!past && typeof jRevCard === "function" ? jRevCard("jour") : ""}
  ${jh("pesee") ? "" : `<section class="sec">${weighCard()}</section>`}
  ${past || vide || see === tm ? "" : aheadCard(tm)}
  ${(r => r ? `<div class="rappels">${r}</div>` : "")(past ? "" : compLine() + blockNote() + backupCard())}
  ${past ? "" : `<p class="jr-cfg"><button class="tbtn" data-act="jour-cards">Choisir ce que cette page affiche</button></p>`}
  </div></div>`;
}

/* ============================== SÉANCES ============================== */
/* 2.139 : la semaine se lit comme un agenda : chaque jour, ses séances par leur nom (avant, des points de couleur, puis une liste
   par type où il fallait chercher « lun, mer, ven »). Ce qui revient tous les jours est dit une fois, en bas.
   Toucher une séance d'un jour passé l'ouvre à cette date : c'est là qu'on rattrape un oubli. */
function semWeek(){
  const t = today(), m = mondayOf(t), logs = allLogs();
  let plan = 0, ok = 0;
  const days = Array.from({length:7}, (_, i) => { const d = addDays(m, i), L = planOf(d);
    /* une séance notée ce jour-là sans être prévue compte aussi */
    logs.forEach(l => { const s = l.date === d && S(l.kind); if (s && !daily(s.id) && !L.includes(s) && sessDone(s, d)) L.push(s); });
    const R = L.map(s => { const done = d <= t && sessDone(s, d); if (s.type !== "mobilite") { plan++; if (done) ok++; } return {s, done}; });
    return {d, dw:pd(d).getDay(), R}; });
  return {days, plan, ok, chaque:DB.order.map(S).filter(s => s && daily(s.id))};
}
function semHtml(){
  const W = semWeek(), t = today(), pl = n => n > 1 ? "s" : "";
  /* 2.146 : ce qui n'est pas fait se glisse vers un autre jour (appui maintenu, ranger.js) : ça ne change que cette semaine.
     4.0 : l'heure des cours à droite, une coche sur ce qui est fait */
  const row = (s, d, done, fixe, L) => { const enCours = d === t && !done && sessStarted(s), h = L && d >= t && heureDe(s, L);
    return `<button class="sm-r${done ? " ok" : ""}"${fixe || done || enCours ? "" : ` data-rgi="${s.id}"`} data-act="open" data-k="${s.id}" data-d="${d}"${kSt(s)}><i aria-hidden="true"></i><b>${esc(s.name)}</b>${done ? tamp() : enCours ? `<span>en cours</span>` : d < t && s.type === "combat" && matOff(d, s.id) ? `<span>pas venu</span>` : `<span>${h || (durDe(s, d) ? durDe(s, d) + " min" : "")}</span>`}</button>`; };
  return `<section class="sec sm-s"><div class="sm-n"><p>${W.plan ? (W.ok ? `${W.ok} séance${pl(W.ok)}<span> faite${pl(W.ok)}</span> sur ${W.plan}` : `${W.plan} séance${pl(W.plan)} prévue${pl(W.plan)}<span> cette semaine</span>`) : "Rien de prévu<span> cette semaine</span>"}<small>Semaine ${Math.max(1, blockWeek())}<span> sur 12</span> du bloc</small></p><button class="tbtn" data-act="go" data-tab="seances" data-sub="semaine">Semaine type</button></div>
    <div class="rg-z" data-rg="cette" data-rg-long><div class="smw">${W.days.map(({d, dw, R}) => `<div class="sm-d${d === t ? " now" : d < t ? " av" : ""}${R.length || compOn(d) ? "" : " rep"}" data-rgs><h3><b>${d === t ? "auj." : DAYN[dw].slice(0, 3)}</b><span>${pd(d).getDate()}</span></h3>${compOn(d) ? compRow() : ""}<div data-rgl="${d}">${R.map(x => row(x.s, d, x.done, false, R.map(y => y.s))).join("")}${compOn(d) ? "" : `<p class="rg-v">Repos</p>`}</div></div>`).join("")}</div></div>
    ${W.plan > W.ok && hintOnce("rgs") ? `<p class="small rg-n">${PC() ? "Glisse une séance" : "Garde le doigt sur une séance pour la glisser"} vers un autre jour, cette semaine seulement.</p>` : ""}
    ${W.chaque.length ? `<div class="sm-t"><h3>Chaque jour</h3>${W.chaque.map(s => row(s, t, sessDone(s, t), true)).join("")}</div>` : ""}</section>`;
}
function renderSeances(){
  const s = state.sub;
  if (s === "semaine") return renderSemaine();
  if (s === "perso") return renderPerso();
  if (s === "techniques") { state.tab = "jeu"; state.sub = null; return render(); }
  if (s === "videos") return renderVideos();
  if (s && s.startsWith("video:")) { const [, id, ch] = s.split(":"); if (ch != null && ch !== "") { state.sub = `fiche:${id}:${ch}`; return renderFiche(id, ch); } return renderVideo(id); }
  if (s === "import") return renderImport();
  if (s === "analyse") return renderAnalyse();
  if (s && s.startsWith("fiche:")) { const [, id, i] = s.split(":"); return renderFiche(id, i); }
  if (s && S(s)) { const x = S(s); setAccent(colOf(x)); if (x.type === "salle") { state.sel = x.id; return state.mode === "edit" ? renderSalleEdit(x) : state.mode === "direct" && typeof renderDirect === "function" ? renderDirect(x) : renderSalle(x); } if (x.type === "combat") return renderCombat(x); if (x.type === "cardio") return renderCardio(x); return renderMob(x); }
  state.sub = null; setAccent("var(--salle)");
  if (typeof sessRename === "function" && sessRename()) persist();
  /* un jour ouvert depuis la semaine se referme en revenant : on ne reste pas à « hier » sans le vouloir */
  if (state.dayVia) { state.day = null; state.dayVia = false; } decAuto();
  const days = id => daily(id) ? "chaque jour" : dowsOf(id).map(d => DAYN[d].slice(0, 3).toLowerCase()).join(", ");
  const all = DB.order.map(S).filter(Boolean), loose = all.filter(x => !dowsOf(x.id).length), pl = n => n > 1 ? "s" : "";
  const rl = Object.entries(CATALOG.ROUTINES).filter(([rk, R]) => !sessions("mobilite").some(x => (x.items || []).join() === R.items.join()));
  view().innerHTML = `<header class="top"><div><h1>Séances</h1></div><div style="display:flex;gap:8px"><button class="ibtn" data-act="new-sess" aria-label="Nouvelle séance">${I.add}</button></div></header>
  ${pastBanner()}
  ${all.length ? semHtml() : `<div class="card empty-st"><b>Aucune séance</b><p>Touche + pour créer la première.</p></div>`}
  <div class="sm-b">
  ${typeof progCard === "function" ? progCard() : ""}
  <button class="sm-l" data-act="go" data-tab="progres"><span><b>Progrès</b><small>${esc(suResume())}</small></span>${I.chev}</button>
  <button class="sm-l" data-act="go" data-tab="jour" data-sub="yagura"><span><b>Yagura</b><small>${esc(ygLigne())}</small></span>${I.chev}</button>
  <button class="sm-l" data-act="rnd-open"><span><b>Chrono de rounds</b><small>${esc(rndTxt(rndSet()))}</small></span>${I.chev}</button>
  ${all.length ? `<details class="cmore sm-all" data-k="sess"${state.cmore?.sess ? " open" : ""}><summary><b>Toutes tes séances</b><small>${all.length} séance${pl(all.length)}${loose.length ? `, dont ${loose.length} hors de ta semaine` : ""}</small></summary>
    ${Object.entries(TYPES).map(([k, T]) => { const L = sessions(k); return L.length ? `<section class="sec"><h2>${T.n}</h2><div class="list">${L.map(x => swipe(sessRow(x, dowsOf(x.id).length ? " · " + days(x.id) : " · hors semaine"), "sess", x.id)).join("")}</div></section>` : ""; }).join("")}
    <p class="small">Glisse une séance vers la gauche pour la supprimer.</p></details>` : ""}
  ${rl.length ? `<details class="rt-more"><summary><b>Ajouter une routine toute prête</b><small>${rl.length} routines de mobilité et de prévention</small></summary><div class="list rt-list">${rl.map(([rk, R]) => `<button class="li" data-act="routine-add" data-k="${rk}"><span class="ic" style="--k:var(--souple)">${I.add}</span><span><b>${esc(R.name)}</b><span>${R.dur} min · ${R.items.length} étirements</span></span></button>`).join("")}</div></details>` : ""}
  <button class="sm-l" data-act="go-perso"><span><b>Mes exercices</b><small>Ceux que tu as créés toi-même</small></span>${I.chev}</button>
  </div>`;
}
/* ---------- Salle : séance en cours ---------- */
/* Un exercice sauté (ou arrêté en cours) compte comme fini : la séance peut se terminer, et la progression ne retient que les séries faites. */
function exState(ex, c){ const n = setsToday(ex, c), d = doneSets(c, ex).length; if (c?.skip?.[ex.k]) return {n:Math.min(d, n), d, done:true, skip:true, plan:n}; return {n, d, done:d >= n}; }
function currentEx(c, x = cs()){ return exsToday(x, c).findIndex(ex => !exState(ex, c).done); }
function draftFor(ex, c, sug, lv){
  const key = state.sel + ":" + ex.k; const arr = doneSets(c, ex);
  if (state.edit && state.edit.k === ex.k) { const s = (c.sets[ex.k] || [])[state.edit.i] || {}; return state.draft[key] ||= {kg:num(s.kg) ?? sug.kg ?? null, r:num(s.r) ?? sug.reps}; }
  if (!state.draft[key] || state.draft[key].n !== arr.length) { const last = arr[arr.length-1]; state.draft[key] = {n:arr.length, kg:lv.kg ?? (last ? num(last.kg) : null) ?? sug.kg ?? null, r:last ? lv.r ?? num(last.r) : sug.reps}; }
  return state.draft[key];
}
function exCard(ex, i, c, ss){
  const es = exState(ex, c), open = state.open === i, sug = suggest(ex, c), lv = live(ex, c, sug), nl = noLoad(ex);
  const cls = es.done ? "done" : (currentEx(c) === i ? "on" : "");
  const arr = c.sets[ex.k] || [], dn = arr.filter(x => x && x.done);
  const loadShown = nl ? null : dn.length ? num(dn[dn.length-1].kg) : sug.kg;
  const right = nl ? `<span class="ld">${rangeTxt(ex)}<small>${repsLabel(ex)}</small></span>` : `<span class="ld">${loadShown != null ? fk(loadShown) : "?"}<small>${unitShort(ex)}</small></span>`;
  const head = `<button class="exh" data-act="toggle" data-i="${i}" aria-expanded="${open}"><span class="badge">${es.skip ? "–" : es.done ? I.check : i + 1}</span><span><span class="nm">${esc(ex.n)}</span><span class="mt">${es.skip ? `<b class="skb">${es.d ? `Arrêté après ${es.d} série${es.d > 1 ? "s" : ""}` : "Sauté"}</b> · ` : ""}${ss ? `<b class="ssb">Supersérie avec ${esc(ygEt(ss.g.filter(j => j !== i).map(j => exsToday(cs(), c)[j].n)))}</b> · ` : ""}${ex.from ? "remplace " + esc((cs().ex.find(e => e.k === ex.from) || {}).n || "") + " · " : ""}${es.skip ? `${es.plan} × ${rangeTxt(ex)} ${repsLabel(ex)} prévues` : `${es.n} × ${rangeTxt(ex)} ${repsLabel(ex)} · réserve ${rirTxt({rir:sug.q || ex.rir})}`}${ex.t === "explo" ? " · vite" : ""}${painFor(ex) ? " · douleur" : ""}</span></span><span>${right}${!es.d && !es.skip && sug.d ? `<span class="exd${sug.d < 0 ? " m" : ""}">${sug.d > 0 ? "+" : "−"}${fk(Math.abs(sug.d))}</span>` : `<span class="pips">${Array.from({length:es.n}, (_, j) => `<i class="${j < es.d ? "f" : ""}"></i>`).join("")}</span>`}</span></button>`;
  if (!open) return `<article class="ex ${cls}${ss ? " ss" : ""}" id="ex${i}">${head}</article>`;
  const dft = draftFor(ex, c, sug, lv), editing = state.edit && state.edit.k === ex.k, u = repsLabel(ex);
  const setsHtml = arr.map((s, j) => s && s.done ? `<button class="ds" data-act="edit-set" data-i="${i}" data-j="${j}" aria-label="Modifier la série ${j+1}"><span class="sn">S${j+1}</span><b>${nl ? "" : fk(num(s.kg)) + " × "}${esc(s.r)}<small> ${nl || ex.t === "carry" ? u : ""}</small></b><span class="r">${s.rir != null ? (ex.t === "carry" ? ["au bout","5 m de marge","10 m de marge","20 m+ de marge"][s.rir] : "réserve " + (s.rir >= 4 ? "4+" : s.rir)) : ""}</span></button>` : "").join("");
  const rirs = ex.t === "carry" ? [[0,"Au bout"],[1,"5 m"],[2,"10 m"],[3,"20 m+"]] : [[0,"0"],[1,"1"],[2,"2"],[3,"3"],[4,"4+"]];
  const qv = sug.q || ex.rir, tgt = v => v >= qv[0] && v <= qv[1];
  const W_ = !dn.length && !es.skip ? warmSets(ex, dft.kg ?? sug.kg, warmFirst(exsToday(cs(), c), i)) : [], wk = j => `${wday()}:${state.sel}:${ex.k}:${j}`;
  const editor = (!es.done || editing) ? `<div class="editor">
      <div class="lab"><span>${editing ? `Modifier la série ${state.edit.i + 1}` : `Série <b>${dn.length + 1}</b> sur ${es.n}`}</span>${editing ? `<button class="tlink" data-act="edit-cancel">Annuler</button>` : `<span>${rangeTxt(ex)} ${u} visé${u === "reps" ? "es" : "s"}</span>`}</div>
      <div class="two">
        ${nl ? "" : `<div class="stepper"><button data-act="d-step" data-i="${i}" data-f="kg" data-d="-1" aria-label="Moins de charge">${I.minus}</button><label class="val"><input data-draft="kg" data-i="${i}" inputmode="decimal" value="${fin(dft.kg)}" style="--len:${lenOf(fin(dft.kg))}" placeholder="?" aria-label="Charge"><span class="u">${unitOf(ex)}</span></label><button data-act="d-step" data-i="${i}" data-f="kg" data-d="1" aria-label="Plus de charge">${I.add}</button></div>`}
        <div class="stepper"><button data-act="d-step" data-i="${i}" data-f="r" data-d="-1" aria-label="Moins">${I.minus}</button><label class="val"><input data-draft="r" data-i="${i}" inputmode="numeric" value="${dft.r ?? ""}" style="--len:${lenOf(dft.r)}" aria-label="${u}"><span class="u">${u}</span></label><button data-act="d-step" data-i="${i}" data-f="r" data-d="1" aria-label="Plus">${I.add}</button></div>
      </div>
      <div class="rir-q">${ex.t === "carry" ? "Quelle marge te restait-il à la fin ?" : u === "s" ? "Combien de secondes aurais-tu encore tenu ? (en reps : 1 = 5 s)" : "Combien de reps te restait-il ?"}</div>
      <div class="rirs${ex.t === "carry" ? " c4 text" : ""}">${rirs.map(([v, l]) => `<button class="${tgt(v) ? "tgt" : ""}" data-act="log" data-i="${i}" data-v="${v}" aria-label="${ex.t === "carry" ? l : l + " en réserve"}, valider la série">${l}${tgt(v) ? "<small>visé</small>" : "<small>&nbsp;</small>"}</button>`).join("")}</div>
      ${allLogs().length < 4 ? `<p class="rir-hint">Touche la réponse : la série est enregistrée et le repos démarre.</p>` : ""}
      ${editing ? `<button class="btn sm line block" style="margin-top:10px;color:var(--rouge)" data-act="del-set" data-i="${i}">Supprimer cette série</button>` : ""}
    </div>` : "";
  const tips = (ex.tips || []).length ? `<ul class="tips" style="margin-top:6px">${ex.tips.map(t => `<li>${esc(t)}</li>`).join("")}</ul>` : "";
  const pn = painFor(ex), painHtml = pn ? `<div class="${pn.level >= 6 ? "alert" : "note"}" style="margin:0 0 10px"><b>Douleur ${esc(pn.zone.toLowerCase())} (${pn.level}/10).</b> ${pn.level >= 6 ? "Remplace cet exercice aujourd'hui." : "Charge allégée, arrête si ça monte."}${pn.level >= 6 ? ` <button class="linkbtn" data-act="swap" data-i="${i}">Remplacer</button>` : ""}</div>` : "";
  /* 2.48 : la saisie d'abord. Au-dessus : la note perso, la dernière fois et, avant la 1re série, la montée en charge.
     Dessous : comment charger la barre et pourquoi cette charge. */
  const note = exNote(ex.k), noteHtml = `<button class="exnote${note ? "" : " empty"}" data-act="ex-note" data-k="${ex.k}">${I.pencil}<span>${note ? esc(note) : "Ajouter une note (réglage, prise…)"}</span></button>`;
  const wuHtml = W_.length ? `<div class="wu"><span class="k">${W_.length > 1 ? "Montée en charge" : "Série de rappel"}</span><div class="wu-l">${W_.map((w, j) => `<button class="wu-s" data-act="wu" data-v="${wk(j)}" aria-pressed="${!!state.wu?.[wk(j)]}"><b>${esc(w.t)}</b><small>× ${w.r}</small></button>`).join("")}</div></div>` : "";
  /* 2.107 : le dessin de la barre se déplie à la demande ; la raison de la charge reste en petit */
  const info = `${!nl && ex.bar && dft.kg != null && !es.done ? `<details class="ex-bar"><summary>${I.chev}Comment charger la barre</summary>${barbell(dft.kg)}</details>` : ""}`;
  return `<article class="ex ${cls}${ss ? " ss" : ""}" id="ex${i}">${head}<div class="exb">${painHtml}
    ${noteHtml}
    ${lastLine(sug.last, ex)}
    ${dn.length || es.skip ? "" : `<p class="why">${diGras(sug.why)}</p>`}${foAjHtml(ex.k)}${sug.haut && foDurN(ex) && !dn.length ? `<button class="btn sm sec fo-dur" data-act="fo-dur" data-k="${esc(ex.k)}" data-v="${esc(state.sel)}">Passer à ${esc(foDurN(ex).n.toLowerCase())}</button>` : ""}
    ${es.skip ? `<div class="note" style="margin-top:10px"><b>${es.d ? `Arrêté après ${es.d} série${es.d > 1 ? "s" : ""} sur ${es.plan}.` : "Sauté aujourd'hui."}</b> La séance peut se terminer sans lui, et la prochaine fois tu repars de ta dernière vraie séance. <button class="linkbtn" data-act="unskip-ex" data-i="${i}">Reprendre</button></div>` : ""}
    ${wuHtml}
    ${setsHtml ? `<div class="done-sets">${setsHtml}</div>` : ""}
    ${editor}
    ${es.skip || (!lv.w && /^(?:Série 1 |Fais ta première)/.test(lv.t)) ? "" : `<div class="live${lv.w ? " warn" : ""}">${lv.w ? I.warn : I.bolt}<span>${esc(lv.t)}</span></div>`}
    ${info ? `<div class="load lite">${info}</div>` : ""}
    <div class="ex-acts"><details class="tech"><summary>Technique</summary><p>${esc(ex.cue || "Pas encore de consignes pour cet exercice.")}</p>${tips}</details>${!dn.length && !es.skip ? `<button class="ex-a" data-act="swap" data-i="${i}">${ex.from ? "Changer encore" : "Remplacer"}</button>` : ""}${!es.done ? `<button class="ex-a skipbtn" data-act="skip-ex" data-i="${i}">${dn.length ? `Arrêter ici (${dn.length}/${es.n})` : "Sauter"}</button>` : ""}</div>
  </div></article>`;
}
/* Note perso d'un exercice : gardée d'une séance à l'autre (réglage de machine, largeur de prise…) */
const exNote = k => (DB.exNotes || {})[k] || "";
function exNoteSheet(k){
  const ex = catEx(k) || {n:k};
  openSheet(`<h2>Note : ${esc(ex.n)}</h2><p class="small">Elle s'affiche à chaque séance sur cet exercice.</p>
    <div class="field" style="margin-top:12px"><textarea id="exnote-t" rows="3" maxlength="200" placeholder="Ex. : siège cran 4, prise large">${esc(exNote(k))}</textarea></div>
    <div class="grid2" style="margin-top:12px">${exNote(k) ? `<button class="btn sec" data-act="ex-note-del" data-k="${k}">Effacer</button>` : `<button class="btn sec" data-act="close-sheet">Annuler</button>`}<button class="btn" data-act="ex-note-save" data-k="${k}">Enregistrer</button></div>`);
  setTimeout(() => document.getElementById("exnote-t")?.focus(), 50);
}
/* Saisie après coup : le nombre de séries vraiment faites par exercice (0 = sauté), charges et reps préremplies. */
const anyDone = c => Object.values(c.sets || {}).some(a => (a || []).some(z => z && z.done));
const quickOn = c => state.quick ?? (pastDay() && !anyDone(c));
function quickRows(x, c){
  const key = wday() + ":" + x.id + ":" + (c.express ? 1 : 0) + ":" + (c.forme || "");
  if (state.qd?.key !== key) state.qd = {key, rows:exsToday(x, c).map(ex => { const es = exState(ex, c), dn = doneSets(c, ex), last = dn[dn.length - 1], sug = suggest(ex, c), plan = es.skip ? es.plan : es.n;
    return {k:ex.k, plan, n:es.skip ? dn.length : dn.length || plan, kg:noLoad(ex) ? null : last ? num(last.kg) : sug.kg ?? null, r:last ? num(last.r) : num(sug.reps) ?? (ex.r ? ex.r[1] : null)}; })};
  return state.qd.rows;
}
function quickList(x, c){
  const L = exsToday(x, c), R = quickRows(x, c), plural = n => n > 1 ? "s" : "";
  return `<section class="card quick">
    <p class="small" style="margin:0">Mets le nombre de séries vraiment faites, <b>0 si tu as sauté l'exercice</b>. Charges et reps sont préremplies avec ce qui était prévu : corrige si besoin.</p>
    ${L.map((ex, i) => { const r = R[i], nl = noLoad(ex), u = repsLabel(ex); return `<div class="qrow${r.n ? "" : " off"}">
      <div class="qh"><div class="qn"><b>${esc(ex.n)}</b><small>${r.n ? (r.n < r.plan ? `<em>${r.n} série${plural(r.n)} sur ${r.plan}</em>` : `${r.n} série${plural(r.n)}`) : "<em>Sauté</em>"} · prévu ${r.plan} × ${esc(rangeTxt(ex))}</small></div>
        <div class="qst"><button data-act="q-n" data-i="${i}" data-d="-1" aria-label="Une série de moins" ${r.n ? "" : "disabled"}>${I.minus}</button><b>${r.n}</b><button data-act="q-n" data-i="${i}" data-d="1" aria-label="Une série de plus">${I.add}</button></div></div>
      ${r.n ? `<div class="qv">${nl ? "" : `<label><input data-q="kg" data-i="${i}" inputmode="decimal" value="${fin(r.kg)}" placeholder="?" class="${r.kg == null ? "need" : ""}" aria-label="Charge, ${esc(ex.n)}"><span>${unitOf(ex)}</span></label><i>×</i>`}<label><input data-q="r" data-i="${i}" inputmode="numeric" value="${r.r ?? ""}" placeholder="?" aria-label="${u}, ${esc(ex.n)}"><span>${u}</span></label></div>` : ""}
    </div>`; }).join("")}
    <button class="btn block" style="margin-top:6px" data-act="q-save">${I.check}Enregistrer la séance</button>
  </section>`;
}
function renderSalle(x){
  const c = cur(), m = modifiers(c), quand = decFrom(x.id), combatSameDay = sessOn(quand || wday()).some(s => s.type === "combat");
  if (!x.ex.length) { view().innerHTML = sessBack() + H(esc(x.name)) + `<div class="card"><p style="margin:0">Cette séance est vide.</p><div class="row mt"><button class="btn sm" data-act="edit-mode">${I.pencil}Ajouter des exercices</button></div></div>`; return; }
  if (state.open == null && anyDone(c)) { const ce = currentEx(c, x); state.open = ce < 0 ? null : ce; }
  const L = exsToday(x, c), SS = ssGroups(L), all = L.map(ex => exState(ex, c)), tot = all.reduce((a, e) => a + e.n, 0), dn = all.reduce((a, e) => a + Math.min(e.d, e.n), 0), finished = all.every(e => e.done);
  const sib = sessions("salle").filter(s => s.id !== x.id), past = pastDay(), q = quickOn(c), fo = c.forme || "normal";
  /* 2.140 : la séance se fait en direct, plein écran (direct.js). Ici, le détail : ce qui est prévu, ce qui a été noté. */
  const line = [dn || past ? "" : quand ? decCap(decJour(quand)) : "Hors de ta semaine", dn ? `${dn} série${dn > 1 ? "s" : ""} sur ${tot}` : `${L.length} exercice${L.length > 1 ? "s" : ""}`, dn || !foDuree(x, c) ? "" : `${c.express ? 30 : foDuree(x, c)} min`].filter(Boolean).join(" · ");
  const vals = [c.express ? "30 minutes" : "Séance complète", ({fatigue:"fatigué", normal:"forme normale", forme:"en forme"})[fo], q ? "notée après coup" : ""].filter(Boolean).join(" · ");
  view().innerHTML = `${sessBack()}${pastBanner()}
  <header class="top sl-h"><div><h1 style="${bigT(x.name, 44)}">${nomT(x.name)}</h1><p class="sub">${esc(line)}</p></div><div class="sl-b">${decBtn(x)}<button class="ibtn" data-act="edit-mode" aria-label="Modifier la séance">${I.pencil}</button></div></header>
  ${dn ? `<div class="progress" aria-hidden="true">${all.map(e => `<span><i style="width:${(Math.min(e.d, e.n) / e.n * 100).toFixed(0)}%"></i></span>`).join("")}</div>` : ""}
  ${finished || q || past ? "" : `<button class="btn block cta sl-go" data-act="di-open" data-k="${x.id}">${I.play}${dn ? "Reprendre" : "Commencer"}</button>`}
  <details class="cmore sec sl-set" data-k="slset"${state.cmore?.slset ? " open" : ""}><summary><b>Réglages du jour</b><small>${vals}</small></summary><div class="sl-o">
    <p>Durée</p><div class="seg" role="group" aria-label="Durée de la séance">${[[0,"Complète"],[1,"30 min"]].map(([v, l]) => `<button data-act="express" data-v="${v}" aria-pressed="${!!c.express === !!v}"${v ? ' aria-label="Express 30 min"' : ' aria-label="Séance complète"'}>${l}</button>`).join("")}</div>
    ${c.express ? `<small>Les trois premiers exercices, trois séries au plus, deux minutes de repos au plus.</small>` : ""}
    <p>Ta forme</p><div class="seg" role="group" aria-label="Forme du jour">${[["fatigue","Fatigué"],["normal","Normal"],["forme","En forme"]].map(([k, l]) => `<button data-act="forme" data-k="${k}" aria-pressed="${fo === k}">${l}</button>`).join("")}</div>
    <p>Noter</p><div class="seg" role="group" aria-label="Façon de noter">${[[0,"Série par série"],[1,"Après coup"]].map(([v, l]) => `<button data-act="q-mode" data-v="${v}" aria-pressed="${q === !!v}">${l}</button>`).join("")}</div></div></details>
  ${reprise() && blockWeek() <= 2 ? `<div class="note"><b>Reprise, semaine ${blockWeek()} :</b> ${blockWeek() === 1 ? "70 %" : "85 %"} de tes charges d'avant la pause. Garde ${blockWeek() === 1 ? "au moins 3" : "2-3"} reps en réserve.</div>` : ""}
  ${m.recup ? `<div class="alert yg-al"><b>Yagura · récupération.</b> Moitié des séries, charges −10 %. <button class="linkbtn" data-act="yg-off" data-v="${ygGymId(x.id)}">Annuler</button></div>` : m.taper && !m.deload ? `<div class="alert yg-al"><b>Yagura · affûtage.</b> Moitié des séries, charges gardées : tu restes vif, la fatigue part.${!getLog(wday(), x.id) ? ` <button class="linkbtn" data-act="yg-off" data-v="${ygGymId(x.id)}">Annuler</button>` : ""}</div>` : m.deload ? `<div class="alert"><b>Semaine de décharge.</b> ${foDechDit()?.w === blockWeek() && foDechDit().tot ? `${esc(foDechDit().t.split(" : ")[0])}. ` : ""}Moitié des séries, charges −10 %.${past || dn ? "" : ` <button class="linkbtn" data-act="fo-dech" data-v="${Math.min(12, blockWeek() + 1)}">La semaine prochaine plutôt</button>`}</div>` : m.tired ? `<div class="alert"><b>${ygGym(x.id) === "fatigue" ? (ygComp() ? "Yagura · affûtage" : "Yagura · allégé") : "Mode fatigué"} :</b> une série de moins par exercice, charges gardées. Garde 3 reps en réserve.${ygGym(x.id) === "fatigue" && !getLog(wday(), x.id) ? ` <button class="linkbtn" data-act="yg-off" data-v="${ygGymId(x.id)}">Annuler</button>` : ""}</div>` : ""}
  ${finished ? "" : `<p class="small sl-tip">${[past || q ? "" : foResume(x, c), combatSameDay ? "Tapis le même jour : ne va jamais à l'échec" : m.deload || m.taper || m.tired ? "" : "Pas de tapis ce jour-là : tu peux viser le bas de la réserve"].filter(Boolean).map(t => t + ".").join(" ")}</p>`}
  ${q ? quickList(x, c) : `<div class="exs">${L.map((ex, i) => exCard(ex, i, c, SS[i])).join("")}</div>`}
  ${finished && !q ? finishCard(c, x) : ""}
  ${!finished && !q ? `<div class="sec">${watchBlock(wday() + "_" + x.id, c.watch)}</div>` : ""}
  ${sib.length ? `<section class="sec sl-sib"><h2>Tes autres séances de salle</h2>${sib.map(s => `<button class="sm-l" data-act="open" data-k="${s.id}"><span><b>${esc(s.name)}</b><small>${esc(dowsOf(s.id).map(d => DAYN[d]).join(", ") || "Hors de ta semaine")}</small></span>${I.chev}</button>`).join("")}</section>` : ""}
  ${getLog(wday(), x.id) ? `<p class="small" style="margin-top:20px;text-align:center">Séance du ${esc(fmtDate(c.date, {weekday:"long", day:"numeric", month:"long"}))} · <button class="linkbtn" data-act="clear-sess">Effacer</button></p>` : ""}`;
}
/* Ce qu'une séance de salle a donné : durée, tonnage, records (la carte et l'écran de fin) */
function finData(c, x){
  const times = [], recs = [], ton = log => exsToday(x, log).reduce((a, ex) => a + (ex.t === "carry" || noLoad(ex) ? 0 : doneSets(log, ex).reduce((t, s) => t + (num(s.kg) || 0) * (num(s.r) || 0), 0)), 0);
  exsToday(x, c).forEach(ex => { doneSets(c, ex).forEach(s => { if (s.t) times.push(s.t); }); const b = bestOf(c, ex); const prev = Math.max(0, ...exLogs(ex).filter(d => d.date < c.date).map(d => bestOf(d, ex))); if (b && prev && b > prev * 1.005) recs.push({n:ex.n, d:Math.round((b / prev - 1) * 100)}); });
  const vol = ton(c), last = allLogs().filter(l => l.kind === x.id && l.date < c.date && l.sets && !foMou(l)).sort((a, b) => a.date < b.date ? 1 : -1)[0], pv = last ? ton(last) : 0;
  const dv = pv ? Math.round((vol / pv - 1) * 100) : null;
  const dur = times.length > 1 ? Math.round((Math.max(...times) - Math.min(...times)) / 6e4) + 3 : null;
  return {recs, vol, dv, dur};
}
const finSalle = (c, x) => { const F = finData(c, x), t = Math.round(F.vol / 100) / 10; return [[F.dur, "min"], t >= .1 ? [t, t >= 2 ? "tonnes" : "tonne"] : [null], F.recs.length ? [F.recs.length, F.recs.length > 1 ? "records" : "record"] : [null]]; };
function finishCard(c, x){
  const {recs, vol, dv, dur} = finData(c, x), mob = sessions("mobilite")[0];
  /* 2.140 : une phrase au lieu de trois cases, les records par leur nom, et plus rien à remplir : l'effort se déduit des réserves */
  const t = Math.round(vol / 100) / 10, line = [dur ? `${dur} min` : "", t >= .1 ? `${fk(t)} tonne${t >= 2 ? "s" : ""} soulevée${t >= 2 ? "s" : ""}` : "", dv ? `${Math.abs(dv)} % de ${dv > 0 ? "plus" : "moins"} que la dernière fois` : ""].filter(Boolean).join(", ");
  return `<section class="finish fc"><h2>Séance terminée</h2>${line ? `<p>${line}.</p>` : ""}
    ${recs.length ? `<div class="recs">${recs.map(r => `<div><span>${esc(r.n)}</span><b>record, +${r.d} %</b></div>`).join("")}</div>` : ""}
    ${foApresHtml(x, c, Object.entries(P().fo || {}).filter(([k, a]) => a.d === c.date && !a.fini && x.ex.some(e => e.k === k)).map(([k, a]) => ({...a, k}))[0])}
    <details class="fc-d"${c.rpe ? " open" : ""}><summary>${c.rpe ? "Séance ressentie" : "Dire comment tu l'as ressentie"}</summary><div class="scale">${[1,2,3,4,5,6,7,8,9,10].map(v => `<button data-act="rpe" data-v="${v}" aria-pressed="${num(c.rpe) === v}">${v}</button>`).join("")}</div><div class="scale-ends"><span>1 · très facile</span><span>10 · à fond</span></div></details></section>
    <div class="sec">${watchBlock(wday() + "_" + x.id, c.watch)}</div>
    ${mob ? `<button class="sm-l" style="margin-top:10px" data-act="open" data-k="${mob.id}"><span><b>${esc(mob.name)}</b><small>${esc(subOf(mob))}</small></span>${I.chev}</button>` : ""}`;
}

/* Modifier une séance, la fiche d'un exercice, le catalogue, la semaine type : ranger.js (2.146) */
const sheetState = {};

/* ---------- Tapis : la page d'un cours est dans tapis.js, sa fiche de réglage ici ---------- */
function combatSheet(x){
  openSheet(`<h2>${x ? "Modifier la séance" : "Nouvelle séance de tapis"}</h2>
  <div style="display:flex;flex-direction:column;gap:12px;margin-top:12px">
    <div class="field"><label>Discipline</label><div class="chips">${CATALOG.DISC.map(d => `<button class="chip" data-act="cb-disc" data-v="${d.id}" aria-pressed="${(x?.disc || "jjb") === d.id}">${esc(d.n)}</button>`).join("")}</div></div>
    <div class="field"><label>Type de séance</label><div class="chips">${Object.entries(CATALOG.MODES).map(([k, m]) => `<button class="chip" data-act="cb-mode" data-v="${k}" aria-pressed="${(x?.mode || "normal") === k}">${m.n}</button>`).join("")}</div></div>
    ${field("cb-name", "Nom affiché", x?.name || "", `maxlength="40" placeholder="Ex. : JJB du samedi"`)}
    ${field("cb-dur", "Durée habituelle", x?.dur || 90, `inputmode="numeric"`, "min")}
  </div>
  <button class="btn block" style="margin-top:14px" data-act="cb-save">${x ? "Enregistrer" : "Créer la séance"}</button>
  ${x ? `<button class="btn block sec" style="margin-top:8px" data-act="look" data-k="${x.id}">${icOf(x)}Couleur et icône</button><button class="btn block sec" style="margin-top:8px" data-act="sess-dup" data-k="${x.id}">${I.copy}Dupliquer la séance</button><button class="btn block line" style="margin-top:8px;color:var(--rouge)" data-act="del" data-v="sess" data-k="${x.id}">${I.trash}Supprimer la séance</button>` : ""}`);
  sheetState.cb = {id:x?.id || null, disc:x?.disc || "jjb", mode:x?.mode || "normal"};
}

/* Cardio et mobilité : guide.js (2.141) */

/* Progrès, le calendrier, le bilan du mois et Forme : suivi.js (2.142) */

function allExercises(){ const m = new Map(); sessions("salle").forEach(s => s.ex.forEach(e => { if (!m.has(e.k)) m.set(e.k, {...e, sn:s.name}); })); return [...m.values()]; }

/* ============================== PROFIL ============================== */
/* 2.139 : chaque ligne dit ce qui est réglé maintenant (et non ce qu'on trouvera derrière) : la plupart du temps, inutile d'ouvrir.
   Les pages : toi, ton entraînement, l'app. Les icônes n'ont plus de couleur : elle ne disait rien. */
const MENU = [
  ["moi","Toi",I.user,() => { const p = P(); return [num(p.age) ? p.age + " ans" : "", num(p.height) ? p.height + " cm" : "", f1(curW()) + " kg", "ceinture " + (BELTS[p.belt] || BELTS.blanche)[0].toLowerCase()].filter(Boolean).join(" · "); }],
  ["entrainement","Niveau, horaires, bloc",I.salle,() => `${({debutant:"Débutant", inter:"Intermédiaire", avance:"Avancé"})[P().level] || "Niveau à choisir"} · cours à ${hmTxt(clsStart())} · semaine ${Math.max(1, blockWeek())} sur 12`],
  ["comp","Compétition",I.flame,() => { const c = compPlan(); return c ? `${fmtDate(P().comp, {day:"numeric", month:"long"})} · dans ${c.days} jour${c.days > 1 ? "s" : ""}` : "Aucune date prévue"; }],
  ["corps","Douleurs",I.heart,() => { const L = activePains(); return L.length ? L.map(p => `${painN(p)} ${painLevel(p)}/10`).join(" · ") : "Aucune en cours"; }],
  ["app","Ouverture et sons",I.phone,() => `S'ouvre sur ${P().launch === "seance" ? "ta séance" : P().launch === "ecole" ? "le Dojo" : "Aujourd'hui"} · sons ${P().sound === false ? "coupés" : "activés"}`],
  ["fond","Fond d'écran",I.image,() => { const b = bgPrefs(); return b.id === "image" ? "Ton image" : b.id === "aucun" ? "Uni" : BGS[b.id]?.n || (aniOn() ? "Les héros" : "Les œuvres"); }],
  ["rappels","Rappels",I.bell,() => NATIVE ? "Bilan du matin, collation, cours" : avEtat() === "on" ? "Quand un cours est prêt" : avEtat() ? "Éteints" : "Avec l'app Raccourcis de l'iPhone"],
  ["donnees","Sauvegardes",I.save,() => { const M = DB.meta, t = Math.max(M.lastBackup || 0, M.lastFull || 0, M.lastGh || 0); return bkaOn() ? "Chaque jour, sur GitHub" : t ? "Dernière : " + fmtDate(ds(new Date(t)), {day:"numeric", month:"long"}) : "Jamais faite"; }],
  ["guide","Aide",I.rules,() => "Installer, s'entraîner, apprendre, sauvegarder"],
  ["regles","Comment ça marche",I.rules,() => "Réserve, progression, bloc, douleurs"],
  ["fiches-claude","Claude pour les fiches",I.fiche,() => "Analyse tes cours et écrit les fiches"],
  ["montre","Apple Watch",I.watch,() => "Le raccourci qui envoie tes données"],
  ["pc","Sauvegardes GitHub",I.upload,() => bkaOn() ? "Chaque jour, toute seule" : "Tes données sur tous tes appareils"],
  ["installer","",I.phone,() => "Tako " + VERSION]
];
const pfRow = (ic, t, d, act, on) => `<button class="li" ${act}${on ? ' aria-current="true"' : ""}><span class="ic">${ic}</span><span><b>${t}</b><span>${esc(d)}</span></span><span class="chev">${I.chev}</span></button>`;
const PM = (...ks) => ks.map(k => MENU.find(m => m[0] === k)).filter(Boolean).map(([k, t, ic, d]) => pfRow(ic, t || (standalone() ? "À propos et mises à jour" : "Installer l'app"), d(), `data-act="go" data-tab="profil" data-sub="${k}"`, state.sub === k)).join("");
function pfMenu(){
  const n = t => ORDER.reduce((a, d) => a + daySess(d).filter(s => s.type === t).length, 0), w = [["salle","salle"],["combat","tapis"],["cardio","cardio"]].map(([k, l]) => n(k) ? `${n(k)} ${l}` : "").filter(Boolean).join(" · ");
  return `<div class="list pf-l">${PM("moi")}</div>
    <div class="pf-th"><b>Thème</b>${seg("theme", themeLu(), [["clair","Clair"],["sombre","Sombre"],["","Auto"]])}${document.body.classList.contains("bg-on") ? `<small>Ton fond d'écran décide : avec lui, l'app reste ${oeSombre() ? "sombre" : "claire"}.</small>` : ""}</div>
    <h2 class="pgrp">Ton entraînement</h2>
    <div class="list pf-l">${pfRow(I.week, "Ta semaine type", w || "Aucune séance prévue", `data-act="go" data-tab="seances" data-sub="semaine"`)}${PM("entrainement")}${pfRow(I.nutrition, "Objectif et calories", `${GOALS[P().goal]} · ${n0(kcalFor(new Date().getDay()))} kcal aujourd'hui`, `data-act="tab" data-tab="nutrition"`)}${PM("comp", "corps")}</div>
    <h2 class="pgrp">L'app</h2>
    <div class="list pf-l">${PM("donnees", "app", "fond", "rappels", "guide", "installer")}</div>
    ${typeof nProfileCard === "function" ? nProfileCard() : ""}
    <details class="cmore pgrp-adv" data-k="pfadv"${state.cmore?.pfadv ? " open" : ""}><summary><b>Avancé</b><small>Claude, Apple Watch, GitHub</small></summary>
      <div class="list pf-l">${PM("fiches-claude", "montre", "pc")}</div>
      <button class="btn block line" style="margin-top:10px" data-act="onb-restart">Refaire la configuration</button>
    </details>`;
}
/* 2.139 : sur PC, la liste des réglages reste à gauche et la page choisie s'ouvre à droite, sans aller-retour */
function renderProfil(){
  if (state.sub && !PF_ALONE.concat("neuf", "oeuvres", "gemini", MENU.map(m => m[0])).includes(state.sub)) state.sub = null; /* une page qui n'existe plus */
  if (!PF_ALONE.includes(state.sub) && pnPc()) {
    const s0 = state.sub; state.sub ||= "moi"; renderProfilPage(); const v = view(), m = document.createElement("div"), n = document.createElement("nav");
    m.className = "pf-main"; m.append(...v.childNodes); n.className = "pf-nav"; n.setAttribute("aria-label", "Réglages"); n.innerHTML = `<header class="top"><div><h1>${esc(P().name || "Profil")}</h1></div></header>` + pfMenu(); if (!s0) m.querySelector(".back")?.remove(); v.append(n, m); state.sub = s0; return;
  }
  renderProfilPage();
}
/* 2.147 : un réglage qui s'allume ou s'éteint est un interrupteur, comme partout ailleurs (data-v = ce qu'il devient) */
const pfTgl = (k, t, d, on) => `<button class="li noic" data-act="pf-${k}" data-v="${on ? 0 : 1}" aria-pressed="${!!on}"><span><b>${t}</b><span>${d}</span></span><span class="tgl${on ? " on" : ""}" aria-hidden="true"></span></button>`;
const PF_ALONE = ["jourj"]; /* l'écran du jour J se lit seul */
function renderProfilPage(){
  setAccent(P().belt && P().belt !== "blanche" ? BELTS[P().belt][1] : "var(--salle)");
  const s = state.sub, p = P();
  if (!s) {
    const pb = ["jour", "seances", "jeu", "ecole", "nutrition"].includes(state.profBack) ? state.profBack : "jour";
    view().innerHTML = backTo(pb, {jour:"Le jour", seances:"Séances", jeu:"Mon jeu", ecole:"Dojo", nutrition:"Forme"}[pb]) + `<header class="top" style="padding-top:2px"><div><h1>${esc(p.name || "Profil")}</h1></div></header>${pfMenu()}`;
    return;
  }
  const B = backTo("profil", "Profil");
  if (s === "moi") {
    const F = (k, l, u, im = "decimal", ph = "") => field("pf-" + k, l, typeof p[k] === "number" ? fin(p[k]) : (p[k] ?? ""), `data-pf="${k}" inputmode="${im}" placeholder="${ph}"`, u);
    view().innerHTML = B + H("Toi", `Gardé seulement sur ${ICI()}. Sert aux calories et aux zones cardiaques.`) + `
      <section class="sec pf-first"><div class="card pf-card">
        ${F("name", "Prénom", "", "text", "Optionnel")}
        <div class="field"><label>Sexe</label>${seg("pf-sex", p.sex, [["h","Homme"],["f","Femme"]])}</div>
        <div class="grid2">${F("age", "Âge", "ans", "numeric")}${F("height", "Taille", "cm", "numeric")}</div>
        <div class="grid2">${F("startW", "Poids de départ", "kg")}${F("goalW", "Poids visé", "kg")}</div>
      </div></section>
      <section class="sec"><h2>Ton grappling</h2><div class="card pf-card">
        <div class="field"><label>Ceinture</label><div class="chips">${Object.entries(BELTS).map(([k, [n, col]]) => `<button class="chip belt" data-act="pf-belt" data-v="${k}" aria-pressed="${p.belt === k}"><i class="bdot" style="--k:${col}"></i>${n}</button>`).join("")}</div></div>
        ${field("pf-beltDate", "Ceinture obtenue le", p.beltDate || "", `type="date" data-pf="beltDate"`)}
        <div>${F("matBefore", "Heures de tapis déjà faites", "h", "numeric", "0")}<p class="small" style="margin-top:4px">Avant d'utiliser l'app, pour que ton total d'heures soit juste. Laisse 0 si tu ne sais pas.</p></div>
      </div></section>
      <p class="small" style="margin-top:12px">Chaque champ est enregistré dès que tu le quittes.</p>`;
  }
  else if (s === "entrainement") {
    view().innerHTML = B + H("Niveau, horaires, bloc", "Ce qui sert à calculer tes séances et tes charges.") + `
      <section class="sec pf-first"><div class="card pf-card">
        <div class="field"><label>Niveau en musculation</label>${seg("pf-level", p.level, [["debutant","Débutant"],["inter","Intermédiaire"],["avance","Avancé"]])}</div>
        <div class="field"><label>Matériel</label>${seg("pf-equip", p.equip, [["complete","Complet"],["basique","Basique"],["maison","Maison"]])}</div>
        <div class="field"><label>Tes cours commencent vers</label>${seg("pf-classStart", clsStart(), CLS_START)}</div>
        <div class="field"><label>et finissent vers</label>${seg("pf-nClassEnd", clsEnd(), CLS_END)}<p class="small" style="margin-top:4px">Avant l'heure, Tako te propose de te préparer ; après, de cocher le cours.</p></div>
        ${typeof musPrioField === "function" ? musPrioField() : ""}
        <div class="field"><label for="pf-dislikes">Exercices à éviter</label><input class="input" id="pf-dislikes" data-pf="dislikes" value="${esc(p.dislikes || "")}" placeholder="Squat, développé militaire"><p class="small" style="margin-top:4px">Tako ne les met plus dans tes séances.</p></div>
      </div><div class="list pf-l" style="margin-top:10px">${pfTgl("matAuto", "Compter tes cours tout seuls", "Un cours prévu se compte le lendemain. Le jour te le dit, et tu l'enlèves si tu n'y étais pas.", p.matAuto !== false)}</div></section>
      <section class="sec"><h2>Ton bloc de 12 semaines</h2><div class="card pf-card">
        ${field("pf-blockStart", "Début du bloc (lundi de la semaine 1)", p.blockStart || "", `type="date" data-pf="blockStart"`)}
      </div><div class="card" style="margin-top:10px"><h3 class="h3" style="margin-bottom:6px">Reprendre après une pause</h3>
        <p style="margin:0">${reprise() ? `Reprise en cours depuis le ${esc(fmtDate(blockStart(), {day:"numeric", month:"long"}))} : semaine ${blockWeek()} du bloc.` : "Tu as arrêté quelques semaines ? Le bloc repart à la semaine 1 et les charges reprennent en douceur."}</p>
        <p class="small">Semaine 1 à 70 % de tes charges d'avant, semaine 2 à 85 %, puis retour par doubles paliers jusqu'à ton niveau.</p>
        <button class="btn block sec" style="margin-top:12px" data-act="restart-block">${reprise() ? "Recommencer encore à la semaine 1" : "Reprendre à la semaine 1"}</button>
        ${reprise() ? `<button class="btn block line" style="margin-top:8px" data-act="reprise-off">Arrêter le mode reprise</button>` : ""}
        <button class="btn block sec" style="margin-top:8px" data-act="new-block">Nouveau bloc, sans reprise</button>
      </div></section>`;
  }
  else if (s === "app") {
    view().innerHTML = B + H("Ouverture et sons") + `
      <section class="sec pf-first"><div class="card pf-card">
        <div class="field"><label>À l'ouverture de l'app</label>${seg("pf-launch", ["seance", "ecole"].includes(p.launch) ? p.launch : "jour", [["jour","Aujourd'hui"],["seance","Ma séance"],["ecole","Le Dojo"]])}<p class="small" style="margin-top:4px">« Ma séance » ouvre directement la prochaine de ta journée.</p></div>
      </div></section>
      <div class="list pf-l" style="margin-top:14px">
        ${pfTgl("sound", "Sons", "Mélangés à ta musique, muets en mode silencieux.", p.sound !== false)}
        ${p.sound === false || NATIVE ? "" : pfTgl("lockBell", "Sonner écran verrouillé", "La fin du repos sonne même en veille, mais iOS coupe alors ta musique à chaque repos.", !!p.lockBell)}
        ${voixCan() ? pfTgl("voix", "Voix", "Annonce chaque étape d'une séance guidée, chaque round, et la série qui suit un repos.", !!p.voix) : ""}
        ${typeof hapCan === "function" && hapCan() ? pfTgl("vib", "Petit coup sous le doigt", `Quand tu notes une série, quand le repos se termine.${/iPhone|iPad/.test(navigator.userAgent) ? " Il faut iOS 18 ou plus récent." : ""}`, p.vib !== false) : ""}
      </div>
      ${p.sound === false ? "" : `<details class="fk-plus"${state.fkPlus === "app" ? " open" : ""}><summary>Écouter les sons</summary><div class="chips">${[["set","Série"],["done","Exercice fini"],["bell","Fin du repos"],["finish","Séance finie"],["soft","Étape"],["chime","Check-in"]].map(([k, l]) => `<button class="chip" data-act="sfx-try" data-v="${k}">${I.play || ""}${l}</button>`).join("")}</div></details>`}
      <div class="list pf-l" style="margin-top:14px"><button class="li noic" data-act="jour-cards"><span><b>Cartes de la page Aujourd'hui</b><span>${JOUR_CARDS.filter(([k]) => !jh(k)).map(z => z[1]).join(" · ") || "Seulement la séance du jour"}</span></span><span class="chev">${I.chev}</span></button></div>`;
  }
  else if (s === "gemini") { state.sub = "fiches-claude"; renderClaudeCfg(); } /* ancien lien vers la clé Gemini */
  else if (s === "fiches-claude") renderClaudeCfg();
  else if (s === "montre") {
    view().innerHTML = B + H("Apple Watch", "Une app web ne peut pas lire Santé directement. Un raccourci iPhone le fait à sa place et copie ta séance.") + `
      <div class="card"><b>Pendant la séance</b><p class="small">Lance un entraînement sur la montre : « Musculation traditionnelle » à la salle, « Vélo d'intérieur », « Rameur » ou « Course » au cardio. Pas de montre au tapis : elle est interdite en JJB et en grappling, pour toi comme pour ton partenaire. La fréquence cardiaque est alors mesurée toutes les quelques secondes.</p></div>
      <section class="sec"><h2>Créer le raccourci (une fois)</h2><div class="card"><ol class="steps">
        <li>App <b>Raccourcis</b> → <b>+</b>. Nomme-le <b>Tako</b>.</li>
        <li>Ajoute <b>Ajuster la date</b> : <b>Soustraire 3 heures</b> de <b>Date actuelle</b>.</li>
        <li>Ajoute <b>Rechercher des échantillons de santé</b> : type <b>Fréquence cardiaque</b>, Date de début <b>est entre</b> Date ajustée et Date actuelle (appui long sur la case pour choisir la variable), tri par <b>Date de début</b>, ordre chronologique croissant, sans limite.</li>
        <li>Ajoute <b>Répéter avec chacun</b>. Dedans : <b>Formater la date</b> (Élément répété → Date de début, format <b>ISO 8601</b>, avec l'heure), puis <b>Texte</b> : Date formatée, un point-virgule, Élément répété → <b>Valeur</b>.</li>
        <li>Après la boucle : <b>Combiner le texte</b> (Résultats de la répétition, Nouvelles lignes).</li>
        <li>Ajoute un second <b>Rechercher des échantillons de santé</b> : type <b>Énergie en activité</b>, même filtre de date. Puis <b>Calculer l'opération</b> → <b>Somme</b>. Puis <b>Texte</b> : kcal;Somme.</li>
        <li>Ajoute <b>Texte</b> : TAKO, retour à la ligne, le texte kcal, retour à la ligne, le texte combiné.</li>
        <li>Termine par <b>Copier dans le presse-papiers</b>. Dans Réglages → Apps → Raccourcis → Avancé, active <b>Autoriser le partage de grandes quantités de données</b>.</li></ol></div>
        <p class="small">Après la séance : lance le raccourci, ouvre la séance dans Tako, touche « Importer la séance ». La séance est repérée toute seule (les moments au-dessus de 100 bpm).</p></section>
      <section class="sec"><h2>Ta FC max</h2><div class="card">${stepper(`data-act="p-step" data-f="hrmax"`, hrmax(), "bpm", -1, 1, "Fréquence cardiaque maximale")}
        <p class="small">Par défaut : 220 moins ton âge. Si la montre t'a déjà mesuré plus haut, mets ce chiffre : les zones seront plus justes.</p></div></section>`;
  }
  else if (s === "jourj") renderJourJ();
  else if (s === "comp") renderComp();
  else if (s === "fond") renderFond();
  else if (s === "rappels" && NATIVE) { view().innerHTML = B + H("Rappels", "Peu de notifications, au bon moment. Chacune se coupe ici.") + nNotifCard(); }
  else if (s === "rappels") {
    view().innerHTML = B + H("Rappels", "Rien ne sonne tant que tu ne l'as pas allumé.") + avReglage() + `
      <section class="sec"><h2>À heure fixe</h2><p class="small" style="margin:0 0 10px">Pour la pesée ou les étirements, l'app <b>Raccourcis</b> de l'iPhone sonne à l'heure que tu veux.</p>
      <div class="card"><ol class="steps">
        <li>Ouvre <b>Raccourcis</b>, onglet <b>Automatisation</b>, touche <b>+</b>, puis <b>Heure de la journée</b>.</li>
        <li>Choisis l'heure et les jours, puis <b>Exécuter immédiatement</b>.</li>
        <li>Ajoute l'action <b>Afficher la notification</b> et écris ton texte : « Pesée », « Étirements, 12 min »…</li></ol></div></section>`;
  }
  else if (s === "corps") {
    const all = (DB.pains || []).slice().sort((a, b) => a.start < b.start ? 1 : -1);
    view().innerHTML = B + H("Douleurs", "Note une douleur dès qu'elle apparaît : Tako adapte les exercices qui la chargent.") + `<button class="btn block" data-act="pain-new">${I.add}Nouvelle douleur</button>
      <div class="sec">${all.length ? `<div class="list">${all.map(p => swipe(`<button class="li" data-act="pain-edit" data-k="${p.id}"><span class="ic" style="--k:${p.end ? "var(--s3)" : painLevel(p) >= 6 ? "var(--red)" : "var(--cardio)"}">${p.end ? I.check : painLevel(p)}</span><span><b>${esc(painN(p))}</b><span>${esc(fmtDate(p.start, {day:"numeric", month:"short"}))}${p.end ? " → " + esc(fmtDate(p.end, {day:"numeric", month:"short"})) + " · guérie" : " · en cours, " + painLevel(p) + "/10"}</span></span><span class="chev">${I.chev}</span></button>`, "pain", p.id)).join("")}</div>` : `<div class="card empty-st"><span class="empty-ic">${I.check}</span><b>Aucune douleur notée</b><p>Tant que rien ne fait mal, tes séances restent telles quelles. Au moindre souci, note-le : Tako allège ce qui le charge.</p></div>`}</div>`;
  }
  else if (s === "regles") {
    view().innerHTML = B + H("Comment ça marche") + `<div class="card"><ol class="steps">
      <li><b>Réserve :</b> les reps qu'il te reste en fin de série. Note-la à chaque série : c'est elle qui règle ta charge.</li>
      <li><b>Progression :</b> Tako estime ta force d'après toutes tes séries. La charge monte quand le palier suivant tient dans ta fourchette, elle baisse seulement si deux séances le confirment.</li>
      <li><b>Blocage :</b> un mouvement qui n'avance plus change une chose à la fois pendant quatre semaines (les reps, puis les séries, puis la variante), et revient. Tu peux toujours annuler.</li>
      <li><b>Vitesse :</b> monte chaque rep aussi vite que possible. Sur les exercices explosifs, arrête la série dès que la barre ralentit.</li>
      <li><b>Jamais l'échec</b> les jours où il y a du tapis.</li>
      <li><b>Calories :</b> calculées chaque jour selon ton corps, tes séances et ton objectif, puis ajustées selon ta balance.</li>
      <li><b>Douleur :</b> une gêne qui revient, arrête la série une rep avant. Une douleur vive ou qui dure plus de 3-4 jours : médecin.</li></ol></div>
      <section class="sec"><h2>Le bloc de 12 semaines</h2><div class="card"><div class="kv">${[[`Semaine\u00a0${dechSem()}`,"Décharge : moitié des séries, −10 %"],["Plus tôt","Si la moitié de tes mouvements recule"],["Plus tard","Si presque tout monte, ou si tu viens de couper"],["Les autres","Tes charges montent dès que tu es prêt"],["Après la 12e","Le bloc suivant repart tout seul"],["Cette semaine","Semaine " + Math.max(1, blockWeek())]].map(([a, b]) => `<div><span>${a}</span><b>${b}</b></div>`).join("")}</div></div></section>`;
  }
  else if (s === "donnees") {
    const n = Object.keys(DB.logs).length, quand = t => t ? fmtDate(ds(new Date(t)), {day:"numeric", month:"long", year:"numeric"}) : "jamais", M = DB.meta, auto = bkaOn();
    const size = (JSON.stringify(DB).length / 1024).toLocaleString("fr-FR", {maximumFractionDigits:0});
    view().innerHTML = B + H("Sauvegardes", auto ? "Une copie de tes données part chaque jour dans ton dépôt privé." : `Tes données ne sont que sur ${ICI()}. Une sauvegarde les garde si tu le perds, le changes ou supprimes l'app.`) + `
      ${bkOk() ? `<div class="list"><button class="li noic" data-act="go" data-tab="profil" data-sub="pc"><span><b>Chaque jour, toute seule</b><span>${auto ? `Allumée${bkLast() ? `, dernière : ${esc(bkLast().replace(/^[AH]/, x => x.toLowerCase()))}` : ""}` : "Éteinte. Tako peut le faire sans toi, sur ton GitHub."}</span></span><span class="chev">${I.chev}</span></button></div>` : ""}
      <section class="sec"><h2>Dans un fichier</h2><div class="card">
        <p class="bk-l"><span>Tes données</span><b${M.lastBackup ? "" : ' class="no"'}>${quand(M.lastBackup)}</b></p>
        <button class="btn block${auto ? " sec" : " cta"}" style="margin-top:12px" data-act="export">${I.share}Sauvegarder mes données</button>
        <p class="small">Séances, profil et cours, dans un petit fichier : choisis « Enregistrer dans Fichiers ».</p>
        <p class="bk-l" style="margin-top:18px"><span>Avec les vidéos</span><b>${quand(M.lastFull)}</b></p>
        <button class="btn block sec" style="margin-top:12px" data-act="export-full">${I.share}Sauvegarde complète</button>
        <p class="small">Avant de changer de téléphone : tout, y compris les vidéos de tes cours. Vidéos gardées ici : <span id="fullsz">…</span>.</p></div></section>
      <section class="sec"><h2>Retrouver tes données</h2>
        <div class="list" style="margin-bottom:10px"><button class="li noic" data-act="fl-open"><span><b>Revenir à un autre jour</b><span>Tako garde seul une copie des derniers jours, ici, contre une fausse manœuvre.</span></span><span class="chev">${I.chev}</span></button></div>
        <button class="btn block sec" data-act="import">${I.upload}Restaurer un fichier</button><input type="file" id="importIn" hidden>
        <p class="small">Les deux sortes de fichier marchent.${bkOk() ? " Pour une copie faite sur GitHub, ouvre « Chaque jour, toute seule »." : ""}</p></section>
      <p class="small" style="margin-top:16px">${n} séance${n > 1 ? "s" : ""} enregistrée${n > 1 ? "s" : ""} · ${size} Ko · stockage protégé : <span id="persist">…</span></p>`;
    fullSize().then(r => { const el = $("#fullsz"); if (el) el.textContent = r.size ? `${r.n} vidéo${r.n > 1 ? "s" : ""} · ${mb(r.size)}` : "aucune"; }).catch(() => {});
    try { navigator.storage?.persisted?.().then(v => { const el = $("#persist"); if (el) el.textContent = v ? "oui" : "non (normal sur iPhone)"; }); } catch {}
  }
  else if (s === "pc") renderPc();
  else if (s === "guide") renderGuide();
  else if (s === "installer") renderApropos();
  else if (s === "neuf") renderNeuf();
  else if (s === "oeuvres") renderOeuvres();
}

/* ============================== PARTAGÉ ============================== */
/* barre chargée : disques olympiques, épaisseurs à l'échelle */
const PL = [[25,"var(--red)",17,82],[20,"var(--blue)",15,82],[15,"var(--yellow)",13,82],[10,"var(--green)",11,82],[5,"var(--white)",9,56],[2.5,"var(--red)",7,44],[1.25,"var(--chrome)",6,36]];
function plateList(kg){ let side = (kg - 20) / 2; const out = []; if (side <= 0) return out; for (const p of PL) while (side >= p[0] - 1e-9) { out.push(p); side -= p[0]; } return out; }
function collapse(pl){ const out = []; pl.forEach(p => { const l = out[out.length-1]; if (l && l[0] === p[0]) l[2]++; else out.push([p[0], p[1], 1]); }); return out; }
function barbell(kg){
  const pl = plateList(kg), cy = 46; let x1 = 112, x2 = 248, parts = "";
  pl.forEach(([w, c, t, h]) => { x1 -= t + 1.5; parts += `<rect x="${x1}" y="${cy - h/2}" width="${t}" height="${h}" rx="2.5" fill="${c}"/><rect x="${x1}" y="${cy - h/2}" width="${t}" height="3" rx="1.5" fill="#fff" opacity=".18"/>`; x2 += 1.5; parts += `<rect x="${x2}" y="${cy - h/2}" width="${t}" height="${h}" rx="2.5" fill="${c}"/><rect x="${x2}" y="${cy - h/2}" width="${t}" height="3" rx="1.5" fill="#fff" opacity=".18"/>`; x2 += t; });
  const lab = pl.length ? "Par côté : " + pl.map(p => fk(p[0])).join(" + ") + " kg" : "Barre seule";
  return `<svg class="barbell" viewBox="0 0 360 92" role="img" aria-label="${esc(lab)}"><rect x="6" y="${cy-3}" width="348" height="6" rx="3" fill="var(--chrome)"/><rect x="${x1-7}" y="${cy-7}" width="7" height="14" rx="2" fill="var(--chrome)"/><rect x="${x2}" y="${cy-7}" width="7" height="14" rx="2" fill="var(--chrome)"/><rect x="112" y="${cy-11}" width="5" height="22" rx="1.5" fill="var(--chrome)"/><rect x="243" y="${cy-11}" width="5" height="22" rx="1.5" fill="var(--chrome)"/>${parts}</svg>
  <div class="plates">${pl.length ? `<span>Par côté</span>` + collapse(pl).map(([w, c, n]) => `<span><i class="dot" style="--k:${c}"></i>${n > 1 ? n + " × " : ""}${fk(w)}</span>`).join("") : "<span>Barre seule, 20 kg</span>"}</div>`;
}
/* Montée en charge : complète sur le premier gros mouvement d'un groupe musculaire, une série de rappel ensuite.
   Barre seule d'abord, puis des paliers qui raccourcissent en reps à mesure que la charge monte. */
const WARM_G = ["explo", "jambes", "post", "pousse", "tire"];
function warmSets(ex, kg, first){
  if (kg == null || noLoad(ex) || ex.t === "carry" || !WARM_G.includes(catEx(ex.k)?.g || ex.g)) return [];
  const st = ex.load === "hal" ? 2 : ex.step || 2.5, ex3 = ex.t === "explo", R = r => ex3 ? Math.min(r, 3) : r;
  if (ex.load === "lest") return first ? [{t:"Poids du corps", r:R(5)}, ...(kg >= 10 ? [{t:"+" + fk(rnd(kg * .5, st)) + " kg", r:R(3)}] : [])] : kg >= 10 ? [{t:"+" + fk(rnd(kg * .5, st)) + " kg", r:R(3)}] : [];
  if (kg < (ex.load === "hal" ? 14 : 30)) return [];
  if (!first) return [{t:fk(rnd(kg * .7, st)) + " kg", r:R(3)}];
  const steps = kg >= 100 ? [[.4, 5], [.6, 3], [.75, 2], [.87, 1]] : kg >= 60 ? [[.5, 5], [.7, 3], [.85, 1]] : [[.5, 5], [.75, 2]];
  const out = ex.bar && kg >= 40 ? [{t:"Barre seule", r:R(8), kg:20}] : [];
  steps.forEach(([p, r]) => { const w = rnd(kg * p, st); if (w > (out[out.length - 1]?.kg ?? 0) + st / 2 && w < kg && (!ex.bar || w > 20)) out.push({t:fk(w) + " kg", r:R(r), kg:w}); });
  return out;
}
/* Premier exercice de son groupe dans la séance du jour ? */
const warmFirst = (L, i) => { const g = x => catEx(x.k)?.g || x.g; return !L.slice(0, i).some(e => g(e) === g(L[i]) && !noLoad(e)); };
function lastLine(h, ex){
  if (!h) return ""; const d = pd(h.date), days = Math.round((pd(wday()) - d) / 864e5), nl = noLoad(ex);
  const when = days === 7 ? `${DAYN[d.getDay()]} dernier` : days < 7 ? DAYN[d.getDay()] : fmtDate(h.date, {weekday:"short", day:"numeric", month:"short"});
  return `<div class="last"><span>${esc(when)}</span><b>${h.sets.map(x => nl ? esc(x.r) : `${fk(num(x.kg))}<i>×</i>${esc(x.r ?? "–")}`).map(t => `<span class="ls">${t}</span>`).join(" ")}${nl ? ` <small>${repsLabel(ex)}</small>` : ""}</b></div>`;
}

/* ============================== BILAN DU MATIN, DOULEURS, CHARGE ============================== */
function checkinCard(){
  const c = checkin() || {}, done = ckDone(c);
  if (done && !state.ckEdit) { const r = readiness(c);
    return `<div class="card ck-sum"><div class="row" style="justify-content:space-between;flex-wrap:nowrap"><div><span class="eyebrow">Forme ce matin</span><b class="ck-score" style="color:${r <= 2.34 ? "var(--warn)" : r >= 4 ? "var(--green-t)" : "var(--ink)"}">${f1(r)}<small> / 5</small></b></div><button class="btn sm sec" data-act="ck-edit">Modifier</button></div>
      <p class="small">Sommeil ${sleepOf(c) != null ? hh(sleepOf(c)) : "–"} · ${esc(ckText(c))}</p>${activePains().length ? "" : `<button class="ck-pain" data-act="pain-new">Une douleur ? Note-la</button>`}</div>`; }
  return `<div class="card"><div class="row" style="justify-content:space-between"><h3 class="h3">Ce matin</h3><span class="small">2 taps</span></div>
    <div class="ck-q"><div class="ck-l"><b>Sommeil</b><small>${c.sleepSrc === "montre" ? `Cette nuit : ${hh(c.sleepReal || c.sleepH)} d'après ta montre` : c.sleepH != null ? "Cette nuit : " + hh(c.sleepH) : "Combien d'heures cette nuit ?"}</small></div><div class="ck-grid sl" role="group" aria-label="Heures de sommeil">${SLEEPS.map(h => `<button data-act="ck" data-f="sleepH" data-v="${h}" aria-pressed="${c.sleepH === h}">${h === 5 ? "≤ 5" : h === 9 ? "9 +" : String(h).replace(".5", "½")}</button>`).join("")}</div></div>
    <div class="ck-q"><div class="ck-l"><b>Forme</b><small>${c.forme ? esc(FORME[c.forme - 1]) : "Corps et tête, de 1 à 5"}</small></div><div class="ck-grid" role="group" aria-label="Forme">${[1,2,3,4,5].map(v => `<button data-act="ck" data-f="forme" data-v="${v}" aria-pressed="${c.forme === v}" aria-label="Forme : ${FORME[v-1]}">${v}</button>`).join("")}</div></div>
    <button class="ck-pain" data-act="pain-new">Une douleur ? Note-la</button></div>`;
}
/* 2.145 : sous la séance du jour, pas avant elle. Une douleur qu'on n'a plus notée depuis une semaine demande si elle est guérie. */
function painsCard(){
  const L = activePains(); if (!L.length) return "";
  const dit = p => { const v = dayDiff(today(), Object.keys(p.lv || {}).sort().pop() || p.start), n = painDays(p), dep = n > 1 ? `Depuis ${n} jours` : "Depuis aujourd'hui"; return v >= 7 ? `${dep}. Toujours là, ou guérie ?` : v ? `${dep}, noté${v === 1 ? " hier" : ` il y a ${v} jours`}` : dep; };
  return `<section class="sec jr-mal"><div class="h2row"><h2>${L.length > 1 ? "Tes douleurs" : "Ta douleur"}</h2><button class="tbtn" data-act="pain-new">Ajouter</button></div>
    <div class="list">${L.map(p => `<button class="li noic" data-act="pain-edit" data-k="${p.id}"><span><b>${esc(painN(p))}, ${painLevel(p)}/10</b><span>${esc(dit(p))}</span></span><span class="chev">${I.chev}</span></button>`).join("")}${[...new Set(L.map(p => ZONE_ROUTINE[p.zone]).filter(Boolean))].map(k => `<button class="li noic" data-act="routine" data-k="${k}"><span><b>${esc(CATALOG.ROUTINES[k].name)}</b><span>${CATALOG.ROUTINES[k].dur} min, guidé</span></span><span class="chev">${I.play}</span></button>`).join("")}</div>
    ${L.filter(needsDoctor).map(p => `<div class="alert"><b>${esc(ZONES[p.zone].n)} :</b> ${painLevel(p) >= 7 ? "douleur forte" : "ça dure"}. Montre-la à un médecin ou à un kiné avant de forcer dessus.</div>`).join("")}</section>`;
}
function painSheet(p){
  const z = sheetState.pain = {id:p?.id || null, zone:p?.zone || null, side:p?.side || "deux", lv:p ? (p.lv?.[today()] ?? painLevel(p)) : null};
  const dots = Object.entries(ZONES).map(([k, Z]) => `<g class="hot${z.zone === k ? " on" : ""}" data-act="pain-zone" data-v="${k}" role="button" aria-label="${Z.n}"><circle cx="${Z.x}" cy="${Z.y}" r="13"/><circle cx="${200 - Z.x}" cy="${Z.y}" r="13" class="${["cou","dos","cotes"].includes(k) ? "hide" : ""}"/></g>`).join("");
  openSheet(`<h2>${p ? esc(ZONES[p.zone].n) : "Où as-tu mal ?"}</h2>
    ${p ? `<p class="small">Depuis le ${esc(fmtDate(p.start, {day:"numeric", month:"long"}))}. Note l'intensité d'aujourd'hui.</p>` : `<div class="body-wrap"><svg class="body" viewBox="0 0 200 300" aria-label="Silhouette">
      <circle cx="100" cy="28" r="20" class="sil"/><rect x="92" y="44" width="16" height="16" rx="5" class="sil"/><rect x="66" y="60" width="68" height="104" rx="18" class="sil"/><rect x="44" y="64" width="18" height="108" rx="9" class="sil"/><rect x="138" y="64" width="18" height="108" rx="9" class="sil"/><rect x="70" y="150" width="28" height="142" rx="12" class="sil"/><rect x="102" y="150" width="28" height="142" rx="12" class="sil"/>${dots}</svg>
      <div class="chips" id="pz">${Object.entries(ZONES).map(([k, Z]) => `<button class="chip" data-act="pain-zone" data-v="${k}" aria-pressed="${z.zone === k}">${Z.n}</button>`).join("")}</div></div>`}
    ${p ? "" : `<div class="field" style="margin-top:12px"><label>Côté</label>${seg("pain-side", z.side, [["gauche","Gauche"],["droite","Droite"],["deux","Les deux"]])}</div>`}
    <div class="field" style="margin-top:12px"><label>Intensité aujourd'hui</label><div class="scale">${[1,2,3,4,5,6,7,8,9,10].map(v => `<button data-act="pain-lv" data-v="${v}" aria-pressed="${z.lv === v}">${v}</button>`).join("")}</div><div class="scale-ends"><span>1 · gêne légère</span><span>10 · insupportable</span></div></div>
    <button class="btn block" style="margin-top:14px" data-act="pain-save">${p ? "Noter" : "Enregistrer"}</button>
    ${p ? `<div class="grid2" style="margin-top:8px"><button class="btn sm sec" data-act="pain-heal">${I.check}C'est guéri</button><button class="btn sm line" style="color:var(--rouge)" data-act="del" data-v="pain" data-k="${p.id}">${I.trash}Supprimer</button></div>` : ""}
    <p class="small">Tako allège ou te fait remplacer les exercices qui chargent cette zone. Une douleur forte, qui gonfle, ou qui dure plus de quelques jours : médecin ou kiné.</p>`);
}

/* ============================== TECHNIQUES ============================== */
/* L'onglet École : accueil, cours, fiche, révision, import, analyse, techniques */
function renderEcole(){
  const s = state.sub; setAccent("var(--tapis)");
  if (!s || s === "videos") return renderVideos();
  if (s === "revision") return renderRevision();
  if (s === "import") return renderImport();
  if (s === "analyse") return renderAnalyse();
  if (s === "biblio") return renderBiblio();
  if (s === "drill-new" && typeof renderDrillNew === "function") return renderDrillNew();
  if (s.startsWith("drill:") && typeof renderDrill === "function") return renderDrill(s.slice(6));
  if (s === "techniques") { state.tab = "jeu"; state.sub = null; return render(); }
  if (s === "quiz") return renderQuiz();
  if (s === "cartes") return renderCartes();
  if (s === "devine") return renderDevine();
  if (s === "positions") return renderPositions();
  if (s.startsWith("pos:")) return renderPosition(s.slice(4));
  if (s.startsWith("edit:")) { const [, id, i] = s.split(":"); return renderEdit(id, i); }
  if (s.startsWith("video:")) { const [, id, ch] = s.split(":"); if (ch != null && ch !== "") { state.sub = `fiche:${id}:${ch}`; return renderFiche(id, ch); } return renderVideo(id); }
  if (s.startsWith("fiche:")) { const [, id, i] = s.split(":"); return renderFiche(id, i); }
  if (s.startsWith("carte:") && typeof renderCarte === "function") return renderCarte(s.slice(6));
  state.sub = null; return renderVideos();
}
function techSheet(t, link, from){
  if (t && typeof techs === "function") techs();
  const z = sheetState.tech = {id:t?.id || null, from:t?.from || from || "garde", to:t ? t.to || "" : "", pos:t?.pos || CATALOG.POS[4], disc:t?.disc || (S(state.sub)?.disc) || "both", status:t?.status || "decouverte", review:t ? !!t.review : true, link:link || null};
  openSheet(`<h2>${t ? esc(t.n) : "Nouvelle technique"}</h2>
    <div style="display:flex;flex-direction:column;gap:12px;margin-top:12px">
      ${field("tq-n", "Nom", t?.n || "", `maxlength="60" placeholder="Ex. : triangle depuis la garde fermée"`)}
      ${t && typeof jeu === "function" && jeu().e.some(e => e.t === t.id) ? (e => `<button class="pg-ft" data-act="jx-go" data-k="${e.a}"><i style="--k:var(--tapis)"></i><span><b>Dans ton jeu</b><small>Depuis « ${esc(jLbl(jS(e.a)))} »</small></span>${I.chev}</button>`)(jeu().e.find(e => e.t === t.id)) : ""}
      ${t?.src && vidOf(t.src.v) ? `<button class="btn sm block sec" data-act="go" data-tab="ecole" data-sub="fiche:${esc(t.src.v)}:${t.src.c}">${I.play}Ouvrir sa fiche · ${esc(vidOf(t.src.v).n.slice(0, 40))}</button>` : ""}
      ${field("tq-video", "Lien vers une vidéo (optionnel)", t?.video || "", `inputmode="url" placeholder="https://…"`)}
      <div class="field"><label for="tq-note">Détails à retenir</label><textarea id="tq-note" placeholder="Ex. : couper l'angle, tirer la tête avant de fermer.">${esc(t?.note || "")}</textarea></div>
    </div>
    <button class="btn block" style="margin-top:14px" data-act="tech-save">Enregistrer</button>
    ${t ? `    ${t.video ? `<a class="btn block sm sec" style="margin-top:8px" href="${esc(t.video)}" target="_blank" rel="noopener">${I.play}Vidéo</a>` : ""}

    <button class="btn block line" style="margin-top:8px;color:var(--rouge)" data-act="del" data-v="tech" data-k="${t.id}">${I.trash}Supprimer</button>` : ""}`);
}

/* ---------- remplacement rapide ---------- */
function swapSheet(i, perm = false){
  const x = cs(), plan = x.ex[i], c = cur(), now = exsToday(x, c)[i], alts = alternatives(plan, x).filter(e => e.id !== now.k);
  sheetState.swap = {i, perm};
  openSheet(`<h2>Remplacer ${esc(plan.n)}</h2><p class="small">Des exercices qui travaillent la même chose${P().equip !== "complete" ? " avec ton matériel" : ""}, sans ceux que tu évites ni ceux qui chargent une douleur.</p>
    <div class="field" style="margin-top:10px">${seg("swap-perm", perm ? 1 : 0, [[0,"Juste aujourd'hui"],[1,"Pour de bon"]])}</div>
    <div class="list" style="margin-top:10px">${alts.map(e => `<button class="li" data-act="swap-go" data-k="${e.id}"><span class="ic" style="--k:var(--salle)">${I.swap}</span><span><b>${esc(e.n)}</b><span>${esc(CATALOG.GROUPS[e.g])} · ${e.s} × ${e.r[0] === e.r[1] ? e.r[0] : e.r[0] + "-" + e.r[1]}</span></span><span class="chev">${I.chev}</span></button>`).join("") || `<p class="small" style="padding:14px">Pas d'équivalent évident dans le catalogue.</p>`}</div>
    ${now.from ? `<button class="btn block sec" style="margin-top:10px" data-act="swap-undo">Revenir à ${esc(plan.n)}</button>` : ""}
    <button class="btn block line" style="margin-top:10px" data-act="swap-all">${I.search}Tout le catalogue</button>`);
}

/* ============================== BILAN DU MOIS, PARTAGE ============================== */
/* 2.66 : rappel de sauvegarde. Avec tes propres cours, la sauvegarde complète (vidéos, images, sources) tous les 30 jours :
   ils ne sont que sur ce téléphone. Sinon la sauvegarde simple tous les 21 jours (l'app iPhone la fait seule chaque jour).
   Pas le premier jour : on laisse 14 jours après le premier cours. « Plus tard » : une semaine.
   2.144 : plus aucun rappel quand la sauvegarde de chaque jour est allumée, sauf si elle ne part plus depuis dix jours. Avec la clé
   GitHub, le rappel propose de l'allumer. */
function backupNeed(){
  const M = DB.meta, D = 864e5, now = Date.now(); if (M.bakLater && now < M.bakLater) return null;
  if (bkaOn()) { const A = bkaGet(); return A.ko && now - (A.at || 0) > 10 * D ? "panne" : null; }
  if (myCourses().length) { if (!M.bakFrom) { M.bakFrom = now; persist(); }
    if (!M.lastFull ? now - M.bakFrom > 14 * D : now - M.lastFull > 30 * D) return "full"; }
  if (Object.keys(DB.logs).length >= 8 && (!M.lastBackup || now - M.lastBackup > 21 * D)) return "plain";
  return null;
}
function backupCard(){
  const k = backupNeed(); if (!k) return ""; const d = t => Math.floor((Date.now() - t) / 864e5), M = DB.meta;
  const gh = bkOk(), later = `<button class="btn sm line" data-act="bak-later">Plus tard</button>`;
  return `<div class="note bak"><b>Sauvegarde :</b> ${k === "panne" ? `celle de chaque jour ne part plus. ${esc(bkaGet().ko.m)}` : gh ? `tes données ne sont que sur ${ICI()}. Tako peut en garder une copie chaque jour, tout seul, dans ton dépôt GitHub privé.`
      : k === "full" ? `tes cours, leurs vidéos et leurs images ne sont que sur ce téléphone${M.lastFull ? ` (dernière sauvegarde complète il y a ${d(M.lastFull)} jours)` : ""}. Une sauvegarde complète les met à l'abri : garde le fichier dans iCloud Drive.`
      : `${M.lastBackup ? `la dernière date de ${d(M.lastBackup)} jours` : "tu n'en as jamais fait"}. Un fichier dans iCloud, dix secondes.`}
    <div class="bak-b">${gh ? `<button class="btn sm" data-act="go" data-tab="profil" data-sub="pc">Voir</button>` : `<button class="btn sm" data-act="${k === "full" ? "export-full" : "export"}">Sauvegarder</button>`}${later}</div></div>`;
}
function shareSheet(list){
  const url = shareUrl(list); sheetState.shareUrl = url;
  openSheet(`<h2>Partager ${list.length > 1 ? "ton programme" : "« " + esc(list[0].name) + " »"}</h2><p class="small">Le lien contient ${list.length > 1 ? "tes séances" : "la séance"}, sans tes charges ni ton historique. Ton pote l'ouvre sur son téléphone et l'ajoute à son Tako.</p>
    <button class="btn block" style="margin-top:12px" data-act="share-go">${I.share}Envoyer le lien</button>
    <button class="btn block sec" style="margin-top:8px" data-act="share-copy">${I.copy}Copier le lien</button>`);
}
function importShareSheet(o){
  sheetState.incoming = o;
  openSheet(`<h2>Séance${o.seances.length > 1 ? "s" : ""} partagée${o.seances.length > 1 ? "s" : ""}</h2><p class="small">Quelqu'un t'a envoyé ${o.seances.length > 1 ? o.seances.length + " séances" : "une séance"}. Elles s'ajoutent à tes séances de salle : place-les ensuite dans ta semaine.</p>
    ${o.seances.map(s => `<div class="card" style="margin-top:10px"><b>${esc(s.name)}</b><p class="small">${esc((s.ex || []).map(e => e.n).join(", "))}</p></div>`).join("")}
    <button class="btn block" style="margin-top:12px" data-act="share-import">Ajouter à mes séances</button>`);
}

/* 2.67.3 : si un écran plante (par exemple des fichiers de deux versions mélangés juste après une mise à jour), on le dit
   au lieu d'afficher une page à moitié vide, avec un bouton qui recharge l'app proprement. L'erreur reste en console. */
{ const r0 = render;
  render = function(){ try { return r0.apply(this, arguments); }
    catch (e) { console.error(e); const v = view(); if (!v) return;
      v.innerHTML = `${state.sub ? backTo(state.tab, "Retour") : ""}<div class="card" style="margin-top:12px"><b>Cette page n'a pas pu s'afficher</b>
        <p class="small" style="margin:6px 0 10px">Souvent, c'est une mise à jour arrivée à moitié. Recharger l'app règle ça ; tes données ne bougent pas.</p>
        <button class="btn block" data-act="hard-reload">Recharger l'app</button><p class="small" style="margin-top:8px;opacity:.7">${esc(String(e?.message || e).slice(0, 160))} · ${VERSION}</p></div>`;
      /* 2.123.2 : souvent une mise à jour arrivée à moitié : l'app se recharge d'elle-même, une fois toutes les 5 minutes au plus */
      try { if (navigator.serviceWorker?.controller && !(Date.now() - +(sessionStorage.getItem("kz-autofix") || 0) < 300000)) { sessionStorage.setItem("kz-autofix", String(Date.now())); setTimeout(() => document.querySelector('[data-act="hard-reload"]')?.click(), 600); } } catch {} } }; }
