const { chromium, devices } = require('./pw');
const CS = process.env.CS || 'light', OUT = __dirname + '/shots/' + CS + '-S';
const v1 = {v:1, logs:{}, prof:{age:24, height:173, startW:71.4, blockStart:"2026-11-09", weights:{}}, meta:{onboarded:true, hideInstall:true}};
(async () => {
  const b = await chromium.launch(), errs = [];
  const ctx = await b.newContext({ ...devices['iPhone 13'], viewport:{width:390,height:844}, deviceScaleFactor:1, colorScheme:CS });
  await ctx.addInitScript(`sessionStorage.setItem('kz-intro','1'); if (!sessionStorage.getItem('i')) { sessionStorage.setItem('i','1'); localStorage.setItem('kuzushi.v1', ${JSON.stringify(JSON.stringify(v1))}); }`);
  const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  const ov = async n => { const sw = await p.evaluate(() => document.documentElement.scrollWidth); if (sw > 390) errs.push('OVERFLOW ' + n); };
  await p.goto((process.env.BASE || 'http://localhost:8791') + '/'); await p.waitForTimeout(500);
  await p.click('[data-act="tab"][data-tab="seances"]'); await p.evaluate(() => { document.querySelector('.sm-all').open = true; }); await p.click('.sm-all [data-act="open"][data-k="volume"]'); await p.waitForTimeout(150);
  // remplacement juste aujourd'hui du pendulum (exercice 2)
  await p.click('[data-act="toggle"][data-i="1"]'); await p.click('#ex1 [data-act="swap"]'); await p.waitForTimeout(150);
  await p.screenshot({path:OUT + '1-swap.png'}); await ov('swap');
  console.log('alts:', (await p.$$eval('[data-act="swap-go"] b', e => e.map(x => x.textContent))).join(', '));
  await p.click('[data-act="swap-go"] >> nth=0'); await p.waitForTimeout(150);
  console.log('today ex2:', await p.evaluate(() => exsToday(cs(), cur())[1].n), '| plan ex2:', await p.evaluate(() => cs().ex[1].n));
  // superséries : lier leg curl (3) + rowing (4)
  await p.click('[data-act="edit-mode"]'); await p.click('[data-act="ex-edit"][data-i="3"]'); await p.click('[data-act="ss-link"][data-i="3"]'); await p.waitForTimeout(100); await p.click('[data-act="ex-save"]'); await p.waitForTimeout(100);
  if (!/Supersérie avec/.test(await p.textContent('.ed-l'))) errs.push('FAIL la supersérie ne se lit pas dans la liste');
  await p.screenshot({path:OUT + '2-edit.png', fullPage:true}); await ov('edit');
  await p.click('[data-act="edit-done"]'); await p.waitForTimeout(100);
  await p.click('[data-act="toggle"][data-i="3"]'); await p.waitForTimeout(100);
  await p.click('#ex3 [data-act="d-step"][data-f="kg"][data-d="1"]'); await p.click('#ex3 [data-act="log"][data-v="2"]'); await p.waitForTimeout(150);
  console.log('after A1 → open', await p.evaluate(() => state.open), 'timer', await p.textContent('#timer .tn'), await p.textContent('#timer .tl'));
  await p.click('#ex4 [data-act="d-step"][data-f="kg"][data-d="1"]'); await p.click('#ex4 [data-act="log"][data-v="2"]'); await p.waitForTimeout(150);
  console.log('after A2 → open', await p.evaluate(() => state.open), 'timer', await p.textContent('#timer .tn'));
  await p.screenshot({path:OUT + '3-salle.png', fullPage:true}); await ov('salle');
  // express
  await p.click('.sl-set summary'); await p.click('[data-act="express"][data-v="1"]'); await p.waitForTimeout(150);
  console.log('express:', await p.evaluate(() => exsToday(cs(), cur()).map(e => e.n + ' ' + e.s + 'x').join(', ')));
  await p.screenshot({path:OUT + '4-express.png'}); await ov('express');
  console.log('errors', JSON.stringify(errs)); process.exitCode = errs.length ? 1 : 0; await b.close();
})();
