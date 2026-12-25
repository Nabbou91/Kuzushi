/* Kuzushi · actions, minuteurs, montre, démarrage */
"use strict";

/* 2.88 : Safari (iOS et macOS) : une classe sur <html> allège les flous et le fond, sans changer les autres navigateurs. */
const SAFARI = /applewebkit/i.test(navigator.userAgent) && /safari/i.test(navigator.userAgent) && !/(crios|fxios|chrome|chromium|android|edg)/i.test(navigator.userAgent);
if (SAFARI) document.documentElement.classList.add("sf");

/* ============================== APPLE WATCH ============================== */
function parseShortcut(txt){
  const pts = []; let kcal = null;
  String(txt || "").split(/\r?\n/).forEach(line => {
    const [a, b] = line.split(";").map(x => x && x.trim()); if (!a || b == null) return;
    if (/^kcal$/i.test(a)) { kcal = num(b); return; }
    const t = Date.parse(a.replace(" ", "T")), v = num(b);
    if (isFinite(t) && v && v > 30 && v < 240) pts.push([t, v]);
  });
  pts.sort((x, y) => x[0] - y[0]);
  if (pts.length < 5) return null;
  let i0 = pts.findIndex(p => p[1] >= 100), i1 = pts.length - 1 - [...pts].reverse().findIndex(p => p[1] >= 100);
  if (i0 < 0) { i0 = 0; i1 = pts.length - 1; }
  const L = pts.slice(i0, i1 + 1); if (L.length < 3) return null;
  const hm = hrmax(), z = [0,0,0,0,0]; let sum = 0, tw = 0, max = 0;
  for (let i = 0; i < L.length; i++) { const dt = i < L.length - 1 ? Math.min(60, (L[i+1][0] - L[i][0]) / 1000) : 5; const v = L[i][1]; sum += v*dt; tw += dt; max = Math.max(max, v); const p = v / hm; z[p < .6 ? 0 : p < .7 ? 1 : p < .8 ? 2 : p < .9 ? 3 : 4] += dt; }
  const step = Math.max(1, Math.ceil(L.length / 160)), t0 = L[0][0], hhmm = t => new Date(t).toTimeString().slice(0, 5);
  return {src:"raccourci", start:hhmm(t0), end:hhmm(L[L.length-1][0]), min:Math.round((L[L.length-1][0] - t0) / 6e4), avg:Math.round(sum/tw), max, kcal:kcal != null ? Math.round(kcal) : null, zones:z.map(s => Math.round(s/60)), pts:L.filter((_, i) => i % step === 0).map(p => [Math.round((p[0] - t0)/1000), p[1]])};
}
function hrChart(w, W){
  if (!w.pts || w.pts.length < 3) return "";
  const Hh = 120, padL = 30, padB = 18, T = w.pts[w.pts.length-1][0] || 1, hm = hrmax(), lo = 60, hi = Math.max(hm, w.max || 0) + 4;
  const x = t => padL + t / T * (W - padL - 4), y = v => 4 + (1 - (v - lo) / (hi - lo)) * (Hh - padB - 8);
  const band = (a, b, c) => `<rect x="${padL}" y="${y(hm*b).toFixed(1)}" width="${W - padL - 4}" height="${(y(hm*a) - y(hm*b)).toFixed(1)}" fill="${c}" opacity=".16"/>`;
  const ticks = [100, 140, 180].filter(v => v < hi).map(v => `<text x="${padL - 6}" y="${y(v) + 4}" text-anchor="end">${v}</text><line x1="${padL}" x2="${W-4}" y1="${y(v)}" y2="${y(v)}" stroke="var(--line)" stroke-width="1"/>`).join("");
  return `<svg class="chart" width="${W}" height="${Hh}" viewBox="0 0 ${W} ${Hh}" role="img" aria-label="Fréquence cardiaque pendant la séance">${ticks}${band(.8,.9,"var(--yellow)")}${band(.9,1.08,"var(--red)")}<polyline points="${w.pts.map(p => x(p[0]).toFixed(1) + "," + y(p[1]).toFixed(1)).join(" ")}" fill="none" class="draw" pathLength="1" stroke="var(--red-t)" stroke-width="2" stroke-linejoin="round"/><text x="${padL}" y="${Hh-2}">${esc(w.start || "0 min")}</text><text x="${W-4}" y="${Hh-2}" text-anchor="end">${esc(w.end || mmss(T))}</text></svg>
  <div class="legend"><span><i style="--k:var(--yellow)"></i>Zone 4 (80-90 %)</span><span><i style="--k:var(--red)"></i>Zone 5 (90 % et plus)</span></div>`;
}
function watchBlock(target, w){
  /* 2.130 : tant que la montre n'a jamais servi, une ligne discrète suffit (comme « Ajouter depuis un appareil » dans Strava) */
  if (!w && !Object.values(DB.logs).some(l => l && l.watch)) return `<p class="small wt-mini"><button class="linkbtn" data-act="watch" data-target="${target}">${I.watch}Importer depuis l'Apple Watch</button></p>`;
  const W = chartW();
  const tiles = w ? [["Durée", w.min != null ? `${w.min}<small> min</small>` : null],["FC moy.", w.avg ? `${w.avg}<small> bpm</small>` : null],["FC max", w.max ? `${w.max}<small> bpm</small>` : null],["Calories", w.kcal != null ? `${w.kcal}<small> kcal</small>` : null]].filter(x => x[1]) : [];
  return `<div class="card"><div class="row" style="justify-content:space-between"><h3 class="h3">Apple Watch</h3>${w ? `<span class="small">${esc(w.start ? w.start + " → " + w.end : "")}</span>` : ""}</div>
  ${w ? `<div class="tiles" style="grid-template-columns:repeat(${tiles.length > 3 ? 2 : tiles.length},minmax(0,1fr))">${tiles.map(([a, b]) => `<div class="tile"><span>${a}</span><b>${b}</b></div>`).join("")}</div>${hrChart(w, W)}${w.zones ? `<p class="small">Minutes par zone : Z1 ${w.zones[0]} · Z2 ${w.zones[1]} · Z3 ${w.zones[2]} · Z4 ${w.zones[3]} · Z5 ${w.zones[4]}</p>` : ""}`
    : `<p class="small">Après la séance : lance ton raccourci « Tako » sur l'iPhone, puis touche ce bouton. Le réglage est dans Profil → Apple Watch.</p>`}
  <div class="row mt"><button class="btn sm sec" data-act="watch" data-target="${target}">${I.watch}${w ? "Réimporter" : "Importer la séance"}</button></div></div>`;
}
async function importWatch(target){
  let txt = null;
  try { txt = await navigator.clipboard.readText(); } catch {}
  const w = txt ? parseShortcut(txt) : null;
  if (w) return storeWatch(target, w);
  openSheet(`<h2>Coller les données</h2><p class="small">Lance le raccourci « Tako », reviens ici, appuie dans la zone puis « Coller ».</p><textarea id="wpaste" placeholder="Appuie ici, puis Coller"></textarea><div class="row mt"><button class="btn block" data-act="watch-go" data-target="${target}">Importer</button></div><p class="small" id="wmsg"></p>`);
}
function storeWatch(target, w){
  const date = target.slice(0, 10), kind = target.slice(11), s = S(kind);
  const d = getLog(date, kind) || {kind, date, ...(s?.type === "salle" ? {sets:{}, forme:"normal"} : {})};
  d.watch = w; putLog(d); closeSheet(); toast("Données de la montre importées."); render();
}

/* ============================== FEUILLES ET MESSAGES ============================== */
function openSheet(html, closable = true){ const was = $("#scrim"); document.querySelectorAll(".scrim-out").forEach(x => x.remove()); closeSheet(true); const s = document.createElement("div"); s.className = "scrim" + (was ? " swap" : ""); s.id = "scrim"; s.innerHTML = `<div class="sheet" role="dialog" aria-modal="true"><div class="grab"></div>${html}${closable ? `<button class="btn block sec" style="margin-top:12px" data-act="close-sheet">Fermer</button>` : ""}</div>`; document.body.appendChild(s); frTypo(s); }
/* 2.136 : elle redescend par où elle est montée ; remplacée par une autre, elle part tout de suite */
function closeSheet(now){ const s = $("#scrim"); state.pick = null; if (!s) return; if (now === true || calm()) s.remove(); else mvSheetOut(s, now === "drag"); }
let toastT = null;
function toast(msg, action, fn, ms){
  $("#toast")?.remove(); clearTimeout(toastT);
  const t = document.createElement("div"); t.className = "toast"; t.id = "toast"; t.setAttribute("role", "status");
  t.innerHTML = `<span>${esc(msg)}</span>${action ? `<button>${esc(action)}</button>` : ""}`;
  if (action) t.querySelector("button").onclick = () => { fn(); t.remove(); };
  document.body.appendChild(t); toastT = setTimeout(() => mvToastOut(t), ms || (action ? 5000 : 2600));
}
function openCoach(q = "", extra = ""){
  sheetState.coachExtra = extra;
  openSheet(`<h2>Demander à ${aiName()}</h2><p class="small">Ta question part avec ton profil, ta semaine et tes dernières séances. ${aiName()} s'ouvre avec tout déjà écrit ; si le champ est vide, colle (c'est aussi copié).</p>
  <div class="chips" style="margin-top:10px">${["Plan de jeu pour mon prochain open mat","Pourquoi je stagne sur un exercice ?","Je suis fatigué : j'adapte comment ma semaine ?","Que manger avant et après l'entraînement ?","Quelle technique travailler en priorité ?"].map(t => `<button class="chip" data-act="coach-preset" data-v="${esc(t)}">${esc(t)}</button>`).join("")}</div>
  <textarea id="coachq" style="margin-top:10px" placeholder="Ex. : la machine est prise, je remplace par quoi ?">${esc(q)}</textarea>
  <button class="btn block" style="margin-top:12px" data-act="coach-go">${I.claude}Envoyer à ${aiName()}</button>`);
}
function openPaste(kind){
  const label = {exercice:"l'exercice", seance:"la séance", programme:"le programme"}[kind] || "la réponse";
  openSheet(`<h2>Coller la réponse</h2><p class="small">Dans ${aiName()}, copie toute la réponse (ou juste le bloc de code à la fin), puis colle-la ici. Tako ajoute ${label} tout seul.</p>
    ${kind === "programme" ? `<div class="field" style="margin-top:10px"><label>Tes séances de salle actuelles</label>${seg("ai-replace", sheetState.ai?.replace ? 1 : 0, [[1,"Les remplacer"],[0,"Garder et ajouter"]])}</div>` : ""}
    <textarea id="aipaste" placeholder="Appuie ici, puis Coller" style="margin-top:10px"></textarea>
    <button class="btn block" style="margin-top:12px" data-act="ai-import" data-v="${kind}">Importer</button><p class="small" id="aimsg"></p>`);
}
function aiImport(kind){
  const o = parseAI($("#aipaste")?.value), msg = t => { const el = $("#aimsg"); if (el) el.textContent = t; };
  if (!o) return msg("Je ne trouve pas le bloc de code dans ce texte. Copie toute la réponse, jusqu'au bloc qui commence par { et finit par }.");
  const ctx = sheetState.ai || {}, x = S(ctx.sid);
  const k = o.kuzushi || (o.seances ? "programme" : o.ex ? "seance" : "exercice");
  if (k === "exercice") {
    const e = cleanEx(o); if (!e) return msg("L'exercice n'a pas de nom : vérifie la réponse.");
    if (!x || x.type !== "salle") return msg("Ouvre d'abord une séance de salle.");
    if (ctx.i != null && x.ex[ctx.i]) { const old = x.ex[ctx.i]; x.ex[ctx.i] = {...e, k:old.k, n:old.n, start:old.start}; toast(`« ${old.n} » mis à jour.`); }
    else { if (x.ex.some(z => z.k === e.k)) e.k = e.k + "-" + x.ex.length; x.ex.push(e); toast(`« ${e.n} » ajouté.`); }
  } else if (k === "seance") {
    const ex = (o.ex || []).map(cleanEx).filter(Boolean); if (!ex.length) return msg("La séance ne contient aucun exercice lisible.");
    dedupe(ex);
    if (x && x.type === "salle") { x.ex = ex.map(e => { const old = x.ex.find(z => z.k === e.k); return old ? {...e, start:old.start} : e; }); if (o.name) x.name = String(o.name).slice(0, 40); toast("Séance mise à jour."); }
    else { const s = addSession({id:uid("salle"), type:"salle", name:String(o.name || "Séance").slice(0, 40), dur:60, ex}); state.sub = s.id; toast("Séance ajoutée."); }
  } else if (k === "programme") {
    const L = (o.seances || []).map(s => ({name:String(s.name || "Séance").slice(0, 40), ex:dedupe((s.ex || []).map(cleanEx).filter(Boolean))})).filter(s => s.ex.length);
    if (!L.length) return msg("Le programme ne contient aucune séance lisible.");
    const replace = !!sheetState.ai?.replace, slots = [];
    if (replace) { ORDER.forEach(d => dayIds(d).forEach((id, j) => { if (S(id).type === "salle") slots.push([d, j]); })); sessions("salle").forEach(s => removeSession(s.id)); }
    const made = L.map(s => addSession({id:uid("salle"), type:"salle", name:s.name, dur:60, ex:s.ex}));
    slots.forEach(([d, j], n) => { const id = made[n % made.length].id; const arr = DB.week[d]; arr.splice(Math.min(j, arr.length), 0, id); });
    toast(`${made.length} séance${made.length > 1 ? "s" : ""} ajoutée${made.length > 1 ? "s" : ""}.` + (slots.length ? "" : " Place-les dans Ma semaine."));
    state.tab = "seances"; state.sub = slots.length ? null : "semaine";
  }
  persist(); closeSheet(); state.draft = {}; render();
}
function dedupe(ex){ const seen = new Set(); ex.forEach((e, i) => { while (seen.has(e.k)) e.k += "-" + i; seen.add(e.k); }); return ex; }

/* ============================== MINUTEUR DE REPOS ============================== */
const timer = {end:0, total:0, label:"", iv:null, done:false};
let AC = null, wake = null;
function audio(){ try { AC = AC || new (window.AudioContext || window.webkitAudioContext)(); AC.resume?.(); } catch {} if (P().lockBell) lbBell(); }
function beep(){ SFX.bell(); }
/* ============================== SONS ==============================
   Instruments japonais synthétisés, sans fichier : koto pincé (Karplus-Strong), rin (bol de temple),
   hyōshigi (claquoirs en bois), fūrin (clochette de verre), souffle de shakuhachi.
   Gamme yo (ré mi sol la si) et une petite réverbération de salle en bois. */
try { if (navigator.audioSession) navigator.audioSession.type = "ambient"; } catch {}
const YO = [146.83, 164.81, 196, 220, 246.94, 293.66, 329.63, 392, 440, 493.88, 587.33, 659.26, 783.99, 880, 987.77, 1174.66];
const SND = {bus:null, kc:new Map()};
function bus(){
  if (SND.bus && SND.bus.ctx === AC) return SND.bus;
  const out = AC.createDynamicsCompressor(); out.threshold.value = -14; out.ratio.value = 3; out.connect(AC.destination);
  const dry = AC.createGain(); dry.gain.value = .9; dry.connect(out);
  const rv = AC.createConvolver(), len = AC.sampleRate * 2.4, ir = AC.createBuffer(2, len, AC.sampleRate);
  for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); for (let i = 0; i < len; i++) { const u = i / len; d[i] = (Math.random() * 2 - 1) * Math.pow(1 - u, 3.2) * (i < AC.sampleRate * .012 ? i / (AC.sampleRate * .012) : 1); } }
  rv.buffer = ir; const lp = AC.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 4200; const wet = AC.createGain(); wet.gain.value = .32; rv.connect(lp); lp.connect(wet); wet.connect(out);
  const inp = AC.createGain(); inp.connect(dry); inp.connect(rv);
  return SND.bus = {ctx:AC, inp};
}
const at = t => AC.currentTime + .01 + t;
function env(g, s, a, d, peak){ g.gain.setValueAtTime(0.0001, s); g.gain.exponentialRampToValueAtTime(peak, s + a); g.gain.exponentialRampToValueAtTime(0.0001, s + a + d); }
/* Corde pincée : bruit filtré qui tourne dans une boucle amortie, comme une corde de koto. */
function kotoBuf(f, bright){
  const k = f.toFixed(2) + bright; if (SND.kc.has(k)) return SND.kc.get(k);
  const sr = AC.sampleRate, n = Math.round(sr / f), len = Math.round(sr * 2.6), b = AC.createBuffer(1, len, sr), y = b.getChannelData(0);
  let prev = 0; for (let i = 0; i < n; i++) { const w = Math.random() * 2 - 1; prev = prev + (w - prev) * bright; y[i] = prev * (.6 + .4 * Math.sin(Math.PI * i / n)); }
  const damp = .4985 + Math.min(.0012, f / 900000); for (let i = n; i < len; i++) y[i] = damp * (y[i - n] + (i > n ? y[i - n - 1] : 0));
  SND.kc.set(k, b); return b;
}
function koto(f, t = 0, g = .35, bright = .55){ const s = at(t), src = AC.createBufferSource(), v = AC.createGain(), hp = AC.createBiquadFilter(), bd = AC.createBiquadFilter();
  src.buffer = kotoBuf(f, bright); hp.type = "highpass"; hp.frequency.value = 90; bd.type = "peaking"; bd.frequency.value = f * 3; bd.gain.value = 4; bd.Q.value = 1.2;
  v.gain.setValueAtTime(g, s); v.gain.setTargetAtTime(0.0001, s + 1.4, .35); src.connect(hp); hp.connect(bd); bd.connect(v); v.connect(bus().inp); src.start(s); src.stop(s + 2.6); }
/* Partiels inharmoniques qui battent doucement : rin, fūrin, bois. */
function modal(f, t, parts, g){ const s = at(t); parts.forEach(([r, a, d, beat = 0]) => [0, beat].filter((x, i) => !i || beat).forEach(bt => { const o = AC.createOscillator(), v = AC.createGain(); o.type = "sine"; o.frequency.value = f * r + bt; env(v, s, .004, d, g * a * (beat ? .6 : 1)); o.connect(v); v.connect(bus().inp); o.start(s); o.stop(s + d + .1); })); }
function noise(t, d, type, freq, q, g){ const s = at(t), len = Math.ceil(AC.sampleRate * (d + .05)), b = AC.createBuffer(1, len, AC.sampleRate), x = b.getChannelData(0); for (let i = 0; i < len; i++) x[i] = Math.random() * 2 - 1;
  const src = AC.createBufferSource(), fl = AC.createBiquadFilter(), v = AC.createGain(); src.buffer = b; fl.type = type; fl.frequency.value = freq; fl.Q.value = q; env(v, s, .002, d, g); src.connect(fl); fl.connect(v); v.connect(bus().inp); src.start(s); src.stop(s + d + .05); return {fl, s}; }
const rin = (f, t = 0, g = .2) => { modal(f, t, [[1, 1, 5.5, .8], [2.71, .45, 3.2, 1.3], [5.15, .2, 1.8, 2.1], [8.43, .08, .9]], g); noise(t, .02, "highpass", 3000, .7, g * .25); };
const furin = (f, t = 0, g = .1) => { modal(f, t, [[1, 1, 1.6, 1.5], [2.76, .35, .8], [5.4, .15, .4]], g); noise(t, .008, "highpass", 6000, .7, g * .4); };
const wood = (f, t = 0, g = .3) => { modal(f, t, [[1, 1, .14], [2.57, .4, .06], [4.1, .2, .035]], g); noise(t, .025, "bandpass", f * 2.2, 3, g * .5); };
const clack = (t = 0, g = .5) => { modal(1150, t, [[1, 1, .09], [2.31, .6, .05], [3.9, .35, .03]], g); noise(t, .03, "bandpass", 2600, 2.5, g * .9); };
function breath(f, t = 0, d = .9, g = .12){ const s = at(t), o = AC.createOscillator(), v = AC.createGain(), lfo = AC.createOscillator(), lg = AC.createGain();
  o.type = "sine"; o.frequency.setValueAtTime(f * .985, s); o.frequency.exponentialRampToValueAtTime(f, s + .18); lfo.frequency.value = 5; lg.gain.value = f * .006; lfo.connect(lg); lg.connect(o.frequency);
  v.gain.setValueAtTime(0.0001, s); v.gain.exponentialRampToValueAtTime(g, s + .16); v.gain.setValueAtTime(g, s + d * .55); v.gain.exponentialRampToValueAtTime(0.0001, s + d); o.connect(v); v.connect(bus().inp); o.start(s); lfo.start(s); o.stop(s + d + .05); lfo.stop(s + d + .05);
  const n = noise(t, d * .8, "bandpass", f * 2, 6, g * .5); n.fl.frequency.setValueAtTime(f * 2, n.s); }
const play = fn => { if (P().sound === false) return; try { audio(); if (AC) fn(); } catch {} };
/* ---------- Sonnerie écran verrouillé ----------
   iOS met l'app en pause quand l'écran s'éteint, mais un son déjà lancé continue de jouer.
   Au début du repos, on lance un enregistrement fait de silence puis de la cloche de fin : elle sonne à l'heure, même téléphone verrouillé.
   Contrepartie imposée par iOS : ce son met en pause la musique des autres apps. D'où un réglage, coupé par défaut. */
const LB = {el:null, url:null, bell:null, busy:false};
function lbBell(){
  if (LB.bell || LB.busy || !window.OfflineAudioContext) return; LB.busy = true;
  const sr = 16000, off = new OfflineAudioContext(1, sr * 3, sr), saved = AC, sb = SND.bus;
  try { AC = off; SND.bus = null; clack(0, .55); clack(.26, .55); rin(YO[13], .5, .22); } catch {} finally { AC = saved; SND.bus = sb; }
  off.startRendering().then(b => { LB.bell = b.getChannelData(0).slice(); LB.busy = false; }).catch(() => { LB.busy = false; });
}
function lbWav(sec){
  const sr = 16000, b = LB.bell, pre = Math.max(0, Math.round(sec * sr)), n = pre + b.length, v = new DataView(new ArrayBuffer(44 + n * 2)), w = (o, s) => [...s].forEach((ch, i) => v.setUint8(o + i, ch.charCodeAt(0)));
  w(0, "RIFF"); v.setUint32(4, 36 + n * 2, true); w(8, "WAVE"); w(12, "fmt "); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, sr, true); v.setUint32(28, sr * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); w(36, "data"); v.setUint32(40, n * 2, true);
  for (let i = 0; i < b.length; i++) v.setInt16(44 + (pre + i) * 2, Math.max(-1, Math.min(1, b[i] * 1.8)) * 32767, true);
  return new Blob([v.buffer], {type:"audio/wav"});
}
function lbStop(){ if (NATIVE) nCancel(); if (LB.el) { LB.el.onended = null; try { LB.el.pause(); } catch {} LB.el.removeAttribute("src"); } if (LB.url) URL.revokeObjectURL(LB.url); LB.url = null; try { if (navigator.audioSession) navigator.audioSession.type = "ambient"; } catch {} }
function lbStart(sec){
  if (NATIVE) { timer.nOff = false; nRest(sec); return; }
  if (!P().lockBell || P().sound === false) return; if (!LB.bell) { lbBell(); return; }
  lbStop(); try { if (navigator.audioSession) navigator.audioSession.type = "playback"; } catch {}
  LB.el ||= Object.assign(new Audio(), {preload:"auto"}); LB.el.setAttribute("playsinline", "");
  LB.url = URL.createObjectURL(lbWav(Math.max(0, sec))); LB.el.src = LB.url; LB.el.onended = lbStop;
  try { if (navigator.mediaSession && window.MediaMetadata) navigator.mediaSession.metadata = new MediaMetadata({title:"Repos", artist:"Tako · " + (timer.label || ""), album:"Fin du repos : la cloche sonne"}); } catch {}
  LB.el.play().catch(() => lbStop());
}
const lbOn = () => !!(LB.url && LB.el && !LB.el.paused);
const SFX = {
  /* série validée : une note de koto qui monte d'un cran à chaque série, posée sur un petit coup de bois */
  set:(n = 0) => play(() => { wood(520, 0, .2); koto(YO[Math.min(7 + n, 13)], .02, .5); }),
  /* exercice terminé : quinte pincée, comme on ferme un chapitre */
  done:() => play(() => { wood(440, 0, .14); koto(YO[5], .02, .45); koto(YO[8], .1, .42); koto(YO[10], .2, .34, .7); }),
  /* fin du repos : deux claquoirs de bois, puis le rin qui résonne */
  bell:() => play(() => { clack(0, .55); clack(.26, .55); rin(YO[13], .5, .22); }),
  /* séance terminée : arpège de koto vers l'aigu, le grand bol, et quelques clochettes de verre */
  finish:() => play(() => { [5, 7, 8, 10, 12].forEach((k, i) => koto(YO[k], i * .09, .28, .6)); rin(YO[10], .5, .26); rin(YO[5], .52, .12); [13, 15, 14].forEach((k, i) => furin(YO[k] * 2, 1.1 + i * .23, .05)); }),
  /* étape suivante (cardio, mobilité) : un souffle de flûte, sans brusquer */
  soft:() => play(() => { breath(YO[8], 0, 1, .1); koto(YO[3], 0, .18, .4); }),
  /* check-in, pesée : la clochette de verre du vent */
  chime:() => play(() => { furin(YO[12] * 2, 0, .08); furin(YO[14] * 2, .14, .065); })
};
function keepAwake(){ try { if (!wake && navigator.wakeLock && !document.hidden) navigator.wakeLock.request("screen").then(w => { wake = w; w.addEventListener?.("release", () => { wake = null; }); }).catch(() => {}); } catch {} }
/* Écran allumé tant qu'une séance de salle, de cardio ou de mobilité est ouverte, ou qu'un chrono tourne.
   iOS rend le verrou dès que l'app passe en arrière-plan : on le reprend au retour. */
function wakeWanted(){ const x = state.tab === "seances" && state.sub && S(state.sub), t = $("#timer"); return !!run || (t && !t.hidden) || !!(x && ["salle", "cardio", "mobilite"].includes(x.type))
  || state.tab === "ecole" && /^(?:fiche:|devine$)/.test(state.sub || "") && Date.now() - (wakeSync.act || 0) < 6e5; }
/* 2.127 : sur une fiche, chaque toucher garde l'écran allumé dix minutes de plus */
document.addEventListener("pointerdown", () => { wakeSync.act = Date.now(); if (state.tab === "ecole" && /^(?:fiche:|devine$)/.test(state.sub || "")) wakeSync(); }, {passive:true, capture:true});
setInterval(() => { if (wake && !wakeWanted()) wakeSync(); }, 60000);
function wakeSync(){ if (document.hidden) return; const w = wakeWanted();
  if (NATIVE) { const K = CP("KeepAwake"); if (K && w !== wakeSync.on) { wakeSync.on = w; (w ? K.keepAwake() : K.allowSleep()).catch(() => {}); } return; }
  if (w) keepAwake(); else if (wake) { try { wake.release(); } catch {} wake = null; } }
function startRest(sec, label, next = false){
  audio(); keepAwake();
  /* la couleur de la séance en cours (state.sel est vide pendant une séance ouverte depuis la liste : le cercle restait gris) */
  { const ss = cs() || (state.tab === "seances" && state.sub && S(state.sub)); $("#timer").style.setProperty("--tc", ss ? colOf(ss) : "var(--c)"); }
  timer.end = Date.now() + sec*1000; timer.total = sec; timer.label = label; timer.next = next; timer.done = false; timer.from = {tab:state.tab, sub:state.sub, mode:state.mode};
  const el = $("#timer"); el.hidden = false; el.classList.remove("done"); timerMini();
  clearInterval(timer.iv); timer.iv = setInterval(tickTimer, 250); tickTimer(); lbStart(sec);
}
function tickTimer(){
  const el = $("#timer"); if (!el || el.hidden) return;
  const left = (timer.end - Date.now()) / 1000, R = 21, C = 2 * Math.PI * R, pct = clamp(left / timer.total, 0, 1), say = timer.say && Date.now() < timer.say.until ? timer.say : (timer.say = null);
  el.classList.toggle("say", !!say);
  el.querySelector(".tn").textContent = (left < 0 ? "+" : "") + mmss(Math.abs(left));
  el.querySelector(".tl").innerHTML = say ? `<b>${esc(say.t)}</b><span>${esc(say.s)}</span>` : `<b>${left > 0 ? (timer.next ? "Exercice suivant" : "Repos") : "C'est reparti"}</b><span>${esc(timer.label)}</span>`;
  el.querySelector(".arc").setAttribute("stroke-dasharray", `${(C * pct).toFixed(1)} ${C.toFixed(1)}`);
  if (NATIVE && !document.hidden && left > 0 && left <= 1.5 && !timer.nOff) { timer.nOff = true; nCancel(); }
  if (left <= 0 && !timer.done) { timer.done = true; el.classList.add("done"); if (!lbOn() && !(NATIVE && left < -1.5)) beep(3); }
  if (typeof diTick === "function") diTick(left);
}
/* Loin de la séance (Profil, École…), la minuterie se fait petite pastille à droite : elle ne cache plus les listes. La toucher ramène à la séance. */
function timerMini(){ const el = $("#timer"); if (el) el.classList.toggle("mini", !!timer.from && !(state.tab === timer.from.tab && state.sub === timer.from.sub)); }
function stopRest(){ clearInterval(timer.iv); timer.say = null; $("#timer").hidden = true; lbStop(); wakeSync(); }

/* ============================== SÉANCES GUIDÉES (cardio, mobilité) ============================== */
let run = null;
const remain = () => run.hold ? run.left : Math.max(0, run.end - Date.now());
/* 2.115 : une étape sans durée (un effort en distance) se chronomètre ; on passe à la suite avec « Suivant ». */
const phEnd = ph => ph.s ? Date.now() + ph.s * 1000 : Infinity;
function startRunner(id){
  const x = S(id); if (!x) return;
  const p = x.type === "cardio" ? cardioPhases(x) : mobPhases(x); if (!p.length) return;
  audio(); keepAwake(); stopRunner();
  run = {id, p, k:0, hold:false, left:0, end:phEnd(p[0]), t0:Date.now()};
  const el = document.createElement("div"); el.className = "runner"; el.id = "runner"; document.body.appendChild(el);
  run.iv = setInterval(drawRunner, 250); drawRunner(true);
}
function drawRunner(full){
  if (!run) return;
  if (!run.hold && run.end - Date.now() <= 0) { if (run.k < run.p.length - 1) { run.k++; run.end = phEnd(run.p[run.k]); run.t0 = Date.now(); SFX.soft(); full = true; } else { SFX.finish(); const id = run.id, run0 = run; stopRunner(); const d = getLog(wday(), id) || {kind:id, date:wday()}; d.done = true; putLog(d); render(); const x = S(id), s = run0.p.reduce((a, q) => a + (q.s || 0), 0); if (wday() !== today() || !finShow(x, [[Math.max(1, Math.round(s / 60)), "min"], [run0.p.length, "étapes"]])) toast("Séance terminée. Bien joué."); return; } }
  const ph = run.p[run.k], l = Math.ceil(remain() / 1000), el = $("#runner"), R = 46, C = 2 * Math.PI * R;
  if (full) {
    el.style.setProperty("--k", ph.k);
    el.innerHTML = `<div class="rtop"><span class="small">${run.k + 1} sur ${run.p.length}</span><button class="ibtn" data-act="run-close" aria-label="Fermer">${I.close}</button></div>
      <div class="rbar">${run.p.map((_, j) => `<i class="${j < run.k ? "f" : j === run.k ? "c" : ""}"${j === run.k ? ' id="rcur"' : ""}></i>`).join("")}</div>
      <h2>${esc(ph.l)}</h2>
      <div class="rclock"><svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="${R}" fill="none" stroke="var(--s3)" stroke-width="5"/><circle id="rarc" cx="50" cy="50" r="${R}" fill="none" stroke="${ph.k}" stroke-width="5" stroke-linecap="round"/></svg><b id="rclock"></b></div>
      <div class="info">${esc(ph.i)}${ph.s ? "" : " Touche « Suivant » quand c'est fait."}</div>
      <div class="nx">${run.k < run.p.length - 1 ? "Ensuite : " + esc(run.p[run.k + 1].l) : "Dernière étape"}</div>
      <div class="ctl"><button class="btn sec" data-act="run-pause">${run.hold ? I.play + "Reprendre" : I.pause + "Pause"}</button><button class="btn${ph.s ? " sec" : ""}" data-act="run-next">${ph.s ? I.skip : I.check}${ph.s ? "Suivant" : "Fait"}</button><button class="btn sec" data-act="run-close">Fermer</button></div>`;
    frTypo(el);
  }
  if (!ph.s) { $("#rclock").textContent = mmss(((run.hold ? run.hAt : Date.now()) - run.t0) / 1000); $("#rarc").setAttribute("stroke-dasharray", `${C.toFixed(1)} ${C.toFixed(1)}`); return; }
  $("#rclock").textContent = mmss(l);
  $("#rarc").setAttribute("stroke-dasharray", `${(C * (remain() / 1000 / ph.s)).toFixed(1)} ${C.toFixed(1)}`);
  const cr = $("#rcur"); if (cr) cr.style.setProperty("--p", ((1 - remain() / 1000 / ph.s) * 100).toFixed(1) + "%");
}
function stopRunner(){ if (run) clearInterval(run.iv); run = null; $("#runner")?.remove(); wakeSync(); }

/* ============================== SAISIE DES SÉRIES ============================== */
/* Dans l'app iPhone (coque Capacitor), les mêmes pages tournent avec des outils natifs en plus. */
const NATIVE = !!window.Capacitor?.isNativePlatform?.();
const CP = n => window.Capacitor?.Plugins?.[n];
const standalone = () => NATIVE || window.navigator.standalone === true || matchMedia("(display-mode: standalone)").matches;
/* Fin du repos en vraie notification iOS : elle sonne écran verrouillé, et la musique continue. */
function nAsk(){ const L = CP("LocalNotifications"); if (!L || nAsk.done) return; nAsk.done = true; L.checkPermissions().then(p => p.display === "granted" ? null : L.requestPermissions()).catch(() => {}); }
function nCancel(){ CP("LocalNotifications")?.cancel({notifications:[{id:7}]}).catch(() => {}); }
function nRest(sec){ const L = CP("LocalNotifications"); if (!L) return; nAsk();
  const body = timer.next ? `Exercice suivant : ${timer.label}` : `C'est reparti${timer.label ? " : " + timer.label : ""}.`;
  L.cancel({notifications:[{id:7}]}).catch(() => {}).then(() => L.schedule({notifications:[{id:7, title:"Fin du repos", body, schedule:{at:new Date(Date.now() + Math.max(1, sec) * 1000), allowWhileIdle:true}}]})).catch(() => {}); }
