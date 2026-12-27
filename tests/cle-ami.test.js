// 2.100.2 : inviter un ami avec sa clé. Le lien …/#cle=… (dépôt et clé après « # », jamais envoyés à un serveur) remplit tout
// chez l'ami ; il est effacé de la barre d'adresse ; dans l'app de l'écran d'accueil, on colle le lien. La clé n'est pas en clair.
const { chromium, devices } = require('./pw');
const CS = process.env.CS || 'light', BASE = (process.env.BASE || 'http://localhost:8791') + '/';
const v1 = {v:1, logs:{}, prof:{age:24, height:173, startW:71.4, blockStart:"2026-11-23", weights:{}}, meta:{onboarded:true, hideInstall:true}};
const TOK = 'github_pat_TEST' + 'x'.repeat(40), REPO = 'moi/kuzushi-fiches';
(async () => {
  const b = await chromium.launch(), errs = [], fail = m => errs.push('FAIL ' + m);
  const page = async (key, hash = '', icone = false) => {
    const ctx = await b.newContext({ ...devices['iPhone 13'], viewport:{width:390,height:844}, deviceScaleFactor:1, colorScheme:CS, serviceWorkers:'block', timezoneId:'Europe/Paris' });
    await ctx.route(/api\.github\.com/, r => { const u = r.request().url();
      if (/\/repos\/[^/]+\/[^/]+$/.test(u)) return r.fulfill({json:{private:true, full_name:REPO}});
      if (/contents\/(CLAUDE\.md|\.github)/.test(u)) return r.fulfill({json:{name:'x', content:''}});
      return r.fulfill({json:{total_count:0, workflow_runs:[]}}); });
    await ctx.route(/raw\.githubusercontent|ytimg|youtube/, r => r.abort());
    const seed = key ? `localStorage.setItem('kuzushi.ghclaude', ${JSON.stringify(JSON.stringify({repo:REPO, token:TOK}))});` : '';
    await ctx.addInitScript(`sessionStorage.setItem('kz-intro','1'); if (!sessionStorage.getItem('i')) { sessionStorage.setItem('i','1'); localStorage.setItem('kuzushi.v1', ${JSON.stringify(JSON.stringify(v1))}); ${seed} }`);
    if (icone) await ctx.addInitScript(() => Object.defineProperty(navigator, 'standalone', {get:() => true}));
    const p = await ctx.newPage(); p.on('pageerror', e => errs.push('pageerror ' + e.message));
    p.on('console', m => { if (m.type() === 'error' && !/ERR_FAILED|Failed to load resource|youtube|ytimg/i.test(m.text())) errs.push('console ' + m.text()); });
    await p.goto(BASE + hash); await p.waitForTimeout(900); return {p, ctx};
  };
  // 1. Toi : « Inviter un ami » sur l'écran des fiches ; le lien ne montre pas la clé en clair
  const A = await page(true);
  await A.p.evaluate(() => go('profil', 'fiches-claude')); await A.p.waitForTimeout(400);
  if (!await A.p.locator('[data-act="aj-invite"]').count()) fail('bouton Inviter un ami');
  if (await A.p.locator('#cl-link').count()) fail('pas de case « coller un lien » quand la clé est déjà là');
  const link = await A.p.evaluate(() => clLink());
  if (!/#cle=[\w-]{40,}$/.test(link) || link.includes('github_pat_')) fail('lien d\'invitation : ' + link.slice(0, 80));
  await A.ctx.close();
  // 2. Un ami ouvre le lien (Safari) : dépôt et clé remplis, adresse nettoyée, explication pour l'app de l'écran d'accueil
  const B = await page(false, link.slice(link.indexOf('#')));
  await B.p.waitForTimeout(800);
  const R = await B.p.evaluate(() => ({c:JSON.parse(localStorage.getItem('kuzushi.ghclaude') || '{}'), hash:location.hash, sheet:document.querySelector('.sheet')?.innerText || ''}));
  // 4.11 : dans Safari, l'adresse garde l'invitation : l'icône la prendra, et elle s'ouvrira déjà branchée. Rien n'est branché ici tant qu'il n'y reste pas
  if (!R.hash.startsWith('#cle=')) fail('l\'adresse perd l\'invitation avant que l\'icône soit posée');
  const MA = await B.p.evaluate(async () => { const o = await (await fetch('manifest.webmanifest')).json(), m = await (await fetch(document.querySelector('link[rel="manifest"]').href)).json(), abs = x => new URL(x, location.href.split('#')[0]).href; return {start:m.start_url === location.href, meme:JSON.stringify({...o, id:abs(o.id), start_url:0, scope:abs(o.scope), icons:o.icons.map(i => ({...i, src:abs(i.src)}))}) === JSON.stringify({...m, start_url:0})}; });
  if (!MA.start || !MA.meme) fail('le manifeste de l\'invitation : même app, et l\'adresse avec elle : ' + JSON.stringify(MA));
  if (!/déjà Tako sur ton écran d'accueil/.test(R.sheet) || R.c.token) fail('la page Safari : ' + R.sheet.slice(0, 200));
  await B.p.click('[data-act="aj-deja"]'); await B.p.waitForTimeout(300); if (!/touche \+ en haut[\s\S]*Touche Coller/.test(await B.p.evaluate(() => document.querySelector('.sheet').innerText))) fail('déjà l\'icône : quoi faire');
  await B.p.evaluate(() => ajPose()); await B.p.waitForTimeout(200); if (!/Sur l'écran d'accueil[\s\S]*depuis son icône/.test(await B.p.evaluate(() => document.querySelector('.sheet').innerText))) fail('pas encore l\'icône : quoi faire');
  await B.p.click('[data-act="aj-ici"]'); await B.p.waitForFunction(() => /C'est branché/.test(document.querySelector('.sheet')?.innerText || '') && !location.hash, null, {timeout:8000}).catch(() => fail('rester dans Safari'));
  const R1 = await B.p.evaluate(() => JSON.parse(localStorage.getItem('kuzushi.ghclaude') || '{}')); if (R1.repo !== REPO || R1.token !== TOK || !R1.inv) fail('le lien remplit dépôt et clé ' + JSON.stringify(R1).slice(0, 80));
  await B.ctx.close();
  // 3. Dans l'app : coller le lien ; un mauvais lien est refusé
  const C = await page(false);
  await C.p.evaluate(() => go('profil', 'fiches-claude')); await C.p.waitForTimeout(400);
  await C.p.fill('#cl-link', 'https://exemple.com/#club=x'); await C.p.click('[data-act="cl-link-use"]'); await C.p.waitForTimeout(200);
  if (await C.p.evaluate(() => !!localStorage.getItem('kuzushi.ghclaude'))) fail('un mauvais lien ne branche rien');
  await C.p.fill('#cl-link', 'Voici : ' + link); await C.p.click('[data-act="cl-link-use"]'); await C.p.waitForTimeout(900);
  const R2 = await C.p.evaluate(() => ({c:JSON.parse(localStorage.getItem('kuzushi.ghclaude') || '{}'), t:document.querySelector('.sheet')?.innerText || ''}));
  if (R2.c.token !== TOK || R2.c.repo !== REPO || !/^C'est branché/.test(R2.t)) fail('coller le lien dans l\'app ' + R2.t.slice(0, 120));
  // la page du Profil ne montre plus la clé d'un ami, et la rendre la retire
  await C.p.evaluate(() => { closeSheet(true); go('profil', 'fiches-claude'); }); await C.p.waitForTimeout(200); if (await C.p.locator('#cl-tok').count() || !/Ton invitation/.test(await C.p.textContent('#view'))) fail('la clé d\'un ami s\'affiche');
  if (await C.p.evaluate(() => JSON.stringify(exportPayload ? exportPayload() : {}).includes('github_pat_')).catch(() => false)) fail('la clé n\'est pas dans la sauvegarde');
  if (await C.p.evaluate(() => document.documentElement.scrollWidth) > 390) fail('débordement horizontal');
  await C.ctx.close();
  // 4. L'icône posée avec l'invitation s'ouvre à chaque fois sur elle : branchée sans rien toucher la première fois, puis plus rien ; rendue, elle ne revient pas ; une autre clé reste en place
  { const D = await page(false, link.slice(link.indexOf('#')), true), lit = () => D.p.evaluate(() => ({c:clCfg(), hash:location.hash, sheet:!!document.querySelector('.sheet'), toast:document.querySelector('#toast')?.innerText || ''})), rouvre = async () => { await D.p.goto(BASE + '?n=' + Date.now() + link.slice(link.indexOf('#'))); await D.p.waitForTimeout(700); };
    let r = await lit(); if (r.c.token !== TOK || !r.c.inv || r.hash || r.sheet) fail('l\'icône arrive branchée, sans rien demander : ' + JSON.stringify(r).slice(0, 200));
    await D.p.evaluate(() => { go('profil', 'fiches-claude'); }); await D.p.waitForTimeout(200); await D.p.click('[data-act="cl-cfg-del"]'); await rouvre(); r = await lit(); if (r.c.token) fail('une invitation rendue revient toute seule');
    await D.p.evaluate(() => { localStorage.removeItem('kuzushi.clenon'); clSet({repo:'autre/depot', token:'github_pat_' + 'Q'.repeat(30), inv:true}); }); await rouvre(); r = await lit(); if (r.c.repo !== 'autre/depot') fail('l\'icône écrase une invitation plus récente'); await D.ctx.close(); }
  console.log(errs.length ? errs.join('\n') : 'cle-ami OK');
  process.exitCode = errs.length ? 1 : 0; await b.close();
})();
