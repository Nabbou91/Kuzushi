// 2.100 : des fiches depuis un lien YouTube, sans GitHub : Tako prépare le texte pour Gemini (lien + règles),
// Gemini répond par les phrases de l'instructeur (« lignes ») et les fiches qui les citent ; Tako vérifie chaque ligne,
// retire celles qui ne citent rien, gère une réponse en morceaux, puis publie un cours lu par le lecteur YouTube.
const { chromium, devices } = require('./pw');
const CS = process.env.CS || 'light', OUT = __dirname + '/shots/' + CS + '-YT';
const v1 = {v:1, logs:{}, prof:{age:24, height:173, startW:71.4, blockStart:"2026-11-23", weights:{}}, meta:{onboarded:true, hideInstall:true}};
const L = (id, s, dit) => ({id, s, dit});
const PART1 = {partie:1, total:2, n:'Passage knee cut', a:'Coach Test', lang:'anglais', d:'Le knee cut.', termes:[{terme:'knee cut', fr:'passage du genou'}],
  lignes:[L('L1', 10, 'Today we work the knee cut pass from half guard.'), L('L2', 15, 'Grab the collar with your right hand first.'), L('L3', 20, 'Slide your knee across the thigh, keep your hips low.'),
    L('L4', 26, 'Never let him get the underhook.'), L('L5', 31, 'If he frames on your hip, switch to the backstep.')],
  ch:[{t:10, n:'Knee cut depuis la demi-garde', chap:'Knee cut', l:[
    {r:'idee', texte:'Passer la demi-garde avec le knee cut', ids:'L1', cite:'the knee cut pass from half guard'},
    {r:'pos', texte:'Demi-garde', ids:'L1', cite:'from half guard'},
    {r:'etape', texte:'Saisis le col de la main droite', ids:'L2', cite:'Grab the collar with your right hand'},
    {r:'etape', texte:'Glisse le genou en travers de la cuisse, hanches basses', ids:'L3', cite:'Slide your knee across the thigh'},
    {r:'etape', texte:'Plaque ses épaules au sol avec la tête', ids:'L3', cite:'pin his shoulders with your head'},
    {r:'err', texte:"Ne lui laisse jamais l'underhook", ids:'L4', cite:'Never let him get the underhook'},
    {r:'react', texte:"S'il bloque ta hanche : passe au back step", ids:'L5', cite:'If he frames on your hip'}]}]};
const PART2 = {partie:2, total:2, lignes:[L('L6', 40, 'From the backstep, keep his leg trapped.'), L('L7', 46, 'Turn your back and sit to the other side.')],
  ch:[{t:40, n:'Back step', chap:'Back step', l:[{r:'pos', texte:'Back step', ids:'L6', cite:'From the backstep'},
    {r:'etape', texte:'Garde sa jambe piégée', ids:'L6', cite:'keep his leg trapped'}, {r:'etape', texte:"Tourne le dos et assieds-toi de l'autre côté", ids:'L7', cite:'sit to the other side'}]}]};
