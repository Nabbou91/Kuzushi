// Claude fait les fiches avec l'abonnement, via un dépôt GitHub privé (GitHub et Gemini simulés) : réglage et vérification
// du dépôt, demande déposée (phrases citables, notes « vu », lexique), attente de l'action, fiches de Claude recontrôlées par
// l'app et publiées ; puis une action qui échoue → Gemini prend le relais sans rien demander.
const { chromium, devices } = require('playwright');
const CS = process.env.CS || 'light', OUT = __dirname + '/shots/' + CS + '-K';
const v1 = {v:1, logs:{}, prof:{age:24, height:173, startW:71.4, blockStart:"2026-11-23", weights:{}}, meta:{onboarded:true, hideInstall:true}};
const KEY = 'AQ.Ab8TEST' + 'x'.repeat(20) + '-' + 'y'.repeat(20) + '_z', GH = 'github_pat_' + 'A1b2'.repeat(10), REPO = 'Nabbou91/kuzushi-fiches';
const L = (s, dit, fr) => ({s, dit, fr});
const TR = [L(5, "Welcome to the course", "Bienvenue"), L(20, "Grab the pants low, near the ankle", "Saisis le pantalon en bas, près de la cheville"), L(130, "Drag the leg across to the left", "Tire la jambe en travers vers la gauche"), L(310, "Hip to hip, chest heavy", "Hanche contre hanche, poitrine lourde")];
const RESULT = {n:"Leg drag", a:"Coach Test", lang:"anglais", d:"Le leg drag.", ch:[
  {t:15, n:"Contrôle du pantalon", chap:"Leg drag", l:[{r:"idee", texte:"Tenir le pantalon près de la cheville", ids:"L1"}, {r:"etape", texte:"Saisis le pantalon en bas, près de la cheville", ids:"L1"}, {r:"vu", texte:"Pied sur la hanche", ids:"", s:40}]},
  {t:125, n:"Le drag", chap:"Leg drag", l:[{r:"etape", texte:"Tire la jambe en travers vers la gauche", ids:"L2"}, {r:"etape", texte:"Écrase la hanche avec ton genou", ids:"L2"}]},
  {t:305, n:"Stabiliser", chap:"Leg drag", l:[{r:"etape", texte:"Hanche contre hanche, poitrine lourde", ids:"L3"}]}]};
const YT_MOCK = `window.YT = {Player: class { constructor(host, o){ this.o = o; const d = document.createElement('div'); host.replaceWith(d); setTimeout(() => o.events.onReady(), 100); }
  getCurrentTime(){ return 0; } seekTo(){} playVideo(){} pauseVideo(){} getPlayerState(){ return -1; } setPlaybackRate(){} getDuration(){ return 600; } getVideoData(){ return {title:'Leg Drag Basics', author:'Coach Test'}; } }}; window.onYouTubeIframeAPIReady && window.onYouTubeIframeAPIReady();`;
