// Motivation : semaines tenues d'affilée, jalons annoncés une fois, principe du jour
const { chromium, devices } = require('playwright');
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
  await p.evaluate(() => { const fill = (mon, ratio, upto) => { for (let i = 0; i < 7; i++) { const d = addDays(mon, i); if (upto && d >= upto) break; daySess(pd(d).getDay()).forEach((s, j) => { if (Math.random() > ratio && ratio < 1) return;
      if (s.type === "salle") DB.logs[logId(d, s.id)] = {kind:s.id, date:d, sets:{[s.ex[0].k]:[{kg:60, r:5, done:true}]}};
      else if (s.type === "combat") DB.logs[logId(d, s.id)] = {kind:s.id, date:d, rpe:7, minutes:90}; }); } };
    const mon = mondayOf(today()); fill(addDays(mon, -42), .3); for (let k = 5; k >= 1; k--) fill(addDays(mon, -7 * k), 1); fill(mon, 1, today()); DB.meta.miles = {}; persist(); render(); });
  await p.waitForTimeout(500);
  const st = await p.evaluate(() => ({s:weekStreak(), v:mileVals(), m:DB.meta.miles, pr:principe()[0]}));
  console.log('série', st.s.n, st.s.marks.join(''), JSON.stringify(st.s.cur), '| valeurs', JSON.stringify(st.v), '| jalons', Object.keys(st.m).join(','), '| principe', st.pr);
  if (st.s.n !== 5) fail('série attendue 5, reçu ' + st.s.n);
  if (!st.m.s50 || !st.m.t25 || !st.m.w4 || st.m.s100) fail('jalons faux');
  if (/Jalon/.test(await p.textContent('#toast').catch(() => ''))) fail('les jalons déjà acquis ne doivent pas s\'annoncer au premier passage');
  if (!await p.locator('.principe').count()) fail('principe absent');
  await p.locator('.principe').scrollIntoViewIfNeeded(); await p.screenshot({path:OUT + '0-principe.png'});
  // un nouveau jalon s'annonce
  await p.evaluate(() => { delete DB.meta.miles.s50; render(); }); await p.waitForTimeout(1700);
  const tt = await p.textContent('#toast').catch(() => ''); console.log('toast', tt); if (!/Jalon : 50 séances/.test(tt)) fail('jalon non annoncé');
  await p.evaluate(() => go("progres", null)); await p.waitForTimeout(400);
  await p.screenshot({path:OUT + '1-progres.png'}); await ov('progres');
  await p.locator('.miles').scrollIntoViewIfNeeded(); await p.waitForTimeout(200); await p.screenshot({path:OUT + '2-jalons.png'});
  console.log('errors', JSON.stringify(errs)); process.exitCode = errs.length ? 1 : 0; await b.close();
})();
