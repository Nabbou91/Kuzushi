/* ============================== LES SÉANCES GUIDÉES (2.141) ==============================
   Cardio, étirements, échauffement et rounds au tapis : une étape à la fois, en plein écran, le temps en très grand, lisible du
   bout de la pièce. Une étape finie appelle la suivante : un son et, si on le veut, la voix du téléphone disent ce qui vient.
   Une étape = {l, s, i, k} (cardioPhases, mobPhases, runPhases) ; s en secondes, ou 0 : on chronomètre et on attend « Fait ».
   n et a : le nom de l'étirement et le côté ou la série ; how et feel : comment faire et quoi sentir ; z : la zone cardiaque.
   pre: 1 = les secondes pour se mettre en place. Elles ne comptent pas comme une étape. */
"use strict";
let run = null;
const RUN_K = "kuzushi.run"; /* sur ce téléphone seulement : la séance guidée en cours, si iOS ferme l'app */
const remain = () => run.hold ? run.left : Math.max(0, run.end - Date.now());
/* 2.115 : une étape sans durée (un effort en distance) se chronomètre ; on passe à la suite avec « Fait ». */
const phEnd = (ph, at = Date.now()) => ph.s ? at + ph.s * 1000 : Infinity;
const phasesDur = p => Math.round(p.reduce((a, x) => a + x.s, 0) / 60);
/* « 4 min », « 1 min 30 », « 45 s » */
const durTxt = s => { const m = Math.floor(s / 60), r = Math.round(s % 60); return !m ? `${r} s` : r ? `${m} min ${String(r).padStart(2, "0")}` : `${m} min`; };