(async () => {
  const b = await chromium.launch(), errs = [], fail = m => errs.push('FAIL ' + m);
  const ctx = await b.newContext({ ...devices['iPhone 13'], viewport:{width:390,height:844}, deviceScaleFactor:1, colorScheme:CS, serviceWorkers:'block', timezoneId:'Europe/Paris' });
  await ctx.addInitScript(`window.GHPOLL = 300; sessionStorage.setItem('kz-intro','1'); if (!sessionStorage.getItem('i')) { sessionStorage.setItem('i','1'); localStorage.setItem('kuzushi.v1', ${JSON.stringify(JSON.stringify(v1))}); localStorage.setItem('kuzushi.gemini', '${KEY}'); }`);
  const M = {seq:[], gh:[], demandes:{}, resGets:0, mode:'ok'};
  const cors = {'Access-Control-Allow-Origin':'*', 'Access-Control-Allow-Headers':'*', 'Access-Control-Allow-Methods':'GET,POST,PUT,OPTIONS'};
  const done = (route, id, o) => route.fulfill({status:200, headers:{...cors, 'content-type':'application/json'}, body:JSON.stringify({id, status:'completed', steps:[{type:'model_output', content:[{type:'text', text:JSON.stringify(o)}]}]})});
  await ctx.route('https://generativelanguage.googleapis.com/**', async route => {
    const r = route.request(); if (r.method() === 'OPTIONS') return route.fulfill({status:204, headers:cors});
    if (r.method() !== 'POST') return route.fulfill({status:404, headers:cors, body:'{}'});
    const body = JSON.parse(r.postData()), v = body.input[0], txt = body.input.find(x => x.type === 'text').text, arr = k => { const i = txt.indexOf(k), t = txt.slice(i + k.length), e = t.indexOf('\nPoints : '); return JSON.parse(e < 0 ? t : t.slice(0, e)); };
    if (/Tu transcris/.test(txt)) { M.seq.push('t'); return done(route, 't', {lignes:TR, vu:[{s:40, texte:"Pied sur la hanche"}]}); }
    if (/Tu fais des fiches/.test(txt)) { M.seq.push(v.type === 'video' ? 'fa' : 'fb'); return done(route, 'f', {n:"Leg drag (Gemini)", a:"Coach", ch:[{t:15, n:"Par Gemini", l:[{r:"etape", texte:"Saisis le pantalon en bas, près de la cheville", ids:"L1"}]}]}); }
    if (/questions de contrôle/.test(txt)) { M.seq.push('q'); return done(route, 'q', {q:arr('Notes : ').map(n => ({id:n.id, question:"Que font les jambes de l'attaquant ?"}))}); }
    if (/Tu regardes un passage/.test(txt)) { M.seq.push('v'); return done(route, 'v', {r:arr('Questions : ').map(q => ({id:q.id, reponse:"Le pied de l'attaquant est sur la hanche du partenaire", visible:true}))}); }
    if (/Tu compares/.test(txt)) { M.seq.push('j'); return done(route, 'j', {d:arr('Notes : ').map(d => ({id:d.id, verdict:'ok'})), l:[]}); }
    if (/coach de grappling/.test(txt)) { M.seq.push('c'); return done(route, 'c', {pb:[]}); }
    return route.fulfill({status:400, headers:cors, body:'{}'});
  });
  /* GitHub simulé : le dépôt privé, ses fichiers, l'action */
  await ctx.route('https://api.github.com/**', async route => {
    const r = route.request(), u = new URL(r.url()), path = u.pathname.replace('/repos/' + REPO, ''), json = (o, st = 200) => route.fulfill({status:st, headers:{...cors, 'content-type':'application/json'}, body:JSON.stringify(o)});
    if (r.method() === 'OPTIONS') return route.fulfill({status:204, headers:cors});
    M.gh.push(r.method() + ' ' + path);
    if (r.headers()['authorization'] !== 'Bearer ' + GH) return json({message:'Bad credentials'}, 401);
    if (!u.pathname.startsWith('/repos/' + REPO)) return json({message:'Not Found'}, 404);
    if (path === '') return json({full_name:REPO, private:true});
    if (path === '/contents/CLAUDE.md' || path === '/contents/.github/workflows/fiches.yml') return json({name:'x'});
    let m = path.match(/^\/contents\/demandes\/(\w+)\.json$/);
    if (m && r.method() === 'PUT') { const b = JSON.parse(r.postData()); M.demandes[m[1]] = {message:b.message, body:JSON.parse(Buffer.from(b.content, 'base64').toString('utf8'))}; M.jid = m[1]; return json({content:{path}}, 201); }
    m = path.match(/^\/contents\/resultats\/(\w+)\.json$/);
    if (m) { M.resGets++; if (!/raw/.test(r.headers()['accept'] || '')) M.notRaw = 1; if (M.resGets < 3 || M.mode === 'fail') return json({message:'Not Found'}, 404);
      return route.fulfill({status:200, headers:{...cors, 'content-type':'application/vnd.github.raw+json'}, body:JSON.stringify(RESULT)}); }
    if (path.startsWith('/actions/runs')) return json({workflow_runs:[{display_title:'demande ' + M.jid, head_commit:{message:'demande ' + M.jid + ' : Leg Drag Basics'}, status:M.mode === 'fail' ? 'completed' : 'in_progress', conclusion:M.mode === 'fail' ? 'failure' : null, updated_at:new Date(Date.now() - 120000).toISOString()}]});
    return json({message:'Not Found'}, 404);
  });
  await ctx.route('https://www.youtube.com/iframe_api', route => route.fulfill({status:200, contentType:'text/javascript', body:YT_MOCK}));
  await ctx.route('https://i.ytimg.com/**', route => route.fulfill({status:404, body:''}));
  const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error' && !/40\d|Failed to load resource/.test(m.text())) errs.push(m.text()); });
  const ov = async n => { const sw = await p.evaluate(() => document.documentElement.scrollWidth); if (sw > 390) errs.push('OVERFLOW ' + n); };
  const shot = async (o, el) => { try { await (el ? p.locator(el).screenshot({...o, timeout:15000}) : p.screenshot({...o, timeout:15000})); } catch (e) { console.log('capture ignorée'); } };
  await p.goto((process.env.BASE || 'http://localhost:8791') + '/'); await p.waitForTimeout(600);
  await p.evaluate(() => { if (typeof BGX !== 'undefined') BGX.hold = true; go("profil", null); }); await p.waitForTimeout(300);
  // réglage : entrée dans le profil, clé refusée si mal formée, puis dépôt vérifié
  if (!await p.locator('[data-sub="fiches-claude"]').count()) fail('entrée « Claude pour les fiches » absente du profil');
  await p.evaluate(() => go("profil", "fiches-claude")); await p.waitForTimeout(300);
  if (await p.inputValue('#cl-repo') !== REPO) fail('dépôt proposé');
  await p.fill('#cl-tok', 'pas une clé'); await p.click('[data-act="cl-cfg-save"]'); await p.waitForTimeout(200);
  if (await p.evaluate(() => clOn())) fail('clé mal formée acceptée');
  await p.fill('#cl-tok', GH); await p.click('[data-act="cl-cfg-save"]');
  await p.waitForSelector('.cl-st', {timeout:10000}); await p.waitForFunction(() => /Prêt/.test(document.querySelector('.cl-st')?.textContent || ''), null, {timeout:10000}).catch(() => {});
  const st = await p.textContent('.cl-st'); console.log('réglage', st); if (!/Prêt : Claude fera tes prochaines fiches/.test(st)) fail('dépôt vérifié');
  if (await p.evaluate(k => JSON.stringify(DB).includes(k), GH)) fail('clé GitHub dans les données sauvegardées');
  await shot({path:OUT + '1-reglage.png'}); await ov('réglage');
  // analyse d'un lien YouTube : Claude fait les fiches
  await p.evaluate(() => gNew("https://youtu.be/dQw4w9WgXcQ"));
  await p.waitForFunction(() => gJob()?.req?.cl?.st === 'run', null, {timeout:30000}).catch(() => fail('demande jamais envoyée à GitHub'));
  await p.waitForTimeout(400); const card = await p.textContent('.ga-steps'); await shot({path:OUT + '2-claude.png'});
  console.log('étapes', card.replace(/\s+/g, ' ').slice(0, 300)); if (!/Claude fait les fiches \(ton abonnement\)/.test(card)) fail('étape Claude affichée');
  await p.waitForFunction(() => !gJob(), null, {timeout:60000}).catch(async () => fail('analyse jamais finie : ' + JSON.stringify(await p.evaluate(() => ({req:gJob()?.req, err:gState.err}))).slice(0, 800)));
  const D = M.demandes[M.jid]?.body || {}; console.log('demande', JSON.stringify({id:D.id, titre:D.titre, n:D.lignes?.length, l0:D.lignes?.[0], vu:D.vu, lex:!!D.lexique, msg:M.demandes[M.jid]?.message}));
  if (D.kuzushi !== 'demande' || D.titre !== 'Leg Drag Basics' || D.lignes?.length !== 4 || D.lignes[1].id !== 'L1' || !/Saisis le pantalon/.test(D.lignes[1].fr) || D.vu?.[0]?.s !== 40 || !/underhook/.test(D.lexique || '') || !/^demande k\w+ : Leg Drag Basics/.test(M.demandes[M.jid]?.message || '')) fail('demande déposée dans le dépôt');
  if (M.notRaw) fail('les fiches doivent être lues en brut (gros fichiers)');
  if (M.seq.some(x => /^f/.test(x))) fail('Gemini ne doit pas faire les fiches quand Claude les fait : ' + M.seq.join(' '));
  const C = await p.evaluate(() => P().courses[0]); console.log('cours', JSON.stringify({by:C?.by, rel:C?.rel && {...C.rel, diag:undefined}, ch:C?.ch.map(c => ({n:c.n, det:c.det, idee:c.idee, retire:c.retire}))}));
  if (!C || C.by !== 'claude' || C.rel?.by !== 'claude' || C.ch.length !== 3 || C.chk) fail('cours publié par Claude');
  else { if (JSON.stringify(C.ch[0].det) !== JSON.stringify([["Saisis le pantalon en bas, près de la cheville", 20], ["Pied sur la hanche", 40, "vu"]])) fail('fiche 1 : ligne citée + détail vu confirmé à l\'aveugle');
    if (!/aucune phrase dite/.test(C.ch[1].retire?.[0]?.[2] || '') || C.ch[1].det.length !== 1) fail('l\'app recontrôle Claude : ligne qui ne reprend pas la phrase citée retirée'); }
  await p.evaluate(id => go("ecole", "video:" + id), C.id); await p.waitForTimeout(400);
  const rel = await p.textContent('.v-rel'); console.log('fiabilité', rel); if (!/fiches écrites et relues par Claude/.test(rel)) fail('fiabilité : Claude');
  await p.evaluate(id => go("ecole", "fiche:" + id + ":0"), C.id); await p.waitForTimeout(400);
  if (!/Fiche rédigée par Claude/.test(await p.evaluate(() => document.body.innerText))) fail('fiche signée Claude');
  await shot({path:OUT + '3-fiche.png'});
  // une action GitHub qui échoue : Gemini prend le relais tout seul
  M.mode = 'fail'; M.resGets = 0; M.seq = [];
  await p.evaluate(id => gRedo(id), C.id);
  await p.waitForFunction(() => !gJob(), null, {timeout:60000}).catch(async () => fail('relais par Gemini jamais fini : ' + JSON.stringify(await p.evaluate(() => ({req:gJob()?.req, err:gState.err, cl:gJob()?.clErr}))).slice(0, 800)));
  const C2 = await p.evaluate(() => P().courses[0]); console.log('relais', M.seq.join(' '), JSON.stringify({by:C2?.by, rel:C2?.rel && {by:C2.rel.by, clErr:C2.rel.clErr}, n:C2?.ch?.length}));
  if (!M.seq.includes('fa') || C2?.rel?.by !== 'gemini' || !/l'action GitHub a échoué \(failure\)/.test(C2?.rel?.clErr || '')) fail('relais par Gemini quand l\'action échoue');
  // clé GitHub refusée en cours d'analyse : message clair, et bouton pour faire sans Claude
  await p.evaluate(() => { clSet({repo:"Nabbou91/kuzushi-fiches", token:"github_pat_" + "Z".repeat(30)}); });
  M.mode = 'ok'; await p.evaluate(id => gRedo(id), C2.id);
  await p.waitForSelector('.ga-err', {timeout:30000}).catch(() => fail('clé GitHub refusée non signalée'));
  const e = await p.evaluate(() => document.querySelector('.ga')?.innerText || ''); if (!/GitHub refuse la clé/.test(e) || !/Faire les fiches avec Gemini cette fois/.test(e)) fail('message et choix quand la clé GitHub est refusée');
  await shot({path:OUT + '4-cle-refusee.png'});
  await p.click('[data-act="g-nocl"]');
  await p.waitForFunction(() => !gJob(), null, {timeout:60000}).catch(() => fail('fiches par Gemini après « cette fois »'));
  console.log('errors', JSON.stringify(errs)); process.exitCode = errs.length ? 1 : 0; await b.close();
})();
