/* Tako · calculs/etapes.js
   Les étapes d'une séance guidée : cardio, étirements, rounds, drill. */
"use strict";
/* ---------- Cardio sur mesure ---------- */
const CINT = {
  facile:{n:"Facile", k:"var(--green)", z:[.6, .7], t:"Tu peux parler en phrases."},
  modere:{n:"Modéré", k:"var(--cardio)", z:[.7, .8], t:"Tu peux dire quelques mots, pas plus."},
  fort:{n:"Fort", k:"var(--red)", z:[.85, .95], t:"Deux ou trois mots, pas une phrase."},
  max:{n:"À fond", k:"var(--red)", z:null, t:"Tout ce que tu as, du début à la fin."},
};
/* Les blocs proposés quand on en ajoute un : on part de là, puis on règle. */
const CBLK = {
  echauf:{l:"Échauffement", n:1, m:"t", v:600, r:0, i:"facile"},
  continu:{l:"Continu", n:1, m:"t", v:1200, r:0, i:"modere"},
  inter:{l:"Effort", n:6, m:"t", v:180, r:60, i:"fort"},
  dist:{l:"Effort", n:8, m:"d", v:400, r:90, i:"fort"},
  calme:{l:"Retour au calme", n:1, m:"t", v:300, r:0, i:"facile"},
};
const cbId = () => uid("b");
const cbVal = b => b.m === "d" ? distTxt(b.v) : b.v % 60 ? mmss(b.v) : b.v / 60 + " min";
const cbTxt = b => `${b.n > 1 ? b.n + " × " : ""}${cbVal(b)}${b.n > 1 && b.r ? " · récup " + (b.r % 60 ? b.r + " s" : b.r / 60 + " min") : ""}`;
function cbInfo(b){
  const I_ = CINT[b.i] || CINT.modere, hm = hrmax();
  return (b.c ? b.c + " " : "") + I_.t + (I_.z ? ` Vers ${Math.round(hm * I_.z[0])}-${Math.round(hm * I_.z[1])} bpm.` : "");
}
/* Les blocs d'une méthode toute faite, pour partir de quelque chose quand on passe en « Sur mesure ». */
function cbFrom(x){
  const B = (k, o) => ({...CBLK[k], ...o, id:cbId()});
  if (x.proto === "4x4") return [B("echauf", {}), B("inter", {n:4, v:240, r:180}), B("calme", {})];
  if (x.proto === "rounds") return [B("echauf", {v:300}), B("inter", {l:"Round", n:num(x.rounds) || 6, v:num(x.work) || 300, r:num(x.rest) || 60}), B("calme", {v:180})];
  if (x.proto === "frac") return [B("echauf", {}), B("inter", {n:num(x.reps) || 10, v:num(x.work) || 30, r:num(x.rest) || 30, i:"max"}), B("calme", {})];
  const main = Math.max(10, (num(x.dur) || 40) - 10) * 60;
  return [B("echauf", {v:300}), B("continu", {v:main, i:x.proto === "z2" ? "facile" : "modere", l:x.proto === "z2" ? "Zone 2" : "Continu"}), B("calme", {})];
}
function persoPhases(x){
  const out = [];
  (x.blocks || []).forEach(b => { const k = (CINT[b.i] || CINT.modere).k, n = Math.max(1, b.n | 0);
    for (let j = 1; j <= n; j++) {
      out.push(b.m === "d" ? {l:n > 1 ? `${b.l} ${j} sur ${n} · ${distTxt(b.v)}` : `${b.l} · ${distTxt(b.v)}`, s:0, dist:b.v, i:cbInfo(b), k}
        : {l:n > 1 ? `${b.l} ${j} sur ${n}` : b.l, s:Math.max(5, b.v | 0), i:cbInfo(b), k});
      if (j < n && b.r > 0) out.push({l:"Récupération", s:b.r, i:"Facile. Continue de bouger, respire par le ventre.", k:"var(--green)"});
    } });
  return out;
}
const persoKm = x => (x.blocks || []).reduce((a, b) => a + (b.m === "d" ? b.n * b.v : 0), 0) / 1000;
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

/* ---------- Le déroulé ---------- */
const dgPhases = x => (x?.T || []).flatMap((t, j) => [{pre:1, s:j ? 15 : 12, j, w:"pose", k:"var(--tapis)"}, {l:t.n, s:x.m * 60, j, w:"moi", k:"var(--tapis)"},
  ...(x.duo ? [{pre:1, s:8, j, w:"change", k:"var(--plui)"}, {l:t.n, s:x.m * 60, j, w:"lui", k:"var(--plui)"}] : [])]);
