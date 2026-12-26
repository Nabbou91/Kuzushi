// Fond d'écran (2.94 : illustrations fixes d'origine) : l'Ensō, l'image perso, un ancien fond qui revient à l'Ensō, lisibilité, ralenti pendant la salle
const { chromium, devices } = require('./pw');
const CS = process.env.CS || 'light', OUT = __dirname + '/shots/' + CS + '-F';
const v1 = {v:1, logs:{}, prof:{age:24, height:173, startW:71.4, blockStart:"2026-11-23", weights:{}}, meta:{onboarded:true, hideInstall:true}};
(async () => {
  const b = await chromium.launch(), errs = [];
  const ctx = await b.newContext({ ...devices['iPhone 13'], viewport:{width:390,height:844}, deviceScaleFactor:1, colorScheme:CS, serviceWorkers:'block' });
  await ctx.addInitScript(`sessionStorage.setItem('kz-intro','1'); if (!sessionStorage.getItem('i')) { sessionStorage.setItem('i','1'); localStorage.setItem('kuzushi.v1', ${JSON.stringify(JSON.stringify(v1))}); }`);
  const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  const ov = async n => { const sw = await p.evaluate(() => document.documentElement.scrollWidth); if (sw > 390) errs.push('OVERFLOW ' + n); };
  await p.goto((process.env.BASE || 'http://localhost:8791') + '/'); await p.waitForTimeout(500);
  await p.evaluate(() => go("profil")); await p.click('[data-act="go"][data-sub="fond"]'); await p.waitForTimeout(400);
  await p.screenshot({path:OUT + '0-choix.png', fullPage:true}); await ov('choix');
  const ids = await p.evaluate(() => Object.keys(BGS)), BGSV = await p.evaluate(() => Object.fromEntries(Object.entries(BGS).map(([k, v]) => [k, !!v.vid])));
  /* un fond d'avant (« abysses », « pieuvre »…) passe sur les œuvres sans erreur */
  const old = await p.evaluate(() => { localStorage.setItem(BGK, JSON.stringify({id:'pieuvre'})); bgMount(); return bgPrefs().id + ' ' + document.body.classList.contains('bg-on'); }); if (old !== 'oeuvres false') errs.push('ancien fond : ' + old);
  /* 2.110/2.111 : un fond retiré (« toit » de 2.94, « village » de 2.109) passe sur un fond animé ; 4.1 : la première fois, tout le monde passe sur les œuvres */
  for (const [a, want] of [['toit', 'moine'], ['village', 'moine'], ['fenetre', 'moine'], ['lanterne', 'moine'], ['fenetrelune', 'moine']]) {
    const moved = await p.evaluate(a => { localStorage.setItem(BGK, JSON.stringify({id:a, v:41})); bgMount(); return bgPrefs().id + ' ' + JSON.parse(localStorage.getItem(BGK)).id; }, a); if (moved !== want + ' ' + want) errs.push('fond retiré ' + a + ' : ' + moved);
  }
  const neuf = await p.evaluate(() => ['moine', 'aucun', 'image'].map(id => { localStorage.setItem(BGK, JSON.stringify({id, img:'data:image/gif;base64,R0lGODlhAQABAAAAACw='})); return bgPrefs().id + JSON.parse(localStorage.getItem(BGK)).id; }).join()); if (neuf !== 'oeuvresoeuvres,oeuvresoeuvres,imageimage') errs.push('le passage aux œuvres : ' + neuf); /* une photo choisie reste */
  if (ids.join() !== 'moine,pagode') errs.push('fonds : ' + ids.join());
  for (const id of ids) {
    await p.evaluate(() => go("profil")); await p.click('[data-act="go"][data-sub="fond"]'); await p.click(`[data-act="bg-set"][data-v="${id}"]`);
    await p.click('[data-act="tab"][data-tab="jour"]'); await p.waitForTimeout(1600); await p.screenshot({path:OUT + '1-' + id + '.png'});
    /* la scène est une image fixe chargée, en haute qualité (au moins 1000 px de large) et dessinée (pas un aplat) */
    await p.waitForFunction(() => !!(BGX.img && BGX.el && BGX.el.complete), null, {timeout:8000}).catch(() => {});
    const px = await p.evaluate(() => { const d = bgPix(0, 1); let s = 0, s2 = 0, n = 0; for (let i = 0; i < d.length; i += 4) { const v = d[i] + d[i + 1] + d[i + 2]; s += v; s2 += v * v; n++; } return {sd:Math.sqrt(s2 / n - (s / n) ** 2)}; });
    const sc = await p.evaluate(() => { const el = BGX.el; return {el:!!(BGX.img && el), src:el?.src.split('/').pop(), w:el?.naturalWidth, h:el?.naturalHeight}; });
    /* 2.111 : la vidéo muette en boucle est posée après l'image */
    const vd = await p.evaluate(() => { const v = document.querySelector('#aura video.bgc'); return v ? [v.src.split('/').pop(), v.muted, v.loop, v.playsInline, v.previousElementSibling === BGX.el].join() : 'aucune'; });
    if (vd !== (BGSV[id] ? `${id}.mp4,true,true,true,true` : 'aucune')) errs.push(`vidéo ${id} : ${vd}`);
    if (!sc.el || px.sd < 3 || !sc.src.endsWith('.jpg') || !(sc.w >= 960)) errs.push(`scène ${id} : ${JSON.stringify({...sc, sd:px.sd})}`);
  }
  console.log('scenes ok:', ids.length, '| tone', await p.evaluate(() => document.body.className));
  await p.evaluate(() => go("profil")); await p.click('[data-act="go"][data-sub="fond"]');
  await p.setInputFiles('#bgIn', __dirname + '/fond-test.jpg'); await p.waitForTimeout(800);
  console.log('image set:', await p.evaluate(() => bgPrefs().id + ' ' + Math.round(bgPrefs().img.length / 1024) + ' Ko'));
  await p.click('[data-act="tab"][data-tab="jour"]'); await p.waitForTimeout(1500); await p.screenshot({path:OUT + '2-image.png'});
  await p.click('[data-act="tab"][data-tab="seances"]'); await p.evaluate(() => { document.querySelector('.sm-all').open = true; }); await p.click('.sm-all [data-act="open"][data-k="puissance"]'); await p.waitForTimeout(300);
  console.log('focus:', await p.evaluate(() => document.body.classList.contains('bg-focus') && BGX.slow));
  const fps = await p.evaluate(() => new Promise(r => { let n = 0; const t0 = performance.now(); const f = () => { n++; if (performance.now() - t0 < 1000) requestAnimationFrame(f); else r(n); }; requestAnimationFrame(f); }));
  console.log('raf/s', fps);
  await p.evaluate(() => go("profil")); await p.click('[data-act="go"][data-sub="fond"]'); await p.click('[data-act="bg-set"][data-v="aucun"]'); await p.waitForTimeout(200);
  console.log('off:', await p.evaluate(() => !document.querySelector('#aura .bgc') && !document.body.classList.contains('bg-on')));
  /* 2.113 : fonds privés chiffrés. Sans code, rien n'apparaît ; un mauvais code ne débloque rien ; le bon code les ajoute. */
  const enc = await p.evaluate(async () => {
    const c = document.createElement('canvas'); c.width = 60; c.height = 120; const x = c.getContext('2d'); x.fillStyle = '#123'; x.fillRect(0, 0, 60, 120); x.fillStyle = '#9ab'; x.fillRect(10, 60, 40, 40);
    const jpg = new Uint8Array(await (await new Promise(r => c.toBlob(r, 'image/jpeg'))).arrayBuffer());
    const salt = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12));
    const base = await crypto.subtle.importKey('raw', new TextEncoder().encode('codetest42'), 'PBKDF2', false, ['deriveKey']);
    const key = await crypto.subtle.deriveKey({name:'PBKDF2', salt, iterations:150000, hash:'SHA-256'}, base, {name:'AES-GCM', length:256}, false, ['encrypt']);
    const ct = new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM', iv}, key, jpg)); const all = new Uint8Array(28 + ct.length); all.set(salt); all.set(iv, 16); all.set(ct, 28);
    return Array.from(all); });
  await ctx.route('**/fonds/p/*.bin', r => r.fulfill({status:200, contentType:'application/octet-stream', body:Buffer.from(enc)}));
  const priv0 = await p.evaluate(() => Object.values(BGS).filter(v => v.priv).length + ' ' + !!document.querySelector('[data-v="torii"]'));
  if (priv0 !== '0 false') errs.push('fonds privés visibles sans code : ' + priv0);
  const bad = await p.evaluate(() => bgPrivUnlock('mauvaiscode').then(n => n + ' ' + !!localStorage.getItem(BGPK)));
  if (bad !== '0 false') errs.push('mauvais code : ' + bad);
  await p.evaluate(() => go("profil")); await p.click('[data-act="go"][data-sub="fond"]');
  const good = await p.evaluate(() => bgPrivUnlock('codetest42'));
  if (good !== 3) errs.push('bon code : ' + good);
  await p.waitForTimeout(300); await p.click('[data-act="bg-set"][data-v="torii"]'); await p.waitForTimeout(800);
  const pm = await p.evaluate(() => [BGX.el?.src.slice(0, 5), BGX.el?.naturalWidth, document.querySelectorAll('.bgt canvas[data-thumb]').length].join());
  if (pm !== 'blob:,60,5') errs.push('fond privé monté : ' + pm);
  await p.screenshot({path:OUT + '3-prive.png', fullPage:true});
  /* au rechargement, le code gardé redébloque les fonds et remonte le fond privé choisi */
  await p.reload(); await p.waitForTimeout(2500);
  const again = await p.evaluate(() => [bgPrefs().id, BGX.el?.src.slice(0, 5)].join());
  if (again !== 'torii,blob:') errs.push('après rechargement : ' + again);
  console.log('errors', JSON.stringify(errs)); process.exitCode = errs.length ? 1 : 0; await b.close();
})();
