// 2.77 : le plan d'un cours dans Mon jeu — la section « Les jeux des vidéos », le flowchart dessiné du cours (boîtes,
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
  // 2.99.1 : le plan s'ouvre en flowchart de révision ; les vérifications qui suivent portent sur la carte zoomable
  await p.evaluate(() => { P().crfMode = 'carte'; });
  await p.evaluate(() => { if (typeof BGX !== 'undefined') BGX.hold = true; });
  const ov = async n => { const sw = await p.evaluate(() => document.documentElement.scrollWidth); if (sw > 390) errs.push('OVERFLOW ' + n); };
  const txt = () => p.evaluate(() => document.querySelector('#view').innerText);
  const shot = async n => { try { await p.screenshot({path:OUT + n + '.png', fullPage:true, timeout:15000}); } catch {} };
  /* 2.90 : « Retour » recule d'un cran ; on l'utilise jusqu'à refermer le plan. */
  const closePlan = async () => { for (let i = 0; i < 40; i++) { const b = p.locator('#view .back[data-act="crf-back"], #view .back[data-act="crf-close"]'); if (!await b.count() || !await p.locator('#jt, .cf-step').count()) break; await b.first().evaluate(el => el.click()); await p.waitForTimeout(160); } };
  /* 2.97 : valider le plan, l'envoyer dans le jeu et le PDF sont rangés dans « Plus d'options », replié par défaut. */
  const openAdv = async () => { if (await p.locator('.cf-adv:not([open]) > summary').count()) { await p.click('.cf-adv > summary'); await p.waitForTimeout(200); } };
  await p.evaluate(c => { courseSave(c); vSync(); go('jeu'); }, COURSE); await p.waitForTimeout(300);

  // 1. La section « Les jeux des vidéos » (sans reprendre la suggestion retirée en 2.74)
  let t = await txt();
  if (!/Les jeux des vidéos/.test(t)) fail('section Les jeux des vidéos : ' + t.slice(0, 400));
  if (!/Créer mon jeu/.test(t)) fail('bouton Créer mon jeu');
  if (/Dans tes cours/.test(t)) fail('« Dans tes cours » ne doit pas revenir');
  if (!await p.locator('[data-act="crf-open"][data-k="demi-c"]').count()) fail('le cours dans la liste');
  await shot('1-liste'); await ov('liste');

  // 2. Ouvrir le plan : un vrai flowchart, avec le départ choisi et ses options sous le plan
  await p.click('[data-act="crf-open"][data-k="demi-c"]'); await p.waitForTimeout(500);
  t = await txt();
  if (!/Half guard system/.test(t) || !/Plan du cours · \d+ étapes? · \d+ options? · 3 réactions/.test(t)) fail('en-tête du plan : ' + t.slice(0, 300));
  if (await p.locator('.cf-box').count() !== 2) fail('deux boîtes attendues dans le flowchart');
  if (await p.locator('.cf-box.root').count() !== 1) fail('le départ est la boîte racine');
  if (await p.locator('.cf-box.sel').count() !== 1) fail('le départ est choisi par défaut');
  /* 2.99 : « Face à la demi-garde » n'est relié à rien dans le cours : c'est un autre départ, sans flèche inventée. */
  if (await p.locator('.cf-edge').count() !== 0) fail('aucune flèche inventée entre deux départs sans lien');
  if (!/Autre départ/.test(await p.textContent('.cf-box[data-k="Face à la demi-garde"] .cf-badge'))) fail('l\'étape sans lien est un autre départ');
  if (await p.locator('.cf-f').count() !== 2) fail('le départ choisi montre ses 2 options parallèles');
  if (!/Départ/.test(await p.textContent('.cf-box.root .cf-badge')) || !/1 option/.test(await p.textContent('.cf-box[data-k="Face à la demi-garde"] .cf-count'))) fail('en-têtes des boîtes');
  if (!/Sous-crochet et retour/.test(t) || !/Renversement old school/.test(t) || /Passage knee cut/.test(t)) fail('options parallèles du départ : ' + t.slice(0, 400));
  if (await p.locator('.cf-plus[data-act="jx-placef"]').count() !== 2) fail('une option visible par fiche du départ');
  if (await p.locator('.cf-add[data-act="jx-react"]').count()) fail('les réactions restent repliées');
  const MAP = await p.evaluate(() => {
    const root = document.querySelector('.cf-box.root').getBoundingClientRect(), next = document.querySelector('.cf-box[data-k="Face à la demi-garde"]').getBoundingClientRect();
    return {rootTop:Math.round(root.top), nextTop:Math.round(next.top), edge:document.querySelector('.cf-edge')?.getAttribute('d') || '', sw:document.documentElement.scrollWidth};
  });
  // 2.99.1 : l'autre départ se place sur la rangée de son moment du cours (ici celle du départ), à côté, sans flèche
  if (MAP.nextTop !== MAP.rootTop || MAP.edge || MAP.sw > 390) fail('flowchart : l\'autre départ à côté du départ, sans flèche ' + JSON.stringify(MAP));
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
  const LAY = await p.evaluate(() => { const cards = [...document.querySelectorAll('.cf-f')]; return {sw:document.documentElement.scrollWidth, maxRight:Math.max(...cards.map(c => c.getBoundingClientRect().right)), fs:parseFloat(getComputedStyle(document.querySelector('.cf-go b')).fontSize)}; });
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
  await openAdv();
  await p.click('[data-act="crf-jeu"]'); await p.waitForTimeout(300);
  const SH = await p.evaluate(() => ({chaps:[...document.querySelectorAll('#crf-chap option')].map(o => o.textContent), sel:document.getElementById('crf-chap')?.value, rx:!!document.getElementById('crf-rx')}));
  if (SH.chaps.length !== 3 || !/Demi-garde \(2 fiches\)/.test(SH.chaps[0]) || !/Tout le cours \(3 fiches\)/.test(SH.chaps[2]) || SH.sel !== 'Demi-garde') fail('choix des fiches : ' + JSON.stringify(SH));
  if (!SH.rx) fail('case des réactions');
  await p.selectOption('#crf-chap', ''); await p.waitForTimeout(150);
  const prev = await p.textContent('#crf-prev');
  if (!/Aperçu : .*option.*réaction.*2 autres départs/.test(prev)) fail('aperçu avant l\'envoi : ' + prev);
  await p.click('[data-act="crf-jeu-go"]'); await p.waitForTimeout(500);
  /* 2.99 : l'envoi suit le plan : pas de fausse option au check, l'étape sans lien devient un autre départ,
     une réaction mal écrite (« Il cherche le crossface ») reste dans la fiche, rien en double. */
  const R = await p.evaluate(e0 => { const j = jeu(), k = j.e.map(e => e.a + '|' + e.w + '|' + jNorm(e.n));
    return {d:j.e.length - e0, sit:!!jFind('Demi-garde dessous'), dep:!!jFind('Face à la demi-garde')?.dep, check:jOut('start').filter(e => e.cr === 'demi-c' && e.w === 'moi').length,
      bad:j.e.some(e => /crossface/.test(e.n)), dup:k.length - new Set(k).size, cadre:j.e.some(e => e.w === 'lui' && /écrase ta tête/.test(e.n) && jOut(e.b).some(x => /reprends le cadre/.test(x.n))),
      knee:j.e.some(e => e.w === 'moi' && e.n === 'Passage knee cut' && techOf(e.t)?.src?.v === 'demi-c'), toast:document.querySelector('#toast')?.innerText || ''}; }, e0);
  if (!R.d || !R.sit || !R.dep || R.check || R.bad || R.dup || !R.cadre || !R.knee) fail('export : ' + JSON.stringify(R));
  if (!/Ajouté à « .+ » : .*option.*2 autres départs/.test(R.toast)) fail('export : ' + R.toast);
  await shot('4-export'); await ov('export');
  // un second export n'ajoute rien en double
  await openAdv();
  await p.click('[data-act="crf-jeu"]'); await p.waitForTimeout(300);
  await p.selectOption('#crf-chap', ''); await p.click('[data-act="crf-jeu-go"]'); await p.waitForTimeout(500);
  const R2 = await p.evaluate(() => ({d:jeu().e.length, face:!!jFind('Face à la demi-garde'), toast:document.querySelector('#toast')?.innerText || ''}));
  if (R2.d !== e0 + R.d) fail('second export : ' + (R2.d - e0) + ' branches au lieu de ' + R.d);
  if (!R2.face) fail('tout le cours : la seconde situation existe');
  if (!/déjà dans ton jeu/.test(R2.toast)) fail('deuxième export : ' + JSON.stringify(R2));

  // 8. Le vrai PDF : un fichier .pdf valide est créé et téléchargé, avec les situations, les fiches et les réactions
  await openAdv();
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
  await closePlan(); await p.waitForTimeout(300);
  if (await p.locator('#jt').count() || !/Les jeux des vidéos/.test(await txt())) fail('refermer le plan');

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
      rootOpts:(f.stageMap.get(f.root)?.items || []).length, rootNotes:(f.stageMap.get(f.root)?.notes || []).slice().sort((a, b) => a - b),
      back:f.children['Adversaire sur le dos'] || [],
      rootDests:Object.keys(f.dests).filter(i => f.B[i] === f.root).map(i => f.dests[i])};
  });
  if (FL.root !== 'Garde assise adverse') fail('parcours : le départ est la garde assise ' + JSON.stringify(FL));
  if (JSON.stringify(FL.kids[FL.root]) !== JSON.stringify(['Adversaire sur le dos'])) fail('parcours : la garde assise mène seulement à l\'étape « sur le dos » ' + JSON.stringify(FL.kids[FL.root]));
  if (!FL.back.includes('Toreando') || !FL.back.includes('Nord-sud') || !FL.back.includes("Jambes en l'air")) fail('parcours : les passages partent de « sur le dos » ' + JSON.stringify(FL.back));
  if (!FL.steps.some(([b, p]) => b === 'Toreando' && p === 'Adversaire sur le dos') || !FL.steps.some(([b, p]) => b === 'Adversaire inversé' && p === 'Toreando')) fail('parcours : étapes reliées ' + JSON.stringify(FL.steps));
  if (FL.n < 8 || FL.n >= 28) fail('parcours : étapes regroupées au lieu de 28 départs séparés : ' + FL.n);
  // 2.99 : « Posture… », « Gérer la distance » et « Pourquoi… » sont les bases de l'étape, pas des options
  if (FL.rootOpts !== 5 || JSON.stringify(FL.rootNotes) !== '[0,1,2]') fail('parcours : 5 actions et 3 fiches de base depuis la garde assise : ' + FL.rootOpts + ' ' + JSON.stringify(FL.rootNotes));
  await p.click('[data-act="crf-open"][data-k="olivarez-outside"]'); await p.waitForTimeout(500);
  await p.evaluate(() => { document.getElementById('jt').scrollLeft = 120; }); await p.waitForTimeout(80);
  await p.evaluate(() => document.querySelector('.cf-box.root').click()); await p.waitForTimeout(320);
  if (await p.evaluate(() => Math.round(document.getElementById('jt').scrollLeft)) < 100) fail('le plan garde sa position horizontale quand on touche une boîte');
  if (await p.locator('.cf-box').count() !== FL.n) fail('ancien cours : une boîte par étape');
  if (await p.locator('.cf-box.root').count() !== 1) fail('ancien cours : une seule boîte de départ');
  if (await p.locator('.cf-edge').count() !== FL.edgeCount) fail('ancien cours : une flèche par lien');
  if (await p.locator('.cf-edge.extra').count() !== FL.extra) fail('ancien cours : liens hors arbre dessinés');
  if (!FL.extra) fail('ancien cours : le cours de Dorian doit avoir des liens hors arbre à dessiner');
  if (await p.locator('.cf-f').count() !== 5) fail('ancien cours : les 5 actions de la garde assise, sans les fiches de base');
  const BS = await p.evaluate(() => ({b:[...document.querySelectorAll('.cf-bases .cf-base b')].map(x => x.textContent), f:[...document.querySelectorAll('.cf-f')].map(x => x.innerText).join(' '), ctx:document.querySelector('.cf-ctx')?.innerText || ''}));
  if (BS.b.length !== 3 || !BS.b.includes('Gérer la distance') || /Pourquoi le mettre sur le dos|Posture face/.test(BS.f)) fail('les bases de l\'étape : ' + JSON.stringify(BS).slice(0, 300));
  if (!/Tu y arrives par\s*le début du combat/.test(BS.ctx) || !/Tu en sors vers\s*Adversaire sur le dos/.test(BS.ctx)) fail('d\'où on arrive, où on sort : ' + BS.ctx);
  const DT = await txt();

  if (!/Garde assise adverse, la tête en avant/.test(DT) || /Garde assise : la mettre sur le dos/.test(DT) || !/Posture face à la garde assise/.test(DT) || !/Gérer la distance/.test(DT) || !/Une cheville et l'épaule/.test(DT) || !/Menace de guillotine/.test(DT)) fail('ancien cours : situations fines dans l\'étape de départ ' + DT.slice(0, 500));
  if (/Régler ses prises sur tes jambes/.test(DT)) fail('les passages « sur le dos » restent hors du départ');
  if (!await p.locator('.cf-box[data-k="Adversaire sur le dos"]').count()) fail('la boîte « sur le dos » est visible');
  if (!await p.locator('.cf-out').count()) fail('les fiches qui changent de position annoncent leur suite');
  const FC = await p.evaluate(() => {
    const root = document.querySelector('.cf-box.root').getBoundingClientRect();
    const boxes = [...document.querySelectorAll('.cf-box')].map(x => ({k:x.dataset.k, r:x.getBoundingClientRect()}));
    const kids = ["Jambes en l'air", 'Toreando', 'Nord-sud'].map(k => boxes.find(b => b.k === k)?.r).filter(Boolean);
    const map = document.getElementById('jt');
    return {n:boxes.length, rootTop:Math.round(root.top), kidsTop:[...new Set(kids.map(r => Math.round(r.top)))], kidsLeft:[...new Set(kids.map(r => Math.round(r.left)))], edges:document.querySelectorAll('.cf-edge').length, extra:document.querySelectorAll('.cf-edge.extra').length, mapW:map.scrollWidth, clientW:map.clientWidth, sw:document.documentElement.scrollWidth};
  });
  if (FC.n !== FL.n || FC.edges !== FL.edgeCount || FC.extra !== FL.extra || FC.kidsTop.length !== 1 || FC.kidsLeft.length !== 3 || FC.kidsTop[0] <= FC.rootTop || FC.mapW <= FC.clientW || FC.sw > 390) fail('flowchart : les 3 passages reliés sont côte à côte sous « sur le dos » (2.99 : contrôle des tibias, sans lien écrit, est un autre départ) ' + JSON.stringify(FC));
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
  const DP = await p.evaluate(() => { const b = crfPdf(vidOf('olivarez-outside')); let s = ''; for (let i = 0; i < b.length; i++) s += String.fromCharCode(b[i]); return {bytes:b.length, pages:(s.match(/\/Type \/Page\b/g) || []).length, note:/Pourquoi le mettre sur le dos/.test(s), tj:(s.match(/\) Tj ET/g) || []).length, curves:(s.match(/ c /g) || []).length, box:/MediaBox \[0 0 595\.28 841\.89\]/.test(s), title:/Garde assise adverse/.test(s), dos:/Adversaire sur le dos/.test(s), option:/Régler ses prises sur tes jambes/.test(s), leg:/Lien vers une étape déjà placée/.test(s), appx:/Annexe/.test(s), sil:/S'il : /.test(s), ens:/Ensuite : /.test(s), fin:/Aucune réaction ni suite\./.test(s), som:/Sommaire/.test(s), liens:/Liens entre étapes/.test(s), link:(s.match(/\/Subtype \/Link/g) || []).length, dest:(s.match(/\/Dest \[/g) || []).length, badArrow:/p\. \d+ \? p\./.test(s), arrow:/p\. \d+ -> p\./.test(s), num:/1\. Garde assise adverse/.test(s), outl:/\/Type \/Outlines/.test(s)}; });
  // 2.87 : sommaire + annexe sur deux colonnes + liste des liens = moins de pages qu'une page par étape
  if (DP.bytes < 10000 || DP.pages < 4 || DP.pages > FL.n || DP.tj < FL.n * 2 || DP.curves < FL.n * 4 || !DP.box || !DP.title || !DP.dos || !DP.option) fail('PDF du cours de Dorian : flowchart dessiné + annexe compacte sur deux colonnes ' + JSON.stringify(DP));
  if (!DP.leg || !DP.appx || !DP.sil || !DP.ens) fail('PDF du cours de Dorian : légende et annexe (options, réactions, suites) ' + JSON.stringify(DP));
  if (!DP.som || !DP.liens || !DP.num || !DP.arrow || DP.badArrow) fail('PDF du cours de Dorian : sommaire, liste des liens et flèches lisibles ' + JSON.stringify(DP));
  if (DP.link < FL.n * 3 || DP.dest < DP.link || !DP.outl) fail('PDF : liens cliquables (boîtes, pointillés, sommaire, annexe) et signets ' + JSON.stringify(DP));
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
  if (!/Étape 3 sur 12/.test(SM.k) || SM.n !== 1 || SM.sw > 390) fail('pas à pas suivant : ' + JSON.stringify(SM));
  await ov('pasapas');
  await p.click('[data-act="crf-stepmode"]'); await p.waitForTimeout(350);
  if (!await p.locator('#jt').count() || !await p.locator('.cf-box.sel[data-k="Jambes en l\'air"]').count()) fail('retour au plan sur l\'étape choisie');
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
  // 2.89 : « Tout déplier » déplie le flowchart lui-même : toutes les étapes et leurs actions visibles sans toucher.
  // 2.91 : chaque case reste petite comme une case du plan et montre juste le nom de ses actions, pas le pavé des fiches.
  await p.click('[data-act="crf-all"]'); await p.waitForTimeout(700);
  const ALLT = await p.evaluate(() => {
    const v = vidOf('olivarez-outside'), steps = crfFlowList(crfFlow(v)), norm = s => String(s ?? '').replace(/\s+/g, ' ').trim();
    const miss = [], cnt = [];
    steps.forEach(st => { const box = [...document.querySelectorAll('.cf-xbox')].find(b => b.dataset.k === st.g.base); if (!box) { miss.push('boîte ' + st.g.base); return; }
      const opts = [...box.querySelectorAll('.cf-xopt:not(.cf-xmore)')], more = box.querySelector('.cf-xmore'), n = st.g.items.length;
      const want = n > 6 ? 4 : n;
      if (opts.length !== want) cnt.push(st.g.base + ' ' + opts.length + '/' + n);
      if (n > 6 && (!more || more.innerText.trim() !== '+ ' + (n - 4) + ' autres')) cnt.push(st.g.base + ' + autres');
      st.g.items.slice(0, want).forEach(i => { if (!opts.some(b => b.dataset.v == i && norm(b.innerText) === norm(v.ch[i].n))) miss.push(st.g.base + ':' + v.ch[i].n); });
    });
    const bx = [...document.querySelectorAll('.cf-xbox')], rs = bx.map(b => b.getBoundingClientRect());
    return {miss, cnt, steps:steps.length, n:bx.length, full:document.querySelectorAll('.cf-xbox .cf-full,.cf-xbox .cf-f,.cf-xbox .cf-b,.cf-xbox .cf-br,.cf-more,.cf-xbox .cf-fs,.cf-xbox .cf-xnext').length, wMax:Math.max(...rs.map(r => r.width)), hMax:Math.max(...rs.map(r => r.height))};
  });
  if (ALLT.miss.length || ALLT.cnt.length || ALLT.full || ALLT.n !== ALLT.steps || !ALLT.wMax || ALLT.wMax > 190 || ALLT.hMax > 360) fail('tout déplier : petites cases avec juste le nom des actions ' + JSON.stringify(ALLT));
  let AL = await p.evaluate(() => {
    const boxes = [...document.querySelectorAll('.cf-xbox')], rs = boxes.map(b => b.getBoundingClientRect());
    const overlap = rs.some((a, i) => rs.some((c, j) => i < j && a.left < c.right - 2 && c.left < a.right - 2 && a.top < c.bottom - 2 && c.top < a.bottom - 2));
    const v = vidOf('olivarez-outside'), f = crfFlow(v), items = crfFlowList(f).reduce((a, x) => a + x.g.items.length, 0);
    let tree = 0, ext = 0; f.stages.forEach(st => { const kids = (f.children[st.base] || []).filter(k => f.stageMap.has(k)); tree += kids.length; const m = f.edges.get(st.base); if (m) m.forEach((_, b) => { if (f.stageMap.has(b) && !kids.includes(b)) ext++; }); });
    const xsteps = crfFlowList(f), expX = xsteps.reduce((a, x) => a + (x.g.items.length > 6 ? 4 : x.g.items.length), 0), expMore = xsteps.filter(x => x.g.items.length > 6).length;
    return {tree, ext, steps:boxes.length, items, expX, expMore, xopt:document.querySelectorAll('.cf-xbox .cf-xopt:not(.cf-xmore)').length, xmore:document.querySelectorAll('.cf-xbox .cf-xmore').length, more:document.querySelectorAll('.cf-more').length, br:document.querySelectorAll('.cf-xbox .cf-b,.cf-xbox .cf-f').length, btn:document.querySelector('[data-act="crf-all"]')?.innerText || '', map:!!document.querySelector('.cf-allmap'), detail:!!document.getElementById('cf-detail'), sw:document.documentElement.scrollWidth, overlap, vis:rs.every(r => r.width >= 160 && r.height >= 80 && r.height <= 360), edges:document.querySelectorAll('.cf-allmap .cf-edge').length, extra:document.querySelectorAll('.cf-allmap .cf-edge.extra').length, chips:document.querySelectorAll('.cf-steps .cf-chip').length, allFits:boxes.every(b => { const inner = b.closest('.cf-map-in').getBoundingClientRect(), r = b.getBoundingClientRect(); return r.left >= inner.left - 1 && r.right <= inner.right + 1; })};
  });
  if (AL.steps !== FL.n || AL.chips !== FL.n || AL.xopt !== AL.expX || AL.xmore !== AL.expMore || AL.more !== 0 || AL.br !== 0 || !/Tout replier/.test(AL.btn) || !AL.map || AL.detail || AL.sw > 390 || AL.overlap || !AL.vis || AL.edges - AL.extra !== AL.tree || AL.extra !== AL.ext || AL.extra < 1 || !AL.allFits) fail('tout déplier dans le flowchart : ' + JSON.stringify(AL));
  await shot('2-tout-deplier'); await ov('tout-deplier');
  // 2.92 : une case garde 4 actions, « + n autres » déplie le reste
  // (2.99 : les fiches de base ne sont plus des options : la case n'est repliée que si une étape a plus de 6 actions)
  if (await p.locator('.cf-xmore').count()) {
  const EX = await p.evaluate(() => { const m = document.querySelector('.cf-xmore'); const box = m?.closest('.cf-xbox'); return {txt:m?.innerText || '', full:box ? [...box.querySelectorAll('.cf-xopt:not(.cf-xmore)')].length : 0}; });
  await p.locator('.cf-xmore').first().click(); await p.waitForTimeout(400);
  const EX2 = await p.evaluate(() => { const b = document.querySelector('.cf-xbox .cf-xmore')?.closest('.cf-xbox'); return {n:b ? [...b.querySelectorAll('.cf-xopt:not(.cf-xmore)')].length : 0, lab:document.querySelector('.cf-xbox .cf-xmore')?.innerText || '', items:crfFlowList(crfFlow(vidOf('olivarez-outside'))).find(st => st.g.items.length > 6)?.g.items.length || 0}; });
  if (EX.full !== 4 || !/\+ \d+ autres/.test(EX.txt) || EX2.n !== EX2.items || !/Réduire/.test(EX2.lab)) fail('case à 4 actions + « autres » : ' + JSON.stringify({EX, EX2}));
  await p.locator('.cf-xbox .cf-xmore').first().click(); await p.waitForTimeout(400);
  }
  // la recherche trouve une étape et y saute
  await p.fill('#cf-search', 'tibias'); await p.waitForTimeout(350);
  const SR = await p.evaluate(() => ({n:document.querySelectorAll('#cf-res .cf-resi').length, hidden:document.getElementById('cf-res')?.hidden, first:document.querySelector('#cf-res .cf-resi')?.innerText || ''}));
  if (!SR.n || SR.hidden || !/Contrôle des tibias/.test(SR.first)) fail('recherche dans le plan : ' + JSON.stringify(SR));
  await p.locator('#cf-res .cf-resi').first().click(); await p.waitForTimeout(650);
  const SJ = await p.evaluate(() => ({stage:state.crfStage, q:state.crfSearch, res:document.getElementById('cf-res')?.hidden, hi:!!document.querySelector('.cf-hi'), all:state.crfAll}));
  if (SJ.stage !== 'Contrôle des tibias' || SJ.q !== '' || !SJ.res || !SJ.hi || !SJ.all) fail('saut vers une étape depuis la recherche : ' + JSON.stringify(SJ));
  await shot('2-all-recherche'); await ov('recherche');
  // zoom : menu « … » + pincement à deux doigts
  const zoom = async dir => { if (await p.locator('#scrim').count()) await p.click('.sheet [data-act="close-sheet"]'); await p.click('.cf-mapbar [data-act="crf-more"]'); await p.waitForTimeout(150); await p.locator('.sheet [data-act="crf-zoom"][data-v="' + dir + '"]').click(); await p.waitForTimeout(350); };
  const Z0 = await p.evaluate(() => document.querySelector('.cf-map-in').style.transform);
  await zoom('in'); await p.waitForTimeout(400);
  const Z1 = await p.evaluate(() => ({t:document.querySelector('.cf-map-in').style.transform, pct:document.querySelector('.cf-zoomrow .cf-zp')?.innerText, fit:parseInt(document.querySelector('.cf-map-fit').style.width), inner:document.querySelector('.cf-map-in').offsetWidth}));
  if (Z0 || Z1.t !== 'scale(1.25)' || Z1.pct !== '125 %' || Z1.fit < Z1.inner) fail('zoom avant : ' + JSON.stringify({Z0, Z1}));
  await zoom('out'); await zoom('out'); await p.waitForTimeout(400);
  const Z2 = await p.evaluate(() => ({t:document.querySelector('.cf-map-in').style.transform, pct:document.querySelector('.cf-zoomrow .cf-zp')?.innerText}));
  if (Z2.t !== 'scale(0.8)' || Z2.pct !== '80 %') fail('dézoomer : ' + JSON.stringify(Z2));
  await zoom('reset'); await p.waitForTimeout(350);
  await p.evaluate(() => { const b = document.getElementById('jt'); const t = (x, y, id) => ({clientX:x, clientY:y, identifier:id}); const ev = (type, ts) => { const e = new Event(type, {bubbles:true, cancelable:true}); Object.defineProperty(e, 'touches', {value:ts}); b.dispatchEvent(e); };
    ev('touchstart', [t(100, 300, 1), t(200, 300, 2)]); ev('touchmove', [t(70, 300, 1), t(230, 300, 2)]); ev('touchend', []); });
  await p.waitForTimeout(500);
  const Z3 = await p.evaluate(() => ({z:state.crfZoom, t:document.querySelector('.cf-map-in').style.transform}));
  if (!(Z3.z > 1.4) || !/scale\(/.test(Z3.t)) fail('pincement pour zoomer : ' + JSON.stringify(Z3));
  await zoom('reset'); await p.waitForTimeout(350);
  if (await p.locator('#scrim').count()) await p.click('.sheet [data-act="close-sheet"]');
  // plein écran depuis le plan déplié : Précédent / Suivant, zoom, « Voir les options »
  await p.click('[data-act="crf-full"]'); await p.waitForTimeout(550);
  const FS = await p.evaluate(() => { const m = document.querySelector('.cf-map.full'), r = m?.getBoundingClientRect(), cs = m ? getComputedStyle(m) : null; return {full:!!m, all:!!document.querySelector('.cf-allmap.full'), body:document.body.classList.contains('jt-full'), bar:!!document.querySelector('.cf-fsbar'), foot:!!document.querySelector('.cf-fsfoot'), top:Math.round(r?.top || 0), left:Math.round(r?.left || 0), w:Math.round(r?.width || 0), h:Math.round(r?.height || 0), bg:cs?.backgroundColor || '', sw:document.documentElement.scrollWidth, fsf2:document.querySelector('.cf-fsf2')?.innerText || ''}; });
  if (!FS.full || !FS.all || !FS.body || !FS.bar || FS.top > 70 || FS.left !== 0 || FS.w !== 390 || FS.h < 600 || FS.sw > 390 || /255, 255, 255/.test(FS.bg) || !/Précédent/.test(FS.fsf2) || !/Suivant/.test(FS.fsf2) || !/100 %/.test(FS.fsf2)) fail('plein écran du plan : ' + JSON.stringify(FS));
  await shot('2-plein-ecran');
  await p.locator('.cf-allmap .cf-xbox .cf-xh').first().click(); await p.waitForTimeout(400);
  const before = await p.evaluate(() => state.crfStage);
  await p.locator('.cf-fsf2 [data-act="crf-fstep"]').last().click(); await p.waitForTimeout(450);
  const F2 = await p.evaluate(() => ({full:!!document.querySelector('.cf-map.full'), sel:document.querySelector('.cf-fsf1 b')?.textContent || '', btn:document.querySelector('.cf-fsf1 [data-act="crf-fsdone"]')?.innerText || '', stage:state.crfStage, sw:document.documentElement.scrollWidth}));
  if (!F2.full || F2.sel !== F2.stage || F2.stage === before || !/Voir les options/.test(F2.btn) || F2.sw > 390) fail('étape suivante en plein écran : ' + JSON.stringify({before, F2}));
  await p.locator('.cf-fsf2 [data-act="crf-zoom"][data-v="in"]').click(); await p.waitForTimeout(400);
  const FZ = await p.evaluate(() => ({z:state.crfZoom, t:document.querySelector('.cf-map-in').style.transform, full:!!document.querySelector('.cf-map.full')}));
  if (FZ.z !== 1.25 || FZ.t !== 'scale(1.25)' || !FZ.full) fail('zoom en plein écran : ' + JSON.stringify(FZ));
  await p.locator('.cf-fsf2 [data-act="crf-zoom"][data-v="reset"]').click(); await p.waitForTimeout(350);
  await p.click('.cf-fsf1 [data-act="crf-fsdone"]'); await p.waitForTimeout(500);
  const F3 = await p.evaluate(() => ({full:!!document.querySelector('.cf-map.full'), body:document.body.classList.contains('jt-full'), all:state.crfAll, detail:document.querySelector('#cf-detail h2')?.textContent || '', sel:state.crfStage, sw:document.documentElement.scrollWidth}));
  if (F3.full || F3.body || F3.all || F3.detail !== F3.sel || F3.sw > 390) fail('quitter le plein écran : ' + JSON.stringify(F3));
  // 2.89 : marque « à revoir » sur une fiche, puis PDF à la carte (aperçu, signets, titre, liens, étapes à revoir)
  const mkMore = p.locator('#cf-detail .cf-f').first().locator('.cf-more');
  if (await mkMore.count()) { await mkMore.click(); await p.waitForTimeout(350); }
  const mk0 = await p.evaluate(() => document.querySelector('#cf-detail .cf-mkb [data-act="crf-mark"][data-v$=":rev"]')?.dataset.v || '');
  if (!mk0) fail('bouton « à revoir » absent sur une fiche ouverte');
  else { await p.locator(`#cf-detail .cf-mkb [data-act="crf-mark"][data-v="${mk0}"]`).click(); await p.waitForTimeout(500); }
  await openAdv();
  const PM = await p.evaluate(() => ({mark:JSON.parse(localStorage.getItem('kuzushi.crfm') || '{}')['olivarez-outside'] || {}, badge:document.querySelectorAll('#cf-detail .cf-mkbadge.rev').length, prev:document.getElementById('cf-pdfprev')?.textContent || '', stepsBtn:!document.querySelector('[data-act="crf-pdfmode"][data-v="steps"]')?.disabled}));
  if (Object.keys(PM.mark).length !== 1 || !PM.badge || !/Aperçu : \d+ pages?/.test(PM.prev) || !PM.stepsBtn) fail('marque « à revoir » : ' + JSON.stringify(PM));
  const PDFM = await p.evaluate(() => { const v = vidOf('olivarez-outside'), o = {}; for (const mode of ['full', 'plan', 'steps']) { const m = {}; const b = crfPdf(v, {mode, meta:m}); let s = ''; for (let i = 0; i < b.length; i++) s += String.fromCharCode(b[i]); const ids = new Set([...s.matchAll(/(\d+) 0 obj/g)].map(x => +x[1])); const an = [...s.matchAll(/\/Annots \[([^\]]*)\]/g)].flatMap(x => [...x[1].matchAll(/(\d+) 0 R/g)].map(y => +y[1])); o[mode] = {...m, rev:/\[À revoir\]/.test(s), outlines:(s.match(/\/Type \/Outlines/g) || []).length, titles:(s.match(/\/Title <FEFF/g) || []).length, info:/\/Producer \(Tako\)/.test(s), back:mode === 'full' ? /Plan p\. 1/.test(s) : true, ann:an.length, missing:an.filter(i => !ids.has(i)).length, destMissing:[...s.matchAll(/\/Dest \[(\d+) 0 R/g)].map(x => +x[1]).filter(i => !ids.has(i)).length}; } return o; });
  if (!PDFM.full.outlines || PDFM.full.titles < FL.n + 2 || !PDFM.full.info || !PDFM.full.back || PDFM.full.missing || PDFM.full.destMissing) fail('PDF : signets, titre, liens vers le plan et liens valides ' + JSON.stringify(PDFM.full));
  if (!(PDFM.plan.pages < PDFM.full.pages) || PDFM.plan.som || PDFM.plan.annex || PDFM.plan.links) fail('PDF plan seul : ' + JSON.stringify(PDFM.plan));
  if (!PDFM.full.rev || !PDFM.steps.rev || !(PDFM.steps.pages < PDFM.full.pages) || PDFM.steps.annex < 1) fail('PDF étapes à revoir : ' + JSON.stringify(PDFM.steps));
  await openAdv();
  await p.click('[data-act="crf-pdfmode"][data-v="plan"]'); await p.waitForTimeout(500);
  const PVP = await p.evaluate(() => ({p:state.crfPdfMode, prev:document.getElementById('cf-pdfprev')?.textContent || ''}));
  if (PVP.p !== 'plan' || !/Aperçu : [12] pages? /.test(PVP.prev)) fail('aperçu du PDF plan seul : ' + JSON.stringify(PVP));
  await p.click('[data-act="crf-pdfmode"][data-v="full"]'); await p.waitForTimeout(400);
  // le plan normal : plein écran avec un fond de page (pas blanc), puis « Tout déplier » / « Tout replier »
  if (await p.locator('.cf-xbox, .cf-allmap').count()) fail('quitter le plan déplié remet le flowchart normal');
  if (await p.locator('.cf-box').count() !== FL.n) fail('le flowchart normal a toutes ses boîtes');
  await p.click('[data-act="crf-full"]'); await p.waitForTimeout(500);
  const BF = await p.evaluate(() => { const m = document.querySelector('.cf-map.full'), cs = m ? getComputedStyle(m) : null; return {full:!!m, all:!!document.querySelector('.cf-allmap.full'), bg:cs?.backgroundColor || '', top:Math.round(m?.getBoundingClientRect().top || 0), sw:document.documentElement.scrollWidth}; });
  if (!BF.full || BF.all || /255, 255, 255/.test(BF.bg) || BF.top > 70 || BF.sw > 390) fail('plein écran du plan normal : ' + JSON.stringify(BF));
  await p.click('.cf-fsbar [data-act="crf-full"]'); await p.waitForTimeout(450);
  await p.click('.cf-box[data-k="Adversaire sur le dos"]'); await p.waitForTimeout(350);
  await p.click('[data-act="crf-all"]'); await p.waitForTimeout(600);
  if (await p.locator('.cf-allmap .cf-xbox').count() !== FL.n) fail('tout déplier à nouveau');
  await p.click('[data-act="crf-all"]'); await p.waitForTimeout(500);
  if (await p.locator('.cf-allmap, .cf-xbox').count() || await p.locator('.cf-box').count() !== FL.n) fail('tout replier');
  await ov('ancien-plan');
  // 2.87 : le plan rouvre sur la dernière étape choisie
  await closePlan(); await p.waitForTimeout(300);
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

  // 2.90 : « Retour » recule d'un cran dans le plan (boîte choisie, action de la suite, plein écran…) au lieu de sortir.
  await p.waitForTimeout(300);
  if (await p.evaluate(() => state.crf) !== 'olivarez-outside') { await closePlan(); await p.click('[data-act="crf-open"][data-k="olivarez-outside"]'); await p.waitForTimeout(450); }
  const B0 = await p.evaluate(() => state.crfStage);
  await p.click('.cf-box[data-k="Toreando"]'); await p.waitForTimeout(350);
  const B1 = await p.evaluate(() => ({stage:state.crfStage, back:document.querySelector('#view .back')?.dataset.act, label:document.querySelector('#view .back')?.innerText || ''}));
  await p.click('.back[data-act="crf-back"]'); await p.waitForTimeout(400);
  const B2 = await p.evaluate(() => ({stage:state.crfStage, plan:!!document.getElementById('jt'), hist:(state.crfHist || []).length}));
  if (B1.stage !== 'Toreando' || B1.back !== 'crf-back' || !/Retour/.test(B1.label) || B2.stage !== B0 || !B2.plan) fail('retour : la boîte choisie revient au cran d\'avant sans quitter le plan ' + JSON.stringify({B0, B1, B2}));
  await p.click('[data-act="crf-stepmode"]'); await p.waitForTimeout(400);
  const S0 = await p.evaluate(() => state.crfStep);
  await p.locator('.cf-stepnav [data-act="crf-step"]').last().click(); await p.waitForTimeout(350);
  const S1 = await p.evaluate(() => state.crfStep);
  await p.click('.back[data-act="crf-back"]'); await p.waitForTimeout(400);
  const S2 = await p.evaluate(() => ({step:state.crfStep, crf:state.crf}));
  if (!(S1 === S0 + 1) || S2.step !== S0 || S2.crf !== 'olivarez-outside') fail('retour : suivre une suite puis revenir ramène à l\'étape d\'avant ' + JSON.stringify({S0, S1, S2}));
  await p.click('.back[data-act="crf-back"]'); await p.waitForTimeout(400);
  if (await p.evaluate(() => state.crfStep) != null || !await p.locator('#jt').count()) fail('retour : un cran de plus revient au plan');
  /* une fiche ouverte depuis le plan (renvoi « Fiche … ») revient au plan d'un cran, pas à l'accueil. */
  await p.click('[data-act="crf-all"]'); await p.waitForTimeout(600);
  const refBtn = p.locator('.cf-xbox .cf-xopt').first();
  if (!await refBtn.count()) fail('une action à ouvrir dans le plan déplié');
  else {
    await refBtn.click(); await p.waitForTimeout(500);
    const R1 = await p.evaluate(() => ({sub:state.sub || '', back:document.querySelector('#view .back')?.dataset.act || ''}));
    await p.click('#view .back[data-act="crf-go-back"]'); await p.waitForTimeout(500);
    const R2 = await p.evaluate(() => ({tab:state.tab, crf:state.crf, all:state.crfAll, plan:!!document.querySelector('.cf-allmap'), sub:state.sub}));
    if (!/^fiche:olivarez-outside:/.test(R1.sub) || R1.back !== 'crf-go-back' || R2.tab !== 'jeu' || R2.crf !== 'olivarez-outside' || !R2.all || !R2.plan || R2.sub) fail('retour d\'une fiche au plan : ' + JSON.stringify({R1, R2}));
  }
  // 2.90 : PDF « Fiches complètes » (bouton, aperçu, contenu) et police non latine intégrée.
  const PF0 = await p.evaluate(() => { const v = vidOf('olivarez-outside'); const f = (o) => { const m = {}; const b = crfPdf(v, {...o, meta:m}); let s = ''; for (let i = 0; i < b.length; i++) s += String.fromCharCode(b[i]); return {pages:m.pages, bytes:b.length, obj:/\(Objectif\) Tj/.test(s), etapes:/tapes et d\xE9tails/.test(s) || /\(tapes/.test(s), err:/\(\xC0 \xE9viter\)/.test(s), font:/\/FontFile2/.test(s), annex:m.annex}; }; return {off:f({}), on:f({full:true})}; });
  if (!(PF0.on.pages > PF0.off.pages) || !PF0.on.obj || !PF0.on.etapes || !PF0.on.err || PF0.off.obj || PF0.off.font || PF0.on.font) fail('PDF fiches complètes (et police seulement si besoin) : ' + JSON.stringify(PF0));
  await openAdv();
  await p.click('[data-act="crf-pdffull"]'); await p.waitForTimeout(450);
  const PF1 = await p.evaluate(() => ({on:state.crfPdfFull, prev:document.getElementById('cf-pdfprev')?.textContent || '', pressed:document.querySelector('[data-act="crf-pdffull"]')?.getAttribute('aria-pressed')}));
  if (!PF1.on || PF1.pressed !== 'true' || !/fiches complètes/.test(PF1.prev)) fail('bouton Fiches complètes : ' + JSON.stringify(PF1));
  const FJ = await p.evaluate(async () => {
    const v = {id:'jp-c', n:'Cours 柔道 崩し', a:'Coach', dur:60, ch:[{t:0, n:'崩し 投げ', pos:'Garde 立ち', idee:'Pousser 崩し', det:[['Tirer 袖', 5]], react:["S'il 引く : tourner"], next:['Finir 投げ'], err:['Ne pas 力む'], pourquoi:['Le 軸 est cassé'], grip:['Manche 袖'], test:'Placer 崩し'}]};
    const pre = crfPdfHasNL(v), ok = await crfFontLoad(), m = {}, b = crfPdf(v, {meta:m}), s0 = crfPdf({id:'lat', n:'Cours latin', ch:[{t:0, n:'Prise', pos:'Garde'}]});
    let s = ''; for (let i = 0; i < b.length; i++) s += String.fromCharCode(b[i]);
    let sl = ''; for (let i = 0; i < s0.length; i++) sl += String.fromCharCode(s0[i]);
    return {pre, ok, ready:CRF_F.ready, size:CRF_F.cmap.size, bytes:b.length, pages:m.pages, jp:crfFontGid(0x67d4) > 0, t0:/\/Subtype \/Type0/.test(s), base:/\/BaseFont \/NotoSansJP/.test(s), cid:/\/CIDFontType2/.test(s), file:/\/FontFile2/.test(s), tou:/\/ToUnicode/.test(s), f3:/\/F3 \d+ 0 R/.test(s) && !/@F3@/.test(s), hex:/Tm <[0-9A-F]{4,}> Tj/.test(s), bf:/beginbfchar/.test(s), w:/\/W \[/.test(s), qmark:/\(\?\) Tj/.test(s), latFont:/\/FontFile2/.test(sl)};
  });
  if (!FJ.pre || !FJ.ok || !FJ.ready || FJ.size < 5000 || !FJ.jp || !FJ.t0 || !FJ.base || !FJ.cid || !FJ.file || !FJ.tou || !FJ.f3 || !FJ.hex || !FJ.bf || !FJ.w || FJ.qmark || FJ.latFont) fail('PDF non latin (police intégrée) : ' + JSON.stringify(FJ));
  /* 2.90 : les marques suivent la répétition espacée : ratée → À revoir, maîtrisée ou réussie → Faite. */
  const AM = await p.evaluate(() => {
    const v = vidOf('olivarez-outside'), k0 = fkey(v, 0), k1 = fkey(v, 1), res = {};
    vkSetStatus(k0, 'retravailler'); res.st1 = crfMarksRead(v.id)[0];
    vkSetStatus(k0, 'maitrise'); res.st2 = crfMarksRead(v.id)[0];
    state.qz = {items:[{k:k1, vid:v.id, i:1, type:'sit', q:'?', sub:'', opts:[{t:'a', ok:false}], why:''}], at:0, pick:null, res:[], ord:[], scope:'tout', id:null};
    qzPick(0); res.qzBad = crfMarksRead(v.id)[1];
    state.qz = {items:[{k:k1, vid:v.id, i:1, type:'sit', q:'?', sub:'', opts:[{t:'a', ok:true}], why:''}], at:0, pick:null, res:[], ord:[], scope:'tout', id:null};
    qzPick(0); qzNext(); res.qzOk = crfMarksRead(v.id)[1];
    state.qz = null; return res;
  });
  if (AM.st1 !== 'rev' || AM.st2 !== 'done' || AM.qzBad !== 'rev' || AM.qzOk !== 'done') fail('marques liées à la révision : ' + JSON.stringify(AM));
  await closePlan();

  // 2.99 : le cours de Dorian envoyé dans un jeu neuf : rien d'accroché au check, aucun doublon, aucune réaction mal écrite,
  // pas de « headquarters » après « adversaire inversé » (ce que le cours ne dit pas), chaque option liée à sa fiche.
  const DJ = await p.evaluate(() => { jGames().gd = {n:'Dorian', s:[], e:[]}; P().jeuId = 'gd'; const v = vidOf('olivarez-outside'); crfToJeu(v, {});
    const j = jeu(), k = j.e.map(e => e.a + '|' + e.w + '|' + jNorm(e.n)), inv = jFind('Adversaire inversé'), hq = jFind('Headquarters');
    return {check:jOut('start').length, dup:k.length - new Set(k).size, badRx:j.e.filter(e => e.w === 'lui' && /^(autre|contre|le principal)/i.test(e.n)).length,
      invHq:!!(inv && hq && jOut(inv.id).some(e => e.b === hq.id)), deps:jDeps().map(d => d.n), noTech:j.e.filter(e => e.w === 'moi' && jS(e.a) && !jS(e.a).x && !techOf(e.t)?.src).length}; });
  if (DJ.check || DJ.dup || DJ.badRx || DJ.invHq || !DJ.deps.includes('Garde assise adverse') || DJ.noTech) fail('Dorian dans Mon jeu : ' + JSON.stringify(DJ));
  // 2.99 : remettre un ancien plan au propre sans réanalyse : le texte pour l'IA, puis sa réponse vérifiée, appliquée, annulable.
  await p.evaluate(() => { closeSheet(); crfOpen('olivarez-outside'); }); await p.waitForTimeout(400);
  await openAdv();
  if (!await p.locator('[data-act="crf-tidy"]').count()) fail('bouton Remettre ce plan au propre');
  await p.click('[data-act="crf-tidy"]'); await p.waitForTimeout(300);
  const TP = await p.evaluate(() => document.getElementById('gm-prompt')?.value || '');
  if (!/EXACTEMENT une case par ligne « react »/.test(TP) || !/#29 « Headquarters contre celui qui veut se relever »/.test(TP) || !/« Il a ton dos »/.test(TP)) fail('texte pour l\'IA : ' + TP.slice(0, 200));
  const REP = JSON.stringify({fiches:[
    {i:29, pos:'Headquarters, il veut se relever', next:['Suite : Headquarters']},
    {i:25, react:["S'il fait passer sa jambe libre derrière ton bras : flare le coude"]},
    {i:26, react:[null]},
    {i:0, type:'base', n:'Posture face à la garde assise'},
    {i:1, pos:'Salon de thé', react:["S'il invente : fais rien"]},
    {i:12, n:'Tu changes de direction'}]});
  await p.fill('#crf-tidy-rep', 'Voici :\n' + REP); await p.click('[data-act="crf-tidy-go"]'); await p.waitForTimeout(500);
  const TA = await p.evaluate(() => { const c = vidOf('olivarez-outside').ch; return {p29:c[29].pos, nx29:c[29].next, r25:c[25].react.map(crTx), r26:(c[26].react || []).length, b0:c[0].type, p1:c[1].pos, r1:(c[1].react || []).length, n12:c[12].n, tidy:vidOf('olivarez-outside').tidy, toast:document.querySelector('#toast')?.innerText || ''}; });
  if (TA.p29 !== 'Headquarters, il veut se relever' || !TA.nx29.includes('Suite : Headquarters') || !/^S'il fait passer sa jambe libre/.test(TA.r25[0]) || TA.r26 !== 0 || TA.b0 !== 'base'
    || /Salon/.test(TA.p1) || TA.r1 !== 0 || /^Tu /.test(TA.n12) || !TA.tidy || !/Plan remis au propre/.test(TA.toast)) fail('remise au propre : ' + JSON.stringify(TA));
  await p.click('#toast button'); await p.waitForTimeout(400);
  const TU = await p.evaluate(() => { const c = vidOf('olivarez-outside').ch; return {p29:c[29].pos, b0:c[0].type || null}; });
  if (/il veut se relever/.test(TU.p29) && TU.p29.startsWith('Headquarters,') || TU.b0) fail('annuler la remise au propre : ' + JSON.stringify(TU));
  // 2.99 : la fiche : son fil dans le combat, ses réactions en cartes, le drill, et « C'est faux » (appui long)
  await p.evaluate(() => { closeSheet(); go('ecole', 'fiche:olivarez-outside:4'); }); await p.waitForTimeout(500);
  const FK1 = await p.evaluate(() => ({path:document.querySelector('.fk-path')?.innerText.replace(/\s+/g, ' ') || '', rx:document.querySelectorAll('.fk-rx').length, sil:document.querySelectorAll('.fk-rx-l').length, n:vidOf('olivarez-outside').ch[4].det.length}));
  if (!/Depuis Garde assise adverse → mène à Adversaire sur le dos/.test(FK1.path) || FK1.rx !== 2 || FK1.sil < 1) fail('fiche : fil du combat et réactions ' + JSON.stringify(FK1));
  await p.click('.fk-path .fk-pstep.nx'); await p.waitForTimeout(500);
  const FKP = await p.evaluate(() => ({crf:state.crf, stage:state.crfStage, tab:state.tab}));
  if (FKP.crf !== 'olivarez-outside' || FKP.stage !== 'Adversaire sur le dos' || FKP.tab !== 'jeu') fail('fiche : le fil ouvre le plan à l\'étape ' + JSON.stringify(FKP));
  await p.evaluate(() => go('ecole', 'fiche:olivarez-outside:4')); await p.waitForTimeout(500);
  await p.click('[data-act="fk-drill"]'); await p.waitForTimeout(300);
  const D1 = await p.textContent('.fk-dn'); await p.click('[data-act="fk-dgo"][data-v="1"]'); await p.waitForTimeout(300);
  const D2 = await p.textContent('.fk-dn'); await shot('5-drill');
  if (!/Étape 1/.test(D1) || !/Étape 2/.test(D2)) fail('drill : ' + D1 + ' / ' + D2);
  await p.click('[data-act="fk-dgo"][data-v="1"]'); await p.waitForTimeout(300);
  if (await p.locator('#fk-drill').count()) fail('drill : « Terminé » referme');
  const line = await p.evaluate(() => vidOf('olivarez-outside').ch[4].det[0][0]);
  await p.dispatchEvent('[data-fx="det:0"]', 'contextmenu'); await p.waitForTimeout(300);
  if (!/Cette ligne est fausse/.test(await p.textContent('.sheet'))) fail('C\'est faux : la question');
  await p.click('[data-act="fx-go"]'); await p.waitForTimeout(400);
  const FX = await p.evaluate(l => { const c = vidOf('olivarez-outside').ch[4]; return {n:c.det.length, gone:!c.det.some(d => d[0] === l), ret:(c.retire || []).some(r => r[0] === l && r[2] === 'signalé faux'), carnet:JSON.parse(localStorage.getItem('kuzushi.gemerr') || '[]').some(e => e.t === l.slice(0, 200))}; }, line);
  if (FX.n !== FK1.n - 1 || !FX.gone || !FX.ret || !FX.carnet) fail('C\'est faux : retirée et notée ' + JSON.stringify(FX));
  await p.click('#toast button'); await p.waitForTimeout(400);
  if (await p.evaluate(() => vidOf('olivarez-outside').ch[4].det.length) !== FK1.n) fail('C\'est faux : annuler');
  // 2.99.1 : le flowchart de révision. Dorian : une colonne, « Début du combat », chaque autre départ à son moment du cours
  await p.evaluate(() => { closeSheet(); P().crfMode = 'flow'; crfOpen('olivarez-outside'); }); await p.waitForTimeout(500);
  const FW = await p.evaluate(() => { const cards = [...document.querySelectorAll('.cfl-card')].map(c => c.querySelector('h3').textContent);
    return {cards, start:!!document.querySelector('.cfl-start'), alt:[...document.querySelectorAll('.cfl-card.alt h3')].map(h => h.textContent), map:!!document.getElementById('jt'),
      grp:[...document.querySelectorAll('.cfl-gh')].map(x => x.firstChild.textContent.trim()), bases:document.querySelectorAll('.cfl-bases button').length, sw:document.documentElement.scrollWidth}; });
  if (!FW.start || FW.map || FW.cards[0] !== 'Garde assise adverse' || FW.cards[1] !== 'Adversaire sur le dos' || FW.cards[2] !== 'Contrôle des tibias' || !FW.alt.includes('Chevilles contrôlées')
    || !FW.grp.includes('Reverse body lock') || FW.bases < 3 || FW.sw > 390) fail('flowchart de révision : ' + JSON.stringify(FW));
  await shot('6-flowchart');
  await p.click('[data-act="crf-hide"]'); await p.waitForTimeout(300);
  if (await p.locator('.cfl-hid').count() < 5 || await p.locator('.cfl-opts').count()) fail('flowchart : cacher les options pour réviser');
  await p.click('[data-act="crf-hide"]'); await p.waitForTimeout(300);
  await p.click('[data-act="crf-mode"][data-v="carte"]'); await p.waitForTimeout(400);
  if (!await p.locator('#jt').count() || (await p.evaluate(() => P().crfMode)) !== 'carte') fail('bascule vers la carte zoomable');
  // sur la carte, un autre départ est sur la rangée de son moment du cours, pas tout en bas
  const AR = await p.evaluate(() => { const lay = crfLayout(crfFlow(vidOf('olivarez-outside'))); return {tib:lay.pos.get('Contrôle des tibias').depth, dos:lay.pos.get('Adversaire sur le dos').depth, max:lay.maxD}; });
  if (AR.tib !== AR.dos) fail('carte : contrôle des tibias à la rangée de « sur le dos » ' + JSON.stringify(AR));
  // un ancien cours en tortue / sit out : les phrases de position deviennent deux étapes, les variantes se regroupent
  const SO = {id:'so-t', n:'Sit out', a:'Coach', dur:600, src:'file', lang:'anglais', disc:'no-gi', d:'Un cours.', ch:[
    {t:0, n:'Le sit out, position offensive', chap:'Intro', pos:'En tortue : assieds-toi en sit out.', idee:'Depuis la tortue, passe en sit out.', det:[['a', 1]]},
    {t:20, n:'Trois raisons de faire sit out', chap:'Intro', det:[['b', 21]]},
    {t:40, n:'Seal off contre le double under', chap:'Mains', pos:'Tu es en tortue ; il a le double under.', det:[['c', 41]]},
    {t:60, n:'Seal off depuis la tortue', chap:'Mains', pos:'En tortue, il a les underhooks.', det:[['d', 61]]},
    {t:80, n:'Forcer le seatbelt', chap:'Mains', pos:'En sit out, tu as rentré le coude.', det:[['e', 81]]},
    {t:100, n:'Rotation pour attraper une jambe', chap:'Renverser', pos:'En sit out, tout est serré.', det:[['f', 101]]},
    {t:120, n:'Rotation de l\'autre côté', chap:'Renverser', pos:'Tu es en sit out.', det:[['g', 121]]},
    {t:140, n:'Sous la jambe ou par-dessus', chap:'Renverser', det:[['h', 141]]}]};
  await p.evaluate(c => { courseSave(c); vSync(); crfOpen('so-t'); P().crfMode = 'flow'; render(); }, SO); await p.waitForTimeout(500);
  const SF = await p.evaluate(() => ({cards:[...document.querySelectorAll('.cfl-card h3')].map(h => h.textContent), grp:[...document.querySelectorAll('.cfl-gh')].map(x => x.firstChild.textContent.trim()),
    bases:[...document.querySelectorAll('.cfl-bases button')].map(b => b.textContent), arrow:document.querySelectorAll('.cfl-arrow').length}));
  if (JSON.stringify(SF.cards) !== JSON.stringify(['Ta tortue', 'Sit out']) || !SF.grp.includes('Seal off') || !SF.grp.includes('Rotation')
    || !SF.bases.includes('Trois raisons de faire sit out') || !SF.bases.includes('Sous la jambe ou par-dessus')) fail('ancien cours sit out : ' + JSON.stringify(SF));
  // la carte Bibliothèque de l'École garde son espace avec la carte qui suit
  await p.evaluate(() => go('ecole')); await p.waitForTimeout(400);
  const GAP = await p.evaluate(() => { const a = document.querySelector('.ec-bib'), b = a?.nextElementSibling; return a && b ? b.getBoundingClientRect().top - a.getBoundingClientRect().bottom : -1; });
  if (GAP < 10) fail('École : espace sous la Bibliothèque ' + GAP);
  console.log(errs.length ? errs.join('\n') : 'plancours OK');
  process.exitCode = errs.length ? 1 : 0; await b.close();
})();
