// 2.48 — Aujourd'hui (séance d'abord, cartes masquables), Bilan (séances manquées), carte d'exercice (saisie d'abord, note),
// fin de séance, Profil en groupes, Yagura (silhouette, sections repliables), onglets qui gardent leur écran, ouverture sur la séance
const { chromium, devices } = require('./pw'); const fs = require('fs');
const CS = process.env.CS || 'light', OUT = __dirname + '/shots/' + CS + '-V48';
const src = fs.readFileSync(__dirname + '/parcours.test.js', 'utf8').replace(/\r\n/g, '\n'), v1 = eval('(' + src.slice(src.indexOf('const v1 = ') + 11, src.indexOf(';\n(async')) + ')'); v1.prof.courses = [require('./fixtures/dorian-course.json')];
(async () => {
  const b = await chromium.launch(), errs = [], fail = m => errs.push('FAIL ' + m);
  const mk = async (data, extra = '') => { const ctx = await b.newContext({ ...devices['iPhone 13'], viewport:{width:390,height:844}, deviceScaleFactor:1, colorScheme:CS, serviceWorkers:'block', timezoneId:'Europe/Paris' });
    await ctx.addInitScript(`sessionStorage.setItem('kz-intro','1'); if (!sessionStorage.getItem('i')) { sessionStorage.setItem('i','1'); localStorage.setItem('kuzushi.v1', ${JSON.stringify(JSON.stringify(data))}); } ${extra}`);
    const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
    await p.goto((process.env.BASE || 'http://localhost:8791') + '/'); await p.waitForTimeout(900); await p.evaluate(() => { if (typeof BGX !== 'undefined') BGX.hold = true; }); return [ctx, p]; };
  const shot = async (p, n) => { try { await p.screenshot({path:OUT + n + '.png', timeout:15000}); } catch { console.log('capture ignorée'); } };
  let [ctx, p] = await mk(v1);
  // 2.97 : Aujourd'hui garde par défaut la séance du jour, Reprendre et la révision ; les autres cartes sont masquées
  const d0 = await p.evaluate(() => { const v = document.getElementById('view'), y = e => e ? e.getBoundingClientRect().top + document.getElementById('scroller').scrollTop : 1e9;
    return {prog:y([...v.querySelectorAll('h2')].find(h => h.textContent === 'Au programme')), ecLast:!!v.querySelector('.ec-last'), yg:!!v.querySelector('.yg-card'), kcal:!!v.querySelector('.today'), ck:!!v.querySelector('.ck-q'), hide:(P().jourHide || JH_OFF).slice().sort()}; });
  console.log('aujourd\'hui', JSON.stringify(d0));
  if (d0.prog > 1e8 || d0.yg || d0.kcal || d0.ck || !['checkin','kcal','pesee','video','yagura'].every(k => d0.hide.includes(k))) fail('cartes par défaut ' + JSON.stringify(d0));
  // les rallumer dans « Choisir les cartes » : « Au programme » reste au-dessus de Ce matin, Yagura et les calories
  await p.click('[data-act="jour-cards"]'); await p.waitForTimeout(200); await shot(p, '1-cartes');
  await p.click('[data-act="jour-card"][data-v="checkin"]'); await p.click('[data-act="jour-card"][data-v="kcal"]'); await p.click('[data-act="jour-card"][data-v="yagura"]'); await p.click('.sheet [data-act="close-sheet"]'); await p.waitForTimeout(200);
  const ord = await p.evaluate(() => { const v = document.getElementById('view'), y = e => e ? e.getBoundingClientRect().top + document.getElementById('scroller').scrollTop : 1e9;
    return {prog:y([...v.querySelectorAll('h2')].find(h => h.textContent === 'Au programme')), yg:y(v.querySelector('.yg-card, [data-sub="yagura"]')), kcal:y(v.querySelector('.today')), ck:y(v.querySelector('.ck-q, .checkin, [data-act="ck"]'))}; });
  console.log('ordre', JSON.stringify(ord));
  if (!(ord.prog < ord.yg && ord.prog < ord.kcal && ord.prog < ord.ck && ord.ck < ord.yg)) fail('séance pas en haut ' + JSON.stringify(ord)); /* 6.5.1 : la question du matin est sous la séance, jamais sur l'image */
  // masquer les calories et Yagura
  await p.click('[data-act="jour-cards"]'); await p.click('[data-act="jour-card"][data-v="kcal"]'); await p.click('[data-act="jour-card"][data-v="yagura"]'); await p.click('.sheet [data-act="close-sheet"]'); await p.waitForTimeout(200);
  const hid = await p.evaluate(() => ({kcal:!!document.querySelector('#view .today'), yg:!!document.querySelector('#view .yg-card'), saved:P().jourHide}));
  if (hid.kcal || hid.yg || !hid.saved.includes('kcal') || !hid.saved.includes('yagura') || !hid.saved.includes('pesee')) fail('cartes masquées ' + JSON.stringify(hid));
  await p.click('[data-act="jour-cards"]'); await p.click('[data-act="jour-card"][data-v="kcal"]'); await p.click('.sheet [data-act="close-sheet"]'); await p.waitForTimeout(150);
  if (!await p.$('#view .today')) fail('carte remise');
  // Bilan : 0 séance de salle sur 2 → pas de « semaine dans le plan »
  /* 2.145 : les propositions pour la suite n'arrivent qu'une fois la semaine finie : on se place au dimanche soir */
  const la = Date.now(), dim = new Date(la); dim.setUTCDate(dim.getUTCDate() + (7 - (dim.getUTCDay() || 7))); dim.setUTCHours(17, 0, 0, 0);
  await ctx.clock.setSystemTime(dim); await p.evaluate(() => go('jour', 'bilan')); await p.waitForTimeout(200);
  const bt = await p.textContent('#view');
  if (/ta semaine était dans le plan/.test(bt) || !/Même programme, et toutes les séances/.test(bt)) fail('bilan séances manquées');
  if (await p.$(".yg-dec [data-act=\"bil-ok\"][data-v=\"assid\"]")) fail('proposition d\'information avec des boutons Oui/Non');
  await ctx.clock.setSystemTime(new Date(la));
  // carte d'exercice : la saisie avant le dessin de la barre, la note d'exercice gardée
  await p.evaluate(() => openSession('puissance')); await p.waitForTimeout(300); await p.click('#ex0 .exh'); await p.waitForTimeout(150);
  const lay = await p.evaluate(() => { const e = document.getElementById('ex0'), y = s => e.querySelector(s)?.getBoundingClientRect().top ?? -1; return {ed:y('.editor'), bar:y('.load.lite svg, .load.lite .bb, .load.lite'), note:y('.exnote')}; });
  if (!(lay.note < lay.ed && lay.ed < lay.bar)) fail('ordre de la carte d\'exercice ' + JSON.stringify(lay));
  await p.click('#ex0 [data-act="ex-note"]'); await p.fill('#exnote-t', 'Prise : pouces sur les marques'); await p.click('[data-act="ex-note-save"]'); await p.waitForTimeout(200);
  await p.reload(); await p.waitForTimeout(800); await p.evaluate(() => openSession('puissance')); await p.waitForTimeout(300); await p.click('#ex0 .exh'); await p.waitForTimeout(150);
  if (!/pouces sur les marques/.test(await p.textContent('#ex0 .exnote'))) fail('note d\'exercice perdue');
  await shot(p, '2-exercice');
  // fin de séance : records nommés et une phrase
  await p.evaluate(() => { const x = S('puissance'), d = getLog(wday(), 'puissance') || {kind:'puissance', date:wday(), sets:{}}; d.sets ||= {};
    exsToday(x, d).forEach(ex => { d.sets[ex.k] = Array.from({length:exState(ex, d).n}, () => ({kg:ex.k === 'squat-high-bar' ? 120 : 30, r:8, rir:2, done:true, t:Date.now()})); }); putLog(d); render(); });
  await p.waitForTimeout(300);
  const fin = await p.evaluate(() => { const f = document.querySelector('.finish'); return f ? {txt:f.textContent, recs:f.querySelectorAll('.recs div').length} : null; });
  if (!fin || !/Squat high bar/.test(fin.txt) || !fin.recs ) fail('fin de séance ' + JSON.stringify(fin && {r:fin.recs}));
  await p.evaluate(() => document.querySelector('.finish').scrollIntoView({block:'start'})); await shot(p, '3-fin');
  // Profil en trois groupes, aucune entrée perdue
  await p.click('.tabbar [data-tab="jour"]'); await p.waitForTimeout(150); await p.click('[data-act="me"]'); await p.waitForTimeout(200);
  const pg = await p.evaluate(() => ({g:[...document.querySelectorAll('.pgrp')].map(h => h.textContent), n:document.querySelectorAll('#view .li[data-sub]').length, adv:!!document.querySelector('details.pgrp-adv > summary'), claudeInAdv:!!document.querySelector('details.pgrp-adv [data-sub="fiches-claude"]')}));
  if (pg.g.length !== 2 || pg.g[0] !== 'Ton entraînement' || pg.n < 9 || !pg.adv || !pg.claudeInAdv) fail('profil en groupes ' + JSON.stringify(pg));
  // onglets : Séances garde sa séance ouverte ; retoucher l'onglet ramène à l'accueil
  await p.click('.tabbar [data-tab="seances"]'); await p.waitForTimeout(200);
  if (await p.evaluate(() => state.sub) !== 'puissance') fail('Séances n\'a pas gardé la séance ouverte : ' + await p.evaluate(() => state.sub));
  await p.click('.tabbar [data-tab="seances"]'); await p.waitForTimeout(200);
  if (await p.evaluate(() => state.sub) !== null) fail('retoucher l\'onglet ne ramène pas à l\'accueil');
  await p.evaluate(() => { state.kCalc = true; }); await p.click('.tabbar [data-tab="nutrition"]'); await p.evaluate(() => { document.getElementById('scroller').scrollTop = 600; }); await p.waitForTimeout(100);
  await p.click('.tabbar [data-tab="jour"]'); await p.waitForTimeout(150); await p.click('.tabbar [data-tab="nutrition"]'); await p.waitForTimeout(250);
  const ny = await p.evaluate(() => document.getElementById('scroller').scrollTop);
  if (Math.abs(ny - 600) > 30) fail('Nutrition n\'a pas gardé sa position : ' + ny);
  // Récupération (4.9) : deux silhouettes, les dix muscles dessus, et le détail replié
  await p.evaluate(() => go('jour', 'yagura')); await p.waitForTimeout(300);
  const yg = await p.evaluate(() => ({fig:document.querySelectorAll('#view svg.co-g').length === 2, zones:new Set([...document.querySelectorAll('#view .co-g [data-m]')].map(e => e.dataset.m)).size, det:document.querySelectorAll('#view details').length, open:document.querySelectorAll('#view details[open]').length, h:document.getElementById('scroller').scrollHeight}));
  console.log('yagura', JSON.stringify(yg));
  if (!yg.fig || yg.zones !== 10 || yg.det < 2 || yg.open) fail('Récupération ' + JSON.stringify(yg));
  // École : recherche dans les fiches, les notes et les techniques
  const se = await p.evaluate(() => { const z = allFiches()[3]; vkSet(z.k, {note:'mon coach dit : pense au xylophone'}); DB.techs.push({id:'t-x', n:'Kimura depuis la garde', pos:'Garde fermée', note:'', status:'decouverte'});
    SR.ix = null; const R = q => srCherche(q), G = (q, g) => (R(q).R.find(x => x.g === g) || {L:[]}).L; /* 2.143 : chercher.js */
    return {genou:G('genou', 'fiche').length, note:G('xylophone', 'fiche').map(o => o.li), tech:G('kimura', 'jeu').map(o => o.z.tech), none:R('zzzz').n, one:R('g').n}; });
  console.log('recherche', JSON.stringify(se));
  if (se.genou < 3 || se.note.length !== 1 || !/^Ta note/.test(se.note[0]) || se.tech[0] !== 't-x' || se.none || se.one) fail('recherche ' + JSON.stringify(se));
  await p.evaluate(() => go('ecole')); await p.click('.tb-rond'); await p.fill('#ec-q', 'leg drag'); await p.waitForTimeout(200);
  if (!await p.$('#ec-r .sr-b')) fail('résultats de recherche absents'); await shot(p, '4-recherche');
  await ctx.close();
  // ouverture sur la séance du jour (réglage), sauf s'il n'y a rien
  [ctx, p] = await mk(v1);
  await p.evaluate(() => { P().launch = 'seance'; persist(); }); await p.reload(); await p.waitForTimeout(900);
  const st = await p.evaluate(() => ({tab:state.tab, sub:state.sub, today:daySess(new Date().getDay()).map(s => s.id)}));
  console.log('ouverture', JSON.stringify(st));
  if (st.today.length && (st.tab !== 'seances' || !st.today.includes(st.sub))) fail('ouverture sur la séance ' + JSON.stringify(st));
  await ctx.close();
  console.log(errs.length ? errs.join('\n') : 'v2.48 OK'); await b.close(); if (errs.length) process.exit(1);
})();
