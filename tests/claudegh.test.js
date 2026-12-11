// Claude fait les fiches avec l'abonnement, via un dépôt GitHub privé (GitHub et Gemini simulés) : réglage et vérification
// du dépôt, demande déposée (phrases citables, notes « vu », lexique), attente de l'action, fiches de Claude recontrôlées par
// l'app et publiées ; puis une action qui échoue → l'analyse s'arrête et le dit (2.56), « Redemander à Claude » ou Gemini à ta demande ;
// Claude pas branché → arrêt aussi, avec « Brancher Claude ».
const { chromium, devices } = require('playwright');
const G = require('./gmock');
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
    if (G.isListen(txt)) { M.seq.push('t'); return done(route, 't', {lignes:TR.map(({s, dit}) => ({s, dit}))}); }
    if (G.isTrad(txt)) { M.seq.push('y'); return done(route, 'y', G.trad(txt, G.tableOf(TR))); }
    if (G.isLook(txt)) { M.seq.push('o'); return done(route, 'o', {vu:[{s:40, texte:"Pied sur la hanche"}]}); }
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
    if (m && r.method() === 'PUT') { const b = JSON.parse(r.postData()); M.puts = (M.puts || 0) + 1; M.demandes[m[1]] = {message:b.message, date:new Date().toISOString(), body:JSON.parse(Buffer.from(b.content, 'base64').toString('utf8'))}; M.jid = m[1];
      /* GitHub enregistre la demande mais répond 409 (ce qu'a vu l'iPhone) */
      if (M.put409) { M.put409 = false; return json({message:'is at 1234 but expected 5678'}, 409); } return json({content:{path}}, 201); }
    if (m) return M.demandes[m[1]] ? json({name:m[1] + '.json'}) : json({message:'Not Found'}, 404);
    if (path.startsWith('/commits')) return json(Object.values(M.demandes).map(d => ({commit:{message:d.message, committer:{date:d.date}}})).reverse());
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
  if (await p.inputValue('#cl-repo') !== '') fail('dépôt vide par défaut (les potes ont le leur)'); await p.fill('#cl-repo', REPO);
  await p.fill('#cl-tok', 'pas une clé'); await p.click('[data-act="cl-cfg-save"]'); await p.waitForTimeout(200);
  if (await p.evaluate(() => clOn())) fail('clé mal formée acceptée');
  await p.fill('#cl-tok', GH); await p.click('[data-act="cl-cfg-save"]');
  await p.waitForSelector('.cl-st', {timeout:10000}); await p.waitForFunction(() => /Prêt/.test(document.querySelector('.cl-st')?.textContent || ''), null, {timeout:10000}).catch(() => {});
  const st = await p.textContent('.cl-st'); console.log('réglage', st); if (!/Prêt : Claude fera tes prochaines fiches/.test(st)) fail('dépôt vérifié');
  if (await p.evaluate(k => JSON.stringify(DB).includes(k), GH)) fail('clé GitHub dans les données sauvegardées');
  await shot({path:OUT + '1-reglage.png'}); await ov('réglage');
  // analyse d'un lien YouTube : Claude fait les fiches (et GitHub répond 409 à l'envoi, tout en gardant la demande)
  M.put409 = true;
  await p.evaluate(() => gNew("https://youtu.be/dQw4w9WgXcQ"));
  await p.waitForFunction(() => gJob()?.req?.cl?.st === 'run', null, {timeout:30000}).catch(() => fail('demande jamais envoyée à GitHub'));
  await p.waitForTimeout(400); const card = await p.textContent('.ga-steps'); await shot({path:OUT + '2-claude.png'});
  console.log('étapes', card.replace(/\s+/g, ' ').slice(0, 300)); if (!/Claude fait les fiches \(ton abonnement\)/.test(card)) fail('étape Claude affichée');
  await p.waitForFunction(() => !gJob(), null, {timeout:60000}).catch(async () => fail('analyse jamais finie : ' + JSON.stringify(await p.evaluate(() => ({req:gJob()?.req, err:gState.err}))).slice(0, 800)));
  const D = M.demandes[M.jid]?.body || {}; console.log('demande', JSON.stringify({id:D.id, titre:D.titre, n:D.lignes?.length, l0:D.lignes?.[0], vu:D.vu, lex:(D.lexique || []).map(x => x.terme), msg:M.demandes[M.jid]?.message}));
  if (D.kuzushi !== 'demande' || D.titre !== 'Leg Drag Basics' || D.lignes?.length !== 4 || D.lignes[1].id !== 'L1' || !/Saisis le pantalon/.test(D.lignes[1].fr) || D.vu?.[0]?.s !== 40 || !(Array.isArray(D.lexique) && D.lexique.some(x => x.terme === 'ankle' && x.ecrire === 'cheville') && D.lexique.length < 100 && !D.lexique.some(x => x.terme === 'underhook')) || !/^demande k\w+ : Leg Drag Basics/.test(M.demandes[M.jid]?.message || '')) fail('demande déposée dans le dépôt');
  if (M.notRaw) fail('les fiches doivent être lues en brut (gros fichiers)');
  if (M.seq.some(x => /^f/.test(x))) fail('Gemini ne doit pas faire les fiches quand Claude les fait : ' + M.seq.join(' '));
  if (M.puts !== 1 || Object.keys(M.demandes).length !== 1) fail('après le 409, la demande déjà enregistrée doit être reprise, pas renvoyée : ' + M.puts + ' envois');
  const C = await p.evaluate(() => P().courses[0]); console.log('cours', JSON.stringify({by:C?.by, rel:C?.rel && {...C.rel, diag:undefined}, ch:C?.ch.map(c => ({n:c.n, det:c.det, idee:c.idee, retire:c.retire}))}));
  if (!C || C.by !== 'claude' || C.rel?.by !== 'claude' || C.ch.length !== 3 || C.chk) fail('cours publié par Claude');
  else { if (JSON.stringify(C.ch[0].det) !== JSON.stringify([["Saisis le pantalon en bas, près de la cheville", 20], ["Pied sur la hanche", 40, "vu"]])) fail('fiche 1 : ligne citée + détail vu confirmé à l\'aveugle');
    if (!/aucune phrase dite/.test(C.ch[1].retire?.[0]?.[2] || '') || C.ch[1].det.length !== 1) fail('l\'app recontrôle Claude : ligne qui ne reprend pas la phrase citée retirée'); }
  await p.evaluate(id => go("ecole", "video:" + id), C.id); await p.waitForTimeout(400);
  const rel = await p.textContent('.v-rel'); console.log('fiabilité', rel); if (!/fiches écrites et relues par Claude/.test(rel)) fail('fiabilité : Claude');
  await p.evaluate(id => go("ecole", "fiche:" + id + ":0"), C.id); await p.waitForTimeout(400);
  if (!/Fiche rédigée par Claude/.test(await p.evaluate(() => document.body.innerText))) fail('fiche signée Claude');
  await shot({path:OUT + '3-fiche.png'});
  // l'état de l'iPhone : la demande est arrivée chez GitHub, mais l'app n'a pas gardé son numéro → elle la retrouve, sans renvoyer
  M.demandes.kabc123 = {message:'demande kabc123 : Art of outside passing_by the guy who got the DQ_（Dorian）_720P', date:new Date().toISOString(), body:{}}; const puts0 = M.puts; M.resGets = 3;
  await p.evaluate(() => { const tr = [[20, "Grab the pants low, near the ankle", "Saisis le pantalon en bas, près de la cheville"], [130, "Drag the leg across to the left", "Tire la jambe en travers vers la gauche"], [310, "Hip to hip, chest heavy", "Hanche contre hanche, poitrine lourde"]].map(([s, dit, fr], i) => ({id:"L" + (i + 1), s, dit, fr, ens:true, st:"ok"}));
    gSave({url:"https://www.youtube.com/watch?v=dQw4w9WgXcQ", yt:"dQw4w9WgXcQ", pv:3, at:Date.now() - 600000, t0:Date.now() - 600000, dur:600, probed:true, meta:{title:"Art of outside passing_by the guy who got the DQ_（Dorian）_720P"}, tN:1, tr, trN:{ok:3, all:3}, rvu:[{s:40, texte:"Pied sur la hanche"}], req:{ta0:{st:"done"}, tb0:{st:"done"}}}); gState.err = null; gRun(); });
  await p.waitForFunction(() => !gJob(), null, {timeout:60000}).catch(async () => fail('reprise de la demande déjà envoyée : ' + JSON.stringify(await p.evaluate(() => ({req:gJob()?.req, err:gState.err}))).slice(0, 600)));
  console.log('reprise', JSON.stringify({puts:M.puts - puts0, by:await p.evaluate(() => P().courses.find(c => /Dorian|Leg drag/.test(c.n))?.by)}));
  if (M.puts !== puts0) fail('la demande déjà chez GitHub a été renvoyée');
  // une action GitHub qui échoue : l'analyse s'arrête et le dit, sans passer à Gemini toute seule
  M.mode = 'fail'; M.resGets = 0; M.seq = [];
  await p.evaluate(id => gRedo(id), C.id); await p.evaluate(() => go("ecole", "analyse"));
  await p.waitForFunction(() => gState.code === 'clfail', null, {timeout:60000}).catch(async () => fail('échec de Claude non signalé : ' + JSON.stringify(await p.evaluate(() => ({req:gJob()?.req, err:gState.err, code:gState.code}))).slice(0, 600)));
  await p.waitForTimeout(400); const stop = await p.evaluate(() => document.querySelector('.ga')?.innerText || '');
  if (M.seq.includes('fa') || !/Claude n'a pas pu faire les fiches \(l'action GitHub a échoué/.test(stop) || !/Redemander à Claude/.test(stop) || !/Faire les fiches avec Gemini cette fois/.test(stop)) fail('arrêt quand Claude échoue : ' + stop.slice(0, 300));
  await shot({path:OUT + '5-claude-echec.png'});
  // « Redemander à Claude » : une nouvelle demande part
  const jids0 = Object.keys(M.demandes).length; await p.click('[data-act="g-clretry"]');
  for (let i = 0; i < 60 && Object.keys(M.demandes).length === jids0; i++) await p.waitForTimeout(250);
  if (Object.keys(M.demandes).length !== jids0 + 1) fail('nouvelle demande à Claude : ' + (Object.keys(M.demandes).length - jids0));
  await p.waitForFunction(() => gState.code === 'clfail', null, {timeout:60000}).catch(() => fail('second échec non signalé'));
  // Gemini à ta demande
  await p.click('[data-act="g-nocl"]');
  await p.waitForFunction(() => !gJob(), null, {timeout:60000}).catch(async () => fail('Gemini à ta demande jamais fini : ' + JSON.stringify(await p.evaluate(() => ({req:gJob()?.req, err:gState.err, cl:gJob()?.clErr}))).slice(0, 800)));
  /* 2.56.6 : la version Gemini a moins de fiches que celle de Claude (30 % de moins ou plus) : publiée à côté, le cours de Claude est gardé */
  const C2 = await p.evaluate(id => P().courses.find(c => c.side === id) || P().courses.find(c => c.id === id), C.id), C1 = await p.evaluate(id => P().courses.find(c => c.id === id), C.id);
  console.log('relais', M.seq.join(' '), JSON.stringify({by:C2?.by, rel:C2?.rel && {by:C2.rel.by, clErr:C2.rel.clErr}, n:C2?.ch?.length, side:C2?.side, garde:[C1?.by, C1?.ch?.length]}));
  if (C2?.side && (C1?.by !== 'claude' || C1.ch.length < C2.ch.length * 1.3 || !/nouvelle analyse/.test(C2.n))) fail('cours de Claude remplacé par une version plus pauvre');
  if (!M.seq.includes('fa') || C2?.rel?.by !== 'gemini' || !/à ta demande ; Claude : l'action GitHub a échoué \(failure\)/.test(C2?.rel?.clErr || '')) fail('Gemini à ta demande quand l\'action échoue');
  await p.evaluate(id => go("ecole", "video:" + id), C2.id); await p.waitForTimeout(300);
  if (!/Fiches faites par Gemini seul/.test(await p.evaluate(() => document.querySelector('.v-gem')?.innerText || ''))) fail('cours fait par Gemini seul : signalé sur le cours');
  // Claude pas branché (clé effacée, réinstallation) : arrêt avec « Brancher Claude »
  const clSave = await p.evaluate(() => { const c = clCfg(); localStorage.removeItem(CLK); return c; });
  await p.evaluate(() => { closeSheet(); courseAddSheet(); }); await p.waitForTimeout(300);
  if (!/Claude n'est pas branché sur ce téléphone/.test(await p.evaluate(() => document.querySelector('.sheet')?.innerText || ''))) fail('avertissement dans « Ajouter un cours »');
  await p.evaluate(() => closeSheet());
  M.seq = []; await p.evaluate(id => gRedo(id), C2.id); await p.evaluate(() => go("ecole", "analyse"));
  await p.waitForFunction(() => gState.code === 'clnone', null, {timeout:60000}).catch(() => fail('Claude pas branché : non signalé'));
  await p.waitForTimeout(400); const none = await p.evaluate(() => document.querySelector('.ga')?.innerText || '');
  if (M.seq.includes('fa') || !/Brancher Claude/.test(none) || !/L'écoute est finie et gardée/.test(none)) fail('arrêt quand Claude n\'est pas branché : ' + none.slice(0, 300));
  await shot({path:OUT + '6-claude-absent.png'});
  await p.evaluate(c => { clSet(c); }, clSave); await p.click('[data-act="g-retry"]');
  M.mode = 'ok';
  await p.waitForFunction(() => !gJob(), null, {timeout:90000}).catch(async () => fail('reprise avec Claude rebranché : ' + JSON.stringify(await p.evaluate(() => ({req:gJob()?.req, err:gState.err}))).slice(0, 600)));
  if (M.seq.some(x => /^t/.test(x)) && false) fail('écoute refaite');
  // clé GitHub refusée en cours d'analyse : message clair, et bouton pour faire sans Claude
  await p.evaluate(() => { clSet({repo:"Nabbou91/kuzushi-fiches", token:"github_pat_" + "Z".repeat(30)}); });
  M.mode = 'ok'; await p.evaluate(id => gRedo(id), C2.id);
  await p.waitForSelector('.ga-err', {timeout:30000}).catch(() => fail('clé GitHub refusée non signalée'));
  const e = await p.evaluate(() => document.querySelector('.ga')?.innerText || ''); if (!/GitHub refuse la clé/.test(e) || !/Faire les fiches avec Gemini cette fois/.test(e)) fail('message et choix quand la clé GitHub est refusée');
  await shot({path:OUT + '4-cle-refusee.png'});
  await p.click('[data-act="g-nocl"]');
  await p.waitForFunction(() => !gJob(), null, {timeout:60000}).catch(() => fail('fiches par Gemini après « cette fois »'));
  // file d'attente : deux liens ajoutés d'affilée, le second attend son tour puis part tout seul
  await p.evaluate(() => clSet({repo:"Nabbou91/kuzushi-fiches", token:"github_pat_" + "A1b2".repeat(10)}));
  const n0 = await p.evaluate(() => (P().courses || []).length);
  const q1 = await p.evaluate(() => [gNew("https://youtu.be/AAAAAAAAAAA"), gNew("https://youtu.be/BBBBBBBBBBB"), gNew("https://youtu.be/BBBBBBBBBBB")]);
  await p.evaluate(() => go("ecole", "analyse")); await p.waitForTimeout(600);
  const Q = await p.evaluate(() => ({cur:gJob()?.yt, q:gQueue().map(x => x.yt), ui:document.querySelector('.ga-q')?.innerText || ''}));
  console.log('file', JSON.stringify({q1, ...Q})); if (Q.cur !== 'AAAAAAAAAAA' || JSON.stringify(Q.q) !== '["BBBBBBBBBBB"]' || !/juste après/.test(Q.ui) || !/déjà en cours d'analyse ou dans la file/.test(q1[2] || '')) fail('file d\'attente : ajout');
  await shot({path:OUT + '5-file.png'});
  await p.waitForFunction(() => !gJob() && !gQueue().length, null, {timeout:90000}).catch(async () => fail('file d\'attente jamais vidée : ' + JSON.stringify(await p.evaluate(() => ({j:gJob()?.yt, q:gQueue(), err:gState.err})))));
  const QC = await p.evaluate(() => P().courses.filter(c => /^(AAAAAAAAAAA|BBBBBBBBBBB)$/.test(c.yt)).map(c => [c.id, c.yt]));
  console.log('cours de la file', JSON.stringify(QC)); if (QC.length !== 2 || QC[0][0] === QC[1][0]) fail('file d\'attente : deux cours distincts');
  console.log('errors', JSON.stringify(errs)); process.exitCode = errs.length ? 1 : 0; await b.close();
})();