/* iOS (app installée) : la fenêtre que voit la page s'arrête une soixantaine de points avant le bas de l'écran.
   On mesure l'écart et on prolonge le fond et le défilement jusqu'en bas, pour éviter la bande unie sous la barre. */
function fitGap(){ const sa = standalone(), port = innerHeight >= innerWidth, sh = port ? Math.max(screen.height, screen.width) : Math.min(screen.height, screen.width), g = sa ? Math.round(sh - innerHeight) : 0;
  const gap = g > 0 && g < 140 ? g : 0, sig = gap + "|" + sa;
  /* Safari renvoie un resize à chaque fois que sa barre d'adresse se replie : sans ce garde-fou, la page refaisait le fond à chaque fois. */
  if (fitGap.sig === sig) return; fitGap.sig = sig;
  document.documentElement.style.setProperty("--vgap", gap + "px");
  /* iOS (bug WebKit 301994) laisse une bande de 59 points sous la page dans l'app de l'écran d'accueil. Seul le fond de la
     page (html) s'y dessine : bg.js y prolonge la scène, la barre d'onglets reste flottante au-dessus. */
  document.body?.classList.toggle("band", gap > 0); document.body?.classList.toggle("sbar", sa && !NATIVE); if (typeof bgBand === "function") bgBand(); }
