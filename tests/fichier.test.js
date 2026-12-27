// 2.55.1 — ajouter un cours depuis un fichier : ce qui se passe s'affiche dans la fenêtre (avant : caché derrière elle),
// sans Claude branché, fichier vide, même fichier choisi deux fois, messages au-dessus des fenêtres
const { chromium, devices } = require('./pw');
const CS = process.env.CS || 'light';
const v2 = {v:2, prof:{age:24, height:173, startW:71.4, blockStart:"2026-11-23", weights:{}}, sessions:{}, meta:{onboarded:true, hideInstall:true}};
(async () => {
  const b = await chromium.launch(), errs = [], fail = m => errs.push('FAIL ' + m);
  const ctx = await b.newContext({ ...devices['iPhone 13'], viewport:{width:390,height:844}, deviceScaleFactor:1, colorScheme:CS, serviceWorkers:'block', timezoneId:'Europe/Paris' });
  await ctx.addInitScript(`sessionStorage.setItem('kz-intro','1'); if (!sessionStorage.getItem('i')) { sessionStorage.setItem('i','1'); localStorage.setItem('kuzushi.v1', ${JSON.stringify(JSON.stringify(v2))}); }`);
  await ctx.route('**/api.github.com/**', r => r.abort());
  const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error' && !/Failed to load|ERR_FAILED/.test(m.text())) errs.push(m.text()); });
  await p.goto((process.env.BASE || 'http://localhost:8791') + '/'); await p.waitForTimeout(800);
  const open = async () => { await p.evaluate(() => { closeSheet(); courseAddSheet(); }); await p.waitForTimeout(300); };
  const msg = () => p.evaluate(() => { const e = document.querySelector('#g-fst'); return e && !e.hidden ? {t:e.textContent, bad:e.classList.contains('bad'), vis:(() => { const r = e.getBoundingClientRect(); return r.height > 0; })()} : null; });
  // 4.10 : la même feuille avec ou sans clé ; sans elle, la vidéo choisie est gardée le temps de coller une invitation
  await open();
  let m = await p.evaluate(() => ({t:document.querySelector('.sheet')?.innerText || '', inp:!!document.querySelector('input[data-gfile]')}));
  if (!m.inp || !/^Ajouter un cours[\s\S]*Coller\s*Faire le cours[\s\S]*Choisir une vidéo/.test(m.t) || /Claude|GitHub/.test(m.t)) fail('sans clé : ' + JSON.stringify(m).slice(0, 300));
  await p.locator('input[data-gfile]').setInputFiles({name:'a.mp4', mimeType:'video/mp4', buffer:Buffer.alloc(9000, 7)}); await p.waitForTimeout(250);
  if (!/^Il te faut une invitation/.test(await p.evaluate(() => document.querySelector('.sheet')?.innerText || '')) || await p.evaluate(() => !!gJob() || AJ.fichier?.name !== 'a.mp4')) fail('sans clé, la vidéo attend l\'invitation');
  await p.evaluate(() => clSet({repo:'moi/kuzushi-fiches', token:'github_pat_' + 'x'.repeat(30)})); await open();
  const acc = await p.getAttribute('input[data-gfile]', 'accept'); if (!/\.flv/.test(acc) || /\.mkv/.test(acc)) fail('accept ' + acc);
  // fichier vide
  await open(); await p.locator('input[data-gfile]').setInputFiles({name:'vide.mp4', mimeType:'video/mp4', buffer:Buffer.alloc(0)}); await p.waitForTimeout(300);
  m = await msg(); if (!m || !m.bad || !/vide/.test(m.t)) fail('fichier vide ' + JSON.stringify(m));
  // un vrai fichier : l'analyse part tout de suite, la vidéo est enregistrée sur le téléphone
  await open(); await p.locator('input[data-gfile]').setInputFiles({name:'bilibili-cours.mp4', mimeType:'video/mp4', buffer:Buffer.alloc(300000, 7)});
  await p.waitForTimeout(1500);
  const J = await p.evaluate(async () => ({job:!!gJob()?.gh, fid:gJob()?.fid, sheet:!!document.querySelector('.scrim'), sub:state.sub, saved:gJob() ? !!(await VDB.get(gJob().fid)) : false}));
  console.log('fichier choisi', JSON.stringify(J)); if (!J.job || J.sheet || J.sub !== 'analyse' || !J.saved) fail('analyse lancée et vidéo enregistrée ' + JSON.stringify(J));
  // le même fichier choisi une deuxième fois n'est pas analysé deux fois
  await open(); await p.locator('input[data-gfile]').setInputFiles({name:'bilibili-cours.mp4', mimeType:'video/mp4', buffer:Buffer.alloc(300000, 7)}); await p.waitForTimeout(400);
  m = await msg(); const q = await p.evaluate(() => gQueue().length); if (!m || !/déjà/.test(m.t) || q) fail('doublon ' + JSON.stringify({m, q}));
  // un message s'affiche au-dessus d'une fenêtre ouverte
  await p.evaluate(() => toast('Message de test')); await p.waitForTimeout(500);
  const top = await p.evaluate(() => { const t = document.querySelector('#toast'), r = t.getBoundingClientRect(); return document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2)?.closest('#toast') === t; });
  if (!top) fail('message caché derrière la fenêtre');
  console.log(errs.length ? errs.join('\n') : 'fichier OK'); await b.close(); if (errs.length) process.exit(1);
})();
