// 2.79 : les fiches faites sur le téléphone, sans quota Claude (GitHub simulé, aucune IA appelée) :
// « Préparer le texte pour l'IA » donne les règles, le vocabulaire gi/no-gi et les phrases de Whisper ;
// la réponse collée (avec ses « cite ») est recontrôlée par l'app, les « ids » manquants sont retrouvés,
// les lignes qui n'ont rien à voir avec le cours sont retirées, puis le cours est publié.
const { chromium, devices } = require('./pw');
const CS = process.env.CS || 'light', OUT = __dirname + '/shots/' + CS + '-M/';
const v1 = {v:1, logs:{}, prof:{age:24, height:173, startW:71.4, blockStart:"2026-11-23", weights:{}}, meta:{onboarded:true, hideInstall:true}};
const GH = 'github_pat_' + 'A1b2'.repeat(10), REPO = 'Nabbou91/kuzushi-fiches';
const LIGNES = [[5, "Welcome to the course."], [20, "Grab the pants low, near the ankle."], [130, "Drag the leg across to the left."], [310, "Keep your hips low and your chest heavy."]].map(([s, dit], i) => ({id:'L' + i, s, dit}));
const LEX = [{terme:"leg drag", ecrire:"leg drag", sens:"passage en tirant la jambe", rubrique:"Passages"},
  {terme:"headquarters", ecrire:"headquarters", sens:"position de passage, jambe contrôlée", rubrique:"Positions", aussi:"head quarters, HQ"}];
const REPONSE = {n:"Cours fait sur le téléphone", a:"Coach Test", lang:"anglais", disc:"no-gi", d:"Le leg drag, expliqué pas à pas.",
  termes:[{terme:"leg drag", fr:"passage en tirant la jambe"}],
  ch:[
    {t:4, n:"Le pantalon", chap:"Départ", l:[
      {r:"idee", texte:"Tenir le pantalon bas, près de la cheville", ids:"L1", cite:"Grab the pants low"},
      {r:"etape", texte:"Saisis le pantalon en bas", ids:"L1", cite:"near the ankle"}]},
    {t:125, n:"Le drag", l:[
      /* pas de "ids" : l'app doit retrouver la phrase grâce à "cite" */
      {r:"etape", texte:"Tire sa jambe en travers, vers la gauche", cite:"Drag the leg across"},
      /* "cite" absent du cours : cette ligne doit être retirée */
      {r:"err", texte:"Ligne inventée, jamais dite", ids:"L3", cite:"something the coach never said"},
      /* note visuelle : acceptée car une note existe à 132 s */
      {r:"vu", texte:"Le genou est posé sur la hanche", ids:"", s:132}]}]};
