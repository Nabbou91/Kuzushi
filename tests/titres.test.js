// 2.53 — Titres et vitrine : trophées gagnés avec les vraies données, rang japonais, message quand un trophée tombe
const { chromium, devices } = require('playwright'); const fs = require('fs');
const CS = process.env.CS || 'light', OUT = __dirname + '/shots/' + CS + '-T53';
const src = fs.readFileSync(__dirname + '/parcours.test.js', 'utf8').replace(/\r\n/g, '\n'), v1 = eval('(' + src.slice(src.indexOf('const v1 = ') + 11, src.indexOf(';\nconst PROG')) + ')');
(async () => {
  const b = await chromium.launch(), errs = [], fail = m => errs.push('FAIL ' + m);
  const ctx = await b.newContext({ ...devices['iPhone 13'], viewport:{width:390,height:844}, deviceScaleFactor:1, colorScheme:CS, serviceWorkers:'block', timezoneId:'Europe/Paris' });
  await ctx.addInitScript(`sessionStorage.setItem('kz-intro','1'); if (!sessionStorage.getItem('i')) { sessionStorage.setItem('i','1'); localStorage.setItem('kuzushi.v1', ${JSON.stringify(JSON.stringify(v1))}); }`);
  const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto((process.env.BASE || 'http://localhost:8791') + '/'); await p.waitForTimeout(1500);
  await p.evaluate(() => { if (typeof BGX !== 'undefined') BGX.hold = true; });
  const S0 = await p.evaluate(() => ({s:trophStats(), got:Object.keys(trophGot())}));
  console.log('stats', JSON.stringify(S0));
  if (S0.s.sess >= 1 && !S0.got.includes('premier')) fail('« Premier pas » non gagné malgré des séances');
  // la vitrine du profil
  await p.click('[data-act="me"]'); await p.waitForTimeout(400);
  const V = await p.evaluate(() => ({n:document.querySelectorAll('.pv-t').length, on:document.querySelectorAll('.pv-t.on').length, rank:document.querySelector('.pv-jp')?.textContent}));
  console.log('vitrine', JSON.stringify(V)); if (V.n !== 14 || V.on !== S0.got.length || !V.rank) fail('vitrine ' + JSON.stringify(V));
  await p.screenshot({path:OUT + '0-vitrine.png'});
  // un nouveau trophée : 20 pesées → « Régulier », avec un message
  await p.evaluate(() => { for (let i = 0; i < 25; i++) P().weights[addDays(today(), -i)] = 71; persist(); trophCheck(true); });
  await p.waitForTimeout(300);
  const t = await p.evaluate(() => ({got:!!trophGot().pesee, toast:document.getElementById('toast')?.textContent || ''}));
  console.log('nouveau', JSON.stringify(t)); if (!t.got || !/Régulier|vitrine/.test(t.toast)) fail('trophée « Régulier » ' + JSON.stringify(t));
  // toucher un trophée l'explique
  await p.evaluate(() => { document.getElementById('toast')?.remove(); render(); }); await p.click('.pv-t[data-k="tapis100"]'); await p.waitForTimeout(200);
  if (!/100 heures/.test(await p.evaluate(() => document.getElementById('toast')?.textContent || ''))) fail('explication du trophée');
  const sw = await p.evaluate(() => document.documentElement.scrollWidth); if (sw > 390) fail('débordement');
  console.log('errors', JSON.stringify(errs)); process.exitCode = errs.length ? 1 : 0; await b.close();
})();
