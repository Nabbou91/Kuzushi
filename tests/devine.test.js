// 2.135 : « Devine la suite ». La vidéo joue, se coupe juste avant un geste, puis montre la réponse : fichier du téléphone et YouTube,
// rien ne donne la réponse avant l'heure, rien n'est noté, et les fiches retrouvent leur lecteur normal ensuite.
const { chromium, devices } = require('./pw');
const CS = process.env.CS || 'light', OUT = __dirname + '/shots/' + CS + '-DEVINE-';
const v1 = {v:1, logs:{}, prof:{age:24, height:173, startW:71.4, blockStart:"2026-11-23", weights:{}}, meta:{onboarded:true, hideInstall:true}};
/* Phrases inventées. Fiche 0 : trois étapes qui se suivent. Fiche 1 : dans le désordre, trop proches, trop loin. Fiche 2 : une seule étape. */
const COURS = `{n:"Cours de test", a:"Test", dur:60, lang:"en", d:"Vidéo de test.", ch:[
  {t:0, n:"Passage en toreando", pos:"Debout", idee:"Passer.", det:[["Attrape les deux chevilles", 2], ["Pousse les genoux vers le sol", 8], ["Marche autour de ses jambes", 11]],
   pourquoi:["Il ne peut plus te suivre"], sur:[["Il ne peut plus te suivre", "Pousse les genoux vers le sol"]], vus:[["Tes bras restent tendus", 8, "Pousse les genoux vers le sol"]]},
  {t:20, n:"Pression", pos:"Demi-garde", idee:"Peser.", det:[["Étape dite tôt", 30], ["Étape montrée avant", 22], ["Juste après la deuxième", 24], ["Bien après", 35]]},
  {t:50, n:"Contrôle", pos:"Côté", idee:"Tenir.", det:[["Une seule étape", 52]]}]}`;
/* Un faux lecteur YouTube, avec ses défauts : la position n'arrive que tous les 250 ms, et reste l'ancienne juste après une recherche */
const FAUX_YT = `window.YT = {Player:function(host, o){ const p = this, box = document.createElement('iframe'); host.replaceWith(box); let t = o.playerVars.start || 0, st = 5, vu = t, at = 0; window.FYT = p;
  const now = () => st === 1 ? t + (performance.now() - at) / 1000 : t, set = s => { if (s === st) return; t = now(); at = performance.now(); st = s; setTimeout(() => o.events.onStateChange({data:s}), 60); };
  p.getCurrentTime = () => vu; p.vrai = now; p.getPlayerState = () => st; p.getDuration = () => 60; p.setPlaybackRate = () => {}; p.n = 0;
  p.seekTo = x => { p.n++; t = x; at = performance.now(); }; p.playVideo = () => { at = performance.now(); set(1); }; p.pauseVideo = () => setTimeout(() => set(2), 80);
  setInterval(() => { vu = now(); }, 250); setTimeout(() => o.events.onReady(), 50); }}; window.onYouTubeIframeAPIReady && window.onYouTubeIframeAPIReady();`;
