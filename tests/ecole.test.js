// Onglet École : fichier vidéo envoyé à Gemini (simulé) par morceaux, source gardée, fiches refaites par Claude avec détails sans source
// signalés et progression qui suit, correction d'une fiche livrée avec l'app puis retour à l'original, source d'une fiche
const { chromium, devices } = require('playwright');
const fs = require('fs');
const CS = process.env.CS || 'light', OUT = __dirname + '/shots/' + CS + '-S';
const v1 = {v:1, logs:{}, prof:{age:24, height:173, startW:71.4, blockStart:"2026-11-23", weights:{}}, meta:{onboarded:true, hideInstall:true}};
const KEY = 'AIzaSyTEST' + 'x'.repeat(29);
const COURSE = {n:"Garde papillon", a:"Coach B", dur:60, lang:"chinois", disc:"no-gi", d:"Les sweeps en papillon.", termes:[{terme:"butterfly hook", fr:"crochet papillon"}], ch:[
  {t:0, n:"Crochets", chap:"Bases", pos:"Assis", idee:"Placer les crochets.", det:[{texte:"Crochets sous les cuisses", seconde:5, source:"dit"}, {texte:"Dos rond", seconde:8, source:"vu"}]},
  {t:30, n:"Sweep", chap:"Bases", pos:"Assis", idee:"Renverser.", det:[{texte:"Lève la jambe", seconde:35, source:"dit"}]}]};
