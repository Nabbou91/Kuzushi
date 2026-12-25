/* ============================== LA SALLE EN DIRECT (2.140) ==============================
   La séance de salle en plein écran, un exercice à la fois. Le téléphone est posé sur le banc : la charge et les reps se
   lisent de loin. Une série finie = un seul toucher (« Combien de reps te restait-il ? ») : elle est notée, le repos prend
   tout l'écran et annonce la suite, puis la série suivante arrive toute seule.
   Rien de nouveau dans les données : une série passe toujours par logSet (app.js), les charges par suggest et live (core.js).
   L'écran, c'est seances/<séance> avec state.mode = "direct" ; state.open est l'exercice montré ; le repos est celui de #timer. */
"use strict";
const DI = {from:null, did:null, ch:null, ph:"", sw:null, hold:null, boot:null};
const DI_K = "kuzushi.direct"; /* sur ce téléphone seulement : la séance ouverte et le repos en cours, si iOS ferme l'app entre deux séries */
const diOn = () => state.mode === "direct" && state.tab === "seances" && S(state.sub)?.type === "salle";
const diRest = () => { const t = $("#timer"); return !!t && !t.hidden && !timer.done && timer.from?.sub === state.sub && timer.end > Date.now(); };
const diRange = (a, b) => a === b ? String(a) : `${a} à ${b}`;
/* La largeur d'un nombre, en chiffres : une virgule compte pour moins de la moitié */
const diLen = v => { const s = String(v ?? ""); return Math.max(1, s.length - (/[.,]/.test(s) ? .55 : 0)); };
const diUnit = ex => ex.load === "lest" ? "kg de lest" : ex.load === "hal" ? "kg par haltère" : "kg";
/* « 72,5 kg × 8 », « 40 s », « 32 kg par haltère × 20 m » */
const diTxt = (ex, kg, r) => { const u = repsLabel(ex); return `${noLoad(ex) || kg == null ? "" : `${fk(num(kg))} ${diUnit(ex)} × `}${r ?? "–"}${u === "reps" ? noLoad(ex) ? " reps" : "" : " " + u}`; };
const diPlates = kg => { const p = plateList(kg); return p.length ? `Par côté : ${p.map(z => fk(z[0])).join(" + ")} kg` : "Barre seule, 20 kg"; };
/* Le temps qu'il reste, repos compris : une série dure environ 45 s, mise en place comprise */
function diLeft(L, c, SS){
  const s = L.reduce((a, ex, i) => { const e = exState(ex, c), g = SS[i]?.g; return e.done ? a : a + (e.n - e.d) * ((g && i !== g[g.length - 1] ? 15 : ex.rest) + 45); }, 0), m = Math.round(s / 60);
  return m > 12 ? Math.round(m / 5) * 5 : Math.max(1, m);
}

function diOpen(id){
  const x = S(id); if (!x) return; if (x.type !== "salle" || !x.ex.length || pastDay()) return openSession(id);
  if (diOn() && state.sub === id) return;
  navKeep(); DI.from = {tab:state.tab, sub:state.sub};
  Object.assign(state, {sel:id, open:null, edit:null, quick:undefined, qd:null, tab:"seances", sub:id, mode:"direct"}); DI.ph = "";
  $("#toast")?.remove(); closeSheet(); audio(); render(); toTop(); keepAwake(); diKeep();
}
function diKeep(on = true){
  try { if (!on) return localStorage.removeItem(DI_K);
    localStorage.setItem(DI_K, JSON.stringify({id:state.sub, d:today(), at:Date.now(), from:DI.from, rest:diRest() ? {end:timer.end, total:timer.total, label:timer.label, next:timer.next} : null})); } catch {}
}
/* Au démarrage : la séance était en direct il y a moins de quatre heures, on y revient, avec le repos qui reste */
function diBoot(){
  let o = null; try { o = JSON.parse(localStorage.getItem(DI_K) || "null"); } catch {}
  const x = o && S(o.id); if (!x || o.d !== today() || x.type !== "salle" || Date.now() - o.at > 144e5 || sessDone(x)) { if (o) diKeep(false); return false; }
  Object.assign(state, {sel:o.id, tab:"seances", sub:o.id, mode:"direct"}); DI.from = o.from || null; DI.boot = o.rest; return true;
}
function diBooted(){ const r = DI.boot; DI.boot = null; if (!r || r.end - Date.now() < 1500) return; startRest((r.end - Date.now()) / 1000, r.label, r.next); timer.total = r.total; render(); }