(async () => {
  const b = await chromium.launch({args:['--autoplay-policy=no-user-gesture-required']}), errs = [], fail = m => errs.push('FAIL ' + m);
  const ctx = await b.newContext({ ...devices['iPhone 13'], viewport:{width:390,height:844}, deviceScaleFactor:1, colorScheme:CS, serviceWorkers:'block', timezoneId:'Europe/Paris' });
  await ctx.route('**/iframe_api', r => r.fulfill({contentType:'text/javascript', body:FAUX_YT}));
  await ctx.route('**/i.ytimg.com/**', r => r.fulfill({status:204, body:''}));
  await ctx.addInitScript(`sessionStorage.setItem('kz-intro','1'); if (!sessionStorage.getItem('i')) { sessionStorage.setItem('i','1'); localStorage.setItem('kuzushi.v1', ${JSON.stringify(JSON.stringify(v1))}); }`);
  await ctx.addInitScript(`addEventListener('DOMContentLoaded', () => { if (window !== top) return; VIDEOS.push({id:"clip", src:"file", ...${COURS}}, {id:"tube", src:"youtube", yt:"AAAAAAAAAAA", ...${COURS}}); });`);
  const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  const w = ms => p.waitForTimeout(ms), st = () => p.evaluate(() => ({ph:state.dv?.ph, at:state.dv?.at, n:state.dv?.items.length, t:VS.vd?.currentTime, paused:VS.vd?.paused, s:VS.s, e:VS.e, tx:document.getElementById('view').textContent, vtx:document.getElementById('vstudy')?.textContent || "", over:document.documentElement.scrollWidth}));
  const attend = (ph, ms = 20000) => p.waitForFunction(x => state.dv?.ph === x, ph, {timeout:ms}).catch(() => fail('la phase ' + ph + ' n\'arrive pas'));
  await p.goto((process.env.BASE || 'http://localhost:8791') + '/'); await w(600);

  // ---- les moments : seulement ceux où la coupe a un sens
  const M = await p.evaluate(() => VIDEOS.find(v => v.id === "clip").ch.map((c, i) => dvMoments(vidOf("clip"), i)));
  if (M[0].length !== 2 || M[0][0].n !== 1 || M[0][0].c !== 7 || M[0][0].s !== 1 || M[0][0].e !== 12 || M[0][1].n !== 2 || M[0][1].c !== 10) fail('moments de la fiche 1 : ' + JSON.stringify(M[0]));
  if (M[1].length || M[2].length) fail('moments en trop (désordre, trop proche, autre étape entre les deux, une seule étape) : ' + JSON.stringify(M.slice(1)));

  // ---- pas de vidéo sur le téléphone : rien n'est proposé pour ce cours ; YouTube, oui
  /* 4.10 : ces boutons attendent la première fiche ouverte */
  await p.evaluate(() => go("ecole", "video:tube")); await w(300); if (await p.locator('.vprog-2 [data-act="dv"], .vprog-2 [data-act="cards"]').count()) fail('réviser proposé avant la première fiche');
  await p.evaluate(() => { for (const id of ["clip", "tube"]) vkSet(fkey(vidOf(id), 0), {seen:today()}); go("ecole", "video:clip"); }); await w(400);
  if (await p.locator('.vprog-2 [data-act="dv"]').count()) fail('« En vidéo » proposé sans vidéo');
  await p.evaluate(() => go("ecole", "video:tube")); await w(400);
  if (await p.locator('.vprog-2 [data-act="dv"]').count() !== 1) fail('« En vidéo » absent pour un cours YouTube');
  await p.evaluate(() => go("ecole", "video:clip")); await w(300);
  await p.locator('input[data-vfile="clip"]').setInputFiles(__dirname + '/clip-test.webm'); await w(1200);
  if (await p.locator('.vprog-2 [data-act="dv"]').count() !== 1) fail('« En vidéo » absent alors que la vidéo est là');
  await p.screenshot({path:OUT + '0-cours.png'});

  // ---- la série, avec la vidéo du téléphone
  await p.evaluate(() => { Math.random = () => 0; }); // l'ordre ne doit pas changer d'un essai à l'autre
  await p.click('.vprog-2 [data-act="dv"]'); await w(900);
  await p.evaluate(() => { const D = state.dv; D.items.sort((a, b) => a.n - b.n); VS.key = null; render(); }); await w(500);
  let z = await st();
  if (z.n !== 2 || z.ph !== 'q' || z.paused) fail('la série ne démarre pas : ' + JSON.stringify({...z, tx:0}));
  if (/Pousse les genoux|Tes bras restent|suivre/.test(z.tx + z.vtx)) fail('la réponse est visible pendant l\'élan');
  if (!/Attrape les deux chevilles/.test(z.tx) || !/Regarde bien/.test(z.tx)) fail('ce qui précède n\'est pas rappelé : ' + z.tx.slice(0, 200));
  if (await p.locator('#vstudy .vs-tk').count()) fail('les repères des étapes trahissent la réponse');
  if (await p.locator('#vstudy .vs-acts').isVisible()) fail('la rangée de réglages est visible');
  await p.screenshot({path:OUT + '1-elan.png'});
  await attend('cut'); await w(250); z = await st();
  if (!z.paused || Math.abs(z.t - 7) > .35) fail('la coupe tombe mal : ' + z.t);
  if (/Pousse les genoux|Tes bras restent/.test(z.tx + z.vtx)) fail('la réponse est visible à la coupe');
  if (!/Et maintenant, que fais-tu/.test(z.tx)) fail('la question n\'est pas posée');
  if (z.over > 390) fail('débordement : ' + z.over);
  const by = await p.evaluate(() => { const r = document.querySelector('#view [data-act="dv-go"]').getBoundingClientRect(), v = document.querySelector('.vs-dvr').getBoundingClientRect(); return [r.top, r.bottom, r.height, v.height, v.width]; });
  if (by[1] > 844 || by[2] < 44 || by[3] < 36) fail('boutons de la coupe : ' + by);
  await p.screenshot({path:OUT + '2-coupe.png'});
  // toucher la vidéo à la coupe : on revoit l'élan, puis ça se coupe encore
  const bx = await p.locator('#vstudy .vs-tap').boundingBox(); await p.touchscreen.tap(bx.x + bx.width / 2, bx.y + 50); await w(300); z = await st();
  if (z.ph !== 'q' || z.t > 4) fail('toucher la vidéo ne la rejoue pas : ' + JSON.stringify([z.ph, z.t]));
  await attend('cut'); await w(100);
  // la réponse : la vidéo reprend là où elle s'était arrêtée
  await p.click('#view [data-act="dv-go"]'); await w(500); z = await st();
  if (z.ph !== 'a' || z.paused || z.t < 6.8 || z.t > 8.6) fail('la réponse ne reprend pas à la coupe : ' + JSON.stringify([z.ph, z.paused, z.t]));
  if (await p.evaluate(() => document.getElementById('vstudy').classList.contains('ui'))) fail('les boutons cachent le geste');
  if (!/Étape 2/.test(z.tx) || !/Pousse les genoux vers le sol/.test(z.tx) || !/À l'image Tes bras restent tendus/.test(z.tx) || !/Pourquoi Il ne peut plus te suivre/.test(z.tx)) fail('la réponse est incomplète : ' + z.tx.slice(0, 300));
  await p.screenshot({path:OUT + '3-reponse.png'});
  await p.waitForFunction(() => VS.loops > 0, null, {timeout:9000}).catch(() => fail('la réponse ne tourne pas en boucle'));
  // revoir à la fin : le moment repasse en dernier ; rien n'est noté
  await p.click('#view [data-act="dv-re"]'); await w(500); z = await st();
  if (z.at !== 1 || z.n !== 3 || z.ph !== 'q') fail('revoir à la fin : ' + JSON.stringify([z.at, z.n, z.ph]));
  // plein écran : la question et la réponse sont sur l'image
  await p.evaluate(() => vsAct("vs-rot")); await attend('cut'); await w(400);
  if (!await p.locator('.vs-dvw').isVisible() || !/que fais-tu/.test(await p.locator('.vs-dvw').textContent())) fail('plein écran : la question n\'est pas sur l\'image');
  await p.screenshot({path:OUT + '4-plein-ecran.png'});
  await p.click('.vs-dvw [data-act="dv-go"]'); await w(400);
  if (!/Étape 3\. Marche autour/.test(await p.locator('.vs-dvw').textContent())) fail('plein écran : la réponse');
  await p.click('.vs-dvw [data-act="dv-go"]'); await w(400); await p.evaluate(() => vsAct("vs-rot")); await w(400); z = await st();
  if (z.at !== 2 || !/encore une fois/.test(z.tx)) fail('le moment à revoir ne revient pas : ' + z.at);
  // au clavier : Espace montre, Espace passe
  await p.evaluate(() => document.activeElement?.blur()); await p.keyboard.press(' '); await w(300);
  if ((await st()).ph !== 'a') fail('Espace ne montre pas la suite'); await p.keyboard.press(' '); await w(500); z = await st();
  if (!/Série terminée/.test(z.tx) || await p.locator('#vstudy').count()) fail('la fin de la série : ' + z.tx.slice(0, 120));
  await p.screenshot({path:OUT + '5-fin.png'});
  const N = await p.evaluate(() => ({sr:allFiches().filter(z => vk(z.k).sr).length, j:Object.keys(P().revDays || {}).length}));
  if (N.sr || N.j) fail('quelque chose a été noté : ' + JSON.stringify(N));
  // la fiche retrouve son lecteur normal
  await p.evaluate(() => go("ecole", "fiche:clip:0")); await w(1000);
  const F = await p.evaluate(() => ({dv:VS.dv, s:VS.s, e:VS.e, tk:document.querySelectorAll('#vstudy .vs-tk').length, cls:document.getElementById('vstudy').className, seg:document.querySelector('.vs-seg').textContent, acts:!!document.querySelector('.vs-acts')?.offsetParent}));
  if (F.dv || F.s !== 0 || F.e !== 20 || F.tk !== 3 || /\bdv/.test(F.cls) || !/Extrait/.test(F.seg)) fail('le lecteur de la fiche a gardé le mode devine : ' + JSON.stringify(F));
  // et de la fiche à « Devine », la légende de l'étape ne traîne pas
  await p.evaluate(() => { fkStepPick(1); dvStart("cours", "clip"); }); await w(500); z = await st();
  if (/Pousse les genoux/.test(z.vtx)) fail('la légende de la fiche traîne sur la vidéo');

  // ---- YouTube : la position arrive en retard, la coupe tient quand même
  await p.evaluate(() => { dvStart("cours", "tube"); }); await w(700);
  await p.evaluate(() => { state.dv.items.sort((a, b) => a.n - b.n); VS.key = null; render(); }); await attend('cut'); await w(500);
  let y = await p.evaluate(() => ({v:FYT.vrai(), st:FYT.getPlayerState()}));
  if (y.st !== 2 || y.v < 6.2 || y.v > 7.5) fail('YouTube : la coupe tombe à ' + JSON.stringify(y));
  await p.click('#view [data-act="dv-go"]'); await w(900);
  y = await p.evaluate(() => ({v:FYT.vrai(), st:FYT.getPlayerState()}));
  if (y.st !== 1 || y.v < 6.5) fail('YouTube : la réponse ne joue pas : ' + JSON.stringify(y));
  // moment suivant : l'ancienne position (après la nouvelle coupe) ne doit pas couper tout de suite
  await p.evaluate(() => { const D = state.dv; D.items = [D.items[1], D.items[0]].map(x => ({...x})); D.at = 0; D.ph = "a"; FYT.seekTo(18); }); await w(300);
  await p.click('#view [data-act="dv-go"]'); await w(350);
  if ((await st()).ph !== 'q') fail('YouTube : coupé sur l\'ancienne position');
  await p.screenshot({path:OUT + '6-youtube.png'});

  // ---- le Dojo : à côté des cartes, sans ligne de plus
  await p.evaluate(() => go("ecole")); await w(500);
  const E = await p.evaluate(() => [...document.querySelectorAll('.cd-entries button')].map(x => [x.textContent.trim(), Math.round(x.getBoundingClientRect().top), (r => { r.selectNodeContents(x); return r.getBoundingClientRect().width <= x.offsetWidth; })(document.createRange()), Math.round(x.offsetHeight)]));
  if (E.length !== 2 || E[0][1] !== E[1][1] || !E.every(x => x[2] && x[3] >= 44)) fail('entrées du Dojo : ' + JSON.stringify(E));
  await p.screenshot({path:OUT + '7-dojo.png'});
  // sans réseau, un cours YouTube ne se propose pas ; la vidéo du téléphone, si
  await ctx.setOffline(true); await w(100);
  const HL = await p.evaluate(() => [dvAny("cours", "tube"), dvAny("cours", "clip")]); if (HL[0] || !HL[1]) fail('hors ligne : ' + HL);
  await ctx.setOffline(false);
  // au rechargement, l'écran sans série propose de commencer
  await p.evaluate(() => { state.dv = null; go("ecole", "devine"); }); await w(300);
  if (await p.locator('#view [data-act="dv"]').count() !== 1) fail('écran sans série');
  console.log(CS, errs.length ? errs.join('\n') : 'OK'); process.exitCode = errs.length ? 1 : 0; await b.close();
})().catch(e => { console.error(e); process.exit(1); });
