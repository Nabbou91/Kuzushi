// 2.56 — app iPhone : la vidéo choisie est transcrite mot à mot par l'iPhone (simulé), qui tient lieu de première écoute ;
// Gemini fait la seconde, qui recoupe. iPhone incapable (iOS trop ancien) : écoute par Gemini, sans rien demander.
const { chromium, devices } = require('playwright');
const G = require('./gmock');
const CS = process.env.CS || 'light';
const v1 = {v:1, logs:{}, prof:{age:24, height:173, startW:71.4, blockStart:"2026-11-23", weights:{}}, meta:{onboarded:true, hideInstall:true}};
const KEY = 'AQ.Ab8TEST' + 'x'.repeat(20) + '-' + 'y'.repeat(20) + '_z';
const SAID = [[3, "Today we look at the knee cut from headquarters."], [12, "Get your knee between his legs."], [21, "Keep your head up."], [33, "Now cut the knee across his thigh."], [44, "Underhook the far arm."]];
async function run(b, mode){ const ok = mode !== 'ios';
  const errs = [], fail = m => errs.push('FAIL ' + m), M = {seq:[], bytes:0, words:null, calls:0};
  const ctx = await b.newContext({ ...devices['iPhone 13'], viewport:{width:390,height:844}, deviceScaleFactor:1, colorScheme:CS, serviceWorkers:'block', timezoneId:'Europe/Paris' });
  await ctx.exposeFunction('__fsBytes', n => { M.bytes += n; });
  await ctx.exposeFunction('__tr', w => { M.words = w; M.calls++; });
  await ctx.addInitScript(`sessionStorage.setItem('kz-intro','1'); localStorage.setItem('kuzushi.gemseul','1'); if (!sessionStorage.getItem('i')) { sessionStorage.setItem('i','1'); localStorage.setItem('kuzushi.v1', ${JSON.stringify(JSON.stringify(v1))}); localStorage.setItem('kuzushi.gemini', '${KEY}'); }
    const L = {}; window.Capacitor = {isNativePlatform:() => true, Plugins:{
      Filesystem:{writeFile:async o => ({uri:'file:///cache/' + o.path}), appendFile:async o => { window.__fsBytes(Math.floor(o.data.length * 3 / 4) - (o.data.endsWith('==') ? 2 : o.data.endsWith('=') ? 1 : 0)); }, getUri:async o => ({uri:'file:///cache/' + o.path}), deleteFile:async () => {}, readdir:async () => ({files:[]})},
      Transcribe:{available:async o => (${ok} ? {ok:true, locale:o.lang} : {ok:false, why:'ios'}), addListener:async (n, cb) => { L[n] = cb; return {remove(){}}; },
        transcribe:async o => { window.__tr(o.words.slice(0, 400)); if (${JSON.stringify(mode)} === 'fail') throw new Error('The operation couldn’t be completed. (SFSpeechErrorDomain error 1.)'); L.progress?.({etape:'ecoute', s:30, total:60}); return {lines:${JSON.stringify(SAID.map(([s, dit]) => ({s, dit})))}}; }}}};`);
  const cors = {'Access-Control-Allow-Origin':'*', 'Access-Control-Allow-Headers':'*', 'Access-Control-Allow-Methods':'GET,POST,PUT,OPTIONS', 'Access-Control-Expose-Headers':'x-goog-upload-url'};
  const json = (route, o, st = 200, h = {}) => route.fulfill({status:st, headers:{...cors, 'content-type':'application/json', ...h}, body:JSON.stringify(o)});
  let n = 0; const done = (route, o) => json(route, {id:'r' + (++n), status:'completed', steps:[{type:'model_output', content:[{type:'text', text:JSON.stringify(o)}]}]});
  await ctx.route('https://generativelanguage.googleapis.com/**', async route => {
    const r = route.request(); if (r.method() === 'OPTIONS') return route.fulfill({status:204, headers:cors});
    const u = r.url();
    if (u.includes('/upload/v1beta/files')) return json(route, {}, 200, {'x-goog-upload-url':'https://generativelanguage.googleapis.com/upload-session/abc'});
    if (u.includes('/upload-session/')) return json(route, /finalize/.test(r.headers()['x-goog-upload-command']) ? {file:{name:'files/abc', uri:'https://generativelanguage.googleapis.com/v1beta/files/abc', state:'ACTIVE', mimeType:'video/mp4'}} : {});
    if (r.method() === 'GET' && /files\/abc/.test(u)) return json(route, {uri:'https://generativelanguage.googleapis.com/v1beta/files/abc', state:'ACTIVE', mimeType:'video/mp4'});
    if (r.method() !== 'POST') return json(route, {error:{message:'?'}}, 404);
    const body = JSON.parse(r.postData()), txt = body.input.find(x => x.type === 'text').text, m = body.model;
    if (G.isListen(txt)) { M.seq.push(/lite/.test(m) ? 'tb' : 'ta'); return done(route, {lignes:SAID.filter((x, i) => i !== 2).map(([s, dit]) => ({s:s + 1, dit}))}); }
    if (G.isTrad(txt)) { M.seq.push('y'); return done(route, G.trad(txt, d => ({fr:'FR ' + d}))); }
    if (G.isLook(txt)) { M.seq.push('o'); return done(route, {vu:[]}); }
    if (/Tu fais des fiches/.test(txt)) { M.seq.push('f'); return done(route, {n:'Knee cut', a:'Test', ch:[{t:0, n:'Knee cut', l:[{r:'etape', texte:'FR Get your knee between his legs.', ids:'L1'}]}]}); }
    if (/coach de grappling/.test(txt)) return done(route, {pb:[]});
    return json(route, {error:{message:'?'}}, 400);
  });
  const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error' && !/Failed to load/.test(m.text())) errs.push(m.text()); });
  await p.goto((process.env.BASE || 'http://localhost:8791') + '/'); await p.waitForTimeout(800);
  await p.evaluate(() => { closeSheet(); courseAddSheet(); }); await p.waitForTimeout(300);
  const lang = await p.locator('#g-lang').count(); if (!lang) fail('choix de la langue absent dans l\'app iPhone');
  await p.selectOption('#g-lang', 'en-US');
  const buf = Buffer.alloc(7 * 1024 * 1024 + 123, 9);
  await p.locator('input[data-gfile]').setInputFiles({name:'knee-cut.mp4', mimeType:'video/mp4', buffer:buf});
  await p.waitForFunction(() => gJob()?.tr, null, {timeout:120000}).catch(async () => fail('écoute jamais finie : ' + JSON.stringify(await p.evaluate(() => ({j:gJob() && {...gJob(), apL:undefined}, err:gState.err}))).slice(0, 900)));
  if (errs.length) { console.log(errs.join('\n')); await ctx.close(); return errs; }
  const R = await p.evaluate(() => { const J = gJob(); return {ap:J.ap, n:J.tr.length, ok:J.tr.filter(x => x.st === 'ok').length, ta:J.req.ta0, head:J.tr.find(x => /head up/.test(x.dit))?.st}; });
  const steps = await p.evaluate(async () => { go('ecole', 'analyse'); await new Promise(r => setTimeout(r, 300)); return document.querySelector('.ga')?.innerText || ''; });
  console.log(mode, steps.split('\n').filter(l => /iPhone/.test(l)).join(' | '));
  console.log(ok ? 'iPhone' : 'sans iPhone', JSON.stringify(R), M.seq.join(' '), 'octets', M.bytes, 'mots', (M.words || []).length);
  if (mode === 'fail') {
    if (R.ap?.st !== 'err' || !/pendant la transcription : The operation/.test(R.ap.msg || '') || !M.seq.includes('ta')) fail('échec de l\'iPhone : raison gardée, Gemini écoute ' + JSON.stringify(R.ap));
    if (!/L'iPhone n'a pas transcrit le cours/.test(steps) || !/pendant la transcription/.test(steps)) fail('échec de l\'iPhone affiché avec sa raison : ' + steps.slice(0, 400));
  } else if (ok) {
    if (M.bytes !== buf.length) fail(`vidéo copiée en entier pour l'iPhone : ${M.bytes} sur ${buf.length}`);
    if (!(M.words || []).includes('headquarters') || !(M.words || []).includes('knee cut')) fail('noms de techniques donnés à l\'iPhone comme vocabulaire');
    if (R.ap?.st !== 'done' || R.ta?.by !== 'iphone' || M.seq.includes('ta') || !M.seq.includes('tb')) fail('iPhone en première écoute, Gemini en seconde ' + JSON.stringify([R.ap, R.ta, M.seq]));
    if (R.n !== 5 || R.ok !== 4 || R.head !== 'na') fail('phrases : celle que seul l\'iPhone a entendue reste, non recoupée ' + JSON.stringify(R));
  } else {
    if (M.calls || R.ap?.st !== 'no' || !M.seq.includes('ta') || !M.seq.includes('tb')) fail('sans iPhone capable : écoute par Gemini ' + JSON.stringify([R.ap, M.seq, M.calls]));
    if (!/L'iPhone n'a pas transcrit le cours/.test(steps) || !/il faut iOS 26/.test(steps)) fail('raison affichée quand l\'iPhone ne peut pas : ' + steps.slice(0, 400));
  }
  await ctx.close(); return errs;
}
(async () => {
  const b = await chromium.launch(); const errs = [...await run(b, 'ok'), ...await run(b, 'ios'), ...await run(b, 'fail')];
  console.log(errs.length ? errs.join('\n') : 'iPhone OK'); await b.close(); if (errs.length) process.exit(1);
})();
