// 2.101 : un lien YouTube écouté par Whisper. YouTube bloque GitHub : l'app dépose seulement une demande avec "lien" (rien à envoyer),
// le PC de la maison (runner « tako », lien.yml) récupère le son, puis Whisper et Claude font la suite. Pendant que le PC est attendu,
// l'écran le dit ; le cours publié se regarde sur YouTube et remplace un cours fait par Gemini depuis le même lien.
const { chromium, devices } = require('./pw');
const CS = process.env.CS || 'light', OUT = __dirname + '/shots/' + CS + '-L';
const v1 = {v:1, logs:{}, prof:{age:24, height:173, startW:71.4, blockStart:"2026-11-23", weights:{}}, meta:{onboarded:true, hideInstall:true}};
const GH = 'github_pat_' + 'A1b2'.repeat(10), REPO = 'Nabbou91/kuzushi-fiches';
const LIGNES = [[5, "Welcome to the course."], [20, "Grab the pants low, near the ankle."], [130, "Drag the leg across to the left."], [310, "Hip to hip, chest heavy."]].map(([s, dit], i) => ({id:'L' + i, s, dit}));
const RESULT = {n:"Leg drag", a:"Coach Test", lang:"anglais", d:"Le leg drag.", ch:[
  {t:15, n:"Contrôle du pantalon", l:[{r:"idee", texte:"Tenir le pantalon près de la cheville", ids:"L1"}, {r:"etape", texte:"Saisis le pantalon en bas, près de la cheville", ids:"L1"}]},
  {t:125, n:"Le drag", l:[{r:"etape", texte:"Tire sa jambe en travers, vers la gauche", ids:"L2"}, {r:"etape", texte:"Ligne qui ne cite rien", ids:"L99"}]},
  {t:305, n:"Stabiliser", l:[{r:"etape", texte:"Hanche contre hanche, poitrine lourde", ids:"L3"}]}]};
