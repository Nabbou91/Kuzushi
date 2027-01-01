const { chromium, devices } = require('./pw');
const CS = process.env.CS || 'light', OUT = __dirname + '/shots/' + CS + '-L';
const logs = {}; const add = (d, k, o) => logs[d + '_' + k] = {kind:k, date:d, ...o};
const day = n => { const x = new Date(); x.setDate(x.getDate() - n); return x.toISOString().slice(0, 10); };
for (let n = 1; n <= 30; n++) { const dw = new Date(Date.now() - n*864e5).getDay();
  if ([1,3,5].includes(dw)) add(day(n), 'puissance', {forme:'normal', sets:{'squat-high-bar':[{kg:80,r:8,rir:2,done:true,t:Date.now()-n*864e5},{kg:80,r:8,rir:2,done:true,t:Date.now()-n*864e5+40*6e4}]}});
  if ([1,2,3,5].includes(dw)) add(day(n), 'grappling', {rpe: n < 7 ? 9 : 6, minutes: n < 7 ? 120 : 90});
}
const v1 = {v:1, logs, prof:{age:24, height:173, startW:71.4, blockStart:"2026-11-09", reprise:false, weights:{}}, meta:{onboarded:true, hideInstall:true}};
(async () => {
  const b = await chromium.launch(), errs = [];
  const ctx = await b.newContext({ ...devices['iPhone 13'], viewport:{width:390,height:844}, deviceScaleFactor:1, colorScheme:CS });
  await ctx.addInitScript(`sessionStorage.setItem('kz-intro','1'); if (!sessionStorage.getItem('i')) { sessionStorage.setItem('i','1'); localStorage.setItem('kuzushi.v1', ${JSON.stringify(JSON.stringify(v1))}); }`);
  const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  const ov = async n => { const sw = await p.evaluate(() => document.documentElement.scrollWidth); if (sw > 390) errs.push('OVERFLOW ' + n); };
  await p.goto((process.env.BASE || 'http://localhost:8791') + '/'); await p.waitForTimeout(600);
  await p.evaluate(() => { P().jourHide = []; persist(); render(); }); await p.waitForTimeout(150);
  await p.screenshot({path:OUT + '1-jour-avant.png'});
  for (const [f, v] of [['sleepH',5.5],['forme',3]]) await p.click(`[data-act="ck"][data-f="${f}"][data-v="${v}"]`);
  await p.click('[data-act="ck-edit"]'); await p.click('[data-act="ck"][data-f="forme"][data-v="2"]');
  /* 6.2 : la carte s'efface une fois remplie ; il reste une ligne sous la date, qui la rouvre */
  if (await p.locator('.ck-grid').count() || !/^Forme \d,\d, sommeil 5 h 30$/.test(await p.textContent('.ck-l1'))) errs.push('FAIL la carte du matin cache encore l\'image : ' + await p.textContent('.ck-l1')); await p.click('[data-act="ck-edit"]');
  const touche = (z, i = 0, v = 'f') => p.evaluate(([z, i, v]) => { const g = document.querySelector(`.sheet .co-g[data-vue="${v}"]`), r = g.getBoundingClientRect(), c = coFig(v), [x, y] = c.z[z][i]; return [r.left + x / c.w * r.width, r.top + y / c.h * r.height]; }, [z, i, v]).then(q => p.mouse.click(...q)); /* 4.9 : le doigt sur la silhouette */
  await p.click('[data-act="pain-new"]'); await p.waitForTimeout(450);
  await touche('genou'); if (await p.textContent('#pz-n') !== 'Genou droit') errs.push('FAIL le genou touché : ' + await p.textContent('#pz-n')); await p.click('[data-act="pain-side"][data-v="gauche"]'); await p.click('[data-act="pain-lv"][data-v="6"]');
  await p.screenshot({path:OUT + '2-douleur.png'}); await ov('douleur');
  await p.click('[data-act="pain-save"]'); await p.waitForTimeout(200);
  await p.screenshot({path:OUT + '3-jour.png', fullPage:true}); await ov('jour');
  console.log('load', await p.evaluate(() => { const l = loadStats(); return [Math.round(l.acute), Math.round(l.chronic), l.ratio && l.ratio.toFixed(2), l.zone].join(' '); }));
  await p.click('[data-act="tab"][data-tab="seances"]'); await p.evaluate(() => { document.querySelector('.sm-all').open = true; }); await p.click('.sm-all [data-act="open"][data-k="puissance"]'); await p.waitForTimeout(150);
  await p.click('[data-act="toggle"][data-i="1"]'); await p.waitForTimeout(150);
  console.log('forme:', await p.evaluate(() => cur().forme), '| squat why:', (await p.textContent('#ex1 .why')).trim());
  await p.screenshot({path:OUT + '4-salle.png', fullPage:true}); await ov('salle');
  await p.evaluate(() => go('progres')); await p.waitForTimeout(150);
  await p.screenshot({path:OUT + '5-progres.png'}); await ov('progres');
  console.log('errors', JSON.stringify(errs)); process.exitCode = errs.length ? 1 : 0; await b.close();
})();
