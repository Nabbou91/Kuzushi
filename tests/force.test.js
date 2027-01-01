/* force.test.js (4.8) : le moteur de force (force.js), sans navigateur. Des séances écrites à la main dont on connaît la bonne décision, puis des
   athlètes simulés (outils/force) : l'ancien moteur contre le nouveau, et des mois d'entraînement dans la vraie app. */
const M = require('../outils/force/monde'), {tout} = require('../outils/force/banc'), {annee} = require('../outils/force/annee'), errs = [];
if ((process.env.CS || 'light') !== 'light') { console.log('rien à voir en sombre'); process.exit(0); }
const T = M({jour:'2026-03-02', scripts:['composants', 'seance'].map(f => `app/interface/${f}.js`).concat('app/pages/jour/jour.js', 'app/pages/seances/salle.js')}), g = s => T.run(s); T.c.toast = () => {}; g('render = () => {}');
const ok = (n, c, d = '') => { if (!c) errs.push(n + (d !== '' ? ' : ' + (typeof d === 'string' ? d : JSON.stringify(d)) : '')); };
/* neuf(exercice, séances) : [[charge, [reps…], [réserves…]]…], une par semaine, la dernière il y a sept jours. Rend la proposition d'aujourd'hui */
const J0 = '2026-03-02', add = g('addDays');
const pose = (k, L, {level = 'inter', w = 72, pas = 7, trou = 7, over = {}, plus = {}} = {}) => {
  T.quand(J0); T.c.A = {k, L, level, w, pas, trou, over, plus, J0};
  g(`DB = upgrade(normalize({v:2, prof:{level:A.level, weights:{[addDays(A.J0, -100)]:A.w}, blockStart:mondayOf(addDays(A.J0, -21)), equip:"complete"}, sessions:{}, order:[], week:{}, logs:{}, meta:{onboarded:true, tapisWarm:true, dayOrder:true}}));
     addSession({id:"s", type:"salle", name:"Séance", dur:60, ex:[exFromCat(A.k, A.over)]}); DB.week[1] = ["s"];
     A.L.forEach((z, i) => { const d = addDays(A.J0, -A.trou - A.pas * (A.L.length - 1 - i)); DB.logs[logId(d, "s")] = {kind:"s", date:d, mod:0, ...(z[3] || {}), sets:{[A.k]:z[1].map((r, j) => ({kg:z[0] == null ? null : Array.isArray(z[0]) ? z[0][j] : z[0], r, rir:z[2][j] ?? null, done:true}))}}; });
     E = S("s").ex[0]; C = {kind:"s", date:A.J0, sets:{}, forme:"normal", ...A.plus}; G = suggest(E, C)`); return JSON.parse(g(`JSON.stringify({kg:G.kg, dec:G.dec, d:G.d, R:G.R, Q:G.Q, q:G.q, why:G.why, reps:G.reps, r1:G.plan?.r1, max:foMax(foEtat(E, A.J0), A.J0), s:setsToday(E, C)})`));
};
const fois = (n, z) => Array.from({length:n}, () => z);

