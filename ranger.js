/* ============================== RANGER DU DOIGT (2.146) ==============================
   Un seul geste pour tout ce qui a un ordre ou un jour : les exercices d'une séance, les blocs d'un cardio, les séances d'une journée,
   celles d'une semaine. Trois parties :
   1. le geste (rg…) : une zone [data-rg="nom"] contient des listes [data-rgl="clé"], qui contiennent des lignes [data-rgi="id"].
      La poignée (.rg-h) se tire tout de suite ; dans une zone [data-rg-long], la ligne se tire de partout après un appui maintenu
      (à la souris, tout de suite). La ligne suit le doigt, les autres s'écartent, la page défile au bord ; au clavier, les flèches.
      RGZ[nom].drop(id, de, vers, place, ids) range pour de vrai, RGZ[nom].ok(id, vers, de) refuse une liste ;
   2. la semaine type (DB.week) et ce qui change une seule fois (DB.dec, voir idsOn dans core.js) ;
   3. modifier une séance de salle : la page, la fiche d'un exercice, le catalogue. */
"use strict";

/* ---------- 1. Le geste ---------- */
const RG = {el:null, w:null}, RGZ = {};
const rgItems = l => [...l.children].filter(n => n.hasAttribute("data-rgi"));
const rgIds = l => rgItems(l).map(n => n.dataset.rgi);
const rgLists = (z, Z, id, from) => [...z.querySelectorAll("[data-rgl]")].filter(l => l === from || !Z.ok || Z.ok(id, l.dataset.rgl, from.dataset.rgl));
/* La place d'un bloc dans la zone, sans tenir compte des mouvements en cours (offsetTop ignore les transformations) */
function rgBox(n){ let x = 0, y = 0; for (let e = n; e && e !== RG.z; e = e.offsetParent) { x += e.offsetLeft; y += e.offsetTop; } return {x, y, w:n.offsetWidth, h:n.offsetHeight}; }

