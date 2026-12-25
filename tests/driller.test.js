// 2.143 — Driller à deux (driller.js) : on choisit des techniques d'un plan, le téléphone fait le reste. L'extrait en boucle sans le son,
// l'étape que montre l'image, chacun son tour, la pause, l'étape gardée, l'app fermée par iOS, la fin qui note la date toute seule.
const {chromium, devices} = require('./pw'), COURS = require('./fixtures/deux-cours'), fs = require('fs');
const CS = process.env.CS || 'light', OUT = __dirname + '/shots/' + CS + '-DRILLER-'; const errs = [], fail = m => { errs.push('FAIL ' + m); console.log('FAIL', m); };
const CLIP = fs.readFileSync(__dirname + '/clip-test.webm').toString('base64');
const v1 = {v:1, logs:{}, prof:{age:24, height:173, startW:71.4, blockStart:'2026-11-23', weights:{}, courses:COURS}, meta:{onboarded:true, hideInstall:true, vu:'2026-12-23', neuf:'3.0'}};
/* un faux YouTube qui avance avec l'horloge du test et note s'il est muet */
const FAUX_YT = `window.YT = {Player:function(host, o){ const p = this, box = document.createElement('iframe'); host.replaceWith(box); let t = o.playerVars.start || 0, st = 5, vu = t, at = 0; window.FYT = p; p.vars = o.playerVars;
  Object.assign(p, {getCurrentTime:() => st === 1 ? t + (performance.now() - at) / 1000 : t, getPlayerState:() => st, getDuration:() => 40, playVideo(){ if (st !== 1) { at = performance.now(); st = 1; } }, pauseVideo(){ t = p.getCurrentTime(); st = 2; }, seekTo(x){ t = x; at = performance.now(); }, setPlaybackRate(){}, mute(){ p.muet = 1; }, destroy(){}});
  setTimeout(() => o.events.onReady(), 50); }}; window.onYouTubeIframeAPIReady && window.onYouTubeIframeAPIReady();`;