/* ---------- Les étapes ---------- */
function cardioPhases(x){
  if (x.proto === "perso" && typeof persoPhases === "function") return persoPhases(x);
  const hm = hrmax(), z = (a, b) => `${Math.round(hm * a)} à ${Math.round(hm * b)} bpm`, mach = (x.machine || "Vélo").toLowerCase(), Mach = mach.charAt(0).toUpperCase() + mach.slice(1), p = [];
  if (x.proto === "4x4") { p.push({l:"Échauffement", s:600, i:`${Mach}, facile. Monte doucement le rythme sur les deux dernières minutes.`, k:"var(--cardio)"});
    for (let b = 1; b <= 4; b++) { p.push({l:`Bloc fort ${b} sur 4`, s:240, z:z(.85,.95), i:"Tu peux dire 2-3 mots, pas une phrase. Même allure qu'au bloc 1.", k:"var(--red)"}); if (b < 4) p.push({l:"Récupération active", s:180, i:"Continue à bouger, facile. Ne t'arrête pas.", k:"var(--green)"}); }
    p.push({l:"Retour au calme", s:300, i:"Très facile.", k:"var(--cardio)"}); }
  else if (x.proto === "z2") { const main = Math.max(10, (num(x.dur) || 40) - 10); p.push({l:"Échauffement", s:300, i:`${Mach}, très facile.`, k:"var(--cardio)"}, {l:"Zone 2", s:main * 60, z:z(.6,.7), i:"Tu dois pouvoir parler en phrases complètes. Si tu ne peux plus, ralentis.", k:"var(--green)"}, {l:"Retour au calme", s:300, i:"Très facile.", k:"var(--cardio)"}); }
  else if (x.proto === "rounds") { const n = num(x.rounds) || 6, w = num(x.work) || 300, r = num(x.rest) || 60; p.push({l:"Échauffement", s:300, i:`${Mach}, progressif.`, k:"var(--cardio)"}); for (let b = 1; b <= n; b++) { p.push({l:`Round ${b} sur ${n}`, s:w, i:"Rythme de round au tapis : intense mais tenable jusqu'au bout.", k:"var(--red)"}); if (b < n) p.push({l:"Repos", s:r, i:"Respire par le ventre, reste debout.", k:"var(--green)"}); } p.push({l:"Retour au calme", s:180, i:"Très facile.", k:"var(--cardio)"}); }
  else if (x.proto === "frac") { const n = num(x.reps) || 10, w = num(x.work) || 30, r = num(x.rest) || 30; p.push({l:"Échauffement", s:600, i:`${Mach}, avec 2-3 accélérations de 10 s.`, k:"var(--cardio)"}); for (let b = 1; b <= n; b++) { p.push({l:`Effort ${b} sur ${n}`, s:w, i:"À fond, ou presque.", k:"var(--red)"}); if (b < n) p.push({l:"Récupération", s:r, i:"Très facile.", k:"var(--green)"}); } p.push({l:"Retour au calme", s:300, i:"Très facile.", k:"var(--cardio)"}); }
  return p;
}
/* « Écart assis · série 1 » d'« Écart assis, buste en avant » : le nom est déjà écrit en grand, il reste « Série 1 » */
function stSide(it, l){
  const p = String(l).split(" · "), full = slugify(it.n); if (p.length > 1 && full.includes(slugify(p[0]))) p.shift(); else if (p.length === 1 && slugify(p[0]) === full) p.shift();
  const t = p.join(", "); return /^\d+$/.test(t) ? `Série ${t}` : t.charAt(0).toUpperCase() + t.slice(1);
}
function mobPhases(x){ return (x.items || []).filter(id => !hxPause(x, id)).map(stretchOf).filter(Boolean).flatMap(it => it.ph.map(([l, s]) => ({l, s, n:it.n, a:stSide(it, l), how:it.how, feel:it.feel, k:"var(--souple)"}))); }
/* Le chrono de rounds : nombre, durée et repos gardés d'une fois sur l'autre */
const rndSet = () => ({n:5, w:360, r:60, ...(P().rnd || {})});
const rndDur = R => Math.round((R.n * R.w + (R.n - 1) * R.r) / 60);
const rndTxt = R => `${R.n} round${R.n > 1 ? "s" : ""} de ${durTxt(R.w)}${R.n > 1 && R.r ? `, repos ${durTxt(R.r)}` : ""}`;
function runPhases(kind, x){
  if (kind === "drill") return dgPhases(x);
  if (kind === "rounds") { const R = x?.R || rndSet(), A = [{pre:1, s:10, k:"var(--green)"}];
    for (let j = 1; j <= R.n; j++) { A.push({l:`Round ${j} sur ${R.n}`, s:R.w, k:"var(--red)", i:R.i}); if (j < R.n && R.r) A.push({l:"Repos", s:R.r, k:"var(--green)"}); } return A; }
  if (!x) return [];
  if (kind === "cardio") return cardioPhases(x);
  /* changer de côté ou relâcher prend cinq secondes, un nouvel étirement huit : elles ne se prennent plus sur le temps tenu */
  return mobPhases(x).flatMap((ph, i, A) => [{pre:1, s:i && A[i - 1].n === ph.n ? 5 : 8, k:ph.k}, ph]);
}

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
  if (id === HX_ID && !x0 && hxStop()) return openSession(id); /* un signe à montrer d'abord : la page le dit, elle ne se lance pas */
  audio(); stopRunner(); closeSheet(true); $("#toast")?.remove(); VS.vd?.pause();
  run = {id:x && !x0 ? id : null, x:x0 || null, kind:kd, p, k:0, hold:false, left:0, t0:Date.now(), end:phEnd(p[0]), sp:0, dn:{}};
  runOpen(); SFX.soft(); runSay(); runKeep();
}
function runOpen(){
  const el = document.createElement("div"); el.className = "runner"; el.id = "runner"; el.setAttribute("role", "dialog"); el.setAttribute("aria-modal", "true"); el.setAttribute("aria-label", "Séance guidée");
  document.body.append(el); document.body.classList.add("run-on"); keepAwake(); run.iv = setInterval(drawRunner, 250); drawRunner(true);
}
function stopRunner(){ dgOff(); if (run) { clearInterval(run.iv); try { if (voixCan()) speechSynthesis.cancel(); localStorage.removeItem(RUN_K); } catch {} } run = null; $("#runner")?.remove(); document.body.classList.remove("run-on"); wakeSync(); }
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
  if (full) { const A = run.p.filter(z => !z.pre), n = A.indexOf(runCur()), neuf = run.vu !== n; run.vu = n; if (run.kind === "drill") dgDraw(A, n, neuf); else el.innerHTML = runHtml(A, n, neuf); frTypo(el); }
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
  else if (run.kind === "drill") t = dgDit(ph, c);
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
  if (r.kind === "drill") { const f = dgFin(r); toast(f.t, f.undo && "Annuler", f.undo, 7000); return; }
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
  stopRunner(); closeSheet(); if (!r) return; toast(r.kind === "rounds" ? "Chrono arrêté." : r.kind === "drill" ? dgFin(r, true).t : "Séance arrêtée.", "Reprendre", () => { if (run) return; if (r.dv) { r.sp = r.sp0; r.dn[r.dv[0]] = r.dv[1] || 0; delete r.dv; } run = r; runOpen(); runHold(); }); }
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

