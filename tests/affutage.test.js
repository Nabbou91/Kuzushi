// Affûtage : Yagura règle automatiquement les 14 derniers jours avant une compét
const { chromium, devices } = require('./pw');
const CS = process.env.CS || 'light', OUT = __dirname + '/shots/' + CS + '-A';
const v1 = {v:1, logs:{}, prof:{age:24, height:173, startW:71.4, blockStart:"2026-11-23", weights:{}}, meta:{onboarded:true, hideInstall:true}};
(async () => {
  const b = await chromium.launch(), errs = [], fail = m => errs.push('FAIL ' + m);
  const ctx = await b.newContext({ ...devices['iPhone 13'], viewport:{width:390,height:844}, deviceScaleFactor:1, colorScheme:CS, serviceWorkers:'block', timezoneId:'Europe/Paris' });
  await ctx.clock.install({time:new Date('2026-12-07T08:30:00+01:00')}); // lundi : salle puissance + grappling + flow
  await ctx.addInitScript(`sessionStorage.setItem('kz-intro','1'); if (!sessionStorage.getItem('i')) { sessionStorage.setItem('i','1'); localStorage.setItem('kuzushi.v1', ${JSON.stringify(JSON.stringify(v1))}); }`);
  const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto((process.env.BASE || 'http://localhost:8791') + '/'); await p.waitForTimeout(400);
  const at = J => p.evaluate(J => { P().comp = addDays(today(), J); ygState.memo = null; persist(); state.sel = "puissance"; const c = cur(), ex = S("puissance").ex[1];
    return {d:ygDecisions().filter(z => z.on).map(z => z.id), g:ygGym("puissance"), n:setsToday(ex, c), s:ex.s, f:modifiers(c).f, mat:!!ygMat("grappling"), flow:!!ygMat("jjbflow"), cur:(ygDecisions().find(z => z.on && z.type === "salle") || {}).t || "", titre:ygTitre(ygState()), lead:ygLead(ygState())}; }, J);
  const r20 = await at(20); console.log('J-20', JSON.stringify(r20));
  if (r20.g || r20.d.length) fail('affûtage trop tôt');
  const r10 = await at(10); console.log('J-10', JSON.stringify(r10));
  if (r10.g !== 'fatigue' || r10.n !== r10.s - 1 || r10.f !== 1 || r10.mat) fail('affûtage J-10');
  const r5 = await at(5); console.log('J-5', JSON.stringify(r5));
  if (r5.g !== 'taper' || r5.n !== Math.ceil(r5.s / 2) || r5.f !== 1 || !r5.mat || r5.flow || !/moitié des séries, charges gardées/.test(r5.cur) || r5.titre !== 'Compét dans 5 jours') fail('affûtage J-5');
  await p.evaluate(() => render()); await p.waitForTimeout(800);
  await p.screenshot({path:OUT + '0-jour.png'});
  if (!/Yagura règle ton affûtage/.test(await p.textContent('#toast').catch(() => ''))) fail('pas de notification affûtage');
  await p.evaluate(() => go("seances", "puissance")); await p.waitForTimeout(300);
  await p.screenshot({path:OUT + '1-salle.png'});
  // annuler l'affûtage de la salle
  await p.evaluate(() => { const Y = YG(); (Y.off[today()] ||= {})["comp-salle-puissance"] = true; ygState.memo = null; });
  if (await p.evaluate(() => ygGym("puissance"))) fail('annulation affûtage sans effet');
  await p.evaluate(() => { delete YG().off[today()]["comp-salle-puissance"]; });
  const r1 = await at(1); console.log('J-1', JSON.stringify(r1)); if (!r1.d.includes('comp-salle-puissance') || !/repos/.test(await p.evaluate(() => ygDecisions()[0].t))) fail('J-1');
  const r0 = await at(0); console.log('J0', JSON.stringify(r0)); if (!r0.d.includes('comp-j') || r0.g) fail('jour J');
  // récupération + affûtage léger : la récupération l'emporte
  await p.evaluate(() => { for (let i = 0; i <= 3; i++) DB.checkins[addDays(today(), -i)] = {sleepH:5, fresh:1, energy:1, stress:1}; for (let i = 4; i <= 20; i++) DB.checkins[addDays(today(), -i)] = {sleepH:7.5, fresh:4, energy:4, stress:4}; });
  const rr = await at(10); console.log('J-10 + recup', rr.g, await p.evaluate(() => ygState().etat)); if (await p.evaluate(() => ygState().etat) === 'recup' && rr.g !== 'recup') fail('récup devrait primer sur J-10');
  const rr5 = await at(5); if (rr5.g !== 'taper') fail('affûtage final devrait primer');
  console.log('errors', JSON.stringify(errs)); process.exitCode = errs.length ? 1 : 0; await b.close();
})();
