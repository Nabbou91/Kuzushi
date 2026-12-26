// 4.0, 4.1 : le cadran de la semaine (un segment par séance, une lune qui se remplit), les plaques des cours et leur affiche, le fond d'écran en lueur, et le bas de l'écran.
// Ce qui se compte ici, c'est ce que le dessin affirme : autant de segments allumés que de choses faites, jamais un de plus.
const { chromium, devices } = require('./pw');
const CS = process.env.CS || 'light', OUT = __dirname + '/shots/' + CS + '-CAD';
const v1 = {v:1, logs:{}, prof:{name:'Léa', age:24, height:173, startW:71.4, blockStart:"2026-11-23", weights:{}}, meta:{onboarded:true, hideInstall:true, neuf:'4.0'}};
const cours = (id, n, a, nf, nc) => ({id, n, a, yt:'yt_' + id.replace(/\W/g, ''), dur:nf * 60, disc:'no-gi', lang:'fr', ch:Array.from({length:nf}, (_, i) => ({n:`Geste ${i + 1}`, t:i * 60, e:i * 60 + 50, chap:'Partie ' + (1 + Math.floor(i * nc / nf)), pos:'Stack', idee:'Passer', det:[['Prends la cheville', i * 60 + 5], ['Avance la hanche', i * 60 + 20]]}))});
(async () => {
  const b = await chromium.launch(), errs = [], fail = m => errs.push('FAIL ' + m);
  const ctx = await b.newContext({...devices['iPhone 13'], viewport:{width:390, height:844}, deviceScaleFactor:1, colorScheme:CS, serviceWorkers:'block', timezoneId:'Europe/Paris', reducedMotion:'reduce'});
  await ctx.clock.setSystemTime(new Date('2026-12-23T17:00:00+01:00')); await ctx.route(/youtube|ytimg|githubusercontent|api\.github/, r => r.abort());
  await ctx.addInitScript(`sessionStorage.setItem('kz-intro','1'); if (!sessionStorage.getItem('i')) { sessionStorage.setItem('i','1'); localStorage.setItem('kuzushi.v1', ${JSON.stringify(JSON.stringify(v1))}); }`);
  const p = await ctx.newPage(); p.setDefaultTimeout(10000); p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error' && !/Failed to load|ERR_FAILED/.test(m.text())) errs.push(m.text()); });
  await p.goto((process.env.BASE || 'http://localhost:8791') + '/'); await p.waitForTimeout(700); const J = (f, a) => p.evaluate(f, a), w = ms => p.waitForTimeout(ms);
  const cad = s => J(s => { const q = x => document.querySelectorAll(s + ' .an ' + x).length; return {lu:q('.lu'), ai:q('.ai'), et:q('.et')}; }, s);

  /* noter une séance comme l'app le fait : une séance de salle n'est finie que si chaque exercice l'est */
  await J(() => { window.fait = (s, d) => { const l = {kind:s.id, date:d, done:true, rpe:6, minutes:60, sets:{}}; if (s.type === 'salle') exsToday(s, l).forEach(e => { l.sets[e.k] = Array.from({length:e.s || 3}, () => ({kg:60, r:5, rir:2, done:true, t:Date.now()})); }); DB.logs[d + '_' + s.id] = l; }; });
  const sem = () => J(() => { const W = semWeek(); return {plan:W.plan, ok:W.ok}; });

  // 1. la semaine : autant de segments que de séances, une aiguille, et l'or seulement quand tout est fait
  let W = await sem(), C = await cad('.rond'); if (W.ok || C.lu || C.ai !== 1 || C.ai + C.et !== W.plan) fail('une semaine vide ' + JSON.stringify([W, C]));
  await J(() => { const t = today(); semWeek().days.filter(d => d.d < t).forEach(d => d.R.forEach(({s}) => fait(s, d.d))); persist(); render(); }); await w(150);
  W = await sem(); C = await cad('.rond'); if (W.ok < 3 || C.lu !== W.ok || C.ai !== 1 || C.lu + C.ai + C.et !== W.plan) fail('après deux jours ' + JSON.stringify([W, C]));
  const dit = async () => (await p.textContent('.daybtn small')).replace(/\s+/g, ' '), part = () => J(() => +document.querySelector('.rond .rd-l').dataset.p);
  if (await dit() !== `${W.ok} séances sur ${W.plan} cette semaine` || Math.abs(await part() - W.ok / W.plan) > .001) fail('la lune ou sa légende ne suit pas ' + await dit() + ' ' + await part());
  // la séance qui vient se touche, son nom tient à côté de l'œuvre et ne touche pas la lune ; la lune, elle, ouvre la semaine
  const N = await J(() => { const r = document.querySelector('.rond'), h = document.querySelector('.hero-s>.hs-head'), n = h.querySelector('.rd-n'), a = r.getBoundingClientRect(), z = n.getBoundingClientRect(); return {t:h.tagName + r.tagName, sous:z.top > a.bottom || z.right < a.left, large:z.right <= 390, coupe:n.scrollWidth > n.clientWidth + 1, ouvre:h.dataset.act, va:r.dataset.tab, dit:r.getAttribute('aria-label')}; }); if (N.t !== 'BUTTONBUTTON' || !N.sous || !N.large || N.coupe || N.ouvre !== 'open' || N.va !== 'seances' || !/faites? sur/.test(N.dit)) fail('le nom de la séance ' + JSON.stringify(N));
  // tout est fait aujourd'hui : la page le dit, il n'y a plus rien à toucher, et la lune a grandi sans être pleine
  await J(() => { idsOn(today()).map(S).concat(DB.order.map(S).filter(s => s && daily(s.id))).forEach(s => fait(s, today())); persist(); render(); }); await w(150);
  const G = await J(() => { const t = document.querySelector('.hero-s>.hs-head'); return {t:t?.tagName, texte:(t?.innerText || '').replace(/\s+/g, ' '), or:!!document.querySelector('.rond.or')}; });
  W = await sem(); C = await cad('.rond'); if (G.t !== 'DIV' || !/C'est fait/.test(G.texte) || G.or || C.lu !== W.ok || W.ok >= W.plan || Math.abs(await part() - W.ok / W.plan) > .001) fail('la journée finie ' + JSON.stringify([G, W, C])); await p.screenshot({path:OUT + '1-fait.png'});
  // dimanche soir, tout est fait : l'or
  await ctx.clock.setSystemTime(new Date('2026-12-27T21:00:00+01:00')); await J(() => { semWeek().days.forEach(d => d.R.forEach(({s}) => fait(s, d.d))); DB.order.map(S).filter(s => s && daily(s.id)).forEach(s => fait(s, today())); persist(); go('jour'); render(); }); await w(150);
  W = await sem(); C = await cad('.rond'); if (W.ok !== W.plan || C.lu !== W.plan || C.ai || C.et || !await p.locator('.rond.or .rd-l').count() || await part() !== 1 || await dit() !== 'Semaine complète') fail('semaine complète : pas en or ' + JSON.stringify([W, C])); await p.screenshot({path:OUT + '2-or.png'});

  // 2. un repos : soixante segments qui s'éteignent, le rouge à la fin seulement
  const R = await J(() => { const h = document.createElement('div'); h.innerHTML = `<div class="cdr">${anneau('t', 1, {vif:1, or:false})}</div>`; document.body.append(h); const n = () => [h.querySelectorAll('.lu').length, h.querySelector('.cdr').classList.contains('bientot')], o = []; for (const s of [90, 45, 11, 9, 1, 0]) { cdTour(h, s, 90); o.push(n().join()); } h.remove(); return o.join(' '); });
  if (R !== '60,false 30,false 8,false 6,true 1,true 0,true') fail('le compte à rebours ' + R);

  // 3. les plaques : une affiche par cours, une teinte qui ne change plus, un trait à la bonne avancée
  await J(L => { L.forEach(v => { (P().courses ||= []).push(v); }); if (typeof vSync === 'function') vSync(); vkSet(fkey(vidOf('c-a'), 0), {st:'cours', seen:today()}); vkSet(fkey(vidOf('c-a'), 1), {st:'maitrise', seen:today()}); persist(); go('ecole'); }, [cours('c-a', 'Le passage', 'Dorian Olivarez', 12, 3), cours('c-b', 'La lutte', 'Sergueï Beloglazov', 80, 7), cours('c-c', 'La garde', 'Lachlan Giles', 9, 1)]); await w(300);
  const D = await J(() => ({gd:[...document.querySelectorAll('.cv-c .cv-im')].map(e => e.getAttribute('src')), cv:[...document.querySelectorAll('.cv-c .cvz')].map(e => getComputedStyle(e).getPropertyValue('--cv').trim()), img:document.querySelectorAll('.cv-c img:not(.cv-im)').length, a:vidOf('c-a') && cvProg(vidOf('c-a')), dep:[...document.querySelectorAll('.cvz b')].some(e => e.getBoundingClientRect().right > e.closest('.cvz').getBoundingClientRect().right)}));
  if (new Set(D.gd).size !== 3 || D.gd.length !== 3 || new Set(D.cv).size !== D.cv.length || D.img || D.dep) fail('les plaques ' + JSON.stringify(D));
  const seg = await J(() => [...document.querySelectorAll('.cv-c')].map(e => [e.dataset.sub, parseFloat(e.querySelector('.cv-av')?.style.getPropertyValue('--p')) || 0]).join()); if (seg !== 'video:c-a,16.7,video:c-b,0,video:c-c,0' || D.a.seen !== 2) fail(`l'avancée sur les plaques : ${seg}`);
  // la bibliothèque répond après l'affichage de la page : les cours des amis ont leur affiche eux aussi, et leur teinte n'écrit rien
  const AM = await J(async () => { const av = JSON.stringify(P().pig); bibState.list = [{id:'zz1', n:'Cours d\'un ami', a:'Quelqu\'un', nf:9, by:'Ami'}, {id:'zz2', n:'Un autre', a:'Une autre', nf:4, by:'Ami'}]; cvAmisFill(); await new Promise(r => setTimeout(r, 400)); return {n:document.querySelectorAll('#ec-amis .cvz').length, gd:document.querySelectorAll('#ec-amis .cv-im').length, pig:JSON.stringify(P().pig) === av}; }); if (AM.n !== 2 || AM.gd !== 2 || !AM.pig) fail('les cours des amis : ' + JSON.stringify(AM));
  const T0 = await J(() => JSON.stringify(P().pig)); await J(() => flush()); await p.reload(); await w(700); if (await J(() => { go('ecole'); return JSON.stringify(P().pig); }) !== T0) fail('les teintes changent après rechargement');
  // un grand cours : 80 fiches, mais soixante segments au plus, et jamais plein avant la fin
  const K = await J(() => { const h = document.createElement('div'); h.innerHTML = anneau('x', 79 / 80, {n:80, vif:1}) + anneau('y', 1 / 80, {n:80, vif:1}) + anneau('z', 1, {n:80, vif:1}); return [...h.children].map(e => e.querySelectorAll('.lu').length + '/' + e.querySelectorAll('path:not(.mn)').length + (e.classList.contains('or') ? ' or' : '')).join(); }); if (K !== '59/60,1/60,60/60 or') fail('grand cours : ' + K);

  // la mémoire des gravures est bornée : soixante grandes plaques tracées à la suite n'en gardent qu'une partie, et la dernière est là
  const ME = await J(() => { const h = document.createElement('div'); h.style.cssText = 'position:fixed;left:0;top:0;width:390px;height:300px'; document.body.append(h); for (let i = 0; i < 60; i++) { h.innerHTML = gravure({m:6 + i % 9, ph:.2 + i * .01, dr:12}); gvPose(h.firstChild); } const ok = !!h.querySelector('canvas'), s = [...CAD.gv.values()].reduce((a, c) => a + c.width * c.height, 0); h.remove(); return {ok, s, px:CAD.px, n:CAD.gv.size}; }); if (!ME.ok || ME.s !== ME.px || ME.px > 15.2e6 || ME.n < 3) fail('mémoire des gravures : ' + JSON.stringify(ME));

  // 4. le bas de l'écran : la barre s'efface quand les réponses y sont, et l'onglet ouvert est toujours celui qui est marqué
  await J(() => cardsStart('cours', 'c-a')); await w(150); if (await J(() => document.querySelector('.tabbar').offsetHeight)) fail('cartes : la barre reste sous les réponses'); const bas = await J(() => { const r = document.querySelector('.cd-bas .btn').getBoundingClientRect(); return innerHeight - r.bottom; }); if (bas < 0 || bas > 60) fail('« Voir la réponse » pas en bas : ' + bas);
  await J(() => go('nutrition')); await w(200); const B = await J(() => { const a = document.querySelector('.tb-pill').getBoundingClientRect(), z = document.querySelector('.tabbar button[aria-current="page"]').getBoundingClientRect(); return {tab:document.querySelector('.tabbar button[aria-current="page"]').dataset.tab, dx:Math.abs(a.left - z.left), dw:Math.abs(a.width - z.width), h:Math.min(...[...document.querySelectorAll('.tabbar button')].map(e => e.offsetHeight))}; }); if (B.tab !== 'nutrition' || B.dx > 1.5 || B.dw > 1.5 || B.h < 44) fail('la barre du bas ' + JSON.stringify(B));

  // un iPad couché (large, mais au doigt) a le menu à gauche : la pastille y est sur le bon mot, pas sur « Tako »
  await p.setViewportSize({width:1024, height:768}); await w(500); const IP = await J(() => { const a = document.querySelector('.tb-pill').getBoundingClientRect(), z = document.querySelector('.tabbar button[aria-current="page"]').getBoundingClientRect(); return [Math.abs(a.top - z.top), Math.abs(a.left - z.left), PC()]; }); if (IP[0] > 1.5 || IP[1] > 1.5 || IP[2]) fail('iPad couché, le menu ' + JSON.stringify(IP)); await p.setViewportSize({width:390, height:844}); await w(400);

  // 5. le fond d'écran : net sur Le jour, une lueur ailleurs
  await J(() => { bgSave({...bgPrefs(), id:'pagode'}); bgMount(); go('jour'); }); await p.waitForFunction(() => document.querySelector('#aura .bgf'), null, {timeout:8000}).catch(() => fail('pas de lueur calculée'));
  const vu = () => J(() => ({net:document.body.classList.contains('bg-net'), img:getComputedStyle(document.querySelector('#aura .bgc')).visibility, lueur:getComputedStyle(document.querySelector('#aura .bgf')).visibility, top:document.querySelector('meta[name="theme-color"]').content}));
  const N1 = await vu(); await J(() => go('seances')); await w(150); const N2 = await vu(); await J(() => go('jour')); await w(150); const N3 = await vu();
  if (!N1.net || N1.img !== 'visible' || N1.lueur !== 'hidden' || N2.net || N2.img !== 'hidden' || N2.lueur !== 'visible' || !N3.net || N1.top === N2.top) fail('le fond ' + JSON.stringify([N1, N2, N3]));
  console.log(errs.length ? errs.join('\n') : 'cadran OK'); process.exitCode = errs.length ? 1 : 0; await b.close();
})();
