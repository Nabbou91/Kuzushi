// 2.115 : séances sur mesure. Création guidée (modèle de salle, cardio sur mesure), blocs de cardio (temps et distance),
// séance guidée qui chronomètre une distance, bilan avec allure, exercice libre gardé dans « Mes exercices »,
// étirement perso dans une routine, duplication, et un nom choisi à la main qui n'est plus changé.
const { chromium, devices } = require('./pw');
const CS = process.env.CS || 'light', OUT = __dirname + '/shots/' + CS + '-P';
const v1 = {v:1, logs:{}, prof:{age:24, height:173, startW:71.4, blockStart:"2026-12-07", weights:{}}, meta:{onboarded:true, hideInstall:true}};
(async () => {
  const b = await chromium.launch(), errs = [], fail = m => errs.push('FAIL ' + m);
  const ctx = await b.newContext({ ...devices['iPhone 13'], viewport:{width:390,height:844}, deviceScaleFactor:1, colorScheme:CS, serviceWorkers:'block', timezoneId:'Europe/Paris' });
  await ctx.clock.setSystemTime(new Date('2026-12-07T10:00:00+01:00'));
  await ctx.addInitScript(`sessionStorage.setItem('kz-intro','1'); if (!sessionStorage.getItem('i')) { sessionStorage.setItem('i','1'); localStorage.setItem('kuzushi.v1', ${JSON.stringify(JSON.stringify(v1))}); }`);
  const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  const ov = async n => { const sw = await p.evaluate(() => document.documentElement.scrollWidth); if (sw > 390) errs.push('OVERFLOW ' + n); };
  const shot = n => p.screenshot({path:OUT + n + '.png'});
  await p.goto((process.env.BASE || 'http://localhost:8791') + '/'); await p.waitForTimeout(400);
  await p.evaluate(() => go('seances')); await p.waitForTimeout(200);

  // 1. création guidée : un modèle de salle
  await p.click('.top [data-act="new-sess"]'); await p.click('[data-act="ns-type"][data-v="salle"]'); await p.waitForTimeout(150);
  const tpl = await p.locator('[data-act="ns-salle"]').count(); if (tpl < 4) fail('modèles de salle proposés : ' + tpl);
  await shot('1-modeles'); await ov('modèles');
  await p.locator('[data-act="ns-salle"]').nth(1).click(); await p.waitForTimeout(200);
  const m1 = await p.evaluate(() => { const s = S(state.sub); return {mode:state.mode, n:s.ex.length, set:s.nameSet, name:s.name}; });
  if (m1.mode !== 'edit' || m1.n < 4 || !m1.set) fail('modèle de salle ' + JSON.stringify(m1));
  // le nom donné reste, même s'il vaut un nom de programme
  await p.fill('#se-name', 'Force'); await p.locator('#se-name').dispatchEvent('change'); await p.evaluate(() => { sessRename(); });
  if (await p.evaluate(() => S(state.sub).name) !== 'Force') fail('nom changé tout seul');

  // 2. exercice libre : gardé et repris dans une autre séance
  await p.click('[data-act="pick"][data-v="add"]'); await p.fill('#pick-q', 'Rotation landmine'); await p.waitForTimeout(100); await p.click('[data-act="pick-free"]'); await p.waitForTimeout(150);
  await p.click('[data-act="ex-save"]'); await p.waitForTimeout(150);
  if (await p.evaluate(() => (P().myEx || []).map(e => e.n).join()) !== 'Rotation landmine') fail('exercice libre non gardé');
  await p.click('.fk-plus summary'); await p.click('[data-act="sess-dup"]'); await p.waitForTimeout(200);
  const dup = await p.evaluate(() => { const s = S(state.sub); return [s.name, s.ex.length, DB.order.length, !s.role].join('|'); });
  if (!/^Force \(copie\)\|\d+\|\d+\|true$/.test(dup)) fail('duplication ' + dup);
  await p.evaluate(() => { const s = addSession({id:"salle-vide", type:"salle", name:"Vide", dur:60, ex:[]}); openSession(s.id); state.mode = "edit"; render(); });
  await p.click('[data-act="pick"][data-v="add"]'); await p.waitForTimeout(150);
  await p.click('[data-act="pick-g"][data-v="perso"]'); await p.waitForTimeout(100);
  await shot('2-mes-exercices'); await ov('catalogue');
  await p.click('[data-act="pick-ex"][data-k="rotation-landmine"]'); await p.waitForTimeout(150);
  if (await p.evaluate(() => S("salle-vide").ex.map(e => e.n).join()) !== 'Rotation landmine') fail('exercice perso repris');

  // 3. cardio sur mesure
  await p.evaluate(() => { state.mode = null; go('seances'); }); await p.waitForTimeout(150);
  await p.click('.top [data-act="new-sess"]'); await p.click('[data-act="ns-type"][data-v="cardio"]'); await p.click('[data-act="ns-cardio"][data-v="perso"]'); await p.waitForTimeout(200);
  const c0 = await p.evaluate(() => { const s = S(state.sub); return {p:s.proto, b:s.blocks.length, d:s.dur}; });
  if (c0.p !== 'perso' || c0.b !== 3 || !(c0.d > 20)) fail('cardio sur mesure ' + JSON.stringify(c0));
  await p.click('[data-act="cb-add"][data-v="dist"]'); await p.waitForTimeout(150);
  await p.fill('#cbk-n', '4'); await p.fill('#cbk-v', '1000'); await p.fill('#cbk-r', '120'); await p.click('[data-act="cbk-save"]'); await p.waitForTimeout(150);
  await p.click('[data-act="cb-edit"][data-i="1"]'); await p.waitForTimeout(100);
  await p.fill('#cbk-v', '2:30'); await p.click('[data-act="cbk-i"][data-v="max"]'); await p.click('[data-act="cbk-save"]'); await p.waitForTimeout(150);
  const c1 = await p.evaluate(() => { const s = S(state.sub), ph = cardioPhases(s); return {v:s.blocks[1].v, i:s.blocks[1].i, km:persoKm(s), dist:ph.filter(z => z.dist).length, txt:document.querySelector('[data-rg="bloc"]').textContent}; });
  if (c1.v !== 150 || c1.i !== 'max' || c1.km !== 4 || c1.dist !== 4 || !/4 × 1 km/.test(c1.txt)) fail('blocs ' + JSON.stringify(c1));
  await p.focus('[data-rg="bloc"] [data-rgi]:nth-child(4) .rg-h'); await p.keyboard.press('ArrowUp'); await p.waitForTimeout(100);
  if (await p.evaluate(() => S(state.sub).blocks.map(z => z.m).join()) !== 't,t,d,t') fail('ordre des blocs');
  // matériel à soi
  await p.click('details[data-k="cdr"] summary');
  await p.click('[data-act="cd-mach"][data-v="Autre"]:not([aria-pressed="true"])'); await p.fill('#mach-n', 'Sac de sable'); await p.click('[data-act="mach-save"]'); await p.waitForTimeout(150);
  if (await p.evaluate(() => S(state.sub).machine) !== 'Sac de sable') fail('matériel perso');
  await shot('3-cardio'); await ov('cardio');
  // séance guidée : une étape en distance attend « Fait »
  await p.evaluate(() => { const s = S(state.sub); startRunner(s.id); const i = run.p.findIndex(z => z.dist); run.k = i - 1; run.end = Date.now(); drawRunner(); });
  await ctx.clock.runFor(3000); await p.waitForTimeout(100);
  const r1 = await p.evaluate(() => ({l:run.p[run.k].l, fait:/Fait/.test(document.querySelector('#runner').textContent), clock:document.querySelector('#rclock').textContent}));
  await ctx.clock.runFor(5000); await p.waitForTimeout(100);
  const r2 = await p.evaluate(() => ({k:run.p[run.k].l, clock:document.querySelector('#rclock').textContent}));
  if (!/1 km/.test(r1.l) || !r1.fait || r2.k !== r1.l || r2.clock === r1.clock) fail('étape en distance ' + JSON.stringify([r1, r2]));
  await shot('4-distance');
  await p.click('#runner [data-act="run-next"]'); await p.waitForTimeout(100);
  if (await p.evaluate(() => run.p[run.k].l) !== 'Récupération') fail('après la distance');
  await p.click('#runner [data-act="run-close"]').catch(() => p.evaluate(() => stopRunner()));
  // bilan : durée, distance, allure
  await p.evaluate(() => $('#toast')?.remove()); await p.click('details[data-k="cdlog"] summary');
  await p.fill('#cdl-min', '42'); await p.fill('#cdl-km', '6,5'); await p.fill('#cdl-fc', '151'); await p.click('[data-act="cd-done"]'); await p.waitForTimeout(150);
  const lg = await p.evaluate(() => { const d = getLog(wday(), state.sub); return [d.done, d.minutes, d.km, d.fc].join(); });
  if (lg !== 'true,42,6.5,151') fail('bilan cardio ' + lg);
  if (!/6:28 \/km/.test(await p.textContent('#view'))) fail('allure affichée');

  // 3 bis. couleur et icône (2.116)
  await p.click('[data-act="look"]'); await p.waitForTimeout(150);
  await p.click('[data-act="look-col"][data-v="yellow"]'); await p.waitForTimeout(100); await p.click('[data-act="look-ic"][data-v="flame"]'); await p.waitForTimeout(100);
  await shot('7-couleur'); await ov('couleur');
  await p.click('[data-act="look-ok"]'); await p.waitForTimeout(100);
  const lk = await p.evaluate(() => { const s = S(state.sub); go('seances'); const row = document.querySelector(`[data-act="open"][data-k="${s.id}"] .ic`); return [colOf(s), icOf(s) === I.flame, row?.getAttribute('style'), (() => { const t = document.createElement("span"); t.innerHTML = I.flame; return row?.innerHTML === t.innerHTML; })()].join('|'); });
  if (lk !== 'var(--yellow)|true|--k:var(--yellow)|true') fail('couleur et icône ' + lk);
  await p.evaluate(() => { const s = Object.values(DB.sessions).find(z => z.col === 'yellow'); openSession(s.id); }); await p.waitForTimeout(150);
  await p.click('[data-act="look"]'); await p.click('[data-act="look-col"][data-v=""]'); await p.click('[data-act="look-ok"]');
  if (await p.evaluate(() => colOf(S(state.sub)))!== 'var(--cardio)') fail('couleur par défaut');
  // 4. étirement perso dans une routine
  await p.evaluate(() => go('seances')); await p.waitForTimeout(150);
  await p.click('.top [data-act="new-sess"]'); await p.click('[data-act="ns-type"][data-v="mobilite"]'); await p.click('[data-act="ns-mob"][data-v=""]'); await p.waitForTimeout(200);
  if (!await p.locator('#mob-name').count()) fail('routine vide');
  await p.click('[data-act="st-new"]'); await p.fill('#st-n', 'Pigeon au sol'); await p.fill('#st-s', '45'); await p.click('[data-act="st-two"][data-v="1"]'); await p.fill('#st-how', 'Une jambe pliée devant\nL\'autre tendue derrière'); await p.click('[data-act="st-save"]'); await p.waitForTimeout(200);
  await p.click('[data-act="mob-save"]'); await p.waitForTimeout(200);
  const mb = await p.evaluate(() => { const s = S(state.sub); return [s.items.join(), s.dur, mobPhases(s).length, document.querySelector('.st h3')?.textContent].join('|'); });
  if (mb !== 'perso-pigeon-au-sol|2|2|Pigeon au sol') fail('étirement perso ' + mb);
  await shot('5-etirement'); await ov('mobilité');

  // 5. page « Mes exercices » et retrait
  await p.evaluate(() => go('seances')); await p.waitForTimeout(150); await p.click('[data-act="go-perso"]'); await p.waitForTimeout(150);
  const pg = await p.textContent('#view'); if (!/Rotation landmine/.test(pg) || !/Pigeon au sol/.test(pg)) fail('page Mes exercices');
  await shot('6-page'); await ov('page');
  await p.click('[data-act="myex-del"]'); await p.waitForTimeout(150);
  if (await p.evaluate(() => P().myEx.length) !== 0) fail('retrait exercice');
  // tout survit au rechargement
  await p.evaluate(() => typeof flush === 'function' && flush()); await p.waitForTimeout(300); await p.reload(); await p.waitForTimeout(500);
  const keep = await p.evaluate(() => [P().mySt.length, Object.values(DB.sessions).some(s => s.proto === 'perso' && s.blocks.length === 4)].join());
  if (keep !== '1,true') fail('après rechargement ' + keep);
  console.log('errors', JSON.stringify(errs)); process.exitCode = errs.length ? 1 : 0; await b.close();
})();
