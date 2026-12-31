// 4.13 : plus de texte à copier dans l'app Gemini (« copier-coller, c'est nul »). Restent : les cours faits ainsi avant (by:"lien") s'affichent toujours
// et disent d'où ils viennent ; un cours écouté par Whisper n'est jamais refait par erreur ; la feuille « Ajouter un cours » ne propose que des gestes simples.
const { chromium, devices } = require('./pw');
const CS = process.env.CS || 'light', OUT = __dirname + '/shots/' + CS + '-YT';
const c = (id, yt, by, ecoute) => ({id, n:'Cours ' + by, a:'Coach', dur:300, src:'youtube', yt, by, rel:{by, ecoute}, ch:[{t:10, n:'Knee cut', idee:'Passer la demi-garde', det:[['Saisis le col de la main droite', 15]]}]});
const v1 = {v:1, logs:{}, prof:{age:24, height:173, startW:71.4, blockStart:"2026-11-23", weights:{}, courses:[c('yt-AbCdEfGhIjK', 'AbCdEfGhIjK', 'lien', 'gemini'), c('wh-1', 'ZzZzZzZzZzZ', 'claude', 'whisper')]}, meta:{onboarded:true, hideInstall:true}};
(async () => {
  const b = await chromium.launch(), errs = [], fail = m => errs.push('FAIL ' + m), ctx = await b.newContext({...devices['iPhone 13'], viewport:{width:390, height:844}, deviceScaleFactor:1, colorScheme:CS, serviceWorkers:'block', timezoneId:'Europe/Paris'});
  await ctx.route(/youtube|ytimg|googlevideo/, r => r.abort()); await ctx.addInitScript(`sessionStorage.setItem('kz-intro','1'); if (!localStorage.getItem('kuzushi.v1')) localStorage.setItem('kuzushi.v1', ${JSON.stringify(JSON.stringify(v1))});`);
  const p = await ctx.newPage(); p.on('pageerror', e => errs.push('pageerror ' + e.message)); p.on('console', m => { if (m.type() === 'error' && !/youtube|ytimg|ERR_FAILED|Failed to load resource/i.test(m.text())) errs.push('console ' + m.text()); });
  await p.goto((process.env.BASE || 'http://localhost:8791') + '/'); await p.waitForTimeout(700);
  await p.evaluate(() => go('ecole', 'fiche:yt-AbCdEfGhIjK:0')); await p.waitForTimeout(500); if (!/Gemini à partir du lien YouTube/.test(await p.evaluate(() => document.getElementById('view').textContent))) fail('la fiche dit qu\'elle vient de Gemini'); await p.screenshot({path:OUT + '1-fiche.png'});
  if (await p.evaluate(() => document.documentElement.scrollWidth) > 390) fail('débordement horizontal');
  await p.evaluate(() => { localStorage.setItem('kuzushi.ghclaude', JSON.stringify({repo:'moi/kuzushi-fiches', token:'github_pat_test'})); courseAddSheet(); }); await p.waitForTimeout(300);
  const T = await p.evaluate(() => [...document.querySelectorAll('.sheet .aj .btn')].filter(h => !h.closest('details')).map(h => h.textContent.trim()).join()); if (T !== 'Coller,Faire le cours,Choisir une vidéo') fail('la feuille : ' + T);
  if (/ChatGPT|Passer par Gemini|Coller les fiches/.test(await p.evaluate(() => document.querySelector('.sheet').textContent))) fail('il reste du copier-coller');
  await p.fill('#g-url', 'https://www.youtube.com/watch?v=ZzZzZzZzZzZ'); await p.waitForTimeout(200); if (!/déjà dans ton Dojo/.test(await p.textContent('#aj-v'))) fail('cours déjà écouté reconnu');
  console.log(errs.length ? errs.join('\n') : 'youtube-lien OK'); process.exitCode = errs.length ? 1 : 0; await b.close();
})();
