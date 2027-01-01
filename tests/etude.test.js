// Étude d'une fiche : extrait en boucle au-dessus de la fiche, boucle coupée, vidéo entière, image, statut, maîtrise, note, favori, navigation
const { chromium, devices } = require('./pw');
const CS = process.env.CS || 'light', OUT = __dirname + '/shots/' + CS + '-E';
const v1 = {v:1, logs:{}, prof:{age:24, height:173, startW:71.4, blockStart:"2026-11-23", weights:{}}, meta:{onboarded:true, hideInstall:true}};
/* Une vidéo de test de 60 s, trois fiches : 0 s, 10 s, 20 s. La deuxième a un extrait réglé à 10–13 s. */
const CLIP = `VIDEOS.push({id:"clip", n:"Clip de test", a:"Test", src:"file", dur:60, lang:"test", d:"Vidéo de test.", ch:[
  {t:0, n:"Entrée", pos:"Debout", idee:"Entrer.", det:[["Premier détail", 2]], err:["Tête haute"], test:"Entrer"},
  {t:10, n:"Passage", pos:"Assis en face", idee:"Passer.", det:[["Contrôle des chevilles", 11], ["Angle", 12]], ctrl:["Hanches basses"], test:"Passer"},
  {t:20, n:"Finition", pos:"Côté", idee:"Finir.", det:[["Fin", 22]], test:"Finir"}]});`;