function rgWaitOff(){ if (RG.w) clearTimeout(RG.w.t); RG.w = null; }
function rgWait(t, x, y, touch){
  rgWaitOff(); if (RG.el) return;
  const it = t.closest?.("[data-rgi]"), z = it?.closest("[data-rg]"); if (!z || !RGZ[z.dataset.rg]) return;
  const h = !!t.closest(".rg-h"); if (!h && !z.hasAttribute("data-rg-long")) return;
  RG.w = {it, h, touch, x, y, cx:x, cy:y, t:touch ? setTimeout(rgLift, h ? 150 : 300) : 0};
}
/* Le doigt bouge avant que la ligne soit prise : sur la poignée, on la prend ; ailleurs, c'est la page qu'on fait défiler */
function rgWaitMove(x, y){
  const w = RG.w, d = Math.hypot(x - w.x, y - w.y); w.cx = x; w.cy = y;
  if (w.touch && !w.h) { if (d > 9) rgWaitOff(); } else if (d > (w.touch ? 3 : 5)) rgLift();
}
function rgLift(){
  const w = RG.w; rgWaitOff(); if (!w?.it.isConnected) return;
  const it = w.it, z = it.closest("[data-rg]"), Z = z && RGZ[z.dataset.rg], from = it.closest("[data-rgl]"); if (!Z || !from) return;
  /* les autres gestes lâchent prise : retour au bord, ligne qui glisse, feuille, retour au toucher */
  prsOff(); swp.el = null; EDG.b = null; SHD.el = null; $("#toast")?.remove();
  const r = it.getBoundingClientRect(), b = z.getBoundingClientRect(), id = it.dataset.rgi, f = it.cloneNode(true), L = [...z.querySelectorAll("[data-rgl]")], free = rgLists(z, Z, id, from);
  [f, ...f.querySelectorAll("*")].forEach(n => ["data-rgi", "data-act", "id"].forEach(a => n.removeAttribute(a)));
  /* la copie garde l'allure qu'elle a dans son jour : deux boîtes sans existence propre portent les mêmes classes */
  const box = [from.closest("[data-rgs]"), from].reduce((p, n) => { const d = document.createElement("div"); d.className = (n?.className || "").replace(/\b(av|now)\b/g, ""); d.style.display = "contents"; p?.append(d); return d; }, null), top = box.parentNode || box; box.append(f);
  f.classList.add("rg-fly"); f.setAttribute("aria-hidden", "true"); f.inert = true; f.style.width = r.width + "px"; f.style.height = r.height + "px";
  L.forEach(l => (l.closest("[data-rgs]") || l).classList.toggle("rg-no", !free.includes(l)));
  const B = L.map(l => (l.closest("[data-rgs]") || l).getBoundingClientRect());
  Object.assign(RG, {el:it, f, box:top, z, Z, id, from, i0:rgItems(from).indexOf(it), home:[it.parentNode, it.nextSibling], free, dx:w.x - r.left, dy:w.y - r.top, x:w.cx, y:w.cy, y0:w.y, w0:r.width, h:r.height, left:r.left - b.left,
    /* des listes côte à côte (les jours, sur PC) : la ligne suit aussi à gauche et à droite */
    side:B.some(a => B.some(c => Math.abs(a.left - c.left) > 40 && Math.abs(a.top - c.top) < 20)), dirty:true, end:false, again:false});
  it.classList.add("rg-gap"); z.classList.add("rg-act"); z.append(top); document.body.classList.add("rg-on"); hap("set"); rgLoop();
}
function rgLoop(){
  if (!RG.el || RG.end) return;
  const sc = scroller(), H = innerHeight, top = 90, bot = PC() ? 70 : 150;
  /* au bord de l'écran, la page défile ; pas tant que le doigt n'est pas parti dans ce sens */
  const v = RG.y < top && RG.y < RG.y0 - 6 ? (RG.y - top) / top : RG.y > H - bot && RG.y > RG.y0 + 6 ? (RG.y - H + bot) / bot : 0;
  if (v) { const s = sc.scrollTop; sc.scrollTop = s + Math.sign(v) * Math.max(1, Math.min(1, Math.abs(v)) ** 1.6 * 14); if (sc.scrollTop !== s) RG.dirty = true; }
  if (RG.dirty) { RG.dirty = false; rgFly(); rgSlot(); }
  RG.raf = requestAnimationFrame(rgLoop);
}
function rgFly(){
  const b = RG.z.getBoundingClientRect(); RG.px = RG.x - b.left;
  RG.fx = RG.side ? RG.px - RG.dx : RG.left; RG.fy = clamp(RG.y - RG.dy - b.top, -24, RG.z.offsetHeight - RG.h + 24);
  RG.f.style.transform = `translate(${RG.fx.toFixed(1)}px,${RG.fy.toFixed(1)}px) scale(1.02)`;
}
/* Où elle tomberait : la liste sous le doigt, puis la première ligne dont le milieu est plus bas */
function rgSlot(){
  const cy = RG.fy + RG.h / 2; let l = null, best = Infinity;
  for (const n of RG.free) { const b = rgBox(n.closest("[data-rgs]") || n), dx = RG.side ? Math.max(b.x - RG.px, RG.px - b.x - b.w, 0) : 0, dy = Math.max(b.y - cy, cy - b.y - b.h, 0), d = dx * 3 + dy; if (d < best) { best = d; l = n; } }
  if (!l) return;
  const L = rgItems(l).filter(n => n !== RG.el), next = L.find(n => { const b = rgBox(n); return cy < b.y + b.h / 2; }) || null, was = rgItems(RG.el.parentNode), after = was[was.indexOf(RG.el) + 1] || null;
  if (RG.el.parentNode === l && after === next) return;
  rgFlip(() => { if (next) l.insertBefore(RG.el, next); else if (L.length) L[L.length - 1].after(RG.el); else l.append(RG.el); });
  RG.z.querySelectorAll(".rg-in").forEach(n => n.classList.remove("rg-in")); if (l !== RG.from) (l.closest("[data-rgs]") || l).classList.add("rg-in");
  hap("tick");
}
/* Les blocs déplacés glissent vers leur nouvelle place au lieu de sauter. Une ligne ne compte que son mouvement dans son bloc. */
function rgFlip(fn){
  const U = [...RG.z.querySelectorAll("[data-rgs],[data-rgi]")].filter(n => n !== RG.el), A = U.map(n => n.getBoundingClientRect());
  fn(); if (calm()) return;
  U.forEach(n => n.rgA?.cancel());
  const D = new Map(U.map((n, i) => { const b = n.getBoundingClientRect(); return [n, [A[i].left - b.left, A[i].top - b.top]]; }));
  D.forEach(([x, y], n) => { const p = D.get(n.parentElement.closest("[data-rgs]")); if (p) { x -= p[0]; y -= p[1]; } if (Math.abs(x) + Math.abs(y) > .5) n.rgA = n.animate([{transform:`translate(${x}px,${y}px)`}, {transform:"none"}], {duration:190, easing:"cubic-bezier(.2,.8,.2,1)"}); });
}
function rgDrop(){
  rgWaitOff(); if (!RG.el || RG.end) return; RG.end = true; cancelAnimationFrame(RG.raf); swp.block = Date.now(); /* le clic qui suit n'ouvre rien */
  const {el, f, Z, id, from, i0, again} = RG, to = el.closest("[data-rgl]"), ids = rgIds(to), i = ids.indexOf(id), moved = to !== from || i !== i0, b = rgBox(el), a = [from.dataset.rgl, to.dataset.rgl];
  let done = false; const fin = () => { if (done) return; done = true; rgClear(); if (moved) { hap("soft"); Z.drop(id, a[0], a[1], i, ids); } else if (again || RG.again) render(); };
  if (calm()) return fin();
  f.animate([{transform:f.style.transform}, {transform:`translate(${b.x}px,${b.y}px)`}], {duration:170, easing:"cubic-bezier(.2,.8,.2,1)", fill:"forwards"}).onfinish = fin; setTimeout(fin, 320);
}
function rgAbort(){ rgWaitOff(); if (!RG.el || RG.end) return; cancelAnimationFrame(RG.raf); const [p, n] = RG.home, again = RG.again; p.insertBefore(RG.el, n?.parentNode === p ? n : null); rgClear(); if (again) render(); }
function rgClear(){
  RG.box.remove(); RG.el.classList.remove("rg-gap"); RG.z.classList.remove("rg-act"); RG.z.querySelectorAll(".rg-in,.rg-no").forEach(n => n.classList.remove("rg-in", "rg-no"));
  document.body.classList.remove("rg-on"); RG.el = null; RG.end = false; swp.block = Date.now();
}
/* Au clavier, sur la poignée : haut et bas dans la liste puis d'un jour à l'autre, gauche et droite d'un jour à l'autre */
function rgKey(h, key){
  const it = h.closest("[data-rgi]"), z = it?.closest("[data-rg]"), Z = z && RGZ[z.dataset.rg]; if (!Z) return;
  const id = it.dataset.rgi, from = it.closest("[data-rgl]"), L = rgLists(z, Z, id, from), c = L.indexOf(from), ids = rgIds(from), i = ids.indexOf(id); let n = c, j = i;
  if (key === "ArrowUp") { if (i) j--; else { n--; j = 1e3; } } else if (key === "ArrowDown") { if (i < ids.length - 1) j++; else { n++; j = 0; } } else n += key === "ArrowRight" ? 1 : -1;
  if (!L[n]) return; const to = L[n].dataset.rgl, R = rgIds(L[n]).filter(k => k !== id); R.splice(j, 0, id);
  Z.drop(id, from.dataset.rgl, to, R.indexOf(id), R);
  const l = [...document.querySelectorAll(`[data-rg="${z.dataset.rg}"] [data-rgl]`)].find(x => x.dataset.rgl === to); (l && rgItems(l).find(x => x.dataset.rgi === id))?.querySelector(".rg-h")?.focus();
}
/* touchmove doit pouvoir bloquer le défilement : l'écouteur est posé sur les zones seulement, pas sur toute l'app */
function rgAfter(){ document.querySelectorAll("#view [data-rg]").forEach(z => { if (z.rgOn) return; z.rgOn = true; z.addEventListener("touchmove", e => {
  const t = e.touches[0]; if (RG.el) { RG.x = t.clientX; RG.y = t.clientY; RG.dirty = true; } else if (RG.w) { const h = RG.w.h; rgWaitMove(t.clientX, t.clientY); if (!h && !RG.el) return; } else return;
  if (e.cancelable) e.preventDefault(); e.stopPropagation(); }, {passive:false}); }); }