fitGap(); addEventListener("resize", fitGap); addEventListener("orientationchange", () => setTimeout(fitGap, 300));
const exByIndex = i => exsToday(cs(), cur())[+i];
function quickSave(){
  document.activeElement?.blur?.();
  const x = cs(), c = cur(), L = exsToday(x, c), R = state.qd?.rows; if (!R || R.length !== L.length) { render(); return; }
  const bad = L.find((ex, i) => R[i].n && ((!noLoad(ex) && R[i].kg == null) || R[i].r == null)); if (bad) { toast(`${bad.n} : indique ${noLoad(bad) ? "les " + repsLabel(bad) : "la charge et les reps"}.`); return; }
  c.sets ||= {}; c.skip ||= {};
  L.forEach((ex, i) => { const r = R[i], kg = noLoad(ex) ? null : r.kg, arr = (c.sets[ex.k] || []).filter(z => z && z.done);
    arr.forEach(z => { if (z.q) { z.kg = kg; z.r = r.r; } });
    const out = arr.slice(0, r.n); while (out.length < r.n) out.push({kg, r:r.r, rir:ex.rir ? ex.rir[0] : 2, done:true, q:true});
    if (out.length) c.sets[ex.k] = out; else delete c.sets[ex.k];
    if (r.n < r.plan) c.skip[ex.k] = true; else delete c.skip[ex.k]; });
  putLog(c); const sk = L.filter((ex, i) => !R[i].n).length, part = L.filter((ex, i) => R[i].n && R[i].n < R[i].plan).length;
  state.quick = false; state.qd = null; state.draft = {}; state.open = null; render();
  toast(`Séance enregistrée${sk ? ` · ${sk} sauté${sk > 1 ? "s" : ""}` : ""}${part ? ` · ${part} incomplet${part > 1 ? "s" : ""}` : ""}.`);
}
function logSet(i, v){
  const x = cs(), ex = exByIndex(i), c = cur(), key = state.sel + ":" + ex.k, d = state.draft[key] || {}, dir = typeof diOn === "function" && diOn();
  const kg = noLoad(ex) ? null : num(d.kg), r = num(d.r);
  if ((!noLoad(ex) && kg == null) || r == null) { toast(noLoad(ex) ? `Indique les ${repsLabel(ex)}.` : "Indique la charge et les reps."); return; }
  c.sets = c.sets || {}; const arr = c.sets[ex.k] = c.sets[ex.k] || [];
  if (state.edit && state.edit.k === ex.k) { const idx = state.edit.i; arr[idx] = {...arr[idx], kg, r, rir:+v, done:true}; state.edit = null; delete state.draft[key]; putLog(c); render(); toast(`Série ${idx + 1} modifiée.`); return; }
  const idx = arr.filter(z => z && z.done).length, before = JSON.stringify(arr);
  arr.splice(idx, arr.length - idx, {kg, r, rir:+v, done:true, t:Date.now()});
  putLog(c);
  const L = exsToday(x, c), es = exState(ex, c), allDone = L.every(e => exState(e, c).done), grp = ssGroups(L)[+i];
  let rest = ex.rest, label = ex.n, next = false;
  if (grp) {
    const g = grp.g, nx = g.slice(g.indexOf(+i) + 1).find(k => !exState(L[k], c).done);
    if (nx != null) { state.open = nx; rest = 15; label = "Enchaîne : " + L[nx].n; next = true; }
    else { const first = g.find(k => !exState(L[k], c).done), after = L.findIndex(e => !exState(e, c).done); state.open = first != null ? first : after < 0 ? null : after; rest = Math.max(...g.map(k => L[k].rest)); label = state.open != null ? L[state.open].n : ""; next = first == null; }
  } else if (es.done) { const nx = L.findIndex(e => !exState(e, c).done); state.open = nx < 0 ? null : nx; label = L[state.open]?.n || ""; next = true; }
  render();
  const undo = () => { const c2 = cur(); c2.sets[ex.k] = JSON.parse(before); putLog(c2); if (!exState(ex, c2).done) state.open = +i; state.draft[key] = {n:idx, kg, r}; if (dir && state.sub === x.id) state.mode = "direct"; stopRest(); render(); };
  const art = document.getElementById("ex" + i); if (art) { const ds = art.querySelectorAll(".ds"); popFx(ds[ds.length - 1]); const pf = art.querySelectorAll(".pips i.f"); popFx(pf[pf.length - 1]); if (es.done) popFx(art.querySelector(".badge")); }
  /* 2.136 : la dernière série ouvre l'écran de fin (la tour, une fenêtre de plus) ; le détail attend dessous */
  const fin = allDone && wday() === today() && finShow(x, finSalle(c, x), undo);
  if (allDone) setTimeout(() => { const f = document.querySelector(".finish"); if (f) { f.scrollIntoView({behavior:fin ? "auto" : "smooth", block:"center"}); if (!fin) { popFx(f); burst(f); } } }, fin ? 300 : 80);
  if (allDone) SFX.finish(); else if (es.done) SFX.done(); else SFX.set(idx);
  if (!allDone) startRest(rest, label, next); else stopRest();
  if (state.open != null && state.open !== +i) setTimeout(() => document.getElementById("ex" + state.open)?.scrollIntoView({behavior:"smooth", block:"start"}), 60);
  /* 2.136 : le message et « Annuler » s'affichent dans le chrono, cinq secondes : plus rien ne couvre la série suivante */
  const did = `${kg != null ? fk(kg) + " × " : ""}${r}${noLoad(ex) ? " " + repsLabel(ex) : ""}, réserve ${v >= 4 && ex.t !== "carry" ? "4+" : v}`;
  if (!allDone) { timer.say = {t:`Série ${idx + 1} notée`, s:did, fn:undo, until:Date.now() + 5000}; tickTimer(); if (dir) { DI.did = {n:ex.n, t:`Série ${idx + 1} : ${diTxt(ex, kg, r)}, réserve ${v >= 4 && ex.t !== "carry" ? "4+" : v}`, fn:undo}; diRested(); } } else if (!fin) toast(`Série ${idx + 1} : ${did}.`, "Annuler", undo);
}

/* ============================== SAUVEGARDE ============================== */
function exportData(){
  if (NATIVE && typeof nExport === "function") { nExport(); return; }
  const name = `kuzushi-sauvegarde-${today()}.json`, blob = new Blob([JSON.stringify({app:"kuzushi", at:new Date().toISOString(), ...DB}, null, 1)], {type:"application/json"});
  const done = () => { DB.meta.lastBackup = Date.now(); persist(); render(); };
  try { const file = new File([blob], name, {type:"application/json"}); if (navigator.canShare && navigator.canShare({files:[file]})) { navigator.share({files:[file], title:"Sauvegarde Tako"}).then(done).catch(() => {}); return; } } catch {}
  const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000); done();
}
/* 2.64 : la sauvegarde complète (.tako) emporte aussi ce qui vit dans IndexedDB : vidéos, images des fiches, sources des cours.
   Format : « TAKOSAV1 », la taille de l'en-tête, l'en-tête JSON (données + liste des fichiers), puis les fichiers bout à bout.
   Les vidéos ne passent jamais en mémoire d'un bloc : le fichier est assemblé à partir des Blob tels quels. */
const FULL_MAGIC = "TAKOSAV1";
async function fullParts(){ const files = [], parts = [];
  for (const st of ["v", "cap", "raw"]) { let ks = []; try { ks = await VDB.keys(st); } catch {}
    for (const id of ks) { let val = null; try { val = await VDB.get(id, st); } catch {} if (val == null) continue;
      if (val instanceof Blob) { files.push({st, id, type:val.type || "", size:val.size}); parts.push(val); } else files.push({st, id, json:val}); } }
  return {files, parts}; }
async function fullSize(){ const {files} = await fullParts(); return {n:files.filter(f => f.st === "v").length, size:files.reduce((a, f) => a + (f.size || 0), 0)}; }
async function exportFull(){
  toast("Préparation de la sauvegarde complète…", null, null, 120000);
  try { const {files, parts} = await fullParts(), hb = new Blob([JSON.stringify({app:"tako", full:1, at:new Date().toISOString(), db:DB, files})]);
    const blob = new Blob([FULL_MAGIC + "\n" + hb.size + "\n", hb, ...parts], {type:"application/octet-stream"}), name = `tako-complet-${today()}.tako`;
    const done = () => { DB.meta.lastBackup = Date.now(); DB.meta.lastFull = Date.now(); persist(); render(); toast("Sauvegarde complète prête."); };
    if (NATIVE && typeof nExportBlob === "function" && await nExportBlob(blob, name)) { done(); return; }
    try { const file = new File([blob], name, {type:"application/octet-stream"}); if (navigator.canShare && navigator.canShare({files:[file]})) { toast("Choisis « Enregistrer dans Fichiers »."); await navigator.share({files:[file], title:"Sauvegarde complète Tako"}); done(); return; } } catch (e) { if (e?.name === "AbortError") { toast("Sauvegarde annulée."); return; } }
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 4000); done();
  } catch { toast("La sauvegarde complète n'a pas pu être préparée."); } }
let pendingImport = null, pendingFull = null;
async function readFull(file){ const top = await file.slice(0, 40).text(); if (!top.startsWith(FULL_MAGIC + "\n")) return null;
  const nl = top.indexOf("\n", FULL_MAGIC.length + 1), len = parseInt(top.slice(FULL_MAGIC.length + 1, nl), 10), off = new Blob([top.slice(0, nl + 1)]).size;
  const head = JSON.parse(await file.slice(off, off + len).text()); return {head, file, pos:off + len}; }
async function restoreFiles(f){ let pos = f.pos, n = 0, bad = 0; const vids = f.head.files.filter(x => x.st === "v").length;
  for (const x of f.head.files) { try {
      if ("json" in x) await VDB.put(x.id, x.json, x.st);
      else { await VDB.put(x.id, f.file.slice(pos, pos + x.size, x.type), x.st); pos += x.size; if (x.st === "v") { n++; toast(`Vidéos restaurées : ${n} sur ${vids}…`, null, null, 60000); } }
    } catch { bad++; if (!("json" in x)) pos += x.size; } }
  Object.keys(vMem).forEach(k => delete vMem[k]); Object.keys(vInfo).forEach(k => delete vInfo[k]);
  toast(bad ? `Sauvegarde restaurée, sauf ${bad} fichier${bad > 1 ? "s" : ""} (stockage plein ?).` : "Sauvegarde complète restaurée."); render(); }
function importData(file){
  readFull(file).then(f => { if (!f) return importJson(file); if (!f.head?.db?.logs) throw 0; pendingImport = f.head.db; pendingFull = f;
    const v = f.head.files.filter(x => x.st === "v"), sz = f.head.files.reduce((a, x) => a + (x.size || 0), 0);
    openSheet(`<h2>Restaurer cette sauvegarde complète ?</h2><p class="small">${Object.keys(f.head.db.logs).length} séances notées, ${(f.head.db.prof?.courses || []).length} cours, ${v.length} vidéo${v.length > 1 ? "s" : ""} (${mb(sz)}), du ${esc(new Date(f.head.at).toLocaleDateString("fr-FR"))}. Tes données actuelles seront remplacées.</p><button class="btn block" style="margin-top:12px" data-act="import-go">Remplacer mes données</button>`);
  }).catch(() => toast("Ce fichier n'est pas une sauvegarde Tako.")); }
function importJson(file){
  pendingFull = null; const fr = new FileReader();
  fr.onload = () => { try { const o = JSON.parse(fr.result); if (!o || !o.logs || !(o.prof || o.sessions)) throw 0;
      pendingImport = o;
      openSheet(`<h2>Restaurer cette sauvegarde ?</h2><p class="small">${Object.keys(o.logs).length} séances notées, du ${esc(o.at ? new Date(o.at).toLocaleDateString("fr-FR") : "?")}. Tes données actuelles seront remplacées.</p><button class="btn block" style="margin-top:12px" data-act="import-go">Remplacer mes données</button>`);
    } catch { toast("Ce fichier n'est pas une sauvegarde Tako."); } };
  fr.readAsText(file);
}

/* ============================== SAUVEGARDES SUR GITHUB (2.122.1) ==============================
   Simple et à la main : « Sauvegarder sur GitHub » écrit tes données (cours, progression, Mon jeu, séances ; pas les vidéos)
   dans ton dépôt privé des fiches, sauvegardes/<date>_<appareil>.json.gz ; sur n'importe quel appareil branché avec la clé,
   « Récupérer » liste ces sauvegardes et en restaure une (comme un fichier de sauvegarde). On garde les 20 dernières.
   Le lien « #cle=… s:1 » branche un autre appareil et ouvre aussitôt la liste. */
const BK_DIR = "sauvegardes", BK_MAX = 20;
const bkDev = () => /iPad/.test(navigator.userAgent) ? "iPad" : /iPhone/.test(navigator.userAgent) ? "iPhone" : /Android/.test(navigator.userAgent) ? "Android" : "PC";
const bkOk = () => typeof clCfg === "function" && !!clCfg().token && !clCfg().ami;
const BK = {list:null, busy:false, err:""};
async function bkGz(txt){ if (typeof CompressionStream !== "function") return new Blob([txt]);
  return new Response(new Blob([txt]).stream().pipeThrough(new CompressionStream("gzip"))).blob(); }
async function bkUnGz(blob){ const b = new Uint8Array(await blob.slice(0, 2).arrayBuffer());
  if (b[0] !== 0x1f || b[1] !== 0x8b) return blob.text();
  return new Response(blob.stream().pipeThrough(new DecompressionStream("gzip"))).text(); }
async function bkB64(blob){ const u = new Uint8Array(await blob.arrayBuffer()); let s = ""; for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode(...u.subarray(i, i + 0x8000)); return btoa(s); }
const bkName = (d = new Date()) => { const z = n => String(n).padStart(2, "0"); return `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}_${z(d.getHours())}-${z(d.getMinutes())}-${z(d.getSeconds())}_${bkDev()}.json.gz`; };
function bkInfo(f){ const m = /^(\d{4})-(\d\d)-(\d\d)_(\d\d)-(\d\d)(?:-(\d\d))?_(.+?)\.json(?:\.gz)?$/.exec(f.name); if (!m) return null;
  return {name:f.name, sha:f.sha, size:f.size, dev:m[7], at:new Date(+m[1], m[2] - 1, +m[3], +m[4], +m[5], +(m[6] || 0)).getTime()}; }
async function bkList(){ const r = await ghApi(`contents/${BK_DIR}`, {ok404:true});
  return (Array.isArray(r) ? r : []).map(bkInfo).filter(Boolean).sort((a, b) => b.at - a.at); }
async function bkSave(){
  if (!bkOk() || BK.busy) return; BK.busy = true; BK.err = ""; toast("Sauvegarde sur GitHub…", null, null, 120000); if (state.sub === "pc") render();
  try { const name = bkName(), body = JSON.stringify({app:"kuzushi", at:new Date().toISOString(), dev:bkDev(), ver:VERSION, ...DB});
    await ghApi(`contents/${BK_DIR}/${name}`, {method:"PUT", to:180000, body:JSON.stringify({message:`Tako : sauvegarde du ${bkDev()}`, content:await bkB64(await bkGz(body))})});
    DB.meta.lastGh = Date.now(); persist();
    let L = await bkList().catch(() => null);
    if (L && L.length > BK_MAX) for (const f of L.slice(BK_MAX)) await ghApi(`contents/${BK_DIR}/${f.name}`, {method:"DELETE", body:JSON.stringify({message:"Tako : ancienne sauvegarde retirée", sha:f.sha})}).catch(() => {});
    BK.list = L ? L.slice(0, BK_MAX) : null;
    toast("Sauvegardé sur GitHub : récupère-le sur n'importe quel appareil.");
  } catch (e) { BK.err = e.message || "La sauvegarde n'a pas pu partir."; toast(BK.err); }
  finally { BK.busy = false; if (state.sub === "pc") render(); } }
async function bkLoad(){ if (!bkOk()) return; BK.err = "";
  try { BK.list = await bkList(); } catch (e) { BK.err = e.message || "Liste impossible."; BK.list = []; }
  if (state.sub === "pc" && state.tab === "profil") render(); if ($("#bk-sheet")) $("#bk-sheet").innerHTML = bkRows(); }
const bkWhen = t => new Date(t).toLocaleString("fr-FR", {weekday:"short", day:"numeric", month:"short", hour:"2-digit", minute:"2-digit"});
const bkRows = () => BK.err ? `<p class="small" style="color:var(--red)">${esc(BK.err)}</p>` : !BK.list ? `<p class="small">Chargement…</p>`
  : !BK.list.length ? `<p class="small">Aucune sauvegarde sur GitHub pour l'instant.</p>`
  : `<div class="list">${BK.list.map(f => `<button class="li" data-act="bk-get" data-v="${esc(f.name)}"><span class="ic" style="--k:${f.dev === "PC" ? "var(--salle)" : "var(--tapis)"}">${I.save}</span><span><b>${esc(bkWhen(f.at))}</b><span>${esc(f.dev)} · ${Math.max(1, Math.round(f.size / 1024))} Ko</span></span><span class="chev">${I.chev}</span></button>`).join("")}</div>`;
async function bkGet(name){
  toast("Lecture de la sauvegarde…", null, null, 120000);
  try { const blob = await ghApi(`contents/${BK_DIR}/${encodeURIComponent(name)}`, {raw:true, blob:true, to:180000});
    const o = JSON.parse(await bkUnGz(blob)); if (!o || !o.logs || !o.prof) throw new Error("Cette sauvegarde n'est pas lisible.");
    $("#toast")?.remove(); pendingImport = o; pendingFull = null;
    openSheet(`<h2>Récupérer cette sauvegarde ?</h2><p class="small">Faite ${esc(bkWhen(Date.parse(o.at) || Date.now()))} sur ${esc(o.dev || "un appareil")} : ${(o.prof.courses || []).length} cours, ta progression, Mon jeu et ${Object.keys(o.logs).length} séances notées.</p>
      <p class="small">Ce qui est sur cet appareil est remplacé. Les vidéos ne voyagent pas : celles en ligne se lisent ici, une vidéo gardée sur un téléphone se choisit une fois ici.</p>
      <button class="btn block" data-act="import-go">Récupérer</button>`);
  } catch (e) { toast(e.message || "La sauvegarde n'a pas pu être lue."); } }
function bkSheet(){ BK.list = null; openSheet(`<h2>Tes sauvegardes sur GitHub</h2><p class="small">Choisis celle à récupérer sur cet appareil.</p><div id="bk-sheet">${bkRows()}</div>`); bkLoad(); }
/* Le lien qui branche un autre appareil : le dépôt et la clé (comme l'invitation), plus s:1 qui ouvre la liste des sauvegardes */
const bkLink = () => { const c = clCfg(); return c.token ? `${location.origin}${location.pathname.replace(/index\.html$/, "")}#cle=${b64e(JSON.stringify({r:c.repo, t:c.token, s:1}))}` : ""; };
async function bkLinkCopy(){ const url = bkLink(); if (!url) return;
  try { await navigator.clipboard.writeText(url); toast("Lien copié. Envoie-le-toi (mail, WhatsApp…) et ouvre-le sur l'autre appareil. Il contient ta clé GitHub : garde-le pour toi.", null, null, 8000); }
  catch { openSheet(`<h2>Lien pour un autre appareil</h2><p class="small">Copie-le et ouvre-le sur l'autre appareil. Il contient ta clé GitHub : garde-le pour toi.</p><textarea readonly style="width:100%;min-height:110px">${esc(url)}</textarea>`); } }
