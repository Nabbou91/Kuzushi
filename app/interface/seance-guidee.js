/* Tako · interface/seance-guidee.js
   Le plein écran d'une séance guidée, une étape à la fois. Chaque sorte (cardio, étirements, rounds, drill) se branche dessus. */
"use strict";
/* une sorte de séance guidée qui a son propre écran : GUIDES.drill = {dessine, dit, fin, ferme} */
const GUIDES = {};
let run = null;
const RUN_K = "kuzushi.run"; /* sur ce téléphone seulement : la séance guidée en cours, si iOS ferme l'app */
const remain = () => run.hold ? run.left : Math.max(0, run.end - Date.now());
/* 2.115 : une étape sans durée (un effort en distance) se chronomètre ; on passe à la suite avec « Fait ». */
const phEnd = (ph, at = Date.now()) => ph.s ? at + ph.s * 1000 : Infinity;

/* ---------- La voix ----------
   Celle du téléphone, lue sur place : elle annonce l'étape qui commence, pour garder les yeux fermés ou le téléphone posé loin. */
const voixCan = () => "speechSynthesis" in window && typeof SpeechSynthesisUtterance === "function";
function dire(t){
  if (!P().voix || !voixCan() || !t) return;
  try { speechSynthesis.cancel(); const u = dire.u = new SpeechSynthesisUtterance(t), v = speechSynthesis.getVoices().find(z => /^fr/i.test(z.lang) && z.localService); u.lang = "fr-FR"; if (v) u.voice = v; speechSynthesis.speak(u); } catch {}
}
const dureeVoix = s => { const m = Math.floor(s / 60), r = Math.round(s % 60), p = (n, u) => `${n} ${u}${n > 1 ? "s" : ""}`; return !m ? p(r, "seconde") : r ? `${p(m, "minute")} ${r}` : p(m, "minute"); };

/* ---------- Le déroulé ----------
   x0 : ce qui n'est pas une séance enregistrée, un drill (driller.js) ou des rounds réglés d'avance ({R}) */
