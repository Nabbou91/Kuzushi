// 4.10 : « Ajouter un cours », pour quelqu'un qui n'y connaît rien. Un ami sans clé : la feuille reconnaît ce qu'il colle, lui rend un
// cours déjà fait, sinon envoie la vidéo à celui qui fait les cours ; le cours arrive ensuite tout seul par la Bibliothèque. Avec une
// invitation, collée au même endroit, tout se fait sans lui, et aucun mot technique (GitHub, Whisper, dépôt, clé) ne s'affiche.
const { chromium, devices } = require('./pw');
const fs = require('fs'), crypto = require('crypto');
const CS = process.env.CS || 'light', OUT = __dirname + '/shots/' + CS + '-AJ', BASE = (process.env.BASE || 'http://localhost:8791') + '/';
const TOK = 'github_pat_' + 'Zz9'.repeat(12), REPO = 'quelquun/kuzushi-fiches';
const INV = (o = {}) => 'https://exemple.test/#cle=' + Buffer.from(JSON.stringify({r:REPO, t:TOK, n:'Yanis', ...o})).toString('base64url');
const v1 = {v:1, logs:{}, prof:{blockStart:'2026-12-28', weights:{}}, meta:{onboarded:true, hideInstall:true}};
/* une Bibliothèque inventée, qu'on peut faire grandir : un cours récent qui dit sa vidéo, le même en double, un ancien qui ne la dit pas dans la liste */
const CODE = /BIB_DEF = \{repo:"[^"]+", code:"([^"]+)"/.exec(fs.readFileSync(__dirname + '/../biblio.js', 'utf8'))[1], SEL = crypto.randomBytes(16), CLE = crypto.pbkdf2Sync(CODE, SEL, 200000, 32, 'sha256');
const ferme = o => { const iv = crypto.randomBytes(12), c = crypto.createCipheriv('aes-256-gcm', CLE, iv); return Buffer.concat([iv, c.update(typeof o === 'string' ? o : JSON.stringify(o), 'utf8'), c.final(), c.getAuthTag()]); };
const fiches = n => Array.from({length:n}, (_, i) => ({t:i * 60 + 5, n:`Fiche inventée ${i + 1}`, det:[['Saisis la cheville', i * 60 + 6]]}));
const cours = (id, n, yt, dur, ver, nu) => ({e:{id, n, a:'Coach Inventé', dur, nf:4, ni:0, d:'Un cours inventé.', by:'Yanis', at:'2026-12-20', ver, vid:'YouTube', ...(nu ? {} : {yt})}, c:{kuzushi:'cours', v:1, valide:true, id, n, a:'Coach Inventé', dur, src:'youtube', yt, url:'https://www.youtube.com/watch?v=' + yt, ch:fiches(4), by:'Yanis', ver, img:[]}});
const B = [cours('neuf', 'Le single leg, version neuve', 'NeufNeufNe1', 1500, 5), cours('double', 'Le single leg, ancienne version', 'NeufNeufNe1', 1501, 2), cours('muet', 'Le cours qui ne dit pas sa vidéo', 'MuetMuetMu2', 900, 3, true)];
(async () => {
  const b = await chromium.launch(), errs = [], fail = m => errs.push('FAIL ' + m), cors = {'Access-Control-Allow-Origin':'*', 'Access-Control-Allow-Headers':'*', 'Access-Control-Allow-Methods':'*'};
  const M = {demandes:{}, res:{}, runs:[], refuse:false, oembed:0, prompts:[]};
  const page = async () => {
    const ctx = await b.newContext({...devices['iPhone 13'], viewport:{width:390, height:844}, deviceScaleFactor:1, colorScheme:CS, serviceWorkers:'block', timezoneId:'Europe/Paris'});
    await ctx.route('https://raw.githubusercontent.com/**', r => { const f = new URL(r.request().url()).pathname.split('/main/')[1], F = {'club.json':JSON.stringify({v:1, salt:SEL.toString('base64'), chk:ferme('tako-club').toString('base64')}), 'index.bin':ferme({c:B.map(x => x.e)}), 'drills.bin':ferme({v:1, d:[]}), ...Object.fromEntries(B.map(x => [`c/${x.e.id}.bin`, ferme(x.c)]))}[f]; return r.fulfill({status:F ? 200 : 404, headers:cors, contentType:'application/octet-stream', body:F || ''}); });
    await ctx.route('https://www.youtube.com/oembed**', r => { M.oembed++; const u = r.request().url(); return /Absente/.test(u) ? r.fulfill({status:404, headers:cors, body:'Not Found'}) : r.fulfill({headers:cors, json:{title:'Le double leg, cours complet', author_name:'Une Chaîne'}}); });
    await ctx.route(/youtube-nocookie|youtube\.com\/(embed|iframe)/, r => r.abort());
    await ctx.route('https://api.github.com/**', r => { const q = r.request(), u = new URL(q.url()), path = u.pathname.replace('/repos/' + REPO, ''), json = (o, st = 200) => r.fulfill({status:st, headers:{...cors, 'content-type':'application/json'}, body:JSON.stringify(o)});
      if (q.method() === 'OPTIONS') return r.fulfill({status:204, headers:cors}); if (M.refuse || q.headers().authorization !== 'Bearer ' + TOK) return json({message:'Bad credentials'}, 401);
      let m = /^\/contents\/demandes\/([\w-]+)\.json$/.exec(path); if (m && q.method() === 'PUT') { M.demandes[m[1]] = JSON.parse(Buffer.from(JSON.parse(q.postData()).content, 'base64').toString('utf8')); M.jid = m[1]; return json({}, 201); }
      if (m) return M.demandes[m[1]] ? json(M.demandes[m[1]]) : json({}, 404); m = /^\/contents\/resultats\/([\w-]+)\.json$/.exec(path); if (m) return M.res[m[1]] ? json(M.res[m[1]]) : json({}, 404);
      if (path.startsWith('/actions/runs')) return json(/jobs/.test(path) ? {jobs:[]} : {workflow_runs:M.runs}); return json(path ? {message:'Not Found'} : {private:true, permissions:{push:false}}, path && !/tako-biblio/.test(path) ? 404 : 200); });
    await ctx.addInitScript(`window.GHPOLL = 250; window.AJMS = 300; sessionStorage.setItem('kz-intro','1'); if (!localStorage.getItem('kuzushi.v1')) localStorage.setItem('kuzushi.v1', ${JSON.stringify(JSON.stringify(v1))});
      window.__parts = []; navigator.share = async o => { window.__parts.push(o.text || o.url); }; window.__pp = ''; Object.defineProperty(navigator, 'clipboard', {value:{readText:async () => window.__pp, writeText:async t => { window.__pp = t; }}});`);
    const p = await ctx.newPage(); p.on('pageerror', e => errs.push('pageerror ' + e.message)); p.on('console', m => { if (m.type() === 'error' && !/ERR_FAILED|Failed to load resource|40\d/i.test(m.text())) errs.push('console ' + m.text()); });
    await p.goto(BASE); await p.waitForFunction(() => document.querySelector('#view')?.children.length); await p.waitForTimeout(400); return {p, ctx};
  };
  const {p} = await page(), sheet = () => p.evaluate(() => document.querySelector('.sheet')?.innerText || ''), dit = () => p.textContent('#aj-v'), btn = () => p.textContent('#aj-go');
  const shot = async n => { try { await p.screenshot({path:OUT + n + '.png', timeout:15000}); } catch (e) { if (/œil/.test(e.message)) throw e; } };
  const mots = async ou => { const t = await p.evaluate(() => (document.querySelector('.sheet') || document.querySelector('#view')).innerText), m = /GitHub|Whisper|dépôt|\bclé\b|JSON|token|quota/i.exec(t); if (m) fail(`mot technique « ${m[0]} » (${ou}) : ` + t.slice(Math.max(0, m.index - 40), m.index + 40).replace(/\n/g, ' ')); };
  const colle = async t => { await p.fill('#g-url', t); await p.waitForTimeout(60); };
  // 1. Le + est en haut du Dojo, et la même feuille s'ouvre pour tout le monde ; tout tient sur l'écran sans défiler
  await p.evaluate(() => go('ecole')); await p.waitForSelector('#ec-amis .cv-c'); await p.click('header.top [data-act="c-add"]'); await p.waitForSelector('#g-url'); await p.waitForTimeout(300); await shot('1-feuille'); await mots('la feuille');
  if (await btn() !== 'Faire le cours' || !await p.locator('.sheet input[data-gfile]').count()) fail('un champ, un bouton, choisir une vidéo');
  if (await p.evaluate(() => { const s = document.querySelector('.sheet'); return s.scrollHeight > s.clientHeight + 2; })) fail('la feuille défile');
  // 2. Ce qu'on colle est reconnu, et ce qui n'est pas une vidéo dit quoi faire
  for (const [t, r, b2] of [['https://www.instagram.com/reel/abc/', /Instagram.*Enregistre la vidéo/, ''], ['bonjour', /pas un lien.*Copier le lien/, ''], ['https://www.youtube.com/@unechaine', /page YouTube, pas une vidéo/, ''], [INV(), /invitation de Yanis/, "Accepter l'invitation"], ['#cle=abc', /incomplète/, ''], ['{"ch":[]}', /fiches déjà faites/, 'Voir ces fiches'], ['https://exemple.test/#club=a/b:' + 'x'.repeat(20), /Bibliothèque partagée/, 'Ouvrir la Bibliothèque']]) {
    await colle(t); const d = await dit(); if (!r.test(d) || b2 && await btn() !== b2) fail(`« ${t.slice(0, 40)} » : ${d} / ${await btn()}`); }
  await p.click('[data-act="g-lien"]').catch(() => {}); await p.evaluate(() => { closeSheet(true); bibSet(null); bibLoad(true); go('ecole'); courseAddSheet(); }); await p.waitForTimeout(500);
  await p.click('#aj-go'); if (!/Colle d'abord/.test(await p.textContent('#g-fst'))) fail('champ vide : ' + await p.textContent('#g-fst'));
  await colle('https://youtu.be/AbsenteAbse'); await p.waitForFunction(() => /ne trouve pas/.test(document.querySelector('#aj-v').innerText)).catch(() => fail('vidéo introuvable')); await p.click('#aj-go'); await p.waitForTimeout(100); if (!/Vérifie le lien/.test(await p.textContent('#g-fst'))) fail('une vidéo introuvable ne part pas');
  // 3. « Coller » lit le presse-papier ; quelqu'un a déjà fait ce cours : il se prend, et s'ouvre. Un ancien cours qui ne dit pas sa vidéo est reconnu aussi
  await p.evaluate(() => { window.__pp = 'Regarde ça https://www.youtube.com/watch?v=MuetMuetMu2&t=12s'; }); await p.click('[data-act="aj-coller"]');
  await p.waitForFunction(() => /existe déjà, fait par Yanis/.test(document.querySelector('#aj-v').innerText), null, {timeout:15000}).catch(async () => fail('déjà fait (ancien) : ' + await dit())); await shot('2-deja');
  if (await btn() !== 'Prendre ce cours') fail('bouton prendre : ' + await btn());
  await p.click('#aj-go'); await p.waitForFunction(() => state.sub === 'video:muet', null, {timeout:15000}).catch(async () => fail('pris et ouvert : ' + await p.evaluate(() => state.sub)));
  // une seule chose à faire sur un cours neuf : commencer (et voir le plan)
  const N = await p.evaluate(() => [...document.querySelectorAll('#view .btn')].filter(e => !e.closest('details')).map(e => e.innerText.trim())); if (N.join() !== 'Commencer · fiche 1,Voir le plan du cours') fail('page d\'un cours neuf : ' + N.join());
  await p.evaluate(() => courseAddSheet('https://youtu.be/MuetMuetMu2')); await p.waitForTimeout(150); if (await btn() !== 'Ouvrir le cours' || !/déjà dans ton Dojo/.test(await dit())) fail('déjà au Dojo : ' + await btn());
  // 4. Le même cours fait deux fois ne se propose qu'une fois
  await p.evaluate(() => { closeSheet(true); go('ecole'); }); await p.waitForTimeout(400); const L = await p.evaluate(() => [...document.querySelectorAll('#ec-amis .cv-c>b')].map(e => e.textContent)); if (L.length !== 1 || !/version neuve/.test(L[0])) fail('doubles : ' + L.join(' | '));
  // 5. Sans invitation, une vidéo neuve part chez celui qui fait les cours, en un message prêt
  await p.evaluate(() => courseAddSheet('https://youtu.be/DoubleLeg34')); await p.waitForFunction(() => /double leg/.test(document.querySelector('#aj-v').innerText)).catch(() => fail('titre de la vidéo')); await p.waitForTimeout(100); await shot('3-video'); await p.click('#aj-go'); await p.waitForTimeout(300);
  if (!/^Envoie-la à Yanis/.test(await sheet())) fail('sans invitation : ' + (await sheet()).slice(0, 120)); await shot('4-envoie'); await mots('sans invitation');
  await p.click('[data-act="aj-demande"]'); await p.waitForTimeout(500);
  const D = await p.evaluate(() => ({m:window.__parts.at(-1), a:P().attend, tab:state.tab, c:document.querySelector('.aj-at')?.innerText || ''})); if (!/Le double leg.*https:\/\/youtu\.be\/DoubleLeg34/.test(D.m) || D.a?.[0]?.yt !== 'DoubleLeg34' || !/Demandé à Yanis aujourd'hui/.test(D.c)) fail('demandé : ' + JSON.stringify(D)); await shot('5-attendu');
  // le message reçu se colle tel quel chez l'autre
  if (await p.evaluate(m => { const L = ajLit(m); return L.k + L.yt; }, D.m) !== 'ytDoubleLeg34') fail('le message ne se recolle pas');
  // 6. Il l'a fait : à l'ouverture suivante, le cours est là tout seul, et la carte d'attente s'en va (l'attente survit à une fermeture)
  B.unshift(cours('double-leg', 'Le double leg', 'DoubleLeg34', 1200, 9)); await p.evaluate(() => flush()); await p.reload(); await p.waitForFunction(() => vidOf('double-leg') && !(P().attend || []).length, null, {timeout:20000}).catch(async () => fail('arrivé tout seul : ' + await p.evaluate(() => JSON.stringify([P().attend, VIDEOS.map(v => v.id)]))));
  await p.evaluate(() => go('ecole')); await p.waitForTimeout(300); if (await p.locator('.aj-at').count()) fail('la carte d\'attente reste');
  // 7. Sa propre vidéo, sans invitation : ce qu'il faut demander, et la vidéo choisie part dès l'invitation collée
  await p.evaluate(() => courseAddSheet()); await p.waitForTimeout(250); await p.locator('.sheet input[data-gfile]').setInputFiles({name:'mon-cours.mp4', mimeType:'video/mp4', buffer:Buffer.alloc(200000, 7)}); await p.waitForTimeout(300);
  if (!/^Il te faut une invitation/.test(await sheet())) fail('vidéo sans invitation : ' + (await sheet()).slice(0, 80)); await shot('6-invitation'); await mots('il te faut une invitation');
  await p.click('[data-act="aj-demande-inv"]'); await p.waitForTimeout(100); if (!/Inviter un ami/.test(await p.evaluate(() => window.__parts.at(-1)))) fail('demander une invitation');
  await p.click('[data-act="aj-recu"]'); await p.waitForTimeout(300); await shot('7-colle'); await p.evaluate(m => { window.__pp = m; }, 'Voici ton invitation Tako\n\n' + INV()); await p.click('[data-act="aj-coller"]');
  await p.waitForFunction(() => gJob()?.name === 'mon-cours' && state.sub === 'analyse', null, {timeout:15000}).catch(async () => fail('la vidéo choisie part : ' + await p.evaluate(() => JSON.stringify([gJob()?.name, state.sub, document.querySelector('.sheet')?.innerText.slice(0, 80)]))));
  const C = await p.evaluate(() => ({c:clCfg(), bk:bkOk()})); if (!C.c.inv || C.c.de !== 'Yanis' || C.c.ami || C.bk) fail('l\'invitation : ' + JSON.stringify(C));
  await p.evaluate(() => gAbort()); await p.waitForTimeout(200);
  // 8. Avec l'invitation, un lien suffit : la demande laisse tout au Claude du dépôt, sans les images ; l'attente parle simplement
  await p.evaluate(() => courseAddSheet('https://youtu.be/NouveauCou1')); await p.waitForTimeout(400); await p.click('#aj-go'); await p.waitForFunction(() => gJob()?.up?.done, null, {timeout:15000}).catch(() => fail('demande pas partie'));
  const R = M.demandes[M.jid] || {}; if (R.fiches || R.vue || R.lien !== 'https://www.youtube.com/watch?v=NouveauCou1' || !/double leg/.test(R.titre)) fail('demande : ' + JSON.stringify(R).slice(0, 300));
  M.runs = [{id:1, status:'queued', head_commit:{message:'demande ' + M.jid + ' : x'}, created_at:new Date().toISOString()}]; await p.waitForFunction(() => /Le PC de Yanis récupère la vidéo\s+en attente/.test(document.querySelector('.ga')?.innerText || ''), null, {timeout:15000}).catch(async () => fail('attente du PC : ' + await p.evaluate(() => document.querySelector('.ga')?.innerText)));
  if (!await p.locator('[data-act="aj-pc"]').count()) fail('demander d\'allumer le PC'); await shot('8-attente'); await mots('l\'attente'); await p.evaluate(() => { document.querySelector('.ga-plus').open = true; }); await mots('l\'attente, Plus');
  // les pannes aussi : plus d'abonnement, invitation périmée, PC muet
  for (const [e, r] of [["Claude n'a pas produit de fiches : son quota est peut-être épuisé. Le journal de l'action Fiches, sur GitHub, dit pourquoi.", /Le compte de Yanis a déjà fait beaucoup de cours/], ['pas de réponse en 26 h : le PC qui récupère les vidéos YouTube est-il allumé ?', /Demande-lui de l'allumer/], ["Le PC n'a pas pu récupérer la vidéo YouTube (elle est privée). Télécharge-la, puis ajoute-la comme fichier.", /Le PC de Yanis n'a pas pu.*Télécharge-la/], ["l'action GitHub a échoué (failure)", /Réessaie/]]) {
    await p.evaluate(e => { gState.halt = 1; const J = gJob(); J.clStop = 1; J.clErr = e; gSave(J); gState.err = 'x'; gState.code = 'clfail'; render(); }, e); await p.waitForTimeout(80); const t = await p.textContent('.ga'); if (!r.test(t)) fail('panne : ' + t.slice(0, 260)); await mots('une panne'); }
  await shot('9-panne'); await p.evaluate(() => { const J = gJob(); delete J.clStop; gSave(J); gState.err = 'GitHub refuse la clé : elle est fausse ou expirée.'; gState.code = 'ghkey'; render(); }); await p.waitForTimeout(80); await mots('invitation périmée'); if (!/L'invitation de Yanis ne marche plus/.test(await p.textContent('.ga')) || !await p.locator('.ga [data-act="aj-demande-inv"]').count()) fail('invitation périmée');
  await p.evaluate(() => { gState.halt = 0; gAbort(); }); await p.evaluate(() => go('profil', 'fiches-claude')); await p.waitForTimeout(250); await mots('la page de l\'invitation'); await shot('10-profil'); if (await p.locator('#cl-tok').count()) fail('la clé d\'un ami ne s\'affiche pas');
  if (await p.evaluate(() => document.documentElement.scrollWidth) > 390) fail('débordement horizontal'); if (await p.evaluate(() => (flush(), localStorage.getItem('kuzushi.v1').includes('github_pat_')))) fail('la clé est dans les données');
  // 9. Une invitation qui ne marche plus est refusée et ne casse rien
  { const {p:q, ctx} = await page(); M.refuse = true; await q.evaluate(() => courseAddSheet()); await q.waitForTimeout(200); await q.fill('#g-url', INV()); await q.click('#aj-go'); await q.waitForFunction(() => /ne marche plus/.test(document.querySelector('#g-fst')?.textContent || ''), null, {timeout:10000}).catch(() => fail('invitation refusée')); if (await q.evaluate(() => clOn())) fail('une clé refusée reste branchée'); M.refuse = false;
    // 10. Celui qui a la clé : l'invitation dit ce qu'elle donne, avec son Claude ou l'IA de l'ami ; la sienne ne le transforme pas en invité
    await q.evaluate(t => { clSet({repo:t[0], token:t[1]}); P().name = 'Yanis'; closeSheet(true); go('profil'); }, [REPO, TOK]); await q.waitForTimeout(250); await q.click('[data-act="aj-invite"]'); await q.waitForTimeout(300); const S = await q.evaluate(() => document.querySelector('.sheet').innerText); if (!/contient ta clé GitHub/.test(S) || !/tes sauvegardes comprises/.test(S)) fail('l\'invitation dit ce qu\'elle donne'); try { await q.screenshot({path:OUT + '11-inviter.png'}); } catch (e) { if (/œil/.test(e.message)) throw e; }
    await q.click('[data-act="aj-inviter"]'); await q.waitForTimeout(200); await q.evaluate(() => ajInvite()); await q.click('[data-act="aj-qui"][data-v="ia"]'); await q.waitForTimeout(100); await q.click('[data-act="aj-inviter"]'); await q.waitForTimeout(200);
    const I2 = await q.evaluate(() => window.__parts.map(t => clParse(t))); if (I2.length !== 2 || I2[0]?.de !== 'Yanis' || I2[0].ami || !I2[1]?.ami || I2[0].token !== TOK) fail('invitations : ' + JSON.stringify(I2)); if (await q.evaluate(t => window.__parts.some(x => x.includes(t)), TOK)) fail('la clé en clair dans le message');
    await q.evaluate(t => { closeSheet(true); courseAddSheet(t); }, INV()); await q.click('#aj-go'); await q.waitForTimeout(200); if (await q.evaluate(() => ajInv()) || !/ta propre invitation/.test(await q.textContent('#g-fst'))) fail('sa propre invitation'); await ctx.close(); }
  console.log(errs.length ? errs.join('\n') : 'ajout OK'); process.exitCode = errs.length ? 1 : 0; await b.close();
})().catch(e => { console.log('FAIL ' + e.message); process.exit(1); });
