// S'entraîner (2.48, à la place du quiz) : devine la suite, que fais-tu, remets dans l'ordre. Une seule bonne réponse, options distinctes,
// réponses notées sur la fiche, fiche réussie validée, fiche ratée renvoyée en révision le lendemain ; la suite jouée dans la vidéo ; barre de la vidéo
const { chromium, devices } = require('playwright');
const CS = process.env.CS || 'light', OUT = __dirname + '/shots/' + CS + '-Q';
const DORIAN = require('./fixtures/dorian-course.json');
const v1 = {v:1, logs:{}, prof:{age:24, height:173, startW:71.4, blockStart:"2026-11-23", weights:{}, courses:[DORIAN]}, meta:{onboarded:true, hideInstall:true}};
(async () => {
  const b = await chromium.launch({args:['--autoplay-policy=no-user-gesture-required']}), errs = [], fail = m => errs.push('FAIL ' + m);
  const ctx = await b.newContext({ ...devices['iPhone 13'], viewport:{width:390,height:844}, deviceScaleFactor:1, colorScheme:CS, serviceWorkers:'block', timezoneId:'Europe/Paris' });
  await ctx.addInitScript(`sessionStorage.setItem('kz-intro','1'); if (!sessionStorage.getItem('i')) { sessionStorage.setItem('i','1'); localStorage.setItem('kuzushi.v1', ${JSON.stringify(JSON.stringify(v1))}); }`);
  const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  const ov = async n => { const sw = await p.evaluate(() => document.documentElement.scrollWidth); if (sw > 390) errs.push('OVERFLOW ' + n); };
  const shot = async (o, el) => { try { await (el ? p.locator(el).screenshot({...o, timeout:15000}) : p.screenshot({...o, timeout:15000})); } catch (e) { console.log('capture ignorée'); } };
  await p.goto((process.env.BASE || 'http://localhost:8791') + '/'); await p.waitForTimeout(600);
  await p.evaluate(() => { if (typeof BGX !== 'undefined') BGX.hold = true; });
  // tous les exercices possibles sur le cours livré
  const Qa = await p.evaluate(() => allFiches().flatMap(z => qzQuestions(z).map(q => ({k:z.k, type:q.type, n:q.opts?.length, ok:q.opts?.filter(o => o.ok).length, uniq:q.opts ? new Set(q.opts.map(o => o.t)).size : 0, steps:q.steps?.length, sh:q.sh}))));
  const types = [...new Set(Qa.map(q => q.type))]; console.log('exercices possibles', Qa.length, 'types', types.join(','));
  if (Qa.length < 30 || types.sort().join() !== 'ordre,sit,suite') fail('types d\'exercices ' + types);
  if (Qa.filter(q => q.type !== 'ordre').some(q => q.n !== 4 || q.ok !== 1 || q.uniq !== 4)) fail('choix mal formés');
  if (Qa.filter(q => q.type === 'ordre').some(q => q.steps < 3 || q.sh.every((x, y) => x === y))) fail('ordre mal formé');
  // « Que fais-tu ? » ne propose jamais une fiche qui part de la même situation
  const amb = await p.evaluate(() => allFiches().flatMap(z => qzQuestions(z).filter(q => q.type === 'sit' && !z.c.react?.length).map(q => q.opts.filter(o => !o.ok).some(o => { const f = allFiches().find(y => y.c.n === o.t); return f && norm(f.c.pos) === norm(z.c.pos); }))).some(Boolean));
  if (amb) fail('« Que fais-tu ? » ambigu');
  // depuis l'École
  await p.click('.tabbar [data-tab="ecole"]'); await p.waitForTimeout(300);
  await p.click('.qz-card'); await p.waitForSelector('[data-act="qz-go"]'); await p.waitForTimeout(500); await shot({path:OUT + '0-choix.png'});
  if (await p.locator('[data-act="qz-scope"][data-v="etudiees"]').isEnabled()) fail('fiches étudiées proposées alors qu\'aucune ne l\'est');
  await p.click('[data-act="qz-scope"][data-v="tout"]'); await p.click('[data-act="qz-n"][data-v="5"]'); await p.click('[data-act="qz-go"]'); await p.waitForSelector('.qz-q'); await p.waitForTimeout(300); await ov('question');
  const items = await p.evaluate(() => state.qz.items.map(q => ({k:q.k, type:q.type, ok:q.opts ? q.opts.findIndex(o => o.ok) : -1, n:q.steps?.length, sh:q.sh})));
  console.log('séance', items.map(x => x.type).join(','));
  if (items.length !== 5 || new Set(items.map(x => x.k)).size !== 5) fail('5 exercices sur 5 fiches différentes');
  if (new Set(items.map(x => x.type)).size < 2) fail('les exercices ne s\'alternent pas');
  await shot({path:OUT + '1-question.png'});
  for (let j = 0; j < 5; j++) { const it = items[j];
    if (it.type === 'ordre') {
      const seq = j === 2 ? [1, 0, ...Array.from({length:it.n - 2}, (_, x) => x + 2)] : Array.from({length:it.n}, (_, x) => x);
      for (const x of seq) { await p.click(`[data-act="qz-ord"][data-v="${x}"]`); await p.waitForTimeout(60); }
      if (j !== 2) await shot({path:OUT + '1b-ordre.png'});
      await p.click('[data-act="qz-ord-check"]'); await p.waitForTimeout(150);
    } else { await p.click(`[data-act="qz-pick"][data-v="${j === 2 ? (it.ok + 1) % 4 : it.ok}"]`); await p.waitForTimeout(150); }
    if (j === 2) { if (!/Pas tout à fait/.test(await p.textContent('.qz-why'))) fail('mauvaise réponse non signalée'); await shot({path:OUT + '2-faux.png'}); }
    else if (!/Bien vu/.test(await p.textContent('.qz-why'))) fail('bonne réponse non reconnue ' + it.type);
    await p.click('[data-act="qz-next"]'); await p.waitForTimeout(150);
  }
  if (!/4 réussis sur 5/.test(await p.textContent('.screen'))) fail('résultat'); await shot({path:OUT + '3-resultat.png'}); await ov('résultat');
  const R = await p.evaluate(ks => ks.map(k => { const x = vk(k); return {qz:x.qz, know:x.know, seen:x.seen, due:srDue(k)}; }), items.map(x => x.k));
  console.log('fiches', JSON.stringify(R.map(r => [r.qz.map(q => q[1]).join(''), r.know || 0, r.due])));
  R.forEach((r, j) => { if (r.qz?.length !== 1) fail('réponse non notée sur la fiche ' + j); if (j !== 2 && r.know !== 2) fail('fiche réussie non validée ' + j); });
  if (R[2].know === 2 || R[2].due !== await p.evaluate(() => addDays(today(), 1))) fail('fiche ratée pas renvoyée en révision');
  // la fiche montre les exercices
  await p.evaluate(k => { const z = allFiches().find(f => f.k === k); go("ecole", `fiche:${z.v.id}:${z.i}`); }, items[0].k); await p.waitForTimeout(300);
  if (!/exercices : 1 sur 1/.test(await p.textContent('.fk-dim'))) fail('exercices non affichés sur la fiche');
  // « Devine la suite » avec la vidéo du téléphone : l'extrait s'arrête avant le détail, la réponse se joue ensuite
  await p.evaluate(() => { VIDEOS.push({id:"clipv", n:"Clip", a:"Test", src:"file", dur:60, lang:"test", d:"", ch:[{t:0, n:"Un", pos:"Debout", det:[["Pied avant dehors", 3], ["Main sur la nuque", 8], ["Tirer vers le bas", 12]]}, {t:20, n:"Deux", pos:"Il recule", det:[["Suivre ses hanches", 24], ["Genou au sol", 28], ["Changer d'angle", 33]]}]}); go("ecole", "video:clipv"); });
  await p.waitForTimeout(300); await p.locator('input[data-vfile="clipv"]').setInputFiles(__dirname + '/clip-test.webm'); await p.waitForTimeout(1000);
  await p.evaluate(() => go("ecole", null)); await p.waitForTimeout(200);
  const V = await p.evaluate(async () => { const S_ = await qzVids("tout", null); const z = allFiches().find(f => f.v.id === "clipv" && f.i === 1); let q; for (let n = 0; n < 30 && !q; n++) q = qzQuestions(z, v => S_.has(v.id)).find(x => x.type === "suite" && x.clip);
    state.qz = {items:[{...q, k:z.k, vid:"clipv", i:1, n:z.c.n}], at:0, pick:null, res:[], ord:[]}; QZV.el = null; go("ecole", "quiz"); return {has:S_.has("clipv"), clip:q.clip, rev:q.rev}; });
  await p.waitForFunction(() => { const vd = document.querySelector('#qz-media video'); return vd && vd.currentTime > 1 && vd.paused; }, null, {timeout:15000}).catch(() => {});
  const P1 = await p.evaluate(() => { const vd = document.querySelector('#qz-media video'); return vd ? {t:vd.currentTime, paused:vd.paused} : null; });
  console.log('devine la suite', JSON.stringify(V), JSON.stringify(P1));
  if (!V.has || !P1 || !P1.paused || P1.t > V.clip[1] + .25 || P1.t < V.clip[1] - 1) fail('extrait arrêté avant le détail ' + JSON.stringify(P1));
  await shot({path:OUT + '5-suite.png'});
  await p.click('[data-act="qz-pick"][data-v="0"]'); await p.waitForTimeout(800);
  const P2 = await p.evaluate(() => { const vd = document.querySelector('#qz-media video'); return vd ? {t:vd.currentTime, paused:vd.paused} : null; });
  if (!P2 || P2.t < V.rev[0] - .2) fail('la suite ne se joue pas après la réponse ' + JSON.stringify(P2));
  await shot({path:OUT + '6-suite-reponse.png'});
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