function startRunner(id, kind, x0){
  const x = x0 || S(id), kd = kind || (x?.type === "cardio" ? "cardio" : "mob"), p = runPhases(kd, x); if (!p.length) return;
  if (annonce("avant-guide", id, x0)) return;
  audio(); stopRunner(); closeSheet(true); $("#toast")?.remove(); annonce("silence");
  run = {id:x && !x0 ? id : null, x:x0 || null, kind:kd, p, k:0, hold:false, left:0, t0:Date.now(), end:phEnd(p[0]), sp:0, dn:{}};
  runOpen(); SFX.soft(); runSay(); runKeep();
}
function runOpen(){
  const el = document.createElement("div"); el.className = "runner"; el.id = "runner"; el.setAttribute("role", "dialog"); el.setAttribute("aria-modal", "true"); el.setAttribute("aria-label", "Séance guidée");
  document.body.append(el); document.body.classList.add("run-on"); keepAwake(); run.iv = setInterval(drawRunner, 250); drawRunner(true);
}
function stopRunner(){ Object.values(GUIDES).forEach(g => g.ferme?.()); if (run) { clearInterval(run.iv); try { if (voixCan()) speechSynthesis.cancel(); localStorage.removeItem(RUN_K); } catch {} } run = null; $("#runner")?.remove(); document.body.classList.remove("run-on"); wakeSync(); }
/* L'étape en cours ; pendant la mise en place, celle qu'on prépare */
const runCur = () => { const ph = run.p[run.k]; return ph.pre ? run.p[run.k + 1] : ph; };
const runSpent = () => run.sp + (run.p[run.k].pre ? 0 : (run.hold ? run.hAt : Date.now()) - run.t0);
const runLeft = () => (run.end === Infinity ? 0 : remain() / 1000) + run.p.slice(run.k + 1).reduce((a, z) => a + z.s, 0);
function drawRunner(full){
  if (!run) return;
  const now = Date.now(); let moved = false;
  /* téléphone verrouillé, iOS met l'app en pause : au retour, on est là où on en serait, pas là où on l'a laissée */
  while (!run.hold && run.end <= now) {
    const at = run.end, ph = run.p[run.k]; if (!ph.pre) { run.sp += at - run.t0; if (run.kind === "drill") run.dn[ph.j] = (run.dn[ph.j] || 0) + at - run.t0; }
    if (run.k >= run.p.length - 1) return runEnd();
    run.k++; run.t0 = at; run.end = phEnd(run.p[run.k], at); run.b = null; moved = true;
  }
  if (moved) { runCue(); runKeep(); full = true; }
  const ph = run.p[run.k], l = ph.s ? Math.ceil(remain() / 1000) : Math.floor(((run.hold ? run.hAt : now) - run.t0) / 1000), el = $("#runner");
  if (full) { const A = run.p.filter(z => !z.pre), n = A.indexOf(runCur()), neuf = run.vu !== n; run.vu = n; if (GUIDES[run.kind]) GUIDES[run.kind].dessine(A, n, neuf); else el.innerHTML = runHtml(A, n, neuf); frTypo(el); }
  const c = $("#rclock"), t = mmss(l); if (c.textContent !== t) c.textContent = t; if (full) runFit();
  const e = $("#rleft"), g = runLeftTxt(); if (e && e.textContent !== g) e.textContent = g;
  if (!ph.pre && ph.s) { const b = $("#rcur"); if (b) b.style.width = `${((1 - remain() / 1000 / ph.s) * 100).toFixed(1)}%`; cdTour(el, remain() / 1000, ph.s, Math.min(10, ph.s / 4)); }
  else if (ph.pre) cdTour(el, 0, 0);
  c.classList.toggle("bientot", !!ph.s && l <= 3 && run.kind !== "mob");
  /* les trois dernières secondes d'un effort ; pour les rounds, le claquoir à dix secondes de la fin, comme en compétition */
  if (ph.s && !run.hold && l !== run.b) { run.b = l; if (run.kind !== "mob" && (ph.s >= 15 || ph.pre)) { if (l > 0 && l <= 3) SFX.tick(); else if (l === 10 && ["rounds", "drill"].includes(run.kind) && ph.s > 20) SFX.warn(); } }
}
const runLeftTxt = () => { if (run.kind === "drill" && !run.x.m) return ""; const s = runLeft(), inf = run.p.slice(run.k).some(z => !z.pre && !z.s); return s < 5 ? "" : `encore ${s < 60 ? "moins d'une minute" : `${Math.round(s / 60)} min`}${inf ? " et la distance" : ""}`; };
function runCue(){
  const ph = run.p[run.k];
  if (ph.w === "change") SFX.done(); else if (ph.pre) SFX.soft(); else if (["rounds", "drill"].includes(run.kind) || /red/.test(ph.k)) SFX.bell(); else if (run.kind === "mob") SFX.chime(); else SFX.soft();
  runSay();
}
function runSay(){
  const ph = run.p[run.k], c = runCur(), prev = run.p.filter(z => !z.pre)[run.p.filter(z => !z.pre).indexOf(c) - 1]; let t = "";
  if (run.kind === "mob") { if (ph.pre) t = prev?.n === c.n && c.a ? c.a : `${c.n}. ${c.a}`; }
  else if (GUIDES[run.kind]) t = GUIDES[run.kind].dit(ph, c);
  else if (ph.pre) t = "Prépare-toi.";
  else t = `${ph.l.replace(/ · /g, ", ")}${run.kind === "cardio" && ph.s ? `, ${dureeVoix(ph.s)}` : ""}.`;
  if (t && P().voix) setTimeout(() => { if (run) dire(t); }, 650);
}

/* ---------- L'écran ---------- */
const GDI = {prev:'<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M6 5.5a1 1 0 0 1 2 0v13a1 1 0 0 1-2 0zM19 6.1v11.8c0 .8-.9 1.3-1.6.8l-8.2-5.9a1 1 0 0 1 0-1.6l8.2-5.9c.7-.5 1.6 0 1.6.8z"/></svg>',
  next:'<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M16 5.5a1 1 0 0 1 2 0v13a1 1 0 0 1-2 0zM5 6.1v11.8c0 .8.9 1.3 1.6.8l8.2-5.9a1 1 0 0 0 0-1.6L6.6 5.3C5.9 4.8 5 5.3 5 6.1z"/></svg>'};
