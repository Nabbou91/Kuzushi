// 2.77, refait en 2.137 : le plan d'un cours dans Mon jeu. Une seule vue : chaque position a son numéro et sa couleur, ses options en
// dessous, un fil de l'option jusqu'à la position où elle mène ; une option se déplie sur place ; Réviser cache les réponses ;
// l'export du plan dans le jeu (annulable, sans doublon) et le PDF flowchart créé sur l'appareil.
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
  const closePlan = async () => { const b = p.locator('#view .back[data-act="crf-back"]'); if (await b.count()) { await b.click(); await p.waitForTimeout(250); } };
  /* 2.97 : valider le plan, l'envoyer dans le jeu et le PDF sont rangés dans « Plus d'options », replié par défaut. */
  const openAdv = async () => { if (await p.locator('.cf-adv:not([open]) > summary').count()) { await p.click('.cf-adv > summary'); await p.waitForTimeout(200); } };
  await p.evaluate(c => { courseSave(c); vSync(); go('jeu'); }, COURSE); await p.waitForTimeout(300);

  // 1. La page Mon jeu : l'affiche de ton jeu, et les plans de tes cours dessinés
  let t = await txt();
  if (!/Plans de cours/.test(t)) fail('section Plans de cours : ' + t.slice(0, 400));
  if (!/Créer mon jeu/.test(t) || !await p.locator('[data-act="crf-from"]').count()) fail('Créer mon jeu, ou partir d\'un cours');
  if (/Dans tes cours/.test(t)) fail('« Dans tes cours » ne doit pas revenir');
  if (!/Half guard system\s+2 positions · 3 options/.test(t) || await p.locator('.mj-c[data-act="crf-open"][data-k="demi-c"] svg.pa .pa-s').count() !== 2) fail('le cours et son dessin : ' + t.slice(-300));
  await shot('1-liste'); await ov('liste');

  /* Ce que le plan montre : positions numérotées, options, où elles mènent (le même numéro et la même couleur), fils. */
  const PL0 = () => p.evaluate(() => { const q = (e, s) => e.querySelector(s)?.textContent.replace(/\s+/g, ' ').trim() || '';
    const st = [...document.querySelectorAll('#pn-l .pn-s')].map(e => ({id:e.dataset.id, num:+q(e, '.pn-o'), n:q(e, '.pn-hb b'), sub:q(e, '.pn-u'), hu:e.style.getPropertyValue('--hu'), fold:e.classList.contains('fold'),
      base:[...e.querySelectorAll('.pn-r.base b')].map(b => b.textContent),
      rows:[...e.querySelectorAll('.pn-r[data-id^="o:"]')].map(r => ({id:r.dataset.id, n:q(r, '.pn-b b'), cond:q(r, '.pn-c'), d:q(r, '.pn-d'), hid:r.classList.contains('hid'), open:r.classList.contains('open'), to:[...r.children].find(c => c.className === 'pn-ps') ? [...[...r.children].find(c => c.className === 'pn-ps').querySelectorAll('.pn-p:not(.lui)')].map(b => b.dataset.k) : []}))}));
    const nums = [...document.querySelectorAll('#pn .pn-p')].every(b => { const s = st.find(x => x.id === b.dataset.k); return s && +b.textContent === s.num && b.style.getPropertyValue('--hu') === s.hu; });
    const wires = [...document.querySelectorAll('#pn-l .pn-wi')].map(g => [g.dataset.a, g.dataset.b, g.dataset.r]);
    return {st, nums, wires, art:document.querySelectorAll('#pn-art .pa-s').length, h2:document.querySelectorAll('#view .btn.cta').length, sw:document.documentElement.scrollWidth}; });
  const planOk = (C, nm) => { if (C.st.some((s, i) => s.num !== i + 1)) fail(nm + ' : positions numérotées dans l\'ordre ' + C.st.map(s => s.num)); if (!C.nums) fail(nm + ' : un numéro garde partout sa couleur et mène à sa position');
    if (new Set(C.st.map(s => s.id)).size !== C.st.length) fail(nm + ' : chaque position une seule fois'); if (C.st.length > 1 && C.art !== C.st.length) fail(nm + ' : un rond par position sur le dessin');
    const need = C.st.filter(s => !s.fold).flatMap(s => s.rows.flatMap(r => r.to.filter(k => k !== s.id).map(k => s.id + '>' + k + '>' + r.id))), got = new Set(C.wires.map(w => w.join('>')));
    if (need.some(k => !got.has(k))) fail(nm + ' : un fil par arrivée ' + JSON.stringify(need.filter(k => !got.has(k)))); if (C.sw > 390) fail(nm + ' : largeur ' + C.sw); };

  // 2. Ouvrir le plan : toutes les positions et toutes les options sont là, sans zoom
  await p.click('[data-act="crf-open"][data-k="demi-c"]'); await p.waitForTimeout(600);
  t = await txt();
  if (!/Half guard system/.test(t) || !/Le plan · 2 positions · 3 options · 2 réactions/.test(t)) fail('en-tête du plan : ' + t.slice(0, 300));
  let C = await PL0(); planOk(C, 'plan');
  if (JSON.stringify(C.st.map(s => s.n)) !== JSON.stringify(['Demi-garde dessous', 'Face à la demi-garde'])) fail('les deux positions : ' + JSON.stringify(C.st.map(s => s.n)));
  if (!/^Départ/.test(C.st[0].sub) || !/^Autre départ/.test(C.st[1].sub) || C.wires.length) fail('l\'étape sans lien est un autre départ, sans fil inventé ' + JSON.stringify([C.st.map(s => s.sub), C.wires]));
  if (JSON.stringify(C.st.flatMap(s => s.rows.map(r => r.n))) !== JSON.stringify(['Sous-crochet et retour', 'Renversement old school', 'Passage knee cut'])) fail('une ligne par fiche : ' + JSON.stringify(C.st));
  if (!/2 réactions/.test(C.st[0].rows[0].d)) fail('le nombre de réactions se voit replié : ' + C.st[0].rows[0].d);
  const FZ = await p.evaluate(() => Math.min(...[...document.querySelectorAll('.pn-r .pn-b b')].map(e => parseFloat(getComputedStyle(e).fontSize))));
  if (FZ < 15) fail('texte des options trop petit : ' + FZ);
  await shot('2-plan'); await ov('plan');
  // une option se déplie sur place : ses réactions, ta réponse ou la fiche nommée, les suites
  await p.click('.pn-r[data-id="o:0"] > .pn-b'); await p.waitForTimeout(450);
  const X = await p.evaluate(() => { const e = document.querySelector('.pn-r[data-id="o:0"]'), f = c => [...e.querySelectorAll('.pn-x .pn-r.' + c + ' > .pn-b b')].map(b => b.textContent.replace(/\s+/g, ' ')); return {open:e.classList.contains('open'), lui:f('lui'), moi:f('moi'), dit:f('dit'), suite:f('suite'), go:[...e.querySelectorAll('.pn-x .pn-p')].map(b => b.dataset.k + '|' + b.dataset.v), x:e.querySelector('.pn-x').getBoundingClientRect().height, sw:document.documentElement.scrollWidth}; });
  if (!X.open || JSON.stringify(X.lui) !== JSON.stringify(['S\'il recule la hanche', 'S\'il écrase ta tête'])) fail('réactions : ' + JSON.stringify(X));
  if (JSON.stringify(X.moi) !== JSON.stringify(['Toi : renversement old school', 'Toi : reprends le cadre']) || !X.go.includes('p:Demi-garde dessous|o:1')) fail('après la réaction : la fiche nommée, ou ta réponse ' + JSON.stringify(X));
  if (!X.dit.some(n => /crossface/.test(n))) fail('une ligne sans « S\'il » n\'est pas une réaction ' + JSON.stringify(X));
  if (!X.suite.some(n => /prendre le dos/.test(n)) || X.x < 100 || X.sw > 390) fail('les suites : ' + JSON.stringify(X));
  await shot('2-deplie'); await ov('déplié');
  // le numéro de la réponse mène à la ligne de la fiche nommée, qui s'allume
  await p.click('.pn-r[data-id="o:0"] .pn-x .pn-p[data-v="o:1"]'); await p.waitForTimeout(250);
  if (!await p.locator('.pn-r[data-id="o:1"].hl').count()) fail('aller à l\'option nommée');
  await p.click('.pn-r[data-id="o:0"] > .pn-b'); await p.waitForTimeout(450);
  if (await p.locator('.pn-r[data-id="o:0"].open, .pn-r[data-id="o:0"] .pn-x').count()) fail('replier l\'option');
  // replier une position, puis la déplier ; tout replier, tout déplier
  await p.click('.pn-s[data-id="p:Demi-garde dessous"] .pn-hb'); await p.waitForTimeout(450);
  C = await PL0(); planOk(C, 'replié');
  if (!C.st[0].fold || C.st[0].rows.length || !/2 options/.test(C.st[0].sub)) fail('replier une position : ' + JSON.stringify(C.st[0]));
  await p.click('.pn-s[data-id="p:Demi-garde dessous"] .pn-hb'); await p.waitForTimeout(450);
  if ((await PL0()).st[0].rows.length !== 2) fail('déplier une position');
  await p.click('[data-act="pn-all"]'); await p.waitForTimeout(300);
  if (!(await PL0()).st.every(s => s.fold) || !/Tout déplier/.test(await txt())) fail('tout replier');
  await p.click('[data-act="pn-all"]'); await p.waitForTimeout(300);
  if ((await PL0()).st.some(s => s.fold)) fail('tout déplier');
  // 3. La fiche d'une option s'ouvre ; au retour, on retrouve son option
  await p.click('.pn-r[data-id="o:1"] > .pn-b'); await p.waitForTimeout(400); await p.click('.pn-r[data-id="o:1"] [data-act="pn-f"]'); await p.waitForTimeout(450);
  if (await p.evaluate(() => state.sub) !== 'fiche:demi-c:1') fail('ouvrir la fiche depuis le plan');
  await p.evaluate(() => go('jeu')); await p.waitForTimeout(400);
  if (!await p.locator('#pn').count() || !await p.locator('.pn-r[data-id="o:1"].open').count()) fail('le plan est toujours ouvert au retour, comme on l\'a laissé');
  await p.click('.pn-r[data-id="o:1"] > .pn-b'); await p.waitForTimeout(350);
  // 4. Réviser : les options cachées, une ligne touchée se dévoile (sans ouvrir la fiche)
  await p.click('[data-act="crf-hide"]'); await p.waitForTimeout(300);
  C = await PL0();
  if (C.st.some(s => s.rows.some(r => !r.hid || r.n !== 'Tu fais quoi ?')) || /Sous-crochet et retour|Passage knee cut/.test(await p.evaluate(() => document.querySelector('#pn-l').innerText))) fail('cacher les options');
  await p.click('.pn-r[data-id="o:0"] > .pn-b'); await p.waitForTimeout(300);
  C = await PL0(); if (await p.evaluate(() => state.sub) || C.st[0].rows[0].hid || C.st[0].rows[0].n !== 'Sous-crochet et retour' || !C.st[0].rows[1].hid) fail('dévoiler une ligne');
  await p.click('.pn-r[data-id="o:0"] > .pn-b'); await p.waitForTimeout(400);
  if (!/Tu fais quoi \?/.test(await p.textContent('.pn-r[data-id="o:0"] .pn-x'))) fail('Réviser : ses réactions se lisent, tes réponses restent cachées');
  await p.click('[data-act="crf-hide"]'); await p.waitForTimeout(300);
  if ((await PL0()).st.some(s => s.rows.some(r => r.hid))) fail('tout montrer');
  // 5. Lisible sur les fonds d'écran (scène de nuit ou de jour) : le texte sur les cartes garde un vrai contraste
  const GL = await p.evaluate(() => { const B = document.body, out = {}, was = B.className;
    const rgb = c => { const x = document.createElement('i'); x.style.color = c; document.body.appendChild(x); const m = getComputedStyle(x).color.match(/[\d.]+/g).map(Number); x.remove(); return m.slice(0, 3); };
    const lum = v => v.map(v => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }).reduce((a, v, i) => a + v * [.2126, .7152, .0722][i], 0);
    const e = document.querySelector('.pn-r .pn-b b'), k = (a, b) => (Math.max(a, b) + .05) / (Math.min(a, b) + .05);
    for (const tone of ['bg-dark', 'bg-light']) { B.className = was; B.classList.add('bg-on', tone); const cs = getComputedStyle(B), a = lum(rgb(getComputedStyle(e).color)); out[tone] = ['--cl1', '--cl2'].map(v => +k(a, lum(rgb(`hsl(${cs.getPropertyValue('--ch') || 228} ${cs.getPropertyValue('--cs') || '30%'} ${cs.getPropertyValue(v)})`))).toFixed(1)); }
    B.className = was; return out; });
  if (Object.values(GL).flat().some(r => r < 7)) fail('texte lisible avec un fond d\'écran : ' + JSON.stringify(GL));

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

  // 9. Retour : le plan se referme sur la page Mon jeu, qui montre maintenant ton jeu
  await closePlan();
  if (await p.locator('#pn').count() || !/Plans de cours/.test(await txt()) || !await p.locator('.mj-p[data-act="jx-open"]').count()) fail('refermer le plan');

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
  /* Le plan d'un ancien cours : chaque position dessinée une fois, les suites sous l'option qui y mène, les fiches de base sous leur position. */
  await p.click('[data-act="crf-open"][data-k="olivarez-outside"]'); await p.waitForTimeout(700);
  let DC = await PL0(); planOk(DC, 'ancien cours'); const OPT = DC.st.flatMap(s => s.rows);
  const DCH = await p.evaluate(() => { const ch = state.cxChart.ch, par = new Map(); ch.nodes.forEach(x => x.kids.forEach(k => par.set(k.id, x)));
    const up = (nd, b) => { for (let q = par.get(nd.id); q; q = par.get(q.id)) if (q.t === 'pos' && q.base === b) return true; return false; };
    const P = ch.nodes.filter(x => x.t === 'pos'), root = ch.roots[0];
    return {pos:P.map(x => x.base), roots:ch.roots.map(r => [r.base, r.alt]), base0:root.kids.filter(k => k.t === 'base').map(k => k.label), opt0:root.kids.filter(k => k.t === 'opt').length,
      dos:(() => { const d = ch.placed.get('Adversaire sur le dos'); return {via:par.get(d.id)?.t, from:up(d, 'Garde assise adverse')}; })(),
      sous:['Toreando', 'Nord-sud', "Jambes en l'air"].map(b => up(ch.placed.get(b), 'Adversaire sur le dos')),
      refs:ch.nodes.filter(x => x.t === 'ref').every(x => ch.placed.has(x.base)), nref:ch.nodes.filter(x => x.t === 'ref').length}; });
  if (new Set(DCH.pos).size !== DCH.pos.length || DCH.pos.length !== FL.n) fail('ancien cours : chaque position une seule fois ' + JSON.stringify(DCH.pos));
  if (DCH.roots[0][0] !== 'Garde assise adverse' || DCH.roots[0][1] || !DCH.roots.slice(1).every(r => r[1]) || !DCH.roots.some(r => r[0] === 'Chevilles contrôlées')) fail('ancien cours : le départ, puis les autres départs ' + JSON.stringify(DCH.roots));
  if (DCH.base0.length !== 3 || !DCH.base0.includes('Gérer la distance') || DCH.opt0 !== 5) fail('ancien cours : 3 bases et 5 options depuis la garde assise ' + JSON.stringify(DCH));
  if (DCH.dos.via !== 'opt' || !DCH.dos.from || DCH.sous.some(x => !x)) fail('ancien cours : « sur le dos » sous l\'option qui y mène, les passages sous « sur le dos » ' + JSON.stringify(DCH));
  if (!DCH.refs) fail('ancien cours : « Va à la position » vise une position dessinée');
  if (!OPT.some(r => r.cond === 'La tête en avant')) fail('ancien cours : la situation fine au-dessus de l\'option ' + JSON.stringify(OPT.map(r => r.cond).filter(Boolean).slice(0, 8)));
  if (OPT.some(r => /^(Pourquoi|Posture)/.test(r.n))) fail('ancien cours : « Pourquoi… » et « Posture… » ne sont pas des options');
  if (DC.st.length < FL.n || OPT.length < 20 || DC.st[0].base.length !== 3 || DC.st[0].rows.length !== 5) fail('tout le plan se voit d\'un coup : ' + JSON.stringify([DC.st.length, OPT.length, DC.st[0].base, DC.st[0].rows.length]));
  /* Cheville-épaule, cheville-poignet, collar tie (une variante) et la guillotine mettent toutes l'adversaire sur le dos : quatre fils vers une seule position. */
  const DOS = DC.st.find(s => s.n === 'Adversaire sur le dos'), VERS = DC.wires.filter(w => w[1] === DOS.id && w[0] === 'p:Garde assise adverse').map(w => DC.st[0].rows.find(r => r.id === w[2])?.n || '');
  if (VERS.length < 4 || !['épaule', 'oignet', 'collar tie', 'guillotine'].every(w => VERS.some(n => n.includes(w))) || !/^depuis 1/.test(DOS.sub)) fail('plusieurs options vers une seule position : ' + JSON.stringify([VERS, DOS.sub]));
  if (OPT.some(r => !r.d && !r.to.length && /undefined|null/.test(r.n))) fail('une option sans nom');
  await shot('6-plan'); await ov('ancien-plan');
  // le numéro mène à la position (elle s'allume), et « revenir » ramène à l'option d'où l'on vient ; la ligne des numéros suit la lecture
  const N0 = DOS.num; await p.click('.pn-s[data-id="p:Garde assise adverse"] .pn-r[data-id="' + DC.st[0].rows[0].id + '"] .pn-p'); await p.waitForTimeout(900);
  const GO = await p.evaluate(() => { const e = document.querySelector('.pn-s[data-id="p:Adversaire sur le dos"]').getBoundingClientRect(), d = document.querySelector('#pn-dock'); return {top:Math.round(e.top), on:d.classList.contains('on'), cur:d.querySelector('.pn-p.cur')?.textContent, n:d.querySelectorAll('.pn-line .pn-p').length, back:!d.querySelector('.pn-back').hidden, sub:state.sub || ''}; });
  if (GO.top < 30 || GO.top > 160 || !GO.on || GO.cur !== String(N0) || GO.n !== DC.st.length || !GO.back || GO.sub) fail('aller à la position : ' + JSON.stringify(GO));
  await shot('6-ligne'); await p.click('#pn-dock .pn-back'); await p.waitForTimeout(900);
  const BK = await p.evaluate(id => { const r = document.querySelector('.pn-r[data-id="' + id + '"]').getBoundingClientRect(); return {t:Math.round(r.top), hid:document.querySelector('.pn-back').hidden}; }, DC.st[0].rows[0].id);
  if (BK.t < 40 || BK.t > 700 || !BK.hid) fail('revenir où j\'étais : ' + JSON.stringify(BK));
  // depuis le dessin du haut
  await p.evaluate(() => { document.querySelector('#scroller').scrollTop = 0; }); await p.waitForTimeout(200);
  await p.click('#pn-art .pa-b[data-k="p:Toreando"]'); await p.waitForTimeout(900);
  if (await p.evaluate(() => { const t = document.querySelector('.pn-s[data-id="p:Toreando"]').getBoundingClientRect().top; return t < 30 || t > 700; })) fail('toucher un rond du dessin mène à sa position');
  await p.evaluate(() => { document.querySelector('#scroller').scrollTop = 0; }); await p.waitForTimeout(200);
  const DP = await p.evaluate(() => { const b = crfPdf(vidOf('olivarez-outside')); let s = ''; for (let i = 0; i < b.length; i++) s += String.fromCharCode(b[i]); return {bytes:b.length, pages:(s.match(/\/Type \/Page\b/g) || []).length, note:/Pourquoi le mettre sur le dos/.test(s), tj:(s.match(/\) Tj ET/g) || []).length, curves:(s.match(/ c /g) || []).length, box:/MediaBox \[0 0 595\.28 841\.89\]/.test(s), title:/Garde assise adverse/.test(s), dos:/Adversaire sur le dos/.test(s), option:/Régler ses prises sur tes jambes/.test(s), leg:/Lien vers une étape déjà placée/.test(s), appx:/Annexe/.test(s), sil:/S'il : /.test(s), ens:/Ensuite : /.test(s), fin:/Aucune réaction ni suite\./.test(s), som:/Sommaire/.test(s), liens:/Liens entre étapes/.test(s), link:(s.match(/\/Subtype \/Link/g) || []).length, dest:(s.match(/\/Dest \[/g) || []).length, badArrow:/p\. \d+ \? p\./.test(s), arrow:/p\. \d+ -> p\./.test(s), num:/1\. Garde assise adverse/.test(s), outl:/\/Type \/Outlines/.test(s)}; });
  // 2.87 : sommaire + annexe sur deux colonnes + liste des liens = moins de pages qu'une page par étape
  if (DP.bytes < 10000 || DP.pages < 4 || DP.pages > FL.n || DP.tj < FL.n * 2 || DP.curves < FL.n * 4 || !DP.box || !DP.title || !DP.dos || !DP.option) fail('PDF du cours de Dorian : flowchart dessiné + annexe compacte sur deux colonnes ' + JSON.stringify(DP));
  if (!DP.leg || !DP.appx || !DP.sil || !DP.ens) fail('PDF du cours de Dorian : légende et annexe (options, réactions, suites) ' + JSON.stringify(DP));
  if (!DP.som || !DP.liens || !DP.num || !DP.arrow || DP.badArrow) fail('PDF du cours de Dorian : sommaire, liste des liens et flèches lisibles ' + JSON.stringify(DP));
  if (DP.link < FL.n * 3 || DP.dest < DP.link || !DP.outl) fail('PDF : liens cliquables (boîtes, pointillés, sommaire, annexe) et signets ' + JSON.stringify(DP));
  if (DP.note) fail('PDF du cours de Dorian : la fiche « Pourquoi… » ne doit pas être une case ' + JSON.stringify(DP));
  const NU = await p.evaluate(() => crfShareUrl(vidOf('olivarez-outside'), 4));
  if (!/#plan=olivarez-outside:4$/.test(NU)) fail('partage d\'une étape : ' + NU);
  const NF = await p.evaluate(() => crfFlow({n:'Test note', ch:[{n:'Pourquoi ceci', pos:'Position note'}, {n:'Action A', pos:'Position action', next:[]}]}).stages.map(g => g.base));
  if (NF.includes('Position note')) fail('une note seule ne doit pas devenir une boîte : ' + JSON.stringify(NF));
  const MP = await p.evaluate(() => {
    const ch = Array.from({length:18}, (_, i) => ({n:'Étape ' + (i + 1), pos:'Étape ' + (i + 1), next:i < 17 ? ['Suite : Étape ' + (i + 2)] : []}));
    const b = crfPdf({n:('Plan de cours très long '.repeat(8)).trim(), ch});
    let s = ''; for (let i = 0; i < b.length; i++) s += String.fromCharCode(b[i]);
    return {pages:(s.match(/\/Type \/Page\b/g) || []).length, ellipsis:/\.\.\./.test(s), cut:/Suite du plan/.test(s), som:/Sommaire/.test(s), links:(s.match(/\/Subtype \/Link/g) || []).length};
  });
  if (MP.pages < 4 || !MP.ellipsis || !MP.cut || !MP.som || MP.links < 18) fail('PDF grand plan : plusieurs pages, titre coupé, repères de coupe, sommaire et liens ' + JSON.stringify(MP));
  // 2.89 : marque « à revoir » sur une fiche (la répétition espacée la pose), puis PDF à la carte (aperçu, signets, titre, liens, étapes à revoir)
  await p.evaluate(() => { const f = crfFlow(vidOf('olivarez-outside')); crfMarksSave('olivarez-outside', {[f.stageMap.get(f.root).items[0]]:'rev'}); crfPdfPreview.c = {}; render(); }); await p.waitForTimeout(300);
  await openAdv();
  const PM = await p.evaluate(() => ({mark:JSON.parse(localStorage.getItem('kuzushi.crfm') || '{}')['olivarez-outside'] || {}, prev:document.getElementById('cf-pdfprev')?.textContent || '', stepsBtn:!document.querySelector('[data-act="crf-pdfmode"][data-v="steps"]')?.disabled}));
  if (Object.keys(PM.mark).length !== 1 || !/Aperçu : \d+ pages?/.test(PM.prev) || !PM.stepsBtn) fail('marque « à revoir » : ' + JSON.stringify(PM));
  const PDFM = await p.evaluate(() => { const v = vidOf('olivarez-outside'), o = {}; for (const mode of ['full', 'plan', 'steps']) { const m = {}; const b = crfPdf(v, {mode, meta:m}); let s = ''; for (let i = 0; i < b.length; i++) s += String.fromCharCode(b[i]); const ids = new Set([...s.matchAll(/(\d+) 0 obj/g)].map(x => +x[1])); const an = [...s.matchAll(/\/Annots \[([^\]]*)\]/g)].flatMap(x => [...x[1].matchAll(/(\d+) 0 R/g)].map(y => +y[1])); o[mode] = {...m, rev:/\[À revoir\]/.test(s), outlines:(s.match(/\/Type \/Outlines/g) || []).length, titles:(s.match(/\/Title <FEFF/g) || []).length, info:/\/Producer \(Tako\)/.test(s), back:mode === 'full' ? /Plan p\. 1/.test(s) : true, ann:an.length, missing:an.filter(i => !ids.has(i)).length, destMissing:[...s.matchAll(/\/Dest \[(\d+) 0 R/g)].map(x => +x[1]).filter(i => !ids.has(i)).length}; } return o; });
  if (!PDFM.full.outlines || PDFM.full.titles < FL.n + 2 || !PDFM.full.info || !PDFM.full.back || PDFM.full.missing || PDFM.full.destMissing) fail('PDF : signets, titre, liens vers le plan et liens valides ' + JSON.stringify(PDFM.full));
  if (!(PDFM.plan.pages < PDFM.full.pages) || PDFM.plan.som || PDFM.plan.annex || PDFM.plan.links) fail('PDF plan seul : ' + JSON.stringify(PDFM.plan));
  if (!PDFM.full.rev || !PDFM.steps.rev || !(PDFM.steps.pages < PDFM.full.pages) || PDFM.steps.annex < 1) fail('PDF étapes à revoir : ' + JSON.stringify(PDFM.steps));
  await openAdv();
  await p.click('[data-act="crf-pdfmode"][data-v="plan"]'); await p.waitForTimeout(500);
  const PVP = await p.evaluate(() => ({p:state.crfPdfMode, prev:document.getElementById('cf-pdfprev')?.textContent || ''}));
  if (PVP.p !== 'plan' || !/Aperçu : [12] pages? /.test(PVP.prev)) fail('aperçu du PDF plan seul : ' + JSON.stringify(PVP));
  await p.click('[data-act="crf-pdfmode"][data-v="full"]'); await p.waitForTimeout(400);
  // 2.87 : un lien #plan=cours:étape ouvre le plan sur cette étape, qui s'allume
  const ctx2 = await b.newContext({ ...devices['iPhone 13'], viewport:{width:390,height:844}, deviceScaleFactor:1, colorScheme:CS, serviceWorkers:'block', timezoneId:'Europe/Paris' });
  await ctx2.clock.setSystemTime(new Date('2026-12-10T19:00:00+01:00'));
  await ctx2.addInitScript(`sessionStorage.setItem('kz-intro','1'); if (!sessionStorage.getItem('i')) { sessionStorage.setItem('i','1'); localStorage.setItem('kuzushi.v1', ${JSON.stringify(JSON.stringify({...v1, prof:{...v1.prof, courses:[DOR]}}))}); }`);
  const p2 = await ctx2.newPage(); p2.on('pageerror', e => errs.push(e.message));
  await p2.goto((process.env.BASE || 'http://localhost:8791') + '/#plan=olivarez-outside:5'); await p2.waitForTimeout(900);
  const PL = await p2.evaluate(() => ({tab:state.tab, crf:state.crf, want:crfFlowList(crfFlow(vidOf('olivarez-outside')))[5].g.base, hi:document.querySelector('.pn-s.hl')?.dataset.id.slice(2) || '', hash:location.hash, sw:document.documentElement.scrollWidth}));
  if (PL.tab !== 'jeu' || PL.crf !== 'olivarez-outside' || PL.hi !== PL.want || PL.hash || PL.sw > 390) fail('lien #plan : ' + JSON.stringify(PL));
  await ctx2.close();

  /* une fiche ouverte depuis le plan revient au plan d'un cran, pas à l'accueil. */
  await p.waitForTimeout(300);
  if (await p.evaluate(() => state.crf) !== 'olivarez-outside') { await closePlan(); await p.click('[data-act="crf-open"][data-k="olivarez-outside"]'); await p.waitForTimeout(450); }
  await p.evaluate(() => { state.pnO = new Set(); render(); }); await p.waitForTimeout(200);
  await p.click('.pn-r[data-id="o:12"] > .pn-b'); await p.waitForTimeout(400); await p.click('.pn-r[data-id="o:12"] [data-act="pn-f"]'); await p.waitForTimeout(500);
  const R1 = await p.evaluate(() => ({sub:state.sub || '', back:document.querySelector('#view .back')?.dataset.act || ''}));
  await p.click('#view .back[data-act="crf-go-back"]'); await p.waitForTimeout(500);
  const RB = await p.evaluate(() => ({tab:state.tab, crf:state.crf, plan:(e => { const r = e?.getBoundingClientRect(); return !!r && r.top > 0 && r.top < 760; })(document.querySelector('.pn-r[data-id="o:12"]')), sub:state.sub}));
  if (!/^fiche:olivarez-outside:/.test(R1.sub) || R1.back !== 'crf-go-back' || RB.tab !== 'jeu' || RB.crf !== 'olivarez-outside' || !RB.plan || RB.sub) fail('retour d\'une fiche au plan : ' + JSON.stringify({R1, RB}));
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
  const FKP = await p.evaluate(() => ({crf:state.crf, stage:(document.querySelector('.pn-s.hl')?.dataset.id || '').slice(2), tab:state.tab}));
  if (FKP.crf !== 'olivarez-outside' || FKP.stage !== 'Adversaire sur le dos' || FKP.tab !== 'jeu') fail('fiche : le fil ouvre le plan à l\'étape ' + JSON.stringify(FKP));
  await p.evaluate(() => go('ecole', 'fiche:olivarez-outside:4')); await p.waitForTimeout(500);
  await p.click('details.fk-plus > summary'); await p.click('[data-act="fk-drill"]'); await p.waitForTimeout(300);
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
  await p.evaluate(c => { courseSave(c); vSync(); }, SO);
  const SF = await p.evaluate(() => { const ch = crfChart(vidOf('so-t')); return {pos:ch.nodes.filter(x => x.t === 'pos').map(x => x.base), base:ch.nodes.filter(x => x.t === 'base').map(x => x.label), opt:ch.nodes.filter(x => x.t === 'opt').map(x => x.label)}; });
  if (JSON.stringify(SF.pos) !== JSON.stringify(['Ta tortue', 'Sit out']) || !SF.base.includes('Trois raisons de faire sit out') || !SF.base.includes('Sous la jambe ou par-dessus')
    || ['Seal off contre le double under', 'Seal off depuis la tortue', 'Rotation pour attraper une jambe'].some(n => !SF.opt.some(o => n.startsWith(o) || o.startsWith(n)))) fail('ancien cours sit out : ' + JSON.stringify(SF));
  // la même convergence dans Mon jeu : trois options, trois fils, une seule position ; et sur le dessin, un seul tentacule, plus épais
  const JC = await p.evaluate(async () => { jGames().gc = {n:'Convergence', s:[{id:'start', n:'Début du combat : on checke'}, {id:'dos', n:'Il est sur le dos'}],
      e:[{id:'e1', a:'start', b:'dos', w:'moi', n:'cheville et nuque'}, {id:'e2', a:'start', b:'dos', w:'moi', n:'cheville et poignet'}, {id:'e3', a:'start', b:'dos', w:'moi', n:'cheville et épaule'}]};
    P().jeuId = 'gc'; state.crf = null; state.jxEdit = true; go('jeu'); await new Promise(r => setTimeout(r, 400));
    return {pos:document.querySelectorAll('.pn-s').length, fils:document.querySelectorAll('.pn-wi[data-b="p:dos"]').length, art:document.querySelectorAll('#pn-art .pa-l').length, sub:document.querySelector('.pn-s[data-id="p:dos"] .pn-u').textContent}; });
  if (JC.pos !== 2 || JC.fils !== 3 || JC.art !== 1 || !/^depuis 1/.test(JC.sub)) fail('Mon jeu : trois options vers une seule situation ' + JSON.stringify(JC));
  // la carte Bibliothèque de l'École garde son espace avec la carte qui suit
  await p.evaluate(() => go('ecole')); await p.waitForTimeout(400);
  const GAP = await p.evaluate(() => { const b = document.querySelector('#ec-amis'), a = b?.previousElementSibling; return a && b ? b.getBoundingClientRect().top - a.getBoundingClientRect().bottom : -1; });
  if (GAP < 10) fail('École : espace sous la Bibliothèque ' + GAP);
  console.log(errs.length ? errs.join('\n') : 'plancours OK');
  process.exitCode = errs.length ? 1 : 0; await b.close();
})();