(async () => {
  const b = await chromium.launch(), errs = [], fail = m => errs.push('FAIL ' + m);
  const ctx = await b.newContext({ ...devices['iPhone 13'], viewport:{width:390,height:844}, deviceScaleFactor:1, colorScheme:CS, serviceWorkers:'block', timezoneId:'Europe/Paris' });
  await ctx.clock.setSystemTime(new Date('2026-12-17T10:00:00+01:00'));
  await ctx.route(/youtube|ytimg|googlevideo/, r => r.abort());
  await ctx.addInitScript(`sessionStorage.setItem('kz-intro','1'); if (!sessionStorage.getItem('i')) { sessionStorage.setItem('i','1'); localStorage.setItem('kuzushi.v1', ${JSON.stringify(JSON.stringify(v1))}); }`);
  const p = await ctx.newPage();
  p.on('pageerror', e => errs.push('pageerror ' + e.message));
  p.on('console', m => { if (m.type() === 'error' && !/youtube|ytimg|ERR_FAILED|Failed to load resource/i.test(m.text())) errs.push('console ' + m.text()); });
  const shot = async n => { try { await p.screenshot({path:OUT + n + '.png', timeout:15000}); } catch {} };
  await p.goto((process.env.BASE || 'http://localhost:8791') + '/'); await p.waitForTimeout(700);
  // 1. Ajouter un cours : le lien YouTube est proposé en premier, même sans GitHub
  await p.evaluate(() => go('ecole')); await p.waitForTimeout(300);
  await p.click('[data-act="c-add"]'); await p.waitForTimeout(300);
  if (!await p.locator('[data-act="yt-add"]').count()) fail('le bouton « lien YouTube » dans Ajouter un cours');
  await p.click('[data-act="yt-add"]'); await p.waitForTimeout(400);
  // 2. Un mauvais lien est refusé ; un bon lien prépare le texte pour Gemini
  await p.fill('#yt-url', 'https://exemple.com/video'); await p.waitForTimeout(150);
  if (!/pas un lien/.test(await p.textContent('#yt-ok')) || !(await p.locator('#yt-copy').isDisabled())) fail('mauvais lien refusé');
  await p.fill('#yt-url', 'https://youtu.be/AbCdEfGhIjK?si=xyz'); await p.waitForTimeout(150);
  const PR = await p.evaluate(() => document.getElementById('gm-prompt').value);
  if (!/https:\/\/www\.youtube\.com\/watch\?v=AbCdEfGhIjK/.test(PR) || !/"lignes"/.test(PR) || !/MOT POUR MOT/.test(PR) || !/LA PAROLE FAIT FOI/.test(PR)) fail('texte pour Gemini : ' + PR.slice(0, 200));
  if (await p.locator('#yt-copy').isDisabled()) fail('copie possible avec un bon lien');
  await shot('1-feuille');
  // 3. Une réponse sans phrases est refusée
  await p.fill('#yt-rep', JSON.stringify({n:'x', ch:PART1.ch})); await p.click('[data-act="yt-use"]'); await p.waitForTimeout(300);
  if (!/recopié les phrases/.test(await p.textContent('#yt-msg'))) fail('réponse sans lignes refusée');
  // 4. En deux morceaux : le premier seul attend le second
  await p.fill('#yt-rep', 'Voici la partie 1 :\n```json\n' + JSON.stringify(PART1) + '\n```'); await p.click('[data-act="yt-use"]'); await p.waitForTimeout(300);
  if (!/reçu sur 2/.test(await p.textContent('#yt-msg'))) fail('morceau 1 sur 2 : ' + await p.textContent('#yt-msg'));
  await p.fill('#yt-rep', JSON.stringify(PART2)); await p.click('[data-act="yt-use"]'); await p.waitForTimeout(400);
  const SH = await p.evaluate(() => document.querySelector('.sheet')?.innerText || '');
  if (!/Publier ces fiches/.test(SH) || !/2 fiches/.test(SH) || !/1 retirée/.test(SH) || !/7 phrases/.test(SH)) fail('feuille de publication : ' + SH.slice(0, 300));
  await shot('2-publier');
  await p.click('[data-act="yt-pub"]'); await p.waitForTimeout(600);
  const C = await p.evaluate(() => { const v = vidOf('yt-AbCdEfGhIjK'); return v && {n:v.n, yt:v.yt, src:v.src, by:v.by, ch:v.ch.length, det0:v.ch[0].det.map(d => d[0]), ret:(v.ch[0].retire || []).map(r => r[0]), t2:v.ch[1].det[0][1], sub:state.sub, dur:v.dur}; });
  if (!C || C.yt !== 'AbCdEfGhIjK' || C.src !== 'youtube' || C.by !== 'lien' || C.ch !== 2 || C.sub !== 'video:yt-AbCdEfGhIjK') fail('cours publié : ' + JSON.stringify(C));
  else {
    if (C.det0.some(t => /épaules/.test(t)) || !C.ret.some(t => /épaules/.test(t))) fail('la ligne qui ne cite rien est retirée ' + JSON.stringify(C));
    if (C.t2 !== 40 && C.t2 !== 46) fail('les étapes gardent la seconde de leur phrase : ' + C.t2);
  }
  // 5. La fiche dit d'où viennent ses lignes
  await p.evaluate(() => go('ecole', 'fiche:yt-AbCdEfGhIjK:0')); await p.waitForTimeout(500);
  if (!/Gemini à partir du lien YouTube/.test(await p.evaluate(() => document.getElementById('view').textContent))) fail('la fiche dit qu\'elle vient de Gemini');
  await shot('3-fiche');
  if (await p.evaluate(() => document.documentElement.scrollWidth) > 390) fail('débordement horizontal');
  // 6. Gemini ne remplace jamais un cours fait avec Whisper : le lien d'une vidéo déjà écoutée est refusé
  await p.evaluate(() => { courseSave({id:'wh-1', n:'Cours Whisper', a:'Coach', dur:300, src:'file', yt:'ZzZzZzZzZzZ', by:'claude', rel:{by:'claude', ecoute:'whisper'}, ch:[{t:0, n:'Une fiche', det:[['x', 1]]}]}); vSync(); closeSheet(); ytSheet(); });
  await p.waitForTimeout(300); await p.fill('#yt-url', 'https://www.youtube.com/watch?v=ZzZzZzZzZzZ'); await p.waitForTimeout(150);
  if (!/fait avec l'écoute Whisper/.test(await p.textContent('#yt-ok')) || !(await p.locator('#yt-copy').isDisabled())) fail('un cours Whisper n\'est pas remplacé par Gemini');
  // 7. Avec GitHub branché, Whisper vient en premier (un lien ou un fichier) ; Gemini n'est qu'un secours, replié
  await p.evaluate(() => { localStorage.setItem('kuzushi.ghclaude', JSON.stringify({repo:'moi/kuzushi-fiches', token:'github_pat_test'})); closeSheet(); courseAddSheet(); }); await p.waitForTimeout(300);
  const ORD = await p.evaluate(() => [...document.querySelectorAll('.sheet .ca .btn, .sheet .ca summary')].map(h => [h.textContent.trim(), !!h.closest('details')]));
  if (ORD[0]?.[0] !== 'Faire les fiches' || ORD[1]?.[0] !== 'Choisir une vidéo' || ORD.find(z => /Gemini/.test(z[0]))?.[1] !== true || !/Whisper écoute/.test(await p.textContent('.sheet .ca > .small:not([hidden])'))) fail('ordre avec GitHub : ' + JSON.stringify(ORD));
  console.log(errs.length ? errs.join('\n') : 'youtube-lien OK');
  process.exitCode = errs.length ? 1 : 0; await b.close();
})();