/* ---------- L'écran ---------- */
function diWarm(ex, i, L, kg){
  const W = warmSets(ex, kg, warmFirst(L, i)); if (!W.length) return "";
  return `<div class="di-wu"><p>${W.length > 1 ? "Avant, monte en charge" : "Avant, une série plus légère"}</p><div>${W.map((w, j) => { const k = `${wday()}:${state.sel}:${ex.k}:${j}`; return `<button data-act="wu" data-v="${k}" aria-pressed="${!!state.wu?.[k]}"><b>${esc(w.t)}</b> × ${w.r}</button>`; }).join("")}</div></div>`;
}
function diLast(h, ex){
  if (!h) return ""; const d = pd(h.date), n = Math.round((pd(wday()) - d) / 864e5), when = n < 7 ? DAYN[d.getDay()] : n === 7 ? `${DAYN[d.getDay()]} dernier` : fmtDate(h.date, {day:"numeric", month:"long"});
  const K = h.sets.map(s => num(s.kg)), same = !noLoad(ex) && K.every(k => k === K[0]), u = repsLabel(ex);
  return `${when} : ${noLoad(ex) || same ? (same ? `${fk(K[0])} kg × ` : "") + h.sets.map(s => s.r ?? "–").join(", ") + (u === "reps" ? "" : " " + u) : h.sets.map(s => `${fk(num(s.kg))} × ${s.r ?? "–"}`).join(", ")}`;
}
function renderDirect(x){
  const c = cur(), L = exsToday(x, c), SS = ssGroups(L), E = L.map(ex => exState(ex, c)), todo = L.map((_, i) => i).filter(i => !E[i].done);
  if (!todo.length) { state.mode = null; diKeep(false); document.body.classList.remove("di-on"); render.k = state.tab + "/" + navSub(); return renderSalle(x); }
  if (!todo.includes(state.open)) state.open = todo[0];
  const i = state.open, ex = L[i], e = E[i], sug = suggest(ex, c), lv = live(ex, c, sug), d = draftFor(ex, c, sug, lv), nl = noLoad(ex), u = repsLabel(ex), rest = diRest(), nx = todo.find(j => j > i) ?? todo.find(j => j !== i), pn = painFor(ex), note = exNote(ex.k), ss = SS[i];
  const ph = (rest ? "r" : "s") + i + ":" + e.d, neuf = DI.ph !== ph; DI.ph = ph; if (DI.ch && DI.ch.k !== ex.k) diChOff();
  const no = `Série ${e.d + 1} sur ${e.n}`, back = DI.from || {tab:"jour", sub:""};
  const head = `<header class="di-top"><button class="back di-x" data-act="di-x" data-pk="${esc(back.tab)}/${esc(back.sub || "")}" aria-label="Quitter la séance en direct">${I.close}</button>
    <p>Exercice ${i + 1} sur ${L.length}<span>encore ${diLeft(L, c, SS)} min</span></p><button class="di-m" data-act="di-more">Plus</button></header>
    <div class="di-bar" aria-hidden="true">${E.map((z, j) => `<i style="flex-grow:${z.n}"${j === i ? ` class="c"` : ""}><b style="width:${z.done ? 100 : Math.round(z.d / z.n * 100)}%"></b></i>`).join("")}</div>`;
  const warn = pn ? `<p class="di-pain">Douleur ${esc(pn.zone.toLowerCase())}, ${pn.level} sur 10. ${pn.level >= 6 ? "Remplace cet exercice aujourd'hui." : "Charge allégée, arrête si ça monte."}</p>` : "";
  /* une supersérie se dit par le nom de l'autre exercice, pas par « A1, A2 » */
  const alt = ss ? `<p class="di-last">En alternance avec ${esc(ss.g.filter(j => j !== i).map(j => L[j].n).join(" et "))}</p>` : "";
  /* la raison de la charge : seulement avant la première série, et si elle apprend quelque chose de plus */
  const why = e.d || pn || nl && !sug.last ? "" : sug.why, marge = DI_M.slice(ex.rir[0], ex.rir[1] + 1);
  view().innerHTML = rest ? `<div class="di di-r${neuf ? " in" : ""}" style="--k:${colOf(x)}">${diLevel()}${head}
    <section class="di-c"><p class="di-k">${timer.next && timer.total <= 15 ? "Enchaîne" : "Repos"}</p><b class="di-cd" id="di-cd" role="timer">${mmss(Math.ceil((timer.end - Date.now()) / 1000))}</b>
      <div class="di-adj"><button data-act="di-add" data-d="-15" aria-label="15 secondes de moins">− 15 s</button><button data-act="di-add" data-d="15" aria-label="15 secondes de plus">+ 15 s</button></div>
      ${DI.did ? `<p class="di-did"><span>${esc(DI.did.t)}</span><button data-act="di-undo">Corriger</button></p>` : ""}</section>
    <section class="di-n"><p class="di-k">Ensuite · ${no.charAt(0).toLowerCase() + no.slice(1)}</p><h1 style="${bigT(ex.n, 40)}">${esc(ex.n)}</h1>
      <p class="di-q">${esc(diTxt(ex, d.kg, d.r))}</p>
      ${warn}${note ? `<p class="di-note">${esc(note)}</p>` : ""}
      ${e.d || why ? `<p class="di-say${lv.w ? " w" : ""}">${esc(e.d ? lv.t : why)}</p>` : ""}${ex.bar && d.kg != null && (!e.d || d.kg !== num(doneSets(c, ex)[e.d - 1]?.kg)) ? `<p class="di-pl">${esc(diPlates(d.kg))}</p>` : ""}
      ${e.d ? "" : diWarm(ex, i, L, d.kg)}
      <button class="btn block cta" data-act="di-go">Commencer la série ${e.d + 1}</button></section></div>`
  : `<div class="di di-s${neuf ? " in" : ""}" style="--k:${colOf(x)}">${head}
    <section class="di-c"><p class="di-k">${no}</p><h1 style="${bigT(ex.n, 54)}">${esc(ex.n)}</h1>
      ${alt}${sug.last ? `<p class="di-last">${esc(diLast(sug.last, ex))}</p>` : ""}${warn}${note ? `<p class="di-note">${esc(note)}</p>` : ""}
      ${e.d ? "" : diWarm(ex, i, L, d.kg)}</section>
    <section class="di-v${nl ? " un" : ""}">${nl ? "" : diField("kg", i, fin(d.kg), diUnit(ex), "Charge") + `<i aria-hidden="true">×</i>`}${diField("r", i, d.r ?? "", u === "reps" ? "reps" : u === "s" ? "secondes" : "mètres", u === "reps" ? "Reps" : u === "s" ? "Secondes" : "Mètres")}</section>
    ${u === "s" ? `<button class="btn block di-ch" data-act="di-ch">${DI.ch ? "Arrêter le chrono" : `Chrono, ${d.r ?? ex.r[1]} s`}</button>` : ""}
    <p class="di-aim"><span>Vise ${diRange(ex.r[0], ex.r[1])} ${u}${ex.t === "carry" ? marge.length ? `, avec ${diRange(marge[0], marge[marge.length - 1])} m de marge` : "" : u === "s" ? "" : `, garde ${diRange(ex.rir[0], ex.rir[1])} en réserve`}${ex.t === "explo" ? ". Le plus vite possible" : ""}.</span>${why ? ` <em>${esc(why)}</em>` : ""}</p>
    <section class="di-b"><p id="di-ask">${ex.t === "carry" ? "Série finie ? Quelle marge te restait-il ?" : u === "s" ? "Série finie ? Tu aurais encore tenu :" : "Série finie ? Combien de reps te restait-il ?"}</p>
      <div class="di-rir${ex.t === "carry" ? " c4" : ""}" role="group" aria-labelledby="di-ask">${diRirs(ex).map(([v, l]) => `<button class="${v >= ex.rir[0] && v <= ex.rir[1] ? "tgt" : ""}" data-act="log" data-i="${i}" data-v="${v}" aria-label="${esc(l)} en réserve, noter la série">${l}</button>`).join("")}</div>
      ${nx != null ? `<button class="di-nx" data-act="di-to" data-i="${nx}"><span>Ensuite</span><b>${esc(L[nx].n)}</b>${I.chev}</button>` : `<p class="di-nx der">Dernier exercice</p>`}</section></div>`;
  diFit();
}
/* Tout tient sans défiler, même sur un petit téléphone : on resserre par étapes, l'accessoire d'abord */
function diFit(){ const el = view().querySelector(".di"), h = scroller().clientHeight; if (el) for (const k of ["t1", "t2", "t3"]) { if (el.offsetHeight <= h + 1) return; el.classList.add(k); } }
const DI_M = [0, 5, 10, 20];
const diRirs = ex => ex.t === "carry" ? [[0, "Au bout"], [1, "5 m"], [2, "10 m"], [3, "20 m+"]] : repsLabel(ex) === "s" ? [[0, "0"], [1, "5 s"], [2, "10 s"], [3, "15 s"], [4, "20 s+"]] : [[0, "0"], [1, "1"], [2, "2"], [3, "3"], [4, "4+"]];
const diField = (f, i, val, unit, label) => `<div class="di-f"><label><input data-draft="${f}" data-i="${i}" inputmode="${f === "kg" ? "decimal" : "numeric"}" value="${esc(val)}" placeholder="?" style="--len:${diLen(val)}" aria-label="${label}"><span>${unit}</span></label>
  <div><button data-act="di-step" data-f="${f}" data-d="-1" aria-label="${label} : moins">${I.minus}</button><button data-act="di-step" data-f="${f}" data-d="1" aria-label="${label} : plus">${I.add}</button></div></div>`;
