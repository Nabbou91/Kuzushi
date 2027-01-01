// 6.0 : le fil. « Retour » ramène toujours là d'où l'on vient, telle qu'on l'a laissée ; chaque onglet garde sa page ; rouverte dans la demi-heure,
// l'app revient où tu étais. Avant, une fiche ouverte depuis Le jour revenait au cours, et chaque exception avait sa variable.
const { chromium, devices } = require('./pw');
const CS = process.env.CS || 'light', BASE = (process.env.BASE || 'http://localhost:8791') + '/';
const ch = (n, pos) => Array.from({length:n}, (_, i) => ({t:i * 60, chap:'Entrer', n:`Passer par le côté ${i + 1}`, pos:pos[i % pos.length], idee:'Il perd sa garde', vers:pos[(i + 1) % pos.length], det:[['Pousse le genou ' + (i + 1), i * 60 + 5], ['Passe la jambe ' + (i + 1), i * 60 + 9]], react:[`S'il pousse : Recule d'un pas`]}));
const cours = [['c1', 'Le passage de garde en pression'], ['c2', 'La demi-garde du dessous']].map(([id, n], i) => ({id, n, a:'', dur:900, d:'', ch:ch(8, i ? ['Demi-garde', 'Side control', 'Mount'] : ['Headquarters', 'Side control', 'Mount'])}));
const S_ = (id, type, name, o = {}) => ({id, type, name, ...o}), ex = [{k:'front-squat', n:'Front squat', t:'hyp', load:'kg', bar:true, s:3, r:[6, 8], rir:[1, 2], rest:120, step:2.5}];
const logs = {}; for (let i = 1; i < 9; i++) { const d = new Date(Date.UTC(2026, 11, 23 - i * 3)).toISOString().slice(0, 10); logs[d + ':jambes'] = {kind:'jambes', date:d, done:true, sets:{'front-squat':[1, 2, 3].map(() => ({kg:60 + 10 - i, r:8, rir:1, done:true}))}}; }
const v2 = {v:2, sessions:{jambes:S_('jambes', 'salle', 'Jambes', {ex}), tapis:S_('tapis', 'combat', 'Grappling', {dur:90})}, order:['jambes', 'tapis'], week:{0:[], 1:['jambes'], 2:['tapis'], 3:['jambes', 'tapis'], 4:[], 5:['jambes'], 6:[]}, logs, prof:{age:24, height:173, startW:71.4, blockStart:'2026-11-23', weights:{'2026-12-20':72}, courses:cours}, meta:{onboarded:true, hideInstall:true, lastExport:'2026-12-22', matAsk:0}};
const seed = `Object.defineProperty(navigator, 'standalone', {get:() => true}); sessionStorage.setItem('reprise', '1'); if (window === top && !sessionStorage.getItem('i')) { sessionStorage.setItem('i','1'); sessionStorage.setItem('kz-intro','1'); localStorage.setItem('kuzushi.v1', ${JSON.stringify(JSON.stringify(v2))}); }`;
(async () => {
  const b = await chromium.launch(), errs = [], fail = m => errs.push('FAIL ' + m), w = ms => new Promise(r => setTimeout(r, ms));
  const ctx = await b.newContext({...devices['iPhone 13'], deviceScaleFactor:1, colorScheme:CS, serviceWorkers:'block', timezoneId:'Europe/Paris', reducedMotion:'reduce'});
  await ctx.clock.setSystemTime(new Date('2026-12-23T17:40:00+01:00')); await ctx.addInitScript(seed); await ctx.route(/raw\.githubusercontent|api\.github|ytimg/, r => r.abort());
  const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error' && !/Failed to load/.test(m.text())) errs.push(m.text()); });
  await p.goto(BASE); await p.waitForFunction(() => window.render && document.querySelector('#view h1')); const J = (f, a) => p.evaluate(f, a);
  const ou = () => J(() => render.k + (state.day ? '@' + state.day : '')), dit = () => J(() => document.querySelector('#view .back')?.textContent.trim().replace(/\s+/g, ' ') || ''), retour = async () => { await J(() => document.querySelector('#view .back').click()); await w(60); };
  const va = async (...c) => { for (const [t, s] of c) { await J(([t, s]) => go(t, s), [t, s || null]); await w(40); } }, monte = y => J(y => { scroller().scrollTop = y; return scroller().scrollTop; }, y), haut = () => J(() => Math.round(scroller().scrollTop)), fil = () => J(() => FIL.p.map(z => z.k).join(' > '));
  const est = async (ok, m) => { if (!ok) fail(m + ' : ' + await ou() + ' « ' + await dit() + ' » ' + await fil()); };

  // 1. une fiche ouverte depuis Le jour y revient, à la même hauteur ; d'une fiche à l'autre, le chemin ne s'allonge pas
  await va(['jour']); const y0 = await monte(220); await va(['ecole', 'fiche:c1:2']); await est(await dit() === 'Le jour', 'retour d\'une fiche ouverte depuis Le jour');
  await p.click('.fk-flip button:last-child'); await w(60); await est(await ou() === 'ecole/fiche:c1:3' && await dit() === 'Le jour', 'la fiche suivante garde le même retour');
  await retour(); await est(await ou() === 'jour/' && Math.abs(await haut() - y0) < 3, 'retour au Jour, à sa hauteur ' + y0 + '/' + await haut());

  // 2. par le cours : sa liste, la fiche, et la liste rouverte sur elle ; « 6 sur 8 » y mène aussi
  await va(['ecole'], ['ecole', 'video:c1'], ['ecole', 'fiche:c1:5']); await est(/^Le passage de garde en/.test(await dit()), 'le retour dit le nom du cours');
  await p.click('.fk-sur-n'); await w(80); await est(await ou() === 'ecole/video:c1' && await fil() === 'ecole/ > ecole/video:c1' && await J(() => { const r = document.getElementById('vc5').getBoundingClientRect(); return r.top > 40 && r.bottom < innerHeight; }), 'le numéro ouvre la liste, sur la fiche');
  await est(await dit() === 'Dojo', 'puis le Dojo'); await retour(); await est(await ou() === 'ecole/' && await fil() === 'ecole/', 'le Dojo, chemin remis à zéro');

  // 3. les pages ouvertes de plusieurs endroits : Récupération, Ta semaine, un jour passé, un mouvement
  await va(['seances'], ['jour', 'yagura']); await est(await dit() === 'Séances', 'Récupération depuis Séances'); await va(['jour', 'bilan']); await est(await dit() === 'Récupération', 'Ta semaine depuis Récupération'); await retour(); await est(await ou() === 'jour/yagura' && await dit() === 'Séances', 'et tout le chemin à l\'envers'); await retour(); await est(await ou() === 'seances/', 'jusqu\'aux Séances');
  await va(['progres'], ['progres', 'm:front-squat']); await est(await dit() === 'Progrès', 'un mouvement depuis Progrès'); await p.click('.su-s'); await w(80); const passe = await ou();
  await est(/^seances\/jambes@2026-12-20$/.test(passe) && await dit() === 'Front squat', 'une séance passée'); await va(['progres', 'm:front-squat']); await est(await fil() === 'seances/ > progres/ > progres/m:front-squat', 'le mouvement d\'avant : on y revient, le chemin ne boucle pas');
  await p.click('.su-s'); await w(60); await va(['progres']); await est(await ou() === 'progres/' && await dit() === 'Jambes', 'Progrès, aujourd\'hui, ouvert depuis la séance'); await retour(); await retour(); await retour(); await retour(); await est(await ou() === 'seances/', 'puis tout le chemin, jusqu\'aux Séances');
  // la page d'avant revient avec son jour
  await va(['progres', 'm:front-squat']); await p.click('.su-s'); await w(60); await va(['jour', 'yagura']); await est(await dit() === 'Jambes' && (await ou()).startsWith('jour/yagura'), 'Récupération depuis une séance passée'); await retour(); await est(await ou() === 'seances/jambes@2026-12-20', 'la séance passée revient avec sa date'); await va(['jour']); await J(() => { state.day = null; state.dayVia = false; render(); });

  // 4. la barre du bas : chaque onglet garde sa page et sa hauteur ; retoucher l'onglet ramène à son accueil
  const tab = async t => { await J(t => document.querySelector(`.tabbar [data-tab="${t}"]`).click(), t); await w(60); };
  await va(['ecole'], ['ecole', 'video:c2']); const y1 = await monte(300); await tab('nutrition'); await est(await ou() === 'nutrition/', 'Forme'); await tab('ecole'); await est(await ou() === 'ecole/video:c2' && Math.abs(await haut() - y1) < 3 && await dit() === 'Dojo', 'le Dojo rouvre le cours, à sa hauteur ' + y1 + '/' + await haut()); await tab('ecole'); await est(await ou() === 'ecole/', 'retoucher l\'onglet ramène à son accueil');
  await va(['jeu', 'plan:c1'], ['ecole', 'fiche:c1:1']); await est(await dit() === 'Le plan', 'une fiche ouverte depuis le plan'); await tab('jeu'); await est(await ou() === 'jeu/plan:c1', 'l\'onglet Mon jeu rouvre le plan'); await est(await dit() === 'Dojo', 'son retour reste le sien'); await va(['jour']);
  // le quiz n'est qu'un passage : l'onglet ne le rouvre pas
  await va(['ecole'], ['ecole', 'video:c1']); await J(() => { cardsStart('cours', 'c1'); }); await w(60); await est(await ou() === 'ecole/cartes', 'les cartes'); await tab('jour'); await tab('ecole'); await est(await ou() === 'ecole/cartes', 'une série de cartes se reprend'); await retour(); await est(await ou() === 'ecole/video:c1', 'et revient au cours');

  // 5. les positions : on revient sur ses pas, même en repassant au même endroit
  await va(['ecole'], ['ecole', 'positions'], ['ecole', 'pos:headquarters']); for (const s of ['Side control', 'Mount', 'Headquarters']) { await J(s => atGo('p:' + s), s); await w(50); } const tour = []; for (let i = 0; i < 4; i++) { await retour(); tour.push(await ou()); }
  if (tour.join(' ') !== 'ecole/pos:mount ecole/pos:side-control ecole/pos:headquarters ecole/positions') fail('le chemin des positions : ' + tour.join(' '));

  // une fiche, le plan, une autre fiche : pas à pas ; remonter au cours ramène à la page du cours qu'on avait ouverte
  await va(['ecole'], ['ecole', 'video:c1'], ['ecole', 'fiche:c1:3'], ['jeu', 'plan:c1'], ['ecole', 'fiche:c1:5']); await est(await dit() === 'Le plan', 'la fiche ouverte depuis le plan'); await retour(); await retour(); await est(await ou() === 'ecole/fiche:c1:3', 'le plan, puis la fiche d\'avant'); await va(['jeu', 'plan:c1'], ['ecole', 'fiche:c1:5']); await p.click('.fk-sur-n'); await w(60); await est(await fil() === 'ecole/ > ecole/video:c1', 'remonter au cours');
  // une page de passage ne reste pas dans le chemin
  await va(['ecole', 'fiche:c1:3'], ['ecole', 'edit:c1:3'], ['ecole', 'video:c2']); await est(await fil() === 'ecole/ > ecole/video:c1 > ecole/fiche:c1:3 > ecole/video:c2', 'la correction n\'y reste pas');

  // 6. sans page d'avant (une notification, un lien), le parent de la page
  await J(() => { FIL.p = []; render.k = null; go('ecole', 'fiche:c2:1'); }); await est(/^La demi-garde/.test(await dit()), 'sans chemin : le cours'); await retour(); await est(await ou() === 'ecole/video:c2' && await dit() === 'Dojo', 'puis le Dojo'); await retour(); await est(await ou() === 'ecole/', 'et la page du Dojo');

  // 7. la séance en direct se ferme là où on l'a ouverte ; sa liste ne fait pas un pas de plus
  await va(['jour']); await J(() => diOpen('jambes')); await w(80); await est(await ou() === 'seances/jambes~direct', 'en direct'); await J(() => diClick('di-list', document.body)); await w(60); await est(await ou() === 'seances/jambes' && await fil() === 'jour/ > seances/jambes' && await dit() === 'Le jour', 'sa liste'); await J(() => diOpen('jambes')); await w(60); await J(() => diClick('di-x', document.body)); await w(60); await est(await ou() === 'seances/jambes', 'le direct ouvert depuis la liste y revient'); await retour(); await est(await ou() === 'jour/', 'et Le jour');

  // 8. rouverte dans la demi-heure, l'app revient où tu étais, à la même hauteur, chemin compris ; plus tard, Le jour
  await va(['ecole'], ['ecole', 'video:c1'], ['ecole', 'fiche:c1:4']); const y2 = await monte(260); await p.reload(); await p.waitForFunction(() => window.render && document.querySelector('#view h1')); await w(200);
  await est(await ou() === 'ecole/fiche:c1:4' && Math.abs(await haut() - y2) < 3, 'rouverte où tu étais ' + y2 + '/' + await haut()); await est(/^Le passage/.test(await dit()), 'son retour aussi'); await retour(); await est(await ou() === 'ecole/video:c1', 'le cours'); await retour(); await est(await ou() === 'ecole/', 'le Dojo');
  await va(['ecole', 'fiche:c1:4']); await J(() => filGarde()); await ctx.clock.setSystemTime(new Date('2026-12-23T18:20:00+01:00')); await J(() => { removeEventListener('pagehide', filGarde); const o = JSON.parse(localStorage.getItem('kuzushi.ici')); sessionStorage.setItem('vieux', JSON.stringify(o)); }); await p.addInitScript(() => { const o = sessionStorage.getItem('vieux'); if (o) { localStorage.setItem('kuzushi.ici', o); sessionStorage.removeItem('vieux'); } }); await p.reload(); await p.waitForFunction(() => window.render && document.querySelector('#view h1')); await w(150);
  await est(await ou() === 'jour/', 'quarante minutes plus tard : Le jour');
  // une page de passage ne se rouvre pas : celle d'avant
  await va(['ecole'], ['ecole', 'video:c1']); await J(() => cardsStart('cours', 'c1')); await w(60); await p.reload(); await p.waitForFunction(() => window.render && document.querySelector('#view h1')); await w(150); await est(await ou() === 'ecole/video:c1', 'une série de cartes ne survit pas : le cours');
  if (await J(() => Object.keys(DB).some(k => /ici/.test(k)) || /kuzushi\.ici/.test(JSON.stringify(DB)))) fail('le fil ne va jamais dans les données');

  // 9. d'un mot à l'autre : chaque page a un nom court pour le bouton « retour »
  const noms = await J(() => { const out = []; for (const [t, s] of [['jour'], ['jour', 'yagura'], ['jour', 'bilan'], ['seances'], ['seances', 'jambes'], ['seances', 'semaine'], ['seances', 'perso'], ['progres'], ['jeu'], ['jeu', 'mien'], ['jeu', 'plan:c1'], ['ecole'], ['ecole', 'video:c1'], ['ecole', 'fiche:c1:1'], ['ecole', 'positions'], ['ecole', 'pos:mount'], ['ecole', 'biblio'], ['ecole', 'revision'], ['ecole', 'carte:c1'], ['nutrition'], ['profil'], ['profil', 'moi'], ['profil', 'app'], ['profil', 'entrainement'], ['profil', 'donnees'], ['profil', 'historique'], ['profil', 'installer'], ['profil', 'guide'], ['profil', 'fond'], ['profil', 'corps'], ['profil', 'comp'], ['profil', 'rappels'], ['profil', 'pc']]) { go(t, s || null); out.push([render.k, FIL.p[FIL.p.length - 1].nom]); } return out; });
  if (process.env.VOIR) console.log(noms.map(z => z.join(' = ')).join('\n')); noms.filter(([, n]) => !n || n.length > 25 || /undefined|null|Retour/.test(n)).forEach(z => fail('nom : ' + z.join(' = ')));
  console.log(errs.length ? errs.join('\n') : `fil OK (${CS})`); if (errs.length) process.exitCode = 1; await b.close();
})();