document.addEventListener("touchstart", e => { if (e.touches.length > 1) { rgAbort(); return; } const t = e.touches[0]; rgWait(e.target, t.clientX, t.clientY, true); }, {passive:true});
document.addEventListener("touchend", e => { if (RG.el) { if (e.cancelable) e.preventDefault(); rgDrop(); } else rgWaitOff(); }, {passive:false});
document.addEventListener("touchcancel", rgAbort, {passive:true});
document.addEventListener("pointerdown", e => { if (e.pointerType === "mouse" && !e.button) rgWait(e.target, e.clientX, e.clientY, false); });
document.addEventListener("pointermove", e => { if (e.pointerType !== "mouse") return; if (RG.el) { RG.x = e.clientX; RG.y = e.clientY; RG.dirty = true; } else if (RG.w) rgWaitMove(e.clientX, e.clientY); });
document.addEventListener("pointerup", e => { if (e.pointerType !== "mouse") return; if (RG.el) rgDrop(); else rgWaitOff(); });
document.addEventListener("visibilitychange", () => { if (document.hidden) rgAbort(); });
document.addEventListener("contextmenu", e => { if (RG.el || RG.w?.touch) e.preventDefault(); }); /* Android : l'appui long n'ouvre pas de menu */
document.addEventListener("keydown", e => {
  if (RG.el && e.key === "Escape") { e.preventDefault(); e.stopPropagation(); return rgAbort(); }
  const h = /^Arrow/.test(e.key) && e.target.closest?.(".rg-h"); if (h) { e.preventDefault(); e.stopPropagation(); rgKey(h, e.key); }
}, true);

/* La poignée ouvre la même chose que la ligne quand on la touche sans la tirer */
const rgGrip = (act, n, i, tot) => `<button class="rg-h" ${act} aria-label="Déplacer ${esc(n)}${tot > 1 ? `, ${i + 1} sur ${tot}` : ""}">${I.grip}</button>`;
const rgRow = (id, act, n, small, col, i, tot, cls = "", ic = "") => `<div class="rg-r${cls}" data-rgi="${esc(id)}"${col ? ` style="--k:${col}" data-kc` : ""}><button class="rg-m${ic ? " co-rm" : ""}" ${act}>${ic}<span><b>${esc(n)}</b>${small ? `<small>${small}</small>` : ""}</span></button>${rgGrip(act, n, i, tot)}</div>`;

/* ---------- 2. Les jours ---------- */
const decCap = t => t.charAt(0).toUpperCase() + t.slice(1);
const decJour = d => { const n = dayDiff(d, today()); return !n ? "aujourd'hui" : n === 1 ? "demain" : n === -1 ? "hier" : n > 1 && n < 7 ? DAYN[pd(d).getDay()].toLowerCase() : fmtDate(d, {weekday:"long", day:"numeric", month:"long"}); };
const decJours = id => dowsOf(id).map(d => DAYN[d].toLowerCase()).join(", ");
/* Faite, même en partie : une séance de salle arrêtée en route n'est pas « pas faite » */
const decFait = (s, d) => { const l = getLog(d, s.id); return !!l && (s.type === "salle" ? Object.values(l.sets || {}).some(A => (A || []).some(x => x?.done)) : sessDone(s, d)); };
/* Rien à remplir : une séance de salle ou de cardio pas faite le jour prévu, mais faite un autre jour de la même semaine, c'est la même séance,
   décalée. Ce que Tako a rapproché (au) se défait tout seul si la séance est effacée. */
function decAuto(){
  const t = today(), lun = mondayOf(addDays(t, -7)); let n = false;
  Object.entries(DB.dec || {}).forEach(([d, z]) => Object.entries(z.au || {}).forEach(([id, from]) => { if (S(id) && !decFait(S(id), d)) { decMove(id, d, from); n = true; } }));
  const L = sessions().filter(s => (s.type === "salle" || s.type === "cardio") && dowsOf(s.id).length < 7);
  if (L.length) for (let d = lun; d <= t; d = addDays(d, 1)) L.forEach(s => {
    if (idsOn(d).includes(s.id) || !decFait(s, d)) return;
    const W = Array.from({length:7}, (_, i) => addDays(mondayOf(d), i)).filter(x => x !== d && idsOn(x).includes(s.id)), libre = x => !decFait(s, x);
    /* d'abord un jour passé où elle a manqué, le plus proche ; sinon la suivante, si elle n'est prévue qu'une fois dans la semaine */
    const from = W.filter(x => x < d && libre(x)).pop() || (W.length === 1 && W[0] > d && libre(W[0]) ? W[0] : null); if (!from) return;
    decMove(s.id, from, d); const z = DB.dec[d] ||= {}; (z.au ||= {})[s.id] = from; n = true; });
  if (n) persist(); return n;
}
/* D'où part une séance qu'on veut décaler : le jour où on l'a ouverte dans la semaine, sinon aujourd'hui, sinon le prochain jour où elle est prévue */
function decFrom(id){
  const f = state.forD || state.day; if (f && idsOn(f).includes(id)) return f;
  for (let i = 0; i < 7; i++) { const d = addDays(today(), i); if (idsOn(d).includes(id) && !decFait(S(id), d)) return d; } return null;
}
function decTo(id, from, to, ids){
  const s = S(id), undo = decMove(id, from || null, to || null, ids); if (!s) return;
  if (from && state.day === from) { state.day = null; state.dayVia = false; } state.forD = to && to > today() ? to : null;
  render(); toast(to ? `${s.name} : ${decJour(to)}, cette fois seulement.` : `${s.name} : pas cette fois.`, "Annuler", () => { undo(); render(); });
}
/* L'ordre d'une journée : pour ce jour-là, et d'un toucher pour tous les mêmes jours de la semaine */
function decOrdre(id, d, ids){
  const L = rgPut(idsOn(d), id, ids), dow = pd(d).getDay(); decSet(d, L); persist(); render();
  toast(`Ordre changé pour ${decJour(d)}.`, `Tous les ${DAYN[dow].toLowerCase()}s`, () => { const W = dayIds(dow); DB.week[dow] = [...L.filter(x => W.includes(x)), ...W.filter(x => !L.includes(x))]; decSet(d, L); persist(); render(); toast(`Ce sera l'ordre de tous les ${DAYN[dow].toLowerCase()}s.`); });
}
const decDrop = (id, from, to, i, ids) => from === to ? from < today() ? render() : decOrdre(id, from, ids) : decTo(id, from, to, ids);
RGZ.jour = {ok:(id, to) => !idsOn(to).includes(id), drop:decDrop};
RGZ.cette = {ok:(id, to) => to >= today() && !compOn(to) && !idsOn(to).includes(id), drop:decDrop};

