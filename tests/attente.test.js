// 2.144 : pendant une analyse. L'app lit chez GitHub l'étape qui tourne vraiment et en tire une heure d'arrivée ; « Me prévenir » abonne
// l'appareil aux notifications (dépôt privé, appareils/<id>.json) ; la notification touchée ouvre le bon écran ; le service worker affiche
// le message ; la sauvegarde de chaque jour est éteinte au départ, silencieuse, et garde trois mois de copies.
const { chromium, devices } = require('./pw');
const fs = require('fs'), vm = require('vm');
const CS = process.env.CS || 'light', BASE = process.env.BASE || 'http://localhost:8791';
const REPO = 'moi/fiches', TOKEN = 'github_pat_' + 'x'.repeat(30), OUT = __dirname + `/shots/att_${CS}_`;
const M = {files:{}, puts:[], dels:[], runs:[], jobs:{}, n:0, ko:0}; fs.mkdirSync(__dirname + '/shots', {recursive:true});
const put = (path, o, message = '') => { M.files[path] = {sha:'s' + (++M.n), txt:typeof o === 'string' ? o : JSON.stringify(o), message}; };
const LIGNES = Array.from({length:12}, (_, i) => ({id:'L' + (i + 1), s:10 + i * 20, dit:`Grab the pants low near the ankle number ${i + 1}`}));
const RESULT = {n:'Leg drag', a:'Coach', lang:'anglais', ch:[{t:10, n:'Leg drag en tirant le pantalon', l:LIGNES.slice(0, 5).map((x, i) => ({r:'etape', texte:`Attrape le pantalon bas, à la cheville, numéro ${i + 1}`, ids:x.id, cite:'Grab the pants low'}))}]};
const seed = {v:1, logs:{}, prof:{age:24, height:173, startW:71.4, blockStart:'2026-11-23', weights:{}}, meta:{onboarded:true, hideInstall:true}};
const min = n => new Date(Date.parse('2026-12-23T17:00:00+01:00') - n * 60000).toISOString();

