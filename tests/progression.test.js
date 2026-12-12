// 2.68, refaite en 2.69 : la progression du combattant. Sparring express dans la séance tapis ; un KO qui revient propose un chantier,
// mesuré sur 4 semaines ; « Je travaille ce cours » et fiche → A-game ; séances positionnelles tirées des deux ;
// une technique réussie 2 fois en 6 semaines passe seule en « réussie en sparring » ; la carte A-game par position.
const { chromium, devices } = require('playwright');
const CS = process.env.CS || 'light', OUT = __dirname + '/shots/' + CS + '-P';
const v1 = {v:1, logs:{}, prof:{age:24, height:173, startW:71.4, blockStart:"2026-11-23", weights:{}}, meta:{onboarded:true, hideInstall:true}};
const COURSE = {id:'demi-c', n:'Half guard system', a:'Coach', dur:600, src:'file', lang:'anglais', disc:'no-gi', d:'Un cours.', ch:[
  {t:0, n:'Sous-crochet et retour', pos:'Demi-garde dessous, sous-crochet', det:[['Premier détail', 2]], test:'Trouver le sous-crochet avant qu\'il s\'aplatisse', next:['Prendre le dos']},
  {t:60, n:'Renversement old school', pos:'Demi-garde dessous', det:[['Second détail', 61]]},
  {t:120, n:'Passage knee cut', pos:'Face à la demi-garde', det:[['Troisième', 121]]}]};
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

  // 0. Un cours, et trois sparrings passés où la demi-garde a coincé
  const kind = await p.evaluate(c => { courseSave(c); vSync(); const k = sessions('combat')[0].id;
    [-2, -6, -11].forEach(i => putLog({kind:k, date:addDays(today(), i), rpe:7, sp:{ko:['demi'], lvl:'='}}));
    putLog({kind:k, date:addDays(today(), -40), rpe:6, sp:{ko:['demi', 'dos']}}); return k; }, COURSE);

  // 1. La séance tapis : la carte Sparring, et la suggestion de chantier
  await p.evaluate(k => go('seances', k), kind); await p.waitForTimeout(400);
  if (!await p.locator('.pg-sp').count()) fail('carte Sparring dans la séance tapis');
  const t1 = await txt(); if (!/Écrasé en demi-garde/.test(t1) || !await p.locator('[data-act="pg-ch-new"][data-k="demi"]').count()) fail('suggestion de chantier : ' + t1.slice(0, 200));
  await p.click('[data-act="pg-sp"][data-f="ko"][data-v="passe"]'); await p.waitForTimeout(200);
  await p.click('.pg-sp [data-act="pg-lvl"][data-v="+"]'); await p.waitForTimeout(200);
  await p.click('.pg-subs summary'); await p.waitForTimeout(100);
  await p.click('[data-act="pg-sp"][data-f="subd"][data-v="Guillotine"]'); await p.waitForTimeout(200);
  const sp = await p.evaluate(k => getLog(wday(), k)?.sp, kind); console.log('sparring', JSON.stringify(sp));
  if (!sp || !sp.ko.includes('passe') || sp.lvl !== '+' || !sp.subd.includes('Guillotine')) fail('sparring enregistré : ' + JSON.stringify(sp));
  await p.click('[data-act="pg-ch-new"][data-k="demi"]'); await p.waitForTimeout(300);
  const ch = await p.evaluate(() => P().chant); if (ch?.length !== 1 || ch[0].k !== 'demi') fail('chantier ouvert : ' + JSON.stringify(ch));
  await p.evaluate(() => closeSheet()); await p.evaluate(() => render()); await p.waitForTimeout(200);
  const t2 = await txt(); if (!/Ton travail en cours/.test(t2) || !/Coincé 3 séances sur 4 ces 4 semaines/.test(t2)) fail('avant le cours : chantier et sa mesure ' + (t2.match(/Ton travail[\s\S]{0,200}/) || [''])[0]);
  await shot('1-tapis'); await ov('tapis');

  // 2. « Je travaille ce cours », puis une fiche dans l'A-game (position devinée)
  await p.evaluate(() => { vkSet(fkey(vidOf('demi-c'), 0), {st:'cours'}); vkSet(fkey(vidOf('demi-c'), 1), {st:'cours'}); go('ecole', 'video:demi-c'); }); await p.waitForTimeout(300);
  await p.click('[data-act="pg-focus"]'); await p.waitForTimeout(300);
  if (!await p.locator('.pg-co').count()) fail('carte « tu travailles ce cours »');
  const co = await p.evaluate(() => document.querySelector('.pg-co').innerText); if (!/Ma demi-garde/.test(co) || !/Séance positionnelle : Ma demi-garde/.test(co)) fail('cours travaillé : ' + co);
  await shot('2-cours'); await ov('cours');
  await p.evaluate(() => go('ecole', 'fiche:demi-c:0')); await p.waitForTimeout(300);
  await p.click('[data-act="pg-fiche-tech"]'); await p.waitForTimeout(300);
  if (!/Placer « Sous-crochet et retour »/.test(await p.evaluate(() => document.querySelector('.sheet')?.innerText || ''))) fail('fiche → jeu : placer la technique');
  if (await p.evaluate(() => DB.techs.length)) fail('pas de technique avant d\'avoir placé');
  await p.click('[data-act="jx-placeat"][data-k="start"]'); await p.waitForTimeout(300);
  if (await p.inputValue('#jq-n') !== 'Sous-crochet et retour') fail('nom prérempli depuis la fiche');
  await p.click('[data-act="jx-save"]'); await p.waitForTimeout(300);
  const tech = await p.evaluate(() => DB.techs.find(t => t.src?.v === 'demi-c')); console.log('technique', JSON.stringify(tech));
  if (!tech || tech.from !== 'demi' || tech.to !== 'dos' || tech.pos !== 'Demi-garde' || tech.disc !== 'nogi' || tech.src.c !== 0) fail('fiche → technique : ' + JSON.stringify(tech));
  await p.evaluate(() => go('ecole', 'fiche:demi-c:0')); await p.waitForTimeout(300);
  if (!/Dans ton jeu/.test(await p.evaluate(() => document.querySelector('.pg-ft')?.innerText || ''))) fail('fiche : « Dans ton jeu »');
  const knee = await p.evaluate(() => nodeFiche(vidOf('demi-c').ch[2])); if (knee !== 'sademi') fail('position devinée du knee cut : ' + knee);

  // 3. Les séances positionnelles : le chantier et le cours
  await p.evaluate(() => drillSheet()); await p.waitForTimeout(200);
  const dr = await p.evaluate(() => document.querySelector('.sheet').innerText);
  if (!/Ton chantier/.test(dr) || !/Le cours que tu travailles/.test(dr) || !/Départ/.test(dr) || !/Renversement old school/.test(dr) || !/5 rounds de 3 min/.test(dr)) fail('séances positionnelles : ' + JSON.stringify([/Ton chantier/.test(dr), /Le cours que tu travailles/.test(dr), /Départ/.test(dr), /Renversement old school/.test(dr), /5 rounds de 3 min/.test(dr)]) + dr.slice(-400).replace(/\n/g, ' | '));
  await p.fill('#drl-n-0', '10'); await p.fill('#drl-ok-0', '4'); await p.click('[data-act="pg-drl"][data-v="0"]'); await p.waitForTimeout(300);
  const drl = await p.evaluate(() => P().drl); if (drl?.length !== 1 || drl[0].k !== 'ch:demi' || drl[0].n !== 10 || drl[0].ok !== 4) fail('séance notée : ' + JSON.stringify(drl));
  if (!/4\/10/.test(await p.evaluate(() => document.querySelector('.sheet').innerText))) fail('séance notée affichée');
  await shot('3-seances'); await p.evaluate(() => closeSheet());

  // 4. Réussie 2 fois en 6 semaines : la technique passe seule en « réussie en sparring »
  await p.evaluate(([k, id]) => putLog({kind:k, date:addDays(today(), -3), rpe:6, sp:{ok:[id]}}), [kind, tech.id]);
  await p.evaluate(k => go('seances', k), kind); await p.waitForTimeout(300);
  await p.click(`[data-act="pg-sp"][data-f="ok"][data-v="${tech.id}"]`); await p.waitForTimeout(300);
  const st = await p.evaluate(id => [techOf(id).status, tEv(techOf(id))], tech.id); if (st[0] !== 'sparring' || st[1].lvl !== 'prouvee' || st[1].ok !== 2 || st[1].strong !== 1) fail('promotion : ' + JSON.stringify(st));

  // 4b. Les anciennes « réussies en sparring » restent prouvées ; un même jour ne compte qu'une fois
  const old = await p.evaluate(k => { const t = {id:'vieille', n:'Vieille clé', pos:'Montée', disc:'both', status:'sparring', created:'2026-01-01', updated:'2026-01-01'}; DB.techs.push(t);
    const d = getLog(wday(), k); P().vres = {[wday()]:{v:'demi-c', c:0, r:'ok'}}; techs(); return [tEv(t).lvl, toReview().some(x => x.id === 'vieille'), t.from, tEv(techOf(DB.techs.find(x => x.src?.v === 'demi-c').id)).ok]; }, kind);
  if (old[0] !== 'prouvee' || old[1] || old[2] !== 'montee' || old[3] !== 2) fail('anciennes techniques / double comptage : ' + JSON.stringify(old));

  // 5. Mon jeu : la technique pas encore placée, le bilan des soumissions
  await p.evaluate(() => go('ecole', 'techniques')); await p.waitForTimeout(300);
  await p.click('[data-act="jx-view"][data-v="all"]'); await p.waitForTimeout(250);
  const ag = await txt(); const tab = await p.evaluate(() => state.tab);
  if (tab !== 'jeu' || !/Mon jeu/.test(ag) || !/Sous-crochet et retour/.test(ag) || /Pas encore dans ton jeu[\s\S]*Sous-crochet/.test(ag) || !/On te finit avec\s*Guillotine/.test(ag)) fail('Mon jeu : ' + tab + ' ' + ag.slice(0, 900));
  await shot('4-jeu'); await ov('jeu');

  // 6. Fermer le chantier
  await p.click('[data-act="pg-ch-close"]'); await p.waitForTimeout(200);
  if (await p.evaluate(() => chOpen().length) !== 0) fail('chantier fermé');
  if (!/Chantiers réglés \(1\)/.test(await txt())) fail('historique des chantiers');

  // 7. Aujourd'hui : le travail en cours
  await p.evaluate(() => go('jour')); await p.waitForTimeout(300);
  const j = await txt(); if (!/Ton travail en cours/.test(j) || !/Cours : Half guard system/.test(j)) fail('Aujourd\'hui : ' + (j.match(/Ton travail[\s\S]{0,200}/) || ['absent'])[0]);
  await shot('5-jour'); await ov('jour');

  console.log(errs.length ? errs.join('\n') : 'progression OK');
  process.exitCode = errs.length ? 1 : 0; await b.close();
})();
