// 2.56 — écoute plus complète et plus fiable : mot à mot, les deux écoutes mises en commun, silences réécoutés, traduction à part
// (refaite si incomplète), écoute ratée refaite par un autre modèle, extraction de secours, passages sans fiche refaits puis signalés
const { chromium, devices } = require('playwright');
const G = require('./gmock');
const CS = process.env.CS || 'light';
const v1 = {v:1, logs:{}, prof:{age:24, height:173, startW:71.4, blockStart:"2026-11-23", weights:{}}, meta:{onboarded:true, hideInstall:true}};
const KEY = 'AQ.Ab8TEST' + 'x'.repeat(20) + '-' + 'y'.repeat(20) + '_z';
/* Un cours de 15 min : l'instructeur parle toutes les 10 s ; la première écoute rate une phrase sur trois, la seconde en rate d'autres */
const V1 = ['grab', 'pull', 'slide', 'drive', 'post', 'frame', 'pin', 'lift', 'turn', 'step', 'drop', 'cut'], V2 = ['knee', 'ankle', 'wrist', 'collar', 'elbow', 'shin', 'heel', 'shoulder', 'thigh', 'hand', 'foot'], V3 = ['across', 'inside', 'outside', 'forward', 'behind', 'under', 'over'];
/* phrases différentes, et parfois la même consigne répétée à quelques secondes (« keep your head up ») : les deux restent */
const ALL = Array.from({length:88}, (_, i) => ({s:5 + i * 10, dit:i % 11 === 5 ? 'Keep your head up' : `${V1[i % 12]} the ${V2[(i * 7) % 11]} ${V3[(i * 5) % 7]} then ${V1[(i * 5 + 3) % 12]} with the ${V2[(i * 3 + 1) % 11]} number ${i}`}));
(async () => {
  const b = await chromium.launch(), errs = [], fail = m => errs.push('FAIL ' + m);
  const ctx = await b.newContext({ ...devices['iPhone 13'], viewport:{width:390,height:844}, deviceScaleFactor:1, colorScheme:CS, serviceWorkers:'block', timezoneId:'Europe/Paris' });
  await ctx.addInitScript(`sessionStorage.setItem('kz-intro','1'); localStorage.setItem('kuzushi.gemseul','1'); if (!sessionStorage.getItem('i')) { sessionStorage.setItem('i','1'); localStorage.setItem('kuzushi.v1', ${JSON.stringify(JSON.stringify(v1))}); localStorage.setItem('kuzushi.gemini', '${KEY}'); }`);
  await ctx.addInitScript(`window.YT = {Player: class { constructor(h, o){ const d = document.createElement('div'); h.replaceWith(d); setTimeout(() => o.events.onReady(), 50); } getDuration(){ return 900; } getVideoData(){ return {title:'Knee cut', author:'Test'}; } getCurrentTime(){ return 0; } seekTo(){} playVideo(){} pauseVideo(){} getPlayerState(){ return -1; } setPlaybackRate(){} }};`);
  const M = {seq:[], n:0, yFirst:{}, taFail:0};
  const cors = {'Access-Control-Allow-Origin':'*', 'Access-Control-Allow-Headers':'*', 'Access-Control-Allow-Methods':'GET,POST,OPTIONS'};
  const json = (route, o, st = 200) => route.fulfill({status:st, headers:{...cors, 'content-type':'application/json'}, body:JSON.stringify(o)});
  const done = (route, o) => json(route, {id:'r' + (++M.n), status:'completed', steps:[{type:'model_output', content:[{type:'text', text:JSON.stringify(o)}]}]});
  await ctx.route('https://generativelanguage.googleapis.com/**', async route => {
    const r = route.request(); if (r.method() === 'OPTIONS') return route.fulfill({status:204, headers:cors});
    if (r.method() !== 'POST') return json(route, {error:{message:'?'}}, 404);
    const body = JSON.parse(r.postData()), v = body.input[0], txt = body.input.find(x => x.type === 'text').text, m = body.model;
    const a0 = parseInt(v.processing?.start_offset ?? 0), b0 = v.processing?.end_offset != null ? parseInt(v.processing.end_offset) : 1e9;
    if (G.isListen(txt)) { const w = /lite/.test(m) ? 'tb' : m === 'gemini-3.8-flash' ? 'ta' : 'x'; M.seq.push(w + ':' + a0);
      /* la première écoute du passage 5:00–10:00 échoue chez Google : elle doit être refaite par un autre modèle */
      if (w === 'ta' && a0 === 300 && !M.taFail++) return json(route, {id:'f' + (++M.n), status:'failed'});
      const L = ALL.filter(l => l.s >= a0 && l.s <= b0).filter((l, i) => w === 'ta' ? i % 3 !== 1 : w === 'tb' ? i % 4 !== 2 && !(l.s > 700 && l.s < 820) : true);
      return done(route, {lignes:L}); }
    if (G.isTrad(txt)) { const k = txt.match(/^0 \[(\d+)\]/m)?.[1]; M.seq.push('y:' + k + ':' + m);
      const R = G.trad(txt, d => ({fr:'Étape : ' + d}));
      /* le modèle léger en oublie la moitié la première fois, pour le passage qui commence à 5 s : refaite par un autre modèle */
      if (k === '5' && !M.yFirst[k]) { M.yFirst[k] = 1; R.l = R.l.slice(0, Math.floor(R.l.length / 2)); }
      return done(route, R); }
    if (G.isLook(txt)) { M.seq.push('o'); return done(route, {vu:[]}); }
    if (/Tu fais des fiches/.test(txt)) { M.seq.push('f'); return done(route, {n:'Knee cut', a:'Test', ch:[{t:0, n:'Le genou', l:[{r:'etape', texte:'Étape : ' + ALL[0].dit, ids:'L0'}]}]}); }
    if (/coach de grappling/.test(txt)) return done(route, {pb:[]});
    return json(route, {error:{message:'?'}}, 400);
  });
  const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error' && !/Failed to load/.test(m.text())) errs.push(m.text()); });
  await p.goto((process.env.BASE || 'http://localhost:8791') + '/'); await p.waitForTimeout(800);
  await p.evaluate(() => gNew("https://youtu.be/kneecut0001"));
  await p.waitForFunction(() => gJob()?.tr, null, {timeout:120000}).catch(async () => fail('écoute jamais finie : ' + JSON.stringify(await p.evaluate(() => ({req:gJob()?.req, err:gState.err}))).slice(0, 900)));
  const R = await p.evaluate(() => { const J = gJob(); return {n:J.tr.length, ok:J.tr.filter(x => x.st === 'ok').length, na:J.tr.filter(x => x.st === 'na').length, fr:J.tr.filter(x => /^Étape/.test(x.fr)).length, ids:J.tr.slice(0, 3).map(x => x.id + ' ' + x.s), miss:Array.from({length:88}, (_, i) => 5 + i * 10).filter(t => !J.tr.some(x => x.s === t)), tst:J.tst, mods:J.fm}; });
  console.log('écoute', JSON.stringify({...R, tst:undefined}), M.seq.filter(x => /^y|^ta:300|^x/.test(x)).join(' '));
  // toutes les phrases dites, même celles qu'une seule écoute a entendues
  /* une phrase ratée par les deux écoutes au même endroit peut manquer (pas de troisième écoute partout, pour le quota) ; toutes les autres restent */
  const both = ALL.filter(l => { const k = Math.floor(l.s / 300), i = ALL.filter(x => Math.floor(x.s / 300) === k).indexOf(l); return i % 3 === 1 && (i % 4 === 2 || l.s > 700 && l.s < 820) && !(l.s > 700 && l.s < 820); }).map(l => l.s);
  console.log('ratées par les deux écoutes', JSON.stringify(both));
  if (R.miss.some(t => !both.includes(t)) || R.n < ALL.length - 2) fail(`phrases gardées : ${R.n} sur ${ALL.length}, manquent ${JSON.stringify(R.miss)}`);
  if (R.fr !== R.n) fail('chaque phrase traduite : ' + R.fr + ' sur ' + R.n);
  if (!R.na || R.ok < R.n * .5) fail('confirmées / non recoupées ' + JSON.stringify([R.ok, R.na]));
  // l'écoute ratée refaite par un autre modèle, la traduction incomplète refaite, le silence de la seconde écoute réécouté
  if (!M.seq.includes('x:300')) fail('écoute ratée refaite par un autre modèle : ' + M.seq.join(' '));
  const y5 = M.seq.filter(x => /^y:5:/.test(x)); if (y5.length !== 2 || !/lite/.test(y5[0]) || /lite/.test(y5[1])) fail('traduction incomplète refaite par un autre modèle : ' + y5.join(' '));
  if (!M.seq.some(x => /^x:6\d\d|^x:7\d\d/.test(x))) fail('trou de la seconde écoute réécouté : ' + M.seq.join(' '));
  if (!R.tst?.[2]?.u) fail('diagnostic par passage');
  // les fiches
  await p.waitForFunction(() => !gJob(), null, {timeout:90000}).catch(async () => fail('fiches jamais publiées ' + JSON.stringify(await p.evaluate(() => ({err:gState.err, req:gJob()?.req}))).slice(0, 600)));
  // ---- extraction de secours, passages sans fiche ----
  const A = await p.evaluate(() => {
    const tr = Array.from({length:120}, (_, i) => ({id:'L' + i, s:10 + i * 20, dit:`Keep the knee number ${i} on his hip`, fr:`Garde le genou numéro ${i} sur sa hanche`, ens:true, st:'ok'}));
    const f = (k, n, ids) => ({n:'Cours', a:'T', ch:ids.map((id, j) => ({t:k * 1200 + j * 100, n:n + j, l:[{r:'etape', texte:`Garde le genou numéro ${id.slice(1)} sur sa hanche`, ids:id}]}))});
    const J = {tr, dur:2400, eN:2, fa:{0:f(0, 'A', ['L1', 'L2']), 1:{n:'Cours', ch:[]}}, fb:{0:f(0, 'B', ['L1']), 1:f(1, 'C', ['L61', 'L62', 'L63'])}};
    const F = o => gFrom3(o) || o; Object.keys(J.fa).forEach(k => J.fa[k] = F(J.fa[k])); Object.keys(J.fb).forEach(k => J.fb[k] = F(J.fb[k]));
    const d = gAssemble(J); const J2 = {...J, fa:{0:F(f(0, 'A', ['L1'])), 1:F({n:'Cours', ch:[]})}, fb:{}};
    const d2 = gAssemble(J2);
    return {names:d.course?.ch.map(c => c.n), holes:d.holes, holes2:d2.holes, names2:d2.course?.ch.map(c => c.n)}; });
  console.log('extraction', JSON.stringify(A));
  if (JSON.stringify(A.names) !== JSON.stringify(['A0', 'A1', 'C0', 'C1', 'C2'])) fail('la seconde extraction remplace la première quand celle-ci n\'a rien gardé');
  if (JSON.stringify(A.holes) !== JSON.stringify([[300, 1200], [1500, 2400]]) || JSON.stringify(A.holes2) !== JSON.stringify([[300, 2400]])) fail('passages sans fiche : ' + JSON.stringify(A.holes2));
  // affichés sur le cours
  const H = await p.evaluate(() => { const c = P().courses[0]; courseSave({...c, rel:{...c.rel, holes:[[0, 1020]], by:'gemini', clErr:"Claude n'est pas branché"}}, vidOf(c.id)); go('ecole', 'video:' + c.id); return {h:document.querySelector('.v-holes')?.innerText || '', g:document.querySelector('.v-gem')?.innerText || ''}; });
  if (!/Passage sans fiche : 0:00 à 17:00/.test(H.h) || !/Refaire l'analyse/.test(H.h) || !/Gemini seul \(Claude n'est pas branché\)/.test(H.g)) fail('trous et Gemini seul signalés sur le cours ' + JSON.stringify(H));
  if (await p.evaluate(() => document.documentElement.scrollWidth) > 390) fail('débordement');
  console.log(errs.length ? errs.join('\n') : 'écoute OK'); await b.close(); if (errs.length) process.exit(1);
})();
