// Saisie après coup : séance d'hier, un exercice sauté, un autre à 3 séries sur 4 ; puis correction d'une séance notée en direct
const { chromium, devices } = require('playwright');
const CS = process.env.CS || 'light', OUT = __dirname + '/shots/' + CS + '-Q';
const v1 = {v:1, logs:{}, prof:{age:24, height:173, startW:71.4, blockStart:"2026-11-23", weights:{}}, meta:{onboarded:true, hideInstall:true}};
(async () => {
  const b = await chromium.launch(), errs = [], fail = m => errs.push('FAIL ' + m);
  const ctx = await b.newContext({ ...devices['iPhone 13'], viewport:{width:390,height:844}, deviceScaleFactor:1, colorScheme:CS, serviceWorkers:'block', timezoneId:'Europe/Paris' });
  await ctx.clock.install({time:new Date('2026-12-08T09:00:00+01:00')});
  await ctx.addInitScript(`sessionStorage.setItem('kz-intro','1'); if (!sessionStorage.getItem('i')) { sessionStorage.setItem('i','1'); localStorage.setItem('kuzushi.v1', ${JSON.stringify(JSON.stringify(v1))}); }`);
  const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  const ov = async n => { const sw = await p.evaluate(() => document.documentElement.scrollWidth); if (sw > 390) errs.push('OVERFLOW ' + n); };
  await p.goto((process.env.BASE || 'http://localhost:8791') + '/'); await p.waitForTimeout(400);
  // hier (lundi) : Puissance
  await p.click('[data-act="day-pick"]'); await p.click('.daystrip [data-v="2026-12-07"]'); await p.waitForTimeout(200);
  await p.click('[data-act="open"][data-k="puissance"]'); await p.waitForTimeout(300);
  if (!await p.locator('.quick').count()) fail('jour passé sans séance : le mode après coup doit s\'ouvrir');
  await p.screenshot({path:OUT + '0-hier.png', fullPage:true}); await ov('quick');
  const rows = await p.evaluate(() => state.qd.rows.map(r => r.k + ':' + r.n + '/' + r.plan + '@' + r.kg + 'x' + r.r)); console.log('lignes', rows.join(' '));
  // exercice 2 sauté, exercice 3 : une série de moins, charge corrigée
  await p.evaluate(() => { for (let i = state.qd.rows[1].n; i > 0; i--) document.querySelectorAll('[data-act="q-n"][data-i="1"][data-d="-1"]')[0].click(); });
  await p.click('[data-act="q-n"][data-i="2"][data-d="-1"]'); await p.waitForTimeout(100);
  const kgIn = p.locator('input[data-q="kg"][data-i="2"]'); if (await kgIn.count()) { await kgIn.fill('52.5'); }
  for (const el of await p.locator('input[data-q="kg"]').all()) if (!(await el.inputValue())) await el.fill('30');
  await p.screenshot({path:OUT + '1-regle.png', fullPage:true});
  await p.click('[data-act="q-save"]'); await p.waitForTimeout(300);
  console.log('toast', await p.textContent('#toast').catch(() => ''));
  const r = await p.evaluate(() => { const c = getLog('2026-12-07', 'puissance'), L = exsToday(S('puissance'), c); return {keys:Object.keys(DB.logs), st:L.map(ex => { const e = exState(ex, c); return ex.k + ':' + e.d + '/' + (e.plan ?? e.n) + (e.skip ? 'S' : '') + (e.done ? 'D' : ''); }), kg2:c.sets[L[2].k]?.map(s => s.kg), done:sessDone(S('puissance'), '2026-12-07')}; });
  console.log('après', r.st.join(' '), '| charges ex3', JSON.stringify(r.kg2), '| terminée', r.done);
  if (!r.keys.includes('2026-12-07_puissance') || r.keys.some(k => k.startsWith('2026-12-08'))) fail('mauvaise date');
  if (!/S/.test(r.st[1]) || !r.st[1].startsWith(r.st[1].split(':')[0] + ':0/')) fail('exercice 2 pas sauté');
  if (!/S/.test(r.st[2])) fail('exercice 3 pas marqué incomplet');
  if (!r.kg2 || r.kg2.some(k => k !== 52.5)) fail('charge corrigée non enregistrée');
  if (!r.done) fail('séance devrait être terminée');
  if (await p.locator('.quick').count()) fail('le mode après coup devrait se refermer');
  await p.screenshot({path:OUT + '2-resultat.png', fullPage:true});
  // aujourd'hui : séance notée en direct (4 séries de l'exercice 1), puis correction « j'en ai fait 3 »
  await p.click('.daynote [data-act="day-set"]').catch(() => {}); await p.evaluate(() => { state.day = null; go("seances", "lutteur"); }); await p.waitForTimeout(300);
  await p.evaluate(() => { const c = cur(), ex = exsToday(S('lutteur'), c)[0]; c.sets = {[ex.k]:Array.from({length:setsToday(ex, c)}, () => ({kg:40, r:8, rir:2, done:true, t:1}))}; putLog(c); render(); });
  if (await p.locator('.quick').count()) fail('aujourd\'hui, le direct reste par défaut');
  await p.click('.sl-set summary'); await p.click('[data-act="q-mode"][data-v="1"]'); await p.waitForTimeout(200);
  await p.click('[data-act="q-n"][data-i="0"][data-d="-1"]'); for (const el of await p.locator('input[data-q="kg"]').all()) if (!(await el.inputValue())) await el.fill('20');
  await p.screenshot({path:OUT + '3-correction.png', fullPage:true});
  await p.click('[data-act="q-save"]'); await p.waitForTimeout(200); console.log('toast', await p.textContent('#toast').catch(() => ''));
  const t = await p.evaluate(() => { const c = cur(), ex = exsToday(S('lutteur'), c)[0], e = exState(ex, c); return {d:e.d, skip:!!e.skip, kg:c.sets[ex.k].map(s => s.kg + 'x' + s.r)}; });
  console.log('correction', JSON.stringify(t)); if (t.skip !== true || t.kg.some(x => x !== '40x8')) fail('correction en direct');
  console.log('errors', JSON.stringify(errs)); process.exitCode = errs.length ? 1 : 0; await b.close();
})();
