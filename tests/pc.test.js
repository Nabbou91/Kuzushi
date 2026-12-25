// 2.122.1 : les sauvegardes sur GitHub. Le téléphone sauvegarde dans le dépôt privé (sauvegardes/<date>_<appareil>.json.gz),
// le lien « #cle=… s:1 » branche un PC tout neuf et ouvre la liste, on récupère, on révise au clavier, on sauvegarde du PC,
// et le téléphone récupère la sauvegarde du PC. On garde 20 sauvegardes par appareil : les plus anciennes partent, sauf la dernière de
// chaque semaine (2.144 : le détail de la règle est essayé dans attente.test.js).
const { chromium, devices } = require('./pw');
const CS = process.env.CS || 'light';
const REPO = 'moi/fiches', TOKEN = 'github_pat_' + 'x'.repeat(30);
const files = {}; let n = 0;
const det = k => Array.from({length:k}, (_, j) => [`Étape ${j + 1} du passage, avec assez de mots pour une vraie ligne`, 20 + j * 5]);
const COURSE = {id:"pc-c", n:"Passer la garde", a:"Coach", dur:600, lang:"anglais", src:"youtube", yt:"abcdefghijk", d:"Un cours.",
  ch:Array.from({length:4}, (_, i) => ({t:i * 60, n:`Technique ${i + 1}`, pos:"Garde ouverte adverse", idee:`Passer la garde de la façon ${i + 1}.`, det:det(3), err:["Ne recule pas la tête"]}))};
