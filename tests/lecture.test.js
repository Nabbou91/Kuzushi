// 2.133 : lire et apprendre. La raison et l'erreur sous l'étape qu'elles expliquent (« sur »), les étapes à cacher pour les retrouver,
// le fond de lecture (papier, noir) sur les écrans de lecture seulement, l'image du fond à l'arrêt, et la seconde d'une étape dans son extrait.
const { chromium, devices } = require('./pw');
const CS = process.env.CS || 'light', OUT = __dirname + '/shots/' + CS + '-LECTURE';
const course = {id:"c-lec", n:"Passages", a:"Coach Test", dur:600, lang:"anglais", disc:"no-gi", d:"Cours de test.", src:"file",
  ch:[{t:0, n:"Tourner autour : knee cut", pos:"Headquarters", idee:"Passer du côté libre.", vers:"Side control",
    det:[["Plante le genou entre ses jambes", 5], ["Pousse sa tête loin de toi", 12], ["Glisse le genou jusqu'au sol", 18]],
    pourquoi:["Le genou bloque sa hanche", "Il ne peut plus se tourner nulle part"], err:["Ne lève pas les hanches", "Ne lâche pas sa tête"],
    sur:[["Ne lâche pas sa tête", "Pousse sa tête loin de toi"], ["Le genou bloque sa hanche", "Plante le genou entre ses jambes"], ["Une raison disparue", "Pousse sa tête loin de toi"]],
    vus:[["Ta main libre reste au sol", 13, "Pousse sa tête loin de toi"], ["Un détail sans étape", 14, "Une étape disparue"]]},
  {t:60, n:"Leg pin", pos:"Headquarters", idee:"Plaquer sa jambe.", det:[["Plaque sa jambe", 62]], err:["Ne marche pas trop haut"]}]};
