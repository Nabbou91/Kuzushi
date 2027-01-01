/* Tako · interface/sons.js
   Les sons, tous fabriqués ici, et les vibrations. */
"use strict";
let AC = null;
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
  if (NATIVE) { timer.nOff = false; nRest(sec, timer); return; }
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
  chime:() => play(() => { furin(YO[12] * 2, 0, .08); furin(YO[14] * 2, .14, .065); }),
  /* les trois dernières secondes d'un effort, puis le claquoir à dix secondes de la fin d'un round */
  tick:() => play(() => wood(700, 0, .2)),
  warn:() => play(() => { clack(0, .5); clack(.14, .4); })
};/* Kuzushi · ce que la vraie app iPhone ajoute (coque Capacitor). Rien ne s'active dans le navigateur ou l'app web :
   chaque fonction vérifie NATIVE et l'outil natif avant d'agir, et échoue en silence.
   - Vibrations à chaque série, fin de repos, séance finie (depuis la 2.140, l'app web aussi)
   - Barre d'état claire ou sombre selon la scène
   - Sauvegarde automatique chaque jour dans Fichiers → Sur mon iPhone → Tako (10 dernières)
   - Export par la feuille de partage d'iOS
   - Rappel du bilan du matin (notifications locales, sautées les jours où le bilan est fait)
   - Santé / Apple Watch : sommeil de la nuit pour le bilan, pesée importée et enregistrée, VFC et pouls au repos pour Récupération */

/* ---------- Le petit coup sous le doigt ---------- */
const HAP = {set:["impact", "MEDIUM"], done:["impact", "HEAVY"], bell:["notification", "WARNING"], finish:["notification", "SUCCESS"], soft:["impact", "LIGHT"], chime:["selection"], tap:["selection"], tick:["selection"], warn:["impact", "HEAVY"], coche:["impact", "HEAVY"]};
/* 2.140 : dans l'app web aussi. Android sait vibrer ; l'iPhone (iOS 18 et plus récent) n'offre qu'un détour : basculer un
   interrupteur caché donne le petit coup du système. Sans effet ailleurs, et jamais bloquant.
   Les durées sont en millisecondes, une sur deux est une pause. */
const HAPW = {set:[16], done:[16, 90, 16], bell:[40, 90, 40], finish:[20, 90, 20, 90, 45], soft:[10], chime:[8], tap:[8], tick:[8], warn:[30, 60, 30], coche:[35]};
const hapCan = () => NATIVE || matchMedia("(pointer:coarse)").matches && (!!navigator.vibrate || "switch" in HTMLInputElement.prototype);
function hapIos(){
  try { const l = document.createElement("label"), i = document.createElement("input"); l.style.display = "none"; l.setAttribute("aria-hidden", "true"); i.type = "checkbox"; i.setAttribute("switch", "");
    ["click", "input", "change"].forEach(t => l.addEventListener(t, e => e.stopPropagation())); l.append(i); document.head.append(l); l.click(); l.remove(); } catch {}
}
function vibre(k){
  if (P().vib === false) return;
  if (NATIVE) { const H = CP("Haptics"), h = HAP[k]; if (!H || !h) return; try { (h[0] === "impact" ? H.impact({style:h[1]}) : h[0] === "notification" ? H.notification({type:h[1]}) : H.selectionChanged()).catch(() => {}); } catch {} return; }
  const w = HAPW[k]; if (!w || !hapCan() || navigator.userActivation && !navigator.userActivation.hasBeenActive) return;
  if (navigator.vibrate) { try { navigator.vibrate(w); } catch {} return; }
  let t = 0; w.forEach((ms, i) => { if (i % 2 === 0) { if (t) setTimeout(hapIos, t); else hapIos(); } t += ms; });
}
brancher({hap:vibre});
Object.keys(SFX).forEach(k => { const f = SFX[k]; SFX[k] = (...a) => { hap(k); return f(...a); }; });
