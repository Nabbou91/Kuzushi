/* Kuzushi · écrans */
"use strict";
const view = () => $("#view");
/* Les pages défilent dans leur propre conteneur : la barre du bas et le chrono, posés au-dessus, ne bougent jamais (iOS fait trembler les éléments fixes quand toute la page défile). */
const scroller = () => $("#scroller") || document.scrollingElement;
const scrTop = () => scroller().scrollTop;
const toTop = () => { const s = scroller(); s.scrollTop = 0; };
const chartW = () => Math.min(588, Math.max(260, document.documentElement.clientWidth - 64));
const dotC = c => `<i class="dot" style="--k:${c}"></i>`;
const setAccent = c => { document.documentElement.style.setProperty("--act", c); themeColor(c); };
/* La barre d'état de l'iPhone prend la couleur du haut de l'écran : plus de bande blanche. */
function themeColor(c){
  if (document.body.classList.contains("bg-on")) return;
  const cs_ = getComputedStyle(document.documentElement), res = v => { v = String(v || "").trim(); const m = /^var\((--[\w-]+)\)$/.exec(v); return m ? res(cs_.getPropertyValue(m[1])) : v; };
  const hex = h => { h = res(h).replace("#", ""); if (h.length === 3) h = h.replace(/./g, x => x + x); return [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16)); };
  try { const a = hex(c), b = hex("var(--bg)"), k = matchMedia("(prefers-color-scheme: dark)").matches ? .2 : .16; if (a.some(isNaN) || b.some(isNaN)) return;
    const mix = a.map((x, i) => Math.round(x * k + b[i] * (1 - k))), col = "#" + mix.map(x => x.toString(16).padStart(2, "0")).join("");
    setTop(col); } catch {}
}
/* Barre d'état opaque (app de l'écran d'accueil) : iOS la peint avec la couleur theme-color. Le haut de la page reçoit un
   fondu de cette même couleur, pour que barre et page ne fassent qu'un. */
function setTop(col){ document.querySelectorAll('meta[name="theme-color"]').forEach(m => m.setAttribute("content", col)); document.documentElement.style.setProperty("--topc", col); }
const icOf = s => I[SICO.includes(s.ic) ? s.ic : TYPES[s.type].ic];
function frTypo(root){
  const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT); let n;
  while ((n = w.nextNode())) { const p = n.parentNode && n.parentNode.nodeName; if (p === "SCRIPT" || p === "STYLE" || p === "TEXTAREA") continue;
    const v = n.nodeValue, r = v.replace(/ ([:;?!»])/g, " $1").replace(/« /g, "« ").replace(/(\d) (kg|kcal|min|s|reps|bpm|m|g|%|h|cm|W|j)(?=[\s.,;:)!?/]|$)/g, "$1 $2").replace(/(\d) × (\d)/g, "$1 × $2");
    if (r !== v) n.nodeValue = r; }
}
/* 2.50 : quatre onglets. Progrès vit dans Entraînement, le profil derrière la pieuvre en haut à droite. */
const TABS = [["jour","Le jour","tjour"],["seances","Séances","tseances"],["jeu","Mon jeu","tjeu"],["ecole","Dojo","tecole"],["nutrition","Forme","tcorps"]];
const TAB_OF = t => t === "progres" ? "seances" : t;
function render(){
  if (typeof renderSoon === "function") clearTimeout(renderSoon.t);
  if (state.onb) { document.body.classList.add("onb-on"); renderOnb(); frTypo(view()); return; }
  document.body.classList.remove("onb-on");
  /* L'école a son onglet depuis la 2.37 : les anciens chemins (Séances › Mes vidéos, Aujourd'hui › révision) y mènent. */
  if ((state.tab === "seances" && /^(videos$|video:|fiche:|import$|analyse$)/.test(state.sub || "")) || (state.tab === "jour" && state.sub === "revision")) { state.tab = "ecole"; if (state.sub === "videos") state.sub = null; }
  /* 2.136 : l'écran qui part est mis de côté avant que le nouveau s'écrive (mouv.js) */
  { const nk = state.tab + "/" + navSub(); if (render.k && render.k !== nk) mvTake(render.k, nk); }
  const t = state.tab; document.body.dataset.tab = state.sub ? t + "-sub" : t; if (typeof timerMini === "function") timerMini();
  document.body.classList.toggle("di-on", typeof diOn === "function" && diOn());
  if (typeof bgFocus === "function") bgFocus(t === "seances" && S(state.sub)?.type === "salle" && state.mode !== "edit");
  document.querySelectorAll(".tabbar button").forEach(b => b.setAttribute("aria-current", b.dataset.tab === TAB_OF(t) ? "page" : "false")); { const bs = [...document.querySelectorAll(".tabbar button")], i = bs.findIndex(b => b.dataset.tab === TAB_OF(t)), tb = document.querySelector(".tabbar"); if (tb) { if (i >= 0) tb.style.setProperty("--ti", i); tb.classList.toggle("tb-none", i < 0); } }
  const nk = t + "/" + navSub(), pk = render.k; render.k = nk; if (pk === nk) NAV.last = null;
  ({jour:renderJour, seances:renderSeances, jeu:typeof renderJeu === "function" ? renderJeu : renderJour, ecole:renderEcole, nutrition:renderNutrition, progres:renderProgres, profil:renderProfil}[t] || renderJour)();
  /* Vitrine : sur les onglets principaux, un bouton pour contempler le fond. */
  const hd = view().querySelector(".screen>header.top:first-child, header.top:first-child");
  if (hd && !state.sub && !state.mode && TABS.some(z => z[0] === t)) hd.classList.add("top-tab"); /* 2.136 : les cinq titres au même endroit */
  if (hd && !state.sub && !state.mode && ["jour", "seances", "jeu", "ecole", "nutrition"].includes(t) && !hd.querySelector(".avatar")) hd.insertAdjacentHTML("beforeend", `<button class="avatar" data-act="me" aria-label="Profil et réglages">${LOGO}</button>`);
  if (pk && pk !== nk) navFx(pk, nk);
  frTypo(view()); mvCars();
  if (typeof ygAfter === "function") ygAfter();
  if (typeof wakeSync === "function") wakeSync();
  if (typeof cvSync === "function") cvSync();
  if (typeof fkFond === "function") fkFond();
  if (typeof vStudySync === "function") vStudySync();
  if (typeof nAfter === "function") nAfter();
  navBackSync();
  /* la barre de la fiche se recolle et se resynchronise sur le nouvel écran */
  if (typeof fkSpy === "function") fkSpy();
}
/* 2.56.1 : le bouton retour reste à portée de pouce. Dès que le lien « ‹ … » du haut de l'écran sort de la vue (on a défilé),
   un bouton flottant le remplace en haut à gauche (sous la vidéo quand une fiche joue son extrait). */
