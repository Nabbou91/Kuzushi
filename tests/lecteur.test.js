// 2.48 — lecteur d'étude : miroir, deux touchers ±5 s, image par image à l'arrêt, petite fenêtre,
// et paysage dessiné par l'app quand l'app iPhone n'a pas le plugin d'orientation (ou dans Safari)
const { chromium, devices } = require('playwright');
const CS = process.env.CS || 'light', OUT = __dirname + '/shots/' + CS + '-L';
const v1 = {v:1, logs:{}, prof:{age:24, height:173, startW:71.4, blockStart:"2026-11-23", weights:{}}, meta:{onboarded:true, hideInstall:true}};
const CLIP = `VIDEOS.push({id:"clip", n:"Clip de test", a:"Test", src:"file", dur:60, lang:"test", d:"Vidéo de test.", ch:[
  {t:0, n:"Entrée", pos:"Debout", idee:"Entrer.", det:[["Premier détail", 2]]}, {t:10, n:"Passage", pos:"Assis", idee:"Passer.", det:[["Contrôle des chevilles", 11], ["Hanches basses", 13], ["Tête dehors", 15]]}]});`;
(async () => {
  const b = await chromium.launch({args:['--autoplay-policy=no-user-gesture-required']}), errs = [], fail = m => errs.push('FAIL ' + m);
  const ctx = await b.newContext({ ...devices['iPhone 13'], viewport:{width:390,height:844}, deviceScaleFactor:1, colorScheme:CS, serviceWorkers:'block', timezoneId:'Europe/Paris' });
  await ctx.addInitScript(`sessionStorage.setItem('kz-intro','1'); if (!sessionStorage.getItem('i')) { sessionStorage.setItem('i','1'); localStorage.setItem('kuzushi.v1', ${JSON.stringify(JSON.stringify(v1))}); }`);
  await ctx.addInitScript(`addEventListener('DOMContentLoaded', () => { ${CLIP} });`);
  const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  const shot = async o => { try { await p.screenshot({...o, timeout:15000}); } catch (e) { console.log('capture ignorée'); } };
  await p.goto((process.env.BASE || 'http://localhost:8791') + '/'); await p.waitForTimeout(800);
  await p.evaluate(() => { if (typeof BGX !== 'undefined') BGX.hold = true; });
  await p.evaluate(() => go("seances", "video:clip")); await p.waitForTimeout(300);
  await p.locator('input[data-vfile="clip"]').setInputFiles(__dirname + '/clip-test.webm'); await p.waitForTimeout(1500);
  await p.evaluate(() => go("ecole", "fiche:clip:1")); await p.waitForTimeout(1200);
  // Safari ou ancienne app : le bouton « Paysage » est là quand même
  const A = await p.evaluate(() => ({fake:document.body.classList.contains('can-fake'), rot:getComputedStyle(document.querySelector('.vs-rot')).display}));
  if (!A.fake || A.rot === 'none') fail('bouton Paysage sans plugin ' + JSON.stringify(A));
  // miroir
  await p.click('[data-act="vs-mir"]'); await p.waitForTimeout(100);
  const M = await p.evaluate(() => ({cls:document.getElementById('vstudy').classList.contains('mir'), tf:getComputedStyle(document.querySelector('#vstudy video')).transform, pr:document.querySelector('[data-act="vs-mir"]').getAttribute('aria-pressed')}));
  if (!M.cls || !/matrix\(-1/.test(M.tf) || M.pr !== 'true') fail('miroir ' + JSON.stringify(M));
  await p.click('[data-act="vs-mir"]');
  // image par image : boutons visibles seulement à l'arrêt, un pas = 1/30 s
  await p.evaluate(() => { VS.vd.pause(); VS.vd.currentTime = 12; vsUi(); }); await p.waitForTimeout(300);
  const vis = await p.evaluate(() => getComputedStyle(document.querySelector('.vs-fr.n')).display);
  if (vis === 'none') fail('image suivante cachée à l\'arrêt');
  const t0 = await p.evaluate(() => VS.vd.currentTime); await p.click('.vs-fr.n'); await p.waitForTimeout(250); const t1 = await p.evaluate(() => VS.vd.currentTime);
  if (!(t1 > t0 && t1 - t0 < .1)) fail(`image suivante : ${t0} → ${t1}`);
  await p.click('.vs-fr.p'); await p.waitForTimeout(250); const t2 = await p.evaluate(() => VS.vd.currentTime);
  if (!(t2 < t1)) fail(`image précédente : ${t1} → ${t2}`);
  // deux touchers à droite : +5 s (dans l'extrait de la fiche, borné à sa fin)
  await p.evaluate(() => { VS.full = true; VS.vd.currentTime = 12; vsUi(); }); await p.waitForTimeout(200);
  const box = await p.locator('.vs-tap').boundingBox();
  await p.mouse.click(box.x + box.width * .8, box.y + box.height / 2); await p.waitForTimeout(80); await p.mouse.click(box.x + box.width * .8, box.y + box.height / 2); await p.waitForTimeout(350);
  const t3 = await p.evaluate(() => ({t:VS.vd.currentTime, paused:VS.vd.paused}));
  if (Math.abs(t3.t - 17) > .6) fail('deux touchers à droite : ' + JSON.stringify(t3));
  await p.mouse.click(box.x + box.width * .2, box.y + box.height / 2); await p.waitForTimeout(80); await p.mouse.click(box.x + box.width * .2, box.y + box.height / 2); await p.waitForTimeout(350);
  const t4 = await p.evaluate(() => VS.vd.currentTime);
  if (Math.abs(t4 - 12) > .6) fail('deux touchers à gauche : ' + t4);
  // comme YouTube : en lecture, un toucher montre les commandes, elles se cachent seules ; le gros bouton lance ou arrête
  await p.evaluate(() => { vsHideUi(); }); await p.click('[data-act="vs-play"]', {force:true}).catch(() => {}); await p.evaluate(() => VS.vd.play()); await p.waitForTimeout(200); await p.evaluate(() => vsHideUi());
  await p.mouse.click(box.x + box.width / 2, box.y + box.height / 3); await p.waitForTimeout(450);
  if (!await p.evaluate(() => document.getElementById('vstudy').classList.contains('ui'))) fail('un toucher ne montre pas les commandes');
  if (await p.evaluate(() => VS.vd.paused)) fail('un toucher a mis en pause');
  await p.waitForTimeout(3300);
  if (await p.evaluate(() => document.getElementById('vstudy').classList.contains('ui'))) fail('les commandes ne se cachent pas en lecture');
  await p.mouse.click(box.x + box.width / 2, box.y + box.height / 3); await p.waitForTimeout(450); await p.click('[data-act="vs-play"]'); await p.waitForTimeout(200);
  if (!await p.evaluate(() => VS.vd.paused)) fail('le bouton lecture ne met pas en pause');
  if (!await p.evaluate(() => document.getElementById('vstudy').classList.contains('ui'))) fail('commandes cachées à l\'arrêt');
  await shot({path:OUT + '1-portrait.png'});
  // paysage dessiné : l'écran pivote, vidéo à gauche, fiche à droite, plus de barre d'onglets
  await p.click('[data-act="vs-rot"]'); await p.waitForTimeout(300);
  const F = await p.evaluate(() => { const r = document.getElementById('vstudy').getBoundingClientRect(), s = document.querySelector('.screen'); return {fake:document.body.classList.contains('vs-fake'), tf:getComputedStyle(document.body).transform, w:Math.round(r.width), h:Math.round(r.height), lab:document.querySelector('.vs-rot').getAttribute('aria-label'), wide:document.body.classList.contains('vs-wide'), tab:getComputedStyle(document.querySelector('.tabbar')).display, ml:getComputedStyle(s).marginLeft}; });
  console.log('paysage dessiné', JSON.stringify(F));
  if (!F.fake || !/matrix\(0, 1, -1, 0/.test(F.tf) || F.lab !== 'Quitter le plein écran' || !F.wide || F.tab !== 'none') fail('paysage dessiné ' + JSON.stringify(F));
  if (Math.abs(parseFloat(F.ml) - 844 * .62) > 2) fail('fiche à droite de la vidéo ' + F.ml);
  await shot({path:OUT + '2-paysage.png'});
  // la fiche défile dans le paysage dessiné
  const sc = await p.evaluate(() => { const s = document.getElementById('scroller'); s.scrollTop = 200; return s.scrollTop; });
  if (sc <= 0) console.log('note : fiche trop courte pour défiler');
  // « Fiche » : vidéo seule
  await p.click('[data-act="vs-side"]'); await p.waitForTimeout(200);
  const S1 = await p.evaluate(() => ({solo:document.body.classList.contains('vs-solo'), w:Math.round(document.getElementById('vstudy').getBoundingClientRect().height)}));
  if (!S1.solo) fail('vidéo seule');
  await p.click('[data-act="vs-side"]');
  // retour portrait, puis quitter la fiche : tout redevient normal
  await p.click('[data-act="vs-rot"]'); await p.waitForTimeout(200);
  if (await p.evaluate(() => document.body.classList.contains('vs-fake'))) fail('retour portrait');
  // pencher le téléphone : le capteur fait le paysage dans le bon sens, et redresser revient au portrait
  const tilt = async (x, y) => { for (let k = 0; k < 8; k++) { await p.evaluate(([x, y]) => dispatchEvent(new DeviceMotionEvent('devicemotion', {accelerationIncludingGravity:{x, y, z:0}})), [x, y]); await p.waitForTimeout(80); } };
  await p.evaluate(() => vsMotionOn());
  await tilt(0, -9.8); await tilt(-9.8, 0);
  const T1 = await p.evaluate(() => ({fake:document.body.classList.contains('vs-fake'), l:document.body.classList.contains('rot-l'), tf:getComputedStyle(document.body).transform}));
  await tilt(9.8, 0);
  const T2 = await p.evaluate(() => ({fake:document.body.classList.contains('vs-fake'), l:document.body.classList.contains('rot-l'), tf:getComputedStyle(document.body).transform}));
  await shot({path:OUT + '3-penche-droite.png'});
  await tilt(0, -9.8);
  const T3 = await p.evaluate(() => document.body.classList.contains('vs-fake'));
  console.log('pencher', JSON.stringify({T1, T2, T3}));
  if (!T1.fake || T1.l || !/matrix\(0, 1, -1, 0/.test(T1.tf)) fail('penché à gauche ' + JSON.stringify(T1));
  if (!T2.fake || !T2.l || !/matrix\(0, -1, 1, 0/.test(T2.tf)) fail('penché à droite ' + JSON.stringify(T2));
  if (T3) fail('redressé : toujours en paysage');
  await p.click('[data-act="vs-rot"]'); await p.waitForTimeout(200);
  await p.evaluate(() => go("ecole", null)); await p.waitForTimeout(400);
  const G = await p.evaluate(() => ({fake:document.body.classList.contains('vs-fake'), tf:getComputedStyle(document.body).transform}));
  if (G.fake || G.tf !== 'none') fail('quitter la fiche en paysage dessiné ' + JSON.stringify(G));
  // téléphone tenu en paysage : pas de rotation dessinée en plus, bouton caché
  await p.evaluate(() => go("ecole", "fiche:clip:1")); await p.waitForTimeout(800);
  await p.setViewportSize({width:844, height:390}); await p.waitForTimeout(400);
  const L = await p.evaluate(() => ({tf:getComputedStyle(document.body).transform, rot:getComputedStyle(document.querySelector('.vs-rot')).display}));
  if (L.tf !== 'none' || L.rot !== 'none') fail('vrai paysage ' + JSON.stringify(L));
  console.log(errs.length ? errs.join('\n') : 'lecteur OK'); await b.close(); if (errs.length) process.exit(1);
})();
