// 2.66 : la bibliothèque entre amis (GitHub simulé). Le propriétaire crée la bibliothèque et partage un cours avec son image ;
// rien n'est lisible en clair dans le dépôt ; un ami sans compte rejoint par le lien d'invitation et prend le cours (fiches + image) ;
// une mise à jour est proposée puis prise ; un mauvais code est refusé ; retirer un cours ; changer le code coupe les anciens liens.
const { chromium, devices } = require('playwright');
const CS = process.env.CS || 'light', OUT = __dirname + '/shots/' + CS + '-B';
const v1 = {v:1, logs:{}, prof:{age:24, height:173, startW:71.4, blockStart:"2026-11-23", weights:{}}, meta:{onboarded:true, hideInstall:true}};
const GH = 'github_pat_' + 'A1b2'.repeat(10), BIB = 'u/tako-biblio';
const COURSE = {id:'mon-cours', n:'Mon cours secret', a:'Coach', dur:120, src:'file', lang:'anglais', d:'Un cours.', ch:[{t:0, n:'Entrée', det:[['Premier détail', 2]]}, {t:30, n:'Passage', det:[['Second détail', 31]]}]};
(async () => {
  const b = await chromium.launch(), errs = [], fail = m => errs.push('FAIL ' + m);
  const cors = {'Access-Control-Allow-Origin':'*', 'Access-Control-Allow-Headers':'*', 'Access-Control-Allow-Methods':'GET,POST,PUT,PATCH,DELETE,OPTIONS'};
  /* Le dépôt : des fichiers, des commits (head), et l'API git (blobs, arbres, commits, ref) */
  const G = {files:new Map(), head:null, n:0, blobs:new Map(), trees:new Map(), commits:new Map(), commitsN:0};
  const sha = () => 'x' + (++G.n);
  const commitFiles = m => { const t = sha(); G.trees.set(t, new Map(m)); const c = sha(); G.commits.set(c, t); G.head = c; G.files = new Map(m); G.commitsN++; };
  const route = async (rt, owner) => {
    const r = rt.request(), u = new URL(r.url()), json = (o, st = 200) => rt.fulfill({status:st, headers:{...cors, 'content-type':'application/json'}, body:JSON.stringify(o)});
    if (r.method() === 'OPTIONS') return rt.fulfill({status:204, headers:cors});
    if (u.hostname === 'raw.githubusercontent.com') { const p = u.pathname.replace(`/${BIB}/main/`, ''), f = G.files.get(p);
      return f ? rt.fulfill({status:200, headers:{...cors, 'content-type':'application/octet-stream'}, body:f}) : rt.fulfill({status:404, headers:cors, body:'404'}); }
    if (!owner || r.headers()['authorization'] !== 'Bearer ' + GH) return json({message:'Bad credentials'}, 401);
    const path = u.pathname.replace('/repos/' + BIB, ''), body = () => JSON.parse(r.postData() || '{}');
    if (!u.pathname.startsWith('/repos/' + BIB)) return json({message:'Not Found'}, 404);
    if (path === '') return json({private:false, permissions:{push:true}});
    let m = path.match(/^\/contents\/(.+)$/);
    if (m && r.method() === 'GET') { const f = G.files.get(m[1]); if (!f) return json({message:'Not Found'}, 404);
      return /raw/.test(r.headers()['accept'] || '') ? rt.fulfill({status:200, headers:{...cors, 'content-type':'application/octet-stream'}, body:f}) : json({sha:'f' + m[1]}); }
    if (m && r.method() === 'PUT') { const nm = new Map(G.files); nm.set(m[1], Buffer.from(body().content, 'base64')); commitFiles(nm); return json({}, 201); }
    if (path === '/git/ref/heads/main') return G.head ? json({object:{sha:G.head}}) : json({message:'Git Repository is empty.'}, 409);
    m = path.match(/^\/git\/commits\/(\w+)$/); if (m) return json({tree:{sha:G.commits.get(m[1])}});
    if (path === '/git/trees/main') return json({tree:[...G.files.keys()].map(p => ({path:p, type:'blob'}))});
    if (path === '/git/blobs') { const s = sha(); G.blobs.set(s, Buffer.from(body().content, 'base64')); return json({sha:s}, 201); }
    if (path === '/git/trees') { const o = body(), t = new Map(G.trees.get(o.base_tree)); for (const e of o.tree) { if (e.sha === null) { if (!t.has(e.path)) return json({message:'path not found'}, 422); t.delete(e.path); } else t.set(e.path, G.blobs.get(e.sha)); }
      const s = sha(); G.trees.set(s, t); return json({sha:s}, 201); }
    if (path === '/git/commits') { const o = body(), s = sha(); G.commits.set(s, o.tree); G.parent = G.parent || {}; G.parent[s] = o.parents[0]; return json({sha:s}, 201); }
    if (path === '/git/refs/heads/main' && r.method() === 'PATCH') { const s = body().sha; if (G.parent[s] !== G.head) return json({message:'Update is not a fast forward'}, 422);
      G.head = s; G.files = new Map(G.trees.get(G.commits.get(s))); G.commitsN++; return json({object:{sha:s}}); }
    return json({message:'Not Found'}, 404);
  };
  const mk = async (owner, hash = '') => {
    const ctx = await b.newContext({ ...devices['iPhone 13'], viewport:{width:390,height:844}, deviceScaleFactor:1, colorScheme:CS, serviceWorkers:'block', timezoneId:'Europe/Paris' });
    await ctx.addInitScript(`sessionStorage.setItem('kz-intro','1'); if (!sessionStorage.getItem('i')) { sessionStorage.setItem('i','1'); localStorage.setItem('kuzushi.v1', ${JSON.stringify(JSON.stringify(v1))});
      ${owner ? `localStorage.setItem('kuzushi.ghclaude', ${JSON.stringify(JSON.stringify({repo:'u/kuzushi-fiches', token:GH}))});` : ''} }`);
    await ctx.route('https://api.github.com/**', rt => route(rt, owner)); await ctx.route('https://raw.githubusercontent.com/**', rt => route(rt, owner));
    const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error' && !/40\d|Failed to load resource|ERR_FAILED/.test(m.text())) errs.push(m.text()); });
    await p.goto((process.env.BASE || 'http://localhost:8791') + '/' + hash); await p.waitForTimeout(700);
    await p.evaluate(() => { if (typeof BGX !== 'undefined') BGX.hold = true; });
    return p;
  };
  const ov = async (p, n) => { const sw = await p.evaluate(() => document.documentElement.scrollWidth); if (sw > 390) errs.push('OVERFLOW ' + n); };
  const shot = async (p, o) => { try { await p.screenshot({...o, timeout:15000}); } catch { console.log('capture ignorée'); } };
  const idle = p => p.waitForFunction(() => !bibState.busy, null, {timeout:30000}).catch(() => fail('opération de la bibliothèque jamais finie'));

  // 1. Le propriétaire : un cours avec une image, puis la bibliothèque créée
  const A = await mk(true);
  await A.evaluate(async c => { courseSave(c); vSync(); await VDB.put(fkey(vidOf(c.id), 0), new Blob([new Uint8Array(3000).fill(9)], {type:'image/jpeg'}), 'cap'); }, COURSE);
  await A.evaluate(() => go('ecole', null)); await A.waitForTimeout(300);
  if (!await A.locator('[data-sub="biblio"]').count()) fail('entrée « Bibliothèque » dans l\'École');
  await A.click('[data-sub="biblio"]'); await A.waitForTimeout(300);
  if (await A.inputValue('#bib-repo') !== 'u/tako-biblio') fail('dépôt proposé : ' + await A.inputValue('#bib-repo'));
  await A.click('[data-act="bib-create"]'); await idle(A); await A.waitForTimeout(300);
  const code = await A.evaluate(() => bibCfg().code);
  if (!code || !G_has(G, 'club.json') || !G_has(G, 'index.bin')) fail('bibliothèque créée : ' + JSON.stringify({code, f:[...G.files.keys()]}));
  // 2. Partager : le prénom est demandé une fois, puis le cours part avec son image, chiffré
  await A.click('[data-act="bib-share"][data-k="mon-cours"]'); await A.waitForSelector('#bib-name');
  await A.fill('#bib-name', 'Nassim'); await A.click('[data-act="bib-name"]'); await idle(A); await A.waitForTimeout(400);
  const keys = [...G.files.keys()].sort(); console.log('dépôt', keys.join(' '));
  if (!G_has(G, 'c/mon-cours.bin') || !G_has(G, 'c/mon-cours/0.bin') || G_has(G, 'c/mon-cours/1.bin')) fail('fichiers du cours partagé');
  const plain = [...G.files.values()].some(f => /secret|Nassim|Premier/.test(f.toString('latin1'))); if (plain) fail('du texte en clair dans le dépôt');
  { const own = await A.evaluate(() => document.querySelector('.bib-l')?.innerText || ''); if (!/Mon cours secret/.test(own) || !/Le tien/.test(own) || /Prendre/.test(own)) fail('cours partagé dans la liste du propriétaire : ' + own); }
  await shot(A, {path:OUT + '1-proprio.png', fullPage:true}); await ov(A, 'propriétaire');
  const link = await A.evaluate(() => bibLink()); if (!/#club=u\/tako-biblio:/.test(link)) fail('lien d\'invitation : ' + link);

  // 3. Un ami, sans clé GitHub : un mauvais code est refusé, le bon lien ouvre la bibliothèque, il prend le cours
  const W = await mk(false, '#club=u/tako-biblio:mauvaiscode12345'); await W.waitForTimeout(1200);
  if (!/ne correspond pas/.test(await W.evaluate(() => document.querySelector('#view').innerText))) fail('mauvais code non signalé');
  const F = await mk(false, '#club=u/tako-biblio:' + code); await F.waitForTimeout(1200);
  // ouvert dans Safari (pas l'app de l'écran d'accueil) : on explique comment le coller dans l'app, lien prêt à copier
  if (!/Coller le lien d'invitation/.test(await F.evaluate(() => document.querySelector('.sheet')?.innerText || '')) || !await F.locator('[data-act="bib-copy"]').count()) fail('explication du lien ouvert dans Safari');
  await F.evaluate(() => closeSheet());
  const F1 = await F.evaluate(() => ({sub:state.sub, hash:location.hash, txt:document.querySelector('#view').innerText}));
  if (F1.sub !== 'biblio' || F1.hash || !/Mon cours secret/.test(F1.txt) || !/Partagé par Nassim/.test(F1.txt)) fail('ami : bibliothèque ouverte par le lien ' + JSON.stringify(F1).slice(0, 300));
  if (/Partager un de tes cours|Changer le code/.test(F1.txt)) fail('ami sans clé : pas de partage ni de changement de code');
  await shot(F, {path:OUT + '2-ami.png'}); await ov(F, 'ami');
  await F.click('[data-act="bib-take"][data-k="mon-cours"]'); await idle(F); await F.waitForTimeout(300);
  const T = await F.evaluate(async () => { const v = vidOf('mon-cours'), b0 = v && await VDB.get(fkey(v, 0), 'cap'); return {n:v?.n, nf:v?.ch.length, bib:v?.bib, img:b0?.size || 0, d:v?.ch[1]?.det?.[0]?.[0]}; });
  console.log('pris', JSON.stringify(T));
  if (T.n !== 'Mon cours secret' || T.nf !== 2 || T.img !== 3000 || T.bib?.from !== 'Nassim' || T.d !== 'Second détail') fail('cours pris chez l\'ami : ' + JSON.stringify(T));
  if (!/Pris/.test(await F.evaluate(() => document.querySelector('.bib-l')?.innerText || ''))) fail('bouton « Pris »');

  // 4. Le propriétaire met le cours à jour ; l'ami le voit et la prend, sa note suit
  await F.evaluate(() => { vkSet('mon-cours/passage', {note:'ma note'}); persist(); });
  await A.evaluate(() => { const v = vidOf('mon-cours'); courseSave({...v, ch:v.ch.map((c, i) => i ? {...c, det:[['Second détail, corrigé', 31]]} : c)}, v); });
  await A.evaluate(() => bibShare('mon-cours')); await idle(A);
  await F.evaluate(() => { bibState.list = null; go('ecole', 'video:mon-cours'); }); await F.evaluate(() => bibLoad(true)); await F.waitForTimeout(500); await F.evaluate(() => render()); await F.waitForTimeout(200);
  if (!await F.locator('.note [data-act="bib-take"]').count()) fail('nouvelle version annoncée sur la page du cours');
  await F.click('.note [data-act="bib-take"]'); await idle(F); await F.waitForTimeout(300);
  const U = await F.evaluate(() => ({d:vidOf('mon-cours').ch[1].det[0][0], note:vk('mon-cours/passage').note, n:VIDEOS.filter(v => v.id === 'mon-cours').length}));
  if (U.d !== 'Second détail, corrigé' || U.note !== 'ma note' || U.n !== 1) fail('mise à jour prise : ' + JSON.stringify(U));

  // 5. Retirer le cours : la liste est vide, les fichiers partis ; l'ami garde le sien
  await A.evaluate(() => go('ecole', 'biblio')); await A.waitForTimeout(200);
  await A.click('[data-act="bib-unshare"][data-k="mon-cours"]'); await idle(A); await A.waitForTimeout(300);
  if ([...G.files.keys()].some(k => k.startsWith('c/'))) fail('fichiers du cours retiré restés : ' + [...G.files.keys()]);

  // 6. Changer le code : l'ancien lien ne lit plus, le nouveau oui
  await A.click('[data-act="bib-rotate-ask"]'); await A.click('[data-act="bib-rotate"]'); await idle(A); await A.waitForTimeout(300);
  const code2 = await A.evaluate(() => bibCfg().code); if (!code2 || code2 === code) fail('nouveau code');
  await F.evaluate(() => { bibState.key = null; bibState.list = null; bibState.err = null; go('ecole', 'biblio'); }); await F.waitForTimeout(1500);
  if (!/ne correspond pas/.test(await F.evaluate(() => document.querySelector('#view').innerText))) fail('ancien code encore accepté après le changement');
  await F.evaluate(c => bibJoin('https://x/#club=u/tako-biblio:' + c), code2); await F.waitForTimeout(1500);
  const F6 = await F.evaluate(() => ({err:bibState.err, list:bibState.list}));
  if (F6.err || !Array.isArray(F6.list)) fail('nouveau lien : ' + JSON.stringify(F6));
  if (!(await F.evaluate(() => vidOf('mon-cours')?.n))) fail('l\'ami a perdu son cours');
  console.log('commits', G.commitsN);

  console.log(errs.length ? errs.join('\n') : 'biblio OK');
  process.exitCode = errs.length ? 1 : 0; await b.close();
})();
function G_has(G, p){ return G.files.has(p); }
