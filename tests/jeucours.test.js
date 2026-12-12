// 2.73 : dans Mon jeu, ce que tes cours montrent d'ici (des fiches et des réactions précises, jamais un cours entier),
// le ▶ sur une option venue d'un cours, l'avancement de sa fiche comme badge, et la révision de ton jeu.
const { chromium, devices } = require('playwright');
const CS = process.env.CS || 'light', OUT = __dirname + '/shots/' + CS + '-JC';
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
  await p.evaluate(c => { courseSave(c); vSync(); go('jeu'); }, COURSE); await p.waitForTimeout(300);

  const sid = n => p.evaluate(n => P().jeu.s.find(s => s.n === n)?.id, n);
  const at = async id => { await p.evaluate(id => { jGoTo(id); render(); }, id); await p.waitForTimeout(200); };
  // une situation « Ma demi-garde » sous le check (créée comme dans l'app : une action et son arrivée)
  await p.evaluate(() => { const j = jeu(); j.s.push({id:'dg', n:'Ma demi-garde', note:''}); j.e.push({id:'e0', a:'start', b:'dg', w:'moi', n:'tire la demi-garde'}); persist(); });
  await at('dg');

  // 1. Les propositions : des fiches qui partent d'ici et des réactions, jamais le cours entier
  let t = await txt();
  if (!/Dans tes cours/.test(t) || !/Je Sous-crochet et retour[\s\S]*Half guard system/.test(t) || !/Je Renversement old school/.test(t)) fail('fiches proposées : ' + t.slice(0, 600));
  if (/Passage knee cut/.test(t)) fail('une fiche qui part d\'ailleurs est proposée');
  if (!/S'il recule la hanche\s*→ Je passe au renversement old school/.test(t)) fail('réaction proposée');
  if (await p.locator('.sg .jc-pl').count() < 2) fail('▶ sur les propositions');
  try { await p.screenshot({path:OUT + '1-propositions.png', fullPage:true}); } catch {} await ov('propositions');

  // 2. Ajouter une fiche : elle devient une option, quitte les propositions, garde son ▶ et l'avancement de sa fiche
  await p.click('.sg-add[data-v="demi-c:0"]'); await p.waitForTimeout(250);
  const e = await p.evaluate(() => { const e = P().jeu.e.find(x => x.n === 'Sous-crochet et retour'); return e && {w:e.w, src:techOf(e.t)?.src?.v, x:P().jeu.s.find(s => s.id === e.b)?.x}; });
  if (!e || e.w !== 'moi' || e.src !== 'demi-c' || e.x !== 1) fail('fiche ajoutée ' + JSON.stringify(e));
  t = await txt();
  if (await p.locator('.sg-add[data-v="demi-c:0"]').count()) fail('encore proposée après ajout');
  if (!/Sous-crochet et retour\s*à apprendre/.test(t)) fail('badge : avancement de la fiche ' + t.slice(0, 300));
  if (!await p.locator('.jc .jc-pl').count()) fail('▶ sur l\'option');
  await p.click('.jc .jc-pl'); await p.waitForTimeout(300); await p.evaluate(() => { document.querySelector('[data-act="vp-close"]')?.click(); closeSheet(); }); await p.waitForTimeout(200);
  await p.evaluate(() => { const k = fkey(vidOf('demi-c'), 0); VK()[k] = {...vk(k), know:2, prac:2}; persist(); render(); }); await p.waitForTimeout(200);
  if (!/Sous-crochet et retour\s*maîtrisé/.test(await txt())) fail('badge maîtrisé');

  // 3. Ajouter une réaction avec sa réponse, puis l'annuler
  await p.click('.sg-add[data-v="demi-c:0:0"]'); await p.waitForTimeout(250);
  const r = await p.evaluate(() => { const e = P().jeu.e.find(x => x.w === 'lui' && /recule la hanche/.test(x.n)); return e && jOut(e.b).map(x => x.n); });
  if (!r || !/renversement old school/i.test(r.join())) fail('réaction et réponse ' + JSON.stringify(r));
  await p.click('#toast button, .toast button'); await p.waitForTimeout(250);
  if (await p.evaluate(() => P().jeu.e.some(x => /recule la hanche/.test(x.n)))) fail('annuler l\'ajout');

  // 4. Après une de ses actions : les réponses de tes cours à cette action
  await p.evaluate(() => { const j = jeu(); j.s.push({id:'cf', n:'cherche le crossface', note:'', x:1}); j.e.push({id:'e9', a:'dg', b:'cf', w:'lui', n:'cherche le crossface'}); j.s.push({id:'et', n:'écrase ta tête', note:'', x:1}); j.e.push({id:'e8', a:'dg', b:'et', w:'lui', n:'écrase ta tête'}); persist(); });
  await at('et'); t = await txt();
  if (!/Je reprends le cadre/.test(t)) fail('réponse du cours à son action : ' + t.slice(0, 400));
  await p.click('.sg-add[data-act="jx-suga"]'); await p.waitForTimeout(250);
  if (!await p.evaluate(() => jOut('et').some(x => x.w === 'moi' && /reprends le cadre/.test(x.n) && techOf(x.t)?.srcR?.v === 'demi-c'))) fail('réponse ajoutée depuis le cours');

  // 5. Réviser ton jeu : depuis Mon jeu, une question, ta réponse, je savais → plus due avant 2 jours
  await at('dg');
  if (!await p.locator('.jr-c').count()) fail('carte Réviser ton jeu');
  const due0 = await p.evaluate(() => jRevDue().length);
  await p.click('.jr-c'); await p.waitForTimeout(250);
  let sh = await p.evaluate(() => document.querySelector('.sheet').innerText);
  if (!/Question 1 sur/.test(sh) || !/tu fais quoi \?|Quelles sont tes options/.test(sh)) fail('question : ' + sh);
  await p.click('[data-act="jx-rshow"]'); await p.waitForTimeout(200);
  sh = await p.evaluate(() => document.querySelector('.sheet').innerText); if (!/Je /.test(sh)) fail('ta réponse');
  try { await p.screenshot({path:OUT + '2-revision.png'}); } catch {}
  for (let i = 0; i < due0; i++) { await p.click('[data-act="jx-rok"]'); await p.waitForTimeout(150); }
  if (!/C'est fait/.test(await p.evaluate(() => document.querySelector('.sheet').innerText))) fail('fin de la révision');
  const R = await p.evaluate(() => [jRevDue().length, Object.values(P().jrev).every(x => x.i === 2 && x.n === addDays(today(), 2))]);
  if (R[0] !== 0 || !R[1]) fail('intervalle ' + JSON.stringify(R));
  await p.evaluate(() => closeSheet());
  await p.click('.tabbar [data-tab="jour"]'); await p.waitForTimeout(250); if (await p.locator('.jr-c').count()) fail('rien à réviser : pas de carte sur Aujourd\'hui');
  await p.evaluate(() => { P().jrev = {}; render(); }); await p.waitForTimeout(200); if (!await p.locator('.jr-c').count()) fail('carte sur Aujourd\'hui');

  console.log('errors', JSON.stringify(errs)); process.exitCode = errs.length ? 1 : 0; await b.close();
})();