(async () => {
  const b = await chromium.launch(), errs = [], fail = m => errs.push('FAIL ' + m);
  const ctx = await b.newContext({ ...devices['iPhone 13'], viewport:{width:390,height:844}, deviceScaleFactor:1, colorScheme:CS, serviceWorkers:'block', timezoneId:'Europe/Paris' });
  await ctx.addInitScript(`window.GHPOLL = 300; window.GHPART = 40 * 1024; window.GRETRY = 300; sessionStorage.setItem('kz-intro','1'); if (!sessionStorage.getItem('i')) { sessionStorage.setItem('i','1'); localStorage.setItem('kuzushi.v1', ${JSON.stringify(JSON.stringify(v1))});
    localStorage.setItem('kuzushi.ghclaude', ${JSON.stringify(JSON.stringify({repo:REPO, token:GH}))}); }`);
  const M = {gem:0, demandes:{}};
  const cors = {'Access-Control-Allow-Origin':'*', 'Access-Control-Allow-Headers':'*', 'Access-Control-Allow-Methods':'GET,POST,PUT,OPTIONS'};
  await ctx.route('https://generativelanguage.googleapis.com/**', route => { M.gem++; return route.abort(); });
  await ctx.route('https://api.github.com/**', async route => {
    const r = route.request(), u = new URL(r.url()), path = u.pathname.replace('/repos/' + REPO, ''), json = (o, st = 200) => route.fulfill({status:st, headers:{...cors, 'content-type':'application/json'}, body:JSON.stringify(o)});
    if (r.method() === 'OPTIONS') return route.fulfill({status:204, headers:cors});
    if (r.headers()['authorization'] !== 'Bearer ' + GH) return json({message:'Bad credentials'}, 401);
    if (path === '/git/blobs' || path === '/git/trees' || path === '/git/commits' || path === '/git/refs') return json({sha:'s1'}, 201);
    if (/^\/git\/ref\/heads\//.test(path)) return json({message:'Not Found'}, 404);
    let m = path.match(/^\/contents\/demandes\/([\w-]+)\.json$/);
    if (m && r.method() === 'PUT') { const o = JSON.parse(Buffer.from(JSON.parse(r.postData()).content, 'base64').toString('utf8')); M.demandes[m[1]] = o; return json({}, 201); }
    if (m) { const d = M.demandes[m[1]]; if (!d) return json({message:'Not Found'}, 404);
      /* Whisper a écrit les phrases et le lexique ; Claude n'a rien déposé (quota) */
      return route.fulfill({status:200, headers:{...cors, 'content-type':'application/vnd.github.raw+json'}, body:JSON.stringify({...d, duree:600, transcription:'whisper', langue:'en-US', source:'https://www.youtube.com/watch?v=abc12345678', lignes:LIGNES, lexique:LEX, vu:[{s:132, texte:'Knee on hip'}], carnet:["« cadre » au lieu de frame"]})}); }
    if (/^\/contents\/resultats\//.test(path)) return json({message:'Not Found'}, 404);
    if (path.startsWith('/actions/runs')) return json({workflow_runs:[{status:'in_progress', conclusion:null, created_at:new Date().toISOString(), updated_at:new Date().toISOString()}]});
    return json({message:'Not Found'}, 404);
  });
  const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error' && !/40\d|Failed to load resource|ERR_FAILED/.test(m.text())) errs.push(m.text()); });
  const ov = async n => { const sw = await p.evaluate(() => document.documentElement.scrollWidth); if (sw > 390) errs.push('OVERFLOW ' + n); };
  const shot = async o => { try { await p.screenshot({...o, timeout:15000}); } catch { console.log('capture ignorée'); } };
  await p.goto((process.env.BASE || 'http://localhost:8791') + '/'); await p.waitForTimeout(600);
  await p.evaluate(() => { if (typeof BGX !== 'undefined') BGX.hold = true; go("ecole", null); }); await p.waitForTimeout(300);
  await p.evaluate(() => { closeSheet(); courseAddSheet(); }); await p.waitForTimeout(300);
  await p.locator('input[data-gfile]').setInputFiles({name:'cours-main.mp4', mimeType:'video/mp4', buffer:Buffer.alloc(50000, 7)});
  await p.waitForFunction(() => gJob()?.up?.done, null, {timeout:60000}).catch(() => fail('envoi de la vidéo pas fini : ' + JSON.stringify(gJob()?.up || null)));
  await p.evaluate(() => { closeSheet(); go("ecole", "analyse"); render(); }); await p.waitForTimeout(300);
  const btn = await p.locator('[data-act="gm-prep"]').count(); if (!btn) fail('bouton « Préparer le texte pour l\'IA » absent');
  /* 2.144 : la voie du téléphone est rangée dans « Plus » */
  await p.click('.ga-plus > summary'); await p.click('[data-act="gm-prep"]'); await p.waitForSelector('#gm-prompt', {timeout:15000}).catch(() => fail('feuille du texte pour l\'IA absente'));
  const fzs = await p.evaluate(() => ['gm-prompt', 'gm-rep'].map(id => { const e = document.getElementById(id); return e ? parseFloat(getComputedStyle(e).fontSize) : 0; }));
  if (fzs.some(x => !(x >= 16))) fail('champs IA trop petits pour iOS : ' + JSON.stringify(fzs));
  const pr = await p.inputValue('#gm-prompt');
  console.log('prompt', pr.length, 'caractères');
  if (!/LA PAROLE FAIT FOI/.test(pr)) fail('règles absentes du texte');
  if (!/LE VOCABULAIRE DE CE COURS[\s\S]*gi et no-gi/.test(pr) || !/leg drag/.test(pr) || !/passage en tirant la jambe/.test(pr)) fail('vocabulaire gi/no-gi absent');
  if (!/L1 \[0:20\] Grab the pants low, near the ankle\./.test(pr)) fail('phrases de Whisper absentes');
  if (!/"cite"/.test(pr) || !/"ids"/.test(pr)) fail('format ids/cite absent');
  if (!/frame/.test(pr)) fail('carnet d\'erreurs absent');
  if (/Gemini/.test(pr)) fail('le texte parle de Gemini');
  if (!/Tu écris toutes les fiches en français/.test(pr)) fail('consigne de français absente');
  if (!/INFORMATIONS SUR LE COURS[\s\S]*Source : https:\/\/www\.youtube\.com\/watch\?v=abc12345678/.test(pr)) fail('source du cours absente');
  if (!/Langue parlée : anglais \(en-US\)/.test(pr) || !/Durée de la vidéo : 10:00 \(600 s\)/.test(pr)) fail('langue ou durée du cours absente');
  if (!/Instructeur non nommé/.test(pr)) fail('consigne sur l\'instructeur absente');
  if (!/EXEMPLE DE FORME[\s\S]*"cite":"Grab the pants low"/.test(pr)) fail('exemple concret absent');
  if (!/SI LE COURS EST LONG[\s\S]*"partie":1,"total":N/.test(pr)) fail('consigne des morceaux absente');
  if (!/NOTES VISUELLES[\s\S]*Knee on hip/.test(pr)) fail('notes visuelles absentes');
  const U = await p.evaluate(() => {
    const tr = [{id:"L0", s:5, dit:"Welcome to the course.", fr:"", ens:true, st:"ok"}];
    const a = gAssemble({tr, dur:600, vu:[{s:132,texte:"Knee on hip"}], fa:{0:gFrom3({ch:[{t:125,n:"Le drag",l:[
      {r:"vu",texte:"Le genou sur la hanche",ids:"",s:132},
      {r:"vu",texte:"Détail inventé",ids:"",s:500},
      {r:"etape",texte:"Garde le pantalon bas",ids:"L0",cite:"Welcome to the course"}]}]})}});
    const f = gMainFuse([{partie:1,total:2,n:"Cours",termes:[{terme:"leg drag",fr:"x"}],ch:[{t:1,n:"A",l:[]}]},{partie:2,total:2,termes:[{terme:"leg drag",fr:"x"}],ch:[{t:2,n:"B",l:[]}]}]);
    return {j1:gJsonAll('```json\n{"ch":[{"n":"A"}]}\n```').length,
      j2:gJsonAll('texte {"partie":1,"total":2,"ch":[{"n":"A"}]} puis {"partie":2,"total":2,"ch":[{"n":"B"}]}').map(x => x.partie || 0),
      cut:gJsonAll('{"ch":[{"n":"A"').length,
      fuse:[f.n, f.ch.length, f.termes.length],
      vu:a.err ? a.err : a.course.ch[0].det.map(d => [d[1], d[2]]),
      ret:a.err ? [] : (a.course.ch[0].retire || []).map(r => r[2])};
  });
  if (U.j1 !== 1 || U.j2.join() !== "1,2" || !U.cut) fail('lecture des morceaux JSON : ' + JSON.stringify([U.j1, U.j2, U.cut]));
  if (U.fuse.join() !== "Cours,2,1") fail('fusion des morceaux : ' + JSON.stringify(U.fuse));
  if (JSON.stringify(U.vu) !== '[[132,"vu"],[5,null]]' || !U.ret.some(r => /note visuelle/.test(r))) fail('contrôle des notes visuelles : ' + JSON.stringify([U.vu, U.ret]));
  await ov('texte IA'); await shot({path:OUT + '1-texte.png'});
  const P1 = {...REPONSE, partie:1, total:2, ch:[REPONSE.ch[0]]}, P2 = {partie:2, total:2, ch:[REPONSE.ch[1]]};
  await p.fill('#gm-rep', '```json\n' + JSON.stringify(P1) + '\n```');
  await p.click('[data-act="gm-use"]'); await p.waitForTimeout(250);
  const m1 = await p.textContent('#gm-msg').catch(() => '');
  if (!/Morceau 1 reçu sur 2/.test(m1)) fail('message du premier morceau : ' + m1);
  if (await p.locator('[data-act="gm-pub"]').count()) fail('publication proposée avant la fin des morceaux');
  await p.fill('#gm-rep', JSON.stringify(P2)); await p.click('[data-act="gm-use"]');
  let pubOk = true; await p.waitForSelector('[data-act="gm-pub"]', {timeout:15000}).catch(() => { pubOk = false; });
  if (!pubOk) { const sh = await p.evaluate(() => document.querySelector('.sheet')?.innerText || ''); fail('feuille de publication absente : ' + sh.slice(0, 300)); }
  const conf = await p.evaluate(() => document.querySelector('.sheet')?.innerText || '');
  console.log('confirmation', JSON.stringify(conf));
  if (!/2 fiches/.test(conf) || !/1 ligne retirée/.test(conf)) fail('compte des fiches ou des lignes retirées : ' + conf.slice(0, 200));
  await shot({path:OUT + '2-publier.png'});
  await p.click('[data-act="gm-pub"]');
  await p.waitForFunction(() => !gJob(), null, {timeout:30000}).catch(() => fail('le cours n\'a pas été publié'));
  const C = await p.evaluate(() => { const v = VIDEOS.find(v => v.n === "Cours fait sur le téléphone"); return v && {by:v.by, rel:v.rel, ch:v.ch.map(f => ({n:f.n, chap:f.chap, idee:f.idee, det:f.det, err:f.err, retire:f.retire}))}; });
  console.log('cours', JSON.stringify(C).slice(0, 500));
  if (!C || C.by !== 'main' || C.rel?.by !== 'main' || C.ch.length !== 2) fail('cours publié : ' + JSON.stringify(C).slice(0, 300));
  if (C && C.ch[0].chap !== 'Départ') fail('chapitre gardé');
  if (C && !/pantalon bas/.test(C.ch[0].idee || '')) fail('objectif de la fiche perdu');
  if (C && C.ch[1].err) fail('ligne inventée gardée : ' + JSON.stringify(C.ch[1].err));
  if (C && !C.ch[1].det?.length) fail('la ligne sans "ids" n\'a pas été rattachée par son "cite"');
  if (C && !C.ch[1].det.some(d => d[2] === 'vu' && /hanche/.test(d[0]))) fail('note visuelle absente de la fiche : ' + JSON.stringify(C.ch[1].det));
  if (C && C.rel?.ret !== 1) fail('ligne retirée non comptée : ' + JSON.stringify(C.rel));
  const RV = await p.evaluate(async () => { const v = VIDEOS.find(v => v.n === "Cours fait sur le téléphone"), r = await VDB.get(v.id, "raw"); return r?.rap?.vu; });
  if (!Array.isArray(RV) || !RV.some(x => /Knee on hip/.test(x.texte || ''))) fail('notes visuelles non gardées dans la source : ' + JSON.stringify(RV));
  if (M.gem) fail(M.gem + ' appel(s) à Gemini');
  console.log(errs.length ? errs.join('\n') : 'fichesmain OK');
  process.exitCode = errs.length ? 1 : 0; await b.close();
})();
