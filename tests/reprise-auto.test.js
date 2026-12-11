// 2.56.6 — l'analyse continue quand on ferme l'app : une connexion coupée reprend toute seule (sans « Réessayer ») ;
// refaire l'analyse ne remplace jamais un cours meilleur (l'ancien reste, le nouveau est publié à côté)
const { chromium, devices } = require('playwright');
const G = require('./gmock');
const CS = process.env.CS || 'light';
const KEY = 'AQ.Ab8TEST' + 'x'.repeat(20) + '-' + 'y'.repeat(20) + '_z';
const old = {id:"yt-old", n:"Ancien cours", a:"Test", dur:600, lang:"anglais", d:"x", src:"youtube", yt:"kneecut0001", url:"https://www.youtube.com/watch?v=kneecut0001",
  ch:Array.from({length:10}, (_, i) => ({t:i * 50, n:"Fiche " + i, idee:"Idée", det:[["Détail " + i, i * 50 + 5]]}))};
const v2 = {v:2, prof:{age:24, height:173, startW:71.4, blockStart:"2026-11-23", weights:{}, courses:[old]}, sessions:{}, meta:{onboarded:true, hideInstall:true}};
const SAID = Array.from({length:60}, (_, i) => ({s:5 + i * 10, dit:`Drive the knee number ${i} across his hip`}));
(async () => {
  const b = await chromium.launch(), errs = [], fail = m => errs.push('FAIL ' + m), M = {down:false, n:0, seq:[]};
  const ctx = await b.newContext({ ...devices['iPhone 13'], viewport:{width:390,height:844}, deviceScaleFactor:1, colorScheme:CS, serviceWorkers:'block', timezoneId:'Europe/Paris' });
  await ctx.addInitScript(`sessionStorage.setItem('kz-intro','1'); localStorage.setItem('kuzushi.gemseul','1'); if (!sessionStorage.getItem('i')) { sessionStorage.setItem('i','1'); localStorage.setItem('kuzushi.v1', ${JSON.stringify(JSON.stringify(v2))}); localStorage.setItem('kuzushi.gemini', '${KEY}'); }`);
  await ctx.addInitScript(`window.YT = {Player: class { constructor(h, o){ const d = document.createElement('div'); h.replaceWith(d); setTimeout(() => o.events.onReady(), 50); } getDuration(){ return 600; } getVideoData(){ return {title:'Knee cut', author:'Test'}; } getCurrentTime(){ return 0; } seekTo(){} playVideo(){} pauseVideo(){} getPlayerState(){ return -1; } setPlaybackRate(){} }};`);
  const cors = {'Access-Control-Allow-Origin':'*', 'Access-Control-Allow-Headers':'*', 'Access-Control-Allow-Methods':'GET,POST,OPTIONS'};
  const json = (route, o, st = 200) => route.fulfill({status:st, headers:{...cors, 'content-type':'application/json'}, body:JSON.stringify(o)});
  const done = (route, o) => { const id = 'r' + (++M.n); (M.resp ||= {})[id] = o; return json(route, {id, status:'in_progress'}); };
  await ctx.route('https://generativelanguage.googleapis.com/**', async route => {
    const r = route.request(); if (r.method() === 'OPTIONS') return route.fulfill({status:204, headers:cors});
    if (M.down) { M.cut = (M.cut || 0) + 1; return route.abort('internetdisconnected'); }
    if (r.method() === 'GET') { const id = r.url().split('/').pop(); return M.resp?.[id] ? json(route, {id, status:'completed', steps:[{type:'model_output', content:[{type:'text', text:JSON.stringify(M.resp[id])}]}]}) : json(route, {error:{message:'?'}}, 404); }
    const body = JSON.parse(r.postData()), v = body.input[0], txt = body.input.find(x => x.type === 'text').text;
    const a0 = parseInt(v.processing?.start_offset ?? 0), b0 = v.processing?.end_offset != null ? parseInt(v.processing.end_offset) : 1e9;
    if (G.isListen(txt)) { M.seq.push('t'); return done(route, {lignes:SAID.filter(l => l.s >= a0 && l.s <= b0)}); }
    if (G.isTrad(txt)) return done(route, G.trad(txt, d => ({fr:'FR ' + d})));
    if (G.isLook(txt)) return done(route, {vu:[]});
    if (/Tu fais des fiches/.test(txt)) return done(route, {n:'Knee cut', a:'Test', ch:[{t:0, n:'Le genou', l:[{r:'etape', texte:'FR ' + SAID[0].dit, ids:'L0'}]}]});
    if (/coach de grappling/.test(txt)) return done(route, {pb:[]});
    return json(route, {error:{message:'?'}}, 400);
  });
  const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error' && !/Failed to load|ERR_INTERNET/.test(m.text())) errs.push(m.text()); });
  await p.goto((process.env.BASE || 'http://localhost:8791') + '/'); await p.waitForTimeout(800);
  // refaire l'analyse du cours (qui a 10 fiches)
  await p.evaluate(() => { window.GHPOLL = 300; gRedo('yt-old'); go('ecole', 'analyse'); });
  await p.waitForFunction(() => Object.keys(gJob()?.req || {}).some(k => /^t[ab]/.test(k) && gJob().req[k].st === 'run'), null, {timeout:30000}).catch(() => fail('écoute jamais lancée'));
  // l'app est fermée / le réseau tombe : les relèves échouent
  M.down = true; await p.waitForFunction(() => gState.code === 'net', null, {timeout:30000}).catch(() => fail('coupure non reconnue'));
  await p.waitForTimeout(400); const pause = await p.evaluate(() => document.querySelector('.ga')?.innerText || '');
  console.log('pendant la coupure', JSON.stringify({code:await p.evaluate(() => gState.code), cuts:M.cut}), pause.split('\n').filter(l => /reprend/.test(l)).join(' '));
  if (!/reprend toute seule/.test(pause) || /Réessayer\n/.test(pause)) fail('coupure : message calme, sans bouton « Réessayer » ' + pause.slice(0, 300));
  const errs0 = await p.evaluate(() => Object.values(gJob().req).filter(q => q.st === 'err').length); if (errs0) fail('une coupure ne doit rendre aucune partie « ratée » : ' + errs0);
  // retour de l'app au premier plan, réseau revenu : reprise sans rien toucher
  M.down = false; await p.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
  await p.waitForFunction(() => !gJob(), null, {timeout:120000}).catch(async () => fail('reprise automatique : ' + JSON.stringify(await p.evaluate(() => ({err:gState.err, code:gState.code, req:gJob()?.req}))).slice(0, 600)));
  // le nouveau cours (1 fiche) ne remplace pas l'ancien (10 fiches)
  const C = await p.evaluate(() => (P().courses || []).map(c => ({id:c.id, n:c.n, ch:c.ch.length})));
  console.log('cours', JSON.stringify(C));
  if (!C.some(c => c.id === 'yt-old' && c.ch === 10) || !C.some(c => /nouvelle analyse/.test(c.n) && c.ch === 1)) fail('ancien cours gardé, nouvelle analyse à côté ' + JSON.stringify(C));
  console.log(errs.length ? errs.join('\n') : 'reprise OK'); await b.close(); if (errs.length) process.exit(1);
})();
