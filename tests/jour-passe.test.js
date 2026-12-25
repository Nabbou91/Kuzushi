// Saisie d'un jour passé : mardi 00 h 30, on note la séance oubliée de lundi
const { chromium, devices } = require('playwright');
const CS = process.env.CS || 'light', OUT = __dirname + '/shots/' + CS + '-J';
const v1 = {v:1, logs:{}, prof:{age:24, height:173, startW:71.4, blockStart:"2026-11-23", weights:{}}, meta:{onboarded:true, hideInstall:true}};
(async () => {
  const b = await chromium.launch(), errs = [], fail = m => errs.push('FAIL ' + m);
  const ctx = await b.newContext({ ...devices['iPhone 13'], viewport:{width:390,height:844}, deviceScaleFactor:1, colorScheme:CS, serviceWorkers:'block', timezoneId:'Europe/Paris' });
  await ctx.clock.setSystemTime(new Date('2026-12-08T00:30:00+01:00'));
  await ctx.addInitScript(`sessionStorage.setItem('kz-intro','1'); if (!sessionStorage.getItem('i')) { sessionStorage.setItem('i','1'); localStorage.setItem('kuzushi.v1', ${JSON.stringify(JSON.stringify(v1))}); }`);
  const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  const ov = async n => { const sw = await p.evaluate(() => document.documentElement.scrollWidth); if (sw > 390) errs.push('OVERFLOW ' + n); };
  await p.goto((process.env.BASE || 'http://localhost:8791') + '/'); await p.waitForTimeout(500);
  if (await p.evaluate(() => today()) !== '2026-12-08') fail('horloge');
  await p.click('[data-act="day-pick"]'); await p.waitForTimeout(200);
  await p.screenshot({path:OUT + '0-choix.png'}); await ov('choix');
  if (await p.locator('.daystrip button').count() !== 7) fail('7 jours');
  await p.click('.daystrip [data-v="2026-12-07"]'); await p.waitForTimeout(300);
  const h1 = await p.textContent('.top h1'); if (h1.trim() !== 'Hier') fail('titre ' + h1);
  if (!await p.locator('.daynote').count()) fail('bandeau jour');
  if (!await p.locator('[data-act="open"][data-k="puissance"]').count()) fail('séance du lundi absente');
  await p.screenshot({path:OUT + '1-hier.png', fullPage:true}); await ov('hier');
  // séance de salle du lundi
  await p.click('[data-act="open"][data-k="puissance"]'); await p.waitForTimeout(300);
  if (!await p.locator('.daynote').count()) fail('bandeau séance');
  if (!await p.locator('.quick').count()) fail('jour passé : saisie après coup attendue par défaut');
  await p.click('.sl-set summary'); await p.click('[data-act="q-mode"][data-v="0"]'); await p.waitForTimeout(200); await p.click('#ex0 .exh').catch(() => {}); await p.waitForTimeout(150);
  if (!await p.locator('#ex0 [data-act="log"][data-v="3"]').count()) await p.click('#ex0 .exh');
  await p.click('#ex0 [data-act="log"][data-v="3"]'); await p.waitForTimeout(200);
  await p.screenshot({path:OUT + '2-salle.png'}); await ov('salle');
  // tapis du lundi
  await p.click('[data-act="tab"][data-tab="jour"]'); await p.click('[data-act="open"][data-k="grappling"]'); await p.waitForTimeout(200);
  await p.click('details[data-k="matd"] summary'); await p.click('[data-act="rpe"][data-v="6"]'); await p.waitForTimeout(150);
  await p.screenshot({path:OUT + '3-tapis.png'});
  // pesée d'hier
  await p.click('[data-act="tab"][data-tab="jour"]'); await p.evaluate(() => { P().jourHide = []; persist(); render(); }); await p.waitForTimeout(150);
  await p.fill('#wIn', '71.2'); await p.click('[data-act="w-save"]'); await p.waitForTimeout(150);
  const st = await p.evaluate(() => ({keys:Object.keys(DB.logs).sort(), w:P().weights}));
  console.log('logs', st.keys.join(' '), '| poids', JSON.stringify(st.w));
  if (!st.keys.includes('2026-12-07_puissance') || !st.keys.includes('2026-12-07_grappling')) fail('logs pas à lundi');
  if (st.keys.some(k => k.startsWith('2026-12-08'))) fail('log écrit à mardi');
  if (st.w['2026-12-07'] !== 71.2) fail('pesée pas à lundi');
  // retour à aujourd'hui
  await p.click('.daynote [data-act="day-set"]'); await p.waitForTimeout(200);
  if ((await p.textContent('.top h1')).trim() !== "Aujourd'hui" || await p.locator('.daynote').count()) fail('retour aujourd\'hui');
  if (await p.evaluate(() => sessDone(S("grappling")))) fail('mardi marqué fait');
  await p.screenshot({path:OUT + '4-retour.png'});
  // un jour futur est refusé
  await p.evaluate(() => { state.day = "2026-12-10"; render(); });
  if (await p.evaluate(() => wday()) !== '2026-12-08') fail('futur accepté');
  console.log('kcal lun/jeu/moy', await p.evaluate(() => [kcalFor(1), kcalFor(4), Math.round(bmr() * 1.35 + weekAvgEx() + goalDelta())].join(' ')));
  console.log('errors', JSON.stringify(errs)); process.exitCode = errs.length ? 1 : 0; await b.close();
})();
