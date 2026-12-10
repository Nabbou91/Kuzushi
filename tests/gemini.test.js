// Lien YouTube → cours : clé gardée hors des sauvegardes, lien contrôlé, analyse Gemini (simulée), vérification de près,
// quota atteint en route, reprise après fermeture, lecture YouTube (simulée) en boucle dans le lecteur de l'app
const { chromium, devices } = require('playwright');
const CS = process.env.CS || 'light', OUT = __dirname + '/shots/' + CS + '-G';
const v1 = {v:1, logs:{}, prof:{age:24, height:173, startW:71.4, blockStart:"2026-11-23", weights:{}}, meta:{onboarded:true, hideInstall:true}};
const KEY = 'AQ.Ab8TEST' + 'x'.repeat(20) + '-' + 'y'.repeat(20) + '_z';
const COURSE = {n:"Passage en leg drag", a:"Coach Test", dur:600, lang:"anglais", d:"Le leg drag de base.", roles:{attaquant:"short noir", partenaire:"rashguard blanc"}, ch:[
  {t:0, n:"Contrôle du pantalon", pos:"Debout face à la garde", idee:"Tenir la jambe.", det:[{texte:"Saisis le pantalon tout en bas, près de la cheville", seconde:20, source:"dit"}], doute:[{texte:"Pied sur la hanche ?", seconde:40}]},
  {t:120, n:"Le drag", pos:"Debout", idee:"Tirer la jambe en travers.", det:[{texte:"Tire la jambe de l'autre côté", seconde:130, source:"dit"}]},
  {t:300, n:"Stabiliser", pos:"Côté", idee:"Finir en contrôle.", det:[{texte:"Hanche contre hanche", seconde:310, source:"vu"}, {texte:"Hanche contre hanche", seconde:312, source:"vu"}, {texte:"Genou au sol", seconde:330, source:"vu"}]}]};
