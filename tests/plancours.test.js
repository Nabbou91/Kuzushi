// 2.77 : le plan d'un cours dans Mon jeu — la section « Plans de cours », le flowchart dessiné du cours (boîtes,
// flèches, embranchements), toucher une boîte, « + » pour placer une fiche, l'export du plan dans le jeu
// (annulable, sans doublon) et le PDF flowchart créé sur l'appareil.
const { chromium, devices } = require('playwright');
const fs = require('fs');
const CS = process.env.CS || 'light', OUT = __dirname + '/shots/' + CS + '-PL';
const v1 = {v:1, logs:{}, prof:{age:24, height:173, startW:71.4, blockStart:"2026-11-23", weights:{}}, meta:{onboarded:true, hideInstall:true}};
const COURSE = {id:'demi-c', n:'Half guard system', a:'Coach', dur:600, src:'file', lang:'anglais', disc:'no-gi', d:'Un cours.', ch:[
  {t:0, n:'Sous-crochet et retour', chap:'Demi-garde', pos:'Demi-garde dessous', det:[['Premier détail', 2]],
    react:["S'il recule la hanche : passe au renversement old school", "Si l'adversaire écrase ta tête, reprends le cadre", "Il cherche le crossface"], next:['Prendre le dos']},
  {t:60, n:'Renversement old school', chap:'Demi-garde', pos:'Demi-garde dessous', det:[['Second détail', 61]]},
  {t:120, n:'Passage knee cut', chap:'Passage', pos:'Face à la demi-garde', det:[['Troisième', 121]], next:['Finir en montée']}]};