function navBackSync(){
  let nb = document.getElementById("navback");
  if (!nb) { nb = document.createElement("button"); nb.id = "navback"; nb.type = "button"; nb.hidden = true; document.body.appendChild(nb);
    nb.addEventListener("click", () => { const b = view()?.querySelector(".back"); if (b) { NAV.hint = "pop"; b.click(); } });
    /* 2.121 : en lisant (on descend), le bouton s'efface pour ne pas couvrir le texte ; il revient dès qu'on remonte un peu */
    const sc = $("#scroller"); let y0 = 0; sc?.addEventListener("scroll", () => { const y = sc.scrollTop, d = y - y0; if (Math.abs(d) < 8) return; document.body.classList.toggle("nb-down", d > 0 && y > 80); y0 = y; }, {passive:true}); }
  navBackSync.io?.disconnect(); nb.classList.remove("on");
  const b = view()?.querySelector(".back"); /* 2.124.1 : pas de bouton flottant sur une fiche (rien par-dessus le texte) */
  if (!b || b.matches(".fk-back,.di-x") || typeof IntersectionObserver !== "function") { nb.hidden = true; return; }
  nb.hidden = false; nb.innerHTML = `${I.back}<span>${esc(b.textContent.trim())}</span>`; nb.setAttribute("aria-label", "Revenir : " + b.textContent.trim());
  const top = () => parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--safe-t")) || 0;
  /* 2.66.1 : le bouton flottant apparaît dès que « Retour » n'est plus entièrement visible. À moitié sous la barre d'état,
     il était presque intouchable : sur iPhone, cette zone appartient à iOS (toucher la barre remonte la page). */
  navBackSync.io = new IntersectionObserver(([en]) => nb.classList.toggle("on", en.intersectionRatio < .98 && en.boundingClientRect.top < innerHeight / 2), {threshold:[0, .98, 1], root:$("#scroller") || null, rootMargin:`-${Math.round(top() + (document.body.classList.contains("studying") ? document.getElementById("vstudy")?.offsetHeight || 0 : 0))}px 0px 0px 0px`});
  navBackSync.io.observe(b);
}
/* 2.137 : dans Mon jeu, le plan d'un cours et ton jeu ouvert sont des pages à part entière : elles glissent, et chacune garde sa place */
const navSub = () => state.sub && state.mode === "direct" ? state.sub + "~direct" : state.sub || (state.tab === "jeu" ? state.crf ? "plan:" + state.crf : state.jxEdit ? "mien" : "" : "");
const navKeep = () => { if (render.k) state.scroll[render.k] = scrTop(); };
function go(tab, sub = null){ if (typeof updGo === "function" && updGo(tab, sub)) return; const tabChange = tab !== state.tab; navKeep(); if (state.crfFrom && !/^fiche:/.test(sub || "")) state.crfFrom = null; state.tab = tab; state.sub = sub; state.mode = null; $("#toast")?.remove(); closeSheet(); const pk0 = render.k; render(); toTop();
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
document.addEventListener("toggle", e => { const d = e.target; if (d?.matches?.("details.cmore[data-k]")) (state.cmore ||= {})[d.dataset.k] = d.open; else if (d?.matches?.("details.k-calc")) state.kCalc = d.open; else if (d?.matches?.("details.vc-plus")) state.vcPlus = d.open ? (state.sub || "").split(":")[1] : null; else if (d?.matches?.("details.fk-plus")) state.fkPlus = d.open ? (state.sub || "") : null; else if (d?.matches?.("details.fk-more")) state.fkMore = d.open; else if (d?.matches?.("details.v-about")) state.vAbout = d.open; }, true);
addEventListener("popstate", () => {
  if (NAV.skip) { NAV.skip = false; return; }
  if ($("#scrim")) { closeSheet(); return; }
  const b = view()?.querySelector(".back"); if (!b) return;
  NAV.fromPop = true; NAV.hint = "pop"; b.click(); NAV.fromPop = false;
});
/* 2.136 : les blocs n'arrivent plus un par un à chaque onglet (l'écran restait vide un quart de seconde) : seulement à l'ouverture de l'app */
function enterFx(tabChange, boot){
  if (calm()) return; const v = view(); if (!v) return;
  v.querySelectorAll("[data-count]").forEach(countUp);
  if (["push", "pop", "next", "prev"].includes(NAV.last)) return;
  v.classList.toggle("boot", !!boot);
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
  const w = blockWeek();
  if (reprise() && w <= 2) return `<div class="note"><b>Reprise après une pause.</b> Semaine 1 à 70 % de tes charges d'avant, semaine 2 à 85 %, puis retour progressif. Tako calcule tout.</div>`;
  if (w === 7) return `<div class="alert"><b>Semaine 7 : décharge.</b> Moitié des séries, charges −10 %. Tako ajuste tout seul.</div>`;
  if (w === 8) return `<div class="note"><b>Semaine 8 : bilan.</b> Poids et charges en hausse : continue jusqu'à la semaine 12. Sinon, demande à ${aiName()}.</div>`;
  if (w === 12) return `<div class="note"><b>Semaine 12 : dernière du bloc.</b> Lundi, un nouveau bloc repart tout seul à la semaine 1, avec sa décharge en semaine 7.</div>`;
  return "";
}
function compLine(){
  const c = compPlan(); if (!c) return "";
  const [t] = PHASES[c.phase];
  return `<button class="note notebtn" data-act="go" data-tab="profil" data-sub="comp"><b>Compét dans ${c.days} jour${c.days > 1 ? "s" : ""} · ${t}</b>${c.need != null && c.need > 0 ? `<br>Encore ${f1(c.need)} kg à perdre.` : ""}</button>`;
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
    <div class="wtop"><label class="wval"><input id="wIn" inputmode="decimal" value="${esc(f1(v))}" style="--len:${esc(f1(v)).length}" aria-label="Poids ce matin en kg"><span class="u">kg</span></label>${st.d != null ? `<p class="wtr"><b>${st.d >= 0 ? "+" : "−"}${f1(Math.abs(st.d))} kg</b><span>en une semaine</span></p>` : ""}</div>
    <div class="wrow"><button data-act="w-step" data-d="-0.1" aria-label="Moins 100 g">${I.minus}</button><button data-act="w-step" data-d="0.1" aria-label="Plus 100 g">${I.add}</button>
    <button class="btn wsave${has ? " sec" : ""}" data-act="w-save" data-d="${dd}" aria-label="${has ? "Mettre à jour la pesée" : past ? "Noter la pesée de ce jour" : "Noter la pesée du jour"}">${has ? I.check + "Notée" : "Noter"}</button></div></div>`;
}
/* Saisie d'un jour passé : bandeau rappel sur tous les écrans de séance. */
const dayLabel = (d = wday()) => { const n = dayDiff(today(), d); return n === 0 ? "aujourd'hui" : n === 1 ? "hier" : fmtDate(d, {weekday:"long", day:"numeric", month:"long"}); };
function pastBanner(){
  if (!pastDay()) return "";
  return `<div class="note daynote"><span>Tu remplis <b>${esc(dayLabel())}</b>${dayDiff(today(), wday()) === 1 ? ` (${esc(fmtDate(wday(), {weekday:"long", day:"numeric"}))})` : ""}. Ce que tu notes s'enregistre à cette date.</span><button class="btn sm sec" data-act="day-set" data-v="">Revenir à aujourd'hui</button></div>`;
}
function dayStrip(){
  const t = today(), w = wday(), days = Array.from({length:7}, (_, i) => addDays(t, i - 6)), by = {};
  allLogs().forEach(l => { if (l.date >= days[0]) (by[l.date] ||= []).push(l); });
  return `<div class="daystrip" role="group" aria-label="Choisir le jour à remplir">${days.map(d => { const L = (by[d] || []).map(l => S(l.kind)).filter(s => s && s.type !== "mobilite"); return `<button data-act="day-set" data-v="${d === t ? "" : d}" aria-pressed="${d === w}"><b>${d === t ? "Auj." : esc(fmtDate(d, {weekday:"short"}))}</b><span>${pd(d).getDate()}</span><i>${L.slice(0, 3).map(s => `<em style="--k:${colOf(s)}"></em>`).join("")}</i></button>`; }).join("")}</div>
  <p class="small" style="margin-top:6px">Une séance oubliée ? Choisis le jour, puis ouvre-la comme d'habitude.</p>`;
}
function installCard(){
  return !standalone() && !DB.meta.hideInstall ? `<div class="card hint-card"><div class="row" style="justify-content:space-between;align-items:flex-start;flex-wrap:nowrap"><div><b>Installe Tako sur ton téléphone</b><p class="small" style="margin-top:4px">Sur iPhone, dans Safari : bouton Partager, puis « Sur l'écran d'accueil ». L'app s'ouvre en plein écran et marche hors ligne.</p></div><button class="ibtn" data-act="hide-install" aria-label="Masquer">${I.close}</button></div></div>` : "";
}
/* Cartes d'Aujourd'hui que l'on peut masquer (le bilan du matin et la séance restent toujours) */
const JOUR_CARDS = [["yagura","Yagura","Ce que la tour a réglé aujourd'hui"],["kcal","Calories du jour","Ton objectif de calories et de protéines"],["revision","Révision des fiches","Les fiches à revoir aujourd'hui"],["video","Cours du jour","Le cours lié à ta séance de tapis"],["pesee","Pesée du matin","Aussi dans Forme"],["checkin","Ce matin","Sommeil, forme et douleurs au réveil"]];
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
/* 2.136 : la séance du jour, posée en grand sur le fond : ce que c'est, son nom, un bouton. Les exercices attendent dans la séance. */
function heroSess(s, verb){
  const yd = s.type === "combat" ? ygMat(s.id) : s.type === "cardio" ? ygCardio(s.id) : s.type === "salle" && ygGym(s.id) ? ygDecisions().find(z => z.sid === s.id && z.type === "salle") : null;
  const kick = s.type === "mobilite" && !daySess(pd(wday()).getDay()).some(x => x.type !== "mobilite") ? `Jour de repos · ${s.dur || 10} min de mobilité` : s.type === "combat" ? subOf(s) : `${TYPES[s.type].n} · ${subOf(s)}`;
  return `<div class="hero-s"><button class="hs-head" data-act="open" data-k="${s.id}"><span class="hs-k">${esc(kick)}${sessStarted(s) ? " · en cours" : ""}</span><span class="hs-n" style="${bigT(s.name, 58)}">${esc(s.name)}</span>${s.type === "salle" ? `<span class="hs-x">${esc(exNames(s))}</span>` : ""}</button>
    ${yd ? `<p class="hs-yg">Yagura : ${esc(yd.t.split(" : ").slice(1).join(" : ") || yd.t)}</p>` : ""}
    <button class="btn block cta hs-go" data-act="${s.type === "salle" && !pastDay() ? "di-open" : "open"}" data-k="${s.id}">${I.play}${verb}</button></div>`;
}
/* 2.136 : la semaine en sept ronds : coché quand une séance a été faite, cerclé aujourd'hui. Un jour passé se touche pour le compléter. */
function weekDots(){
  const t = today(), m = mondayOf(t), did = new Set(allLogs().filter(l => l.date >= m && S(l.kind) && S(l.kind).type !== "mobilite" && (l.done || l.rpe || l.minutes || l.watch || Object.values(l.sets || {}).some(A => (A || []).some(x => x?.done)))).map(l => l.date));
  return `<div class="jw" role="group" aria-label="Ta semaine">${Array.from({length:7}, (_, i) => { const d = addDays(m, i), dw = pd(d).getDay(), rest = !daySess(dw).some(s => s.type !== "mobilite"), ok = did.has(d);
    return `<button class="${[ok ? "f" : "", d === t ? "n" : "", rest && !ok ? "z" : ""].filter(Boolean).join(" ")}" data-act="${d > t ? "jw-see" : "day-set"}" data-v="${d === t ? "" : d}"${d > t ? ` aria-expanded="${state.jwD === d}"` : ""} aria-label="${esc(DAYN[dw])}${d === t ? ", aujourd'hui" : ""} : ${ok ? "fait" : rest ? "repos" : d > t ? "prévu" : "rien de noté"}"><b>${DAYN[dw].slice(0, 1)}</b><i>${ok ? I.check : ""}</i></button>`; }).join("")}</div>`;
}
/* 2.139 : un jour à venir se touche : ce qui est prévu ce jour-là, par le nom des séances. En bas de page, la même chose pour demain.
   Ce qui revient tous les jours (la souplesse du soir) n'apprend rien : il n'est pas répété. */
const daily = id => dowsOf(id).length === 7;
const planOf = d => daySess(pd(d).getDay()).filter(s => s && !daily(s.id));
function aheadCard(d, close){
  const L = planOf(d), t = dayDiff(d, today()) === 1 ? "Demain" : DAYN[pd(d).getDay()];
  return `<div class="jw-c"><div class="h2row"><h2>${t}</h2>${close ? `<button class="tbtn" data-act="jw-see" data-v="${d}">Fermer</button>` : `<button class="tbtn" data-act="go" data-tab="seances">Ma semaine</button>`}</div>
    ${L.length ? `<ul>${L.map(s => `<li style="--k:${colOf(s)}"><b>${esc(s.name)}</b><span>${s.dur ? s.dur + " min" : ""}</span></li>`).join("")}</ul>` : `<p>Repos.</p>`}</div>`;
}
/* Les autres activités du jour : un trait de leur couleur au lieu de l'icône */
/* 2.130 : une séance faite dit ce qui a été noté (comme une activité terminée dans Forme ou Strava), plus le programme prévu */
function doneSub(s){
  const d = getLog(wday(), s.id) || {}, n = Object.values(d.sets || {}).reduce((a, x) => a + (x || []).filter(z => z && z.done).length, 0);
  return ["Fait", s.type === "salle" && n ? `${n} série${n > 1 ? "s" : ""}` : null, d.minutes ? `${d.minutes} min` : null, d.rpe ? `intensité ${d.rpe}/10` : null, d.km ? `${String(d.km).replace(".", ",")} km` : null].filter(Boolean).join(" · ");
}
function jrRow(s){
  const done = sessDone(s), started = !done && sessStarted(s), yd = !done ? (s.type === "combat" ? ygMat(s.id) : s.type === "cardio" ? ygCardio(s.id) : null) : null;
  return `<button class="li noic jr-row${done ? " jr-ok" : ""}" data-act="open" data-k="${s.id}" style="--k:${colOf(s)}"><i class="jb" aria-hidden="true"></i><span><b>${esc(s.name)}</b><span>${esc(done ? doneSub(s) : subOf(s))}${yd ? ` · <span class="yg-sub">Yagura : ${esc(yd.t.split(" : ").slice(1).join(" : "))}</span>` : ""}</span></span><span class="chev">${done ? `<span class="okmark">${I.check}</span>` : started ? `<span class="small">en cours</span>` : I.chev}</span></button>`;
}
function renderJour(){
  if (state.sub === "yagura") return renderYagura();
  if (state.sub === "bilan") return renderBilan();
  if (state.dayVia) { state.day = null; state.dayVia = false; }
  const past = pastDay(), d = pd(wday()), dow = d.getDay(), list = daySess(dow), w = blockWeek(), m = macros(dow), title = past ? dayLabel() : "Aujourd'hui";
  setAccent("var(--nuit2)");
  const main = list.find(s => !sessDone(s));
  const verb = s => s.type === "salle" ? (sessStarted(s) ? "Reprendre" : "Commencer") : s.type === "combat" ? "Noter" : "Lancer";
  const rest_ = list.filter(s => s !== main), next = rest_.filter(s => !sessDone(s)), did = rest_.filter(s => sessDone(s)), big = (k, t) => `<div class="hero-s"><span class="hs-k">${k}</span><span class="hs-n" style="${bigT(t, 58)}">${t}</span></div>`;
  const tm = addDays(today(), 1), see = !past && state.jwD > today() && state.jwD <= addDays(mondayOf(today()), 6) ? state.jwD : null;
  /* 2.139 : dans l'ordre des questions du matin : ce que je fais, ce qui suit, ce qui m'attend demain. Les rappels passent après.
     Sur PC, la journée est à gauche, le reste à droite. */
  view().innerHTML = `<header class="top"><div><h1>${esc(title.charAt(0).toUpperCase() + title.slice(1))}</h1></div></header>
  ${state.dayPick || past ? dayStrip() : weekDots()}<button class="daybtn" data-act="day-pick" aria-expanded="${!!(state.dayPick || past)}">${esc(d.toLocaleDateString("fr-FR", {weekday:"long", day:"numeric", month:"long"}))} · semaine ${Math.max(1, w)} sur 12${I.chev}</button>${see ? aheadCard(see, true) : ""}${pastBanner()}
  <div class="jo"><div class="jo-a">
  ${past ? "" : installCard() + (jh("checkin") ? "" : checkinCard()) + painsCard()}
  <section class="sec jr-prog"><h2 class="${state.reorder ? "" : "vh"}">Au programme</h2>
    ${state.reorder ? orderList(dow) + `<p class="small" style="margin-top:8px">L'ordre vaut pour tous les ${DAYN[dow].toLowerCase()}s. Il se règle aussi dans Séances → Ma semaine.</p><button class="btn block sec" data-act="day-ord">Terminé</button>`
      : !list.length ? big(`Rien de prévu ${past ? "ce jour-là" : "aujourd'hui"}`, "Repos") : main ? heroSess(main, verb(main)) : big(past ? "Ce jour-là" : "Aujourd'hui", "Tout est fait")}
  </section>
  ${state.reorder || !rest_.length ? "" : `<section class="sec jr-next"><div class="h2row"><h2>${next.length ? "Ensuite" : "Fait"}</h2>${next.length && !past ? `<button class="tbtn" data-act="day-ord">Changer l'ordre</button>` : ""}</div><div class="list">${next.concat(did).map(s => jrRow(s)).join("")}</div></section>`}
  </div><div class="jo-b">
  ${past || typeof drJourCard !== "function" ? "" : drJourCard()}
  ${past || jh("yagura") ? "" : ygCard()}
  ${jh("kcal") ? "" : `<button class="today" data-act="tab" data-tab="nutrition">
    <div class="kpis" style="margin-top:0"><div class="kpi"><span>À manger</span><b data-count="${m.k}">${n0(m.k)}<small> kcal</small></b></div><div class="kpi"><span>Protéines</span><b data-count="${m.pr}">${m.pr}<small> g</small></b></div></div>
    <p class="small">Glucides ${m.carb} g · lipides ${m.fat} g${dayEx(dow) > weekAvgEx() + 150 ? " · grosse journée, tu manges plus" : ""}</p></button>`}
  ${(r => r ? `<section class="sec">${r}</section>` : "")(!past && !jh("revision") ? revCard() : "")}
  ${!past && typeof allFiches === "function" ? (() => { const A = allFiches().filter(z => vk(z.k).seen).sort((a, b) => vk(a.k).seen < vk(b.k).seen ? 1 : vk(a.k).seen > vk(b.k).seen ? -1 : (P().vlast?.[b.v.id] === b.i) - (P().vlast?.[a.v.id] === a.i))[0]; return A ? `<section class="sec"><h2>Reprendre</h2><button class="card ec-last" data-act="go" data-tab="ecole" data-sub="fiche:${A.v.id}:${A.i}"><span class="ec-th">${cvImg(A.v)}</span><span><b>${esc(A.c.n)}</b><small>${vAuthor(A.v) ? esc(vAuthor(A.v)) : esc(A.v.n)} · fiche ${A.i + 1} sur ${A.v.ch.length}</small></span></button></section>` : ""; })() : ""}
  ${!past && typeof jRevCard === "function" ? jRevCard("jour") : ""}
  ${jh("pesee") ? "" : `<section class="sec">${weighCard()}</section>`}
  ${past || see === tm ? "" : aheadCard(tm)}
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
  const row = (s, d, done) => `<button class="sm-r${done ? " ok" : ""}" data-act="open" data-k="${s.id}" data-d="${d}" style="--k:${colOf(s)}"><i aria-hidden="true"></i><b>${esc(s.name)}</b>${done ? `<span class="sm-ok">${I.check}<span class="vh">faite</span></span>` : d === t && sessStarted(s) ? `<span>en cours</span>` : `<span>${s.dur ? s.dur + " min" : ""}</span>`}</button>`;
  return `<section class="sec sm-s"><div class="h2row"><h2>Ta semaine</h2><button class="tbtn" data-act="go" data-tab="seances" data-sub="semaine">Modifier</button></div>
    ${W.plan ? `<p class="sm-n">${W.ok ? `${W.ok} séance${pl(W.ok)} faite${pl(W.ok)} sur ${W.plan}` : `${W.plan} séance${pl(W.plan)} prévue${pl(W.plan)}`}</p>` : ""}
    <div class="smw">${W.days.map(({d, dw, R}) => `<div class="sm-d${d === t ? " now" : d < t ? " av" : ""}"><h3><b>${d === t ? "Auj." : DAYN[dw].slice(0, 3)}</b><span>${pd(d).getDate()}</span></h3><div>${R.map(x => row(x.s, d, x.done)).join("") || `<p>Repos</p>`}</div></div>`).join("")}</div>
    ${W.chaque.length ? `<div class="sm-t"><h3>Chaque jour</h3>${W.chaque.map(s => row(s, t, sessDone(s, t))).join("")}</div>` : ""}</section>`;
}
function renderSeances(){
  const s = state.sub;
  if (s === "semaine") return renderSemaine();
  if (s === "perso") return renderPerso();
  if (s === "techniques") { if (typeof renderJeu === "function") { state.tab = "jeu"; state.sub = null; return render(); } return renderTechs(); }
  if (s === "videos") return renderVideos();
  if (s && s.startsWith("video:")) { const [, id, ch] = s.split(":"); if (ch != null && ch !== "") { state.sub = `fiche:${id}:${ch}`; return renderFiche(id, ch); } return renderVideo(id); }
  if (s === "import") return renderImport();
  if (s === "analyse") return renderAnalyse();
  if (s && s.startsWith("fiche:")) { const [, id, i] = s.split(":"); return renderFiche(id, i); }
  if (s && S(s)) { const x = S(s); setAccent(colOf(x)); if (x.type === "salle") { state.sel = x.id; return state.mode === "edit" ? renderSalleEdit(x) : state.mode === "direct" && typeof renderDirect === "function" ? renderDirect(x) : renderSalle(x); } if (x.type === "combat") return renderCombat(x); if (x.type === "cardio") return renderCardio(x); return renderMob(x); }
  state.sub = null; setAccent("var(--salle)");
  if (typeof sessRename === "function" && sessRename()) persist();
  /* un jour ouvert depuis la semaine se referme en revenant : on ne reste pas à « hier » sans le vouloir */
  if (state.dayVia) { state.day = null; state.dayVia = false; }
  const days = id => daily(id) ? "chaque jour" : dowsOf(id).map(d => DAYN[d].slice(0, 3).toLowerCase()).join(", ");
  const all = DB.order.map(S).filter(Boolean), loose = all.filter(x => !dowsOf(x.id).length), pl = n => n > 1 ? "s" : "";
  const rl = Object.entries(CATALOG.ROUTINES).filter(([rk, R]) => !sessions("mobilite").some(x => (x.items || []).join() === R.items.join()));
  view().innerHTML = `<header class="top"><div><h1>Séances</h1></div><div style="display:flex;gap:8px"><button class="ibtn" data-act="new-sess" aria-label="Nouvelle séance">${I.add}</button></div></header>
  ${pastBanner()}
  ${all.length ? semHtml() : `<div class="card empty-st"><b>Aucune séance</b><p>Touche + pour créer la première.</p></div>`}
  <div class="sm-b">
  ${typeof progCard === "function" ? progCard() : ""}
  <button class="sm-l" data-act="go" data-tab="progres"><span><b>Progrès</b><small>Charge, records, calendrier</small></span>${I.chev}</button>
  ${all.length ? `<details class="cmore sm-all" data-k="sess"${state.cmore?.sess ? " open" : ""}><summary><b>Toutes tes séances</b><small>${all.length} séance${pl(all.length)}${loose.length ? `, dont ${loose.length} hors de ta semaine` : ""}</small></summary>
    ${Object.entries(TYPES).map(([k, T]) => { const L = sessions(k); return L.length ? `<section class="sec"><h2>${T.n}</h2><div class="list">${L.map(x => swipe(sessRow(x, dowsOf(x.id).length ? " · " + days(x.id) : " · hors semaine"), "sess", x.id)).join("")}</div></section>` : ""; }).join("")}
    <p class="small">Glisse une séance vers la gauche pour la supprimer.</p></details>` : ""}
  ${rl.length ? `<details class="rt-more"><summary><b>Ajouter une routine toute prête</b><small>${rl.length} routines de mobilité et de prévention</small></summary><div class="list rt-list">${rl.map(([rk, R]) => `<button class="li" data-act="routine-add" data-k="${rk}"><span class="ic" style="--k:var(--souple)">${I.add}</span><span><b>${esc(R.name)}</b><span>${R.dur} min · ${R.items.length} étirements</span></span></button>`).join("")}</div></details>` : ""}
  <button class="sm-l" data-act="go-perso"><span><b>Mes exercices</b><small>Ceux que tu as créés toi-même</small></span>${I.chev}</button>
  </div>`;
}
/* L'ordre d'une journée, avec des flèches pour le changer. */
function orderList(d, compact){
  const ids = dayIds(d);
  return `<ol class="ordl${compact ? " sm" : ""}">${ids.map((id, i) => { const s = S(id); return `<li><span class="ic" style="--k:${colOf(s)}">${compact ? "" : icOf(s)}</span><span class="nm"><b>${esc(s.name)}</b>${compact ? "" : `<small>${esc(subOf(s))}</small>`}</span>
    <button class="ibtn" data-act="day-mv" data-d="${d}" data-k="${id}" data-v="-1" aria-label="Monter ${esc(s.name)}"${i ? "" : " disabled"}>${I.up}</button><button class="ibtn" data-act="day-mv" data-d="${d}" data-k="${id}" data-v="1" aria-label="Descendre ${esc(s.name)}"${i < ids.length - 1 ? "" : " disabled"}>${I.down}</button></li>`; }).join("")}</ol>`;
}
function renderSemaine(){
  /* 2.107 : une grille (séances × jours) qui tient sur un écran, au lieu de toutes les séances sous chaque jour */
  const W = weekWarnings(), all = DB.order.map(S).filter(Boolean).sort((a, b) => (a.type === "mobilite") - (b.type === "mobilite")), t = new Date().getDay();
  const cell = (s, d) => { const on = dayIds(d).includes(s.id); return `<button class="wkc${on ? " on" : ""}" data-act="wk-tog" data-d="${d}" data-k="${s.id}" aria-pressed="${on}" aria-label="${esc(DAYN[d])} : ${esc(s.name)}" style="--k:${colOf(s)}">${on ? I.check : ""}</button>`; };
  view().innerHTML = backTo("seances", "Séances") + H("Ma semaine", "Coche les jours de chaque séance.") + `
  <div class="card wkg-card"><div class="wkg">
    <span></span>${ORDER.map(d => `<b class="wkd${d === t ? " now" : ""}${isRest(d) ? " rest" : ""}">${DAYN[d].slice(0, 1)}${isRest(d) ? "<small>repos</small>" : ""}</b>`).join("")}
    ${all.map((s, i) => `${i && s.type === "mobilite" && all[i - 1].type !== "mobilite" ? `<span class="wkg-sep">Mobilité</span>` : ""}<span class="wkn">${dotC(colOf(s))}<span>${esc(s.name)}</span></span>${ORDER.map(d => cell(s, d)).join("")}`).join("")}
  </div></div>
${W.map(w => `<div class="alert"><b>Attention :</b> ${esc(w)}</div>`).join("")}
  ${ORDER.some(d => dayIds(d).length > 1) ? `<section class="sec"><h2>L'ordre de chaque journée</h2><div class="wo">${ORDER.filter(d => dayIds(d).length > 1).map(d => `<details class="cmore" data-k="wo${d}"${state.cmore?.["wo" + d] ? " open" : ""}><summary><b>${DAYN[d]}</b><small>${dayIds(d).map(id => esc(S(id).name)).join(", puis ")}</small></summary><div class="wko">${orderList(d, true)}</div></details>`).join("")}</div></section>` : ""}`;
}

/* ---------- Salle : séance en cours ---------- */
/* Un exercice sauté (ou arrêté en cours) compte comme fini : la séance peut se terminer, et la progression ne retient que les séries faites. */
function exState(ex, c){ const n = setsToday(ex, c), d = doneSets(c, ex).length; if (c?.skip?.[ex.k]) return {n:Math.min(d, n), d, done:true, skip:true, plan:n}; return {n, d, done:d >= n}; }
function currentEx(c, x = cs()){ return exsToday(x, c).findIndex(ex => !exState(ex, c).done); }
function draftFor(ex, c, sug, lv){
  const key = state.sel + ":" + ex.k; const arr = doneSets(c, ex);
  if (state.edit && state.edit.k === ex.k) { const s = (c.sets[ex.k] || [])[state.edit.i] || {}; return state.draft[key] ||= {kg:num(s.kg) ?? sug.kg ?? null, r:num(s.r) ?? sug.reps}; }
  if (!state.draft[key] || state.draft[key].n !== arr.length) { const last = arr[arr.length-1]; state.draft[key] = {n:arr.length, kg:lv.kg ?? (last ? num(last.kg) : null) ?? sug.kg ?? null, r:last ? num(last.r) : sug.reps}; }
  return state.draft[key];
}
function exCard(ex, i, c, ss){
  const es = exState(ex, c), open = state.open === i, sug = suggest(ex, c), lv = live(ex, c, sug), nl = noLoad(ex);
  const cls = es.done ? "done" : (currentEx(c) === i ? "on" : "");
  const arr = c.sets[ex.k] || [], dn = arr.filter(x => x && x.done);
  const loadShown = nl ? null : dn.length ? num(dn[dn.length-1].kg) : sug.kg;
  const right = nl ? `<span class="ld">${rangeTxt(ex)}<small>${repsLabel(ex)}</small></span>` : `<span class="ld">${loadShown != null ? fk(loadShown) : "?"}<small>${unitShort(ex)}</small></span>`;
  const head = `<button class="exh" data-act="toggle" data-i="${i}" aria-expanded="${open}"><span class="badge">${es.skip ? "–" : es.done ? I.check : i + 1}</span><span><span class="nm">${esc(ex.n)}</span><span class="mt">${es.skip ? `<b class="skb">${es.d ? `Arrêté après ${es.d} série${es.d > 1 ? "s" : ""}` : "Sauté"}</b> · ` : ""}${ss ? `<b class="ssb">Supersérie ${ss.lt}${ss.n}</b> · ` : ""}${ex.from ? "remplace " + esc((cs().ex.find(e => e.k === ex.from) || {}).n || "") + " · " : ""}${es.skip ? `${es.plan} × ${rangeTxt(ex)} ${repsLabel(ex)} prévues` : `${es.n} × ${rangeTxt(ex)} ${repsLabel(ex)} · réserve ${rirTxt(ex)}`}${ex.t === "explo" ? " · vite" : ""}${painFor(ex) ? " · douleur" : ""}</span></span><span>${right}<span class="pips">${Array.from({length:es.n}, (_, j) => `<i class="${j < es.d ? "f" : ""}"></i>`).join("")}</span></span></button>`;
  if (!open) return `<article class="ex ${cls}${ss ? " ss" : ""}" id="ex${i}">${head}</article>`;
  const dft = draftFor(ex, c, sug, lv), editing = state.edit && state.edit.k === ex.k, u = repsLabel(ex);
  const setsHtml = arr.map((s, j) => s && s.done ? `<button class="ds" data-act="edit-set" data-i="${i}" data-j="${j}" aria-label="Modifier la série ${j+1}"><span class="sn">S${j+1}</span><b>${nl ? "" : fk(num(s.kg)) + " × "}${esc(s.r)}<small> ${nl || ex.t === "carry" ? u : ""}</small></b><span class="r">${s.rir != null ? (ex.t === "carry" ? ["au bout","5 m de marge","10 m de marge","20 m+ de marge"][s.rir] : "réserve " + (s.rir >= 4 ? "4+" : s.rir)) : ""}</span></button>` : "").join("");
  const rirs = ex.t === "carry" ? [[0,"Au bout"],[1,"5 m"],[2,"10 m"],[3,"20 m+"]] : [[0,"0"],[1,"1"],[2,"2"],[3,"3"],[4,"4+"]];
  const tgt = v => v >= ex.rir[0] && v <= ex.rir[1];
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
      ${editing ? `<button class="btn sm line block" style="margin-top:10px;color:var(--warn)" data-act="del-set" data-i="${i}">Supprimer cette série</button>` : ""}
    </div>` : "";
  const tips = (ex.tips || []).length ? `<ul class="tips" style="margin-top:6px">${ex.tips.map(t => `<li>${esc(t)}</li>`).join("")}</ul>` : "";
  const pn = painFor(ex), painHtml = pn ? `<div class="${pn.level >= 6 ? "alert" : "note"}" style="margin:0 0 10px"><b>Douleur ${esc(pn.zone.toLowerCase())} (${pn.level}/10).</b> ${pn.level >= 6 ? "Remplace cet exercice aujourd'hui." : "Charge allégée, arrête si ça monte."}${pn.level >= 6 ? ` <button class="linkbtn" data-act="swap" data-i="${i}">Remplacer</button>` : ""}</div>` : "";
  /* 2.48 : la saisie d'abord. Au-dessus : la note perso, la dernière fois et, avant la 1re série, la montée en charge.
     Dessous : comment charger la barre et pourquoi cette charge. */
  const note = exNote(ex.k), noteHtml = `<button class="exnote${note ? "" : " empty"}" data-act="ex-note" data-k="${ex.k}">${I.pencil}<span>${note ? esc(note) : "Ajouter une note (réglage, prise…)"}</span></button>`;
  const wuHtml = W_.length ? `<div class="wu"><span class="k">${W_.length > 1 ? "Montée en charge" : "Série de rappel"}</span><div class="wu-l">${W_.map((w, j) => `<button class="wu-s" data-act="wu" data-v="${wk(j)}" aria-pressed="${!!state.wu?.[wk(j)]}"><b>${esc(w.t)}</b><small>× ${w.r}</small></button>`).join("")}</div></div>` : "";
  /* 2.107 : le dessin de la barre se déplie à la demande ; la raison de la charge reste en petit */
  const info = `<p class="why">${esc(sug.why)}</p>${!nl && ex.bar && dft.kg != null && !es.done ? `<details class="ex-bar"><summary>${I.chev}Comment charger la barre</summary>${barbell(dft.kg)}</details>` : ""}`;
  return `<article class="ex ${cls}${ss ? " ss" : ""}" id="ex${i}">${head}<div class="exb">${painHtml}
    ${noteHtml}
    ${lastLine(sug.last, ex)}
    ${es.skip ? `<div class="note" style="margin-top:10px"><b>${es.d ? `Arrêté après ${es.d} série${es.d > 1 ? "s" : ""} sur ${es.plan}.` : "Sauté aujourd'hui."}</b> La séance peut se terminer sans lui, et la prochaine fois tu repars de ta dernière vraie séance. <button class="linkbtn" data-act="unskip-ex" data-i="${i}">Reprendre</button></div>` : ""}
    ${wuHtml}
    ${setsHtml ? `<div class="done-sets">${setsHtml}</div>` : ""}
    ${editor}
    ${es.skip || (!lv.w && /^(?:Série 1 |Fais ta première)/.test(lv.t)) ? "" : `<div class="live${lv.w ? " warn" : ""}">${lv.w ? I.warn : I.bolt}<span>${esc(lv.t)}</span></div>`}
    <div class="load lite">${info}</div>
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
  const c = cur(), m = modifiers(c), gd = dowsOf(x.id), combatSameDay = gd.some(d => daySess(d).some(s => s.type === "combat"));
  if (!x.ex.length) { view().innerHTML = backTo("seances", "Séances") + H(esc(x.name)) + `<div class="card"><p style="margin:0">Cette séance est vide.</p><div class="row mt"><button class="btn sm" data-act="edit-mode">${I.pencil}Ajouter des exercices</button></div></div>`; return; }
  if (state.open == null && anyDone(c)) { const ce = currentEx(c, x); state.open = ce < 0 ? null : ce; }
  const L = exsToday(x, c), SS = ssGroups(L), all = L.map(ex => exState(ex, c)), tot = all.reduce((a, e) => a + e.n, 0), dn = all.reduce((a, e) => a + Math.min(e.d, e.n), 0), finished = all.every(e => e.done);
  const sib = sessions("salle").filter(s => s.id !== x.id), past = pastDay(), q = quickOn(c), fo = c.forme || "normal", days = gd.map(d => DAYN[d]).join(", ");
  /* 2.140 : la séance se fait en direct, plein écran (direct.js). Ici, le détail : ce qui est prévu, ce qui a été noté. */
  const line = [days, dn ? `${dn} série${dn > 1 ? "s" : ""} sur ${tot}` : `${L.length} exercice${L.length > 1 ? "s" : ""}`, dn || !x.dur ? "" : `${c.express ? 30 : x.dur} min`].filter(Boolean).join(" · ");
  const vals = [c.express ? "30 minutes" : "Séance complète", ({fatigue:"fatigué", normal:"forme normale", forme:"en forme"})[fo], q ? "notée après coup" : ""].filter(Boolean).join(" · ");
  view().innerHTML = `${backTo("seances", "Séances")}${pastBanner()}
  <header class="top sl-h"><div><h1 style="${bigT(x.name, 44)}">${esc(x.name)}</h1><p class="sub">${esc(line)}</p></div><button class="ibtn" data-act="edit-mode" aria-label="Modifier la séance">${I.pencil}</button></header>
  ${dn ? `<div class="progress" aria-hidden="true">${all.map(e => `<span><i style="width:${(Math.min(e.d, e.n) / e.n * 100).toFixed(0)}%"></i></span>`).join("")}</div>` : ""}
  ${finished || q || past ? "" : `<button class="btn block cta sl-go" data-act="di-open" data-k="${x.id}">${I.play}${dn ? "Reprendre" : "Commencer"}</button>`}
  <details class="cmore sec sl-set" data-k="slset"${state.cmore?.slset ? " open" : ""}><summary><b>Réglages du jour</b><small>${vals}</small></summary><div class="sl-o">
    <p>Durée</p><div class="seg" role="group" aria-label="Durée de la séance">${[[0,"Complète"],[1,"30 min"]].map(([v, l]) => `<button data-act="express" data-v="${v}" aria-pressed="${!!c.express === !!v}"${v ? ' aria-label="Express 30 min"' : ' aria-label="Séance complète"'}>${l}</button>`).join("")}</div>
    ${c.express ? `<small>Les trois premiers exercices, trois séries au plus, deux minutes de repos au plus.</small>` : ""}
    <p>Ta forme</p><div class="seg" role="group" aria-label="Forme du jour">${[["fatigue","Fatigué"],["normal","Normal"],["forme","En forme"]].map(([k, l]) => `<button data-act="forme" data-k="${k}" aria-pressed="${fo === k}">${l}</button>`).join("")}</div>
    <p>Noter</p><div class="seg" role="group" aria-label="Façon de noter">${[[0,"Série par série"],[1,"Après coup"]].map(([v, l]) => `<button data-act="q-mode" data-v="${v}" aria-pressed="${q === !!v}">${l}</button>`).join("")}</div></div></details>
  ${reprise() && blockWeek() <= 2 ? `<div class="note"><b>Reprise, semaine ${blockWeek()} :</b> ${blockWeek() === 1 ? "70 %" : "85 %"} de tes charges d'avant la pause. Garde ${blockWeek() === 1 ? "au moins 3" : "2-3"} reps en réserve.</div>` : ""}
  ${m.recup ? `<div class="alert yg-al"><b>Yagura · récupération.</b> Moitié des séries, charges −10 %. <button class="linkbtn" data-act="yg-off" data-v="${ygGymId(x.id)}">Annuler</button></div>` : m.taper && !m.deload ? `<div class="alert yg-al"><b>Yagura · affûtage.</b> Moitié des séries, charges gardées : tu restes vif, la fatigue part.${!getLog(wday(), x.id) ? ` <button class="linkbtn" data-act="yg-off" data-v="${ygGymId(x.id)}">Annuler</button>` : ""}</div>` : m.deload ? `<div class="alert"><b>Semaine de décharge.</b> Moitié des séries, charges −10 %.</div>` : m.tired ? `<div class="alert"><b>${ygGym(x.id) === "fatigue" ? (ygComp() ? "Yagura · affûtage" : "Yagura · allégé") : "Mode fatigué"} :</b> une série de moins par exercice, charges gardées. Garde 3 reps en réserve.${ygGym(x.id) === "fatigue" && !getLog(wday(), x.id) ? ` <button class="linkbtn" data-act="yg-off" data-v="${ygGymId(x.id)}">Annuler</button>` : ""}</div>` : ""}
  <p class="small sl-tip">${combatSameDay ? "Tapis le même jour : jamais l'échec, et 2-3 reps en réserve sur les gros mouvements." : "Pas de tapis ce jour-là : tu peux viser le bas de la réserve."}</p>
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
  const vol = ton(c), last = allLogs().filter(l => l.kind === x.id && l.date < c.date && l.sets).sort((a, b) => a.date < b.date ? 1 : -1)[0], pv = last ? ton(last) : 0;
  const dv = pv ? Math.round((vol / pv - 1) * 100) : null;
  const dur = times.length > 1 ? Math.round((Math.max(...times) - Math.min(...times)) / 6e4) + 3 : null;
  return {recs, vol, dv, dur};
}
const finSalle = (c, x) => { const F = finData(c, x), t = Math.round(F.vol / 100) / 10; return [[F.dur, "min"], t >= .1 ? [t, t >= 2 ? "tonnes" : "tonne"] : [null], F.recs.length ? [F.recs.length, F.recs.length > 1 ? "records" : "record"] : [null]]; };
function finishCard(c, x){
  const {recs, vol, dv, dur} = finData(c, x), mob = sessions("mobilite")[0];
  /* 2.140 : une phrase au lieu de trois cases, les records par leur nom, et plus rien à remplir : l'effort se déduit des réserves */
  const say = recs.length ? "La prochaine séance part de là." : dv != null && dv >= 0 ? "Pas de record, mais autant de travail ou plus que la dernière fois : c'est ce qui fait progresser." : "Pas de record aujourd'hui. Une séance seule ne dit rien : c'est la tendance sur plusieurs semaines qui compte.";
  const t = Math.round(vol / 100) / 10, line = [dur ? `${dur} min` : "", t >= .1 ? `${fk(t)} tonne${t >= 2 ? "s" : ""} soulevée${t >= 2 ? "s" : ""}` : "", dv ? `${Math.abs(dv)} % de ${dv > 0 ? "plus" : "moins"} que la dernière fois` : ""].filter(Boolean).join(", ");
  return `<section class="finish fc"><h2>Séance terminée</h2>${line ? `<p>${line}.</p>` : ""}
    ${recs.length ? `<div class="recs">${recs.map(r => `<div><span>${esc(r.n)}</span><b>record, +${r.d} %</b></div>`).join("")}</div>` : ""}
    <p>${esc(say)}</p>
    <details class="fc-d"${c.rpe ? " open" : ""}><summary>${c.rpe ? "Séance ressentie" : "Dire comment tu l'as ressentie"}</summary><div class="scale">${[1,2,3,4,5,6,7,8,9,10].map(v => `<button data-act="rpe" data-v="${v}" aria-pressed="${num(c.rpe) === v}">${v}</button>`).join("")}</div><div class="scale-ends"><span>1 · très facile</span><span>10 · à fond</span></div></details></section>
    <div class="sec">${watchBlock(wday() + "_" + x.id, c.watch)}</div>
    ${mob ? `<button class="sm-l" style="margin-top:10px" data-act="open" data-k="${mob.id}"><span><b>${esc(mob.name)}</b><small>${esc(subOf(mob))}</small></span>${I.chev}</button>` : ""}`;
}

/* ---------- Salle : modifier la séance ---------- */
function renderSalleEdit(x){
  view().innerHTML = `<button class="back" data-act="edit-done">${I.back}Retour à la séance</button>` + H("Modifier", "Tes exercices, dans l'ordre. Touche un exercice pour régler ses séries, ses reps et son repos.") + `
  <div class="card" style="display:flex;flex-direction:column;gap:12px">
    ${field("se-name", "Nom de la séance", x.name, `data-sf="name" maxlength="40"`)}
    ${field("se-dur", "Durée habituelle", x.dur, `data-sf="dur" inputmode="numeric"`, "min")}
  </div>
  <section class="sec"><h2>Exercices</h2>
    <div class="list">${x.ex.map((e, i) => `${i ? `<button class="sslink" data-act="ss-link" data-i="${i - 1}" aria-pressed="${!!(x.ex[i - 1].ss && x.ex[i - 1].ss === e.ss)}">${x.ex[i - 1].ss && x.ex[i - 1].ss === e.ss ? "En supersérie · délier" : "Lier en supersérie"}</button>` : ""}<div class="edrow${e.ss && (x.ex[i - 1]?.ss === e.ss || x.ex[i + 1]?.ss === e.ss) ? " ss" : ""}"><button class="edmain" data-act="ex-edit" data-i="${i}"><b>${esc(e.n)}</b><span>${e.s} × ${rangeTxt(e)} ${repsLabel(e)} · réserve ${rirTxt(e)} · ${e.rest} s${e.src === "ia" ? ` · ${I.claude}` : ""}</span></button>
      <div class="edbtns"><button class="ibtn sm" data-act="ex-up" data-i="${i}" aria-label="Monter"${i ? "" : " disabled"}>${I.up}</button><button class="ibtn sm" data-act="ex-down" data-i="${i}" aria-label="Descendre"${i < x.ex.length - 1 ? "" : " disabled"}>${I.down}</button><button class="ibtn sm" data-act="ex-del" data-i="${i}" aria-label="Retirer">${I.trash}</button></div></div>`).join("") || `<p class="small" style="padding:14px">Aucun exercice pour l'instant.</p>`}</div>
    <div class="grid2" style="margin-top:10px"><button class="btn sm" data-act="pick" data-v="add">${I.search}Catalogue</button><button class="btn sm sec" data-act="ex-new">${I.add}Exercice libre</button></div>
  </section>
  <section class="sec"><button class="btn block sec" data-act="look" data-k="${x.id}">${icOf(x)}Couleur et icône</button><button class="btn block sec" style="margin-top:8px" data-act="sess-dup" data-k="${x.id}">${I.copy}Dupliquer la séance</button><button class="btn block sec" style="margin-top:8px" data-act="share" data-v="one">${I.share}Partager cette séance</button><button class="btn block line" style="color:var(--warn);margin-top:8px" data-act="del" data-v="sess" data-k="${x.id}">${I.trash}Supprimer la séance</button></section>`;
}
function exSheet(x, i){
  const e = x.ex[i], loadOpts = [["kg","Charge (kg)"],["hal","Haltères"],["lest","Lest"],["aucune","Sans charge"]], tOpts = [["hyp","Force"],["explo","Explosif"],["carry","Porté"]];
  openSheet(`<h2>${esc(e.n)}</h2>
  <div style="display:flex;flex-direction:column;gap:12px;margin-top:12px">
    ${field("xe-n", "Nom", e.n, `maxlength="60"`)}
    <div class="field"><label>Type</label>${seg("xe-t", e.t, tOpts)}</div>
    <div class="field"><label>Charge</label>${seg("xe-load", e.load, loadOpts)}</div>
    <div class="grid3">${field("xe-s", "Séries", e.s, `inputmode="numeric"`)}${field("xe-r0", "Reps min", e.r[0], `inputmode="numeric"`)}${field("xe-r1", "Reps max", e.r[1], `inputmode="numeric"`)}</div>
    <div class="grid3">${field("xe-q0", "Réserve min", e.rir[0], `inputmode="numeric"`)}${field("xe-q1", "Réserve max", e.rir[1], `inputmode="numeric"`)}${field("xe-rest", "Repos", e.rest, `inputmode="numeric"`, "s")}</div>
    <div class="grid2">${field("xe-step", "Palier de charge", fin(e.step), `inputmode="decimal"`, "kg")}<div class="field"><label>Unité</label>${seg("xe-u", e.u || "", [["","Reps"],["s","Secondes"]])}</div></div>
    <div class="field"><label for="xe-cue">Consignes</label><textarea id="xe-cue">${esc(e.cue || "")}</textarea></div>
  </div>
  <p class="small">Réserve : les reps que tu gardes en fin de série. Palier : de combien la charge monte quand tu progresses.</p>
  <button class="btn block" style="margin-top:12px" data-act="ex-save" data-i="${i}">Enregistrer</button>
  <button class="btn block sm sec" style="margin-top:8px" data-act="pick" data-v="swap" data-i="${i}">${I.swap}Remplacer</button>`);
  sheetState.xe = {t:e.t, load:e.load, u:e.u || ""};
}
const sheetState = {};
function pickSheet(mode, i){
  openSheet(`<h2>${mode === "swap" ? "Remplacer par" : "Ajouter un exercice"}</h2>
    <input class="input" id="pick-q" placeholder="Chercher : squat, tirage, cou…" autocomplete="off" style="margin-top:12px">
    <div class="chips" style="margin-top:10px">${[["","Tout"], ...((P().myEx || []).length ? [["perso","Mes exercices"]] : []), ...Object.entries(CATALOG.GROUPS)].map(([k, l]) => `<button class="chip" data-act="pick-g" data-v="${k}" aria-pressed="${k === ""}">${l}</button>`).join("")}</div>
    <div id="pick-list" class="list" style="margin-top:12px"></div>`);
  state.pick = {mode, i, q:"", g:""};
  drawPick();
}
function drawPick(){
  const p = state.pick, el = $("#pick-list"); if (!p || !el) return;
  const q = slugify(p.q || ""), mine = (P().myEx || []).filter(e => (!p.g || p.g === "perso") && (!q || slugify(e.n).includes(q))).map(e => ({...e, id:e.k, g:"perso", perso:1}));
  const L = [...mine, ...(p.g === "perso" ? [] : CATALOG.EX.filter(e => (!p.g || e.g === p.g) && (!q || e.id.includes(q) || slugify(CATALOG.GROUPS[e.g]).includes(q))))];
  const has = new Set((cs()?.ex || []).map(e => e.k));
  el.innerHTML = L.map(e => `<button class="li" data-act="pick-ex" data-k="${e.id}"><span class="ic" style="--k:var(--salle)">${I.salle}</span><span><b>${esc(e.n)}</b><span>${e.perso ? "À toi" : esc(CATALOG.GROUPS[e.g])} · ${e.s} × ${e.r[0] === e.r[1] ? e.r[0] : e.r[0] + "-" + e.r[1]}${e.u === "s" ? " s" : e.t === "carry" ? " m" : ""}${has.has(e.id) ? " · déjà dans la séance" : ""}</span></span><span class="chev">${I.add}</span></button>`).join("")
    + (p.q ? `<button class="li" data-act="pick-free"><span class="ic" style="--k:var(--ink3)">${I.pencil}</span><span><b>Créer « ${esc(p.q)} »</b><span>Exercice libre, avec les conseils de ${aiName()} si tu veux</span></span><span class="chev">${I.add}</span></button>` : "")
    || `<p class="small" style="padding:14px">Rien trouvé.</p>`;
  frTypo(el);
}

/* ---------- Tapis (JJB, grappling) : pas de montre au tapis ---------- */
function renderCombat(x){
  const d = getLog(wday(), x.id) || {kind:x.id, date:wday()}, tags = d.tags || [], disc = discOf(x), mode = CATALOG.MODES[x.mode] || CATALOG.MODES.normal;
  const allTags = [...new Set([...(disc.tags || []), ...(x.tags || [])])];
  const journal = allLogs().filter(l => { const s = S(l.kind); return s && s.type === "combat" && s.disc === x.disc && (l.notes || l.rpe || l.tags?.length || l.techs?.length); }).sort((a, b) => a.date < b.date ? 1 : -1).slice(0, 20);
  view().innerHTML = `${backTo("seances", "Séances")}${pastBanner()}
  <header class="top" style="padding-top:2px"><div><div class="eyebrow">${esc(disc.n)} · ${esc(mode.n.toLowerCase())}</div><h1>${esc(x.name)}</h1></div><div class="row" style="flex-wrap:nowrap"><button class="ibtn" data-act="combat-edit" aria-label="Modifier">${I.pencil}</button></div></header>
  <p class="small" style="margin-top:-6px">${esc(mode.d)}</p>
  ${(yd => yd ? `<div class="note yg-note-in"><b>Yagura :</b> ${esc(yd.t.split(" : ").slice(1).join(" : "))}. ${esc(yd.why)} <button class="linkbtn" data-act="yg-off" data-v="${yd.id}">Annuler</button></div>` : "")(ygMat(x.id))}
  ${beforeClass(x)}
  <div class="card" style="margin-top:12px">
    <div class="eyebrow" style="margin-bottom:10px">${esc(fmtDate(wday(), {weekday:"long", day:"numeric", month:"long"}))}</div>
    <div style="display:flex;flex-direction:column;gap:12px">
      <div class="field"><label>Durée</label>${stepper(`data-act="m-step" data-f="minutes"`, d.minutes ?? x.dur ?? 90, "min", -5, 5, "Durée en minutes", "numeric", "sm")}</div>
      <div class="field"><label>Rounds</label>${stepper(`data-act="m-step" data-f="rounds"`, d.rounds ?? (x.mode === "technique" ? 2 : 5), "rounds", -1, 1, "Nombre de rounds", "numeric", "sm")}</div>
    </div>
    <div class="field" style="margin-top:16px"><label>Intensité ressentie</label>
      <div class="scale">${[1,2,3,4,5,6,7,8,9,10].map(v => `<button data-act="rpe" data-v="${v}" aria-pressed="${num(d.rpe) === v}">${v}</button>`).join("")}</div>
      <div class="scale-ends"><span>1 · très facile</span><span>10 · à fond</span></div></div>
    <div class="field" style="margin-top:16px"><label>Thèmes travaillés</label><div class="chips">${allTags.map(t => `<button class="chip" data-act="tag" data-v="${esc(t)}" aria-pressed="${tags.includes(t)}">${esc(t)}</button>`).join("")}<button class="chip" data-act="tag-new">${I.add}Autre</button></div></div>
    ${(() => { /* 2.107 : les situations de ton jeu travaillées pendant ce cours (Mon jeu) */
      if (typeof jeu !== "function") return ""; const sits = jeu().s.filter(z => !z.x && z.id !== JROOT).map(z => z.n).slice(0, 16), on = d.sit || [];
      return sits.length ? `<div class="field" style="margin-top:16px"><label>Dans ton jeu</label><div class="chips">${sits.map(n => `<button class="chip" data-act="msit" data-v="${esc(n)}" aria-pressed="${on.includes(n)}">${esc(n)}</button>`).join("")}</div></div>` : ""; })()}
    <div class="field" style="margin-top:16px"><label for="mnotes">Ce que tu as appris, ce qui a marché, ce qui a coincé</label><textarea id="mnotes" data-mf="notes" placeholder="Ex. : passage en toreando, contrôler les genoux avant de passer.">${esc(d.notes || "")}</textarea></div>
    ${getLog(wday(), x.id) ? `<p class="small">Enregistré automatiquement.</p>` : `<button class="btn block" style="margin-top:12px" data-act="mat-save">Enregistrer la séance</button>`}
  </div>
  <section class="sec"><h2>Journal</h2>
    ${journal.length ? journal.map(j => `<div class="journal" style="--k:${colOf(S(j.kind))}"><div><b>${esc(S(j.kind).name)}</b> <span class="m">· ${esc(fmtDate(j.date))}${j.rpe ? ` · intensité ${esc(j.rpe)}/10` : ""}${j.tags?.length ? " · " + esc(j.tags.join(", ")) : ""}${j.sit?.length ? " · " + esc(j.sit.join(", ")) : ""}</span>${j.techs?.length ? `<p class="small" style="margin-top:2px">${esc(j.techs.map(techOf).filter(Boolean).map(t => t.n).join(", "))}</p>` : ""}${j.notes ? `<p>${esc(j.notes)}</p>` : ""}</div></div>`).join("") : `<p class="small">Tes notes de cours apparaîtront ici. Relis-les avant chaque séance : c'est comme ça que la technique s'ancre.</p>`}
  </section>`;
}
function combatSheet(x){
  openSheet(`<h2>${x ? "Modifier la séance" : "Nouvelle séance de tapis"}</h2>
  <div style="display:flex;flex-direction:column;gap:12px;margin-top:12px">
    <div class="field"><label>Discipline</label><div class="chips">${CATALOG.DISC.map(d => `<button class="chip" data-act="cb-disc" data-v="${d.id}" aria-pressed="${(x?.disc || "jjb") === d.id}">${esc(d.n)}</button>`).join("")}</div></div>
    <div class="field"><label>Type de séance</label><div class="chips">${Object.entries(CATALOG.MODES).map(([k, m]) => `<button class="chip" data-act="cb-mode" data-v="${k}" aria-pressed="${(x?.mode || "normal") === k}">${m.n}</button>`).join("")}</div></div>
    ${field("cb-name", "Nom affiché", x?.name || "", `maxlength="40" placeholder="Ex. : JJB du samedi"`)}
    ${field("cb-dur", "Durée habituelle", x?.dur || 90, `inputmode="numeric"`, "min")}
  </div>
  <button class="btn block" style="margin-top:14px" data-act="cb-save">${x ? "Enregistrer" : "Créer la séance"}</button>
  ${x ? `<button class="btn block sec" style="margin-top:8px" data-act="look" data-k="${x.id}">${icOf(x)}Couleur et icône</button><button class="btn block sec" style="margin-top:8px" data-act="sess-dup" data-k="${x.id}">${I.copy}Dupliquer la séance</button><button class="btn block line" style="margin-top:8px;color:var(--warn)" data-act="del" data-v="sess" data-k="${x.id}">${I.trash}Supprimer la séance</button>` : ""}`);
  sheetState.cb = {id:x?.id || null, disc:x?.disc || "jjb", mode:x?.mode || "normal"};
}

/* ---------- Cardio ---------- */
function cardioPhases(x){
  if (x.proto === "perso" && typeof persoPhases === "function") return persoPhases(x);
  const hm = hrmax(), z = (a, b) => `${Math.round(hm * a)}-${Math.round(hm * b)} bpm`, mach = (x.machine || "Vélo").toLowerCase(), p = [];
  if (x.proto === "4x4") { p.push({l:"Échauffement", s:600, i:`${mach}, facile. Monte doucement le rythme sur les deux dernières minutes.`, k:"var(--cardio)"});
    for (let b = 1; b <= 4; b++) { p.push({l:`Bloc fort ${b} sur 4`, s:240, i:`${z(.85,.95)}. Tu peux dire 2-3 mots, pas une phrase. Même allure qu'au bloc 1.`, k:"var(--red)"}); if (b < 4) p.push({l:"Récupération active", s:180, i:"Continue à bouger, facile. Ne t'arrête pas.", k:"var(--green)"}); }
    p.push({l:"Retour au calme", s:300, i:"Très facile.", k:"var(--cardio)"}); }
  else if (x.proto === "z2") { const main = Math.max(10, (num(x.dur) || 40) - 10); p.push({l:"Échauffement", s:300, i:`${mach}, très facile.`, k:"var(--cardio)"}, {l:"Zone 2", s:main * 60, i:`${z(.6,.7)}. Tu dois pouvoir parler en phrases complètes. Si tu ne peux plus, ralentis.`, k:"var(--green)"}, {l:"Retour au calme", s:300, i:"Très facile.", k:"var(--cardio)"}); }
  else if (x.proto === "rounds") { const n = num(x.rounds) || 6, w = num(x.work) || 300, r = num(x.rest) || 60; p.push({l:"Échauffement", s:300, i:`${mach}, progressif.`, k:"var(--cardio)"}); for (let b = 1; b <= n; b++) { p.push({l:`Round ${b} sur ${n}`, s:w, i:"Rythme de round au tapis : intense mais tenable jusqu'au bout.", k:"var(--red)"}); if (b < n) p.push({l:"Repos", s:r, i:"Respire par le ventre, reste debout.", k:"var(--green)"}); } p.push({l:"Retour au calme", s:180, i:"Très facile.", k:"var(--cardio)"}); }
  else if (x.proto === "frac") { const n = num(x.reps) || 10, w = num(x.work) || 30, r = num(x.rest) || 30; p.push({l:"Échauffement", s:600, i:`${mach}, avec 2-3 accélérations de 10 s.`, k:"var(--cardio)"}); for (let b = 1; b <= n; b++) { p.push({l:`Effort ${b} sur ${n}`, s:w, i:"À fond, ou presque.", k:"var(--red)"}); if (b < n) p.push({l:"Récupération", s:r, i:"Très facile.", k:"var(--green)"}); } p.push({l:"Retour au calme", s:300, i:"Très facile.", k:"var(--cardio)"}); }
  return p;
}
const phasesDur = p => Math.round(p.reduce((a, x) => a + x.s, 0) / 60);
function renderCardio(x){
  const P_ = CATALOG.CARDIO[x.proto] || CATALOG.CARDIO.libre, d = getLog(wday(), x.id) || {kind:x.id, date:wday()}, ph = cardioPhases(x);
  const perso = x.proto === "perso", km = perso ? persoKm(x) : 0;
  const params = perso ? [] : x.proto === "rounds" ? [["rounds","Rounds",x.rounds || 6,"",1],["work","Durée d'un round",x.work || 300,"s",15],["rest","Repos",x.rest || 60,"s",15]] : x.proto === "frac" ? [["reps","Efforts",x.reps || 10,"",1],["work","Effort",x.work || 30,"s",5],["rest","Récupération",x.rest || 30,"s",5]] : x.proto === "z2" || x.proto === "libre" ? [["dur","Durée totale",x.dur || 40,"min",5]] : [];
  view().innerHTML = `${backTo("seances", "Séances")}${pastBanner()}
  <header class="top" style="padding-top:2px"><div><div class="eyebrow">${esc(P_.n)}${x.machine ? " · " + esc(x.machine) : ""}</div><h1>${esc(x.name)}</h1></div></header>
  <p class="small" style="margin-top:-6px">${esc(P_.d)}</p>
  ${(yd => yd ? `<div class="note yg-note-in"><b>Yagura :</b> ${esc(yd.t.split(" : ").slice(1).join(" : "))}. ${esc(yd.why)} <button class="linkbtn" data-act="yg-off" data-v="${yd.id}">Annuler</button></div>` : "")(ygCardio(x.id))}
  ${ph.length ? `<div class="card" style="margin-top:12px"><div class="kv">${ph.filter((p, i, a) => a.findIndex(q => q.l.replace(/\d+ sur \d+/, "") === p.l.replace(/\d+ sur \d+/, "")) === i).map(p => { const n = ph.filter(q => q.l.replace(/\d+ sur \d+/, "") === p.l.replace(/\d+ sur \d+/, "")).length; return `<div><span>${esc(p.l.replace(/ \d+ sur \d+/, ""))}${n > 1 ? " × " + n : ""}</span><b>${mmss(p.s)}</b></div>`; }).join("")}<div><span>Total</span><b>${phasesDur(ph) ? (km ? "≈ " : "") + phasesDur(ph) + " min" : ""}${km ? (phasesDur(ph) ? " + " : "") + String(km).replace(".", ",") + " km" : ""}</b></div></div>${km ? `<p class="small" style="margin:8px 0 0">Les efforts en distance n'ont pas de minuteur : la séance guidée chronomètre, et tu touches « Suivant » une fois la distance faite.</p>` : ""}
    <button class="btn block" style="margin-top:12px" data-act="run" data-k="${x.id}">${I.play}Lancer la séance guidée</button></div>` : `<div class="card" style="margin-top:12px"><p style="margin:0">Fais ta séance, puis note-la ici.</p></div>`}
  ${perso ? `<section class="sec"><h2>Tes blocs</h2>${persoBlocks(x)}</section>` : ""}
  <section class="sec"><h2>${pastDay() ? esc(dayLabel().charAt(0).toUpperCase() + dayLabel().slice(1)) : "Aujourd'hui"}</h2><div class="card">
    ${cardioLogCard(x, d)}</div></section>
  <div class="sec">${watchBlock(wday() + "_" + x.id, d.watch)}</div>
  <details class="cmore sec" data-k="cdr"${state.cmore?.cdr ?? !allLogs().some(l => l.kind === x.id && l.done) ? " open" : ""}><summary><b>Régler la séance</b><small>Méthode, matériel, nom, couleur</small></summary><div class="card" style="display:flex;flex-direction:column;gap:12px">
    <div class="field"><label>Méthode</label><div class="chips">${Object.entries(CATALOG.CARDIO).map(([k, c]) => `<button class="chip" data-act="cd-proto" data-v="${k}" aria-pressed="${x.proto === k}">${c.n}</button>`).join("")}</div></div>
    <div class="field"><label>Matériel</label><div class="chips">${CATALOG.MACHINES.filter(m => m !== "Autre").map(m => `<button class="chip" data-act="cd-mach" data-v="${m}" aria-pressed="${x.machine === m}">${m}</button>`).join("")}${x.machine && !CATALOG.MACHINES.includes(x.machine) ? `<button class="chip" data-act="cd-mach" data-v="Autre" aria-pressed="true">${esc(x.machine)}</button>` : ""}<button class="chip" data-act="cd-mach" data-v="Autre">${I.add}Autre</button></div></div>
    ${params.map(([f, l, v, u, st]) => `<div class="field"><label>${l}</label>${stepper(`data-act="cd-step" data-f="${f}"`, v, u, -st, st, l, "numeric", "sm")}</div>`).join("")}
  </div>
  <div style="margin-top:12px">${field("cd-name", "Nom de la séance", x.name, `data-sf="name" maxlength="40"`)}<button class="btn block sec" style="margin-top:12px" data-act="look" data-k="${x.id}">${icOf(x)}Couleur et icône</button><button class="btn block sec" style="margin-top:8px" data-act="sess-dup" data-k="${x.id}">${I.copy}Dupliquer la séance</button><button class="btn block line" style="color:var(--warn);margin-top:8px" data-act="del" data-v="sess" data-k="${x.id}">${I.trash}Supprimer la séance</button></div></details>`;
}