/* Le niveau descend avec le repos : à zéro, c'est reparti. L'animation est confiée au téléphone, l'app ne redessine rien. */
const diLevel = () => { const left = Math.max(0, (timer.end - Date.now()) / 1000), T = Math.max(timer.total, left); return `<i class="di-lv" aria-hidden="true" style="--t:${T}s;--e:${(left - T).toFixed(2)}s;--p:${(left / T).toFixed(3)}"><b></b></i>`; };

/* Appelé quatre fois par seconde pendant le repos (tickTimer, app.js) */
function diTick(left){
  if (!diOn()) return;
  if (left <= 0) { if (!timer.done || $("#timer").hidden) return; clearInterval(timer.iv); timer.say = null; $("#timer").hidden = true; diKeep(); render(); diDire(); return; }
  const el = $("#di-cd"); if (!el) return; const t = mmss(Math.ceil(left)); if (el.textContent !== t) el.textContent = t;
  el.classList.toggle("bientot", left <= 5); if (calm()) view().querySelector(".di-lv")?.style.setProperty("--p", clamp(left / Math.max(timer.total, 1), 0, 1).toFixed(3));
}
/* La voix (réglage « Voix ») : la série qui commence, pour ne pas avoir à regarder le téléphone */
function diDire(){
  const ex = P().voix && diOn() && exByIndex(state.open); if (!ex) return; const d = state.draft[state.sel + ":" + ex.k] || {}, u = repsLabel(ex);
  dire(`${ex.n}. ${noLoad(ex) || d.kg == null ? "" : `${fk(num(d.kg))} kilos, `}${d.r ?? ""} ${u === "reps" ? "répétitions" : u === "s" ? "secondes" : "mètres"}.`);
}
/* logSet et startRest redessinent l'écran en direct quand le repos commence */
function diRested(){ if (!diOn()) return; render(); toTop(); diKeep(); }

