// Lien YouTube → cours, méthode « la parole fait foi » : double écoute + départage, fiches extraites deux fois et contrôlées
// par le code, détails visuels revérifiés par deux modèles, relecture critique, quota du jour, reprise après fermeture,
// replis quand Google refuse (découpage, qualité d'image, réflexion), puis lecture YouTube (simulée) dans le lecteur de l'app
const { chromium, devices } = require('playwright');
const G = require('./gmock');
const CS = process.env.CS || 'light', OUT = __dirname + '/shots/' + CS + '-G';
const v1 = {v:1, logs:{}, prof:{age:24, height:173, startW:71.4, blockStart:"2026-11-23", weights:{}}, meta:{onboarded:true, hideInstall:true}};
const KEY = 'AQ.Ab8TEST' + 'x'.repeat(20) + '-' + 'y'.repeat(20) + '_z';
const L = (s, dit, fr, ens) => ({s, dit, fr, ...(ens === false ? {ens:false} : {})});
const TA = [L(5, "Welcome to this course, thanks for watching", "Bienvenue dans ce cours, merci de regarder", false), L(20, "Grab the pants low, near the ankle", "Saisis le pantalon en bas, près de la cheville"),
  L(130, "Drag the leg across to the left", "Tire la jambe en travers vers la gauche"), L(140, "Pull with both hands", "Tire avec les deux mains"), L(200, "Keep your elbow tight to your knee", "Garde le coude collé au genou"), L(310, "Hip to hip, chest heavy", "Hanche contre hanche, poitrine lourde")];
const TB = [L(5, "Welcome to this course thanks for watching", "Bienvenue"), L(21, "Grab the pants low near the ankle", "Saisis le pantalon"), L(131, "Drag the leg across to the right", "Tire vers la droite"), L(141, "Pull with both hands", "Tire"), L(201, "Keep your head up", "Tête haute"), L(311, "Hip to hip chest heavy", "Hanche")];
const TX = [L(130, "Drag the leg across to the left", "Tire la jambe vers la gauche"), L(200, "Keep your eyes forward", "Regarde devant")];
const E = (texte, ids) => ({r:"etape", texte, ids}), V = (texte, s) => ({r:"vu", texte, ids:"", s});
const FA = {n:"Passage en leg drag", a:"Coach Test", lang:"anglais", d:"Le leg drag de base.", roles:"attaquant : short noir, partenaire : rashguard blanc", ch:[
  {t:0, n:"Contrôle du pantalon", l:[{r:"idee", texte:"Tenir le pantalon", ids:"L1"}, {r:"pos", texte:"Debout face à la garde", ids:""}, E("Saisis le pantalon tout en bas, près de la cheville", "L1"), V("Pied sur la hanche", 40), E("Bienvenue dans le cours", "L0")]},
  {t:120, n:"Le drag", l:[{r:"grip", texte:"Saisis le pantalon", ids:"L1"}, E("Tire la jambe en travers vers la gauche", "L2"), E("Tire avec les deux mains", "L4"), E("Garde le coude collé au genou", "L5"), E("Contrôle la hanche avec ta main gauche", "L2"), V("Main droite sur le genou", 135)]},
  {t:300, n:"Stabiliser", l:[E("Hanche contre hanche, poitrine lourde", "L8"), V("Genou au sol", 330)]}]};
const FB = {n:"x", a:"x", ch:[{t:0, n:"Tout", l:[E("a", "L1"), E("b", "L2"), E("c", "L8 L8")]}]};
const YT_MOCK = `window.YT = {Player: class { constructor(host, o){ this.o = o; this.t = o.playerVars.start || 0; this.st = -1; this.r = 1; const d = document.createElement('div'); d.className = 'yt-fake'; host.replaceWith(d);
  setInterval(() => { if (this.st === 1) this.t += .1 * this.r; }, 100); setTimeout(() => o.events.onReady(), 200); }
  getCurrentTime(){ return this.t; } seekTo(t){ this.t = t; } playVideo(){ this.st = 1; this.o.events.onStateChange({data:1}); } pauseVideo(){ this.st = 2; this.o.events.onStateChange({data:2}); }
  getPlayerState(){ return this.st; } setPlaybackRate(r){ this.r = r; } getDuration(){ return 600; } getVideoData(){ return {title:'Leg Drag Basics', author:'Coach Test'}; } }}; window.onYouTubeIframeAPIReady && window.onYouTubeIframeAPIReady();`;
