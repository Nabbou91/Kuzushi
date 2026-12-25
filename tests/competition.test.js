// 2.147 — la compétition : la préparation dans l'ordre du temps, le jour J (la journée se vide, le plan se lit en grand, le minuteur guide entre
// les combats, le bilan), et « Créer la séance » de tapis, qui enregistrait un bilan de compétition vide depuis la 2.107.
const {chromium, devices} = require('./pw');
const CS = process.env.CS || 'light', OUT = process.env.OUT || 'tests/shots/competition-' + CS + '-'; const errs = [], fail = m => { errs.push('FAIL ' + m); console.log('FAIL', m); };
const v1 = {v:1, logs:{}, prof:{age:24, height:173, startW:71.4, blockStart:'2026-11-09', weights:{}}, meta:{onboarded:true, hideInstall:true}};
(async () => {
  const b = await chromium.launch(), ctx = await b.newContext({...devices['iPhone 13'], viewport:{width:390,height:844}, colorScheme:CS, serviceWorkers:'block', timezoneId:'Europe/Paris', reducedMotion:'reduce'});
  await ctx.clock.install({time:new Date('2026-12-23T10:00:00+01:00')}); await ctx.route(/raw\.githubusercontent|api\.github|ytimg/, r => r.abort());
  await ctx.addInitScript(`sessionStorage.setItem('kz-intro','1'); if (!localStorage.getItem('kuzushi.v1')) localStorage.setItem('kuzushi.v1', ${JSON.stringify(JSON.stringify(v1))});`);
  const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error' && !/Failed to load|ERR_FAILED/.test(m.text())) errs.push(m.text()); });
  p.setDefaultTimeout(6000); await p.goto((process.env.BASE || 'http://localhost:8791') + '/'); await p.clock.runFor(900);
  const J = (f, a) => p.evaluate(f, a), run = ms => p.clock.runFor(ms), txt = () => p.innerText('#view');
  const shot = async n => { const sw = await J(() => document.documentElement.scrollWidth); if (sw > 390) fail('débordement ' + n + ' ' + sw); const cta = await p.locator('#view .btn.cta:visible').count(); if (cta > 1) fail(cta + ' boutons principaux : ' + n); await p.screenshot({path:OUT + n + '.png', fullPage:true}); };

  // 1. les bilans vides écrits par le vieux défaut disparaissent, les vrais restent
  await J(() => { P().compHist = [{date:'2026-10-04', res:'argent', won:'snap down', lost:'', work:'', fights:3, w:2, l:1}, {date:'2026-12-01', won:'', lost:'', work:'', fights:0, w:0, l:0}]; persist(); flush(); }); await p.reload(); await run(900);
  const H0 = await J(() => P().compHist.map(h => h.date)); if (H0.join() !== '2026-10-04') fail('bilans vides ' + H0);

  // 2. une séance de tapis se crée et se modifie, sans toucher aux compétitions
  await J(() => { DB.week = {0:[], 1:[], 2:[], 3:[], 4:[], 5:[], 6:[]}; persist(); combatSheet(); }); await run(300);
  await p.click('[data-act="cb-disc"][data-v="nogi"]'); await p.fill('#cb-name', 'No-gi du lundi'); await p.fill('#cb-dur', '75'); await p.click('[data-act="cb-save"]'); await run(400);
  let s = await J(() => { const x = sessions('combat').find(z => z.name === 'No-gi du lundi'); return {x, sub:state.sub, hist:P().compHist.length, toast:document.querySelector('#toast')?.innerText}; });
  if (!s.x || s.x.disc !== "nogi" || s.x.dur !== 75 || s.sub !== s.x.id || s.hist !== 1 || /Bilan/.test(s.toast)) fail('créer une séance de tapis ' + JSON.stringify(s));
  await J(id => { state.sub = id; combatSheet(S(id)); }, s.x.id); await run(200); await p.fill('#cb-name', 'No-gi du mardi'); await p.click('[data-act="cb-save"]'); await run(300);
  s = await J(id => ({n:S(id).name, hist:P().compHist.length}), s.x.id); if (s.n !== 'No-gi du mardi' || s.hist !== 1) fail('modifier une séance de tapis ' + JSON.stringify(s));

  // 3. la préparation : sans date, puis à 40 jours
  await J(() => { DB.week = {0:[], 1:['g1', 'soir'], 2:['g1', 'soir'], 3:['salle1', 'g1', 'soir'], 4:['soir'], 5:['salle1', 'soir'], 6:['g1', 'soir']};
    Object.assign(DB.sessions, {g1:{id:'g1', type:'combat', name:'Grappling', disc:'grappling', mode:'normal', dur:90}, salle1:{id:'salle1', type:'salle', name:'Haut du corps', dur:60, ex:['developpe-couche', 'rowing-barre'].map(exFromCat)}, soir:{id:'soir', type:'mobilite', name:'Souplesse', dur:12, items:[...CATALOG.ROUTINES.fin.items]}});
    DB.order = ['g1', 'salle1', 'soir']; const W = {}; for (let i = 0; i < 20; i++) W[addDays(today(), -i)] = 73.5; P().weights = W; P().goal = 'maintien'; DB.meta.vu = today(); persist(); go('profil', 'comp'); }); await run(300);
  if (!/Donne la date/.test(await txt()) || !await p.locator('#pf-comp').count()) fail('sans date'); if (!/Médaille d'argent · 3 combats, 2 gagnés/.test(await txt())) fail('compétitions passées'); await shot('0-sans-date');
  await J(() => { P().comp = addDays(today(), 40); P().compClass = 72; P().compGi = false; persist(); render(); }); await run(200);
  let t = await txt(); if (!/Dans 40 jours/.test(t) || !/Compétition, lundi 1er février/.test(t)) fail('titre à 40 jours');
  const E = await p.$$eval('.cp-e > li', L => L.map(l => [l.querySelector('h3').innerText, l.querySelector('small').innerText, l.className, getComputedStyle(l).opacity].join('|')));
  if (E.length !== 4 || !/^Préparation\|en ce moment, jusqu'au 10 janvier\|on\|1/.test(E[0]) || !/^Affûtage\|du 11 au 24 janvier/.test(E[1]) || !/^Dernière semaine\|du 25 au 31 janvier/.test(E[2]) || !/^Jour J\|lundi 1er février\|cp-j\|1$/.test(E[3])) fail('ligne du temps ' + JSON.stringify(E));
  if (!/1,8 kg à perdre/.test(t) || !/0,3 kg par semaine/.test(t)) fail('poids ' + t); await shot('1-prepa');
  await p.click('[data-act="comp-nutri"]'); await run(200); if (await J(() => P().goal) !== 'seche') fail('calories réglées');
  if (await p.locator('details[data-k="sac"][open]').count()) fail('le sac est ouvert trop tôt');
  await p.click('details[data-k="sac"] > summary'); await run(100); await p.click('[data-act="comp-chk"] >> nth=0'); await run(200); if (await p.getAttribute('[data-act="comp-chk"] >> nth=0', 'aria-pressed') !== 'true' || !/1 sur/.test(await p.innerText('details[data-k="sac"] summary')) || !await p.locator('details[data-k="sac"][open]').count()) fail('cocher le sac');

  // 4. la compétition est nommée là où on la croise, et la dernière semaine a son bouton
  await J(() => { P().comp = addDays(today(), 5); persist(); render(); }); await run(200); t = await txt(); if (!/Dans 5 jours/.test(t) || await p.innerText('.btn.cta') !== 'Préparer le jour J') fail('à 5 jours'); await shot('2-derniere-semaine');
  await J(() => go('jour')); await run(200); if (!/Compétition dans 5 jours/.test(await txt())) fail('annonce sur Le jour');
  if (await J(() => idsOn(P().comp).join()) !== 'soir') fail('les séances du jour de compétition s\'effacent ' + await J(() => idsOn(P().comp).join()));

  // 5. la veille : le plan s'écrit
  await J(() => { P().comp = addDays(today(), 1); persist(); go('profil', 'jourj'); }); await run(200); t = await txt(); if (!/Écris ton plan/.test(t) || !/Entre deux combats/.test(t) || await p.locator('[data-act="jj-fight"]').count()) fail('jour J avant l\'heure');
  await p.fill('#jjp-0', 'Collar tie, snap down'); await p.fill('#jjp-2', 'Cadrer tôt'); await shot('3-veille'); await J(() => document.activeElement.blur()); await run(300);

  // 6. le jour même : Le jour, l'agenda, le plan lu en grand
  await J(() => { P().comp = today(); persist(); go('jour'); }); await run(300); t = await txt();
  if (!/Ta compétition/.test(t) || !/Jour J/.test(await p.innerText('.hs-n')) || await p.locator('[data-act="di-open"], .hs-go[data-act="mat-ok"]').count() || /Haut du corps/.test(t)) fail('Le jour, le matin de la compétition'); await shot('4-jour');
  await J(() => go('seances')); await run(200); const ag = await J(() => document.querySelector(`.sm-d[data-d="${today()}"], .sm-d.auj`)?.innerText || document.querySelector('.sm-w, .sm')?.innerText || ''); if (!/Compétition/.test(await txt()) || /Haut du corps/.test(ag) && /Compétition/.test(ag) && ag.length < 60) fail('agenda ' + ag); await shot('5-seances');
  if (await J(() => RGZ.cette.ok('g1', today()))) fail('on peut encore y glisser une séance');
  await J(() => { go('jour'); }); await run(200); await p.click('.hs-go'); await run(300); t = await txt(); if (await p.innerText('.jj-pl') !== 'Debout\nCollar tie, snap down\nEn dessous\nCadrer tôt') fail('plan lu ' + JSON.stringify(await p.innerText('.jj-pl')));
  await p.click('[data-act="jj-ed"]'); await run(100); if (!await p.locator('#jjp-0').count()) fail('modifier le plan'); await p.click('[data-act="jj-ed"]'); await run(100); await shot('6-matin');

  // 7. entre les combats
  await p.click('[data-act="jj-fight"]'); await run(300); if (!/Marche et souffle/.test(await p.innerText('#jjNow')) || await p.innerText('.btn.cta') !== 'Combat 2 terminé') fail('après le combat 1');
  await run(41e3); if (!/^0:4\d$/.test(await p.innerText('#jjClock'))) fail('minuteur ' + await p.innerText('#jjClock')); await p.click('[data-act="jj-res"][data-v="w"]'); await run(100); await p.fill('[data-jjf="0"]', 'snap down puis dos'); await J(() => document.activeElement.blur()); await run(200);
  for (const [m, q] of [[2, /^Bois/], [5, /^Mange/], [8, /^Reste au chaud/], [15, /^Tiens-toi prêt/]]) { await J(m => { P().jj.last = Date.now() - m * 6e4 - 1500; }, m); await run(1200); if (!q.test(await p.innerText('#jjNow'))) fail('à ' + m + ' min : ' + await p.innerText('#jjNow')); }
  await shot('7-entre'); await p.click('[data-act="jj-fight"]'); await run(200); await p.click('[data-act="jj-res"][data-v="l"]'); await run(200);

  // 8. le bilan, puis le lendemain : rien n'est compté à la place
  await p.click('[data-act="jj-end"]'); await run(300); if (!/2 combats : 1 gagné, 1 perdu/.test(await p.innerText('.sheet')) || await p.inputValue('#cbq-w') !== 'snap down puis dos') fail('bilan prérempli'); await p.click('[data-act="cb-res"][data-v="bronze"]'); await p.click('[data-act="jj-save"]'); await run(400);
  let h = await J(() => P().compHist.slice(-1)[0]); if (h.res !== 'bronze' || h.fights !== 2 || h.w !== 1 || h.l !== 1 || h.won !== 'snap down puis dos') fail('bilan enregistré ' + JSON.stringify(h)); if (await p.locator('[data-act="jj-fight"]').count()) fail('le minuteur reste après le bilan');
  await J(() => { persist(); flush(); }); await p.clock.setSystemTime(new Date('2026-12-24T09:00:00+01:00')); await J(() => { matTick(); go('jour'); }); await run(300);
  if (await J(() => allLogs().some(l => l.date === '2026-12-23' && l.kind === 'g1'))) fail('un cours a été compté le jour de la compétition');
  await J(() => go('profil', 'comp')); await run(200); t = await txt(); if (!/Donne la date/.test(t) || !/23 décembre 2026/.test(t) || !/Médaille de bronze · 2 combats, 1 gagné/.test(t)) fail('le lendemain ' + t); await shot('8-lendemain');

  console.log(errs.length ? 'errors ' + JSON.stringify(errs) : 'OK'); process.exitCode = errs.length ? 1 : 0; await b.close();
})().catch(e => { console.log('errors', JSON.stringify(errs), e.stack.slice(0, 900)); process.exit(1); });