/* ---------- Mobilité ---------- */
function stCard(x){ return `<div class="st"><h3 class="h3">${esc(x.n)}</h3><div class="dur">${esc(x.d)}</div><ol>${x.how.map(h => `<li>${esc(h)}</li>`).join("")}</ol>${x.feel ? `<div class="feel">${I.ok}<span><b>Tu dois sentir</b> ${esc(x.feel)}</span></div>` : ""}${x.err ? `<div class="err">${I.warn}<span><b>Erreur fréquente :</b> ${esc(x.err)}</span></div>` : ""}</div>`; }
function mobPhases(x){ return (x.items || []).map(stretchOf).filter(Boolean).flatMap(it => it.ph.map(([l, s]) => ({l, s, i:it.how.join(" ") + (it.feel ? " Tu dois sentir " + it.feel : ""), k:"var(--souple)"}))); }
function renderMob(x){
  const items = (x.items || []).map(stretchOf).filter(Boolean), ph = mobPhases(x), d = getLog(wday(), x.id);
  view().innerHTML = `${backTo("seances", "Séances")}${pastBanner()}
  <header class="top" style="padding-top:2px"><div><div class="eyebrow">${items.length} étirement${items.length > 1 ? "s" : ""} · ${phasesDur(ph)} min</div><h1>${esc(x.name)}</h1></div><button class="ibtn" data-act="mob-edit" aria-label="Modifier">${I.pencil}</button></header>
  <div class="note"><b>La règle :</b> une tension qui tire, autour de 6 sur 10, jamais une douleur vive. Respire lentement par le ventre ; à chaque expiration, laisse-toi descendre un peu.</div>
  ${ph.length ? `<button class="btn block" style="margin-top:12px" data-act="run" data-k="${x.id}">${I.play}Routine guidée</button>` : ""}
  ${d?.done ? `<p class="small" style="text-align:center">Faite ${pastDay() ? "ce jour-là" : "aujourd'hui"}.</p>` : ""}
  <div class="sec">${items.map(stCard).join("") || `<p class="small">Aucun étirement. Touche le crayon pour en ajouter.</p>`}</div>
  <div class="note"><b>Pour aller plus vite :</b> dans la position, sans bouger, pousse 5 s avec le muscle étiré contre le sol. Relâche en soufflant et descends un peu plus. 2 à 3 fois par étirement.</div>`;
}
function mobSheet(x){
  const has = new Set(x.items || []);
  const mine = P().mySt || [];
  openSheet(`<h2>Étirements</h2><p class="small">Touche pour ajouter ou retirer. Les tiens viennent en premier.</p>
    ${field("mob-name", "Nom de la routine", x.name, `maxlength="40"`)}
    <button class="btn sm sec block" style="margin-top:12px" data-act="st-new">${I.add}Créer mon étirement</button>
    <div class="list" style="margin-top:12px">${[...mine, ...CATALOG.ST].map(s => `<button class="li" data-act="mob-tog" data-k="${s.id}"><span class="ic" style="--k:${has.has(s.id) ? "var(--souple)" : "var(--s3)"}">${has.has(s.id) ? I.check : I.add}</span><span><b>${esc(s.n)}</b><span>${s.perso ? "À toi · " : ""}${esc(s.d)}</span></span><span></span></button>`).join("")}</div>
    <button class="btn block" style="margin-top:12px" data-act="mob-save">Enregistrer</button>
    <button class="btn block sec" style="margin-top:8px" data-act="look" data-k="${x.id}">${icOf(x)}Couleur et icône</button><button class="btn block sec" style="margin-top:8px" data-act="sess-dup" data-k="${x.id}">${I.copy}Dupliquer la routine</button>
    <button class="btn block line" style="margin-top:8px;color:var(--warn)" data-act="del" data-v="sess" data-k="${x.id}">${I.trash}Supprimer la routine</button>`);
  sheetState.mob = {id:x.id, items:[...(x.items || [])]};
}