/* ---------- Les gestes ---------- */
function diTo(i){ if (i == null || i === state.open) return; const dir = i > state.open ? "n" : "p"; diChOff(); state.open = i; state.edit = null; render(); toTop(); const s = view().querySelector(".di"); if (s && !calm()) { s.classList.remove("in"); s.classList.add("sw-" + dir); } }
function diSide(dir){ const c = cur(), L = exsToday(cs(), c), T = L.map((_, i) => i).filter(i => !exState(L[i], c).done); if (T.length < 2) return false; const n = T.indexOf(state.open); diTo(T[(n + dir + T.length) % T.length]); return true; }
/* − et + : sur place, sans redessiner (un appui long répète) */
function diStep(f, dir){
  const ex = exByIndex(state.open), d = ex && state.draft[state.sel + ":" + ex.k]; if (!d) return;
  if (f === "kg" && d.kg == null) d.kg = ex.load === "lest" ? 0 : ex.load === "hal" ? 10 : ex.bar ? 20 : 10;
  else d[f] = Math.max(0, Math.round(((num(d[f]) || 0) + dir * (f === "kg" ? ex.step : repStep(ex))) * 100) / 100);
  const inp = view().querySelector(`input[data-draft="${f}"]`); if (inp) { inp.value = f === "kg" ? fin(d[f]) : d[f]; inp.style.setProperty("--len", diLen(inp.value)); }
  const ch = view().querySelector(".di-ch"); if (ch && f === "r" && !DI.ch) ch.textContent = `Chrono, ${d.r} s`;
  hap("chime");
}
/* Un exercice qu'on tient (planche, gainage) : cinq secondes pour se placer, puis le chrono compte. La durée tenue remplit la série. */
function diChOff(){ if (DI.ch) clearInterval(DI.ch.iv); DI.ch = null; }
function diChGo(){
  const ex = exByIndex(state.open), d = state.draft[state.sel + ":" + ex.k];
  if (DI.ch) { const s = Math.round((Date.now() - DI.ch.t0) / 1000); diChOff(); if (s > 0) d.r = s; render(); return; }
  audio(); SFX.soft(); const goal = num(d.r) || ex.r[1]; DI.ch = {k:ex.k, t0:Date.now() + 5000, goal, rung:false, iv:setInterval(diChTick, 200)}; render(); diChTick();
}
function diChTick(){
  const C = DI.ch, inp = view()?.querySelector('.di input[data-draft="r"]'); if (!C || !diOn() || !inp) return diChOff();
  const s = Math.floor((Date.now() - C.t0) / 1000), u = inp.nextElementSibling;
  inp.value = s < 0 ? -s : s; inp.style.setProperty("--len", diLen(inp.value)); if (u) u.textContent = s < 0 ? "place-toi" : `sur ${C.goal} secondes`;
  if (s === 0 && !C.go) { C.go = true; SFX.set(0); } if (s >= C.goal && !C.rung) { C.rung = true; SFX.done(); }
}
/* « Plus » : ce qui sert de temps en temps */
function diMore(){
  const c = cur(), x = cs(), L = exsToday(x, c), i = state.open, ex = L[i], e = exState(ex, c), kg = num(state.draft[state.sel + ":" + ex.k]?.kg);
  const row = (act, t, s, at = "") => `<button class="li noic" data-act="${act}" ${at}><span><b>${t}</b>${s ? `<span>${s}</span>` : ""}</span><span class="chev">${I.chev}</span></button>`;
  openSheet(`<h2>${esc(ex.n)}</h2><p class="di-cue">${esc(ex.cue || "Pas encore de consignes pour cet exercice.")}</p>${(ex.tips || []).length ? `<ul class="tips">${ex.tips.map(t => `<li>${esc(t)}</li>`).join("")}</ul>` : ""}
    ${ex.bar && kg != null ? `<div class="di-bb">${barbell(kg)}</div>` : ""}
    <div class="list" style="margin-top:14px">
      ${DI.did && !diRest() ? row("di-undo", "Corriger la série d'avant", esc((DI.did.n !== ex.n ? DI.did.n + ", s" + DI.did.t.slice(1) : DI.did.t))) : ""}
      ${row("ex-note", exNote(ex.k) ? "Changer la note" : "Ajouter une note", "Réglage de la machine, largeur de prise…", `data-k="${ex.k}"`)}
      ${e.d ? "" : row("swap", "Remplacer cet exercice", "La machine est prise, ou il te fait mal", `data-i="${i}"`)}
      ${row("di-skip", e.d ? "Arrêter cet exercice ici" : "Sauter cet exercice", e.d ? `${e.d} série${e.d > 1 ? "s" : ""} faite${e.d > 1 ? "s" : ""} sur ${e.n}` : "La séance continue sans lui")}
      ${row("di-exp", c.express ? "Revenir à la séance complète" : "Raccourcir à 30 minutes", c.express ? "" : "Les trois premiers exercices, trois séries au plus")}
      ${row("di-list", "Voir toute la séance", "Changer une série déjà notée, reprendre un exercice sauté")}
    </div>`);
}
function diClick(a, b){
  if (a === "di-open") diOpen(b.dataset.k);
  else if (a === "di-x") { const f = DI.from || {}; diChOff(); diKeep(false); NAV.hint = "pop"; go(f.tab || "jour", f.sub || null); }
  else if (a === "di-list") { diChOff(); diKeep(false); closeSheet(); state.mode = null; state.open = null; NAV.hint = "tab"; render(); toTop(); }
  else if (a === "di-more") diMore();
  else if (a === "di-to") diTo(+b.dataset.i);
  else if (a === "di-step") { if (DI.held) { DI.held = false; return true; } diStep(b.dataset.f, +b.dataset.d); }
  else if (a === "di-ch") diChGo();
  else if (a === "di-go") { stopRest(); render(); toTop(); diKeep(); }
  else if (a === "di-add") { const s = +b.dataset.d; timer.end += s * 1000; timer.total = Math.max(1, timer.total + s); if (timer.end <= Date.now()) { stopRest(); } else lbStart((timer.end - Date.now()) / 1000); render(); diKeep(); }
  else if (a === "di-undo") { const f = DI.did?.fn; DI.did = null; closeSheet(); if (f) f(); toTop(); diKeep(); }
  else if (a === "di-skip" || a === "di-exp") { closeSheet(true); const z = document.createElement("button"); z.hidden = true; z.dataset.act = a === "di-skip" ? "skip-ex" : "express"; z.dataset.i = state.open; z.dataset.v = cur().express ? "" : "1"; document.body.append(z); z.click(); z.remove(); }
  else return false;
  return true;
}
/* Glisser de côté passe à l'exercice voisin : la machine est prise, on fait l'autre d'abord */
document.addEventListener("touchstart", e => { DI.sw = null; if (!diOn() || e.touches.length > 1 || $("#scrim") || e.target.closest?.("input")) return; const t = e.touches[0]; if (t.clientX > 34) DI.sw = {x:t.clientX, y:t.clientY, on:false, dx:0}; }, {passive:true});
document.addEventListener("touchmove", e => { const w = DI.sw; if (!w) return; const t = e.touches[0], dx = t.clientX - w.x, dy = t.clientY - w.y, el = view().querySelector(".di");
  if (!w.on) { if (Math.abs(dx) > 12 && Math.abs(dx) > Math.abs(dy) * 1.5) { w.on = true; diHoldOff(); } else { if (Math.abs(dy) > 12) DI.sw = null; return; } }
  w.dx = dx; if (el) { el.style.transition = "none"; el.style.setProperty("--sx", Math.round(dx * .6) + "px"); el.style.setProperty("--so", String(1 - Math.min(.7, Math.abs(dx) / 320))); } }, {passive:true});
