/* annee.js : des mois d'entraînement dans la vraie app, sans écran. Un athlète simulé fait ce que Tako lui dit, séance après séance, série après
   série (suggest, live, foTick) ; on regarde ce que Tako décide, et si c'était juste.
     node outils/force/annee.js [scénario] [semaines] [graine] [détail]
   Scénarios : normal (il progresse un peu partout), bloque (quatre mouvements n'avancent plus tant que rien ne change), fatigue (tout recule à partir de la
   semaine 4, une décharge remet d'aplomb), pause (cinq semaines sans salle au milieu), debutant, presse (il ne laisse pas les repos finir). */
const M = require('./monde'), rng = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const clamp = (x, a, b) => Math.max(a, Math.min(b, x)), J0 = '2026-01-05';
function annee(sc = 'normal', SEM = 26, graine = 1, dit = () => {}){
  const T = M({scripts:M.TOUT, jour:J0}), g = s => T.run(s), R = rng(graine * 7919), n = () => Math.sqrt(-2 * Math.log(1 - R())) * Math.cos(6.283185 * R());
  g(`DB = upgrade(normalize({v:2, prof:{name:"Essai", sex:"h", age:24, startW:72, weights:{"${J0}":72}, blockStart:"${J0}", level:"${sc === 'debutant' ? 'debutant' : 'inter'}", equip:"complete"}, sessions:{}, order:[], week:{}, logs:{}, meta:{onboarded:true, created:"${J0}", tapisWarm:true, dayOrder:true}}));
     genSalle(3, "complete", P().level, []).forEach((s, i) => { const id = "s" + i; addSession({id, type:"salle", name:s.name, dur:60, ex:s.ex}); DB.week[[1, 3, 5][i]] = [id]; });`);
  const add = g('addDays'), foMouv = g('foMouv'), foCout = g('foCout'), FO_R = g('FO_R'), EX = {}, bloques = new Set(), o = {n:0, juste:0, facile:0, dur:0, sous:0, dech:[], chg:[], retours:[], dec:{}, mal:[], textes:{}, L:{}}; let fat = 0;
  const de = ex => EX[ex.k] ||= (() => { const m = foMouv(ex), b = m.b(J0), nl = m.nl, max = nl ? (ex.r[1] / m.u) * (.8 + .5 * R()) + 2 : (FO_R[ex.k] || 40) * Math.exp(.2 * n()) * (sc === 'debutant' ? .62 : 1), bl = sc === 'bloque' && Object.keys(EX).length % 5 === 1 && ex.t === 'hyp' && !nl; if (bl) bloques.add(ex.k);
    return {m, b, l:nl ? 1 : m.l * Math.exp(.15 * n()), S:nl ? max : Math.log(max + b), f:Math.max(.1, .9 + .4 * n()), D:.5 + .6 * R(), biais:.5 * n(), sd:.45 + .3 * R(), g:sc === 'debutant' ? .5 + .3 * R() : bl ? 0 : Math.max(.03, .18 + .1 * n()), bl, r0:[...ex.r].join(), s0:ex.s}; })();
  for (let w = 0; w < SEM; w++) {
    const pause = sc === 'pause' && w >= 9 && w < 14; if (sc === 'fatigue') fat = g(`decharge("${add(J0, 7 * w)}")`) ? 0 : fat + (w >= 3 ? .55 : 0);
    [1, 3, 5].forEach((dw, i) => { const d = add(J0, 7 * w + dw - 1); T.quand(d); if (pause) return; g(`P().weights["${d}"] = ${(72 + w * .08).toFixed(1)}`);
      const tk = g('foTick()'); if (tk) { const a = tk.t === 'dech' ? 'décharge : ' + g('P().dechY.t') : `${tk.n} : ${tk.c} (${tk.w})`; (tk.t === 'dech' ? o.dech : o.chg).push([w + 1, a, tk]); dit(`      semaine ${w + 1} ► ${a}`); }
      const x = g(`S("s${i}")`), c = {kind:x.id, date:d, sets:{}, forme:'normal'}; T.c.C = c; T.c.X = x; if (g('decharge()') && i === 0) { o.L.dech = (o.L.dech || []).concat(w + 1); dit(`      semaine ${w + 1} ► semaine de décharge`); }
      const com = .45 * n(); let t = new Date(d + 'T18:00:00').getTime(), l1 = [];
      for (const ex of g('exsToday(X, C)')) { const A = de(ex), {m} = A, jour = (com + A.D * n() - fat) * A.l; T.c.E = ex; const sug = g('G = suggest(E, C)'), J = g('setsToday(E, C)'); c.sets[ex.k] = [];
        o.dec[sug.dec] = (o.dec[sug.dec] || 0) + 1; if (/NaN|undefined|null|Infinity|au moins 0|\b0 rep| 0 en réserve/.test(sug.why)) o.mal.push(`${d} ${ex.n} : ${sug.why}`); (o.textes[sug.dec] ||= new Set()).add(sug.why.replace(/[\d,]+/g, 'N'));
        if (sug.kg != null && (!Number.isFinite(sug.kg) || sug.kg < 0)) o.mal.push(`${d} ${ex.n} : charge ${sug.kg}`); if (sug.dec === 'monte' && !(sug.d > 0) || sug.dec === 'baisse' && !(sug.d < 0)) o.mal.push(`${d} ${ex.n} : ${sug.dec} de ${sug.d}`);
        { const n = /Monte d'abord à (\d+)/.exec(sug.why); if (n && +n[1] < sug.R[0]) o.mal.push(`${d} ${ex.n} : vise ${sug.R[0]}, mais « ${sug.why} »`); if (n && +n[1] > ex.r[1] * 2) o.mal.push(`${d} ${ex.n} : ${sug.why}`); }
        let k = 0, kg = sug.kg ?? (m.nl ? null : Math.round(Math.exp(A.S - A.l * (ex.r[1] / m.u + 1)) - A.b)), r = sug.R?.[0] ?? sug.reps; const [lo, hi] = ex.r, [ra, rb] = m.carry ? [1, 1.6] : ex.rir;
        for (let j = 0; j < J; j++) { if (j) { const lv = g('live(E, C, G)'); if (/NaN|undefined|null|Infinity/.test(lv.t)) o.mal.push(`${d} ${ex.n} : ${lv.t}`); if (lv.kg != null) kg = lv.kg; if (lv.r != null) r = lv.r; }
          const vrai = m.nl ? A.S + jour - A.f * k : (A.S + jour - Math.log(Math.max(.5, kg + A.b))) / A.l + 1 - A.f * k, peut = Math.max(0, Math.floor(vrai + .15)); let fait = Math.min(Math.round(r / m.u), peut); const q = J < 2 ? (ra + rb) / 2 : rb - (rb - ra) * j / (J - 1), rir = fait >= peut ? 0 : clamp(Math.round(vrai - fait + A.biais + n() * (A.sd + .3 * Math.max(0, vrai - fait))), 0, 4);
          const rq = m.carry ? (vrai - fait >= 2 ? 3 : vrai - fait >= 1 ? 2 : vrai - fait >= .5 ? 1 : 0) : rir; t += ((sc === 'presse' ? ex.rest * .5 : ex.rest * (.9 + .3 * R())) + 40) * 1000; c.sets[ex.k].push({kg, r:fait * m.u, rir:rq, done:true, t}); k += foCout(Math.max(0, vrai - fait)) * (sc === 'presse' ? 1.35 : 1);
          if (w > 3 && !['decharge', 'pause', 'reprise'].includes(sug.dec) && !m.carry) { const v = vrai - fait; o.n++; if (fait * m.u >= lo && v >= ra - 1 && v <= rb + 1.2) o.juste++; if (v > rb + 1.2) o.facile++; if (v < ra - 1) o.dur++; if (fait * m.u < lo) o.sous++; } }
        const chg = [...ex.r].join() !== A.r0 || ex.s !== A.s0; A.S += (A.bl && !chg ? 0 : A.bl ? .3 : A.g) * A.l; l1.push(`${ex.n.slice(0, 13)} ${kg == null ? '' : c.sets[ex.k][0].kg + '×'}${c.sets[ex.k].map(z => z.r).join(',')}${sug.d > 0 ? '↑' : sug.d < 0 ? '↓' : ''}`); }
      g('foMarque(C); putLog(C)'); dit(`${String(w + 1).padStart(3)} ${['lun', 'mer', 'ven'][i]}  ${l1.slice(0, 5).join(' | ')}`); }); }
  o.bloques = [...bloques]; o.T = T; o.EX = EX; return o;
}
module.exports = {annee, rng};
if (require.main === module) { const [sc = 'normal', sem = 26, gr = 1, det] = process.argv.slice(2), t0 = Date.now(), o = annee(sc, +sem, +gr, det ? console.log : () => {}), pc = x => (100 * x / o.n).toFixed(1) + ' %';
  console.log(`${sc}, ${sem} semaines : justes ${pc(o.juste)}, trop faciles ${pc(o.facile)}, trop dures ${pc(o.dur)}, sous la fourchette ${pc(o.sous)} ; décisions ${JSON.stringify(o.dec)}`);
  console.log('décharges : semaines', (o.L.dech || []).join(', '), '|', o.dech.map(x => `s${x[0]} ${x[1]}`).join(' ; ')); if (o.bloques.length) console.log('vraiment bloqués :', o.bloques.join(', ')); console.log('changements :', o.chg.map(x => `s${x[0]} ${x[1]}`).join(' ; ') || 'aucun'); console.log(o.mal.length ? 'PROBLÈMES : ' + o.mal.slice(0, 6).join(' ; ') : 'aucun texte ni chiffre impossible', `(${((Date.now() - t0) / 1000).toFixed(1)} s)`); }