/* ============================== NUTRITION ============================== */
function renderNutrition(){
  const p = P(), dow = new Date().getDay(), m = macros(dow), k = kcalParts(dow), st = weightStats(), manual = num(p.kcalManual);
  setAccent("var(--cardio)");
  view().innerHTML = `<header class="top"><div><div class="eyebrow">${GOALS[p.goal]}${p.goal === "masse" || p.goal === "seche" ? " · " + f1(num(p.rate) || .5).replace(",0", "") + " kg par semaine" : ""}</div><h1>Forme</h1></div></header>
  <section class="sec"><h2>Calories du jour</h2><div class="today">
    <div class="kpis" style="margin-top:0"><div class="kpi"><span>À manger</span><b>${n0(m.k)}<small> kcal</small></b></div><div class="kpi"><span>Protéines</span><b>${m.pr}<small> g</small></b></div></div>
    <div class="kpis"><div class="kpi"><span>Glucides</span><b>${m.carb}<small> g</small></b></div><div class="kpi"><span>Lipides</span><b>${m.fat}<small> g</small></b></div></div>
    </div></section>
  <details class="sec k-calc"${state.kCalc ? " open" : ""}><summary><span>Réglages et calcul</span>${I.chev}</summary><div class="card">
    ${manual ? `<p style="margin:0">Tu as fixé ${n0(manual)} kcal à la main. Tako ajoute ou retire un peu selon les séances du jour.</p>` : `<div class="kv">${[["Ton corps au repos", n0(bmr()) + " kcal"], ["Ta journée (" + ACTN[p.activity].toLowerCase() + ")", "+" + n0(k.base - bmr()) + " kcal"], ["Tes séances (" + (k.day ? n0(k.day) + " kcal aujourd'hui, lissées" : "repos, part de la semaine") + ")", "+" + n0(k.sport) + " kcal"], ["Ton objectif", (k.goal >= 0 ? "+" : "−") + n0(Math.abs(k.goal)) + " kcal"], ...(k.adj ? [["Ajusté selon ta balance", (k.adj > 0 ? "+" : "−") + n0(Math.abs(k.adj)) + " kcal"]] : []), ["Total", n0(m.k) + " kcal"]].map(([a, b]) => `<div><span>${a}</span><b>${b}</b></div>`).join("")}</div>
    <p class="small">Corps au repos : formule de Mifflin-St Jeor (poids, taille, âge, sexe). Séances : leur durée et leur intensité. Les jours chargés comptent pour moitié, l'autre moitié est répartie sur la semaine pour lisser.</p>`}
    <p class="small" style="margin-top:8px"><button class="linkbtn" data-act="go" data-tab="profil" data-sub="moi">Âge, taille et sexe</button></p>
  </div>
  <div class="card" style="display:flex;flex-direction:column;gap:14px;margin-top:10px">
    <div class="field"><label>Objectif</label>${seg("pf-goal", p.goal, Object.entries(GOALS).map(([k, v]) => [k, v.replace("Prise de masse", "Masse").replace("Performance", "Perf")]))}</div>
    ${p.goal === "masse" || p.goal === "seche" ? `<div class="field"><label>Rythme par semaine</label>${seg("pf-rate", num(p.rate) || .5, [[.25,"0,25 kg"],[.5,"0,5 kg"],[.75,"0,75 kg"]])}<p class="small">${p.goal === "masse" ? "0,25 à 0,5 kg par semaine limite la prise de gras." : "Au-delà de 0,75 kg par semaine, tu risques de perdre du muscle et de la force au tapis."}</p></div>` : ""}
    <div class="field"><label>En dehors du sport</label>${seg("pf-activity", p.activity, Object.entries(ACTN).map(([k, v]) => [k, v.split(",")[0].replace(" la plupart du temps", "")]))}</div>
    <div class="grid2">${field("pf-goalW", "Poids visé", num(p.goalW) ? fin(num(p.goalW)) : "", `data-pf="goalW" data-decimal="1" inputmode="decimal" placeholder="–"`, "kg")}${field("pf-kcalManual", "Calories fixes", manual ? fin(manual) : "", `data-pf="kcalManual" inputmode="numeric" placeholder="auto"`, "kcal")}</div>
    <p class="small" style="margin-top:-6px">Laisse les calories fixes vides pour le calcul automatique.${k.adj ? ` <button class="linkbtn" data-act="kcal-reset">Remettre l'ajustement à zéro</button>` : ""}</p>
  </div></details>
  <section class="sec"><h2>Poids</h2><div class="card wcard">
    ${corpsWeightHead(st)}
    <div class="wlab">Ce matin</div><div class="wtop" style="margin-top:0"><label class="wval"><input id="wIn" inputmode="decimal" value="${esc(f1(num(p.weights?.[today()]) ?? st.last ?? num(p.startW) ?? 70))}" style="--len:${esc(f1(num(p.weights?.[today()]) ?? st.last ?? num(p.startW) ?? 70)).length};font-size:30px" aria-label="Poids ce matin en kg"><span class="u">kg</span></label>${p.goalW ? `<p class="wtr"><b>${f1(num(p.goalW))} kg</b><span>objectif</span></p>` : ""}</div>
    <div class="wrow"><button data-act="w-step" data-d="-0.1" aria-label="Moins 100 g">${I.minus}</button><button data-act="w-step" data-d="0.1" aria-label="Plus 100 g">${I.add}</button><button class="btn wsave${p.weights?.[today()] != null ? " sec" : ""}" data-act="w-save" aria-label="${p.weights?.[today()] != null ? "Mettre à jour la pesée" : "Noter la pesée du jour"}">${p.weights?.[today()] != null ? I.check + "Notée" : "Noter"}</button></div>
    ${weightChart(chartW())}
    <p class="small" style="${st.tone ? "color:var(--warn-ink)" : ""}">${esc(st.msg)}</p>
    ${st.adj && DB.meta.adjWeek !== mondayOf(today()) && !manual ? `<button class="btn sm block" style="margin-top:10px" data-act="kcal-adj" data-v="${st.adj}">${st.adj > 0 ? "Ajouter" : "Enlever"} ${Math.abs(st.adj)} kcal par jour</button>` : ""}
  </div></section>`;
}
/* En tête du poids : la moyenne de la semaine en grand, l'écart avec la semaine passée */
function corpsWeightHead(st){
  /* 2.108 : sans moyenne sur 7 jours, la dernière pesée est déjà dans le champ juste en dessous : rien à répéter */
  const v = st.a1; if (v == null) return "";
  return `<div class="cw"><div><span class="small">${st.a1 != null ? "Moyenne sur 7 jours" : "Dernière pesée"}</span><b class="cw-v">${f1(v)}<small> kg</small></b></div>${st.d != null ? `<div class="cw-d ${Math.abs(st.d) < .05 ? "" : st.d > 0 ? "up" : "dn"}"><b>${st.d >= 0 ? "+" : "−"}${f1(Math.abs(st.d))} kg</b><span>vs semaine passée</span></div>` : ""}</div>`;
}
/* La forme sur 4 semaines : le bilan du matin et le sommeil */
function formeCard(){
  const days = Array.from({length:28}, (_, i) => addDays(today(), i - 27));
  const R = days.map(d => [d, readiness(checkin(d))]).filter(x => x[1] != null), Sl = days.map(d => [d, sleepOf(checkin(d))]).filter(x => x[1] != null);
  const avg = (a, n = 7) => { const L = a.filter(x => x[0] > addDays(today(), -n)).map(x => x[1]); return L.length ? L.reduce((x, y) => x + y, 0) / L.length : null; };
  const fr = avg(R), sl = avg(Sl), pains = typeof activePains === "function" ? activePains().length : 0;
  return `<section class="sec"><div class="h2row"><h2>Forme</h2><button class="tbtn" data-act="go" data-tab="profil" data-sub="corps">Douleurs</button></div><div class="card">
    <div class="tiles" style="margin-top:0"><div class="tile"><span>Forme · 7 j</span><b>${fr != null ? f1(fr) : "–"}<small> / 5</small></b></div><div class="tile"><span>Sommeil · 7 j</span><b>${sl != null ? esc(hh(sl)) : "–"}</b></div><div class="tile"><span>Douleurs</span><b style="${pains ? "color:var(--warn)" : ""}">${pains}</b></div></div>
    ${R.length >= 2 ? lineSeries(R, chartW(), "var(--verm)") : `<p class="small" style="margin-top:12px">La courbe de ta forme apparaît après deux bilans du matin.</p>`}
    <p class="small">Ta forme vient du bilan du matin (sommeil et forme ressentie). Yagura s'en sert pour régler tes séances.</p></div></section>`;
}