function runHtml(A, n, neuf){
  const ph = run.p[run.k], c = A[n], nx = A[n + 1], mob = run.kind === "mob", T = ph.s;
  const over = [run.hold ? "En pause" : ph.pre ? (mob ? "Place-toi" : "Prépare-toi") : "", mob ? c.a : ""].filter(Boolean).join(" · ");
  const nxt = !nx ? "" : mob ? (nx.n === c.n ? nx.a || nx.n : nx.n) : nx.l;
  return `<div class="di gd gd-${run.kind}${neuf ? " in" : ""}${run.hold ? " hold" : ""}${ph.pre ? " pre" : ""}">
    <header class="di-top"><button class="back di-x" data-act="run-close" aria-label="Arrêter la séance">${I.close}</button>
      <p>${run.kind === "rounds" ? "Rounds" : `Étape ${n + 1} sur ${A.length}`}<span id="rleft">${runLeftTxt()}</span></p>
      ${voixCan() ? `<button class="di-m gd-v" data-act="run-voix" aria-pressed="${!!P().voix}">Voix<span>${P().voix ? "activée" : "coupée"}</span></button>` : "<i></i>"}</header>
    <div class="di-bar${A.length > 16 ? " serre" : ""}" aria-hidden="true">${A.map((z, j) => `<i style="flex-grow:${z.s || Math.round((z.dist || 1000) * .3)}"${j === n ? ` class="c"` : ""}><b${j === n ? ` id="rcur"` : ""} style="width:${j < n ? 100 : 0}%"></b></i>`).join("")}</div>
    <section class="di-c">${over ? `<p class="di-k">${esc(over)}</p>` : ""}<h1 style="${bigT(mob ? c.n : c.l, run.kind === "rounds" ? 48 : 42)}">${esc(mob ? c.n : c.l)}</h1>
      ${T ? `<div class="cdr" data-act="run-pause">${anneau("cd", 1, {vif:1, or:false, barre:run.kind === "rounds"})}<span class="rd-m"><b class="di-cd" id="rclock" role="timer"></b></span></div>` : `<b class="di-cd" id="rclock" role="timer" data-act="run-pause"></b>`}
      ${c.z ? `<p class="di-q">${esc(c.z)}</p>` : ""}</section>
    <section class="gd-i">${mob ? `<ol>${c.how.map(h => `<li>${esc(h)}</li>`).join("")}</ol>${c.feel ? `<p><b>Tu dois sentir</b> ${esc(c.feel)}</p>` : ""}` : c.i ? `<p>${esc(c.i)}</p>` : ""}</section>
    <section class="di-n"><p class="gd-nx">${nx ? `<span>Ensuite</span><b>${esc(nxt)}</b><em>${nx.s ? durTxt(nx.s) : ""}</em>` : `<span>Dernière étape</span>`}</p>
      <div class="gd-c"><button data-act="run-prev" aria-label="Revenir au début de l'étape">${GDI.prev}</button>
        ${T ? `<button class="${run.hold ? "on" : ""}" data-act="run-pause">${run.hold ? I.play + "Reprendre" : I.pause + "Pause"}</button><button data-act="run-next" aria-label="Étape suivante">${GDI.next}</button>`
      : `<button class="on" data-act="run-next">${I.check}Fait</button><button data-act="run-pause" aria-label="${run.hold ? "Reprendre" : "Pause"}">${run.hold ? I.play : I.pause}</button>`}</div></section></div>`;
}
addEventListener("resize", () => { if (run) runFit(); });
/* Tout tient sans défiler : le temps d'abord, puis les consignes ; ce qui dépasse se resserre */
function runFit(){ const el = $("#runner .di"), h = $("#runner")?.clientHeight; if (el) el.classList.remove("t1", "t2", "t3"); if (el) for (const k of ["t1", "t2", "t3"]) { if (el.offsetHeight <= h + 1) return; el.classList.add(k); } }

