// 2.123 : les drills du club. Le propriétaire prévoit un drill (jour, heure, mot, fiches d'un cours de la bibliothèque) et le publie,
// chiffré, dans drills.bin ; un ami sans clé le voit dans son Dojo et sur Aujourd'hui, prend le cours d'un toucher, ouvre les fiches,
// les révise en cartes ; « prêt » suit ce qu'il a travaillé. Le propriétaire le modifie puis le retire.
const { chromium, devices } = require('playwright'), { webcrypto:WC } = require('crypto');
const CS = process.env.CS || 'light', OUT = __dirname + '/shots/' + CS + '-DRILL';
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
    await ctx.clock.setSystemTime(new Date('2026-12-19T10:00:00+01:00'));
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


  const COURS = {id:'passage', n:'Art of Outside Passing', a:'Dorian', dur:600, src:'bilibili', bv:'BV17GyWztEkx', lang:'anglais', d:'Un cours.',
    ch:['Posture face à la garde assise', 'Toreando vers le nord-sud', 'Weave depuis headquarters', 'Reverse body lock'].map((n, i) => ({t:i * 90, n, pos:'Garde assise adverse', idee:`Le but de ${n}.`, det:[[`Première étape de ${n}, avec assez de mots`, i * 90 + 5], [`Deuxième étape de ${n}, avec assez de mots`, i * 90 + 20]], err:['Ne recule pas la tête']}))};
  // 1. Le propriétaire : son cours part dans la bibliothèque ; il prévoit un drill de deux fiches
  const A = await mk(true, '', {name:'Nassim'});
  await A.evaluate(async c => { P().name = 'Nassim'; courseSave(c); vSync(); await bibSweep(); }, COURS); await idle(A);
  await A.evaluate(() => go('ecole')); await A.waitForTimeout(400);
  if (!await A.locator('[data-act="dr-new"]').count()) fail('« Prévoir » un drill dans le Dojo');
  await A.click('[data-act="dr-new"]'); await A.waitForTimeout(300);
  await A.fill('#dr-date', '2026-12-20'); await A.fill('#dr-h', '19:30'); await A.fill('#dr-note', 'On enchaîne les deux, 3 rounds');
  await A.click('[data-act="dr-open"][data-v="passage"]'); await A.waitForTimeout(200);
  await A.click('[data-act="dr-pick"][data-k="1"]'); await A.waitForTimeout(150);
  await A.click('[data-act="dr-pick"][data-k="2"]'); await A.waitForTimeout(150);
  if (await A.evaluate(() => CLUBDR.edit.items.length) !== 2 || await A.evaluate(() => CLUBDR.edit.note) !== 'On enchaîne les deux, 3 rounds') fail('fiches et mot gardés : ' + JSON.stringify(await A.evaluate(() => CLUBDR.edit)));
  await ov(A, 'drill-new'); await shot(A, {path:OUT + '-1-prevoir.png', fullPage:true});
  await A.click('[data-act="dr-pub"]'); await A.waitForFunction(() => state.sub?.startsWith('drill:'), null, {timeout:15000}).catch(() => fail('publication du drill'));
  if (!G.files.has('drills.bin')) fail('drills.bin dans le dépôt');
  if (G.files.get('drills.bin') && /Toreando|passage|Nassim/.test(G.files.get('drills.bin').toString('latin1'))) fail('drills.bin lisible en clair');
  const pubTxt = await A.evaluate(() => document.querySelector('#view').innerText);
  if (!/Drill demain à 19 h 30/.test(pubTxt) || !/On enchaîne/.test(pubTxt)) fail('écran du drill : ' + pubTxt.slice(0, 300));

  // 2. Un ami sans clé : le drill est dans son Dojo et sur Aujourd'hui ; il prend le cours et ouvre les fiches
  const F = await mk(false);
  await F.evaluate(() => go('jour')); await F.waitForFunction(() => document.querySelector('.dr-jour'), null, {timeout:15000}).catch(() => fail('Aujourd\'hui : carte du drill'));
  const jt = await F.evaluate(() => document.querySelector('.dr-jour')?.innerText || '');
  if (!/Drill demain à 19 h 30/.test(jt) || !/Toreando vers le nord-sud/.test(jt) || !/0 sur 2/.test(jt)) fail('carte Aujourd\'hui : ' + jt);
  await F.evaluate(() => go('ecole')); await F.waitForTimeout(400);
  if (await F.locator('[data-act="dr-new"]').count()) fail('l\'ami sans clé ne peut pas prévoir');
  if (!/Drills avec le club/.test(await F.evaluate(() => document.querySelector('#view').innerText))) fail('Dojo de l\'ami : section drills');
  await F.click('.dr-li'); await F.waitForTimeout(300);
  if (!await F.locator('[data-act="dr-take"]').count()) fail('l\'ami : « Prendre » le cours qui manque');
  await ov(F, 'drill'); await shot(F, {path:OUT + '-2-ami.png', fullPage:true});
  await F.click('[data-act="dr-take"]'); await F.waitForFunction(() => VIDEOS.some(v => v.bib?.id), null, {timeout:15000}).catch(() => fail('cours pris'));
  await idle(F); await F.waitForTimeout(300);
  const rows = await F.evaluate(() => [...document.querySelectorAll('#view [data-sub^="fiche:"]')].map(b => b.innerText.split('\n')[0]));
  if (rows.join('|') !== 'Toreando vers le nord-sud|Weave depuis headquarters') fail('les deux fiches ouvrables : ' + rows);
  await F.click('#view [data-sub^="fiche:"]'); await F.waitForTimeout(400);
  if (await F.evaluate(() => state.sub) !== 'fiche:' + await F.evaluate(() => VIDEOS[0].id) + ':1') fail('la fiche du drill s\'ouvre : ' + await F.evaluate(() => state.sub));
  // 3. Les cartes du drill : seulement ces deux fiches ; ce qui est travaillé compte
  await F.evaluate(() => go('ecole', 'drill:' + CLUBDR.list[0].id)); await F.waitForTimeout(300);
  await F.click('[data-act="dr-cards"]'); await F.waitForTimeout(300);
  const ck = await F.evaluate(() => ({n:state.cards.items.length, t:state.cards.items.map(x => vidOf(x.vid).ch[x.i].n).sort().join('|')}));
  if (ck.n !== 2 || ck.t !== 'Toreando vers le nord-sud|Weave depuis headquarters') fail('cartes du drill : ' + JSON.stringify(ck));
  for (let j = 0; j < 2; j++) { await F.click('[data-act="cd-show"]'); await F.click('[data-act="cd-grade"][data-v="2"]'); await F.waitForTimeout(100); }
  if (!/Retour au drill/.test(await F.evaluate(() => document.querySelector('#view').innerText))) fail('fin des cartes : retour au drill');
  await F.evaluate(() => { const v = VIDEOS[0]; for (const i of [1, 2]) { const x = vk(fkey(v, i)); x.st = 'cours'; } persist(); go('jour'); }); await F.waitForTimeout(300);
  if (!/Tu es prêt/.test(await F.evaluate(() => document.querySelector('.dr-jour')?.innerText || ''))) fail('« Tu es prêt » quand les fiches sont travaillées');

  // 4. Le propriétaire modifie (une fiche de plus) puis retire le drill ; l'ami ne le voit plus
  await A.click('[data-act="dr-edit"]'); await A.waitForTimeout(300);
  await A.click('[data-act="dr-open"][data-v="passage"]'); await A.click('[data-act="dr-pick"][data-k="3"]'); await A.click('[data-act="dr-pub"]');
  await A.waitForFunction(() => state.sub?.startsWith('drill:') && CLUBDR.list?.[0]?.items.length === 3, null, {timeout:15000}).catch(() => fail('modification'));
  if (await A.evaluate(() => CLUBDR.list.length) !== 1) fail('modifier ne duplique pas');
  await A.click('[data-act="dr-del"]'); await A.click('[data-act="dr-delgo"]'); await A.waitForTimeout(800);
  await F.evaluate(() => drLoad(true)); await F.waitForTimeout(800);
  if (await F.locator('.dr-jour').count()) fail('drill retiré : plus chez l\'ami');

  await b.close();
  console.log(errs.length ? errs.join('\n') : 'drill OK'); process.exitCode = errs.length ? 1 : 0;
})();
