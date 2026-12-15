// 2.77 : le plan d'un cours dans Mon jeu — la section « Plans de cours », l'arbre dessiné du cours (fiches dans
// leur ordre, réactions, enchaînements, renvois), toucher une fiche, « + » pour la placer, l'export du plan dans
// le jeu (annulable, sans doublon) et la feuille imprimable (PDF de l'appareil).
const { chromium, devices } = require('playwright');
const CS = process.env.CS || 'light', OUT = __dirname + '/shots/' + CS + '-PL';
const v1 = {v:1, logs:{}, prof:{age:24, height:173, startW:71.4, blockStart:"2026-11-23", weights:{}}, meta:{onboarded:true, hideInstall:true}};
const COURSE = {id:'demi-c', n:'Half guard system', a:'Coach', dur:600, src:'file', lang:'anglais', disc:'no-gi', d:'Un cours.', ch:[
  {t:0, n:'Sous-crochet et retour', chap:'Demi-garde', pos:'Demi-garde dessous', det:[['Premier détail', 2]],
    react:["S'il recule la hanche : passe au renversement old school", "Si l'adversaire écrase ta tête, reprends le cadre", "Il cherche le crossface"], next:['Prendre le dos']},
  {t:60, n:'Renversement old school', chap:'Demi-garde', pos:'Demi-garde dessous', det:[['Second détail', 61]]},
  {t:120, n:'Passage knee cut', chap:'Passage', pos:'Face à la demi-garde', det:[['Troisième', 121]], next:['Finir en montée']}]};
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
  const shot = async n => { try { await p.screenshot({path:OUT + n + '.png', fullPage:true, timeout:15000}); } catch {} };
  await p.evaluate(c => { courseSave(c); vSync(); go('jeu'); }, COURSE); await p.waitForTimeout(300);

  // 1. La section « Plans de cours » (sans reprendre la suggestion retirée en 2.74)
  let t = await txt();
  if (!/Plans de cours/.test(t)) fail('section Plans de cours : ' + t.slice(0, 400));
  if (/Dans tes cours/.test(t)) fail('« Dans tes cours » ne doit pas revenir');
  if (!await p.locator('[data-act="crf-open"][data-k="demi-c"]').count()) fail('le cours dans la liste');
  await shot('1-liste'); await ov('liste');

  // 2. Ouvrir le plan : le cours montre ses situations, la première est le départ ; toucher une situation ouvre ses options parallèles
  await p.click('[data-act="crf-open"][data-k="demi-c"]'); await p.waitForTimeout(500);
  t = await txt();
  if (!/Half guard system/.test(t) || !/Plan du cours · 3 fiches · 3 réactions · 2 enchaînements/.test(t)) fail('en-tête du plan : ' + t.slice(0, 300));
  let C = await p.locator('.jt-c').count();
  if (C !== 3) fail(`plan replié : ${C} cartes au lieu de 3 (cours + 2 situations)`);
  if (await p.locator('.jt-w.at').count() !== 1) fail('le cours est le nœud actif');
  if (!/\+8 ▸/.test(await p.textContent('.jt-f[data-k="cf:sit:demi-garde-dessous"]'))) fail('le départ est replié avec ses 8 cartes');
  if (!/\+2 ▸/.test(await p.textContent('.jt-f[data-k="cf:sit:face-a-la-demi-garde"]'))) fail('la seconde situation est repliée');
  if (await p.locator('.jt-plus[data-act="jx-placef"]').count()) fail('aucune option visible avant d\'ouvrir une situation');
  const GR = await p.evaluate(() => { const g = crfGraph(vidOf('demi-c')); return {E:g.E.map(e => ({a:e.a, b:e.b, opt:!!e.opt, sit:!!e.sit})), home:Object.fromEntries(Object.entries(g.home).map(([k, e]) => [k, e && {a:e.a, b:e.b, opt:!!e.opt}]))}; });
  if (GR.E.some(e => e.a === 'cf:0' && e.b === 'cf:1')) fail('deux fiches du même départ ne doivent pas être enchaînées');
  if (!GR.E.some(e => e.a === 'cf:sit:demi-garde-dessous' && e.b === 'cf:0' && e.opt) || !GR.E.some(e => e.a === 'cf:sit:demi-garde-dessous' && e.b === 'cf:1' && e.opt)) fail('les deux options du départ : ' + JSON.stringify(GR.E));
  if (GR.home['cf:1']?.a !== 'cf:sit:demi-garde-dessous') fail('la deuxième fiche part de la même situation : ' + JSON.stringify(GR.home['cf:1']));
  if (!GR.E.some(e => e.a === 'cf:a0_0' && e.b === 'cf:1')) fail('une réaction qui nomme une fiche y renvoie');
  await p.click('.jt-f[data-k="cf:sit:demi-garde-dessous"]'); await p.waitForTimeout(300);
  if (await p.locator('.jt-c').count() !== 5) fail('ouvrir le départ montre ses 2 options parallèles');
  if (!/▾/.test(await p.textContent('.jt-f[data-k="cf:sit:demi-garde-dessous"]'))) fail('le départ est ouvert');
  if (await p.locator('.jt-plus[data-act="jx-placef"]').count() !== 2) fail('une option visible par fiche du départ');
  if (!/\+6 ▸/.test(await p.textContent('.jt-f[data-k="cf:0"]'))) fail('le nombre de branches de la première fiche');
  if (await p.locator('.jt-plus[data-act="jx-react"]').count()) fail('les réactions restent repliées');
  await p.click('.jt-f[data-k="cf:sit:demi-garde-dessous"]'); await p.waitForTimeout(250);
  if (await p.locator('.jt-c').count() !== 3 || !/\+8 ▸/.test(await p.textContent('.jt-f[data-k="cf:sit:demi-garde-dessous"]'))) fail('le départ replié cache ses 8 cartes');
  await p.click('.jt-f[data-k="cf:sit:demi-garde-dessous"]'); await p.waitForTimeout(250);
  await shot('2-plan'); await ov('plan');

  // 2 bis. Ouvrir les branches d'une fiche : ses réactions et son enchaînement apparaissent
  await p.click('.jt-f[data-k="cf:0"]'); await p.waitForTimeout(350);
  C = await p.locator('.jt-c').count();
  if (C !== 11) fail(`arbre ouvert : ${C} cartes au lieu de 11`);
  t = await txt();
  if (!/recule la hanche/.test(t) || !/ta réponse/.test(t) || !/Prendre le dos/.test(t)) fail('réactions et enchaînements : ' + t.slice(0, 500));
  if (await p.locator('.jt-plus[data-act="jx-react"]').count() !== 3) fail('un + par réaction');
  await shot('2-branches'); await ov('branches');
  await p.click('.jt-f[data-k="cf:0"]'); await p.waitForTimeout(300);
  if (await p.locator('.jt-c').count() !== 5) fail('refermer les branches');
  // ouvrir la seconde situation : son option apparaît, puis se replie
  await p.click('.jt-f[data-k="cf:sit:face-a-la-demi-garde"]'); await p.waitForTimeout(300);
  if (await p.locator('.jt-c').count() !== 6 || await p.locator('.jt-plus[data-act="jx-placef"]').count() !== 3) fail('options de la seconde situation');
  await p.click('.jt-f[data-k="cf:sit:face-a-la-demi-garde"]'); await p.waitForTimeout(250);

  // 3. Plein écran puis Fermer (le plan reste compact et se recentre)
  await p.click('[data-act="jx-full"]'); await p.waitForTimeout(400);
  if (!await p.locator('.jt.full').count() || !await p.evaluate(() => document.body.classList.contains('jt-full'))) fail('plein écran du plan');
  const SC = await p.evaluate(() => { const j = document.getElementById('jt'), a = j.querySelector('.jt-w.at')?.getBoundingClientRect(); return a && a.top >= 0 && a.bottom <= innerHeight; });
  if (!SC) fail('le départ est visible en plein écran');
  await shot('3-plein'); await ov('plein');
  await p.click('[data-act="jx-full"]'); await p.waitForTimeout(300);
  if (await p.locator('.jt.full').count()) fail('fermer le plein écran');


  // 4. Toucher une fiche : elle s'ouvre ; revenir au plan
  await p.click('.jt-c[data-act="crf-go"][data-v="0"]'); await p.waitForTimeout(400);
  if (await p.evaluate(() => state.sub) !== 'fiche:demi-c:0') fail('ouvrir la fiche depuis le plan');
  await p.evaluate(() => go('jeu')); await p.waitForTimeout(400);
  if (!await p.locator('#jt').count()) fail('le plan est toujours ouvert au retour');

  // 5. « + » sur une fiche : la feuille de placement, depuis le check
  await p.click('.jt-plus[data-act="jx-placef"][data-v="0"]'); await p.waitForTimeout(300);
  await p.click('[data-act="jx-placeat"][data-k="start"]'); await p.waitForTimeout(300);
  await p.fill('#jq-b', ''); await p.click('[data-act="jx-save"]:not([data-v])'); await p.waitForTimeout(350);
  const placed = await p.evaluate(() => { const t = DB.techs.find(t => t.src && t.src.c === 0); return !!(t && jPlaced(t.id)); });
  if (!placed) fail('la fiche est placée dans le jeu');
  if (!await p.locator('#jt').count()) fail('on reste dans le plan');

  // 6. « + » sur une réaction : « s'il… » puis la réponse, depuis le check
  await p.click('.jt-f[data-k="cf:0"]'); await p.waitForTimeout(350);
  await p.click('.jt-plus[data-act="jx-react"][data-v="0:0"]'); await p.waitForTimeout(300);
  await p.click('[data-act="jx-reactat"][data-k="start"]'); await p.waitForTimeout(400);
  const rl = await p.evaluate(() => { const e = jeu().e.find(e => e.w === 'lui'); return e && [e.n, jOut(e.b)[0]?.n]; });
  if (JSON.stringify(rl) !== JSON.stringify(['recule la hanche', 'passe au renversement old school'])) fail('réaction ajoutée : ' + JSON.stringify(rl));
  if (!await p.locator('#jt').count()) fail('on reste dans le plan après la réaction');

  // 7. Tout exporter dans le jeu : positions en situations, fiches en options, réactions en « s'il → je »
  const e0 = await p.evaluate(() => jeu().e.length);
  await p.click('[data-act="crf-jeu"]'); await p.waitForTimeout(300);
  const SH = await p.evaluate(() => ({chaps:[...document.querySelectorAll('#crf-chap option')].map(o => o.textContent), sel:document.getElementById('crf-chap')?.value, rx:!!document.getElementById('crf-rx')}));
  if (SH.chaps.length !== 3 || !/Demi-garde \(2 fiches\)/.test(SH.chaps[0]) || !/Tout le cours \(3 fiches\)/.test(SH.chaps[2]) || SH.sel !== 'Demi-garde') fail('choix des fiches : ' + JSON.stringify(SH));
  if (!SH.rx) fail('case des réactions');
  await p.selectOption('#crf-chap', ''); await p.click('[data-act="crf-jeu-go"]'); await p.waitForTimeout(500);
  const R = await p.evaluate(e0 => ({d:jeu().e.length - e0, sit:!!jFind('Demi-garde dessous'), toast:document.querySelector('#toast')?.innerText || ''}), e0);
  if (R.d !== 10) fail('export : ' + R.d + ' branches au lieu de 10');
  if (!R.sit) fail('export : la situation de départ devient une situation');
  if (!/10 branches ajoutées/.test(R.toast)) fail('export : ' + R.toast);
  await shot('4-export'); await ov('export');
  // un second export n'ajoute rien en double
  await p.click('[data-act="crf-jeu"]'); await p.waitForTimeout(300);
  await p.selectOption('#crf-chap', ''); await p.click('[data-act="crf-jeu-go"]'); await p.waitForTimeout(500);
  const R2 = await p.evaluate(() => ({d:jeu().e.length, face:!!jFind('Face à la demi-garde'), toast:document.querySelector('#toast')?.innerText || ''}));
  if (R2.d !== e0 + 10) fail('tout le cours : ' + R2.d + ' branches au lieu de 10');
  if (!R2.face) fail('tout le cours : la seconde situation existe');
  if (!/déjà dans ton jeu/.test(R2.toast)) fail('deuxième export : ' + JSON.stringify(R2));

  // 8. La feuille imprimable : le plan en plan de révision (le PDF de l'appareil)
  await p.evaluate(() => { window.print = () => { window.__pr = (window.__pr || 0) + 1; }; });
  await p.click('[data-act="crf-print"]'); await p.waitForTimeout(300);
  const PR = await p.evaluate(() => ({n:window.__pr || 0, t:document.getElementById('crprint')?.textContent || '', title:document.title}));
  if (PR.n !== 1) fail('impression lancée');
  if (!/Half guard system/.test(PR.t) || !/Prendre le dos/.test(PR.t) || !/S'il recule la hanche → Je passe au renversement old school/.test(PR.t) || !/→ fiche « Renversement old school »/.test(PR.t)) fail('feuille : ' + PR.t.slice(0, 400));
  if (PR.title !== 'Tako') fail('le titre de la page revient : ' + PR.title);
  await p.emulateMedia({media:'print'}); await p.waitForTimeout(200);
  const PM = await p.evaluate(() => [getComputedStyle(document.getElementById('crprint')).display, getComputedStyle(document.getElementById('scroller')).display]);
  if (PM[0] !== 'block' || PM[1] !== 'none') fail('impression : le plan s\'affiche, l\'app se cache : ' + JSON.stringify(PM));
  await shot('5-papier');
  await p.emulateMedia({media:'screen'}); await p.waitForTimeout(200);

  // 9. Retour : le plan se referme sur la liste
  await p.click('.back[data-act="crf-close"]'); await p.waitForTimeout(400);
  if (await p.locator('#jt').count() || !/Plans de cours/.test(await txt())) fail('refermer le plan');

  // 10. Un ancien cours aux positions descriptives : les situations viennent des « pos », pas des chapitres, et aucune suite chronologique n'est inventée
  const DOR = require('./fixtures/dorian-course.json');
  await p.evaluate(c => { courseSave(c); vSync(); go('jeu'); }, DOR); await p.waitForTimeout(300);
  const DG = await p.evaluate(() => {
    const v = vidOf('olivarez-outside'), g = crfGraph(v), names = crSitNames(v);
    const sits = new Set(g.E.filter(e => e.sit).map(e => e.b));
    const direct = g.E.filter(e => /^cf:\d+$/.test(e.a) && /^cf:\d+$/.test(e.b));
    const allowed = new Set();
    v.ch.forEach((c, i) => [...(c.next || []), ...(c.react || [])].forEach(tx => { const r = crRef(v, i, tx); if (r >= 0 && r !== i) allowed.add('cf:' + i + '>cf:' + r); }));
    return {S:sits.size, first:names[0], same:names[0] === names[1], cross:names[13] === names[18], split:new Set([names[8], names[9], names[11]]).size,
      chain:g.E.some(e => e.a === 'cf:0' && e.b === 'cf:1'), spine:g.E.some(e => e.sp), bad:direct.filter(e => !allowed.has(e.a + '>' + e.b)).map(e => e.a + '>' + e.b),
      opts:v.ch.every((c, i) => g.E.some(e => e.a === e.b || (e.opt && e.b === 'cf:' + i && g.home['cf:' + i] === e)))};
  });
  if (DG.S <= 7 || DG.first !== 'Garde assise adverse' || !DG.same || !DG.cross || DG.split < 2 || DG.chain || DG.spine || DG.bad.length)
    fail('ancien cours : situations par pos sans chaîne ' + JSON.stringify(DG));
  if (!DG.opts) fail('ancien cours : chaque fiche doit être une option depuis sa situation');
  await p.click('[data-act="crf-open"][data-k="olivarez-outside"]'); await p.waitForTimeout(500);
  const DT = await txt();
  if (!/Garde assise adverse/.test(DT) || !/Garde assise adverse, la tête en avant/.test(DT) || /Garde assise : la mettre sur le dos/.test(DT) || /Posture face à la garde assise/.test(DT)) fail('ancien cours : situations fines repliées ' + DT.slice(0, 500));
  await p.click('.jt-c.sitn.first'); await p.waitForTimeout(350);
  const DT2 = await txt();
  if (!/Posture face à la garde assise/.test(DT2) || !/Gérer la distance/.test(DT2) || !/Une cheville et l'épaule/.test(DT2) || /Menace de guillotine/.test(DT2)) fail('ancien cours : options parallèles du départ ' + DT2.slice(0, 500));
  await ov('ancien-plan');

  console.log(errs.length ? errs.join('\n') : 'plancours OK');
  process.exitCode = errs.length ? 1 : 0; await b.close();
})();
