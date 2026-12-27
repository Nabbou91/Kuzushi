// 2.103 : un ami sans abonnement Claude. Son lien d'invitation le marque : ses demandes portent "fiches":"ami" (le workflow Fiches
// les saute), Whisper écoute sur GitHub, puis Tako lui prépare le texte complet pour son IA, avec les fichiers du dépôt (ceux que lit
// le Claude de GitHub), lance le vrai verifie.js sur la réponse, renvoie les problèmes à corriger, et publie.
const { chromium, devices } = require('./pw');
const fs = require('fs');
const CS = process.env.CS || 'light', OUT = __dirname + '/shots/' + CS + '-AMI';
const v1 = {v:1, logs:{}, prof:{age:24, height:173, startW:71.4, blockStart:"2026-11-23", weights:{}}, meta:{onboarded:true, hideInstall:true}};
const GH = 'github_pat_' + 'A1b2'.repeat(10), REPO = 'Nabbou91/kuzushi-fiches';
const LIGNES = [[5, "Welcome to the course."], [20, "Grab the pants low, near the ankle."], [130, "Drag the leg across to the left."], [310, "Hip to hip, chest heavy."]].map(([s, dit], i) => ({id:'L' + i, s, dit}));
const RESULT = {n:"Leg drag", a:"Coach Test", lang:"anglais", d:"Le leg drag.", ch:[
  {t:15, n:"Contrôle du pantalon", l:[{r:"idee", texte:"Tenir le pantalon près de la cheville", ids:"L1"}, {r:"etape", texte:"Saisis le pantalon en bas, près de la cheville", ids:"L1"}]},
  {t:125, n:"Le drag", l:[{r:"etape", texte:"Tire sa jambe en travers, vers la gauche", ids:"L2"}, {r:"etape", texte:"Ligne qui ne cite rien", ids:"L99"}]},
  {t:305, n:"Stabiliser", l:[{r:"etape", texte:"Hanche contre hanche, poitrine lourde", ids:"L3"}]}]};
const GOOD = {n:"Leg drag", a:"Coach Test", lang:"anglais", d:"Le leg drag.", ch:[
  {t:15, n:"Contrôle du pantalon", l:[{r:"pos", texte:"Garde ouverte adverse", ids:"L1", cite:"Grab the pants low"}, {r:"etape", texte:"Grab the pants low, près de la cheville (near the ankle)", ids:"L1", cite:"near the ankle"}, {r:"ctrl", texte:"Une prise basse sur le pantalon (grab the pants low)", ids:"L1", cite:"Grab the pants low"}, {r:"vers", texte:"Leg drag"}]},
  {t:125, n:"Le drag", l:[{r:"pos", texte:"Garde ouverte adverse", ids:"L2", cite:"Drag the leg"}, {r:"etape", texte:"Drag the leg across, vers la gauche (to the left)", ids:"L2", cite:"Drag the leg across to the left"}, {r:"etape", texte:"Hanche contre hanche, poitrine lourde (hip to hip, chest heavy)", ids:"L3", cite:"Hip to hip, chest heavy"}, {r:"vers", texte:"Fin : passage"}]}]};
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
    m = path.match(/^\/contents\/(CLAUDE\.md|comprendre\.md|carte\.md|relecture\.md|verifie\.js)$/);
    if (m) { M.kit = (M.kit || 0) + 1; return route.fulfill({status:200, headers:{...cors, 'content-type':'application/vnd.github.raw+json'}, body:fs.readFileSync(__dirname + '/../outils/depot-fiches-claude/' + m[1], 'utf8')}); }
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
  if (!/Tako a écouté le cours/.test(ST) || !/Ton IA écrit les fiches/.test(ST) || !/À toi : les fiches avec ton IA/.test(ST) || /Claude fait les fiches/.test(ST)) fail('écran après l\'écoute : ' + ST.slice(0, 500));
  await p.screenshot({path:OUT + '1-a-toi.png'}).catch(() => {});
  if (await p.evaluate(() => document.documentElement.scrollWidth) > 390) fail('débordement');
  // 4. Le texte pour l'IA : les fichiers du dépôt, en entier, et la demande
  await p.click('.gm-main [data-act="gm-prep"]');
  await p.waitForFunction(() => ($('#gm-prompt')?.value || '').length > 1000, null, {timeout:15000}).catch(() => fail('texte pour l\'IA pas prêt'));
  const PR = await p.evaluate(() => $('#gm-prompt').value);
  const kit = n => fs.readFileSync(__dirname + '/../outils/depot-fiches-claude/' + n, 'utf8').replace(/\r/g, '').trim();
  for (const f of ['CLAUDE.md', 'comprendre.md', 'carte.md', 'relecture.md', 'verifie.js']) if (!PR.includes('==== ' + f) || !PR.includes(kit(f).slice(-300))) fail('le texte contient ' + f + ' en entier');
  if (!PR.includes('{"id":"L1","s":20,"dit":"Grab the pants low, near the ankle."}') || !PR.includes('"terme":"leg drag"') || !/lignes \(4 phrases\)/.test(PR) || !PR.includes('resultats/' + M.jid + '.json')) fail('la demande dans le texte');
  if (!await p.locator('[data-act="gm-file"]').count()) fail('envoyer en fichier');
  // 5. Une réponse qui ne passe pas verifie.js : la liste des problèmes et le message de correction
  await p.fill('#gm-rep', 'Voici :\n```json\n' + JSON.stringify(RESULT) + '\n```'); await p.click('[data-act="gm-use"]');
  await p.waitForSelector('.gm-pb', {timeout:15000}).catch(() => fail('problèmes de verifie.js pas affichés'));
  const PB = await p.evaluate(() => ({t:document.querySelector('.gm-pb')?.innerText || '', fix:$('#gm-fix')?.value || '', rep:$('#gm-rep').value}));
  if (!/problème/.test(PB.t) || !/aucune ligne "pos"/.test(PB.t + PB.fix) || !/^Tako a lancé verifie\.js/.test(PB.fix) || PB.rep) fail('correction : ' + JSON.stringify(PB).slice(0, 500));
  await p.screenshot({path:OUT + '2-correction.png'}).catch(() => {});
  // 6. La réponse corrigée passe : publiée comme fiches faites sur le téléphone, avec l'écoute Whisper
  await p.fill('#gm-rep', JSON.stringify(GOOD)); await p.click('[data-act="gm-use"]');
  await p.waitForSelector('[data-act="gm-pub"]', {timeout:15000}).catch(async () => fail('réponse juste refusée : ' + await p.evaluate(() => (document.querySelector('.sheet')?.innerText || '').slice(0, 400))));
  await p.click('[data-act="gm-pub"]');
  await p.waitForFunction(() => !gJob(), null, {timeout:20000}).catch(() => fail('publication : ' + gState.err));
  const C = await p.evaluate(() => VIDEOS.filter(v => v.yt === 'AbCdEfGhIjK').map(v => ({by:v.by, n:v.ch.length, ecoute:v.rel?.ecoute, src:v.src})));
  if (C.length !== 1 || C[0].by !== 'main' || C[0].n !== 2 || C[0].ecoute !== 'whisper' || C[0].src !== 'youtube') fail('cours publié : ' + JSON.stringify(C));
  if (M.res[M.jid]) fail('aucun résultat de Claude attendu');
  console.log(errs.length ? errs.join('\n') : 'ami OK');
  process.exitCode = errs.length ? 1 : 0; await b.close();
})();
