// 2.137 : le plan (plan.js), ce que plancours, vers et jeu ne regardent pas : sur PC, les positions en colonnes de gauche à droite, sans
// carte l'une sur l'autre ; survoler une option allume son fil ; au clavier, une option se déplie ; sur téléphone, l'ordre de lecture (VoiceOver)
// suit les numéros ; les boutons sont assez grands ; le dessin ne pousse qu'à l'ouverture, et jamais avec « Réduire les animations ».
const { chromium, devices } = require('playwright');
const CS = process.env.CS || 'light', OUT = __dirname + '/shots/' + CS + '-PLAN';
const f = (n, pos, vers, x = {}) => ({t:0, n, pos, vers, det:[['Un geste', 1]], ...x});
/* Un cours inventé : un départ, une branche qui revient en arrière, un autre départ, et une position d'arrivée seule */
const COURSE = {id:'plan-c', n:'Un cours inventé pour le plan', a:'Coach', dur:600, src:'file', lang:'anglais', disc:'no-gi', d:'Un cours.', ch:[
  f('Entrer en single leg', 'Debout', 'Front headlock', {react:["S'il sprawl : passe derrière lui", "S'il te repousse : reviens debout"]}), f('Tirer la garde', 'Debout', 'Demi-garde'),
  f('Prendre le dos', 'Front headlock', 'Il a ton dos'), f('Étrangler', 'Front headlock', 'Fin : soumission (guillotine)'),
  f('Balayer', 'Demi-garde', 'Side control'), f('Se relever', 'Demi-garde', 'Debout'), f('Monter', 'Side control', 'Fin : passage'),
  f('Sortir de la tortue', 'Ta tortue', 'Debout')].map((c, i) => ({...c, t:i * 60}))};
