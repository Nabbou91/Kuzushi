// Quiz : questions tirées des fiches (une seule bonne réponse, options distinctes), réponses notées sur la fiche,
// fiche réussie validée, fiche ratée renvoyée en révision le lendemain, résultat ; barre de la vidéo qu'on fait glisser
const { chromium, devices } = require('playwright');
const CS = process.env.CS || 'light', OUT = __dirname + '/shots/' + CS + '-Q';
const v1 = {v:1, logs:{}, prof:{age:24, height:173, startW:71.4, blockStart:"2026-11-23", weights:{}}, meta:{onboarded:true, hideInstall:true}};
(async () => {
  const b = await chromium.launch({args:['--autoplay-policy=no-user-gesture-required']}), errs = [], fail = m => errs.push('FAIL ' + m);
  const ctx = await b.newContext({ ...devices['iPhone 13'], viewport:{width:390,height:844}, deviceScaleFactor:1, colorScheme:CS, serviceWorkers:'block', timezoneId:'Europe/Paris' });
  await ctx.addInitScript(`sessionStorage.setItem('kz-intro','1'); if (!sessionStorage.getItem('i')) { sessionStorage.setItem('i','1'); localStorage.setItem('kuzushi.v1', ${JSON.stringify(JSON.stringify(v1))}); }`);
  const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  const ov = async n => { const sw = await p.evaluate(() => document.documentElement.scrollWidth); if (sw > 390) errs.push('OVERFLOW ' + n); };
  const shot = async (o, el) => { try { await (el ? p.locator(el).screenshot({...o, timeout:15000}) : p.screenshot({...o, timeout:15000})); } catch (e) { console.log('capture ignorée'); } };
  await p.goto((process.env.BASE || 'http://localhost:8791') + '/'); await p.waitForTimeout(600);
  await p.evaluate(() => { if (typeof BGX !== 'undefined') BGX.hold = true; });
  // toutes les questions possibles sur le cours livré : 4 options distinctes, une seule bonne
  const Qa = await p.evaluate(() => allFiches().flatMap(z => qzQuestions(z).map(q => ({k:z.k, type:q.type, n:q.opts.length, ok:q.opts.filter(o => o.ok).length, uniq:new Set(q.opts.map(o => o.t)).size}))));
  const types = [...new Set(Qa.map(q => q.type))]; console.log('questions possibles', Qa.length, 'types', types.join(','));
  if (Qa.length < 30 || Qa.some(q => q.n !== 4 || q.ok !== 1 || q.uniq !== 4) || types.length < 4) fail('questions mal formées');
  // le quiz depuis l'École
  await p.click('.tabbar [data-tab="ecole"]'); await p.waitForTimeout(300);
  await p.click('.qz-card'); await p.waitForSelector('[data-act="qz-go"]'); await p.waitForTimeout(500); await shot({path:OUT + '0-choix.png'});
  if (await p.locator('[data-act="qz-scope"][data-v="etudiees"]').isEnabled()) fail('fiches étudiées proposées alors qu\'aucune ne l\'est');
  await p.click('[data-act="qz-scope"][data-v="tout"]'); await p.click('[data-act="qz-n"][data-v="5"]'); await p.click('[data-act="qz-go"]'); await p.waitForTimeout(400); await ov('question');
  const items = await p.evaluate(() => state.qz.items.map(q => ({k:q.k, ok:q.opts.findIndex(o => o.ok)})));
  if (items.length !== 5 || new Set(items.map(x => x.k)).size !== 5) fail('5 questions sur 5 fiches différentes');
  await shot({path:OUT + '1-question.png'});
  for (let j = 0; j < 5; j++) {
    const pick = j === 2 ? (items[j].ok + 1) % 4 : items[j].ok;
    await p.click(`[data-act="qz-pick"][data-v="${pick}"]`); await p.waitForTimeout(150);
    if (j === 2) { if (!/Pas tout à fait/.test(await p.textContent('.qz-why'))) fail('mauvaise réponse non signalée'); await shot({path:OUT + '2-faux.png'}); }
    await p.click('[data-act="qz-next"]'); await p.waitForTimeout(150);
  }
  if (!/4 bonnes réponses sur 5/.test(await p.textContent('.screen'))) fail('résultat'); await shot({path:OUT + '3-resultat.png'}); await ov('résultat');
  const R = await p.evaluate(ks => ks.map(k => { const x = vk(k); return {qz:x.qz, know:x.know, seen:x.seen, due:srDue(k)}; }), items.map(x => x.k));
  console.log('fiches', JSON.stringify(R.map(r => [r.qz.map(q => q[1]).join(''), r.know || 0, r.due])));
  R.forEach((r, j) => { if (r.qz?.length !== 1) fail('réponse non notée sur la fiche ' + j); if (j !== 2 && r.know !== 2) fail('fiche réussie non validée ' + j); });
  if (R[2].know === 2 || R[2].due !== await p.evaluate(() => addDays(today(), 1))) fail('fiche ratée pas renvoyée en révision');
  // la fiche montre le quiz
  const k0 = await p.evaluate(k => { const z = allFiches().find(f => f.k === k); go("ecole", `fiche:${z.v.id}:${z.i}`); return k; }, items[0].k); await p.waitForTimeout(300);
  if (!/quiz : 1 sur 1/.test(await p.textContent('.fk-dim'))) fail('quiz non affiché sur la fiche');
  // barre de la vidéo : un doigt posé au milieu amène au milieu de l'extrait, glisser fait suivre
  await p.evaluate(() => { VIDEOS.push({id:"clipq", n:"Clip", a:"Test", src:"file", dur:60, lang:"test", d:"", ch:[{t:0, n:"Un", det:[["a", 2]]}, {t:20, n:"Deux", det:[["b", 22]]}]}); go("ecole", "video:clipq"); });
  await p.waitForTimeout(300); await p.locator('input[data-vfile="clipq"]').setInputFiles(__dirname + '/clip-test.webm'); await p.waitForTimeout(1000);
  await p.evaluate(() => go("ecole", "fiche:clipq:1")); await p.waitForTimeout(1200);
  const box = await p.locator('.vs-scrub').boundingBox(); const tr = await p.locator('.vs-track').boundingBox();
  await p.mouse.move(tr.x + tr.width * .5, box.y + box.height / 2); await p.mouse.down(); await p.waitForTimeout(150);
  const mid = await p.evaluate(() => ({t:VS.vd.currentTime, drag:VS.drag}));
  await p.mouse.move(tr.x + tr.width * .9, box.y + box.height / 2, {steps:6}); await p.waitForTimeout(150); await p.mouse.up(); await p.waitForTimeout(300);
  const end = await p.evaluate(() => VS.vd.currentTime);
  console.log('glisser', JSON.stringify({mid, end}), 'extrait 20 à 60'); if (Math.abs(mid.t - 40) > 1.5 || !mid.drag || Math.abs(end - 56) > 1.5) fail('barre de la vidéo');
  await shot({path:OUT + '4-barre.png'}, '#vstudy');
  console.log('errors', JSON.stringify(errs)); process.exitCode = errs.length ? 1 : 0; await b.close();
})();
