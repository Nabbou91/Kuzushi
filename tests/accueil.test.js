// 2.139 : Le jour, Séances et les réglages. La semaine se lit par le nom des séances, une séance d'un jour passé s'ouvre à cette date
// (et on revient à aujourd'hui tout seul), un jour à venir se regarde depuis Le jour, les réglages disent leur valeur ;
// sur PC : la semaine en sept colonnes, les réglages à côté de leur liste.
const { chromium, devices } = require('./pw');
const CS = process.env.CS || 'light', OUT = __dirname + '/shots/' + CS + '-ACC';
const v1 = {v:1, logs:{}, prof:{name:'Léa', age:24, height:173, startW:71.4, blockStart:"2026-11-23", weights:{}}, meta:{onboarded:true, hideInstall:true}};
(async () => {
  const b = await chromium.launch(), errs = [], fail = m => errs.push('FAIL ' + m);
  const open = async opt => { const ctx = await b.newContext({deviceScaleFactor:1, colorScheme:CS, serviceWorkers:'block', timezoneId:'Europe/Paris', reducedMotion:'reduce', ...opt});
    await ctx.clock.setSystemTime(new Date('2026-12-23T17:00:00+01:00'));
    await ctx.route(/githubusercontent|api\.github/, r => r.fulfill({status:404, body:''}));
    await ctx.addInitScript(`sessionStorage.setItem('kz-intro','1'); if (!sessionStorage.getItem('i')) { sessionStorage.setItem('i','1'); localStorage.setItem('kuzushi.v1', ${JSON.stringify(JSON.stringify(v1))}); }`);
    const p = await ctx.newPage(); p.setDefaultTimeout(10000); p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errs.push(m.text()); });
    await p.goto((process.env.BASE || 'http://localhost:8791') + '/'); await p.waitForTimeout(700); return p; };
  const p = await open({...devices['iPhone 13'], viewport:{width:390,height:844}}), J = f => p.evaluate(f);
  const ov = async n => { if (await J(() => document.documentElement.scrollWidth) > 390) fail('débordement ' + n); };
  // une séance de tapis notée lundi
  await J(() => { const s = daySess(1).find(x => x.type === 'combat'); DB.logs['2026-12-21_' + s.id] = {kind:s.id, date:'2026-12-21', rpe:7, minutes:90, done:true}; persist(); render(); });

  // 1. Le jour : les exercices par leur nom ; vendredi touché montre son programme, retouché il se referme ; demain en bas
  const nom = await J(() => document.querySelector('.hs-x')?.textContent || ''); if (!nom.includes(await J(() => daySess(3).find(s => s.type === 'salle').ex[0].n))) fail('noms des exercices : ' + nom);
  // 4.0 : la date ouvre deux semaines ; un jour à venir s'y touche
  if (await p.locator('.jw').count()) fail('les deux semaines devraient attendre derrière la date'); await p.click('.daybtn'); await p.waitForTimeout(150);
  const J2 = await J(() => ({n:document.querySelectorAll('.jw button').length, fait:document.querySelectorAll('.jw button.f').length, h:Math.min(...[...document.querySelectorAll('.jw button')].map(e => e.getBoundingClientRect().height))})); if (J2.n !== 14 || J2.fait !== 1 || J2.h < 44) fail('les deux semaines ' + JSON.stringify(J2));
  await p.click('.jw button[data-v="2026-12-25"]'); await p.waitForTimeout(150);
  const ven = await J(() => ({t:document.querySelector('.jw+.jw-c')?.innerText || '', plan:planOf('2026-12-25').map(s => s.name), day:state.day || null}));
  if (!/Vendredi/.test(ven.t) || !ven.plan.length || !ven.plan.every(n => ven.t.includes(n)) || ven.day) fail('jour à venir ' + JSON.stringify(ven));
  await ov('le jour'); await p.screenshot({path:OUT + '1-jour.png'});
  await p.click('.jw button[data-v="2026-12-25"]'); await p.waitForTimeout(150); if (await p.locator('.jw+.jw-c').count()) fail('le jour à venir ne se referme pas'); await p.click('.daybtn'); await p.waitForTimeout(150); if (await p.locator('.jw').count()) fail('les deux semaines ne se referment pas');
  // 5.0 : le mot de la séance, la journée sur un fil (une étape par séance, la prochaine allumée), et la semaine en chiffres sous la date
  const K = await J(() => { const W = semWeek(), L = [...document.querySelectorAll('.jr-f .jr-row')]; return {plan:W.plan, ok:W.ok, n:document.querySelector('.hs-head .mot')?.textContent, fil:L.length, prevu:sessOn(today()).length, ici:L.filter(e => e.classList.contains('ici')).length, leg:document.querySelector('.daybtn small').textContent.replace(/\s/g, ' ')}; }); if (!K.n || K.prevu > 1 && (K.fil !== K.prevu || K.ici !== 1) || !K.leg.startsWith(`${K.ok} séance`) || !K.leg.includes(`sur ${K.plan} cette semaine`)) fail('le jour ' + JSON.stringify(K));
  if (!/Demain/.test(await J(() => document.querySelector('.jo-b .jw-c').innerText))) fail('demain absent');

  // 2. Séances : les sept jours, toutes les séances de la semaine par leur nom, ce qui est fait est coché
  await p.click('.tabbar [data-tab="seances"]'); await p.waitForTimeout(300);
  const S1 = await J(() => ({d:document.querySelectorAll('.sm-d').length, now:document.querySelector('.sm-d.now h3')?.innerText.replace(/\s+/g, ' '), n:document.querySelectorAll('.sm-d .sm-r').length, plan:ORDER.reduce((a, d) => a + dayIds(d).filter(i => !daily(i)).length, 0), ok:document.querySelectorAll('.sm-r.ok').length, txt:document.querySelector('.sm-n').textContent, h:Math.min(...[...document.querySelectorAll('.sm-r,.sm-l,.sm-b summary')].map(e => e.getBoundingClientRect().height)), coupe:[...document.querySelectorAll('.sm-r b')].some(e => e.scrollWidth > e.clientWidth + 1)}));
  console.log('semaine', JSON.stringify(S1)); if (S1.d !== 7 || S1.now?.toLowerCase() !== 'auj. 23' || S1.n !== S1.plan || S1.ok !== 1 || !/^1 séance faite sur/.test(S1.txt) || S1.h < 44 || S1.coupe) fail('la semaine ' + JSON.stringify(S1));
  await ov('séances'); await p.screenshot({path:OUT + '2-seances.png'});
  // une séance oubliée mardi : elle s'ouvre à mardi, puis le retour ramène à aujourd'hui
  await p.click('.sm-r[data-d="2026-12-22"]'); await p.waitForTimeout(250);
  if (await J(() => wday()) !== '2026-12-22' || !await p.locator('.daynote').count()) fail('séance d\'un jour passé : pas à sa date');
  await p.click('.back'); await p.waitForTimeout(250); if (await J(() => wday()) !== '2026-12-23' || await p.locator('.daynote').count()) fail('resté sur un jour passé');
  // par la barre du bas aussi
  await p.click('.sm-r[data-d="2026-12-22"]'); await p.waitForTimeout(200); await p.click('.tabbar [data-tab="jour"]'); await p.waitForTimeout(200);
  if (await J(() => wday()) !== '2026-12-23') fail('Le jour : resté sur un jour passé'); await J(() => go('seances')); await p.waitForTimeout(200);
  // un jour à venir : on regarde, rien n'est daté du futur
  await p.click('.sm-r[data-d="2026-12-25"]'); await p.waitForTimeout(200); if (await J(() => wday()) !== '2026-12-23') fail('séance à venir datée du futur');
  await J(() => go('seances')); await p.waitForTimeout(200);
  // toutes les séances restent accessibles, même hors de la semaine
  await p.click('.sm-all summary'); await p.waitForTimeout(150);
  const T = await J(() => [document.querySelectorAll('.sm-all .li').length, DB.order.length]); if (T[0] !== T[1]) fail('toutes les séances ' + T);

  // 3. Réglages : chaque ligne dit sa valeur, chaque page s'ouvre
  await J(() => go('profil')); await p.waitForTimeout(250);
  const R = await J(() => Object.fromEntries([...document.querySelectorAll('.pf-l .li')].map(e => [e.querySelector('b').textContent, e.querySelector('b+span').textContent])));
  if (!/24 ans · 173 cm/.test(R['Toi']) || !/cours à 19 h/.test(R['Niveau, horaires, bloc'].replace(/\s/g, ' ')) || R['Compétition'] !== 'Aucune date prévue' || R['Sauvegardes'] !== 'Jamais faite') fail('valeurs des réglages ' + JSON.stringify(R));
  await ov('profil'); await p.screenshot({path:OUT + '3-profil.png'});
  for (const s of await J(() => MENU.map(m => m[0]))) { await p.evaluate(z => go('profil', z), s); await p.waitForTimeout(120); await ov('profil/' + s); if (!await p.locator('#view h1').count()) fail('page vide : ' + s); }
  await p.evaluate(() => { go('profil'); go('profil', 'app'); }); await p.click('[data-act="pf-sound"][data-v="0"]'); await p.waitForTimeout(100); await p.click('.back'); await p.waitForTimeout(200);
  if (!/sons coupés/.test(await J(() => document.querySelector('.pf-l [data-sub="app"]').innerText))) fail('la valeur ne suit pas le réglage');

  // 4. PC : la semaine en sept colonnes, la liste des réglages à côté de la page
  const q = await open({viewport:{width:1440,height:900}});
  await q.evaluate(() => go('seances')); await q.waitForTimeout(300);
  const C = await q.evaluate(() => { const r = [...document.querySelectorAll('.sm-d')].map(e => e.getBoundingClientRect()); return {row:r.every((x, i) => Math.abs(x.top - r[0].top) < 20 && (!i || x.left > r[i - 1].left + 50)), /* aujourd'hui dépasse un peu */ coupe:[...document.querySelectorAll('.sm-r b')].some(e => e.scrollWidth > e.clientWidth + 1), w:document.documentElement.scrollWidth}; });
  if (!C.row || C.coupe || C.w > 1440) fail('semaine sur PC ' + JSON.stringify(C)); await q.screenshot({path:OUT + '4-pc-seances.png'});
  await q.evaluate(() => go('profil')); await q.waitForTimeout(200); if (!await q.locator('.pf-nav').count() || !await q.locator('.pf-main #pf-age').count()) fail('réglages sur PC : deux volets');
  await q.click('.pf-nav [data-sub="donnees"]'); await q.waitForTimeout(300);
  if (!await q.locator('.pf-main [data-act="export"]').count() || !await q.locator('.pf-nav [data-sub="donnees"][aria-current]').count()) fail('réglages sur PC : la page ne s\'ouvre pas à côté'); await q.screenshot({path:OUT + '5-pc-reglages.png'});
  for (const [t, s] of [['jour'], ['nutrition'], ['progres']]) { await q.evaluate(([t, s]) => go(t, s), [t, s || null]); await q.waitForTimeout(150); const o = await q.evaluate(() => Math.max(0, ...[...document.querySelectorAll('#view .card,#view svg.chart')].map(e => { const par = e.parentElement.getBoundingClientRect(); return e.getBoundingClientRect().right - par.right; }))); if (o > 2) fail('PC, dépasse dans ' + t + ' : ' + o); }
  console.log(errs.length ? errs.join('\n') : 'accueil OK'); process.exitCode = errs.length ? 1 : 0; await b.close();
})();
