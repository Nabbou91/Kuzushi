// 4.12 : son Claude est au bout de son quota de la semaine (28 décembre 2026 : trois analyses arrêtées). L'écoute est faite, il ne manque que les
// fiches : Tako dit quand Claude repart, et propose de finir avec Gemini ou ChatGPT (ia.js). Avec Gemini déjà branché, il prend le relais tout seul.
// Aussi : la lecture des réponses en morceaux (gJsonAll, gMainFuse), et les notes visuelles d'une ligne « vu ».
const { chromium, devices } = require('./pw');
const fs = require('fs'), KIT = __dirname + '/../outils/depot-fiches-claude/', CLE = 'AIza' + 'Sy0-faux_'.repeat(4), RAISON = 'Ton Claude a fini son quota de la semaine, il repart le jeudi 31 décembre à 7 h.';
const CS = process.env.CS || 'light', OUT = __dirname + '/shots/' + CS + '-M/';
const v1 = {v:1, logs:{}, prof:{age:24, height:173, startW:71.4, blockStart:"2026-11-23", weights:{}}, meta:{onboarded:true, hideInstall:true}};
const GH = 'github_pat_' + 'A1b2'.repeat(10), REPO = 'Nabbou91/kuzushi-fiches';
const LIGNES = [[5, "Welcome to the course."], [20, "Grab the pants low, near the ankle."], [130, "Drag the leg across to the left."], [310, "Keep your hips low and your chest heavy."]].map(([s, dit], i) => ({id:'L' + i, s, dit}));
const LEX = [{terme:"leg drag", ecrire:"leg drag", sens:"passage en tirant la jambe", rubrique:"Passages"},
  {terme:"headquarters", ecrire:"headquarters", sens:"position de passage, jambe contrôlée", rubrique:"Positions", aussi:"head quarters, HQ"}];
const REPONSE = {n:"Cours fait sur le téléphone", a:"Coach Test", lang:"anglais", disc:"no-gi", d:"Le leg drag, expliqué pas à pas.", termes:[{terme:"leg drag", fr:"passage en tirant la jambe"}], ch:[
  {t:15, n:"Leg drag par le pantalon", chap:"Départ", l:[{r:"idee", texte:"Tirer sa jambe en travers pour passer sa garde.", ids:"L2", cite:"Drag the leg across"}, {r:"pos", texte:"Garde ouverte adverse", ids:"L1", cite:"Grab the pants low"}, {r:"etape", texte:"Saisis son pantalon en bas, près de la cheville.", ids:"L1", cite:"near the ankle"},
    {r:"etape", texte:"Tire sa jambe en travers, vers la gauche.", ids:"L2", cite:"Drag the leg across to the left"}, {r:"etape", texte:"Garde tes hanches basses et ta poitrine lourde.", ids:"L3", cite:"Keep your hips low"}, {r:"vers", texte:"Leg drag"}]}]};
