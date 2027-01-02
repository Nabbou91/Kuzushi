// 6.5 : le téléphone et le PC disent la même chose, sans bouton. Un faux GitHub partagé par deux navigateurs, et tout ce qui pourrait perdre des données :
// des changements en même temps, une suppression, un appareil resté fermé, une mémoire vidée, une version plus ancienne.
const { chromium, devices } = require('./pw');
const CS = process.env.CS || 'light', OUT = __dirname + '/shots/' + CS + '-SY-', GH = 'github_pat_' + 'A1b2'.repeat(10), REPO = 'Nabbou91/kuzushi-fiches', URL_ = (process.env.BASE || 'http://localhost:8791') + '/';
const cours = (id, n) => ({id, n, a:'Coach', src:'youtube', yt:'AbCdEfGhIjK', dur:100, d:'', ch:[{t:0, n:'Entrée', idee:'Entrer.', det:[['Un', 2]]}]});
const etat = (p = {}) => ({v:1, logs:{}, prof:{name:'Léa', age:24, height:173, startW:71.4, weights:{}, ...p}, meta:{onboarded:true, hideInstall:true, neuf:'9'}});
(async () => {
  const b = await chromium.launch(), errs = [], fail = m => errs.push('FAIL ' + m), cors = {'Access-Control-Allow-Origin':'*', 'Access-Control-Allow-Headers':'*', 'Access-Control-Allow-Methods':'*'};
  const G = {b:new Map(), t:new Map(), c:new Map(), r:new Map(), n:0, envois:0, net:true};
  const github = async route => { const r = route.request(), u = new URL(r.url()), path = decodeURIComponent(u.pathname).replace('/repos/' + REPO, ''), M = r.method(), json = (o, st = 200) => route.fulfill({status:st, headers:{...cors, 'content-type':'application/json'}, body:JSON.stringify(o)}); if (M === 'OPTIONS') return route.fulfill({status:204, headers:cors}); if (!G.net) return route.abort();
    const o = r.postData() ? JSON.parse(r.postData()) : null, sha = x => x + ++G.n;
    if (path === '/git/blobs') { const s = sha('b'); G.b.set(s, Buffer.from(o.content, 'base64')); return json({sha:s}, 201); }
    if (path === '/git/trees') { if (o.base_tree || o.tree.some(f => !G.b.has(f.sha))) return json({message:'tree'}, 422); const s = sha('t'); G.t.set(s, o.tree); return json({sha:s}, 201); }
    if (path === '/git/commits') { if (o.parents.length) fail('un commit avec un passé : le dépôt grossirait'); const s = sha('c'); G.c.set(s, o.tree); return json({sha:s}, 201); }
    if (path === '/git/refs') { if (G.r.has(o.ref)) return json({message:'Reference already exists'}, 422); G.r.set(o.ref, o.sha); G.envois++; return json({}, 201); }
    let m = path.match(/^\/git\/refs\/(heads\/.+)$/); if (m) { const k = 'refs/' + m[1]; if (!G.r.has(k)) return json({message:'Reference does not exist'}, 422); if (M === 'DELETE') { G.r.delete(k); return route.fulfill({status:204, headers:cors}); } G.r.set(k, o.sha); G.envois++; return json({}); }
    m = path.match(/^\/git\/matching-refs\/(.+)$/); if (m) return json([...G.r].filter(([k]) => k.startsWith('refs/' + m[1])).map(([ref, s]) => ({ref, object:{sha:s}})));
    m = path.match(/^\/contents\/(.+)$/); if (m && u.searchParams.get('ref')) { const s = G.r.get('refs/heads/' + u.searchParams.get('ref')), f = s && G.t.get(G.c.get(s)).find(x => x.path === m[1]); return f ? route.fulfill({status:200, headers:{...cors, 'content-type':'application/vnd.github.raw+json'}, body:G.b.get(f.sha)}) : json({message:'Not Found'}, 404); }
    return json({message:'Not Found'}, 404); };
  const ouvre = async (nom, opt, e, cle) => { const ctx = await b.newContext({...opt, deviceScaleFactor:1, colorScheme:CS, serviceWorkers:'block', timezoneId:'Europe/Paris'}); await ctx.route('https://api.github.com/**', github); await ctx.route(/ytimg|youtube/, r => r.abort());
    await ctx.addInitScript(`window.SYMS = 120; window.SYTOUR = 400; window.GHPOLL = 1e7; if (location.protocol !== 'about:') { sessionStorage.setItem('kz-intro','1'); if (!localStorage.getItem('deja')) { localStorage.setItem('deja','1'); ${e ? `localStorage.setItem('kuzushi.v1', ${JSON.stringify(JSON.stringify(e))});` : ''} ${cle ? `localStorage.setItem('kuzushi.ghclaude', ${JSON.stringify(JSON.stringify({repo:REPO, token:GH}))});` : ''} }}`);
    const p = await ctx.newPage(); p.on('pageerror', x => errs.push(nom + ' : ' + x.message)); p.nom = nom; p.J = (f, a) => p.evaluate(f, a); p.pret = () => p.waitForFunction(() => typeof SY !== 'undefined' && CS.ready && document.querySelector('.tabbar')); return p; };
  const attend = async (p, f, mot, a) => { try { await p.waitForFunction(f, a, {timeout:9000, polling:60}); return true; } catch { fail(`${p.nom} : ${mot}`); return false; } };
  const main = p => p.J(() => document.dispatchEvent(new Event('pointerdown'))); /* une personne est là */

  const tel = await ouvre('téléphone', {...devices['iPhone 13'], viewport:{width:393, height:793}}, etat(), true); await tel.goto(URL_); await tel.pret();
  await tel.J(c => { P().courses = [c]; putLog({kind:sessions('combat')[0].id, date:addDays(today(), -1), done:true, minutes:60, rpe:7}); P().weights[today()] = 72.3; const s = sessions('salle')[0]; delete DB.sessions[s.id]; DB.order = DB.order.filter(x => x !== s.id); for (const d in DB.week) DB.week[d] = DB.week[d].filter(x => x !== s.id); window.__ote = s.id; persist(); flush(); vSync(); }, cours('a1', 'Cours du téléphone')); const ote = await tel.J(() => __ote);
  await tel.J(() => go('profil', 'appareils')); await tel.waitForTimeout(200); await tel.screenshot({path:OUT + 'tel-0.png'}); if (!/Copier le lien/.test(await tel.J(() => view().textContent))) fail('la page n\'explique pas comment brancher');
  await tel.click('[data-act="ap-lien"]'); const lien = await tel.J(() => bkLink()); if (!/#cle=/.test(lien)) fail('pas de lien'); await attend(tel, () => SY.c.br === 1 && !SY.c.reste, 'rien n\'est parti');
  if ([...G.b.values()].some(x => /weights|Cours du|logs/.test(x.toString('latin1')))) fail('des données partent en clair');

  // 1. le PC, avec des données à lui : il prend tout, garde ce que lui seul avait vécu, oublie ses réglages de départ
  const pc = await ouvre('PC', {viewport:{width:1280, height:800}}, etat({age:40}), false); await pc.goto(URL_); await pc.pret();
  await pc.J(c => { P().courses = [c]; P().weights['2026-01-05'] = 75; persist(); flush(); vSync(); }, cours('b2', 'Cours du PC')); await pc.goto('about:blank'); await pc.goto(lien.replace(/^https?:\/\/[^/]+\//, URL_)); await pc.pret();
  await attend(pc, () => P().weights[today()] === 72.3 && P().courses.length === 2, 'le PC n\'a pas tout pris'); const R = await pc.J(o => ({age:P().age, ote:!!DB.sessions[o], week:JSON.stringify(DB.week), vieux:P().weights['2026-01-05'], logs:Object.keys(DB.logs).length}), ote); if (R.age !== 24 || R.ote || R.vieux !== 75 || !R.logs || R.week !== await tel.J(() => JSON.stringify(DB.week))) fail('le branchement ' + JSON.stringify(R));
  await attend(tel, () => P().courses.length === 2 && P().weights['2026-01-05'] === 75, 'le téléphone ne reçoit pas ce que le PC avait'); if (await pc.J(() => (FL.liste().then(L => L.filter(z => /^avant/.test(z.k)).length))) < 1) fail('pas de copie avant de brancher');

  // 2. dans les deux sens, sans rien toucher, et en même temps
  await main(tel); await main(pc); await tel.J(() => { P().weights[today()] = 71.9; persist(); flush(); }); await pc.J(() => { vkSet('a1/entree', {seen:today(), st:'cours'}); flush(); });
  await attend(pc, () => P().weights[today()] === 71.9, 'le PC ne suit pas la pesée'); await attend(tel, () => P().vk?.['a1/entree']?.st === 'cours', 'le téléphone ne suit pas la fiche'); if (await pc.J(() => vk('a1/entree').st) !== 'cours') fail('le PC a perdu sa fiche');
  // une chose effacée ne revient pas
  await main(pc); await pc.J(() => { delete P().weights['2026-01-05']; P().courses = P().courses.filter(c => c.id !== 'b2'); persist(); flush(); }); await attend(tel, () => P().weights['2026-01-05'] === undefined && P().courses.length === 1, 'une suppression ne suit pas');
  // ce qui arrive se voit et s'annule
  const H = await tel.J(() => hiListe().then(L => L.filter(h => /^Reçu de ton PC/.test(h.n || '')).length)); if (!H) fail('ce qui arrive ne se voit pas dans « Ce qui a changé »');
  // un cours ajouté sur l'un arrive avec les images que la Bibliothèque en garde
  await pc.J(() => { bibKeyGet = async () => 1; bibGet = async () => new Uint8Array(4); bibDec = async () => new TextEncoder().encode('{"img":[0]}'); }); await main(tel); await tel.J(c => { P().courses = [...P().courses, c]; (P().bibOut ||= {}).c3 = {id:'c3', sig:''}; persist(); flush(); vSync(); }, cours('c3', 'Un cours de plus'));
  { let ok = false; for (let i = 0; i < 60 && !ok; i++) { await pc.waitForTimeout(100); ok = await pc.J(async () => (await VDB.keys('cap')).includes('c3/entree')); } if (!ok) fail('les images du cours n\'arrivent pas'); } await main(tel); await tel.J(() => { P().courses = P().courses.filter(c => c.id !== 'c3'); delete P().bibOut.c3; persist(); flush(); vSync(); }); await attend(pc, () => !P().courses.some(c => c.id === 'c3'), 'le cours retiré reste');
  // 3. au calme : plus rien ne part
  await tel.waitForTimeout(900); const e0 = G.envois; await tel.waitForTimeout(1500); if (G.envois !== e0) fail(`les deux appareils se répondent sans fin (${G.envois - e0} envois)`);

  // 4. le PC fermé ; le téléphone corrige ; le PC, en s'ouvrant, compte tout seul un cours : la correction de la personne l'emporte
  const k = await pc.J(() => Object.keys(DB.logs)[0]); await pc.goto('about:blank'); await main(tel); await tel.J(k => { delete DB.logs[k]; persist(); flush(); }, k); await attend(tel, () => !SY.c.reste && !SY.envoi, 'la correction n\'est pas partie');
  G.net = false; await pc.goto(URL_); await pc.pret(); await pc.waitForFunction(() => SY.pret); await pc.J(k => { SY.touche = 0; DB.logs[k] = {...DB.logs[k], auto:true, minutes:90}; persist(); flush(); }, k); G.net = true; await attend(pc, k => !DB.logs[k], 'ce que Tako a noté seul efface la correction', k); if (await tel.J(k => !!DB.logs[k], k)) fail('la correction a été perdue sur le téléphone');
  // sans réseau, rien ne se perd
  G.net = false; await main(pc); await pc.J(() => { P().weights['2026-02-02'] = 70.5; persist(); flush(); }); await pc.waitForTimeout(300); await pc.goto('about:blank'); await pc.goto(URL_); await pc.pret(); G.net = true; await attend(tel, () => P().weights['2026-02-02'] === 70.5, 'un changement fait sans réseau se perd');

  // 5. la mémoire du PC se vide (ses données, pas ses réglages) : il ne fait rien effacer, il reprend tout
  await tel.J(() => { for (let i = 1; i <= 60; i++) P().weights[addDays('2025-06-01', i)] = 70 + i / 100; document.dispatchEvent(new Event('pointerdown')); persist(); flush(); }); await attend(pc, () => Object.keys(P().weights).length > 60, 'soixante pesées'); await pc.waitForTimeout(400); await pc.goto('about:blank');
  await pc.goto(URL_ + 'manifest.json'); await pc.evaluate(e => { localStorage.setItem('kuzushi.v1', e); }, JSON.stringify(etat())); await pc.goto(URL_); await pc.pret(); await attend(pc, () => Object.keys(P().weights).length > 60, 'la mémoire vidée n\'est pas reprise'); await tel.waitForTimeout(900); if (await tel.J(() => Object.keys(P().weights).length) < 60) fail('une mémoire vidée a effacé le téléphone');

  // 6. une version plus récente : l'autre attend d'être à jour
  await tel.J(() => { const f = syFerme; syFerme = o => f(o?.ver ? {...o, ver:'99.0.0'} : o); document.dispatchEvent(new Event('pointerdown')); P().weights[today()] = 60; persist(); flush(); }); await attend(pc, () => SY.att === 'iPhone', 'une version plus récente n\'est pas attendue'); if (await pc.J(() => P().weights[today()]) === 60) fail('données d\'une version plus récente prises');
  await pc.J(() => go('profil', 'appareils')); await pc.waitForTimeout(200); if (!/Mets-le à jour ici/.test(await pc.J(() => view().textContent.replace(/\s/g, ' ')))) fail('la page ne dit pas qu\'il faut mettre à jour'); await pc.screenshot({path:OUT + 'pc.png'}); await tel.J(() => { go('profil', 'appareils'); }); await tel.waitForTimeout(200); await tel.screenshot({path:OUT + 'tel-1.png'});
  // 7. arrêter : les données restent, la branche part
  const n = G.r.size; await pc.J(() => syArrete()); await pc.waitForTimeout(300); if (G.r.size !== n - 1 || await pc.J(() => !!SY.c || P().courses.length !== 1)) fail('arrêter');
  await b.close(); errs.forEach(e => console.log(e)); console.log(errs.length ? 'ECHEC' : 'synchro OK'); process.exitCode = errs.length ? 1 : 0;
})();