/* ---------- Monter, tenir, baisser ---------- */
let r = pose('developpe-couche', [[80, [6, 6, 6, 6], [3, 3, 2, 2]], [80, [7, 7, 7, 6], [3, 3, 2, 2]], [80, [8, 8, 7, 7], [3, 3, 3, 2]], [80, [8, 8, 8, 8], [3, 3, 3, 3]]]);
ok('en haut de la fourchette avec de la réserve : la charge monte', r.dec === 'monte' && r.kg === 82.5, r); ok('la raison dit la réserve', /^\+2,5 kg : il te restait 3 reps en réserve la dernière fois/.test(r.why), r.why);
r = pose('developpe-couche', fois(5, [80, [6, 6, 6, 5], [2, 2, 2, 2]])); ok('au milieu de la fourchette : même charge', r.dec === 'tient' && r.kg === 80, r); ok('et ce qu\'il faut pour monter', /^Même charge : à 8 reps avec 3 en réserve, tu passes à 82,5 kg/.test(r.why), r.why);
r = pose('developpe-couche', [...fois(5, [80, [7, 7, 6, 6], [3, 3, 2, 2]]), [80, [5, 4, 3, 3], [0, 0, 0, 0]]]); ok('une seule mauvaise séance ne fait pas baisser', r.kg === 80 && r.dec === 'tient', r); ok('et Tako le dit', /jour sans/.test(r.why), r.why);
r = pose('developpe-couche', [...fois(5, [80, [7, 7, 6, 6], [3, 3, 2, 2]]), ...fois(3, [80, [4, 4, 3, 3], [0, 0, 0, 0]])]); ok('trois, si', r.dec === 'baisse' && r.kg < 80 && r.kg >= 70, r); ok('la raison d\'une baisse', /^−[\d,]+ kg : à 80 kg, tu ne tiens plus 5 reps|passent sous 5 reps/.test(r.why), r.why);
r = pose('developpe-couche', fois(3, [80, [8, 8, 8, 8], [4, 4, 4, 4]])); ok('beaucoup trop facile : plus d\'un palier', r.d >= 5, r);
/* le palier suivant est trop loin (haltères, +2 kg sur 10) : on monte les reps d'abord */
r = pose('elevations-laterales', fois(5, [8, [15, 15, 14], [2, 2, 1]]), {over:{step:2}}); ok('palier trop loin : même charge, reps au-dessus de la fourchette', r.kg === 8 && r.R[0] >= 15 && /tu passerais sous 12 reps\. Monte d'abord à \d+/.test(r.why), r);
/* les paliers appris : une machine qui fait 36, 41, 46 */
r = pose('leg-curl-assis', [[36, [12, 12, 12, 12], [3, 3, 3, 3]], [41, [12, 12, 12, 12], [2, 2, 2, 2]], [41, [13, 13, 13, 13], [3, 3, 3, 3]], [41, [14, 14, 14, 14], [4, 3, 3, 3]]]); ok('les vraies charges de la machine', r.kg === 46, r);
/* une barre : 2,5 kg existent toujours, même si l'exercice est réglé par 5 */
r = pose('squat-high-bar', fois(4, [120, [8, 8, 8, 8], [3, 3, 3, 2]])); ok('à la barre, 2,5 kg', r.dec === 'monte' && (r.kg * 10) % 25 === 0, r);
/* tractions lestées : c'est tout le corps qu'on soulève */
r = pose('tractions-lestees', fois(4, [10, [8, 8, 8, 8], [3, 3, 2, 2]])); ok('tractions lestées : on monte d\'un ou deux paliers, pas de moitié', r.d === 2.5 || r.d === 5, r); ok('le max compte le corps', r.max > 25 && r.max < 45, r.max);
r = pose('tractions-lestees', [...fois(3, [2.5, [6, 6, 6, 5], [1, 1, 1, 0]]), ...fois(3, [2.5, [4, 3, 3, 3], [0, 0, 0, 0]])]); ok('on peut revenir au poids du corps', r.kg === 0 && r.dec === 'baisse', r);
/* explosif : le nombre de reps ne bouge jamais, seule la réserve décide */
r = pose('hang-power-clean', fois(4, [70, [3, 3, 3, 3], [4, 4, 4, 4]])); ok('explosif facile : +2,5 kg, toujours 3 reps', r.kg === 72.5 && r.R.every(x => x === 3), r); r = pose('hang-power-clean', fois(4, [70, [3, 3, 3, 3], [3, 3, 2, 2]])); ok('explosif juste : même charge', r.kg === 70 && r.R.every(x => x === 3), r);
/* porté */
r = pose('farmer-walk', fois(3, [30, [40, 40, 40], [3, 3, 3]])); ok('porté avec de la marge : palier suivant', r.d === 4 && /marge à chaque aller/.test(r.why), r);
/* sans charge */
r = pose('tractions', fois(4, [null, [8, 7, 7, 6], [2, 1, 1, 1]])); ok('tractions au poids du corps : un objectif de reps juste', r.kg === null && r.R[0] >= 7 && r.R[0] <= 10 && r.R.every((x, i) => !i || x <= r.R[i - 1]), r);
r = pose('tractions', fois(5, [null, [13, 12, 12, 11], [2, 2, 2, 1]])); ok('au-dessus de la fourchette : la version lestée', /Tu dépasses 10 reps : passe à tractions lestées/.test(r.why), r.why);
r = pose('gainage', fois(3, [null, [45, 45, 40], [2, 2, 1]])); ok('gainage : des secondes par cinq', r.R.every(x => x % 5 === 0 && x >= 40 && x <= 70), r);

/* ---------- Le temps, la fatigue, la douleur ---------- */
r = pose('squat-high-bar', fois(6, [120, [7, 7, 7, 6], [3, 3, 2, 2]]), {trou:35}); ok('cinq semaines d\'arrêt : on repart plus bas, sans tout perdre', r.dec === 'pause' && r.kg >= 105 && r.kg < 120, r); ok('une série de moins au retour', r.s === 3, r.s); ok('loin de l\'échec', r.q[0] === 3 && r.q[1] === 4, r.q); ok('la phrase du retour', /^5 semaines sans ce mouvement : [\d,]+ kg au lieu de 120 kg/.test(r.why), r.why);
r = pose('squat-high-bar', fois(6, [120, [7, 7, 7, 6], [3, 3, 2, 2]]), {trou:14}); ok('deux semaines : rien de perdu', r.kg >= 120, r);
r = pose('squat-high-bar', fois(4, [120, [8, 8, 8, 8], [4, 4, 4, 4]]), {plus:{forme:'fatigue'}}); ok('jour de fatigue : jamais plus lourd, une série de moins, une rep de plus en réserve', r.kg === 120 && r.s === 3 && r.q[0] === 3 && r.q[1] === 4, r);
r = pose('squat-high-bar', [...fois(4, [120, [7, 7, 7, 6], [3, 3, 2, 2]]), [107.5, [7, 7], [4, 4], {mod:1}]]); ok('après une décharge, la charge d\'avant', r.kg === 120 || r.kg === 122.5, r);
g(`DB.pains = [{id:"p", zone:"genou", side:"g", start:A.J0, end:null, lv:{[A.J0]:4}}]`); r = JSON.parse(g(`JSON.stringify((G = suggest(E, C)))`)); ok('douleur : −10 %, sur une charge qui existe', r.dec !== 'monte' && (r.kg === 120 || r.kg === 122.5 || (r.kg * 10) % 25 === 0), r);
/* une décharge n'est ni un recul, ni une séance sans record */
pose('squat-high-bar', [[100, [7, 7, 7, 7], [2, 2, 2, 2]], [102.5, [7, 7, 7, 7], [2, 2, 2, 2]], [105, [7, 7, 7, 7], [2, 2, 2, 2]], [107.5, [7, 7, 7, 7], [2, 2, 2, 2]], [97.5, [7, 7], [1, 1], {mod:1}], [97.5, [7, 7], [1, 1], {mod:1}]]); r = JSON.parse(g('(() => { const t = suOf(E, suHist(E, suIndex()[E.k])); return JSON.stringify({st:t.st, since:t.since, rec:t.q.rec}); })()')); ok('une décharge ne compte pas', r.since === 0 && !r.rec && r.st !== 'down' && r.st !== 'stuck', r);
/* une faute de frappe n'emporte rien */
r = pose('developpe-couche', [...fois(5, [80, [7, 7, 6, 6], [3, 3, 2, 2]]), [800, [7, 7, 6, 6], [3, 3, 2, 2]], [80, [7, 7, 6, 6], [3, 3, 2, 2]]]); ok('800 au lieu de 80 : oublié', r.kg >= 77.5 && r.kg <= 85, r);
/* sans réserve notée, ou noté après coup */
r = pose('developpe-couche', fois(4, [80, [6, 6, 6, 6], []])); ok('sans réserve notée : même charge', r.kg === 80, r);
/* la première fois : d'après les autres mouvements, sinon d'après le corps et le niveau */
r = pose('front-squat', []); ok('première fois : une charge prudente', r.dec === 'depart' && r.kg >= 40 && r.kg <= 85 && /d'après ton poids et ton niveau/.test(r.why), r);
g(`S("s").ex.push(exFromCat("squat-high-bar")); [21, 14, 7].forEach(n => { const d = addDays(A.J0, -n); DB.logs[logId(d, "s")] = {kind:"s", date:d, sets:{"squat-high-bar":[1, 2, 3].map(() => ({kg:160, r:6, rir:2, done:true}))}}; }); G = suggest(E, C)`); ok('et d\'après le squat, elle monte', g('G.kg') > r.kg && /d'après tes autres mouvements/.test(g('G.why')), [r.kg, g('G.kg'), g('G.why')]);

/* ---------- Pendant la séance ---------- */
const serie = (kg, reps, rir) => { T.c.Z = {kg, r:reps, rir, done:true}; g(`(C.sets[E.k] ||= []).push({...Z, t:Date.now()})`); return JSON.parse(g('JSON.stringify(live(E, C, G))')); };
pose('developpe-couche', fois(5, [80, [7, 7, 6, 6], [3, 3, 2, 2]])); let l = serie(80, 7, 3); ok('série juste : même charge', l.kg === 80 && l.r >= 5 && l.r <= 7 && !l.y, l); l = serie(80, 4, 0); ok('ratée : on baisse pour rester dans la fourchette, et on le dit', l.kg < 80 && l.kg >= 70 && l.w && /^−[\d,]+ kg : à 80, tu tomberais sous 5 reps/.test(l.y), l); ok('et le repos s\'allonge', /repos en plus/.test(l.p) && g('foPause(E, C)') > g('E.rest'), l.p);
pose('developpe-couche', fois(5, [80, [7, 7, 6, 6], [3, 3, 2, 2]])); l = serie(80, 8, 4); l = serie(80, 8, 4); ok('trop facile deux fois : on monte', l.kg > 80 || l.r > 8, l);
pose('hang-power-clean', fois(4, [70, [3, 3, 3, 3], [3, 3, 3, 3]])); l = serie(70, 3, 1); ok('explosif : si la barre ralentit, on arrête ou on allège, et la raison est la réserve', /arrête l'exercice/.test(l.t) || l.kg < 70 && /tu ne gardes plus 3 reps en réserve/.test(l.y), l);
r = pose('hang-power-clean', fois(6, [70, [3, 3, 3, 3], [1, 0, 0, 0]])); ok('explosif trop lourd : on baisse, et la raison est la réserve', r.dec === 'baisse' && /^−[\d,]+ kg : à 70 kg, tu ne gardes plus 3 reps en réserve/.test(r.why), r);
/* une heure abîmée ne casse pas le calcul du repos */
pose('developpe-couche', fois(5, [80, [7, 7, 6, 6], [3, 3, 2, 2]])); g(`C.sets[E.k] = [{kg:80, r:7, rir:2, done:true, t:"x"}, {kg:80, r:6, rir:2, done:true, t:1}]`); ok('heure abîmée', Number.isFinite(g('live(E, C, G).r')), g('live(E, C, G).r'));
/* une mauvaise journée se partage : deux exercices en dessous, le suivant en tient compte */
pose('developpe-couche', fois(5, [80, [8, 8, 7, 7], [3, 3, 2, 2]])); g(`["squat-high-bar", "rowing-barre"].forEach((k, n) => { S("s").ex.push(exFromCat(k)); Object.values(DB.logs).forEach(l => { l.sets[k] = [1, 2, 3].map(() => ({kg:n ? 80 : 120, r:8, rir:2, done:true})); }); C.sets[k] = [1, 2, 3].map(() => ({kg:n ? 80 : 120, r:5, rir:0, done:true, t:1})); })`); const f = JSON.parse(g('JSON.stringify(foForme(C, E.k))')); ok('la forme du jour passe d\'un exercice à l\'autre', f.n === 2 && f.d < -.8, f); ok('et la charge ne monte pas un jour sans', g('suggest(E, C).d') <= 0, g('suggest(E, C).why'));

/* ---------- La durée d'une séance : ses séries du jour, à ton rythme ---------- */
pose('developpe-couche', fois(3, [80, [7, 7, 6, 6], [3, 3, 2, 2]])); g(`["squat-high-bar", "rowing-barre", "curl-marteau"].forEach(k => S("s").ex.push(exFromCat(k))); S("s").dur = 60; rythme = lent => Object.values(DB.logs).forEach(l => { let t = 1e12; S("s").ex.forEach(ex => { l.sets[ex.k] = Array.from({length:ex.s}, () => ({kg:40, r:8, rir:2, done:true, t:t += (ex.rest + 45) * 1000 * lent})); }); })`);
ok('sans mesure, la durée écrite', g('foDuree(S("s"))') === 60, g('foDuree(S("s"))')); g('rythme(1)'); const d1 = g('foDuree(S("s"))'); g('rythme(1.5)'); const d2 = g('foDuree(S("s"))'); ok('plus lent, plus long', d1 >= 35 && d1 <= 60 && d2 > d1 + 10, [d1, d2]); ok('une décharge dure bien moins', g('P().dech = {[blockStart()]:blockWeek()}, foDuree(S("s"))') < d2 * .7, [d2, g('foDuree(S("s"))')]);

/* ---------- La décharge et les changements de quatre semaines ---------- */
g('DB.logs = {}; P().dech = null'); ok('sans historique, la décharge est la semaine 7', g('blockWeek(addDays(blockStart(), 42))') === 7 && g('decharge(addDays(blockStart(), 42))') && !g('decharge(addDays(blockStart(), 49))'));
/* cinq mouvements, semaine après semaine, écrits d'avance : f(semaine, exercice) = [charge, reps, réserve] */
const bloc = (sem, f, jour = 0) => { T.c.B = {sem, J0:'2026-01-05', L:Array.from({length:sem}, (_, w) => [0, 1, 2, 3, 4].map(k => f(w, k)))}; T.quand(add('2026-01-05', 7 * sem + jour)); return JSON.parse(g(`(() => { const K = ["squat-high-bar", "developpe-couche", "rowing-barre", "hip-thrust", "curl-barre-ez"]; DB = upgrade(normalize({v:2, prof:{level:"inter", weights:{[B.J0]:72}, blockStart:B.J0, equip:"complete"}, sessions:{}, order:[], week:{}, logs:{}, meta:{onboarded:true, tapisWarm:true, dayOrder:true}}));
  addSession({id:"s", type:"salle", name:"Séance", dur:60, ex:K.map(k => exFromCat(k))}); DB.week[1] = ["s"]; B.L.forEach((L, w) => { if (!L[0]) return; const d = addDays(B.J0, 7 * w), sets = {}; L.forEach(([kg, r, q], i) => { sets[K[i]] = [1, 2, 3].map(() => ({kg, r, rir:q, done:true})); }); DB.logs[logId(d, "s")] = {kind:"s", date:d, mod:0, sets}; });
  foTick(); const b = blockStart(); return JSON.stringify({w:blockWeek(), k:dechSem(), y:P().dechY?.t || "", z:(({n, up, down}) => [n, up, down])(foEnsemble()), note:blockNote(), s:setsToday(S("s").ex[0], {kind:"s", date:today(), sets:{}, forme:"normal"})}); })()`)); };
const BASE = [120, 80, 75, 130, 35]; let z = bloc(6, (w, k) => [BASE[k] * (1 + .02 * w), 8, 2]); ok('semaine 7, tout monte : la décharge attend la semaine 9', z.w === 7 && z.k === 9 && /5 mouvements sur 5 montent : la décharge attend la semaine 9/.test(z.y) && /Pas de décharge cette semaine/.test(z.note), z); ok('et les séries restent entières', z.s === 4, z.s);
g(`foClick({dataset:{act:"fo-dech", v:"7"}})`); ok('« La faire maintenant »', g('decharge()') && g('setsToday(S("s").ex[0], {kind:"s", date:today(), sets:{}, forme:"normal"})') === 2);
z = bloc(6, (w, k) => [BASE[k], 8, 2]); ok('semaine 7, rien ne bouge : décharge', z.w === 7 && z.k === 7 && /Semaine 7 : décharge/.test(z.note) && z.s === 2, z);
z = bloc(5, (w, k) => w < 3 ? [BASE[k], 8, 2] : [BASE[k], 5, 0]); ok('semaine 6, tout recule : la décharge vient plus tôt', z.w === 6 && z.k === 6 && /5 mouvements sur 5 reculent/.test(z.y) && /reculent/.test(z.note), z);
z = bloc(6, (w, k) => w === 4 || w === 5 ? null : [BASE[k], 8, 2]); ok('semaine 7 après deux semaines sans salle : pas de décharge en plus', z.w === 7 && z.k === 10 && /Tu viens de couper/.test(z.y), z);
let o = annee('normal', 16, 1); ok('16 semaines : aucun texte ni chiffre impossible', !o.mal.length, o.mal.slice(0, 3)); ok('au moins 68 % de séries justes', o.juste / o.n > .68, o.juste / o.n);
o = annee('fatigue', 18, 2); ok('tout recule : la décharge vient plus tôt au bloc suivant', o.L.dech.some(w => w >= 15 && w < 19) && !o.mal.length, [o.L.dech, o.mal.slice(0, 2)]);
o = annee('pause', 17, 3); ok('retour de pause : chaque mouvement repart plus bas', o.dec.pause >= 8 && !o.mal.length, [o.dec, o.mal.slice(0, 2)]);
o = annee('bloque', 18, 4); ok('un vrai blocage déclenche un changement', o.chg.some(x => o.bloques.some(k => o.T.run(`exFromCat("${k}").n`) === x[2].n)) && !o.mal.length, [o.bloques, o.chg.map(x => x[1]), o.mal.slice(0, 2)]); ok('jamais plus de deux à la fois', o.T.run('foAjs().length') <= 2);
{ /* annuler, puis la fin des quatre semaines */
  const t = o.T, k = o.T.run('foAjs()[0]?.[0]') || 'presse-a-cuisses', av = t.run(`JSON.stringify(sessions("salle").flatMap(s => s.ex).find(e => e.k === "${k}").r)`); if (!t.run('foAjs().length')) t.run(`foPose4({...allExercises().find(e => e.k === "${k}")}, sessions("salle").find(s => s.ex.some(e => e.k === "${k}")), {t:"reps", r:[4, 6]}, "Essai")`);
  const a = JSON.parse(t.run(`JSON.stringify(foAjOn("${k}"))`)); ok('un changement garde ce qu\'il y avait avant', a.was && a.f > a.d, a); t.run(`foRetour("${k}", true)`); ok('annuler remet comme avant', t.run(`sessions("salle").flatMap(s => s.ex).find(e => e.k === "${k}").r.join()`) === a.was.r.join() && !t.run(`foAjOn("${k}")`), av);
  t.run(`foPose4({...allExercises().find(e => e.k === "${k}")}, sessions("salle").find(s => s.ex.some(e => e.k === "${k}")), {t:"reps", r:[4, 6]}, "Essai"); P().fo["${k}"].f = addDays(today(), -1); foTick(true)`); ok('au bout de quatre semaines, retour tout seul', t.run(`sessions("salle").flatMap(s => s.ex).find(e => e.k === "${k}").r.join()`) === a.was.r.join() && /retour à/.test(t.run(`P().fo["${k}"].y`)), t.run(`JSON.stringify(P().fo["${k}"])`));
  t.run(`foPose4({...allExercises().find(e => e.k === "${k}")}, sessions("salle").find(s => s.ex.some(e => e.k === "${k}")), {t:"reps", r:[4, 6]}, "Essai"); sessions("salle").forEach(s => s.ex.forEach(e => { if (e.k === "${k}") e.r = [9, 11]; })); foRetour("${k}")`); ok('une valeur changée à la main reste', t.run(`sessions("salle").flatMap(s => s.ex).find(e => e.k === "${k}").r.join()`) === '9,11'); }

/* ---------- Le duel : l'ancien moteur contre le nouveau, mêmes athlètes ---------- */
for (const [sc, min] of [['normal', .75], ['plateau', .75], ['jour', .72], ['novice', .66]]) { const a = tout(0, sc, 6, 3).t, b = tout(1, sc, 6, 3).t, pa = a.juste / a.n, pb = b.juste / b.n; console.log(sc.padEnd(8), 'séries justes :', (100 * pa).toFixed(0), '→', (100 * pb).toFixed(0), '% ; allers-retours', a.faux, '→', b.faux); ok(`${sc} : nettement mieux qu'avant`, pb > min && pb > pa + .1 && b.faux < a.faux / 3, [pa, pb]); }
if (errs.length) { errs.forEach(e => console.log('FAIL ' + e)); process.exitCode = 1; } else console.log('force OK');