/* ---------- La fin ---------- */
function runEnd(){
  const r = run, x = S(r.id), n = r.p.filter(z => !z.pre).length; stopRunner(); SFX.finish(); dire("C'est terminé.");
  if (GUIDES[r.kind]) { const f = GUIDES[r.kind].fin(r); toast(f.t, f.undo && "Annuler", f.undo, 7000); return; }
  if (!x) { toast(`${n > 1 ? "Rounds terminés" : "Round terminé"}. Bien joué.`); return; }
  const undo = runLog(x, r), d = getLog(wday(), x.id); render();
  const F = r.kind === "rounds" && typeof matFin === "function" ? matFin(x, d) : x.type === "cardio" ? [[d.minutes, "min"], d.km ? [d.km, "km"] : [null]] : [[Math.max(1, Math.round(r.sp / 6e4)), "min"], [(x.items || []).length, x.id === HX_ID ? "exercices" : "étirements"]];
  if (wday() !== today() || !finShow(x, F, undo, "Ne pas compter cette séance")) toast("Séance terminée. Bien joué.");
}
/* Ce qui est noté : fait, et pour le cardio le temps et la distance vraiment faits. Rien à remplir. */
function runLog(x, r){
  const k = logId(wday(), x.id), had = DB.logs[k] ? JSON.parse(JSON.stringify(DB.logs[k])) : null, d = DB.logs[k] || {kind:x.id, date:wday()}, min = Math.max(1, Math.round(r.sp / 6e4));
  d.done = true; delete d.auto; if (x.type === "cardio") { d.minutes = min; const km = Object.keys(r.dn).reduce((a, k) => a + (r.p[k]?.dist || 0), 0); if (km) d.km = Math.round(km / 10) / 100; }
  if (r.kind === "rounds") { d.rounds = r.p.filter(z => /^Round/.test(z.l || "")).length; d.minutes ??= typeof matUsual === "function" ? matUsual(x) : x.dur || 90; }
  putLog(d); return () => { if (had) DB.logs[k] = had; else delete DB.logs[k]; persist(); render(); };
}
/* Fermer : une séance à peine commencée se ferme et peut se reprendre ; bien entamée, on demande si elle compte */
function runClose(){
  if (!run) return; const min = Math.round(runSpent() / 6e4), x = S(run.id), tot = phasesDur(run.p.filter(z => !z.pre));
  if (!run.hold) runHold();
  if (min >= 3 && x && run.kind !== "rounds") { openSheet(`<h2>Tu t'arrêtes là ?</h2><p class="small">${min} minutes faites${tot ? ` sur ${tot}` : ""}.</p><button class="btn block" style="margin-top:14px" data-act="run-count">Compter ces ${min} minutes</button><button class="btn block sec" style="margin-top:8px" data-act="run-back">Reprendre</button><button class="btn block line" style="margin-top:8px" data-act="run-quit">Ne pas compter</button>`, false); return; }
  runQuit();
}
function runQuit(){ const r = run; if (r?.kind === "drill" && !r.p[r.k].pre) { const j = r.p[r.k].j; r.dv = [j, r.dn[j]]; r.dn[j] = (r.dn[j] || 0) + runSpent() - r.sp; r.sp0 = r.sp; r.sp = runSpent(); }
  stopRunner(); closeSheet(); if (!r) return; toast(r.kind === "rounds" ? "Chrono arrêté." : GUIDES[r.kind] ? GUIDES[r.kind].fin(r, true).t : "Séance arrêtée.", "Reprendre", () => { if (run) return; if (r.dv) { r.sp = r.sp0; r.dn[r.dv[0]] = r.dv[1] || 0; delete r.dv; } run = r; runOpen(); runHold(); }); }
function runHold(){
  if (run.hold) { const p = Date.now() - run.hAt; run.t0 += p; if (run.end !== Infinity) run.end = Date.now() + run.left; run.hold = false; }
  else { run.left = run.end === Infinity ? Infinity : remain(); run.hAt = Date.now(); run.hold = true; }
  runKeep(); drawRunner(true);
}

