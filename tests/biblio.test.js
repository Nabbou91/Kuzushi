// 2.67 : la bibliothèque commune (GitHub simulé), rejointe d'office. Les cours faits sur le téléphone y partent tout seuls avec
// leur image ; rien n'est lisible en clair dans le dépôt ; un ami sans compte la voit tout de suite et prend le cours ; une mise à
// jour repart toute seule et l'ami la prend (sa note suit) ; l'interrupteur retire le cours et le remet ; une clé qui ne peut pas
// écrire est dite clairement ; un mauvais code (lien d'une autre bibliothèque) est refusé.
const { chromium, devices } = require('./pw'), { webcrypto:WC } = require('crypto');
const CS = process.env.CS || 'light', OUT = __dirname + '/shots/' + CS + '-B';
const CODE = 'TestCode23456789abcdefgh';
const v1 = {v:1, logs:{}, prof:{age:24, height:173, startW:71.4, blockStart:"2026-11-23", weights:{}}, meta:{onboarded:true, hideInstall:true}};
const GH = 'github_pat_' + 'A1b2'.repeat(10), BIB = 'u/tako-biblio';
const COURSE = {id:'mon-cours', n:'Mon cours secret', a:'Coach', dur:120, src:'bilibili', bv:'BV17GyWztEkx', lang:'anglais', d:'Un cours.', ch:[{t:0, n:'Entrée', det:[['Premier détail', 2]]}, {t:30, n:'Passage', det:[['Second détail', 31]]}]};
(async () => {
  const b = await chromium.launch(), errs = [], fail = m => errs.push('FAIL ' + m);
  const cors = {'Access-Control-Allow-Origin':'*', 'Access-Control-Allow-Headers':'*', 'Access-Control-Allow-Methods':'GET,POST,PUT,PATCH,DELETE,OPTIONS'};
  /* Le dépôt : des fichiers, des commits (head), et l'API git (blobs, arbres, commits, ref) */
  const G = {files:new Map(), head:null, n:0, blobs:new Map(), trees:new Map(), commits:new Map(), commitsN:0};
  const sha = () => 'x' + (++G.n);
  const commitFiles = m => { const t = sha(); G.trees.set(t, new Map(m)); const c = sha(); G.commits.set(c, t); G.head = c; G.files = new Map(m); G.commitsN++; };
  const route = async (rt, owner, ro) => {
    const r = rt.request(), u = new URL(r.url()), json = (o, st = 200) => rt.fulfill({status:st, headers:{...cors, 'content-type':'application/json'}, body:JSON.stringify(o)});
    if (r.method() === 'OPTIONS') return rt.fulfill({status:204, headers:cors});
    if (u.hostname === 'raw.githubusercontent.com') { const p = u.pathname.replace(`/${BIB}/main/`, ''), f = G.files.get(p);
      return f ? rt.fulfill({status:200, headers:{...cors, 'content-type':'application/octet-stream'}, body:f}) : rt.fulfill({status:404, headers:cors, body:'404'}); }
    if (!owner || r.headers()['authorization'] !== 'Bearer ' + GH) return json({message:'Bad credentials'}, 401);
    const path = u.pathname.replace('/repos/' + BIB, ''), body = () => JSON.parse(r.postData() || '{}');
    if (!u.pathname.startsWith('/repos/' + BIB)) return json({message:'Not Found'}, 404);
    if (path === '') return json({private:false, permissions:{push:!ro}});
    if (ro && r.method() !== 'GET') return json({message:'Resource not accessible by personal access token'}, 403);
    let m = path.match(/^\/contents\/(.+)$/);
    if (m && r.method() === 'GET') { const f = G.files.get(m[1]); if (!f) return json({message:'Not Found'}, 404);
      return /raw/.test(r.headers()['accept'] || '') ? rt.fulfill({status:200, headers:{...cors, 'content-type':'application/octet-stream'}, body:f}) : json({sha:'f' + m[1]}); }
    if (m && r.method() === 'PUT') { const nm = new Map(G.files); nm.set(m[1], Buffer.from(body().content, 'base64')); commitFiles(nm); return json({}, 201); }
    if (path === '/git/ref/heads/main') return G.head ? json({object:{sha:G.head}}) : json({message:'Git Repository is empty.'}, 409);
    m = path.match(/^\/git\/commits\/(\w+)$/); if (m) return json({tree:{sha:G.commits.get(m[1])}});
    if (path === '/git/trees/main') return json({tree:[...G.files.keys()].map(p => ({path:p, type:'blob'}))});
    if (path === '/git/blobs') { if (G.failBlob) { G.failBlob--; return json({message:'boom'}, 500); } const s = sha(); G.blobs.set(s, Buffer.from(body().content, 'base64')); return json({sha:s}, 201); }
    if (path === '/git/trees') { const o = body(), t = new Map(G.trees.get(o.base_tree)); for (const e of o.tree) { if (e.sha === null) { if (!t.has(e.path)) return json({message:'path not found'}, 422); t.delete(e.path); } else t.set(e.path, G.blobs.get(e.sha)); }
      const s = sha(); G.trees.set(s, t); return json({sha:s}, 201); }
    if (path === '/git/commits') { const o = body(), s = sha(); G.commits.set(s, o.tree); G.parent = G.parent || {}; G.parent[s] = o.parents[0]; return json({sha:s}, 201); }
    if (path === '/git/refs/heads/main' && r.method() === 'PATCH') { const s = body().sha; if (G.parent[s] !== G.head) return json({message:'Update is not a fast forward'}, 422);
      G.head = s; G.files = new Map(G.trees.get(G.commits.get(s))); G.commitsN++; return json({object:{sha:s}}); }
    return json({message:'Not Found'}, 404);
  };
  const mk = async (owner, hash = '', {ro = false, name = ''} = {}) => {
    const ctx = await b.newContext({ ...devices['iPhone 13'], viewport:{width:390,height:844}, deviceScaleFactor:1, colorScheme:CS, serviceWorkers:'block', timezoneId:'Europe/Paris' });
    await ctx.addInitScript(`window.BIBDEF = {repo:'u/tako-biblio', code:'${CODE}'}; sessionStorage.setItem('kz-intro','1'); if (!sessionStorage.getItem('i')) { sessionStorage.setItem('i','1'); localStorage.setItem('kuzushi.v1', ${JSON.stringify(JSON.stringify(name ? {...v1, prof:{...v1.prof, name}} : v1))});
      ${owner ? `localStorage.setItem('kuzushi.ghclaude', ${JSON.stringify(JSON.stringify({repo:'u/kuzushi-fiches', token:GH}))});` : ''} }`);
    await ctx.route('https://api.github.com/**', rt => route(rt, owner, ro)); await ctx.route('https://raw.githubusercontent.com/**', rt => route(rt, owner, ro));
    const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error' && !/40\d|Failed to load resource|ERR_FAILED/.test(m.text())) errs.push(m.text()); });
    await p.goto((process.env.BASE || 'http://localhost:8791') + '/' + hash); await p.waitForTimeout(700);
    await p.evaluate(() => { if (typeof BGX !== 'undefined') BGX.hold = true; });
    return p;
  };
  const ov = async (p, n) => { const sw = await p.evaluate(() => document.documentElement.scrollWidth); if (sw > 390) errs.push('OVERFLOW ' + n); };
  const shot = async (p, o) => { try { await p.screenshot({...o, timeout:15000}); } catch { console.log('capture ignorée'); } };
  const idle = p => p.waitForFunction(() => !bibState.busy, null, {timeout:30000}).catch(() => fail('opération de la bibliothèque jamais finie'));

  // 0. La bibliothèque commune existe déjà dans le dépôt (club.json + liste vide), chiffrée avec le code de l'app
  { const te = new TextEncoder(), salt = WC.getRandomValues(new Uint8Array(16));
    const base = await WC.subtle.importKey('raw', te.encode(CODE), 'PBKDF2', false, ['deriveKey']);
    const key = await WC.subtle.deriveKey({name:'PBKDF2', salt, iterations:200000, hash:'SHA-256'}, base, {name:'AES-GCM', length:256}, false, ['encrypt']);
    const enc = async u8 => { const iv = WC.getRandomValues(new Uint8Array(12)); return Buffer.concat([Buffer.from(iv), Buffer.from(await WC.subtle.encrypt({name:'AES-GCM', iv}, key, u8))]); };
    commitFiles(new Map([['club.json', Buffer.from(JSON.stringify({v:1, salt:Buffer.from(salt).toString('base64'), chk:(await enc(te.encode('tako-club'))).toString('base64')}))], ['index.bin', await enc(te.encode(JSON.stringify({v:1, c:[]})))]])); }
  const sweep = p => p.evaluate(async () => { await bibSweep(); });

  // 1. Le propriétaire : son cours (avec une image) part tout seul dans la bibliothèque, chiffré
  const A = await mk(true, '', {name:'Nassim'});
  if (await A.evaluate(() => VIDEOS.length)) fail('cours encore livré avec l\'app : ' + await A.evaluate(() => VIDEOS.map(v => v.id)));
  await A.evaluate(async c => { courseSave(c); vSync(); await VDB.put(fkey(vidOf(c.id), 0), new Blob([new Uint8Array(3000).fill(9)], {type:'image/jpeg'}), 'cap'); }, COURSE);
  await A.evaluate(() => go('ecole', null)); await A.waitForTimeout(300);
  if (!await A.locator('[data-sub="biblio"]').count()) fail('entrée « Bibliothèque » dans l\'École');
  await A.click('[data-sub="biblio"]'); await A.waitForTimeout(300);
  if (await A.locator('[data-act="bib-create"],#bib-join,[data-act="bib-invite"]').count()) fail('plus rien à créer ni de lien à coller');
  await sweep(A); await idle(A); await A.waitForTimeout(400);
  console.log('dépôt', [...G.files.keys()].sort().join(' '));
  if (!G_has(G, 'c/mon-cours.bin') || !G_has(G, 'c/mon-cours/0.bin') || G_has(G, 'c/mon-cours/1.bin')) fail('cours parti tout seul avec son image');
  if ([...G.files.values()].some(f => /secret|Nassim|Premier/.test(f.toString('latin1')))) fail('du texte en clair dans le dépôt');
  { const own = await A.evaluate(() => document.querySelector('.bib-l')?.innerText || ''); if (!/Mon cours secret/.test(own) || !/Le tien/.test(own) || /Prendre/.test(own)) fail('cours partagé dans la liste du propriétaire : ' + own); }
  { const t = await A.evaluate(() => document.querySelector('[data-act="bib-tgl"]')?.innerText || ''); if (!/Dans la bibliothèque/.test(t)) fail('interrupteur du cours : ' + t); }
  const c0 = G.commitsN; await sweep(A); if (G.commitsN !== c0) fail('rien ne repart quand rien n\'a changé');
  await shot(A, {path:OUT + '1-proprio.png', fullPage:true}); await ov(A, 'propriétaire');

  // 2. Un ami, sans clé GitHub et sans lien : la bibliothèque est déjà là, il prend le cours
  const F = await mk(false);
  await F.evaluate(() => go('ecole', 'biblio')); await F.waitForTimeout(1500);
  const F1 = await F.evaluate(() => document.querySelector('#view').innerText);
  if (!/Mon cours secret/.test(F1) || !/Partagé par Nassim/.test(F1) ) fail('ami : bibliothèque visible d\'office ' + F1.slice(0, 300));
  if (/Ce que tu partages/.test(F1)) fail('ami sans clé : pas de partage');
  await shot(F, {path:OUT + '2-ami.png'}); await ov(F, 'ami');
  await F.click('.bib-l [data-act="bib-see"][data-k="mon-cours"]'); await F.waitForSelector('.sheet [data-act="bib-take"]'); if (!/2 fiches · vidéo Bilibili/.test(await F.textContent('.sheet'))) fail('ce que contient le cours : ' + await F.textContent('.sheet'));
  await F.click('.sheet [data-act="bib-take"][data-k="mon-cours"]'); await idle(F); await F.waitForTimeout(300);
  const T = await F.evaluate(async () => { const v = vidOf('mon-cours'), b0 = v && await VDB.get(fkey(v, 0), 'cap'); return {n:v?.n, nf:v?.ch.length, bib:v?.bib, img:b0?.size || 0, d:v?.ch[1]?.det?.[0]?.[0], url:vidUrl(v)}; });
  console.log('pris', JSON.stringify(T));
  if (T.n !== 'Mon cours secret' || T.nf !== 2 || T.img !== 3000 || T.bib?.from !== 'Nassim' || T.d !== 'Second détail' || !/bilibili\.com\/video\/BV17GyWztEkx/.test(T.url || '')) fail('cours pris chez l\'ami : ' + JSON.stringify(T));
  if (!/Pris/.test(await F.evaluate(() => document.querySelector('.bib-l')?.innerText || ''))) fail('bouton « Pris »');
  await F.click('.bib-l [data-act="bib-see"][data-k="mon-cours"]'); await F.click('.sheet [data-act="go"][data-sub="video:mon-cours"]'); if (await F.evaluate(() => state.sub !== 'video:mon-cours' || !!document.querySelector('#scrim'))) fail('un cours déjà pris s\'ouvre');

  // 3. Le propriétaire corrige son cours : la mise à jour repart toute seule ; l'ami la prend, sa note suit
  await F.evaluate(() => { vkSet('mon-cours/passage', {note:'ma note'}); persist(); });
  await A.evaluate(() => { const v = vidOf('mon-cours'); courseSave({...v, ch:v.ch.map((c, i) => i ? {...c, det:[['Second détail, corrigé', 31]]} : c)}, v); });
  await sweep(A); await idle(A);
  await F.evaluate(() => { bibState.list = null; go('ecole', 'video:mon-cours'); }); await F.evaluate(() => bibLoad(true)); await F.waitForTimeout(500); await F.evaluate(() => render()); await F.waitForTimeout(200);
  if (!await F.locator('.note [data-act="bib-take"]').count()) fail('nouvelle version annoncée sur la page du cours');
  await F.click('.note [data-act="bib-take"]'); await idle(F); await F.waitForTimeout(300);
  const U = await F.evaluate(() => ({d:vidOf('mon-cours').ch[1].det[0][0], note:vk('mon-cours/passage').note, n:VIDEOS.filter(v => v.id === 'mon-cours').length}));
  if (U.d !== 'Second détail, corrigé' || U.note !== 'ma note' || U.n !== 1) fail('mise à jour prise : ' + JSON.stringify(U));

  // 4. L'interrupteur sur la page du cours : retiré (fichiers partis, ne repart pas), puis remis
  await A.evaluate(() => go('ecole', 'video:mon-cours')); await A.waitForTimeout(300);
  await A.evaluate(() => { const d = document.querySelector('details.vc-plus'); if (d && !d.open) d.open = true; }); await A.waitForTimeout(100); await A.click('[data-act="bib-tgl"][data-k="mon-cours"]'); await idle(A); await A.waitForTimeout(300);
  if ([...G.files.keys()].some(k => k.startsWith('c/'))) fail('fichiers du cours retiré restés : ' + [...G.files.keys()]);
  await sweep(A); if ([...G.files.keys()].some(k => k.startsWith('c/'))) fail('un cours retiré ne doit pas repartir');
  if (!/Pas dans la bibliothèque/.test(await A.evaluate(() => document.querySelector('[data-act="bib-tgl"]').innerText))) fail('interrupteur éteint');
  if (!(await F.evaluate(() => vidOf('mon-cours')?.n))) fail('l\'ami a perdu son cours');
  await A.evaluate(() => { const d = document.querySelector('details.vc-plus'); if (d && !d.open) d.open = true; }); await A.waitForTimeout(100); await A.click('[data-act="bib-tgl"][data-k="mon-cours"]'); await A.waitForTimeout(300); await idle(A); await A.waitForTimeout(300);
  if (!G_has(G, 'c/mon-cours.bin')) fail('cours remis dans la bibliothèque');

  // 5. Une clé qui ne peut pas écrire dans la bibliothèque : dit clairement quoi faire
  const R = await mk(true, '', {ro:true});
  await R.evaluate(c => { courseSave({...c, id:'autre', n:'Autre cours'}); vSync(); }, COURSE);
  await R.evaluate(() => go('ecole', 'biblio')); await R.waitForTimeout(1500); await idle(R);
  const RT = await R.evaluate(() => document.querySelector('#view').innerText);
  if (!/ne peut pas écrire dans u\/tako-biblio/.test(RT) || !/Repository access/.test(RT) || !/En attente/.test(RT)) fail('clé sans écriture : ' + RT.slice(0, 400));
  if (G_has(G, 'c/autre.bin')) fail('rien ne part avec une clé sans écriture');
  await shot(R, {path:OUT + '3-cle.png', fullPage:true}); await ov(R, 'clé sans écriture');

  // 6. Le lien d'une autre bibliothèque avec un mauvais code est refusé
  const W = await mk(false, '#club=u/tako-biblio:mauvaiscode12345'); await W.waitForTimeout(1200);
  if (!/ne correspond pas/.test(await W.evaluate(() => document.querySelector('#view').innerText))) fail('mauvais code non signalé');
  // 7. Un envoi qui échoue ne reste pas « Envoi en cours » : l'erreur s'affiche et « Réessayer l'envoi » termine
  const E = await mk(true, '', {name:'Nassim'});
  await E.evaluate(c => { courseSave({...c, id:'cours-echec', n:'Cours échec'}); vSync(); }, COURSE);
  await E.evaluate(() => go('ecole', 'video:cours-echec')); await E.waitForTimeout(300);
  G.failBlob = 1; await sweep(E); await idle(E); await E.waitForTimeout(500);
  const ER = await E.evaluate(() => ({busy:!!bibState.busy, sweep:!!bibState.sweep, txt:document.querySelector('#view').innerText, retry:!!document.querySelector('[data-act="bib-retry"]')}));
  if (ER.busy || ER.sweep || !/Échec de l'envoi/.test(ER.txt) || /Envoi en cours/.test(ER.txt) || !ER.retry) fail('échec d\'envoi : ' + JSON.stringify(ER).slice(0, 400));
  await E.click('[data-act="bib-retry"]');
  await E.waitForFunction(() => (P().bibOut || {})['cours-echec'] && !bibState.busy && !bibState.sweep, null, {timeout:15000}).catch(() => fail('Réessayer l\'envoi ne termine pas'));
  if (!G_has(G, 'c/cours-echec.bin')) fail('cours non envoyé après Réessayer');
  // 8. 3.0.1 : GitHub injoignable, ce n'est pas un échec : aucun message, la ligne du cours le dit, et l'envoi part tout seul au retour du réseau
  const N = await mk(true, '', {name:'Nassim'}); let coupe = true; await N.context().route('https://api.github.com/**', rt => coupe ? rt.abort() : rt.fallback());
  await N.evaluate(c => { courseSave({...c, id:'cours-sans-reseau', n:'Cours sans réseau'}); vSync(); bibState.can = null; $('#toast')?.remove(); }, COURSE); await sweep(N); await N.waitForTimeout(150);
  if (await N.locator('#toast').count()) fail('sans réseau, un message interrompt : ' + await N.textContent('#toast'));
  await N.evaluate(() => go('ecole', 'video:cours-sans-reseau')); await N.waitForTimeout(300); { const t = await N.textContent('#view'); if (!/Partira dès que GitHub répond/.test(t) || /Échec/.test(t)) fail('sans réseau, la ligne du cours : ' + t.slice(0, 300)); }
  coupe = false; await N.evaluate(() => dispatchEvent(new Event('online'))); await N.waitForFunction(() => (P().bibOut || {})['cours-sans-reseau'] && !bibState.busy, null, {timeout:15000}).catch(() => fail('le réseau revenu, l\'envoi ne repart pas'));
  if (!G_has(G, 'c/cours-sans-reseau.bin')) fail('cours non envoyé au retour du réseau');
  // 9. Un statut venu d'ailleurs (autre version, fichier retouché) ne casse ni le Dojo ni la page du cours
  await N.evaluate(() => { const v = vidOf('cours-sans-reseau'); vkSet(fkey(v, 0), {st:'inconnu'}); go('ecole', null); }); await N.waitForTimeout(150); if (/souci|erreur/i.test(await N.textContent('#view')) || !await N.locator('.cv-c, .cv-post').count()) fail('statut inconnu : le Dojo casse');
  await N.evaluate(() => go('ecole', 'video:cours-sans-reseau')); await N.waitForTimeout(150); if (!await N.locator('.vrow').count()) fail('statut inconnu : la page du cours casse');
  console.log('commits', G.commitsN);

  console.log(errs.length ? errs.join('\n') : 'biblio OK');
  process.exitCode = errs.length ? 1 : 0; await b.close();
})();
function G_has(G, p){ return G.files.has(p); }
