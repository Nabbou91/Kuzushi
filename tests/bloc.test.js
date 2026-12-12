// 2.58.1 : le bloc de 12 semaines repart tout seul (sinon plus de décharge après la semaine 12) ; le mode reprise ne vaut que pour le premier bloc
const { chromium, devices } = require('playwright');
const CS = process.env.CS || 'light';
const v2 = {v:2, prof:{age:24, height:173, startW:71.4, blockStart:"2026-06-01", reprise:true, weights:{}}, sessions:{}, meta:{onboarded:true, hideInstall:true}};
(async () => {
  const b = await chromium.launch(), errs = [], fail = m => errs.push('FAIL ' + m);
  const ctx = await b.newContext({ ...devices['iPhone 13'], viewport:{width:390,height:844}, deviceScaleFactor:1, colorScheme:CS, serviceWorkers:'block', timezoneId:'Europe/Paris' });
  await ctx.clock.setSystemTime(new Date('2026-12-09T10:00:00+01:00'));
  await ctx.addInitScript(`sessionStorage.setItem('kz-intro','1'); if (!sessionStorage.getItem('i')) { sessionStorage.setItem('i','1'); localStorage.setItem('kuzushi.v1', ${JSON.stringify(JSON.stringify(v2))}); }`);
  const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto((process.env.BASE || 'http://localhost:8791') + '/'); await p.waitForTimeout(800);
  /* bloc commencé le 1er juin : le 9 décembre, 27 semaines plus tard → 3e bloc (depuis le 16 novembre), semaine 4 */
  const R = await p.evaluate(() => ({w:blockWeek(), n:blockN(), st:blockStart(), rep:reprise(), inr:inReprise(),
    w7:blockWeek("2026-07-13"), dl7:modifiers({date:"2026-07-13"}).deload, w19:blockWeek("2026-10-05"), dl19:modifiers({date:"2026-10-05"}).deload, w13:blockWeek("2026-08-24"),
    first:blockWeek("2026-06-08"), before:blockWeek("2026-05-25")}));
  console.log('bloc', JSON.stringify(R));
  if (R.n !== 2 || R.w !== 4 || R.st !== '2026-11-16') fail('bloc en cours ' + JSON.stringify(R));
  if (R.w7 !== 7 || !R.dl7 || R.w19 !== 7 || !R.dl19 || R.w13 !== 1) fail('décharge à chaque bloc ' + JSON.stringify(R));
  if (R.rep || R.inr) fail('mode reprise seulement pour le premier bloc');
  if (R.first !== 2 || R.before !== 0) fail('premier bloc ' + JSON.stringify(R));
  console.log(errs.length ? errs.join('\n') : 'bloc OK'); await b.close(); process.exitCode = errs.length ? 1 : 0;
})();
