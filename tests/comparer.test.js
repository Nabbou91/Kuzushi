// 3.0 — Te comparer (comparer.js) : ma vidéo sous celle de l'instructeur. On la fait glisser jusqu'au même moment, elle est calée ; les deux
// jouent ensemble, étape par étape, à la même vitesse ou non. Un doigt, deux doigts, le clavier, YouTube, une vidéo filmée debout, un fichier
// illisible ; rien n'est gardé en fermant.
const {chromium, devices} = require('./pw'), COURS = require('./fixtures/deux-cours'), fs = require('fs');
const CS = process.env.CS || 'light', OUT = __dirname + '/shots/' + CS + '-COMPARER-'; const errs = [], fail = m => { errs.push('FAIL ' + m); console.log('FAIL', m); };
const F = __dirname + '/clip-test.webm', CLIP = fs.readFileSync(F).toString('base64');
const v1 = {v:1, logs:{}, prof:{age:24, height:173, startW:71.4, blockStart:'2026-11-23', weights:{}, courses:COURS}, meta:{onboarded:true, hideInstall:true, vu:'2026-12-23', neuf:'3.0'}};
/* un faux YouTube : il met 250 ms à chercher, rend l'ancienne position en attendant, et se remet à jouer après une recherche faite avant la première lecture */
const FAUX_YT = `window.YT = {Player:function(host, o){ const p = this, box = document.createElement('iframe'); host.replaceWith(box); let t = o.playerVars.start || 0, st = 5, at = 0, r = 1; (window.FYT ||= []).push(p); p.vars = o.playerVars; const lu = () => st === 1 ? t + (performance.now() - at) / 1000 * r : t;
  Object.assign(p, {getCurrentTime:lu, getPlayerState:() => st, getDuration:() => 40, playVideo(){ if (st !== 1) { at = performance.now(); st = 1; } }, pauseVideo(){ t = lu(); st = 2; }, seekTo(x){ setTimeout(() => { t = x; at = performance.now(); if (st === 5) st = 1; }, 250); }, setPlaybackRate(x){ t = lu(); at = performance.now(); r = x; }, mute(){ p.muet = 1; }, destroy(){}});
  setTimeout(() => o.events.onReady(), 50); }}; window.onYouTubeIframeAPIReady && window.onYouTubeIframeAPIReady();`;