(async () => {
  const b = await chromium.launch(), errs = [], fail = m => errs.push('FAIL ' + m);
  const ctx = await b.newContext({ ...devices['iPhone 13'], viewport:{width:390,height:844}, deviceScaleFactor:1, colorScheme:CS, serviceWorkers:'block', timezoneId:'Europe/Paris' });
  await ctx.addInitScript(`sessionStorage.setItem('kz-intro','1'); localStorage.setItem('kuzushi.gemseul','1'); if (!sessionStorage.getItem('i')) { sessionStorage.setItem('i','1'); localStorage.setItem('kuzushi.v1', ${JSON.stringify(JSON.stringify(v1))}); }`);
  const M = {posts:0, seq:[], hold:false, holdV:false, gets:{}};
  const cors = {'Access-Control-Allow-Origin':'*', 'Access-Control-Allow-Headers':'content-type,x-goog-api-key', 'Access-Control-Allow-Methods':'GET,POST,OPTIONS'};
  await ctx.route('https://generativelanguage.googleapis.com/**', async route => {
    const r = route.request(), json = (o, status = 200) => route.fulfill({status, headers:{...cors, 'content-type':'application/json'}, body:JSON.stringify(o)});
    if (r.method() === 'OPTIONS') return route.fulfill({status:204, headers:cors});
    if (r.headers()['x-goog-api-key'] !== KEY) return json({error:{message:'API key not valid'}}, 400);
    const done = (id, o) => { (M.resp ||= {})[id] = o; return json({id, status:'completed', steps:[{type:'model_output', content:[{type:'text', text:JSON.stringify(o)}]}]}); };
    if (r.method() === 'POST') { M.posts++; const body = JSON.parse(r.postData()), v = body.input[0], txt = body.input.find(x => x.type === 'text').text, m = body.model, th = body.generation_config?.thinking_level;
      const arr = k => { const i = txt.indexOf(k), t = txt.slice(i + k.length), e = t.indexOf('\nPoints : '); return JSON.parse(e < 0 ? t : t.slice(0, e)); };
      if (G.isListen(txt)) { const w = m === 'gemini-3.8-flash' ? 'ta' : m === 'gemini-3.6-flash' ? 'x' : 'tb'; M.seq.push(w); M[w + 'Model'] = m; M[w + 'Proc'] = v.processing || null; (M.listen ||= []).push([w, v.processing?.start_offset, v.processing?.end_offset]);
        const a0 = parseInt(v.processing?.start_offset ?? 0), b0 = v.processing?.end_offset != null ? parseInt(v.processing.end_offset) : 1e9;
        return done(w + M.posts, {lignes:(w === 'ta' ? TA : w === 'tb' ? TB : TX).filter(l => l.s >= a0 && l.s <= b0).map(({s, dit}) => ({s, dit}))}); }
      if (G.isTrad(txt)) { M.seq.push('y'); M.yModel = m; return done('y' + M.posts, G.trad(txt, G.tableOf(TA, TB, TX))); }
      if (G.isLook(txt)) { M.seq.push('o'); M.oModel = m; return done('o' + M.posts, {vu:[{s:40, texte:"Pied sur la hanche"}]}); }
      if (/Tu fais des fiches/.test(txt)) { const w = v.type === 'video' ? 'fa' : 'fb'; M.seq.push(w); M[w + 'Model'] = m; M[w + 'Txt'] = txt; (M[w + 'Think'] ||= []).push(th || null);
        if (w === 'fb' && th) return json({error:{message:'Invalid JSON payload received. Unknown name "thinking_level" at generation_config.'}}, 400);
        if (w === 'fa') { M.faPosts = (M.faPosts || 0) + 1; if (v.uri !== 'https://www.youtube.com/watch?v=dQw4w9WgXcQ') return json({error:{message:'bad uri'}}, 400); return json({id:'fa', status:'in_progress'}); }
        return done('fb', FB); }
      if (/questions de contrôle/.test(txt)) { M.seq.push('q'); M.qModel = m; M.qNotes = arr('Notes : ');
        /* 2.56.2 : quota du jour épuisé pour chaque modèle, l'un après l'autre : l'app passe au suivant, et n'attend le lendemain qu'après le dernier */
        if (!M.qOpen) { (M.qDayModels ||= []).push(m); return json({error:{code:429, message:'You exceeded your current quota.', details:[{violations:[{quotaId:'GenerateRequestsPerDayPerProjectPerModel-FreeTier'}]}]}}, 429); }
        return done('q', {q:M.qNotes.map(n => ({id:n.id, question:/Pied|Genou/.test(n.note) ? "Que font les jambes de l'attaquant ?" : "Que font les mains de l'attaquant ?"}))}); }
      if (/Tu regardes un passage/.test(txt)) { const Q = arr('Questions : '), w = m === 'gemini-3.8-flash' ? 'v' : 'w'; M.seq.push(w);
        if (Q.some(q => /hanche|genou|droite/i.test(q.question))) M.leak = 1; /* la question ne doit pas contenir la réponse */
        if (w === 'v' && v.resolution) { M.resRefused = 1; return json({error:{message:"Invalid value at 'input[0].resolution'."}}, 400); }
        if (w === 'v' && v.processing?.fps && !M.procRefused) { M.procRefused = v.processing; return json({error:{message:"Invalid input at 'input[0].processing'."}}, 400); }
        M[w + 'Model'] = m; M[w + 'Clip'] = v.processing; M[w + 'Res'] = v.resolution || null; M[w + 'Q'] = Q.length;
        const rep = Q.map(q => ({id:q.id, reponse:{u0:"Le pied de l'attaquant est posé sur la hanche du partenaire", u1:"La main gauche de l'attaquant tient le genou", u2:"Le genou de l'attaquant est posé au sol"}[q.id] || "?", visible:true}));
        if (w === 'v') { M.vRep = rep; return json({id:'v0', status:'in_progress'}); } return done('w0', {r:rep}); }
      if (/Tu compares/.test(txt)) { M.seq.push('j'); M.jModel = m; M.jThink = th; M.jD = arr('Notes : ');
        return done('j0', {d:M.jD.map(d => ({id:d.id, verdict:/Main droite/.test(d.note) ? 'cote' : 'ok', raison:''})), l:[]}); }
      if (/coach de grappling/.test(txt)) { M.seq.push('c'); M.cModel = m; M.cThink = th; return done('c', {pb:[{fiche:"Stabiliser", texte:"Genou au sol", raison:"incompatible avec la position debout"}]}); }
      return json({error:{message:'?'}}, 400); }
    const id = r.url().split('/').pop(); M.gets[id] = (M.gets[id] || 0) + 1;
    if (id === 'fa') { if (M.hold || M.gets.fa < 2) return json({id:'fa', status:'in_progress'}); return done('fa', FA); }
    if (id === 'v0') { if (M.holdV) return json({id:'v0', status:'in_progress'}); return done('v0', {r:M.vRep}); }
    if (M.resp?.[id]) return done(id, M.resp[id]); /* une demande finie, relue après la réouverture de l'app */
    return json({error:{message:'?'}}, 404);
  });
  await ctx.route('https://www.youtube.com/iframe_api', route => route.fulfill({status:200, contentType:'text/javascript', body:YT_MOCK}));
  await ctx.route('https://i.ytimg.com/**', route => route.fulfill({status:404, body:''}));
  const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error' && !/40\d|Failed to load resource/.test(m.text())) errs.push(m.text()); });
  const ov = async n => { const sw = await p.evaluate(() => document.documentElement.scrollWidth); if (sw > 390) errs.push('OVERFLOW ' + n); };
  const shot = async (o, el) => { try { await (el ? p.locator(el).screenshot({...o, timeout:15000}) : p.screenshot({...o, timeout:15000})); } catch (e) { console.log('capture ignorée'); } };
  await p.goto((process.env.BASE || 'http://localhost:8791') + '/'); await p.waitForTimeout(600);
  await p.evaluate(() => { if (typeof BGX !== 'undefined') BGX.hold = true; go("seances", "videos"); }); await p.waitForTimeout(300);
  // sans clé : on le dit
  await p.click('[data-act="c-add"]'); await p.waitForSelector('#g-url'); await p.fill('#g-url', 'https://youtu.be/dQw4w9WgXcQ'); await p.click('[data-act="g-new"]'); await p.waitForTimeout(150);
  if (!/clé Gemini/.test(await p.textContent('#g-err'))) fail('clé manquante non signalée');
  await shot({path:OUT + '0-ajouter.png'});
  // la clé : contrôlée, gardée sur le téléphone, jamais dans la sauvegarde
  await p.evaluate(() => { closeSheet(); go("profil", "gemini"); }); await p.waitForTimeout(300); await ov('clé');
  await p.fill('#g-key', 'pas une clé'); await p.click('[data-act="g-key-save"]'); if (await p.evaluate(() => gemKey())) fail('clé invalide acceptée');
  await p.fill('#g-key', KEY); await p.click('[data-act="g-key-save"]'); await p.waitForTimeout(200);
  if (await p.evaluate(() => gemKey()) !== KEY) fail('clé non enregistrée');
  if (await p.evaluate(k => JSON.stringify(DB).includes(k), KEY)) fail('clé présente dans les données sauvegardées');
  await shot({path:OUT + '1-cle.png'});
  // lien invalide, puis lien valable
  await p.evaluate(() => go("seances", "videos")); await p.click('[data-act="c-add"]'); await p.waitForSelector('#g-url');
  await p.fill('#g-url', 'https://vimeo.com/123'); await p.click('[data-act="g-new"]'); await p.waitForTimeout(150);
  if (!/lien de vidéo YouTube/.test(await p.textContent('#g-err'))) fail('lien non YouTube accepté');
  M.hold = true;
  await p.fill('#g-url', 'https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=42s'); await p.click('[data-act="g-new"]'); await p.waitForTimeout(1500);
  if (await p.evaluate(() => state.sub) !== 'analyse') fail('écran d\'analyse'); await ov('analyse');
  await p.waitForFunction(() => gJob()?.req?.fa?.st === 'run' && document.querySelector('li.run [data-since]'), null, {timeout:30000}).catch(() => {});
  const live1 = await p.evaluate(() => document.querySelector('[data-since]')?.textContent); await p.waitForTimeout(2100); const live2 = await p.evaluate(() => document.querySelector('[data-since]')?.textContent);
  console.log('temps écoulé', live1, '→', live2); if (!live1 || live1 === live2) fail('pas de retour en direct pendant l\'analyse');
  await shot({path:OUT + '2-analyse.png'});
  // fermeture de l'app pendant l'analyse : reprise sans relancer une nouvelle analyse
  await p.reload(); await p.waitForTimeout(1200); M.hold = false; M.holdV = true;
  await p.evaluate(() => go("seances", "analyse"));
  await p.waitForFunction(() => gJob()?.published, null, {timeout:60000}).catch(async () => { fail('fiches jamais publiées'); console.log('état', JSON.stringify(await p.evaluate(() => ({j:gJob(), st:gState}))).slice(0, 2500)); });
  const early = await p.evaluate(() => ({n:(P().courses || []).length, chk:P().courses?.[0]?.chk, card:document.querySelector('.ga')?.innerText || ''}));
  if (early.n !== 1 || !early.chk || !/Fiches publiées/.test(early.card)) fail('fiches pas disponibles pendant la vérification');
  // quota du jour atteint pour les questions de contrôle : attente jusqu'à 9 h, affichée ; puis reprise
  await p.waitForFunction(() => gJob()?.req?.q?.day, null, {timeout:30000}).catch(() => fail('quota du jour non reconnu'));
  const qd = await p.evaluate(() => { const q = gJob().req.q; return {h:new Date(q.at).toLocaleTimeString('fr-FR', {timeZone:'Europe/Paris', hour:'2-digit', minute:'2-digit'}), ahead:(q.at - Date.now()) / 3600e3}; });
  await p.waitForTimeout(1200); const qtxt = await p.textContent('.ga-steps');
  console.log('quota du jour', JSON.stringify(qd)); if (qd.h !== '09:05' || qd.ahead <= 0 || qd.ahead > 24 || !/quota du jour atteint chez Google, reprise vers 09:05/.test(qtxt)) fail('reprise après le quota du jour : ' + qtxt);
  await shot({path:OUT + '4-publiees.png'});
  const qm = [...new Set(M.qDayModels || [])]; console.log('modèles essayés avant d\'attendre', JSON.stringify(qm));
  if (qm.length !== 6 || !/flash-lite/.test(qm[0])) fail('quota du jour : chaque modèle essayé avant d\'attendre ' + JSON.stringify(qm));
  M.qOpen = 1; await p.evaluate(() => { localStorage.removeItem('kuzushi.gemex'); const J = gJob(); J.req.q.at = Date.now() - 1000; gSave(J); });
  await p.waitForFunction(() => gJob()?.req?.v0?.st === 'run', null, {timeout:30000}).catch(() => fail('vérification à l\'aveugle jamais lancée'));
  const fk = await p.evaluate(() => { go("ecole", "fiche:" + P().courses[0].id + ":0"); return !!document.querySelector('.fk-chk'); });
  const qz0 = await p.evaluate(() => qzPool("cours", P().courses[0].id).length); if (!fk || qz0 !== 0) fail('fiche en vérification : bandeau ou quiz ' + JSON.stringify([fk, qz0]));
  await p.evaluate(() => go("ecole", "analyse"));
  M.holdV = false;
  await p.waitForFunction(() => !gJob(), null, {timeout:90000}).catch(async () => { fail('analyse jamais terminée'); console.log('état', JSON.stringify(await p.evaluate(() => ({j:gJob(), st:gState}))).slice(0, 2500)); });
  await p.waitForTimeout(500);
  console.log('ordre des demandes', M.seq.join(' '));
  console.log('modèles', JSON.stringify({ta:M.taModel, tb:M.tbModel, x:M.xModel, fa:M.faModel, fb:M.fbModel, q:M.qModel, v:M.vModel, w:M.wModel, j:M.jModel, c:M.cModel}));
  if (M.faPosts !== 1) fail('analyse relancée au lieu de reprise : ' + M.faPosts + ' extractions');
  if (M.taModel !== 'gemini-3.8-flash' || !/flash-lite/.test(M.tbModel) || M.xModel !== 'gemini-3.6-flash' || M.faModel !== 'gemini-3.8-flash' || M.fbModel !== 'gemini-3.6-flash' || !/flash-lite/.test(M.qModel) || M.vModel !== 'gemini-3.8-flash' || M.wModel !== 'gemini-3.6-flash' || !/flash-lite/.test(M.jModel) || M.cModel !== 'gemini-3.8-flash') fail('modèles par étape');
  // 2.56 : écoute par passages de 5 min ; troisième écoute sur les phrases d'une seule écoute et les silences de plus de 90 s
  const LS = w => JSON.stringify((M.listen || []).filter(x => x[0] === w).map(x => x.slice(1)));
  console.log('passages écoutés', LS('ta'), LS('x'));
  if (LS('ta') !== JSON.stringify([['0s', '300s'], ['300s', '600s']]) || LS('tb') !== LS('ta') || LS('x') !== JSON.stringify([['20s', '300s'], ['300s', '600s']]) /* 2.56.6 : 5:00–10:00 presque vide (moins d'une phrase par minute) : réécouté en entier */) fail('passages écoutés : ' + LS('ta') + ' ' + LS('x'));
  if (M.yModel && !/flash-lite/.test(M.yModel) || !M.yModel || !/flash-lite/.test(M.oModel || '')) fail('traduction et images par le modèle léger ' + JSON.stringify([M.yModel, M.oModel]));
  if (M.seq.indexOf('x') > M.seq.indexOf('fa') || M.seq.indexOf('tb') > M.seq.indexOf('fa')) fail('les fiches doivent attendre la double écoute');
  const ft = M.faTxt || ''; if (!/L1 \[20\] Saisis le pantalon en bas/.test(ft) || /L0 \[5\]/.test(ft) || !/L5 \[200\]/.test(ft) || !/L2 \[130\] Tire la jambe en travers vers la gauche/.test(ft) || /L3 \[131\]/.test(ft) || !/Leg Drag Basics/.test(ft) || !/ankle → cheville/.test(ft) || /underhook →/.test(ft) || /source": "vu"/.test(M.fbTxt) && false) fail('phrases données aux extractions (sans l\'intro ni la phrase démentie), titre, lexique');
  if (JSON.stringify(M.fbThink) !== JSON.stringify(['high', null]) || JSON.stringify(M.faThink) !== JSON.stringify(['high']) || M.jThink !== 'high' || M.cThink !== 'high') fail('réflexion poussée et repli : ' + JSON.stringify([M.faThink, M.fbThink, M.jThink, M.cThink]));
  if (!M.resRefused || M.vRes || M.wRes || !M.procRefused?.fps || M.procRefused.start_offset !== '34s' || JSON.stringify(M.vClip) !== JSON.stringify({type:'static', start_offset:'34s', end_offset:'336s'}) || M.vQ !== 3 || M.wQ !== 3 || M.leak) fail('passages revus à l\'aveugle : ' + JSON.stringify([M.resRefused, M.procRefused, M.vClip, M.vRes, M.wRes, M.vQ, M.wQ, M.leak]));
  if (M.jD?.length !== 3 || M.jD.some(d => !/attaquant/.test(d.description1) || !/attaquant/.test(d.description2))) fail('comparaison : deux descriptions par détail ' + JSON.stringify(M.jD));
  const RAW = await p.evaluate(async () => { const c = P().courses[0]; const r = await VDB.get(c.id, 'raw'); return r && {n:r.rap.lignes.length, no:r.rap.lignes.filter(x => x.st === 'no').length, vu:r.rap.vu.length, raw:c.raw}; });
  console.log('source gardée', JSON.stringify(RAW)); if (!RAW || RAW.n !== 9 || RAW.no !== 1 || RAW.vu !== 1 || !RAW.raw) fail('source mot à mot gardée');
  const C = await p.evaluate(() => (P().courses || [])[0]);
  console.log('cours', C && JSON.stringify({chk:C.chk, rel:C.rel, ch:C.ch.map(c => ({n:c.n, t:c.t, det:c.det, doute:c.doute, idee:c.idee, pos:c.pos, grip:c.grip, retire:c.retire}))}));
  if (!C || C.yt !== 'dQw4w9WgXcQ' || C.src !== 'youtube' || C.ch.length !== 3 || C.chk) fail('cours publié');
  else { const [a, d, e] = C.ch, why = (f, t) => (f.retire || []).find(r => r[0] === t)?.[2] || '';
    if (JSON.stringify(a.det) !== JSON.stringify([["Saisis le pantalon tout en bas, près de la cheville", 20], ["Pied sur la hanche", 40, "vu"]]) || a.doute || a.idee !== "Tenir le pantalon" || a.pos) fail('fiche 1');
    if (!/aucune phrase dite/.test(why(a, "Bienvenue dans le cours")) || !/aucune phrase dite/.test(why(a, "Debout face à la garde"))) fail('fiche 1 : intro et ligne sans phrase retirées');
    // 2.56 : une ligne d'une seule extraction reste ; une phrase d'une seule écoute aussi (non recoupée) ; la phrase démentie (côté opposé) non
    if (JSON.stringify(d.det) !== JSON.stringify([["Tire la jambe en travers vers la gauche", 130], ["Tire avec les deux mains", 140], ["Garde le coude collé au genou", 200]]) || JSON.stringify(d.grip) !== JSON.stringify(["Saisis le pantalon"])) fail('fiche 2 : lignes gardées');
    if (!/aucune phrase dite/.test(why(d, "Contrôle la hanche avec ta main gauche")) || !/inversés/.test(why(d, "Main droite sur le genou")) || (d.retire || []).length !== 2) fail('fiche 2 : retraits (ligne inventée, côté inversé)');
    if (JSON.stringify(e.det) !== JSON.stringify([["Hanche contre hanche, poitrine lourde", 310]]) || !/^relecture/.test(why(e, "Genou au sol"))) fail('fiche 3 : relecture critique');
    const {diag, ...rel0} = C.rel || {}; if (JSON.stringify(rel0) !== JSON.stringify({tr:[5, 9], x2:true, vu:[1, 3], det:6, ret:5, open:0, by:"gemini"}) || JSON.stringify(diag?.t?.[0]) !== JSON.stringify({a:5, b:5, x:2, u:8, ok:4, no:1, cjk:[0, 0, 0]}) || diag?.e?.[0]?.[1] !== 'done') fail('fiabilité ' + JSON.stringify(C.rel)); }
  const carnet = await p.evaluate(() => JSON.parse(localStorage.getItem('kuzushi.gemerr') || '[]').map(e => e.t)); console.log('carnet', JSON.stringify(carnet));
  if (carnet.length !== 5 || carnet.includes("Tire avec les deux mains") || !carnet.includes("Contrôle la hanche avec ta main gauche")) fail('carnet d\'erreurs');
  if (!/Contrôle la hanche avec ta main gauche/.test(await p.evaluate(() => gPromptE({tr:[]}, true)))) fail('carnet renvoyé à Gemini');
  // comparaison des deux écoutes : ce qui ne doit pas jeter de phrases justes
  const CMP = await p.evaluate(() => { const l = (s, dit) => ({s, dit, fr:dit});
    const A = [l(1210, "Grab the pants low near the ankle"), l(1250, "Drag the leg across to the left"), l(1300, "Pull with both hands right now"), l(1340, "Keep your elbow tight to your knee"), l(1400, "Hip to hip chest heavy"), l(1450, "Step over the leg and turn your hips")];
    const zh = [l(1210, "抓住裤子低处靠近脚踝"), l(1250, "把腿拖过去到左边"), l(1300, "双手拉"), l(1340, "肘部贴紧膝盖"), l(1400, "髋对髋胸口压重"), l(1450, "跨过腿转髋")];
    const rel = gLines({lignes:[{s:10, dit:"a", fr:"a"}, {s:300, dit:"b", fr:"b"}, {s:590, dit:"c", fr:"c"}]}, 1200, 1800).map(x => x.s);
    const late = A.map(x => l(x.s + 22, x.dit)); /* l'autre modèle place les secondes 22 s plus loin */
    const run = (B, X) => { const J = {tx:{a:{0:A}, b:{0:B}, x:{0:X}}}; const r = gSlice(J, 0).map(x => x.st).join(""); return r + (J.tst[0].guard ? "+garde" : ""); };
    const wrong = A.map(x => l(x.s, "something completely different here"));
    return {rel, sousTitres:run(zh, null), vide:run([], null), decale:run(late, null), cote:gCmp(l(1250, "Drag the leg across to the left"), [l(1252, "Drag the leg across to the right")]), garde:run(wrong, null)}; });
  console.log('comparaison', JSON.stringify(CMP));
  if (JSON.stringify(CMP.rel) !== '[1210,1500,1790]') fail('secondes comptées depuis le début du passage, recalées');
  if (CMP.sousTitres !== 'nananananana' || CMP.vide !== 'nananananana') fail('écoute en sous-titres chinois ou vide : pas un démenti');
  if (CMP.decale !== 'okokokokokok') fail('secondes décalées entre modèles');
  if (CMP.cote !== 'cote') fail('côté opposé au même instant : démenti');
  if (CMP.garde !== 'na'.repeat(12)) fail('écoutes qui ne concordent pas : rien n\'est jeté, tout est gardé « non recoupé »');
  // cours long : extraction par passages de 20 min, chacun avec ses phrases
  const LONG = await p.evaluate(() => { const tr = [10, 1700, 1850, 3500, 3700].map((s, i) => ({id:"L" + i, s, dit:"x", fr:"Phrase " + s, ens:true, st:"ok"})), J = {tr, dur:4007, eN:4};
    return [0, 1, 2, 3].map(k => { const t = gPromptE(J, true, k); return [(t.match(/Le passage va de (\d+) s à (\d+) s/) || []).slice(1).join('-'), (t.match(/Phrase \d+/g) || []).join(',')]; }); });
  console.log('passages', JSON.stringify(LONG)); if (JSON.stringify(LONG) !== JSON.stringify([["0-1200", "Phrase 10"], ["1200-2400", "Phrase 1700,Phrase 1850"], ["2400-3600", "Phrase 3500"], ["3600-4007", "Phrase 3700"]])) fail('extraction par passages');
  await p.evaluate(id => go("ecole", "video:" + id), C.id); await p.waitForTimeout(400);
  const relT = await p.evaluate(() => document.querySelector('.v-rel')?.textContent || ''); console.log('fiabilité affichée', relT);
  if (!/56 % des phrases confirmées par deux écoutes/.test(relT) || !/la plus complète gardée/.test(relT) || !/1 détail visuel confirmé deux fois sur 3/.test(relT)) fail('fiabilité affichée');
  await p.click('details.v-about > summary'); await p.waitForTimeout(200); // 2.52 : la fiabilité est repliée dans « À propos de l'analyse »
  await p.click('.v-diag summary'); await p.waitForTimeout(200); const dg = await p.textContent('.v-diag'); console.log('détails', dg.replace(/\s+/g, ' ').slice(0, 300)); if (!/Écoute 0:00 : 5 phrases \(autre écoute 5, troisième 2\) · 8 en tout · 4 confirmées, 1 démenties/.test(dg) || !/Fiches dès 0:00 : faites/.test(dg)) fail('détails de l\'analyse');
  await shot({path:OUT + '6-cours.png'});
  await p.evaluate(id => go("ecole", `fiche:${id}:1`), C.id); await p.waitForTimeout(500);
  await p.click('.fk-ret summary'); await p.waitForTimeout(200); if (!/Retiré par la vérification \(2\)/.test(await p.textContent('.fk-ret'))) fail('lignes retirées en bas de la fiche');
  await shot({path:OUT + '5-retire.png'}, '.fk-ret'); await ov('fiche vérifiée');
  if (await p.evaluate(() => qzPool("cours", P().courses[0].id).length) !== 3) fail('quiz rouvert après la vérification');
  const src = await p.evaluate(async id => { await srcSheet(id, 1); await new Promise(ok => setTimeout(ok, 300)); return document.querySelector('.sheet')?.innerText || ''; }, C.id); console.log('source fiche 2', src.replace(/\n/g, ' | ').slice(0, 400)); await p.evaluate(() => closeSheet());
  if (!/entendu autrement à la réécoute/i.test(src)) fail('phrase démentie signalée dans la source');
  // lecture : lecteur YouTube habillé par l'app, extrait en boucle
  await p.evaluate(id => go("seances", `fiche:${id}:1`), C.id); await p.waitForTimeout(800);
  if (!await p.locator('#vstudy.is-yt').count()) fail('lecteur YouTube absent');
  await p.evaluate(id => { (P().vseg ||= {})[fkey(vidOf(id), 1)] = [120, 123]; VS.key = null; render(); }, C.id); await p.waitForTimeout(500);
  if (await p.evaluate(() => VS.vd.paused)) await p.click('[data-act="vs-play"]');
  await p.waitForTimeout(4200);
  const L = await p.evaluate(() => ({t:VS.vd.currentTime, loops:VS.loops})); console.log('boucle YouTube', JSON.stringify(L));
  if (L.loops < 1 || L.t < 119.9 || L.t > 123.1) fail('boucle sur YouTube');
  await p.click('[data-act="vs-rate"]'); if (await p.evaluate(() => VS.vd.playbackRate) !== .5) fail('vitesse YouTube');
  await shot({path:OUT + '3-lecteur.png'});
  const pd = await p.evaluate(() => gProbeDur({yt:'dQw4w9WgXcQ'})); console.log('durée mesurée', pd); if (pd !== 600) fail('durée YouTube mesurée avant les fiches');
  // partage : le lien YouTube voyage avec les fiches
  const sh = await p.evaluate(id => { const v = vidOf(id); const {local, added, ...c} = v; return courseParse(JSON.stringify({kuzushi:"cours", valide:true, ...c})).course; }, C.id);
  if (sh.yt !== 'dQw4w9WgXcQ') fail('lien YouTube perdu au partage');
  // l'état de l'iPhone : double écoute faite, extraction ratée avec la 2.40.0 → reprise sur l'extraction seule, par la 2.40.1
  const before = M.posts, seq0 = M.seq.length; M.gets.fa = 0;
  await p.evaluate(() => { gState.err = null; const tr = [[5, "Welcome", "Bienvenue", false], [20, "Grab the pants low, near the ankle", "Saisis le pantalon en bas, près de la cheville"], [130, "Drag the leg across to the left", "Tire la jambe en travers vers la gauche"], [140, "Pull with both hands", "Tire avec les deux mains"], [200, "Keep your elbow tight", "Garde le coude collé au genou"], [310, "Hip to hip, chest heavy", "Hanche contre hanche, poitrine lourde"]]
      .map(([s, dit, fr, e], i) => ({id:"L" + i, s, dit, fr, ens:e !== false, st:i === 4 ? "no" : "ok"}));
    gSave({url:"https://www.youtube.com/watch?v=dQw4w9WgXcQ", yt:"dQw4w9WgXcQ", at:Date.now(), pv:5, dur:600, probed:true, tN:1, tr, trN:{ok:5, all:6}, mods:{a:"gemini-3.8-flash", lite:"gemini-3.5-flash-lite", b:"gemini-3.6-flash"},
      req:{ta0:{st:"done"}, tb0:{st:"done"}, x0:{st:"done"}, fa:{st:"err", msg:"Google n'a pas pu traiter cette partie"}, fb:{st:"done"}}, fb:{ch:[]}}); gRun(); });
  await p.waitForFunction(() => !gJob(), null, {timeout:90000}).catch(async () => fail('reprise de l\'analyse de l\'iPhone : ' + JSON.stringify(await p.evaluate(() => ({j:gJob()?.req, err:gState.err}))).slice(0, 800)));
  const seq1 = M.seq.slice(seq0); console.log('reprise iPhone', seq1.join(' '), JSON.stringify(await p.evaluate(() => P().courses[0]?.rel)));
  if (seq1.some(x => /^t|^x/.test(x)) || seq1[0] !== 'fa' || !seq1.includes('fb')) fail('la reprise doit refaire l\'extraction seule');
  console.log('errors', JSON.stringify(errs)); process.exitCode = errs.length ? 1 : 0; await b.close();
})();
