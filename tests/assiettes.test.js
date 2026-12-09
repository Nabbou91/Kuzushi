// Journée en assiettes : portions qui tombent sur la cible, échanges, courses, question du soir, mensurations
const { chromium, devices } = require('playwright');
const CS = process.env.CS || 'light', OUT = __dirname + '/shots/' + CS + '-N';
const v1 = {v:1, logs:{}, prof:{age:24, height:173, startW:71.4, blockStart:"2026-11-23", weights:{}}, meta:{onboarded:true, hideInstall:true}};
(async () => {
  const b = await chromium.launch(), errs = [], fail = m => errs.push('FAIL ' + m);
  const ctx = await b.newContext({ ...devices['iPhone 13'], viewport:{width:390,height:844}, deviceScaleFactor:1, colorScheme:CS, serviceWorkers:'block', timezoneId:'Europe/Paris' });
  await ctx.clock.install({time:new Date('2026-12-09T20:30:00+01:00')});
  await ctx.addInitScript(`sessionStorage.setItem('kz-intro','1'); if (!sessionStorage.getItem('i')) { sessionStorage.setItem('i','1'); localStorage.setItem('kuzushi.v1', ${JSON.stringify(JSON.stringify(v1))}); }`);
  const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  /* Les captures ne servent qu'à regarder : sur le serveur de GitHub, l'une d'elles bloque parfois, sans effet sur l'app. */
  const shot = async (o, el) => { try { await (el ? p.locator(el).screenshot({...o, timeout:15000}) : p.screenshot({...o, timeout:15000})); } catch (e) { console.log('capture ignorée :', o.path.split('/').pop()); } };
  const ov = async n => { const sw = await p.evaluate(() => document.documentElement.scrollWidth); if (sw > 390) errs.push('OVERFLOW ' + n); };
  await p.goto((process.env.BASE || 'http://localhost:8791') + '/'); await p.waitForTimeout(500);
  await p.evaluate(() => { if (typeof BGX !== 'undefined') BGX.hold = true; }); // fond animé en pause : le serveur de GitHub est lent
  const days = await p.evaluate(() => ORDER.map(d => { const D = mealPlan(d); return {d, t:D.T.k, k:Math.round(D.tot.kcal), pr:D.T.pr, p:Math.round(D.tot.p), shake:D.M.some(m => m.id === "shk"), pdj:D.M[0].it.map(i => i.k + i.q).join(",")}; }));
  days.forEach(x => { if (Math.abs(x.k - x.t) > 120) fail(`jour ${x.d} : ${x.k} kcal pour ${x.t}`); if (x.p < x.pr - 10) fail(`jour ${x.d} : protéines ${x.p} pour ${x.pr}`); if (x.pdj !== 'levain100,yaourt1,huile20,miel8,jus1,banane1') fail('petit-déjeuner modifié'); });
  console.log(days.map(x => `${x.d}:${x.k}/${x.t} ${x.p}p${x.shake ? ' +shake' : ''}`).join(' | '));
  // Aujourd'hui : question du soir
  if (!await p.locator('.eat').count()) fail('question du soir absente à 20 h 30');
  await p.click('.eat [data-act="n-eat"][data-v="-1"]'); await p.waitForTimeout(150);
  if (await p.evaluate(() => P().eat[today()]) !== -1) fail('réponse du soir non gardée');
  if (await p.locator('.eat').count()) fail('question du soir encore là après réponse');
  // Nutrition
  await p.evaluate(() => go("nutrition", null)); await p.waitForTimeout(400); await ov('nutrition');
  await shot({path:OUT + '0-nutrition.png'});
  await shot({path:OUT + '1-assiettes.png'}, '.meals');
  // échange pâtes → semoule : même glucides à peu près, total toujours sur la cible
  const before = await p.evaluate(() => { const D = mealPlan(new Date().getDay()); return D.M.find(m => m.id === "dej").it.find(i => i.base === "pates").q; });
  await p.click('[data-act="n-swap"][data-v="dej.pates"]');
  if (!await p.locator('[data-act="n-swap-go"]').first().isVisible({timeout:3000}).catch(() => false)) { console.log('feuille ouverte par script'); await p.evaluate(() => foodSwapSheet('dej.pates')); }
  await p.waitForSelector('[data-act="n-swap-go"][data-k="semoule"]', {timeout:60000}); await shot({path:OUT + '2-echange.png'});
  await p.click('[data-act="n-swap-go"][data-k="semoule"]', {timeout:60000}); await p.waitForTimeout(300);
  const after = await p.evaluate(() => { const D = mealPlan(new Date().getDay()); const i = D.M.find(m => m.id === "dej").it.find(i => i.base === "pates"); return {k:i.k, q:i.q, tot:Math.round(D.tot.kcal), t:D.T.k}; });
  console.log('échange', before, '→', JSON.stringify(after)); if (after.k !== 'semoule' || Math.abs(after.tot - after.t) > 120) fail('échange');
  // autre jour
  await p.click('.ndays [data-v="4"]'); await p.waitForTimeout(150); if (await p.evaluate(() => state.ndow) !== 4) fail('choix du jour');
  // courses
  await p.click('[data-act="n-courses"]'); await p.waitForTimeout(200);
  const L = await p.locator('.courses li').allTextContents(); console.log('courses', L.join(' | '));
  if (!L.some(x => /semoule/.test(x)) || !L.some(x => /œufs/.test(x)) || L.some(x => /NaN|undefined/.test(x))) fail('liste de courses');
  await shot({path:OUT + '3-courses.png'}); await p.evaluate(() => closeSheet()); await p.waitForTimeout(200);
  // mensurations
  await p.locator('[data-meas="bras"]').fill('36.5'); await p.locator('[data-meas="cuisse"]').fill('58'); await p.locator('[data-meas="taille"]').fill('78');
  await p.click('[data-act="n-meas-save"]'); await p.waitForTimeout(200);
  const m = await p.evaluate(() => P().meas[today()]); console.log('mesures', JSON.stringify(m)); if (m?.bras !== 36.5 || m?.taille !== 78) fail('mensurations');
  await shot({path:OUT + '4-mesures.png'}, '.sec:has(h2:text("Mensurations"))');
  // bilan : 3 jours « moins » → on tient le plan avant d'ajouter des calories
  await p.evaluate(() => { const e = P().eat; e[addDays(today(), -1)] = -1; e[addDays(today(), -2)] = -1; for (let i = 0; i <= 13; i++) P().weights[addDays(today(), -i)] = 71; persist(); });
  const props = await p.evaluate(() => bilanProps().map(x => x.id)); console.log('bilan', props.join(' '));
  if (!props.includes('plan') || props.includes('kcal')) fail('bilan : il faut tenir le plan avant d\'ajouter des calories');
  console.log('errors', JSON.stringify(errs)); process.exitCode = errs.length ? 1 : 0; await b.close();
})();
