// Fonds animés : choix d'une scène, image perso, lisibilité
const { chromium, devices } = require('playwright');
const CS = process.env.CS || 'light', OUT = __dirname + '/shots/' + CS + '-F';
const v1 = {v:1, logs:{}, prof:{age:24, height:173, startW:71.4, blockStart:"2026-11-23", weights:{}}, meta:{onboarded:true, hideInstall:true}};
(async () => {
  const b = await chromium.launch(), errs = [];
  const ctx = await b.newContext({ ...devices['iPhone 13'], viewport:{width:390,height:844}, deviceScaleFactor:1, colorScheme:CS, serviceWorkers:'block' });
  await ctx.addInitScript(`sessionStorage.setItem('kz-intro','1'); if (!sessionStorage.getItem('i')) { sessionStorage.setItem('i','1'); localStorage.setItem('kuzushi.v1', ${JSON.stringify(JSON.stringify(v1))}); }`);
  const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  const ov = async n => { const sw = await p.evaluate(() => document.documentElement.scrollWidth); if (sw > 390) errs.push('OVERFLOW ' + n); };
  await p.goto((process.env.BASE || 'http://localhost:8791') + '/'); await p.waitForTimeout(500);
  await p.click('[data-act="tab"][data-tab="profil"]'); await p.click('[data-act="go"][data-sub="fond"]'); await p.waitForTimeout(400);
  await p.screenshot({path:OUT + '0-choix.png', fullPage:true}); await ov('choix');
  const ids = await p.evaluate(() => Object.keys(SCENES));
  for (const id of ids) {
    await p.click('[data-act="tab"][data-tab="profil"]'); await p.click('[data-act="go"][data-sub="fond"]'); await p.click(`[data-act="bg-set"][data-v="${id}"]`);
    await p.click('[data-act="tab"][data-tab="jour"]'); await p.waitForTimeout(1600); await p.screenshot({path:OUT + '1-' + id + '.png'});
  }
  console.log('scenes ok:', ids.length, '| tone', await p.evaluate(() => document.body.className));
  await p.click('[data-act="tab"][data-tab="profil"]'); await p.click('[data-act="go"][data-sub="fond"]');
  await p.setInputFiles('#bgIn', __dirname + '/fond-test.jpg'); await p.waitForTimeout(800);
  await p.click('[data-act="bg-fx"][data-v="etoiles"]'); await p.waitForTimeout(300);
  console.log('image set:', await p.evaluate(() => bgPrefs().id + ' ' + Math.round(bgPrefs().img.length / 1024) + ' Ko ' + bgPrefs().fx));
  await p.click('[data-act="tab"][data-tab="jour"]'); await p.waitForTimeout(1500); await p.screenshot({path:OUT + '2-image.png'});
  await p.click('[data-act="tab"][data-tab="seances"]'); await p.click('[data-act="open"][data-k="puissance"]'); await p.waitForTimeout(300);
  console.log('focus:', await p.evaluate(() => document.body.classList.contains('bg-focus') && BGX.slow));
  const fps = await p.evaluate(() => new Promise(r => { let n = 0; const t0 = performance.now(); const f = () => { n++; if (performance.now() - t0 < 1000) requestAnimationFrame(f); else r(n); }; requestAnimationFrame(f); }));
  console.log('raf/s', fps);
  await p.click('[data-act="tab"][data-tab="profil"]'); await p.click('[data-act="go"][data-sub="fond"]'); await p.click('[data-act="bg-set"][data-v="aucun"]'); await p.waitForTimeout(200);
  console.log('off:', await p.evaluate(() => !document.querySelector('canvas.bgc') && !document.body.classList.contains('bg-on')));
  console.log('errors', JSON.stringify(errs)); process.exitCode = errs.length ? 1 : 0; await b.close();
})();