/* « Un autre jour » : le bouton, et la semaine qui vient avec ce qui y est déjà */
function decBtn(x, cls = "ibtn"){ const f = decFrom(x.id); return daily(x.id) || pastDay() && decFait(x, wday()) || !f && decFait(x, today()) ? "" : `<button class="${cls}" data-act="dec-open" data-k="${x.id}"${f ? ` data-d="${f}"` : ""} aria-label="${f ? "La faire un autre jour" : "Choisir un jour"}">${I.jour}</button>`; }
function decSheet(id, from){
  const s = S(id), t = today(); if (!s) return;
  const row = d => { const on = idsOn(d).includes(id) || compOn(d), ici = d === from, L = sessOn(d).filter(z => z.id !== id && !daily(z.id));
    return `<button class="li noic dc-r" ${on ? `disabled${ici ? ' aria-current="true"' : ""}` : `data-act="dec-to" data-k="${id}" data-from="${from || ""}" data-d="${d}"`}><span><b>${decCap(decJour(d))}</b><span>${esc(compOn(d) ? "Compétition" : on && !ici ? "Déjà prévue ce jour-là" : L.map(z => z.name).join(", ") || "Repos")}</span></span>${ici ? `<span class="chev"><span class="okmark">${I.check}</span></span>` : ""}</button>`; };
  openSheet(`<h2>${esc(s.name)}, quand ?</h2><div class="list" style="margin-top:12px">${Array.from({length:7}, (_, i) => row(addDays(t, i))).join("")}</div>
    ${from ? `<button class="btn block sec" style="margin-top:10px" data-act="dec-to" data-k="${id}" data-from="${from}" data-d="">Pas cette fois</button>` : ""}
    <p class="small" style="margin-top:12px">Ça ne change que cette fois. <button class="linkbtn" data-act="go" data-tab="seances" data-sub="semaine">Changer toutes les semaines</button></p>`);
}
/* Une séance qu'on vient de créer : le message mène tout droit à ses jours */
const joursToast = (m, id) => dowsOf(id).length ? toast(m) : toast(m, "Choisir ses jours", () => typeSheet(id), 8000);
/* La séance de salle prévue hier et pas faite : une ligne sous la journée, et un bouton pour la caser. Rien à répondre, elle s'efface demain. */
function decHier(){
  const t = today(), h = addDays(t, -1); if (!allLogs().some(l => l.date >= addDays(t, -28) && SL(l)?.type === "salle")) return null;
  const s = sessOn(h).find(s => s.type === "salle" && !decFait(s, h) && !getLog(t, s.id) && !idsOn(t).includes(s.id)); if (!s) return null;
  const ici = !sessOn(t).some(z => z.type === "salle");
  return {s, b:`<div class="mt-b"><button class="btn sm sec" data-act="${ici ? "dec-to" : "dec-open"}" data-k="${s.id}" data-from="${h}" data-d="${ici ? t : h}">${ici ? "La faire aujourd'hui" : "La faire un autre jour"}</button></div>`};
}

/* Réorganiser sa journée, depuis Aujourd'hui : l'ordre, ou une séance posée sur demain */
function rangeJour(){
  const t = today(), jour = (d, h) => { const L = sessOn(d).filter(s => d === t || !daily(s.id)), M = L.filter(s => !decFait(s, d));
    return `<section class="rg-b" data-rgs><h2>${h}</h2><div class="rg-l" data-rgl="${d}">${L.filter(s => decFait(s, d)).map(s => `<div class="rg-r ok" style="--k:${colOf(s)}"><span class="rg-m"><i aria-hidden="true"></i><span><b>${esc(s.name)}</b></span></span><span class="okmark">${I.check}</span></div>`).join("")}${M.map((s, i) => rgRow(s.id, `data-act="dec-open" data-k="${s.id}" data-d="${d}"`, s.name, esc(subOf(s)), s.col ? colOf(s) : "", i, M.length)).join("")}<p class="rg-v">${d === t ? "Plus rien" : "Repos"}</p></div></section>`; };
  return `<div class="rg-z" data-rg="jour">${jour(t, "Aujourd'hui")}${jour(addDays(t, 1), "Demain")}</div>
    <p class="small rg-n">Glisse une séance pour changer l'ordre ou la poser sur demain. Un toucher propose les autres jours.</p><button class="btn block sec" data-act="day-ord">Terminé</button>`;
}

