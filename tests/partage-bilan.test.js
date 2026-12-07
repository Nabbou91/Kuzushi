const { chromium, devices } = require('playwright');
const CS = process.env.CS || 'light', OUT = __dirname + '/shots/' + CS + '-P';
const v1 = {v:1, logs:{"2026-12-01_grappling":{kind:"grappling",date:"2026-12-01",rpe:7,minutes:90}}, prof:{age:24, height:173, startW:71.4, blockStart:"2026-11-09", weights:{}}, meta:{onboarded:true, hideInstall:true}};
(async () => {
  const b = await chromium.launch(), errs = [];
  const ctx = await b.newContext({ ...devices['iPhone 13'], viewport:{width:390,height:844}, deviceScaleFactor:1, colorScheme:CS });
  await ctx.addInitScript(`sessionStorage.setItem('kz-intro','1'); if (!sessionStorage.getItem('i')) { sessionStorage.setItem('i','1'); localStorage.setItem('kuzushi.v1', ${JSON.stringify(JSON.stringify(v1))}); }`);
  const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  const ov = async n => { const sw = await p.evaluate(() => document.documentElement.scrollWidth); if (sw > 390) errs.push('OVERFLOW ' + n); };
  await p.goto((process.env.BASE || 'http://localhost:8791') + '/'); await p.waitForTimeout(500);
  const url = await p.evaluate(() => shareUrl([S("volume")]));
  console.log('share url length', url.length);
  // douleur + routine de prévention
  await p.click('[data-act="pain-new"]'); await p.click('[data-act="pain-zone"][data-v="cou"] >> nth=0'); await p.click('[data-act="pain-lv"][data-v="4"]'); await p.click('[data-act="pain-save"]'); await p.waitForTimeout(150);
  await p.click('[data-act="routine"][data-k="prev_cou"]'); await p.waitForTimeout(300); await p.screenshot({path:OUT + '1-routine.png'}); await p.click('#runner [data-act="run-close"] >> nth=0');
  await p.click('[data-act="tab"][data-tab="seances"]'); await p.waitForTimeout(100); await p.screenshot({path:OUT + '2-seances.png', fullPage:true}); await ov('seances');
  await p.click('[data-act="coach"]').catch(() => {}); await p.click('[data-act="tab"][data-tab="jour"]'); await p.click('[data-act="coach"]'); await p.click('[data-act="coach-preset"] >> nth=0');
  console.log('preset:', await p.inputValue('#coachq')); await p.click('[data-act="close-sheet"]');
  await p.click('[data-act="tab"][data-tab="progres"]'); await p.click('[data-act="month"]'); await p.waitForTimeout(200); await p.screenshot({path:OUT + '3-mois.png'}); await ov('mois');
  console.log('report:', (await p.evaluate(() => reportText(monthReport(0)))).split('\n')[1]);
  // ouverture d'un lien partagé chez un nouvel utilisateur déjà configuré
  const p2 = await ctx.newPage(); p2.on('pageerror', e => errs.push('P2 ' + e.message));
  await p2.goto(url.replace(/^https?:\/\/[^/]+/, (process.env.BASE || 'http://localhost:8791') + '')); await p2.waitForTimeout(500);
  await p2.screenshot({path:OUT + '4-import.png'});
  await p2.click('[data-act="share-import"]'); await p2.waitForTimeout(200);
  console.log('after import salle:', await p2.evaluate(() => sessions("salle").map(s => s.name).join(', ')), '| hash', await p2.evaluate(() => location.hash));
  console.log('errors', JSON.stringify(errs)); process.exitCode = errs.length ? 1 : 0; process.exitCode = errs.length ? 1 : 0; await b.close();
})();
