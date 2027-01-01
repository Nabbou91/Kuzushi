// 2.143 — Rechercher (chercher.js) : un seul champ pour tout. Les noms français et anglais se valent, une faute se rattrape, le mot du
// tapis donne son sens sur place, un exercice sa dernière fois, un réglage s'ouvre ; au clavier sur ordinateur.
const {chromium, devices} = require('./pw'), COURS = require('./fixtures/deux-cours');
const CS = process.env.CS || 'light', OUT = __dirname + '/shots/' + CS + '-CHERCHER-'; const errs = [], fail = m => { errs.push('FAIL ' + m); console.log('FAIL', m); };
const v1 = {v:1, logs:{}, prof:{age:24, height:173, startW:71.4, blockStart:'2026-11-23', weights:{}, courses:COURS}, meta:{onboarded:true, hideInstall:true, vu:'2026-12-23'}};
(async () => {
  const b = await chromium.launch();
  const mk = async pc => {
    const ctx = await b.newContext({...(pc ? {viewport:{width:1440,height:900}} : {...devices['iPhone 13'], viewport:{width:390,height:844}}), deviceScaleFactor:1, colorScheme:CS, serviceWorkers:'block', timezoneId:'Europe/Paris', reducedMotion:'reduce'});
    await ctx.clock.install({time:new Date('2026-12-23T18:00:00+01:00')}); await ctx.route(/raw\.githubusercontent|api\.github|ytimg/, r => r.abort());
    await ctx.addInitScript(`sessionStorage.setItem('kz-intro','1'); if (!localStorage.getItem('kuzushi.v1')) localStorage.setItem('kuzushi.v1', ${JSON.stringify(JSON.stringify(v1))});`);
    const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error' && !/Failed to load|ERR_FAILED/.test(m.text())) errs.push(m.text()); });
    p.setDefaultTimeout(6000); await p.goto((process.env.BASE || 'http://localhost:8791') + '/'); await p.clock.runFor(900); return p;
  };
  const p = await mk(), run = ms => p.clock.runFor(ms);
  /* une fiche annotée, une technique de son jeu, une série d'il y a trois jours */
  await p.evaluate(() => { vkSet('cours-a/passer-dans-son-dos', {note:'mon coach dit : pense au xylophone'}); const x = Object.values(DB.order).map(S).find(s => s?.type === 'salle'), e = x.ex.find(e => !noLoad(e)); DB.logs[addDays(today(), -3) + '_' + x.id] = {kind:x.id, date:addDays(today(), -3), savedAt:Date.now(), sets:{[e.k]:[{kg:80, r:5, rir:2, done:true}, {kg:80, r:5, rir:2, done:true}]}}; window.EX = e.n; persist(); });
  const cherche = q => p.evaluate(q => { SR.ix = null; const r = srCherche(q); return {n:r.n, fix:r.fix || null, G:r.R.map(x => x.g), P:Object.fromEntries(r.R.map(x => [x.g, x.L.map(o => o.z.t)])), li:r.R.flatMap(x => x.L).map(o => o.li).filter(Boolean)}; }, q);

  // 1. ce qu'on trouve
  let r = await cherche('headquarters'); if (r.G[0] !== 'pos' || r.P.pos[0] !== 'Headquarters' || !r.P.mot?.length || !r.P.fiche?.length || r.P.cours?.[0] !== 'Headquarters en deux gestes') fail('headquarters : ' + JSON.stringify(r.P));
  r = await cherche('half guard'); if (!r.P.pos?.includes('Demi-garde')) fail('« half guard » trouve la demi-garde : ' + JSON.stringify(r.P));
  r = await cherche('demi garde'); if (!r.P.pos?.includes('Demi-garde') || !r.P.mot?.some(t => /demi-garde/i.test(t))) fail('« demi garde » : ' + JSON.stringify(r.P));
  r = await cherche('montada'); if (!r.P.pos?.includes('Mount')) fail('le mot d\'un instructeur brésilien : ' + JSON.stringify(r.P));
  r = await cherche('kimoura'); if (r.fix !== 'kimura' || !r.P.mot?.length) fail('une faute de frappe : ' + JSON.stringify(r));
  r = await cherche('scoop grip'); if (r.P.mot?.[0] !== 'scoop grip') fail('un mot expliqué dans un cours : ' + JSON.stringify(r.P));
  r = await cherche('xylophone'); if (r.P.fiche?.[0] !== 'Passer dans son dos' || !/^Ta note/.test(r.li[0])) fail('une note : ' + JSON.stringify(r));
  r = await cherche('lundi'); if (!r.P.sess?.length) fail('un jour : ' + JSON.stringify(r.P)); r = await cherche('sauvegarde'); if (r.G[0] !== 'app') fail('un réglage : ' + JSON.stringify(r.P));
  for (const q of ['g', 'zzzzz']) { r = await cherche(q); if (r.n) fail(`« ${q} » ne devrait rien donner : ` + JSON.stringify(r.P)); }

  // 2. l'écran : le champ prend la main, les groupes, le mot expliqué sur place, un résultat ouvert
  await p.evaluate(() => go('ecole')); await run(300); await p.click('.tb-rond'); await run(300); if (await p.evaluate(() => document.activeElement.id) !== 'ec-q' || !/Écris ce que tu cherches/.test(await p.textContent('#ec-r'))) fail('le champ n\'a pas la main');
  await p.fill('#ec-q', 'leg drag'); await run(300); await p.screenshot({path:OUT + '1-leg-drag.png'}); const E = await p.evaluate(() => ({g:[...document.querySelectorAll('#ec-r h3')].map(x => x.innerText), m:document.querySelector('.sr-m p')?.innerText || '', w:document.documentElement.scrollWidth, s:document.querySelector('.sheet').scrollWidth - document.querySelector('.sheet').clientWidth}));
  if (E.g[0] !== 'Positions' || !E.g.includes('Vocabulaire') || !E.g.includes('Fiches') || E.m.length < 10 || E.w > 390 || E.s > 0) fail('résultats : ' + JSON.stringify(E));
  await p.click('#ec-r .sr-b'); await run(400); if (await p.evaluate(() => state.sub) !== 'pos:leg-drag' || await p.locator('#scrim').count()) fail('ouvrir un résultat : ' + await p.evaluate(() => state.sub));
  // rouverte vide, elle rappelle ce qu'on a ouvert
  await p.evaluate(() => srOpen()); await run(200); await p.click('[data-act="sr-cls"]'); await run(200); if (!/Récemment/.test(await p.textContent('#ec-r')) || !/Leg drag/.test(await p.textContent('#ec-r'))) fail('récemment : ' + await p.textContent('#ec-r'));
  // un exercice donne la dernière fois et ouvre sa page ; rien trouvé le dit
  await p.fill('#ec-q', await p.evaluate(() => EX)); await run(200); if (!/80 kg × 5, 5, il y a 3 jours/.test(await p.textContent('#ec-r'))) fail('un exercice : ' + await p.textContent('#ec-r'));
  await p.fill('#ec-q', 'zzzzz'); await run(200); if (!/Rien trouvé/.test(await p.textContent('#ec-r'))) fail('rien trouvé'); await p.click('[data-act="close-sheet"]'); await run(300);
  // 6.0 : le bouton rond est sous le pouce sur toutes les pages à barre, et nulle part ailleurs ; sur un écran très étroit, la loupe reste en haut
  const rond = () => p.evaluate(() => { const b = document.querySelector('.tb-rond'), r = b.getBoundingClientRect(), t = document.querySelector('.tabbar').getBoundingClientRect(); return {vu:getComputedStyle(b).display !== 'none', w:r.width, droite:innerWidth - r.right, bas:Math.round(r.bottom - t.bottom), ecart:r.left - t.right, mots:[...document.querySelectorAll('.tabbar button span')].every(s => s.scrollWidth <= s.clientWidth + 1 && s.getBoundingClientRect().right < t.right), haut:document.querySelectorAll('#view [data-act="ec-search"]').length}; });
  for (const t of ['jour', 'seances', 'jeu', 'ecole', 'nutrition', 'profil']) { await p.evaluate(t => go(t), t); await run(300); const r = await rond(); if (!r.vu || r.w < 48 || r.droite > 20 || r.bas || r.ecart < 4 || !r.mots || r.haut) fail('le bouton rond sur ' + t + ' : ' + JSON.stringify(r)); }
  await p.setViewportSize({width:320, height:568}); await p.evaluate(() => go('ecole')); await run(300); { const r = await rond(); if (r.vu || r.haut !== 1 || !r.mots) fail('écran étroit : ' + JSON.stringify(r)); } await p.setViewportSize({width:390, height:844});

  // 3. ordinateur : « / » ouvre, les flèches choisissent, Entrée ouvre, Échap ferme ; Ctrl + K aussi
  const q = await mk(true), R = ms => q.clock.runFor(ms); await q.keyboard.press('/'); await R(200); if (!await q.locator('#ec-q').count()) fail('« / » n\'ouvre pas la recherche'); await q.keyboard.type('headquarters'); await R(300); await q.screenshot({path:OUT + '2-pc.png'});
  await q.keyboard.press('ArrowDown'); await R(50); if (await q.locator('.sr-b.on').count() !== 1) fail('flèche du bas'); await q.keyboard.press('Enter'); await R(400); if (await q.evaluate(() => state.sub) !== 'pos:headquarters') fail('Entrée : ' + await q.evaluate(() => state.sub));
  await q.keyboard.press('Control+k'); await R(300); if (!await q.locator('#ec-q').count()) fail('Ctrl + K'); await q.keyboard.press('Escape'); await R(500); if (await q.locator('#ec-q').count()) fail('Échap ne ferme pas');

  console.log(errs.length ? errs.join('\n') : 'chercher OK'); await b.close(); if (errs.length) process.exitCode = 1;
})();