async function fauxGh(ctx){
  await ctx.route(/raw\.githubusercontent|ytimg|youtube/, r => r.abort());
  await ctx.route('https://api.github.com/**', async r => {
    const q = r.request(), u = new URL(q.url()), path = decodeURIComponent(u.pathname.replace('/repos/' + REPO, '')).replace(/^\//, ''), cors = {'access-control-allow-origin':'*', 'access-control-allow-headers':'*', 'access-control-allow-methods':'*'}, json = (o, st = 200) => r.fulfill({status:st, headers:{...cors, 'content-type':'application/json'}, body:JSON.stringify(o)});
    if (q.method() === 'OPTIONS') return r.fulfill({status:204, headers:cors});
    if (!u.pathname.startsWith('/repos/' + REPO)) return json({message:'Not Found'}, 404);
    if (M.ko) return json({message:'panne'}, 500);
    let m = /^actions\/runs\/(\d+)\/jobs$/.exec(path); if (m) return json({jobs:M.jobs[m[1]] || []});
    if (path === 'actions/runs') return json({workflow_runs:M.runs});
    m = /^contents\/(.+)$/.exec(path); if (!m) return json({message:'Not Found'}, 404); const f = m[1];
    if (q.method() === 'PUT') { const o = JSON.parse(q.postData()); if (M.files[f] && M.files[f].sha !== o.sha) return json({message:'sha'}, 422); const b = Buffer.from(o.content, 'base64'); put(f, b[0] === 0x1f ? 'gz' + b.length : b.toString('utf8'), o.message); M.puts.push([f, o.message]); return json({}, 201); }
    if (q.method() === 'DELETE') { if (M.files[f]?.sha !== JSON.parse(q.postData()).sha) return json({}, 409); delete M.files[f]; M.dels.push(f); return json({}); }
    if (f === 'sauvegardes' || f === 'resultats') return json(Object.keys(M.files).filter(k => k.startsWith(f + '/')).map(k => ({name:k.slice(f.length + 1), sha:M.files[k].sha, size:24000, type:'file'})));
    const x = M.files[f]; if (!x) return json({message:'Not Found'}, 404);
    return /raw/.test(q.headers()['accept'] || '') ? r.fulfill({status:200, headers:cors, body:x.txt}) : json({sha:x.sha});
  });
}
/* Un faux service de notification, dans la page : l'accord, l'abonnement, son adresse qui peut changer */
const FAUX = `(() => { const W = window.__av = {perm:'default', rep:'granted', sub:null, n:0, off:0, asked:0};
  Object.defineProperty(Notification, 'permission', {configurable:true, get:() => W.perm}); Notification.requestPermission = async () => { W.asked++; W.perm = W.rep; return W.rep; };
  window.PushManager ||= function(){};
  const pm = {getSubscription:async () => W.sub, subscribe:async o => { W.opt = {v:o.userVisibleOnly, k:o.applicationServerKey.length}; const ep = 'https://web.push.apple.com/faux' + (++W.n); return W.sub = {endpoint:ep, toJSON:() => ({endpoint:ep, keys:{p256dh:'B' + 'A'.repeat(86), auth:'C'.repeat(22)}}), unsubscribe:async () => { W.off++; W.sub = null; return true; }}; }};
  Object.defineProperty(navigator.serviceWorker, 'ready', {configurable:true, get:() => Promise.resolve({pushManager:pm})}); })();`;

(async () => {
  const b = await chromium.launch(), errs = [], fail = m => errs.push('FAIL ' + m);
  const ouvre = async (ls = {}, hash = '', prof = {}) => {
    const ctx = await b.newContext({...devices['iPhone 13'], viewport:{width:390, height:844}, deviceScaleFactor:1, colorScheme:CS, serviceWorkers:'block', timezoneId:'Europe/Paris'});
    await ctx.clock.setSystemTime(new Date('2026-12-23T17:00:00+01:00')); await fauxGh(ctx);
    const L = {'kuzushi.v1':JSON.stringify({...seed, prof:{...seed.prof, ...prof}}), 'kuzushi.ghclaude':JSON.stringify({repo:REPO, token:TOKEN}), ...Object.fromEntries(Object.entries(ls).map(([k, v]) => [k, JSON.stringify(v)]))};
    await ctx.addInitScript(`Object.defineProperty(navigator, 'standalone', {get:() => true}); sessionStorage.setItem('kz-intro', '1'); window.GHPOLL = 200; window.GRETRY = 300; window.BKAMS = 150; ${FAUX} if (!sessionStorage.getItem('i')) { sessionStorage.setItem('i', '1'); for (const [k, v] of Object.entries(${JSON.stringify(L)})) localStorage.setItem(k, v); }`);
    const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error' && !/Failed to load resource|ERR_FAILED/.test(m.text())) errs.push(m.text()); });
    await p.goto(BASE + '/' + hash); await p.waitForTimeout(600); await p.evaluate(() => { if (typeof BGX !== 'undefined') BGX.hold = true; }); return p; };
  const ga = p => p.evaluate(() => (document.querySelector('#view')?.innerText || '').replace(/\u00a0/g, ' '));

  // 1. L'étape en cours, lue dans les travaux des actions
  const job = (name, status, at, more = {}) => ({name, status, started_at:min(at), completed_at:status === 'completed' ? min(at - 1) : null, ...more});
  let p = await ouvre();
  const lis = J => p.evaluate(J => gVifLis(J), J);
  let V = await lis([job('attente', 'completed', 30, {wf:'Lien YouTube'}), job('son', 'queued', 29, {wf:'Lien YouTube'})]); if (V.k !== 'pc' || !V.file) fail('lien en attente du PC : ' + JSON.stringify(V));
  V = await lis([job('son', 'in_progress', 2, {wf:'Lien YouTube'})]); if (V.k !== 'pc' || V.file) fail('le PC récupère la vidéo : ' + JSON.stringify(V));
  V = await lis([job('son', 'in_progress', 1, {wf:'Écoute'})]); if (V.k !== 'son') fail('le son se prépare : ' + JSON.stringify(V));
  V = await lis([job('son', 'completed', 9, {wf:'Écoute'}), job('morceau (0)', 'completed', 8), job('morceau (1)', 'in_progress', 8), job('morceau (2)', 'in_progress', 8), job('images', 'in_progress', 8)]);
  if (V.k !== 'ecoute' || V.n !== 3 || V.ok !== 1 || Math.abs(V.at - Date.parse(min(8))) > 1000) fail('Whisper écoute, un morceau sur trois : ' + JSON.stringify(V));
  const etapes = (en, conc) => [['Set up job', 'completed'], ['Claude fait les fiches', en === 0 ? 'in_progress' : 'completed'], ['Contrôle', en < 1 ? 'pending' : 'completed'], ['Claude corrige', en < 1 ? 'pending' : 'completed', 'skipped'], ['Claude relit les fiches', en === 1 ? 'in_progress' : en > 1 ? 'completed' : 'pending'], ["Claude regarde ce qui est montré sans être dit", en === 2 ? 'in_progress' : 'pending']].map(([name, status, conclusion]) => ({name, status, conclusion:status === 'completed' ? conclusion || 'success' : null, started_at:min(3 - en)}));
  for (const [i, k] of ['ecrit', 'relit', 'images'].entries()) { V = await lis([job('morceau (0)', 'completed', 12), job('fiches / fiches', 'in_progress', 4, {steps:etapes(i)})]); if (V.k !== k) fail(`Claude, étape ${k} : ` + JSON.stringify(V)); }
  V = await lis([job('fiches', 'in_progress', 4, {wf:'Fiches', steps:[]})]); if (V.k && V.k !== 'ecrit') fail('« Redemander » : Claude tout de suite : ' + JSON.stringify(V));

  // 2. La page : les vraies étapes, une heure d'arrivée, un seul grand bouton ; la suite et les explications dans « Plus »
  const job0 = (vif, more = {}) => ({name:'Leg drag complet', fid:'f1', gh:1, req:{cl:{st:'run', at:Date.parse(min(9)), jid:'kaaa', run:'in_progress', vif}}, up:{gh:1, size:4e8, off:4e8, done:true}, ...more});
  const pose = (J, f = '') => p.evaluate(([J, f]) => { gState.busy = true; gState.err = gState.wait = gState.code = null; gSave(J); if (f) eval(f); go('ecole', 'analyse'); render(); }, [J, f]);
  await pose(job0({k:'ecoute', at:Date.parse(min(4)), n:3, ok:1})); await p.waitForTimeout(250);
  let t = await ga(p);
  if (!/Leg drag complet/.test(t) || !/Prêt vers 17 h (05|10|15)/.test(t) || !/1 morceau sur 3/.test(t) || !/Claude se relit/.test(t) || !/Claude regarde les images/.test(t)) fail('page d\'analyse : ' + t.slice(0, 400));
  if (await p.locator('#view .btn.cta').count() !== 1 || !/Me prévenir quand c'est prêt/.test(await p.textContent('#view .btn.cta'))) fail('un seul grand bouton : Me prévenir');
  if (await p.locator('.ga-plus[open]').count()) fail('« Plus » est replié');
  if (await p.evaluate(() => document.documentElement.scrollWidth) > 390) fail('débordement');
  const pc1 = await p.evaluate(() => gPct(gJob())); await pose(job0({k:'relit', at:Date.parse(min(1)), n:3, ok:3})); const pc2 = await p.evaluate(() => gPct(gJob()));
  if (!(pc1 > .15 && pc1 < pc2 && pc2 < 1)) fail(`la barre avance : ${pc1} puis ${pc2}`);
  await pose(job0({k:'ecoute', at:Date.parse(min(90)), n:3, ok:2})); if (/Prêt vers/.test(await ga(p)) || !/Analyse en cours/.test(await ga(p))) fail('plus d\'heure annoncée quand ça dure bien plus que d\'habitude');
  await pose(job0({k:'ecoute', at:Date.parse(min(1)), n:3, ok:0})); await p.evaluate(() => { P().vue = false; render(); }); if (/regarde les images/.test(await ga(p))) fail('étape des images seulement si elle est allumée'); await p.evaluate(() => { P().vue = undefined; });
  // l'écran suit tout seul : une étape change, il se redessine ; « Plus » reste ouvert
  await p.click('.ga-plus > summary'); await p.waitForTimeout(100);
  await p.evaluate(at => { const J = gJob(); J.req.cl.vif = {k:'ecrit', at, n:3, ok:3}; gSave(J); }, Date.parse(min(0))); await p.waitForFunction(() => /Claude écrit/.test(document.querySelector('.ga-steps .run')?.innerText || ''), null, {timeout:5000}).catch(() => fail('l\'étape change toute seule'));
  if (!await p.locator('.ga-plus[open]').count()) fail('« Plus » se referme au redessin'); await p.evaluate(() => { state.gaPlus = false; });
  // un échec : dit une seule fois, et l'étape qui a raté est la dernière
  await pose(job0({k:'ecrit', at:Date.parse(min(2)), n:3, ok:3}, {clStop:1, clErr:'son quota est peut-être épuisé'}), `gState.err = 'Claude n\\'a pas pu faire les fiches (son quota est peut-être épuisé).'; gState.code = 'clfail'`); t = await ga(p);
  if ((t.match(/quota est peut-être épuisé/g) || []).length !== 1 || /Claude se relit/.test(t) || !/Redemander à Claude/.test(t) || !/L'analyse s'est arrêtée/.test(t) || await p.locator('.ga-spin').count()) fail('échec : ' + t.slice(0, 300));
  await p.screenshot({path:OUT + '1-echec.png'}).catch(() => {});
  // l'accueil du Dojo : le nom, l'étape, l'heure, la barre
  await pose(job0({k:'ecrit', at:Date.parse(min(1)), n:3, ok:3})); await p.evaluate(() => { gQSet([{name:'Autre', fid:'z'}]); go('ecole', null); }); t = await p.textContent('.ga-mini');
  if (!/Leg drag complet/.test(t) || !/Claude écrit les fiches, (presque prêt|prêt vers 17 h)/.test(t) || !/1 en attente/.test(t)) fail('ligne du Dojo : ' + t); await p.evaluate(() => gQSet([]));

  // 3. « Me prévenir » : l'accord, l'abonnement, le fichier de l'appareil ; la demande suivante porte son numéro
  await p.evaluate(() => { go('ecole', 'analyse'); }); await p.click('[data-act="av-on"]');
  await p.waitForFunction(() => avEtat() === 'on' && !AV.busy, null, {timeout:8000}).catch(() => fail('abonnement'));
  const A = await p.evaluate(() => avGet()), F = M.files[`appareils/${A?.id}.json`], D = F && JSON.parse(F.txt);
  if (!D || !/^[a-z0-9]{12}$/.test(A.id) || D.v !== 1 || D.ep !== A.ep || D.pub?.length !== 87 || D.prv?.length !== 43 || D.p256dh?.length !== 87 || D.auth?.length !== 22 || D.app !== BASE.replace(/\/$/, '') + '/' || JSON.stringify(D.pour) !== '["kaaa"]' || F.message !== 'appareil iPhone : essai') fail('fichier de l\'appareil : ' + JSON.stringify([F?.message, D]).slice(0, 400));
  const O = await p.evaluate(() => __av.opt); if (!O.v || O.k !== 65) fail('abonnement visible, avec une clé P-256 : ' + JSON.stringify(O));
  if (!/Une notification te préviendra/.test(await ga(p)) || await p.locator('[data-act="av-on"]').count()) fail('la page dit que c\'est branché');
  if (process.env.APPAREIL) fs.writeFileSync(process.env.APPAREIL, F.txt); /* pour l'essayer avec previens.js du dépôt des fiches */
  await p.evaluate(async () => { await gGhDemande({name:'Suivant', fid:'f2', lang:'en-US'}, 'kbbb', {envoi:'envoi/kbbb'}); });
  if (JSON.parse(M.files['demandes/kbbb.json'].txt).avis !== A.id) fail('la demande dit quel appareil prévenir');
  // l'iPhone change l'adresse de l'abonnement : l'app le refait sans bruit
  M.puts.length = 0; await p.evaluate(() => { __av.sub = null; return avVerifie(); });
  if (M.puts.length !== 1 || /essai/.test(M.puts[0][1]) || !M.puts[0][0].includes(A.id) || await p.evaluate(() => avGet().ep) === A.ep) fail('abonnement refait en silence : ' + JSON.stringify(M.puts));
  M.puts.length = 0; await p.evaluate(() => avVerifie()); if (M.puts.length) fail('rien à refaire quand rien n\'a changé');
  // Profil › Rappels : l'interrupteur coupe tout
  await p.evaluate(() => go('profil', 'rappels')); await p.waitForTimeout(200);
  if (await p.getAttribute('[data-act="av-off"]', 'aria-pressed') !== 'true') fail('interrupteur allumé'); await p.screenshot({path:OUT + '2-rappels.png'}).catch(() => {});
  await p.click('[data-act="av-off"]'); await p.waitForFunction(() => !__av.sub, null, {timeout:5000}).catch(() => fail('désabonnement')); await p.waitForTimeout(400);
  if (M.files[`appareils/${A.id}.json`] || await p.evaluate(() => avGet()) || await p.getAttribute('[data-act="av-on"]', 'aria-pressed') !== 'false') fail('couper retire l\'abonnement et le fichier');
  // refusé : on ne redemande pas, on dit où le régler ; sans clé GitHub, rien n'est proposé ; dans Safari, il faut l'app de l'écran d'accueil
  await p.evaluate(() => { __av.perm = 'default'; __av.rep = 'denied'; return avOn(); }); await p.waitForTimeout(150);
  if (!/coupées sur ce téléphone/.test(await ga(p)) || !await p.locator('[data-act="av-on"]:disabled').count()) fail('refus : ' + (await ga(p)).slice(0, 200));
  await p.evaluate(() => { window.__c = clCfg(); clSet(null); render(); }); if (/Un cours est prêt/.test(await ga(p))) fail('sans clé GitHub, pas de notification proposée');
  await p.evaluate(() => { clSet(__c); __av.perm = 'default'; }); await p.context().close();

  // 4. La notification touchée ouvre le bon écran
  p = await ouvre({'kuzushi.gemjob':job0({k:'images', at:Date.parse(min(1)), n:3, ok:3})}); await p.evaluate(() => go('jour'));
  put('demandes/kaaa.json', {id:'kaaa', cours:'f1', duree:300, transcription:'whisper', lignes:LIGNES}); put('resultats/kaaa.json', RESULT);
  await p.evaluate(() => { location.hash = '#pret=kaaa'; });
  await p.waitForFunction(() => /^video:/.test(state.sub || ''), null, {timeout:15000}).catch(() => fail('analyse finie : le cours s\'ouvre'));
  if (await p.evaluate(() => location.hash) || await p.evaluate(() => VIDEOS.find(v => v.jid === 'kaaa')?.ch.length) !== 1) fail('cours publié, adresse nettoyée');
  const vid = await p.evaluate(() => VIDEOS.find(v => v.jid === 'kaaa').id); await p.evaluate(() => go('jour')); await p.evaluate(() => { location.hash = '#pret=kaaa'; }); await p.waitForTimeout(700);
  if (await p.evaluate(() => state.sub) !== 'video:' + vid) fail('cours déjà là : sa page');
  await p.evaluate(() => { location.hash = '#pret=essai'; }); await p.waitForTimeout(600); if (await p.evaluate(() => state.tab) !== 'jour' || !/branché/.test(await p.textContent('#toast'))) fail('notification d\'essai');
  await p.context().close();
  // une demande faite par un autre appareil : ses fiches sont importées, à l'ouverture directe par la notification
  p = await ouvre({}, '#pret=kaaa'); await p.waitForFunction(() => VIDEOS.some(v => v.jid === 'kaaa'), null, {timeout:15000}).catch(() => fail('import depuis la notification')); await p.context().close();

  // 5. Le service worker : le message affiché, le toucher qui ouvre l'app
  const E = {}, montre = [], ouverts = [], portee = 'https://exemple.test/Kuzushi/', fen = {url:portee, focus:async () => 'focus', postMessage:m => ouverts.push(['msg', m.avis])};
  let L = []; vm.runInNewContext(fs.readFileSync(__dirname + '/../sw.js', 'utf8'), {self:{addEventListener:(k, f) => E[k] = f, location:{origin:'https://exemple.test'}, registration:{scope:portee, showNotification:async (t, o) => montre.push([t, o])}, clients:{matchAll:async () => L, openWindow:async u => ouverts.push(['ouvre', u])}, skipWaiting(){}}, caches:{}, URL, fetch(){}, Request, Response, Promise, setTimeout});
  const pousse = d => { const W = []; E.push({data:{json:() => JSON.parse(d)}, waitUntil:x => W.push(x)}); return Promise.all(W); };
  await pousse(JSON.stringify({web_push:8030, notification:{title:'Tes fiches sont prêtes', body:'Leg drag complet', navigate:portee + '#pret=kaaa', tag:'fiches-kaaa'}})); await pousse('pas du json');
  if (montre.length !== 2 || montre[0][0] !== 'Tes fiches sont prêtes' || montre[0][1].body !== 'Leg drag complet' || montre[0][1].data.url !== portee + '#pret=kaaa' || montre[1][0] !== 'Tako') fail('message affiché, même illisible : ' + JSON.stringify(montre));
  const touche = async url => { const W = []; let f = 0; E.notificationclick({notification:{data:{url}, close:() => f++}, waitUntil:x => W.push(x)}); await Promise.all(W); if (!f) fail('la notification se ferme'); };
  await touche(portee + '#pret=kaaa'); L = [fen]; await touche(portee + '#pret=kaaa'); L = []; await touche('https://ailleurs.test/piege');
  if (JSON.stringify(ouverts) !== JSON.stringify([['ouvre', portee + '#pret=kaaa'], ['msg', portee + '#pret=kaaa'], ['ouvre', portee]])) fail('toucher la notification : ' + JSON.stringify(ouverts));

  // 6. La sauvegarde de chaque jour : éteinte au départ, une copie tout de suite quand on l'allume, puis une par jour si quelque chose a changé
  M.puts.length = 0; const sauv = () => M.puts.filter(x => /^sauvegardes\//.test(x[0])).length;
  p = await ouvre({}, '', {}); await p.waitForTimeout(500); if (sauv()) fail('rien ne part tant que ce n\'est pas allumé');
  await p.evaluate(() => go('profil', 'pc')); await p.waitForTimeout(300); if (await p.getAttribute('[data-act="bk-auto"]', 'aria-pressed') !== 'false' || !/pourrait ouvrir ces sauvegardes/.test(await ga(p))) fail('interrupteur éteint, et la clé partagée est dite');
  await p.click('[data-act="bk-auto"]'); await p.waitForFunction(() => bkaGet().at && !BK.busy, null, {timeout:8000}).catch(() => fail('première copie')); if (sauv() !== 1) fail('une copie tout de suite');
  await p.waitForTimeout(200); if (!/Dernière sauvegarde d'ici : aujourd'hui à 17 h/.test(await ga(p))) fail('la page dit quand : ' + (await ga(p)).slice(0, 400)); await p.screenshot({path:OUT + '3-chaque-jour.png'}).catch(() => {});
  const auto = () => p.evaluate(async () => { await bkAuto(); return bkaGet(); });
  await p.evaluate(() => { putLog({date:'2026-12-23', kind:'tapis', note:'x'}); }); await auto(); if (sauv() !== 1) fail('pas deux fois le même jour');
  await p.context().clock.setSystemTime(new Date('2026-12-24T17:30:00+01:00')); await p.evaluate(() => $('#toast')?.remove()); await auto(); if (sauv() !== 2 || await p.locator('#toast').count()) fail('le lendemain, une copie sans rien afficher : ' + sauv());
  await p.context().clock.setSystemTime(new Date('2026-12-26T17:30:00+01:00')); await auto(); if (sauv() !== 2) fail('rien de neuf : pas de copie');
  await p.evaluate(() => { putLog({date:'2026-12-25', kind:'tapis', note:'y'}); }); M.ko = 1; let X = await auto(); if (sauv() !== 2 || !X.ko?.m) fail('panne notée : ' + JSON.stringify(X)); await p.evaluate(() => { go('profil', 'pc'); }); if (!/La dernière n'est pas partie/.test(await ga(p))) fail('la page dit que la copie n\'est pas partie');
  M.ko = 0; await auto(); if (sauv() !== 2) fail('pas d\'essai à la chaîne après une panne'); await p.context().clock.setSystemTime(new Date('2026-12-26T18:30:00+01:00')); X = await auto(); if (sauv() !== 3 || X.ko) fail('reprise après la panne');
  // plus de carte de rappel, sauf si ça ne part plus depuis dix jours ; éteinte, la carte propose de l'allumer
  const carte = f => p.evaluate(f => { eval(f); return backupCard().replace(/<[^>]+>/g, ' '); }, f);
  if (await carte(`DB.meta.lastBackup = 1; DB.meta.bakLater = 0; for (let i = 1; i < 10; i++) DB.logs['x' + i] = {date:'2026-12-0' + i, kind:'x'}`)) fail('plus de rappel quand elle est allumée');
  if (!/ne part plus/.test(await carte(`bkaSet({...bkaGet(), at:Date.now() - 11 * 864e5, ko:{m:'GitHub refuse la clé.', at:1}})`))) fail('rappel quand elle ne part plus');
  if (!/chaque jour, tout seul/.test(await carte(`bkaSet({})`))) fail('éteinte : la carte propose de l\'allumer');
  if (!/Un fichier dans iCloud/.test(await carte(`clSet({...clCfg(), ami:true})`))) fail('un ami garde le rappel par fichier'); await p.evaluate(() => { const c = clCfg(); delete c.ami; clSet(c); });
  // ce qu'on garde : au-delà de vingt, les plus anciennes partent, sauf les 7 dernières et une par semaine sur douze semaines
  const T = await p.evaluate(() => { const L = []; for (let i = 0; i < 70; i++) L.push({name:'i' + i, dev:'iPhone', at:Date.now() - i * 864e5}); for (let i = 0; i < 5; i++) L.push({name:'p' + i, dev:'PC', at:Date.now() - i * 40 * 864e5}); const X = bkTrop(L), R = L.filter(f => !X.includes(f)); return {pc:R.filter(f => f.dev === 'PC').length, n:R.filter(f => f.dev === 'iPhone').length, sept:[0, 1, 2, 3, 4, 5, 6].every(i => R.some(f => f.name === 'i' + i)), vieux:Math.max(...R.filter(f => f.dev === 'iPhone').map(f => (Date.now() - f.at) / 864e5)), sem:new Set(R.filter(f => f.dev === 'iPhone').map(f => mondayOf(ds(new Date(f.at))))).size, peu:bkTrop(L.slice(0, 20)).length}; });
  if (T.pc !== 5 || T.n !== 20 || !T.sept || T.vieux < 60 || T.sem < 10 || T.peu) fail('copies gardées : ' + JSON.stringify(T));

  await b.close();
  console.log(errs.length ? errs.join('\n') : 'attente OK'); process.exitCode = errs.length ? 1 : 0;
})();