function bkUse(c){ const {sync, ...k} = c; clSet(k); if (typeof clState !== "undefined") { clState.msg = ""; clState.list = null; } setTimeout(bkSheet, 400); }
function renderPc(){
  const ok = bkOk();
  if (ok && !BK.list && !BK.err) setTimeout(bkLoad, 0);
  view().innerHTML = backTo("profil", "Profil") + H("Sauvegardes GitHub", "Sauvegarde tes données dans ton dépôt GitHub privé des fiches, et récupère-les sur n'importe quel appareil : un autre téléphone, ton PC.") + (!ok
    ? `<div class="card"><p style="margin:0">Il faut d'abord la clé GitHub de tes fiches : <b>Profil › Claude pour les fiches</b>${clCfg().ami ? " (la clé d'un ami ne sert pas pour ça)" : ""}. Ou ouvre ici le lien envoyé depuis ton téléphone.</p>
      <button class="btn block" style="margin-top:12px" data-act="go" data-tab="profil" data-sub="fiches-claude">Claude pour les fiches</button></div>`
    : `<div class="card"><p style="margin:0">Cours, progression, Mon jeu, séances et profil. Pas les vidéos.</p>
      <div class="kv" style="margin-top:10px"><div><span>Dernière sauvegarde d'ici</span><b>${DB.meta.lastGh ? esc(bkWhen(DB.meta.lastGh)) : "jamais"}</b></div></div>
      <button class="btn block" style="margin-top:12px" data-act="bk-save"${BK.busy ? " disabled" : ""}>${I.upload}${BK.busy ? "Sauvegarde…" : "Sauvegarder sur GitHub"}</button></div>
    <section class="sec"><h2>Récupérer une sauvegarde</h2><div class="card">${bkRows()}<button class="btn block sec" style="margin-top:12px" data-act="bk-load">Actualiser la liste</button></div></section>
    <section class="sec"><h2>Sur un autre appareil</h2><div class="card"><ol class="steps"><li>Copie le lien et envoie-le-toi (mail, WhatsApp Web…).</li><li>Ouvre-le sur l'autre appareil (sur PC, dans <b>Chrome</b> ou <b>Edge</b>) : la liste de tes sauvegardes s'ouvre, choisis la plus récente.</li><li>Sur PC, l'icône <b>Installer</b> au bout de la barre d'adresse en fait une app.</li></ol>
      <button class="btn block" style="margin-top:12px" data-act="bk-link">Copier le lien</button><p class="small">Il contient ta clé GitHub : ne le partage pas.</p></div></section>`)
    + `<section class="sec"><h2>Au clavier (PC)</h2><div class="card"><div class="kv">${[["Cartes : voir la réponse", "Espace"], ["Cartes : à revoir / je savais", "1 / 2"], ["Devine la suite : continuer / revoir", "Espace / R"], ["Fiche : lecture, pause", "Espace"], ["Fiche : reculer, avancer", "← / →"], ["Fiche : image par image", ", / ."], ["Fiche : plein écran", "F"], ["Revenir", "Échap"]].map(([a, b]) => `<div><span>${a}</span><b>${b}</b></div>`).join("")}</div></div></section>`;
}
/* Raccourcis clavier (PC) : cartes, fiche, retour */
document.addEventListener("keydown", ev => {
  if (ev.ctrlKey || ev.metaKey || ev.altKey || /^(INPUT|TEXTAREA|SELECT)$/.test(ev.target?.tagName) || ev.target?.isContentEditable) return;
  const q = sel => document.querySelector(sel), k = ev.key, sheetOn = q("#scrim");
  if (k === "Escape") { if (sheetOn) { closeSheet(); return; } const b = view()?.querySelector(".back"); if (b) { ev.preventDefault(); b.click(); } return; }
  if (sheetOn) return;
  if (state.tab === "ecole" && state.sub === "cartes") {
    const sh = q('[data-act="cd-show"]'), g = v => q(`[data-act="cd-grade"][data-v="${v}"]`);
    if ((k === " " || k === "Enter") && sh) { ev.preventDefault(); sh.click(); }
    else if ((k === "1" || k === "ArrowLeft") && g(0)) { ev.preventDefault(); g(0).click(); }
    else if ((k === "2" || k === "ArrowRight") && g(2)) { ev.preventDefault(); g(2).click(); }
    return; }
  if (state.tab === "ecole" && state.sub === "devine") { const go_ = q('#view [data-act="dv-go"]'), re = q('[data-act="dv-replay"]');
    if ((k === " " || k === "Enter") && go_) { ev.preventDefault(); go_.click(); return; }
    if (/^r$/i.test(k) && re) { ev.preventDefault(); re.click(); return; } }
  if (typeof diOn === "function" && diOn() && diKey(ev)) return;
  /* 2.124 : 1 à 5 changent d'onglet ; sur une fiche, ← → (ou Maj + ← → quand la vidéo est chargée) changent de fiche */
  if (/^[1-5]$/.test(k) && !ev.shiftKey) { const b = document.querySelectorAll(".tabbar button")[+k - 1]; if (b) { ev.preventDefault(); b.click(); } return; }
  if ((k === "ArrowLeft" || k === "ArrowRight") && /^fiche:/.test(state.sub || "") && (ev.shiftKey || typeof VS === "undefined" || !VS.vd)) {
    const b = q(`.fk-flip button:${k === "ArrowLeft" ? "first" : "last"}-child:not(:disabled)`); if (b) { ev.preventDefault(); b.click(); } return; }
  /* 2.129 : comme sur YouTube, K met en pause ou relance, F met en plein écran */
  if (document.body.classList.contains("studying") && /^[lmvkf]$/i.test(k)) { const b = q(`#vstudy [data-act="${({l:"vs-loop", m:"vs-mir", v:"vs-rate", k:"vs-play", f:"vs-rot"})[k.toLowerCase()]}"]`); if (b) { ev.preventDefault(); b.click(); } return; }
  if (k === " " && document.body.classList.contains("studying")) { const b = q('#vstudy [data-act="vs-play"]'); if (b) { ev.preventDefault(); b.click(); } return; }
  if ((k === "ArrowLeft" || k === "ArrowRight") && document.body.classList.contains("studying") && typeof VS !== "undefined" && VS.vd && !ev.target.closest?.("#vstudy")) {
    ev.preventDefault(); vsJump(k === "ArrowLeft" ? -5 : 5, k === "ArrowLeft" ? -1 : 1); return; }
  /* 2.128 : , et . avancent image par image, comme sur YouTube */
  if ((k === "," || k === ".") && document.body.classList.contains("studying") && typeof VS !== "undefined" && VS.vd) { ev.preventDefault(); vsFrame(k === "," ? -1 : 1); }
});

