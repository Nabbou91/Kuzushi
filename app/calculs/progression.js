/* Tako · calculs/progression.js
   Où en est chaque mouvement de salle sur douze semaines, pourquoi, et quoi faire. */
"use strict";
/* ============================== UN MOUVEMENT ==============================
   Ce qu'on suit : ton max estimé (ce que tu soulèverais une fois), d'après toutes tes séries (force.js). La courbe ne saute plus d'une
   séance à l'autre ; les petits points sont la meilleure série de chaque séance, et les records viennent d'eux.
   4.8 : ça monte, ça tient, ça bloque ou ça baisse d'après la pente et les six dernières semaines, pas d'après le seul dernier record. Mesuré
   sur des athlètes simulés : « cinq séances sans record » accusait un progrès réel une fois sur quatre, et ne voyait jamais une vraie baisse. */
function suIndex(){
  const M = {}; allLogs().forEach(l => { if (l.sets) Object.keys(l.sets).forEach(k => (M[k] ||= []).push(l)); });
  Object.values(M).forEach(L => L.sort((a, b) => a.date < b.date ? -1 : 1)); return M;
}
function suHist(ex, L){
  const out = []; L.forEach(d => { let b = null; const D = doneSets(d, ex); D.forEach(x => { const e = scoreOf(ex, x, d.date); if (e && (!b || e > b.e)) b = {e, x}; }); if (!b) return;
    const p = out[out.length - 1], h = {date:d.date, kind:d.kind, e:b.e, y:b.e, x:b.x, sets:D}; if (p && p.date === d.date) { if (h.e > p.e) out[out.length - 1] = h; } else out.push(h); });
  return out;
}
/* Trop de réserve depuis quatre séances : la charge ne suit pas */
function suLeger(ex, H){ const R = H.slice(-4).flatMap(h => h.sets).map(x => x.rir).filter(v => v != null); return R.length > 3 && R.reduce((a, b) => a + b, 0) / R.length >= ex.rir[1] + .8; }
function suOf(ex, H){
  const n = H.length, o = {ex, H, n, st:"new"}; if (!n) return o;
  o.last = H[n - 1]; o.best = H.reduce((a, b) => b.e > a.e ? b : a);
  if (dayDiff(today(), o.last.date) > 28) return {...o, st:"rest"};
  const nl = noLoad(ex) || ex.t === "carry", q = foTend(ex); if (q && !nl) { const Y = Object.fromEntries(q.T.map(t => [t.d, t.y])); H.forEach(h => { if (Y[h.date] != null) h.y = Y[h.date]; }); }
  const W = o.W = H.filter(h => dayDiff(today(), h.date) <= 84), m = W.length; if (m < 3) return o;
  /* une décharge ou un jour de fatigue ne compte pas comme une séance « sans record » */
  const D = W.filter(h => !foMou(getLog(h.date, h.kind) || h)), V = D.length > 2 ? D : W; let top = V[0].e, at = 0; V.forEach((h, i) => { if (h.e > top * 1.005) { top = h.e; at = i; } });
  const cur = nl ? Math.max(...W.slice(-3).map(h => h.y)) : o.last.y, haut = Math.max(...W.map(h => h.y)), base = m > 4 ? (W[0].y + W[1].y) / 2 : W[0].y, v = q ? q.v : 0, p = q ? q.p : .5, d6 = q ? q.d6 : 0;
  o.since = V.length - 1 - at; o.cur = cur; o.d = cur - base; o.wk = Math.max(1, Math.round(dayDiff(o.last.date, W[0].date) / 7)); o.pc = Math.round((1 - cur / haut) * 100); o.q = q;
  o.st = (p > .7 && d6 > .3 || at && o.since <= 2 && p > .55 && d6 > .1) && o.since <= 5 && o.d > 0 ? "up" : (p < .4 || d6 < -1.2) && o.pc >= 2 ? inReprise() ? "back" : "down" : o.since >= 5 && (v < .06 || d6 < .3) || o.since >= 7 && (d6 < 1 || suLeger(ex, H)) ? "stuck" : "flat";
  return o;
}
/* Tous les mouvements du programme, puis ceux qu'on a faits et qui n'y sont plus */
function suAll(){
  const M = suIndex(), E = allExercises(), have = new Set(E.map(e => e.k)), L = E.map(ex => suOf(ex, suHist(ex, M[ex.k] || [])));
  const old = Object.keys(M).filter(k => !have.has(k)).map(k => exFromCat(k)).filter(Boolean).map(ex => ({...suOf(ex, suHist(ex, M[ex.k])), old:1})).filter(t => t.n);
  return {L, old};
}
const suVal = (ex, e) => noLoad(ex) ? [String(e), repsLabel(ex)] : ex.t === "carry" ? [fk(e), "kg"] : [(ex.load === "lest" ? "+" : "") + fk(Math.round(e * 2) / 2), "kg"];
const suDelta = (ex, d) => { const v = noLoad(ex) ? Math.round(d) : Math.round(d * 2) / 2; return v ? `${v > 0 ? "+" : "−"}${fk(Math.abs(v))} ${noLoad(ex) ? repsLabel(ex) : "kg"}` : ""; };
const suAgo = d => { const n = dayDiff(today(), d); return n < 14 ? `${n} jours` : n < 60 ? `${Math.round(n / 7)} semaines` : `${Math.round(n / 30.4)} mois`; };
function suSay(t){
  const s = t.since; return t.st === "up" ? suDelta(t.ex, t.d) ? `${suDelta(t.ex, t.d)} en ${t.wk} semaine${suPl(t.wk)}` : "record récent" : t.st === "flat" ? s ? `record il y a ${s} séance${suPl(s)}` : "stable" : t.st === "stuck" ? `${s} séances sans record`
    : t.st === "down" ? `${t.pc} % sous ton meilleur` : t.st === "back" ? `à ${100 - t.pc} % de ton niveau d'avant` : t.st === "rest" ? `pas fait depuis ${suAgo(t.last.date)}` : t.n ? `${t.n} séance${suPl(t.n)} notée${suPl(t.n)}` : "pas encore fait";
}