/* ============================== PROGRÈS ============================== */
function weekReview(){
  const mon = mondayOf(today()), inWk = d => d.date >= mon && d.date <= today(), L = allLogs().filter(inWk);
  const plan = t => ORDER.reduce((a, d) => a + daySess(d).filter(s => s.type === t).length, 0);
  const did = t => L.filter(d => { const s = S(d.kind); return s && s.type === t && (t !== "salle" || Object.values(d.sets || {}).some(a => (a || []).some(x => x && x.done))); });
  const gym = did("salle"), mat = did("combat"), car = did("cardio");
  let up = 0, same = 0, down = 0;
  gym.forEach(d => exsToday(S(d.kind), d).forEach(ex => { const b = bestOf(d, ex); if (!b) return; const prev = allLogs().filter(p => p.date < d.date && p.sets?.[ex.k]).sort((a, c) => a.date < c.date ? 1 : -1).find(p => bestOf(p, ex)); if (!prev) return; const pb = bestOf(prev, ex); if (b > pb * 1.01) up++; else if (b < pb * .97) down++; else same++; }));
  const rpe = mat.map(d => num(d.rpe)).filter(Boolean), tired = gym.filter(d => d.forme === "fatigue").length, ws = weightStats(), tips = [];
  if (ws.d != null) tips.push(ws.msg);
  if (gym.length < plan("salle") && new Date().getDay() === 0) tips.push(`${plan("salle") - gym.length} séance(s) de salle manquée(s) : reprends normalement, sans rattraper.`);
  if (tired >= 2) tips.push("Deux séances en mode fatigué : passe une séance de tapis en flow la semaine prochaine et vise 8 h de sommeil.");
  if (down > up && down >= 2) tips.push("Plus d'exercices en baisse qu'en hausse : la récupération ne suit pas. Mange plus et allège le tapis.");
  if (rpe.length && rpe.reduce((a, b) => a + b, 0) / rpe.length > 8) tips.push("Tapis très intense en moyenne (plus de 8 sur 10) : garde une ou deux séances en flow.");
  if (!tips.length) tips.push("Rien à changer pour l'instant : continue comme ça.");
  return {mon, gym:gym.length, gymPlan:plan("salle"), mat:mat.length, matPlan:plan("combat"), car:car.length, carPlan:plan("cardio"), up, same, down, rpe:rpe.length ? rpe.reduce((a, b) => a + b, 0) / rpe.length : null, tips};
}
function allExercises(){ const m = new Map(); sessions("salle").forEach(s => s.ex.forEach(e => { if (!m.has(e.k)) m.set(e.k, {...e, sn:s.name}); })); return [...m.values()]; }
function renderProgres(){
  setAccent("var(--tapis)");
  const r = weekReview(), exs = allExercises(), W = chartW(), st = weightStats(), p = P();
  if (!exs.find(e => e.k === state.progEx)) state.progEx = exs[0]?.k || null;
  const ex = exs.find(e => e.k === state.progEx);
  const hist = ex ? allLogs().filter(d => d.sets?.[ex.k]).sort((a, b) => a.date < b.date ? -1 : 1).map(d => { let best = null; doneSets(d, ex).forEach(x => { const e = scoreOf(ex, x); if (e && (!best || e > best.e)) best = {e, x}; }); return best ? {date:d.date, ...best} : null; }).filter(Boolean) : [];
  const rec = hist.reduce((m, h) => h.e > (m?.e || 0) ? h : m, null), nl = ex && noLoad(ex);
  view().innerHTML = backTo("seances", "Séances") + `
  <header class="top" style="padding-top:2px"><div><h1>Progrès</h1></div></header>
  <div class="card"><div class="row" style="justify-content:space-between"><h3 class="h3">Ta semaine</h3><span class="small" style="margin:0">depuis ${esc(fmtDate(r.mon, {weekday:"long", day:"numeric"}))}</span></div>
    <div class="tiles"><div class="tile"><span>Salle</span><b>${r.gym}<small> / ${r.gymPlan}</small></b></div><div class="tile"><span>Tapis</span><b>${r.mat}<small> / ${r.matPlan}</small></b></div><div class="tile"><span>Cardio</span><b>${r.car}<small> / ${r.carPlan}</small></b></div></div>
    ${r.up + r.same + r.down ? `<div class="tiles"><div class="tile"><span>En hausse</span><b style="color:var(--green-t)">${r.up}</b></div><div class="tile"><span>Stables</span><b>${r.same}</b></div><div class="tile"><span>En baisse</span><b style="color:var(--warn)">${r.down}</b></div></div>
    <p class="small">Exercices comparés à leur séance précédente, d'après ton max estimé.${r.rpe != null ? ` Intensité moyenne au tapis : ${f1(r.rpe)} sur 10.` : ""}</p>` : hintOnce("compare") ? `<p class="small">Tes exercices de salle seront comparés à leur séance précédente dès que tu en auras noté deux.</p>` : ""}
    <button class="btn block sm sec" style="margin-top:12px" data-act="month">${I.week}Bilan du mois</button></div>
  ${loadCard()}
  ${streakCard()}
  ${calCard()}
  ${matCard()}
  ${ex ? `<section class="sec"><h2>Records</h2><div class="card">
    <select class="input" id="progSel" aria-label="Exercice">${sessions("salle").map(s => `<optgroup label="${esc(s.name)}">${s.ex.map(e => `<option value="${e.k}"${e.k === ex.k ? " selected" : ""}>${esc(e.n)}</option>`).join("")}</optgroup>`).join("")}</select>
    ${!hist.length ? `<p class="small pg-e">Note une séance avec cet exercice : ton record et sa courbe apparaîtront ici.</p></div></section>` : ""}${!hist.length ? "" : `<div class="tiles"><div class="tile"><span>${nl ? "Meilleure série" : ex.t === "carry" ? "Charge max" : "Max estimé"}</span><b>${rec ? (nl ? rec.e : fk(Math.round(rec.e * 2) / 2)) : "–"}<small> ${nl ? repsLabel(ex) : "kg"}</small></b></div><div class="tile"><span>Le</span><b style="font-size:20px">${rec ? esc(fmtDate(rec.date, {day:"numeric", month:"short"})) : "–"}</b></div><div class="tile"><span>Séances</span><b>${hist.length}</b></div></div>
    ${hist.length >= 2 ? lineSeries(hist.map(h => [h.date, h.e]), W, "var(--c)") : `<p class="small" style="margin-top:12px">La courbe apparaît après deux séances notées sur cet exercice.</p>`}
    ${hist.length ? `<div class="kv" style="margin-top:12px">${hist.slice(-6).reverse().map(h => `<div><span>${esc(fmtDate(h.date))}</span><b>${nl ? "" : fk(num(h.x.kg)) + " kg × "}${esc(h.x.r)}${h.x.rir != null ? " · réserve " + h.x.rir : ""}</b></div>`).join("")}</div>` : ""}
    ${nl || !hintOnce("max") ? "" : `<p class="small">Le max estimé, c'est ce que tu soulèverais une fois, calculé à partir de ta meilleure série (charge, reps et réserve). Il sert à suivre la tendance, pas à tester.</p>`}</div></section>`}` : ""}`;
}

/* ============================== PROFIL ============================== */
/* 2.139 : chaque ligne dit ce qui est réglé maintenant (et non ce qu'on trouvera derrière) : la plupart du temps, inutile d'ouvrir.
   Les pages : toi, ton entraînement, l'app. Les icônes n'ont plus de couleur : elle ne disait rien. */
const MENU = [
  ["moi","Toi",I.user,() => { const p = P(); return [num(p.age) ? p.age + " ans" : "", num(p.height) ? p.height + " cm" : "", f1(curW()) + " kg", "ceinture " + (BELTS[p.belt] || BELTS.blanche)[0].toLowerCase()].filter(Boolean).join(" · "); }],
  ["entrainement","Niveau, horaires, bloc",I.salle,() => `${({debutant:"Débutant", inter:"Intermédiaire", avance:"Avancé"})[P().level] || "Niveau à choisir"} · cours à ${hmTxt(clsStart())} · semaine ${Math.max(1, blockWeek())} sur 12`],
  ["comp","Compétition",I.flame,() => { const c = compPlan(); return c ? `${fmtDate(P().comp, {day:"numeric", month:"long"})} · dans ${c.days} jour${c.days > 1 ? "s" : ""}` : "Aucune date prévue"; }],
  ["corps","Douleurs",I.heart,() => { const L = activePains(); return L.length ? L.map(p => `${ZONES[p.zone].n}${p.side && p.side !== "deux" ? " " + SIDES[p.side] : ""} ${painLevel(p)}/10`).join(" · ") : "Aucune en cours"; }],
  ["app","Ouverture et sons",I.phone,() => `S'ouvre sur ${P().launch === "seance" ? "ta séance" : "Aujourd'hui"} · sons ${P().sound === false ? "coupés" : "activés"}`],
  ["fond","Fond d'écran",I.image,() => { const b = bgPrefs(); return b.id === "image" ? "Ton image" : BGS[b.id]?.n || "Ensō"; }],
  ["rappels","Rappels",I.bell,() => NATIVE ? "Bilan du matin, collation, cours, repas" : "Avec l'app Raccourcis de l'iPhone"],
  ["donnees","Sauvegardes",I.save,() => { const M = DB.meta, t = Math.max(M.lastBackup || 0, M.lastFull || 0); return t ? "Dernière : " + fmtDate(ds(new Date(t)), {day:"numeric", month:"long"}) : "Jamais faite"; }],
  ["guide","Aide",I.rules,() => "Le guide pas à pas"],
  ["regles","Comment ça marche",I.rules,() => "Réserve, progression, bloc, douleurs"],
  ["fiches-claude","Claude pour les fiches",I.fiche,() => "Analyse tes cours et écrit les fiches"],
  ["montre","Apple Watch",I.watch,() => "Le raccourci qui envoie tes données"],
  ["pc","Sauvegardes GitHub",I.upload,() => "Tes données sur tous tes appareils"],
  ["installer","",I.phone,() => "Tako " + VERSION]
];
const pfRow = (ic, t, d, act, on) => `<button class="li" ${act}${on ? ' aria-current="true"' : ""}><span class="ic">${ic}</span><span><b>${t}</b><span>${esc(d)}</span></span><span class="chev">${I.chev}</span></button>`;
const PM = (...ks) => ks.map(k => MENU.find(m => m[0] === k)).filter(Boolean).map(([k, t, ic, d]) => pfRow(ic, t || (standalone() ? "À propos et mises à jour" : "Installer l'app"), d(), `data-act="go" data-tab="profil" data-sub="${k}"`, state.sub === k)).join("");
function pfMenu(){
  const n = t => ORDER.reduce((a, d) => a + daySess(d).filter(s => s.type === t).length, 0), w = [["salle","salle"],["combat","tapis"],["cardio","cardio"]].map(([k, l]) => n(k) ? `${n(k)} ${l}` : "").filter(Boolean).join(" · ");
  return `<div class="list pf-l">${PM("moi")}</div>
    <h2 class="pgrp">Ton entraînement</h2>
    <div class="list pf-l">${pfRow(I.week, "Ma semaine", w || "Aucune séance prévue", `data-act="go" data-tab="seances" data-sub="semaine"`)}${PM("entrainement")}${pfRow(I.nutrition, "Objectif et calories", `${GOALS[P().goal]} · ${n0(kcalFor(new Date().getDay()))} kcal aujourd'hui`, `data-act="tab" data-tab="nutrition"`)}${PM("comp", "corps")}</div>
    <h2 class="pgrp">L'app</h2>
    <div class="list pf-l">${PM("donnees", "app", "fond", "rappels", "guide", "installer")}</div>
    ${typeof nProfileCard === "function" ? nProfileCard() : ""}
    <details class="cmore pgrp-adv" data-k="pfadv"${state.cmore?.pfadv ? " open" : ""}><summary><b>Avancé</b><small>Claude, Apple Watch, GitHub</small></summary>
      <div class="list pf-l">${PM("fiches-claude", "montre", "pc")}</div>
      <button class="btn block line" style="margin-top:10px" data-act="onb-restart">Refaire la configuration</button>
    </details>`;
}
function renderGuide(){
  const B = backTo("profil", "Profil");
  const sec = (t, h) => `<section class="sec"><h2>${t}</h2><div class="card">${h}</div></section>`;
  view().innerHTML = B + H("Guide pour les amis", "Tout ce qu'il faut pour installer Tako, prendre les cours de la Bibliothèque, réviser et sauvegarder tes données. Tu peux lire ce guide directement dans l'app.") + `
    ${sec("1. Installer l'app", `<ol class="steps"><li>Ouvre <b>https://nabbou91.github.io/Kuzushi/</b> dans <b>Safari</b>.</li><li>Touche <b>Partager</b> (le carré avec une flèche).</li><li>Touche <b>Sur l'écran d'accueil</b>.</li><li>Vérifie que <b>Ouvrir comme app web</b> est activé, puis touche <b>Ajouter</b>.</li><li>Ouvre l'icône <b>Tako</b> sur l'écran d'accueil.</li></ol><p class="small">Utilise toujours l'icône installée. Le Safari normal et l'icône ont chacun leurs propres données.</p>`)}
    ${sec("2. Premier lancement", `<p> Touche <b>Commencer</b>, puis remplis ton profil : âge, taille, poids, objectif et date de compétition si tu en as une. Pour changer quelque chose plus tard : bouton <b>Profil</b> en haut à droite. Si on t'a envoyé une sauvegarde, touche <b>J'ai déjà une sauvegarde</b>.</p>`)}
    ${sec("3. Les onglets en bas", `<ul class="racc"><li><b>Le jour</b> : la séance du jour, la pesée, le bilan du matin et ce qui est prévu.</li><li><b>Séances</b> : tes séances de salle, de tapis, de cardio et les routines.</li><li><b>Mon jeu</b> : ton propre jeu, dessiné, et le plan de chaque cours.</li><li><b>Dojo</b> : les cours vidéo, leurs fiches, la révision et la Bibliothèque.</li><li><b>Forme</b> : tes calories du jour, leur calcul et ton poids.</li></ul>`)}
    ${sec("3 bis. Faire ta séance de salle", `<p>Sur <b>Le jour</b>, touche <b>Commencer</b> et pose le téléphone à côté de toi : un exercice à la fois, la charge et les reps en grand. La charge est déjà proposée, change-la avec − et + (ou touche le chiffre pour l'écrire).</p><p>Une fois ta série finie, touche combien de reps il te <b>restait</b> : c'est noté, le repos démarre, et la série suivante arrive toute seule. C'est ce chiffre qui règle les charges de la prochaine fois. <b>Corriger</b> annule la série notée. Machine prise ? Glisse l'écran de côté pour passer à l'exercice voisin. Remplacer, sauter, raccourcir : bouton <b>Plus</b>.</p>`)}
    ${sec("4. Dojo : les cours et les fiches", `<p>Dans <b>Dojo</b>, tu trouves <b>Mes cours</b>, la <b>Révision du jour</b> (« Devine la suite », « Que fais-tu ? », « Remets dans l'ordre »), <b>Rechercher</b> et la <b>Bibliothèque</b>.</p><p>Touche un cours, puis une fiche : tu peux lire les étapes numérotées, les erreurs à éviter, les réactions et les enchaînements, régler l'extrait vidéo en boucle, changer le statut de la fiche (<b>à apprendre</b>, <b>en cours</b>, <b>à retravailler</b>, <b>maîtrisé</b>), écrire une note et prendre une image de la vidéo.</p>`)}
    ${sec("5. Bibliothèque : accès aux cours", `<p><b>Il n'y a rien à rejoindre et aucun compte à créer.</b> La Bibliothèque est commune et déjà présente dans l'app. Ouvre <b>Dojo</b> › <b>Bibliothèque</b> : la liste s'affiche. Touche <b>Prendre</b> sur un cours pour ajouter ses fiches et ses images à <b>Mes cours</b>. Tu peux aussi chercher un cours, mettre à jour un cours déjà pris avec <b>Mettre à jour</b>, et garder tes notes et tes révisions sur ton téléphone.</p><p>Un cours peut garder un lien vers sa vidéo en ligne (Bilibili, YouTube) : un bouton <b>Ouvrir la vidéo</b> apparaît sur sa page. Le fichier vidéo lui-même n'est pas partagé ; pour les extraits dans l'app, ajoute le fichier vidéo sur ton téléphone.</p><p class="small"><b>Si la Bibliothèque ne montre rien :</b> « La bibliothèque est vide pour l'instant » signifie que personne n'a encore publié de cours. « Tu as quitté la bibliothèque sur ce téléphone » : touche <b>Revenir dans la bibliothèque</b>. Erreur de code ou vieux lien : touche <b>Quitter la bibliothèque</b>, puis <b>Revenir dans la bibliothèque</b>. Pas de réseau : vérifie ta connexion puis <b>Réessayer</b>. N'utilise pas les anciens liens d'invitation.</p>`)}
    ${sec("6. Ajouter des cours ou des fiches", `<p>Dans <b>Dojo</b>, touche <b>Ajouter</b> à côté de <b>Mes cours</b>.</p><ul class="racc"><li><b>Faire les fiches d'un lien YouTube</b> : colle le lien, copie le texte que Tako prépare, colle-le dans l'app <b>Gemini</b> (gratuite, de Google), puis recolle sa réponse dans Tako. Tako vérifie chaque ligne avant de publier. Si Gemini répond en plusieurs morceaux, dis-lui « suite » et colle chaque morceau.</li><li><b>Importer un fichier de fiches</b> : si un ami t'envoie un fichier <code>.json</code>, importe-le ici. Tako contrôle les fiches avant de les ajouter.</li><li><b>Coller les fiches d'une IA</b> : colle le texte reçu, Tako vérifie les lignes puis tu valides.</li><li><b>Vidéo du cours</b> : pour faire analyser ta propre vidéo, il faut brancher un dépôt GitHub privé et une clé GitHub dans <b>Profil › Claude pour les fiches</b>. C'est optionnel : pour suivre des cours sans cette configuration, utilise la <b>Bibliothèque</b> ou les fiches partagées.</li></ul>`)}
    ${sec("6 bis. Une vidéo YouTube écoutée par Whisper (le plus fiable)", `<p>Si l'ami qui t'a invité t'envoie <b>son lien pour les fiches</b>, tes cours passent par son GitHub : Whisper écoute toute la vidéo, puis <b>ton IA à toi</b> écrit les fiches (Claude gratuit ou ChatGPT, pas besoin d'abonnement). C'est plus juste que Gemini, et tu n'as rien à télécharger.</p><ol class="steps">
      <li>Ouvre le <b>lien d'invitation</b> qu'il t'a envoyé : tout se remplit tout seul. Si tu utilises Tako depuis l'écran d'accueil, copie le lien et colle-le dans <b>Profil</b> › <b>Claude pour les fiches</b> › <b>Coller le lien</b>.</li>
      <li>Dans <b>Dojo</b> › <b>Ajouter</b>, colle le <b>lien YouTube</b> du cours et touche <b>Faire les fiches de ce lien</b>. Tu peux fermer l'app tout de suite.</li>
      <li>C'est le PC de ton ami qui récupère la vidéo (YouTube bloque GitHub) : s'il est éteint, la demande attend qu'il se rallume. L'écoute est en général finie en moins d'une heure.</li>
      <li>Rouvre l'analyse (École) : touche <b>Faire les fiches avec mon IA</b>, puis <b>Copier le texte</b> (ou <b>Envoyer en fichier</b> si ChatGPT le trouve trop long) et colle-le dans ton IA. Il contient tout ce que lit le Claude de ton ami : ses consignes, la carte des positions, le vocabulaire et chaque phrase entendue.</li>
      <li>Colle la réponse de l'IA dans Tako et touche <b>Vérifier ces fiches</b>. S'il reste des erreurs, Tako te donne un <b>message de correction</b> à renvoyer à l'IA, dans la même conversation. Quand tout passe, touche <b>Publier</b>.</li></ol>
      <p class="small">L'écoute utilise les minutes GitHub de ton ami (pas son abonnement Claude) : envoie les cours qui te servent vraiment.</p>`)}
    ${sec("7. Mon jeu", `<p><b>Mon jeu</b> montre ton jeu et le <b>plan de chaque cours</b>. En haut d'un plan, la <b>carte</b> nomme chaque position, avec une flèche vers celles où tes options mènent : en vert, les positions où tout finit. Touche un nom pour y descendre ; une fois en bas, l'icône à côté du nom rouvre la carte.</p><p>Sous chaque position, tes options sont rangées par <b>l'endroit où elles mènent</b>. Touche une option pour voir ses réactions, ta réponse et la fiche. <b>Réactions</b> les montre toutes d'un coup. <b>Réviser</b> cache les options : essaie de les retrouver, puis touche pour vérifier.</p><p><b>Partir d'un cours</b> remplit ton jeu avec le plan d'un cours, que tu modifies ensuite ; <b>Écrire le mien</b> l'ouvre vide : ajoute tes options, ses réactions et tes réponses. Dans « Plus », tu peux avoir plusieurs jeux (gi, no-gi, debout…). Quand ton jeu a des réponses, <b>Réviser ton jeu</b> apparaît sur Le jour.</p>`)}
    ${sec("8. Sauvegarde : très important", `<p>Tes données sont seulement sur ton téléphone. Si tu supprimes l'app ou changes de téléphone, tu les perds sans sauvegarde.</p><ol class="steps"><li>Va dans <b>Profil</b>.</li><li>Touche <b>Sauvegarde</b>.</li><li>Touche <b>Sauvegarder mes données</b> et garde le fichier en sécurité (par exemple dans iCloud Drive).</li><li>Pour tout remettre : <b>Restaurer une sauvegarde</b>.</li></ol><p class="small">Si tu ajoutes des cours vidéo, utilise aussi <b>Sauvegarde complète</b> : elle garde en plus les vidéos et les images des fiches.</p>`)}
    ${sec("9. Mises à jour", `<p>Les mises à jour s'installent toutes seules, sans rien toucher : à l'ouverture, quand tu quittes l'app, ou au moment où tu changes d'écran (jamais pendant une séance, un minuteur ou une vidéo). Tes données ne sont pas effacées par une mise à jour. Ne désinstalle pas l'app pour la mettre à jour.</p>`)}
    ${sec("10. Petits problèmes fréquents", `<ul class="racc"><li><b>Écran vide ou bizarre après une mise à jour</b> : ferme et rouvre l'app, ou utilise <b>Recharger l'app</b> si le message apparaît.</li><li><b>La révision est vide</b> : travaille d'abord une fiche ; elle revient en révision le lendemain.</li><li><b>Un cours n'a pas de vidéo</b> : c'est normal pour un cours pris dans la Bibliothèque ; les fiches et les images sont là.</li><li><b>Pas de réseau</b> : l'app marche hors ligne pour ce qui est déjà sur ton téléphone ; la Bibliothèque a besoin d'Internet pour télécharger un nouveau cours.</li><li><b>Changer de téléphone</b> : fais d'abord <b>Profil › Sauvegarde</b>, puis restaure le fichier sur le nouveau téléphone.</li></ul>`)}
    ${sec("Message prêt à envoyer aux amis", `<p>Salut ! Installe Tako sur ton iPhone :</p><ol class="steps"><li>Ouvre https://nabbou91.github.io/Kuzushi/ dans Safari.</li><li>Touche Partager › Sur l'écran d'accueil › Ajouter.</li><li>Ouvre l'icône Tako, puis va dans <b>Dojo › Bibliothèque</b> : les cours partagés sont là, touche <b>Prendre</b> pour les ajouter.</li></ol><p class="small">Pas de compte à créer. Tes notes restent sur ton téléphone.</p>`)}
    <div class="list" style="margin-top:16px">${PM("regles")}</div>`;
}
/* 2.139 : sur PC, la liste des réglages reste à gauche et la page choisie s'ouvre à droite, sans aller-retour */
function renderProfil(){
  if (!PF_ALONE.includes(state.sub) && pnPc()) {
    const s0 = state.sub; state.sub ||= "moi"; renderProfilPage(); const v = view(), m = document.createElement("div"), n = document.createElement("nav");
    m.className = "pf-main"; m.append(...v.childNodes); n.className = "pf-nav"; n.setAttribute("aria-label", "Réglages"); n.innerHTML = `<header class="top"><div><h1>${esc(P().name || "Profil")}</h1></div></header>` + pfMenu(); if (!s0) m.querySelector(".back")?.remove(); v.append(n, m); state.sub = s0; return;
  }
  renderProfilPage();
}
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
        <div class="field"><label>Matériel</label>${seg("pf-equip", p.equip, [["complete","Salle complète"],["basique","Salle basique"],["maison","Maison"]])}</div>
        <div class="field"><label>Tes cours commencent vers</label>${seg("pf-classStart", clsStart(), CLS_START)}</div>
        <div class="field"><label>et finissent vers</label>${seg("pf-nClassEnd", clsEnd(), CLS_END)}<p class="small" style="margin-top:4px">Sert à placer ta collation (2 h avant) et les rappels d'après le cours.</p></div>
        ${typeof musPrioField === "function" ? musPrioField() : ""}
      </div></section>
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
        <div class="field"><label>À l'ouverture de l'app</label>${seg("pf-launch", p.launch === "seance" ? "seance" : "jour", [["jour","Aujourd'hui"],["seance","Ma séance du jour"]])}<p class="small" style="margin-top:4px">« Ma séance du jour » ouvre directement la prochaine séance de ta journée.</p></div>
        <div class="field"><label>Sons</label>${seg("pf-sound", p.sound === false ? 0 : 1, [[1,"Activés"],[0,"Coupés"]])}<p class="small" style="margin-top:4px">Ils se mélangent à ta musique et respectent le mode silencieux. Touche un son pour l'écouter.</p>${p.sound === false ? "" : `<div class="chips" style="margin-top:10px">${[["set","Série"],["done","Exercice fini"],["bell","Fin du repos"],["finish","Séance finie"],["soft","Étape"],["chime","Check-in"]].map(([k, l]) => `<button class="chip" data-act="sfx-try" data-v="${k}">${I.play || ""}${l}</button>`).join("")}</div>`}</div>
        ${p.sound === false || NATIVE ? "" : `<div class="field"><label>Sonner écran verrouillé</label>${seg("pf-lockBell", p.lockBell ? 1 : 0, [[1,"Oui"],[0,"Non"]])}<p class="small" style="margin-top:4px">La fin du repos sonne même téléphone en veille. Mais iOS coupe alors la musique des autres apps à chaque repos : laisse « Non » si tu t'entraînes en musique.</p></div>`}
        ${typeof hapCan === "function" && hapCan() ? `<div class="field"><label>Petit coup sous le doigt</label>${seg("pf-vib", p.vib === false ? 0 : 1, [[1,"Oui"],[0,"Non"]])}<p class="small" style="margin-top:4px">Quand tu notes une série, quand le repos se termine.${/iPhone|iPad/.test(navigator.userAgent) ? " Il faut iOS 18 ou plus récent." : ""}</p></div>` : ""}
      </div></section>
      <div class="list pf-l" style="margin-top:14px"><button class="li noic" data-act="jour-cards"><span><b>Cartes de la page Aujourd'hui</b><span>${JOUR_CARDS.filter(([k]) => !jh(k)).map(z => z[1]).join(" · ") || "Seulement la séance du jour"}</span></span><span class="chev">${I.chev}</span></button></div>`;
  }
  else if (s === "gemini") { state.sub = "fiches-claude"; renderClaudeCfg(); } /* ancien lien vers la clé Gemini */
  else if (s === "fiches-claude") renderClaudeCfg();
  else if (s === "ia") {
    view().innerHTML = B + H("Claude ou ChatGPT", "Tako prépare ta demande avec ton profil et ta semaine, puis ouvre ton assistant. C'est gratuit : tu utilises ton propre compte.") + `
      <div class="card"><div class="field"><label>Ton assistant</label>${seg("pf-ai", p.ai, [["claude","Claude"],["chatgpt","ChatGPT"]])}</div></div>
      <section class="sec"><h2>Comment ça marche</h2><div class="card"><ol class="steps">
        <li>Dans Tako, touche un bouton <span class="ic-inl">${I.claude}</span> : conseils sur un exercice, revoir une séance, construire un programme, poser une question.</li>
        <li>Ton assistant s'ouvre avec la demande déjà écrite (elle est aussi copiée : si le champ est vide, colle-la).</li>
        <li>Pour un exercice, une séance ou un programme, sa réponse se termine par un bloc de code. Copie toute la réponse.</li>
        <li>Reviens dans Tako et touche <b>Coller la réponse</b> : l'exercice ou la séance s'ajoute tout seul.</li></ol></div></section>
      <section class="sec"><h2>Tes préférences</h2><div class="card" style="display:flex;flex-direction:column;gap:12px">
        <div class="field"><label for="pf-likes">Exercices que tu veux garder</label><textarea id="pf-likes" data-pf="likes" placeholder="Ex. : soulevé de terre, tractions, power clean">${esc(p.likes || "")}</textarea></div>
        <div class="field"><label for="pf-dislikes">Exercices à éviter</label><textarea id="pf-dislikes" data-pf="dislikes" placeholder="Ex. : développé militaire (épaule fragile)">${esc(p.dislikes || "")}</textarea></div>
      </div><p class="small">Envoyé avec chaque demande, et utilisé quand Tako crée un programme tout seul.</p></section>`;
  }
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
  else if (s === "comp") {
    const c = compPlan(), chk = p.compCheck && p.compCheck.date === p.comp ? p.compCheck.items : {};
    view().innerHTML = B + H("Compétition", "Tako adapte ta préparation semaine après semaine jusqu'au jour J.") + `
      <div class="card" style="display:flex;flex-direction:column;gap:12px">
        ${field("pf-comp", "Date de la compét", p.comp || "", `type="date" data-pf="comp"`)}
        <div class="grid2">${field("pf-compClass", "Limite de ta catégorie", p.compClass ?? "", `data-pf="compClass" inputmode="decimal" placeholder="ex. 76"`, "kg")}<div class="field"><label>Pesée</label>${seg("pf-compGi", p.compGi ? 1 : 0, [[1,"Kimono"],[0,"Sans"]])}</div></div>
      </div>
      ${c ? `<section class="sec"><h2>${PHASES[c.phase][0]} · J−${c.days}</h2><div class="card"><p style="margin:0">${esc(PHASES[c.phase][1])}</p>
        <div class="kv" style="margin-top:12px">${[["Construction","plus de 8 semaines"],["Préparation","8 à 3 semaines"],["Affûtage","3 semaines à 8 jours"],["Semaine de la compét","les 7 derniers jours"]].map(([a, b]) => `<div${PHASES[c.phase][0] === a ? ' class="on"' : ""}><span>${a}</span><b>${b}</b></div>`).join("")}</div>
        <p class="small" style="margin:12px 0 0">Les 14 derniers jours, Yagura règle l'affûtage tout seul, séance par séance : une série de moins jusqu'à J−8, puis moitié des séries avec les mêmes charges, rounds courts au tapis, et repos les deux derniers jours. Tu peux annuler chaque réglage.</p></div></section>
      <section class="sec"><h2>Poids</h2><div class="card">${c.lim ? `<div class="tiles"><div class="tile"><span>Moy. 7 jours</span><b>${f1(c.w)}</b></div><div class="tile"><span>À viser${c.gi ? " sans kimono" : ""}</span><b>${f1(c.target)}</b></div><div class="tile"><span>Écart</span><b style="color:${c.need > 0 ? (c.pct > 1 ? "var(--warn)" : "var(--cardio-t)") : "var(--green-t)"}">${c.need > 0 ? "−" + f1(c.need) : "ok"}</b></div></div>
        <p class="small">${c.gi ? "Pesée en kimono : on compte 2 kg de kimono et 300 g de marge. " : "On garde 300 g de marge. "}${c.need <= 0 ? "Tu es dans ta catégorie : garde ton alimentation actuelle." : c.pct > 1 ? `Il faudrait perdre ${f1(c.rate)} kg par semaine, plus de 1 % de ton poids : tu perdrais force et cardio. Change de catégorie ou vise une compét plus tard.` : `${f1(c.rate)} kg par semaine pendant ${Math.max(1, Math.round(c.weeks))} semaine${c.weeks >= 1.5 ? "s" : ""} : c'est jouable sans perdre en performance.`} En JJB, la pesée a lieu juste avant le combat : pas de coupe d'eau.</p>
        ${c.need > 0 && c.pct <= 1 && P().goal !== "seche" ? `<button class="btn sm block" style="margin-top:10px" data-act="comp-nutri" data-v="${Math.min(.75, Math.max(.25, Math.round(c.rate * 4) / 4))}">Régler la nutrition : sèche à ${f1(Math.min(.75, Math.max(.25, Math.round(c.rate * 4) / 4)))} kg/sem.</button>` : ""}` : `<p class="small" style="margin:0">Indique la limite de ta catégorie pour savoir combien perdre, et à quel rythme.</p>`}</div></section>
      <section class="sec"><h2>Check-list</h2><div class="list">${COMP_LIST.map((t, i) => `<button class="li" data-act="comp-chk" data-v="${i}"><span class="ic" style="--k:${chk[i] ? "var(--tapis)" : "var(--s3)"}">${chk[i] ? I.check : ""}</span><span><b style="font-weight:${chk[i] ? 500 : 600};${chk[i] ? "color:var(--ink3)" : ""}">${esc(t)}</b></span><span></span></button>`).join("")}</div></section>` : `<p class="small" style="margin-top:14px">Indique la date de ta prochaine compét pour voir ta préparation.</p>`}
      <section class="sec"><button class="btn block sec" data-act="go" data-tab="profil" data-sub="jourj">${I.flame}Écran du jour J</button><p class="small">Ton plan de jeu en 3 lignes, et un minuteur qui te guide entre les combats. Tu peux le préparer dès maintenant.</p></section>
      ${compHistCard()}`;
  }
  else if (s === "fond") {
    const bp = bgPrefs();
    const tile = (id, n) => `<button class="bgt" data-act="bg-set" data-v="${id}" aria-pressed="${bp.id === id}">${id === "aucun" ? `<span class="bgt-none">${MARK}</span>` : `<canvas data-thumb="${id}" width="360" height="640"></canvas>`}<b>${esc(n)}</b></button>`;
    view().innerHTML = B + H("Fond d'écran", "Deux illustrations aux couleurs de l'app, dont une animée. Ou ta propre image. Le fond s'efface un peu pendant une séance de salle.") + `
      ${document.body.classList.contains("bg-on") ? `<button class="btn block sec" style="margin-bottom:14px" data-act="peek">${I.eye || ""}Contempler le fond</button>` : ""}
      <div class="bgg">${tile("aucun", "Ensō (par défaut)")}</div>
      ${Object.keys(BGS).length ? `<section class="sec"><h2>Illustrations</h2><div class="card"><div class="bgg">${Object.entries(BGS).filter(([, v]) => !v.priv).map(([k, v]) => tile(k, v.n)).join("")}</div><p class="small" style="margin:12px 0 0">Deux illustrations de Pixabay. Le moine est animé : une vidéo muette qui tourne en boucle. Chaque fond reste sur le téléphone une fois choisi, puis marche hors ligne. En mode économie d'énergie, ou avec « Réduire les animations », le moine reste immobile.</p></div></section>` : ""}
      ${Object.values(BGS).some(v => v.priv) ? `<section class="sec"><h2>Fonds privés</h2><div class="card"><div class="bgg">${Object.entries(BGS).filter(([, v]) => v.priv).map(([k, v]) => tile(k, v.n)).join("")}</div><p class="small" style="margin:12px 0 0">Débloqués avec ton code : ils n'apparaissent pas sans lui.</p></div></section>` : ""}
      ${Object.values(BGS).some(v => v.priv) ? "" : `<section class="sec"><h2>Fonds privés</h2><div class="card"><p class="small" style="margin:0 0 8px">Tu as un lien ou un code de déblocage ? Colle-le ici.</p><input class="input" id="bg-code" placeholder="https://…#fonds=…" autocomplete="off" autocapitalize="off" spellcheck="false" style="font-size:16px"><button class="btn sm block" style="margin-top:8px" data-act="bg-priv">Débloquer</button></div></section>`}
      <section class="sec"><h2>Ton image</h2><div class="card">
        <p style="margin:0">Choisis une image de ta photothèque. Elle reste sur ce téléphone : rien n'est envoyé ni publié.</p>
        ${bp.img ? `<button class="bgt wide" data-act="bg-set" data-v="image" aria-pressed="${bp.id === "image"}"><img src="${bp.img}" alt=""><b>Mon image</b></button>` : ""}
        <button class="btn sm${bp.img ? " sec" : ""} block" style="margin-top:12px" data-act="bg-img">${I.upload}${bp.img ? "Changer d'image" : "Choisir une image"}</button><input type="file" id="bgIn" accept="image/*" hidden>
        ${bp.img ? `<div class="field" style="margin-top:14px"><label>Mouvement</label>${seg("bg-motion", bp.motion || "lent", [["lent","Lent"],["parallaxe","Parallaxe"],["fixe","Fixe"]])}</div>
` : ""}
      </div></section>
      <section class="sec"><h2>Cartes en verre</h2><div class="card"><div class="field"><label>Transparence</label>${seg("bg-veil", bp.veil || "moyen", [["leger","Très transparentes"],["moyen","Équilibré"],["fort","Plus opaques"]])}</div><p class="small">Le fond reste visible sur tout l'écran, à travers les cartes. Les couleurs de l'app suivent la scène : claires sur une scène de jour, sombres sur une scène de nuit.</p></div></section>
      <section class="sec"><h2>Place pour le fond</h2><div class="card"><div class="field"><label>En haut des onglets</label>${seg("bg-vit", bp.vit || "grande", [["grande","Grande"],["moyenne","Moyenne"],["aucune","Aucune"]])}</div><p class="small">Les cartes commencent plus bas : la scène se voit en entier au-dessus, et défile sous les cartes quand tu descends. Le bouton en forme d'œil, en haut de chaque onglet, cache l'app pour contempler le fond ; touche l'écran pour revenir.</p></div></section>`;
    requestAnimationFrame(() => bgThumbs(view()));
  }
  else if (s === "rappels" && NATIVE) { view().innerHTML = B + H("Rappels", "Peu de notifications, au bon moment. Chacune se coupe ici.") + nNotifCard(); }
  else if (s === "rappels") {
    view().innerHTML = B + H("Rappels", "Une app web ne peut pas envoyer de notification toute seule. L'app Raccourcis de l'iPhone peut le faire à sa place, gratuitement.") + `
      <div class="card"><ol class="steps">
        <li>Ouvre <b>Raccourcis</b> → onglet <b>Automatisation</b> → <b>+</b> → <b>Heure de la journée</b>.</li>
        <li>Choisis l'heure (par exemple 7 h 30), <b>Quotidien</b>, puis <b>Exécuter immédiatement</b>.</li>
        <li>Ajoute l'action <b>Afficher la notification</b> avec ton texte, par exemple « Pesée et bilan du matin dans Tako ».</li>
        <li>Recommence pour le soir : « Étirements, 12 min ». Et le jour de la sauvegarde, une fois par mois.</li></ol></div>
      <section class="sec"><h2>Idées de rappels</h2><div class="card"><div class="kv">${[["7 h 30","Pesée et bilan du matin"],[`${hmTxt(colAt())}, jours de cours`,"Collation et point à tester ce soir"],[`${hmTxt(hmShift(clsEnd(), 15))}`,"Noter le cours, réussi ou tenté"],["22 h 30","Mangé comme prévu ?"],["Dimanche 17 h","Bilan de la semaine"]].map(([a, b]) => `<div><span>${a}</span><b>${b}</b></div>`).join("")}</div></div></section>`;
  }
  else if (s === "corps") {
    const all = (DB.pains || []).slice().sort((a, b) => a.start < b.start ? 1 : -1);
    view().innerHTML = B + H("Douleurs", "Note une douleur dès qu'elle apparaît : Tako adapte les exercices qui la chargent.") + `<button class="btn block" data-act="pain-new">${I.add}Nouvelle douleur</button>
      <div class="sec">${all.length ? `<div class="list">${all.map(p => swipe(`<button class="li" data-act="pain-edit" data-k="${p.id}"><span class="ic" style="--k:${p.end ? "var(--s3)" : painLevel(p) >= 6 ? "var(--red)" : "var(--cardio)"}">${p.end ? I.check : painLevel(p)}</span><span><b>${esc(ZONES[p.zone].n)}${p.side && p.side !== "deux" ? " " + SIDES[p.side] : ""}</b><span>${esc(fmtDate(p.start, {day:"numeric", month:"short"}))}${p.end ? " → " + esc(fmtDate(p.end, {day:"numeric", month:"short"})) + " · guérie" : " · en cours, " + painLevel(p) + "/10"}</span></span><span class="chev">${I.chev}</span></button>`, "pain", p.id)).join("")}</div>` : `<div class="card empty-st"><span class="empty-ic">${I.check}</span><b>Aucune douleur notée</b><p>Tant que rien ne fait mal, tes séances restent telles quelles. Au moindre souci, note-le : Tako allège ce qui le charge.</p></div>`}</div>`;
  }
  else if (s === "regles") {
    view().innerHTML = B + H("Comment ça marche") + `<div class="card"><ol class="steps">
      <li><b>Réserve :</b> les reps qu'il te reste en fin de série. Note-la à chaque série : c'est elle qui règle ta charge.</li>
      <li><b>Progression :</b> haut de la fourchette partout avec la bonne réserve, alors la charge monte d'un palier. Tako le calcule.</li>
      <li><b>Vitesse :</b> monte chaque rep aussi vite que possible. Sur les exercices explosifs, arrête la série dès que la barre ralentit.</li>
      <li><b>Jamais l'échec</b> les jours où il y a du tapis.</li>
      <li><b>Calories :</b> calculées chaque jour selon ton corps, tes séances et ton objectif, puis ajustées selon ta balance.</li>
      <li><b>Douleur :</b> une gêne qui revient, arrête la série une rep avant. Une douleur vive ou qui dure plus de 3-4 jours : médecin.</li></ol></div>
      <section class="sec"><h2>Le bloc de 12 semaines</h2><div class="card"><div class="kv">${[["Semaines 1 à 6","Progression"],["Semaine 7","Décharge : moitié des séries, −10 %"],["Semaine 8","Bilan"],["Semaines 9 à 12","On continue si ça progresse"],["Ensuite","Le bloc suivant repart tout seul"],["Cette semaine","Semaine " + Math.max(1, blockWeek())]].map(([a, b]) => `<div><span>${a}</span><b>${b}</b></div>`).join("")}</div></div></section>`;
  }
  else if (s === "donnees") {
    const n = Object.keys(DB.logs).length, last = DB.meta.lastBackup ? fmtDate(ds(new Date(DB.meta.lastBackup)), {day:"numeric", month:"long", year:"numeric"}) : "jamais";
    const size = (JSON.stringify(DB).length / 1024).toLocaleString("fr-FR", {maximumFractionDigits:0});
    view().innerHTML = B + H("Sauvegardes", `Tes données ne sont que sur ${ICI()}. Une sauvegarde les garde si tu le perds, le changes ou supprimes l'app.`) + `
      <div class="card"><p class="bk-l"><span>Dernière sauvegarde</span><b${last === "jamais" ? ' class="no"' : ""}>${last}</b></p>
      <button class="btn block" style="margin-top:14px" data-act="export">${I.share}Sauvegarder mes données</button>
      <p class="small">Séances, profil et cours, dans un petit fichier : choisis « Enregistrer dans Fichiers ».</p></div>
      <section class="sec"><h2>Avec les vidéos</h2><div class="card">
        <p class="bk-l"><span>Dernière sauvegarde complète</span><b>${DB.meta.lastFull ? fmtDate(ds(new Date(DB.meta.lastFull)), {day:"numeric", month:"long", year:"numeric"}) : "jamais"}</b></p>
        <button class="btn block sec" style="margin-top:12px" data-act="export-full">${I.share}Sauvegarde complète</button>
        <p class="small">Tout, y compris les vidéos de tes cours et les images des fiches. À faire avant de changer de téléphone. Vidéos gardées ici : <span id="fullsz">…</span>.</p></div></section>
      <section class="sec"><h2>Retrouver tes données</h2><div class="card">
        <button class="btn block sec" data-act="import">${I.upload}Restaurer une sauvegarde</button>
        <p class="small">Les deux sortes de fichier marchent.</p><input type="file" id="importIn" hidden>
        <button class="btn block sec" style="margin-top:12px" data-act="go" data-tab="profil" data-sub="pc">${I.upload}Sauvegardes GitHub</button>
        <p class="small">Dans ton dépôt privé, pour tous tes appareils, ton PC compris.</p></div></section>
      <p class="small" style="margin-top:16px">${n} séance${n > 1 ? "s" : ""} enregistrée${n > 1 ? "s" : ""} · ${size} Ko · stockage protégé : <span id="persist">…</span></p>`;
    fullSize().then(r => { const el = $("#fullsz"); if (el) el.textContent = r.size ? `${r.n} vidéo${r.n > 1 ? "s" : ""} · ${mb(r.size)}` : "aucune"; }).catch(() => {});
    try { navigator.storage?.persisted?.().then(v => { const el = $("#persist"); if (el) el.textContent = v ? "oui" : "non (normal sur iPhone)"; }); } catch {}
  }
  else if (s === "pc") renderPc();
  else if (s === "guide") renderGuide();
  else if (s === "installer") {
    view().innerHTML = B + H(standalone() ? "À propos" : "Installer l'app") + `<div class="card">${standalone() ? `<div class="row" style="flex-wrap:nowrap">${I.ok}<b>Tako est installée : tu l'utilises en plein écran.</b></div>` : `<ol class="steps"><li>Sur iPhone, ouvre cette page dans <b>Safari</b>. Sur Android, dans <b>Chrome</b>.</li><li>iPhone : bouton <b>Partager</b>, puis <b>Sur l'écran d'accueil</b>. Android : menu ⋮, puis <b>Installer l'application</b>.</li><li>Ouvre Tako depuis l'icône : plein écran, et ça marche hors ligne.</li><li>Sur PC, dans <b>Chrome</b> ou <b>Edge</b> : l'icône <b>Installer</b> au bout de la barre d'adresse. Pour retrouver tes cours : Profil › Sauvegardes GitHub.</li></ol>`}</div>
      <p class="small">Les mises à jour arrivent toutes seules : quand une nouvelle version est prête, un message te propose de recharger.</p>
      <section class="sec"><h2>${standalone() ? "Cette version" : "À propos"}</h2><div class="card"><p style="margin:0">Tako ${VERSION}. Police Inter, sous licence SIL Open Font.</p><p class="small" style="margin:6px 0 0">${NATIVE ? "App iPhone (AltStore)" : "Version web (Safari ou écran d'accueil)"}</p><p class="small" style="margin:6px 0 0;font-variant-numeric:tabular-nums">Écran : ${Math.round(innerHeight)} / ${Math.round(Math.max(screen.height, screen.width))} pt · écart ${getComputedStyle(document.documentElement).getPropertyValue("--vgap").trim() || "0px"} · fond ${Math.round(document.getElementById("aura")?.getBoundingClientRect().bottom || 0)}</p><button class="btn sm sec" style="margin:10px 0 4px" data-act="upd-check">${typeof UPD !== "undefined" && UPD.w ? "Installer la nouvelle version" : "Chercher une mise à jour"}</button><p class="small">Tako (蛸) : la pieuvre, huit bras pour tout contrôler. L'app s'appelait d'abord Kuzushi (崩し) : en judo, l'art de déséquilibrer l'adversaire avant de le projeter.</p></div></section>`;
  }
}

