// 2.126-2.127 : lecteur confortable. Repères des étapes sur la barre, toucher une étape sans remonter, boucler une étape, glisser la vidéo pour changer de fiche, Reprendre.
const { chromium, devices } = require('playwright');
const CS = process.env.CS || 'light', OUT = __dirname + '/shots/' + CS + '-LECTEUR-';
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
  await p.goto((process.env.BASE || 'http://localhost:8791') + '/'); await p.waitForTimeout(600);
  await p.evaluate(() => go("ecole", "video:clip")); await p.waitForTimeout(300);
  await p.locator('input[data-vfile="clip"]').setInputFiles(__dirname + '/clip-test.webm'); await p.waitForTimeout(1200);
  await p.evaluate(() => go("ecole", "fiche:clip:1")); await p.waitForTimeout(1500);
  // repères : les deux étapes (11 s et 12 s) sur la barre de l'extrait 10–20 s
  const tk = await p.evaluate(() => [...document.querySelectorAll('#vstudy .vs-tk')].map(x => Math.round(parseFloat(x.style.left))));
  if (tk.length !== 2 || tk[0] !== 10 || tk[1] !== 20) fail('repères des étapes : ' + JSON.stringify(tk));
  // toucher une étape : la page ne remonte pas
  await p.evaluate(() => { document.getElementById('scroller').scrollTop = 120; }); await p.waitForTimeout(300);
  const y0 = await p.evaluate(() => document.getElementById('scroller').scrollTop);
  await p.click('.vc-d [data-act="fk-at"] >> nth=1'); await p.waitForTimeout(600);
  const y1 = await p.evaluate(() => document.getElementById('scroller').scrollTop);
  if (Math.abs(y1 - y0) > 60) fail(`la page a bougé en touchant une étape : ${y0} → ${y1}`);
  // boucler l'étape 2, puis la libérer
  await p.click('.fk-stepl > li:nth-child(2) .fk-sloop'); await p.waitForTimeout(500);
  const L = await p.evaluate(() => ({sl:VS.sl, s:VS.s, e:VS.e, seg:document.querySelector('#vstudy .vs-seg').textContent, cls:document.querySelector('.fk-stepl > li:nth-child(2)').classList.contains('loop'), cap:document.querySelector('#vstudy .vs-capt').textContent}));
  if (L.sl !== 1 || L.s !== 11 || L.e !== 20 || !/Étape 2 en boucle/.test(L.seg) || !L.cls) fail('boucle de l\'étape : ' + JSON.stringify(L));
  if (!/^2\. Angle/.test(L.cap)) fail('sous-titre de l\'étape : ' + L.cap);
  await p.screenshot({path:OUT + '1-boucle.png'});
  await p.click('.fk-stepl > li:nth-child(2) .fk-sloop'); await p.waitForTimeout(300);
  const L2 = await p.evaluate(() => ({sl:VS.sl, s:VS.s, e:VS.e}));
  if (L2.sl != null || L2.s !== 10 || L2.e !== 20) fail('boucle libérée : ' + JSON.stringify(L2));
  // clavier : L coupe la boucle
  await p.keyboard.press('l'); await p.waitForTimeout(200);
  if (await p.evaluate(() => VS.loop)) fail('touche L');
  await p.keyboard.press('l');
  // glisser la vidéo vers la gauche : fiche suivante
  await p.evaluate(async () => { const el = document.querySelector('#vstudy .vs-media'), T = (x, y) => new Touch({identifier:1, target:el, clientX:x, clientY:y});
    const fire = (type, x, y) => el.dispatchEvent(new TouchEvent(type, {bubbles:true, cancelable:true, touches:type === 'touchend' ? [] : [T(x, y)], changedTouches:[T(x, y)]}));
    fire('touchstart', 300, 100); for (const x of [280, 250, 200, 150, 120]) { await new Promise(r => setTimeout(r, 16)); fire('touchmove', x, 104); } fire('touchend', 120, 104); });
  await p.waitForTimeout(800);
  if (await p.evaluate(() => state.sub) !== 'fiche:clip:2') fail('glisser la vidéo : ' + await p.evaluate(() => state.sub));
  // 2.127 : revenir à la fiche précédente glisse depuis la gauche
  await p.evaluate(() => go("ecole", "fiche:clip:1")); await p.waitForTimeout(50);
  if (!await p.evaluate(() => document.getElementById('view').classList.contains('nav-prev'))) fail('glissement vers la fiche précédente');
  await p.waitForTimeout(500);
  await p.evaluate(() => go("ecole", "fiche:clip:2")); await p.waitForTimeout(50);
  if (!await p.evaluate(() => document.getElementById('view').classList.contains('nav-next'))) fail('glissement vers la fiche suivante');
  await p.waitForTimeout(600);
  // 2.127 : en descendant, la vidéo se réduit sans faire sauter la page
  const H0 = await p.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--vs-h'));
  await p.evaluate(() => { document.getElementById('view').style.paddingBottom = '1600px'; document.getElementById('scroller').scrollTop = 400; }); await p.waitForTimeout(600);
  const M = await p.evaluate(() => ({mini:document.body.classList.contains('vs-mini'), h:getComputedStyle(document.documentElement).getPropertyValue('--vs-h'), vh:document.querySelector('#vstudy').offsetHeight}));
  if (!M.mini || M.h !== H0 || M.vh >= parseFloat(H0)) fail('vidéo réduite : ' + JSON.stringify({H0, ...M}));
  await p.evaluate(() => { document.getElementById('scroller').scrollTop = 0; }); await p.waitForTimeout(600);
  // 2.127 : garder le doigt sur la vidéo = ralenti tant qu'on appuie
  const r0 = await p.evaluate(() => VS.vd.playbackRate);
  await p.evaluate(() => { const t = document.querySelector('#vstudy .vs-tap'), r = t.getBoundingClientRect(); t.dispatchEvent(new PointerEvent('pointerdown', {bubbles:true, pointerType:'touch', clientX:r.left + 100, clientY:r.top + 60})); });
  await p.waitForTimeout(600);
  const SL = await p.evaluate(() => ({r:VS.vd.playbackRate, cls:document.getElementById('vstudy').classList.contains('slow')}));
  await p.evaluate(() => { const t = document.querySelector('#vstudy .vs-tap'), r = t.getBoundingClientRect(); t.dispatchEvent(new PointerEvent('pointerup', {bubbles:true, pointerType:'touch', clientX:r.left + 100, clientY:r.top + 60})); });
  await p.waitForTimeout(300);
  const SL2 = await p.evaluate(() => VS.vd.playbackRate);
  if (SL.r !== .5 || !SL.cls || SL2 !== r0) fail('ralenti au doigt : ' + JSON.stringify({r0, SL, SL2}));
  // la page du cours propose de reprendre la dernière fiche ouverte
  await p.evaluate(() => go("ecole", "video:clip")); await p.waitForTimeout(500);
  const rp = await p.evaluate(() => document.querySelector('.vprog-go')?.innerText || '');
  if (!/Reprendre · fiche 3/.test(rp)) fail('Reprendre : ' + rp);
  // 2.127 : la liste s'ouvre sur la fiche quittée, qui s'allume
  await p.evaluate(() => go("ecole", "fiche:clip:1")); await p.waitForTimeout(500);
  await p.click('.fk-back'); await p.waitForTimeout(150);
  if (!await p.evaluate(() => document.getElementById('vc1')?.classList.contains('vc-was'))) fail('retour sur la fiche quittée');
  await b.close();
  errs.forEach(e => console.log(e)); console.log(errs.length ? 'ECHEC' : 'OK'); process.exitCode = errs.length ? 1 : 0;
})();