const YT_MOCK = `window.YT = {Player: class { constructor(host, o){ this.o = o; this.t = o.playerVars.start || 0; this.st = -1; this.r = 1; const d = document.createElement('div'); d.className = 'yt-fake'; host.replaceWith(d);
  setInterval(() => { if (this.st === 1) this.t += .1 * this.r; }, 100); setTimeout(() => o.events.onReady(), 200); }
  getCurrentTime(){ return this.t; } seekTo(t){ this.t = t; } playVideo(){ this.st = 1; this.o.events.onStateChange({data:1}); } pauseVideo(){ this.st = 2; this.o.events.onStateChange({data:2}); }
  getPlayerState(){ return this.st; } setPlaybackRate(r){ this.r = r; } getDuration(){ return 600; } getVideoData(){ return {title:'Leg Drag Basics', author:'Coach Test'}; } }}; window.onYouTubeIframeAPIReady && window.onYouTubeIframeAPIReady();`;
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
    if (r.method() === 'POST') { M.posts++; const body = JSON.parse(r.postData()); M.lastModel = body.model; const v = body.input[0], txt = body.input.find(x => x.type === 'text').text;
      const done = (id, o) => json({id, status:'completed', steps:[{type:'model_output', content:[{type:'text', text:JSON.stringify(o)}]}]});
      const arr = m => { const i = txt.indexOf(m), t = txt.slice(i + m.length), e = t.indexOf('\nPoints : '); return JSON.parse(e < 0 ? t : t.slice(0, e)); };
      (M.seq ||= []).push(/Tu transcris/.test(txt) ? 'r' : /questions de contrôle/.test(txt) ? 'q' : /Tu regardes un passage/.test(txt) ? (/Second/.test(txt) ? 'w' : 'v') : /Tu compares/.test(txt) ? 'j' : /coach de grappling/.test(txt) ? 'c' : 'main');
      if (/Tu transcris/.test(txt)) { M.rap = (M.rap || 0) + 1; M.rapProc = v.processing || null; return done('rap', {lignes:[{s:20, dit:"Grab the pants low, near the ankle", fr:"Saisis le pantalon en bas, près de la cheville"}, {s:130, dit:"Drag the leg across", fr:"Tire la jambe en travers"}], vu:[{s:40, texte:"Pied sur la hanche"}]}); }
      if (/questions de contrôle/.test(txt)) { M.qModel = body.model; M.qNotes = arr('Notes : ');
        if (!M.qDay) { M.qDay = 1; return json({error:{code:429, message:'You exceeded your current quota.', details:[{violations:[{quotaId:'GenerateRequestsPerDayPerProjectPerModel-FreeTier'}]}]}}, 429); }
        if (v.type !== 'text') M.qVideo = 1; return done('q', {q:M.qNotes.map(n => ({id:n.id, question:/Hanche|Genou/.test(n.note) ? "Où sont les hanches de l'attaquant ?" : "Que font les mains de l'attaquant ?", cle:/Hanche/.test(n.note)}))}); }
      if (/Tu regardes un passage/.test(txt)) { const Q = arr('Questions : '), w = M.vPosts && Q.length === 1 && M.vClip;
        if (v.processing?.fps && !M.procRefused) { M.procRefused = 1; return json({error:{message:"Invalid input at 'input[0].processing'."}}, 400); }
        if (Q.some(q => /pantalon|Hanche contre|Tire|Pied/.test(q.question))) M.leak = 1; /* la question ne doit pas contenir la réponse */
        if (!M.vPosts) { M.vPosts = 1; M.vClip = v.processing; M.vModel = body.model; M.vQ = Q.length; return json({id:'v0', status:'in_progress'}); }
        M.wModel = body.model; M.wQ = Q.length; M.wClip = v.processing;
        return done('w0', {r:Q.map(q => ({id:q.id, reponse:"Hanche collée contre la hanche du partenaire", visible:true}))}); }
      if (/Tu compares/.test(txt)) { M.jModel = body.model; const D = arr('Notes : '), L = arr('Points : '); M.jD = D; M.jL = L;
        return done('j0', {d:D.map(d => ({id:d.id, verdict:/Tire/.test(d.note) ? 'faux' : 'ok', raison:/Tire/.test(d.note) ? "la jambe est tirée vers soi, pas de l'autre côté" : ''})),
          l:L.map(x => ({id:x.id, appuye:!/Finir en contrôle/.test(x.point), raison:'jamais dit'}))}); }
      if (/coach de grappling/.test(txt)) { M.cModel = body.model; return done('c', {pb:[{fiche:"Stabiliser", texte:"Genou au sol", raison:"incompatible avec la position debout"}]}); }
      M.mainPosts = (M.mainPosts || 0) + 1; M.mainTxt = txt; if (v.uri !== 'https://www.youtube.com/watch?v=dQw4w9WgXcQ') return json({error:{message:'bad uri'}}, 400); return json({id:'main', status:'in_progress'}); }
    const id = r.url().split('/').pop();
    if (id === 'main') { M.mainGets++; if (M.hold || M.mainGets < 2) return json({id:'main', status:'in_progress'});
      return json({id:'main', status:'completed', steps:[{type:'model_output', content:[{type:'text', text:'```json\n' + JSON.stringify(COURSE) + '\n```'}]}]}); }
    if (id === 'v0' && M.holdV) return json({id:'v0', status:'in_progress'});
    if (id === 'v0') return json({id:'v0', status:'completed', steps:[{type:'model_output', content:[{type:'text', text:JSON.stringify({r:M.qNotes.map(n => ({id:n.id, reponse:/Tire/.test(n.note) ? "Il tire la jambe vers lui" : /Genou/.test(n.note) ? "Genou posé au sol" : "Conforme à ce qui se voit", visible:true}))})}]}]});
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
  await p.waitForFunction(() => gJob()?.req?.main?.st === 'run' && document.querySelector('li.run [data-since]'), null, {timeout:15000}).catch(() => {});
  const live1 = await p.evaluate(() => document.querySelector('[data-since]')?.textContent); await p.waitForTimeout(2100); const live2 = await p.evaluate(() => document.querySelector('[data-since]')?.textContent);
  console.log('temps écoulé', live1, '→', live2); if (!live1 || live1 === live2) fail('pas de retour en direct pendant l\'analyse');
  if (await p.locator('.ga-steps li.run').count() < 1) fail('étape en cours non affichée');
  // fermeture de l'app pendant l'analyse : reprise sans relancer une nouvelle analyse
  await p.reload(); await p.waitForTimeout(1200);
  const postsBefore = M.posts; M.hold = false;
  await p.evaluate(() => go("seances", "analyse"));
  M.holdV = true;
  await p.waitForFunction(() => gJob()?.published, null, {timeout:60000}).catch(() => fail('fiches jamais publiées avant la vérification'));
  const early = await p.evaluate(() => ({n:(P().courses || []).length, chk:P().courses?.[0]?.chk, job:!!gJob(), card:document.querySelector('.ga')?.innerText || ''}));
  console.log('publiées avant la vérification', JSON.stringify({n:early.n, chk:early.chk, job:early.job})); if (early.n !== 1 || !early.job || !early.chk || !/Fiches publiées/.test(early.card)) fail('fiches pas disponibles pendant la vérification');
  // quota du jour atteint pour les questions de contrôle : attente jusqu'à 9 h, affichée ; puis reprise
  await p.waitForFunction(() => gJob()?.req?.q?.day, null, {timeout:30000}).catch(() => fail('quota du jour non reconnu'));
  const qd = await p.evaluate(() => { const q = gJob().req.q, h = new Date(q.at).toLocaleTimeString('fr-FR', {timeZone:'Europe/Paris', hour:'2-digit', minute:'2-digit'}); return {h, ahead:(q.at - Date.now()) / 3600e3}; });
  await p.waitForTimeout(1200); const qtxt = await p.textContent('.ga-steps');
  console.log('quota du jour', JSON.stringify(qd)); if (qd.h !== '09:05' || qd.ahead <= 0 || qd.ahead > 24 || !/quota du jour atteint chez Google, reprise vers 09:05/.test(qtxt)) fail('reprise après le quota du jour : ' + qtxt);
  await shot({path:OUT + '4-publiees.png'});
  await p.evaluate(() => { const J = gJob(); J.req.q.at = Date.now() - 1000; gSave(J); });
  await p.waitForFunction(() => gJob()?.req?.v0?.st === 'run', null, {timeout:30000}).catch(() => fail('vérification à l\'aveugle jamais lancée'));
  const fk = await p.evaluate(() => { go("ecole", "fiche:" + P().courses[0].id + ":0"); return !!document.querySelector('.fk-chk'); });
  const qzPool0 = await p.evaluate(() => qzPool("cours", P().courses[0].id).length); if (!fk || qzPool0 !== 0) fail('fiche en vérification : bandeau ou quiz ' + JSON.stringify([fk, qzPool0]));
  await p.evaluate(() => go("ecole", "analyse"));
  M.holdV = false;
  await p.waitForFunction(() => !gJob(), null, {timeout:90000}).catch(async () => { fail('analyse jamais terminée'); console.log('état', JSON.stringify(await p.evaluate(() => ({j:gJob(), st:gState}))).slice(0, 2500)); });
  await p.waitForTimeout(500);
  console.log('ordre des demandes', M.seq.join(' '), '| modèles q/v/w/j/c', [M.qModel, M.vModel, M.wModel, M.jModel, M.cModel].join(' '));
  if (M.mainPosts !== 1) fail('analyse relancée au lieu de reprise : ' + M.mainPosts + ' demandes principales');
  if (M.rap !== 1 || M.rapProc) fail('source mot à mot : ' + M.rap + ' ' + JSON.stringify(M.rapProc));
  if (M.seq.indexOf('r') > M.seq.indexOf('main') || !/\[20\] Saisis le pantalon en bas/.test(M.mainTxt || '') || !/short noir/.test(JSON.stringify(COURSE)) || !/Gauche et droite/.test(M.mainTxt) || !/crochet sous l'aisselle \(underhook\)/.test(M.mainTxt)) fail('écoute avant les fiches, règles ou lexique');
  if (!/Leg Drag Basics/.test(M.mainTxt)) fail('titre de la vidéo absent du contexte');
  if (JSON.stringify(M.qNotes.map(n => n.note)) !== JSON.stringify(["Pied sur la hanche ?", "Tire la jambe de l'autre côté", "Hanche contre hanche", "Genou au sol"])) fail('lignes envoyées à la vérification (doublon retiré, ligne dite confirmée par la transcription) : ' + JSON.stringify(M.qNotes));
  if (M.qVideo || !/flash-lite/.test(M.qModel) || !/flash-lite/.test(M.jModel) || M.vModel !== 'gemini-3.8-flash' || M.wModel !== 'gemini-3.6-flash' || M.cModel !== 'gemini-3.8-flash') fail('modèles par étape');
  if (!M.procRefused || M.vClip?.fps || M.vClip?.start_offset !== 34 || M.vClip?.end_offset !== 336 || M.wQ !== 1 || M.wClip?.start_offset !== 304 || M.wClip?.end_offset !== 316 || M.leak) fail('passages revus à l\'aveugle : ' + JSON.stringify([M.procRefused, M.vClip, M.wQ, M.wClip, M.leak]));
  if (M.jD?.find(d => /Hanche/.test(d.note))?.description2 == null || M.jL?.length !== 6) fail('comparaison : second avis ou rubriques ' + JSON.stringify([M.jD, M.jL?.length]));
  const RAW = await p.evaluate(async () => { const c = P().courses[0]; const r = await VDB.get(c.id, 'raw'); return r && {n:r.rap.lignes.length, vu:r.rap.vu.length, raw:c.raw}; });
  console.log('source gardée', JSON.stringify(RAW)); if (!RAW || RAW.n !== 2 || RAW.vu !== 1 || !RAW.raw) fail('source mot à mot gardée');
  const C = await p.evaluate(() => (P().courses || [])[0]);
  console.log('cours', C && JSON.stringify({chk:C.chk, ch:C.ch.map(c => ({n:c.n, det:c.det, doute:c.doute, idee:c.idee, retire:c.retire}))}));
  if (!C || C.yt !== 'dQw4w9WgXcQ' || C.src !== 'youtube' || C.ch.length !== 3 || C.chk) fail('cours publié');
  else { const [a, d, e] = C.ch;
    if (JSON.stringify(a.det) !== JSON.stringify([["Saisis le pantalon tout en bas, près de la cheville", 20], ["Pied sur la hanche ?", 40, "vu"]]) || a.doute || a.retire) fail('fiche 1 : ligne dite gardée, doute confirmé versé dans les détails');
    if (d.det.length || !/vers soi/.test(d.retire?.[0]?.[2] || '')) fail('fiche 2 : ligne démentie retirée avec sa raison');
    if (JSON.stringify(e.det) !== JSON.stringify([["Hanche contre hanche", 310, "vu"]]) || e.idee || !e.retire?.some(r => r[0] === "Genou au sol" && /^relecture/.test(r[2])) || !e.retire?.some(r => r[0] === "Finir en contrôle." && r[1] == null)) fail('fiche 3 : relecture critique et rubrique non appuyée'); }
  const carnet = await p.evaluate(() => JSON.parse(localStorage.getItem('kuzushi.gemerr') || '[]').map(e => e.t)); console.log('carnet', JSON.stringify(carnet));
  if (carnet.length !== 3 || !carnet.includes("Genou au sol")) fail('carnet d\'erreurs');
  if (!/Genou au sol/.test(await p.evaluate(() => gPrompt1({})))) fail('carnet renvoyé à Gemini');
  if (await p.evaluate(() => !!gJob())) fail('travail non terminé');
  await p.evaluate(id => go("ecole", `fiche:${id}:2`), C.id); await p.waitForTimeout(500);
  await p.click('.fk-ret summary'); await p.waitForTimeout(200); if (!/Retiré par la vérification \(2\)/.test(await p.textContent('.fk-ret'))) fail('lignes retirées en bas de la fiche');
  await shot({path:OUT + '5-retire.png'}, '.fk-ret'); await ov('fiche vérifiée');
  if (await p.evaluate(() => qzPool("cours", P().courses[0].id).length) !== 3) fail('quiz rouvert après la vérification');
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
