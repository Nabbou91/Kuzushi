// Lien YouTube → cours : clé gardée hors des sauvegardes, lien contrôlé, analyse Gemini (simulée), vérification de près,
// quota atteint en route, reprise après fermeture, lecture YouTube (simulée) en boucle dans le lecteur de l'app
const { chromium, devices } = require('playwright');
const CS = process.env.CS || 'light', OUT = __dirname + '/shots/' + CS + '-G';
const v1 = {v:1, logs:{}, prof:{age:24, height:173, startW:71.4, blockStart:"2026-11-23", weights:{}}, meta:{onboarded:true, hideInstall:true}};
const KEY = 'AQ.Ab8TEST' + 'x'.repeat(20) + '-' + 'y'.repeat(20) + '_z';
const COURSE = {n:"Passage en leg drag", a:"Coach Test", dur:600, lang:"anglais", d:"Le leg drag de base.", ch:[
  {t:0, n:"Contrôle du pantalon", pos:"Debout face à la garde", idee:"Tenir la jambe.", det:[{texte:"Saisis le bas de la jambe", seconde:20}], doute:[{texte:"Pied sur la hanche ?", seconde:40}]},
  {t:120, n:"Le drag", pos:"Debout", idee:"Tirer la jambe en travers.", det:[{texte:"Tire la jambe de l'autre côté", seconde:130}]},
  {t:300, n:"Stabiliser", pos:"Côté", idee:"Finir en contrôle.", det:[{texte:"Hanche contre hanche", seconde:310}]}]};
const YT_MOCK = `window.YT = {Player: class { constructor(host, o){ this.o = o; this.t = o.playerVars.start || 0; this.st = -1; this.r = 1; const d = document.createElement('div'); d.className = 'yt-fake'; host.replaceWith(d);
  setInterval(() => { if (this.st === 1) this.t += .1 * this.r; }, 100); setTimeout(() => o.events.onReady(), 200); }
  getCurrentTime(){ return this.t; } seekTo(t){ this.t = t; } playVideo(){ this.st = 1; this.o.events.onStateChange({data:1}); } pauseVideo(){ this.st = 2; this.o.events.onStateChange({data:2}); }
  getPlayerState(){ return this.st; } setPlaybackRate(r){ this.r = r; } getDuration(){ return 600; } }}; window.onYouTubeIframeAPIReady && window.onYouTubeIframeAPIReady();`;