/* 2.124 (PC) : glisser le fichier d'une vidéo sur la page d'un cours ou d'une fiche l'enregistre pour ce cours */
document.addEventListener("dragover", ev => { if (state.tab === "ecole" && /^(video|fiche):/.test(state.sub || "") && [...(ev.dataTransfer?.items || [])].some(x => x.kind === "file")) { ev.preventDefault(); document.body.classList.add("dropping"); } });
document.addEventListener("dragleave", ev => { if (!ev.relatedTarget) document.body.classList.remove("dropping"); });
document.addEventListener("drop", ev => { document.body.classList.remove("dropping");
  const m = /^(?:video|fiche):([^:]+)/.exec(state.tab === "ecole" ? state.sub || "" : ""), f = ev.dataTransfer?.files?.[0]; if (!m || !f) return; ev.preventDefault();
  if (!/^video\//.test(f.type) && !/\.(mp4|mov|m4v|webm|mkv|flv|avi|3gp|mpg)$/i.test(f.name)) { toast("Ce fichier n'est pas une vidéo."); return; }
  vSave(m[1], f); });

/* ============================== CONFIGURATION INITIALE ============================== */
function startOnb(){
  const p = P(), w = weightStats();
  state.onb = {step:0, d:{classStart:p.classStart || "19:00", nClassEnd:p.nClassEnd || "21:00", name:p.name || "", sex:p.sex || "h", age:p.age ?? "", height:p.height ?? "", w:w.last ?? p.startW ?? "", activity:p.activity || "assis", goal:p.goal || "masse", rate:num(p.rate) || .5, goalW:p.goalW ?? "",
    disc:[], week:emptyWeek(), level:p.level || "inter", equip:p.equip || "complete", likes:p.likes || "", dislikes:p.dislikes || "", ai:p.ai || "claude"}};
  render(); toTop();
}
function finishOnb(withAI, quick){
  const d = state.onb.d, p = P(), nSalle = Object.values(d.week).flat().filter(x => x === "salle").length;
  Object.assign(p, {name:String(d.name || "").trim(), sex:d.sex, age:num(d.age), height:num(d.height), goal:d.goal, rate:num(d.rate) || .5, goalW:num(d.goalW), activity:d.activity, level:d.level, equip:d.equip, likes:d.likes, dislikes:d.dislikes, ai:d.ai, blockStart:mondayOf(today()), reprise:false, kcalAdj:0});
  if (d.disc.length) { p.classStart = d.classStart || "19:00"; p.nClassEnd = d.nClassEnd || "21:00"; }
  const w = num(d.w); if (w) { if (!p.startW || DB.meta.onboarded) { p.startW = w; p.startD = today(); } p.weights = {...(p.weights || {}), [today()]: w}; }
  DB.sessions = {}; DB.order = []; DB.week = emptyWeek();
  const avoid = tokens(d.dislikes), salle = genSalle(Math.max(1, nSalle), d.equip, d.level, avoid);
  tokens(d.likes).forEach(t => { const c = CATALOG.EX.find(e => e.id.includes(t) && !avoid.some(a => e.id.includes(a))); if (!c || salle.some(s => s.ex.some(e => e.k === c.id))) return; const tgt = salle.slice().sort((a, b) => a.ex.length - b.ex.length)[0]; if (tgt) { const at = tgt.ex.findIndex(e => e.k === "cou-a-l-elastique"); tgt.ex.splice(at < 0 ? tgt.ex.length : at, 0, exFromCat(c.id)); } });
  if (nSalle) salle.forEach(addSession);
  const disc = {}; d.disc.forEach(id => { disc[id] = addSession({id:uid("combat"), type:"combat", name:CATALOG.DISC.find(x => x.id === id).n.replace(/ \(.*\)/, ""), disc:id, mode:"normal", dur:90}).id; });
  const hasCardio = Object.values(d.week).flat().includes("cardio");
  const car = hasCardio ? addSession({id:uid("cardio"), type:"cardio", name:d.goal === "seche" ? "Endurance" : "4×4 norvégien", proto:d.goal === "seche" ? "z2" : "4x4", machine:"Vélo", dur:d.goal === "seche" ? 45 : 38}).id : null;
  const soup = addSession({id:uid("mob"), type:"mobilite", name:"Souplesse du soir", items:[...CATALOG.ROUTINES.fin.items], dur:12}).id;
  addSession({id:uid("mob"), type:"mobilite", name:"Échauffement mobilité", items:[...CATALOG.ROUTINES.debut.items], dur:5});
  if (d.disc.length) addSession({id:"avant-tapis", type:"mobilite", name:"Avant le tapis", items:[...CATALOG.ROUTINES.tapis.items], dur:7});
  DB.meta.tapisWarm = true;
  let si = 0;
  ORDER.forEach(dw => { const day = d.week[dw] || [], ids = [];
    if (day.includes("salle") && salle.length) ids.push(salle[si++ % salle.length].id);
    d.disc.forEach(id => { if (day.includes(id)) ids.push(disc[id]); });
    if (day.includes("cardio") && car) ids.push(car);
    if (ids.length) ids.push(soup);
    DB.week[dw] = ids; });
  DB.meta.onboarded = true; DB.meta.created = DB.meta.created || today();
  state.onb = null; state.tab = "jour"; state.sub = null; persist();
  if (withAI && nSalle) { state.tab = "seances"; sheetState.ai = {replace:true}; aiSend(promptProgram(nSalle)); render(); openPaste("programme"); }
  else { render(); toast(quick ? "C'est prêt. Tu peux tout régler plus tard dans Profil." : "Ton programme est prêt."); if (incoming) importShareSheet(incoming); }
  toTop();
}

/* ============================== SUPPRESSIONS (sans confirmation, avec Annuler) ============================== */
function delItem(type, id){
  closeSheet(); sheetState.cb = sheetState.mob = null;
  if (type === "sess") { const s = S(id); if (!s) return; const snap = removeSession(id); if (state.sub === id) { state.sub = null; state.mode = null; state.tab = "seances"; }
    render(); toast(`« ${s.name} » supprimée.`, "Annuler", () => { restoreSession(snap); render(); }); }
  else if (type === "tech") { const i = DB.techs.findIndex(t => t.id === id); if (i < 0) return; const t = DB.techs.splice(i, 1)[0]; persist(); render(); toast(`« ${t.n} » supprimée.`, "Annuler", () => { DB.techs.splice(i, 0, t); persist(); render(); }); }
  else if (type === "course") courseRemove(id);
  else if (type === "fiche") { const j = id.lastIndexOf(":"); ficheRemove(id.slice(0, j), +id.slice(j + 1)); }
  else if (type === "pain") { const i = DB.pains.findIndex(p => p.id === id); if (i < 0) return; const p = DB.pains.splice(i, 1)[0]; state.draft = {}; persist(); render(); toast("Douleur supprimée.", "Annuler", () => { DB.pains.splice(i, 0, p); persist(); render(); }); }
}
/* Glisser une ligne vers la gauche fait apparaître « Supprimer ». */
const swp = {el:null, x:0, y:0, dx:0, on:false, moved:false};
function swipeStart(e){ const el = e.target.closest(".sw"); document.querySelectorAll(".sw.open").forEach(o => { if (o !== el) o.classList.remove("open"); }); if (!el) return; const t = e.touches[0]; Object.assign(swp, {el, x:t.clientX, y:t.clientY, dx:0, on:false, moved:false, base:el.classList.contains("open") ? -96 : 0}); }
function swipeMove(e){ if (!swp.el) return; const t = e.touches[0], dx = t.clientX - swp.x, dy = t.clientY - swp.y;
  if (!swp.on) { if (Math.abs(dx) > 10 && Math.abs(dx) > Math.abs(dy) * 1.5) { swp.on = true; swp.el.classList.add("drag"); } else if (Math.abs(dy) > 10) { swp.el = null; return; } else return; }
  swp.moved = true; swp.dx = clamp(swp.base + dx, -130, 0); swp.el.querySelector(":scope > .li, :scope > .swc").style.transform = `translateX(${swp.dx}px)`; }
function swipeEnd(){ if (!swp.el) return; const el = swp.el; el.classList.remove("drag"); el.querySelector(":scope > .li, :scope > .swc").style.transform = ""; if (swp.on) { el.classList.toggle("open", swp.dx < -48); swp.block = Date.now(); } swp.el = null; }
/* Retour au toucher, comme sur iOS : le bouton s'éclaire après un court instant (rien ne s'allume pendant un défilement),
   et un toucher bref clignote quand même. */
const PRS = {el:null, t:0, x:0, y:0};
function prsOff(){ clearTimeout(PRS.t); PRS.el?.classList.remove("prs"); PRS.el = null; }
function prsStart(e){ prsOff(); const el = e.target.closest?.("button:not([disabled]),label.btn,[data-act]"); if (!el || e.touches.length > 1) return;
  const t = e.touches[0]; Object.assign(PRS, {el, x:t.clientX, y:t.clientY, t:setTimeout(() => el.classList.add("prs"), 70)}); }
function prsMove(e){ if (!PRS.el) return; const t = e.touches[0]; if (Math.abs(t.clientX - PRS.x) > 8 || Math.abs(t.clientY - PRS.y) > 8) prsOff(); }
function prsEnd(){ const el = PRS.el; if (!el) return; clearTimeout(PRS.t); PRS.el = null; el.classList.add("prs"); setTimeout(() => el.classList.remove("prs"), 110); }
/* Gestes d'iPhone : une feuille se ferme en la tirant vers le bas (contenu en haut) ; depuis le bord gauche de l'écran,
   glisser vers la droite revient en arrière (app installée seulement : dans Safari, ce geste appartient au navigateur). */
const SHD = {el:null, y:0, t:0, dy:0, on:false};
function shStart(e){ const sh = e.target.closest?.(".sheet"); if (!sh || e.touches.length > 1 || sh.scrollTop > 0 || e.target.closest("input,textarea,select") || !sh.querySelector('[data-act="close-sheet"]')) return;
  Object.assign(SHD, {el:sh, y:e.touches[0].clientY, t:Date.now(), dy:0, on:false}); }
function shMove(e){ const sh = SHD.el; if (!sh) return; const dy = e.touches[0].clientY - SHD.y;
  if (!SHD.on) { if (dy > 8 && sh.scrollTop <= 0) { SHD.on = true; sh.style.transition = "none"; prsOff(); } else if (Math.abs(dy) > 8) { SHD.el = null; return; } else return; }
  SHD.dy = Math.max(0, dy); sh.style.transform = `translateY(${SHD.dy}px)`; }
function shEnd(){ const sh = SHD.el; SHD.el = null; if (!sh || !SHD.on) return; const v = SHD.dy / Math.max(1, Date.now() - SHD.t);
  sh.style.transition = "transform .22s cubic-bezier(.2,.8,.2,1)";
  if (SHD.dy > 110 || (v > .5 && SHD.dy > 30)) { sh.style.transform = "translateY(110%)"; closeSheet("drag"); } else sh.style.transform = ""; }
const EDG = {b:null, x:0, y:0, dx:0, on:false};
function edgeStart(e){ const t = e.touches[0]; if (t.clientX > 34 || e.touches.length > 1 || !standalone() || $("#scrim") || $("#vplay") || $("#peekout") || e.target.closest?.("#vstudy,.tabbar,.timer,#toast")) return;
  if (document.body.classList.contains("studying") && innerWidth > innerHeight) return;
  const b = view()?.querySelector(".back"); if (!b) return; Object.assign(EDG, {b, x:t.clientX, y:t.clientY, dx:0, on:false, t:Date.now()}); }
function edgeMove(e){ if (!EDG.b) return; const t = e.touches[0], dx = t.clientX - EDG.x, dy = t.clientY - EDG.y;
  if (!EDG.on) { if (dx > 8 && dx > Math.abs(dy) * 1.2) { EDG.on = true; prsOff(); swp.el = null; view().style.transition = "none"; } else if (Math.abs(dy) > 10 || dx < -10) { EDG.b = null; return; } else return; }
  EDG.dx = Math.max(0, dx); view().style.transform = `translateX(${Math.round(EDG.dx)}px)`; mvEdge(EDG.b, Math.round(EDG.dx)); }
function edgeEnd(){ const b = EDG.b, v = view(); EDG.b = null; if (!b || !EDG.on || !v) return;
  v.style.transition = "transform .2s cubic-bezier(.2,.8,.2,1)";
  if (EDG.dx > 70 || EDG.dx > 50 && EDG.dx / Math.max(1, Date.now() - EDG.t) > .5) { v.style.transform = "translateX(100%)"; mvEdge(b, innerWidth, true);
    /* la page d'avant est déjà là : l'écran suivant s'affiche sans rejouer le retour */
    setTimeout(() => { v.style.transition = v.style.transform = ""; swp.block = 0; MV.still = true; try { b.click(); } finally { MV.still = false; mvEdgeOff(); } }, 200); }
  else { v.style.transform = ""; mvEdge(b, 0, true); setTimeout(() => { v.style.transition = ""; mvEdgeOff(); }, 220); } }

/* ============================== ACTIONS ============================== */
function openSession(id){ const x = S(id); if (!x) return; if (x.type === "salle") { state.sel = id; state.open = null; state.edit = null; state.quick = undefined; state.qd = null; } navKeep(); state.tab = "seances"; state.sub = id; state.mode = null; closeSheet(); render(); toTop(); enterFx(false); if (x.type === "salle") keepAwake(); }
function setPressed(b){ b.parentElement.querySelectorAll("[aria-pressed]").forEach(z => z.setAttribute("aria-pressed", String(z === b))); }
function onClick(e){
  const it = e.target.closest("#intro"); if (it) { it.classList.add("out"); setTimeout(() => it.remove(), 450); return; }
  if (e.target.id === "scrim") { closeSheet(); return; }
  if (swp.block && Date.now() - swp.block < 350) { swp.block = 0; return; }
  const sw = e.target.closest(".sw"); if (sw && sw.classList.contains("open") && !e.target.closest(".sw-del")) { sw.classList.remove("open"); return; }
  if (!sw) document.querySelectorAll(".sw.open").forEach(o => o.classList.remove("open"));
  const b = e.target.closest("[data-act]"); if (!b) return;
  const a = b.dataset.act, k = b.dataset.k, v = b.dataset.v, x = state.sub ? S(state.sub) : null;
  if (a.startsWith("di-") && typeof diClick === "function" && diClick(a, b)) return;
  if (a.startsWith("bib-") && typeof bibAct === "function" && bibAct(a, k)) return;
  if (a.startsWith("pg-") && typeof pgAct === "function" && pgAct(a, k, v, b)) return;
  if (a.startsWith("pn-") && typeof pnClick === "function" && pnClick(a, k, v, b)) return;
  if (a.startsWith("jx-") && typeof jAct === "function" && jAct(a, k, v, b)) return;
  if ((a.startsWith("crf-") || a.startsWith("cx-")) && typeof crfAct === "function" && crfAct(a, k, v, b)) return;
  if (a === "cr-tg" && state.crOpen) { const S0 = state.crOpen.s, i = +k; S0.has(i) ? S0.delete(i) : S0.add(i); render(); return; }
  if (a === "cr-all" && state.crOpen) { const v0 = vidOf(state.crOpen.v); state.crOpen.s = new Set(v === "1" && v0 ? v0.ch.map((_, i) => i) : []); render(); return; }
  if (a === "cr-go" && state.crOpen) { state.crOpen.s.add(+k); state.crFocus = +k; render(); return; }
  if (b.classList.contains("back")) NAV.hint = "pop"; else if (b.closest(".tabbar")) NAV.hint = "tab";
  if (a.startsWith("pf-") && v != null) { const f = a.slice(3); P()[f] = f === "compGi" || f === "sound" || f === "lockBell" || f === "vib" ? v === "1" : isNaN(+v) || v === "" ? v : +v; if (f === "lockBell" && P().lockBell) { audio(); lbBell(); } if (f === "vib") hap("done"); persist(); render(); if ((f === "remind" || f === "classStart" || /^n[A-Z]/.test(f)) && typeof nRemind === "function") { nRemind(); nAsk(); } return; }
  if (a === "xe-t" || a === "xe-load" || a === "xe-u") { sheetState.xe[a.slice(3)] = v; setPressed(b); return; }
  if (a === "cb-disc" || a === "cb-mode") { sheetState.cb[a.slice(3)] = v; setPressed(b); return; }
  if (a === "pain-side" || a === "pain-lv") { sheetState.pain[a.slice(5)] = a === "pain-lv" ? +v : v; setPressed(b); return; }
  if (a === "pain-zone") { sheetState.pain.zone = v; document.querySelectorAll('.body .hot').forEach(g => g.classList.toggle("on", g.dataset.v === v)); document.querySelectorAll('#pz .chip').forEach(c => c.setAttribute("aria-pressed", String(c.dataset.v === v))); return; }
  if (a === "tech-pos" || a === "tech-disc" || a === "tech-status" || a === "tech-from") { sheetState.tech[a.slice(5)] = v; setPressed(b); return; }
  if (a === "tech-to") { const z = sheetState.tech; z.to = z.to === v ? "" : v; b.parentElement.querySelectorAll("[data-act=tech-to]").forEach(e => e.setAttribute("aria-pressed", e.dataset.v === z.to)); return; }
  if (a === "tech-review") { sheetState.tech.review = v === "1"; setPressed(b); return; }
  if (a === "goal-target") { sheetState.goal.target = +v; setPressed(b); return; }
  if (a === "swap-perm") { sheetState.swap.perm = v === "1"; setPressed(b); return; }
  if (a === "bg-priv") { const t = ($("#bg-code")?.value || "").trim(), c = bgPrivCode(t) || (/^[\w-]{6,64}$/.test(t) ? t : null); if (!c) { toast("Colle le lien (il contient « #fonds= ») ou le code."); return; } bgPrivUnlock(c); return; }
  if (a === "bg-set") { bgSave({...bgPrefs(), id:v}); bgMount(); render(); toast(v === "aucun" ? "Fond par défaut." : "Fond appliqué."); return; }
  if (a === "bg-img") { $("#bgIn")?.click(); return; }
  if (a === "bg-motion") { const p = bgPrefs(); bgSave({...p, motion:v}); setPressed(b); if (v === "parallaxe") bgTilt().then(ok => { if (!ok) toast("Parallaxe indisponible : autorise les mouvements du téléphone."); }); return; }
  if (a === "bg-veil") { bgSave({...bgPrefs(), veil:v}); setPressed(b); applyTone(); return; }
  if (a === "bg-vit") { bgSave({...bgPrefs(), vit:v}); setPressed(b); applyTone(); return; }
  if (a === "peek") { peek(true); return; }
  if (a === "ai-replace") { sheetState.ai = {...(sheetState.ai || {}), replace:v === "1"}; setPressed(b); return; }
  /* 2.115 : séances sur mesure, catalogue perso, duplication, création guidée (perso.js) */
  if (typeof persoClick === "function" && persoClick(a, b, v, k)) return;
  /* 2.123 : drills du club (drill.js) */
  if (typeof drClick === "function" && drClick(a, v, k)) return;
  switch (a) {
    case "tab": if (b.closest(".tabbar")) goTab(b.dataset.tab); else go(b.dataset.tab); break;
    case "me": state.profBack = TAB_OF(state.tab); go("profil"); break;
    case "go": go(b.dataset.tab, b.dataset.sub || null); break;
    /* 2.139 : depuis la semaine, la séance s'ouvre au jour touché (un jour à venir : la séance d'aujourd'hui, pour la regarder) */
    case "open": { const d = b.dataset.d; if (d) { const n = d < today() ? d : null; if (n !== (state.day || null)) { state.day = n; state.dayAt = Date.now(); state.draft = {}; } state.dayVia = !!n; state.dayPick = false; } openSession(k); break; }
    case "jw-see": state.jwD = state.jwD === v ? null : v; render(); break;
    case "edit-mode": state.mode = "edit"; state.edit = null; render(); toTop(); break;
    case "edit-done": state.mode = null; state.open = null; state.draft = {}; render(); toTop(); break;
    case "new-sess": {
      if (!v) { openSheet(`<h2>Nouvelle séance</h2><div class="list" style="margin-top:12px">${Object.entries(TYPES).map(([t, T]) => `<button class="li" data-act="new-sess" data-v="${t}"><span class="ic" style="--k:${T.col}">${I[T.ic]}</span><span><b>${T.n}</b><span>${t === "salle" ? "Tes exercices, tes charges" : t === "combat" ? "JJB ou grappling no-gi" : t === "cardio" ? "4×4, zone 2, rounds, fractionné" : "Souplesse, échauffement"}</span></span><span class="chev">${I.chev}</span></button>`).join("")}</div>`); break; }
      closeSheet();
      if (v === "salle") { const s = addSession({id:uid("salle"), type:"salle", name:"Nouvelle séance", dur:60, ex:[]}); openSession(s.id); state.mode = "edit"; render(); }
      else if (v === "combat") combatSheet(null);
      else if (v === "cardio") { const s = addSession({id:uid("cardio"), type:"cardio", name:"Cardio", proto:"4x4", machine:"Vélo", dur:38}); openSession(s.id); }
      else { const s = addSession({id:uid("mob"), type:"mobilite", name:"Ma routine", items:[], dur:0}); openSession(s.id); mobSheet(s); }
      break; }
    case "wk-tog": { const d = b.dataset.d, arr = DB.week[d] = (DB.week[d] || []).filter(id => DB.sessions[id]); const i = arr.indexOf(k); if (i >= 0) arr.splice(i, 1); else dayInsert(arr, k); persist(); render(); break; }
    case "day-ord": state.reorder = !state.reorder; render(); break;
    case "day-mv": { const d = b.dataset.d, arr = DB.week[d] = (DB.week[d] || []).filter(id => DB.sessions[id]), i = arr.indexOf(k), j = i + (+v); if (i < 0 || j < 0 || j >= arr.length) break; [arr[i], arr[j]] = [arr[j], arr[i]]; persist(); render(); break; }
    case "toggle": { const i = +b.dataset.i; state.open = state.open === i ? -1 : i; state.edit = null; render(); if (state.open === i) document.getElementById("ex" + i)?.scrollIntoView({block:"nearest", behavior:"smooth"}); break; }
    case "forme": { const c = cur(); c.forme = k; putLog(c); state.draft = {}; render(); break; }
    case "d-step": { const ex = exByIndex(b.dataset.i), key = state.sel + ":" + ex.k, d = state.draft[key]; if (!d) break; const f = b.dataset.f, dir = +b.dataset.d;
      if (f === "kg" && d.kg == null) d.kg = ex.load === "lest" ? 0 : ex.load === "hal" ? 10 : ex.bar ? 20 : 10;
      else d[f] = Math.max(0, Math.round(((num(d[f]) || 0) + dir * (f === "kg" ? ex.step : repStep(ex))) * 100) / 100);
      const inp = document.querySelector(`input[data-draft="${f}"][data-i="${b.dataset.i}"]`); if (inp) { inp.value = f === "kg" ? fin(d[f]) : d[f]; inp.style.setProperty("--len", lenOf(inp.value)); }
      if (f === "kg") { const art = document.getElementById("ex" + b.dataset.i); if (ex.bar && !art?.querySelector(".barbell")) { render(); break; } const big = art?.querySelector(".load .big"); if (big) big.firstChild.nodeValue = fk(d.kg); const bb = art?.querySelector(".barbell"); if (bb && ex.bar) { const wrap = document.createElement("div"); wrap.innerHTML = barbell(d.kg); bb.nextElementSibling?.remove(); bb.replaceWith(...wrap.childNodes); } }
      break; }
    case "log": logSet(b.dataset.i, +v); break;
    /* jour de compétition */
    case "jj-fight": { const s = jjState() || {date:today(), n:0, f:[]}; s.n++; s.last = Date.now(); P().jj = s; persist(); render(); if (typeof hap === "function") hap("set"); break; }
    case "jj-res": { const s = jjState(); if (!s) break; s.f[s.n - 1] = {...(s.f[s.n - 1] || {}), r:v}; persist(); setPressed(b); break; }
    case "jj-end": compBilanSheet(); break;
    case "cb-res": sheetState.cb.res = v; setPressed(b); break;
    case "cb-save": { const s = jjState(), F = s?.f || [], g = id => (document.getElementById(id)?.value || "").trim(), work = g("cbq-t");
      (P().compHist ||= []).push({date:today(), res:sheetState.cb.res, won:g("cbq-w"), lost:g("cbq-l"), work, fights:s?.n || 0, w:F.filter(f => f?.r === "w").length, l:F.filter(f => f?.r === "l").length}); persist(); closeSheet(); render();
      toast("Bilan enregistré."); break; }
    /* vidéos */
    case "v-at": vAt(k, +v); break;
    case "fk-at": { const li = b.closest("#fk-steps li"); if (li?.closest(".cache") && !li.classList.contains("vu")) { li.classList.add("vu"); break; } /* 2.133 : étape cachée : le premier toucher la montre */ if (li) fkStepPick([...li.parentElement.children].indexOf(li)); fkAt(k, +v); break; }
    case "fk-go": fkGo(v); break;
    case "fk-step": fkStep(+v); break;
    case "fk-drill": fkDrill(k, +v || 0); break;
    case "fk-dgo": fkDrillGo(+v || 0); break;
    case "fk-dloop": fkDrillLoop(); break;
    case "fk-sloop": fkStepLoop(+v); break;
    case "fx-go": fxGo(k); break;
    case "c-add": courseAddSheet(); break;
    case "c-paste": coursePasteSheet(); break;
    case "c-paste-go": coursePasteGo(); break;
    case "prog-see": progSheet(); break;
    case "prog-apply": progApply(); break;
    case "prog-undo": progUndo(); break;
    case "prog-no": P().prog245 = "no"; persist(); closeSheet(); render(); toast("Yagura ne le proposera plus."); break;
    case "qz-open": qzSheet(k || null); break;
    case "qz-fiche": { const key = fkey(vidOf(k), +v), W = {scope:"fiche", id:key}; qzVids("fiche", key).then(V => { const Z = qzStart("fiche", key, 3, V); if (!Z) { toast("Pas assez de contenu dans cette fiche pour un exercice."); return; } QZV.el = null; go("ecole", "quiz"); }); break; }
    case "rev-day": state.revScope = null; if (!(state.qz?.rev && state.qz.day === today() && (state.qz.scope || "tout") === "tout")) state.qz = null; go("ecole", "revision"); break;
    case "rev-resume": go("ecole", "revision"); break;
    case "rev-course": state.qz = null; state.revScope = {scope:"cours", id:k}; go("ecole", "revision"); break;
    case "ec-course": state.ecCourse = v || null; state.ecFocus = true; ecSearchSheet(); break;
    case "g-redo": openSheet(`<h2>Refaire l'analyse ?</h2><p class="small">La vidéo repart sur ton GitHub : Whisper la réécoute et Claude refait les fiches. Elles remplacent celles de ce cours, sauf s'il en a bien plus (la nouvelle version va alors à côté). Tes notes, statuts et révisions suivent. Les corrections faites à la main sur ce cours seront remplacées.</p><button class="btn block" style="margin-top:12px" data-act="g-redo-go" data-k="${esc(k)}">Refaire l'analyse</button>`); break;
    case "g-redo-go": gRedo(k); break;
    case "qz-scope": state.qzScope = v; qzSheet(state.qzId); break;
    case "qz-n": state.qzN = +v; setPressed(b); break;
    case "qz-go": { const sc = state.qzScope || "etudiees", id = state.qzId; closeSheet(); qzVids(sc, id).then(V => { const Z = qzStart(sc, id, state.qzN || 10, V); if (!Z) { toast("Pas assez de fiches pour s'entraîner ici : il en faut au moins 4 avec du contenu."); return; } QZV.el = null; go("ecole", "quiz"); }); break; }
    case "ec-search": ecSearchSheet(); break;
    case "qz-ord": qzOrd(+v); break;
    case "qz-ord-reset": if (state.qz) { state.qz.ord = []; render(); } break;
    case "qz-ord-check": qzOrdCheck(); break;
    case "qz-clip": { const q = state.qz?.items[state.qz.at]; if (q) qzPlay(v === "rev" ? q.rev : q.clip); break; }
    case "qz-pick": qzPick(+v); break;
    case "qz-next": qzNext(); break;
    case "fk-src": srcSheet(k, +v); break;
    case "ed-save": { const err = editSave(k, v); if (err) { const e = $("#ed-err"); if (e) e.textContent = err; } break; }
    case "ed-del": openSheet(`<h2>Supprimer cette fiche ?</h2><p class="small">Ses notes et révisions restent gardées : elles reviennent si la fiche revient.</p><button class="btn block" style="margin-top:12px" data-act="ed-del-go" data-k="${esc(k)}" data-v="${esc(v)}">Supprimer</button>`); break;
    case "ed-del-go": closeSheet(); editDelete(k, +v); break;
    case "g-retry": gState.err = null; gState.wait = null; gState.rn = 0; gRun(); render(); break;
    case "g-abort": gAbort(); gState.err = null; gState.busy = false; go("ecole", null); toast("Analyse abandonnée."); break;
    case "gm-prep": gMainPrep(); break;
    case "gm-copy": gmCopy(); break;
    case "gm-use": gmUse(); break;
    case "gm-force": gmUse(true); break;
    case "gm-file": gmFile(); break;
    case "gm-fixcopy": gmCopy("gm-fix"); break;
    case "cl-vue": P().vue = v === "1"; persist(); render(); break;
    case "cl-who": { const c = clCfg(); if (c.token) { if (v === "ami") c.ami = true; else delete c.ami; clSet(c); render(); } break; }
    case "gm-pub": gmPub(); break;
    case "yt-add": closeSheet(); setTimeout(ytSheet, 60); break;
    case "g-lien": gLien(); break;
    case "yt-use": ytUse(); break;
    case "yt-pub": ytPub(); break;
    case "cl-cfg-save": clCfgSave(); break;
    case "cl-invite": clInvite(); break;
    case "cl-link-use": clLinkUse(); break;
    case "cl-link-copy": try { navigator.clipboard.writeText(k).then(() => toast("Lien copié : colle-le dans l'app."), () => toast("Copie impossible.")); } catch {} break;
    case "cl-list": clList(); break;
    case "cl-imp": clImport(v); break;
    case "racc": raccSheet(); break;
    case "ghmin": ghMinutes(true); render(); break;
    case "hard-reload": (async () => { try { const ks = await caches.keys(); await Promise.all(ks.filter(x => x.startsWith("kuzushi-") || x.startsWith("tako-fonds")).map(x => caches.delete(x))); const rg = await navigator.serviceWorker?.getRegistration(); await rg?.update(); } catch {} location.reload(); })(); break;
    case "racc-copy": try { navigator.clipboard.writeText(RACC_INSTALL[+v || 0]).then(() => toast("Commande copiée : colle-la dans a-Shell.")).catch(() => toast("Copie impossible : recopie la commande.")); } catch { toast("Copie impossible : recopie la commande."); } break;
    case "cl-cfg-del": clSet(null); clState.msg = ""; render(); toast("Clé GitHub retirée : l'app ne peut plus analyser de nouveaux cours."); break;
    case "g-q-del": { const q = gQueue(); q.splice(+v, 1); gQSet(q); render(); toast("Retirée de la file."); break; }
    case "g-clretry": { const J = gJob(); if (J) { ["clStop", "clErr", "noCl", "byCl", "fa", "fb", "tr", "dur", "trN", "draft", "holes"].forEach(x => delete J[x]); J.req.cl = {st:"send", at:Date.now(), jid:"k" + Date.now().toString(36), old:J.req.cl?.jid}; gSave(J); } gState.rn = 0; gState.err = null; gRun(); render(); break; }
    case "ci-keep": { const i = +v; state.cimp.keep[i] = !state.cimp.keep[i]; render(); break; }
    case "c-pub": coursePublish(courseFromImport()); break;
    case "c-cancel": state.cimp = null; go("ecole", null); break;
    case "c-share": courseShare(k); break;
    case "c-del-ask": { const cv = vidOf(k); openSheet(`<h2>Supprimer ce cours ?</h2><p class="small">Ses fiches disparaissent de l'app. Tes notes, statuts et révisions sont gardés : ils reviennent si le cours revient. La vidéo reste sur le téléphone jusqu'à ce que tu la retires.</p><button class="btn block" style="margin-top:12px" data-act="c-rm" data-k="${esc(k)}">${I.trash}Supprimer le cours</button>${cv?.over ? `<button class="btn block line" style="margin-top:8px" data-act="c-del" data-k="${esc(k)}">Seulement revenir aux fiches d'origine</button>` : ""}`); break; }
    case "c-del": closeSheet(); courseDelete(k); break;
    case "c-rm": closeSheet(); courseRemove(k); break;
    case "c-unhide": courseUnhide(); break;
    case "fk-rm-ask": { const fv = vidOf(k); openSheet(`<h2>Supprimer cette fiche ?</h2><p class="small">${fv?.ch.length < 2 ? "C'est la dernière fiche du cours : le cours entier sera retiré. " : ""}Ses notes et révisions restent gardées : elles reviennent si la fiche revient.</p><button class="btn block" style="margin-top:12px" data-act="fk-rm" data-k="${esc(k)}" data-v="${esc(v)}">${I.trash}Supprimer</button>`); break; }
    case "fk-rm": closeSheet(); ficheRemove(k, +v); break;
    case "rv-show": case "rv-grade": revAct(a, v); break;
    case "dv": case "dv-go": case "dv-re": case "dv-replay": case "dv-again": dvAct(a, v, k); break;
    case "cards": cardsStart(k === "cours" ? "cours" : "tout", v || null); break;
    case "cd-show": case "cd-grade": case "cd-again": cardsAct(a, v); break;
    case "rev-again": state.revScope = null; state.qz = null; go("ecole", "revision"); break;
    case "fk-sz": P().fkSz = +v; persist(); render(); break;
    case "fk-bg": P().fkBg = +v; persist(); render(); break;
    case "fk-hide": state.fkHide = state.fkHide === state.sub ? null : state.sub; render(); break;
    case "fk-fav": { const x = vk(k); vkSet(k, {fav:!x.fav}); render(); toast(x.fav ? "Retirée des favoris." : "Ajoutée aux favoris."); break; }
    case "fk-st": vkSetStatus(k, v); render(); break;
    case "fk-know": vkSet(k, {know:+v}); if (typeof crfAutoMark === "function" && vkStatus(k) === "maitrise") crfAutoMark(k, "done"); render(); break;
    case "fk-prac": vkSet(k, {prac:+v}); if (typeof crfAutoMark === "function" && vkStatus(k) === "maitrise") crfAutoMark(k, "done"); render(); break;
    case "vf": state.vf = v || null; render(); break;
    case "vs-play": case "vs-restart": case "vs-loop": case "vs-full": case "vs-rate": case "vs-cap": case "vs-side": case "vs-rot": case "vs-mir": case "vs-fr": case "vs-pip": case "vs-next-go": case "vs-next-no": vsAct(a, v); break;
    case "n-update": nUpdateSheet(); break;
    case "vs-adj": segSheet(); break;
    case "seg-adj": segAdj(+v, +b.dataset.d); break;
    case "seg-reset": { const r = vsRoute(); if (r) { delete (P().vseg || {})[fkey(r.v, r.i)]; persist(); VS.key = null; closeSheet(); render(); } break; }
    case "v-del": { const ids = vSame(k); Promise.all(ids.map(x => VDB.del(x).catch(() => {}))).then(() => { ids.forEach(x => { delete vMem[x]; vInfo[x] = null; }); render(); toast(ids.length > 1 ? "Vidéo retirée du téléphone (elle servait aussi à l'autre analyse de ce cours)." : "Vidéo retirée du téléphone."); }); break; }
    case "vp-close": { const el = document.getElementById("vplay"); el?.querySelector("video")?.pause(); el?.remove(); break; }
    case "vp-skip": { const vd = document.querySelector("#vplay video"); if (vd) vd.currentTime = Math.max(0, vd.currentTime + +v); break; }
    case "vp-rate": { const vd = document.querySelector("#vplay video"); if (!vd) break; vd.playbackRate = vd.playbackRate === 1 ? .5 : vd.playbackRate === .5 ? .75 : 1; b.textContent = `Vitesse ${String(vd.playbackRate).replace(".", ",")}×`; break; }
    case "vt-set": { const T = P().vtest, i = +k; if (T && T.v === v && T.c === i) delete P().vtest; else P().vtest = {v, c:i, since:today()}; persist(); render(); toast(P().vtest ? (goalFor(today()) ? "Ce soir au sparring : " + goalFor(today()).t + "." : "Ça s'affichera avant ton prochain cours.") : "Retiré."); if (typeof nRemind === "function") nRemind(); break; }
    case "vt-res": { const d = b.dataset.d, mat = daySess(pd(d).getDay()).filter(s => s.type === "combat"); goalResult(d, v);
      const auto = !mat.some(s => getLog(d, s.id)); if (auto) matHabit(d, mat.map(s => s.id)); render(); toast(auto ? "Noté, et le cours est enregistré comme d'habitude." : "Noté."); if (typeof nRemind === "function") nRemind(); break; }
    /* nutrition */
    case "n-dow": state.ndow = +v === new Date().getDay() ? undefined : +v; render(); break;
    case "n-swap": foodSwapSheet(v); break;
    case "mus-prio": { const p = P(), L = [...musPrio()], j = L.indexOf(v); if (j >= 0) L.splice(j, 1); else L.push(v); p.musPrio = L; persist(); render(); break; }
    case "n-edit": state.mEdit = !state.mEdit; render(); break;
    case "n-it": mealItemSheet(v); break;
    case "n-it-mode": { const [id, k] = b.dataset.k.split("."); mealMode(id, k, v === "f"); persist(); render(); mealItemSheet(b.dataset.k); break; }
    case "n-it-q": { const [id, k] = v.split("."); mealQty(id, k, +b.dataset.d); persist(); render(); mealItemSheet(v); break; }
    case "n-it-del": { const [id, k] = v.split("."); mealDel(id, k); persist(); closeSheet(); render(); break; }
    case "n-add": mealAddSheet(v); break;
    case "n-new": sheetState.nf = null; foodForm(v, k); break;
    case "nf-u": (sheetState.nf ||= {}).u = v; setPressed(b); break;
    case "nf-grp": (sheetState.nf ||= {}).grp = v; b.parentElement.querySelectorAll(".chip").forEach(c => c.setAttribute("aria-pressed", c === b)); break;
    case "nf-save": { const err = foodSave(v, k); if (err) { const e = document.getElementById("nf-err"); if (e) e.textContent = err; break; } persist(); closeSheet(); render(); toast(k ? "Aliment modifié." : "Aliment créé et ajouté."); break; }
    case "nf-del": foodDelete(k); persist(); closeSheet(); render(); toast("Aliment supprimé."); break;
    case "n-add-go": mealAdd(v, b.dataset.k); persist(); closeSheet(); render(); toast(`Ajouté : ${FOODS[b.dataset.k].n}.`); break;
    case "n-reset": delete P().meals; delete P().swaps; persist(); render(); toast("Repas remis au modèle de départ."); break;
    case "n-swap-go": { const p = P(), base = v.split(".")[1]; (p.swaps ||= {}); if (b.dataset.k === base) delete p.swaps[v]; else p.swaps[v] = b.dataset.k; persist(); closeSheet(); render(); break; }
    case "n-courses": coursesSheet(); break;
    case "n-courses-copy": try { navigator.clipboard.writeText(sheetState.courses).then(() => toast("Liste copiée : colle-la dans Notes.")).catch(() => toast("Copie impossible.")); } catch { toast("Copie impossible."); } break;
    case "n-eat": { (P().eat ||= {})[today()] = +v; persist(); render(); toast(+v < 0 ? "Noté. Si ça se répète, essaie le shake à la collation." : "Noté."); break; }
    case "n-meas-edit": state.measEdit = true; state.measD = {}; render(); break;
    case "n-meas-save": { const d = state.measD || {}, v2 = Object.fromEntries(MEAS.map(([k]) => [k, num(d[k])]).filter(([, x]) => x != null && x > 10 && x < 200));
      if (!Object.keys(v2).length) { toast("Indique au moins une mesure en cm."); break; }
      (P().meas ||= {})[today()] = {...(P().meas[today()] || {}), ...v2}; state.measEdit = false; state.measD = null; persist(); render(); toast("Mensurations enregistrées."); break; }
    case "wu": { (state.wu ||= {})[v] = !state.wu[v]; b.setAttribute("aria-pressed", String(state.wu[v])); break; }
    case "q-mode": state.quick = v === "1"; state.qd = null; state.open = null; render(); break;
    case "q-n": { const r = state.qd?.rows?.[+b.dataset.i]; if (!r) break; r.n = clamp(r.n + +b.dataset.d, 0, r.plan + 3); render(); break; }
    case "q-save": quickSave(); break;
    case "edit-set": { const ex = exByIndex(b.dataset.i); state.edit = {k:ex.k, i:+b.dataset.j}; delete state.draft[state.sel + ":" + ex.k]; render(); break; }
    case "edit-cancel": { const ex = exsToday(cs(), cur()).find(z => z.k === state.edit?.k); state.edit = null; if (ex) delete state.draft[state.sel + ":" + ex.k]; render(); break; }
    case "del-set": { const ex = exByIndex(b.dataset.i), c = cur(); (c.sets[ex.k] || []).splice(state.edit.i, 1); state.edit = null; delete state.draft[state.sel + ":" + ex.k]; putLog(c); render(); toast("Série supprimée."); break; }
    case "clear-sess": openSheet(`<h2>Effacer la séance du jour ?</h2><p class="small">Toutes les séries de ${esc(cs().name)} notées aujourd'hui seront supprimées.</p><button class="btn block" style="margin-top:12px;background:var(--warn)" data-act="clear-go">Effacer</button>`); break;
    case "clear-go": delete DB.logs[logId(wday(), state.sel)]; persist(); state.draft = {}; state.open = null; closeSheet(); stopRest(); render(); toast("Séance effacée."); break;
    /* modifier une séance de salle */
    case "ex-edit": exSheet(cs(), +b.dataset.i); break;
    case "ex-up": case "ex-down": { const s = cs(), i = +b.dataset.i, j = a === "ex-up" ? i - 1 : i + 1; if (j < 0 || j >= s.ex.length) break; [s.ex[i], s.ex[j]] = [s.ex[j], s.ex[i]]; fixSS(s); persist(); render(); break; }
    case "ex-del": { const s = cs(), i = +b.dataset.i, gone = s.ex.splice(i, 1)[0]; fixSS(s); persist(); render(); toast(`« ${gone.n} » retiré.`, "Annuler", () => { s.ex.splice(i, 0, gone); persist(); render(); }); break; }
    case "ex-new": openSheet(`<h2>Exercice libre</h2><p class="small">Un exercice qui n'est pas dans le catalogue. ${aiName()} peut t'en expliquer l'exécution et régler les séries.</p>${field("free-n", "Nom", "", `maxlength="60" placeholder="Ex. : rotation au landmine"`)}<div class="grid2" style="margin-top:12px"><button class="btn sm sec" data-act="free-go">Créer</button><button class="btn sm" data-act="free-go" data-v="ai">${I.claude}Avec ${aiName()}</button></div>`); break;
    case "free-go": case "pick-free": {
      const n = String(a === "pick-free" ? state.pick?.q : $("#free-n")?.value || "").trim().slice(0, 60); if (!n) { toast("Donne un nom à l'exercice."); break; }
      const s = cs(); const e = {k:slugify(n) || uid("ex"), n, t:"hyp", load:"kg", bar:false, s:3, r:[8,12], rir:[1,2], rest:90, step:2.5, u:"", cue:"", src:"libre"}; if (s.ex.some(z => z.k === e.k)) e.k += "-" + s.ex.length;
      s.ex.push(e); if (typeof myExKeep === "function") myExKeep(e); persist(); closeSheet(); render();
      if (v === "ai") { sheetState.ai = {sid:s.id, i:s.ex.length - 1}; aiSend(promptExercise(n, s.name)); openPaste("exercice"); } else exSheet(s, s.ex.length - 1);
      break; }
    case "ex-save": {
      const s = cs(), i = +b.dataset.i, e = s.ex[i], g = id => $("#" + id)?.value, xe = sheetState.xe;
      const r0 = num(g("xe-r0")), r1 = num(g("xe-r1")), q0 = num(g("xe-q0")), q1 = num(g("xe-q1"));
      Object.assign(e, {n:String(g("xe-n") || e.n).trim().slice(0, 60) || e.n, t:xe.t, load:xe.load, u:xe.u, s:clamp(Math.round(num(g("xe-s")) || e.s), 1, 10),
        r:[r0, r1].every(z => z != null) ? [Math.round(Math.min(r0, r1)), Math.round(Math.max(r0, r1))] : e.r, rir:[q0, q1].every(z => z != null) ? [clamp(Math.round(Math.min(q0, q1)), 0, 5), clamp(Math.round(Math.max(q0, q1)), 0, 5)] : e.rir,
        rest:clamp(Math.round(num(g("xe-rest")) || e.rest), 15, 600), step:clamp(num(g("xe-step")) || e.step, .5, 25), cue:String(g("xe-cue") ?? e.cue).slice(0, 700)});
      if (e.load !== "kg") e.bar = false;
      if (e.src === "libre" && typeof myExKeep === "function") myExKeep(e);
      persist(); closeSheet(); state.draft = {}; render(); toast("Exercice enregistré."); break; }
    case "pick": pickSheet(v, b.dataset.i != null ? +b.dataset.i : null); setTimeout(() => $("#pick-q")?.focus(), 50); break;
    case "pick-g": state.pick.g = v; setPressed(b); drawPick(); break;
    case "pick-ex": { const s = cs(), e = exFromCat(k), p = state.pick; if (!e) break;
      if (p.mode === "swap" && s.ex[p.i]) { const old = s.ex[p.i]; s.ex[p.i] = {...e, ss:old.ss}; const c = getLog(wday(), s.id); if (c?.swap) { delete c.swap[old.k]; putLog(c); } toast(`« ${old.n} » remplacé par « ${e.n} ».`); }
      else { if (s.ex.some(z => z.k === e.k)) { toast("Déjà dans la séance."); break; } s.ex.push(e); toast(`« ${e.n} » ajouté.`); }
      persist(); closeSheet(); render(); break; }
    case "ai-ex": { const s = cs(), i = +b.dataset.i; sheetState.ai = {sid:s.id, i}; aiSend(promptExercise(s.ex[i].n, s.name)); openPaste("exercice"); break; }
    case "ai-session": { const s = cs(); sheetState.ai = {sid:s.id}; aiSend(promptSession(s)); openPaste("seance"); break; }
    case "ai-program": { const n = Math.max(1, ORDER.filter(d => daySess(d).some(s => s.type === "salle")).length || sessions("salle").length || 3); sheetState.ai = {replace:sessions("salle").length > 0}; aiSend(promptProgram(n)); openPaste("programme"); break; }
    case "ai-paste": sheetState.ai = {sid:state.sub}; openPaste(v); break;
    case "ai-import": aiImport(v); break;
    case "del": delItem(v, k); break;
    /* combat */
    case "combat-edit": combatSheet(x); break;
    case "cb-save": { const c = sheetState.cb, disc = CATALOG.DISC.find(d => d.id === c.disc), name = String($("#cb-name")?.value || "").trim().slice(0, 40) || disc.n.replace(/ \(.*\)/, "") + (c.mode !== "normal" ? " · " + CATALOG.MODES[c.mode].n.toLowerCase() : ""), dur = clamp(Math.round(num($("#cb-dur")?.value) || 90), 10, 300);
      if (c.id && S(c.id)) Object.assign(S(c.id), {disc:c.disc, mode:c.mode, name, dur}); else { const s = addSession({id:uid("combat"), type:"combat", disc:c.disc, mode:c.mode, name, dur}); sheetState.cb = null; persist(); openSession(s.id); toast("Séance créée. Place-la dans Ma semaine."); break; }
      persist(); closeSheet(); render(); break; }
    case "rpe": { const d = getLog(wday(), x.id) || {kind:x.id, date:wday()}; d.rpe = +v; putLog(d); render(); break; }
    case "msit": { const d = getLog(wday(), x.id) || {kind:x.id, date:wday()}, tg = new Set(d.sit || []); tg.has(v) ? tg.delete(v) : tg.add(v); d.sit = [...tg]; putLog(d); render(); break; }
    case "tag": { const d = getLog(wday(), x.id) || {kind:x.id, date:wday()}, tg = new Set(d.tags || []); tg.has(v) ? tg.delete(v) : tg.add(v); d.tags = [...tg]; putLog(d); render(); break; }
    case "tag-new": openSheet(`<h2>Nouveau thème</h2>${field("tag-n", "Thème", "", `maxlength="30" placeholder="Ex. : berimbolo"`)}<button class="btn block" style="margin-top:12px" data-act="tag-add">Ajouter</button>`); setTimeout(() => $("#tag-n")?.focus(), 50); break;
    case "tag-add": { const t = String($("#tag-n")?.value || "").trim().slice(0, 30); if (!t) break; x.tags = [...new Set([...(x.tags || []), t])]; const d = getLog(wday(), x.id) || {kind:x.id, date:wday()}; d.tags = [...new Set([...(d.tags || []), t])]; putLog(d); closeSheet(); render(); break; }
    case "mat-save": { const d = getLog(wday(), x.id) || {kind:x.id, date:wday()}; d.minutes = num(document.querySelector('input[data-x="m-step"][data-f="minutes"]')?.value) ?? x.dur ?? 90; d.rounds = num(document.querySelector('input[data-x="m-step"][data-f="rounds"]')?.value) ?? 5; putLog(d); render(); toast("Séance enregistrée."); break; }
    case "m-step": { const f = b.dataset.f, d = getLog(wday(), x.id) || {kind:x.id, date:wday()}, inp = document.querySelector(`input[data-x="m-step"][data-f="${f}"]`); const nv = Math.max(0, (num(inp?.value) ?? 0) + +b.dataset.d); d[f] = nv; putLog(d); if (inp) { inp.value = nv; inp.style.setProperty("--len", lenOf(nv)); } break; }
    /* cardio */
    case "cd-proto": x.proto = v; if (v !== "z2" && v !== "libre") x.dur = phasesDur(cardioPhases(x)); else x.dur = x.dur || 40; persist(); render(); break;
    case "cd-mach": x.machine = v; persist(); render(); break;
    case "cd-step": { const f = b.dataset.f, def = {rounds:6, work:x.proto === "frac" ? 30 : 300, rest:x.proto === "frac" ? 30 : 60, reps:10, dur:40}[f]; x[f] = Math.max(f === "dur" ? 10 : 1, (num(x[f]) ?? def) + +b.dataset.d); if (x.proto !== "z2" && x.proto !== "libre") x.dur = phasesDur(cardioPhases(x)); persist(); render(); break; }
    case "cd-done": { const d = getLog(wday(), x.id) || {kind:x.id, date:wday()}; d.done = true; d.minutes = x.dur; putLog(d); render(); toast("Séance notée."); break; }
    /* mobilité */
    case "mob-edit": mobSheet(x); break;
    case "mob-tog": { const m = sheetState.mob, i = m.items.indexOf(k); if (i >= 0) m.items.splice(i, 1); else m.items.push(k); const ic = b.querySelector(".ic"); const on = m.items.includes(k); ic.style.setProperty("--k", on ? "var(--souple)" : "var(--s3)"); ic.innerHTML = on ? I.check : I.add; break; }
    case "mob-save": { const m = sheetState.mob, s = S(m.id); s.items = [...CATALOG.ST, ...(P().mySt || [])].map(z => z.id).filter(id => m.items.includes(id)); { const nn = String($("#mob-name")?.value || "").trim().slice(0, 40); if (nn && nn !== s.name) { s.name = nn; s.nameSet = 1; } } s.dur = phasesDur(mobPhases(s)); sheetState.mob = null; persist(); closeSheet(); render(); break; }
    /* séances guidées, repos */
    case "run": startRunner(k); break;
    case "run-close": stopRunner(); break;
    case "run-next": if (run) { run.hold = false; run.end = Date.now(); drawRunner(); } break;
    case "run-pause": if (run) { if (run.hold) { run.end = Date.now() + run.left; run.t0 += Date.now() - run.hAt; run.hold = false; } else { run.left = remain(); run.hAt = Date.now(); run.hold = true; } drawRunner(true); } break;
    case "rest-back": if ($("#timer").classList.contains("mini") && timer.from) { if (timer.from.mode === "direct" && typeof diOpen === "function") diOpen(timer.from.sub); else go(timer.from.tab, timer.from.sub); } break;
    case "rest-add": timer.end = Math.max(timer.end, Date.now()) + 30000; timer.total += 30; timer.done = false; $("#timer").classList.remove("done"); tickTimer(); lbStart((timer.end - Date.now()) / 1000); break;
    case "rest-stop": stopRest(); break;
    case "rest-undo": { const f = timer.say?.fn; timer.say = null; if (f) f(); break; }
    case "fin-ok": finHide(); break;
    case "fin-undo": { const f = finShow.undo; finHide(); if (f) f(); break; }
    /* montre */
    case "watch": importWatch(b.dataset.target); break;
    case "watch-go": { const w = parseShortcut($("#wpaste")?.value); if (!w) { $("#wmsg").textContent = "Je ne reconnais pas ces données. Relance le raccourci juste après ta séance, puis colle à nouveau."; break; } storeWatch(b.dataset.target, w); break; }
    /* IA, coach */
    case "coach": { let extra = ""; const s = x || null; if (s && s.type === "salle") { const c = cur(); extra = `Séance ouverte : ${s.name}\n` + exsToday(s, c).map(ex => { const sg = suggest(ex, c); return `- ${ex.n} : ${ex.s} × ${rangeTxt(ex)} ${repsLabel(ex)}, réserve visée ${rirTxt(ex)}${noLoad(ex) ? "" : ", charge proposée " + (sg.kg ?? "à trouver")}`; }).join("\n"); } else if (s) extra = `Séance ouverte : ${s.name} (${subOf(s)}).`; openCoach("", extra); break; }
    case "coach-bilan": { const r = weekReview(); openCoach(`Fais le bilan de ma semaine en 6-8 lignes et donne-moi 2-3 ajustements concrets pour la semaine prochaine. Données : salle ${r.gym}/${r.gymPlan}, combat ${r.mat}/${r.matPlan}, cardio ${r.car}/${r.carPlan}, RPE moyen au combat ${r.rpe != null ? f1(r.rpe) : "inconnu"}, exercices en hausse ${r.up}, stables ${r.same}, en baisse ${r.down}. ${weightStats().msg}`); break; }
    case "coach-go": { const q = ($("#coachq")?.value || "").trim(); if (!q) { toast("Écris ta question."); break; } aiSend(promptCoach(q, sheetState.coachExtra || "")); setTimeout(closeSheet, 300); break; }
    case "coach-preset": { const t = $("#coachq"); if (t) { t.value = v; t.focus(); } break; }
    case "close-sheet": closeSheet(); break;
    case "jour-cards": jourCardsSheet(); break;
    case "ex-note": exNoteSheet(k); break;
    case "ex-note-save": case "ex-note-del": { const t = a === "ex-note-del" ? "" : ($("#exnote-t")?.value || "").trim().slice(0, 200); DB.exNotes ||= {}; if (t) DB.exNotes[k] = t; else delete DB.exNotes[k]; persist(); closeSheet(); render(); toast(t ? "Note enregistrée." : "Note effacée."); break; }
    case "jour-card": { const H = new Set(P().jourHide || JH_OFF); H.has(v) ? H.delete(v) : H.add(v); P().jourHide = [...H]; persist(); b.setAttribute("aria-pressed", !H.has(v)); b.querySelector(".tgl")?.classList.toggle("on", !H.has(v)); render(); break; }
    /* poids, nutrition, profil */
    case "w-step": { const inp = $("#wIn"); inp.value = f1(Math.round(((num(inp.value) || 70) + +b.dataset.d) * 10) / 10); inp.style.setProperty("--len", inp.value.length); break; }
    case "w-save": { const w = num($("#wIn").value); if (!w || w < 30 || w > 250) { toast("Poids invalide."); break; } SFX.chime(); const wd = b.dataset.d && b.dataset.d <= today() ? b.dataset.d : today(); P().weights = {...(P().weights || {}), [wd]: Math.round(w * 10) / 10}; if (wd === today() && typeof hkSaveWeight === "function") hkSaveWeight(Math.round(w * 10) / 10); if (!P().startW) { P().startW = w; P().startD = today(); } persist(); render(); toast(`Pesée notée : ${f1(w)} kg.`); break; }
    case "kcal-adj": P().kcalAdj = (num(P().kcalAdj) || 0) + +v; DB.meta.adjWeek = mondayOf(today()); persist(); render(); toast(`Objectif ajusté de ${+v > 0 ? "+" : "−"}${Math.abs(+v)} kcal par jour.`); break;
    case "kcal-reset": P().kcalAdj = 0; persist(); render(); break;
    case "p-step": { const f = b.dataset.f, nv = (num(P()[f]) || (f === "hrmax" ? hrmax() : 0)) + +b.dataset.d; P()[f] = nv; persist(); const inp = document.querySelector(`input[data-x="p-step"][data-f="${f}"]`); if (inp) inp.value = nv; break; }
    case "export": exportData(); break;
    case "export-full": exportFull(); break;
    case "bak-later": DB.meta.bakLater = Date.now() + 7 * 864e5; persist(); render(); toast("Je te le redemande dans une semaine."); break;
    case "import": $("#importIn")?.click(); break;
    case "bk-save": bkSave(); break;
    case "bk-load": BK.list = null; render(); bkLoad(); break;
    case "bk-get": bkGet(v); break;
    case "bk-link": bkLinkCopy(); break;
    case "import-go": if (pendingImport) { const m = pendingImport.meta || {}, full = pendingFull; DB = upgrade(normalize(pendingImport)); DB.meta = {...DB.meta, ...m, onboarded:true, lastBackup:Date.now()}; flush(); pendingImport = null; pendingFull = null; state.onb = null; closeSheet(); state.draft = {}; state.tab = "jour"; state.sub = null; if (typeof vSync === "function") vSync(); render(); if (full) { toast("Restauration des fichiers…", null, null, 60000); restoreFiles(full); } else toast("Sauvegarde restaurée."); } break;
    case "day-pick": state.dayPick = !state.dayPick; render(); break;
    case "day-set": state.dayVia = false; state.jwD = null; state.day = v && v < today() ? v : null; state.dayAt = Date.now(); state.dayPick = !!state.day; state.draft = {}; state.quick = undefined; state.qd = null; state.open = null; state.edit = null; render(); if (state.day) toast(`Tu remplis ${dayLabel()}.`); break;
    case "yg-why": state.ygWhy = !state.ygWhy; render(); break;
    case "bil-ok": case "bil-no": { const B = bilanWeek(), p = bilanProps(B).find(z => z.id === v), Y = YG(); if (!p) break; const rec = (Y.bilans ||= {})[B.mon] ||= {}; (rec.acc ||= {})[v] = a === "bil-ok";
      if (a === "bil-ok") bilanApply(p); ygLog(`Bilan du dimanche : ${a === "bil-ok" ? "accepté" : "refusé"} « ${p.t} ».`); ygState.memo = null; persist(); render(); toast(a === "bil-ok" ? "Appliqué pour la semaine prochaine." : "Noté : rien ne change."); break; }
    case "yg-off": { const Y = YG(), o = (Y.off[today()] ||= {}), dd = ygDecisions().find(z => z.id === v); o[v] = !o[v]; if (v === "recup" && o[v]) Y.recup = null; ygState.memo = null;
      ygLog(`${o[v] ? "Tu as annulé" : "Tu as rétabli"} : ${dd ? dd.t.charAt(0).toLowerCase() + dd.t.slice(1) : v}.`); Y.seen[today()] = ygDecisions().filter(z => z.on).map(z => z.id).join(","); persist(); render(); toast(o[v] ? "Réglage annulé. Ton plan reprend." : "Réglage rétabli."); break; }
    case "yg-lock": { const Y = YG(), was = !!Y.lock[v], nm = ({salle:"la salle", tapis:"le mode du tapis", cardio:"le cardio", sommeil:"le sommeil visé", recup:"la récupération"})[v] || v; if (was) delete Y.lock[v]; else Y.lock[v] = true; if (v === "recup" && !was) Y.recup = null; ygState.memo = null;
      ygLog(was ? `Tu as rendu ${nm} à Yagura.` : `Tu as verrouillé ${nm} : Yagura n'y touche plus.`); persist(); render(); toast(was ? `Yagura règle de nouveau ${nm}.` : `Verrouillé : Yagura ne touchera plus à ${nm}.`); break; }
    case "skip-ex": case "unskip-ex": { const ex = exByIndex(b.dataset.i), c = cur(); if (!ex) break; c.skip = c.skip || {}; c.sets = c.sets || {};
      if (a === "skip-ex") c.skip[ex.k] = true; else delete c.skip[ex.k]; putLog(c);
      const L = exsToday(cs(), c), allDone = L.every(e => exState(e, c).done), nx = currentEx(c); state.open = a === "unskip-ex" ? +b.dataset.i : nx < 0 ? null : nx;
      render(); if (a === "skip-ex") { toast(allDone ? "Exercice sauté. Séance terminée !" : `${ex.n} : sauté.`, "Annuler", () => { delete c.skip[ex.k]; putLog(c); state.open = +b.dataset.i; render(); }); if (allDone) { SFX.finish(); stopRest(); setTimeout(() => { const f = document.querySelector(".finish"); if (f) { f.scrollIntoView({behavior:"smooth", block:"center"}); popFx(f); } }, 80); } else if (state.open != null) setTimeout(() => document.getElementById("ex" + state.open)?.scrollIntoView({behavior:"smooth", block:"start"}), 60); }
      break; }
    case "upd-check": checkUpdate(); break;
    case "hide-install": DB.meta.hideInstall = true; persist(); render(); break;
    case "restart-block": P().blockStart = mondayOf(today()); P().reprise = true; state.draft = {}; persist(); render(); toast("Bloc relancé : semaine 1, reprise à 70 %."); break;
    case "reprise-off": P().reprise = false; state.draft = {}; persist(); render(); toast("Mode reprise arrêté."); break;
    case "new-block": P().blockStart = mondayOf(today()); P().reprise = false; state.draft = {}; persist(); render(); toast("Nouveau bloc : semaine 1."); break;
    /* bilan du matin, douleurs */
    case "sfx-try": { const f = SFX[v]; if (f) f(); break; }
    case "ck": { const c = (DB.checkins[today()] ||= {}); const was = ckDone(c); c[b.dataset.f] = +v; if (b.dataset.f === "sleepH") { delete c.sleepSrc; delete c.sleepReal; } if (ckDone(c)) { state.ckEdit = false; if (!was) { SFX.chime(); if (typeof nRemind === "function") nRemind(); } } persist(); render(); break; }
    case "hk-connect": hkConnect(); break;
    case "hk-sync": toast("Lecture de Santé…"); hkSync(true).then(() => toast("Santé à jour.")); break;
    case "nbackup": nBackup(true).then(ok => toast(ok ? "Sauvegardé dans Fichiers → Sur mon iPhone → Tako." : "Sauvegarde impossible.")); break;
    case "ck-edit": state.ckEdit = true; render(); break;
    case "pain-new": painSheet(null); break;
    case "pain-edit": painSheet((DB.pains || []).find(p => p.id === k)); break;
    case "pain-save": { const z = sheetState.pain; if (!z.zone) { toast("Touche la zone qui fait mal."); break; } if (!z.lv) { toast("Indique l'intensité."); break; }
      let p = z.id ? DB.pains.find(x => x.id === z.id) : null;
      if (!p) { p = {id:uid("pain"), zone:z.zone, side:z.side, start:today(), end:null, lv:{}}; DB.pains.push(p); }
      p.lv[today()] = z.lv; p.end = null; state.draft = {}; persist(); closeSheet(); render(); toast(z.lv >= 6 ? "Noté. Les exercices qui chargent cette zone sont à remplacer aujourd'hui." : "Noté. Tako allège les exercices concernés."); break; }
    case "pain-heal": { const p = DB.pains.find(x => x.id === sheetState.pain?.id); if (p) { p.end = today(); state.draft = {}; persist(); } closeSheet(); render(); toast("Guérie. Reprends progressivement."); break; }
    /* remplacement, express, superséries */
    case "swap": swapSheet(+b.dataset.i); break;
    case "swap-go": { const s = cs(), i = sheetState.swap.i, plan = s.ex[i], e = exFromCat(k); if (!e || !plan) break;
      if (sheetState.swap.perm) { s.ex[i] = {...e, ss:plan.ss}; const c = getLog(wday(), s.id); if (c?.swap) { delete c.swap[plan.k]; putLog(c); } toast(`« ${plan.n} » remplacé par « ${e.n} » dans la séance.`); }
      else { const c = cur(); c.swap = {...(c.swap || {}), [plan.k]:e}; putLog(c); toast(`Aujourd'hui : ${e.n} à la place de ${plan.n}.`); }
      state.draft = {}; persist(); closeSheet(); render(); break; }
    case "swap-undo": { const c = cur(), plan = cs().ex[sheetState.swap.i]; if (c.swap) delete c.swap[plan.k]; putLog(c); state.draft = {}; closeSheet(); render(); toast(`Retour à ${plan.n}.`); break; }
    case "swap-all": { const i = sheetState.swap.i; closeSheet(); pickSheet("swap", i); break; }
    case "express": { const c = cur(); c.express = v === "1"; putLog(c); state.open = null; state.draft = {}; render(); break; }
    case "ss-link": { const s = cs(), i = +b.dataset.i, A = s.ex[i], B = s.ex[i + 1]; if (!A || !B) break;
      if (A.ss && A.ss === B.ss) { const id = uid("ss"); for (let j = i + 1; j < s.ex.length && s.ex[j].ss === A.ss; j++) s.ex[j].ss = id; }
      else { const id = A.ss || B.ss || uid("ss"); const old = B.ss; A.ss = id; for (let j = i + 1; j < s.ex.length && (j === i + 1 || (old && s.ex[j].ss === old)); j++) s.ex[j].ss = id; }
      fixSS(s); persist(); render(); break; }
    /* routines, partage, bilan du mois */
    case "routine": { const s = routineSession(k); if (s) { persist(); startRunner(s.id); } break; }
    case "routine-add": { const s = routineSession(k); persist(); if (s) openSession(s.id); break; }
    case "month": monthSheet(v != null ? Math.min(0, +v) : 0); break;
    case "month-copy": { const t = reportText(monthReport(state.monthOff || 0)); try { navigator.clipboard.writeText(t).then(() => toast("Bilan copié.")).catch(() => toast("Copie impossible.")); } catch {} break; }
    case "month-ai": aiSend(promptCoach("Analyse mon mois : ce qui progresse, ce qui bloque, et les 3 priorités du mois prochain (salle, tapis, récupération).", reportText(monthReport(state.monthOff || 0)))); break;
    case "share": shareSheet(v === "all" ? sessions("salle") : [cs()]); break;
    case "share-go": { const u = sheetState.shareUrl; if (navigator.share) navigator.share({title:"Séance Tako", text:"Ma séance dans Tako :", url:u}).catch(() => {}); else { try { navigator.clipboard.writeText(u); toast("Lien copié."); } catch {} } break; }
    case "share-copy": try { navigator.clipboard.writeText(sheetState.shareUrl).then(() => toast("Lien copié.")).catch(() => toast("Copie impossible.")); } catch {} break;
    case "share-import": { const o = sheetState.incoming; if (!o) break; const made = o.seances.map(s => ({name:String(s.name || "Séance").slice(0, 40), ex:dedupe((s.ex || []).map(cleanEx).filter(Boolean).map((e, i) => ({...e, src:"partage", ss:typeof s.ex[i]?.ss === "string" ? s.ex[i].ss : null})))})).filter(s => s.ex.length).map(s => addSession({id:uid("salle"), type:"salle", name:s.name, dur:60, ex:s.ex}));
      made.forEach(fixSS); sheetState.incoming = null; persist(); closeSheet(); go("seances", "semaine"); toast(`${made.length} séance${made.length > 1 ? "s" : ""} ajoutée${made.length > 1 ? "s" : ""}. Place-les dans ta semaine.`); break; }
    /* compétition, tests, calendrier */
    case "comp-chk": { const p = P(); if (!p.compCheck || p.compCheck.date !== p.comp) p.compCheck = {date:p.comp, items:{}}; p.compCheck.items[v] = !p.compCheck.items[v]; persist(); render(); break; }
    case "comp-nutri": P().goal = "seche"; P().rate = +v; P().kcalAdj = 0; persist(); render(); toast(`Nutrition réglée : sèche à ${f1(+v)} kg par semaine.`); break;
    case "tests": testsSheet(); break;
    case "tests-save": { const t = {date:today(), w:Math.round(curW() * 10) / 10, ...autoTests()}; ["pull","hang","jump"].forEach(k => { const n = num($("#ts-" + k)?.value); t[k] = n != null && n >= 0 ? n : null; }); if (["pull","hang","jump","squat","dead","bench"].every(k => t[k] == null)) { toast("Rien à enregistrer."); break; } DB.tests = (DB.tests || []).filter(z => z.date !== today()); DB.tests.push(t); persist(); closeSheet(); render(); toast("Tests enregistrés."); break; }
    case "cal": state.calM = Math.min(0, (state.calM || 0) + +v); render(); break;
    /* techniques et objectif */
    case "tf": state.tf = v || ""; render(); break;
    case "tech-new": techSheet(null, v === "link" ? state.sub : null); setTimeout(() => $("#tq-n")?.focus(), 50); break;
    case "tech-edit": techSheet(techOf(k)); break;
    case "tech-save": { const z = sheetState.tech, n = String($("#tq-n")?.value || "").trim().slice(0, 60); if (!n) { toast("Donne un nom à la technique."); break; }
      let t = z.id ? techOf(z.id) : null; const fields = {n, pos:typeof NODE2POS !== "undefined" ? NODE2POS[z.from] || z.pos : z.pos, ...(typeof NODE2POS !== "undefined" ? {from:z.from, to:z.to && z.to !== z.from ? z.to : null} : {}), disc:z.disc, status:z.status, review:z.review, video:safeUrl($("#tq-video")?.value), note:String($("#tq-note")?.value || "").slice(0, 1000), updated:today()};
      if (t) Object.assign(t, fields); else { t = {id:uid("tech"), created:today(), ...fields}; DB.techs.push(t); }
      if (z.link && S(z.link)) { const d = getLog(wday(), z.link) || {kind:z.link, date:wday()}; d.techs = [...new Set([...(d.techs || []), t.id])]; putLog(d); }
      if ($("#tq-video")?.value.trim() && !fields.video) toast("Lien ignoré : il doit commencer par https://"); else toast(z.id ? "Technique enregistrée." : "Technique ajoutée.");
      persist(); closeSheet(); render(); break; }
    case "tech-ai": { const t = techOf(sheetState.tech?.id); if (t) aiSend(promptTech(t)); break; }
    case "tech-link": { const d = getLog(wday(), x.id) || {kind:x.id, date:wday()}, set = new Set(d.techs || []); set.has(k) ? set.delete(k) : set.add(k); d.techs = [...set]; const t = techOf(k); if (t && set.has(k)) t.updated = wday(); putLog(d); render(); break; }
    case "goal-new": goalSheet(); break;
    case "goal-save": { const text = String($("#gq-t")?.value || "").trim().slice(0, 80); if (!text) { toast("Écris ton objectif."); break; } let g = goalNow(); if (g) Object.assign(g, {text, target:sheetState.goal.target}); else DB.goals.push({id:uid("goal"), month:monthOf(), text, target:sheetState.goal.target, hits:{}}); persist(); closeSheet(); render(); break; }
    case "goal-hit": { const g = goalNow(); if (!g) break; g.hits = g.hits || {}; g.hits[today()] = (g.hits[today()] || 0) + 1; persist(); render(); goalHits(g) === g.target ? SFX.finish() : SFX.done(); toast(goalHits(g) === g.target ? "Objectif du mois atteint. Bravo." : "Noté."); break; }
    /* configuration initiale */
    case "onb-restart": openSheet(`<h2>Refaire la configuration ?</h2><p class="small">Tes séances et ta semaine seront remplacées par un nouveau programme. Ton historique, tes charges et tes pesées sont gardés.</p><button class="btn block" style="margin-top:12px" data-act="onb-go">Recommencer</button>`); break;
    case "onb-go": closeSheet(); startOnb(); break;
    case "onb-prev": state.onb.step = Math.max(0, state.onb.step - 1); render(); toTop(); break;
    case "onb-next": { const o = state.onb, d = o.d;
      if (o.step === 1 && (!num(d.age) || !num(d.height) || !num(d.w))) { toast("Âge, taille et poids : il faut les trois pour tes calories."); break; }
      if (o.step === 3 && !Object.values(d.week).some(z => z.length)) { toast("Place au moins une séance dans ta semaine."); break; }
      o.step++; render(); toTop(); break; }
    case "ob-set": { const f = b.dataset.f; state.onb.d[f] = f === "rate" ? +v : v; render(); break; }
    case "ob-disc": { const d = state.onb.d, i = d.disc.indexOf(v); if (i >= 0) { d.disc.splice(i, 1); Object.values(d.week).forEach(arr => { const j = arr.indexOf(v); if (j >= 0) arr.splice(j, 1); }); } else d.disc.push(v); render(); break; }
    case "ob-day": { const arr = state.onb.d.week[b.dataset.d], i = arr.indexOf(v); if (i >= 0) arr.splice(i, 1); else arr.push(v); render(); break; }
    case "onb-finish": finishOnb(v === "ai"); break;
    case "onb-skip": { const d = state.onb.d;
      if (!num(d.age)) d.age = 25; if (!num(d.height)) d.height = 175; if (!num(d.w)) d.w = 70;
      finishOnb(false, true); break; }
  }
}
function onInput(e){
  const t = e.target;
  if (t.dataset?.jjp != null) { (P().compGame ||= {})[t.dataset.jjp] = t.value; persist(); return; }
  if (t.dataset?.jjf != null) { const s = jjState(); if (s) { s.f[+t.dataset.jjf] = {...(s.f[+t.dataset.jjf] || {}), how:t.value}; persist(); } return; }
  if (t.dataset?.meas) { (state.measD ||= {})[t.dataset.meas] = t.value; return; }
  if (t.dataset?.q) { const r = state.qd?.rows?.[+t.dataset.i]; if (r) r[t.dataset.q] = num(t.value); t.classList.toggle("need", num(t.value) == null); return; }
  if (t.closest && t.closest(".stepper")) t.style.setProperty("--len", lenOf(t.value)); else if (t.closest?.(".di-f")) t.style.setProperty("--len", diLen(t.value));
  if (t.id === "pick-q" && state.pick) { state.pick.q = t.value; drawPick(); }
  if (t.dataset.ob && state.onb) state.onb.d[t.dataset.ob] = t.value;
}
/* 2.140 : un champ perd la main quand on touche un bouton. Redessiner à cet instant remplaçait le bouton avant la fin du toucher :
   il ne se passait rien, il fallait toucher deux fois. On redessine après le toucher, et jamais pendant qu'on écrit dans un autre champ. */
let tapOn = false;
document.addEventListener("pointerdown", () => { tapOn = true; }, {capture:true, passive:true});
["pointerup", "pointercancel"].forEach(t => document.addEventListener(t, () => { tapOn = false; }, {capture:true, passive:true}));
function renderSoon(){ clearTimeout(renderSoon.t); renderSoon.t = setTimeout(() => { if (tapOn) return renderSoon(); if (document.activeElement?.matches?.("#view input,#view textarea")) return; render(); }, 80); }
function onChange(e){
  const t = e.target, x = state.sub ? S(state.sub) : null;
  if (t.id === "progSel") { state.progEx = t.value; render(); return; }
  if (t.id === "bgIn") { const f = t.files?.[0]; t.value = ""; if (f) bgPickImage(f).then(img => { const p = bgPrefs(); if (!bgSave({...p, id:"image", img, motion:p.motion || "lent", fx:p.fx || "aucun"})) { toast("Image trop lourde pour le stockage du téléphone."); return; } bgMount(); render(); toast("Ton image est en fond."); }).catch(() => toast("Impossible de lire cette image.")); return; }
  if (t.id === "importIn") { const f = t.files?.[0]; t.value = ""; if (f) importData(f); return; }
  if (t.dataset.vnote) { const k = t.dataset.vnote; vkSet(k, {note:t.value.slice(0, 2000)}); return; }
  if (t.dataset.glang) { try { localStorage.setItem(GLANG, t.value); } catch {} return; }
  if (t.dataset.gfile) { const f = t.files?.[0]; t.value = ""; if (f) gNewFile(f); return; }
  if (t.dataset.cfile) { const f = t.files?.[0]; t.value = ""; if (f) f.text().then(tx => { const err = courseOpen(tx); if (err) openSheet(`<h2>Fichier non reconnu</h2><p>${esc(err)}</p><p class="small">Il faut un fichier de fiches Tako (partagé depuis un cours) ou un résultat d'analyse (resultats/&lt;id&gt;.json).</p>`); }); return; }
  if (t.dataset.vfile) { const f = t.files?.[0], id = t.dataset.vfile; t.value = ""; if (f) vSave(id, f); return; }
  if (t.dataset.q) { const r = state.qd?.rows?.[+t.dataset.i]; if (r) r[t.dataset.q] = num(t.value); return; }
  if (t.dataset.meas) { (state.measD ||= {})[t.dataset.meas] = t.value; return; }
  if (t.dataset.draft) { const ex = exByIndex(t.dataset.i), d = state.draft[state.sel + ":" + ex.k]; if (d) { d[t.dataset.draft] = num(t.value); renderSoon(); } return; }
  if (t.dataset.mf && x) { const d = getLog(wday(), x.id) || {kind:x.id, date:wday()}; d[t.dataset.mf] = t.dataset.mf === "notes" ? t.value : num(t.value); putLog(d); return; }
  if (t.dataset.x === "m-step" && x) { const d = getLog(wday(), x.id) || {kind:x.id, date:wday()}; d[t.dataset.f] = num(t.value); putLog(d); return; }
  if (t.dataset.x === "p-step") { P()[t.dataset.f] = num(t.value); persist(); return; }
  if (t.dataset.sf && x) { if (t.dataset.sf === "name") x.nameSet = 1; x[t.dataset.sf] = t.dataset.sf === "dur" ? clamp(Math.round(num(t.value) || 60), 10, 300) : (t.value.trim().slice(0, 40) || x.name); persist(); return; }
  if (t.dataset.pf) {
    const f = t.dataset.pf, raw = t.value.trim();
    P()[f] = ["name","blockStart","comp","coachNotes","likes","dislikes","beltDate"].includes(f) ? (raw || (f === "blockStart" ? mondayOf(today()) : f === "comp" || f === "beltDate" ? null : "")) : num(raw);
    if (f === "startW" && num(raw)) { if (!P().startD) P().startD = today(); if (!Object.keys(P().weights || {}).length) P().weights = {[today()]: num(raw)}; }
    persist(); if (state.tab === "nutrition" || f === "comp" || f === "compClass") renderSoon(); else toast("Enregistré."); return;
  }
}

/* ============================== DÉMARRAGE ============================== */
/* Contempler le fond : l'app s'efface, un toucher la fait revenir. */
function peek(on){
  document.body.classList.toggle("peeking", on); $("#peekout")?.remove();
  if (on) { document.body.insertAdjacentHTML("beforeend", `<button id="peekout" aria-label="Revenir à l'app"><span>Touche pour revenir</span></button>`); $("#peekout").addEventListener("click", e => { e.stopPropagation(); peek(false); }, {once:true}); }
}
function shell(){
  document.body.insertAdjacentHTML("afterbegin", `<div id="aura" aria-hidden="true"><i></i><i></i><span class="veil"></span><svg class="wm" viewBox="190 190 644 644"><defs><mask id="wmask" maskUnits="userSpaceOnUse" x="150" y="150" width="724" height="724"><circle class="wstroke" cx="516" cy="532" r="300" fill="none" stroke="#fff" stroke-width="170" transform="rotate(-24 516 532)"/></mask></defs><path d="${(MARK.match(/ d="([^"]+)"/) || [])[1] || ""}" mask="url(#wmask)"/></svg></div><div id="cvbg" aria-hidden="true"></div><div id="scroller"><main id="view" class="screen"></main></div><i class="tb-fade" aria-hidden="true"></i>
  <nav class="tabbar" aria-label="Navigation"><i class="tb-pill" aria-hidden="true"></i>${TABS.map(([k, l, ic]) => `<button data-act="tab" data-tab="${k}">${I[ic]}<span>${l}</span></button>`).join("")}<a class="tb-prof" data-act="go" data-tab="profil" role="button" tabindex="0" aria-label="Profil">${I.user}<span>Profil</span></a></nav>
  <div class="timer" id="timer" hidden role="timer"><div class="tr" data-act="rest-back"><svg viewBox="0 0 50 50"><circle cx="25" cy="25" r="21" fill="none" stroke="var(--s3)" stroke-width="4"/><circle class="arc" cx="25" cy="25" r="21" fill="none" stroke="var(--tc,var(--c))" stroke-width="4" stroke-linecap="round"/></svg></div><span class="tn num" data-act="rest-back">0:00</span><span class="tl"></span><button class="tundo" data-act="rest-undo">Annuler</button><button class="ibtn" data-act="rest-add" aria-label="Ajouter 30 secondes"><b style="font:700 14px var(--d)">+30</b></button><button class="ibtn" data-act="rest-stop" aria-label="Arrêter le repos">${I.close}</button></div>`);
  document.addEventListener("click", onClick);
  document.addEventListener("change", onChange);
  document.addEventListener("input", onInput);
  document.addEventListener("touchstart", audio, {once:true, passive:true});
  document.addEventListener("touchstart", swipeStart, {passive:true});
  document.addEventListener("touchmove", swipeMove, {passive:true});
  document.addEventListener("touchend", swipeEnd, {passive:true});
  document.addEventListener("touchcancel", swipeEnd, {passive:true});
  document.addEventListener("touchstart", prsStart, {passive:true});
  document.addEventListener("touchmove", prsMove, {passive:true});
  document.addEventListener("touchend", prsEnd, {passive:true});
  document.addEventListener("touchcancel", prsOff, {passive:true});
  document.addEventListener("touchstart", e => { shStart(e); edgeStart(e); }, {passive:true});
  document.addEventListener("touchmove", e => { shMove(e); edgeMove(e); }, {passive:true});
  document.addEventListener("touchend", () => { shEnd(); edgeEnd(); }, {passive:true});
  document.addEventListener("touchcancel", () => { shEnd(); edgeEnd(); }, {passive:true});
  addEventListener("pagehide", flush);
  document.addEventListener("visibilitychange", () => { if (document.hidden) { flush(); state.hiddenAt = Date.now(); } else { if (state.day && Date.now() - (state.hiddenAt || 0) > 20 * 6e4) { state.day = null; state.dayPick = false; render(); } tickTimer(); wakeSync(); if (state.tab === "jour" && !$("#scrim")) render(); } });
}
/* Lancement : l'ensō se peint d'un seul geste, puis l'app apparaît. Une fois par ouverture. */
function intro(){
  if (calm() || sessionStorage.getItem("kz-intro")) return; try { sessionStorage.setItem("kz-intro", "1"); } catch {}
  const el = document.createElement("div"); el.id = "intro"; el.setAttribute("aria-hidden", "true");
  el.innerHTML = `${LOGO}<b>TAKØ</b>`;
  document.body.appendChild(el);
  setTimeout(() => el.classList.add("out"), 1250); setTimeout(() => el.remove(), 1750);
}
const UPD = {reg:null, w:null, at:0};
/* 2.123.2 : une mise à jour prête s'applique au prochain changement d'écran, si rien n'est en cours (séance, minuteur, vidéo
   d'une fiche, feuille ouverte, saisie) ; l'app se recharge directement sur l'écran demandé. */
function updSafe(){ const a = document.activeElement;
  return !(typeof wakeWanted === "function" && wakeWanted()) && !document.body.classList.contains("studying") && !$("#scrim") && !(a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)); }
function updGo(tab, sub){ if (!UPD.w || !updSafe()) return false;
  try { flush(); sessionStorage.setItem("kz-after", JSON.stringify({tab, sub, at:Date.now()})); } catch {}
  UPD.w.postMessage("skip"); setTimeout(() => location.reload(), 2500); return true; }
function updAfter(){ let o = null; try { o = JSON.parse(sessionStorage.getItem("kz-after") || "null"); sessionStorage.removeItem("kz-after"); } catch {}
  return o && Date.now() - o.at < 60000 ? o : null; }
function checkUpdate(){ if (UPD.w) { UPD.w.postMessage("skip"); return; } if (!UPD.reg) { toast("Mises à jour indisponibles ici."); return; } toast("Recherche d'une mise à jour…"); UPD.at = Date.now();
  UPD.reg.update().then(() => setTimeout(() => { if (!UPD.w && !UPD.reg.installing) toast(`Tu as la dernière version (${VERSION}).`); }, 2500)).catch(() => toast("Pas de réseau : réessaie plus tard.")); }
function registerSW(){
  if (!("serviceWorker" in navigator)) return;
  navigator.serviceWorker.register("sw.js").then(reg => {
    /* iOS garde l'app ouverte en arrière-plan des jours entiers : on cherche aussi une mise à jour à chaque retour dans l'app,
       et l'avis reste affiché tant qu'on ne l'a pas touché. */
    /* 2.122.2 : la mise à jour se fait sans rien demander. Juste après l'ouverture, ou quand on quitte l'app, elle s'applique
       aussitôt ; en pleine utilisation, un seul avis, et elle s'applique la prochaine fois qu'on quitte l'app.
       Après une mise en ligne, le serveur de GitHub peut encore donner quelques minutes l'ancien sw.js : une version qui n'est pas
       plus récente que celle-ci est ignorée (avant, l'app proposait de « recharger » vers l'ancienne, puis la nouvelle…). */
    const verOf = w => new Promise(ok => { try { const ch = new MessageChannel(); ch.port1.onmessage = e => ok(String(e.data || "")); w.postMessage("ver", [ch.port2]); setTimeout(() => ok(""), 3000); } catch { ok(""); } });
    const newer = (a, b) => { const x = a.split(".").map(Number), y = b.split(".").map(Number); for (let i = 0; i < 3; i++) if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) > (y[i] || 0); return false; };
    const prompt = async w => { if (!w || UPD.w === w) return; const v = await verOf(w);
      if (v && !newer(v, VERSION)) return;
      UPD.w = w;
      /* 2.123.2 : plus aucun avis. En pleine utilisation, elle s'installe au prochain changement d'écran (updGo), à l'écran demandé */
      if (document.hidden || performance.now() < 15000) { w.postMessage("skip"); return; }
      if (state.tab === "profil") render(); };
    UPD.reg = reg;
    if (reg.waiting && navigator.serviceWorker.controller) prompt(reg.waiting);
    reg.addEventListener("updatefound", () => { const w = reg.installing; w?.addEventListener("statechange", () => { if (w.state === "installed" && navigator.serviceWorker.controller) prompt(w); }); });
    setInterval(() => reg.update().catch(() => {}), 60 * 60 * 1000);
    document.addEventListener("visibilitychange", () => { if (document.hidden) { if (UPD.w) UPD.w.postMessage("skip"); return; } if (Date.now() - (UPD.at || 0) > 120000) { UPD.at = Date.now(); reg.update().catch(() => {}); } });
  }).catch(() => {});
  /* Premier lancement : le service worker prend la main sur une page déjà à jour, inutile de la recharger (plus de clignotement).
     Ensuite, chaque changement (nouvelle version acceptée) recharge une fois. */
  let reloaded = false, ctrl = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.addEventListener("controllerchange", () => { if (!ctrl) { ctrl = true; return; } if (!reloaded) { reloaded = true; location.reload(); } });
}
shell();
bgMount();
intro();
const incoming = readShare(); if (incoming) history.replaceState(null, "", location.pathname);
if (DB.meta.migratedFrom === 1 && !DB.meta.migratedSaved) { DB.meta.migratedSaved = true; flush(); }
if (typeof sessRename === "function" && sessRename()) persist();
if (!DB.meta.onboarded) startOnb();
else {
  const started = daySess(new Date().getDay()).find(s => s.type === "salle" && sessStarted(s) && !sessDone(s));
  /* Ouvrir sur la séance du jour : réglage « À l'ouverture » (ou lien …/#seance) ; la mobilité seulement s'il n'y a rien d'autre */
  const L_ = daySess(new Date().getDay()).filter(s => !sessDone(s)), next = started || (P().launch === "seance" || /^#seance$/.test(location.hash) ? L_.find(s => s.type !== "mobilite") || L_[0] : null);
  if (/^#seance$/.test(location.hash)) history.replaceState(null, "", location.pathname);
  /* 2.140 : iOS a fermé l'app entre deux séries : on revient sur la série en cours, avec le repos qui reste */
  const direct = typeof diBoot === "function" && !incoming && diBoot();
  if (next && !direct) { if (next.type === "salle") state.sel = next.id; state.tab = "seances"; state.sub = next.id; if (next.type === "salle") keepAwake(); }
  /* 2.123.2 : rechargé par une mise à jour en changeant d'écran : on arrive sur l'écran demandé */
  { const af = updAfter(); if (af?.tab) { state.tab = af.tab; state.sub = af.sub || null; } }
  /* 2.87 : un lien partagé « #plan=cours:étape » ouvre le plan sur cette étape. */
  const planLink = typeof crfHash === "function" ? crfHash() : null;
  let openedLink = false;
  if (planLink) { history.replaceState(null, "", location.pathname); openedLink = crfOpen(planLink.id, {step: planLink.step}); if (!openedLink) toast("Ce lien pointe vers un cours que tu n'as pas."); }
  if (!openedLink) render();
  if (direct && !openedLink) diBooted();
  setTimeout(() => enterFx(false, true), $("#intro") ? 1150 : 0);
  if (incoming) importShareSheet(incoming);
}
registerSW();
/* 2.122.3 : un bloqueur de pub peut empêcher un fichier de l'app de se charger (EasyPrivacy bloquait « analyse.js ») :
   on le dit clairement au lieu de laisser des pages planter avec « Recharger l'app ». */
setTimeout(() => { const ko = (window.TAKO_KO || []).map(u => String(u).split("/").pop().split("?")[0]); if (!ko.length) return;
  openSheet(`<h2>Une partie de Tako est bloquée</h2><p class="small">Ton navigateur n'a pas chargé ${ko.map(f => `<b>${esc(f)}</b>`).join(", ")}. C'est presque toujours un bloqueur de pub (uBlock, AdGuard, Brave, la protection d'Edge…).</p>
    <p class="small">Ajoute <b>${esc(location.hostname)}</b> aux sites autorisés du bloqueur, puis recharge la page. Tako n'a ni pub ni pisteur : tes données restent sur ton appareil.</p>`); }, 1500);
