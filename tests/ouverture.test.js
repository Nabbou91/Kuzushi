// 4.5.1 : « ya une image qui apparait avant de voir le vrai écran de chargement ». Un seul écran : l'image de lancement de l'iPhone (splash/) n'est
// que le fond de l'ouverture, et l'ouverture paraît dès la première image de la page, avant l'app. Pendant ce temps, la barre d'état ne change pas.
const { chromium, devices } = require('./pw'), fs = require('fs'), path = require('path');
const CS = process.env.CS || 'light', nuit = CS === 'dark', BASE = (process.env.BASE || 'http://localhost:8791') + '/', R = path.join(__dirname, '..');
const v1 = {v:1, logs:{}, prof:{name:'Léa', age:24, height:173, startW:71.4, blockStart:'2026-11-23', weights:{}}, meta:{onboarded:true, hideInstall:true, neuf:'4.2'}};
(async () => {
  const b = await chromium.launch(), errs = [], fail = m => errs.push('FAIL ' + m);
  const ouvre = async (o = {}) => { const ctx = await b.newContext({...devices['iPhone 13'], viewport:{width:390, height:797}, screen:{width:390, height:844}, deviceScaleFactor:3, colorScheme:o.cs || CS, reducedMotion:o.calme ? 'reduce' : 'no-preference', serviceWorkers:'block', timezoneId:'Europe/Paris'});
    await ctx.addInitScript(`window.OEMS = 9e9; ${o.theme ? `localStorage.setItem('kuzushi.theme', '${o.theme}');` : ''} if (!localStorage.getItem('kuzushi.v1')) localStorage.setItem('kuzushi.v1', ${JSON.stringify(JSON.stringify(v1))});`);
    await ctx.route(/youtube|ytimg|api\.github|githubusercontent/, r => r.abort()); if (o.app) await ctx.route(/\/app\.js/, o.app);
    const p = await ctx.newPage(); if (!o.muet) p.on('pageerror', e => errs.push(e.message)); return {ctx, p, J:(f, a) => p.evaluate(f, a)}; };

  // 1. Les images de lancement : une par iPhone et par thème, à sa taille exacte, et rien que le fond (une seule couleur par ligne)
  const html = fs.readFileSync(path.join(R, 'index.html'), 'utf8'), L = [...html.matchAll(/<link rel="apple-touch-startup-image" media="([^"]+)" href="(splash\/[\w-]+\.png)(\?\d+)"/g)];
  if (L.length !== 24) fail(`${L.length} images de lancement au lieu de 24`);
  for (const [, m, f] of L) { const d = fs.readFileSync(path.join(R, f)), w = +/device-width:\s*(\d+)px/.exec(m)[1], h = +/device-height:\s*(\d+)px/.exec(m)[1], k = +/pixel-ratio:\s*(\d)/.exec(m)[1]; if (d.readUInt32BE(16) !== w * k || d.readUInt32BE(20) !== h * k) fail(`${f} : ${d.readUInt32BE(16)}x${d.readUInt32BE(20)} pour un écran de ${w}x${h} à ${k}`); if (d.length > 60000) fail(`${f} pèse ${Math.round(d.length / 1024)} Ko : ce n'est plus un fond uni`); if (/dark/.test(f) !== /scheme:\s*dark/.test(m)) fail(`${f} : mauvais thème`); }

  // 2. L'app met du temps à venir : l'ouverture est déjà là, sur le fond exact de l'image de lancement
  { let va; const attend = new Promise(ok => { va = ok; }), M = await ouvre({app:async r => { await attend; return r.continue(); }}); await M.p.goto(BASE, {waitUntil:'commit'});
    await M.p.waitForFunction(() => { const k = document.querySelector('#intro .rd-tk'); return k?.naturalWidth > 0 && +getComputedStyle(k).opacity > .99; }, null, {timeout:9000}).catch(() => fail('Koro-sensei ne vient pas avant l\'app'));
    if (await M.J(() => !!document.getElementById('view'))) fail('l\'app était déjà là : l\'essai ne prouve rien');
    const u = (await M.p.screenshot()).toString('base64'), s = fs.readFileSync(path.join(R, `splash/splash-${CS}-1170x2532.png`)).toString('base64');
    const e = await M.J(async ([u, s]) => { const lit = async d => { const i = new Image(); i.src = 'data:image/png;base64,' + d; await i.decode(); const c = document.createElement('canvas'), x = c.getContext('2d'); c.width = i.width; c.height = i.height; x.drawImage(i, 0, 0); return (X, Y) => [...x.getImageData(X, Y, 1, 1).data].slice(0, 3); }, A = await lit(u), B = await lit(s); let pire = 0, uni = 0; for (let y = 6; y < 797 * 3; y += 60) { const a = A(30, y), l = B(30, y + 141); pire = Math.max(pire, ...a.map((v, i) => Math.abs(v - l[i]))); uni = Math.max(uni, ...l.map((v, i) => Math.abs(v - B(585, y + 141)[i]))); } return [pire, uni]; }, [u, s]);
    if (e[0] > 2) fail(`le fond de l'ouverture n'est pas celui de l'image de lancement (écart ${e[0]})`); if (e[1]) fail('l\'image de lancement porte un dessin');
    const tk = await M.J(() => { const q = s => document.querySelector(s).getBoundingClientRect(), a = q('#intro .rd-tk'), n = q('#intro>b'); return [a.left + a.width / 2, a.top + a.height / 2, a.width, n.top, document.querySelector('meta[name="theme-color"]').content, document.querySelectorAll('meta[name="theme-color"]')[1].content]; }); if (Math.abs(tk[0] - 195) > 2 || Math.abs(tk[1] - 398) > 12 || tk[2] < 190 || tk[3] < 700) fail('la place de l\'ouverture : ' + tk);
    // 3. L'app arrive : le cadran se ferme, la barre d'état garde sa couleur jusqu'à ce que le voile s'ouvre, puis prend celle de la page
    await M.J(() => { const i = window.__i = {barre:[], cad:0}, T = [...document.querySelectorAll('meta[name="theme-color"]')], e = document.getElementById('intro'), t0 = T.map(m => m.content).join(); (function f(){ if (!e.isConnected) { i.fin = true; return; } const o = e.classList.contains('out'), c = T.map(m => m.content).join(); i.cad = Math.max(i.cad, e.querySelectorAll('.lu').length); if (!o && c !== t0) i.barre.push(c); if (o) i.apres = T[0].content; requestAnimationFrame(f); })(); }); va();
    await M.p.waitForFunction(() => window.__i.fin, null, {timeout:9000}).catch(() => fail('l\'ouverture ne se ferme pas')); const r = await M.J(() => ({...window.__i, haut:getComputedStyle(document.body).getPropertyValue('--haut').trim(), date:document.querySelector('.daybtn')?.innerText}));
    if (r.barre.length) fail('la barre d\'état change avant l\'heure : ' + r.barre[0]); if (r.cad !== 12) fail(`le cadran a ${r.cad} segments`); if (r.apres !== r.haut) fail(`la barre d'état ${r.apres} ne suit pas la page ${r.haut}`); if (!/décembre|\w+/.test(r.date || '')) fail('la page n\'est pas là');
    // 4. Une page rechargée dans la même ouverture n'a pas de voile
    await M.J(() => flush()); await M.p.reload(); await M.p.waitForFunction(() => document.querySelector('.daybtn')); if (await M.J(() => !!document.getElementById('intro'))) fail('l\'ouverture revient quand la page se recharge'); await M.p.waitForTimeout(400); await M.p.screenshot({path:`${__dirname}/shots/${CS}-OUV-page.png`}); await M.ctx.close(); }

  // 5. Mouvements réduits : elle attend l'app, puis s'en va d'un coup
  { const M = await ouvre({calme:1}); await M.p.goto(BASE); await M.p.waitForFunction(() => document.querySelector('.daybtn')); if (await M.J(() => !!document.getElementById('intro'))) fail('mouvements réduits : le voile reste'); await M.ctx.close(); }

  // 6. L'app ne démarre pas : on peut la relancer, et la fois d'après l'ouverture est là de nouveau
  { let ko = true; const M = await ouvre({muet:1, app:r => ko ? r.abort() : r.continue()}); await M.ctx.clock.install(); await M.p.goto(BASE); await M.ctx.clock.runFor(15200); const t = await M.J(() => document.querySelector('#intro>b')?.textContent); if (t !== 'Touche pour recharger') fail('l\'app ne démarre pas, et rien ne le dit : ' + t); ko = false; await M.p.click('#intro'); await M.p.waitForFunction(() => document.getElementById('view'), null, {timeout:9000}).catch(() => fail('la relance ne marche pas')); await M.ctx.close(); }

  // 7. Le thème choisi dans l'app décide aussi de l'image de lancement, puis Auto rend la main au téléphone
  { const M = await ouvre({calme:1, theme:nuit ? 'clair' : 'sombre'}); await M.p.goto(BASE); await M.p.waitForFunction(() => document.querySelector('.daybtn')); const bon = () => M.J(() => [...document.querySelectorAll('link[rel="apple-touch-startup-image"]')].filter(l => matchMedia(l.media).matches).map(l => /dark|light/.exec(l.href)[0]).join()); const a = await bon(); if (a !== (nuit ? 'light' : 'dark')) fail('image de lancement du thème choisi : ' + a); await M.J(() => themeSet('')); const z = await bon(); if (z !== CS) fail('image de lancement en Auto : ' + z); await M.ctx.close(); }

  console.log(errs.length ? errs.join('\n') : 'ouverture OK'); process.exitCode = errs.length ? 1 : 0; await b.close();
})().catch(e => { console.log('ERR', e.message.slice(0, 400)); process.exit(1); });