const v1 = {v:1, logs:{}, prof:{age:24, height:173, startW:71.4, blockStart:"2026-11-23", weights:{}}, meta:{onboarded:true, hideInstall:true}};
/* 21 vieilles sauvegardes déjà là : la prochaine fait retirer les plus anciennes */
for (let i = 1; i <= 21; i++) files[`sauvegardes/2026-11-${String(i).padStart(2, '0')}_10-00-00_iPhone.json.gz`] = {buf:Buffer.from('x'), sha:'old' + i};
async function fakeGh(ctx){
  await ctx.route('https://api.github.com/**', async r => {
    const u = new URL(r.request().url()), m = /^\/repos\/moi\/fiches\/contents\/(.+)$/.exec(u.pathname), meth = r.request().method();
    if (!m) return r.fulfill({status:404, body:'{}'});
    const path = decodeURIComponent(m[1]), raw = /raw/.test(r.request().headers()['accept'] || '');
    if (meth === 'PUT') { if (files[path]) return r.fulfill({status:422, body:'{"message":"sha"}'});
      files[path] = {buf:Buffer.from(JSON.parse(r.request().postData()).content, 'base64'), sha:'s' + (++n)}; return r.fulfill({status:201, contentType:'application/json', body:'{}'}); }
    if (meth === 'DELETE') { if (files[path]?.sha !== JSON.parse(r.request().postData()).sha) return r.fulfill({status:409, body:'{}'}); delete files[path]; return r.fulfill({status:200, body:'{}'}); }
    if (path === 'sauvegardes') return r.fulfill({status:200, contentType:'application/json', body:JSON.stringify(Object.keys(files).filter(k => k.startsWith('sauvegardes/')).map(k => ({name:k.slice(12), sha:files[k].sha, size:files[k].buf.length, type:'file'})))});
    const f = files[path]; if (!f) return r.fulfill({status:404, body:'{}'});
    return raw ? r.fulfill({status:200, body:f.buf}) : r.fulfill({status:200, contentType:'application/json', body:JSON.stringify({sha:f.sha})});
  });
}
(async () => {
  const b = await chromium.launch(), errs = [], fail = m => errs.push('FAIL ' + m);
  const open = async (dev, seed, t) => {
    const ctx = await b.newContext({...dev, colorScheme:CS, serviceWorkers:'block', timezoneId:'Europe/Paris'});
    await ctx.clock.setSystemTime(new Date(t));
    await ctx.addInitScript(`sessionStorage.setItem('kz-intro','1'); if (!sessionStorage.getItem('i')) { sessionStorage.setItem('i','1'); ${seed ? `localStorage.setItem('kuzushi.v1', ${JSON.stringify(JSON.stringify(seed))}); localStorage.setItem('kuzushi.ghclaude', ${JSON.stringify(JSON.stringify({repo:REPO, token:TOKEN}))});` : ''} }`);
    await fakeGh(ctx);
    const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error' && !/Failed to load resource|youtube|bilibili/i.test(m.text())) errs.push(m.text()); });
    return p; };
  const BASE = process.env.BASE || 'http://localhost:8791';
  const tel = await open({...devices['iPhone 13'], viewport:{width:390, height:844}, deviceScaleFactor:1}, v1, '2026-12-18T19:00:00+01:00');
  await tel.goto(BASE + '/'); await tel.waitForTimeout(700);
  await tel.evaluate(c => { if (typeof BGX !== 'undefined') BGX.hold = true; courseSave(c); vSync(); putLog({date:"2026-12-17", kind:"tapis", note:"du téléphone"}); flush(); }, COURSE);

  // 1. Le téléphone sauvegarde sur GitHub ; la liste se met à jour, les plus anciennes partent
  await tel.evaluate(() => go('profil', 'pc')); await tel.waitForTimeout(500);
  if (await tel.locator('[data-act="bk-get"]').count() !== 21) fail('liste des sauvegardes existantes');
  if (await tel.evaluate(() => document.documentElement.scrollWidth) > 390) errs.push('OVERFLOW pc');
  await tel.click('[data-act="bk-save"]'); await tel.waitForFunction(() => !BK.busy && DB.meta.lastGh, null, {timeout:15000}).catch(() => fail('sauvegarde du téléphone'));
  const mine = Object.keys(files).find(k => /_iPhone\.json\.gz$/.test(k) && k.includes('2026-12-18'));
  if (!mine || files[mine].buf[0] !== 0x1f) fail('fichier sauvegardé (gzip) : ' + mine);
  const nb = Object.keys(files).filter(k => k.startsWith('sauvegardes/')).length;
  if (nb !== 20 || !files['sauvegardes/2026-11-01_10-00-00_iPhone.json.gz'] || files['sauvegardes/2026-11-02_10-00-00_iPhone.json.gz'] || files['sauvegardes/2026-11-03_10-00-00_iPhone.json.gz']) fail('on en garde 20, dont une par semaine : ' + nb);
  await tel.waitForTimeout(300);
  if (!/Aujourd'hui à 19 h/.test(await tel.evaluate(() => document.querySelector('[data-act="bk-get"]')?.innerText || ''))) fail('la plus récente en tête');
  const link = await tel.evaluate(() => bkLink());

  // 2. Un PC tout neuf ouvre le lien : la liste s'ouvre, il récupère la plus récente
  const pc = await open({viewport:{width:1440, height:900}}, null, '2026-12-18T20:00:00+01:00');
  await pc.goto(BASE + '/' + link.slice(link.indexOf('#'))); await pc.waitForTimeout(700);
  await pc.waitForSelector('#bk-sheet [data-act="bk-get"]', {timeout:15000}).catch(() => fail('PC : liste des sauvegardes'));
  if (/#cle=/.test(await pc.evaluate(() => location.href))) fail('la clé reste dans la barre d\'adresse');
  await pc.click('#bk-sheet [data-act="bk-get"]'); await pc.waitForSelector('[data-act="import-go"]', {timeout:10000}).catch(() => fail('PC : feuille Récupérer'));
  if (!/iPhone/.test(await pc.evaluate(() => document.getElementById('scrim')?.innerText || ''))) fail('la feuille dit de quel appareil');
  await pc.click('[data-act="import-go"]'); await pc.waitForTimeout(500);
  const P1 = await pc.evaluate(() => ({c:VIDEOS.some(v => v.id === 'pc-c'), on:DB.meta.onboarded, log:!!DB.logs['2026-12-17_tapis'], tok:!!clCfg().token, ami:!!clCfg().ami}));
  if (!P1.c || !P1.on || !P1.log || !P1.tok || P1.ami) fail('PC après récupération : ' + JSON.stringify(P1));

  // 3. Au clavier, des cartes ; puis le PC sauvegarde
  await pc.evaluate(() => cardsStart('tout')); await pc.waitForTimeout(300);
  await pc.keyboard.press('Space'); await pc.waitForTimeout(150);
  if (!await pc.locator('.cd-a').count()) fail('Espace : voir la réponse');
  await pc.keyboard.press('2'); await pc.waitForTimeout(150);
  if (await pc.evaluate(() => state.cards.at) !== 1) fail('2 : je savais, carte suivante');
  await pc.keyboard.press('Escape'); await pc.waitForTimeout(200);
  if (await pc.evaluate(() => state.sub) === 'cartes') fail('Échap : revenir');
  await pc.evaluate(() => go('profil', 'pc')); await pc.waitForTimeout(300);
  await pc.click('[data-act="bk-save"]'); await pc.waitForFunction(() => !BK.busy && DB.meta.lastGh, null, {timeout:15000}).catch(() => fail('sauvegarde du PC'));
  if (!Object.keys(files).some(k => /_PC\.json\.gz$/.test(k))) fail('fichier du PC');

  // 4. Le téléphone récupère la sauvegarde du PC : la carte notée sur le PC est là
  await tel.click('[data-act="bk-load"]'); await tel.waitForTimeout(600);
  const top = await tel.evaluate(() => document.querySelector('[data-act="bk-get"]')?.innerText || '');
  if (!/PC/.test(top)) fail('téléphone : la sauvegarde du PC en tête : ' + top);
  await tel.click('[data-act="bk-get"]'); await tel.waitForSelector('[data-act="import-go"]', {timeout:10000}).catch(() => fail('téléphone : feuille'));
  await tel.click('[data-act="import-go"]'); await tel.waitForTimeout(400);
  if (await tel.evaluate(() => allFiches().filter(z => vk(z.k).sr).length) !== 1) fail('téléphone : progression du PC récupérée');

  await b.close();
  console.log(errs.length ? errs.join('\n') : 'pc OK'); process.exitCode = errs.length ? 1 : 0;
})();
