// Exercice sauté ou arrêté, barre et chrono immobiles au défilement, sonnerie écran verrouillé
const { chromium, devices } = require('./pw');
const CS = process.env.CS || 'light', OUT = __dirname + '/shots/' + CS + '-S';
const v1 = {v:1, logs:{}, prof:{age:24, height:173, startW:71.4, blockStart:"2026-12-07", weights:{}}, meta:{onboarded:true, hideInstall:true}};
(async () => {
  const b = await chromium.launch(), errs = [], fail = m => errs.push('FAIL ' + m);
  const ctx = await b.newContext({ ...devices['iPhone 13'], viewport:{width:390,height:844}, deviceScaleFactor:1, colorScheme:CS, serviceWorkers:'block' });
  await ctx.addInitScript(`sessionStorage.setItem('kz-intro','1'); if (!sessionStorage.getItem('i')) { sessionStorage.setItem('i','1'); localStorage.setItem('kuzushi.v1', ${JSON.stringify(JSON.stringify(v1))}); }`);
  const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto((process.env.BASE || 'http://localhost:8791') + '/'); await p.waitForTimeout(400);
  await p.click('[data-act="tab"][data-tab="seances"]'); await p.evaluate(() => { document.querySelector('.sm-all').open = true; }); await p.click('.sm-all [data-act="open"][data-k="puissance"]'); await p.waitForTimeout(300);
  // une série sur le 1er exercice, puis on l'arrête là
  await p.click('#ex0 .exh'); await p.click('#ex0 [data-act="log"][data-v="2"]'); await p.waitForTimeout(200);
  const pos = () => p.evaluate(() => [document.querySelector('.tabbar').getBoundingClientRect().top, document.querySelector('#timer').getBoundingClientRect().top]);
  const p0 = await pos(); await p.evaluate(() => { scroller().scrollTop = 900; }); await p.waitForTimeout(150); const p1 = await pos();
  console.log('barre/chrono avant', p0, 'après défilement', p1, '| défilé', await p.evaluate(() => scrTop()));
  if (p0.join() !== p1.join()) fail('barre ou chrono ont bougé');
  if (await p.evaluate(() => scrTop()) < 100) fail('pas de défilement');
  await p.evaluate(() => { scroller().scrollTop = 0; });
  // loin de la séance, le chrono devient une petite pastille ; la toucher ramène à la séance
  await p.evaluate(() => go('profil')); await p.waitForTimeout(200);
  const mini = await p.evaluate(() => { const t = document.querySelector('#timer'); return {mini:t.classList.contains('mini'), w:t.getBoundingClientRect().width}; });
  await p.screenshot({path:OUT + '0-pastille.png'}); await p.click('#timer .tn'); await p.waitForTimeout(250);
  const back = await p.evaluate(() => ({sub:state.sub, mini:document.querySelector('#timer').classList.contains('mini')}));
  console.log('pastille', JSON.stringify(mini), 'retour', JSON.stringify(back));
  if (!mini.mini || mini.w > 200 || back.sub !== 'puissance' || back.mini) fail('chrono en pastille');
  await p.click('#ex0 [data-act="skip-ex"]'); await p.waitForTimeout(200);
  const s1 = await p.evaluate(() => { const c = cur(), ex = exsToday(cs(), c)[0]; return {st:exState(ex, c), open:state.open}; });
  console.log('arrêté', JSON.stringify(s1)); if (!s1.st.skip || s1.st.d !== 1 || s1.open !== 1) fail('arrêt après 1 série');
  // sauter tout le reste : la séance se termine
  for (let i = 1; i < 7; i++) { await p.evaluate(() => document.getElementById('toast')?.remove()); /* le « Annuler » du saut d'avant peut être sous le doigt */ if (await p.locator(`#ex${i} [data-act="skip-ex"]`).count() === 0) await p.click(`#ex${i} [data-act="toggle"]`); await p.click(`#ex${i} [data-act="skip-ex"]`); await p.waitForTimeout(120); }
  const done = await p.evaluate(() => sessDone(S("puissance"))); console.log('séance finie', done); if (!done) fail('séance pas terminée');
  await p.screenshot({path:OUT + '0-saute.png'});
  // reprendre un exercice sauté
  await p.click('#ex3 [data-act="toggle"]'); await p.click('#ex3 [data-act="unskip-ex"]'); await p.waitForTimeout(150);
  if (await p.evaluate(() => sessDone(S("puissance")))) fail('reprise sans effet');
  // la progression ignore l'exercice sauté
  const sug = await p.evaluate(() => { const c = cur(), ex = exsToday(cs(), c)[2]; return !!(c.sets[ex.k] || []).length; }); if (sug) fail('séries fantômes');
  // sonnerie écran verrouillé : réglage, cloche pré-rendue, fichier de la bonne durée
  await p.evaluate(() => go('profil')); await p.waitForTimeout(150);
  const hasOpt = await p.evaluate(() => { P().lockBell = true; persist(); audio(); lbBell(); return true; }); await p.waitForTimeout(1200);
  const wav = await p.evaluate(() => { if (!LB.bell) return null; const bl = lbWav(90); return {bell:LB.bell.length, size:bl.size, sec:(bl.size - 44) / 2 / 16000}; });
  console.log('sonnerie', JSON.stringify(wav)); if (!wav || Math.abs(wav.sec - 93) > .1) fail('fichier de sonnerie');
  console.log('errors', JSON.stringify(errs)); process.exitCode = errs.length ? 1 : 0; await b.close();
})();
