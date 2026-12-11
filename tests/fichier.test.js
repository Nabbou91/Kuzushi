// 2.55.1 — ajouter un cours depuis un fichier : ce qui se passe s'affiche dans la fenêtre (avant : caché derrière elle),
// formats lus par Google, fichier vide, même fichier choisi deux fois, messages au-dessus des fenêtres
const { chromium, devices } = require('playwright');
const CS = process.env.CS || 'light';
const v2 = {v:2, prof:{age:24, height:173, startW:71.4, blockStart:"2026-11-23", weights:{}}, sessions:{}, meta:{onboarded:true, hideInstall:true}};
(async () => {
  const b = await chromium.launch(), errs = [], fail = m => errs.push('FAIL ' + m);
  const ctx = await b.newContext({ ...devices['iPhone 13'], viewport:{width:390,height:844}, deviceScaleFactor:1, colorScheme:CS, serviceWorkers:'block', timezoneId:'Europe/Paris' });
  await ctx.addInitScript(`sessionStorage.setItem('kz-intro','1'); if (!sessionStorage.getItem('i')) { sessionStorage.setItem('i','1'); localStorage.setItem('kuzushi.v1', ${JSON.stringify(JSON.stringify(v2))}); }`);
  await ctx.route('**/generativelanguage.googleapis.com/**', r => r.abort());
  const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error' && !/Failed to load|ERR_FAILED/.test(m.text())) errs.push(m.text()); });
  await p.goto((process.env.BASE || 'http://localhost:8791') + '/'); await p.waitForTimeout(800);
  const open = async () => { await p.evaluate(() => { closeSheet(); courseAddSheet(); }); await p.waitForTimeout(300); };
  const msg = () => p.evaluate(() => { const e = document.querySelector('#g-fst'); return e && !e.hidden ? {t:e.textContent, bad:e.classList.contains('bad'), vis:(() => { const r = e.getBoundingClientRect(); return r.height > 0; })()} : null; });
  // sans clé Gemini : le message est dans la fenêtre
  await p.evaluate(() => localStorage.removeItem('kuzushi.gemini')); await open();
  await p.locator('input[data-gfile]').setInputFiles({name:'cours.mp4', mimeType:'video/mp4', buffer:Buffer.alloc(2048, 1)}); await p.waitForTimeout(300);
  let m = await msg(); console.log('sans clé', JSON.stringify(m)); if (!m || !m.bad || !m.vis || !/clé Gemini/.test(m.t)) fail('sans clé : message dans la fenêtre');
  // formats
  await p.evaluate(() => localStorage.setItem('kuzushi.gemini', 'AQ.test')); await open();
  await p.locator('input[data-gfile]').setInputFiles({name:'bilibili.mkv', mimeType:'video/x-matroska', buffer:Buffer.alloc(2048, 1)}); await p.waitForTimeout(300);
  m = await msg(); if (!m || !m.bad || !/mkv/.test(m.t)) fail('mkv refusé avec explication ' + JSON.stringify(m));
  const T = await p.evaluate(() => [gMime({name:'a.flv', type:''}), gMime({name:'a.mp4', type:''}), gMime({name:'a.MOV', type:'video/quicktime'}), gMime({name:'x', type:'video/webm'}), gMime({name:'a.mkv', type:''})]);
  if (JSON.stringify(T) !== JSON.stringify(['video/x-flv', 'video/mp4', 'video/quicktime', 'video/webm', null])) fail('types ' + JSON.stringify(T));
  const acc = await p.getAttribute('input[data-gfile]', 'accept'); if (!/\.flv/.test(acc) || /\.mkv/.test(acc)) fail('accept ' + acc);
  // fichier vide
  await open(); await p.locator('input[data-gfile]').setInputFiles({name:'vide.mp4', mimeType:'video/mp4', buffer:Buffer.alloc(0)}); await p.waitForTimeout(300);
  m = await msg(); if (!m || !m.bad || !/vide/.test(m.t)) fail('fichier vide ' + JSON.stringify(m));
  // un vrai fichier : l'analyse part tout de suite, la vidéo est enregistrée sur le téléphone
  await open(); await p.locator('input[data-gfile]').setInputFiles({name:'bilibili-cours.mp4', mimeType:'video/mp4', buffer:Buffer.alloc(300000, 7)});
  await p.waitForTimeout(1500);
  const J = await p.evaluate(async () => ({job:!!gJob(), fid:gJob()?.fid, sheet:!!document.querySelector('.scrim'), sub:state.sub, saved:gJob() ? !!(await VDB.get(gJob().fid)) : false}));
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