document.addEventListener("touchend", () => { const w = DI.sw; DI.sw = null; if (!w?.on) return; swp.block = Date.now(); const el = view().querySelector(".di"); if (Math.abs(w.dx) > 60 && diSide(w.dx < 0 ? 1 : -1)) return; if (el) { el.style.transition = ""; el.style.removeProperty("--sx"); el.style.removeProperty("--so"); } }, {passive:true});
/* Garder le doigt sur − ou + : la valeur défile */
function diHoldOff(){ clearTimeout(DI.hold); clearInterval(DI.hold); DI.hold = null; }
document.addEventListener("pointerdown", e => { DI.held = false; const b = e.target.closest?.('[data-act="di-step"]'); if (!b || e.button > 0) return; diHoldOff(); DI.hold = setTimeout(() => { DI.held = true; DI.hold = setInterval(() => diStep(b.dataset.f, +b.dataset.d), 95); }, 420); }, {passive:true});
["pointerup", "pointercancel", "pointerleave"].forEach(t => document.addEventListener(t, diHoldOff, {passive:true}));
/* Au clavier : 0 à 4 notent la série, Espace passe le repos ou lance le chrono, ← → changent d'exercice */
function diKey(ev){
  const k = ev.key, q = s => view().querySelector(s), hit = b => { if (!b) return false; ev.preventDefault(); b.click(); return true; };
  if (/^[0-4]$/.test(k) && !ev.shiftKey) { hit(q(`.di-rir [data-v="${k}"]`)); return true; }
  if (k === " " || k === "Enter") return ev.target?.closest?.("button") ? false : hit(q('[data-act="di-go"]') || q('[data-act="di-ch"]'));
  if (k === "ArrowLeft" || k === "ArrowRight") { ev.preventDefault(); diSide(k === "ArrowRight" ? 1 : -1); return true; }
  if (k === "+" || k === "-") { ev.preventDefault(); diStep(q('input[data-draft="kg"]') ? "kg" : "r", k === "+" ? 1 : -1); return true; }
  return false;
}