const v2 = {v:2, prof:{age:24, height:173, startW:71.4, blockStart:"2026-11-23", weights:{}, courses:[course]}, sessions:{}, meta:{onboarded:true, hideInstall:true}};
(async () => {
  const b = await chromium.launch(), errs = [], fail = m => errs.push('FAIL ' + m);
  const ctx = await b.newContext({ ...devices['iPhone 13'], viewport:{width:390,height:844}, deviceScaleFactor:1, colorScheme:CS, serviceWorkers:'block', timezoneId:'Europe/Paris' });
  await ctx.addInitScript(`sessionStorage.setItem('kz-intro','1'); if (!sessionStorage.getItem('i')) { sessionStorage.setItem('i','1'); localStorage.setItem('kuzushi.v1', ${JSON.stringify(JSON.stringify(v2))}); }`);
  const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errs.push(m.text()); });
  await p.goto((process.env.BASE || 'http://localhost:8791') + '/'); await p.waitForTimeout(800);
  const shot = async n => { try { await p.screenshot({path:OUT + n + '.png', timeout:15000}); } catch {} };
  const sous = () => p.evaluate(() => [...document.querySelectorAll('.fk-stepl>li')].map(li => [...li.querySelectorAll('.fk-sur p')].map(x => x.textContent.trim()).join(' / ')));

  // 1. Le trajet du champ : résultat de Claude → fiche, fichier de cours, cours partagé, fiche corrigée à la main
  const T = await p.evaluate(() => { const l = (id, s, dit) => ({id, s, dit, ens:true}), tr = [l('L1', 10, 'then plant your knee between his legs'), l('L2', 100, 'plant your knee between his legs again'), l('L3', 104, 'because the knee blocks his hip'), l('L4', 160, 'now pin his far leg down'), l('L5', 5, 'pin his far leg down every time')];
    const o = {n:'X', a:'Y', ch:[{t:98, n:'Knee cut', l:[{r:'pos', texte:'Headquarters', ids:'L2'}, {r:'pourquoi', sur:1, texte:'Le genou bloque sa hanche', ids:'L3', cite:'the knee blocks his hip'}, {r:'etape', texte:'Plante le genou entre ses jambes', ids:'L1 L2', cite:'plant your knee between his legs'}, {r:'err', sur:4, texte:'Ne recule pas le genou', ids:'L3', cite:'the knee blocks his hip'},
        {r:'vu', sur:1, s:100, texte:'Ton autre pied reste loin derrière', ids:''}, {r:'vu', sur:1, s:100, texte:'Un deuxième détail sur la même étape', ids:''}]},
      {t:158, n:'Leg pin', l:[{r:'pos', texte:'Headquarters', ids:'L4'}, {r:'etape', texte:'Plaque sa jambe éloignée au sol', ids:'L4 L5', cite:'pin his far leg down'}, {r:'vu', sur:1, s:160, texte:'Ton pied droit est au sol', ids:''}, {r:'vu', sur:1, s:20, texte:'Une seconde sans note', ids:''}]}]};
    const a = gAssemble({tr, dur:200, vu:[{s:100, texte:'x'}, {s:160, texte:'y'}], fa:{0:gFrom3(JSON.parse(JSON.stringify(o)))}, meta:{}}).course, f = courseParse(JSON.stringify(o)).course, r = courseParse(JSON.stringify({kuzushi:'cours', v:1, ...a})).course;
    return {a:a.ch.map(c => [c.t, c.det[0][1], c.sur]), f:f?.ch[0].sur, r:r?.ch[0].sur, V:[a.ch[0].vus, r?.ch[0].vus], F:f?.ch[0].vus?.[0], n:a.ch.map(c => c.det.length), W:a.ch[1].vus || null, ret:(a.ch[1].retire || []).map(z => z[2])}; });
  // 2.134 : le détail vu à l'image suit le même chemin, attaché à son étape (jamais une étape de plus) ; un côté lu à l'image ou une seconde sans note sont retirés
  { const V1 = JSON.stringify([['Ton autre pied reste loin derrière', 100, 'Plante le genou entre ses jambes']]);
    if (JSON.stringify(T.V[0]) !== V1 || JSON.stringify(T.V[1]) !== V1 || JSON.stringify([T.F]) !== V1 || T.n.join() !== '1,1') fail('« vu » se perd ou devient une étape ' + JSON.stringify(T));
    if (T.W || T.ret.length !== 2 || !/gauche ou droite/.test(T.ret.join()) || !/note visuelle/.test(T.ret.join())) fail('« vu » douteux gardé ' + JSON.stringify([T.W, T.ret])); }
  const S1 = JSON.stringify([['Le genou bloque sa hanche', 'Plante le genou entre ses jambes']]);
  if (JSON.stringify(T.a[0][2]) !== S1 || JSON.stringify(T.f) !== S1 || JSON.stringify(T.r) !== S1) fail('« sur » se perd en route ' + JSON.stringify(T));
  if (T.a[0][0] !== 98 || T.a[0][1] !== 100 || T.a[1][0] !== 158 || T.a[1][1] !== 160) fail("la seconde d'une étape sort de son extrait " + JSON.stringify(T.a));

  // 2. La fiche : sous chaque étape ce qui la concerne, le reste dans sa section, rien en double, rien de perdu
  await p.evaluate(() => go('ecole', 'fiche:c-lec:0')); await p.waitForTimeout(500);
  let u = await sous(); const txt = await p.evaluate(() => document.querySelector('.fk-card').textContent);
  if (u.join('|') !== "Pourquoi Le genou bloque sa hanche|À l'image Ta main libre reste au sol / À éviter Ne lâche pas sa tête|") fail('sous les étapes : ' + u.join('|'));
  if (!/nulle part/.test(await p.textContent('.fs-why')) || !/hanches/.test(await p.textContent('.fs-err'))) fail('les lignes générales gardent leur section');
  for (const t of ['Le genou bloque sa hanche', 'Ne lâche pas sa tête', 'nulle part', 'Ne lève pas les hanches']) if (txt.split(t).length !== 2) fail(`« ${t} » affichée ${txt.split(t).length - 1} fois`);
  if (/ :/.test(await p.evaluate(() => document.querySelector('.fk-h2 h1').innerHTML))) fail('titre : espace sécable avant « : »');
  if (await p.evaluate(() => document.documentElement.scrollWidth) > 390) fail('débordement');
  await shot('-fiche');
  // la révision les pose toujours
  if (!await p.evaluate(() => { const v = vidOf('c-lec'); return revAsks({v, c:v.ch[0], i:0}).some(a => /bloque sa hanche/.test(a.a)); })) fail('révision : la raison rattachée est encore demandée');
  // « C'est faux » sur une ligne sous une étape retire la bonne, et les autres restent à leur place
  await p.evaluate(() => fxAsk(document.querySelector('.fk-stepl>li:nth-child(2) .fk-sur p.ko').dataset.fx)); await p.waitForTimeout(150);
  if (!/Ne lâche pas sa tête/.test(await p.textContent('.fx-q'))) fail("« C'est faux » vise une autre ligne");
  await p.click('[data-act="fx-go"]'); await p.waitForTimeout(250); u = await sous();
  if (u.join('|') !== "Pourquoi Le genou bloque sa hanche|À l'image Ta main libre reste au sol|" || !/hanches/.test(await p.textContent('.fs-err'))) fail('après retrait : ' + u.join('|'));

  // 3. Cacher les étapes : un toucher montre l'étape sans lancer la vidéo, puis tout revient ; l'autre fiche n'est pas cachée
  await p.click('[data-act="fk-hide"]'); await p.waitForTimeout(150);
  const vis = () => p.evaluate(() => [...document.querySelectorAll('.fk-stepl>li')].map(li => getComputedStyle(li.querySelector('button>span:nth-child(2)')).color !== 'rgba(0, 0, 0, 0)' && (!li.querySelector('.fk-sur') || getComputedStyle(li.querySelector('.fk-sur')).display !== 'none') ? 1 : 0).join(''));
  if (await vis() !== '000') fail('étapes cachées : ' + await vis());
  await shot('-cache'); await p.click('.fk-stepl>li:nth-child(1) button[data-act="fk-at"]'); await p.waitForTimeout(150);
  if (await vis() !== '100') fail('toucher une étape la montre : ' + await vis());
  await p.evaluate(() => go('ecole', 'fiche:c-lec:1')); await p.waitForTimeout(400); if (await vis() !== '1' || await p.locator('[data-act="fk-hide"]').count()) fail('la fiche suivante doit rester visible, sans bouton pour une seule étape');
  await p.evaluate(() => go('ecole', 'fiche:c-lec:0')); await p.waitForTimeout(400); await p.click('[data-act="fk-hide"]'); await p.waitForTimeout(150); if (await vis() !== '111') fail('« Tout montrer » : ' + await vis());

  // 4. Le fond de lecture : dans Plus, sur les écrans de lecture seulement ; la barre d'état suit puis reprend sa couleur ; tout reste lisible
  const etat = () => p.evaluate(() => ({c:document.documentElement.className.match(/rd-\w+/)?.[0] || '', m:document.querySelector('meta[name=theme-color]').content, a:getComputedStyle(document.getElementById('aura')).visibility, f:getComputedStyle(document.body).backgroundColor}));
  const E0 = await etat();
  await p.evaluate(() => { [...document.querySelectorAll('#view details')].forEach(d => { d.open = true; }); }); await p.click('[data-act="fk-bg"][data-v="1"]'); await p.waitForTimeout(250);
  const contraste = () => p.evaluate(() => { const cv = document.createElement('canvas').getContext('2d', {willReadFrequently:true}), px = c => { cv.clearRect(0, 0, 1, 1); cv.fillStyle = c; cv.fillRect(0, 0, 1, 1); return [...cv.getImageData(0, 0, 1, 1).data]; };
    const lum = c => { const v = c.slice(0, 3).map(x => { x /= 255; return x <= .03928 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4; }); return .2126 * v[0] + .7152 * v[1] + .0722 * v[2]; }, fond = e => { while (e) { const c = px(getComputedStyle(e).backgroundColor); if (c[3] > 240) return c; e = e.parentElement; } return [0, 0, 0]; }, out = [];
    document.querySelectorAll('#view .fk-h2 *,#view .fk-card *,#view .fk-plus *').forEach(e => { if (!e.offsetWidth || ![...e.childNodes].some(n => n.nodeType === 3 && n.nodeValue.trim())) return; const c = px(getComputedStyle(e).color); if (c[3] < 240) return; const a = lum(c), z = lum(fond(e)), r = (Math.max(a, z) + .05) / (Math.min(a, z) + .05); if (r < 4.5) out.push(r.toFixed(1) + ' ' + e.textContent.trim().slice(0, 30)); });
    return out; });
  let E = await etat(), K = await contraste(); if (E.c !== 'rd-papier' || E.m !== '#f7f2e6' || E.a !== 'hidden' || E.f !== 'rgb(241, 234, 219)') fail('papier ' + JSON.stringify(E)); if (K.length) fail('papier, trop pâle : ' + K.join(' | '));
  await shot('-papier'); await p.evaluate(() => { [...document.querySelectorAll('#view details')].forEach(d => { d.open = true; }); }); await p.click('[data-act="fk-bg"][data-v="2"]'); await p.waitForTimeout(250); E = await etat(); K = await contraste();
  if (E.c !== 'rd-noir' || E.m !== '#000000' || E.f !== 'rgb(0, 0, 0)') fail('noir ' + JSON.stringify(E)); if (K.length) fail('noir, trop pâle : ' + K.join(' | ')); await shot('-noir');
  await p.evaluate(() => cardsStart('cours', 'c-lec')); await p.waitForTimeout(300); if ((await etat()).c !== 'rd-noir') fail('les cartes gardent le fond de lecture');
  await p.evaluate(() => go('ecole', 'video:c-lec')); await p.waitForTimeout(300); E = await etat(); if (E.c || E.m !== E0.m || E.a !== E0.a) fail("hors lecture, l'app reprend son fond " + JSON.stringify([E0, E]));
  // 3.0 : de la lecture tout droit vers un autre onglet : la barre d'état prend la couleur de cet onglet, pas un reste du fond noir
  await p.evaluate(() => go('jour')); await p.waitForTimeout(150); const J0 = (await etat()).m; await p.evaluate(() => { P().fkBg = 2; go('ecole', 'fiche:c-lec:0'); }); await p.waitForTimeout(150); if ((await etat()).m !== '#000000') fail('fond noir : barre ' + (await etat()).m);
  await p.evaluate(() => go('jour')); await p.waitForTimeout(150); if ((await etat()).m !== J0) fail("de la lecture au jour, la barre d'état garde une autre couleur " + [(await etat()).m, J0]); await p.evaluate(() => { P().fkBg = 0; go('ecole', 'video:c-lec'); }); await p.waitForTimeout(150);

  // 5. L'image animée du fond s'arrête quand on lit, et repart ailleurs
  const anim = await p.evaluate(() => { const o = [], vid = BGX.vid; BGX.vid = {play:() => { o.push('joue'); return Promise.resolve(); }, pause:() => o.push('pause')};
    const va = s => { o.length = 0; go('ecole', s); return o[o.length - 1]; }, r = [va('fiche:c-lec:0'), va('video:c-lec'), va('cartes'), va(null)]; o.length = 0; const nette = window.bgNet || bgNet; go('jour'); document.body.classList.add('bg-on'); bgPage.k = null; bgPage(); r.push(o[o.length - 1], nette()); document.body.classList.remove('bg-on', 'bg-net'); bgPage.k = null; BGX.vid = vid; return r.join(' '); });
  if (anim !== 'pause pause pause pause joue true') /* 4.0 : l'image n'est nette, et ne bouge, que sur Le jour ; ailleurs il n'en reste que la lueur */ fail('fond animé pendant la lecture : ' + anim);
  console.log(errs.length ? errs.join('\n') : 'lecture OK'); await b.close(); if (errs.length) process.exit(1);
})();
