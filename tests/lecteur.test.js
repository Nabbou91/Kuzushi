// 2.126-2.128 : lecteur confortable. Repères des étapes sur la barre, toucher une étape sans remonter, boucler une étape, glisser la vidéo pour changer de fiche, Reprendre.
const { chromium, devices } = require('./pw');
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
  /* un vrai toucher à l'endroit de l'étape : `click` réessaie en faisant défiler la page lui-même si la vidéo change d'étape à cet instant */
  const e1 = await p.locator('.vc-d [data-act="fk-at"] >> nth=1').boundingBox(); await p.touchscreen.tap(e1.x + e1.width / 2, e1.y + e1.height / 2); await p.waitForTimeout(600);
  const y1 = await p.evaluate(() => document.getElementById('scroller').scrollTop);
  if (Math.abs(y1 - y0) > 60) fail(`la page a bougé en touchant une étape : ${y0} → ${y1}`);
  // 2.143 : l'étape en cours ne change pas de hauteur, le texte ne saute plus pendant la lecture ; « Boucler » reste dans la marge, sous le numéro
  const HT = await p.evaluate(() => { const li = [...document.querySelectorAll('.fk-stepl > li')], h = () => li.map(x => x.offsetHeight).join(); li.forEach(x => x.classList.remove('on', 'loop')); const a = h(); li[1].classList.add('on'); const b = h(), s = li[1].querySelector('.fk-sloop').getBoundingClientRect(), n = li[1].querySelector('.fk-num').getBoundingClientRect(); const t = li[1].querySelector('button > span:nth-child(2)').getBoundingClientRect(); return {a, b, w:s.width, dx:Math.abs(s.x + s.width / 2 - n.x - n.width / 2), sous:n.top >= s.top && n.bottom <= s.bottom, texte:t.left - s.right}; });
  if (HT.a !== HT.b || HT.w < 44 || HT.dx > 2 || !HT.sous || HT.texte < -1) fail('l\'étape en cours grandit : ' + JSON.stringify(HT));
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
  // 2.128 : le lecteur, en mieux. Les six réglages tiennent sur la ligne
  await p.evaluate(() => go("ecole", "fiche:clip:1")); await p.waitForTimeout(900);
  await p.evaluate(() => VS.vd.pause()); await p.waitForTimeout(200);
  const AC = await p.evaluate(() => { const a = document.querySelector('#vstudy .vs-acts'); return {sw:a.scrollWidth, cw:a.clientWidth, r:Math.max(...[...a.children].map(x => x.getBoundingClientRect().right))}; });
  if (AC.sw > AC.cw + 1 || AC.r > 390) fail('réglages hors de l\'écran : ' + JSON.stringify(AC));
  // la barre : à plat, le curseur suit le doigt ; doigt monté de 130 px, quatre fois plus fin ; la bulle le dit
  const R = await p.evaluate(() => { const r = document.querySelector('#vstudy .vs-scrub').getBoundingClientRect(); return {x:r.left, y:r.top + r.height / 2, w:r.width}; });
  const pe = (type, x, y) => p.evaluate(([type, x, y]) => document.querySelector('#vstudy .vs-scrub').dispatchEvent(new PointerEvent(type, {bubbles:true, cancelable:true, clientX:x, clientY:y, pointerId:5, pointerType:'touch', isPrimary:true})), [type, x, y]);
  await pe('pointerdown', R.x + R.w * .5, R.y); await pe('pointermove', R.x + R.w * .6, R.y);
  const S1 = await p.evaluate(() => VS.dragT);
  await pe('pointermove', R.x + R.w * .6, R.y - 130); await pe('pointermove', R.x + R.w * .7, R.y - 130); await p.waitForTimeout(100);
  const S2 = await p.evaluate(() => ({t:VS.dragT, tip:document.querySelector('#vstudy .vs-tip').textContent}));
  await pe('pointerup', R.x + R.w * .7, R.y - 130); await p.waitForTimeout(400);
  const S3 = await p.evaluate(() => VS.vd.currentTime);
  if (Math.abs(S1 - 16) > .05 || Math.abs(S2.t - 16.25) > .05 || !/Précis ×¼/.test(S2.tip) || Math.abs(S3 - 16.25) > .1) fail('barre précise : ' + JSON.stringify({S1, S2, S3}));
  // près d'un repère d'étape, le curseur s'y pose
  await pe('pointerdown', R.x + R.w * .2 + 5, R.y);
  const SN = await p.evaluate(() => ({t:VS.dragT, on:document.querySelectorAll('#vstudy .vs-tk.on').length}));
  await pe('pointerup', R.x + R.w * .2 + 5, R.y); await p.waitForTimeout(300);
  if (SN.t !== 12 || SN.on !== 1) fail('aimant des repères : ' + JSON.stringify(SN));
  // un toucher montre les commandes tout de suite ; après un double toucher, chaque toucher ajoute 5 s
  await p.click('#vstudy [data-act="vs-full"]'); await p.evaluate(() => { VS.vd.pause(); vsSeekTo(20); vsHideUi(); }); await p.waitForTimeout(400);
  const tap = x => p.evaluate(x => { const tp = document.querySelector('#vstudy .vs-tap'), r = tp.getBoundingClientRect(); for (const t of ['pointerdown', 'pointerup']) tp.dispatchEvent(new PointerEvent(t, {bubbles:true, clientX:r.left + x, clientY:r.top + 60, pointerId:9, pointerType:'touch', isPrimary:true})); }, x);
  await tap(330); const U1 = await p.evaluate(() => document.getElementById('vstudy').classList.contains('ui'));
  if (!U1) fail('les commandes attendent avant d\'apparaître');
  for (const w of [120, 150, 150]) { await p.waitForTimeout(w); await tap(330); }
  await p.waitForTimeout(400);
  const DT = await p.evaluate(() => ({t:VS.vd.currentTime, b:document.querySelector('#vstudy .vs-bub.r b').textContent}));
  if (Math.abs(DT.t - 35) > .1 || DT.b !== '15 s') fail('double toucher en série : ' + JSON.stringify(DT));
  await p.click('#vstudy [data-act="vs-full"]'); await p.waitForTimeout(300);
  // à l'arrêt, la barre ne se redessine plus à chaque image
  await p.evaluate(() => VS.vd.pause()); await p.waitForTimeout(400);
  const RD = await p.evaluate(async () => { let n = 0; const o = window.vsDraw; window.vsDraw = function(){ n++; return o.apply(this, arguments); }; await new Promise(r => setTimeout(r, 500)); window.vsDraw = o; return n; });
  if (RD > 0) fail('la barre se redessine à l\'arrêt : ' + RD);
  // clavier : . avance d'une image
  const F0 = await p.evaluate(() => VS.vd.currentTime); await p.keyboard.press('.'); await p.waitForTimeout(300);
  const F1 = await p.evaluate(() => VS.vd.currentTime);
  if (Math.abs(F1 - F0 - 1 / 30) > .01) fail('image suivante au clavier : ' + JSON.stringify({F0, F1}));
  await p.screenshot({path:OUT + '2-reglages.png'});
  // 2.129 : l'étape en cours à côté du temps ; le titre de la fiche sur l'écran verrouillé
  await p.evaluate(() => { vsSeekTo(12.5); }); await p.waitForTimeout(400);
  const CH = await p.evaluate(() => ({ch:document.querySelector('#vstudy .vs-ch').textContent, ms:navigator.mediaSession?.metadata?.title || ''}));
  if (!/· 2\. Angle/.test(CH.ch) || CH.ms !== 'Passage') fail('étape à côté du temps, titre de l\'écran verrouillé : ' + JSON.stringify(CH));
  // boucle coupée : la fin de l'extrait propose la fiche suivante ; Annuler la garde, sinon elle s'enchaîne
  await p.keyboard.press('l'); await p.evaluate(() => { vsSeekTo(19.5); VS.vd.play(); }); await p.waitForTimeout(1300);
  const NX = await p.evaluate(() => ({on:!!document.querySelector('#vstudy .vs-next'), t:document.querySelector('#vstudy .vs-next b')?.textContent}));
  if (!NX.on || NX.t !== 'Finition') fail('fiche suivante proposée : ' + JSON.stringify(NX));
  await p.screenshot({path:OUT + '3-suivante.png'});
  await p.click('#vstudy [data-act="vs-next-no"]'); await p.waitForTimeout(200);
  if (await p.evaluate(() => !!document.querySelector('#vstudy .vs-next')) || await p.evaluate(() => state.sub) !== 'fiche:clip:1') fail('Annuler la fiche suivante');
  await p.evaluate(() => { VS.nxNo = null; vsSeekTo(19.5); VS.vd.play(); }); await p.waitForTimeout(1300);
  await p.click('#vstudy [data-act="vs-next-go"]'); await p.waitForTimeout(600);
  if (await p.evaluate(() => state.sub) !== 'fiche:clip:2') fail('enchaîner la fiche suivante : ' + await p.evaluate(() => state.sub));
  await p.keyboard.press('l');
  // glisser la vidéo vers le haut : plein écran
  await p.evaluate(async () => { const el = document.querySelector('#vstudy .vs-media'), T = (x, y) => new Touch({identifier:2, target:el, clientX:x, clientY:y});
    const fire = (type, x, y) => el.dispatchEvent(new TouchEvent(type, {bubbles:true, cancelable:true, touches:type === 'touchend' ? [] : [T(x, y)], changedTouches:[T(x, y)]}));
    fire('touchstart', 200, 180); for (const y of [165, 140, 110, 90]) { await new Promise(r => setTimeout(r, 16)); fire('touchmove', 202, y); } fire('touchend', 202, 90); });
  await p.waitForTimeout(500);
  if (!await p.evaluate(() => VS.land && document.body.classList.contains('vs-wide'))) fail('glisser vers le haut : plein écran');
  await p.screenshot({path:OUT + '4-plein-ecran.png'});
  await p.evaluate(() => vsAct('vs-rot')); await p.waitForTimeout(400);
  await p.evaluate(() => go("ecole", "fiche:clip:1")); await p.waitForTimeout(600);
  // la page du cours propose de reprendre la dernière fiche ouverte
  await p.evaluate(() => go("ecole", "video:clip")); await p.waitForTimeout(500);
  const rp = await p.evaluate(() => document.querySelector('.vprog-go')?.innerText || '');
  if (!/Reprendre · fiche 2/.test(rp)) fail('Reprendre : ' + rp);
  // 2.127 : la liste s'ouvre sur la fiche quittée, qui s'allume
  await p.evaluate(() => go("ecole", "fiche:clip:1")); await p.waitForTimeout(500);
  await p.click('.fk-back'); await p.waitForTimeout(150);
  if (!await p.evaluate(() => document.getElementById('vc1')?.classList.contains('vc-was'))) fail('retour sur la fiche quittée');
  await b.close();
  errs.forEach(e => console.log(e)); console.log(errs.length ? 'ECHEC' : 'OK'); process.exitCode = errs.length ? 1 : 0;
})();