/* ---------- Ta semaine type : l'agenda, en mode réglage ---------- */
const rgDots = id => `<div class="rg-dj" role="group" aria-label="Ses jours">${ORDER.map(d => `<button data-act="wk-tog" data-d="${d}" data-k="${id}" aria-pressed="${dayIds(d).includes(id)}" aria-label="${DAYN[d]}">${DAYN[d].slice(0, 1)}</button>`).join("")}</div>`;
function renderSemaine(){
  const all = DB.order.map(S).filter(Boolean), each = all.filter(s => daily(s.id)), hors = all.filter(s => !dowsOf(s.id).length), W = weekWarnings(true), R = ORDER.filter(isRest).map(d => DAYN[d].toLowerCase());
  const n = k => ORDER.reduce((a, d) => a + daySess(d).filter(s => s.type === k).length, 0), dit = [["combat", "cours", "cours"], ["salle", "séance de salle", "séances de salle"], ["cardio", "cardio", "cardios"]].map(([k, a, b]) => [n(k), a, b]).filter(z => z[0]).map(([c, a, b]) => `${c} ${c > 1 ? b : a}`);
  const row = (s, d, i, tot) => rgRow(s.id, `data-act="rg-sess" data-k="${s.id}"`, s.name, "", s.col ? colOf(s) : "", i, tot);
  const jour = d => { const L = daySess(d).filter(s => !daily(s.id)), m = L.reduce((a, s) => a + (num(s.dur) || 0), 0), N = DAYN[d].toLowerCase();
    return `<div class="sm-d rg-d" data-rgs><h3><button class="rg-j" data-act="rg-add" data-d="${d}" aria-label="${DAYN[d]} : ajouter une séance"><b>${DAYN[d].slice(0, 3)}${I.add}</b>${m ? `<span>${suH(m)}</span>` : ""}</button></h3><div data-rgl="${d}">${L.map((s, i) => row(s, d, i, L.length)).join("")}<p class="rg-v">Repos</p></div></div>`; };
  view().innerHTML = backTo("seances", "Séances") + H("Ta semaine type", dit.length ? `${dit.length > 1 ? dit.slice(0, -1).join(", ") + " et " + dit[dit.length - 1] : dit[0]}. ${R.length ? `Repos le ${ygEt(R)}.` : "Aucun jour de repos."}` : "Ce que tu fais d'habitude, jour par jour.") + `
  ${all.length ? `<div class="rg-z rg-w" data-rg="type" data-rg-long><div class="smw">${ORDER.map(jour).join("")}</div>
    <section class="rg-o${hors.length ? "" : " vide"}" data-rgs><h2>Pas dans ta semaine</h2><div class="rg-l" data-rgl="hors">${hors.map((s, i) => row(s, "hors", i, hors.length)).join("")}<p class="rg-v">Pose une séance ici pour la retirer du jour.</p></div></section></div>
  ${each.length ? `<section class="rg-b rg-e"><h2>Chaque jour</h2><div class="rg-l">${each.map(s => `<div class="rg-r"${kSt(s)}><button class="rg-m" data-act="rg-sess" data-k="${s.id}"><span><b>${esc(s.name)}</b></span></button></div>`).join("")}</div></section>` : ""}
  <p class="small rg-n">Glisse une séance d'un jour à l'autre, ou touche son nom pour cocher ses jours. Toutes tes semaines partent de là. Pour changer une seule fois, c'est dans Séances.</p>
  ${W.length ? `<section class="sec rg-av"><h2>À savoir</h2>${W.map(w => `<p>${esc(w)}</p>`).join("")}</section>` : ""}` : `<div class="card empty-st"><b>Aucune séance</b><p>Crée la première dans Séances, avec +.</p></div>`}`;
}
RGZ.type = {ok:(id, to) => to === "hors" || !dayIds(+to).includes(id), drop(id, from, to, i, ids){
  const was = JSON.stringify(DB.week), n = S(id).name; if (from === "hors" && to === "hors") return render();
  if (from !== "hors" && from !== to) DB.week[from] = dayIds(+from).filter(x => x !== id);
  if (to !== "hors") DB.week[to] = rgPut(dayIds(+to), id, ids);
  persist(); render(); if (to === "hors") toast(`${n} : retirée du ${DAYN[from].toLowerCase()}.`, "Annuler", () => { DB.week = JSON.parse(was); persist(); render(); });
}};
function typeSheet(id){ const s = S(id); if (!s) return; openSheet(`<h2>${esc(s.name)}</h2><p class="small">${esc(subOf(s))}</p><div class="field" style="margin-top:14px"><label>Ses jours, chaque semaine</label>${rgDots(id)}</div>
  <div class="list" style="margin-top:14px"><button class="li noic" data-act="open" data-k="${id}"><span><b>Ouvrir la séance</b></span><span class="chev">${I.chev}</span></button></div>`); }
function dayAddSheet(d){
  const on = dayIds(d), L = DB.order.map(S).filter(s => s && !on.includes(s.id)).sort((a, b) => !!dowsOf(a.id).length - !!dowsOf(b.id).length), N = DAYN[d].toLowerCase();
  openSheet(`<h2>Ajouter le ${N}</h2><div class="list" style="margin-top:12px">${L.map(s => `<button class="li noic" data-act="rg-put" data-d="${d}" data-k="${s.id}"><span><b>${esc(s.name)}</b><span>${esc(dowsOf(s.id).length ? `Déjà le ${decJours(s.id)}` : subOf(s))}</span></span><span class="chev">${I.add}</span></button>`).join("")}
    <button class="li noic" data-act="rg-new" data-d="${d}"><span><b>Nouvelle séance</b><span>Salle, tapis, cardio ou étirements</span></span><span class="chev">${I.chev}</span></button></div>`);
}

