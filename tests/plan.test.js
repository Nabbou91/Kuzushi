// 2.138 : le plan (plan.js), ce que plancours, vers et jeu ne regardent pas : sur PC, la carte reste à gauche et les positions défilent à droite,
// la position qu'on lit s'allume dans la carte, survoler une option allume sa flèche ; au clavier, une option se déplie ; sur téléphone,
// l'ordre de lecture (VoiceOver) suit la carte, les boutons sont assez grands, la carte se rouvre en feuille depuis n'importe quelle position ;
// elle ne se pose qu'à l'ouverture, et jamais avec « Réduire les animations ».
const { chromium, devices } = require('./pw');
const CS = process.env.CS || 'light', OUT = __dirname + '/shots/' + CS + '-PLAN';
const f = (n, pos, vers, x = {}) => ({t:0, n, pos, vers, det:[['Un geste', 1]], ...x});
/* Un cours inventé : un départ, une branche qui revient en arrière, un autre départ, et une position d'arrivée seule */
const COURSE = {id:'plan-c', n:'Un cours inventé pour le plan', a:'Coach', dur:600, src:'file', lang:'anglais', disc:'no-gi', d:'Un cours.', ch:[
  f('Entrer en single leg', 'Debout', 'Front headlock', {react:["S'il sprawl : passe derrière lui", "S'il te repousse : reviens debout"]}), f('Tirer la garde', 'Debout', 'Demi-garde'),
  f('Prendre le dos', 'Front headlock', 'Il a ton dos'), f('Étrangler', 'Front headlock', 'Fin : soumission (guillotine)'),
  f('Balayer', 'Demi-garde', 'Side control'), f('Se relever', 'Demi-garde', 'Debout'), f('Monter', 'Side control', 'Fin : passage'),
  f('Sortir de la tortue', 'Ta tortue', 'Debout')].map((c, i) => ({...c, t:i * 60}))};
/* 3.1.1 : un cours de lutte, où presque chaque prise mène à cinq autres positions : la carte était illisible sur un téléphone (« Russ / ian / tie ») */
const DENSE = {'Debout':['Overhook debout', 'Russian tie', 'Underhook debout', 'Body lock debout', 'Front headlock', 'Sa jambe en main', 'Son dos'], 'Collar tie':['Overhook debout', 'Underhook debout', 'Front headlock', 'Sa jambe en main', 'Son dos'], 'Il tient ta jambe':['Overhook debout', 'Front headlock', 'Son dos', 'Adversaire sur le dos'],
  'Russian tie':['Body lock debout', 'Front headlock', 'Sa jambe en main', 'Son dos', 'Adversaire sur le dos'], 'Underhook debout':['Front headlock', 'Sa jambe en main', 'Adversaire sur le dos'], 'Body lock debout':['Adversaire sur le dos'], 'Front headlock':['Sa jambe en main', 'Son dos', 'Adversaire sur le dos'], 'Ta tortue':['Son dos'], 'Sa jambe en main':['Adversaire sur le dos']};