(async () => {
  const b = await chromium.launch({args:['--autoplay-policy=no-user-gesture-required']});
  const mk = async (o = {}, pc) => {
    const ctx = await b.newContext({...(pc ? {viewport:{width:1440,height:900}} : {...devices['iPhone 13'], viewport:{width:390,height:844}}), deviceScaleFactor:1, colorScheme:CS, serviceWorkers:'block', timezoneId:'Europe/Paris', reducedMotion:'reduce', ...o});
    await ctx.clock.install({time:new Date('2026-12-23T18:00:00+01:00')}); await ctx.route(/raw\.githubusercontent|api\.github|ytimg/, r => r.abort()); await ctx.route('**/iframe_api', r => r.fulfill({contentType:'text/javascript', body:FAUX_YT}));
    await ctx.addInitScript(`sessionStorage.setItem('kz-intro','1'); if (!localStorage.getItem('kuzushi.v1')) localStorage.setItem('kuzushi.v1', ${JSON.stringify(JSON.stringify(v1))});
      window.DIT = []; window.SpeechSynthesisUtterance = function(t){ this.text = t; }; Object.defineProperty(window, 'speechSynthesis', {value:{speaking:false, speak:u => DIT.push(u.text), cancel(){}, getVoices:() => []}});`);
    const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error' && !/Failed to load|ERR_FAILED/.test(m.text())) errs.push(m.text()); });
    p.setDefaultTimeout(6000); await p.goto((process.env.BASE || 'http://localhost:8791') + '/'); await p.clock.runFor(900); await clip(p); return p;
  };
  /* la vidéo du premier cours est sur le téléphone */
  const clip = p => p.evaluate(b => { const bl = new Blob([Uint8Array.from(atob(b), c => c.charCodeAt(0))], {type:'video/webm'}); vMem['cours-a'] = bl; vInfo['cours-a'] = {size:bl.size}; }, CLIP);
  const p = await mk(), J = (f, a) => p.evaluate(f, a), run = ms => p.clock.runFor(ms), saute = async ms => { for (let r = ms; r > 0; r -= 5e3) await p.clock.fastForward(Math.min(r, 5e3)); await run(300); }, txt = (s, q = p) => q.evaluate(s => document.querySelector(s)?.innerText.replace(/\s+/g, ' ').trim() || '', s);
  const tient = async (q, n) => { const z = await q.evaluate(() => { const d = document.querySelector('#runner .di'), r = document.querySelector('#runner'), t = document.querySelector('.dg-t .on'), n = document.querySelector('#runner .di-n'), u = [...d.querySelectorAll('button')].filter(b => b.offsetHeight < 40 || b.offsetWidth < 40).map(b => b.dataset.act); return [d.offsetHeight - r.clientHeight, document.documentElement.scrollWidth - innerWidth, u.join(), t && n ? Math.round(n.getBoundingClientRect().top - t.getBoundingClientRect().bottom) : 0]; }); if (z[0] > 1 || z[1] > 0 || z[2] || z[3] < 0) fail(`${n} dépasse, se chevauche ou se touche mal : ${z}`); };
  const attend = async (f, n) => { for (let i = 0; i < 40; i++) { if (await J(f)) return; await run(100); await p.waitForTimeout(25); } fail(n); };

  // 1. depuis un plan : la position qu'on a sous les yeux d'abord, déjà cochée ; la durée se calcule
  await J(() => { go('jeu'); state.crf = 'cours-a'; render(); }); await run(400); await p.click('[data-act="dg-open"]'); await run(300);
  const C = await J(() => [...document.querySelectorAll('.dg-l section')].map(s => s.querySelector('h3').innerText + ' : ' + [...s.querySelectorAll('.dg-r')].map(r => (r.getAttribute('aria-checked') === 'true' ? '+' : '-') + r.innerText.trim()).join(', ')).join(' | '));
  if (C !== 'Headquarters : +Knee cut, +Leg drag | Side control : -Monter en mount | Leg drag : -Passer dans son dos') fail('le choix : ' + C);
  if (await txt('#dg-go') !== 'Driller 2 techniques, 9 min') fail('la durée : ' + await txt('#dg-go')); await p.screenshot({path:OUT + '1-choix.png'});
  await p.click('[data-act="dg-m"][data-v="1"]'); if (await txt('#dg-go') !== 'Driller 2 techniques, 5 min') fail('une minute : ' + await txt('#dg-go'));
  await p.click('.dg-r[data-k="1:0"]'); if (!/^Driller 3 techniques/.test(await txt('#dg-go'))) fail('en ajouter une'); for (const k of ['1:0', '0:0', '0:1']) await p.click(`.dg-r[data-k="${k}"]`); if (!await J(() => document.querySelector('#dg-go').disabled)) fail('rien de coché'); for (const k of ['0:0', '0:1']) await p.click(`.dg-r[data-k="${k}"]`);

  // 2. se mettre en place, puis à toi : l'extrait seul tourne, sans le son ; l'étape est celle de l'image, avec l'erreur à éviter
  await p.click('#dg-go'); await run(300); await attend(() => DG.vd?.readyState >= 2, 'la vidéo ne se charge pas');
  if (await txt('.dg-w p') !== "Toi d'abord" || await txt('.dg-w h1') !== 'Knee cut' || !/Depuis : Headquarters/.test(await txt('.dg-w small')) || !/Technique 1 sur 2/.test(await txt('.di-top')) || !/^0:1[0-2]$/.test(await txt('#rclock'))) fail('en place : ' + await txt('#runner')); await tient(p, 'en place');
  if (await J(() => !DG.vd.muted || DG.s !== 6 || DG.e !== 20)) fail('l\'extrait : ' + await J(() => [DG.vd.muted, DG.s, DG.e]));
  await run(12000); if (await txt('.dg-w p') !== 'À toi' || !/^(1:00|0:5\d)$/.test(await txt('#rclock')) || !/Étape 1 sur 3/.test(await txt('#dg-lo')) || !/Prends l'underhook.*À éviter N'ouvre pas ton coude/.test(await txt('.dg-t .on')) || !/Ton partenaire/.test(await txt('.gd-nx'))) fail('à toi : ' + await txt('#runner')); await tient(p, 'à toi'); await p.screenshot({path:OUT + '2-a-toi.png'});
  const va = async t => { await J(t => { DG.vd.currentTime = t; }, t); await p.waitForTimeout(120); await run(900); await p.waitForTimeout(60); await run(50); };
  await va(12); if (!/Coupe sa cuisse/.test(await txt('.dg-t .on')) || await J(() => DG.n) !== 1) fail('l\'étape suit l\'image : ' + await txt('.dg-t .on'));
  await va(24); if (await J(() => DG.vd.currentTime) > 9 || await J(() => DG.n) !== 0) fail('l\'extrait repart du début : ' + await J(() => [DG.vd.currentTime, DG.n]));

  // 3. garder une étape : son moment tourne seul ; la relâcher
  await p.click('[data-act="dg-st"][data-v="-1"]'); await run(100); if (!/Étape 3 en boucle/.test(await txt('#dg-lo')) || !/Colle ta poitrine/.test(await txt('.dg-t .on'))) fail('garder une étape : ' + await txt('#dg-lo')); await va(8); if (await J(() => DG.vd.currentTime) < 13.5 || await J(() => DG.n) !== 2) fail('son moment seulement : ' + await J(() => DG.vd.currentTime));
  await p.click('#dg-lo'); await run(100); if (await J(() => DG.lock) != null) fail('relâcher une étape');
  // la pause arrête tout, le temps et l'image
  await p.click('#runner .gd-c [data-act="run-pause"]'); await run(200); const c0 = await txt('#rclock'); await run(9000); if (await txt('#rclock') !== c0 || !await J(() => DG.vd.paused) || await txt('.dg-w p') !== 'En pause') fail('pause : ' + await txt('.dg-w')); await tient(p, 'en pause'); await p.click('#runner .gd-c [data-act="run-pause"]'); await run(200); if (await J(() => DG.vd.paused)) fail('la vidéo ne repart pas');

  // l'iPhone en économie d'énergie refuse de lancer l'image : elle montre « lecture », les étapes passent quand même ; un toucher la relance
  await J(() => { const v = DG.vd; v.pause(); v.play2 = v.play; v.play = () => Promise.reject(new Error('refusé')); }); await run(4000); const nE = await J(() => DG.n); if (!await J(() => document.querySelector('.dg-v').classList.contains('stop'))) fail('image refusée : rien ne le montre'); await run(9000); if (await J(() => DG.n) === nE) fail('image refusée : les étapes restent bloquées');
  await J(() => { DG.vd.play = DG.vd.play2; }); await p.click('.dg-v'); await p.waitForTimeout(150); await run(600); if (await J(() => DG.vd.paused || run.hold || document.querySelector('.dg-v').classList.contains('stop'))) fail('un toucher ne relance pas l\'image');

  // 4. changer : ton partenaire, puis la technique suivante, sans que le lecteur soit recréé
  await J(() => { window.VID = DG.vd; }); await saute(await J(() => remain()) + 200); if (await txt('.dg-w p') !== 'Changez') fail('changez'); await saute(8000); if (await txt('.dg-w p') !== 'Ton partenaire' || !/Leg drag/.test(await txt('.gd-nx'))) fail('ton partenaire : ' + await txt('#runner')); await tient(p, 'ton partenaire');
  await p.click('[data-act="run-next"]'); await run(300); if (await txt('.dg-w h1') !== 'Leg drag' || !/Technique 2 sur 2/.test(await txt('.di-top')) || await J(() => DG.vd !== window.VID || DG.s !== 20)) fail('technique suivante : ' + await txt('.di-top') + await J(() => [DG.vd !== window.VID, DG.s])); await saute(15000);

  // 5. iOS ferme l'app : on la retrouve au même tour
  const k0 = await J(() => run.k); await J(() => flush()); await p.reload(); await run(900); if (await J(() => run?.kind) !== 'drill' || await J(() => run.k) !== k0 || await txt('.dg-w h1') !== 'Leg drag') fail('drill perdu après fermeture : ' + await J(() => [run?.kind, run?.k]) + ' au lieu de ' + k0);

  // 6. la fin : rien à remplir, la date est notée, « À apprendre » devient « En cours », et ça s'annule
  for (let i = 0; i < 40 && await J(() => !!run); i++) await saute(5000); const fin = await txt('#toast'); if (!/^Drill terminé : 2 techniques, \d min\. 2 fiches passent « En cours »\./.test(fin)) fail('la fin : ' + fin);
  const st = () => J(() => ['cours-a/knee-cut', 'cours-a/leg-drag'].map(k => vkStatus(k) + ' ' + (vk(k).dr || '')).join()); if (await st() !== 'cours 2026-12-23,cours 2026-12-23') fail('les fiches : ' + await st()); if (await p.locator('#runner').count() || await J(() => localStorage.getItem('kuzushi.run'))) fail('le drill laisse quelque chose derrière lui');
  await p.click('#toast button'); await run(300); if (await st() !== 'apprendre ,apprendre ') fail('annuler : ' + await st());

  // 7. arrêté en route : la technique commencée compte si on y a passé une demi-minute ; « Reprendre » y revient
  await clip(p); await J(() => { const v = vidOf('cours-a'); startRunner(null, 'drill', {T:[dgIt(v, 1), dgIt(v, 2)], m:1, duo:0}); }); await run(300); await saute(12000); if (await txt('.dg-w p') || !/0:5\d|1:00/.test(await txt('#rclock'))) fail('toi seul : ' + await txt('.dg-w')); await saute(35000); await p.click('[data-act="run-close"]'); await run(400);
  if (!/^Drill arrêté : 1 technique, 1 min\. Sa fiche passe « En cours »\. ?Reprendre$/.test(await txt('#toast'))) fail('arrêté : ' + await txt('#toast')); await p.click('#toast button'); await run(500); if (!await p.locator('#runner').count() || await J(() => run.k) !== 1) fail('reprendre'); await J(() => stopRunner());
  // la fiche s'en souvient, sans rien demander
  if (!/Drillée/.test(await J(() => String(fkHist(vk('cours-a/knee-cut')))))) fail('l\'historique de la fiche');

  // 8. sans vidéo : l'étape prend la place et passe au temps de la lire ; la voix annonce, puis lit chaque étape une seule fois
  await J(() => { P().voix = true; DIT.length = 0; const v = vidOf('cours-b'); startRunner(null, 'drill', {T:[dgIt(v, 0)], m:1, duo:1}); }); await run(400); if (!await J(() => document.querySelector('.dg-v').hidden && document.querySelector('#runner .di').classList.contains('nov'))) fail('sans vidéo'); await saute(12000); await p.screenshot({path:OUT + '3-sans-video.png'}); await tient(p, 'sans vidéo');
  await run(3000); if (await J(() => DG.n) !== 0) fail('l\'étape passe trop vite'); await run(6000); if (await J(() => DG.n) !== 1) fail('l\'étape ne passe pas'); await run(14000);
  const D = await J(() => DIT); if (D[0] !== "Smash pass. Toi d'abord." || D[1] !== 'À toi.' || D.filter(t => /Pousse ses genoux/.test(t)).length !== 1 || D.filter(t => /Descends ta hanche/.test(t)).length !== 1) fail('la voix : ' + JSON.stringify(D)); await J(() => { P().voix = false; stopRunner(); });
  // YouTube : sans le son, au bon moment, en boucle
  await J(() => { vidOf('cours-b').yt = 'abcdefghijk'; startRunner(null, 'drill', {T:[dgIt(vidOf('cours-b'), 1)], m:2, duo:0}); }); await attend(() => window.FYT && DG.vd?.readyState, 'YouTube'); await run(1500); if (await J(() => FYT.vars.mute !== 1 || !FYT.muet || FYT.getCurrentTime() < 12 || FYT.getCurrentTime() > 15)) fail('YouTube : ' + await J(() => [FYT.vars.mute, FYT.muet, FYT.getCurrentTime()]));
  await run(4600); if (await J(() => DG.n) !== 1) fail('YouTube, deuxième étape : ' + await J(() => [DG.n, FYT.getCurrentTime()])); await run(7000); if (await J(() => FYT.getCurrentTime()) > 24) fail('YouTube ne boucle pas : ' + await J(() => FYT.getCurrentTime())); await J(() => { stopRunner(); delete vidOf('cours-b').yt; });

  // 9. les autres portes : « Plus » d'une fiche, un cours au tapis, un drill du club, une séance positionnelle
  await J(() => { closeSheet(true); go('ecole', 'fiche:cours-a:1'); }); await run(400); await J(() => { document.querySelector('details.fk-plus').open = true; }); await p.click('details.fk-plus [data-act="dg-fiche"]'); await run(300); if (await txt('.sheet h2') !== 'Knee cut' || !/^Commencer/.test(await txt('#dg-go'))) fail('depuis une fiche : ' + await txt('.sheet')); await J(() => closeSheet(true));
  await J(() => { vkSetStatus('cours-a/knee-cut', 'cours'); vkSetStatus('cours-b/smash-pass', 'retravailler'); go('seances', sessions('combat')[0].id); }); await run(400); if (!/Knee cut, Smash pass|Smash pass, Knee cut/.test(await txt('[data-act="dg-mien"]'))) fail('un cours au tapis : ' + await txt('[data-act="dg-mien"]')); await p.click('[data-act="dg-mien"]'); await run(300); if (!/^Driller 2 techniques/.test(await txt('#dg-go'))) fail('tes fiches en cours : ' + await txt('.sheet')); await J(() => closeSheet(true));
  await J(() => { CLUBDR.at = Date.now(); P().bibOut = {'cours-a':{id:'x1'}}; CLUBDR.list = [{id:'d1', date:today(), h:'19:00', note:'', by:'Yanis', items:[{b:'x1', c:'Passer avec le genou', t:'Leg drag', i:2, s:20}]}]; go('ecole', 'drill:d1'); }); await run(400); const CL = await J(() => [...document.querySelectorAll('#view .btn.block')].map(b => b.innerText.trim() + (b.classList.contains('sec') ? '' : ' !')).join(' | '));
  if (!/^Lancer le drill ! \| Réviser ces passages en cartes \|/.test(CL)) fail('le drill du club, le jour même : ' + CL); await p.click('[data-act="dg-club"]'); await run(300); if (await txt('.sheet h2') !== 'Leg drag') fail('drill du club : ' + await txt('.sheet')); await J(() => closeSheet(true));
  await J(() => { const j = jeu(); j.s.push({id:'s1', n:'Demi-garde', note:'', dep:1}); drillSheet('j:s1'); }); await run(300); await p.click('[data-act="pg-rnd"]'); await run(200); await saute(10500); if (await J(() => run?.kind) !== 'rounds' || !/Départ : Demi-garde\. Toi :/.test(await txt('#runner .gd-i'))) fail('séance positionnelle : ' + await txt('#runner')); await tient(p, 'séance positionnelle'); await J(() => stopRunner());

  // 10. tout tient, même la plus longue étape : petit téléphone, téléphone couché, ordinateur
  const long = 'Pose ta main au sol tout près de son aisselle, garde le coude collé, puis glisse ton genou en travers de sa cuisse jusqu\'à toucher le tapis de l\'autre côté sans relâcher ton poids.';
  await Promise.all([[{viewport:{width:375,height:667}}, 0, '4-petit'], [{viewport:{width:844,height:390}}, 0, '5-couche'], [{}, 1, '6-pc']].map(async ([o, pc, n]) => { const q = await mk(o, pc); await q.evaluate(l => { const v = vidOf('cours-a'); v.ch[1].det[0][0] = l; startRunner(null, 'drill', {T:[dgIt(v, 1)], m:1, duo:1}); }, long); await q.clock.runFor(300); await q.clock.fastForward(12500); await q.clock.runFor(300); await tient(q, n); await q.screenshot({path:OUT + n + '.png'}); await q.context().close(); }));

  console.log(errs.length ? errs.join('\n') : 'driller OK'); await b.close(); if (errs.length) process.exitCode = 1;
})();
