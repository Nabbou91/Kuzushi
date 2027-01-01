// 2.142 — Progrès et Forme : chaque mouvement dit ce qu'il fait (monte, tient, bloque, baisse, délaissé), une raison quand il bloque
// et jamais contre la charge proposée ; les dessins se lisent au doigt et au clavier ; un jour du calendrier s'ouvre et on revient ;
// le bilan parle en heures ; la pesée du matin d'abord, puis la date de l'objectif ; les espaces insécables du français.
const {chromium, devices} = require('./pw');
const CS = process.env.CS || 'light', OUT = process.env.OUT || 'tests/shots/suivi-' + CS + '-'; const errs = [], fail = m => { errs.push('FAIL ' + m); console.log('FAIL', m); };
const v1 = {v:1, logs:{}, prof:{age:24, height:173, startW:75, blockStart:'2026-11-23', weights:{}}, meta:{onboarded:true, hideInstall:true}};
(async () => {
  const b = await chromium.launch();
  const mk = async (W = 390, H = 844, o = {}) => {
    const ctx = await b.newContext({...(o.pc ? {} : devices['iPhone 13']), viewport:{width:W, height:H}, colorScheme:CS, serviceWorkers:'block', timezoneId:'Europe/Paris', reducedMotion:o.anim ? 'no-preference' : 'reduce'});
    await ctx.clock.install({time:new Date('2026-12-23T17:00:00+01:00')}); await ctx.route(/raw\.githubusercontent|api\.github|ytimg/, r => r.abort());
    await ctx.addInitScript(`sessionStorage.setItem('kz-intro','1'); if (!localStorage.getItem('kuzushi.v1')) localStorage.setItem('kuzushi.v1', ${JSON.stringify(JSON.stringify(v1))});`);
    const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error' && !/Failed to load|ERR_FAILED/.test(m.text())) errs.push(m.text()); });
    p.setDefaultTimeout(6000); await p.goto((process.env.BASE || 'http://localhost:8791') + '/'); await p.clock.runFor(900); return {ctx, p};
  };
  /* des séances fabriquées : [mouvement, [il y a n jours…], charges, reps, réserve] */
  const DATA = () => {
    const T = today(), id = k => sessions('salle').find(s => s.ex.some(e => e.k === k)).id, W = [70, 63, 56, 49, 42, 35, 28, 21, 14, 7];
    const put = (k, A, kg, r, rir) => A.forEach((a, i) => { const d = addDays(T, -a), s = id(k), L = DB.logs[d + '_' + s] ||= {kind:s, date:d, sets:{}, savedAt:+pd(d)}, at = +pd(d) + 12 * 36e5, z = v => Array.isArray(v) ? v[i] : v;
      L.sets[k] = Array.from({length:3}, (_, j) => ({kg:z(kg), r:z(r), rir:z(rir), done:true, t:at + j * 25 * 6e4})); });
    put('squat-high-bar', W, [100, 102.5, 105, 107.5, 110, 112.5, 115, 117.5, 120, 122.5], 7, 2);      /* monte */
    put('front-squat', W, [80, 85, 90, 90, 90, 90, 90, 90, 90, 90], 7, 4);                            /* bloque, trop de réserve */
    put('rowing-pendlay', [80, 66, 53, 40, 27, 13], 70, 7, 2);                                        /* bloque, trop espacé */
    put('developpe-couche-halteres', W, [24, 26, 28, 28, 28, 28, 28, 28, 28, 28], 9, 1);              /* bloque, sans autre raison */
    put('push-press', W, [50, 52.5, 55, 57.5, 60, 60, 60, 50, 50, 50], 4, 2);                         /* baisse */
    put('leg-curl-assis', [42, 35, 28, 21, 14, 7], [30, 32.5, 35, 35, 35, 35], 12, 2);                /* tient */
    put('hip-thrust', [70, 63, 56, 49, 42], [100, 105, 110, 115, 120], 10, 2);                        /* délaissé */
    put('tractions-lestees', [42, 35, 28, 21, 14, 7], [0, 2.5, 5, 7.5, 10, 12.5], 6, 2);              /* monte, au lest */
    put('curl-marteau', [6], 14, 10, 2);                                                               /* tout neuf */
    for (let i = 80; i > 0; i--) { const d = addDays(T, -i); daySess(pd(d).getDay()).filter(s => s.type === 'combat').forEach(s => { DB.logs[d + '_' + s.id] = {kind:s.id, date:d, done:true, minutes:90, rpe:6, savedAt:+pd(d)}; }); }
    P().goal = 'perf'; persist(); go('progres');
  };
  const {p} = await mk(), J = (f, a) => p.evaluate(f, a), run = ms => p.clock.runFor(ms);
  const shot = async (n, q = p, W = 390) => { const sw = await q.evaluate(() => document.documentElement.scrollWidth); if (sw > W) fail('débordement ' + n + ' ' + sw); await q.screenshot({path:OUT + n + '.png'}); };

  // 1. rien de noté : une phrase, pas de page à trous
  await J(() => go('progres')); await run(300); let t = await J(() => document.querySelector('#view').innerText);
  if (!/Note ta première séance de salle/.test(t) || /Bilan|Tes semaines|Ton tapis|Calendrier/.test(t)) fail('page vide ' + t);
  await J(() => go('nutrition')); await run(200); t = await J(() => document.querySelector('#view').innerText);
  if (!/Ce matin/.test(t) || !/ta courbe commence en quelques jours/.test(t) || await p.locator('.crv').count()) fail('Forme vide ' + t);

  // 2. l'état de chaque mouvement
  await J(DATA); await run(400);
  const E = await J(() => Object.fromEntries(suAll().L.map(t => [t.ex.k, [t.st, suSay(t), t.st === 'stuck' || t.st === 'down' ? suWhy(t).t : '', suWhy(t).k]])));
  const veut = {'squat-high-bar':['up', /^\+\d+(,\d)? kg en 9 semaines$/], 'tractions-lestees':['up', /^\+1\d(,5)? kg en 5 semaines$/], 'front-squat':['stuck', /^7 séances sans record$/, /4 reps en réserve en moyenne, alors que la cible est/], 'rowing-pendlay':['stuck', /^5 séances sans record$/, /tous les 13 jours/],
    'developpe-couche-halteres':['stuck', /sans record/, /ton corps s'est habitué/], 'push-press':['down', /% sous ton meilleur$/], 'leg-curl-assis':['up', /^\+\d+(,5)? kg en 5 semaines$/], 'hip-thrust':['rest', /^pas fait depuis 6 semaines$/], 'curl-marteau':['new', /^1 séance notée$/], 'shrugs':['new', /^pas encore fait$/]};
  for (const [k, [st, say, why]] of Object.entries(veut)) { const e = E[k]; if (!e || e[0] !== st || !say.test(e[1]) || why && !why.test(e[2])) fail(`${k} : ${JSON.stringify(e)}`); }
  if (/ajoute \d|Même charge et même effort/.test(E['front-squat'][2] + E['push-press'][2])) fail('une raison qui contredit la charge proposée'); if (E['developpe-couche-halteres'][3] !== 'plateau' || E['front-squat'][3] !== 'effort') fail('la cause ' + [E['developpe-couche-halteres'][3], E['front-squat'][3]]);

  // 3. la page : la phrase, ce qui bloque d'abord, rien de « jamais fait », plus d'unités arbitraires
  t = await J(() => document.querySelector('#view').innerText);
  if (!/3 mouvements sur 7 montent\./.test(t)) fail('la phrase du haut ' + t.slice(0, 80));
  const g = await J(() => [...document.querySelectorAll('.su-g')].map(s => s.querySelector('h2').textContent + ':' + s.querySelectorAll('.su-r').length).join(' '));
  if (g !== 'Ça bloque:4 Ça monte:3') fail('groupes ' + g); if (/pas encore fait|\bUA\b/.test(t)) fail('« pas encore fait » ou UA affiché');
  if (!/Tes semaines/.test(t) || !/d'habitude/.test(t) || !/Ton tapis/.test(t) || !/Tapis\s+Salle/.test(t)) fail('semaines et tapis'); await shot('1-progres');
  await J(() => { scroller().scrollTop = 900; }); await run(200); await shot('2-semaines');

  // 4. la liste s'arrête à six, et s'ouvre
  await J(() => { const s = suAll; window.suAll0 = s; suAll = () => { const r = s(); const u = r.L.filter(t => t.st === 'up'); r.L.push(...Array.from({length:8}, () => u[0])); return r; }; render(); });
  if (!/Voir les 5 autres/.test(await J(() => document.querySelector('.su-pl')?.innerText || ''))) fail('« Voir les autres »'); await p.click('.su-pl'); await run(100);
  if (await J(() => [...document.querySelectorAll('.su-g')].find(s => /monte/.test(s.innerText)).querySelectorAll('.su-r').length) !== 11) fail('la liste entière');
  await J(() => { suAll = window.suAll0; state.suPlus = false; render(); });

  // 5. un mouvement : sa valeur, ce qui l'attend, ses séances
  await p.click('.su-r[data-sub="m:front-squat"]'); await run(400); t = await J(() => document.querySelector('#view').innerText);
  if (!/Front squat/.test(t) || !/Pour débloquer/.test(t) || !/La prochaine fois/.test(t) || !/Ça bloque : 7 séances sans record\./.test(t)) fail('page du mouvement ' + t.slice(0, 500));
  const nx = await J(() => { const n = suNext(allExercises().find(e => e.k === 'front-squat')); return [n?.t, document.querySelector('.su-nx').innerText]; }); if (!nx[0] || nx[0] !== nx[1] || !/^(Aujourd'hui|Demain|\p{Lu}\p{Ll}+) : \d séries? de [\d-]+ à [\d,]+ kg$/u.test(nx[0])) fail('la prochaine fois ' + nx);
  if (await J(() => document.querySelectorAll('.su-s').length) !== 6 || !/Voir les 10 séances/.test(t)) fail('six séances d\'abord'); await shot('3-mouvement');
  /* la charge annoncée pour ce jour-là compte ce qui vient d'être fait */
  if (await J(() => { const ex = allExercises().find(e => e.k === 'squat-high-bar'), a = suggestAt(ex, {kind:'x', date:addDays(today(), 7), sets:{}, forme:'normal'}); return a.kg >= 122.5; }) !== true) fail('suggestAt');

  // 6. au doigt : la valeur suit, puis revient à aujourd'hui
  const lit = () => J(() => [document.querySelector('.crv-r b').innerText, document.querySelector('.crv-r span').innerText, document.querySelector('.crv').classList.contains('lit'), !document.querySelector('.crv-c')?.hasAttribute('hidden')]);
  const avant = await lit(), box = await p.locator('.crv-g').boundingBox(), ptr = (type, x, y = 0) => J(([type, x, y]) => { const g = document.querySelector('.crv-g'); g.dispatchEvent(new PointerEvent(type, {bubbles:true, pointerId:7, pointerType:'touch', isPrimary:true, clientX:x, clientY:g.getBoundingClientRect().top + 60 + y})); }, [type, x, y]);
  await ptr('pointerdown', box.x + 4); let l = await lit(); if (l[0] === avant[0] || !/^mercredi 14 octobre · 80 kg × 7 \(4 en réserve\)$/.test(l[1]) || !l[2] || !l[3]) fail('premier point ' + l);
  await ptr('pointermove', box.x + box.width - 30); l = await lit(); if (!/16 décembre/.test(l[1])) fail('dernier point ' + l); await shot('4-doigt');
  await ptr('pointerup', box.x + box.width - 30); await run(1200); if (!(await lit())[2]) fail('la valeur part trop vite'); await run(1000); l = await lit(); if (l[2] || l[0] !== avant[0] || l[1] !== avant[1]) fail('retour à aujourd\'hui ' + l);
  await ptr('pointerdown', box.x + 4); await ptr('pointercancel', box.x + 4); if ((await lit())[2]) fail('défilement : la lecture s\'arrête');
  /* le bord gauche n'est pas un retour en arrière quand on lit une courbe */
  if (await J(() => { const g = document.querySelector('.crv-g'), y = g.getBoundingClientRect().top + 40, T = (type, x) => { const o = new Touch({identifier:1, target:g, clientX:x, clientY:y}); g.dispatchEvent(new TouchEvent(type, {bubbles:true, cancelable:true, touches:type === 'touchend' ? [] : [o], changedTouches:[o]})); }; T('touchstart', 20); T('touchmove', 90); T('touchmove', 200); T('touchend', 200); return state.sub; }) !== 'm:front-squat') fail('glisser sur une courbe a fait revenir en arrière');
  // au clavier
  await p.focus('.crv-g'); await p.keyboard.press('ArrowLeft'); l = await lit(); if (!/9 décembre/.test(l[1])) fail('← ' + l); await p.keyboard.press('Home'); if (!/14 octobre/.test((await lit())[1])) fail('Début');
  if (!/80 kg × 7/.test(await p.getAttribute('.crv-g', 'aria-valuetext')) || await p.getAttribute('.crv-g', 'aria-valuenow') !== '1') fail('valeur lue par un lecteur d\'écran'); await p.keyboard.press('Escape'); if ((await lit())[2] || await J(() => state.sub) !== 'm:front-squat') fail('Échap');

  // 7. une séance passée s'ouvre depuis le mouvement, et le retour y ramène
  await p.click('.su-s'); await run(400); if (await J(() => state.tab + '|' + state.day) !== 'seances|2026-12-16') fail('séance passée ouverte ' + await J(() => state.tab + '|' + state.day));
  if (!/Front squat/.test(await p.textContent('#view .back'))) fail('le retour dit le mouvement'); await p.click('#view .back'); await run(400); if (await J(() => state.tab + '|' + state.sub + '|' + state.day) !== 'progres|m:front-squat|null') fail('retour au mouvement ' + await J(() => state.tab + '|' + state.sub + '|' + state.day));
  // ouvrir une séance ailleurs ne garde pas ce retour
  await J(() => go('seances')); await run(200); await p.click('.sm-r[data-act="open"]'); await run(300); if (!/Séances/.test(await p.textContent('#view .back'))) fail('retour vers Séances'); 

  // 8. changer de variante depuis un mouvement bloqué : le mouvement change pour de bon
  /* 4.8 : Tako change d'abord les reps, puis les séries ; la variante, seulement ensuite */
  await J(() => go('progres', 'm:developpe-couche-halteres')); await run(200); t = await J(() => document.querySelector('.su-w').innerText); if (!/Quatre semaines à 4-6 reps au lieu de 6-10, puis retour/.test(t) || !/Commencer maintenant/.test(t)) fail('ce que Tako propose d\'abord ' + t);
  await J(() => { P().foH = {'developpe-couche-halteres':[['reps', addDays(today(), -60)], ['serie', addDays(today(), -30)]]}; render(); }); await run(200); await p.click('[data-act="su-swap"]'); await run(200);
  if (await p.getAttribute('.sheet [data-act="swap-perm"][data-v="1"]', 'aria-pressed') !== 'true') fail('« Pour de bon » choisi d\'office'); const nk = await p.getAttribute('.sheet [data-act="swap-go"]', 'data-k'); await p.click('.sheet [data-act="swap-go"]'); await run(300);
  if (!await J(k => sessions('salle').some(s => s.ex.some(e => e.k === k)) && !sessions('salle').some(s => s.ex.some(e => e.k === 'developpe-couche-halteres')), nk)) fail('variante non posée ' + nk);
  if (!await J(() => suAll().old.some(t => t.ex.k === 'developpe-couche-halteres'))) fail('l\'ancien mouvement garde son histoire');

  // 9. le calendrier : un jour s'ouvre avec ses séances par leur nom
  await J(() => { state.cmore = {...(state.cmore || {}), cal:true}; go('progres'); }); await run(300); await p.click('.cal [data-d="2026-12-16"]'); await run(200); t = await J(() => document.querySelector('.sheet').innerText);
  if (!/Mercredi 16 décembre/.test(t) || !/90 min/.test(t) || !/\d mouvements?, /.test(t)) fail('le jour ' + t); await shot('5-jour'); await p.click('.sheet .sm-l'); await run(400);
  if (await J(() => state.day) !== '2026-12-16' || !/Progrès/.test(await p.textContent('#view .back'))) fail('jour ouvert, retour vers Progrès'); await p.click('#view .back'); await run(300); if (await J(() => state.tab + state.sub) !== 'progresnull') fail('retour à Progrès');
  await p.click('[data-act="cal"][data-v="-1"]'); await run(150); if (!/novembre 2026/i.test(await J(() => document.querySelector('.su-cal h3').innerText)) || !await J(() => document.querySelector('details[data-k="cal"]').open)) fail('mois précédent');

  // 10. le bilan : des heures et des noms
  await p.click('[data-act="month"]'); await run(200); t = await J(() => document.querySelector('.sheet').innerText); if (!/Décembre 2026/.test(t) || !/\d+ h[\s\S]*Tapis, \d+ cours/.test(t) || !/Ça a monté[\s\S]*Squat high bar/.test(t) || !/\d+\s+séances? pour l'instant/.test(t)) fail('bilan ' + t);
  await shot('6-bilan'); await p.click('.sheet [data-act="month"][data-v="-1"]'); await run(200); if (!/Novembre 2026/.test(await J(() => document.querySelector('.sheet').innerText))) fail('bilan de novembre');
  const rt = await J(() => { window.__p = null; navigator.share = o => { window.__p = o.text; return Promise.resolve(); }; document.querySelector('[data-act="month-share"]').click(); return window.__p; }); if (!/^Bilan de novembre 2026 \(Tako\)\nTapis : \d+ cours, \d+ h\nSalle : \d+ séances, /.test(rt || '') || /UA|undefined|null|Sparring|Objectif/.test(rt)) fail('texte envoyé ' + rt);
  await J(() => closeSheet(true));

  // 11. Forme : on note la pesée, la courbe, la date de l'objectif
  await J(() => { const W = {}; for (let i = 60; i >= 1; i--) if (i % 4) W[addDays(today(), -i)] = +(75 - i * .04 + (i % 3 - 1) * .2).toFixed(1); P().weights = W; P().goalW = 77; P().goal = 'masse'; P().rate = .25; persist(); go('nutrition'); }); await run(300);
  if (await J(() => document.querySelector('.su-in').getBoundingClientRect().bottom) > 330) fail('la pesée du matin n\'est pas en haut'); await shot('7-forme');
  t = await J(() => document.querySelector('#view').innerText); if (!/77 kg vers (début|la mi-|fin)? ?\p{Ll}+, à ce rythme\./u.test(t)) fail('la date de l\'objectif ' + (t.match(/77 kg[^\n]*/) || t)); if (!/kcal\s+dont \d+ g de protéines/.test(t)) fail('à manger');
  await p.fill('#wIn', '75,4'); await p.click('[data-act="w-save"]'); await run(300); if (await J(() => P().weights[today()]) !== 75.4 || !/75,4 kg ce matin/.test(await p.textContent('.su-ok')) || await p.locator('.su-in').count()) fail('pesée notée');
  await p.click('[data-act="su-w"]'); await run(200); if (await J(() => document.activeElement?.id) !== 'wIn') fail('« Corriger » ouvre le champ'); await p.fill('#wIn', '75,2'); await p.click('[data-act="w-save"]'); await run(300); if (await J(() => P().weights[today()]) !== 75.2 || await p.locator('.su-in').count()) fail('pesée corrigée');
  const q = await J(() => { const T = [], o = P().goalW, f = g => { P().goalW = g; T.push(suQuand(weightStats().a1)); }; f(weightStats().a1); f(70); f(90); f(130); P().goalW = o; const w = P().weights; P().weights = {[today()]:75}; T.push(suQuand(75)); P().weights = w; return T; });
  if (!q[0]?.ok || !q[1]?.no || q[2]?.t !== "dans un an environ" || q[3]?.t !== "dans plus d'un an" || q[4] !== null) fail('objectif atteint, à l\'envers, trop loin, sans données ' + JSON.stringify(q));
  await J(() => { document.querySelector('.k-calc').open = true; }); await run(200); if (await J(() => state.kCalc) !== true) fail('« Objectif et calcul » reste ouvert'); t = await J(() => document.querySelector('.k-calc').innerText); if (!/Glucides/.test(t) || !/Calories fixes/.test(t)) fail('détail du calcul');

  // 12. Séances dit où tu en es
  await J(() => { state.kCalc = false; go('seances'); }); await run(200); if (!/Progrès\s+\d+ sur \d+ montent?/.test(await J(() => document.querySelector('.et-2 [data-tab="progres"]').innerText))) fail('la tuile Progrès de Séances ' + await J(() => document.querySelector('[data-tab="progres"]').innerText));

  // 13. le lest compte tout le corps ; les minutes d'une séance ; les espaces insécables
  const c = await J(() => { const ex = {k:'x', load:'lest', r:[5, 8], rir:[2, 3]}; P().weights = {[today()]:75}; const v = scoreOf(ex, {kg:10, r:5, rir:0}), z = scoreOf(ex, {kg:0, r:5, rir:0}); return [Math.round(v * 10) / 10, Math.round(z * 10) / 10]; }); if (c[0] !== 19.6 || c[1] !== 8.4) fail('max estimé au lest ' + c);
  const m = await J(() => { const s = sessions('salle')[0].id, x = {done:true, kg:50, r:5}; return [logMin({kind:s, sets:{a:[{...x, t:0 + 1}, {...x, t:40 * 6e4}]}}), logMin({kind:s, sets:{a:[{...x, t:1}]}, minutes:55}), logMin({kind:s, sets:{}}), logMin({kind:'grappling', date:'2026-12-01'}), logMin({kind:'grappling', done:true, minutes:75})]; }); if (m.join() !== '50,55,0,0,75') fail('minutes ' + m);
  const nb = await J(() => { const e = document.createElement('p'); e.textContent = 'Charge : 76 kg, 2 h 15 ? « oui » 4 × 5'; frTypo(e); return e.firstChild.nodeValue; }); if (nb !== 'Charge\u00a0: 76\u00a0kg, 2\u00a0h\u00a015\u00a0? «\u00a0oui\u00a0» 4\u00a0×\u00a05') fail('espaces insécables ' + JSON.stringify(nb));

  // 14. petit iPhone, paysage, ordinateur ; à l'arrivée la courbe se trace une seule fois
  for (const [W, H] of [[375, 667], [844, 390]]) { const {ctx, p:r} = await mk(W, H); await r.evaluate(DATA); await r.clock.runFor(300); await shot(`8-${W}`, r, W); await r.evaluate(() => go('progres', 'm:push-press')); await r.clock.runFor(200); if (await r.evaluate(() => { const g = document.querySelector('.crv-g'), s = g.firstElementChild; return Math.abs(s.getBoundingClientRect().width - g.clientWidth) > 1; })) fail('dessin à la largeur ' + W); await shot(`9-${W}`, r, W); await ctx.close(); }
  { const {ctx, p:r} = await mk(1440, 900, {pc:1, anim:1}); await r.evaluate(DATA); await r.clock.runFor(200); if (!await r.locator('.crv.crv-in').count()) fail('la courbe se trace à l\'arrivée'); await r.clock.runFor(2000); await r.evaluate(() => render()); if (await r.locator('.crv.crv-in').count()) fail('la courbe se retrace à chaque rendu');
    const c2 = await r.evaluate(() => { const [a, z] = document.querySelector('.su-p').children; return a.getBoundingClientRect().right <= z.getBoundingClientRect().left && document.querySelector('details[data-k="cal"]').open; }); if (!c2) fail('deux colonnes et calendrier ouvert sur ordinateur');
    await r.locator('[data-c="sem"] .crv-g').scrollIntoViewIfNeeded(); const bb = await r.locator('[data-c="sem"] .crv-g').boundingBox(); await r.mouse.move(bb.x + 40, bb.y + 60); if (!await r.locator('[data-c="sem"].lit').count()) fail('à la souris'); await shot('10-pc', r, 1440); await r.mouse.move(5, 5); if (await r.locator('.crv.lit').count()) fail('la souris partie');
    await ctx.close(); }
  // 15. un mouvement jamais fait n'est pas une impasse : comment le faire, et un toucher pour le mettre dans une séance
  { const {ctx, p} = await mk(), J = (f, a) => p.evaluate(f, a);
    await J(() => go('progres', 'm:souleve-de-terre')); await p.clock.runFor(300); let t = await J(() => document.querySelector('#view').innerText);
    if (!/Pas dans ton programme/.test(t) || !/Comment faire/.test(t) || !/L'ajouter à une séance/.test(t)) fail('mouvement jamais fait ' + t);
    await p.click('[data-act="su-add"]'); await p.clock.runFor(300); const n = await J(() => [document.querySelectorAll('[data-act="su-addto"]').length, sessions('salle').length]);
    if (n[0] !== n[1] || !n[0]) fail('les séances proposées ' + n); await p.click('[data-act="su-addto"]'); await p.clock.runFor(300);
    const f = await J(() => { const s = sessions('salle')[0], e = s.ex.at(-1); return {k:e.k, s:e.s, t:document.querySelector('#view').innerText, nom:s.name, sheet:!!document.querySelector('#scrim'), n:s.ex.filter(x => x.k === e.k).length}; });
    if (f.k !== 'souleve-de-terre' || !f.s || f.n !== 1 || f.sheet || !f.t.includes(f.nom) || /L'ajouter à une séance/.test(f.t)) fail('ajout à une séance ' + JSON.stringify(f).slice(0, 300)); await ctx.close(); }
  console.log(errs.length ? JSON.stringify(errs, null, 1) : 'suivi OK'); process.exitCode = errs.length ? 1 : 0; await b.close();
})().catch(e => { console.log('CRASH', e.message); process.exit(1); });
