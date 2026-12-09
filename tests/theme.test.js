// Thème du mois : choix, un objectif par cours en rotation, réussi/tenté/pas l'occasion, objectif acquis, thème perso
const { chromium, devices } = require('playwright');
const CS = process.env.CS || 'light', OUT = __dirname + '/shots/' + CS + '-T';
const v1 = {v:1, logs:{}, prof:{age:24, height:173, startW:71.4, blockStart:"2026-11-23", weights:{}}, meta:{onboarded:true, hideInstall:true}};
(async () => {
  const b = await chromium.launch(), errs = [], fail = m => errs.push('FAIL ' + m);
  const ctx = await b.newContext({ ...devices['iPhone 13'], viewport:{width:390,height:844}, deviceScaleFactor:1, colorScheme:CS, serviceWorkers:'block', timezoneId:'Europe/Paris' });
  await ctx.clock.install({time:new Date('2026-12-07T10:00:00+01:00')}); // lundi
  await ctx.addInitScript(`sessionStorage.setItem('kz-intro','1'); if (!sessionStorage.getItem('i')) { sessionStorage.setItem('i','1'); localStorage.setItem('kuzushi.v1', ${JSON.stringify(JSON.stringify(v1))}); }`);
  const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  const ov = async n => { const sw = await p.evaluate(() => document.documentElement.scrollWidth); if (sw > 390) errs.push('OVERFLOW ' + n); };
  await p.goto((process.env.BASE || 'http://localhost:8791') + '/'); await p.waitForTimeout(500);
  if (!await p.locator('.th-empty').count()) fail('invitation à choisir un thème absente un jour de cours');
  await p.click('.th-empty'); await p.waitForTimeout(300); await ov('choix'); await p.screenshot({path:OUT + '0-choix.png'});
  await p.click('[data-act="th-pick"][data-k="lutte"]'); await p.waitForTimeout(300);
  await p.screenshot({path:OUT + '1-theme.png', fullPage:true}); await ov('theme');
  // rotation sur les jours de cours de la semaine
  const rot = await p.evaluate(() => Array.from({length:7}, (_, i) => { const d = addDays(today(), i), g = goalFor(d); return DAYN[pd(d).getDay()].slice(0, 3) + ':' + (g ? g.i : '-'); }));
  console.log('rotation', rot.join(' ')); if (rot[0] !== 'Lun:0' || rot[1] !== 'Mar:1' || rot[3] !== 'Jeu:-') fail('rotation');
  // Aujourd'hui : l'objectif, réponse « réussi » → cours noté comme d'habitude
  await p.click('[data-act="tab"][data-tab="jour"]'); await p.waitForTimeout(300);
  const t = await p.textContent('.th-goal .th-t'); console.log('objectif du jour', t); if (!/debout/.test(t)) fail('objectif du jour');
  await p.locator('.th-goal').screenshot({path:OUT + '2-jour.png'});
  await p.click('.th-goal [data-act="th-res"][data-v="ok"]'); await p.waitForTimeout(200);
  const st = await p.evaluate(() => ({r:THM().res[today()], logs:daySess(1).filter(s => s.type === "combat").map(s => !!getLog(today(), s.id))}));
  console.log('résultat', JSON.stringify(st)); if (st.r?.r !== 'ok' || st.logs.some(x => !x)) fail('résultat + cours noté');
  // objectif acquis après 3 réussites → sort de la rotation
  await p.evaluate(() => { const R = THM().res; R["2026-12-01"] = {i:0, r:"ok"}; R["2026-12-02"] = {i:0, r:"ok"}; persist(); });
  const after = await p.evaluate(() => ({acq:acquired(0), next:[1, 2, 4].map(k => goalFor(addDays(today(), k))?.i)})); console.log('après acquis', JSON.stringify(after));
  if (!after.acq || after.next.includes(0)) fail('objectif acquis encore en rotation');
  // écran du cours
  await p.evaluate(() => go("seances", "grappling")); await p.waitForTimeout(300);
  if (!await p.locator('.bc-sec .th-goal').count()) fail('objectif absent de l\'écran du cours');
  // thème perso
  await p.evaluate(() => go("seances", "theme")); await p.waitForTimeout(200); await p.click('[data-act="th-change"]'); await p.click('[data-act="th-perso"]'); await p.waitForTimeout(200);
  await p.fill('#thq-n', 'Passages Olivarez'); await p.fill('#thq-0', 'Contrôle les chevilles'); await p.fill('#thq-1', 'Toréando puis leg drag');
  await p.click('[data-act="th-perso-save"]'); await p.waitForTimeout(300);
  const pe = await p.evaluate(() => ({n:themeOf().n, o:themeOf().o.length, hist:(P().themes || []).length, g:goalFor(addDays(today(), 1))?.t})); console.log('perso', JSON.stringify(pe));
  if (pe.n !== 'Passages Olivarez' || pe.o !== 2 || pe.hist !== 1 || !pe.g) fail('thème perso');
  // Progrès et texte pour Claude
  await p.evaluate(() => { THM().res[today()] = {i:0, r:"try"}; persist(); go("progres", null); }); await p.waitForTimeout(300);
  if (!await p.locator('.th-prog').count()) fail('carte thème dans Progrès');
  if (!/Thème technique du mois/.test(await p.evaluate(() => themeCtx()))) fail('contexte pour Claude');
  console.log('errors', JSON.stringify(errs)); process.exitCode = errs.length ? 1 : 0; await b.close();
})();
