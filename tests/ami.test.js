// 2.103 : un ami sans abonnement Claude. Son lien d'invitation le marque : ses demandes portent "fiches":"ami" (le workflow Fiches
// les saute), Whisper écoute sur GitHub, puis Tako lui fait choisir son IA (la suite, sa clé puis l'écriture des fiches, est dans ia.test.js).
const { chromium, devices } = require('./pw');
const CS = process.env.CS || 'light', OUT = __dirname + '/shots/' + CS + '-AMI';
const v1 = {v:1, logs:{}, prof:{age:24, height:173, startW:71.4, blockStart:"2026-11-23", weights:{}}, meta:{onboarded:true, hideInstall:true}};
const GH = 'github_pat_' + 'A1b2'.repeat(10), REPO = 'Nabbou91/kuzushi-fiches';
const LIGNES = [[5, "Welcome to the course."], [20, "Grab the pants low, near the ankle."], [130, "Drag the leg across to the left."], [310, "Hip to hip, chest heavy."]].map(([s, dit], i) => ({id:'L' + i, s, dit}));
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
  await p.evaluate(() => { if (typeof BGX !== 'undefined') BGX.hold = true; window.GRETRY = 300; });
  // 1. Le lien d'invitation marque l'ami : son IA écrira les fiches
  const INV = await p.evaluate(([r, t]) => { localStorage.setItem('kuzushi.ghclaude', JSON.stringify({repo:r, token:t})); const l = clLink(true), c = clParse(l); clSet(c); /* 4.10 : « Son IA » */ return {c, cfg:clCfg()}; }, [REPO, GH]);
  if (!INV.c?.ami || !INV.cfg.ami) fail('le lien d\'invitation marque l\'ami : ' + JSON.stringify(INV));
  await p.evaluate(() => go('profil', 'fiches-claude')); await p.waitForTimeout(300);
  if (await p.getAttribute('[data-act="cl-who"][data-v="ami"]', 'aria-pressed') !== 'true' || !/L'abonnement Claude du dépôt n'est pas utilisé/.test(await p.textContent('#view'))) fail('réglage « Qui écrit les fiches ? »');
  await p.click('[data-act="cl-who"][data-v="repo"]'); await p.waitForTimeout(200);
  if (await p.evaluate(() => !!clCfg().ami)) fail('revenir au Claude du dépôt');
  // 2.134 : « Claude regarde aussi les images ? » : oui par défaut, seulement quand c'est le Claude du dépôt qui écrit
  if (await p.getAttribute('[data-act="cl-vue"][data-v="1"]', 'aria-pressed') !== 'true') fail('les images sont regardées par défaut');
  await p.click('[data-act="cl-vue"][data-v="0"]'); await p.waitForTimeout(150); if (await p.evaluate(() => P().vue) !== false || await p.getAttribute('[data-act="cl-vue"][data-v="0"]', 'aria-pressed') !== 'true') fail('couper les images');
  await p.click('[data-act="cl-vue"][data-v="1"]'); await p.waitForTimeout(150);
  await p.click('[data-act="cl-who"][data-v="ami"]'); await p.waitForTimeout(200);
  if (!await p.evaluate(() => clCfg().ami)) fail('choisir « Mon IA »');
  if (await p.locator('[data-act="cl-vue"]').count()) fail('« Mon IA » : pas de réglage des images');
  // 2. Un lien YouTube : la demande dit "fiches":"ami" (le workflow Fiches la saute), Whisper seul tourne
  await p.evaluate(() => courseAddSheet()); await p.waitForTimeout(300);
  await p.fill('#g-url', 'https://youtu.be/AbCdEfGhIjK'); await p.click('[data-act="g-lien"]');
  await p.waitForFunction(() => gJob()?.up?.done, null, {timeout:20000}).catch(() => fail('demande pas déposée : ' + gState.err));
  const D = M.demandes[M.jid]?.body;
  if (!D || D.fiches !== 'ami' || !D.lien) fail('demande d\'ami : ' + JSON.stringify(D || null).slice(0, 300));
  M.runs = [{status:'in_progress', head_commit:{message:'lien ' + M.jid + ' : son récupéré'}, created_at:new Date().toISOString()}];
  await p.waitForFunction(() => /Tako écoute le cours/.test(document.querySelector('.ga')?.innerText || ''), null, {timeout:15000}).catch(() => fail('étape d\'écoute'));
  // 3. L'écoute est finie : à l'ami de jouer (on n'attend jamais de résultat de Claude)
  M.demandes[M.jid].body = {...D, duree:400, transcription:'whisper', lignes:LIGNES, lexique:[{terme:'leg drag', ecrire:'leg drag', sens:'passage'}]};
  await p.waitForFunction(() => gJob()?.req?.cl?.st === 'ami', null, {timeout:20000}).catch(() => fail('fin de l\'écoute pas vue : ' + gState.err));
  await p.waitForTimeout(400);
  const ST = await p.evaluate(() => document.querySelector('#view').innerText);
  if (!/Tako a écouté le cours/.test(ST) || !/Gemini écrit les fiches/.test(ST) || !/Il manque la clé Gemini/.test(ST) || /Claude fait les fiches/.test(ST)) fail('écran après l\'écoute : ' + ST.slice(0, 500));
  await p.screenshot({path:OUT + '1-a-toi.png'}).catch(() => {});
  if (await p.evaluate(() => document.documentElement.scrollWidth) > 390) fail('débordement');
  if (M.res[M.jid]) fail('aucun résultat de Claude attendu');
  console.log(errs.length ? errs.join('\n') : 'ami OK');
  process.exitCode = errs.length ? 1 : 0; await b.close();
})();
