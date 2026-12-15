// Mes vidéos : liste, fiches par chapitre avec liens horodatés, « à tester au prochain cours » et résultat après le cours
const { chromium, devices } = require('playwright');
const CS = process.env.CS || 'light', OUT = __dirname + '/shots/' + CS + '-V';
const DORIAN = require('./fixtures/dorian-course.json');
const v1 = {v:1, logs:{}, prof:{age:24, height:173, startW:71.4, blockStart:"2026-11-23", weights:{}, courses:[DORIAN]}, meta:{onboarded:true, hideInstall:true}};
(async () => {
  const b = await chromium.launch(), errs = [], fail = m => errs.push('FAIL ' + m);
  const ctx = await b.newContext({ ...devices['iPhone 13'], viewport:{width:390,height:844}, deviceScaleFactor:1, colorScheme:CS, serviceWorkers:'block', timezoneId:'Europe/Paris' });
  await ctx.clock.install({time:new Date('2026-12-09T13:00:00+01:00')}); // mercredi, cours le soir
  await ctx.addInitScript(`sessionStorage.setItem('kz-intro','1'); if (!sessionStorage.getItem('i')) { sessionStorage.setItem('i','1'); localStorage.setItem('kuzushi.v1', ${JSON.stringify(JSON.stringify(v1))}); }`);
  const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  const ov = async n => { const sw = await p.evaluate(() => document.documentElement.scrollWidth); if (sw > 390) errs.push('OVERFLOW ' + n); };
  await p.goto((process.env.BASE || 'http://localhost:8791') + '/'); await p.waitForTimeout(500);
  await p.click('[data-act="tab"][data-tab="ecole"]'); await p.waitForTimeout(300); await ov('liste');
  await p.screenshot({path:OUT + '0-liste.png'});
  await p.click('[data-sub="video:olivarez-outside"]'); await p.waitForTimeout(300);
  const n = await p.locator('.vc').count(); console.log('fiches', n); if (n < 10) fail('fiches');
  await p.click('#vc7'); await p.waitForTimeout(400); await ov('fiche');
  // sans fichier : la seconde à laquelle avancer
  await p.click('.vc-d [data-act="fk-at"] >> nth=3'); await p.waitForTimeout(300);
  const sh = await p.textContent('.sheet h2'); console.log('sans fichier :', sh); if (!/Avance à 6:44/.test(sh)) fail('avance à');
  await p.evaluate(() => closeSheet()); await p.waitForTimeout(300);
  await p.screenshot({path:OUT + '1-fiche.png'});
  // avec le fichier : choisi une fois, gardé, lu dans l'app à la bonne seconde
  await p.locator('input[data-vfile="olivarez-outside"]').setInputFiles(__dirname + '/clip-test.webm'); await p.waitForTimeout(1200);
  if (!await p.locator('#vstudy video').count()) fail('lecteur de la fiche absent après le choix du fichier');
  await p.evaluate(() => go("ecole", "video:olivarez-outside")); await p.waitForTimeout(500);
  if (!/Vidéo sur ce téléphone/.test(await p.textContent('.vloc'))) fail('fichier non gardé');
  await p.evaluate(() => vAt('olivarez-outside', 30)); await p.waitForTimeout(1500);
  const ct = await p.evaluate(() => document.querySelector('#vplay video')?.currentTime); console.log('lecture à', ct);
  if (!(ct >= 27.5 && ct < 31)) fail('lecture à la bonne seconde');
  await p.screenshot({path:OUT + '3-lecteur.png'});
  await p.click('[data-act="vp-close"]'); await p.waitForTimeout(200);
  await p.reload(); await p.waitForTimeout(800); await p.evaluate(() => go("ecole", "video:olivarez-outside")); await p.waitForTimeout(1200);
  if (!/Vidéo sur ce téléphone/.test(await p.textContent('.vloc'))) fail('fichier perdu après rechargement');
  /* 2.73 : « À tester au prochain cours » est retiré ; le point à tenter reste écrit sur la fiche, sans bouton */
  await p.evaluate(() => { VIDEOS.find(v => v.id === 'olivarez-outside').ch[7].test = 'Underhook puis knee cut dès qu\'il pousse'; render(); });
  await p.click('#vc7'); await p.waitForTimeout(300);
  if (!/Underhook puis knee cut/.test(await p.evaluate(() => document.querySelector('#view').innerText)) || await p.locator('[data-act="vt-set"]').count()) fail('point à tenter sans bouton');
  console.log('errors', JSON.stringify(errs)); process.exitCode = errs.length ? 1 : 0; await b.close();
})();