(async () => {
  const b = await chromium.launch({args:['--autoplay-policy=no-user-gesture-required']}), errs = [], fail = m => errs.push('FAIL ' + m);
  const ctx = await b.newContext({ ...devices['iPhone 13'], viewport:{width:390,height:844}, deviceScaleFactor:1, colorScheme:CS, serviceWorkers:'block', timezoneId:'Europe/Paris' });
  await ctx.addInitScript(`sessionStorage.setItem('kz-intro','1'); if (!sessionStorage.getItem('i')) { sessionStorage.setItem('i','1'); localStorage.setItem('kuzushi.v1', ${JSON.stringify(JSON.stringify(v1))}); }`);
  await ctx.addInitScript(`addEventListener('DOMContentLoaded', () => { ${CLIP} });`);
  const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  const ov = async n => { const sw = await p.evaluate(() => document.documentElement.scrollWidth); if (sw > 390) errs.push('OVERFLOW ' + n); };
  const shot = async (o, el) => { try { await (el ? p.locator(el).screenshot({...o, timeout:15000}) : p.screenshot({...o, timeout:15000})); } catch (e) { console.log('capture ignorée'); } };
  await p.goto((process.env.BASE || 'http://localhost:8791') + '/'); await p.waitForTimeout(600);
  await p.evaluate(() => { if (typeof BGX !== 'undefined') BGX.hold = true; });
  // le fichier, choisi une fois depuis la liste des fiches
  await p.evaluate(() => go("seances", "video:clip")); await p.waitForTimeout(300);
  await p.locator('input[data-vfile="clip"]').setInputFiles(__dirname + '/clip-test.webm'); await p.waitForTimeout(1200);
  // 2.68.1 : une seule image pour le cours (la première fiche), jamais vide ; chaque fiche de la liste l'affiche, avec son numéro
  await p.waitForTimeout(2500);
  const A = await p.evaluate(async () => { const out = []; for (const k of ["clip/entree", "clip/passage", "clip/finition"]) { const b = await VDB.get(k, "cap"); out.push(b ? b.size : 0); } return out; });
  console.log('images auto', JSON.stringify(A)); if (A[0] < 1500 || A[1] || A[2]) fail('une seule image pour le cours : ' + JSON.stringify(A));
  // 2.108 : l'image du cours une seule fois en haut ; la liste montre le numéro de chaque fiche
  /* 4.0, 4.1 : en haut, la plaque du cours (son affiche, son avancée), jamais une vignette */ if (await p.locator('.cv-hero .an').count() !== 1 || await p.locator('.cv-hero img:not(.cv-im)').count() || await p.locator('.vrow .vc-n').count() !== 3 || await p.locator('.vrow img').count()) fail('plaque du cours en haut, numéros dans la liste'); const teinte = await p.evaluate(() => getComputedStyle(document.querySelector('.cv-hero')).getPropertyValue('--cv'));
  await shot({path:OUT + '4-vignettes.png'}, '.vch');
  await p.evaluate(() => { (P().vseg ||= {})["clip/passage"] = [10, 13]; persist(); });
  await p.click('#vc1'); await p.waitForTimeout(1000); await ov('fiche');
  if (!await p.locator('#vstudy video').count()) fail('pas de lecteur au-dessus de la fiche');
  const pad = await p.evaluate(() => { const h = document.getElementById('vstudy').getBoundingClientRect().bottom, t = document.querySelector('.screen h1').getBoundingClientRect().top; return {h, t}; });
  if (pad.t < pad.h) fail('la fiche passe sous le lecteur ' + JSON.stringify(pad));
  if (await p.locator('.fs h2:text("L\'essentiel")').count() !== 1) fail('rubrique présente non affichée');
  if (await p.locator('.fs h2:text("Réactions de l\'adversaire")').count()) fail('rubrique vide affichée');
  // boucle : l'extrait 10–13 s repart au début
  if (await p.evaluate(() => VS.vd.paused)) await p.click('[data-act="vs-play"]'); /* iOS peut refuser la lecture automatique : bouton lecture */
  await p.waitForTimeout(4500);
  const L = await p.evaluate(() => ({t:VS.vd.currentTime, loops:VS.loops, paused:VS.vd.paused}));
  console.log('boucle', JSON.stringify(L)); if (L.loops < 1 || L.t < 9.9 || L.t > 13.05 || L.paused) fail('boucle');
  await shot({path:OUT + '0-fiche.png'});
  // sans boucle : s'arrête à la fin de l'extrait
  await p.click('[data-act="vs-loop"]'); await p.waitForTimeout(3600);
  const S1 = await p.evaluate(() => ({t:VS.vd.currentTime, paused:VS.vd.paused})); console.log('sans boucle', JSON.stringify(S1));
  if (!S1.paused || S1.t < 12.5 || S1.t > 13.01) fail('arrêt en fin d\'extrait');
  // 2.129 : la fiche suivante est proposée ; « Annuler » reste sur cette fiche
  if (!await p.locator('#vstudy .vs-next').count()) fail('fiche suivante proposée en fin d\'extrait');
  await p.click('#vstudy [data-act="vs-next-no"]'); await p.waitForTimeout(150);
  // relecture depuis le début, vidéo entière, vitesse
  await p.click('[data-act="vs-play"]'); await p.waitForTimeout(300); if (await p.evaluate(() => VS.vd.currentTime > 11)) fail('relecture depuis le début');
  await p.click('[data-act="vs-full"]'); await p.click('[data-act="vs-rate"]'); await p.click('[data-act="vs-spd"][data-v="0.75"]');
  if (!await p.evaluate(() => VS.full && VS.vd.playbackRate === .75)) fail('vidéo entière ou vitesse');
  await p.click('[data-act="vs-full"]');
  // un détail : lecture 2 s avant, sans quitter la fiche
  await p.click('.vc-d [data-act="fk-at"] >> nth=1'); await p.waitForTimeout(400);
  const D = await p.evaluate(() => ({t:VS.vd.currentTime, sub:state.sub})); if (D.t < 9.9 || D.t > 11 || D.sub !== 'fiche:clip:1') fail('détail ' + JSON.stringify(D));
  if (await p.locator('[data-act="vs-cap"]').count()) fail('plus de bouton « Image » (2.68.1)');
  // statut, maîtrise, note, favori
  await p.click('details.fk-plus > summary'); await p.waitForTimeout(150);
  await p.click('details.fk-more > summary'); await p.waitForTimeout(150);
  await p.click('[data-act="fk-know"][data-v="2"]'); await p.click('[data-act="fk-prac"][data-v="1"]'); await p.click('[data-act="fk-st"][data-v="retravailler"]'); await p.click('[data-act="fk-fav"]');
  await p.click('#fk-note > summary'); await p.fill('[data-vnote]', 'Garder les hanches basses'); await p.locator('[data-vnote]').blur(); await p.waitForTimeout(300);
  const K = await p.evaluate(() => P().vk['clip/passage']); console.log('fiche', JSON.stringify(K));
  if (K.know !== 2 || K.prac !== 1 || K.st !== 'retravailler' || !K.fav || !/hanches/.test(K.note) || K.h?.length !== 1) fail('données de la fiche');
  if (!await p.evaluate(() => !VS.vd.paused || VS.vd.currentTime > 0)) fail('lecteur arrêté par un changement de statut');
  await shot({path:OUT + '1-fiche-bas.png'}, '.fk-st');
  // fiche suivante : l'extrait change, le lecteur reste
  await p.click('.fk-flip button:last-child'); await p.waitForTimeout(700);
  const N = await p.evaluate(() => ({sub:state.sub, s:VS.s, e:VS.e, n:document.querySelectorAll('#vstudy').length})); if (N.sub !== 'fiche:clip:2' || N.s !== 20 || N.e !== 60 || N.n !== 1) fail('fiche suivante ' + JSON.stringify(N));
  // ajuster l'extrait
  // 6.2 : ajuster se fait sur la barre, avec deux poignées ; la vidéo reste visible
  await p.click('[data-act="vs-adj"]'); await p.click('.vs-bornes [data-v="1"]'); for (let k = 0; k < 5; k++) await p.click('[data-act="seg-adj"][data-v="-1"]'); await p.waitForTimeout(200);
  if (JSON.stringify(await p.evaluate(() => P().vseg['clip/finition'])) !== '[20,55]') fail('ajustement de l\'extrait');
  await p.click('#vstudy [data-act="seg-reset"]'); if (await p.evaluate(() => P().vseg['clip/finition'] || VS.e !== 60)) fail('extrait d\'origine');
  await p.click('#vstudy .vs-ok'); await p.waitForTimeout(200); if (await p.evaluate(() => VS.adj || document.querySelector('.vs-an').offsetParent)) fail('réglage refermé');
  // 2.65 : glisser la vidéo vers le bas, comme YouTube. Un petit geste la remet en place ; un grand ramène à la liste du cours.
  const swipe = d => p.evaluate(async d => { const m = document.querySelector('#vstudy .vs-media'), r = m.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + 40;
    const T = y => [new Touch({identifier:1, target:m, clientX:x, clientY:y})], fire = (n, y) => m.dispatchEvent(new TouchEvent(n, {touches:n === 'touchend' ? [] : T(y), changedTouches:T(y), bubbles:true, cancelable:true}));
    fire('touchstart', y); for (let k = 1; k <= 8; k++) { fire('touchmove', y + d * k / 8); await new Promise(z => setTimeout(z, 30)); } fire('touchend', y + d); }, d);
  if (!await p.locator('#vstudy').count()) await p.evaluate(() => go("seances", "fiche:clip:1")), await p.waitForTimeout(800);
  await swipe(50); await p.waitForTimeout(500);
  if (!await p.locator('#vstudy').count() || await p.evaluate(() => document.getElementById('vstudy').style.transform) || !/^fiche:/.test(await p.evaluate(() => state.sub))) fail('petit glissement : la vidéo doit reprendre sa place');
  await swipe(260); await p.waitForTimeout(700);
  const SW = await p.evaluate(() => ({sub:state.sub, n:document.querySelectorAll('#vstudy').length}));
  if (SW.sub !== 'video:clip' || SW.n) fail('glisser vers le bas doit quitter la vidéo ' + JSON.stringify(SW));
  // liste : statuts, favori, image, filtre ; tout reste après rechargement
  await p.reload(); await p.waitForTimeout(900); await p.evaluate(() => go("seances", "video:clip")); await p.waitForTimeout(900);
  if (await p.evaluate(() => getComputedStyle(document.querySelector('.cv-hero')).getPropertyValue('--cv')) !== teinte || !teinte) fail('la teinte du cours change après rechargement');
  if (!/à retravailler/.test(await p.textContent('#vc1'))) fail('statut dans la liste');
  if (await p.locator('#vstudy').count()) fail('lecteur resté ouvert hors de la fiche');
  await p.click('[data-act="vf"][data-v="fav"]'); await p.waitForTimeout(200); if (await p.locator('.vrow').count() !== 1) fail('filtre favoris');
  await shot({path:OUT + '2-liste.png'}); await ov('liste');
  // écran large : vidéo et fiche côte à côte
  await p.setViewportSize({width:1024, height:768}); await p.evaluate(() => go("seances", "fiche:clip:1")); await p.waitForTimeout(800);
  const W = await p.evaluate(() => ({v:document.getElementById('vstudy').getBoundingClientRect().right, f:document.querySelector('.screen h1').getBoundingClientRect().left}));
  if (W.f < W.v) fail('côte à côte ' + JSON.stringify(W)); await shot({path:OUT + '3-large.png'});
  // iPhone tourné en paysage : 2.130, la vidéo seule sur tout l'écran (plus de barre d'onglets) ; « Fiche » met la fiche à côté
  await p.setViewportSize({width:844, height:390}); await p.waitForTimeout(500);
  const L1 = await p.evaluate(() => ({vw:Math.round(document.getElementById('vstudy').getBoundingClientRect().width), vh:Math.round(document.getElementById('vstudy').getBoundingClientRect().height), screen:getComputedStyle(document.querySelector('.screen')).display, side:getComputedStyle(document.querySelector('.vs-side')).display, pressed:document.querySelector('.vs-side').getAttribute('aria-pressed'), tab:document.querySelector('.tabbar') ? getComputedStyle(document.querySelector('.tabbar')).display : 'none', sw:document.documentElement.scrollWidth}));
  console.log('paysage', JSON.stringify(L1));
  if (L1.vw < 840 || L1.vh < 380 || L1.screen !== 'none' || L1.side === 'none' || L1.pressed !== 'false' || L1.tab !== 'none' || L1.sw > 844) fail('paysage : la vidéo seule ' + JSON.stringify(L1));
  await shot({path:OUT + '5-paysage-video.png'});
  await p.click('[data-act="vs-side"]'); await p.waitForTimeout(300);
  const L2 = await p.evaluate(() => { const v = document.getElementById('vstudy').getBoundingClientRect(), vd = document.querySelector('#vstudy video').getBoundingClientRect(), h = document.querySelector('.screen h1').getBoundingClientRect();
    return {vw:Math.round(v.width), vdh:Math.round(vd.height), f:Math.round(h.left), pressed:document.querySelector('.vs-side').getAttribute('aria-pressed')}; });
  console.log('fiche à côté', JSON.stringify(L2)); if (L2.vw < 480 || L2.vw > 540 || L2.vdh < 230 || L2.f < L2.vw || L2.pressed !== 'true') fail('paysage : fiche à côté ' + JSON.stringify(L2));
  await shot({path:OUT + '4-paysage.png'});
  await p.click('[data-act="vs-side"]'); await p.waitForTimeout(300);
  if (await p.evaluate(() => getComputedStyle(document.querySelector('.screen')).display) !== 'none') fail('paysage : ranger la fiche');
  await p.setViewportSize({width:390, height:844}); await p.waitForTimeout(500);
  const P1 = await p.evaluate(() => ({side:getComputedStyle(document.querySelector('.vs-side')).display, tab:getComputedStyle(document.querySelector('.tabbar')).display, vw:Math.round(document.getElementById('vstudy').getBoundingClientRect().width)}));
  /* 2.121 : sur une fiche en portrait, la barre d'onglets laisse la place à la lecture */
  if (P1.side !== 'none' || P1.tab !== 'none' || P1.vw !== 390) fail('retour en portrait ' + JSON.stringify(P1));
  console.log('errors', JSON.stringify(errs)); process.exitCode = errs.length ? 1 : 0; await b.close();
})();
