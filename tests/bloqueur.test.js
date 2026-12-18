// 2.122.3 : les bloqueurs de pub (liste EasyPrivacy : règle « /analyse.js ») cassaient Claude pour les fiches sur PC.
// Le fichier s'appelle maintenant atelier.js ; avec la règle active, tout marche. Et si un bloqueur coupe un autre fichier,
// l'app le dit clairement.
const { chromium } = require('playwright');
const CS = process.env.CS || 'light';
const v1 = {v:1, logs:{}, prof:{age:24, height:173, startW:71.4, blockStart:"2026-11-23", weights:{}}, meta:{onboarded:true, hideInstall:true}};
const BASE = process.env.BASE || 'http://localhost:8791';
(async () => {
  const b = await chromium.launch(), errs = [], fail = m => errs.push('FAIL ' + m);
  const run = async (block) => {
    const ctx = await b.newContext({viewport:{width:1440, height:900}, colorScheme:CS, serviceWorkers:'block', timezoneId:'Europe/Paris'});
    await ctx.addInitScript(`sessionStorage.setItem('kz-intro','1'); localStorage.setItem('kuzushi.v1', ${JSON.stringify(JSON.stringify(v1))});`);
    await ctx.route(block, r => r.abort('blockedbyclient'));
    const p = await ctx.newPage(); await p.goto(BASE + '/'); await p.waitForTimeout(2200); return [p, ctx]; };
  // 1. La règle EasyPrivacy « /analyse.js » active : plus rien n'est bloqué, Claude pour les fiches s'affiche
  let [p, ctx] = await run(/\/analyse\.js/);
  if (await p.locator('#scrim').count()) fail('rien de bloqué, pas d\'alerte');
  await p.evaluate(() => go('profil', 'fiches-claude')); await p.waitForTimeout(300);
  if (/n'a pas pu s'afficher/.test(await p.evaluate(() => document.body.innerText))) fail('Claude pour les fiches plante');
  if (!await p.evaluate(() => /^(atelier|app|core)/.test([...document.scripts].map(s => s.src.split('/').pop()).find(n => n.startsWith('atelier')) || ''))) fail('atelier.js chargé');
  await ctx.close();
  // 2. Un fichier bloqué : l'app le dit
  [p, ctx] = await run(/\/biblio\.js/);
  const t = await p.evaluate(() => document.getElementById('scrim')?.innerText || '');
  if (!/bloquée/.test(t) || !/biblio\.js/.test(t) || !/localhost/.test(t)) fail('alerte bloqueur : ' + t.slice(0, 200));
  await ctx.close();
  await b.close();
  console.log(errs.length ? errs.join('\n') : 'bloqueur OK'); process.exitCode = errs.length ? 1 : 0;
})();
