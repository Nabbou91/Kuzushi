// 2.57 : une vidéo en fichier, tout sur GitHub (GitHub simulé, et aucun appel à Gemini) : la vidéo part en morceaux (blobs, arbre,
// branche envoi/<id>), la demande sans phrases lance l'écoute ; l'app attend les fiches, relit les phrases de Whisper dans la demande,
// recontrôle et publie, sans traduction ni vérification par Gemini. Puis « Fiches faites sur GitHub » (Profil) : une fiche faite à côté
// est ajoutée à côté du cours de la même vidéo, et partage sa vidéo.
const { chromium, devices } = require('./pw');
const CS = process.env.CS || 'light', OUT = __dirname + '/shots/' + CS + '-W';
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
  const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error' && !/40\d|Failed to load resource|ERR_FAILED/.test(m.text())) errs.push(m.text()); });
  const ov = async n => { const sw = await p.evaluate(() => document.documentElement.scrollWidth); if (sw > 390) errs.push('OVERFLOW ' + n); };
  const shot = async (o) => { try { await p.screenshot({...o, timeout:15000}); } catch { console.log('capture ignorée'); } };
  await p.goto((process.env.BASE || 'http://localhost:8791') + '/'); await p.waitForTimeout(600);
  await p.evaluate(() => { if (typeof BGX !== 'undefined') BGX.hold = true; window.GRETRY = 300; go("ecole", null); }); await p.waitForTimeout(300);
  // « Ajouter un cours » : la vidéo en fichier, plus de lien YouTube ni de Gemini (2.58)
  await p.evaluate(() => courseAddSheet()); await p.waitForTimeout(400);
  const sheet = await p.evaluate(() => document.querySelector('.sheet')?.textContent.replace(/\s+/g, ' ') || '');
  // 2.100 : avec GitHub branché, la vidéo en fichier (Whisper) reste en premier ; le lien YouTube (Gemini) n'est qu'une voie de secours, après
  // 2.101 : avec GitHub branché, le lien YouTube passe aussi par Whisper (le PC de la maison récupère le son) ; Gemini n'est qu'un secours, à la fin
  if (!/^Ajouter un cours\s*Faire les fiches[\s\S]*Whisper écoute tout le cours, puis Claude écrit[\s\S]*Choisir une vidéo/.test(sheet) || !/Le PC est éteint pour longtemps[\s\S]*moins bien que Whisper/.test(sheet)) fail('« Ajouter un cours » : Whisper d\'abord, le lien YouTube en secours : ' + sheet.slice(0, 300));
  await shot({path:OUT + '0-ajouter.png'}); await ov('ajouter');
  await p.locator('input[data-gfile]').setInputFiles(__dirname + '/clip-test.webm');
  await p.waitForFunction(() => gJob()?.up?.done, null, {timeout:60000}).catch(() => fail('envoi de la vidéo pas fini : ' + JSON.stringify(gJob()?.up || null) + ' ' + gState.err));
  await p.waitForTimeout(300);
  const J = await p.evaluate(() => gJob());
  if (!J?.gh) fail('le fichier doit partir sur GitHub (gh)');
  const size = require('fs').statSync(__dirname + '/clip-test.webm').size;
  if (M.blobs.reduce((a, b) => a + b, 0) !== size) fail(`morceaux envoyés ${M.blobs.reduce((a, b) => a + b, 0)} octets, vidéo ${size}`);
  if (!M.tree || M.tree.length !== M.blobs.length || M.tree[0].path !== 'video.000') fail('arbre de la branche envoi : ' + JSON.stringify(M.tree));
  const D = M.demandes[M.jid]?.body;
  if (!D || D.envoi !== 'envoi/' + M.jid || D.lignes || D.v !== 3 || !D.cours || D.morceaux !== M.blobs.length || !M.refs['refs/heads/envoi/' + M.jid]) fail('demande v3 : ' + JSON.stringify(D || null).slice(0, 300));
  await p.waitForTimeout(800);
  const st1 = await p.evaluate(() => document.querySelector('.ga')?.innerText || '');
  if (!/Vidéo envoyée/.test(st1) || !/Whisper écoute/.test(st1) || !/fermer l'app/.test(st1) || /Google/.test(st1)) fail('écran pendant le travail sur GitHub : ' + st1.slice(0, 300));
  await shot({path:OUT + '1-github.png'}); await ov('github');
  // sur GitHub : Whisper a écrit les phrases dans la demande, Claude a fait les fiches
  M.demandes[M.jid].body = {...D, v:3, duree:400, transcription:'whisper', lignes:LIGNES, lexique:[]}; delete M.demandes[M.jid].body.envoi; M.res[M.jid] = RESULT;
  await p.waitForFunction(() => !gJob(), null, {timeout:30000}).catch(() => fail('analyse pas finie : ' + JSON.stringify(gSteps(gJob() || {})) + ' ' + gState.err));
  const C = await p.evaluate(jid => VIDEOS.find(v => v.jid === jid), M.jid);
  if (!C) fail('cours pas publié');
  else { if (C.ch.length !== 3 || C.by !== 'claude' || C.rel?.ecoute !== 'whisper' || C.chk) fail('cours publié : ' + JSON.stringify({n:C.ch.length, by:C.by, rel:C.rel, chk:C.chk}));
    if (!C.ch[1].det.some(d => /Tire sa jambe/.test(d[0])) || C.ch[1].det.some(d => /ne cite rien/.test(d[0]))) fail('lignes sans traduction : celle qui cite une phrase est gardée, l\'autre retirée');
    if (!/écoute Whisper/.test(C.lang)) fail('langue du cours : ' + C.lang); }
  if (M.gem) fail(M.gem + ' appel(s) à Gemini dans le circuit GitHub');
  await p.evaluate(id => go("ecole", "video:" + id), C?.id); await p.waitForTimeout(500);
  await p.evaluate(() => { document.querySelectorAll('.vc-plus, .v-about').forEach(d => d.open = true); }); await p.waitForTimeout(200);
  const vt = await p.evaluate(() => document.querySelector('#view')?.innerText || '');
  if (!/écouté en entier par Whisper/.test(vt)) fail('« À propos de l\'analyse » doit dire Whisper');
  await shot({path:OUT + '2-cours.png'}); await ov('cours');
  // échec sur GitHub : « Redemander à Claude » reprend les phrases déjà écoutées, sans renvoyer la vidéo
  const nb = M.blobs.length;
  await p.evaluate(() => { localStorage.removeItem('kuzushi.gemjob'); }); 
  await p.evaluate(() => courseAddSheet()); await p.waitForTimeout(300);
  await p.locator('input[data-gfile]').setInputFiles(__dirname + '/clip-test.webm');
  await p.waitForFunction(() => gJob()?.req?.cl?.st === 'run', null, {timeout:60000}).catch(() => fail('second envoi'));
  const j2 = M.jid; M.demandes[j2].body = {...M.demandes[j2].body, duree:400, transcription:'whisper', lignes:LIGNES}; M.res[j2] = {erreur:"Claude n a pas produit de fiches."};
  await p.waitForFunction(() => gState.code === 'clfail', null, {timeout:30000}).catch(() => fail('échec de Claude non signalé'));
  await p.waitForTimeout(300);
  const ko = await p.evaluate(() => document.querySelector('.ga')?.innerText || '');
  if (/Gemini/.test(ko) || !/Redemander à Claude/.test(ko) || /Réessayer/.test(ko)) fail('écran d\'échec du circuit GitHub : ' + ko.slice(0, 300));
  await shot({path:OUT + '3-echec.png'});
  const up2 = M.blobs.length;
  await p.click('[data-act="g-clretry"]');
  await p.waitForFunction(j => gJob()?.req?.cl?.st === 'run' && gJob().req.cl.jid !== j, j2, {timeout:20000}).catch(() => fail('nouvelle demande pas déposée'));
  const j3 = M.jid, D3 = M.demandes[j3]?.body;
  if (j3 === j2 || !D3?.lignes?.length || D3.id !== j3 || M.blobs.length !== up2) fail('« Redemander » : phrases reprises, vidéo pas renvoyée : ' + JSON.stringify({j3, n:D3?.lignes?.length, blobs:[up2, M.blobs.length]}));
  M.res[j3] = RESULT;
  await p.waitForFunction(() => !gJob(), null, {timeout:30000}).catch(() => fail('analyse après « Redemander » pas finie'));
  // Profil › Claude pour les fiches : les fiches faites sur GitHub, ajoutées à côté du cours de la même vidéo
  M.demandes['essai-1'] = {message:'demande essai-1 : Art of outside passing (essai)', body:{kuzushi:'demande', v:2, id:'essai-1', titre:'essai', source:'fichier vidéo', duree:C?.dur || 400, transcription:'whisper', lignes:LIGNES}};
  M.res['essai-1'] = RESULT;
  await p.evaluate(() => go("profil", "fiches-claude")); await p.waitForTimeout(300);
  await p.click('[data-act="cl-list"]'); await p.waitForSelector('[data-act="cl-imp"]', {timeout:10000}).catch(() => fail('liste des fiches sur GitHub'));
  await p.waitForFunction(() => !clState.ld, null, {timeout:10000}).catch(() => fail('titres de la liste'));
  const li = await p.evaluate(() => document.querySelector('.cl-gh')?.innerText || '');
  /* 2.119.1 : le titre du cours (lu dans le résultat), jamais le code du travail */
  if (!new RegExp(M.res['essai-1'].n.replace(/[()]/g, '.')).test(li) || /essai-1/.test(li) || (li.match(/déjà dans l'app/g) || []).length !== 2) fail('liste : ' + li);
  await shot({path:OUT + '4-liste.png'}); await ov('liste');
  await p.click('[data-act="cl-imp"][data-v="essai-1"]');
  await p.waitForFunction(() => VIDEOS.some(v => v.jid === 'essai-1'), null, {timeout:10000}).catch(() => fail('fiches pas ajoutées'));
  const E = await p.evaluate(() => { const v = VIDEOS.find(v => v.jid === 'essai-1'); return v && {id:v.id, side:v.side, n:v.n, was:v.was, src:v.src, ch:v.ch.length, nb:VIDEOS.filter(x => x.local).length}; });
  if (!E || E.side || /nouvelle analyse/.test(E.n) || E.ch !== 3 || !E.was?.length || E.nb !== 2) fail('fiches importées à la place du cours de la même vidéo : ' + JSON.stringify(E));
  const li2 = await p.evaluate(() => document.querySelector('.cl-gh')?.innerText || '');
  if ((li2.match(/déjà dans l'app/g) || []).length !== 3) fail('après ajout, marquée « déjà dans l\'app » : ' + li2);
  // 2.119.1 : « Mettre à jour » remplace un cours déjà importé par sa version corrigée (même jid, pas de doublon)
  if (!/Mettre à jour/.test(li2)) fail('bouton « Mettre à jour » : ' + li2);
  M.res['essai-1'] = {...RESULT, n:RESULT.n + ' corrigé'};
  await p.evaluate(() => clImport('essai-1')); await p.waitForTimeout(800);
  const U = await p.evaluate(() => VIDEOS.filter(v => v.jid === 'essai-1').map(v => ({n:v.n, was:v.was})));
  if (U.length !== 1 || !/corrigé/.test(U[0].n) || (U[0].was || []).includes('essai-1')) fail('mise à jour : ' + JSON.stringify(U));
  M.res['essai-1'] = RESULT;
  // un cours plus riche de la même vidéo n'est jamais remplacé : la nouvelle version va à côté, avec sa vidéo
  M.demandes['essai-2'] = {message:'demande essai-2 : petit essai', body:{...M.demandes['essai-1'].body, id:'essai-2'}};
  M.res['essai-2'] = {...RESULT, ch:RESULT.ch.slice(0, 1)};
  await p.click('[data-act="cl-list"]'); await p.waitForSelector('[data-act="cl-imp"][data-v="essai-2"]', {timeout:10000}).catch(() => fail('essai-2 absent de la liste'));
  await p.waitForFunction(() => !clState.ld, null, {timeout:10000}).catch(() => {});
  await p.click('[data-act="cl-imp"][data-v="essai-2"]');
  await p.waitForFunction(() => VIDEOS.some(v => v.jid === 'essai-2'), null, {timeout:10000}).catch(() => fail('essai-2 pas ajouté'));
  const E2 = await p.evaluate(() => { const v = VIDEOS.find(v => v.jid === 'essai-2'); return v && {side:v.side, al:P().valias?.[v.id], n:v.n}; });
  if (!E2?.side || E2.al !== E2.side || !/nouvelle analyse/.test(E2.n)) fail('cours plus riche gardé, nouvelle version à côté : ' + JSON.stringify(E2));
  // 2.132.1 : un cours refait exprès (« refait ») remplace l'ancien même avec moins de fiches ; les notes des fiches réunies suivent toutes
  M.demandes['essai-3'] = {message:'demande essai-3 : refait', body:{...M.demandes['essai-1'].body, id:'essai-3', refait:'essai-1'}};
  M.res['essai-3'] = {...RESULT, ch:RESULT.ch.slice(0, 1).map(f => ({...f, n:'Une seule fiche'}))};
  const E3 = await p.evaluate(async () => { const o = VIDEOS.find(v => v.jid === 'essai-1'), nb = VIDEOS.length; [0, 1].forEach(i => vkSet(fkey(o, i), {note:'note ' + i, ...(i ? {fav:true} : {})}));
    await clImport('essai-3'); const v = VIDEOS.find(v => v.jid === 'essai-3'); return v && {id:v.id === o.id, side:v.side || null, plus:VIDEOS.length - nb, ch:v.ch.length, note:vk(fkey(v, 0)).note, fav:vk(fkey(v, 0)).fav}; });
  if (!E3?.id || E3.side || E3.plus || E3.ch !== 1 || !/note 0/.test(E3.note) || !/note 1/.test(E3.note) || !E3.fav) fail('cours refait : ' + JSON.stringify(E3));
  // 2.133.1 : la liste des fiches GitHub ne propose plus l'ancienne version d'un cours refait
  M.res['essai-3'].refait = 'essai-1'; const E4 = await p.evaluate(async () => { await clList(); return Array.isArray(clState.list) ? clState.list.map(x => x.id) : clState.list; });
  if (!Array.isArray(E4) || !E4.includes('essai-3') || E4.includes('essai-1')) fail('ancienne version encore proposée : ' + JSON.stringify(E4));
  await shot({path:OUT + '5-ajoute.png'});
  console.log(errs.length ? errs.join('\n') : 'github OK');
  process.exitCode = errs.length ? 1 : 0; await b.close();
})();
