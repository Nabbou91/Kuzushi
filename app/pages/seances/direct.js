/* Tako · pages/seances/direct.js
   La salle en direct : la séance en plein écran, un exercice à la fois, le repos entre deux.
   ============================== LA SALLE EN DIRECT (2.140) ==============================
   La séance de salle en plein écran, un exercice à la fois. Le téléphone est posé sur le banc : la charge et les reps se
   lisent de loin. Une série finie = un seul toucher (« Combien de reps te restait-il ? ») : elle est notée, le repos prend
   tout l'écran et annonce la suite, puis la série suivante arrive toute seule.
   Rien de nouveau dans les données : une série passe toujours par logSet (salle.js), les charges par suggest et live (core.js).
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
/* « 102,5 kg × 6, 2 en réserve » : la série qu'on vient de faire */
const diFait = (ex, s) => `${diTxt(ex, s.kg, s.r)}${s.rir == null ? "" : ex.t === "carry" ? "" : `, ${s.rir >= 4 ? "4 ou plus" : s.rir} en réserve`}`;
const diPlates = kg => { const p = plateList(kg); return p.length ? `Par côté : ${p.map(z => fk(z[0])).join(" + ")} kg` : "Barre seule, 20 kg"; };
/* Le temps qu'il reste, à ton rythme à toi (force.js) */
function diLeft(L, c){
  const m = Math.round(foTheo(L, ex => { const e = exState(ex, c); return e.done ? 0 : e.n - e.d; }) * (foRythme(cs()) || 1.1) / 60);
  return m > 12 ? Math.round(m / 5) * 5 : Math.max(1, m);
}

function diOpen(id){
  const x = S(id); if (!x) return; if (x.type !== "salle" || !x.ex.length || pastDay()) return openSession(id);
  if (diOn() && state.sub === id) return;
  navKeep();
  Object.assign(state, {sel:id, open:null, edit:null, quick:undefined, qd:null, tab:"seances", sub:id, mode:"direct"}); DI.ph = "";
  $("#toast")?.remove(); closeSheet(); audio(); render(); toTop(); keepAwake(); diKeep();
}
function diKeep(on = true){
  try { if (!on) return localStorage.removeItem(DI_K);
    localStorage.setItem(DI_K, JSON.stringify({id:state.sub, d:today(), at:Date.now(), rest:diRest() ? {end:timer.end, total:timer.total, label:timer.label, next:timer.next} : null})); } catch {}
}
/* Au démarrage : la séance était en direct il y a moins de quatre heures, on y revient, avec le repos qui reste */
function diBoot(){
  let o = null; try { o = JSON.parse(localStorage.getItem(DI_K) || "null"); } catch {}
  const x = o && S(o.id); if (!x || o.d !== today() || x.type !== "salle" || Date.now() - o.at > 144e5 || sessDone(x)) { if (o) diKeep(false); return false; }
  Object.assign(state, {sel:o.id, tab:"seances", sub:o.id, mode:"direct"}); DI.boot = o.rest; return true;
}
function diBooted(){ const r = DI.boot; DI.boot = null; if (!r || r.end - Date.now() < 1500) return; startRest((r.end - Date.now()) / 1000, r.label, r.next); timer.total = r.total; render(); }