/* ---------- Si iOS ferme l'app ---------- */
function runKeep(){ if (!run) return; try { const {id, x, kind, k, hold, left, hAt, t0, end, sp, dn, p} = run; localStorage.setItem(RUN_K, JSON.stringify({id, x, kind, k, hold, left, hAt, t0, end, sp, dn, n:p.length, d:today(), at:Date.now()})); } catch {} }
document.addEventListener("visibilitychange", () => { if (!run) return; if (document.hidden) runKeep(); else { keepAwake(); drawRunner(); } });
/* Au démarrage : la séance tournait encore il y a peu, on la retrouve où elle en est. Si elle a eu le temps de finir, on demande. */
function runBoot(){
  let o = null; try { o = JSON.parse(localStorage.getItem(RUN_K) || "null"); localStorage.removeItem(RUN_K); } catch {}
  if (!o || o.d !== today() || Date.now() - o.at > 54e5) return false;
  const x = S(o.id), p = runPhases(o.kind, o.x || x), r = {id:x ? o.id : null, x:o.x || null, kind:o.kind, p, k:o.k, hold:!!o.hold, left:o.left ?? Infinity, hAt:o.hAt, t0:o.t0, end:o.end ?? Infinity, sp:o.sp || 0, dn:o.dn || {}};
  if (p.length !== o.n || !p[o.k]) return false;
  if (r.hold || r.end + p.slice(o.k + 1).reduce((a, z) => a + (z.s || 1e9), 0) * 1000 > Date.now()) { run = r; runOpen(); return true; }
  if (!x || o.kind === "rounds") return false;
  r.sp = p.reduce((a, z) => a + (z.pre ? 0 : z.s), 0) * 1000; sheetState.late = {x, r};
  openSheet(`<h2>${esc(x.name)} : tu es allé au bout ?</h2><p class="small">L'app s'est fermée pendant la séance.</p><button class="btn block" style="margin-top:14px" data-act="run-late">Oui, ${Math.round(r.sp / 6e4)} minutes</button>`); return true;
}

/* ---------- Les gestes ---------- */
function runClick(a, b){
  if (a === "run") startRunner(b.dataset.k);
  else if (a === "run-late") { const z = sheetState.late; closeSheet(); if (z) { const u = runLog(z.x, z.r); render(); toast("Séance comptée.", "Annuler", u); } }
  else if (!run) return /^run-/.test(a);
  else if (a === "run-close") runClose();
  else if (a === "run-quit") runQuit();
  else if (a === "run-back") { closeSheet(); if (run.hold) runHold(); }
  else if (a === "run-count") { closeSheet(true); const r = run, x = S(r.id); r.sp = runSpent(); stopRunner(); const u = runLog(x, r); render(); toast("Séance comptée.", "Annuler", u); }
  else if (a === "run-pause") runHold();
  else if (a === "run-next") { if (run.p[run.k].dist) run.dn[run.k] = 1; if (run.hold) { run.t0 += Date.now() - run.hAt; run.hold = false; } run.end = Date.now(); drawRunner(); }
  else if (a === "run-prev") runPrev();
  else if (a === "run-voix") { P().voix = !P().voix; persist(); if (P().voix) dire("La voix annonce chaque étape."); else try { speechSynthesis.cancel(); } catch {} drawRunner(true); }
  else return false;
  return true;
}
/* Comme sur un lecteur : d'abord le début de l'étape, puis, si on insiste, celle d'avant */
function runPrev(){
  const P_ = run.p, deb = k => P_[k].pre ? k : P_[k - 1]?.pre ? k - 1 : k, d0 = deb(run.k), fait = !P_[run.k].pre && (run.hold ? run.hAt : Date.now()) - run.t0 > 3000;
  const k = fait || !d0 ? d0 : deb(d0 - 1); if (run.kind !== "drill") for (let j = k; j < P_.length; j++) delete run.dn[j];
  Object.assign(run, {k, hold:false, t0:Date.now(), end:phEnd(P_[k]), b:null, vu:null}); runSay(); runKeep(); drawRunner(true);
}
/* Au clavier : Espace met en pause, ← et → changent d'étape, Échap arrête */
function runKey(ev){
  const k = ev.key, hit = a => { ev.preventDefault(); $(`#runner [data-act="${a}"]`)?.click(); return true; };
  if (k === " " || k === "Enter") return ev.target?.closest?.("button") ? true : hit(run.end === Infinity ? "run-next" : "run-pause");
  return k === "ArrowLeft" ? hit("run-prev") : k === "ArrowRight" ? hit("run-next") : k === "Escape" ? hit("run-close") : true;
}
famille(/^run($|-)/, runClick);
touche(10, ev => !!run && !$("#scrim") && runKey(ev));
couche({ouverte:() => !!run, ferme:() => runClose()});
