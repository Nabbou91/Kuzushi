/* banc.js : l'ancien moteur contre le nouveau, sur des athlètes simulés dont on connaît la vraie force.
     node outils/force/banc.js [athlètes par mouvement] [graine] [scénario]
   Chaque athlète a sa force, ses progrès, sa forme du jour, son coût d'une rep et d'une série, et une réserve ressentie qui se trompe (biais et
   hasard). Il fait ce que Tako lui dit, une fois par semaine. On compte les séries justes : dans la fourchette, à une rep près de la réserve
   voulue (la vraie, pas la ressentie). Un 4e mot (« parfait ») ajoute un moteur qui connaîtrait la vraie force : le plafond. Scénarios : normal, pause, novice, plateau, jour (une seule mauvaise journée), vague (il note mal). */
const T = require('../monde')(), g = s => T.run(s), N = +process.argv[2] || 120, seed0 = +process.argv[3] || 1, SC = process.argv[4] || 'normal';
const rng = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const [foMouv, foMesure, foFiltre, foPlan, foSuite, foPas, foCout, exFromCat, FO] = ['foMouv', 'foMesure', 'foFiltre', 'foPlan', 'foSuite', 'foPas', 'foCout', 'exFromCat', 'FO'].map(g);
const clamp = (x, a, b) => Math.max(a, Math.min(b, x)), rnd = (x, st) => Math.max(0, Math.round(x / st) * st);
const EX = {"squat-high-bar":130, "developpe-couche-halteres":36, "tractions-lestees":28, "leg-curl-assis":75, "elevations-laterales":16, "curl-marteau":22, "souleve-de-terre-roumain":130, "presse-a-cuisses":240, "hang-power-clean":80, "fente-bulgare":36, "rowing-poulie-assis":85, "developpe-couche":95, "landmine-press":50, "shrugs":55};

/* ---------- L'ancien moteur (4.7.2) : la dernière séance seulement ---------- */
function avant(ex, H){
  const h = H[H.length - 1]; if (!h) return null; const S = h.sets, last = S[S.length - 1].kg, rs = S.map(x => x.r), R = S.map(x => x.rir).filter(x => x != null), mn = R.length ? Math.min(...R) : null, full = S.length >= ex.s, lo = ex.rir[0], ok = mn == null || mn >= lo, dur = rs.some(r => r < ex.r[0]) || mn != null && mn < lo - 1;
  if (dur) return {kg:rnd(last * .93, ex.step), r:ex.r[1]}; if (ex.t === "explo") return {kg:full && ok && mn != null ? last + ex.step : last, r:ex.r[1]};
  if (full && rs.every(r => r >= ex.r[1]) && ok) return {kg:last + ex.step, r:ex.r[0]}; return {kg:last, r:Math.min(ex.r[1], Math.max(ex.r[0], (rs[0] || ex.r[0]) + 1))};
}
function avantSuite(ex, s){ if (s.rir == null) return s.kg; if (s.r < ex.r[0] || s.rir < ex.rir[0] - 1) return rnd(s.kg * .93, ex.step); return s.rir > ex.rir[1] + 1 && ex.t !== "explo" ? s.kg + ex.step : s.kg; }

