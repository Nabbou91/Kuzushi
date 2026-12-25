// 2.147 — le filet : une copie de chaque jour gardée sur l'appareil, reprise quand la mémoire du navigateur est vidée ou revient en
// arrière, et retour à un autre jour depuis Sauvegardes. L'état qu'on quitte est toujours gardé.
const {chromium, devices} = require('./pw');
const CS = process.env.CS || 'light', OUT = process.env.OUT || 'tests/shots/filet-' + CS + '-'; const errs = [], fail = m => { errs.push('FAIL ' + m); console.log('FAIL', m); }, ok = (c, m) => { if (!c) fail(m); };
const COURS = require('./fixtures/dorian-course.json');
(async () => {
  const b = await chromium.launch(), ctx = await b.newContext({...devices['iPhone 13'], viewport:{width:390,height:844}, colorScheme:CS, serviceWorkers:'block', timezoneId:'Europe/Paris', reducedMotion:'reduce'});
  await ctx.route(/raw\.githubusercontent|api\.github|ytimg/, r => r.abort());
  const D = async t => { await ctx.clock.setSystemTime(new Date(t + '+01:00')); }; await D('2026-12-14T21:00:00');
  const v1 = {v:1, logs:{}, prof:{name:'Léa', age:24, height:173, startW:71.4, blockStart:'2026-11-09', weights:{}, courses:[COURS]}, meta:{onboarded:true, hideInstall:true}};
  await ctx.addInitScript(`window.FLMS = 1e7; Object.defineProperty(navigator,'standalone',{get:()=>true}); sessionStorage.setItem('kz-intro','1'); if (!sessionStorage.getItem('s')) { sessionStorage.setItem('s','1'); localStorage.setItem('kuzushi.v1', ${JSON.stringify(JSON.stringify(v1))}); }`);
  const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error' && !/Failed to load|ERR_FAILED/.test(m.text())) errs.push(m.text()); }); p.setDefaultTimeout(6000);
  const open = async () => { await p.goto((process.env.BASE || 'http://localhost:8791') + '/'); await p.waitForFunction(() => typeof CS !== 'undefined' && CS.ready); await p.waitForTimeout(400); };
  /* une page neutre du même site : on touche à la mémoire du navigateur pendant que l'app est fermée */
  await p.route('**/vide', r => r.fulfill({body:'<p>vide</p>', contentType:'text/html'})); const vide = async (f, a) => { await p.goto((process.env.BASE || 'http://localhost:8791') + '/vide'); await p.evaluate(f, a); };
  const J = (f, a) => p.evaluate(f, a), shot = async n => { const w = await J(() => document.documentElement.scrollWidth); if (w > 390) fail('débordement ' + n); await p.screenshot({path:OUT + n + '.png'}); };
  /* noter une séance, puis quitter l'app : la copie se fait toute seule */
  const jour = async (t, kind) => { await D(t); await J(k => { putLog({kind:k, date:today(), done:true, rpe:7, minutes:60}); }, kind); await quitte(); };
  const quitte = async () => { await J(async () => { Object.defineProperty(document, 'hidden', {configurable:true, get:() => true}); document.dispatchEvent(new Event('visibilitychange')); await FL.busy; delete document.hidden; document.dispatchEvent(new Event('visibilitychange')); }); };
  await open(); const kind = await J(() => { P().matAuto = false; persist(); flush(); return sessions('combat')[0].id; }), liste = () => J(async () => (await FL.liste()).map(z => [z.k, z.n, z.c]));

  /* un jour, une copie ; rien de neuf, pas de copie */
  await jour('2026-12-14T22:10:00', kind); await jour('2026-12-14T22:40:00', 'cardio'); await jour('2026-12-15T21:30:00', kind); await D('2026-12-16T09:00:00'); await quitte();
  let L = await liste(); ok(JSON.stringify(L) === JSON.stringify([['2026-12-15', 3, 1], ['2026-12-14', 2, 1]]), 'une copie par jour où quelque chose a changé ' + JSON.stringify(L));
  ok(await J(async () => (await FL.tx('readonly', (i, d) => d.getAllKeys())).filter(k => /^c:/.test(k)).length) === 1, 'les cours ne sont rangés qu\'une fois');
  await jour('2026-12-16T22:05:00', kind);

  /* revenir à hier, puis annuler */
  await J(() => go('profil', 'donnees')); await p.click('[data-act="fl-open"]'); await p.waitForSelector('[data-act="fl-ask"]'); const lignes = await p.locator('[data-act="fl-ask"]').allTextContents();
  ok(lignes.length === 2 && /^Hier à 21 h 30/.test(lignes[0]) && /3 séances notées, 1 cours/.test(lignes[0]) && /^Lundi 14 décembre à 22 h 40/.test(lignes[1]), 'les copies se lisent par leur jour, pas celle qui dit la même chose que maintenant ' + JSON.stringify(lignes)); await shot('jours');
  await p.click('[data-act="fl-ask"] >> nth=0'); await p.waitForSelector('[data-act="fl-go"]'); const q = await p.textContent('.sheet'); ok(/Revenir à hier à 21 h 30/.test(q) && /1 séance notée depuis partira/.test(q), 'la fenêtre dit ce qui part ' + q); await shot('demande');
  await p.click('[data-act="fl-go"]'); await p.waitForFunction(() => /revenu à hier/.test(document.querySelector('#toast')?.textContent || '')); let n = await J(() => [Object.keys(DB.logs).length, P().courses.length, P().name, state.tab]); ok(n.join() === '3,1,Léa,jour', 'l\'état d\'hier est là, cours compris ' + n); await shot('hier');
  ok(await J(() => JSON.parse(localStorage.getItem('kuzushi.v1')).logs && Object.keys(JSON.parse(localStorage.getItem('kuzushi.v1')).logs).length === 3), 'et il est enregistré');
  await p.click('#toast button'); await p.waitForFunction(() => Object.keys(DB.logs).length === 4 && /comme avant/.test(document.querySelector('#toast')?.textContent || '')); /* dit une fois la copie écrite */
  ok((await liste()).filter(z => /^avant/.test(z[0])).length === 2, 'les états quittés sont gardés');

  /* l'état d'aujourd'hui n'a pas pu être rangé (téléphone plein) : rien ne change, sauf si on insiste */
  await J(async () => { await FL.busy; window.__tx = FL.tx; FL.tx = function(m, f){ return m === 'readwrite' ? Promise.reject(new Error('plein')) : __tx.call(this, m, f); }; await flRemet('2026-12-15'); });
  const plein = await J(() => [document.querySelector('#toast')?.textContent, Object.keys(DB.logs).length]); ok(/rien n'a changé/.test(plein[0]) && plein[1] === 4, 'sans place, rien ne change ' + JSON.stringify(plein)); await shot('plein');
  await p.click('#toast button'); await p.waitForFunction(() => Object.keys(DB.logs).length === 3); ok(await J(() => /revenu à hier/.test(document.querySelector('#toast').textContent) && !document.querySelector('#toast button')), 'et pas d\'« Annuler » qui ramènerait ailleurs');
  await J(async () => { await FL.busy; FL.tx = __tx; await flRemet('2026-12-16', 'ok'); }); ok(await J(() => Object.keys(DB.logs).length) === 4, 'la copie du jour est toujours là');

  /* la mémoire du navigateur est vidée : la première page propose la copie */
  await D('2026-12-17T08:00:00'); await vide(() => localStorage.removeItem('kuzushi.v1')); await open();
  await p.waitForSelector('.fl-p'); const perdu = await p.textContent('.fl-p'); ok(/Tes données sont encore là/.test(perdu) && /4 séances notées, 1 cours/.test(perdu), 'la copie est proposée ' + perdu); await shot('vide');
  await p.click('.fl-p [data-act="fl-go"]'); await p.waitForFunction(() => !state.onb && Object.keys(DB.logs).length === 4 && /revenues/.test(document.querySelector('#toast')?.textContent || '')); n = await J(() => [P().name, P().courses.length, !!DB.meta.onboarded, document.querySelector('#toast')?.textContent]); ok(n.join() === 'Léa,1,true,Tes données sont revenues.', 'tout est revenu ' + n);

  /* la mémoire revient en arrière (écritures perdues) : la copie plus récente est proposée */
  await J(() => flush()); const vieux = await J(() => localStorage.getItem('kuzushi.v1')); await jour('2026-12-17T21:00:00', kind); await vide(v => localStorage.setItem('kuzushi.v1', v), vieux); await D('2026-12-17T21:30:00'); await open();
  await p.waitForSelector('.sheet [data-act="fl-go"]'); const rec = await p.textContent('.sheet'); ok(/revenue en arrière/.test(rec) && /5 séances notées, contre 4 ici/.test(rec), 'le recul est vu ' + rec); await shot('recul'); await p.click('.sheet [data-act="fl-go"]'); await p.waitForFunction(() => Object.keys(DB.logs).length === 5);
  await J(() => { closeSheet(true); }); await open(); ok(await J(() => !document.querySelector('#scrim') && Object.keys(DB.logs).length === 5), 'au lancement suivant, plus de question');

  /* recommencer à zéro le même jour n'écrase pas la copie plus riche : elle reste dans la liste */
  await quitte(); await vide(() => localStorage.removeItem('kuzushi.v1')); await open(); await p.waitForSelector('.fl-p'); await J(() => { finishOnb(false, true); flush(); }); await quitte(); L = await liste();
  ok(L.some(z => z[0] === '2026-12-17' && z[1] === 0) && L.some(z => /^avant/.test(z[0]) && z[1] === 5), 'une copie plus riche n\'est jamais écrasée ' + JSON.stringify(L));
  await J(async () => { const a = (await FL.liste()).find(z => /^avant/.test(z.k) && z.n === 5); await flRemet(a.k); }); ok(await J(() => Object.keys(DB.logs).length === 5 && P().courses.length === 1), 'et elle se reprend');

  /* ce qui est gardé : sept jours, puis un par semaine sur quatre semaines, et deux « avant » de moins d'un mois */
  const T = await J(() => { const L = []; for (let i = 0; i < 70; i++) L.push({k:addDays('2026-12-20', -i), at:+pd(addDays('2026-12-20', -i))}); for (let i = 0; i < 4; i++) L.push({k:'avant:' + i, at:Date.now() - i * 864e5}); const X = flTrop(L), R = L.filter(z => !X.includes(z.k)).map(z => z.k); return R; });
  ok(T.length === 13 && T.slice(0, 7).join() === '2026-12-20,2026-12-19,2026-12-18,2026-12-17,2026-12-16,2026-12-15,2026-12-14' && T.slice(7, 11).join() === '2026-12-13,2026-12-06,2026-11-29,2026-11-22', 'ce qui est gardé ' + T.join());

  /* restaurer un fichier garde aussi l'état d'avant */
  await J(() => { pendingImport = {...JSON.parse(JSON.stringify(DB)), logs:{}}; openSheet('<button data-act="import-go">ok</button>'); }); await p.click('[data-act="import-go"]'); await J(() => FL.busy); L = await liste(); ok(/^avant/.test(L[0][0]) && L[0][1] === 5, 'avant une restauration, l\'état est gardé ' + JSON.stringify(L[0]));
  await J(() => { go('profil', 'donnees'); }); await p.click('[data-act="fl-open"]'); await p.waitForSelector('[data-act="fl-ask"]'); ok(/Juste avant de tout remplacer · 5 séances/.test(await p.textContent('.sheet')), 'et on sait d\'où il vient');
  await b.close(); if (errs.length) { console.log(errs.join('\n')); process.exitCode = 1; } else console.log('OK filet ' + CS);
})().catch(e => { console.log('FAIL', e.message); process.exit(1); });