/* ---------- 3. Modifier une séance de salle ---------- */
const xR = r => r[0] === r[1] ? String(r[0]) : `${r[0]} à ${r[1]}`;
const xUnit = e => e.t === "carry" || e.u === "m" ? " m" : e.u === "s" ? " s" : "";
const xSub = e => `${e.s} × ${xK(e.r)}${xUnit(e)} · réserve ${xK(e.rir)} · ${durTxt(e.rest)}`;
/* Le temps que prend la séance : 40 s par série, les repos (un seul par tour de supersérie), dix minutes d'échauffement et d'installation */
function xMin(x){ const G = ssGroups(x.ex); return 5 * Math.round((x.ex.reduce((a, e, i) => a + e.s * ((e.u === "s" ? e.r[1] : 40) + (G[i] && G[i].n < G[i].g.length ? 0 : e.rest)), 0) / 60 + 10) / 5); }
/* Les muscles qu'elle travaille le plus, quatre au maximum */
function xMus(x){ const m = {}; x.ex.forEach(e => Object.entries(exMus(e)).forEach(([k, w]) => m[k] = (m[k] || 0) + w * e.s)); return MUSC.filter(z => m[z[0]] >= 3).sort((a, b) => m[b[0]] - m[a[0]]).slice(0, 4).map(z => z[1].toLowerCase()); }
function renderSalleEdit(x){
  const G = ssGroups(x.ex), n = x.ex.length, sets = x.ex.reduce((a, e) => a + (num(e.s) || 0), 0), M = xMus(x), libre = !dowsOf(x.id).length || state.edJ === x.id;
  if (libre) state.edJ = x.id; /* la question reste sous les yeux tant qu'on est sur la page, même une fois le premier jour coché */
  view().innerHTML = `<button class="back" data-act="edit-done">${I.back}Retour à la séance</button>
  <div class="ed-h"><input id="se-name" class="ed-n" data-sf="name" maxlength="40" autocomplete="off" enterkeyhint="done" value="${esc(x.name)}" aria-label="Nom de la séance" style="font-size:${clamp(Math.round(690 / Math.max(1, x.name.length)), 24, 38)}px">
    <p>${n ? `${n} exercice${n > 1 ? "s" : ""}, ${sets} séries, environ ${suH(xMin(x))}.${M.length ? ` Surtout ${esc(ygEt(M))}.` : ""}` : "Donne-lui un nom, puis ajoute tes exercices."}</p></div>
  ${n ? `<div class="rg-z" data-rg="ex"><div class="rg-l ed-l" data-rgl="ex" data-rgs>${x.ex.map((e, i) => rgRow(e.k, `data-act="ex-edit" data-i="${i}"`, e.n, `${G[i] ? `<em>${G[i].n === 1 ? `Supersérie avec ${esc(ygEt(G[i].g.slice(1).map(j => x.ex[j].n)))}` : G[i].n < G[i].g.length ? "À la suite" : "À la suite, puis repos"}</em> ` : ""}${esc(xSub(e))}${e.src === "ia" ? ` · ${I.claude}` : ""}`, "", i, n, G[i] ? " ss" + (G[i].n === 1 ? " s1" : "") : "", coMini(e))).join("")}</div></div>` : ""}
  <button class="btn block cta ed-a" data-act="pick" data-v="add">${I.add}Ajouter un exercice</button>
  ${libre ? `<section class="sec rg-q"><h2>Quels jours ?</h2>${rgDots(x.id)}</section>` : ""}
  <details class="fk-plus"${state.fkPlus === state.sub ? " open" : ""}><summary>Plus</summary>
    ${libre ? "" : `<div class="field"><label>Ses jours, chaque semaine</label>${rgDots(x.id)}</div>`}
    ${field("se-dur", "Durée habituelle", x.dur, `data-sf="dur" inputmode="numeric"`, "min")}
    <div class="grid2" style="margin-top:12px"><button class="btn sm sec" data-act="look" data-k="${x.id}">Couleur et icône</button><button class="btn sm sec" data-act="sess-dup" data-k="${x.id}">Dupliquer</button><button class="btn sm sec" data-act="share" data-v="one">Partager</button><button class="btn sm sec" style="color:var(--rouge)" data-act="del" data-v="sess" data-k="${x.id}">Supprimer</button></div></details>`;
}
/* Posé au milieu d'une supersérie, un exercice en fait partie ; sorti de la sienne, il redevient seul */
RGZ.ex = {drop(id, from, to, i){
  const s = cs(), j = s.ex.findIndex(e => e.k === id); if (j < 0) return render(); const [e] = s.ex.splice(j, 1); s.ex.splice(i, 0, e);
  const a = s.ex[i - 1]?.ss, b = s.ex[i + 1]?.ss; e.ss = a && a === b ? a : e.ss && (e.ss === a || e.ss === b) ? e.ss : null;
  fixSS(s); state.draft = {}; state.open = null; persist(); render();
}};
RGZ.bloc = {drop(id, from, to, i){ const B = S(state.sub)?.blocks || [], j = B.findIndex(b => b.id === id); if (j < 0) return render(); B.splice(i, 0, B.splice(j, 1)[0]); persist(); render(); }};

/* La fiche d'un exercice : quatre réglages en un toucher chacun, appliqués tout de suite ; le reste attend dans « Plus » */
const XC = {s:[2, 3, 4, 5, 6], rir:["0-1", "1-2", "2-3", "3-4"], rest:[60, 90, 120, 150, 180, 240, 300],
  r:e => e.t === "carry" || e.u === "m" ? ["20", "30", "40", "50"] : e.u === "s" ? ["20-30", "30-45", "45-60"] : e.t === "explo" ? ["2", "3", "4", "5", "6-8"] : ["3-5", "4-6", "6-8", "8-10", "8-12", "10-12", "10-15", "12-15", "15-20"]};
