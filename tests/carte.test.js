// 2.71 : la carte d'un cours. Les fiches reliées comme « Mon jeu » : regroupées par position de départ, avec les réactions
// de l'adversaire (« S'il… » → ta réponse), les enchaînements, et un renvoi vers une autre fiche quand elle est nommée.
const { chromium, devices } = require('playwright');
const CS = process.env.CS || 'light', OUT = __dirname + '/shots/' + CS + '-C';
const v1 = {v:1, logs:{}, prof:{age:24, height:173, startW:71.4, blockStart:"2026-11-23", weights:{}}, meta:{onboarded:true, hideInstall:true}};
const COURSE = {id:'demi-c', n:'Half guard system', a:'Coach', dur:600, src:'file', lang:'anglais', disc:'no-gi', d:'Un cours.', ch:[
  {t:0, n:'Sous-crochet et retour', pos:'Demi-garde dessous, sous-crochet', det:[['Premier détail', 2]],
    react:["S'il recule la hanche : passe au renversement old school", "Si l'adversaire écrase ta tête, reprends le cadre", "Il cherche le crossface"], next:['Prendre le dos']},
  {t:60, n:'Renversement old school', pos:'Demi-garde dessous', det:[['Second détail', 61]]},
  {t:120, n:'Passage knee cut', pos:'Face à la demi-garde', det:[['Troisième', 121]], next:['Finir en montée']}]};
(async () => {
  const b = await chromium.launch(), errs = [], fail = m => errs.push('FAIL ' + m);
  const ctx = await b.newContext({ ...devices['iPhone 13'], viewport:{width:390,height:844}, deviceScaleFactor:1, colorScheme:CS, serviceWorkers:'block', timezoneId:'Europe/Paris' });
  await ctx.clock.setSystemTime(new Date('2026-12-10T19:00:00+01:00'));
  await ctx.addInitScript(`sessionStorage.setItem('kz-intro','1'); if (!sessionStorage.getItem('i')) { sessionStorage.setItem('i','1'); localStorage.setItem('kuzushi.v1', ${JSON.stringify(JSON.stringify(v1))}); }`);
  const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errs.push(m.text()); });
  await p.goto((process.env.BASE || 'http://localhost:8791') + '/'); await p.waitForTimeout(700);
  await p.evaluate(() => { if (typeof BGX !== 'undefined') BGX.hold = true; });
  const ov = async n => { const sw = await p.evaluate(() => document.documentElement.scrollWidth); if (sw > 390) errs.push('OVERFLOW ' + n); };
  const txt = () => p.evaluate(() => document.querySelector('#view').innerText);
  await p.evaluate(c => { courseSave(c); vSync(); go('ecole', 'video:demi-c'); }, COURSE); await p.waitForTimeout(300);

  // 1. Depuis le cours, la carte : repliée
  await p.click('.vc-plus > summary'); await p.click('.cr-all-go'); await p.waitForTimeout(500);
  let t = await txt();
  if (!/Carte du cours/.test(t) || !/3 fiches, 3 réactions de l'adversaire, 2 enchaînements/.test(t)) fail('en-tête : ' + t.slice(0, 300));
  if (!/Ma demi-garde[\s\S]*Sous-crochet et retour[\s\S]*3 réactions · 1 suite[\s\S]*Renversement old school[\s\S]*Sa demi-garde[\s\S]*Passage knee cut/.test(t)) fail('regroupé et replié : ' + t.slice(0, 700));
  if (/S'il recule la hanche/.test(t)) fail('replié par défaut');
  if (await p.locator('.cr-play').count() !== 3) fail('un bouton ▶ par fiche');
  try { await p.screenshot({path:OUT + '1-carte.png', fullPage:true}); } catch {} await ov('carte');

  // 2. Déplier une fiche : réactions coupées en « s'il » → réponse, enchaînements, renvoi interne
  await p.click('.cr-t[data-k="0"]'); await p.waitForTimeout(250); t = await txt();
  if (!/S'il recule la hanche\s*Je passe au renversement old school/.test(t)) fail('réaction coupée en « s\'il » → réponse');
  if (!/S'il écrase ta tête\s*Je reprends le cadre/.test(t) || !/S'il cherche le crossface/.test(t)) fail('autres formes de réaction');
  if (!/Ensuite Prendre le dos/.test(t)) fail('enchaînement');
  await p.click('.cr-ref[data-k="1"]'); await p.waitForTimeout(300);
  if (!await p.evaluate(() => state.crOpen.s.has(1)) || await p.evaluate(() => state.tab + state.sub) !== 'ecolecarte:demi-c') fail('renvoi : reste dans la carte et déplie la fiche');
  try { await p.screenshot({path:OUT + '2-ouverte.png', fullPage:true}); } catch {} await ov('ouverte');

  // 3. Une réaction dans mon jeu : « s'il … » puis ma réponse, depuis le check
  await p.click('.cr-add[data-v="0:0"]'); await p.waitForTimeout(250);
  await p.click('[data-act="jx-reactat"][data-k="start"]'); await p.waitForTimeout(300);
  const R = await p.evaluate(() => { const e = jeu().e.find(e => e.a === 'start'); const n = jOut(e.b); return [e.w, e.n, n[0]?.w, n[0]?.n, DB.techs.find(t => t.id === n[0]?.t)?.srcR?.c]; });
  if (JSON.stringify(R) !== JSON.stringify(['lui', 'recule la hanche', 'moi', 'passe au renversement old school', 0])) fail('réaction ajoutée au jeu : ' + JSON.stringify(R));

  // 4. La technique dans mon jeu, puis « Dans ton jeu » ; « Toute la fiche » ouvre la fiche
  await p.click('.cr-t[data-k="2"]'); await p.waitForTimeout(250);
  await p.click('[data-act="jx-placef"][data-v="2"]'); await p.waitForTimeout(250);
  await p.click('[data-act="jx-placeat"][data-k="start"]'); await p.waitForTimeout(250);
  await p.fill('#jq-b', 'Côté'); await p.click('[data-act="jx-save"]'); await p.waitForTimeout(300);
  const pl = await p.evaluate(() => { const t = DB.techs.find(t => t.src?.c === 2); return t && jPlaced(t.id) && t.n; });
  if (pl !== 'Passage knee cut') fail('ajouté au jeu : ' + pl);
  await p.evaluate(() => go('ecole', 'carte:demi-c')); await p.waitForTimeout(300);
  if (await p.locator('.cr-in').count() !== 1) fail('« Dans ton jeu » sur la carte');
  await p.click('#cr-f0 [data-sub="fiche:demi-c:0"]'); await p.waitForTimeout(300);
  if (await p.evaluate(() => state.sub) !== 'fiche:demi-c:0') fail('ouvrir la fiche');

  console.log(errs.length ? errs.join('\n') : 'carte OK');
  process.exitCode = errs.length ? 1 : 0; await b.close();
})();