(async () => {
  const b = await chromium.launch(), errs = [], fail = m => errs.push('FAIL ' + m);
  const ctx = await b.newContext({ ...devices['iPhone 13'], viewport:{width:390,height:844}, deviceScaleFactor:1, colorScheme:CS, serviceWorkers:'block', timezoneId:'Europe/Paris' });
  await ctx.addInitScript(`sessionStorage.setItem('kz-intro','1'); if (!sessionStorage.getItem('i')) { sessionStorage.setItem('i','1'); localStorage.setItem('kuzushi.v1', ${JSON.stringify(JSON.stringify(v1))}); }`);
  /* Gemini simulé : la passe complète met deux tours à finir ; la vérification de près corrige la 1re fiche, puis le quota tombe. */
  const M = {posts:0, mainGets:0, hold:false, verif:0};
  const cors = {'Access-Control-Allow-Origin':'*', 'Access-Control-Allow-Headers':'content-type,x-goog-api-key', 'Access-Control-Allow-Methods':'GET,POST,OPTIONS'};
  await ctx.route('https://generativelanguage.googleapis.com/**', async route => {
    const r = route.request(), json = (o, status = 200) => route.fulfill({status, headers:{...cors, 'content-type':'application/json'}, body:JSON.stringify(o)});
    if (r.method() === 'OPTIONS') return route.fulfill({status:204, headers:cors});
    if (r.headers()['x-goog-api-key'] !== KEY) return json({error:{message:'API key not valid'}}, 400);
    if (r.method() === 'POST') { M.posts++; const body = JSON.parse(r.postData()); M.lastModel = body.model; const v = body.input[0], txt = body.input[1].text;
      if (/Tu transcris/.test(txt)) { M.rap = (M.rap || 0) + 1; M.rapProc = v.processing || null; return json({id:'rap', status:'completed', steps:[{type:'model_output', content:[{type:'text', text:JSON.stringify({lignes:[{s:20, dit:"Grab the pants low", fr:"Saisis le pantalon en bas"}, {s:130, dit:"Drag the leg across", fr:"Tire la jambe en travers"}], vu:[{s:40, texte:"Pied sur la hanche"}]})}]}]}); }
      if (/Voici les fiches que tu as écrites/.test(txt)) { M.verif = (M.verif || 0) + 1;
        /* Google refuse le découpage avec images serrées (l'erreur vue sur l'iPhone) : l'app doit réessayer sans */
        if (v.processing?.fps) { M.procRefused = (M.procRefused || 0) + 1; return json({error:{message:"Invalid input at 'input[0].processing'."}}, 400); }
        M.verifProc = v.processing; return json({id:'v1', status:'in_progress'}); }
      M.mainPosts = (M.mainPosts || 0) + 1; if (v.uri !== 'https://www.youtube.com/watch?v=dQw4w9WgXcQ') return json({error:{message:'bad uri'}}, 400); return json({id:'main', status:'in_progress'}); }
    const id = r.url().split('/').pop();
    if (id === 'main') { M.mainGets++; if (M.hold || M.mainGets < 2) return json({id:'main', status:'in_progress'});
      return json({id:'main', status:'completed', steps:[{type:'model_output', content:[{type:'text', text:'```json\n' + JSON.stringify(COURSE) + '\n```'}]}]}); }
    if (id === 'v1' && M.holdV) return json({id:'v1', status:'in_progress'});
    if (id === 'v1') return json({id:'v1', status:'completed', steps:[{type:'model_output', content:[{type:'text', text:JSON.stringify({ch:[{...COURSE.ch[0], det:[{texte:"Saisis le bas de la jambe, au niveau de la cheville", seconde:22, source:"dit"}], doute:[]}]})}]}]});
    return json({error:{message:'?'}}, 404);
  });
  await ctx.route('https://www.youtube.com/iframe_api', route => route.fulfill({status:200, contentType:'text/javascript', body:YT_MOCK}));
  await ctx.route('https://i.ytimg.com/**', route => route.fulfill({status:404, body:''}));
  const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error' && !/404|Failed to load resource/.test(m.text())) errs.push(m.text()); });
  const ov = async n => { const sw = await p.evaluate(() => document.documentElement.scrollWidth); if (sw > 390) errs.push('OVERFLOW ' + n); };
  const shot = async (o, el) => { try { await (el ? p.locator(el).screenshot({...o, timeout:15000}) : p.screenshot({...o, timeout:15000})); } catch (e) { console.log('capture ignorée'); } };
  await p.goto((process.env.BASE || 'http://localhost:8791') + '/'); await p.waitForTimeout(600);
  await p.evaluate(() => { if (typeof BGX !== 'undefined') BGX.hold = true; go("seances", "videos"); }); await p.waitForTimeout(300);
  // sans clé : on le dit
  await p.click('[data-act="c-add"]'); await p.waitForSelector('#g-url'); await p.fill('#g-url', 'https://youtu.be/dQw4w9WgXcQ'); await p.click('[data-act="g-new"]'); await p.waitForTimeout(150);
  if (!/clé Gemini/.test(await p.textContent('#g-err'))) fail('clé manquante non signalée');
  await shot({path:OUT + '0-ajouter.png'});
  // la clé : contrôlée, gardée sur le téléphone, jamais dans la sauvegarde
  await p.evaluate(() => { closeSheet(); go("profil", "gemini"); }); await p.waitForTimeout(300); await ov('clé');
  await p.fill('#g-key', 'pas une clé'); await p.click('[data-act="g-key-save"]'); if (await p.evaluate(() => gemKey())) fail('clé invalide acceptée');
  await p.fill('#g-key', KEY); await p.click('[data-act="g-key-save"]'); await p.waitForTimeout(200);
  if (await p.evaluate(() => gemKey()) !== KEY) fail('clé non enregistrée');
  if (await p.evaluate(k => JSON.stringify(DB).includes(k), KEY)) fail('clé présente dans les données sauvegardées');
  await shot({path:OUT + '1-cle.png'});
  // lien invalide, puis lien valable
  await p.evaluate(() => go("seances", "videos")); await p.click('[data-act="c-add"]'); await p.waitForSelector('#g-url');
  await p.fill('#g-url', 'https://vimeo.com/123'); await p.click('[data-act="g-new"]'); await p.waitForTimeout(150);
  if (!/lien de vidéo YouTube/.test(await p.textContent('#g-err'))) fail('lien non YouTube accepté');
  M.hold = true;
  await p.fill('#g-url', 'https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=42s'); await p.click('[data-act="g-new"]'); await p.waitForTimeout(1500);
  if (await p.evaluate(() => state.sub) !== 'analyse') fail('écran d\'analyse'); await shot({path:OUT + '2-analyse.png'}); await ov('analyse');
  const live1 = await p.evaluate(() => document.querySelector('[data-since]')?.textContent); await p.waitForTimeout(2100); const live2 = await p.evaluate(() => document.querySelector('[data-since]')?.textContent);
  console.log('temps écoulé', live1, '→', live2); if (!live1 || live1 === live2) fail('pas de retour en direct pendant l\'analyse');
  if (await p.locator('.ga-steps li.run').count() < 1) fail('étape en cours non affichée');
  // fermeture de l'app pendant l'analyse : reprise sans relancer une nouvelle analyse
  await p.reload(); await p.waitForTimeout(1200);
  const postsBefore = M.posts; M.hold = false;
  await p.evaluate(() => go("seances", "analyse"));
  M.holdV = true;
  await p.waitForFunction(() => gJob()?.published, null, {timeout:60000}).catch(() => fail('fiches jamais publiées avant la vérification'));
  const early = await p.evaluate(() => ({n:(P().courses || []).length, job:!!gJob(), card:document.querySelector('.ga')?.innerText || ''}));
  console.log('publiées avant la vérification', JSON.stringify({n:early.n, job:early.job})); if (early.n !== 1 || !early.job || !/Fiches publiées/.test(early.card)) fail('fiches pas disponibles pendant la vérification');
  await shot({path:OUT + '4-publiees.png'});
  M.holdV = false;
  await p.waitForFunction(() => !gJob(), null, {timeout:60000}).catch(async () => { fail('analyse jamais terminée'); console.log('état', JSON.stringify(await p.evaluate(() => ({j:gJob(), st:gState}))).slice(0, 1500)); });
  await p.waitForTimeout(500);
  if (M.mainPosts !== 1) fail('analyse relancée au lieu de reprise : ' + M.mainPosts + ' demandes principales');
  if (M.rap !== 1 || M.rapProc) fail('source mot à mot : ' + M.rap + ' ' + JSON.stringify(M.rapProc));
  if (!M.procRefused || !M.verifProc || M.verifProc.fps || M.verifProc.start_offset !== 0 || M.verifProc.end_offset !== 600) fail('repli quand Google refuse le découpage : ' + JSON.stringify([M.procRefused, M.verifProc]));
  const RAW = await p.evaluate(async () => { const c = P().courses[0]; const r = await VDB.get(c.id, 'raw'); return r && {n:r.rap.lignes.length, vu:r.rap.vu.length, raw:c.raw}; });
  console.log('source gardée', JSON.stringify(RAW)); if (!RAW || RAW.n !== 2 || RAW.vu !== 1 || !RAW.raw) fail('source mot à mot gardée');
  const C = await p.evaluate(() => (P().courses || [])[0]);
  console.log('cours', C && JSON.stringify({n:C.n, yt:C.yt, src:C.src, ch:C.ch.map(c => [c.n, c.det.map(d => d[1]).join('/'), (c.doute || []).length])}), 'modèle', M.lastModel, 'demandes', M.posts);
  if (!C || C.yt !== 'dQw4w9WgXcQ' || C.src !== 'youtube' || C.ch.length !== 3) fail('cours publié');
  else { if (C.ch[0].det[0][1] !== 22 || C.ch[0].doute) fail('fiche vérifiée de près non prise en compte'); if (C.ch[1].doute?.length) fail('fiche 2 abîmée'); }
  if (await p.evaluate(() => !!gJob())) fail('travail non terminé');
  // lecture : lecteur YouTube habillé par l'app, extrait en boucle
  await p.evaluate(id => go("seances", `fiche:${id}:1`), C.id); await p.waitForTimeout(800);
  if (!await p.locator('#vstudy.is-yt').count()) fail('lecteur YouTube absent');
  await p.evaluate(id => { (P().vseg ||= {})[fkey(vidOf(id), 1)] = [120, 123]; VS.key = null; render(); }, C.id); await p.waitForTimeout(500);
  if (await p.evaluate(() => VS.vd.paused)) await p.click('[data-act="vs-play"]');
  await p.waitForTimeout(4200);
  const L = await p.evaluate(() => ({t:VS.vd.currentTime, loops:VS.loops})); console.log('boucle YouTube', JSON.stringify(L));
  if (L.loops < 1 || L.t < 119.9 || L.t > 123.1) fail('boucle sur YouTube');
  await p.click('[data-act="vs-rate"]'); if (await p.evaluate(() => VS.vd.playbackRate) !== .5) fail('vitesse YouTube');
  await shot({path:OUT + '3-lecteur.png'});
  const pd = await p.evaluate(() => gProbeDur({yt:'dQw4w9WgXcQ'})); console.log('durée mesurée', pd); if (pd !== 600) fail('durée YouTube mesurée avant les fiches');
  // partage : le lien YouTube voyage avec les fiches
  const sh = await p.evaluate(id => { const v = vidOf(id); const {local, added, ...c} = v; return courseParse(JSON.stringify({kuzushi:"cours", valide:true, ...c})).course; }, C.id);
  if (sh.yt !== 'dQw4w9WgXcQ') fail('lien YouTube perdu au partage');
  console.log('errors', JSON.stringify(errs)); process.exitCode = errs.length ? 1 : 0; await b.close();
})();
