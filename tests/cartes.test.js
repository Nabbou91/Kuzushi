// 2.121 : réviser longtemps. Les cartes (toutes les fiches, même pas encore travaillées, question puis réponse),
// le quiz sans exercice (plus de « NaN % »), le nom de l'instructeur nettoyé, et la fiche qui laisse la place à la lecture
// (pas de barre d'onglets, vidéo réduite quand on descend).
const { chromium, devices } = require('./pw');
const CS = process.env.CS || 'light', OUT = __dirname + '/shots/' + CS + '-CARTES';
const v1 = {v:1, logs:{}, prof:{age:24, height:173, startW:71.4, blockStart:"2026-11-23", weights:{}}, meta:{onboarded:true, hideInstall:true}};
const det = n => Array.from({length:n}, (_, j) => [`Étape ${j + 1} du passage, avec assez de mots pour une vraie ligne`, 20 + j * 5]);
const COURSE = {id:"cartes-c", n:"Passer la garde", a:"Coach Test (analyse vidéo)", dur:600, lang:"anglais", src:"file", d:"Un cours.",
  ch:Array.from({length:8}, (_, i) => ({t:i * 60, n:`Technique ${i + 1}`, pos:"Garde ouverte adverse", idee:`Passer la garde de la façon ${i + 1}.`, det:det(4),
    err:["Ne recule pas la tête", "Garde les coudes serrés"], pourquoi:["Ses hanches restent bloquées"], ...(i === 7 ? {pos:undefined} : {})}))};
