// 4.7.2 — l'app installée, sur un vrai iPhone. Sur la vidéo de l'utilisateur, la page commence sous la barre d'état et finit au bas de l'écran ; l'app
// croyait qu'il lui manquait 59 points : la barre d'onglets touchait le trait du bas, et « Continuer » sortait de l'écran à la fin d'une séance.
// Deux iPhone ici : le sien, et celui où iOS laisse vraiment une bande sous la page (bug WebKit 301994 ; la page commence alors derrière l'heure).
const { chromium, devices } = require('./pw');
const CS = process.env.CS || 'light', OUT = __dirname + '/shots/' + CS + '-I';
const etat = {v:1, logs:{}, prof:{name:'Léa', age:24, height:173, startW:71.4, weights:{}}, meta:{onboarded:true, hideInstall:true, neuf:'9'}};
(async () => {
  const b = await chromium.launch(), errs = [], fail = m => errs.push('FAIL ' + m);
  await Promise.all([['son iPhone', 0, 0], ['une bande sous la page', 59, 59]].map(async ([nom, haut, ecart]) => {
    const ctx = await b.newContext({...devices['iPhone 13'], viewport:{width:393, height:793}, screen:{width:393, height:852}, deviceScaleFactor:1, colorScheme:CS, serviceWorkers:'block', timezoneId:'Europe/Paris'});
    await ctx.clock.setSystemTime(new Date('2026-12-23T10:00:00+01:00'));
    await ctx.addInitScript(`Object.defineProperty(navigator, 'standalone', {get:() => true}); Object.defineProperty(screen, 'height', {get:() => 852}); sessionStorage.setItem('kz-intro','1'); if (!localStorage.getItem('kuzushi.v1')) localStorage.setItem('kuzushi.v1', ${JSON.stringify(JSON.stringify(etat))});`);
    const p = await ctx.newPage(); p.on('pageerror', e => errs.push(nom + ' ' + e.message)); p.on('console', m => { if (m.type() === 'error' && !/Failed to load/.test(m.text())) errs.push(m.text()); });
    const c = await ctx.newCDPSession(p); await c.send('Emulation.setSafeAreaInsetsOverride', {insets:{top:haut, topMax:haut, bottom:34, bottomMax:34}});
    await p.goto((process.env.BASE || 'http://localhost:8791') + '/'); await p.waitForFunction(() => typeof fitGap === 'function' && document.querySelector('.tabbar') && document.querySelector('.hero-s')); await p.waitForTimeout(500);
    const g = await p.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--vgap').trim()); if (g !== ecart + 'px') fail(`${nom} : l'app croit qu'il manque ${g} en bas`);
    /* ce qui se touche en bas reste au-dessus du trait de l'iPhone (34 points) ; sous une vraie bande, il suffit de rester dans la page */
    const bas = async (q, min, quoi) => { const r = await p.evaluate(q => [...document.querySelectorAll(q)].filter(e => e.offsetParent !== null || getComputedStyle(e).position === 'fixed').map(e => ({t:(e.textContent || e.getAttribute('aria-label') || '').trim().slice(0, 24), y:Math.round(innerHeight - e.getBoundingClientRect().bottom)})), q); if (!r.length) fail(`${nom}, ${quoi} : rien à mesurer`); for (const x of r) if (x.y < min) fail(`${nom}, ${quoi}, « ${x.t} » finit à ${x.y} points du bas`); };
    const M = haut ? 0 : 34;
    await bas('.tabbar', haut ? 8 : 20, 'la barre d\'onglets'); await p.screenshot({path:`${OUT}-jour-${haut}.png`});
    for (const u of [1, 0]) { await p.evaluate(u => finShow({name:'Tout le corps · puissance', type:'salle'}, [[60, 'min'], [7, 'intensité']], u ? () => {} : null), u); await p.waitForTimeout(1500); await bas('#fin .btn, #fin .linkbtn', M, u ? 'la fin d\'une séance' : 'la fin sans « Annuler »'); await p.screenshot({path:`${OUT}-fin${u}-${haut}.png`}); await p.evaluate(() => finHide(true)); await p.waitForTimeout(200); }
    await p.evaluate(() => diOpen(Object.values(DB.sessions).find(s => s.type === 'salle').id)); await p.waitForTimeout(500); await bas('.di button', M - 16, 'la salle en direct'); const d = await p.evaluate(() => { const s = document.getElementById('scroller'); return s.scrollHeight - s.clientHeight; }); if (!haut && d > 1) fail(`${nom}, la salle en direct défile de ${d} points`); await p.screenshot({path:`${OUT}-direct-${haut}.png`});
    await p.evaluate(() => { state.mode = null; go('jour'); render(); startRunner(null, 'rounds'); }); await p.waitForTimeout(600); await bas('#runner button', M - 16, 'le chrono de rounds'); await p.screenshot({path:`${OUT}-rounds-${haut}.png`}); await ctx.close();
  }));
  console.log(errs.length ? errs.join('\n') : 'installee OK'); process.exitCode = errs.length ? 1 : 0; await b.close();
})();
