// 2.73-2.74 : le ▶ sur une option venue d'un cours, l'avancement de sa fiche comme badge, l'arbre dessiné et la révision de ton jeu.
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
  await p.click('[data-act="jx-edit"]'); await p.waitForTimeout(300);

  const sid = n => p.evaluate(n => P().jeu.s.find(s => s.n === n)?.id, n);
  const at = async id => { await p.evaluate(id => { jGoTo(id); render(); }, id); await p.waitForTimeout(200); };
  // une situation « Ma demi-garde » sous le check (créée comme dans l'app : une action et son arrivée)
  await p.evaluate(() => { const j = jeu(); j.s.push({id:'dg', n:'Ma demi-garde', note:''}); j.e.push({id:'e0', a:'start', b:'dg', w:'moi', n:'tire la demi-garde'}); persist(); });
  await at('dg');
  if (/Dans tes cours/.test(await txt())) fail('« Dans tes cours » retiré de Mon jeu (2.74)');
  // 1. Une option venue d'une fiche : ▶ pour revoir le passage, et l'avancement de sa fiche comme badge
  await p.evaluate(() => { const t = ficheTechObj('demi-c', 0); t.jeu = 1; DB.techs.push(t); const j = jeu(); j.s.push({id:'x1', n:'Sous-crochet et retour', note:'', x:1}); j.e.push({id:'e1', a:'dg', b:'x1', w:'moi', n:'Sous-crochet et retour', t:t.id});
    j.s.push({id:'cf', n:'cherche le crossface', note:'', x:1}); j.e.push({id:'e9', a:'dg', b:'cf', w:'lui', n:'cherche le crossface'}); j.s.push({id:'x2', n:'reprends le cadre', note:'', x:1}); j.e.push({id:'e10', a:'cf', b:'x2', w:'moi', n:'reprends le cadre'}); persist(); render(); });
  await p.waitForTimeout(200);
  if (!/Sous-crochet et retour\s*à apprendre/.test(await txt())) fail('badge : avancement de la fiche');
  if (!await p.locator('.jc .jc-pl').count()) fail('▶ sur l\'option');
  await p.evaluate(() => { const k = fkey(vidOf('demi-c'), 0); VK()[k] = {...vk(k), know:2, prac:2}; persist(); render(); }); await p.waitForTimeout(200);
  if (!/Sous-crochet et retour\s*maîtrisé/.test(await txt())) fail('badge maîtrisé');
  try { await p.screenshot({path:OUT + '1-options.png', fullPage:true}); } catch {} await ov('options');

  // 2. L'arbre : cartes reliées avec flèches, recentré sur où tu en es, repliable, plein écran, + sous les cartes
  await p.click('[data-act="jx-view"][data-v="all"]'); await p.waitForTimeout(400);
  if (await p.locator('.jt-c').count() !== 5 || await p.locator('.jt-w.at').count() !== 1 || await p.locator('.jt-l[marker-end]').count() !== 4) fail('arbre : ' + await p.locator('.jt-c').count());
  /* 2.104 : le résumé est dans l'en-tête du jeu (situations · options · sans réponse) */
  if (!/\d+ situations? · 3 options/.test(await txt())) fail('résumé de l\'arbre ' + (await txt()).slice(-200));
  try { await p.screenshot({path:OUT + '2-arbre.png'}); } catch {} await ov('arbre');
  await p.click('.jt-f[data-k="dg"]'); await p.waitForTimeout(300);
  if (await p.locator('.jt-c').count() !== 2 || !/\+3/.test(await p.textContent('.jt-f[data-k="dg"]'))) fail('replier une branche');
  await p.click('.jt-f[data-k="dg"]'); await p.waitForTimeout(300); if (await p.locator('.jt-c').count() !== 5) fail('déplier');
  await p.click('[data-act="jx-full"]'); await p.waitForTimeout(300);
  if (!await p.locator('.jt.full').count()) fail('plein écran');
  try { await p.screenshot({path:OUT + '3-plein.png'}); } catch {} await ov('plein');
  await p.click('.jt-plus[data-k="cf"]'); await p.waitForTimeout(250); await p.click('.sheet [data-act="jx-add"][data-v="moi"]'); await p.waitForTimeout(300);
  await p.fill('#jq-n', 'Je sors la tête'); await p.click('[data-act="jx-save"][data-v="again"]'); await p.waitForTimeout(350);
  if (!await p.locator('#jq-n').count()) fail('enregistrer et en ajouter une autre : la fiche reste');
  await p.fill('#jq-n', 'Je fais le cadre'); await p.click('[data-act="jx-save"]:not([data-v])'); await p.waitForTimeout(300);
  if (await p.evaluate(() => jOut('cf').filter(e => e.w === 'moi').length) !== 3) fail('deux options d\'affilée');
  await p.click('.jt-c[data-k="cf"]'); await p.waitForTimeout(250); if (await p.evaluate(() => state.jxView + jeu().at + !!state.jxFull) !== 'sitcffalse') fail('ouvrir une carte');

  // 3. Plusieurs jeux : créer, changer, renommer, supprimer puis annuler
  await p.click('[data-act="jx-gnew"]'); await p.waitForTimeout(200); await p.fill('#jg-n', 'Debout'); await p.fill('#jg-r', 'Face à face en no-gi'); await p.click('[data-act="jx-gsave"]'); await p.waitForTimeout(300);
  let t2 = await txt(); if (!/Face à face en no-gi/.test(t2) || /Ma demi-garde/.test(t2)) fail('nouveau jeu vide ' + t2.slice(0, 300));
  if (await p.locator('.jg-c[aria-pressed="true"]').textContent() !== 'Debout') fail('nouveau jeu sélectionné');
  await p.click('.jg-c:text("Mon jeu")'); await p.waitForTimeout(300); if (!await p.evaluate(() => jeu().s.some(s => s.id === 'dg') && jeu().at === 'cf')) fail('revenir au premier jeu, là où on était');
  await p.click('.jg-c:text("Debout")'); await p.waitForTimeout(200); await p.click('[data-act="jx-gedit"]'); await p.waitForTimeout(200); await p.click('[data-act="jx-gdel"]'); await p.waitForTimeout(300);
  if (await p.locator('.jg-c[data-act="jx-game"]').count() !== 1) fail('supprimer un jeu');
  await p.click('#toast button, .toast button'); await p.waitForTimeout(300); if (await p.locator('.jg-c[data-act="jx-game"]').count() !== 2) fail('annuler la suppression');
  await p.click('.jg-c:text("Mon jeu")'); await p.waitForTimeout(200);
  await at('dg');

  // 5. Réviser ton jeu : depuis Aujourd'hui, une question, ta réponse, je savais → plus due avant 2 jours
  await at('dg');
  await p.click('.tabbar [data-tab="jour"]'); await p.waitForTimeout(250);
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

  /* 2.104 : un jeu commencé s'ouvre depuis l'accueil de Mon jeu (plus de « Créer mon jeu »), avec ses options et ce qui est sans réponse */
  await p.evaluate(() => { closeSheet(); state.jxEdit = false; state.crf = null; go('jeu'); }); await p.waitForTimeout(300);
  const HOME = await p.evaluate(() => ({open:document.querySelectorAll('[data-act="jx-open"]').length, create:/Créer mon jeu/.test(document.querySelector('#view').innerText), t:document.querySelector('[data-act="jx-open"]')?.innerText || ''}));
  if (!HOME.open || HOME.create || !/\d+ options?/.test(HOME.t)) errs.push('accueil : ouvrir son jeu ' + JSON.stringify(HOME));
  await p.click('[data-act="jx-open"]'); await p.waitForTimeout(300);
  if (!await p.evaluate(() => state.jxEdit)) errs.push('ouvrir son jeu depuis l\'accueil');
  console.log('errors', JSON.stringify(errs)); process.exitCode = errs.length ? 1 : 0; await b.close();
})();
