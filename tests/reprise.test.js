// 2.56.6 — coupure réseau pendant l'analyse : reprise toute seule (sans « Réessayer »), sans perdre les demandes en cours ;
// rien au-delà de la fin de la vidéo ; passage presque vide réécouté ; « Refaire l'analyse » ne remplace pas un cours plus riche
const { chromium, devices } = require('playwright');
const G = require('./gmock');
const CS = process.env.CS || 'light';
const v1 = {v:1, logs:{}, prof:{age:24, height:173, startW:71.4, blockStart:"2026-11-23", weights:{}}, meta:{onboarded:true, hideInstall:true}};
const KEY = 'AQ.Ab8TEST' + 'x'.repeat(20) + '-' + 'y'.repeat(20) + '_z';
/* Un cours de 10 min : une phrase toutes les 10 s ; l'écoute renvoie aussi des phrases « après la fin » (inventées) */
const ALL = Array.from({length:60}, (_, i) => ({s:5 + i * 10, dit:`Drive the knee number ${i} across his hip`}));
const AFTER = [{s:640, dit:'Thanks for watching number 98'}, {s:700, dit:'Subscribe to the channel number 99'}];
(async () => {
  const b = await chromium.launch(), errs = [], fail = m => errs.push('FAIL ' + m);
  const ctx = await b.newContext({ ...devices['iPhone 13'], viewport:{width:390,height:844}, deviceScaleFactor:1, colorScheme:CS, serviceWorkers:'block', timezoneId:'Europe/Paris' });
  await ctx.addInitScript(`window.GRETRY = 400; sessionStorage.setItem('kz-intro','1'); localStorage.setItem('kuzushi.gemseul','1'); if (!sessionStorage.getItem('i')) { sessionStorage.setItem('i','1'); localStorage.setItem('kuzushi.v1', ${JSON.stringify(JSON.stringify(v1))}); localStorage.setItem('kuzushi.gemini', '${KEY}'); }`);
  await ctx.addInitScript(`window.YT = {Player: class { constructor(h, o){ const d = document.createElement('div'); h.replaceWith(d); setTimeout(() => o.events.onReady(), 50); } getDuration(){ return 600; } getVideoData(){ return {title:'Coupure', author:'Test'}; } getCurrentTime(){ return 0; } seekTo(){} playVideo(){} pauseVideo(){} getPlayerState(){ return -1; } setPlaybackRate(){} }};`);
  const M = {n:0, down:false, cut:0, res:{}, posts:0};
  const cors = {'Access-Control-Allow-Origin':'*', 'Access-Control-Allow-Headers':'*', 'Access-Control-Allow-Methods':'GET,POST,OPTIONS'};
  const json = (route, o, st = 200) => route.fulfill({status:st, headers:{...cors, 'content-type':'application/json'}, body:JSON.stringify(o)});
  const out = o => [{type:'model_output', content:[{type:'text', text:JSON.stringify(o)}]}];
  await ctx.route('https://generativelanguage.googleapis.com/**', async route => {
    const r = route.request(); if (r.method() === 'OPTIONS') return route.fulfill({status:204, headers:cors});
    if (M.down) { M.cut++; return route.abort('internetdisconnected'); }
    /* relève d'une demande : finie seulement à la seconde relève */
    if (r.method() === 'GET') { const id = r.url().split('/').pop(), x = M.res[id]; if (!x) return json(route, {error:{message:'?'}}, 404);
      x.polls = (x.polls || 0) + 1; return json(route, x.polls < 2 ? {id, status:'in_progress'} : {id, status:'completed', steps:out(x.o)}); }
    M.posts++;
    const body = JSON.parse(r.postData()), v = body.input[0], txt = body.input.find(x => x.type === 'text').text;
    const a0 = parseInt(v.processing?.start_offset ?? 0), b0 = v.processing?.end_offset != null ? parseInt(v.processing.end_offset) : 1e9;
    let o;
    if (G.isListen(txt)) o = {lignes:[...ALL, ...AFTER].filter(l => l.s >= a0 && l.s <= Math.max(b0, a0 + 300) + 120)};
    else if (G.isTrad(txt)) o = G.trad(txt, d => ({fr:'Pousse : ' + d}));
    else if (G.isLook(txt)) o = {vu:[{s:120, texte:'genou au sol'}, {s:690, texte:'écran de fin'}]};
    else if (/Tu fais des fiches/.test(txt)) o = {n:'Coupure', a:'Test', ch:[{t:0, n:'Le genou', l:[{r:'etape', texte:'Pousse : ' + ALL[0].dit, ids:'L0'}, {r:'etape', texte:'Pousse : ' + ALL[1].dit, ids:'L1'}]}, {t:900, n:'Après la fin', l:[{r:'etape', texte:'Pousse : ' + ALL[40].dit, ids:'L40'}]}]};
    else if (/coach de grappling/.test(txt)) o = {pb:[]};
    else if (/questions de contrôle/.test(txt)) o = {q:[]};
    else return json(route, {error:{message:'?'}}, 400);
    const id = 'r' + (++M.n); M.res[id] = {o}; return json(route, {id, status:'in_progress'});
  });
  const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error' && !/Failed to load|ERR_INTERNET_DISCONNECTED/.test(m.text())) errs.push(m.text()); });
  await p.goto((process.env.BASE || 'http://localhost:8791') + '/'); await p.waitForTimeout(800);

  // ---- 1. Coupure pendant l'écoute : des demandes tournent chez Google, le réseau tombe ----
  await p.evaluate(() => gNew("https://youtu.be/coupure0001"));
  await p.waitForFunction(() => Object.values(gJob()?.req || {}).some(q => q.st === 'run'), null, {timeout:30000}).catch(() => fail('aucune demande lancée'));
  M.down = true;
  await p.waitForFunction(() => gState.wait, null, {timeout:20000}).catch(() => fail('pas d\'attente de reprise après la coupure'));
  await p.waitForFunction(() => gState.rn >= 2, null, {timeout:20000}).catch(() => fail('pas de reprise automatique pendant la coupure'));
  const C = await p.evaluate(() => { go('ecole', 'analyse'); return {err:gState.err, wait:!!gState.wait, txt:document.querySelector('.ga-wait')?.innerText || '', retry:!!document.querySelector('[data-act="g-retry"]'), errP:!!document.querySelector('.ga-err'),
    lost:Object.entries(gJob().req).filter(([, q]) => q.st === 'err' || q.fails).map(([k]) => k)}; });
  console.log('coupure', JSON.stringify(C), 'demandes bloquées', M.cut);
  if (C.err || !C.wait || C.errP) fail('une coupure ne doit pas s\'afficher comme une erreur ' + JSON.stringify(C));
  if (!/reprend toute seule/.test(C.txt)) fail('message de reprise : ' + C.txt);
  if (C.lost.length) fail('demandes notées ratées pendant la coupure : ' + C.lost.join(' '));
  await p.screenshot({path:__dirname + '/shots/' + CS + '-R0-coupure.png'});
  // le réseau revient : l'analyse repart toute seule (événement « online »), sans rien toucher
  M.down = false; await p.evaluate(() => { window.GRETRY = 60000; dispatchEvent(new Event('online')); });
  await p.waitForFunction(() => !gJob(), null, {timeout:150000}).catch(async () => fail('analyse jamais finie après la coupure ' + JSON.stringify(await p.evaluate(() => ({err:gState.err, wait:gState.wait, req:gJob()?.req}))).slice(0, 800)));
  const D = await p.evaluate(async () => { const c = P().courses.find(x => x.yt === 'coupure0001'), raw = await VDB.get(c.id, 'raw');
    return {ch:c?.ch.map(f => [f.n, f.t]), dur:c?.dur, maxS:Math.max(...raw.rap.lignes.map(x => x.s)), vu:raw.rap.vu.map(x => x.s), n:raw.rap.lignes.length}; });
  console.log('après coupure', JSON.stringify(D));
  // ---- 2. Rien au-delà de la fin réelle de la vidéo ----
  if (D.maxS > 602 || D.n < 58) fail('phrases après la fin de la vidéo ou phrases perdues ' + JSON.stringify(D));
  if (D.vu.some(s => s > 602)) fail('image après la fin gardée ' + JSON.stringify(D.vu));
  if (D.ch.some(([, t]) => t > 600)) fail('fiche placée après la fin ' + JSON.stringify(D.ch));
  const U = await p.evaluate(() => gCut({dur:600, tr:[{s:590, st:'ok'}, {s:602, st:'ok'}, {s:640, st:'ok'}], trN:{ok:3, all:3}, rvu:[{s:10}, {s:700}], apL:[{s:599}, {s:650}]}));
  if (U.tr.length !== 2 || U.trN.all !== 2 || U.rvu.length !== 1 || U.apL.length !== 1) fail('gCut ' + JSON.stringify(U));

  // ---- 3. Passage presque vide : réécouté en entier ----
  const H = await p.evaluate(() => { const L = s => s.map(x => ({s:x, dit:`Pull the collar number ${x} with both hands`}));
    const few = L([60, 130, 200, 270]), many = L(Array.from({length:25}, (_, i) => 5 + i * 12));
    const J = s => ({dur:900, tx:{a:{0:s, 1:s}, b:{0:s, 1:s}, x:{}}});
    return {few:gHoles(J(few), 0), many:gHoles(J(many), 0)}; });
  console.log('presque vide', JSON.stringify(H));
  if (!H.few.some(([a, b]) => a === 0 && b === 300)) fail('passage presque vide non réécouté ' + JSON.stringify(H.few));
  if (H.many.length) fail('passage normal réécouté pour rien ' + JSON.stringify(H.many));

  // ---- 4. « Refaire l'analyse » ne remplace pas un cours plus riche ----
  const R = await p.evaluate(async () => {
    const mk = (n, id) => courseParse(JSON.stringify({kuzushi:'cours', n:'Passer la garde assise', a:'T', dur:600, ch:Array.from({length:n}, (_, i) => ({t:i * 20, n:'Fiche ' + i, det:[['Pousse le genou ' + i, i * 20 + 1]]}))})).course;
    const blob = new Blob(['video'], {type:'video/mp4'}); await VDB.put('cgarde', blob);
    courseSave({...mk(36), id:'cgarde', src:'file'});
    const pub = async n => { gSave({reid:'cgarde', fid:'cgarde', name:'Passer la garde assise', size:5, pv:5, req:{}, draft:{...mk(n), id:'cgarde'}, chk:{items:[], vS:[], qs:{}, ans:{}, V:{}}}); await gPublish(); const J = gJob(); gSave(null); return J.cid; };
    const id1 = await pub(20);
    const a = {orig:vidOf('cgarde')?.ch.length, side:vidOf(id1)?.ch.length, name:vidOf(id1)?.n, alias:P().valias?.[id1], same:vSame(id1), blob:!!(await vBlob(id1)), id1};
    const id2 = await pub(30);
    return {...a, id2, orig2:vidOf('cgarde')?.ch.length}; });
  console.log('refaire', JSON.stringify(R));
  if (R.orig !== 36 || R.side !== 20 || R.id1 === 'cgarde' || R.alias !== 'cgarde' || !/nouvelle analyse/.test(R.name)) fail('cours plus riche remplacé ' + JSON.stringify(R));
  if (!R.blob || !R.same.includes('cgarde') || !R.same.includes(R.id1)) fail('vidéo non partagée avec la nouvelle analyse ' + JSON.stringify(R));
  if (R.id2 !== 'cgarde' || R.orig2 !== 30) fail('une nouvelle analyse assez riche doit remplacer le cours ' + JSON.stringify(R));
  await p.evaluate(id => go('ecole', 'video:' + id), R.id1); await p.waitForTimeout(300);
  await p.screenshot({path:__dirname + '/shots/' + CS + '-R1-cote.png'});
  if (await p.evaluate(() => document.documentElement.scrollWidth) > 390) fail('débordement');
  console.log(errs.length ? errs.join('\n') : 'reprise OK'); await b.close(); if (errs.length) process.exit(1);
})();
