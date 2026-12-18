// 2.122 : réviser aussi sur le PC. Le téléphone envoie une copie dans le dépôt privé (sync/), le lien « Sur ton PC »
// branche le PC et propose de la reprendre ; ce qui change sur le PC repart tout seul, le téléphone le propose à l'ouverture
// sans rien écraser, et reprendre garde les séances notées seulement sur le téléphone. Plus les raccourcis clavier des cartes.
const { chromium, devices } = require('playwright');
const CS = process.env.CS || 'light';
const REPO = 'moi/fiches', TOKEN = 'github_pat_' + 'x'.repeat(30);
const files = {}; let puts = 0;
const det = n => Array.from({length:n}, (_, j) => [`Étape ${j + 1} du passage, avec assez de mots pour une vraie ligne`, 20 + j * 5]);
const COURSE = {id:"pc-c", n:"Passer la garde", a:"Coach", dur:600, lang:"anglais", src:"youtube", yt:"abcdefghijk", d:"Un cours.",
  ch:Array.from({length:4}, (_, i) => ({t:i * 60, n:`Technique ${i + 1}`, pos:"Garde ouverte adverse", idee:`Passer la garde de la façon ${i + 1}.`, det:det(3), err:["Ne recule pas la tête"]}))};
const v1 = {v:1, logs:{}, prof:{age:24, height:173, startW:71.4, blockStart:"2026-11-23", weights:{}}, meta:{onboarded:true, hideInstall:true}};
async function fakeGh(ctx){
  await ctx.route('https://api.github.com/**', async r => {
    const u = new URL(r.request().url()), m = /^\/repos\/moi\/fiches\/contents\/(.+)$/.exec(u.pathname), meth = r.request().method();
    if (!m) return r.fulfill({status:404, body:'{}'});
    const path = decodeURIComponent(m[1]), raw = /raw/.test(r.request().headers()['accept'] || '');
    if (meth === 'PUT') { const b = JSON.parse(r.request().postData()); const old = files[path];
      if (old && b.sha !== old.sha) return r.fulfill({status:409, body:'{"message":"sha"}'});
      files[path] = {buf:Buffer.from(b.content, 'base64'), sha:'s' + (++puts)}; return r.fulfill({status:200, contentType:'application/json', body:JSON.stringify({content:{sha:files[path].sha}})}); }
    const f = files[path]; if (!f) return r.fulfill({status:404, body:'{}'});
    if (raw) return r.fulfill({status:200, body:f.buf});
    return r.fulfill({status:200, contentType:'application/json', body:JSON.stringify({sha:f.sha, size:f.buf.length})});
  });
}
(async () => {
  const b = await chromium.launch(), errs = [], fail = m => errs.push('FAIL ' + m);
  const open = async (dev, seed) => {
    const ctx = await b.newContext({...dev, colorScheme:CS, serviceWorkers:'block', timezoneId:'Europe/Paris'});
    await ctx.clock.setSystemTime(new Date('2026-12-18T19:00:00+01:00'));
    await ctx.addInitScript(`sessionStorage.setItem('kz-intro','1'); if (!sessionStorage.getItem('i')) { sessionStorage.setItem('i','1'); ${seed ? `localStorage.setItem('kuzushi.v1', ${JSON.stringify(JSON.stringify(seed))}); localStorage.setItem('kuzushi.ghclaude', ${JSON.stringify(JSON.stringify({repo:REPO, token:TOKEN}))});` : ''} }`);
    await fakeGh(ctx);
    const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error' && !/Failed to load resource|youtube|bilibili/i.test(m.text())) errs.push(m.text()); });
    return p; };
  const BASE = process.env.BASE || 'http://localhost:8791';
  const tel = await open({...devices['iPhone 13'], viewport:{width:390, height:844}, deviceScaleFactor:1}, v1);
  await tel.goto(BASE + '/'); await tel.waitForTimeout(700);
  await tel.evaluate(c => { if (typeof BGX !== 'undefined') BGX.hold = true; courseSave(c); vSync(); putLog({date:"2026-12-17", kind:"tapis", note:"seulement sur le téléphone"}); flush(); }, COURSE);

  // 1. Le téléphone se branche et envoie sa copie
  await tel.evaluate(() => go('profil', 'pc')); await tel.waitForTimeout(300);
  if (!await tel.locator('[data-act="sync-on"]').count()) fail('écran Sur ton PC : bouton Brancher');
  if (await tel.evaluate(() => document.documentElement.scrollWidth) > 390) errs.push('OVERFLOW pc');
  await tel.click('[data-act="sync-on"]'); await tel.waitForFunction(() => syncSt()?.sent, null, {timeout:15000}).catch(() => fail('envoi du téléphone'));
  if (!files['sync/tako.json.gz'] || !files['sync/etat.json']) fail('fichiers sync/ dans le dépôt : ' + Object.keys(files));
  if (files['sync/tako.json.gz'] && files['sync/tako.json.gz'].buf[0] !== 0x1f) fail('copie compressée (gzip)');
  const link = await tel.evaluate(() => syncLink());
  if (!/#cle=/.test(link)) fail('lien pour le PC : ' + link);

  // 2. Le PC, tout neuf, ouvre le lien : il se branche et reprend la copie
  const pc = await open({viewport:{width:1440, height:900}}, null);
  await pc.goto(BASE + '/' + link.slice(link.indexOf('#'))); await pc.waitForTimeout(700);
  await pc.waitForSelector('[data-act="sync-take"]', {timeout:15000}).catch(() => fail('PC : proposition de reprendre'));
  if (/#cle=/.test(await pc.evaluate(() => location.href))) fail('la clé reste dans la barre d\'adresse');
  await pc.click('[data-act="sync-take"]'); await pc.waitForTimeout(500);
  const P1 = await pc.evaluate(() => ({c:VIDEOS.some(v => v.id === 'pc-c'), on:DB.meta.onboarded, tab:state.tab, log:!!DB.logs['2026-12-17_tapis'], tok:!!clCfg().token, ami:!!clCfg().ami, sync:!!syncSt()?.on}));
  if (!P1.c || !P1.on || P1.tab !== 'ecole' || !P1.log || !P1.tok || P1.ami || !P1.sync) fail('PC après reprise : ' + JSON.stringify(P1));

  // 3. Au clavier, des cartes sur le PC ; la progression repart toute seule
  await pc.evaluate(() => cardsStart('tout')); await pc.waitForTimeout(300);
  await pc.keyboard.press('Space'); await pc.waitForTimeout(150);
  if (!await pc.locator('.cd-a').count()) fail('Espace : voir la réponse');
  await pc.keyboard.press('2'); await pc.waitForTimeout(150);
  const at = await pc.evaluate(() => state.cards.at);
  if (at !== 1) fail('2 : je savais, carte suivante (at=' + at + ')');
  await pc.keyboard.press('Escape'); await pc.waitForTimeout(200);
  if (await pc.evaluate(() => state.sub) === 'cartes') fail('Échap : revenir');
  const sr = await pc.evaluate(() => allFiches().filter(z => vk(z.k).sr).length);
  if (sr !== 1) fail('carte notée sur le PC : ' + sr);
  const n0 = puts; await pc.evaluate(() => syncTick()); await pc.waitForTimeout(500);
  if (puts <= n0) fail('le PC envoie ce qui a changé');
  const n1 = puts; await pc.evaluate(() => syncTick()); await pc.waitForTimeout(300);
  if (puts !== n1) fail('rien de changé : rien d\'envoyé');

  // 4. Le téléphone : il n'écrase pas la copie du PC, il propose de la reprendre et garde sa séance du jour
  await tel.evaluate(() => { putLog({date:"2026-12-18", kind:"tapis", note:"ce soir"}); flush(); });
  const sent = await tel.evaluate(() => syncSend({quiet:true}));
  if (sent !== false) fail('le téléphone écrase la copie plus récente du PC');
  await tel.evaluate(() => { SY.asked = 0; return syncLook(); }); await tel.waitForTimeout(400);
  const tt = await tel.evaluate(() => document.getElementById('toast')?.innerText || '');
  if (!/PC est prêt/.test(tt) || !/Reprendre/.test(tt)) fail('téléphone : proposition « Reprendre » : ' + tt);
  await tel.click('#toast button'); await tel.waitForSelector('[data-act="sync-take"]', {timeout:10000}).catch(() => fail('téléphone : feuille Reprendre'));
  await tel.click('[data-act="sync-take"]'); await tel.waitForTimeout(400);
  const T2 = await tel.evaluate(() => ({sr:allFiches().filter(z => vk(z.k).sr).length, soir:!!DB.logs['2026-12-18_tapis'], av:!!localStorage.getItem('kuzushi.avantsync')}));
  if (T2.sr !== 1 || !T2.soir || !T2.av) fail('téléphone après reprise : ' + JSON.stringify(T2));
  const n2 = puts; await tel.evaluate(() => syncTick()); await tel.waitForTimeout(500);
  if (puts <= n2) fail('le téléphone renvoie sa séance du soir après la reprise');

  await b.close();
  console.log(errs.length ? errs.join('\n') : 'pc OK'); process.exitCode = errs.length ? 1 : 0;
})();