/* ---------- Le chrono de rounds ---------- */
function rndSheet(id){
  const R = rndSet(), step = (f, l, t, m) => `<div class="field"><label>${l}</label><div class="stepper sm"><button data-act="rnd" data-f="${f}" data-d="-1" aria-label="${l} : moins">${I.minus}</button><b>${t}</b><button data-act="rnd" data-f="${f}" data-d="1" aria-label="${l} : plus">${I.add}</button></div></div>`;
  if (id !== undefined) sheetState.rnd = id;
  openSheet(`<h2>Chrono de rounds</h2><p class="small">La cloche au début et à la fin de chaque round, un coup de claquoir à dix secondes de la fin.</p>
    <div style="display:flex;flex-direction:column;gap:12px;margin-top:12px">${step("n", "Rounds", R.n)}${step("w", "Durée d'un round", durTxt(R.w))}${step("r", "Repos entre deux", R.r ? durTxt(R.r) : "Sans repos")}</div>
    <button class="btn block" style="margin-top:16px" data-act="rnd-go">${I.play}Lancer, ${rndDur(R)} min</button>`);
}
const RND = {n:[1, 1, 20], w:[30, 30, 1200], r:[15, 0, 300]};

/* ---------- Les gestes ---------- */
function runClick(a, b){
  if (a === "run") startRunner(b.dataset.k);
  else if (a === "rnd-open") rndSheet(b.dataset.k || null);
  else if (a === "rnd") { const R = rndSet(), [st, lo, hi] = RND[b.dataset.f]; R[b.dataset.f] = clamp(R[b.dataset.f] + st * +b.dataset.d, lo, hi); P().rnd = R; persist(); hap("chime"); rndSheet(); }
  else if (a === "rnd-go") startRunner(sheetState.rnd, "rounds");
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

/* ============================== LES PAGES D'UNE SÉANCE GUIDÉE ============================== */
/* Ce qui est noté ce jour-là, en une ligne, et de quoi l'enlever */
function doneLine(x, d){
  const t = [d.minutes ? `${d.minutes} min` : "", d.km ? `${String(d.km).replace(".", ",")} km` : "", d.rounds ? `${d.rounds} rounds` : "", d.rpe ? `intensité ${d.rpe}/10` : "", d.auto ? "compté tout seul" : ""].filter(Boolean).join(" · ");
  return `<div class="dn-l"><span class="okmark">${I.check}</span><p><b>${x.type === "mobilite" ? "Faite" : "Fait"}${pastDay() ? "" : " aujourd'hui"}</b>${t ? `<span>${esc(t)}</span>` : ""}</p><button class="tbtn" data-act="log-off" data-k="${x.id}">Enlever</button></div>`;
}
function logOff(id){
  const x = S(id), k = logId(wday(), id), had = DB.logs[k], D = wday(); if (!x || !had) return;
  delete DB.logs[k]; if (x.type === "combat" && typeof matSkipSet === "function") matSkipSet(D, id, true); persist(); render();
  toast(`${x.name} n'est plus compté${x.type === "mobilite" ? "e" : ""}.`, "Annuler", () => { DB.logs[k] = had; if (x.type === "combat" && typeof matSkipSet === "function") matSkipSet(D, id, false); persist(); render(); });
}
function renderCardio(x){
  const P_ = CATALOG.CARDIO[x.proto] || CATALOG.CARDIO.libre, d = getLog(wday(), x.id) || {kind:x.id, date:wday()}, ph = cardioPhases(x), done = sessDone(x);
  const perso = x.proto === "perso", km = perso ? persoKm(x) : 0, tot = phasesDur(ph), kmT = km ? String(km).replace(".", ",") + " km" : "";
  const params = perso ? [] : x.proto === "rounds" ? [["rounds","Rounds",x.rounds || 6,"",1],["work","Durée d'un round",x.work || 300,"s",15],["rest","Repos",x.rest || 60,"s",15]] : x.proto === "frac" ? [["reps","Efforts",x.reps || 10,"",1],["work","Effort",x.work || 30,"s",5],["rest","Récupération",x.rest || 30,"s",5]] : x.proto === "z2" || x.proto === "libre" ? [["dur","Durée totale",x.dur || 40,"min",5]] : [];
  /* le programme : les étapes qui se répètent sont dites une fois */
  const base = p => p.l.replace(/ \d+ sur \d+/, ""), G = []; ph.forEach(p => { const g = G.find(z => z.l === base(p) && z.s === p.s); g ? g.n++ : G.push({l:base(p), s:p.s, n:1}); });
  const line = [P_.n === x.name ? "" : P_.n, x.machine, ph.length ? [tot ? `${km ? "≈ " : ""}${tot} min` : "", kmT].filter(Boolean).join(" + ") : `${x.dur || 40} min`].filter(Boolean).join(" · ");
  const hist = allLogs().filter(l => l.kind === x.id && l.done && l.date !== wday()).length;
  view().innerHTML = `${sessBack()}${pastBanner()}
  <header class="top sl-h"><div><h1 style="${bigT(x.name, 44)}">${nomT(x.name)}</h1><p class="sub">${esc(line)}</p></div>${decBtn(x)}</header>
  ${done ? doneLine(x, d) : ""}
  ${ph.length && !pastDay() ? `<button class="btn block ${done ? "sec" : "cta"} sl-go" data-act="run" data-k="${x.id}">${I.play}${done ? "Refaire" : "Commencer"}</button>` : ""}
  ${(yd => yd ? `<div class="note yg-note-in"><b>Récupération :</b> ${esc(yd.t.split(" : ").slice(1).join(" : "))}. ${esc(yd.why)} <button class="linkbtn" data-act="yg-off" data-v="${yd.id}">Annuler</button></div>` : "")(ygCardio(x.id))}
  <p class="small sl-tip">${esc(P_.d)}</p>
  ${G.length && !perso ? `<div class="gd-p">${G.map(g => `<div><span>${esc(g.l)}</span><b>${g.n > 1 ? `${g.n} × ` : ""}${g.s ? durTxt(g.s) : ""}</b></div>`).join("")}</div>` : ""}
  ${perso ? `<section class="sec"><h2>Tes blocs</h2>${persoBlocks(x)}${km ? `<p class="small">Un effort en distance n'a pas de minuteur : la séance chronomètre, et tu touches « Fait » au bout.</p>` : ""}</section>` : ""}
  <details class="cmore sec" data-k="cdlog"${state.cmore?.cdlog ?? (!ph.length || pastDay()) ? " open" : ""}><summary><b>${done ? "Compléter" : "Noter à la main"}</b><small>Durée, distance, intensité${hist ? ", tes dernières fois" : ""}</small></summary><div class="card">
    ${cardioLogCard(x, d)}</div><div style="margin-top:10px">${watchBlock(wday() + "_" + x.id, d.watch)}</div></details>
  <details class="cmore sec" data-k="cdr"${state.cmore?.cdr ? " open" : ""}><summary><b>Régler la séance</b><small>Méthode, matériel, nom, couleur</small></summary><div class="card" style="display:flex;flex-direction:column;gap:12px">
    <div class="field"><label>Méthode</label><div class="chips">${Object.entries(CATALOG.CARDIO).map(([k, c]) => `<button class="chip" data-act="cd-proto" data-v="${k}" aria-pressed="${x.proto === k}">${c.n}</button>`).join("")}</div></div>
    <div class="field"><label>Matériel</label><div class="chips">${CATALOG.MACHINES.filter(m => m !== "Autre").map(m => `<button class="chip" data-act="cd-mach" data-v="${m}" aria-pressed="${x.machine === m}">${m}</button>`).join("")}${x.machine && !CATALOG.MACHINES.includes(x.machine) ? `<button class="chip" data-act="cd-mach" data-v="Autre" aria-pressed="true">${esc(x.machine)}</button>` : ""}<button class="chip" data-act="cd-mach" data-v="Autre">${I.add}Autre</button></div></div>
    ${params.map(([f, l, v, u, st]) => `<div class="field"><label>${l}</label>${stepper(`data-act="cd-step" data-f="${f}"`, v, u, -st, st, l, "numeric", "sm")}</div>`).join("")}
  </div>
  <div style="margin-top:12px">${field("cd-name", "Nom de la séance", x.name, `data-sf="name" maxlength="40"`)}<button class="btn block sec" style="margin-top:12px" data-act="look" data-k="${x.id}">${icOf(x)}Couleur et icône</button><button class="btn block sec" style="margin-top:8px" data-act="sess-dup" data-k="${x.id}">${I.copy}Dupliquer la séance</button><button class="btn block line" style="color:var(--rouge);margin-top:8px" data-act="del" data-v="sess" data-k="${x.id}">${I.trash}Supprimer la séance</button></div></details>`;
}

/* ---------- Mobilité : les étirements par leur nom, le détail se déplie ---------- */
function stCard(x){ return `<details class="st" data-k="st-${x.id}"${state.cmore?.["st-" + x.id] ? " open" : ""}><summary><h3 class="h3">${esc(x.n)}</h3><span class="dur">${esc(x.d)}</span></summary><ol>${x.how.map(h => `<li>${esc(h)}</li>`).join("")}</ol>${hxGeste(x)}${x.feel ? `<div class="feel">${I.ok}<span><b>Tu dois sentir</b> ${esc(x.feel)}</span></div>` : ""}${x.err ? `<div class="err">${I.warn}<span><b>Erreur fréquente :</b> ${esc(x.err)}</span></div>` : ""}</details>`; }
function renderMob(x){
  if (x.id === HX_ID) return renderHanche(x);
  const stop = (x.items || []).filter(id => hxPause(x, id)).map(stretchOf).filter(Boolean), items = (x.items || []).map(stretchOf).filter(it => it && !stop.includes(it)), ph = mobPhases(x), d = getLog(wday(), x.id), done = !!d?.done;
  view().innerHTML = `${sessBack()}${pastBanner()}
  <header class="top sl-h"><div><h1 style="${bigT(x.name, 44)}">${nomT(x.name)}</h1><p class="sub">${items.length} étirement${items.length > 1 ? "s" : ""} · ${phasesDur(ph)} min</p></div><div class="sl-b">${decBtn(x)}<button class="ibtn" data-act="mob-edit" aria-label="Modifier">${I.pencil}</button></div></header>
  ${done ? doneLine(x, d) : ""}
  ${ph.length && !pastDay() ? `<button class="btn block ${done ? "sec" : "cta"} sl-go" data-act="run" data-k="${x.id}">${I.play}${done ? "Refaire" : "Commencer"}</button>` : ""}
  ${stop.length ? `<div class="note yg-note-in"><b>${esc(hxEt(stop.map(z => z.n)))} en pause.</b> Tes hanches se calment d'abord. <button class="linkbtn" data-act="hx-np">Remettre</button></div>` : ""}
  <p class="small sl-tip">Une tension qui tire, autour de 6 sur 10, jamais une douleur vive. Respire lentement par le ventre. À chaque expiration, laisse-toi descendre un peu.</p>
  <div class="st-l">${items.map(stCard).join("") || `<p class="small">Aucun étirement. Touche le crayon pour en ajouter.</p>`}</div>
  ${items.length ? `<p class="small sl-tip"><b>Pour progresser plus vite :</b> dans la position, sans bouger, pousse 5 secondes avec le muscle étiré contre le sol. Relâche en soufflant et descends un peu plus. Deux à trois fois par étirement.</p>` : ""}`;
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
    <button class="btn block line" style="margin-top:8px;color:var(--rouge)" data-act="del" data-v="sess" data-k="${x.id}">${I.trash}Supprimer la routine</button>`);
  sheetState.mob = {id:x.id, items:[...(x.items || [])]};
}