(async () => {
  const b = await chromium.launch(), errs = [], fail = m => errs.push('FAIL ' + m);
  const ctx = await b.newContext({ ...devices['iPhone 13'], viewport:{width:390,height:844}, deviceScaleFactor:1, colorScheme:CS, serviceWorkers:'block', timezoneId:'Europe/Paris', permissions:['clipboard-read', 'clipboard-write'] });
  await ctx.addInitScript(`sessionStorage.setItem('kz-intro','1'); if (!sessionStorage.getItem('i')) { sessionStorage.setItem('i','1'); localStorage.setItem('kuzushi.v1', ${JSON.stringify(JSON.stringify(v1))}); localStorage.setItem('kuzushi.gemini', '${KEY}'); }`);
  const M = {chunks:[], start:0};
  const cors = {'Access-Control-Allow-Origin':'*', 'Access-Control-Allow-Headers':'*', 'Access-Control-Allow-Methods':'GET,POST,OPTIONS', 'Access-Control-Expose-Headers':'x-goog-upload-url'};
  await ctx.route('https://generativelanguage.googleapis.com/**', async route => {
    const r = route.request(), u = r.url(), json = (o, status = 200, h = {}) => route.fulfill({status, headers:{...cors, 'content-type':'application/json', ...h}, body:JSON.stringify(o)});
    if (r.method() === 'OPTIONS') return route.fulfill({status:204, headers:cors});
    if (u.includes('/upload/v1beta/files')) { M.start++; M.size = +r.headers()['x-goog-upload-header-content-length']; return json({}, 200, {'x-goog-upload-url':'https://generativelanguage.googleapis.com/upload-session/abc'}); }
    if (u.includes('/upload-session/') && M.failAt === +r.headers()['x-goog-upload-offset']) { M.fails = (M.fails || 0) + 1; return route.abort(); }
    if (u.includes('/upload-session/')) { M.chunks.push([+r.headers()['x-goog-upload-offset'], r.headers()['x-goog-upload-command'], r.postDataBuffer()?.length]);
      return json(/finalize/.test(r.headers()['x-goog-upload-command']) ? {file:{name:'files/abc', uri:'https://generativelanguage.googleapis.com/v1beta/files/abc', state:'PROCESSING', mimeType:'video/webm'}} : {}); }
    if (u.endsWith('/v1beta/files/abc')) return json({name:'files/abc', uri:'https://generativelanguage.googleapis.com/v1beta/files/abc', state:'ACTIVE', mimeType:'video/webm'});
    if (r.method() === 'POST') { const body = JSON.parse(r.postData()), v = body.input[0], txt = body.input.find(x => x.type === 'text').text; if (v.type === 'video') M.uri = v.uri;
      /* Vérification à l'aveugle : tout est confirmé, les fiches restent telles quelles */
      const ids = m => { const i = txt.indexOf(m); if (i < 0) return []; const t = txt.slice(i + m.length), e = t.indexOf('\nPoints : '); return JSON.parse(e < 0 ? t : t.slice(0, e)).map(x => x.id); };
      const ok = o => json({id:'x', status:'completed', steps:[{type:'model_output', content:[{type:'text', text:JSON.stringify(o)}]}]});
      if (/questions de contrôle/.test(txt)) { M.verif = (M.verif || 0) + 1; return ok({q:ids('Notes : ').map(id => ({id, question:'Que se passe-t-il ?', cle:false}))}); }
      if (/Tu regardes un passage/.test(txt)) return ok({r:ids('Questions : ').map(id => ({id, reponse:'Conforme', visible:true}))});
      if (/Tu compares des notes/.test(txt)) return ok({d:ids('Notes : ').map(id => ({id, verdict:'ok'})), l:ids('Points : ').map(id => ({id, appuye:true}))});
      if (/coach de grappling exigeant/.test(txt)) return ok({pb:[]});
      /* Fiches extraites : chaque ligne cite la phrase dite (L0, L1) ; « Dos rond » est un détail vu, revérifié à l'aveugle */
      if (/Tu fais des fiches/.test(txt)) { const kind = v.type === 'video' ? 'video' : 'texte', free = !body.response_format;
        (M.ex ||= []).push([body.model, kind, v.resolution || null, body.generation_config?.thinking_level || null, free ? 'libre' : 'format']);
        /* Google échoue (« failed », sans raison) sur toutes les extractions de la 1re série qui ont un format imposé */
        if (!free && M.ex.filter(x => x[4] === 'format').length <= 4 && body.model === 'gemini-3.8-flash') return json({id:'fx' + M.ex.length, status:'failed', usage:{total_tokens:12}}); }
      if (/Tu fais des fiches/.test(txt)) { const it = (texte, ids) => ({texte, ids});
        const fiches = {...COURSE, ch:[{t:0, n:"Crochets", chap:"Bases", idee:it("Placer les crochets.", ["L0"]), det:[{texte:"Crochets sous les cuisses", ids:["L0"], source:"dit"}, {texte:"Dos rond", ids:[], source:"vu", seconde:8}]},
          {t:30, n:"Sweep", chap:"Bases", det:[{texte:"Lève la jambe", ids:["L1"], source:"dit"}]}]};
        /* sans format imposé, Gemini entoure parfois le JSON de texte : l'app doit le retrouver */
        return body.response_format ? ok(fiches) : json({id:'x', status:'completed', steps:[{type:'model_output', content:[{type:'text', text:'Voici les fiches :\n```json\n' + JSON.stringify(fiches) + '\n```\nBonne révision.'}]}]}); }
      const out = !/Tu transcris/.test(txt) ? COURSE : {lignes:[{s:5, dit:"钩子放在大腿下", fr:"Crochets sous les cuisses"}, {s:35, dit:"抬腿", fr:"Lève la jambe"}], vu:[{s:8, texte:"Dos rond"}]};
      return json({id:'x', status:'completed', steps:[{type:'model_output', content:[{type:'text', text:JSON.stringify(out)}]}]}); }
    return json({error:{message:'?'}}, 404);
  });
  const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error' && !/429|Failed to load resource/.test(m.text())) errs.push(m.text()); });
  const ov = async n => { const sw = await p.evaluate(() => document.documentElement.scrollWidth); if (sw > 390) errs.push('OVERFLOW ' + n); };
  const shot = async (o, el) => { try { await (el ? p.locator(el).screenshot({...o, timeout:15000}) : p.screenshot({...o, timeout:15000})); } catch (e) { console.log('capture ignorée'); } };
  await p.goto((process.env.BASE || 'http://localhost:8791') + '/'); await p.waitForTimeout(600);
  await p.evaluate(() => { if (typeof BGX !== 'undefined') BGX.hold = true; window.GCHUNK = 256 * 1024; });
  // l'onglet École existe et mène aux cours
  if (!await p.locator('.tabbar [data-tab="ecole"]').count()) fail('onglet École absent');
  await p.click('.tabbar [data-tab="ecole"]'); await p.waitForTimeout(300); await ov('école');
  if (!await p.locator('.ec-c').count()) fail('cours absents de l\'École');
  // fichier vidéo : gardé sur le téléphone, envoyé par morceaux, analysé, publié avec sa source
  await p.click('[data-act="c-add"] >> nth=0'); await p.waitForSelector('input[data-gfile]', {state:'attached'}); await p.waitForTimeout(600);
  await shot({path:OUT + '0-ajouter.png'});
  M.failAt = 262144; /* le 2e morceau ne passe pas : l'envoi doit s'arrêter proprement, puis reprendre là où il en était */
  await p.locator('input[data-gfile]').setInputFiles(__dirname + '/clip-test.webm');
  await p.waitForSelector('.ga-err', {timeout:60000}).catch(() => fail('coupure de l\'envoi non signalée'));
  const cut = await p.evaluate(() => ({err:document.querySelector('.ga-err')?.textContent, step:document.querySelector('.ga-steps li')?.textContent, up:gJob().up}));
  console.log('coupure', JSON.stringify({err:cut.err, step:cut.step, off:cut.up?.off})); if (!/reprendra/.test(cut.err) || !/56 %/.test(cut.step) || cut.up?.off !== 262144) fail('envoi coupé : message ou avancement');
  await shot({path:OUT + '5-envoi-coupe.png'});
  M.failAt = null; await p.click('[data-act="g-retry"]');
  await p.waitForFunction(() => !gJob() && (P().courses || []).length, null, {timeout:90000}).catch(async () => { fail('analyse du fichier jamais terminée'); console.log('état', JSON.stringify(await p.evaluate(() => ({j:gJob(), st:gState}))).slice(0, 1200)); });
  const C = await p.evaluate(async () => { const c = P().courses[0]; return {c, vid:!!(await VDB.get(c.id)), raw:!!(await VDB.get(c.id, 'raw'))}; });
  const size = fs.statSync(__dirname + '/clip-test.webm').size;
  console.log('fichier', JSON.stringify({id:C.c.id, src:C.c.src, disc:C.c.disc, termes:C.c.termes, chunks:M.chunks, size, vid:C.vid, raw:C.raw, uri:M.uri}));
  if (C.c.src !== 'file' || !C.vid || !C.raw || M.uri !== 'https://generativelanguage.googleapis.com/v1beta/files/abc') fail('cours depuis un fichier');
  if (M.start !== 1) fail('envoi reparti du début au lieu de reprendre : ' + M.start + ' démarrages');
  console.log('extractions', JSON.stringify(M.ex)); if (!M.ex.some(x => x[4] === 'libre') || JSON.stringify(M.ex.filter(x => x[0] === 'gemini-3.8-flash').map(x => x.slice(1))) !== JSON.stringify([['video', 'low', 'high', 'format'], ['video', 'low', null, 'format'], ['texte', null, 'high', 'format'], ['texte', null, null, 'libre']])) fail('nouveaux essais, autrement, jusqu\'au format libre');
  if (M.size !== size || M.chunks.length < 2 || M.chunks.reduce((a, c) => a + c[2], 0) !== size || !/finalize/.test(M.chunks.at(-1)[1]) || M.chunks.some((c, i) => i && c[0] !== M.chunks.slice(0, i).reduce((a, d) => a + d[2], 0))) fail('envoi par morceaux');
  if (C.c.disc !== 'no-gi' || C.c.termes?.[0]?.[0] !== 'butterfly hook' || C.c.ch[0].chap !== 'Bases' || C.c.ch[0].det[1][2] !== 'vu') fail('discipline, termes, chapitres ou source des détails');
  // la fiche : chapitre, détail « vu », source consultable ; progression posée avant de refaire avec Claude
  await p.evaluate(id => { go("ecole", `fiche:${id}:0`); vkSet(fkey(vidOf(id), 0), {note:'ma note', st:'retravailler'}); render(); }, C.c.id); await p.waitForTimeout(500);
  if (!/vu à l'image/.test(await p.textContent('.vc-d'))) fail('détail vu à l\'image non marqué');
  await p.click('[data-act="fk-src"]'); await p.waitForSelector('.src-l'); const src = await p.textContent('.src-l');
  if (!/Crochets sous les cuisses/.test(src) || !/Dos rond/.test(src)) fail('source de la fiche'); await p.waitForTimeout(600); await shot({path:OUT + '1-source.png'}); await p.evaluate(() => closeSheet());
  // Claude : dossier copié, réponse comparée, détail sans source signalé, progression qui suit le moment de la vidéo
  await p.evaluate(id => go("ecole", "video:" + id), C.c.id); await p.waitForTimeout(300);
  await p.click('[data-act="cl-open"]'); await p.waitForSelector('[data-act="cl-copy"]'); await p.click('[data-act="cl-copy"]'); await p.waitForTimeout(300);
  const dossier = await p.evaluate(() => navigator.clipboard.readText());
  if (!/Fidélité absolue/.test(dossier) || !/\[0:05\] \(dit\) 钩子放在大腿下/.test(dossier) || !/\(vu\) Dos rond/.test(dossier)) fail('dossier pour Claude');
  const CLAUDE = {kuzushi:"cours", n:"La garde papillon", a:"Coach B", dur:60, ch:[
    {t:0, n:"Placer ses crochets", chap:"Les bases", idee:"Être prêt à renverser.", det:[["Crochets sous les cuisses", 5, "dit"], ["Dos rond", 8, "vu"], ["Le poids sur les fesses", 20, "dit"], ["Pour rester mobile", 6, "deduit"]]},
    {t:30, n:"Le sweep", chap:"Les bases", det:[["Lève la jambe", 35, "dit"]]}]};
  await p.fill('#cl-txt', '```json\n' + JSON.stringify(CLAUDE) + '\n```'); await p.click('[data-act="cl-read"]'); await p.waitForTimeout(500); await ov('comparer');
  const flags = await p.evaluate(() => state.clc?.flags); console.log('signalés', JSON.stringify(flags));
  if (JSON.stringify(flags) !== JSON.stringify([[null, null, "source", "deduit"], [null]])) fail('détails sans source');
  await shot({path:OUT + '2-comparer.png'});
  await p.click('[data-act="cl-apply"]'); await p.waitForTimeout(400);
  const A = await p.evaluate(id => { const v = vidOf(id); return {n:v.n, by:v.by, f0:v.ch[0], k:vk(fkey(v, 0))}; }, C.c.id); console.log('après Claude', JSON.stringify(A));
  if (A.by !== 'claude' || A.f0.det.length !== 2 || A.f0.doute?.length !== 2 || A.k.note !== 'ma note' || A.k.st !== 'retravailler') fail('remplacement par la version de Claude');
  // correction à la main d'une fiche livrée avec l'app, puis retour à l'original
  await p.evaluate(() => { vkSet(fkey(vidOf('olivarez-outside'), 2), {note:'note olivarez'}); go("ecole", "fiche:olivarez-outside:2"); }); await p.waitForTimeout(300);
  await p.click('[data-sub="edit:olivarez-outside:2"]'); await p.waitForSelector('#ed-n'); await p.waitForTimeout(600); await shot({path:OUT + '3-corriger.png'}); await ov('corriger');
  await p.fill('#ed-n', 'Penché en avant'); await p.fill('#ed-det', 'pas de temps ici'); await p.click('[data-act="ed-save"]'); await p.waitForTimeout(150);
  if (!/pas de temps/.test(await p.textContent('#ed-err'))) fail('ligne sans temps acceptée');
  const det = await p.inputValue('#ed-det').catch(() => ''); await p.fill('#ed-det', '4:10 Nuque, puis front headlock serré\n4:30 Il se rejette en arrière (vu)');
  await p.click('[data-act="ed-save"]'); await p.waitForTimeout(400);
  const E = await p.evaluate(() => { const v = vidOf('olivarez-outside'), i = v.ch.findIndex(c => c.n === 'Penché en avant'); return {over:v.over, i, det:v.ch[i]?.det, note:vk(fkey(v, i)).note, sub:state.sub}; });
  console.log('correction', JSON.stringify(E)); if (!E.over || E.i < 0 || E.det?.[1]?.[2] !== 'vu' || E.det?.[0]?.[1] !== 250 || E.note !== 'note olivarez') fail('correction d\'une fiche livrée');
  await p.evaluate(() => go("ecole", "video:olivarez-outside")); await p.waitForTimeout(300);
  await p.click('[data-act="c-del-ask"]'); await p.click('[data-act="c-del"]'); await p.waitForTimeout(300);
  const R = await p.evaluate(() => ({over:vidOf('olivarez-outside').over, n:vidOf('olivarez-outside').ch[2].n, courses:(P().courses || []).length}));
  console.log('retour', JSON.stringify(R)); if (R.over || R.n === 'Penché en avant') fail('retour aux fiches d\'origine');
  console.log('errors', JSON.stringify(errs)); process.exitCode = errs.length ? 1 : 0; await b.close();
})();