/* Pourquoi ça bloque : une seule raison, la première que les chiffres montrent, et quoi en faire. k : « plateau » quand rien d'autre ne l'explique,
   et c'est alors Tako qui change quelque chose (force.js, foTick) */
function suWhy(t){
  const ex = t.ex, D = t.H.slice(-4).flatMap(h => h.sets), R = D.map(x => x.rir).filter(v => v != null), a = R.length ? R.reduce((x, y) => x + y, 0) / R.length : null, u = repsLabel(ex);
  const N = ygNorms(), ws = weightStats(), ls = loadStats(), gap = t.W && t.W.length > 2 ? dayDiff(t.last.date, t.W[0].date) / (t.W.length - 1) : 7;
  const S4 = foHist(ex, foMouv(ex), foJ7(today())).slice(-4).flatMap(h => h.S.slice(1).map(s => s.g)), g = S4.length > 4 ? S4.reduce((x, y) => x + y, 0) / S4.length : 1; /* 1,25 : des repos d'un tiers trop courts */
  if (D.length && D.filter(x => (num(x.r) || 0) < ex.r[0]).length >= D.length / 3) return {k:"dur", t:`Tes séries tombent sous ${ex.r[0]} ${u} : la charge est montée trop vite. Laisse Tako la redescendre un peu, elle remontera.`};
  if (g >= 1.25) return {k:"repos", t:`Tes repos durent ${mmss(Math.round(ex.rest / (g * g) / 5) * 5)} au lieu de ${mmss(ex.rest)} : les dernières séries n'ont pas de quoi progresser. Laisse le repos aller au bout.`};
  if (a != null && suLeger(ex, t.H)) return {k:"effort", t:`Tu gardes ${fk(Math.round(a * 2) / 2)} reps en réserve en moyenne, alors que la cible est ${ex.rir[0] === ex.rir[1] ? ex.rir[0] : `${ex.rir[0]} ou ${ex.rir[1]}`}. Tu as de la marge : pousse chaque série plus près de la cible.`};
  if (gap > 10) return {k:"rare", t:`Tu le fais tous les ${Math.round(gap)} jours environ. Une fois par semaine suffit pour repartir.`};
  if (P().goal === "seche" || (ws.d != null && ws.d < -.25)) return {k:"seche", t:"Tu perds du poids en ce moment : garder la même force, c'est déjà progresser."};
  if (ls.ratio > 1.3) return {k:"charge", t:"Ta semaine est plus chargée que d'habitude, et la fatigue cache le progrès. Attends la semaine prochaine avant de changer quoi que ce soit."};
  if (!N.calib && N.sleep < 6.8) return {k:"sommeil", t:`Tu dors ${hh(Math.round(N.sleep * 2) / 2)} en moyenne. C'est souvent là que la force se perd.`};
  if (t.st === "down") return {k:"baisse", t:"Tes chiffres ne montrent pas de raison claire. Repars de la charge proposée ci-dessous et remonte de séance en séance."};
  return {k:"plateau", t:"Même charge et même effort depuis des semaines : ton corps s'est habitué."};
}
/* La prochaine fois que ce mouvement est prévu, et la charge que Tako proposera ce jour-là */
function suNext(ex){
  for (let i = 0; i < 14; i++) { const d = addDays(today(), i);
    for (const s of sessOn(d)) { const e = s.type === "salle" && s.ex.find(z => z.k === ex.k); if (!e || !i && doneSets(getLog(d, s.id) || {}, e).length) continue;
      const c = {kind:s.id, date:d, sets:{}, forme:"normal"}, g = suggestAt(e, c), n = setsToday(e, c), day = !i ? "Aujourd'hui" : i === 1 ? "Demain" : DAYN[pd(d).getDay()];
      const w = noLoad(e) || g.kg == null ? "" : e.load === "lest" ? g.kg ? ` avec ${fk(g.kg)} kg de lest` : ", sans lest" : ` à ${fk(g.kg)} kg${e.load === "hal" ? " par haltère" : ""}`;
      return {t:`${day} : ${n} série${suPl(n)} de ${g.reps ?? rangeTxt(e)}${repsLabel(e) === "reps" ? "" : " " + repsLabel(e)}${w}`, why:g.why, s}; } }
  return null;
}
const suSets = (ex, L) => { const G = []; L.forEach(x => { const kg = noLoad(ex) ? null : num(x.kg), g = G[G.length - 1]; if (g && g.kg === kg) g.r.push(x.r); else G.push({kg, r:[x.r]}); });
  return G.map(g => (g.kg != null ? `${ex.load === "lest" ? "+" : ""}${fk(g.kg)} kg × ` : "") + g.r.join(", ")).join(" puis ") + (repsLabel(ex) === "reps" ? "" : " " + repsLabel(ex)); };