const xK = r => r[0] === r[1] ? String(r[0]) : r.join("-");
function xLine(f, l, O, cur){
  const L = O.map(String), k = z => { const [a, b] = z.split("-").map(Number); return a + (b ?? a) / 1e3; }; if (!L.includes(String(cur))) L.push(String(cur)); L.sort((a, b) => k(a) - k(b));
  return `<div class="xl"><b>${l}</b><div class="xl-c" role="group" aria-label="${l}">${L.map(v => `<button data-act="xe-set" data-f="${f}" data-v="${v}" aria-pressed="${v === String(cur)}">${f === "rest" ? durTxt(+v) : v.replace("-", " à ")}</button>`).join("")}</div></div>`;
}
const xLines = e => xLine("s", "Séries", XC.s, e.s) + xLine("r", e.t === "carry" || e.u === "m" ? "Mètres" : e.u === "s" ? "Secondes" : "Reps", XC.r(e), xK(e.r)) + xLine("rir", "Réserve", XC.rir, xK(e.rir)) + xLine("rest", "Repos", XC.rest, e.rest);
/* Les rangées se redessinent une fois le doigt levé : une pastille touchée juste après la frappe ne perd pas son toucher */
function xRows(){ clearTimeout(xRows.t); xRows.t = setTimeout(() => { if (tapOn) return xRows(); const X = xeEx(), n = document.querySelector("#scrim .xls"); if (X && n) { n.innerHTML = xLines(X.e); frTypo(n); xSee(); } }, 80); }
function exSheet(x, i, plus){
  const e = x.ex[i]; if (!e) return; sheetState.xe = {sid:x.id, k:e.k};
  const nx = x.ex[i + 1], pv = x.ex[i - 1], lie = (a, b) => !!(a?.ss && a.ss === b?.ss), tog = (j, on, t, d) => `<button class="mt-r xe-ss" data-act="ss-link" data-i="${j}" aria-pressed="${on}"><span><b>${t}</b><small>${d}</small></span><span class="tgl${on ? " on" : ""}" aria-hidden="true"></span></button>`;
  const two = (a, b, l, u = "") => `<div class="field"><label for="${a[0]}">${l}</label><div class="xe-2"><input class="input" id="${a[0]}" value="${a[1]}" inputmode="numeric" aria-label="${l}, au moins"><span>à</span><input class="input" id="${b[0]}" value="${b[1]}" inputmode="numeric" aria-label="${l}, au plus">${u}</div></div>`;
  openSheet(`<h2>${esc(e.n)}</h2>
  <div class="xls">${xLines(e)}</div>
  ${hintOnce("xe") ? `<p class="small">Réserve : les reps que tu gardes en fin de série.</p>` : ""}
  ${nx ? tog(i, lie(e, nx), `Enchaîner avec ${esc(nx.n)}`, "Supersérie : une série de chaque, puis le repos") : ""}${lie(pv, e) ? tog(i - 1, true, `Enchaîné après ${esc(pv.n)}`, "Supersérie : une série de chaque, puis le repos") : ""}
  <div class="grid2" style="margin-top:14px"><button class="btn sm sec" data-act="pick" data-v="swap" data-i="${i}">${I.swap}Remplacer</button><button class="btn sm sec" data-act="ex-del" data-i="${i}">${I.trash}Retirer</button></div>
  <details class="fk-plus xe-p"${plus ? " open" : ""}><summary>Plus</summary><div class="xe-f">
    ${field("xe-n", "Nom", e.n, `maxlength="60"`)}
    <div class="field"><label>Type</label>${seg("xe-t", e.t, [["hyp","Force"],["explo","Explosif"],["carry","Porté"]])}</div>
    <div class="field"><label>Charge</label>${seg("xe-load", e.load, [["kg","Barre"],["hal","Haltères"],["lest","Lest"],["aucune","Sans"]])}</div>
    ${e.t === "carry" ? "" : `<div class="field"><label>Compter en</label>${seg("xe-u", e.u || "", [["","Reps"],["s","Secondes"]])}</div>`}
    ${two(["xe-r0", e.r[0]], ["xe-r1", e.r[1]], e.t === "carry" ? "Mètres exacts" : e.u === "s" ? "Secondes exactes" : "Reps exactes")}
    <div class="grid2">${field("xe-rest", "Repos", e.rest, `inputmode="numeric"`, "s")}${noLoad(e) ? "" : field("xe-step", "Palier de charge", fin(e.step), `inputmode="decimal"`, "kg")}</div>
    <div class="field"><label for="xe-cue">Consignes</label><textarea id="xe-cue" maxlength="700">${esc(e.cue || "")}</textarea></div>
    <p class="small">Palier : de combien la charge monte quand tu progresses.</p>
    ${e.src === "libre" ? `<button class="btn sm sec" data-act="ai-ex" data-i="${i}">${I.claude}Demander les consignes à ${aiName()}</button>` : ""}</div></details>
  <button class="btn block cta" style="margin-top:14px" data-act="ex-save">C'est bon</button><button hidden data-act="close-sheet"></button>`, false);
  xSee();
}
/* Le choix en cours est toujours visible dans sa rangée */
function xSee(){ document.querySelectorAll("#scrim .xl-c").forEach(c => { const b = c.querySelector('[aria-pressed="true"]'); if (b) c.scrollLeft = b.offsetLeft - (c.clientWidth - b.offsetWidth) / 2; }); }
/* Chaque réglage s'applique tout de suite ; la page derrière suit */
function xeEx(){ const z = sheetState.xe, s = z && S(z.sid), i = s ? s.ex.findIndex(e => e.k === z.k) : -1; return i < 0 ? null : {s, i, e:s.ex[i]}; }
function xeDone(X){ const {e} = X; if (e.load !== "kg") e.bar = false; if (e.src === "libre" && typeof myExKeep === "function") myExKeep(e); state.draft = {}; persist(); render(); }
function xeSet(f, v, b){
  const X = xeEx(); if (!X) return; const {e} = X;
  if (f === "s" || f === "rest") e[f] = +v; else { const [a, c] = v.split("-").map(Number); e[f] = [a, c ?? a]; }
  hap("tap"); setPressed(b); [["xe-r0", e.r[0]], ["xe-r1", e.r[1]], ["xe-rest", e.rest]].forEach(([id, z]) => { const n = $("#" + id); if (n) n.value = z; }); xeDone(X);
}
function xeSeg(f, v, b){ const X = xeEx(); if (!X || X.e[f] === v) return; const avant = X.e[f]; X.e[f] = v; if (f === "t" && v === "carry") { X.e.u = ""; X.e.r = [40, 40]; } else if (f === "t" && avant === "carry") X.e.r = v === "explo" ? [3, 5] : [8, 12]; /* 40 mètres ne deviennent pas 40 reps */ if (f === "u") X.e.r = v === "s" ? [30, 45] : [8, 12]; setPressed(b); xeDone(X); if (f !== "load") exSheet(X.s, X.i, true); }
function xeField(t){
  const X = xeEx(); if (!X) return; const {e} = X, n = num(t.value), id = t.id.slice(3);
  if (id === "n") { e.n = t.value.trim().slice(0, 60) || e.n; const h = document.querySelector("#scrim h2"); if (h) h.textContent = e.n; } else if (id === "cue") e.cue = t.value.slice(0, 700);
  else if (n == null) return; else if (id === "rest") e.rest = clamp(Math.round(n), 15, 600); else if (id === "step") e.step = clamp(n, .5, 25);
  else { const v = clamp(Math.round(n), 1, 600); e.r = id === "r0" ? [v, Math.max(v, e.r[1])] : [Math.min(v, e.r[0]), v]; }
  xeDone(X); if (/^(r0|r1|rest)$/.test(id)) xRows();
}