const LUTTE = {id:'plan-l', n:'Un cours de lutte inventé', a:'Coach', dur:3600, src:'file', lang:'anglais', d:'Un cours.', ch:Object.entries(DENSE).flatMap(([pos, L]) => L.map(v => f(`De ${pos} à ${v}`, pos, v))).map((c, i) => ({...c, t:i * 60}))};
const v1 = {v:1, logs:{}, prof:{age:24, height:173, startW:71.4, blockStart:"2026-11-23", weights:{}, courses:[COURSE, LUTTE]}, meta:{onboarded:true, hideInstall:true}};
(async () => {
  const b = await chromium.launch(), errs = [], fail = m => errs.push('FAIL ' + m);
  const open = async opt => { const ctx = await b.newContext({deviceScaleFactor:1, colorScheme:CS, serviceWorkers:'block', timezoneId:'Europe/Paris', ...opt});
    await ctx.clock.setSystemTime(new Date('2026-12-24T19:00:00+01:00'));
    await ctx.addInitScript(`sessionStorage.setItem('kz-intro','1'); if (!sessionStorage.getItem('i')) { sessionStorage.setItem('i','1'); localStorage.setItem('kuzushi.v1', ${JSON.stringify(JSON.stringify(v1))}); }`);
    const p = await ctx.newPage(); p.setDefaultTimeout(12000); p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errs.push(m.text()); });
    await p.goto((process.env.BASE || 'http://localhost:8791') + '/'); await p.waitForTimeout(700); await p.evaluate(() => { if (typeof BGX !== 'undefined') BGX.hold = true; });
    await p.evaluate(() => { go('jeu'); }); await p.waitForTimeout(300); await p.click('.mj-c[data-k="plan-c"]'); await p.waitForTimeout(700); return p; };
  /* La carte : où est chaque nom, et les flèches */
  const carte = (p, box = '.pn-side') => p.evaluate(box => ({N:Object.fromEntries([...document.querySelectorAll(box + ' .pn-nd')].map(e => { const r = e.getBoundingClientRect(); return [e.querySelector('b').textContent, {k:e.dataset.k, ici:e.classList.contains('ici'), c:e.className, l:r.left, r:r.right, t:r.top, b:r.bottom, w:r.width, h:r.height}]; })), ici:[...document.querySelectorAll(box + ' .pn-nd.ici b')].map(e => e.textContent), w:[...document.querySelectorAll(box + ' .pn-wi')].map(g => [g.dataset.a.slice(2), g.dataset.b.slice(2), g.classList.contains('ret')])}), box);
  const touche = N => { const L = Object.values(N); return L.some((a, i) => L.some((c, j) => i < j && a.l < c.r - 1 && c.l < a.r - 1 && a.t < c.b - 1 && c.t < a.b - 1)); };

  // 1. PC : la carte à gauche, les positions à droite sur deux colonnes
  let p = await open({viewport:{width:1440, height:900}});
  let C = await carte(p), N = C.N;
  const G = await p.evaluate(() => { const r = s => { const x = document.querySelector(s).getBoundingClientRect(); return [x.left, x.right, x.top].map(Math.round); }; return {side:r('.pn-side'), l:r('#pn-l'), menu:r('.tabbar'), col:document.querySelectorAll('.pn-s[data-id="p:Debout"] .pn-gs > div').length, sw:document.documentElement.scrollWidth}; });
  if (G.sw > 1440 || G.side[0] < G.menu[1] || G.l[0] < G.side[1] - 20 || G.col !== 2) fail('PC : la carte à gauche, les positions à droite ' + JSON.stringify(G));
  if (Object.keys(N).length !== 6 || touche(N)) fail('PC : les six noms sans se toucher ' + JSON.stringify(N));
  if (!(N['Debout'].b < N['Front headlock'].t && N['Front headlock'].b < N['Il a ton dos'].t && N['Demi-garde'].b < N['Side control'].t && N['Ta tortue'].b < N['Debout'].t)) fail('PC : de haut en bas, dans le sens du combat ' + JSON.stringify(N));
  if (!C.w.some(w => w[0] === 'Demi-garde' && w[1] === 'Debout' && w[2]) || !C.w.some(w => w[0] === 'Ta tortue' && w[1] === 'Debout' && !w[2])) fail('PC : le retour en arrière (en pointillé) et l\'autre départ ont leur flèche ' + JSON.stringify(C.w));
  if (!/ok/.test(N['Side control'].c) || /ok/.test(N['Demi-garde'].c)) fail('PC : en vert, les positions où tout finit');
  await p.hover('.pn-r[data-id="o:0"] .pn-b'); await p.waitForTimeout(200);
  if (await p.evaluate(() => [...document.querySelectorAll('.pn-wi.on')].map(g => g.dataset.a + '>' + g.dataset.b).join()) !== 'p:Debout>p:Front headlock') fail('PC : survoler une option allume sa flèche, et elle seule');
  await p.focus('.pn-r[data-id="o:0"] > .pn-b'); await p.keyboard.press('Enter'); await p.waitForTimeout(450);
  if (!await p.locator('.pn-r[data-id="o:0"].open .pn-x').count() || !await p.evaluate(() => document.activeElement?.closest('.pn-r')?.dataset.id === 'o:0' && document.activeElement.getAttribute('aria-expanded') === 'true')) fail('PC : au clavier, l\'option se déplie et garde le focus');
  try { await p.screenshot({path:OUT + '-pc.png'}); } catch {}
  // la position qu'on lit s'allume, et la carte reste à l'écran
  await p.click('.pn-side .pn-nd[data-k="p:Demi-garde"]'); await p.waitForTimeout(900); C = await carte(p);
  if (C.ici.join() !== 'Demi-garde' || C.N['Ta tortue'].t < 0 || C.N['Il a ton dos'].b > 900) fail('PC : la position lue s\'allume dans la carte ' + JSON.stringify(C.ici));
  await p.setViewportSize({width:800, height:900}); await p.waitForTimeout(500);
  if (await p.evaluate(() => document.querySelector('.pn-side').getBoundingClientRect().bottom > document.querySelector('#pn-l').getBoundingClientRect().top + 1 || !!document.querySelector('.pn-gs.deux') || document.documentElement.scrollWidth > 800)) fail('fenêtre rétrécie : la carte au-dessus, une seule colonne');
  await p.context().close();

  // 2. Téléphone : l'ordre de lecture, la taille des boutons, la carte en feuille
  p = await open({...devices['iPhone 13'], viewport:{width:390, height:844}, deviceScaleFactor:1, colorScheme:CS});
  const M = await p.evaluate(() => ({nd:[...document.querySelectorAll('.pn-side .pn-nd')].map(e => e.dataset.k).join(), st:[...document.querySelectorAll('.pn-s')].map(e => e.dataset.id).join(), top:[...document.querySelectorAll('.pn-s')].map(e => e.getBoundingClientRect().top), sw:document.documentElement.scrollWidth, neuf:!!document.querySelector('.pn.neuf'),
    small:[...document.querySelectorAll('#pn button')].filter(b => !b.closest('[inert]') && !b.hidden).map(b => { const r = b.getBoundingClientRect(); return [b.className || b.dataset.act, Math.round(r.width), Math.round(r.height)]; }).filter(x => x[1] < 40 || x[2] < 40),
    sans:[...document.querySelectorAll('#pn button:not([hidden])')].filter(b => !/\S/.test(b.getAttribute('aria-label') || b.innerText)).map(b => b.className)}));
  if (M.nd !== M.st || M.top.some((t, i) => i && t <= M.top[i - 1])) fail('ordre de lecture : ' + JSON.stringify(M));
  if (M.small.length || M.sans.length || M.sw > 390) fail('boutons du plan : ' + JSON.stringify(M));
  if (!M.neuf) fail('à l\'ouverture, la carte se pose');
  await p.click('[data-act="pn-rx"]'); await p.waitForTimeout(250);
  if (await p.locator('.pn.neuf').count()) fail('la carte ne se repose pas à chaque geste');
  await p.click('[data-act="pn-rx"]'); await p.waitForTimeout(250);
  if (await p.evaluate(() => getComputedStyle(document.querySelector('.pn-m')).visibility) !== 'hidden') fail('le bouton de la carte ne se montre que quand elle est hors de l\'écran');
  await p.evaluate(() => { const s = document.querySelector('#scroller'), e = document.querySelector('.pn-s[data-id="p:Demi-garde"]'); s.scrollTop += e.getBoundingClientRect().top + 60; }); await p.waitForTimeout(300);
  await p.click('.pn-s[data-id="p:Demi-garde"] .pn-m'); await p.waitForTimeout(500);
  C = await carte(p, '#pn-mapbox');
  if (Object.keys(C.N).length !== 6 || C.ici.join() !== 'Demi-garde' || touche(C.N) || Object.values(C.N).some(n => n.l < 0 || n.r > 390)) fail('la carte en feuille, avec l\'endroit où l\'on est : ' + JSON.stringify(C));
  try { await p.screenshot({path:OUT + '-feuille.png'}); } catch {}
  await p.click('#pn-mapbox .pn-nd[data-k="p:Front headlock"]'); await p.waitForTimeout(900);
  const V = await p.evaluate(() => ({t:document.querySelector('.pn-s[data-id="p:Front headlock"]').getBoundingClientRect().top, sheet:!!document.querySelector('#pn-mapbox'), ret:document.querySelector('#pn-ret').hidden ? '' : document.querySelector('#pn-ret').innerText.trim()}));
  if (V.t < -4 || V.t > 90 || V.sheet || V.ret !== 'Demi-garde') fail('la feuille mène à la position, avec de quoi revenir : ' + JSON.stringify(V));
  await p.context().close();

  // 3. « Réduire les animations » : tout arrive d'un coup
  p = await open({...devices['iPhone 13'], viewport:{width:390, height:844}, deviceScaleFactor:1, colorScheme:CS, reducedMotion:'reduce'});
  await p.click('.pn-r[data-id="o:0"] > .pn-b'); await p.waitForTimeout(60);
  const A = await p.evaluate(() => [document.querySelectorAll('.pn-r[data-id="o:0"].open .pn-x').length, document.querySelector('#pn').getAnimations({subtree:true}).filter(a => a.playState === 'running').length]);
  if (A[0] !== 1 || A[1]) fail('sans animation : ' + JSON.stringify(A));
  // 3.1.1 : la carte serrée : chaque mot entier, rien ne se touche, une seule pointe par passage commun
  for (const [nom, o] of [['téléphone', {...devices['iPhone 13'], viewport:{width:390, height:844}}], ['petit téléphone', {...devices['iPhone 13'], viewport:{width:320, height:640}}], ['PC', {viewport:{width:1440, height:900}}]]) {
    const q = await open(o); await q.evaluate(() => { state.crf = 'plan-l'; go('jeu'); }); await q.waitForTimeout(400);
    const D = await q.evaluate(() => { const c = document.createElement('canvas').getContext('2d'); c.font = '600 15px Geist, system-ui, sans-serif'; const m = document.querySelector('.pn-map').getBoundingClientRect();
      return {sw:document.documentElement.scrollWidth, nd:[...document.querySelectorAll('.pn-map .pn-nd')].map(e => { const b = e.querySelector('b'), s = e.querySelector('small'), r = e.getBoundingClientRect(); return {n:b.textContent, l:r.left, r:r.right, t:r.top, b:r.bottom, mot:Math.max(...b.textContent.split(' ').map(x => c.measureText(x).width - x.length * .024 * 15)), w:b.clientWidth, coupe:b.scrollHeight > b.clientHeight + 1, petit:s.scrollWidth > e.clientWidth, dehors:r.left < m.left - 1 || r.right > m.right + 1}; }), wi:document.querySelectorAll('.pn-map .pn-wi').length}; });
    if (D.nd.length !== 12 || D.wi !== Object.values(DENSE).flat().length || D.sw > o.viewport.width) fail(nom + ', carte serrée : ' + D.nd.length + ' positions, ' + D.wi + ' flèches, ' + D.sw + ' px');
    D.nd.forEach(z => { if (z.mot > z.w + 1 || z.coupe || z.petit || z.dehors) fail(`${nom}, carte serrée : « ${z.n} » ne tient pas ` + JSON.stringify(z)); }); if (touche(Object.fromEntries(D.nd.map(z => [z.n, z])))) fail(nom + ', carte serrée : deux positions se touchent'); await q.screenshot({path:OUT + '-dense-' + o.viewport.width + '.png'}); await q.context().close(); }
  console.log(errs.length ? errs.join('\n') : 'plan OK'); process.exitCode = errs.length ? 1 : 0; await b.close();
})();
