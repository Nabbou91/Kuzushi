// 2.73-2.74, refait en 2.137 : une option venue d'un cours porte l'avancement de sa fiche et l'ouvre ; ajouter depuis le plan ; plusieurs jeux ;
// partir du plan d'un cours ; la révision de ton jeu.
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
  const opt = () => p.evaluate(() => { const r = document.querySelector('.pn-r[data-id="e:e1"]'); return {t:r.innerText.replace(/\s+/g, ' '), f:!!r.querySelector('[data-act="pn-f"]')}; });
  let O = await opt(); if (/maîtrisé|à retravailler/i.test(O.t)) fail('une fiche pas encore vue ne dit rien : ' + JSON.stringify(O));
  await p.click('.pn-r[data-id="e:e1"] > .pn-b'); await p.waitForTimeout(400); O = await opt(); if (!O.f) fail('ouvrir la fiche depuis l\'option');
  await p.evaluate(() => { const k = fkey(vidOf('demi-c'), 0); VK()[k] = {...vk(k), know:2, prac:2}; persist(); render(); }); await p.waitForTimeout(200);
  O = await opt(); if (!/maîtrisé/i.test(O.t)) fail('option maîtrisée : ' + JSON.stringify(O));
  try { await p.screenshot({path:OUT + '1-options.png', fullPage:true}); } catch {} await ov('options');
  // sa fiche, puis retour : on retrouve l'option, encore dépliée
  await p.click('.pn-r[data-id="e:e1"] [data-act="pn-f"]'); await p.waitForTimeout(450); if (await p.evaluate(() => state.sub) !== 'fiche:demi-c:0') fail('▶ ouvre la fiche');
  await p.click('#view .back'); await p.waitForTimeout(450); if (await p.evaluate(() => state.tab) !== 'jeu' || !await p.locator('.pn-r[data-id="e:e1"].open').count()) fail('de la fiche, retour à ton jeu');

  // 2. Deux positions, un fil ; ajouter deux réponses d'affilée depuis la réaction
  if (await p.locator('.pn-s').count() !== 2 || await p.locator('.pn-wi').count() !== 1) fail('le plan de ton jeu : ' + await p.locator('.pn-s').count());
  if (!/2 positions · 2 options · 1 réaction/.test(await txt())) fail('le résumé du jeu ' + (await txt()).slice(0, 200));
  await p.click('.pn-r[data-id="e:e9"] > .pn-b'); await p.waitForTimeout(400); await p.click('.pn-r[data-id="e:e9"] [data-act="jx-add"][data-v="moi"]'); await p.waitForTimeout(300);
  await p.fill('#jq-n', 'Je sors la tête'); await p.click('[data-act="jx-save"][data-v="again"]'); await p.waitForTimeout(350);
  if (!await p.locator('#jq-n').count()) fail('enregistrer et en ajouter une autre : la fiche reste');
  await p.fill('#jq-n', 'Je fais le cadre'); await p.click('[data-act="jx-save"]:not([data-v])'); await p.waitForTimeout(300);
  if (await p.evaluate(() => jOut('cf').filter(e => e.w === 'moi').length) !== 3 || !/Toi Sors la tête/.test(await p.evaluate(() => document.querySelector('.pn-r[data-id="e:e9"]').innerText.replace(/\s+/g, ' ')))) fail('deux réponses d\'affilée');

  // 3. Plusieurs jeux : créer, changer, renommer, supprimer puis annuler
  const plus = async () => { await p.click('.cf-adv:not([open]) > summary'); await p.waitForTimeout(200); };
  if (await p.locator('.jg-c').count()) fail('un seul jeu : pas de barre de choix');
  await plus(); await p.click('[data-act="jx-gnew"]'); await p.waitForTimeout(200); await p.fill('#jg-n', 'Debout'); await p.fill('#jg-r', 'Face à face en no-gi'); await p.click('[data-act="jx-gsave"]'); await p.waitForTimeout(300);
  let t2 = await txt(); if (!/Face à face en no-gi/.test(t2) || /Ma demi-garde/.test(t2)) fail('nouveau jeu vide ' + t2.slice(0, 300));
  if (await p.locator('.jg-c[aria-pressed="true"]').textContent() !== 'Debout') fail('nouveau jeu sélectionné');
  await p.click('.jg-c:text("Mon jeu")'); await p.waitForTimeout(300); if (!await p.evaluate(() => jeu().s.some(s => s.id === 'dg'))) fail('revenir au premier jeu');
  await p.click('.jg-c:text("Debout")'); await p.waitForTimeout(200); await plus(); await p.click('[data-act="jx-gedit"]'); await p.waitForTimeout(200); await p.click('[data-act="jx-gdel"]'); await p.waitForTimeout(300);
  if (await p.locator('.jg-c[data-act="jx-game"]').count() || await p.evaluate(() => Object.keys(jGames()).length) !== 1) fail('supprimer un jeu');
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

  /* Un jeu commencé s'ouvre depuis la page Mon jeu, en entier ou à une position (plus de « Écris ton jeu ») */
  await p.evaluate(() => { closeSheet(); state.jxEdit = false; state.crf = null; go('jeu'); }); await p.waitForTimeout(300);
  const HOME = await p.evaluate(() => ({open:document.querySelectorAll('.mj-p[data-act="jx-open"]').length, create:/Écris ton jeu/.test(document.querySelector('#view').innerText), t:document.querySelector('.mj-p')?.innerText || '', rev:!!document.querySelector('.mj-rev[data-act="jx-rev"]')}));
  if (!HOME.open || HOME.create || !HOME.rev || !/\d+ options?/.test(HOME.t)) errs.push('accueil : ouvrir son jeu ' + JSON.stringify(HOME));
  await p.click('.mj-p'); await p.waitForTimeout(300);
  if (!await p.evaluate(() => state.jxEdit)) errs.push('ouvrir son jeu depuis l\'accueil');
  await p.click('[data-act="jx-home"]'); await p.waitForTimeout(300); await p.click('.mj-r[data-v="p:dg"]'); await p.waitForTimeout(500);
  if (await p.evaluate(() => { const t = document.querySelector('.pn-s[data-id="p:dg"]')?.getBoundingClientRect().top; return !(t > -4 && t < 700); })) errs.push('ouvrir son jeu à une position');

  /* Ajouter le plan d'un cours à son jeu, depuis « Plus » : le choix du cours, l'aperçu, puis il est dedans */
  await plus(); await p.click('[data-act="crf-from"]'); await p.waitForTimeout(300);
  if (!/Half guard system/.test(await p.evaluate(() => document.querySelector('.sheet').innerText))) errs.push('partir d\'un cours : le choix');
  await p.click('.sheet [data-act="crf-from-go"][data-k="demi-c"]'); await p.waitForTimeout(350);
  if (!/Aperçu/.test(await p.evaluate(() => document.querySelector('.sheet').innerText))) errs.push('partir d\'un cours : l\'aperçu ' + await p.evaluate(() => document.querySelector('.sheet')?.innerText));
  await p.click('.sheet [data-act="crf-jeu-go"]'); await p.waitForTimeout(500);
  const FR = await p.evaluate(() => ({tab:state.tab, mine:!!state.jxEdit && !state.crf, knee:jeu().e.some(e => e.n === 'Renversement old school'), pos:[...document.querySelectorAll('.pn-s .pn-h h2')].map(b => b.textContent)}));
  if (FR.tab !== 'jeu' || !FR.mine || !FR.knee || !FR.pos.some(n => /Demi-garde dessous/.test(n))) errs.push('partir d\'un cours : dans ton jeu ' + JSON.stringify(FR));
  await ov('partir d\'un cours');
  console.log('errors', JSON.stringify(errs)); process.exitCode = errs.length ? 1 : 0; await b.close();
})();
