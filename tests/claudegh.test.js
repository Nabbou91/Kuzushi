// 2.58 : Claude fait les fiches sur ton dépôt GitHub privé, plus de Gemini (GitHub simulé) : réglage et vérification du dépôt,
// clé gardée hors des sauvegardes ; Claude pas branché → arrêt avec « Brancher Claude », puis reprise une fois rebranché ;
// clé refusée → arrêt avec « Vérifier la clé GitHub » ; deux vidéos à la suite (file d'attente) ;
// une analyse commencée avant la 2.58 (Gemini) : un fichier repart par GitHub, un lien YouTube est arrêté, la clé Gemini effacée.
const { chromium, devices } = require('./pw');
const CS = process.env.CS || 'light', OUT = __dirname + '/shots/' + CS + '-C';
const v1 = {v:1, logs:{}, prof:{age:24, height:173, startW:71.4, blockStart:"2026-11-23", weights:{}, courses:[{id:'vieux', n:"Vieux cours", dur:60, src:'file', chk:1, ch:[{t:0, n:"A", det:[["x", 1]]}]}]}, meta:{onboarded:true, hideInstall:true}};
const OLD = {fid:'vieux-f', name:'Ancien fichier', size:2048, at:1, fileUri:'https://generativelanguage.googleapis.com/v1beta/files/abc', tx:{a:{}, b:{}}, req:{ta0:{st:'run'}}, pv:5, mods:{a:['gemini-3.8-flash']}};
const GH = 'github_pat_' + 'A1b2'.repeat(10), REPO = 'Nabbou91/kuzushi-fiches';
const LIGNES = [[5, "Grab the pants low."], [20, "Drag the leg across."]].map(([s, dit], i) => ({id:'L' + i, s, dit}));
const RESULT = jid => ({n:"Cours " + jid, a:"Coach", lang:"anglais", ch:[{t:4, n:"Le pantalon", l:[{r:"etape", texte:"Saisis le pantalon en bas", ids:"L0"}]}, {t:19, n:"Le drag", l:[{r:"etape", texte:"Tire sa jambe en travers", ids:"L1"}, {r:"vu", sur:1, s:20, texte:"Ta main tient sa cheville", ids:""}]}]});
(async () => {
  const b = await chromium.launch(), errs = [], fail = m => errs.push('FAIL ' + m);
  const ctx = await b.newContext({ ...devices['iPhone 13'], viewport:{width:390,height:844}, deviceScaleFactor:1, colorScheme:CS, serviceWorkers:'block', timezoneId:'Europe/Paris' });
  await ctx.addInitScript(`window.GHPOLL = 300; window.GHPART = 40 * 1024; window.GRETRY = 300; sessionStorage.setItem('kz-intro','1'); if (!sessionStorage.getItem('i')) { sessionStorage.setItem('i','1'); localStorage.setItem('kuzushi.v1', ${JSON.stringify(JSON.stringify(v1))});
    localStorage.setItem('kuzushi.gemini', 'AQ.vieille-cle'); localStorage.setItem('kuzushi.gemex', '{}'); localStorage.setItem('kuzushi.gemjob', ${JSON.stringify(JSON.stringify(OLD))});
    localStorage.setItem('kuzushi.gemq', ${JSON.stringify(JSON.stringify([{yt:'dQw4w9WgXcQ', at:2}]))}); }`);
  const M = {gem:0, blobs:0, demandes:{}, res:{}, auto:true, key:GH};
  const cors = {'Access-Control-Allow-Origin':'*', 'Access-Control-Allow-Headers':'*', 'Access-Control-Allow-Methods':'GET,POST,PUT,OPTIONS'};
  await ctx.route('https://generativelanguage.googleapis.com/**', route => { M.gem++; return route.abort(); });
  await ctx.route('https://api.github.com/**', async route => {
    const r = route.request(), u = new URL(r.url()), path = u.pathname.replace('/repos/' + REPO, ''), json = (o, st = 200) => route.fulfill({status:st, headers:{...cors, 'content-type':'application/json'}, body:JSON.stringify(o)});
    if (r.method() === 'OPTIONS') return route.fulfill({status:204, headers:cors});
    if (r.headers()['authorization'] !== 'Bearer ' + M.key) return json({message:'Bad credentials'}, 401);
    if (path === '') return json({private:true});
    if (path === '/contents/CLAUDE.md' || path === '/contents/.github/workflows/fiches.yml') return json({name:'x'});
    if (path === '/git/blobs') { M.blobs++; return json({sha:'b' + M.blobs}, 201); }
    if (path === '/git/trees' || path === '/git/commits' || path === '/git/refs') return json({sha:'s'}, 201);
    if (/^\/git\/ref\/heads\//.test(path)) return json({message:'Not Found'}, 404);
    let m = path.match(/^\/contents\/demandes\/([\w-]+)\.json$/);
    if (m && r.method() === 'PUT') { const o = JSON.parse(Buffer.from(JSON.parse(r.postData()).content, 'base64').toString('utf8')); M.demandes[m[1]] = o;
      /* sur GitHub : Whisper écrit les phrases, Claude fait les fiches */
      if (M.auto) { M.demandes[m[1]] = {...o, vu:[{s:20, texte:'Ta main tient sa cheville'}], duree:30, transcription:'whisper', lignes:LIGNES}; if (!M.hold) M.res[m[1]] = RESULT(m[1]); } return json({}, 201); }
    if (m) { const d = M.demandes[m[1]]; return d ? route.fulfill({status:200, headers:{...cors, 'content-type':'application/vnd.github.raw+json'}, body:JSON.stringify(d)}) : json({message:'Not Found'}, 404); }
    // 2.65 : les images choisies par Claude, pour la seconde fiche seulement (« Le drag »), désignée par son titre
    m = path.match(/^\/contents\/resultats\/([\w-]+)\/images\.json$/);
    if (m) { M.imgAsk = (M.imgAsk || 0) + 1; return M.res[m[1]] ? route.fulfill({status:200, headers:{...cors, 'content-type':'application/vnd.github.raw+json'}, body:JSON.stringify({v:1, ch:{1:{f:'1.jpg', t:20, n:'Le drag'}}})}) : json({message:'Not Found'}, 404); }
    m = path.match(/^\/contents\/resultats\/([\w-]+)\/1\.jpg$/);
    if (m) return route.fulfill({status:200, headers:{...cors, 'content-type':'image/jpeg'}, body:Buffer.alloc(4321, 7)});
    m = path.match(/^\/contents\/resultats\/([\w-]+)\.json$/);
    if (m) return M.res[m[1]] ? route.fulfill({status:200, headers:{...cors, 'content-type':'application/vnd.github.raw+json'}, body:JSON.stringify(M.res[m[1]])}) : json({message:'Not Found'}, 404);
    m = path.match(/^\/actions\/runs\/(\d+)\/jobs$/); if (m) { M.jobsAsk = (M.jobsAsk || 0) + 1; return json({jobs:(M.jobs || {})[m[1]] || []}); }
    if (path.startsWith('/actions/runs')) return json({workflow_runs:M.runs || []});
    return json({message:'Not Found'}, 404);
  });
  const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error' && !/40\d|Failed to load resource|ERR_FAILED/.test(m.text())) errs.push(m.text()); });
  const ov = async n => { const sw = await p.evaluate(() => document.documentElement.scrollWidth); if (sw > 390) errs.push('OVERFLOW ' + n); };
  const shot = async o => { try { await p.screenshot({...o, timeout:15000}); } catch { console.log('capture ignorée'); } };
  await p.goto((process.env.BASE || 'http://localhost:8791') + '/');
  await p.waitForFunction(() => /lien YouTube est arrêtée/.test(document.querySelector('#toast')?.textContent || ''), null, {timeout:8000}).catch(() => {});
  await p.evaluate(() => { if (typeof BGX !== 'undefined') BGX.hold = true; });
  // une analyse d'avant la 2.58 : le fichier repart par GitHub, le lien YouTube est arrêté et le dit, la clé Gemini est effacée
  const G = await p.evaluate(() => ({j:gJob(), q:gQueue(), key:localStorage.getItem('kuzushi.gemini'), ex:localStorage.getItem('kuzushi.gemex'), chk:vidOf('vieux')?.chk, toast:document.querySelector('#toast')?.textContent || ''}));
  console.log('migration', JSON.stringify({...G, j:G.j && {gh:G.j.gh, fid:G.j.fid, fileUri:G.j.fileUri, tx:G.j.tx}}).slice(0, 400));
  if (!G.j || G.j.gh !== 1 || G.j.fid !== 'vieux-f' || G.j.fileUri || G.j.tx) fail('analyse Gemini d\'un fichier reprise par GitHub : ' + JSON.stringify(G.j).slice(0, 200));
  if (G.q.length || G.key || G.ex || G.chk) fail('file YouTube vidée, clé Gemini effacée, cours libéré : ' + JSON.stringify({q:G.q, key:G.key, ex:G.ex, chk:G.chk}));
  if (!/lien YouTube est arrêtée/.test(G.toast)) fail('arrêt du lien YouTube annoncé : ' + G.toast);
  await p.evaluate(() => { gAbort(); gState.err = null; });
  // le Profil n'a plus de clé Gemini ; l'ancien lien mène au réglage de Claude
  await p.evaluate(() => go("profil", null)); await p.waitForTimeout(300);
  const prof = await p.evaluate(() => document.querySelector('#view').innerText);
  if (/Gemini/.test(prof) || !await p.locator('[data-sub="fiches-claude"]').count()) fail('profil : ' + prof.slice(0, 200));
  await p.evaluate(() => go("profil", "gemini")); await p.waitForTimeout(200);
  if (!await p.locator('#cl-repo').count()) fail('ancien lien « Clé Gemini » → réglage de Claude');
  // réglage du dépôt
  if (await p.inputValue('#cl-repo') !== '') fail('dépôt vide par défaut (les potes ont le leur)'); await p.fill('#cl-repo', REPO);
  await p.fill('#cl-tok', 'pas une clé'); await p.click('[data-act="cl-cfg-save"]'); await p.waitForTimeout(200);
  if (await p.evaluate(() => clOn())) fail('clé mal formée acceptée');
  await p.fill('#cl-tok', GH); await p.click('[data-act="cl-cfg-save"]');
  await p.waitForFunction(() => /Prêt|refuse|public/.test(document.querySelector('.cl-st')?.textContent || ''), null, {timeout:10000}).catch(() => {});
  const st = await p.textContent('.cl-st'); if (!/Prêt : Claude fera tes prochaines fiches/.test(st)) fail('dépôt vérifié : ' + st);
  if (await p.evaluate(k => JSON.stringify(DB).includes(k), GH)) fail('clé GitHub dans les données sauvegardées');
  await shot({path:OUT + '0-reglage.png'}); await ov('réglage');
  // deux vidéos à la suite : la seconde attend son tour, puis part toute seule ; le même fichier deux fois est refusé
  await p.evaluate(() => go("ecole", null)); await p.waitForTimeout(200);
  const add = async name => { await p.evaluate(() => { closeSheet(); courseAddSheet(); }); await p.waitForTimeout(250);
    await p.locator('input[data-gfile]').setInputFiles({name, mimeType:'video/mp4', buffer:Buffer.alloc(50000, name.length)}); await p.waitForTimeout(400); };
  M.hold = true; await add('premier [dQw4w9WgXcQ].mp4'); await add('second-cours.mp4'); await add('second-cours.mp4');
  const Q = await p.evaluate(() => ({cur:gJob()?.name, q:gQueue().map(x => x.name), fst:document.querySelector('#g-fst')?.textContent || ''}));
  if (Q.cur !== 'premier' || JSON.stringify(Q.q) !== '["second-cours"]' || !/déjà en cours d'analyse ou dans la file/.test(Q.fst)) fail('file d\'attente : ' + JSON.stringify(Q));
  await p.evaluate(() => { closeSheet(); go("ecole", "analyse"); }); await p.waitForTimeout(300);
  if (!/juste après/.test(await p.evaluate(() => document.querySelector('.ga-q')?.innerText || ''))) fail('file d\'attente affichée');
  await shot({path:OUT + '1-file.png'}); await ov('file');
  M.hold = false; Object.keys(M.demandes).forEach(j => { M.res[j] = RESULT(j); });
  const done2 = setInterval(() => Object.keys(M.demandes).forEach(j => { M.res[j] ||= RESULT(j); }), 200);
  await p.waitForFunction(() => !gJob() && !gQueue().length, null, {timeout:60000}).catch(async () => fail('file jamais vidée : ' + JSON.stringify(await p.evaluate(() => ({j:gJob()?.name, err:gState.err})))));
  clearInterval(done2);
  const QC = await p.evaluate(() => VIDEOS.filter(v => v.jid).map(v => [v.id, v.by, v.rel?.ecoute, v.ch.length]));
  if (QC.length !== 2 || QC.some(c => c[1] !== 'claude' || c[2] !== 'whisper' || c[3] !== 2)) fail('deux cours publiés par Claude : ' + JSON.stringify(QC));
  // 2.134 : la demande dit à Claude de regarder les images ; ce qu'il y voit arrive sous son étape, sans devenir une étape
  const VU = await p.evaluate(() => VIDEOS.filter(v => v.jid).map(v => [v.ch[1].det.length, v.ch[1].vus?.[0]?.join('|')]));
  if (VU.some(x => x[0] !== 1 || x[1] !== 'Ta main tient sa cheville|20|Tire sa jambe en travers') || !Object.values(M.demandes).every(d => d.vue === true)) fail('détails vus à l\'image : ' + JSON.stringify([VU, Object.values(M.demandes).map(d => d.vue)]));
  // 2.65 : « Titre [identifiant].mp4 » (raccourci « Pour Tako ») : le titre seul, et le lien YouTube gardé
  const YT = await p.evaluate(() => VIDEOS.filter(v => v.jid).map(v => [v.yt || '', v.url || '']));
  if (!YT.some(x => x[0] === 'dQw4w9WgXcQ' && /watch\?v=dQw4w9WgXcQ/.test(x[1])) || !Object.values(M.demandes).some(d => /dQw4w9WgXcQ/.test(d.source || ''))) fail('lien YouTube tiré du nom du fichier : ' + JSON.stringify(YT));
  // 2.68.1 : plus d'images de fiches : la demande dit images:false, et l'app ne va rien chercher
  await p.waitForTimeout(800);
  await p.evaluate(() => capLoad(VIDEOS.find(v => v.jid))); await p.waitForTimeout(300);
  const IL = await p.evaluate(async () => { const v = VIDEOS.find(v => v.jid), b = await VDB.get(fkey(v, 1), 'cap'); return {b:b?.size || 0}; });
  IL.dem = Object.values(M.demandes).every(d => d.images === false); IL.ask = M.imgAsk || 0;
  console.log('images', JSON.stringify(IL));
  if (IL.b === 4321 || !IL.dem || IL.ask) fail('plus d\'images de fiches : ' + JSON.stringify(IL));
  // Claude pas branché : « Ajouter un cours » le dit ; une analyse en cours s'arrête avec « Brancher Claude », puis reprend
  M.auto = false;
  await add('troisieme.mp4'); await p.waitForFunction(() => gJob()?.req?.cl?.st === 'run', null, {timeout:30000}).catch(() => fail('troisième envoi'));
  const clSave = await p.evaluate(() => { const c = clCfg(); clSet(null); return c; });
  await p.evaluate(() => { closeSheet(); courseAddSheet(); }); await p.waitForTimeout(250);
  /* 4.10 : la même feuille pour tout le monde ; c'est en choisissant sa vidéo qu'on apprend qu'il faut une invitation */
  await p.locator('input[data-gfile]').setInputFiles({name:'sans-cle.mp4', mimeType:'video/mp4', buffer:Buffer.alloc(9000, 3)}); await p.waitForTimeout(250);
  if (!/Il te faut une invitation/.test(await p.evaluate(() => document.querySelector('.sheet')?.innerText || '')) || await p.evaluate(() => gQueue().length)) fail('sans clé, une vidéo demande une invitation');
  await p.evaluate(() => { closeSheet(); go("ecole", "analyse"); gState.err = null; gRun(); });
  await p.waitForFunction(() => gState.code === 'clnone' && gState.err, null, {timeout:30000}).catch(() => fail('Claude pas branché : non signalé'));
  await p.waitForTimeout(300);
  const none = await p.evaluate(() => document.querySelector('.ga')?.innerText || '');
  if (!/J'ai une invitation\s*Brancher Claude/.test(none) || /Gemini/.test(none)) fail('arrêt quand Claude n\'est pas branché : ' + none.slice(0, 300));
  await shot({path:OUT + '2-pas-branche.png'});
  await p.evaluate(c => { clSet(c); render(); }, clSave); const jid = await p.evaluate(() => gJob().req.cl.jid);
  M.demandes[jid] = {...M.demandes[jid], duree:30, transcription:'whisper', lignes:LIGNES}; M.res[jid] = RESULT(jid);
  await p.click('[data-act="g-retry"]', {timeout:5000}).catch(() => fail('bouton Réessayer absent'));
  await p.waitForFunction(() => !gJob(), null, {timeout:30000}).catch(() => fail('reprise avec Claude rebranché'));
  // clé GitHub refusée : l'analyse s'arrête, avec le chemin vers le réglage
  M.key = 'autre'; await add('quatrieme.mp4');
  await p.waitForSelector('.ga-err', {timeout:30000}).catch(() => fail('clé GitHub refusée non signalée'));
  const e = await p.evaluate(() => document.querySelector('.ga')?.innerText || '');
  if (!/GitHub refuse la clé/.test(e) || !/Vérifier la clé GitHub/.test(e) || /Gemini/.test(e)) fail('message de clé refusée : ' + e.slice(0, 300));
  await shot({path:OUT + '3-cle.png'}); await ov('clé');
  if (M.gem) fail(M.gem + ' appel(s) à Gemini');
  // 2.66 : minutes GitHub du mois : chaque machine arrondie à la minute supérieure ; un run fini n'est pas redemandé
  const T0 = '2026-12-05T10:00:00Z', at = s => new Date(Date.parse(T0) + s * 1000).toISOString();
  M.key = GH; M.runs = [{id:1, status:'completed'}, {id:2, status:'in_progress'}];
  M.jobs = {1:[{started_at:T0, completed_at:at(61)}, {started_at:T0, completed_at:at(30)}, {started_at:null, completed_at:null}], 2:[{started_at:T0, completed_at:at(125)}]};
  await p.evaluate(() => { closeSheet(); gAbort(); ghMin.v = null; ghMin.at = 0; go('profil', 'fiches-claude'); }); await p.waitForFunction(() => ghMin.v && !ghMin.busy, null, {timeout:10000}).catch(() => fail('minutes jamais calculées'));
  await p.waitForTimeout(200);
  const MN = await p.evaluate(() => ({v:ghMin.v, txt:document.querySelector('.ghmin')?.innerText || ''})); console.log('minutes', JSON.stringify(MN));
  if (MN.v?.tot !== 6 || !/6\s*sur 2000/.test(MN.txt) || !/Encore environ 27 cours/.test(MN.txt)) fail('minutes du mois : ' + JSON.stringify(MN));
  const ja = M.jobsAsk; await p.evaluate(() => ghMinutes(true)); await p.waitForFunction(() => !ghMin.busy); if (M.jobsAsk - ja !== 1) fail('run fini redemandé : ' + (M.jobsAsk - ja));
  await shot({path:OUT + '4-minutes.png'}); await ov('minutes');
  // 2.64 : le sens d'une ligne Whisper : « cite » doit être dans les phrases citées, et le côté doit être celui de l'instructeur
  const cit = await p.evaluate(() => { const T = {L1:{id:'L1', s:10, dit:'Put your right hand on his knee.', ens:1}};
    const ok = it => !!gCite({ids:['L1'], ...it}, T);
    return [ok({texte:'Main droite sur son genou.', cite:'right hand on his knee'}), ok({texte:'Main droite sur son genou.'}), ok({texte:'Main gauche sur son genou.', cite:'right hand on his knee'}), ok({texte:'Repousse sa tête.', cite:'push his head away'})].join(); });
  console.log('citations', cit); if (cit !== 'true,true,false,false') fail('contrôle du sens : ' + cit);
  console.log(errs.length ? errs.join('\n') : 'claudegh OK');
  process.exitCode = errs.length ? 1 : 0; await b.close();
})();
