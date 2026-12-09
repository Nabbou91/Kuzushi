// La tour suit l'heure : nuit, aube, jour, soir (soleil réel à Paris), et la barre du haut prend la couleur du ciel
const { chromium, devices } = require('playwright');
const CS = process.env.CS || 'light', OUT = __dirname + '/shots/' + CS + '-H';
const v1 = {v:1, logs:{}, prof:{age:24, height:173, startW:71.4, blockStart:"2026-11-23", weights:{}}, meta:{onboarded:true, hideInstall:true}};
(async () => {
  const b = await chromium.launch(), errs = [], fail = m => errs.push('FAIL ' + m);
  const ctx = await b.newContext({ ...devices['iPhone 13'], viewport:{width:390,height:844}, deviceScaleFactor:1, colorScheme:CS, serviceWorkers:'block', timezoneId:'Europe/Paris' });
  await ctx.addInitScript(`sessionStorage.setItem('kz-intro','1'); if (!sessionStorage.getItem('i')) { sessionStorage.setItem('i','1'); localStorage.setItem('kuzushi.v1', ${JSON.stringify(JSON.stringify(v1))}); localStorage.setItem('kuzushi.bg', JSON.stringify({id:'yagura'})); }`);
  const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto((process.env.BASE || 'http://localhost:8791') + '/'); await p.waitForTimeout(500);
  const k = await p.evaluate(() => typeof BGK !== 'undefined' ? BGK : null); if (k !== 'kuzushi.bg') await p.evaluate(k => { localStorage.setItem(k, JSON.stringify({id:'yagura'})); bgMount(); }, k);
  // phases du soleil : décembre à Paris
  const ph = await p.evaluate(() => [[2, 0], [8, 15], [13, 0], [17, 0], [22, 0]].map(([h, m]) => { const d = new Date(2026, 11, 9, h, m); const e = sunAlt(d); return `${h}h${m || ''} ${e.toFixed(1)}°`; }));
  console.log('soleil', ph.join(' | '));
  const alt = await p.evaluate(() => [sunAlt(new Date(2026, 11, 9, 13)), sunAlt(new Date(2026, 5, 21, 14)), sunAlt(new Date(2026, 11, 9, 2))]);
  if (Math.abs(alt[0] - 18.5) > 3 || Math.abs(alt[1] - 64) > 3 || alt[2] > -40) fail('hauteur du soleil fausse ' + alt.map(a => a.toFixed(1)));
  for (const f of ['nuit', 'aube', 'jour', 'soir']) {
    await p.evaluate(f => { BGX.yph = f; applyTone(); }, f); await p.waitForTimeout(900);
    await p.evaluate(() => { document.body.classList.add('peeking'); }); await p.waitForTimeout(500);
    await p.screenshot({path:`${OUT}-${f}.png`});
    await p.evaluate(() => document.body.classList.remove('peeking'));
    const top = await p.evaluate(() => document.querySelector('meta[name="theme-color"]')?.content);
    console.log(f, 'barre', top);
  }
  await p.evaluate(() => { BGX.yph = 'jour'; go('jour', 'yagura'); }); await p.waitForTimeout(1500);
  await p.screenshot({path:`${OUT}-tour-jour.png`});
  console.log('errors', JSON.stringify(errs)); process.exitCode = errs.length ? 1 : 0; await b.close();
})();
