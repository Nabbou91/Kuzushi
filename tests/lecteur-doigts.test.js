// 6.2 : le lecteur avec de vrais doigts, debout et dans le paysage que l'app dessine elle-même (les deux sens). Jusqu'à la 6.1, tourné,
// la barre menait toujours au milieu et le double toucher à droite reculait.
const { chromium, devices } = require('./pw');
const CS = process.env.CS || 'light', OUT = __dirname + '/shots/' + CS + '-DOIGTS-';
const v1 = {v:1, logs:{}, prof:{age:24, height:173, startW:71.4, blockStart:"2026-11-23", weights:{}}, meta:{onboarded:true, hideInstall:true}};
const CLIP = `VIDEOS.push({id:"clip", n:"Clip de test", a:"Test", src:"file", dur:60, lang:"test", d:"", ch:[{t:0, n:"Entrée", idee:"Entrer.", det:[["Un", 2]]},
  {t:10, n:"Passage", idee:"Passer.", det:[["Contrôle des chevilles", 14], ["Angle", 20], ["Finir", 30]]}, {t:40, n:"Finition", idee:"Finir.", det:[["Fin", 42]]}]});`;
(async () => {
  const b = await chromium.launch({args:['--autoplay-policy=no-user-gesture-required']}), errs = [], fail = m => errs.push('FAIL ' + m);
  const ctx = await b.newContext({...devices['iPhone 13'], viewport:{width:393, height:793}, deviceScaleFactor:1, colorScheme:CS, serviceWorkers:'block', timezoneId:'Europe/Paris'});
  await ctx.addInitScript(`sessionStorage.setItem('kz-intro','1'); if (!sessionStorage.getItem('i')) { sessionStorage.setItem('i','1'); localStorage.setItem('kuzushi.v1', ${JSON.stringify(JSON.stringify(v1))}); } addEventListener('DOMContentLoaded', () => { ${CLIP} });`);
  const p = await ctx.newPage(), w = ms => p.waitForTimeout(ms), J = (f, a) => p.evaluate(f, a); p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto((process.env.BASE || 'http://localhost:8791') + '/'); await w(600); await J(() => go('ecole', 'video:clip')); await w(300);
  await p.locator('input[data-vfile="clip"]').setInputFiles(__dirname + '/clip-test.webm'); await w(900); await J(() => go('ecole', 'fiche:clip:1')); await p.waitForFunction(() => VS.vd?.readyState >= 2 && VS.key); await w(400);
  const c = await ctx.newCDPSession(p), T = (type, L) => c.send('Input.dispatchTouchEvent', {type, touchPoints:L.map(([x, y], id) => ({x, y, id}))});
  /* (u, v) dans le sens de l'image → le point de l'écran où poser le doigt */
  const P = (u, v, q = '.vs-media') => J(([u, v, q]) => { const r = vsBox(document.querySelector(q)), x = r.x + u * r.w, y = r.y + v * r.h, t = vsTour(); return t > 0 ? [innerWidth - y, x] : t < 0 ? [y, innerHeight - x] : [x, y]; }, [u, v, q]);
  const mene = async (A, B) => { await T('touchStart', A.length > 1 ? [A[0]] : A); if (A.length > 1) await T('touchStart', A); for (let i = 1; i <= 8; i++) { await T('touchMove', A.map((a, k) => [0, 1].map(d => a[d] + (B[k][d] - a[d]) * i / 8))); await w(16); } await T('touchEnd', []); await w(350); };
  const pose = t => J(async t => { VS.vd.pause(); vsSeekTo(t); await new Promise(r => setTimeout(r, 120)); vsHideUi(); }, t), ici = () => J(() => vsNow());
  for (const sens of [0, 1, -1]) { const n = ['tourné à gauche', 'debout', 'tourné à droite'][sens + 1];
    if (sens) { await J(d => { VS.landDir = d; vsAct('vs-rot'); }, sens); await w(600); if (await J(() => vsTour()) !== sens) fail(n + ' : sens'); }
    for (const [cote, u, e] of [['droite', .9, 5], ['gauche', .1, -5]]) { await pose(25); await w(750); const q = await P(u, .3); await p.touchscreen.tap(...q); await w(70); await p.touchscreen.tap(...q); await w(400); const t = await ici(); if (Math.abs(t - 25 - e) > .2) fail(`${n} : double toucher à ${cote} mène à ${t}`); }
    await J(() => vsShowUi()); await p.touchscreen.tap(...await P(.75, .5, '.vs-track')); await w(300); { const t = await ici(); if (Math.abs(t - 32.5) > .4) fail(`${n} : la barre aux trois quarts mène à ${t}`); }
    await mene([await P(.4, .5), await P(.6, .5)], [await P(.2, .5), await P(.8, .5)]); let z = await J(() => VS.z.k); if (Math.abs(z - 3) > .2) fail(`${n} : pincer agrandit de ${z}`);
    if (sens >= 0) await p.screenshot({path:`${OUT}pince-${sens}.png`}); const t0 = await ici(); await mene([await P(.45, .25)], [await P(.65, .4)]); z = await J(() => VS.z); if (z.x < 30 || z.y < 8 || Math.abs(await ici() - t0) > .05) fail(`${n} : un doigt déplace l'image agrandie ${JSON.stringify(z)}`);
    await J(() => vsAct('vs-zoom')); if (await J(() => VS.z.k) !== 1) fail(n + ' : image entière');
    if (!sens) { await J(() => vsHideUi()); await w(700); const q = await P(.3, .3), ui = () => J(() => document.getElementById('vstudy').classList.contains('ui')); await p.touchscreen.tap(...q); await w(400); if (!await ui()) fail('à l\'arrêt, un toucher montre les commandes'); await p.touchscreen.tap(...q); await w(450); if (await ui()) fail('à l\'arrêt, un toucher cache les commandes'); continue; }
    await pose(25); await mene([await P(.4, .6)], [await P(.65, .62)]); { const s = await J(() => ({t:vsNow(), p:VS.vd.paused, d:VS.drag})); if (s.t < 25.8 || s.t > 27 || !s.p || s.d) fail(`${n} : glisser cherche ${JSON.stringify(s)}`); }
    await J(() => vsHideUi()); await mene([await P(.4, .5), await P(.6, .5)], [await P(.38, .5), await P(.62, .5)]); if (!await J(() => VS.zf && Math.abs(VS.z.k - vsZoomPlein()) < .01)) fail(n + ' : pincer un peu remplit l\'écran');
    await J(() => { VS.zf = false; vsZoomPose(1); vsShowUi(); }); await w(250);
    /* rien ne dépasse, rien ne se chevauche sur la ligne du bas */
    const B = await J(() => { const r = q => vsBox(document.querySelector('#vstudy ' + q)), a = r('.vs-acts'), t = r('.vs-t'), rs = r('.vs-rs'), s = r('.vs-scrub'), m = r('.vs-media'); return {a:a.x - t.x - t.w, b:rs.x - a.x - a.w, c:m.w - s.x - s.w, d:m.h - s.y - s.h}; }); if (B.a < 20 || B.b < -2 || B.c < 16 || B.d < 8) fail(`${n} : la ligne du bas ${JSON.stringify(B)}`);
    await p.screenshot({path:`${OUT}paysage-${sens}.png`});
    await mene([await P(.5, .3)], [await P(.5, .8)]); await w(300); if (await J(() => document.body.classList.contains('vs-wide'))) fail(n + ' : glisser vers le bas sort du plein écran'); }
  /* 6.3.1, vu sur son iPhone : 100vh y vaut 852 quand la page n'a que 793 points. Tourné, rien ne dépasse de la page visible, ni « Quitter le plein écran » ni la fiche à côté */
  await J(() => { window.__h = innerHeight; Object.defineProperty(window, 'innerHeight', {configurable:true, get:() => __h - 59}); });
  for (const sens of [1, -1]) for (const cote of [0, 1]) { await J(([d, c]) => { VS.landDir = d; vsAct('vs-rot'); if (c) vsAct('vs-side'); vsShowUi(); }, [sens, cote]); await w(500);
    const z = await J(() => [...document.querySelectorAll('#vstudy .vs-rot,#vstudy .vs-side,#vstudy .vs-scrub,#vstudy .vs-t' + (VS.side ? ',.fk-h2' : ''))].map(e => { const r = e.getBoundingClientRect(); return [e.className, Math.round(r.top), Math.round(innerHeight - r.bottom)]; })); for (const [n, a, b] of z) if (a < 0 || b < 0) fail(`page de 734 points, tourné ${sens}, ${cote ? 'la fiche à côté' : 'vidéo seule'} : ${n} dépasse (${a}, ${b})`); if (z.length < 4) fail('rien à mesurer');
    if (cote && await J(() => { const f = vsBox(document.querySelector('.fk-flip')), v = vsBox(document.getElementById('vstudy')); return f.x < v.x + v.w || getComputedStyle(document.getElementById('view'), '::after').display !== 'none'; })) fail('la fiche à côté : les flèches passent sous la vidéo, ou un voile couvre le texte'); if (!cote) await p.screenshot({path:`${OUT}court-${sens}.png`}); await J(() => vsAct('vs-rot')); await w(450); }
  await J(() => { delete window.innerHeight; Object.defineProperty(window, 'innerHeight', {configurable:true, get:() => __h}); vsWide(); });
  // d'une étape à l'autre, puis la fiche d'après
  await pose(10); const pas = async d => { await J(d => vsAct('vs-step', d), d); await w(250); return Math.round(await ici() * 10) / 10; }, S = [await pas(1), await pas(1), await pas(1), await pas(-1)]; if (S.join() !== '13.8,19.8,29.8,19.8') fail('étape suivante : ' + S);
  await pose(38); await pas(1); await w(500); if (await J(() => state.sub) !== 'fiche:clip:2') fail('après la dernière étape, la fiche suivante');
  await b.close(); errs.forEach(e => console.log(e)); console.log(errs.length ? 'ECHEC' : 'OK'); process.exitCode = errs.length ? 1 : 0;
})();