/* ---------- L'écran ---------- */
function diWarm(ex, i, L, kg){
  const W = warmSets(ex, kg, warmFirst(L, i)); if (!W.length) return "";
  return `<div class="di-wu"><p>${W.length > 1 ? "Avant, monte en charge" : "Avant, une série plus légère"}</p><div style="--n:${W.length}">${W.map((w, j) => { const k = `${wday()}:${state.sel}:${ex.k}:${j}`; return `<button data-act="wu" data-v="${k}" aria-pressed="${!!state.wu?.[k]}"><b>${esc(W.length > 2 ? w.t.replace(" seule", "").replace(" kg", "").replace("Poids du corps", "Corps") : w.t)}</b> × ${w.r}</button>`; }).join("")}</div></div>`;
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
  const no = `Série ${e.d + 1} sur ${e.n}`, back = filAvant()?.k || "jour/"; /* le geste « retour » montre cette page dessous */
  const head = `<header class="di-top"><button class="back di-x" data-act="di-x" data-pk="${esc(back)}" aria-label="Quitter la séance en direct">${I.close}</button>
    <p>Exercice ${i + 1} sur ${L.length}<span>encore ${diLeft(L, c)} min</span></p><button class="di-m" data-act="di-more">Plus</button></header>
    <div class="di-bar" aria-hidden="true">${E.map((z, j) => `<i style="flex-grow:${z.n}"${j === i ? ` class="c"` : ""}><b style="width:${z.done ? 100 : Math.round(z.d / z.n * 100)}%"></b></i>`).join("")}</div>`;
  const warn = pn ? `<p class="di-pain">Douleur ${esc(pn.zone.toLowerCase())}, ${pn.level} sur 10. ${pn.level >= 6 ? "Remplace cet exercice aujourd'hui." : "Charge allégée, arrête si ça monte."}</p>` : "";
  /* une supersérie se dit par le nom de l'autre exercice, pas par « A1, A2 » */
  const alt = ss ? `<p class="di-last">En alternance avec ${esc(ss.g.filter(j => j !== i).map(j => L[j].n).join(" et "))}</p>` : "";
  /* 4.8 : la raison de la charge, juste sous la dernière fois : ce qui change d'abord, en gras. Ensuite, chaque série dit ce qui change pour elle */
  const why = e.d || nl && !sug.last ? "" : sug.why, qv = sug.q || ex.rir, marge = DI_M.slice(qv[0], qv[1] + 1), der = num(doneSets(c, ex)[e.d - 1]?.kg), ec = nl || d.kg == null ? 0 : Math.round((d.kg - (e.d ? der : sug.avant ?? d.kg)) * 100) / 100;
  const quoi = timer.next && timer.total <= 15 ? "Enchaîne" : "Repos";
  ecris(rest ? `<div class="di di-r${neuf ? " in" : ""}">${head}
    <section class="di-c"><small class="di-k vh">${quoi}</small><b class="mot di-cd" id="di-cd" role="timer">${mmss(Math.ceil((timer.end - Date.now()) / 1000))}</b><i class="di-l" aria-hidden="true"></i>
      <div class="di-adj"><button data-act="di-add" data-d="-15">− 15 s</button>${DI.did ? `<p class="di-did"><span>${esc(DI.did.t)}</span><button data-act="di-undo">Corriger</button></p>` : `<small aria-hidden="true">${quoi}</small>`}<button data-act="di-add" data-d="15">+ 15 s</button></div></section>
    <section class="di-n"><div class="di-su"><div><p class="di-k">Ensuite, ${no.charAt(0).toLowerCase() + no.slice(1)}</p><h1>${esc(ex.n)}</h1></div><p class="di-q">${esc(diTxt(ex, d.kg, d.r))}</p></div>
      ${warn}${note ? `<p class="di-note">${esc(note)}</p>` : ""}
      ${e.d ? lv.y || lv.p ? `<p class="di-say${lv.w ? " w" : ""}">${[lv.y ? diGras(lv.y) : "", esc(lv.p || "")].filter(Boolean).join(" ")}</p>` : "" : why ? `<p class="di-say">${diGras(why)}</p>` : ""}${ex.bar && d.kg != null && (!e.d || d.kg !== num(doneSets(c, ex)[e.d - 1]?.kg)) ? `<p class="di-pl">${esc(diPlates(d.kg))}</p>` : ""}
      ${e.d ? "" : diWarm(ex, i, L, d.kg)}
      <button class="btn block cta" data-act="di-go">Commencer la série ${e.d + 1}</button></section></div>`
  : `<div class="di di-s${neuf ? " in" : ""}">${head}
    <section class="di-c"><p class="di-k">${no}</p><h1 style="${bigT(ex.n, 54)}">${esc(ex.n)}</h1>
      ${alt}${e.d ? `<p class="di-last">Série ${e.d} : ${esc(diFait(ex, doneSets(c, ex)[e.d - 1]))}</p>${lv.y ? `<p class="di-last di-why">${diGras(lv.y)}</p>` : ""}` : sug.last ? `<p class="di-last">${esc(diLast(sug.last, ex))}</p>` : ""}${why ? `<p class="di-last di-why">${diGras(why)}</p>` : ""}${pn && why ? "" : warn}${note ? `<p class="di-note">${esc(note)}</p>` : ""}
      ${e.d ? "" : diWarm(ex, i, L, d.kg)}</section>
    <section class="di-v${nl ? " un" : ""}">${nl ? "" : diField("kg", i, fin(d.kg), diUnit(ex), "Charge", ec) + `<i aria-hidden="true">×</i>`}${diField("r", i, d.r ?? "", u === "reps" ? "reps" : u === "s" ? "secondes" : "mètres", u === "reps" ? "Reps" : u === "s" ? "Secondes" : "Mètres")}</section>
    ${u === "s" ? `<button class="btn block di-ch" data-act="di-ch">${DI.ch ? "Arrêter le chrono" : `Chrono, ${d.r ?? ex.r[1]} s`}</button>` : ""}
    <p class="di-aim"><span>Vise ${(e.d ? lv.r : sug.R?.[0]) ?? diRange(ex.r[0], ex.r[1])} ${u}${ex.t === "carry" ? marge.length ? `, avec ${diRange(marge[0], marge[marge.length - 1])} m de marge` : "" : u === "s" ? "" : ` : il doit t'en rester ${diRange(qv[0], qv[1])}`}${ex.t === "explo" ? ". Le plus vite possible" : ""}.</span></p>
    <section class="di-b"><p id="di-ask">${ex.t === "carry" ? "Série finie ? Quelle marge te restait-il ?" : u === "s" ? "Série finie ? Tu aurais encore tenu :" : "Série finie ? Combien de reps te restait-il ?"}</p>
      <div class="di-rir${ex.t === "carry" ? " c4" : ""}" role="group" aria-labelledby="di-ask">${diRirs(ex).map(([v, l]) => `<button class="${v >= qv[0] && v <= qv[1] ? "tgt" : ""}" data-act="log" data-i="${i}" data-v="${v}" aria-label="${esc(l)} en réserve, noter la série">${l}</button>`).join("")}</div>
      ${nx != null ? `<button class="di-nx" data-act="di-to" data-i="${nx}"><span>Ensuite</span><b>${esc(L[nx].n)}</b>${I.chev}</button>` : `<p class="di-nx der">Dernier exercice</p>`}</section></div>`);
  diFit(); if (rest) diTour();
}
/* Tout tient sans défiler, même sur un petit téléphone : on resserre par étapes, l'accessoire d'abord */
function diFit(){ const el = view().querySelector(".di"), h = scroller().clientHeight; if (el) for (const k of ["t1", "t2", "t3", "t4", "t5"]) { if (el.offsetHeight <= h + 1) return; el.classList.add(k); } }
const DI_M = [0, 5, 10, 20];
const diRirs = ex => ex.t === "carry" ? [[0, "Au bout"], [1, "5 m"], [2, "10 m"], [3, "20 m+"]] : repsLabel(ex) === "s" ? [[0, "0"], [1, "5 s"], [2, "10 s"], [3, "15 s"], [4, "20 s+"]] : [[0, "0"], [1, "1"], [2, "2"], [3, "3"], [4, "4+"]];
/* « +2,5 kg : il te restait… » : ce qui change en gras, la raison derrière */
const diGras = t => { const i = t.indexOf(" : "); return i > 0 && i < 34 ? `<b>${esc(t.slice(0, i))}</b> : ${esc(t.slice(i + 3))}` : esc(t); };
const ecart = v => v ? `<em class="ecart${v < 0 ? " m" : ""}">${v > 0 ? "+" : "−"}${fk(Math.abs(v))}</em>` : "";
const diField = (f, i, val, unit, label, ec = 0) => `<div class="di-f"><label><input data-draft="${f}" data-i="${i}" inputmode="${f === "kg" ? "decimal" : "numeric"}" value="${esc(val)}" placeholder="?" style="--len:${diLen(val)}" aria-label="${label}"><span>${unit}${ecart(ec)}</span></label>
  <div><button data-act="di-step" data-f="${f}" data-d="-1" aria-label="${label} : moins">${I.minus}</button><button data-act="di-step" data-f="${f}" data-d="1" aria-label="${label} : plus">${I.add}</button></div></div>`;
/* 4.0 : le cadran s'éteint avec le repos, segment par segment ; rouge dans les dix dernières secondes, et c'est reparti */
/* 5.0 : le chrono est le mot de l'affiche, et un trait dessous se vide avec lui */
const diTour = () => { const left = Math.max(0, (timer.end - Date.now()) / 1000), l = view().querySelector(".di-l"); if (l) { l.style.setProperty("--p", clamp(left / Math.max(timer.total, left, 1), 0, 1).toFixed(4)); l.classList.toggle("bientot", left <= 10); } };

/* Appelé quatre fois par seconde pendant le repos (tickTimer, minuterie.js) */
function diTick(left){
  if (!diOn()) return;
  if (left <= 0) { if (!timer.done || $("#timer").hidden) return; clearInterval(timer.iv); timer.say = null; $("#timer").hidden = true; diKeep(); render(); diDire(); return; }
  const el = $("#di-cd"); if (!el) return; const t = mmss(Math.ceil(left)); if (el.textContent !== t) el.textContent = t;
  el.classList.toggle("bientot", left <= 5); diTour();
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
  else d[f] = f === "kg" ? foVers(foPalier(ex), num(d.kg) || 0, dir) : Math.max(0, (num(d[f]) || 0) + dir * repStep(ex)); /* 4.8 : − et + passent par les charges que tu utilises vraiment (force.js) */
  const inp = view().querySelector(`input[data-draft="${f}"]`); if (inp) { inp.value = f === "kg" ? fin(d[f]) : d[f]; inp.style.setProperty("--len", diLen(inp.value)); if (f === "kg") inp.nextElementSibling?.querySelector(".ecart")?.remove(); }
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
      ${foAjOn(ex.k) && !foAjOn(ex.k).fini ? row("fo-no", "Annuler le changement", esc(foCap(foAjDit(foAjOn(ex.k)))), `data-k="${ex.k}"`) : ""}
      ${row("ex-note", exNote(ex.k) ? "Changer la note" : "Ajouter une note", "Réglage de la machine, largeur de prise…", `data-k="${ex.k}"`)}
      ${e.d ? "" : row("swap", "Remplacer cet exercice", "La machine est prise, ou il te fait mal", `data-i="${i}"`)}
      ${row("di-skip", e.d ? "Arrêter cet exercice ici" : "Sauter cet exercice", e.d ? `${e.d} série${e.d > 1 ? "s" : ""} faite${e.d > 1 ? "s" : ""} sur ${e.n}` : "La séance continue sans lui")}
      ${row("di-exp", c.express ? "Revenir à la séance complète" : "Raccourcir à 30 minutes", c.express ? "" : "Les trois premiers exercices, trois séries au plus")}
      ${row("di-list", "Voir toute la séance", "Changer une série déjà notée, reprendre un exercice sauté")}
    </div>`);
}
function diClick(a, b){
  if (a === "di-open") diOpen(b.dataset.k);
  else if (a === "di-x") { diChOff(); diKeep(false); if (!retour()) go("jour"); }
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
ecoute(document, "touchstart", e => { DI.sw = null; if (!diOn() || e.touches.length > 1 || $("#scrim") || e.target.closest?.("input")) return; const t = e.touches[0]; if (t.clientX > 34) DI.sw = {x:t.clientX, y:t.clientY, on:false, dx:0}; }, {passive:true});
ecoute(document, "touchmove", e => { const w = DI.sw; if (!w) return; const t = e.touches[0], dx = t.clientX - w.x, dy = t.clientY - w.y, el = view().querySelector(".di");
  if (!w.on) { if (Math.abs(dx) > 12 && Math.abs(dx) > Math.abs(dy) * 1.5) { w.on = true; diHoldOff(); } else { if (Math.abs(dy) > 12) DI.sw = null; return; } }
  w.dx = dx; if (el) { el.style.transition = "none"; el.style.setProperty("--sx", Math.round(dx * .6) + "px"); el.style.setProperty("--so", String(1 - Math.min(.7, Math.abs(dx) / 320))); } }, {passive:true});
ecoute(document, "touchend", () => { const w = DI.sw; DI.sw = null; if (!w?.on) return; swp.block = Date.now(); const el = view().querySelector(".di"); if (Math.abs(w.dx) > 60 && diSide(w.dx < 0 ? 1 : -1)) return; if (el) { el.style.transition = ""; el.style.removeProperty("--sx"); el.style.removeProperty("--so"); } }, {passive:true});
/* Garder le doigt sur − ou + : la valeur défile */
function diHoldOff(){ clearTimeout(DI.hold); clearInterval(DI.hold); DI.hold = null; }
ecoute(document, "pointerdown", e => { DI.held = false; const b = e.target.closest?.('[data-act="di-step"]'); if (!b || e.button > 0) return; diHoldOff(); DI.hold = setTimeout(() => { DI.held = true; DI.hold = setInterval(() => diStep(b.dataset.f, +b.dataset.d), 95); }, 420); }, {passive:true});
["pointerup", "pointercancel", "pointerleave"].forEach(t => ecoute(document, t, diHoldOff, {passive:true}));
/* Au clavier : 0 à 4 notent la série, Espace passe le repos ou lance le chrono, ← → changent d'exercice */
function diKey(ev){
  const k = ev.key, q = s => view().querySelector(s), hit = b => { if (!b) return false; ev.preventDefault(); b.click(); return true; };
  if (/^[0-4]$/.test(k) && !ev.shiftKey) { hit(q(`.di-rir [data-v="${k}"]`)); return true; }
  if (k === " " || k === "Enter") return ev.target?.closest?.("button") ? false : hit(q('[data-act="di-go"]') || q('[data-act="di-ch"]'));
  if (k === "ArrowLeft" || k === "ArrowRight") { ev.preventDefault(); diSide(k === "ArrowRight" ? 1 : -1); return true; }
  if (k === "+" || k === "-") { ev.preventDefault(); diStep(q('input[data-draft="kg"]') ? "kg" : "r", k === "+" ? 1 : -1); return true; }
  return false;
}
famille("di-", diClick);
touche(50, ev => diOn() && diKey(ev));
champ(".di-f input", {frappe: t => { t.style.setProperty("--len", diLen(t.value)); return false; }});
quand("avant", () => { document.body.classList.toggle("di-on", diOn()); }, 20);
quand("repos", diTick);
quand("repos-retour", f => { if (f.mode !== "direct") return; diOpen(f.sub); return true; });
/* En haut de la recherche : la séance commencée */
offre("maintenant", () => { const s = !pastDay() && sessOn(today()).find(s => s.type === "salle" && sessStarted(s) && !sessDone(s)); if (!s) return; const c = getLog(today(), s.id), E = exsToday(s, c).map(ex => exState(ex, c)), n = E.reduce((a, e) => a + e.d, 0), N = E.reduce((a, e) => a + e.n, 0); return {t:`Reprendre ${motDe(s.name)[0]}`, s:`${pl(n, "série")} sur ${N}`, a:`data-act="di-open" data-k="${esc(s.id)}"`}; }, 10);
/* 6.0 : la séance commencée reste à un toucher, sur toutes les pages : une pastille au-dessus de la barre, à la place du chrono quand il ne tourne pas.
   Trois quarts d'heure sans une série, elle se retire ; Le jour, lui, propose toujours de reprendre. */
function diPastille(){
  const e = $("#encours"); if (!e) return; const s = !pastDay() && sessions("salle").find(s => getLog(today(), s.id) && sessStarted(s) && !sessDone(s)), /* même une séance prévue un autre jour */ c = s && getLog(today(), s.id), t = c ? Math.max(0, ...Object.values(c.sets || {}).flat().map(z => z?.t || 0)) : 0;
  const vu = !!s && Date.now() - t < 27e5 && $("#timer").hidden && !(state.tab === "seances" && state.sub === s.id) && !(state.tab === "jour" && !state.sub) /* Le jour la propose déjà en grand */; e.hidden = !vu; document.body.classList.toggle("enc-on", vu); if (!vu) return;
  const E = exsToday(s, c).map(ex => exState(ex, c)), h = `<i aria-hidden="true"></i><span><span class="vh">Reprendre </span><b>${esc(motDe(s.name)[0])}</b><small>${pl(E.reduce((a, z) => a + z.d, 0), "série")} sur ${E.reduce((a, z) => a + z.n, 0)}</small></span>`;
  e.dataset.k = s.id; if (e._h !== h) { e._h = h; e.innerHTML = h; }
}
quand("dessine", diPastille, 62); quand("minute", diPastille, 60); quand("repos-fini", diPastille);