/* ============================== CONFIGURATION INITIALE ============================== */
function renderOnb(){
  const o = state.onb, d = o.d, st = o.step, N = 5;
  const dots = `<div class="onb-dots">${Array.from({length:N}, (_, i) => `<i class="${i < st ? "f" : i === st ? "c" : ""}"></i>`).join("")}</div>`;
  const nav = (next = "Continuer") => `<div class="onb-nav">${st > 0 ? `<button class="btn sec" data-act="onb-prev">${I.back}</button>` : ""}<button class="btn block" data-act="onb-next">${next}</button></div>`;
  const skip = `<button class="btn block line" style="margin-top:10px" data-act="onb-skip">Passer : je viens surtout pour les vidéos et les fiches</button>`;
  let body = "";
  if (st === 0) body = `<span style="width:84px;height:84px;display:block;margin:10px 0 6px">${LOGO}</span><h1 class="onb-h">Bienvenue dans Tako</h1>
    <p class="onb-p">Le carnet du JJB, du grappling et de la salle. Tes charges se règlent toutes seules, tes calories suivent ta semaine, et ton assistant IA t'aide à construire ton programme.</p>
    <div class="card" style="margin-top:16px"><div class="kv">${[["Combien de temps","2 minutes"],["Tes données","restent sur ton téléphone"],["Prix","gratuit"]].map(([a, b]) => `<div><span>${a}</span><b>${b}</b></div>`).join("")}</div></div>
    ${nav("Commencer")}<button class="btn block line" style="margin-top:10px" data-act="import">${I.upload}J'ai déjà une sauvegarde</button>${skip}<input type="file" id="importIn" accept="application/json,.json" hidden>`;
  else if (st === 1) body = `<h1 class="onb-h">Toi</h1><p class="onb-p">Pour calculer tes calories et tes zones cardiaques.</p>
    <div style="display:flex;flex-direction:column;gap:12px;margin-top:14px">
      ${field("ob-name", "Prénom", d.name, `data-ob="name" maxlength="30" placeholder="Optionnel"`)}
      <div class="field"><label>Sexe</label>${seg("ob-set", d.sex, [["h","Homme"],["f","Femme"]], `data-f="sex"`)}</div>
      <div class="grid3">${field("ob-age", "Âge", d.age, `data-ob="age" inputmode="numeric"`, "ans")}${field("ob-h", "Taille", d.height, `data-ob="height" inputmode="numeric"`, "cm")}${field("ob-w", "Poids", d.w, `data-ob="w" inputmode="decimal"`, "kg")}</div>
      <div class="field"><label>En dehors du sport, tu es plutôt</label>${seg("ob-set", d.activity, [["assis","Assis"],["debout","Debout"],["physique","Physique"]], `data-f="activity"`)}</div>
    </div>${nav()}${skip}`;
  else if (st === 2) body = `<h1 class="onb-h">Ton objectif</h1><p class="onb-p">Tu pourras le changer quand tu veux dans l'onglet Corps.</p>
    <div style="display:flex;flex-direction:column;gap:12px;margin-top:14px">
      <div class="list">${[["masse","Prendre du muscle","Monter de catégorie ou gagner en puissance"],["seche","Perdre du gras","Descendre de catégorie en gardant la force"],["maintien","Rester à mon poids","Progresser sans changer de catégorie"],["perf","Performance","Compétition, le poids passe après"]].map(([k, t, s]) => `<button class="li" data-act="ob-set" data-f="goal" data-v="${k}"><span class="ic" style="--k:${d.goal === k ? "var(--c)" : "var(--s3)"}">${d.goal === k ? I.check : ""}</span><span><b>${t}</b><span>${s}</span></span><span></span></button>`).join("")}</div>
      ${d.goal === "masse" || d.goal === "seche" ? `<div class="field"><label>Rythme par semaine</label>${seg("ob-set", d.rate, [[.25,"0,25 kg"],[.5,"0,5 kg"],[.75,"0,75 kg"]], `data-f="rate"`)}</div>` : ""}
      ${field("ob-goalW", "Poids visé (optionnel)", d.goalW, `data-ob="goalW" inputmode="decimal"`, "kg")}
    </div>${nav()}${skip}`;
  else if (st === 3) body = `<h1 class="onb-h">Ton tapis</h1><p class="onb-p">JJB, no-gi ou les deux : choisis, puis place tes séances dans la semaine.</p>
    <div class="chips" style="margin-top:14px">${CATALOG.DISC.map(x => `<button class="chip" data-act="ob-disc" data-v="${x.id}" aria-pressed="${d.disc.includes(x.id)}">${esc(x.n)}</button>`).join("")}</div>
    <div class="card" style="margin-top:16px;padding-top:4px;padding-bottom:4px">${ORDER.map(dw => `<div class="wk"><div class="wkh"><b>${DAYN[dw]}</b></div><div class="chips">${[["salle","Salle"], ...d.disc.map(id => [id, CATALOG.DISC.find(x => x.id === id).n]), ["cardio","Cardio"]].map(([k, l]) => `<button class="chip" data-act="ob-day" data-d="${dw}" data-v="${k}" aria-pressed="${(d.week[dw] || []).includes(k)}">${esc(l)}</button>`).join("")}</div></div>`).join("")}</div>
    <p class="small">${d.week ? Object.values(d.week).flat().filter(x => x === "salle").length : 0} jour(s) de salle. Entre 2 et 3, c'est l'idéal avec du tapis.</p>
    ${d.disc.length ? `<div style="display:flex;flex-direction:column;gap:12px;margin-top:14px"><div class="field"><label>Tes cours commencent vers</label>${seg("ob-set", d.classStart || "19:00", CLS_START, `data-f="classStart"`)}</div>
      <div class="field"><label>et finissent vers</label>${seg("ob-set", d.nClassEnd || "21:00", CLS_END, `data-f="nClassEnd"`)}</div></div>` : ""}${nav()}${skip}`;
  else if (st === 4) { const ns = Object.values(d.week).flat().filter(x => x === "salle").length;
    body = `<h1 class="onb-h">Ta salle</h1><p class="onb-p">${ns ? `Tako prépare ${ns} séance${ns > 1 ? "s" : ""} pensée${ns > 1 ? "s" : ""} pour le tapis. Tu pourras changer chaque exercice.` : "Pas de salle prévue : tu pourras en ajouter plus tard."}</p>
    <div style="display:flex;flex-direction:column;gap:12px;margin-top:14px">
      <div class="field"><label>Ton niveau</label>${seg("ob-set", d.level, [["debutant","Débutant"],["inter","Intermédiaire"],["avance","Avancé"]], `data-f="level"`)}</div>
      <div class="field"><label>Ton matériel</label>${seg("ob-set", d.equip, [["complete","Salle complète"],["basique","Salle basique"],["maison","Maison"]], `data-f="equip"`)}</div>
      <div class="field"><label for="ob-likes">Exercices que tu veux absolument</label><textarea id="ob-likes" data-ob="likes" placeholder="Ex. : soulevé de terre, tractions">${esc(d.likes || "")}</textarea></div>
      <div class="field"><label for="ob-dislikes">Exercices à éviter</label><textarea id="ob-dislikes" data-ob="dislikes" placeholder="Ex. : squat (genou fragile)">${esc(d.dislikes || "")}</textarea></div>
      <div class="field"><label>Ton assistant IA</label>${seg("ob-set", d.ai, [["claude","Claude"],["chatgpt","ChatGPT"]], `data-f="ai"`)}</div>
    </div>
    <div class="onb-nav"><button class="btn sec" data-act="onb-prev">${I.back}</button><button class="btn block" data-act="onb-finish">C'est parti</button></div>
    ${ns ? `<button class="btn block line" style="margin-top:10px" data-act="onb-finish" data-v="ai">${I.claude}Faire mon programme avec ${AI[d.ai].n}</button>` : ""}${skip}`; }
  view().innerHTML = `<div class="onb">${st ? dots : ""}${body}</div>`;
}

