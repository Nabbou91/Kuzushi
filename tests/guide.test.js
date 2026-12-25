// 2.141 — les séances guidées en plein écran (guide.js) : une étape à la fois, le temps en grand, rien qui dépasse, la pause, le téléphone
// verrouillé, l'app fermée par iOS, la fin comptée toute seule, l'arrêt en route, les rounds, le clavier, la voix.
const {chromium, devices} = require('./pw');
const CS = process.env.CS || 'light', OUT = 'tests/shots/guide-' + CS + '-'; const errs = [], fail = m => { errs.push('FAIL ' + m); console.log('FAIL', m); };
const v1 = {v:1, logs:{}, prof:{age:24, height:173, startW:71.4, blockStart:'2026-11-23', weights:{}}, meta:{onboarded:true, hideInstall:true, vu:'2026-12-23', neuf:'3.0'}};
(async () => {
  const b = await chromium.launch();
  const mk = async (o = {}, clavier) => {
    const ctx = await b.newContext({...(clavier ? {viewport:{width:1280,height:800}} : {...devices['iPhone 13'], viewport:{width:390,height:844}}), colorScheme:CS, serviceWorkers:'block', timezoneId:'Europe/Paris', reducedMotion:'reduce', ...o});
    await ctx.clock.install({time:new Date('2026-12-23T18:00:00+01:00')}); await ctx.route(/raw\.githubusercontent|api\.github|ytimg/, r => r.abort());
    await ctx.addInitScript(`sessionStorage.setItem('kz-intro','1'); if (!localStorage.getItem('kuzushi.v1')) localStorage.setItem('kuzushi.v1', ${JSON.stringify(JSON.stringify(v1))});
      window.DIT = []; window.SpeechSynthesisUtterance = function(t){ this.text = t; }; Object.defineProperty(window, 'speechSynthesis', {value:{speak:u => DIT.push(u.text), cancel(){}, getVoices:() => []}});`);
    const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error' && !/Failed to load|ERR_FAILED/.test(m.text())) errs.push(m.text()); });
    p.setDefaultTimeout(6000); await p.goto((process.env.BASE || 'http://localhost:8791') + '/'); await p.clock.runFor(900); return p;
  };
  const p = await mk(), J = (f, a) => p.evaluate(f, a), run = ms => p.clock.runFor(ms), saute = async (ms, pas = 5e3) => { for (let r = ms; r > 0; r -= pas) await p.clock.fastForward(Math.min(r, pas)); await run(300); }, txt = s => J(s => document.querySelector(s)?.innerText.replace(/\s+/g, ' ').trim() || '', s);
  const tient = async (q, n) => { const z = await q.evaluate(() => { const d = document.querySelector('#runner .di'), r = document.querySelector('#runner'), u = [...d.querySelectorAll('button')].filter(b => b.offsetHeight < 44).map(b => b.dataset.act); return [d.offsetHeight - r.clientHeight, document.documentElement.scrollWidth - innerWidth, u.join()]; }); if (z[0] > 1 || z[1] > 0 || z[2]) fail(`${n} dépasse ou se touche mal ${z}`); };
  const shot = async (n, q = p) => { await q.screenshot({path:OUT + n + '.png'}); };

  // 1. les étirements : se mettre en place, tenir, changer ; le temps, les consignes et la suite, sans défiler
  await J(() => openSession('souplesse')); await run(300); const n0 = await J(() => S('souplesse').items.length); if (await p.locator('.st-l .st').count() !== n0 || await p.locator('.st[open]').count()) fail('la page ne liste pas les étirements par leur nom');
  await shot('1-page'); await p.click('.sl-go'); await run(300);
  const premier = await J(() => stretchOf(S('souplesse').items[0]).n);
  if (await txt('#runner h1') !== premier || !/^Place-toi/.test(await txt('#runner .di-k')) || !/^0:0[78]$/.test(await txt('#rclock')) || !/Étape 1 sur/.test(await txt('#runner .di-top'))) fail('mise en place : ' + await txt('#runner')); await tient(p, 'se placer');
  if (await J(() => getComputedStyle(document.querySelector('#scroller')).visibility) !== 'hidden') fail('la page se voit derrière');
  await run(9000); if (/Place-toi/.test(await txt('#runner .di-k')) || !await txt('#runner .gd-i') || !/^Ensuite/.test(await txt('#runner .gd-nx'))) fail('tenir : ' + await txt('#runner')); await tient(p, 'tenir'); await shot('2-tenir');
  // pause : le temps ne bouge plus ; il reprend où il en était
  await p.click('#runner .gd-c [data-act="run-pause"]'); const c0 = await txt('#rclock'); await saute(30000, 1e4); if (await txt('#rclock') !== c0 || !/Reprendre/.test(await txt('#runner .gd-c')) || !/En pause/.test(await txt('#runner .di-k'))) fail('pause'); await shot('3-pause');
  await p.click('#runner .gd-c [data-act="run-pause"]'); await run(1200); const s = t => { const [a, b] = t.split(':').map(Number); return a * 60 + b; }; if (s(c0) - s(await txt('#rclock')) > 3 || s(c0) - s(await txt('#rclock')) < 1) fail('reprise après la pause ' + c0 + ' ' + await txt('#rclock'));
  // revenir en arrière : le début de l'étape, puis celle d'avant ; avancer
  await run(6000); await p.click('[data-act="run-prev"]'); await run(100); if (!/Place-toi/.test(await txt('#runner .di-k')) || !/Étape 1 sur/.test(await txt('#runner .di-top'))) fail('revenir au début de l\'étape');
  await p.click('[data-act="run-next"]'); await run(100); await p.click('[data-act="run-next"]'); await run(100); if (!/Étape 2 sur/.test(await txt('#runner .di-top'))) fail('étape suivante ' + await txt('#runner .di-top')); await p.click('[data-act="run-prev"]'); await run(100); if (!/Étape 1 sur/.test(await txt('#runner .di-top'))) fail('étape précédente');

  // 2. téléphone verrouillé quatre minutes : au retour, on est là où on en serait
  const at = await J(() => { let t = Date.now() + 24e4, k = run.k, e = run.end; while (e <= t) { k++; e += run.p[k].s * 1000; } return k; });
  await J(() => { clearInterval(run.iv); }); await p.clock.setSystemTime(new Date(await J(() => Date.now()) + 24e4)); await J(() => { document.dispatchEvent(new Event('visibilitychange')); run.iv = setInterval(drawRunner, 250); }); await run(300);
  if (await J(() => run.k) !== at) fail(`après quatre minutes verrouillé : étape ${await J(() => run.k)} au lieu de ${at}`);
  // l'app fermée par iOS : on retrouve la séance, à la même étape
  const k0 = await J(() => run.k); await J(() => flush()); await p.reload(); await run(900); if (await J(() => run?.k) !== k0 && await J(() => run?.k) !== k0 + 1 || !await p.locator('#runner').count()) fail('séance perdue après fermeture ' + k0 + ' ' + await J(() => run?.k));

  // 3. s'arrêter en route : trois choix, et compter ce qui est fait
  await p.click('[data-act="run-close"]'); await run(200); if (!/Tu t'arrêtes là/.test(await txt('#sheet, .sheet'))) fail('arrêt : pas de question'); await shot('4-arret');
  await p.click('[data-act="run-back"]'); await run(300); if (await J(() => run?.hold !== false)) fail('« Reprendre »');
  // aller au bout : c'est noté tout seul, et l'écran de fin le dit
  await saute(16 * 6e4, 2e4); if (await p.locator('#runner').count() || !await J(() => getLog(today(), 'souplesse')?.done)) fail('fin des étirements non comptée'); const f = await txt('#fin'); if (!/Souplesse/.test(f) || !/min/.test(f) || !/étirements/.test(f) || !/Ne pas compter cette séance/.test(f)) fail('écran de fin : ' + f);
  await p.click('[data-act="fin-undo"]'); await run(300); if (await J(() => getLog(today(), 'souplesse'))) fail('« Ne pas compter »');

  // 4. le cardio : tout de suite l'échauffement, la zone cardiaque sous le temps, compter une partie, le temps vraiment fait
  await J(() => { go('seances', 'cardio'); }); await run(300); if (!/Bloc fort/.test(await txt('.gd-p'))) fail('le programme du cardio'); await p.click('.sl-go'); await run(300); if (/Prépare/.test(await txt('#runner'))) fail('le cardio ne démarre pas tout de suite');
  await p.click('[data-act="run-next"]'); await run(2000); if (!/bpm/.test(await txt('#runner .di-q'))) fail('zone cardiaque'); await tient(p, 'cardio'); await shot('5-cardio');
  await saute(5 * 6e4, 3e4); await p.click('[data-act="run-close"]'); await run(200); await p.click('[data-act="run-count"]'); await run(300); const L = await J(() => getLog(today(), 'cardio')); if (L?.minutes !== 5 || !L.done) fail('compter une partie ' + JSON.stringify(L));
  await p.click('#toast button'); await run(200); if (await J(() => getLog(today(), 'cardio'))) fail('annuler le cardio');
  // à peine commencée : elle se ferme, et se reprend
  await p.click('.sl-go'); await run(4000); await p.click('[data-act="run-close"]'); await run(200); if (await p.locator('#runner').count() || await p.locator('#scrim').count()) fail('fermer une séance à peine commencée'); await p.click('#toast button'); await run(300); if (!await p.locator('#runner').count()) fail('« Reprendre » du message'); await J(() => stopRunner());

  // 5. les rounds : réglés une fois, lancés depuis Séances ; le chrono occupe l'écran ; notés sur le cours, durée comprise
  await J(() => go('seances')); await run(200); await p.click('[data-act="rnd-open"]'); await run(200); await p.click('[data-act="rnd"][data-f="n"][data-d="-1"]'); await p.click('[data-act="rnd"][data-f="w"][data-d="-1"]'); if (await J(() => JSON.stringify(P().rnd)) !== '{"n":4,"w":330,"r":60}') fail('réglage des rounds ' + await J(() => JSON.stringify(P().rnd))); await shot('6-reglage');
  await p.click('[data-act="rnd-go"]'); await run(300); if (!/Prépare-toi/.test(await txt('#runner')) || !/Round 1 sur 4/.test(await txt('#runner h1'))) fail('rounds : ' + await txt('#runner')); await run(12000); await tient(p, 'round'); const px = await J(() => parseFloat(getComputedStyle(document.querySelector('#rclock')).fontSize)); if (px < 150) fail('le temps du round est trop petit ' + px); await shot('7-round');
  await J(() => stopRunner()); await J(() => startRunner('grappling', 'rounds')); await saute(27 * 6e4, 3e4); const G = await J(() => getLog(today(), 'grappling')); if (G?.rounds !== 4 || !G.done || !G.minutes) fail('rounds non notés ' + JSON.stringify(G)); await J(() => { mvFinOff?.(); }).catch(() => {}); await J(() => document.querySelector('[data-act="fin-ok"]')?.click()); await run(300);

  // 6. la voix, si on la demande : chaque étape est annoncée ; coupée, elle se tait
  await J(() => { DIT.length = 0; startRunner('souplesse'); }); await run(1500); if (await J(() => DIT.length)) fail('la voix parle sans qu\'on la demande'); await p.click('[data-act="run-voix"]'); await run(10000); const dit = await J(() => DIT.join('|')); if (!/chaque étape/.test(dit) || !/activée/.test(await txt('.gd-v'))) fail('voix : ' + dit); await J(() => { DIT.length = 0; }); await saute(65000); if (!await J(() => DIT.length)) fail('la voix n\'annonce pas la suite'); await J(() => { P().voix = false; stopRunner(); });

  // 7. un effort en distance : le temps monte, « Fait » passe à la suite, la distance est notée
  await J(() => { addSession({id:'course', type:'cardio', name:'Fractions', machine:'Course', proto:'perso', blocks:[{l:'Effort', n:2, m:'d', v:1000, r:60}]}); startRunner('course'); }); await run(300);
  while (await J(() => run.p[run.k].s > 0)) { await p.click('[data-act="run-next"]'); await run(100); } await run(15000); if (await txt('#rclock') !== '0:15' || !/Fait/.test(await txt('#runner .gd-c'))) fail('effort en distance ' + await txt('#runner')); await shot('8-distance');
  await saute(2e5, 2e4); for (let i = 0; i < 9 && await J(() => !!run); i++) { await p.click('[data-act="run-next"]'); await run(100); } await run(300); if (await J(() => getLog(today(), 'course')?.km) !== 2) fail('distance notée ' + await J(() => JSON.stringify(getLog(today(), 'course'))));

  // 8. petit écran, couché : tout tient ; le plus long des étirements
  for (const [w, h] of [[375, 667], [844, 390], [320, 568]]) { const q = await mk({viewport:{width:w, height:h}}); await q.evaluate(() => { const L = CATALOG.ST.map(s => [s.id, s.how.join(' ').length + (s.feel || '').length]).sort((a, b) => b[1] - a[1]); addSession({id:'essai', type:'mobilite', name:'Essai', items:[L[0][0]], dur:5}); startRunner('essai'); }); await q.clock.runFor(12000); if (w > 320) await tient(q, `étirement ${w}×${h}`); await shot(`9-${w}`, q);
    for (const [id, kd, k] of [['cardio', 'cardio', 1], ['grappling', 'rounds', 1]]) { await q.evaluate(([id, kd]) => { startRunner(id, kd); drawRunner(); }, [id, kd]); await q.click('[data-act="run-next"]'); await q.clock.runFor(1500); await tient(q, `${kd} ${w}×${h}`); } await q.context().close(); }

  // 9. au clavier, sur un ordinateur
  const o = await mk({}, true); await o.evaluate(() => startRunner('cardio')); await o.clock.runFor(1000); await o.keyboard.press('ArrowRight'); await o.clock.runFor(200); if (await o.evaluate(() => run.k) !== 1) fail('→ au clavier'); await o.keyboard.press(' '); if (!await o.evaluate(() => run.hold)) fail('Espace au clavier'); await shot('10-pc', o); await o.keyboard.press('Escape'); await o.clock.runFor(200); if (await o.evaluate(() => !!run)) fail('Échap au clavier');
  console.log('errors', JSON.stringify(errs)); process.exitCode = errs.length ? 1 : 0; await b.close();
})().catch(e => { console.log('FAIL', e.message.split('\n')[0], e.stack.split('\n').find(l => /guide\.test/.test(l))); process.exit(1); });
