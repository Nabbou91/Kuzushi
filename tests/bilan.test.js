// Bilan du dimanche : carte le dimanche à 17 h, écran, propositions (calories, semaine légère), application le lundi suivant
const { chromium, devices } = require('playwright');
const CS = process.env.CS || 'light', OUT = __dirname + '/shots/' + CS + '-B';
const v1 = {v:1, logs:{}, prof:{age:24, height:173, startW:71.4, blockStart:"2026-11-23", weights:{}}, meta:{onboarded:true, hideInstall:true}};
(async () => {
  const b = await chromium.launch(), errs = [], fail = m => errs.push('FAIL ' + m);
  const ctx = await b.newContext({ ...devices['iPhone 13'], viewport:{width:390,height:844}, deviceScaleFactor:1, colorScheme:CS, serviceWorkers:'block', timezoneId:'Europe/Paris' });
  await ctx.clock.install({time:new Date('2026-12-06T17:10:00+01:00')});
  await ctx.addInitScript(`sessionStorage.setItem('kz-intro','1'); if (!sessionStorage.getItem('i')) { sessionStorage.setItem('i','1'); localStorage.setItem('kuzushi.v1', ${JSON.stringify(JSON.stringify(v1))}); }`);
  const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  const ov = async n => { const sw = await p.evaluate(() => document.documentElement.scrollWidth); if (sw > 390) errs.push('OVERFLOW ' + n); };
  await p.goto((process.env.BASE || 'http://localhost:8791') + '/'); await p.waitForTimeout(400); await p.evaluate(() => { P().jourHide = []; render(); }); /* 2.98 : ces cartes sont masquées par défaut */
  // 3 semaines normales, puis une semaine fatiguée avec des nuits courtes ; le poids stagne (prise de masse)
  await p.evaluate(() => { for (let i = 7; i <= 27; i++) DB.checkins[addDays(today(), -i)] = {sleepH:7.5, fresh:4, energy:4, stress:4};
    for (let i = 0; i <= 6; i++) DB.checkins[addDays(today(), -i)] = {sleepH:6, fresh:3, energy:3, stress:3};
    for (let i = 0; i <= 13; i++) P().weights[addDays(today(), -i)] = 72.0 + (i % 2) * .1;
    persist(); render(); });
  await p.waitForTimeout(300);
  if (!await p.locator('.yg-bil').count()) fail('carte du bilan absente le dimanche à 17 h');
  await p.screenshot({path:OUT + '0-jour.png'});
  await p.click('.yg-bil'); await p.waitForTimeout(500);
  if (!await p.locator('.yg-pb').count()) fail('écran bilan absent');
  const props = await p.evaluate(() => bilanProps().map(x => x.id)); console.log('propositions', props.join(' '));
  for (const k of ['light', 'kcal', 'sleep']) if (!props.includes(k)) fail('proposition manquante ' + k);
  await p.screenshot({path:OUT + '1-bilan.png', fullPage:true}); await ov('bilan');
  await p.click('[data-act="bil-ok"][data-v="kcal"]'); await p.waitForTimeout(200);
  await p.click('[data-act="bil-ok"][data-v="light"]'); await p.waitForTimeout(200);
  await p.click('[data-act="bil-no"][data-v="sleep"]'); await p.waitForTimeout(200);
  const r = await p.evaluate(() => ({adj:P().kcalAdj, light:YG().light, acc:YG().bilans[bilanMon()].acc, log:YG().log[0]?.t}));
  console.log('appliqué', JSON.stringify(r));
  if (r.adj !== 150) fail('calories non ajustées');
  if (!r.light || r.light.from !== '2026-12-07') fail('semaine légère absente');
  if (!/Bilan du dimanche/.test(r.log || '')) fail('journal sans le bilan');
  if (await p.locator('.yg-tag').count() !== 3) fail('réponses non affichées');
  await p.screenshot({path:OUT + '2-reponses.png', fullPage:true});
  // la carte disparaît une fois vue
  await p.click('.yg-back2'); await p.waitForTimeout(300);
  if (await p.locator('.yg-bil').count()) fail('carte encore là après lecture');
  // lundi : la salle a une série de moins, charges gardées
  await p.clock.setSystemTime(new Date('2026-12-07T09:00:00+01:00')); await p.reload(); await p.waitForTimeout(500);
  const gym = await p.evaluate(() => { const s = ORDER.flatMap(d => daySess(d)).find(x => x.type === "salle"); state.sel = s.id; const c = cur(), ex = s.ex[0]; return {g:ygGym(s.id), forme:c.forme, n:setsToday(ex, c), s:ex.s, f:modifiers(c).f}; });
  console.log('lundi salle', JSON.stringify(gym));
  if (gym.g !== 'fatigue' || gym.n !== Math.max(2, gym.s - 1) || gym.f !== 1) fail('semaine légère non appliquée');
  console.log('errors', JSON.stringify(errs)); process.exitCode = errs.length ? 1 : 0; await b.close();
})();