(async () => {
  const b = await chromium.launch(), errs = [], fail = m => errs.push('FAIL ' + m);
  const ctx = await b.newContext({ ...devices['iPhone 13'], viewport:{width:390,height:844}, deviceScaleFactor:1, colorScheme:CS, serviceWorkers:'block', timezoneId:'Europe/Paris', acceptDownloads:true });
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

  // 2. Ouvrir le plan : un vrai flowchart, avec le départ choisi et ses options sous le plan
  await p.click('[data-act="crf-open"][data-k="demi-c"]'); await p.waitForTimeout(500);
  t = await txt();
  if (!/Half guard system/.test(t) || !/Plan du cours · 3 fiches · 3 réactions · 2 enchaînements/.test(t)) fail('en-tête du plan : ' + t.slice(0, 300));
  if (await p.locator('.cf-box').count() !== 2) fail('deux boîtes attendues dans le flowchart');
  if (await p.locator('.cf-box.root').count() !== 1) fail('le départ est la boîte racine');
  if (await p.locator('.cf-box.sel').count() !== 1) fail('le départ est choisi par défaut');
  if (await p.locator('.cf-edge').count() !== 1) fail('une flèche relie le départ à la suite');
  if (await p.locator('.cf-f').count() !== 2) fail('le départ choisi montre ses 2 options parallèles');
  if (!/Départ/.test(await p.textContent('.cf-box.root .cf-badge')) || !/1 option/.test(await p.textContent('.cf-box[data-k="Face à la demi-garde"] .cf-count'))) fail('en-têtes des boîtes');
  if (!/Sous-crochet et retour/.test(t) || !/Renversement old school/.test(t) || /Passage knee cut/.test(t)) fail('options parallèles du départ : ' + t.slice(0, 400));
  if (await p.locator('.cf-plus[data-act="jx-placef"]').count() !== 2) fail('une option visible par fiche du départ');
  if (await p.locator('.cf-add[data-act="jx-react"]').count()) fail('les réactions restent repliées');
  const MAP = await p.evaluate(() => {
    const root = document.querySelector('.cf-box.root').getBoundingClientRect(), next = document.querySelector('.cf-box[data-k="Face à la demi-garde"]').getBoundingClientRect();
    return {rootTop:Math.round(root.top), nextTop:Math.round(next.top), edge:document.querySelector('.cf-edge')?.getAttribute('d') || '', sw:document.documentElement.scrollWidth};
  });
  if (!(MAP.nextTop > MAP.rootTop) || !/V/.test(MAP.edge) || MAP.sw > 390) fail('flowchart : la suite descend sous le départ ' + JSON.stringify(MAP));
  const GR = await p.evaluate(() => { const g = crfGraph(vidOf('demi-c')); return {E:g.E.map(e => ({a:e.a, b:e.b, opt:!!e.opt, sit:!!e.sit})), home:Object.fromEntries(Object.entries(g.home).map(([k, e]) => [k, e && {a:e.a, b:e.b, opt:!!e.opt}]))}; });
  if (GR.E.some(e => e.a === 'cf:0' && e.b === 'cf:1')) fail('deux fiches du même départ ne doivent pas être enchaînées');
  if (!GR.E.some(e => e.a === 'cf:sit:demi-garde-dessous' && e.b === 'cf:0' && e.opt) || !GR.E.some(e => e.a === 'cf:sit:demi-garde-dessous' && e.b === 'cf:1' && e.opt)) fail('les deux options du départ : ' + JSON.stringify(GR.E));
  if (GR.home['cf:1']?.a !== 'cf:sit:demi-garde-dessous') fail('la deuxième fiche part de la même situation : ' + JSON.stringify(GR.home['cf:1']));
  if (!GR.E.some(e => e.a === 'cf:a0_0' && e.b === 'cf:1')) fail('une réaction qui nomme une fiche y renvoie');
  if (!/Voir les réactions et la suite \(4\)/.test(await p.textContent('.cf-more[data-k="cf:0"]'))) fail('le nombre de branches de la première fiche');
  await p.click('.cf-box[data-k="Face à la demi-garde"]'); await p.waitForTimeout(350);
  if (await p.locator('.cf-f').count() !== 1 || !/Passage knee cut/.test(await txt())) fail('choisir une boîte montre ses options');
  if (!await p.locator('.cf-box.sel[data-k="Face à la demi-garde"]').count()) fail('la boîte choisie est marquée');
  await p.click('.cf-box.root'); await p.waitForTimeout(350);
  if (await p.locator('.cf-f').count() !== 2) fail('revenir au départ montre ses options');
  await shot('2-plan'); await ov('plan');

  // 2 bis. Ouvrir les branches d'une fiche : ses réactions et son enchaînement apparaissent
  await p.click('.cf-more[data-k="cf:0"]'); await p.waitForTimeout(350);
  if (await p.locator('.cf-b').count() !== 4) fail('4 blocs de branches attendus');
  t = await txt();
  if (!/recule la hanche/.test(t) || !/Ta réponse n'est pas dite/.test(t) || !/Prendre le dos/.test(t)) fail('réactions et enchaînements : ' + t.slice(0, 600));
  if (await p.locator('.cf-add[data-act="jx-react"]').count() !== 3) fail('un ajout par réaction');
  await shot('2-branches'); await ov('branches');
  await p.click('.cf-more[data-k="cf:0"]'); await p.waitForTimeout(300);
  if (await p.locator('.cf-b').count() !== 0) fail('refermer les branches');
  // choisir la seconde boîte : son option apparaît
  await p.click('.cf-box[data-k="Face à la demi-garde"]'); await p.waitForTimeout(350);
  if (await p.locator('.cf-f').count() !== 1 || await p.locator('.cf-plus[data-act="jx-placef"]').count() !== 1) fail('options de la seconde étape');
  await p.click('.cf-box.root'); await p.waitForTimeout(300);

  // 3. Lisible sur téléphone : pas de débordement horizontal, titres assez grands
  const LAY = await p.evaluate(() => { const cards = [...document.querySelectorAll('.cf-box, .cf-f')]; return {sw:document.documentElement.scrollWidth, maxRight:Math.max(...cards.map(c => c.getBoundingClientRect().right)), fs:parseFloat(getComputedStyle(document.querySelector('.cf-go b')).fontSize)}; });
  if (LAY.sw > 390 || LAY.maxRight > 391 || !(LAY.fs >= 15)) fail('plan lisible : ' + JSON.stringify(LAY));
  await shot('3-lisible'); await ov('lisible');

  // 4. Toucher une fiche : elle s'ouvre ; revenir au plan
  await p.click('.cf-go[data-v="0"]'); await p.waitForTimeout(400);
  if (await p.evaluate(() => state.sub) !== 'fiche:demi-c:0') fail('ouvrir la fiche depuis le plan');
  await p.evaluate(() => go('jeu')); await p.waitForTimeout(400);
  if (!await p.locator('#jt').count()) fail('le plan est toujours ouvert au retour');

  // 5. « + » sur une fiche : la feuille de placement, depuis le check
  await p.click('.cf-plus[data-act="jx-placef"][data-v="0"]'); await p.waitForTimeout(300);
  await p.click('[data-act="jx-placeat"][data-k="start"]'); await p.waitForTimeout(300);
  await p.fill('#jq-b', ''); await p.click('[data-act="jx-save"]:not([data-v])'); await p.waitForTimeout(350);
  const placed = await p.evaluate(() => { const t = DB.techs.find(t => t.src && t.src.c === 0); return !!(t && jPlaced(t.id)); });
  if (!placed) fail('la fiche est placée dans le jeu');
  if (!await p.locator('#jt').count()) fail('on reste dans le plan');

  // 6. « + » sur une réaction : « s'il… » puis la réponse, depuis le check
  await p.click('.cf-more[data-k="cf:0"]'); await p.waitForTimeout(350);
  await p.click('.cf-add[data-act="jx-react"][data-v="0:0"]'); await p.waitForTimeout(300);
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

  // 8. Le vrai PDF : un fichier .pdf valide est créé et téléchargé, avec les situations, les fiches et les réactions
  const [dl] = await Promise.all([p.waitForEvent('download', {timeout: 15000}).catch(() => null), p.click('[data-act="crf-print"]')]);
  if (!dl) fail('PDF : aucun fichier téléchargé');
  else {
    const buf = fs.readFileSync(await dl.path()), s = buf.toString('latin1');
    if (!s.startsWith('%PDF-1.4') || !s.trimEnd().endsWith('%%EOF') || !/\/Type \/Page\b/.test(s)) fail('PDF invalide : ' + s.slice(0, 120));
    if (!/Half guard system/.test(s) || !/Plan du cours/.test(s) || !/Sous-crochet et retour/.test(s) || !/Renversement old school/.test(s)) fail('contenu du PDF absent : ' + s.slice(0, 500));
    const tj = (s.match(/\) Tj ET/g) || []).length, curves = (s.match(/ c /g) || []).length;
    if (!/\bB\b/.test(s) || tj < 6 || curves < 8) fail('PDF : le flowchart dessiné est absent');
    if (!/\.pdf$/i.test(dl.suggestedFilename())) fail('nom du PDF : ' + dl.suggestedFilename());
    console.log('pdf', buf.length, 'octets', dl.suggestedFilename());
  }
  await ov('pdf');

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
  const FL = await p.evaluate(() => {
    const v = vidOf('olivarez-outside'), f = crfFlow(v);
    return {root:f.root, n:f.stages.length, kids:f.children, steps:crfFlowList(f).map(x => [x.g.base, x.parent]),
      edgeCount:[...f.edges.values()].reduce((a, m) => a + m.size, 0),
      extra:(() => { let n = 0; f.edges.forEach((m, a) => m.forEach((_, b) => { if (!(f.children[a] || []).includes(b)) n++; })); return n; })(),
      rootOpts:(f.stageMap.get(f.root)?.items || []).length,
      back:f.children['Adversaire sur le dos'] || [],
      rootDests:Object.keys(f.dests).filter(i => f.B[i] === f.root).map(i => f.dests[i])};
  });
  if (FL.root !== 'Garde assise adverse') fail('parcours : le départ est la garde assise ' + JSON.stringify(FL));
  if (JSON.stringify(FL.kids[FL.root]) !== JSON.stringify(['Adversaire sur le dos'])) fail('parcours : la garde assise mène seulement à l\'étape « sur le dos » ' + JSON.stringify(FL.kids[FL.root]));
  if (!FL.back.includes('Toreando') || !FL.back.includes('Nord-sud') || !FL.back.includes("Jambes en l'air")) fail('parcours : les passages partent de « sur le dos » ' + JSON.stringify(FL.back));
  if (!FL.steps.some(([b, p]) => b === 'Toreando' && p === 'Adversaire sur le dos') || !FL.steps.some(([b, p]) => b === 'Adversaire inversé' && p === 'Toreando')) fail('parcours : étapes reliées ' + JSON.stringify(FL.steps));
  if (FL.n < 8 || FL.n >= 28) fail('parcours : étapes regroupées au lieu de 28 départs séparés : ' + FL.n);
  if (FL.rootOpts !== 7) fail('parcours : 7 actions depuis la garde assise (la fiche « Pourquoi… » n\'est pas une option) : ' + FL.rootOpts);
  await p.click('[data-act="crf-open"][data-k="olivarez-outside"]'); await p.waitForTimeout(500);
  await p.evaluate(() => { document.getElementById('jt').scrollLeft = 120; }); await p.waitForTimeout(80);
  await p.evaluate(() => document.querySelector('.cf-box.root').click()); await p.waitForTimeout(320);
  if (await p.evaluate(() => Math.round(document.getElementById('jt').scrollLeft)) < 100) fail('le plan garde sa position horizontale quand on touche une boîte');
  if (await p.locator('.cf-box').count() !== FL.n) fail('ancien cours : une boîte par étape');
  if (await p.locator('.cf-box.root').count() !== 1) fail('ancien cours : une seule boîte de départ');
  if (await p.locator('.cf-edge').count() !== FL.edgeCount) fail('ancien cours : une flèche par lien');
  if (await p.locator('.cf-edge.extra').count() !== FL.extra) fail('ancien cours : liens hors arbre dessinés');
  if (!FL.extra) fail('ancien cours : le cours de Dorian doit avoir des liens hors arbre à dessiner');
  if (await p.locator('.cf-f').count() !== 7) fail('ancien cours : les 7 actions de la garde assise, sans la fiche « Pourquoi… »');
  const DT = await txt();
  if (/Pourquoi le mettre sur le dos/.test(DT)) fail('ancien cours : la fiche d\'explication ne doit pas être une case');
  if (!/Garde assise adverse, la tête en avant/.test(DT) || /Garde assise : la mettre sur le dos/.test(DT) || !/Posture face à la garde assise/.test(DT) || !/Gérer la distance/.test(DT) || !/Une cheville et l'épaule/.test(DT) || !/Menace de guillotine/.test(DT)) fail('ancien cours : situations fines dans l\'étape de départ ' + DT.slice(0, 500));
  if (/Régler ses prises sur tes jambes/.test(DT)) fail('les passages « sur le dos » restent hors du départ');
  if (!await p.locator('.cf-box[data-k="Adversaire sur le dos"]').count()) fail('la boîte « sur le dos » est visible');
  if (!await p.locator('.cf-out').count()) fail('les fiches qui changent de position annoncent leur suite');
  const FC = await p.evaluate(() => {
    const root = document.querySelector('.cf-box.root').getBoundingClientRect();
    const boxes = [...document.querySelectorAll('.cf-box')].map(x => ({k:x.dataset.k, r:x.getBoundingClientRect()}));
    const kids = ['Contrôle des tibias', "Jambes en l'air", 'Toreando', 'Nord-sud'].map(k => boxes.find(b => b.k === k)?.r).filter(Boolean);
    const map = document.getElementById('jt');
    return {n:boxes.length, rootTop:Math.round(root.top), kidsTop:[...new Set(kids.map(r => Math.round(r.top)))], kidsLeft:[...new Set(kids.map(r => Math.round(r.left)))], edges:document.querySelectorAll('.cf-edge').length, extra:document.querySelectorAll('.cf-edge.extra').length, mapW:map.scrollWidth, clientW:map.clientWidth, sw:document.documentElement.scrollWidth};
  });
  if (FC.n !== FL.n || FC.edges !== FL.edgeCount || FC.extra !== FL.extra || FC.kidsTop.length !== 1 || FC.kidsLeft.length !== 4 || FC.kidsTop[0] <= FC.rootTop || FC.mapW <= FC.clientW || FC.sw > 390) fail('flowchart : les 4 passages sont côte à côte sous « sur le dos » ' + JSON.stringify(FC));
  // 2.86 : les pointillés contournent les boîtes, une légende les explique, et toucher un pointillé montre départ et arrivée
  const LK = await p.evaluate(() => {
    const v = vidOf('olivarez-outside'), fl = crfFlow(v), lay = crfLayout(fl);
    let bad = 0, n = 0;
    lay.extraEdges.forEach((e, xi) => {
      const g = crfLinkGeom(e.from, e.to, lay, xi); if (!g) { bad++; return; }
      if (g.pts.length < 3 || g.pts.some(q => !isFinite(q[0]) || !isFinite(q[1]))) bad++;
      for (let k = 1; k < g.pts.length; k++) {
        const [x1, y1] = g.pts[k - 1], [x2, y2] = g.pts[k], m = Math.max(1, Math.ceil(Math.hypot(x2 - x1, y2 - y1) / 2));
        for (let t = 0; t <= m; t++) {
          const x = x1 + (x2 - x1) * t / m, y = y1 + (y2 - y1) * t / m;
          if (lay.nodes.some(o => (o.base === e.from || o.base === e.to) ? (x > o.x + .5 && x < o.x + lay.W - .5 && y > o.y + .5 && y < o.y + lay.H - .5) : (x >= o.x - 1 && x <= o.x + lay.W + 1 && y >= o.y - 1 && y <= o.y + lay.H + 1))) bad++;
        }
      }
      n++;
    });
    return {bad, n, hits:document.querySelectorAll('.cf-hit').length, leg:document.querySelector('.cf-legend')?.innerText || ''};
  });
  if (LK.bad || LK.n !== FL.extra) fail('liens hors arbre : contournent les boîtes sans les traverser ' + JSON.stringify(LK));
  if (LK.hits !== FL.extra) fail('un lien à toucher par pointillé : ' + JSON.stringify(LK));
  if (!/Suite/.test(LK.leg) || !/Lien vers une étape déjà placée/.test(LK.leg)) fail('légende du plan : ' + LK.leg);
  await p.evaluate(() => document.querySelector('.cf-hit').dispatchEvent(new MouseEvent('click', {bubbles:true}))); await p.waitForTimeout(350);
  const TL = await p.evaluate(() => ({src:document.querySelectorAll('.cf-box.lnk-src').length, dst:document.querySelectorAll('.cf-box.lnk-dst').length, on:document.querySelectorAll('.cf-edge.extra.on').length, hint:document.querySelector('.cf-hint')?.innerText || ''}));
  if (TL.src !== 1 || TL.dst !== 1 || TL.on !== 1 || !/Pointillés : de « .+ » vers « .+ »/.test(TL.hint)) fail('toucher un pointillé montre départ et arrivée : ' + JSON.stringify(TL));
  await p.evaluate(() => document.querySelector('.cf-hit').dispatchEvent(new MouseEvent('click', {bubbles:true}))); await p.waitForTimeout(300);
  if (await p.locator('.cf-box.lnk-src').count()) fail('toucher le même pointillé enlève la mise en évidence');
  await p.click('.cf-box[data-k="Adversaire sur le dos"]'); await p.waitForTimeout(350);
  if (await p.locator('.cf-f').count() !== 6) fail('choisir « sur le dos » montre ses 6 options');
  if (await p.locator('.cf-box.lnk-src, .cf-box.lnk-dst').count()) fail('choisir une boîte enlève la mise en évidence du lien');
  const DT2 = await txt();
  if (!/Régler ses prises sur tes jambes/.test(DT2) || !/Pas croisé sur la jambe du dessous/.test(DT2) || !/Knee cut sur la jambe du dessous/.test(DT2) || !/Adversaire sur le dos, la jambe tendue/.test(DT2)) fail('options de l\'étape « sur le dos » : ' + DT2.slice(0, 700));
  const DP = await p.evaluate(() => { const b = crfPdf(vidOf('olivarez-outside')); let s = ''; for (let i = 0; i < b.length; i++) s += String.fromCharCode(b[i]); return {bytes:b.length, pages:(s.match(/\/Type \/Page\b/g) || []).length, note:/Pourquoi le mettre sur le dos/.test(s), tj:(s.match(/\) Tj ET/g) || []).length, curves:(s.match(/ c /g) || []).length, box:/MediaBox \[0 0 595\.28 841\.89\]/.test(s), title:/Garde assise adverse/.test(s), dos:/Adversaire sur le dos/.test(s), option:/Régler ses prises sur tes jambes/.test(s), leg:/Lien vers une étape déjà placée/.test(s), appx:/Annexe/.test(s), sil:/S'il : /.test(s), ens:/Ensuite : /.test(s), fin:/Aucune réaction ni suite\./.test(s), som:/Sommaire/.test(s), liens:/Liens entre étapes/.test(s), link:(s.match(/\/Subtype \/Link/g) || []).length, dest:(s.match(/\/Dest \[/g) || []).length, badArrow:/p\. \d+ \? p\./.test(s), arrow:/p\. \d+ -> p\./.test(s), num:/1\. Garde assise adverse/.test(s)}; });
  // 2.87 : sommaire + annexe sur deux colonnes + liste des liens = moins de pages qu'une page par étape
  if (DP.bytes < 10000 || DP.pages < 4 || DP.pages > FL.n || DP.tj < FL.n * 2 || DP.curves < FL.n * 4 || !DP.box || !DP.title || !DP.dos || !DP.option) fail('PDF du cours de Dorian : flowchart dessiné + annexe compacte sur deux colonnes ' + JSON.stringify(DP));
  if (!DP.leg || !DP.appx || !DP.sil || !DP.ens) fail('PDF du cours de Dorian : légende et annexe (options, réactions, suites) ' + JSON.stringify(DP));
  if (!DP.som || !DP.liens || !DP.num || !DP.arrow || DP.badArrow) fail('PDF du cours de Dorian : sommaire, liste des liens et flèches lisibles ' + JSON.stringify(DP));
  if (DP.link < FL.n * 3 || DP.dest < FL.n || DP.link !== DP.dest) fail('PDF : liens cliquables (boîtes, pointillés, sommaire, annexe) ' + JSON.stringify(DP));
  if (DP.note) fail('PDF du cours de Dorian : la fiche « Pourquoi… » ne doit pas être une case ' + JSON.stringify(DP));
  // 2.87 : numéros et couleurs par étape sur les boîtes, pas à pas, partage, position retenue
  const NU = await p.evaluate(() => ({nums:[...document.querySelectorAll('.cf-box .cf-num')].map(x => +x.textContent).sort((a, b) => a - b), rootNum:document.querySelector('.cf-box.root .cf-num')?.textContent, cls:document.querySelector('.cf-box.root')?.className || '', share:crfShareUrl(vidOf('olivarez-outside'), 4), hash:crfHash()}));
  if (NU.nums.length !== FL.n || NU.nums.some((n, i) => n !== i + 1) || NU.rootNum !== '1') fail('numéros des boîtes : ' + JSON.stringify(NU));
  if (!/cf-c0/.test(NU.cls) || !/#plan=olivarez-outside:4$/.test(NU.share)) fail('couleur/partage : ' + JSON.stringify(NU));
  await p.click('[data-act="crf-stepmode"]'); await p.waitForTimeout(350);
  let SM = await p.evaluate(() => ({map:!!document.getElementById('jt'), k:document.querySelector('.cf-step .cf-detail-k')?.textContent || '', n:document.querySelectorAll('.cf-f').length, sw:document.documentElement.scrollWidth}));
  if (SM.map || !/Étape 2 sur 12/.test(SM.k) || SM.n !== 6 || SM.sw > 390) fail('pas à pas : ' + JSON.stringify(SM));
  await shot('2-pasapas');
  await p.locator('.cf-stepnav [data-act="crf-step"]').last().click(); await p.waitForTimeout(350);
  SM = await p.evaluate(() => ({k:document.querySelector('.cf-step .cf-detail-k')?.textContent || '', n:document.querySelectorAll('.cf-f').length, sw:document.documentElement.scrollWidth}));
  if (!/Étape 3 sur 12/.test(SM.k) || SM.n !== 2 || SM.sw > 390) fail('pas à pas suivant : ' + JSON.stringify(SM));
  await ov('pasapas');
  await p.click('[data-act="crf-stepmode"]'); await p.waitForTimeout(350);
  if (!await p.locator('#jt').count() || !await p.locator('.cf-box.sel[data-k="Contrôle des tibias"]').count()) fail('retour au plan sur l\'étape choisie');
  await p.click('.cf-box[data-k="Adversaire sur le dos"]'); await p.waitForTimeout(300);
  const NF = await p.evaluate(() => crfFlow({n:'Test note', ch:[{n:'Pourquoi ceci', pos:'Position note'}, {n:'Action A', pos:'Position action', next:[]}]}).stages.map(g => g.base));
  if (NF.includes('Position note')) fail('une note seule ne doit pas devenir une boîte : ' + JSON.stringify(NF));
  const MP = await p.evaluate(() => {
    const ch = Array.from({length:18}, (_, i) => ({n:'Étape ' + (i + 1), pos:'Étape ' + (i + 1), next:i < 17 ? ['Suite : Étape ' + (i + 2)] : []}));
    const b = crfPdf({n:('Plan de cours très long '.repeat(8)).trim(), ch});
    let s = ''; for (let i = 0; i < b.length; i++) s += String.fromCharCode(b[i]);
    return {pages:(s.match(/\/Type \/Page\b/g) || []).length, ellipsis:/\.\.\./.test(s), cut:/Suite du plan/.test(s), som:/Sommaire/.test(s), links:(s.match(/\/Subtype \/Link/g) || []).length};
  });
  if (MP.pages < 4 || !MP.ellipsis || !MP.cut || !MP.som || MP.links < 18) fail('PDF grand plan : plusieurs pages, titre coupé, repères de coupe, sommaire et liens ' + JSON.stringify(MP));
  // 2.88 : « Tout déplier » ouvre toutes les étapes et toutes leurs branches ; « Plein écran » remplit l'écran
  const NBR = await p.evaluate(() => vidOf('olivarez-outside').ch.reduce((a, c) => a + (c.next || []).map(crTx).filter(Boolean).length + (c.react || []).map(crTx).filter(x => x && crSplit(x).lui).length, 0));
  await p.click('[data-act="crf-all"]'); await p.waitForTimeout(400);
  let AL = await p.evaluate(() => ({steps:document.querySelectorAll('.cf-allstep').length, more:document.querySelectorAll('.cf-more').length, br:document.querySelectorAll('.cf-b').length, btn:document.querySelector('[data-act="crf-all"]')?.innerText || '', map:!!document.getElementById('jt'), detail:!!document.getElementById('cf-detail'), sw:document.documentElement.scrollWidth}));
  if (AL.steps !== FL.n || AL.br !== NBR || AL.more !== 0 || !/Tout replier/.test(AL.btn) || !AL.map || AL.detail || AL.sw > 390) fail('tout déplier : ' + JSON.stringify(AL));
  await shot('2-tout-deplier');
  await p.click('[data-act="crf-full"]'); await p.waitForTimeout(500);
  const FS = await p.evaluate(() => { const m = document.querySelector('.cf-map.full'), r = m?.getBoundingClientRect(); return {full:!!m, body:document.body.classList.contains('jt-full'), bar:!!document.querySelector('.cf-fsbar'), foot:!!document.querySelector('.cf-fsfoot'), top:Math.round(r?.top || 0), left:Math.round(r?.left || 0), w:Math.round(r?.width || 0), h:Math.round(r?.height || 0), sw:document.documentElement.scrollWidth}; });
  if (!FS.full || !FS.body || !FS.bar || !FS.foot || FS.top > 70 || FS.left !== 0 || FS.w !== 390 || FS.h < 600 || FS.sw > 390) fail('plein écran du plan : ' + JSON.stringify(FS));
  await shot('2-plein-ecran');
  await p.click('#jt .cf-box[data-k="Adversaire sur le dos"]'); await p.waitForTimeout(350);
  const F2 = await p.evaluate(() => ({full:!!document.querySelector('.cf-map.full'), sel:document.querySelector('.cf-fsfoot b')?.textContent || '', btn:document.querySelector('.cf-fsfoot [data-act="crf-fsdone"]')?.innerText || ''}));
  if (!F2.full || F2.sel !== 'Adversaire sur le dos' || !/Voir les options/.test(F2.btn)) fail('choisir une boîte en plein écran : ' + JSON.stringify(F2));
  await p.click('[data-act="crf-fsdone"]'); await p.waitForTimeout(450);
  const F3 = await p.evaluate(() => ({full:!!document.querySelector('.cf-map.full'), body:document.body.classList.contains('jt-full'), steps:document.querySelectorAll('.cf-allstep').length, detail:!!document.getElementById('cf-detail'), sw:document.documentElement.scrollWidth}));
  if (F3.full || F3.body || F3.steps !== 0 || !F3.detail || F3.sw > 390) fail('quitter le plein écran : ' + JSON.stringify(F3));
  await p.click('[data-act="crf-all"]'); await p.waitForTimeout(400);
  if (await p.locator('.cf-allstep').count() !== FL.n || await p.locator('#cf-detail').count() !== 0) fail('tout déplier à nouveau');
  await p.click('[data-act="crf-all"]'); await p.waitForTimeout(400);
  if (await p.locator('.cf-allstep').count() !== 0 || await p.locator('#cf-detail').count() !== 1) fail('tout replier');
  await ov('ancien-plan');
  // 2.87 : le plan rouvre sur la dernière étape choisie
  await p.click('.back[data-act="crf-close"]'); await p.waitForTimeout(350);
  await p.click('[data-act="crf-open"][data-k="olivarez-outside"]'); await p.waitForTimeout(450);
  if (!await p.locator('.cf-box.sel[data-k="Adversaire sur le dos"]').count()) fail('le plan rouvre sur la dernière étape choisie');
  // 2.87 : un lien #plan=cours:étape ouvre le plan sur cette étape, en pas à pas
  const ctx2 = await b.newContext({ ...devices['iPhone 13'], viewport:{width:390,height:844}, deviceScaleFactor:1, colorScheme:CS, serviceWorkers:'block', timezoneId:'Europe/Paris' });
  await ctx2.clock.setSystemTime(new Date('2026-12-10T19:00:00+01:00'));
  await ctx2.addInitScript(`sessionStorage.setItem('kz-intro','1'); if (!sessionStorage.getItem('i')) { sessionStorage.setItem('i','1'); localStorage.setItem('kuzushi.v1', ${JSON.stringify(JSON.stringify({...v1, prof:{...v1.prof, courses:[DOR]}}))}); }`);
  const p2 = await ctx2.newPage(); p2.on('pageerror', e => errs.push(e.message));
  await p2.goto((process.env.BASE || 'http://localhost:8791') + '/#plan=olivarez-outside:5'); await p2.waitForTimeout(900);
  const PL = await p2.evaluate(() => ({tab:state.tab, crf:state.crf, step:state.crfStep, k:document.querySelector('.cf-step .cf-detail-k')?.textContent || '', hash:location.hash, sw:document.documentElement.scrollWidth}));
  if (PL.tab !== 'jeu' || PL.crf !== 'olivarez-outside' || PL.step !== 5 || !/Étape 6 sur 12/.test(PL.k) || PL.hash || PL.sw > 390) fail('lien #plan : ' + JSON.stringify(PL));
  await ctx2.close();

  console.log(errs.length ? errs.join('\n') : 'plancours OK');
  process.exitCode = errs.length ? 1 : 0; await b.close();
})();
