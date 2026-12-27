// 2.140 : la salle en direct (direct.js). Une séance entière sans clavier : une série notée d'un toucher, le repos en grand qui
// s'enchaîne tout seul, la supersérie, l'exercice chronométré, le geste de côté, la reprise si iOS ferme l'app, la fin.
const { chromium, devices } = require('./pw');
const CS = process.env.CS || 'light', OUT = __dirname + '/shots/' + CS + '-DIRECT-', BASE = (process.env.BASE || 'http://localhost:8791') + '/';
const v1 = {v:1, logs:{"2026-12-16_lutteur":{kind:"lutteur", date:"2026-12-16", sets:{"push-press":[1, 2, 3, 4].map(() => ({kg:60, r:3, rir:3, done:true}))}}}, prof:{age:24, height:173, startW:71.4, blockStart:"2026-11-23", weights:{}}, meta:{onboarded:true, hideInstall:true, lastExport:"2026-12-22"}};
const errs = [];
(async () => {
  const b = await chromium.launch(), fail = m => errs.push('FAIL ' + m);
  const open = async (o = {}, D = '2026-12-23') => { const ctx = await b.newContext({...devices['iPhone 13'], viewport:{width:390, height:844}, deviceScaleFactor:1, colorScheme:CS, serviceWorkers:'block', timezoneId:'Europe/Paris', reducedMotion:'reduce', ...o});
    await ctx.clock.install({time:new Date(D + 'T17:40:00+01:00')}); await ctx.route(/raw\.githubusercontent|api\.github|ytimg/, r => r.abort());
    await ctx.addInitScript(`Object.defineProperty(navigator, 'standalone', {get:() => true}); sessionStorage.setItem('kz-intro','1'); if (!sessionStorage.getItem('i')) { sessionStorage.setItem('i','1'); localStorage.setItem('kuzushi.v1', ${JSON.stringify(JSON.stringify(v1))}); }`);
    const p = await ctx.newPage(); p.setDefaultTimeout(9000); p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error' && !/Failed to load/.test(m.text())) errs.push(m.text()); });
    await p.goto(BASE); await p.clock.runFor(900); return p; };
  const p = await open(), J = (f, a) => p.evaluate(f, a), run = ms => p.clock.runFor(ms);
  const tient = async (q, n, W = 390) => { const z = await q.evaluate(() => [document.documentElement.scrollWidth, scroller().scrollHeight - scroller().clientHeight]); if (z[0] > W || z[1] > 1) fail(`${n} ne tient pas dans l'écran ${z}`); };
  const etat = () => J(() => ({mode:state.mode, open:state.open, rest:diRest(), k:document.querySelector('.di .di-k')?.innerText, h:document.querySelector('.di h1')?.innerText, q:document.querySelector('.di-q')?.innerText, cd:document.querySelector('#di-cd')?.innerText, sets:Object.fromEntries(Object.entries(cur()?.sets || {}).map(([k, a]) => [k, a.filter(z => z?.done).length]))}));

  // 1. « Le jour » : Commencer ouvre la première série ; tout est à l'écran, la barre du bas s'efface, un seul geste pour noter
  await J(() => { const s = S('lutteur'); s.ex = s.ex.slice(0, 2).map(e => ({...e, s:2})); s.ex[0].s = 3; persist(); go('jour'); }); await run(300);
  if (!/Commencer/.test(await p.textContent('.hs-go'))) fail('pas de « Commencer » sur Le jour');
  await p.click('.hs-go'); await run(500);
  const A = await J(() => ({on:document.body.classList.contains('di-on'), bar:getComputedStyle(document.querySelector('.tabbar')).display === 'none' || document.querySelector('.tabbar').getBoundingClientRect().top >= innerHeight, h:document.querySelector('.di h1').innerText, k:document.querySelector('.di-k').innerText, kg:document.querySelector('[data-draft="kg"]').value, r:document.querySelector('[data-draft="r"]').value,
    big:parseFloat(getComputedStyle(document.querySelector('[data-draft="kg"]')).fontSize), tgt:[...document.querySelectorAll('.di-rir .tgt')].map(e => e.textContent), pt:[...document.querySelectorAll('.di button')].filter(e => e.getBoundingClientRect().height < 40).map(e => e.innerText), last:document.querySelector('.di-last').innerText, fc:document.querySelector('.di-top p').innerText}));
  if (!A.on || !A.bar || !/Push press/.test(A.h) || A.k !== 'Série 1 sur 3' || !+A.kg.replace(',', '.') || A.r !== '3' || A.big < 60 || !A.tgt.length || A.pt.length || !/Mercredi dernier : 60 kg × 3, 3, 3, 3/i.test(A.last) || !/Exercice 1 sur 2/.test(A.fc)) fail('première série ' + JSON.stringify(A));
  await tient(p, 'la série'); await p.screenshot({path:OUT + '1-serie.png'});

  // 2. − et + sur place ; un appui long fait défiler la valeur
  const kg0 = num0(A.kg); await p.click('[data-act="di-step"][data-f="kg"][data-d="1"]'); await run(50);
  const kg1 = num0(await p.inputValue('[data-draft="kg"]')); if (kg1 !== kg0 + 2.5) fail(`+ : ${kg0} → ${kg1}`);
  const m = await p.locator('[data-act="di-step"][data-f="kg"][data-d="-1"]').boundingBox(); await p.mouse.move(m.x + 20, m.y + 20); await p.mouse.down(); await run(1000); await p.mouse.up(); await run(100);
  const kg2 = num0(await p.inputValue('[data-draft="kg"]')); if (kg2 > kg1 - 7.5) fail(`appui long : ${kg1} → ${kg2}`);
  await run(500); const kg3 = num0(await p.inputValue('[data-draft="kg"]')); if (kg3 !== kg2) fail('l\'appui long continue après le lâcher');
  // on écrit la charge au clavier
  await p.fill('[data-draft="kg"]', '62,5'); await run(50);

  // 3. une série notée : le repos prend l'écran, dit la suite, et « Corriger » rend exactement ce qui était saisi
  await p.click('.di-rir [data-v="3"]'); await run(300); let E = await etat();
  if (!E.rest || E.k !== 'Repos' || E.sets['push-press'] !== 1 || !/^\d:\d\d$/.test(E.cd)) fail('repos ' + JSON.stringify(E));
  const R = await J(() => ({did:document.querySelector('.di-did').innerText, n:document.querySelector('.di-n .di-k').innerText, cta:[...document.querySelectorAll('.btn.cta')].map(e => e.innerText), mini:document.querySelector('#timer').getBoundingClientRect().width, kg:cur().sets['push-press'][0]}));
  if (!/Série 1 : 62,5 kg × 3, réserve 3/.test(R.did) || !/série 2 sur 3/.test(R.n) || R.cta.join() !== 'Commencer la série 2' || R.mini || R.kg.kg !== 62.5 || R.kg.rir !== 3) fail('écran de repos ' + JSON.stringify(R));
  await tient(p, 'le repos'); await p.screenshot({path:OUT + '2-repos.png'});
  await p.click('[data-act="di-undo"]'); await run(200); E = await etat(); if (E.rest || E.sets['push-press'] || await p.inputValue('[data-draft="kg"]') !== '62,5') fail('corriger ' + JSON.stringify(E));
  await p.click('.di-rir [data-v="3"]'); await run(300);
  // + 15 s et − 15 s
  const l0 = await J(() => timer.end); await p.click('[data-act="di-add"][data-d="15"]'); await run(50); if (await J(() => timer.end) - l0 !== 15000) fail('+ 15 s');
  await p.click('[data-act="di-add"][data-d="-15"]'); await run(50);

  // 4. à zéro, la série suivante arrive toute seule
  const left = await J(() => timer.end - Date.now()); await run(left - 3000); if (!await J(() => document.querySelector('#di-cd').classList.contains('bientot'))) fail('les dernières secondes ne se voient pas');
  await run(4000); E = await etat(); if (E.rest || E.k !== 'Série 2 sur 3' || await J(() => !document.querySelector('#timer').hidden)) fail('fin du repos ' + JSON.stringify(E));

  // 5. iOS ferme l'app pendant un repos : on revient au même endroit, avec le temps qui reste
  await p.click('.di-rir [data-v="3"]'); await run(20000); const c0 = await J(() => timer.end);
  await p.reload(); await p.clock.runFor(1200); E = await etat(); const c1 = await J(() => timer.end);
  if (E.mode !== 'direct' || !E.rest || E.sets['push-press'] !== 2 || Math.abs(c0 - c1) > 1500) fail(`reprise ${c0} ${c1} ${JSON.stringify(E)}`);
  await p.click('[data-act="di-go"]'); await run(200); E = await etat(); if (E.rest || E.k !== 'Série 3 sur 3') fail('passer le repos');

  // 6. quitter ramène d'où l'on vient ; la petite pastille du repos ramène au direct
  await p.click('.di-rir [data-v="3"]'); await run(300); E = await etat(); if (E.open !== 1 || !/Zercher/.test(E.h)) fail('exercice suivant ' + JSON.stringify(E));
  await p.click('.di-x'); await run(500); if (await J(() => state.tab + '/' + (state.sub || '')) !== 'jour/' || await J(() => document.body.classList.contains('di-on'))) fail('quitter le direct'); if (!/Reprendre/.test(await p.textContent('.hs-go'))) fail('pas de « Reprendre »');
  await p.click('#timer .tn'); await run(400); E = await etat(); if (E.mode !== 'direct' || !E.rest) fail('la pastille ne ramène pas au direct');

  // 7. la fin : la tour, puis le bilan sans rien à remplir ; annuler la dernière série rend le direct
  await p.click('[data-act="di-go"]'); await run(200); if (await p.locator('.di-rir button').count() !== 4) fail('un porté se note en mètres de marge'); await p.click('.di-rir [data-v="2"]'); await run(300); await p.click('[data-act="di-go"]'); await run(200);
  if (!/Dernier exercice/.test(await p.textContent('.di-nx'))) fail('dernier exercice'); await p.click('.di-rir [data-v="2"]'); await run(1500);
  if (!await p.locator('#fin').count()) fail('pas d\'écran de fin'); await p.click('[data-act="fin-undo"]'); await run(400); E = await etat(); if (E.mode !== 'direct' || E.sets['zercher-carry'] !== 1) fail('annuler la dernière série ' + JSON.stringify(E));
  await p.click('.di-rir [data-v="2"]'); await run(1500); await p.click('[data-act="fin-ok"]'); await run(600);
  const F = await J(() => ({mode:state.mode, on:document.body.classList.contains('di-on'), t:document.querySelector('.finish')?.innerText, sc:!!document.querySelector('.fc-d')?.open, k:render.k, keep:localStorage.getItem('kuzushi.direct'), go:!!document.querySelector('.sl-go'), done:sessDone(S('lutteur'))}));
  if (F.mode || F.on || !/Séance terminée/.test(F.t) || F.sc || F.k !== 'seances/lutteur' || F.keep || F.go || !F.done) fail('bilan ' + JSON.stringify(F));
  // l'effort se déduit des réserves notées : 3 en réserve partout = séance facile
  const ld = await J(() => { const l = cur(), a = gymRpe(l); return {a, l3:gymRpe({sets:{x:[1, 2, 3, 4].map(() => ({done:true, rir:0}))}}), nul:gymRpe({sets:{x:[{done:true, rir:2}]}})}; }); if (!(ld.a >= 5 && ld.a <= 6.5) || ld.l3 < 8 || ld.nul !== null) fail('effort déduit ' + JSON.stringify(ld));

  // 8. supersérie, exercice tenu, poids du corps, douleur, noms longs : tout tient, même sur un petit iPhone, et rien n'est codé
  const T = `(() => { DB.logs = {}; const s = S('lutteur'); s.ex = [exFromCat('tractions-lestees'), {...exFromCat('squat-high-bar'), n:'Squat barre haute tempo descente lente'}, {...exFromCat('dips-lestes'), ss:'a', s:2}, {k:'planche', n:'Planche', t:'hyp', load:'aucune', s:2, r:[30, 45], rir:[1, 2], rest:60, step:0, u:'s', cue:'Gainage serré.', tips:[], ss:'a'}, exFromCat('farmer-walk'), {k:'pompes', n:'Pompes', t:'hyp', load:'aucune', s:3, r:[12, 20], rir:[1, 2], rest:60, step:0, u:'', cue:'', tips:[]}];
    DB.exNotes = {[s.ex[0].k]:'Prise large'}; DB.pains = [{id:'pp', zone:'genou', side:'gauche', start:today(), end:null, lv:{[today()]:4}}]; persist(); go('seances', 'lutteur'); diOpen('lutteur'); })()`;
  await p.evaluate(T); await run(300);
  for (let i = 0; i < 6; i++) { await J(i => diTo(i), i); await run(100); await tient(p, 'exercice ' + i); const t = await p.textContent('.di'); if (/\bA1\b|\bA2\b|undefined|NaN|null/.test(t)) fail('texte de l\'exercice ' + i + ' : ' + t.slice(0, 200)); }
  const pt = await open({viewport:{width:375, height:667}}); await pt.evaluate(T); await pt.clock.runFor(300);
  for (let i = 0; i < 6; i++) { await pt.evaluate(i => diTo(i), i); await pt.clock.runFor(100); await tient(pt, 'petit iPhone, exercice ' + i, 375);
    /* 4.8.2 : une autre machine coupe les lignes ailleurs : une raison plus longue de deux lignes tient encore */
    await pt.evaluate(() => { const d = document.querySelector('.di'), w = d.querySelector('.di-why, .di-say'); if (!w) return; w.append(' et encore quelques mots de plus pour faire deux lignes entières, comme ici'); d.classList.remove('t1', 't2', 't3', 't4', 't5'); diFit(); }); await tient(pt, 'petit iPhone, raison plus longue, exercice ' + i, 375); } await pt.evaluate(() => diTo(1)); await pt.clock.runFor(100); await pt.screenshot({path:OUT + '4-petit.png'});
  /* le premier iPhone SE : aucun chiffre coupé */
  await pt.setViewportSize({width:320, height:568}); for (let i = 0; i < 6; i++) { await pt.evaluate(i => diTo(i), i); await pt.clock.runFor(100); await tient(pt, 'iPhone SE, exercice ' + i, 320); const c = await pt.evaluate(() => { document.querySelectorAll('.di-f input').forEach(e => { if (e.dataset.draft === 'kg') { e.value = '102,5'; e.style.setProperty('--len', diLen('102,5')); } }); return [...document.querySelectorAll('.di-f input, .di-wu button')].filter(e => e.scrollWidth > e.clientWidth + 1).map(e => e.value || e.innerText); }); if (c.length) fail('iPhone SE, coupé : ' + c); } await pt.context().close();
  // la supersérie s'enchaîne : quinze secondes, l'autre exercice, puis le vrai repos
  await J(() => diTo(2)); await run(100); if (!/En alternance avec Planche/.test(await p.textContent('.di-s'))) fail('supersérie dite par son nom'); await p.fill('[data-draft="kg"]', '10'); await p.click('.di-rir [data-v="2"]'); await run(300); E = await etat();
  if (E.k !== 'Enchaîne' || E.open !== 3 || await J(() => timer.total) !== 15) fail('enchaînement ' + JSON.stringify(E)); await run(16000); E = await etat(); if (E.rest || !/Planche/.test(E.h)) fail('second exercice de la supersérie');
  // l'exercice tenu : cinq secondes pour se placer, le chrono compte, la durée tenue remplit la série
  await p.click('.di-ch'); await run(1500); if (!/place-toi/.test(await p.textContent('.di-f span'))) fail('le temps de se placer'); await run(3600); await run(41000); const sec = +await p.inputValue('[data-draft="r"]'); if (sec < 40 || sec > 42) fail('chrono ' + sec);
  await p.click('.di-ch'); await run(200); await p.click('.di-rir [data-v="1"]'); await run(300); const pl = await J(() => cur().sets.planche[0].r); if (pl < 40 || pl > 42) fail('durée tenue ' + pl); E = await etat(); if (E.open !== 2 || E.k !== 'Repos') fail('retour au premier de la supersérie ' + JSON.stringify(E)); await p.click('[data-act="di-go"]'); await run(200);

  // 9. glisser de côté : la machine est prise, on passe à l'exercice voisin
  const glisse = (x0, x1) => J(([x0, x1]) => { const el = document.querySelector('.di-c'), t = x => [new Touch({identifier:1, target:el, clientX:x, clientY:200})], ev = (n, x) => el.dispatchEvent(new TouchEvent(n, {bubbles:true, cancelable:true, touches:n === 'touchend' ? [] : t(x), changedTouches:t(x)})); ev('touchstart', x0); for (let k = 1; k < 6; k++) ev('touchmove', x0 + (x1 - x0) * k / 5); ev('touchend', x1); }, [x0, x1]);
  await glisse(300, 120); await run(400); if (await J(() => state.open) !== 3) fail('glisser à gauche ' + await J(() => state.open)); await glisse(120, 300); await run(400); if (await J(() => state.open) !== 2) fail('glisser à droite'); await glisse(200, 220); await run(400); if (await J(() => state.open) !== 2) fail('un petit glissement ne doit rien faire');

  // 10. « Plus » : sauter, raccourcir, tout voir
  await p.click('.di-m'); await run(200); if (await p.locator('.sheet .li').count() < 4) fail('la feuille « Plus »'); await p.screenshot({path:OUT + '3-plus.png'}); await p.click('.sheet [data-act="di-skip"]'); await run(400); E = await etat(); if (E.mode !== 'direct' || E.open === 2) fail('arrêter un exercice ' + JSON.stringify(E));
  await p.click('.di-m'); await run(200); await p.click('.sheet [data-act="di-exp"]'); await run(400); if (await J(() => exsToday(cs(), cur()).length) !== 3) fail('raccourcir à 30 minutes'); await p.click('.di-m'); await run(200); await p.click('.sheet [data-act="di-exp"]'); await run(300);
  await p.click('.di-m'); await run(200); await p.click('.sheet [data-act="di-list"]'); await run(400); if (await J(() => state.mode) || await p.locator('.exs .ex').count() !== 6 || !/Reprendre/.test(await p.textContent('.sl-go'))) fail('voir toute la séance');

  // 11. un jour passé se corrige dans la liste, jamais en direct
  await J(() => { DB.logs = {}; persist(); go('seances'); }); await run(300); await p.click('.sm-r[data-d="2026-12-21"]'); await run(400); if (await J(() => state.mode) === 'direct' || await p.locator('.sl-go').count()) fail('un jour passé ouvre le direct'); await J(() => { diOpen('puissance'); }); await run(300); if (await J(() => state.mode) === 'direct') fail('diOpen sur un jour passé'); await J(() => go('jour'));

  // 12. PC : au clavier, sans souris
  const q = await open({viewport:{width:1440, height:900}, isMobile:false, hasTouch:false}); await q.evaluate(() => { go('seances', 'lutteur'); }); await q.clock.runFor(300); await q.click('.sl-go'); await q.clock.runFor(300); await tient(q, 'PC', 1440); await q.screenshot({path:OUT + '5-pc.png'});
  await q.evaluate(() => document.activeElement?.blur()); await q.keyboard.press('+'); await q.clock.runFor(50); await q.keyboard.press('2'); await q.clock.runFor(300); const K = await q.evaluate(() => ({r:diRest(), s:cur().sets['push-press']?.length, w:document.querySelector('.di').getBoundingClientRect().width})); if (!K.r || K.s !== 1 || K.w > 760) fail('clavier : noter ' + JSON.stringify(K));
  await q.keyboard.press('Space'); await q.clock.runFor(300); if (await q.evaluate(() => diRest())) fail('clavier : passer le repos'); await q.keyboard.press('ArrowRight'); await q.clock.runFor(300); if (await q.evaluate(() => state.open) !== 1) fail('clavier : exercice suivant'); await q.context().close();

  // 13. le petit coup sous le doigt : réglable, sans effet de bord
  const H = await J(() => { const n0 = document.head.children.length; hap('set'); hap('finish'); hapIos(); const vu = document.head.children.length === n0; go('profil', 'app'); return {vu, seg:document.querySelectorAll('[data-act="pf-vib"]').length}; }); await run(200); if (!H.vu || H.seg !== 1) fail('vibrations ' + JSON.stringify(H)); await p.click('[data-act="pf-vib"][data-v="0"]'); await run(200); if (await J(() => P().vib) !== false) fail('réglage des vibrations');

  console.log('errors', JSON.stringify(errs)); process.exitCode = errs.length ? 1 : 0; await b.close();
})().catch(e => { console.log('errors', JSON.stringify(errs), e.stack.slice(0, 900)); process.exit(1); });
function num0(s){ return +String(s).replace(',', '.'); }