/* ---------- Un athlète ---------- */
function athlete(R, k, sc){
  const n = () => Math.sqrt(-2 * Math.log(1 - R())) * Math.cos(6.283185 * R()), ex = exFromCat(k), M = foMouv(ex), b = M.b("2026-01-01"), l = M.l * Math.exp(.18 * n()), max = EX[k] * Math.exp(.22 * n());
  return {n, R, ex, M, b, l, f:Math.max(0, 1.1 + .55 * n()), S:Math.log(max + b), g:(sc === "novice" ? .55 + .3 * R() : sc === "plateau" ? 0 : .12 + .12 * n()) * M.l, D:(.6 + .7 * R()) * M.l, biais:.6 * n(), sd:.45 + .35 * R(), flou:sc === "vague", vise:R() < .5};
}
/* Une série : ce qu'il peut, ce qu'il fait, ce qu'il ressent */
function serie(A, w, r, j, c, jour, q){
  const vrai = (A.S + jour - Math.log(Math.max(.5, w + A.b))) / A.l + 1 - A.f * c, peut = Math.max(0, Math.floor(vrai + .15)); let fait = Math.min(r, peut); const sent = f => clamp(Math.round(vrai - f + A.biais + A.n() * (A.sd + .3 * Math.max(0, vrai - f))), 0, 4);
  if (A.vise && fait < peut) { while (fait < Math.min(peut, A.ex.r[1]) && vrai - fait + A.biais > q + .9) fait++; }
  const rir = fait >= peut ? 0 : sent(fait); return {kg:w, r:fait, rir:A.flou && A.R() < .5 ? null : rir, done:true, vrai:vrai - fait};
}
function essai(k, R0, neuf, sc){
  const A = athlete(R0, k, sc), {ex, M} = A, H = [], out = {n:0, juste:0, rate:0, facile:0, dur:0, ecart:0, faux:0, bouge:0, err:[]}, J = ex.s, [lo, hi] = ex.r, [ra, rb] = ex.rir, st0 = ex.step;
  /* sa charge de départ : à peu près juste, choisie par lui */
  const ideal = S => Math.exp(S - A.l * ((lo + hi) / 2 + (ra + rb) / 2 - 1 + A.f)) - A.b; let w0 = Math.max(st0, rnd(ideal(A.S) * (.86 + .22 * A.R()), st0)), day = 0, lastDir = 0;
  for (let s = 0; s < 20; s++) {
    const gap = sc === "pause" && s === 10 ? 35 : 7; if (s) { day += gap; A.S += A.g * Math.min(gap, 14) / 7 - (gap > 14 ? (gap - 14) * .0018 : 0); }
    const jour = sc === "jour" && s === 12 ? -4 * A.M.l : A.D * A.n(); let kg, r, F, g2, plan;
    if (neuf) {
      const HF = H.map((h, i) => ({j:h.j, b:A.b, arret:0, doux:0, S:h.sets.map(z => ({w:z.kg, q:z.rir, m:foMesure(ex, M, z)})).filter(x => x.m)})), U = [...new Set(H.flatMap(h => h.sets.map(z => z.kg)))], lw = H.length ? H[H.length - 1].sets[0].kg : null; g2 = foPas(ex, U, lw ?? w0);
      F = neuf === 2 ? {H:[{p:1, l:A.l, f:A.f, L:A.S, v:0, a:1e-8, b:0, c:1e-12}], n:9} : foFiltre(M, HF, day, 0); if (F) { plan = foPlan(F, M, {w:lw ?? w0, g:g2, J, lo, hi, a:ra, b:rb, B:A.b}); kg = plan.kg; r = plan.R[0]; } else { kg = w0; r = Math.round((lo + hi) / 2); }
    } else { const p = avant(ex, H); kg = p ? p.kg : w0; r = p ? p.r : ex.r[0]; }
    const sets = []; let c = 0; for (let j = 0; j < J; j++) {
      const q = J < 2 ? (ra + rb) / 2 : rb - (rb - ra) * j / (J - 1), z = serie(A, kg, r, j, c, jour, q); sets.push(z); c += foCout(Math.max(0, z.vrai)); 
      if (s >= 3) { out.n++; const v = z.vrai, ok = z.r >= lo && v >= ra - 1 && v <= rb + 1.2; if (ok) out.juste++; if (z.r < lo) out.rate++; if (v > rb + 1.2) out.facile++; if (v < ra - 1) out.dur++; out.ecart += Math.abs(v - q); }
      if (j < J - 1) { if (neuf) { const S = sets.map(z => ({w:z.kg, q:z.rir, m:foMesure(ex, M, z)})).filter(x => x.m), F1 = F || foFiltre(M, [{j:day, b:A.b, S}], day, 0); if (S.length) { const n = foSuite(F1, M, F ? S : S.slice(0, 1), {J, lo, hi, a:ra, b:rb, B:A.b, g:g2 || foPas(ex, [], null).st && {st:ex.step, o:kg}}); kg = n.kg; r = n.r; } } else { kg = avantSuite(ex, z); r = Math.max(lo, Math.min(hi, z.r)); } }
    }
    if (H.length && s >= 3) { const d = Math.sign(sets[0].kg - H[H.length - 1].sets[0].kg); if (d) { out.bouge++; if (lastDir && d !== lastDir) out.faux++; lastDir = d; } const id = ideal(A.S); out.err.push(Math.abs(sets[0].kg + A.b - id - A.b) / (id + A.b)); }
    H.push({j:day, sets});
  }
  return out;
}
function tout(neuf, sc, n = N, seed = seed0, ks = Object.keys(EX)){
  const t = {n:0, juste:0, rate:0, facile:0, dur:0, ecart:0, faux:0, bouge:0, err:[]}, par = {}; ks.forEach((k, i) => { const u = {n:0, juste:0}; for (let a = 0; a < n; a++) { const o = essai(k, rng(seed * 1e5 + i * 1000 + a), neuf, sc); for (const x of ["n", "juste", "rate", "facile", "dur", "ecart", "faux", "bouge"]) t[x] += o[x]; t.err.push(...o.err); u.n += o.n; u.juste += o.juste; } par[k] = u.juste / u.n; });
  const pc = x => (100 * x / t.n).toFixed(1).padStart(5) + " %"; t.err.sort((a, b) => a - b);
  return {txt:`justes ${pc(t.juste)} | trop faciles ${pc(t.facile)} | trop dures ${pc(t.dur)} | sous la fourchette ${pc(t.rate)} | écart à la réserve ${(t.ecart / t.n).toFixed(2)} rep | charge à ${(100 * t.err[t.err.length >> 1]).toFixed(1)} % de l'idéale | allers-retours ${(100 * t.faux / Math.max(1, t.bouge)).toFixed(0)} % des ${(t.bouge / (n * ks.length)).toFixed(1)} changements`, par, t};
}
module.exports = {tout, essai, rng, EX, T};
if (require.main === module) { const t0 = Date.now(); (SC === "tous" ? ["normal", "novice", "plateau", "pause", "jour", "vague"] : [SC]).forEach(sc => { const a = tout(0, sc), b = tout(1, sc); console.log(`${sc}\n  avant : ${a.txt}\n  après : ${b.txt}`); if (process.argv[5]) console.log(`  parfait : ${tout(2, sc).txt}`); if (SC !== "tous") Object.keys(EX).forEach(k => console.log('   ', k.padEnd(28), (100 * a.par[k]).toFixed(0).padStart(3), '→', (100 * b.par[k]).toFixed(0).padStart(3))); }); console.log(((Date.now() - t0) / 1000).toFixed(1), 's'); }
