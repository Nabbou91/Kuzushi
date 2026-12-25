// 2.141 — le tapis sans rien remplir : un cours prévu se compte tout seul le lendemain (jamais le jour même, jamais le passé d'avant la
// mise à jour, jamais par-dessus une note), « Corriger » l'enlève, une question après une absence, « C'est fait » d'un toucher, réglage coupé.
const {chromium, devices} = require('playwright');
const CS = process.env.CS || 'light', OUT = process.env.OUT || 'tests/shots/tapis-' + CS + '-'; const errs = [], fail = m => { errs.push('FAIL ' + m); console.log('FAIL', m); };
const v1 = {v:1, logs:{'2026-12-01_grappling':{kind:'grappling', date:'2026-12-01', rpe:7, minutes:75, notes:"Garder le coude serré."}}, prof:{age:24, height:173, startW:71.4, blockStart:'2026-11-09', weights:{}}, meta:{onboarded:true, hideInstall:true}};
(async () => {
  const b = await chromium.launch();
  const mk = async (at, extra = '') => {
    const ctx = await b.newContext({...devices['iPhone 13'], viewport:{width:390,height:844}, colorScheme:CS, serviceWorkers:'block', timezoneId:'Europe/Paris', reducedMotion:'reduce'});
    await ctx.clock.install({time:new Date(at)}); await ctx.route(/raw\.githubusercontent|api\.github|ytimg/, r => r.abort());
    await ctx.addInitScript(`sessionStorage.setItem('kz-intro','1'); if (!localStorage.getItem('kuzushi.v1')) localStorage.setItem('kuzushi.v1', ${JSON.stringify(JSON.stringify(v1))}); ${extra}`);
    const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error' && !/Failed to load|ERR_FAILED/.test(m.text())) errs.push(m.text()); });
    p.setDefaultTimeout(6000); await p.goto((process.env.BASE || 'http://localhost:8791') + '/'); await p.clock.runFor(900); return {ctx, p};
  };
  const {ctx, p} = await mk('2026-12-07T18:00:00+01:00'); /* lundi */
  const J = (f, a) => p.evaluate(f, a), run = ms => p.clock.runFor(ms), shot = async n => { const sw = await J(() => document.documentElement.scrollWidth); if (sw > 390) fail('débordement ' + n + ' ' + sw); await p.screenshot({path:OUT + n + '.png'}); };
  const jour = async at => { await J(() => flush()); await p.clock.setSystemTime(new Date(at)); await p.reload(); await run(900); };
  const logs = () => J(() => Object.values(DB.logs).filter(l => S(l.kind)?.type === 'combat').map(l => `${l.date} ${l.kind} ${l.minutes}${l.auto ? ' auto' : ''}${l.rpe ? ' rpe' + l.rpe : ''}`).sort());
  const prevus = d => J(d => matPlan(d).map(s => s.id), d);

  // 1. première ouverture : rien n'est inventé pour le passé, ni pour le jour même
  if (await J(() => DB.meta.vu) !== '2026-12-07' || (await logs()).length !== 1) fail('première ouverture ' + JSON.stringify(await logs()));
  const lun = await prevus('2026-12-07'); if (!lun.length) fail('pas de cours le lundi dans la semaine d\'essai');
  await J(() => { persist(); go('jour'); }); await run(300);
  // avant l'heure du cours, on se prépare ; après, on coche
  const V = () => J(() => { const h = daySess(1).filter(s => s.type === 'salle')[0]; if (h && !sessDone(h)) { const c = {kind:h.id, date:today(), sets:{}}; exsToday(h, c).forEach(ex => { c.sets[ex.k] = Array.from({length:exState(ex, c).n}, () => ({kg:40, r:8, rir:2, done:true, t:Date.now()})); }); putLog(c); } render(); const b = document.querySelector('.hs-go'); return [b?.textContent.trim(), b?.dataset.act, b?.dataset.k]; });
  let v = await V(); if (v[0] !== 'Préparer' || v[1] !== 'open') fail('avant le cours : ' + v);
  await p.click('.hs-go'); await run(400); const pg = await J(() => document.querySelector('#view').innerText);
  if (!/Avant d'y aller[\s\S]*S'échauffer[\s\S]*Chrono de rounds/.test(pg) || !/Ta dernière note[\s\S]*coude serré/.test(pg) || !/C'est fait/.test(pg)) fail('page avant le cours ' + pg.slice(0, 300));
  await shot('1-avant');

  // 2. le lendemain : les cours de lundi sont comptés, avec leur durée habituelle, et la page le dit
  await jour('2026-12-08T08:00:00+01:00'); let L = await logs();
  for (const id of lun) if (!L.some(l => l.startsWith('2026-12-07 ' + id) && l.endsWith('auto'))) fail(id + ' pas compté ' + JSON.stringify(L));
  if (lun.includes('grappling') && !L.includes('2026-12-07 grappling 75 auto')) fail('durée habituelle ' + JSON.stringify(L));
  if (L.some(l => l.startsWith('2026-12-08'))) fail('le jour même est compté');
  let h = await J(() => document.querySelector('.mt-h')?.innerText || ''); if (!/^Hier[\s\S]*Corriger[\s\S]*compté/.test(h) || !/se comptent tout seuls/.test(h)) fail('la page ne le dit pas : ' + h);
  if (await J(() => logLoad(getLog('2026-12-07', matPlan('2026-12-07')[0].id)) <= 0)) fail('la charge ne le compte pas');
  await J(() => document.querySelector('.mt-h').scrollIntoView({block:'center'})); await shot('2-hier');

  // 3. corriger : pas venu, puis finalement si
  await p.click('[data-act="mat-fix"]'); await run(300); await shot('3-corriger');
  await p.click(`.mt-r[data-k="${lun[0]}"]`); await p.click('[data-act="mat-end"]'); await run(300);
  if ((await logs()).some(l => l.startsWith('2026-12-07 ' + lun[0])) || !await J(id => matOff('2026-12-07', id), lun[0]) || !/pas venu/.test(await J(() => document.querySelector('.mt-h').innerText))) fail('enlever un cours');
  await J(() => go('seances')); await run(300); if (!/pas venu/.test(await J(() => document.querySelector('.smw').innerText))) fail('la semaine ne dit pas « pas venu »');
  await jour('2026-12-08T12:00:00+01:00'); if ((await logs()).some(l => l.startsWith('2026-12-07 ' + lun[0]))) fail('un cours enlevé revient');
  await p.click('[data-act="mat-fix"]'); await run(200); await p.click(`.mt-r[data-k="${lun[0]}"]`); await p.click('[data-act="mat-end"]'); await run(200);
  if (!(await logs()).some(l => l.startsWith('2026-12-07 ' + lun[0])) || await J(id => matOff('2026-12-07', id), lun[0])) fail('remettre un cours');

  // 4. ce qui est déjà noté reste tel quel ; l'app restée ouverte passe à demain toute seule
  const mar = await prevus('2026-12-08'); await J(id => putLog({kind:id, date:'2026-12-08', rpe:9, minutes:40, notes:'à la main'}), mar[0] || 'grappling');
  await p.clock.setSystemTime(new Date('2026-12-09T07:30:00+01:00')); await J(() => document.dispatchEvent(new Event('visibilitychange'))); await run(300);
  L = await logs(); if (!L.includes(`2026-12-08 ${mar[0] || 'grappling'} 40 rpe9`)) fail('note écrasée ' + JSON.stringify(L));
  for (const id of mar.slice(1)) if (!L.some(l => l.startsWith('2026-12-08 ' + id) && l.endsWith('auto'))) fail('changement de jour, app ouverte ' + JSON.stringify(L));
  if (await J(() => DB.meta.vu) !== '2026-12-09') fail('dernier jour vu');

  // 5. six jours sans ouvrir l'app : Tako ne suppose rien, il demande
  const n0 = (await logs()).length; await jour('2026-12-15T09:00:00+01:00'); if ((await logs()).length !== n0) fail('compté après une absence');
  let q = await J(() => document.querySelector('.mt-ask')?.innerText || ''); if (!/depuis le mercredi 9 décembre[\s\S]*cours étaient prévus[\s\S]*Tu y étais/.test(q)) fail('question d\'absence : ' + q);
  await J(() => document.querySelector('.mt-ask').scrollIntoView({block:'center'})); await shot('4-absence');
  await p.click('[data-act="mat-none"]'); await run(200); if ((await logs()).length !== n0 || await p.locator('.mt-ask').count()) fail('« Non »');
  await p.click('#toast button'); await run(200); if (!await p.locator('.mt-ask').count()) fail('annuler « Non »');
  const prv = await J(() => DB.meta.matAsk.L.length); await p.click('[data-act="mat-all"]'); await run(200); if ((await logs()).length !== n0 + prv || await p.locator('.mt-ask').count()) fail('« Oui, à tous » ' + prv);

  // 6. « C'est fait » d'un toucher, l'écran de fin, annuler ; Enlever sur la page
  await jour('2026-12-16T22:00:00+01:00'); const mer = await prevus('2026-12-16'); await J(() => { daySess(3).filter(s => s.type !== 'combat').forEach(s => { const c = {kind:s.id, date:today(), done:true, sets:{}}; if (s.type === 'salle') exsToday(s, c).forEach(ex => { c.sets[ex.k] = Array.from({length:exState(ex, c).n}, () => ({kg:40, r:8, rir:2, done:true, t:Date.now()})); }); putLog(c); }); go('jour'); }); await run(300);
  if (mer.length) {
    const t = await J(() => { const b = document.querySelector('.hs-go'); return [b.textContent.trim(), b.dataset.act, b.dataset.k]; }); if (t[0] !== "C'est fait" || t[1] !== 'mat-ok') fail('après le cours : ' + t);
    await p.click('.hs-go'); await run(1200); const f = await J(() => document.querySelector('#fin')?.innerText || ''); if (!/c'est fait/.test(f) || !/min/.test(f)) fail('écran de fin ' + f);
    await shot('5-fini'); const l = await J(id => getLog(today(), id), t[2]); if (!l?.done || l.auto || !l.minutes) fail('cours coché ' + JSON.stringify(l));
    await p.click('[data-act="fin-undo"]'); await run(300); if (await J(id => getLog(today(), id), t[2])) fail('annuler le cours');
    await p.click('.hs-go'); await run(300); await p.click('[data-act="fin-ok"]'); await run(300);
    await J(id => openSession(id), t[2]); await run(300); if (!/Fait aujourd'hui/.test(await J(() => document.querySelector('.dn-l')?.innerText || ''))) fail('page d\'un cours fait'); await shot('6-page');
    await p.click('details[data-k="matd"] summary'); await run(200); await p.click('[data-act="m-step"][data-f="rounds"][data-d="1"]'); await run(150); if (await J(id => getLog(today(), id).rounds, t[2]) !== 5) fail('premier appui sur les rounds'); await shot('7-preciser');
    await p.click('[data-act="log-off"]'); await run(200); if (await J(id => getLog(today(), id), t[2])) fail('Enlever'); await p.click('#toast button'); await run(200); if (!await J(id => getLog(today(), id)?.rounds, t[2])) fail('annuler Enlever');
  } else fail('pas de cours le mercredi');

  // 7. coupé : plus rien ne se compte
  await J(() => { P().matAuto = false; persist(); }); const n1 = (await logs()).length; await jour('2026-12-18T09:00:00+01:00'); if ((await logs()).length !== n1 || await p.locator('.mt-h,.mt-ask').count()) fail('réglage coupé');
  await J(() => go('profil', 'entrainement')); await run(300); await p.click('[data-act="pf-matAuto"][data-v="1"]'); if (await J(() => P().matAuto) !== true) fail('réglage rallumé');
  await ctx.close();
  console.log('errors', JSON.stringify(errs)); process.exitCode = errs.length ? 1 : 0; await b.close();
})().catch(e => { console.log('FAIL', e.message.split('\n')[0], e.stack.split('\n').find(l => /tapis\.test/.test(l))); process.exit(1); });