/* Le catalogue : on ajoute plusieurs exercices à la suite, sans rouvrir la fenêtre */
function pickSheet(mode, i){
  const G = [["", "Tout"], ...((P().myEx || []).length ? [["perso", "Mes exercices"]] : []), ...Object.entries(CATALOG.GROUPS)];
  openSheet(`<h2>${mode === "swap" ? `Remplacer ${esc(cs()?.ex[i]?.n || "")}` : "Ajouter des exercices"}</h2>
    <input class="input" id="pick-q" placeholder="Chercher, ou écrire le tien" autocomplete="off" style="margin-top:12px">
    <div class="chips pk-g">${G.map(([k, l]) => `<button class="chip" data-act="pick-g" data-v="${k}" aria-pressed="${k === ""}">${l}</button>`).join("")}</div>
    <div id="pick-list" class="list"></div>
    <div class="pk-f"><button class="btn block cta" data-act="close-sheet" id="pk-ok">${mode === "swap" ? "Annuler" : "Terminé"}</button></div>`, false);
  state.pick = {mode, i, q:"", g:"", add:[]};
  drawPick();
}
function drawPick(){
  const p = state.pick, el = $("#pick-list"); if (!p || !el) return;
  const q = slugify(p.q || ""), mine = (P().myEx || []).filter(e => (!p.g || p.g === "perso") && (!q || slugify(e.n).includes(q))).map(e => ({...e, id:e.k, g:"perso", perso:1}));
  const L = [...mine, ...(p.g === "perso" ? [] : CATALOG.EX.filter(e => (!p.g || e.g === p.g) && (!q || e.id.includes(q) || slugify(CATALOG.GROUPS[e.g]).includes(q))))], has = new Set((cs()?.ex || []).map(e => e.k));
  el.innerHTML = L.map(e => { const on = has.has(e.id), neuf = p.add.includes(e.id); return `<button class="li co-li2" data-act="pick-ex" data-k="${e.id}"${on ? ` aria-pressed="true"${neuf ? "" : " disabled"}` : ""}>${coMini(e)}<span><b>${esc(e.n)}</b><span>${e.perso ? "À toi" : esc(CATALOG.GROUPS[e.g])} · ${on && !neuf ? "déjà dans la séance" : `${e.s} × ${xR(e.r)}${xUnit(e)}`}</span></span><span class="chev">${on ? `<span class="okmark">${I.check}</span>` : I.add}</span></button>`; }).join("")
    + (p.q ? `<button class="li noic" data-act="pick-free"><span><b>Créer « ${esc(p.q)} »</b><span>Un exercice à toi, gardé dans Mes exercices</span></span><span class="chev">${I.add}</span></button>` : "")
    || `<p class="small" style="padding:14px">Rien trouvé.</p>`;
  const ok = $("#pk-ok"); if (ok && p.mode !== "swap") ok.textContent = p.add.length ? `Terminé, ${p.add.length} ajouté${p.add.length > 1 ? "s" : ""}` : "Terminé";
  frTypo(el);
}
function pickEx(k){
  const s = cs(), e = exFromCat(k), p = state.pick; if (!e || !p) return;
  if (p.mode === "swap" && s.ex[p.i]) { const old = s.ex[p.i]; s.ex[p.i] = {...e, ss:old.ss}; const c = getLog(wday(), s.id); if (c?.swap) { delete c.swap[old.k]; putLog(c); } persist(); closeSheet(); render(); toast(`${old.n} remplacé par ${e.n}.`); return; }
  const i = s.ex.findIndex(z => z.k === e.k); if (i >= 0) { if (!p.add.includes(k)) return; s.ex.splice(i, 1); p.add = p.add.filter(z => z !== k); fixSS(s); } else { s.ex.push(e); p.add.push(k); }
  hap("tap"); persist(); render(); drawPick();
}

/* ---------- Les actions ---------- */
function rgClick(a, b){
  const {k, v, d} = b.dataset;
  if (a === "dec-open") decSheet(k, d || null);
  else if (a === "dec-to") { closeSheet(); const f = b.dataset.from || null; if (f && f < today() || state.dayVia) { state.day = null; state.dayVia = false; } decTo(k, f, d || null); }
  else if (a === "rg-sess") typeSheet(k);
  else if (a === "rg-add") dayAddSheet(+d);
  else if (a === "rg-put") { DB.week[d] = dayInsert(dayIds(+d), k); persist(); closeSheet(); render(); }
  else if (a === "rg-new") { newSessSheet(); state.newD = +d; }
  else if (a === "xe-set") xeSet(b.dataset.f, v, b);
  else if (/^xe-(t|load|u)$/.test(a)) xeSeg(a.slice(3), v, b);
  else return false;
  return true;
}
