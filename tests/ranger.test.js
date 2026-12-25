// 2.146 — ranger du doigt : glisser une séance d'un jour à l'autre (cette semaine seulement, ou dans la semaine type), l'ordre du jour,
// les exercices d'une séance et ses superséries ; au doigt, à la souris, au clavier. Et ce que Tako rapproche tout seul.
const {chromium, devices} = require('./pw');
const CS = process.env.CS || 'light', OUT = process.env.OUT || 'tests/shots/ranger-' + CS + '-'; const errs = [], fail = m => { errs.push('FAIL ' + m); console.log('FAIL', m); };
const v1 = {v:1, logs:{}, prof:{age:24, height:173, startW:71.4, blockStart:'2026-11-09', weights:{}}, meta:{onboarded:true, hideInstall:true}};
(async () => {
  const b = await chromium.launch();
  const mk = async (at, opt = {}) => {
    const ctx = await b.newContext({...(opt.pc ? {viewport:{width:1280,height:800}} : {...devices['iPhone 13'], viewport:{width:390,height:844}}), colorScheme:CS, serviceWorkers:'block', timezoneId:'Europe/Paris', reducedMotion:opt.anim ? 'no-preference' : 'reduce'});
    await ctx.clock.install({time:new Date(at)}); await ctx.route(/raw\.githubusercontent|api\.github|ytimg/, r => r.abort());
    await ctx.addInitScript(`sessionStorage.setItem('kz-intro','1'); if (!localStorage.getItem('kuzushi.v1')) localStorage.setItem('kuzushi.v1', ${JSON.stringify(JSON.stringify(v1))});`);
    const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error' && !/Failed to load|ERR_FAILED/.test(m.text())) errs.push(m.text()); });
    p.setDefaultTimeout(6000); await p.goto((process.env.BASE || 'http://localhost:8791') + '/'); await p.clock.runFor(900);
    await p.evaluate(() => {
      const X = (id, name, k) => ({id, type:'salle', name, dur:60, ex:k.map(exFromCat)});
      DB.sessions = {haut:X('haut', 'Haut du corps', ['developpe-couche', 'rowing-barre']), jambes:X('jambes', 'Jambes', ['squat-high-bar', 'hip-thrust', 'leg-curl-assis', 'mollets-debout', 'adducteurs']),
        grap:{id:'grap', type:'combat', name:'Grappling', disc:'grappling', mode:'normal', dur:90}, jjb:{id:'jjb', type:'combat', name:'JJB', disc:'jjb', mode:'normal', dur:90},
        velo:{id:'velo', type:'cardio', name:'Vélo', proto:'z2', dur:40}, soir:{id:'soir', type:'mobilite', name:'Souplesse', dur:12, items:[...CATALOG.ROUTINES.fin.items]}, avant:{id:'avant', type:'mobilite', name:'Avant le tapis', dur:7, items:[...CATALOG.ROUTINES.tapis.items]}};
      DB.order = ['haut', 'jambes', 'grap', 'jjb', 'velo', 'soir', 'avant'];
      DB.week = {0:['velo', 'soir'], 1:['haut', 'grap', 'soir'], 2:['grap', 'soir'], 3:['jambes', 'grap', 'soir'], 4:['soir'], 5:['haut', 'soir'], 6:['jjb', 'soir']};
      DB.dec = {}; DB.logs = {}; DB.meta.vu = today(); DB.meta.matLast = null; persist(); flush(); render(); });
    await p.clock.runFor(300); return {ctx, p};
  };

  /* ------------------------------ au doigt ------------------------------ */
  const {ctx, p} = await mk('2026-12-23T10:00:00+01:00', {anim:true}); /* mercredi */
  const J = (f, a) => p.evaluate(f, a), run = ms => p.clock.runFor(ms), c = await ctx.newCDPSession(p);
  const shot = async n => { const sw = await J(() => document.documentElement.scrollWidth); if (sw > 390) fail('débordement ' + n + ' ' + sw); await p.screenshot({path:OUT + n + '.png'}); };
  const pos = async s => { const L = p.locator(s).first(); await L.evaluate(n => n.scrollIntoView({block:'center'})); await p.waitForTimeout(60); const z = await L.boundingBox(); return [z.x + z.width / 2, z.y + z.height / 2]; };
  const T = (type, x, y) => c.send('Input.dispatchTouchEvent', {type, touchPoints:type === 'touchEnd' ? [] : [{x, y}]});
  /* tenir (ms), puis tirer vers (X, Y) en passant par des points intermédiaires */
  const tirer = async (de, vers, tenir = 340, {lache = true, dy = 0} = {}) => {
    const [x, y] = await pos(de), z = await p.locator(vers).first().boundingBox(), X = z.x + z.width / 2, Y = z.y + z.height / 2 + dy;
    await T('touchStart', x, y); await run(tenir); for (let i = 1; i <= 8; i++) { await T('touchMove', x + (X - x) * i / 8, y + (Y - y) * i / 8); await run(34); }
    const pris = await J(() => !!RG.el); if (lache) { await T('touchEnd'); await run(700); await p.waitForTimeout(60); } return pris;
  };
  const jourDe = async (id, L = ['2026-12-21', '2026-12-22', '2026-12-23', '2026-12-24', '2026-12-25', '2026-12-26', '2026-12-27']) => J(([id, L]) => L.filter(d => idsOn(d).includes(id)).map(d => +d.slice(8)).join(), [id, L]);
  const type = id => J(id => dowsOf(id).join(), id);

  // 1. un geste vite fait défile, il ne prend rien
  await J(() => { window.__p = 0; document.addEventListener('touchmove', e => { setTimeout(() => { if (e.defaultPrevented) window.__p++; }); }, true); go('seances'); }); await run(300);
  if (await tirer('.sm-d.now [data-k="jambes"]', '.sm-d:nth-child(6)', 0) || await J(() => __p)) fail('un geste rapide prend la ligne ou bloque le défilement');
  if (await jourDe('jambes') !== '23') fail('le geste rapide a déplacé une séance');
  await J(() => scroller().scrollTo(0, 0));

  // 2. appui maintenu : Jambes passe à samedi, cette semaine seulement
  if (!await tirer('.sm-d.now [data-k="jambes"]', '.sm-d:nth-child(6) .sm-r', 340, {lache:false})) fail('appui maintenu : rien de pris');
  if (!await J(() => __p) || !await p.locator('.rg-fly').count() || await J(() => document.querySelectorAll('.rg-no').length) !== 2) fail('pendant le geste ' + await J(() => document.querySelectorAll('.rg-no').length));
  await shot('1-tenue'); await T('touchEnd'); await run(700); await p.waitForTimeout(80);
  if (await jourDe('jambes') !== '26' || await type('jambes') !== '3') fail('décaler : ' + await jourDe('jambes') + ' / ' + await type('jambes'));
  if (await J(() => state.sub) || !/samedi, cette fois seulement/.test(await p.textContent('#toast'))) fail('après le geste : ' + await J(() => state.sub));
  if (await p.locator('.sm-d.now [data-k="jambes"]').count() || !await p.locator('.sm-d:nth-child(6) [data-k="jambes"]').count() || await p.locator('.rg-fly,.rg-gap').count()) fail('la page ne suit pas');
  await p.click('#toast button'); await run(200); if (await jourDe('jambes') !== '23' || await J(() => Object.keys(DB.dec).length)) fail('annuler ' + JSON.stringify(await J(() => DB.dec)));
  // refait, puis rechargé : ça reste
  await tirer('.sm-d.now [data-k="jambes"]', '.sm-d:nth-child(6) .sm-r'); await J(() => flush()); await p.reload(); await run(900);
  if (await jourDe('jambes') !== '26') fail('perdu au rechargement');
  // un jour passé ne prend rien : elle se pose au plus près, aujourd'hui
  await J(() => go('seances')); await run(300); await tirer('.sm-d:nth-child(6) [data-k="jambes"]', '.sm-d:nth-child(1)');
  if (await jourDe('jambes') !== '23' || await J(() => Object.keys(DB.dec).some(d => d < today()))) fail('jour passé ' + await jourDe('jambes') + JSON.stringify(await J(() => DB.dec)));
  // un toucher ouvre toujours la séance, un appui bref aussi
  await run(5000); await p.locator('.sm-d.now [data-k="jambes"]').first().tap(); await run(300); if (await J(() => state.sub) !== 'jambes') fail('le toucher n\'ouvre plus la séance');

  // 3. le bouton « La faire un autre jour » de la séance, puis « Pas cette fois »
  await p.locator('[data-act="dec-open"]').first().tap(); await run(400); const F = await J(() => [...document.querySelectorAll('#scrim .dc-r')].map(n => [n.innerText.replace(/\s+/g, ' '), n.disabled]));
  if (F.length !== 7 || !F[0][1] || !/^Aujourd'hui Grappling/.test(F[0][0]) || !/^Demain Repos/.test(F[1][0]) || F[2][1] || F[3][1]) fail('la fenêtre des jours ' + JSON.stringify(F));
  await shot('2-quand'); await p.locator('#scrim .dc-r').nth(1).tap(); await run(500); if (await jourDe('jambes') !== '24') fail('demain : ' + await jourDe('jambes'));
  await p.locator('[data-act="dec-open"]').first().tap(); await run(400); await p.locator('#scrim [data-act="dec-to"][data-d=""]').tap(); await run(500);
  if (await jourDe('jambes') !== '' || await type('jambes') !== '3') fail('pas cette fois'); await p.click('#toast button'); await run(300); if (await jourDe('jambes') !== '24') fail('annuler « pas cette fois »');

  // 4. Aujourd'hui : l'ordre du jour par la poignée, puis pour tous les mercredis ; et poser sur demain
  await J(() => { DB.dec = {}; persist(); go('jour'); }); await run(300); await p.locator('[data-act="day-ord"]').tap(); await run(300);
  await tirer('[data-rgi="soir"] .rg-h', '[data-rgi="jambes"]', 40, {dy:-26}); let o = await J(() => [idsOn(today()).join(), dayIds(3).join()]);
  if (o[0] !== 'soir,jambes,grap' || o[1] !== 'jambes,grap,soir') fail('ordre du jour ' + o); await shot('3-ordre');
  await p.click('#toast button'); await run(300); if (await J(() => dayIds(3).join()) !== 'soir,jambes,grap' || await J(() => Object.keys(DB.dec).length)) fail('tous les mercredis ' + await J(() => dayIds(3).join() + JSON.stringify(DB.dec)));
  await tirer('[data-rgi="grap"] .rg-h', '[data-rgl="2026-12-24"]', 40); if (await jourDe('grap') !== '21,22,24' || await type('grap') !== '1,2,3') fail('posée sur demain ' + await jourDe('grap'));
  await p.locator('.btn[data-act="day-ord"]').tap(); await run(200); if (await p.locator('.rg-z').count()) fail('Terminé');

  // 5. modifier une séance : l'ordre, une supersérie qu'on rejoint puis qu'on quitte
  const ex = () => J(() => S('jambes').ex.map(e => e.k + (e.ss ? '*' : '')).join());
  await J(() => { const s = S('jambes'); s.ex[1].ss = s.ex[2].ss = 'z'; openSession('jambes'); state.mode = 'edit'; render(); toTop(); }); await run(300);
  await tirer('[data-rgi="mollets-debout"] .rg-h', '[data-rgi="leg-curl-assis"]', 40, {dy:-10}); let e = await ex(); if (e !== 'squat-high-bar,hip-thrust*,mollets-debout*,leg-curl-assis*,adducteurs') fail('entrer dans la supersérie ' + e);
  if (!/avec Mollets debout et Leg curl assis/.test(await p.textContent('.ed-l'))) fail('la supersérie ne se lit pas ' + await p.textContent('.ed-l')); await shot('4-exercices');
  await tirer('[data-rgi="mollets-debout"] .rg-h', '[data-rgi="squat-high-bar"]', 40, {dy:-26}); e = await ex(); if (e !== 'mollets-debout,squat-high-bar,hip-thrust*,leg-curl-assis*,adducteurs') fail('sortir de la supersérie ' + e);

  // 6. la fiche d'un exercice : un toucher par réglage, un champ suivi d'une pastille ne perd rien
  await p.locator('[data-rgi="squat-high-bar"] .rg-m').tap(); await run(400); await shot('5-fiche'); const E = () => J(() => { const z = S('jambes').ex.find(e => e.k === 'squat-high-bar'); return [z.s, z.r.join('-'), z.rir.join('-'), z.rest, z.n].join(' '); });
  for (const [f, v] of [['s', '5'], ['r', '4-6'], ['rir', '1-2'], ['rest', '240']]) await p.locator(`[data-act="xe-set"][data-f="${f}"][data-v="${v}"]`).tap(); await run(100); if (await E() !== '5 4-6 1-2 240 Squat high bar') fail('réglages ' + await E());
  if (!/5 × 4 à 6 reps/.test(await p.textContent('[data-rgi="squat-high-bar"]'))) fail('la page derrière ne suit pas');
  await p.locator('.xe-p summary').tap(); await run(200); await p.fill('#xe-r0', '7'); await p.fill('#xe-r1', '9'); await p.locator('[data-act="xe-set"][data-f="s"][data-v="3"]').tap(); await run(400);
  if (await E() !== '3 7-9 1-2 240 Squat high bar' || !await p.locator('[data-act="xe-set"][data-f="r"][data-v="7-9"][aria-pressed="true"]').count()) fail('champ puis pastille ' + await E());
  await p.fill('#xe-n', 'Squat du lundi'); await p.locator('[data-act="ss-link"]').first().tap(); await run(300); if (await J(() => S('jambes').ex[1].n) !== 'Squat du lundi' || !/\*,.*\*/.test(await ex())) fail('nom et supersérie ' + await ex());
  await p.locator('[data-act="ex-save"]').tap(); await run(300); if (await p.locator('#scrim').count()) fail('la fiche ne se ferme pas');
  // retirer, puis annuler : l'ordre et la supersérie reviennent
  const av = await ex(); await p.locator('[data-act="ex-edit"][data-i="2"]').first().tap(); await run(300); await p.locator('#scrim [data-act="ex-del"]').tap(); await run(400); if ((await ex()).split(',').length !== 4) fail('retirer ' + await ex());
  await p.click('#toast button'); await run(200); if (await ex() !== av) fail('annuler le retrait ' + await ex());

  // 7. le catalogue reste ouvert : deux exercices à la suite, un repris, un à soi
  await p.locator('[data-act="pick"][data-v="add"]').tap(); await run(400); for (const k of ['front-squat', 'step-up', 'step-up', 'leg-extension']) await p.locator(`[data-act="pick-ex"][data-k="${k}"]`).tap(); await run(200);
  if (!/2 ajoutés/.test(await p.textContent('#pk-ok')) || !/front-squat,leg-extension$/.test(await ex()) || !await p.locator('[data-act="pick-ex"][data-k="hip-thrust"][disabled]').count()) fail('catalogue ' + await p.textContent('#pk-ok') + ' ' + await ex()); await shot('6-catalogue');
  await p.fill('#pick-q', 'Marche du crabe'); await run(200); await p.locator('[data-act="pick-free"]').tap(); await run(400); if (!await J(() => S('jambes').ex.some(e => e.n === 'Marche du crabe') && P().myEx.some(e => e.n === 'Marche du crabe'))) fail('exercice à soi');
  if (!/Marche du crabe/.test(await p.textContent('#scrim h2'))) fail('sa fiche ne s\'ouvre pas'); await p.locator('#scrim [data-act="ex-save"]').tap(); await run(300);
  // le nom se change dans le titre
  await p.fill('#se-name', 'Jambes du mercredi'); await p.locator('#se-name').blur(); await run(300); if (await J(() => S('jambes').name) !== 'Jambes du mercredi') fail('nom de la séance');
  await J(() => { S('jambes').name = 'Jambes'; persist(); });

  // 8. rien à remplir : faite un autre jour de la semaine, elle n'est plus attendue le jour prévu ; effacée, elle y revient
  await J(() => { DB.dec = {}; DB.week[3] = ['jambes', 'grap', 'soir']; putLog({kind:'haut', date:'2026-12-18', sets:{'developpe-couche':[{kg:60, r:8, rir:2, done:true}]}}); persist(); flush(); }); await p.clock.setSystemTime(new Date('2026-12-24T18:00:00+01:00')); await p.reload(); await run(900);
  let h = await J(() => document.querySelector('.mt-h')?.innerText.replace(/\s+/g, ' ') || ''); if (!/Hier.*Grappling compté.*Jambes pas faite.*La faire aujourd'hui/.test(h)) fail('hier, pas faite : ' + h); await J(() => document.querySelector('.mt-h').scrollIntoView({block:'center'})); await shot('7-hier');
  await p.locator('.mt-h [data-act="dec-to"]').tap(); await run(300); if (await jourDe('jambes') !== '24' || !await p.locator('.hs-go[data-k="jambes"]').count()) fail('la faire aujourd\'hui ' + await jourDe('jambes'));
  await J(() => { DB.dec = {}; const s = S('haut'); putLog({kind:'haut', date:today(), sets:{[s.ex[0].k]:[{kg:60, r:8, rir:2, done:true}]}}); go('seances'); }); await run(300);
  if (await jourDe('haut') !== '24,25') fail('pas rapprochée ' + await jourDe('haut')); /* celle de lundi avait manqué : c'est elle qui a été faite jeudi */
  await J(() => { delete DB.logs[`${today()}_haut`]; go('seances'); }); await run(300); if (await jourDe('haut') !== '21,25' || await J(() => Object.keys(DB.dec).length)) fail('effacée, elle ne revient pas ' + await jourDe('haut') + JSON.stringify(await J(() => DB.dec)));
  // un cours décalé se compte le jour où il a été mis
  await J(() => { decMove('jjb', '2026-12-26', '2026-12-25'); persist(); flush(); }); await p.clock.setSystemTime(new Date('2026-12-26T09:00:00+01:00')); await p.reload(); await run(900);
  const Lg = await J(() => Object.values(DB.logs).filter(l => S(l.kind)?.type === 'combat').map(l => l.date.slice(8) + l.kind).sort().join()); if (!/25jjb/.test(Lg)) fail('cours décalé : ' + Lg);
  await p.clock.setSystemTime(new Date('2026-12-27T09:00:00+01:00')); await p.reload(); await run(900); if (await J(() => !!getLog('2026-12-26', 'jjb'))) fail('compté deux fois');
  await ctx.close();

  /* ------------------------------ sur PC : souris et clavier ------------------------------ */
  const {ctx:cx, p:q} = await mk('2026-12-23T10:00:00+01:00', {pc:true}); const Q = (f, a) => q.evaluate(f, a), rq = ms => q.clock.runFor(ms), W = d => Q(d => dayIds(d).filter(x => x !== 'soir').join(), d);
  const mid = async s => { const z = await q.locator(s).first().boundingBox(); return [z.x + z.width / 2, z.y + z.height / 2]; };
  const glisse = async (de, vers, fin = true) => { const [x, y] = await mid(de), [X, Y] = await mid(vers); await q.mouse.move(x, y); await q.mouse.down(); for (let i = 1; i <= 8; i++) { await q.mouse.move(x + (X - x) * i / 8, y + (Y - y) * i / 8); await rq(34); } if (fin) { await q.mouse.up(); await rq(400); } };
  await Q(() => go('seances', 'semaine')); await rq(300); if (await q.locator('.rg-d').count() !== 7 || await q.locator('.rg-w .smw .rg-r').count() !== 8 || await q.locator('[data-rgl="hors"] .rg-r').count() !== 1) fail('semaine type ' + await q.locator('.rg-w .rg-r').count());
  await glisse('[data-rgl="5"] [data-rgi="haut"] .rg-h', '[data-rgl="4"]'); if (await W(5) !== '' || await W(4) !== 'haut') fail('de vendredi à jeudi ' + await W(4) + ' / ' + await W(5));
  await q.screenshot({path:OUT + '8-pc.png'});
  // deux fois la même séance un même jour : refusé, elle se pose ailleurs ou ne bouge pas
  await glisse('[data-rgl="2"] [data-rgi="grap"] .rg-m', '[data-rgl="1"] [data-rgi="grap"]'); if ((await W(1)).split(',').filter(x => x === 'grap').length !== 1) fail('en double le lundi');
  await Q(() => { DB.week[1] = ['haut', 'grap', 'soir']; DB.week[2] = ['grap', 'soir']; DB.week[4] = ['haut', 'soir']; persist(); render(); }); await rq(100);
  // retirée de la semaine, puis annulée ; Échap au milieu d'un geste
  await glisse('[data-rgl="0"] [data-rgi="velo"] .rg-h', '[data-rgl="hors"]'); if (await W(0) !== '') fail('retirée de la semaine'); await q.click('#toast button'); await rq(200); if (await W(0) !== 'velo') fail('annuler le retrait');
  await glisse('[data-rgl="0"] [data-rgi="velo"] .rg-h', '[data-rgl="6"]', false); await q.keyboard.press('Escape'); await rq(100); await q.mouse.up(); await rq(300); if (await W(0) !== 'velo' || await W(6) !== 'jjb' || await q.locator('.rg-fly').count()) fail('Échap ' + await W(6));
  // au clavier : une flèche change de jour, la poignée garde le curseur
  await q.focus('[data-rgl="6"] [data-rgi="jjb"] .rg-h'); await q.keyboard.press('ArrowLeft'); await rq(200); if (await W(5) !== 'jjb' || await Q(() => document.activeElement.closest('[data-rgi]')?.dataset.rgi + document.activeElement.closest('[data-rgl]')?.dataset.rgl) !== 'jjb5') fail('clavier ' + await W(5));
  // le nom ouvre ses jours, le + d'un jour propose les séances
  await q.click('[data-rgl="5"] [data-rgi="jjb"] .rg-m'); await rq(300); await q.click('#scrim [data-act="wk-tog"][data-d="2"]'); await rq(100); if (await Q(() => dowsOf('jjb').join()) !== '2,5' || await q.getAttribute('#scrim [data-act="wk-tog"][data-d="2"]', 'aria-pressed') !== 'true') fail('cocher un jour ' + await Q(() => dowsOf('jjb').join()));
  await q.click('#scrim [data-act="close-sheet"]'); await rq(300); await q.click('[data-act="rg-add"][data-d="6"]'); await rq(300); await q.click('#scrim [data-act="rg-put"][data-k="avant"]'); await rq(300); if (await W(6) !== 'avant') fail('ajouter le samedi ' + await W(6));
  if (await Q(() => dayIds(6)[0]) !== 'avant') fail('rangée avant le tapis');
  // et sur l'agenda de Séances, à la souris, sans appui maintenu
  await Q(() => go('seances')); await rq(300); await glisse('.sm-d.now [data-k="jambes"]', '.sm-d:nth-child(7)'); if (!await Q(() => idsOn('2026-12-27').includes('jambes') && dayIds(3).includes('jambes')) || await Q(() => state.sub)) fail('PC : décaler ' + await Q(() => JSON.stringify(DB.dec) + state.sub));
  await cx.close();

  console.log('errors', JSON.stringify(errs)); process.exitCode = errs.length ? 1 : 0; await b.close();
})();