(async () => {
  const b = await chromium.launch({args:['--autoplay-policy=no-user-gesture-required']});
  const mk = async (vp = {width:390, height:844}, pc) => {
    const ctx = await b.newContext({...(pc ? {} : devices['iPhone 13']), viewport:vp, deviceScaleFactor:1, colorScheme:CS, serviceWorkers:'block', timezoneId:'Europe/Paris', reducedMotion:'reduce'});
    await ctx.clock.setSystemTime(new Date('2026-12-23T18:00:00+01:00')); await ctx.route(/raw\.githubusercontent|api\.github|ytimg/, r => r.abort()); await ctx.route('**/iframe_api', r => r.fulfill({contentType:'text/javascript', body:FAUX_YT}));
    await ctx.addInitScript(`sessionStorage.setItem('kz-intro','1'); if (!localStorage.getItem('kuzushi.v1')) localStorage.setItem('kuzushi.v1', ${JSON.stringify(JSON.stringify(v1))});`);
    const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error' && !/Failed to load|ERR_FAILED/.test(m.text())) errs.push(m.text()); });
    p.setDefaultTimeout(6000); await p.goto((process.env.BASE || 'http://localhost:8791') + '/'); await p.waitForTimeout(500);
    /* la vidéo du premier cours est sur le téléphone */
    await p.evaluate(b => { const bl = new Blob([Uint8Array.from(atob(b), c => c.charCodeAt(0))], {type:'video/webm'}); vMem['cours-a'] = bl; vInfo['cours-a'] = {size:bl.size}; }, CLIP); return p;
  };
  const outils = p => { const J = (f, a) => p.evaluate(f, a), w = ms => p.waitForTimeout(ms);
    return {J, w, txt:s => J(s => document.querySelector(s)?.innerText.replace(/\s+/g, ' ').trim() || '', s), att:(f, n, a) => p.waitForFunction(f, a, {timeout:6000}).catch(() => fail(n)),
      etat:() => J(() => ({a:+CM.a.toFixed(2), b:+cmT(CM.B).toFixed(2), K:CM.K.map(z => z.map(x => +x.toFixed(2))), play:CM.play, n:CM.n, lock:CM.lock})), ecart:() => J(() => +(cmT(CM.B) - cmB(CM.a)).toFixed(2)),
      tire:async (k, dx, dy = .4) => { const q = await p.locator(`[data-cm="${k}"]`).boundingBox(), y = q.y + q.height * dy, x = q.x + (dx > 0 ? 40 : q.width - 40); await p.mouse.move(x, y); await p.mouse.down(); await p.mouse.move(x + dx / 2, y, {steps:6}); await p.mouse.move(x + dx, y, {steps:6}); await w(60); await p.mouse.up(); await w(220); },
      tient:async n => { const z = await J(() => { const d = document.querySelector('#cmp .di'), R = e => e.getBoundingClientRect(), V = [...document.querySelectorAll('#cmp .cm-p')].map(R), B = [...d.querySelectorAll('button,label.cm-ch')].filter(b => b.offsetWidth && getComputedStyle(b).visibility !== 'hidden'), s = d.querySelector('.dg-t .on'), c = d.querySelector('.gd-c'), hors = B.filter(b => R(b).bottom > innerHeight + 1 || R(b).right > innerWidth + 1 || R(b).left < -1).map(b => b.dataset.act || 'changer');
          return [document.documentElement.scrollWidth - innerWidth, hors.join(), B.filter(b => b.offsetHeight < 40 || b.offsetWidth < 40).map(b => b.dataset.act || 'changer').join(), Math.min(...V.map(v => v.height)) < 110 ? 'vidéo ' + V.map(v => Math.round(v.height)) : '', s && s.offsetWidth && innerWidth < innerHeight && R(s).bottom > R(c).top + 1 ? 'le texte sous les boutons' : '']; });
        if (z[0] > 0 || z.slice(1).some(Boolean)) fail(`${n} : dépasse, se chevauche ou se touche mal : ${JSON.stringify(z)}`); }}; };
  const p = await mk(), {J, w, txt, att, etat, ecart, tire, tient} = outils(p);

  // 1. depuis la fiche, dans « Plus » ; seulement quand il y a une vidéo
  await J(() => go('ecole', 'fiche:cours-b:0')); await w(300); const sansV = await J(() => !!vidOf('cours-b')?.yt); if (await p.locator('[data-act="cm-open"]').count() !== +sansV) fail('le bouton sans vidéo');
  await J(() => go('ecole', 'fiche:cours-a:1')); await att(() => VS.vd?.readyState >= 2, 'le lecteur de la fiche'); await p.click('details.fk-plus > summary'); await w(150); const avant = await J(() => JSON.stringify(DB));
  await p.click('[data-act="cm-open"]'); await att(() => CM.A && !CM.A.paused && CM.A.currentTime > 6.2, 'la vidéo du cours ne joue pas');
  if (!await J(() => VS.vd.paused && CM.A.muted && document.querySelector('.cm-0').offsetHeight > 100 && !document.querySelector('.cm .gd-c').offsetHeight) || await txt('.cm-0 b') !== 'Choisis ou filme ta vidéo' || !/Tako ne garde rien/.test(await txt('.cm-0'))) fail('avant ma vidéo : ' + await txt('#cmp')); await tient('avant ma vidéo'); await p.screenshot({path:OUT + '1-vide.png'});

  // 2. un fichier illisible le dit et laisse en choisir un autre ; un document est refusé
  await p.locator('.cm-0 input').setInputFiles({name:'note.pdf', mimeType:'application/pdf', buffer:Buffer.from('x')}); await w(200); if (!/pas une vidéo/.test(await txt('#toast'))) fail('un document : ' + await txt('#toast'));
  await p.locator('.cm-0 input').setInputFiles({name:'cassee.mp4', mimeType:'video/mp4', buffer:Buffer.alloc(3000, 7)}); await att(() => /ne se lit pas ici/.test(document.querySelector('#toast')?.innerText || ''), 'fichier illisible'); if (await J(() => !!CM.B || !document.querySelector('#cmp .di').matches('.vide:not(.charge)'))) fail('fichier illisible : on ne peut pas en choisir un autre');

  // 3. ma vidéo : tout s'arrête sur la première étape, et on dit quoi faire
  await p.locator('.cm-0 input').setInputFiles(F); await att(() => !!CM.B, 'ma vidéo ne se charge pas'); await w(350); let e = await etat();
  if (e.play || e.a !== 7 || e.b > .1 || !e.lock || !await J(() => CM.B.muted && CM.A.paused && CM.B.paused) || await txt('.dg-lo') !== 'Étape 1 en boucle' || !/Prends l'underhook.*À éviter N'ouvre pas ton coude/.test(await txt('.dg-t .on')) || await txt('.cm-gl') !== "Glisse jusqu'au même moment" || !await J(() => document.querySelector('.di').matches('.glisse:not(.cale)'))) fail('ma vidéo choisie : ' + JSON.stringify(e) + await txt('#cmp')); await tient('ma vidéo choisie'); await p.screenshot({path:OUT + '2-choisie.png'});

  // 4. glisser dessus la fait avancer seule (60 px = une seconde), et la lâcher la cale là
  await tire('b', 185); e = await etat(); if (Math.abs(e.b - 3) > .06 || e.a !== 7 || JSON.stringify(e.K) !== JSON.stringify([[7, e.b]]) || !await J(() => document.querySelector('.di').matches('.cale:not(.glisse)') && Math.abs(CM.A.currentTime - 7) < .05)) fail('caler : ' + JSON.stringify(e)); await p.screenshot({path:OUT + '3-calee.png'});

  // 5. elles jouent ensemble ; la fin de l'étape laisse un instant les deux images, puis tout repart
  await p.click('[data-act="cm-play"]'); await w(1300); if (Math.abs(await ecart()) > .12 || await txt('[data-act="cm-play"]') !== 'Pause' || await J(() => CM.A.paused || CM.B.paused)) fail('jouer ensemble : écart ' + await ecart());
  await J(() => cmVa(10.6)); await att(() => !!CM.wait, 'la fin de l\'étape ne s\'arrête pas'); if (!await J(() => CM.A.paused && CM.B.paused && CM.a >= 10.9)) fail('la fin de l\'étape'); await att(() => !CM.wait && CM.a > 6 && CM.a < 8 && !CM.A.paused, 'l\'étape ne repart pas'); await w(700); if (Math.abs(await ecart()) > .15) fail('après le retour au début : écart ' + await ecart());

  // 6. l'étape suivante : ma vidéo y va seule ; la recaler étire le reste (mon geste est plus rapide)
  await p.click('[data-act="cm-play"]'); await w(150); await p.click('[data-act="cm-st"][data-v="1"]'); await w(250); e = await etat(); if (e.n !== 1 || e.a !== 11 || Math.abs(e.b - 7) > .12 || await txt('.dg-lo') !== 'Étape 2 en boucle' || await txt('.cm-gl') !== 'Glisse pour recaler' || await J(() => document.querySelector('.di').matches('.cale'))) fail('étape suivante : ' + JSON.stringify(e));
  await tire('b', -125); e = await etat(); if (e.K.length !== 2 || Math.abs(e.b - 5) > .1) fail('recaler : ' + JSON.stringify(e)); const mi = await J(() => cmMap(9)); if (Math.abs(mi[0] - 4) > .06 || Math.abs(mi[1] - .5) > .03) fail('entre deux moments calés : ' + mi);
  await p.click('[data-act="cm-st"][data-v="-1"]'); await p.click('[data-act="cm-play"]'); await w(1500); if (Math.abs(await ecart()) > .12 || Math.abs(await J(() => CM.B.playbackRate) - .5) > .12) fail('à mon allure : ' + await ecart() + ' ' + await J(() => CM.B.playbackRate));
  /* un moment plus juste remplace celui d'à côté ; ma vidéo ne recule jamais */
  if (JSON.stringify(await J(() => { const g = CM.K; CM.K = [[7, 3], [11, 5], [15, 9]]; cmCale(11.2, 6); const a = JSON.stringify(CM.K); cmCale(13, 2); const b = JSON.stringify(CM.K); CM.K = g; return [a, b]; })) !== JSON.stringify(['[[7,3],[11.2,6],[15,9]]', '[[13,2],[15,9]]'])) fail('un moment en remplace un autre');

  // 7. la vitesse, le miroir, tout le geste : l'étape suit l'image
  await p.click('[data-act="cm-rate"]'); await w(900); if (await txt('[data-act="cm-rate"]') !== '0,5×' || await J(() => CM.A.playbackRate) !== .5 || Math.abs(await ecart()) > .12) fail('au ralenti : ' + await txt('[data-act="cm-rate"]') + ' ' + await ecart()); await p.click('[data-act="cm-rate"]'); await w(700); if (Math.abs(await ecart()) > .12) fail('au quart de la vitesse, image par image : ' + await ecart()); await p.click('[data-act="cm-rate"]');
  await p.click('[data-act="cm-mir"]'); if (!/matrix\(-1/.test(await J(() => getComputedStyle(CM.B).transform)) || await J(() => getComputedStyle(CM.A).transform) !== 'none') fail('le miroir');
  await p.click('[data-act="cm-lock"]'); await J(() => cmVa(14.6)); await att(() => CM.n === 2, 'l\'étape ne suit pas l\'image'); if (await txt('.dg-lo') !== 'Étape 3 sur 3' || !/Colle ta poitrine/.test(await txt('.dg-t .on'))) fail('tout le geste : ' + await txt('.dg-lo'));

  // 8. sur la vidéo du cours, le doigt déplace les deux ; la barre du bas va loin d'un coup ; un toucher arrête
  if (await J(() => CM.play)) await p.click('[data-act="cm-play"]'); await J(() => cmVa(12)); await w(200); await tire('a', -65); e = await etat(); if (Math.abs(e.a - 11) > .08 || Math.abs(await ecart()) > .06 || e.K.length !== 2) fail('glisser sur le cours : ' + JSON.stringify(e));
  const q = await p.locator('[data-cm="b"]').boundingBox(); await p.mouse.move(q.x + q.width / 2, q.y + q.height - 14); await p.mouse.down(); await w(120); await p.mouse.up(); await w(250); if (Math.abs((await etat()).b - 30) > .6) fail('la barre : ' + JSON.stringify(await etat()));
  await p.mouse.click(q.x + 90, q.y + 60); await w(150); if (!await J(() => CM.play)) fail('un toucher ne lance pas'); await w(400); await p.mouse.click(q.x + 90, q.y + 60); await w(100); if (await J(() => CM.play)) fail('un toucher n\'arrête pas');
  // deux touchers agrandissent là où l'on a touché, et reviennent ; deux doigts aussi
  await w(400); const zoom = () => J(() => CM.z.b[0]); await p.mouse.dblclick(q.x + 90, q.y + 60); await w(100); if (await zoom() < 1.7 || await J(() => CM.play || CM.z.b[1] <= 0)) fail('deux touchers : ' + await J(() => [CM.z.b, CM.play])); await w(400); await p.mouse.dblclick(q.x + 90, q.y + 60); await w(100); if (await zoom() !== 1) fail('revenir à la taille normale');
  await J(() => { const el = document.querySelector('[data-cm="b"]'), r = el.getBoundingClientRect(), f = (t, i, x, y) => el.dispatchEvent(new PointerEvent(t, {pointerId:i, clientX:r.left + x, clientY:r.top + y, bubbles:true, pointerType:'touch'})); el.setPointerCapture = () => {}; f('pointerdown', 11, 150, 80); f('pointerdown', 12, 210, 80); for (let i = 1; i <= 6; i++) { f('pointermove', 11, 150 - i * 10, 80); f('pointermove', 12, 210 + i * 10, 80); } f('pointerup', 11, 90, 80); f('pointerup', 12, 270, 80); });
  if (Math.abs(await zoom() - 3) > .05 || (await etat()).K.length !== 2 && (await etat()).K.length !== 3) fail('deux doigts : ' + await zoom()); await J(() => cmZoom('b', 1, 0, 0));

  // 9. petits écrans et téléphone couché : tout tient sans défiler
  for (const [n, W, H] of [['petit', 375, 667], ['tout petit', 320, 568], ['couché', 844, 390]]) { await p.setViewportSize({width:W, height:H}); await w(250); await tient(n); await p.screenshot({path:OUT + '4-' + W + '.png'}); } await p.setViewportSize({width:390, height:844}); await w(150);

  // 10. fermer : rien n'est gardé, la fiche est là
  const url = await J(() => CM.url); await p.click('[data-act="cm-close"]'); await w(200); if (await J(() => CM.on || !!document.querySelector('#cmp') || document.body.classList.contains('run-on') || Object.keys(CM).length > 1)) fail('fermer'); if (await J(() => JSON.stringify(DB)) !== avant) fail('quelque chose a été gardé'); if (await J(u => fetch(u).then(() => 1, () => 0), url)) fail('ma vidéo reste en mémoire');
  if (await J(() => state.sub) !== 'fiche:cours-a:1' || !await J(() => document.querySelector('#vstudy').offsetHeight && getComputedStyle(document.querySelector('#vstudy')).visibility === 'visible')) fail('la fiche après');
  // le bouton Retour du navigateur ferme aussi
  await J(() => cmOpen('cours-a', 1)); await w(150); await J(() => dispatchEvent(new PopStateEvent('popstate'))); await w(100); if (await J(() => CM.on || state.sub !== 'fiche:cours-a:1')) fail('Retour du navigateur');

  // 11. un cours YouTube : son lecteur mène, avec ses retards ; ma vidéo attend, puis suit
  await J(() => { vidOf('cours-b').yt = 'abcdefghijk'; go('ecole'); cmOpen('cours-b', 1); }); await att(() => CM.kind === 'yt' && CM.A?.readyState === 4, 'YouTube ne se charge pas'); const Y = () => J(() => FYT[FYT.length - 1].getPlayerState()), s0 = await J(() => CM.S[0].s);
  if (await J(() => FYT[FYT.length - 1].vars.mute !== 1 || !FYT[FYT.length - 1].muet)) fail('YouTube avec le son'); await w(500); if (await Y() !== 1) fail('YouTube ne joue pas en attendant');
  await p.locator('.cm-0 input').setInputFiles(F); await att(() => !!CM.B, 'ma vidéo avec YouTube'); await w(800); if (await Y() === 1) fail('YouTube joue tout seul après une recherche'); await tire('b', 125); e = await etat(); if (Math.abs(e.a - s0) > .05 || Math.abs(e.b - 2) > .1) fail('caler avec YouTube : ' + JSON.stringify([s0, e]));
  await p.click('[data-act="cm-play"]'); await w(1500); if (Math.abs(await ecart()) > .2 || await J(() => CM.B.paused)) fail('jouer avec YouTube : écart ' + await ecart()); await J(() => cmVa(cmRange()[1] - .6)); await w(1000); await att(() => CM.a < cmRange()[0] + 2, 'la boucle avec YouTube'); await w(900); if (Math.abs(await ecart()) > .25) fail('la boucle avec YouTube : écart ' + await ecart());
  await p.click('[data-act="cm-play"]'); await w(200); await tire('a', 65); await w(400); if (Math.abs(await ecart()) > .06 || await Y() === 1) fail('glisser sur YouTube : ' + await ecart() + ' ' + await Y()); await p.click('[data-act="cm-close"]'); await p.context().close();

  // 12. sur un ordinateur : côte à côte, le clavier, et une vidéo déposée devient la mienne, pas celle du cours
  { const p = await mk({width:1440, height:900}, 1), {J, w, txt, att, etat, tient} = outils(p); await J(() => { vSave = () => { window.ECRASE = 1; }; go('ecole', 'fiche:cours-a:1'); }); await w(400); await J(() => cmOpen('cours-a', 1)); await att(() => !!CM.A, 'PC : la vidéo du cours');
    await J(b => { const d = new DataTransfer(); d.items.add(new File([Uint8Array.from(atob(b), c => c.charCodeAt(0))], 'moi.webm', {type:'video/webm'})); document.querySelector('#cmp').dispatchEvent(new DragEvent('drop', {dataTransfer:d, bubbles:true, cancelable:true})); }, CLIP); await att(() => !!CM.B, 'PC : déposer ma vidéo'); if (await J(() => !!window.ECRASE)) fail('PC : ma vidéo a remplacé celle du cours'); await w(300);
    const V = await J(() => [...document.querySelectorAll('.cm-p')].map(e => { const r = e.getBoundingClientRect(); return [Math.round(r.top), Math.round(r.width)]; })); if (V[0][0] !== V[1][0] || Math.abs(V[0][1] - V[1][1]) > 1 || V[0][1] < 600) fail('PC : côte à côte ' + JSON.stringify(V)); await tient('PC'); await p.screenshot({path:OUT + '5-pc.png'});
    for (let i = 0; i < 3; i++) { await p.keyboard.press('Shift+ArrowRight'); await w(60); } await p.keyboard.press('ArrowLeft'); await w(200); let e = await etat(); if (Math.abs(e.b - 1.48) > .05 || e.K.length !== 1) fail('PC : les flèches ' + JSON.stringify(e)); await p.keyboard.press('ArrowDown'); await w(150); if ((await etat()).n !== 1) fail('PC : étape suivante au clavier'); await p.keyboard.press(' '); await w(200); if (!(await etat()).play) fail('PC : Espace'); await p.keyboard.press('Escape'); await w(150); if (await J(() => CM.on || state.sub !== 'fiche:cours-a:1')) fail('PC : Échap'); await p.context().close(); }
  await b.close(); if (errs.length) { console.log(errs.join('\n')); process.exitCode = 1; } else console.log('OK');
})();