const v1 = {v:1, logs:{}, prof:{age:24, height:173, startW:71.4, blockStart:"2026-11-23", weights:{}, courses:[COURSE]}, meta:{onboarded:true, hideInstall:true}};
(async () => {
  const b = await chromium.launch(), errs = [], fail = m => errs.push('FAIL ' + m);
  const open = async opt => { const ctx = await b.newContext({deviceScaleFactor:1, colorScheme:CS, serviceWorkers:'block', timezoneId:'Europe/Paris', ...opt});
    await ctx.clock.setSystemTime(new Date('2026-12-24T19:00:00+01:00'));
    await ctx.addInitScript(`sessionStorage.setItem('kz-intro','1'); if (!sessionStorage.getItem('i')) { sessionStorage.setItem('i','1'); localStorage.setItem('kuzushi.v1', ${JSON.stringify(JSON.stringify(v1))}); }`);
    const p = await ctx.newPage(); p.setDefaultTimeout(12000); p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errs.push(m.text()); });
    await p.goto((process.env.BASE || 'http://localhost:8791') + '/'); await p.waitForTimeout(700); await p.evaluate(() => { if (typeof BGX !== 'undefined') BGX.hold = true; });
    await p.evaluate(() => { go('jeu'); }); await p.waitForTimeout(300); await p.click('.mj-c[data-k="plan-c"]'); await p.waitForTimeout(500); return p; };

  // 1. PC : des colonnes, dans le sens du combat
  let p = await open({viewport:{width:1440, height:900}});
  const G = await p.evaluate(() => { const L = document.querySelector('#pn-l'), S = [...L.querySelectorAll('.pn-s')].map(e => { const r = e.getBoundingClientRect(); return {n:e.querySelector('.pn-hb b').textContent, id:e.dataset.id, l:r.left, r:r.right, t:r.top, b:r.bottom}; });
    return {S, grid:getComputedStyle(L).display, side:document.querySelector('.tabbar').getBoundingClientRect().right, sw:document.documentElement.scrollWidth, w:[...L.querySelectorAll('.pn-wi')].map(g => [g.dataset.a, g.dataset.b]), dock:getComputedStyle(document.querySelector('#pn-dock')).display}; });
  const X = Object.fromEntries(G.S.map(s => [s.n, s]));
  if (G.grid !== 'grid' || G.dock !== 'none' || G.sw > 1440 || G.S.some(s => s.l < G.side)) fail('PC : les colonnes ' + JSON.stringify(G));
  if (G.S.some((a, i) => G.S.some((c, j) => i < j && a.l < c.r - 1 && c.l < a.r - 1 && a.t < c.b - 1 && c.t < a.b - 1))) fail('PC : des positions se chevauchent');
  if (!(X['Debout'].l < X['Front headlock'].l && X['Front headlock'].l < X['Il a ton dos'].l && X['Demi-garde'].l < X['Side control'].l && X['Ta tortue'].l <= X['Debout'].l)) fail('PC : de gauche à droite ' + JSON.stringify(G.S.map(s => [s.n, Math.round(s.l)])));
  if (!G.w.some(w => w[0] === 'p:Demi-garde' && w[1] === 'p:Debout') || !G.w.some(w => w[0] === 'p:Ta tortue')) fail('PC : le retour en arrière et l\'autre départ ont leur fil ' + JSON.stringify(G.w));
  await p.hover('.pn-r[data-id="o:0"] .pn-b'); await p.waitForTimeout(200);
  if (await p.evaluate(() => [...document.querySelectorAll('.pn-wi.on')].map(g => g.dataset.r).join()) !== 'o:0') fail('PC : survoler une option allume son fil, et lui seul');
  await p.focus('.pn-r[data-id="o:0"] > .pn-b'); await p.keyboard.press('Enter'); await p.waitForTimeout(450);
  if (!await p.locator('.pn-r[data-id="o:0"].open .pn-x').count() || !await p.evaluate(() => document.activeElement?.closest('.pn-r')?.dataset.id === 'o:0' && document.activeElement.getAttribute('aria-expanded') === 'true')) fail('PC : au clavier, l\'option se déplie et garde le focus');
  /* sous une réaction, l'arrivée de la réponse a son fil aussi (« reviens debout ») ; ici, juste vérifier que les fils suivent la carte agrandie */
  const F = await p.evaluate(() => { const g = document.querySelector('.pn-wi[data-r="o:1"] path'), b = document.querySelector('.pn-r[data-id="o:1"] .pn-p i').getBoundingClientRect(), L = document.querySelector('#pn-l').getBoundingClientRect(); return Math.abs(+/^M[\d.]+,([\d.]+)/.exec(g.getAttribute('d'))[1] - (b.top + b.height / 2 - L.top)); });
  if (F > 2) fail('PC : les fils suivent quand une ligne se déplie : ' + F);
  try { await p.screenshot({path:OUT + '-pc.png'}); } catch {}
  await p.setViewportSize({width:800, height:900}); await p.waitForTimeout(500);
  if (await p.evaluate(() => getComputedStyle(document.querySelector('#pn-l')).display === 'grid' || document.querySelectorAll('.pn-col').length !== 1 || document.documentElement.scrollWidth > 800)) fail('fenêtre rétrécie : une seule colonne');
  await p.context().close();

  // 2. Téléphone : l'ordre de lecture, la taille des boutons, le dessin qui ne pousse qu'à l'ouverture
  p = await open({...devices['iPhone 13'], viewport:{width:390, height:844}, deviceScaleFactor:1, colorScheme:CS});
  const M = await p.evaluate(() => ({ord:[...document.querySelectorAll('.pn-s .pn-o')].map(e => +e.textContent), top:[...document.querySelectorAll('.pn-s')].map(e => e.getBoundingClientRect().top), sw:document.documentElement.scrollWidth, neuf:!!document.querySelector('.pn-art.neuf'),
    small:[...document.querySelectorAll('#pn button')].filter(b => !b.closest('[inert]') && !b.matches('.mini')).map(b => { const r = b.getBoundingClientRect(); return [b.className || b.dataset.act, Math.round(r.width), Math.round(r.height)]; }).filter(x => x[1] < 40 || x[2] < 40),
    lab:[...document.querySelectorAll('#pn .pn-p, #pn .pa-b')].every(b => /\S/.test(b.getAttribute('aria-label') || ''))}));
  if (M.ord.some((n, i) => n !== i + 1) || M.top.some((t, i) => i && t <= M.top[i - 1])) fail('ordre de lecture : ' + JSON.stringify(M));
  if (M.small.length || !M.lab || M.sw > 390) fail('boutons du plan : ' + JSON.stringify(M));
  if (!M.neuf) fail('à l\'ouverture, le dessin pousse');
  await p.click('[data-act="pn-all"]'); await p.waitForTimeout(250);
  if (await p.locator('.pn-art.neuf').count()) fail('le dessin ne repousse pas à chaque geste');
  const H = await p.evaluate(() => { const L = document.querySelector('#pn-l').getBoundingClientRect(); return [Math.round(L.height), document.querySelectorAll('.pn-s.fold').length, [...document.querySelectorAll('.pn-s .pn-hb b')].some(b => b.scrollWidth > b.clientWidth + 1)]; });
  if (H[1] !== 6 || H[0] > 700 || H[2]) fail('tout replié : ' + JSON.stringify(H));
  try { await p.screenshot({path:OUT + '-replie.png', fullPage:true}); } catch {}
  // une position repliée montre encore où elle mène ; y aller la déplie
  await p.click('.pn-s[data-id="p:Debout"] .pn-h .pn-p[data-k="p:Front headlock"]'); await p.waitForTimeout(700);
  if (await p.locator('.pn-s[data-id="p:Front headlock"].fold').count()) fail('aller à une position repliée la déplie');
  await p.context().close();

  // 3. « Réduire les animations » : tout arrive d'un coup
  p = await open({...devices['iPhone 13'], viewport:{width:390, height:844}, deviceScaleFactor:1, colorScheme:CS, reducedMotion:'reduce'});
  await p.click('.pn-r[data-id="o:0"] > .pn-b'); await p.waitForTimeout(60);
  const A = await p.evaluate(() => [document.querySelectorAll('.pn-r[data-id="o:0"].open .pn-x').length, document.querySelector('#pn').getAnimations({subtree:true}).filter(a => a.playState === 'running').length]);
  if (A[0] !== 1 || A[1]) fail('sans animation : ' + JSON.stringify(A));
  console.log(errs.length ? errs.join('\n') : 'plan OK'); process.exitCode = errs.length ? 1 : 0; await b.close();
})();
