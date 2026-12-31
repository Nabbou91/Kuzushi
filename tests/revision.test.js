// Révision du jour (2.49) : file des fiches travaillées dues, chacune en exercice interactif noté tout seul, intervalles, reprise, bilan, mémorisation sur la fiche ;
// ouvrir une fiche ne la met ni en cours ni en révision
const { chromium, devices } = require('./pw');
const CS = process.env.CS || 'light', OUT = __dirname + '/shots/' + CS + '-R';
const DORIAN = require('./fixtures/dorian-course.json');
const v1 = {v:1, logs:{}, prof:{age:24, height:173, startW:71.4, blockStart:"2026-11-23", weights:{}, courses:[DORIAN]}, meta:{onboarded:true, hideInstall:true}};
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
  // ouvrir une fiche ne suffit pas : ni « en cours », ni en révision, ni dans « Fiches étudiées »
  await p.evaluate(() => go("seances", "fiche:olivarez-outside:13")); await p.waitForTimeout(300);
  const op = await p.evaluate(() => { const k = fkey(vidOf('olivarez-outside'), 13); return {st:vkStatus(k), d:revQueue(addDays(today(), 1)).length, pool:qzPool('etudiees').length}; });
  if (op.st !== 'apprendre' || op.d || op.pool) fail('fiche seulement ouverte comptée comme étudiée ' + JSON.stringify(op));
  // la travailler (statut « En cours ») : elle revient demain, pas aujourd'hui
  await p.evaluate(() => vkSetStatus(fkey(vidOf('olivarez-outside'), 13), 'cours'));
  if (await p.evaluate(() => revQueue().length) !== 0) fail('fiche du jour déjà en révision');
  if (await p.evaluate(() => revQueue(addDays(today(), 1)).length) !== 1) fail('fiche travaillée absente demain');
  // trois fiches travaillées hier, une à retravailler
  await p.evaluate(() => { const v = vidOf('olivarez-outside'); [7, 15, 24].forEach(i => vkSet(fkey(v, i), {seen:addDays(today(), -1), stAt:addDays(today(), -1), st:'cours'})); vkSet(fkey(v, 24), {st:'retravailler'}); });
  await p.evaluate(() => go("jour", null)); await p.waitForTimeout(400);
  const card = await p.textContent('.rv-mini'); console.log('carte', card.replace(/\s+/g, ' ').trim()); if (!/3 fiches à revoir/.test(card)) fail('carte du jour');
  await shot({path:OUT + '0-carte.png'}, '.rv-mini');
  await p.click('.rv-mini'); await p.waitForSelector('.qz-q'); await p.waitForTimeout(200); await ov('question');
  const R0 = await p.evaluate(() => ({first:state.qz.items[0].k === fkey(vidOf('olivarez-outside'), 24), n:state.qz.items.length, types:state.qz.items.map(q => q.type), recall:!!document.querySelector('[data-act="rv-show"]')}));
  console.log('révision', JSON.stringify(R0));
  if (!R0.first) fail('fiche à retravailler pas en premier'); if (R0.n !== 4) fail('3 fiches dues + 1 fiche étudiée pour compléter (2.52) : ' + R0.n); if (R0.recall) fail('encore « réponds de tête »');
  await shot({path:OUT + '1-question.png'});
  const answer = async ok => { const q = await p.evaluate(() => { const q = state.qz.items[state.qz.at]; return {type:q.type, ok:q.opts ? q.opts.findIndex(o => o.ok) : -1, n:q.steps?.length}; });
    if (q.type === 'ordre') { const seq = ok ? Array.from({length:q.n}, (_, x) => x) : [1, 0, ...Array.from({length:q.n - 2}, (_, x) => x + 2)]; for (const x of seq) await p.click(`[data-act="qz-ord"][data-v="${x}"]`); await p.click('[data-act="qz-ord-check"]'); }
    else await p.click(`[data-act="qz-pick"][data-v="${ok ? q.ok : (q.ok + 1) % 4}"]`);
    await p.waitForTimeout(150); };
  await answer(true); await shot({path:OUT + '2-reponse.png'}); await p.click('[data-act="qz-next"]'); await p.waitForTimeout(150);
  // reprise après être parti
  await p.evaluate(() => go("jour", null)); await p.waitForTimeout(200);
  if (!/Reprendre/.test(await p.textContent('.rv-mini'))) fail('reprise');
  await p.click('.rv-mini'); await p.waitForTimeout(250);
  if (await p.evaluate(() => state.qz.at) !== 1) fail('reprise au bon exercice');
  await answer(true); await p.click('[data-act="qz-next"]'); await p.waitForTimeout(150);
  await answer(false); await p.click('[data-act="qz-next"]'); await p.waitForTimeout(150);
  await answer(true); await p.click('[data-act="qz-next"]'); await p.waitForTimeout(250);
  const S = await p.evaluate(() => state.qz.items.map(q => vk(q.k).sr)); console.log('intervalles', JSON.stringify(S.map(x => [x.iv, x.due])));
  if (S[0].iv !== 3 || S[1].iv !== 4 || S[2].iv !== 1 || S[2].due !== '2026-12-11') fail('intervalles');
  if (!/Révision terminée/.test(await p.textContent('h1'))) fail('bilan de fin'); await shot({path:OUT + '3-fin.png'});
  // une fiche sue à chaque échéance : 4 j puis 10 j. Revue plusieurs fois le même jour, rien ne bouge (4.14) ; revue avant l'heure, l'intervalle ne rallonge pas
  const iv = await p.evaluate(() => { const k = state.qz.items[2].k, x = () => vk(k).sr, R = [], passe = (n, due) => { x().last = addDays(today(), -n); x().due = due || today(); };
    revGrade(k, 2); revGrade(k, 2); R.push(x().iv, x().due === addDays(today(), 1)); passe(1); revGrade(k, 2); R.push(x().iv); passe(4); revGrade(k, 2); R.push(x().iv);
    revGrade(k, 2); revGrade(k, 2); R.push(x().iv); passe(3, addDays(today(), 7)); revGrade(k, 2); R.push(x().iv); revGrade(k, 0); R.push(x().iv); passe(4); x().iv = 4; revGrade(k, 2); return R; });
  if (iv.join() !== '1,true,4,10,10,10,1') fail('allongement de l\'intervalle : ' + iv);
  // la fiche montre sa mémorisation
  await p.evaluate(() => go("seances", "fiche:olivarez-outside:15")); await p.waitForTimeout(300);
  await p.evaluate(() => document.querySelector('details.fk-more').open = true); const mem = await p.locator('.fk-dim').nth(1).textContent(); console.log('mémorisation', mem.replace(/\s+/g, ' ').trim()); if (!/Fragile|En place|Solide/.test(mem)) fail('mémorisation sur la fiche');
  // série : semaines, pas jours
  if (await p.evaluate(() => revWeeks()) !== 1) fail('série de semaines');
  console.log('errors', JSON.stringify(errs)); process.exitCode = errs.length ? 1 : 0; await b.close();
})();