(async () => {
  const b = await chromium.launch(), errs = [], fail = m => errs.push('FAIL ' + m);
  const ctx = await b.newContext({ ...devices['iPhone 13'], viewport:{width:390,height:844}, deviceScaleFactor:1, colorScheme:CS, serviceWorkers:'block', timezoneId:'Europe/Paris' });
  await ctx.addInitScript(`window.GHPOLL = 300; window.GHPART = 40 * 1024; sessionStorage.setItem('kz-intro','1'); if (!sessionStorage.getItem('i')) { sessionStorage.setItem('i','1'); localStorage.setItem('kuzushi.v1', ${JSON.stringify(JSON.stringify(v1))}); localStorage.setItem('kuzushi.ghclaude', ${JSON.stringify(JSON.stringify({repo:REPO, token:GH}))}); }`);
  const M = {gem:0, blobs:[], tree:null, refs:{}, demandes:{}, res:{}, runs:[], cut:1};
  const cors = {'Access-Control-Allow-Origin':'*', 'Access-Control-Allow-Headers':'*', 'Access-Control-Allow-Methods':'GET,POST,PUT,OPTIONS'};
  await ctx.route('https://generativelanguage.googleapis.com/**', route => { M.gem++; return route.fulfill({status:500, headers:cors, body:'{}'}); });
  await ctx.route('https://api.github.com/**', async route => {
    const r = route.request(), u = new URL(r.url()), path = u.pathname.replace('/repos/' + REPO, ''), json = (o, st = 200) => route.fulfill({status:st, headers:{...cors, 'content-type':'application/json'}, body:JSON.stringify(o)});
    if (r.method() === 'OPTIONS') return route.fulfill({status:204, headers:cors});
    if (r.headers()['authorization'] !== 'Bearer ' + GH) return json({message:'Bad credentials'}, 401);
    if (path === '/git/blobs' && r.method() === 'POST') { const o = JSON.parse(r.postData());
      if (M.blobs.length === 1 && M.cut) { M.cut = 0; return route.abort(); } /* coupure pendant l'envoi : il reprend où il s'est arrêté */
      M.blobs.push(Buffer.from(o.content, 'base64').length); return json({sha:'b' + M.blobs.length}, 201); }
    if (path === '/git/trees') { M.tree = JSON.parse(r.postData()).tree; return json({sha:'t1'}, 201); }
    if (path === '/git/commits') return json({sha:'c1'}, 201);
    if (path === '/git/refs' && r.method() === 'POST') { M.refs[JSON.parse(r.postData()).ref] = 1; return json({}, 201); }
    let m = path.match(/^\/git\/ref\/heads\/(.+)$/); if (m) return M.refs['refs/heads/' + m[1]] ? json({}) : json({message:'Not Found'}, 404);
    m = path.match(/^\/contents\/demandes\/([\w-]+)\.json$/);
    if (m && r.method() === 'PUT') { const o = JSON.parse(r.postData()); M.demandes[m[1]] = {message:o.message, body:JSON.parse(Buffer.from(o.content, 'base64').toString('utf8'))}; M.jid = m[1]; return json({}, 201); }
    if (m) { const d = M.demandes[m[1]]; if (!d) return json({message:'Not Found'}, 404);
      return /raw/.test(r.headers()['accept'] || '') ? route.fulfill({status:200, headers:{...cors, 'content-type':'application/vnd.github.raw+json'}, body:JSON.stringify(d.body)}) : json({name:m[1] + '.json'}); }
    m = path.match(/^\/contents\/resultats\/([\w-]+)\.json$/);
    if (m) return M.res[m[1]] ? route.fulfill({status:200, headers:{...cors, 'content-type':'application/vnd.github.raw+json'}, body:JSON.stringify(M.res[m[1]])}) : json({message:'Not Found'}, 404);
    if (path === '/contents/resultats') return json(Object.keys(M.res).map(id => ({name:id + '.json'})));
    if (path.startsWith('/commits')) return json(Object.entries(M.demandes).map(([id, d]) => ({commit:{message:d.message, committer:{date:new Date().toISOString()}}})));
    if (path.startsWith('/actions/runs')) return json({workflow_runs:M.runs});
    return json({message:'Not Found'}, 404);
  });
  const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error' && !/40\d|Failed to load resource|ERR_FAILED|youtube|ytimg/.test(m.text())) errs.push(m.text()); });
  await ctx.route(/ytimg|youtube\.com|youtube-nocookie/, r => r.abort());
  await p.goto((process.env.BASE || 'http://localhost:8791') + '/'); await p.waitForTimeout(600);
  // un cours fait par Gemini depuis ce lien : l'écoute Whisper le remplacera
  await p.evaluate(() => { if (typeof BGX !== 'undefined') BGX.hold = true; window.GRETRY = 300;
    courseSave({id:'yt-AbCdEfGhIjK', n:'Leg drag (Gemini)', a:'Coach', dur:400, src:'youtube', yt:'AbCdEfGhIjK', url:'https://www.youtube.com/watch?v=AbCdEfGhIjK', by:'lien', rel:{by:'lien', ecoute:'gemini'}, ch:[{t:0, n:'Une fiche', det:[['x', 1]]}]}); vSync(); go("ecole", null); });
  await p.waitForTimeout(300);
  await p.evaluate(() => courseAddSheet()); await p.waitForTimeout(300);
  await p.click('[data-act="g-lien"]'); await p.waitForTimeout(150);
  if (!/Colle d'abord le lien d'une vidéo YouTube/.test(await p.textContent('#g-fst'))) fail('lien vide refusé');
  await p.fill('#g-url', 'https://youtu.be/AbCdEfGhIjK?si=x'); await p.click('[data-act="g-lien"]');
  await p.waitForFunction(() => gJob()?.up?.done, null, {timeout:20000}).catch(() => fail('demande pas déposée : ' + gState.err));
  const D = M.demandes[M.jid]?.body;
  if (!D || D.lien !== 'https://www.youtube.com/watch?v=AbCdEfGhIjK' || D.envoi || D.lignes || D.cours !== 'yt-AbCdEfGhIjK' || M.blobs.length) fail('demande par lien : ' + JSON.stringify(D || null).slice(0, 300) + ' blobs ' + M.blobs.length);
  // le PC n'a pas encore pris la demande : l'écran le dit
  M.runs = [{status:'queued', head_commit:{message:'demande ' + M.jid + ' : cours'}, created_at:new Date().toISOString()}];
  await p.waitForFunction(() => /Ton PC récupère la vidéo\s+en attente/.test(document.querySelector('.ga')?.innerText || ''), null, {timeout:15000}).catch(() => fail('en attente du PC : ' + (document.querySelector?.('.ga')?.innerText || '')));
  const st = await p.evaluate(() => document.querySelector('.ga')?.innerText || '');
  if (!/Lien envoyé/.test(st) || /Envoi de la vidéo/.test(st)) fail('étapes : ' + st.slice(0, 200));
  await p.screenshot({path:OUT + '1-attente-pc.png'}).catch(() => {});
  if (await p.evaluate(() => document.documentElement.scrollWidth) > 390) fail('débordement');
  // le PC a récupéré le son, Whisper et Claude ont fini
  M.runs = [{status:'in_progress', head_commit:{message:'lien ' + M.jid + ' : son récupéré'}, created_at:new Date().toISOString()}];
  M.demandes[M.jid].body = {...D, envoi:undefined, duree:400, transcription:'whisper', lignes:LIGNES, lexique:[]}; M.res[M.jid] = RESULT;
  await p.waitForFunction(() => !gJob(), null, {timeout:30000}).catch(() => fail('analyse pas finie : ' + gState.err));
  const C = await p.evaluate(() => VIDEOS.filter(v => v.yt === 'AbCdEfGhIjK').map(v => ({id:v.id, by:v.by, src:v.src, n:v.ch.length, ecoute:v.rel?.ecoute})));
  if (C.length !== 1 || C[0].id !== 'yt-AbCdEfGhIjK' || C[0].by !== 'claude' || C[0].src !== 'youtube' || C[0].ecoute !== 'whisper' || C[0].n !== 3) fail('cours publié, Gemini remplacé : ' + JSON.stringify(C));
  // ce lien est maintenant écouté par Whisper : le redonner ouvre le cours, sans rien relancer
  await p.evaluate(() => courseAddSheet()); await p.waitForTimeout(300);
  await p.fill('#g-url', 'https://www.youtube.com/watch?v=AbCdEfGhIjK'); await p.waitForTimeout(100);
  if (!/déjà dans ton Dojo/.test(await p.textContent('#aj-v'))) fail('lien déjà écouté : pas dit'); await p.click('[data-act="g-lien"]'); await p.waitForTimeout(300);
  if (await p.evaluate(() => state.sub !== 'video:yt-AbCdEfGhIjK' || !!gJob())) fail('lien déjà écouté');
  if (M.gem) fail('Gemini appelé');
  console.log(errs.length ? errs.join('\n') : 'lien-pc OK');
  process.exitCode = errs.length ? 1 : 0; await b.close();
})();