(async () => {
  const b = await chromium.launch(), errs = [], fail = m => errs.push('FAIL ' + m);
  const ctx = await b.newContext({ ...devices['iPhone 13'], viewport:{width:390,height:844}, deviceScaleFactor:1, colorScheme:CS, serviceWorkers:'block', timezoneId:'Europe/Paris' });
  await ctx.addInitScript(`window.GHPOLL = 300; window.GHPART = 40 * 1024; window.GRETRY = 300; sessionStorage.setItem('kz-intro','1'); if (!sessionStorage.getItem('i')) { sessionStorage.setItem('i','1'); localStorage.setItem('kuzushi.v1', ${JSON.stringify(JSON.stringify(v1))});
    localStorage.setItem('kuzushi.ghclaude', ${JSON.stringify(JSON.stringify({repo:REPO, token:GH}))}); }`);
  const M = {gem:0, demandes:{}};
  const cors = {'Access-Control-Allow-Origin':'*', 'Access-Control-Allow-Headers':'*', 'Access-Control-Allow-Methods':'GET,POST,PUT,DELETE,OPTIONS'};
  await ctx.route('https://generativelanguage.googleapis.com/**', async route => {
    const r = route.request(), j = o => route.fulfill({status:200, headers:{...cors, 'content-type':'application/json'}, body:JSON.stringify(o)}); if (r.method() === 'OPTIONS') return route.fulfill({status:204, headers:cors}); if (r.method() === 'POST') { M.gem++; return j({id:'i' + M.gem, status:'in_progress'}); }
    return j({status:'completed', output_text:JSON.stringify(REPONSE)}); });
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
    if (/^\/contents\/resultats\//.test(path)) return M.panne ? route.fulfill({status:200, headers:{...cors, 'content-type':'application/vnd.github.raw+json'}, body:JSON.stringify({erreur:RAISON})}) : json({message:'Not Found'}, 404);
    m = path.match(/^\/contents\/((?:kit-ami\/)?[\w-]+\.(?:md|js|json))$/); if (m && fs.existsSync(KIT + m[1])) return route.fulfill({status:200, headers:{...cors, 'content-type':'application/vnd.github.raw+json'}, body:fs.readFileSync(KIT + m[1], 'utf8')});
    if (path.startsWith('/actions/runs')) return json({workflow_runs:[{status:'in_progress', conclusion:null, created_at:new Date().toISOString(), updated_at:new Date().toISOString()}]});
    return json({message:'Not Found'}, 404);
  });
  const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error' && !/40\d|Failed to load resource|ERR_FAILED/.test(m.text())) errs.push(m.text()); });
  const ov = async n => { const sw = await p.evaluate(() => document.documentElement.scrollWidth); if (sw > 390) errs.push('OVERFLOW ' + n); };
  const shot = async o => { try { await p.screenshot({...o, timeout:15000}); } catch { console.log('capture ignorée'); } };
  await p.goto((process.env.BASE || 'http://localhost:8791') + '/'); await p.waitForTimeout(600);
  await p.evaluate(() => { if (typeof BGX !== 'undefined') BGX.hold = true; go("ecole", null); }); await p.waitForTimeout(300);
  const envoie = async nom => { await p.evaluate(() => { closeSheet(true); courseAddSheet(); }); await p.waitForTimeout(300); await p.locator('input[data-gfile]').setInputFiles({name:nom, mimeType:'video/mp4', buffer:Buffer.alloc(50000, 7)}); await p.waitForFunction(() => gJob()?.up?.done, null, {timeout:40000}).catch(() => fail('envoi de la vidéo pas fini')); await p.evaluate(() => { closeSheet(true); go("ecole", "analyse"); render(); }); await p.waitForTimeout(300); };
  const txt = () => p.evaluate(() => (document.querySelector('.sheet') || document.querySelector('#view')).innerText.replace(/\s+/g, ' '));
  // 1. Pendant que Claude travaille, l'autre voie est rangée dans « Plus »
  M.panne = false; await envoie('cours-main.mp4'); if (!await p.locator('.ga-plus [data-act="gm-prep"]').count()) fail('« Finir avec Gemini ou ChatGPT » absent');
  // 2. Son quota est fini : la vraie raison, quand il repart, et de quoi finir maintenant
  M.panne = true; await p.waitForFunction(() => gState.err, null, {timeout:15000}).catch(() => fail('panne pas vue')); await p.waitForTimeout(300); if (!/quota de la semaine, il repart le jeudi 31 décembre à 7 h.*Redemander à Claude.*Finir avec Gemini ou ChatGPT/.test(await txt())) fail('la raison : ' + await txt()); await ov('quota'); await shot({path:OUT + '1-quota.png'});
  await p.click('[data-act="gm-prep"]'); await p.waitForSelector('.ia-ch', {timeout:10000}).catch(async () => fail('choisir son IA : ' + await txt())); await p.click('[data-act="ia-gpt"]'); await p.waitForFunction(() => /Message 1 sur 2/.test($('#view').innerText), null, {timeout:10000}).catch(async () => fail('ChatGPT : ' + await txt())); await shot({path:OUT + '2-chatgpt.png'});
  // 3. « Redemander à Claude » reste possible ensuite, sans rester bloqué sur l'autre voie
  // 4. Il branche Gemini : le cours se finit tout seul
  await p.evaluate(k => { localStorage.setItem('kuzushi.ia', JSON.stringify({m:'gemini', k})); gRun(); render(); }, CLE); await p.waitForFunction(() => !gJob(), null, {timeout:20000}).catch(async () => fail('pas publié : ' + await txt()));
  const C = await p.evaluate(() => VIDEOS.filter(v => v.n === "Cours fait sur le téléphone").map(v => ({by:v.by, ia:v.rel?.ia, n:v.ch.length, det:v.ch[0]?.det?.length, chap:v.ch[0]?.chap, src:v.src}))); if (C.length !== 1 || C[0].by !== 'ia' || C[0].ia !== 'Gemini' || C[0].det !== 3 || C[0].chap !== 'Départ' || C[0].src !== 'file') fail('cours : ' + JSON.stringify(C));
  // 5. La fois d'après, Gemini est déjà branché : il prend le relais sans un toucher
  M.gem = 0; await envoie('autre-cours.mp4'); await p.waitForFunction(() => !gJob(), null, {timeout:25000}).catch(async () => fail('relais tout seul : ' + await txt())); if (!M.gem) fail('Gemini n\'a pas pris le relais');
  // 6. Dans le Profil, on le prévoit
  await p.evaluate(() => go('profil', 'fiches-claude')); await p.waitForTimeout(250); if (!/Quand ton Claude est au bout Gemini prend le relais tout seul/.test(await txt())) fail('réglage du relais : ' + (await txt()).slice(0, 600));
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
  console.log(errs.length ? errs.join('\n') : 'fichesmain OK');
  process.exitCode = errs.length ? 1 : 0; await b.close();
})();