const suBest = (ex, x) => `${noLoad(ex) ? "" : `${ex.load === "lest" ? "+" : ""}${fk(num(x.kg))} kg × `}${x.r}${repsLabel(ex) === "reps" ? "" : " " + repsLabel(ex)}${x.rir != null ? ` (${x.rir} en réserve)` : ""}`;

/* ============================== LA PAGE PROGRÈS ============================== */
/* Une phrase pour la ligne « Progrès » de Séances */
function suResume(){ const L = suAll().L, n = k => L.filter(t => k.includes(t.st)).length, u = n(["up"]), b = n(["stuck", "down"]); return u || b ? [u ? `${u} mouvement${suPl(u)} monte${u > 1 ? "nt" : ""}` : "", b ? `${b} bloque${b > 1 ? "nt" : ""}` : ""].filter(Boolean).join(", ") : "Tes mouvements, tes semaines, ton calendrier"; }
/* Les heures de chaque semaine, par type ; « d'habitude » : la moyenne des 4 dernières */
function suWeeks(){
  const M = {}, Z = () => ({combat:0, salle:0, cardio:0, n:0}); let first = null, w7 = 0, w28 = 0;
  allLogs().forEach(l => { const v = logMin(l); if (!v) return; const o = M[mondayOf(l.date)] ||= Z(); o[SL(l).type] += v; o.n++; if (!first || l.date < first) first = l.date; const a = dayDiff(today(), l.date); if (a >= 0 && a < 7) w7 += v; if (a >= 0 && a < 28) w28 += v; });
  if (!first) return null; const mon = mondayOf(today()), n = clamp(Math.round(dayDiff(mon, mondayOf(first)) / 7) + 1, 1, 26);
  return {W:Array.from({length:n}, (_, i) => { const d = addDays(mon, -7 * (n - 1 - i)); return {d, ...(M[d] || Z())}; }), w7, usual:dayDiff(today(), first) >= 21 ? w28 / 4 : null};
}

/* ============================== FORME ==============================
   Le poids d'abord (c'est ce qu'on vient faire le matin) : la moyenne sur 7 jours, où elle va, et quand elle y sera. */
/* La pente des 28 derniers jours (kg par jour), à partir de 8 pesées étalées sur 2 semaines */
function suPente(){
  const b0 = addDays(today(), -28), L = weights().filter(([d]) => d >= b0).map(([d, v]) => [dayDiff(today(), d), v]); if (L.length < 8 || L[0][0] - L[L.length - 1][0] < 14) return null;
  const n = L.length, mx = L.reduce((a, z) => a - z[0], 0) / n, my = L.reduce((a, z) => a + z[1], 0) / n; let a = 0, b = 0; L.forEach(([x, y]) => { a += (-x - mx) * (y - my); b += (-x - mx) ** 2; }); return b ? a / b : null;
}
/* Quand le poids visé sera atteint à ce rythme ; de loin, seulement le mois */
function suQuand(w){
  const g = num(P().goalW), k = suPente(); if (!g || w == null || k == null) return null; const r = g - w; if (Math.abs(r) < .3) return {ok:1};
  if (Math.abs(k) < .006 || Math.sign(k) !== Math.sign(r)) return {no:1}; const j = Math.round(r / k); if (j > 330) return {j, t:j > 430 ? "dans plus d'un an" : "dans un an environ"};
  const d = addDays(today(), j), D = pd(d).getDate(), m = fmtDate(d, {month:"long"}); return {j, t:j > 70 ? `vers ${m}` : `vers ${D <= 10 ? "début" : D <= 20 ? "la mi-" : "fin"}${D > 10 && D <= 20 ? "" : " "}${m}`};
}