/* ============================== PARTAGÉ ============================== */
function weightChart(W, days = 42){
  const w = weights().filter(([d]) => dayDiff(today(), d) <= days);
  if (w.length < 2) return "";
  /* 2.130 : l'axe part de la première pesée (au plus 42 jours), comme Santé : la courbe occupe toute la largeur */
  days = clamp(Math.max(...w.map(([d]) => dayDiff(today(), d))), 7, days);
  const Hh = 150, padL = 34, padB = 20, x0 = addDays(today(), -days);
  const vals = w.map(x => x[1]), goal = num(P().goalW);
  let mn = Math.min(...vals), mx = Math.max(...vals); const pad = Math.max(.3, (mx - mn) * .15); mn -= pad; mx += pad;
  const X = d => padL + clamp(dayDiff(d, x0) / days, 0, 1) * (W - padL - 6), Y = v => 6 + (1 - (v - mn) / (mx - mn)) * (Hh - padB - 12);
  const avg = w.map(([d]) => { const vs = w.filter(([e]) => { const k = dayDiff(d, e); return k >= 0 && k <= 6; }).map(x => x[1]); return [d, vs.reduce((a, b) => a + b, 0) / vs.length]; });
  const yt = [mn + pad, (mn + mx) / 2, mx - pad].map(v => `<text x="${padL - 6}" y="${Y(v) + 4}" text-anchor="end">${f1(v)}</text><line x1="${padL}" x2="${W - 6}" y1="${Y(v)}" y2="${Y(v)}" stroke="var(--line)"/>`).join("");
  return `<svg class="chart" width="${W}" height="${Hh}" viewBox="0 0 ${W} ${Hh}" role="img" aria-label="Poids des ${days} derniers jours">${yt}
    ${w.map(([d, v]) => `<circle cx="${X(d).toFixed(1)}" cy="${Y(v).toFixed(1)}" r="2.6" fill="var(--ink3)"/>`).join("")}
    <polyline class="draw" pathLength="1" points="${avg.map(([d, v]) => X(d).toFixed(1) + "," + Y(v).toFixed(1)).join(" ")}" fill="none" stroke="var(--c)" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/>
    <text x="${padL}" y="${Hh - 3}">${esc(fmtDate(x0, {day:"numeric", month:"short"}))}</text><text x="${W - 6}" y="${Hh - 3}" text-anchor="end">aujourd'hui</text></svg>
    <div class="legend"><span><i style="--k:var(--ink3);height:6px;width:6px;border-radius:50%"></i>Pesées</span><span><i style="--k:var(--c)"></i>Moyenne sur 7 jours</span>${goal ? `<span>Objectif : ${f1(goal)} kg</span>` : ""}</div>`;
}
function lineSeries(pts, W, color){
  const Hh = 150, padL = 36, padB = 20; const vals = pts.map(p => p[1]);
  let mn = Math.min(...vals), mx = Math.max(...vals); const pad = Math.max(1, (mx - mn) * .15); mn -= pad; mx += pad;
  const X = i => padL + i / (pts.length - 1) * (W - padL - 8), Y = v => 6 + (1 - (v - mn) / (mx - mn)) * (Hh - padB - 12);
  const yt = [mn + pad, (mn + mx) / 2, mx - pad].map(v => `<text x="${padL - 6}" y="${Y(v) + 4}" text-anchor="end">${Math.round(v)}</text><line x1="${padL}" x2="${W - 8}" y1="${Y(v)}" y2="${Y(v)}" stroke="var(--line)"/>`).join("");
  return `<svg class="chart" width="${W}" height="${Hh}" viewBox="0 0 ${W} ${Hh}" role="img" aria-label="Évolution">${yt}<polyline class="draw" pathLength="1" points="${pts.map((p, i) => X(i).toFixed(1) + "," + Y(p[1]).toFixed(1)).join(" ")}" fill="none" stroke="${color}" stroke-width="2.5" stroke-linejoin="round"/>${pts.map((p, i) => `<circle cx="${X(i).toFixed(1)}" cy="${Y(p[1]).toFixed(1)}" r="3.5" fill="var(--s1)" stroke="${color}" stroke-width="2"/>`).join("")}<text x="${padL}" y="${Hh - 3}">${esc(fmtDate(pts[0][0], {day:"numeric", month:"short"}))}</text><text x="${W - 8}" y="${Hh - 3}" text-anchor="end">${esc(fmtDate(pts[pts.length-1][0], {day:"numeric", month:"short"}))}</text></svg>`;
}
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
function painsCard(){
  const L = activePains(); if (!L.length) return "";
  return `<div class="card"><div class="row" style="justify-content:space-between"><h3 class="h3">Douleurs</h3><button class="linkbtn" data-act="pain-new">Ajouter</button></div>
    <div class="pains">${L.map(p => `<button class="pain" data-act="pain-edit" data-k="${p.id}"><span class="lv" style="--k:${painLevel(p) >= 6 ? "var(--red)" : painLevel(p) >= 3 ? "var(--cardio)" : "var(--green)"}">${painLevel(p)}</span><span><b>${esc(ZONES[p.zone].n)}${p.side && p.side !== "deux" ? " " + SIDES[p.side] : ""}</b><span>depuis ${painDays(p)} jour${painDays(p) > 1 ? "s" : ""}${p.lv?.[today()] != null ? " · noté aujourd'hui" : " · touche pour noter aujourd'hui"}</span></span></button>`).join("")}</div>
    ${[...new Set(L.map(p => ZONE_ROUTINE[p.zone]).filter(Boolean))].map(k => `<button class="btn sm sec block" style="margin-top:8px" data-act="routine" data-k="${k}">${I.play}${esc(CATALOG.ROUTINES[k].name)} · ${CATALOG.ROUTINES[k].dur} min</button>`).join("")}
    ${L.filter(needsDoctor).map(p => `<div class="alert"><b>${esc(ZONES[p.zone].n)} :</b> ${painLevel(p) >= 7 ? "douleur forte" : "ça dure"}. Montre-la à un médecin ou à un kiné avant de forcer dessus.</div>`).join("")}</div>`;
}
function loadCard(){
  const ls = loadStats(), W = chartW(), Hh = 130, max = Math.max(1, ...ls.weeks.map(w => w.salle + w.combat + w.cardio)), bw = (W - 20) / 6;
  const bars = ls.weeks.map((w, i) => { let y = Hh - 18, out = ""; [["combat","var(--tapis)"],["salle","var(--salle)"],["cardio","var(--cardio)"]].forEach(([k, c]) => { const h = w[k] / max * (Hh - 30); if (h > 0) { y -= h; out += `<rect class="bar" x="${(10 + i * bw + bw * .18).toFixed(1)}" y="${y.toFixed(1)}" width="${(bw * .64).toFixed(1)}" height="${h.toFixed(1)}" rx="3" fill="${c}"/>`; } }); return out + `<text x="${(10 + i * bw + bw / 2).toFixed(1)}" y="${Hh - 3}" text-anchor="middle">${i === 5 ? "cette sem." : esc(fmtDate(w.mon, {day:"numeric", month:"short"}))}</text>`; }).join("");
  const ra = readyAvg();
  /* 2.108 : rien de noté sur 6 semaines : un message au lieu de cases à zéro et d'un graphique vide */
  if (!ls.weeks.some(w => w.salle + w.combat + w.cardio) && !ls.acute) return `<div class="card pg-empty"><h3 class="h3">Charge d'entraînement</h3><p>Elle s'affiche dès ta première séance notée : durée × intensité ressentie.</p></div>`;
  return `<div class="card"><h3 class="h3">Charge d'entraînement</h3>
    <div class="tiles"><div class="tile"><span>Ces 7 jours</span><b>${n0(ls.acute)}</b></div><div class="tile"><span>D'habitude</span><b>${ls.chronic ? n0(ls.chronic) : "–"}</b></div>${ls.ratio != null ? `<div class="tile"><span>Écart</span><b style="color:${ls.zone === "trop" ? "var(--warn)" : ls.zone === "haute" ? "var(--cardio-t)" : "var(--ink)"}">${(q => (q > 0 ? "+" : q < 0 ? "−" : "") + Math.abs(q))(Math.round((ls.ratio - 1) * 100))}<small> %</small></b></div>` : ""}</div>
    <svg class="chart" width="${W}" height="${Hh}" viewBox="0 0 ${W} ${Hh}" role="img" aria-label="Charge des 6 dernières semaines">${bars}</svg>
    <div class="legend"><span><i style="--k:var(--tapis)"></i>Tapis</span><span><i style="--k:var(--salle)"></i>Salle</span><span><i style="--k:var(--cardio)"></i>Cardio</span></div>
    <p style="margin-top:10px">${esc(ls.msg)}</p>
    ${ra != null ? `<p class="small">Forme moyenne au réveil sur 7 jours : ${f1(ra)} sur 5.</p>` : ""}
    ${hintOnce("charge") ? `<p class="small">Charge d'une séance = durée × intensité ressentie de 1 à 10 (méthode sRPE). Note l'intensité à la fin de chaque séance : sans note, Tako l'estime selon le type de séance.</p>` : ""}</div>`;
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
    ${p ? `<div class="grid2" style="margin-top:8px"><button class="btn sm sec" data-act="pain-heal">${I.check}C'est guéri</button><button class="btn sm line" style="color:var(--warn)" data-act="del" data-v="pain" data-k="${p.id}">${I.trash}Supprimer</button></div>` : ""}
    <p class="small">Tako allège ou te fait remplacer les exercices qui chargent cette zone. Une douleur forte, qui gonfle, ou qui dure plus de quelques jours : médecin ou kiné.</p>`);
}

/* ============================== TECHNIQUES ============================== */
const STATC = {decouverte:"var(--ink3)", drill:"var(--cardio)", sparring:"var(--tapis)"};
const techsFor = x => (DB.techs || []).filter(t => t.disc === "both" || t.disc === x.disc).sort((a, b) => a.updated < b.updated ? 1 : -1);
function goalCard(compact){
  const g = goalNow();
  if (!g) return compact ? `<button class="linkbtn" data-act="goal-new">Fixe-toi un objectif technique pour ce mois</button>` : `<div class="card"><h3 class="h3">Objectif du mois</h3><p class="small">Une technique précise à réussir en sparring ce mois-ci. Exemple : finir 3 triangles, passer 5 fois la demi-garde.</p><button class="btn sm" style="margin-top:10px" data-act="goal-new">${I.add}Fixer mon objectif</button></div>`;
  const h = goalHits(g), pct = clamp(h / g.target, 0, 1), done = h >= g.target;
  return `<div class="${compact ? "goal compact" : "card goal"}"><div class="row" style="justify-content:space-between;flex-wrap:nowrap;align-items:flex-start"><div><span class="eyebrow">Objectif de ${esc(pd(g.month + "-01").toLocaleDateString("fr-FR", {month:"long"}))}</span><b>${esc(g.text)}</b></div>${compact ? "" : `<button class="ibtn sm" data-act="goal-new" aria-label="Modifier l'objectif">${I.pencil}</button>`}</div>
    <div class="gbar"><i style="width:${(pct * 100).toFixed(0)}%"></i></div>
    <div class="row" style="justify-content:space-between;margin-top:8px"><span class="small" style="margin:0">${h} sur ${g.target}${done ? " · objectif atteint" : ""}${g.hits?.[today()] ? ` · ${g.hits[today()]} aujourd'hui` : ""}</span><button class="btn sm${done ? " sec" : ""}" data-act="goal-hit">${I.add}Réussi</button></div></div>`;
}
function beforeClass(x){
  const notes = lastNotes(x, 1), warm = S("avant-tapis") || sessions("mobilite").find(s => /tapis/i.test(s.name));
  return `<div class="card" style="margin-top:12px"><h3 class="h3">Avant ce cours</h3>
    ${warm ? `<button class="btn sm sec block" style="margin-top:10px" data-act="run" data-k="${warm.id}">${I.play}${esc(warm.name)} · ${phasesDur(mobPhases(warm))} min</button>` : ""}
    ${typeof jRevCard === "function" ? jRevCard("before") : ""}
    ${notes.length ? `<div class="bc-sec"><span class="eyebrow">Ta dernière note</span>${notes.map(l => `<div class="bc-n"><span class="small" style="margin:0">${esc(fmtDate(l.date))} · ${esc(S(l.kind).name)}</span>${l.notes ? `<p>${esc(l.notes)}</p>` : ""}${l.techs?.length ? `<p class="small" style="margin-top:2px">${esc(l.techs.map(techOf).filter(Boolean).map(t => t.n).join(", "))}</p>` : ""}</div>`).join("")}</div>` : `<p class="small">Tes notes des cours précédents s'afficheront ici, pour les relire avant de monter sur le tapis.</p>`}
    </div>`;
}
/* L'onglet École : accueil, cours, fiche, révision, import, analyse, techniques */
function renderEcole(){
  const s = state.sub;
  if (!s || s === "videos") return renderVideos();
  if (s === "revision") return renderRevision();
  if (s === "import") return renderImport();
  if (s === "analyse") return renderAnalyse();
  if (s === "biblio") return renderBiblio();
  if (s === "drill-new" && typeof renderDrillNew === "function") return renderDrillNew();
  if (s.startsWith("drill:") && typeof renderDrill === "function") return renderDrill(s.slice(6));
  if (s === "techniques") { if (typeof renderJeu === "function") { state.tab = "jeu"; state.sub = null; return render(); } return renderTechs(); }
  if (s === "quiz") return renderQuiz();
  if (s === "cartes") return renderCartes();
  if (s === "devine") return renderDevine();
  if (s.startsWith("edit:")) { const [, id, i] = s.split(":"); return renderEdit(id, i); }
  if (s.startsWith("video:")) { const [, id, ch] = s.split(":"); if (ch != null && ch !== "") { state.sub = `fiche:${id}:${ch}`; return renderFiche(id, ch); } return renderVideo(id); }
  if (s.startsWith("fiche:")) { const [, id, i] = s.split(":"); return renderFiche(id, i); }
  if (s.startsWith("carte:") && typeof renderCarte === "function") return renderCarte(s.slice(6));
  state.sub = null; return renderVideos();
}
function renderTechs(){
  const T = DB.techs || [], f = state.tf || "", L = T.filter(t => !f || t.pos === f || t.status === f);
  const byPos = CATALOG.POS.map(p => [p, L.filter(t => t.pos === p)]).filter(x => x[1].length);
  const n = k => T.filter(t => t.status === k).length;
  view().innerHTML = backTo(state.tab, state.tab === "ecole" ? "Dojo" : "Séances") + H("Mes techniques", "Range ce que tu apprends par position. Passe-les de découverte à drill, puis à réussie en sparring.") + `
  ${goalCard(false)}
  <div class="tiles" style="margin-top:10px">${Object.entries(CATALOG.STAT).map(([k, l]) => `<button class="tile tbtn" data-act="tf" data-v="${f === k ? "" : k}" aria-pressed="${f === k}"><span>${l}</span><b style="color:${STATC[k]}">${n(k)}</b></button>`).join("")}</div>
  <div class="chips" style="margin-top:12px"><button class="chip" data-act="tf" data-v="" aria-pressed="${!f}">Tout</button>${CATALOG.POS.map(p => `<button class="chip" data-act="tf" data-v="${p}" aria-pressed="${f === p}">${p}</button>`).join("")}</div>
  <button class="btn block" style="margin-top:12px" data-act="tech-new">${I.add}Nouvelle technique</button>
  ${byPos.length ? byPos.map(([p, ts]) => `<section class="sec"><h2>${esc(p)}</h2><div class="list">${ts.map(t => swipe(`<button class="li" data-act="tech-edit" data-k="${t.id}"><span class="ic" style="--k:${STATC[t.status]}">${t.status === "sparring" ? I.check : t.status === "drill" ? I.bolt : I.add}</span><span><b>${esc(t.n)}${t.review ? " ★" : ""}</b><span>${CATALOG.STAT[t.status]} · ${t.disc === "both" ? "kimono et no-gi" : t.disc === "nogi" ? "no-gi" : "kimono"}${t.video ? " · vidéo" : ""}</span></span><span class="chev">${I.chev}</span></button>`, "tech", t.id)).join("")}</div></section>`).join("") : `<p class="small" style="margin-top:16px">${T.length ? "Rien dans ce filtre." : "Ta bibliothèque est vide. Ajoute la technique vue au dernier cours."}</p>`}${typeof vkWorked === "function" ? vkWorked() : ""}`;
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

    <button class="btn block line" style="margin-top:8px;color:var(--warn)" data-act="del" data-v="tech" data-k="${t.id}">${I.trash}Supprimer</button>` : ""}`);
}
function goalSheet(){
  const g = goalNow();
  openSheet(`<h2>Objectif du mois</h2><p class="small">Une technique précise, à réussir en sparring contre quelqu'un qui résiste.</p>
    ${field("gq-t", "Objectif", g?.text || "", `maxlength="80" placeholder="Ex. : finir un triangle"`)}
    <div class="field" style="margin-top:12px"><label>Combien de fois ce mois-ci</label>${seg("goal-target", g?.target || 3, [[1,"1"],[3,"3"],[5,"5"],[10,"10"]])}</div>
    <button class="btn block" style="margin-top:14px" data-act="goal-save">Enregistrer</button>`);
  sheetState.goal = {target:g?.target || 3};
}

/* ---------- remplacement rapide ---------- */
function swapSheet(i){
  const x = cs(), plan = x.ex[i], c = cur(), now = exsToday(x, c)[i], alts = alternatives(plan, x).filter(e => e.id !== now.k);
  sheetState.swap = {i, perm:false};
  openSheet(`<h2>Remplacer ${esc(plan.n)}</h2><p class="small">Des exercices qui travaillent la même chose${P().equip !== "complete" ? " avec ton matériel" : ""}, sans ceux que tu évites ni ceux qui chargent une douleur.</p>
    <div class="field" style="margin-top:10px">${seg("swap-perm", 0, [[0,"Juste aujourd'hui"],[1,"Pour de bon"]])}</div>
    <div class="list" style="margin-top:10px">${alts.map(e => `<button class="li" data-act="swap-go" data-k="${e.id}"><span class="ic" style="--k:var(--salle)">${I.swap}</span><span><b>${esc(e.n)}</b><span>${esc(CATALOG.GROUPS[e.g])} · ${e.s} × ${e.r[0] === e.r[1] ? e.r[0] : e.r[0] + "-" + e.r[1]}</span></span><span class="chev">${I.chev}</span></button>`).join("") || `<p class="small" style="padding:14px">Pas d'équivalent évident dans le catalogue.</p>`}</div>
    ${now.from ? `<button class="btn block sec" style="margin-top:10px" data-act="swap-undo">Revenir à ${esc(plan.n)}</button>` : ""}
    <button class="btn block line" style="margin-top:10px" data-act="swap-all">${I.search}Tout le catalogue</button>`);
}

/* ============================== CALENDRIER, TAPIS, PROFIL ATHLÈTE ============================== */
function calCard(){
  const off = state.calM || 0, t = new Date(), m0 = new Date(t.getFullYear(), t.getMonth() + off, 1), y = m0.getFullYear(), mo = m0.getMonth();
  const first = ds(m0), nDays = new Date(y, mo + 1, 0).getDate(), lead = (m0.getDay() + 6) % 7, byDay = {};
  allLogs().forEach(l => { const s = S(l.kind); if (!s || !l.date.startsWith(first.slice(0, 7))) return; if (s.type === "salle" ? !logLoad(l) : s.type === "mobilite" ? !l.done : !logLoad(l)) return; (byDay[l.date] ||= []).push(colOf(s)); });
  const n = Object.values(byDay).reduce((a, v) => a + v.length, 0), mm = matMin(first, ds(new Date(y, mo, nDays)));
  const cells = Array.from({length:lead}, () => `<span></span>`).concat(Array.from({length:nDays}, (_, i) => { const d = ds(new Date(y, mo, i + 1)), c = byDay[d] || []; return `<span class="${d === today() ? "on" : ""}${c.length ? " has" : ""}"><b>${i + 1}</b><i>${c.slice(0, 3).map(k => `<em style="--k:${k}"></em>`).join("")}</i></span>`; }));
  return `<section class="sec"><div class="card"><div class="row" style="justify-content:space-between;flex-wrap:nowrap"><button class="ibtn sm" data-act="cal" data-v="-1" aria-label="Mois précédent">${I.back}</button><h3 class="h3" style="text-transform:capitalize">${esc(m0.toLocaleDateString("fr-FR", {month:"long", year:"numeric"}))}</h3><button class="ibtn sm" data-act="cal" data-v="1" aria-label="Mois suivant"${off >= 0 ? " disabled" : ""}>${I.chev}</button></div>
    <div class="cal"><span class="h">L</span><span class="h">M</span><span class="h">M</span><span class="h">J</span><span class="h">V</span><span class="h">S</span><span class="h">D</span>${cells.join("")}</div>
    <p class="small">${n} séance${n > 1 ? "s" : ""} ce mois-ci · ${f1(mm / 60).replace(",0", "")} h de tapis</p></div></section>`;
}
function matCard(){
  const p = P(), b = BELTS[p.belt] || BELTS.blanche, since = p.beltDate || null, h = matMin(since) / 60 + (since ? 0 : num(p.matBefore) || 0), tot = matMin() / 60 + (num(p.matBefore) || 0);
  const months = [5,4,3,2,1,0].map(k => { const t = new Date(), a = new Date(t.getFullYear(), t.getMonth() - k, 1), z = new Date(t.getFullYear(), t.getMonth() - k + 1, 0); return [a, matMin(ds(a), ds(z)) / 60]; });
  const mx = Math.max(1, ...months.map(m => m[1]));
  return `<section class="sec"><div class="card"><div class="row" style="flex-wrap:nowrap;gap:12px"><span class="beltbar" style="--k:${b[1]}"></span><div><h3 class="h3">Ceinture ${b[0].toLowerCase()}</h3><p class="small" style="margin:0">${since ? "depuis le " + esc(fmtDate(since, {day:"numeric", month:"long", year:"numeric"})) : "Indique la date d'obtention dans Profil"}</p></div></div>
    ${!tot ? `<p class="small pg-e">Tes heures de tapis s'additionnent ici à chaque cours noté.</p></div></section>` : ""}${!tot ? "" : `<div class="tiles">${since ? `<div class="tile"><span>Depuis la ceinture</span><b>${f1(h).replace(",0", "")}<small> h</small></b></div>` : ""}<div class="tile"><span>${since ? "Au total" : "Heures de tapis"}</span><b>${f1(tot).replace(",0", "")}<small> h</small></b></div><div class="tile"><span>Ce mois</span><b>${f1(months[5][1]).replace(",0", "")}<small> h</small></b></div></div>
    <div class="mbars">${months.map(([a, v]) => `<span><i style="height:${(v / mx * 100).toFixed(0)}%"></i><b>${esc(a.toLocaleDateString("fr-FR", {month:"short"}).replace(".", ""))}</b></span>`).join("")}</div></div></section>`}`;
}
function radar(vals, prev, W){
  const R = Math.min(110, W / 2 - 50), cx = W / 2, cy = R + 24, n = TESTS.length, pt = (i, r) => [cx + Math.sin(i / n * 2 * Math.PI) * r, cy - Math.cos(i / n * 2 * Math.PI) * r];
  const poly = v => TESTS.map(([k], i) => pt(i, R * Math.min(1, testScore(k, v[k])) ).map(z => z.toFixed(1)).join(",")).join(" ");
  const grid = [.25,.5,.75,1].map(f => `<polygon points="${TESTS.map((_, i) => pt(i, R * f).map(z => z.toFixed(1)).join(",")).join(" ")}" fill="none" stroke="var(--line)"/>`).join("");
  const labels = TESTS.map(([k, n_], i) => { const [x, y] = pt(i, R + 16); return `<text x="${x.toFixed(1)}" y="${(y + 4).toFixed(1)}" text-anchor="${x < cx - 5 ? "end" : x > cx + 5 ? "start" : "middle"}">${n_}</text>`; }).join("");
  return `<svg class="chart" width="${W}" height="${2 * R + 48}" viewBox="0 0 ${W} ${2 * R + 48}" role="img" aria-label="Profil athlète">${grid}${prev ? `<polygon points="${poly(prev)}" fill="none" stroke="var(--ink3)" stroke-dasharray="4 3" stroke-width="1.5"/>` : ""}<polygon class="radar-in" points="${poly(vals)}" fill="var(--c)" fill-opacity=".18" stroke="var(--c)" stroke-width="2"/>${labels}</svg>`;
}
function athleteCard(){
  const L = (DB.tests || []).slice().sort((a, b) => a.date < b.date ? 1 : -1), t = L[0], pv = L[1];
  if (!t) return `<section class="sec"><div class="card"><h3 class="h3">Profil athlète</h3><p class="small">Tous les 3 mois : tractions, suspension et saut, plus ta force calculée depuis tes séances. Tu vois ce qui progresse et ce qui stagne.</p><button class="btn sm" style="margin-top:10px" data-act="tests">Faire mes premiers tests</button></div></section>`;
  const due = 90 - dayDiff(today(), t.date);
  return `<section class="sec"><div class="card"><div class="row" style="justify-content:space-between"><h3 class="h3">Profil athlète</h3><span class="small" style="margin:0">${esc(fmtDate(t.date, {day:"numeric", month:"short", year:"numeric"}))}</span></div>
    ${radar(t, pv, chartW())}
    ${pv ? `<div class="legend"><span><i style="--k:var(--c)"></i>Derniers tests</span><span><i style="--k:var(--ink3)"></i>Précédents</span></div>` : ""}
    <div class="kv" style="margin-top:10px">${TESTS.map(([k, n_, d, u]) => `<div><span>${n_}</span><b>${t[k] != null ? fk(t[k]) + " " + u : "–"}${pv && pv[k] != null && t[k] != null ? ` <small style="color:${t[k] > pv[k] ? "var(--green-t)" : t[k] < pv[k] ? "var(--warn)" : "var(--ink3)"}">${t[k] > pv[k] ? "↑" : t[k] < pv[k] ? "↓" : "="}</small>` : ""}</b></div>`).join("")}</div>
    <p class="small">Le bord du radar correspond à un très bon niveau pour un grappler${P().sex === "f" ? "" : ""}. ${due > 0 ? `Prochains tests dans ${due} jours.` : "C'est le moment de refaire les tests."}</p>
    <button class="btn sm sec block" style="margin-top:10px" data-act="tests">${due > 0 ? "Refaire maintenant" : "Faire les tests"}</button></div></section>`;
}
function testsSheet(){
  const a = autoTests();
  openSheet(`<h2>Tests athlète</h2><p class="small">Après un échauffement, au début ou à la fin d'une séance. Laisse vide ce que tu ne fais pas.</p>
    <div style="display:flex;flex-direction:column;gap:12px;margin-top:12px">${TESTS.slice(0, 3).map(([k, n_, d, u]) => `<div>${field("ts-" + k, n_, "", `inputmode="decimal"`, u)}<p class="small" style="margin-top:4px">${esc(d)}</p></div>`).join("")}</div>
    <div class="kv" style="margin-top:12px">${TESTS.slice(3).map(([k, n_, d, u]) => `<div><span>${n_} (calculé)</span><b>${a[k] != null ? fk(a[k]) + " " + u : "pas assez de séances"}</b></div>`).join("")}</div>
    <button class="btn block" style="margin-top:14px" data-act="tests-save">Enregistrer</button>`);
}

/* ============================== BILAN DU MOIS, PARTAGE ============================== */
/* 2.66 : rappel de sauvegarde. Avec tes propres cours, la sauvegarde complète (vidéos, images, sources) tous les 30 jours :
   ils ne sont que sur ce téléphone. Sinon la sauvegarde simple tous les 21 jours (l'app iPhone la fait seule chaque jour).
   Pas le premier jour : on laisse 14 jours après le premier cours. « Plus tard » : une semaine. */
function backupNeed(){
  const M = DB.meta, D = 864e5, now = Date.now(); if (M.bakLater && now < M.bakLater) return null;
  if (myCourses().length) { if (!M.bakFrom) { M.bakFrom = now; persist(); }
    if (!M.lastFull ? now - M.bakFrom > 14 * D : now - M.lastFull > 30 * D) return "full"; }
  if (Object.keys(DB.logs).length >= 8 && (!M.lastBackup || now - M.lastBackup > 21 * D)) return "plain";
  return null;
}
const backupDue = () => !!backupNeed();
function backupCard(){
  const k = backupNeed(); if (!k) return ""; const d = t => Math.floor((Date.now() - t) / 864e5), M = DB.meta;
  return `<div class="note bak"><b>Sauvegarde :</b> ${k === "full" ? `tes cours, leurs vidéos et leurs images ne sont que sur ce téléphone${M.lastFull ? ` (dernière sauvegarde complète il y a ${d(M.lastFull)} jours)` : ""}. Une sauvegarde complète les met à l'abri : garde le fichier dans iCloud Drive.`
      : `${M.lastBackup ? `la dernière date de ${d(M.lastBackup)} jours` : "tu n'en as jamais fait"}. Un fichier dans iCloud, dix secondes.`}
    <div class="bak-b"><button class="btn sm" data-act="${k === "full" ? "export-full" : "export"}">Sauvegarder</button><button class="btn sm line" data-act="bak-later">Plus tard</button></div></div>`;
}
function monthSheet(off = 0){
  const r = monthReport(off); state.monthOff = off;
  openSheet(`<div class="row" style="justify-content:space-between;flex-wrap:nowrap"><button class="ibtn sm" data-act="month" data-v="${off - 1}" aria-label="Mois précédent">${I.back}</button><h2 style="text-transform:capitalize">${esc(r.label)}</h2><button class="ibtn sm" data-act="month" data-v="${off + 1}" aria-label="Mois suivant"${off >= 0 ? " disabled" : ""}>${I.chev}</button></div>
    <div class="tiles"><div class="tile"><span>Salle</span><b>${r.salle}</b></div><div class="tile"><span>Tapis</span><b>${r.tapis}<small> · ${f1(r.matH).replace(",0", "")} h</small></b></div><div class="tile"><span>Cardio</span><b>${r.cardio}</b></div></div>
    <div class="card" style="margin-top:10px"><div class="kv">${[["Charge totale", n0(r.load) + " UA"], ["Intensité au tapis", r.rpe != null ? f1(r.rpe) + " / 10" : "–"], ["Poids", r.wa != null ? f1(r.wa) + " → " + f1(r.wz) + " kg" : "–"], ["Exercices en progrès", String(r.up)], ["Réussies en sparring", r.techs.length ? r.techs.join(", ") : "–"], ...(r.goal ? [["Objectif du mois", r.goal]] : []), ...(r.pains.length ? [["Douleurs", r.pains.join(", ")]] : [])].map(([a, b]) => `<div><span>${a}</span><b>${esc(b)}</b></div>`).join("")}</div></div>
    <button class="btn block sm sec" style="margin-top:12px" data-act="month-copy">${I.copy}Copier le bilan</button>
    <p class="small">Copier : pour l'envoyer à ton coach.</p>`);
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
