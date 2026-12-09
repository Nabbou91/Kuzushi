// Révision du jour : file des fiches dues, question tirée de la fiche, réponse révélée, intervalles, reprise, bilan, mémorisation sur la fiche
const { chromium, devices } = require('playwright');
const CS = process.env.CS || 'light', OUT = __dirname + '/shots/' + CS + '-R';
const v1 = {v:1, logs:{}, prof:{age:24, height:173, startW:71.4, blockStart:"2026-11-23", weights:{}}, meta:{onboarded:true, hideInstall:true}};
(async () => {
  const b = await chromium.launch(), errs = [], fail = m => errs.push('FAIL ' + m);
  const ctx = await b.newContext({ ...devices['iPhone 13'], viewport:{width:390,height:844}, deviceScaleFactor:1, colorScheme:CS, serviceWorkers:'block', timezoneId:'Europe/Paris' });
  await ctx.clock.install({time:new Date('2026-12-10T09:00:00+01:00')});
  await ctx.addInitScript(`sessionStorage.setItem('kz-intro','1'); if (!sessionStorage.getItem('i')) { sessionStorage.setItem('i','1'); localStorage.setItem('kuzushi.v1', ${JSON.stringify(JSON.stringify(v1))}); }`);
  const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  const ov = async n => { const sw = await p.evaluate(() => document.documentElement.scrollWidth); if (sw > 390) errs.push('OVERFLOW ' + n); };
  const shot = async (o, el) => { try { await (el ? p.locator(el).screenshot({...o, timeout:15000}) : p.screenshot({...o, timeout:15000})); } catch (e) { console.log('capture ignorée'); } };
  await p.goto((process.env.BASE || 'http://localhost:8791') + '/'); await p.waitForTimeout(600);
  await p.evaluate(() => { if (typeof BGX !== 'undefined') BGX.hold = true; });
  // rien d'étudié : pas de carte
  if (await p.locator('.rv-card').count()) fail('carte sans fiche étudiée');
  // étudier une fiche aujourd'hui : elle revient demain, pas aujourd'hui
  await p.evaluate(() => go("seances", "fiche:olivarez-outside:5")); await p.waitForTimeout(300);
  if (await p.evaluate(() => revQueue().length) !== 0) fail('fiche du jour déjà en révision');
  if (await p.evaluate(() => revQueue(addDays(today(), 1)).length) !== 1) fail('fiche étudiée absente demain');
  // trois fiches étudiées hier, une à retravailler
  await p.evaluate(() => { const v = vidOf('olivarez-outside'); [0, 1, 2].forEach(i => vkSet(fkey(v, i), {seen:addDays(today(), -1)})); vkSet(fkey(v, 2), {st:'retravailler'}); });
  await p.evaluate(() => go("jour", null)); await p.waitForTimeout(400);
  const card = await p.textContent('.rv-card'); console.log('carte', card.replace(/\s+/g, ' ').trim()); if (!/3 fiches à revoir/.test(card)) fail('carte du jour');
  await shot({path:OUT + '0-carte.png'}, '.rv-card');
  await p.click('.rv-card [data-act="go"]'); await p.waitForTimeout(300); await ov('question');
  const first = await p.evaluate(() => state.rev.keys[0] === fkey(vidOf('olivarez-outside'), 2)); if (!first) fail('fiche à retravailler pas en premier');
  await shot({path:OUT + '1-question.png'});
  await p.click('[data-act="rv-show"]'); await p.waitForTimeout(200); if (!await p.locator('.rv-ans').count()) fail('réponse');
  await shot({path:OUT + '2-reponse.png'});
  const lab = await p.textContent('[data-act="rv-grade"][data-v="2"]'); if (!/dans 3 j/.test(lab)) fail('fiche à retravailler plafonnée à 3 j : ' + lab);
  await p.click('[data-act="rv-grade"][data-v="2"]'); await p.waitForTimeout(200);
  // reprise après être parti
  await p.evaluate(() => go("jour", null)); await p.waitForTimeout(200);
  if (!/Reprendre/.test(await p.textContent('.rv-card'))) fail('reprise');
  await p.click('.rv-card [data-act="go"]'); await p.waitForTimeout(200);
  if (await p.evaluate(() => state.rev.i) !== 1) fail('reprise à la bonne fiche');
  await p.click('[data-act="rv-show"]'); await p.click('[data-act="rv-grade"][data-v="1"]'); await p.waitForTimeout(150);
  await p.click('[data-act="rv-show"]'); await p.click('[data-act="rv-grade"][data-v="0"]'); await p.waitForTimeout(250);
  const S = await p.evaluate(() => state.rev.keys.map(k => vk(k).sr)); console.log('intervalles', JSON.stringify(S.map(x => [x.iv, x.due])));
  if (S[0].iv !== 3 || S[1].iv !== 2 || S[2].iv !== 1 || S[2].due !== '2026-12-11') fail('intervalles');
  if (!/Révision terminée/.test(await p.textContent('h1'))) fail('bilan de fin'); await shot({path:OUT + '3-fin.png'});
  // une fiche revue facile deux fois : 4 j puis 10 j
  await p.evaluate(() => { const k = state.rev.keys[2]; revGrade(k, 2); revGrade(k, 2); }); const iv = await p.evaluate(() => vk(state.rev.keys[2]).sr.iv);
  if (iv !== 10) fail('allongement de l\'intervalle : ' + iv);
  // la fiche montre sa mémorisation
  await p.evaluate(() => go("seances", "fiche:olivarez-outside:1")); await p.waitForTimeout(300);
  const mem = await p.locator('.fk-dim').nth(1).textContent(); console.log('mémorisation', mem.replace(/\s+/g, ' ').trim()); if (!/Fragile|En place|Solide/.test(mem)) fail('mémorisation sur la fiche');
  // série : semaines, pas jours
  if (await p.evaluate(() => revWeeks()) !== 1) fail('série de semaines');
  console.log('errors', JSON.stringify(errs)); process.exitCode = errs.length ? 1 : 0; await b.close();
})();
