// 2.70 : Mon jeu. Un onglet ; rien de pré-rempli à part le départ (« on checke ») ; on ajoute ce qu'on fait et ce que
// l'autre peut faire, branche par branche ; une situation du même nom relie les branches ; une option est une technique
// (cochée au sparring express) ; une situation sans réponse est signalée ; sa séance positionnelle vient du jeu.
const { chromium, devices } = require('playwright');
const CS = process.env.CS || 'light', OUT = __dirname + '/shots/' + CS + '-J';
const v1 = {v:1, logs:{}, prof:{age:24, height:173, startW:71.4, blockStart:"2026-11-23", weights:{}}, meta:{onboarded:true, hideInstall:true}};
(async () => {
  const b = await chromium.launch(), errs = [], fail = m => errs.push('FAIL ' + m);
  const ctx = await b.newContext({ ...devices['iPhone 13'], viewport:{width:390,height:844}, deviceScaleFactor:1, colorScheme:CS, serviceWorkers:'block', timezoneId:'Europe/Paris' });
  await ctx.clock.setSystemTime(new Date('2026-12-10T19:00:00+01:00'));
  await ctx.addInitScript(`sessionStorage.setItem('kz-intro','1'); if (!sessionStorage.getItem('i')) { sessionStorage.setItem('i','1'); localStorage.setItem('kuzushi.v1', ${JSON.stringify(JSON.stringify(v1))}); }`);
  const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errs.push(m.text()); });
  await p.goto((process.env.BASE || 'http://localhost:8791') + '/'); await p.waitForTimeout(700);
  await p.evaluate(() => { if (typeof BGX !== 'undefined') BGX.hold = true; });
  const ov = async n => { const sw = await p.evaluate(() => document.documentElement.scrollWidth); if (sw > 390) errs.push('OVERFLOW ' + n); };
  const shot = async n => { try { await p.screenshot({path:OUT + n + '.png', fullPage:true, timeout:15000}); } catch {} };
  const txt = () => p.evaluate(() => document.querySelector('#view').innerText);
  const add = async (from, w, n, to) => {
    await p.click(`#js-${from} > .jx-k > .jx-add [data-act="jx-add"][data-v="${w}"]`); await p.waitForTimeout(250);
    await p.fill('#jq-n', n); await p.fill('#jq-b', to); await p.click('[data-act="jx-save"]'); await p.waitForTimeout(300);
  };
  const sid = n => p.evaluate(n => jFind(n)?.id, n);

  // 1. L'onglet, et le départ seul
  if (await p.locator('.tabbar button').count() !== 5) fail('cinq onglets');
  await p.click('.tabbar [data-tab="jeu"]'); await p.waitForTimeout(300);
  const t0 = await txt(); if (!/Mon jeu/.test(t0) || !/Début du combat : on checke/.test(t0) || await p.locator('.jx-s').count() !== 1) fail('départ seul : ' + t0.slice(0, 300));
  await shot('0-vide'); await ov('vide');

  // 2. Je tire la garde → ma garde ; s'il passe en knee cut → sous le côté ; je recompose → ma garde (relié)
  await add('start', 'moi', 'Tirer la garde', 'Ma garde');
  const g = await sid('Ma garde'); if (!g) fail('situation « Ma garde » créée');
  await add(g, 'lui', 'Il passe en knee cut', 'Sous le côté');
  const c = await sid('Sous le côté');
  await add(c, 'moi', 'Recomposer la garde', 'ma garde');
  await add(g, 'moi', 'Triangle', 'Soumission');
  const J = await p.evaluate(() => ({s:P().jeu.s.length, e:P().jeu.e.length, techs:DB.techs.map(t => t.n), link:document.querySelectorAll('.jx-ln').length, end:document.querySelectorAll('.jx-s.end').length}));
  console.log(JSON.stringify(J));
  if (J.s !== 4 || J.e !== 4 || J.techs.join() !== 'Tirer la garde,Recomposer la garde,Triangle' || J.link !== 1 || J.end !== 1) fail('jeu construit : ' + JSON.stringify(J));
  const t1 = await txt(); if (/Sans réponse/.test(t1)) fail('plus de situation sans réponse : ' + t1.slice(0, 400));
  await shot('1-jeu'); await ov('jeu');

  // 3. S'il sprawl sur mon single leg : la situation n'a pas encore de réponse
  await add('start', 'moi', 'Single leg', 'Single leg');
  const sl = await sid('Single leg'); await add(sl, 'lui', 'Il sprawl', 'Front headlock subi');
  const t2 = await txt(); if (!/Sans réponse[\s\S]*Front headlock subi/.test(t2)) fail('sans réponse : ' + t2.slice(0, 600));
  if (!await p.locator('.jx-s.imp').count()) fail('situation sans réponse marquée');

  // 4. La situation : sa séance positionnelle, tirée du jeu
  await p.click(`#js-${c} > .jx-h .jx-sn`); await p.waitForTimeout(250);
  await p.click('[data-act="pg-drill"]'); await p.waitForTimeout(250);
  const dr = await p.evaluate(() => document.querySelector('.sheet').innerText);
  if (!/Depuis ton jeu/.test(dr) || !/Recomposer la garde/.test(dr)) fail('séance positionnelle du jeu : ' + dr.slice(0, 300));
  await p.evaluate(() => closeSheet());

  // 5. Le sparring express propose les options du jeu ; cochées, elles comptent
  const kind = await p.evaluate(() => sessions('combat')[0].id);
  await p.evaluate(k => go('seances', k), kind); await p.waitForTimeout(300);
  const chips = await p.$$eval('.pg-sp [data-f="ok"]', e => e.map(x => x.textContent));
  if (!chips.includes('Triangle') || !chips.includes('Recomposer la garde')) fail('sparring : options du jeu ' + chips);
  await p.click('.pg-sp [data-f="ok"]:text("Triangle")'); await p.waitForTimeout(200);
  await p.click('.tabbar [data-tab="jeu"]'); await p.waitForTimeout(300);
  if (!/Triangle 1× en sparring/.test(await txt())) fail('réussite affichée dans le jeu');

  // 6. Modifier une branche, puis la supprimer (la suite part avec, sauf ce qui reste relié)
  const e1 = await p.evaluate(() => P().jeu.e.find(e => e.n === 'passe en knee cut').id);
  await p.click(`[data-act="jx-e"][data-k="${e1}"]`); await p.waitForTimeout(250);
  await p.fill('#jq-n', 'Il passe en toreando'); await p.click('[data-act="jx-save"]'); await p.waitForTimeout(250);
  if (!/S'il passe en toreando/.test(await txt())) fail('branche modifiée');
  await p.click(`[data-act="jx-e"][data-k="${e1}"]`); await p.waitForTimeout(250);
  await p.click('[data-act="jx-del"]'); await p.waitForTimeout(250);
  const J2 = await p.evaluate(() => ({s:P().jeu.s.map(s => s.n), e:P().jeu.e.length}));
  if (J2.s.includes('Sous le côté') || !J2.s.includes('Ma garde') || J2.e !== 4) fail('suppression : ' + JSON.stringify(J2));

  // 6b. Une action sans arrivée : la suite s'accroche à l'action elle-même
  const nE = await p.evaluate(() => P().jeu.e.length), nS = await p.evaluate(() => P().jeu.s.length);
  await add('start', 'moi', 'Je tire la garde assis', '');
  const x = await p.evaluate(() => P().jeu.s.find(s => s.x && s.n === 'tire la garde assis')?.id);
  if (!x || await p.locator(`#js-${x} .jx-sn`).count()) fail('action sans arrivée : pas de case de position');
  await add(x, 'lui', 'Il se relève et recule', '');
  const y = await p.evaluate(() => P().jeu.s.find(s => s.x && s.n === 'se relève et recule')?.id);
  const t3 = await txt(); if (!/Sans réponse[\s\S]*Après « il se relève et recule »/.test(t3) || !await p.locator(`#js-${y} .jx-im`).count()) fail('réponse attendue après son action : ' + t3.slice(0, 500));
  await add(y, 'moi', 'Je le suis en single leg', '');
  if (/Après « il se relève et recule »/.test(await txt())) fail('réponse trouvée');
  // puis on lui donne une arrivée : la suite reste accrochée
  const e2 = await p.evaluate(() => P().jeu.e.find(e => e.n === 'tire la garde assis').id);
  await p.click(`[data-act="jx-e"][data-k="${e2}"]`); await p.waitForTimeout(250);
  await p.fill('#jq-b', 'Ma garde'); await p.click('[data-act="jx-save"]'); await p.waitForTimeout(300);
  const J3 = await p.evaluate(e2 => { const e = P().jeu.e.find(z => z.id === e2), b = jS(e.b); return {b:b.n, x:!!b.x, kids:jOut(b.id).map(z => z.n)}; }, e2);
  if (J3.b !== 'Ma garde' || J3.x || !J3.kids.includes('se relève et recule') || !J3.kids.includes('Triangle')) fail('arrivée ajoutée après coup : ' + JSON.stringify(J3));
  if (await p.evaluate(() => P().jeu.e.length) !== nE + 3) fail('branches après les actions');
  await shot('2-actions'); await ov('actions');

  // 6c. Une branche ajoutée par erreur puis supprimée : sa technique part avec (et « Annuler » remet tout)
  const nT = await p.evaluate(() => DB.techs.length);
  await add('start', 'moi', 'Je fais une erreur', '');
  if (await p.evaluate(() => DB.techs.length) !== nT + 1) fail('technique créée');
  if (await p.evaluate(() => DB.techs.some(t => t.n === 'Fais une erreur')) !== true) fail('« Je » en trop retiré du nom');
  const eErr = await p.evaluate(() => P().jeu.e.find(e => e.n === 'fais une erreur').id);
  await p.click(`[data-act="jx-e"][data-k="${eErr}"]`); await p.waitForTimeout(250); await p.click('[data-act="jx-del"]'); await p.waitForTimeout(300);
  if (await p.evaluate(() => DB.techs.length) !== nT || /Pas encore dans ton jeu/.test(await txt())) fail('technique de la branche supprimée');
  await p.click('#toast button, .toast button'); await p.waitForTimeout(300);
  if (await p.evaluate(() => DB.techs.some(t => t.n === 'Fais une erreur') && P().jeu.e.some(e => e.n === 'fais une erreur')) !== true) fail('annuler remet la branche et sa technique');
  const eErr2 = await p.evaluate(() => P().jeu.e.find(e => e.n === 'fais une erreur').id);
  await p.click(`[data-act="jx-e"][data-k="${eErr2}"]`); await p.waitForTimeout(250); await p.click('[data-act="jx-del"]'); await p.waitForTimeout(300);
  // une technique à la main, pas placée : « Ignorer »
  await p.evaluate(() => { DB.techs.push({id:'main', n:'Kimura de la garde', pos:'Garde fermée', disc:'both', status:'drill', review:true, created:'2026-12-01', updated:'2026-12-01', note:''}); render(); });
  if (!/Pas encore dans ton jeu[\s\S]*Kimura de la garde/.test(await txt())) fail('technique à placer');
  await p.click('[data-act="jx-nojeu"][data-k="main"]'); await p.waitForTimeout(250);
  if (/Pas encore dans ton jeu/.test(await txt()) || !await p.evaluate(() => !!techOf('main'))) fail('ignorer sans supprimer');

  // 7. Rechargé : tout est là
  await p.reload(); await p.waitForTimeout(700);
  if (await p.evaluate(() => P().jeu?.e?.length) !== 7) fail('jeu gardé après rechargement');

  console.log(errs.length ? errs.join('\n') : 'jeu OK');
  process.exitCode = errs.length ? 1 : 0; await b.close();
})();
