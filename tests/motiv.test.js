// Régularité : semaines tenues d'affilée ; plus de jalons ni de principe du jour
const { chromium, devices } = require('./pw');
const CS = process.env.CS || 'light', OUT = __dirname + '/shots/' + CS + '-M';
const v1 = {v:1, logs:{}, prof:{age:24, height:173, startW:71.4, blockStart:"2026-11-23", weights:{}}, meta:{onboarded:true, hideInstall:true}};
(async () => {
  const b = await chromium.launch(), errs = [], fail = m => errs.push('FAIL ' + m);
  const ctx = await b.newContext({ ...devices['iPhone 13'], viewport:{width:390,height:844}, deviceScaleFactor:1, colorScheme:CS, serviceWorkers:'block', timezoneId:'Europe/Paris' });
  await ctx.clock.install({time:new Date('2026-12-09T08:30:00+01:00')});
  await ctx.addInitScript(`sessionStorage.setItem('kz-intro','1'); if (!sessionStorage.getItem('i')) { sessionStorage.setItem('i','1'); localStorage.setItem('kuzushi.v1', ${JSON.stringify(JSON.stringify(v1))}); }`);
  const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  const ov = async n => { const sw = await p.evaluate(() => document.documentElement.scrollWidth); if (sw > 390) errs.push('OVERFLOW ' + n); };
  await p.goto((process.env.BASE || 'http://localhost:8791') + '/'); await p.waitForTimeout(400);
  // 5 semaines complètes, une semaine à moitié avant (non tenue), puis la semaine en cours : lundi et mardi faits
  await p.evaluate(() => { let k = 0; const fill = (mon, ratio, upto) => { for (let i = 0; i < 7; i++) { const d = addDays(mon, i); if (upto && d >= upto) break; daySess(pd(d).getDay()).forEach((s, j) => { if (ratio < 1 && k++ % 10 >= ratio * 10) return; /* trois séances sur dix, toujours les mêmes : au hasard, la semaine était parfois tenue */
      if (s.type === "salle") DB.logs[logId(d, s.id)] = {kind:s.id, date:d, sets:{[s.ex[0].k]:[{kg:60, r:5, done:true}]}};
      else if (s.type === "combat") DB.logs[logId(d, s.id)] = {kind:s.id, date:d, rpe:7, minutes:90}; }); } };
    const mon = mondayOf(today()); fill(addDays(mon, -42), .3); for (let k = 5; k >= 1; k--) fill(addDays(mon, -7 * k), 1); fill(mon, 1, today()); DB.meta.miles = {}; persist(); render(); });
  await p.waitForTimeout(500);
  const st = await p.evaluate(() => weekStreak());
  console.log('série', st.n, st.marks.join(''), JSON.stringify(st.cur));
  if (st.n !== 5) fail('série attendue 5, reçu ' + st.n);
  if (await p.locator('.principe, .tips').count()) fail('principe ou conseils du jour encore affichés');
  await p.evaluate(() => go("progres", null)); await p.waitForTimeout(400);
  if (!await p.locator('.streak').count()) fail('carte des semaines tenues absente');
  if (await p.locator('.miles').count()) fail('jalons encore affichés');
  await p.screenshot({path:OUT + '1-progres.png'}); await ov('progres');
  console.log('errors', JSON.stringify(errs)); process.exitCode = errs.length ? 1 : 0; await b.close();
})();