(async () => {
  const b = await chromium.launch(), errs = [], fail = m => errs.push('FAIL ' + m);
  const ctx = await b.newContext({ ...devices['iPhone 13'], viewport:{width:390,height:844}, deviceScaleFactor:1, colorScheme:CS, serviceWorkers:'block', timezoneId:'Europe/Paris' });
  await ctx.clock.setSystemTime(new Date('2026-12-18T19:00:00+01:00'));
  await ctx.addInitScript(`sessionStorage.setItem('kz-intro','1'); if (!sessionStorage.getItem('i')) { sessionStorage.setItem('i','1'); localStorage.setItem('kuzushi.v1', ${JSON.stringify(JSON.stringify(v1))}); }`);
  const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errs.push(m.text()); });
  await p.goto((process.env.BASE || 'http://localhost:8791') + '/'); await p.waitForTimeout(700);
  await p.evaluate(() => { if (typeof BGX !== 'undefined') BGX.hold = true; });
  const shot = async n => { try { await p.screenshot({path:OUT + n + '.png', timeout:15000}); } catch {} };
  const ov = async w => { if (await p.evaluate(() => document.documentElement.scrollWidth) > 390) errs.push('OVERFLOW ' + w); };
  await p.evaluate(c => { courseSave(c); vSync(); go('ecole'); }, COURSE); await p.waitForTimeout(400);

  // 1. L'accueil propose les cartes, et le nom de l'instructeur est propre
  const home = await p.evaluate(() => document.querySelector('#view').innerText);
  if (!/En cartes/.test(home) || await p.locator('#view .cd-entries [data-act="cards"]').count() !== 1) fail('accueil : entrée « En cartes »');
  if (/analyse vidéo/.test(home) || !/Coach Test/.test(home)) fail('auteur nettoyé : ' + home.slice(0, 400));
  if (await p.evaluate(() => [vAuthor({a:"Instructeur non nommé"}), vAuthor({a:"Inconnu"}), vAuthor({a:"Joseph Chen (analyse vidéo)"})].join('|')) !== '||Joseph Chen') fail('vAuthor');
  await ov('accueil');

  // 2. Une série de cartes sur des fiches jamais travaillées : question, réponse, note ; la note entre dans la révision espacée
  await p.click('[data-act="cards"][data-k="tout"]'); await p.waitForTimeout(300);
  const C0 = await p.evaluate(() => ({n:state.cards?.items.length, q:document.querySelector('.cd-q')?.textContent || '', a:!!document.querySelector('.cd-a')}));
  if (C0.n !== 8 || !C0.q || C0.a) fail('cartes : début ' + JSON.stringify(C0));
  await shot('-question'); await ov('carte');
  await p.click('[data-act="cd-show"]'); await p.waitForTimeout(200);
  if (!await p.locator('.cd-a').count() || !await p.locator('[data-act="cd-grade"]').count()) fail('cartes : la réponse et les deux notes');
  await shot('-reponse');
  for (let j = 0; j < 8; j++) { const g = j % 2 ? 2 : 0; const sh = await p.$('[data-act="cd-show"]'); if (sh) await sh.click(); await p.waitForTimeout(60); await p.click(`[data-act="cd-grade"][data-v="${g}"]`); await p.waitForTimeout(60); }
  // 2.133 : les quatre ratées reviennent dans la même série ; leur deuxième réponse ne change ni la suite ni le compte
  const re = await p.evaluate(() => ({t:document.querySelector('.cd-top')?.innerText || '', n:state.cards.items.length, sr:JSON.stringify(allFiches().map(z => vk(z.k).sr))}));
  if (!/encore une fois/.test(re.t) || re.n !== 12) fail('cartes ratées à revoir dans la série : ' + JSON.stringify([re.t, re.n]));
  for (let j = 0; j < 4; j++) { await p.click('[data-act="cd-show"]'); await p.waitForTimeout(60); await p.click('[data-act="cd-grade"][data-v="2"]'); await p.waitForTimeout(60); }
  if (await p.evaluate(() => JSON.stringify(allFiches().map(z => vk(z.k).sr))) !== re.sr) fail('la deuxième réponse ne doit pas changer la révision espacée');
  const end = await p.evaluate(() => ({t:document.querySelector('#view').innerText, sr:allFiches().filter(z => vk(z.k).sr).length}));
  if (!/Série terminée/.test(end.t) || !/4 sur 8/.test(end.t) || !/cartes sues/.test(end.t) || !/À revoir/.test(end.t) || end.sr !== 8) fail('cartes : fin ' + end.t.slice(0, 200) + ' sr=' + end.sr);
  await shot('-fin');
  // 2.133 : une révision sur deux demande les étapes, numérotées ; entre deux, chaque autre question passe à son tour (jamais au hasard)
  const tour = await p.evaluate(() => { const z = allFiches().find(z => z.v.id === 'cartes-c'), sr = vk(z.k).sr, n0 = sr.n, o = []; for (let n = 0; n < 8; n++) { sr.n = n; o.push(revAskNext(z)); } sr.n = n0; return {st:o.map(q => q.st ? 1 : 0).join(''), autres:new Set(o.filter(q => !q.st).map(q => q.q)).size, q:o[0].q, li:(o[0].a.match(/<li>/g) || []).length, meme:revAskNext(z).q === revAskNext(z).q}; });
  if (tour.st !== '10101010' || tour.autres < 3 || !/les 4 étapes .* dans l'ordre/.test(tour.q) || tour.li !== 4 || !tour.meme) fail('tour des questions ' + JSON.stringify(tour));
  // depuis le cours : seulement ses fiches
  await p.evaluate(() => go('ecole', 'video:cartes-c')); await p.waitForTimeout(300);
  await p.click('[data-act="cards"][data-k="cours"]'); await p.waitForTimeout(300);
  if (await p.evaluate(() => state.cards.scope + '|' + state.cards.items.every(x => x.vid === 'cartes-c')) !== 'cours|true') fail('cartes du cours');

  // 3. Un quiz sans exercice le dit (plus de « NaN % · Sans faute »)
  await p.evaluate(() => { state.qz = {items:[], at:0, res:[], scope:'tout'}; go('ecole', 'quiz'); }); await p.waitForTimeout(300);
  const qz = await p.evaluate(() => document.querySelector('#view').innerText);
  if (/NaN/.test(qz) || !/Pas d'exercice ici/.test(qz)) fail('quiz vide : ' + qz.slice(0, 200));

  // 4. Une fiche : pas de barre d'onglets ; en descendant, la vidéo se réduit et l'espace de lecture grandit
  await p.evaluate(() => go('ecole', 'fiche:cartes-c:2')); await p.waitForTimeout(500); await p.evaluate(() => document.body.classList.add('studying'));
  if (await p.evaluate(() => getComputedStyle(document.querySelector('.tabbar')).display) !== 'none') fail('fiche : la barre d\'onglets laisse la place');
  await p.evaluate(() => { const d = document.createElement('div'); d.id = 'vstudy'; d.className = 'vstudy'; d.innerHTML = '<div class="vs-media"><video></video></div><div class="vs-acts"><button>x</button></div>'; document.body.appendChild(d); vsMiniBind(); vsPad(); });
  const h0 = await p.evaluate(() => document.getElementById('vstudy').offsetHeight);
  await p.evaluate(() => { document.getElementById('scroller').scrollTop = 600; }); await p.waitForTimeout(300);
  const h1 = await p.evaluate(() => ({mini:document.body.classList.contains('vs-mini'), h:document.getElementById('vstudy').offsetHeight, v:getComputedStyle(document.documentElement).getPropertyValue('--vs-h')}));
  if (!h1.mini || !(h1.h < h0) || parseFloat(h1.v) !== h0) fail('vidéo réduite en lisant (2.127 : la place reste celle du grand lecteur) : ' + h0 + ' → ' + JSON.stringify(h1));
  await p.evaluate(() => { document.getElementById('scroller').scrollTop = 0; }); await p.waitForTimeout(300);
  if (await p.evaluate(() => document.body.classList.contains('vs-mini'))) fail('en haut, la vidéo reprend sa taille');

  await b.close();
  console.log(errs.length ? errs.join('\n') : 'cartes OK'); process.exitCode = errs.length ? 1 : 0;
})();
