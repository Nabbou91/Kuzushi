// 2.55 — rubrique « Pourquoi ça marche » : reçue de Claude, gardée à l'import, affichée dans la fiche, modifiable, en révision et dans la recherche
const { chromium, devices } = require('playwright');
const CS = process.env.CS || 'light';
const course = {id:"c-pq", n:"Passages", a:"Test", dur:600, lang:"anglais", disc:"no-gi", d:"Cours de test.",
  ch:[{t:0, n:"Knee cut", pos:"Headquarters", idee:"Passer.", det:[["Plante le genou entre ses jambes", 5]], pourquoi:["Le genou bloque sa hanche, il ne peut plus se tourner"]}, {t:20, n:"Leg pin", pos:"Il est sur le dos", idee:"Plaquer.", det:[["Plaque sa jambe", 22]]}]};
const v2 = {v:2, prof:{age:24, height:173, startW:71.4, blockStart:"2026-11-23", weights:{}, courses:[course]}, sessions:{}, meta:{onboarded:true, hideInstall:true}};
(async () => {
  const b = await chromium.launch(), errs = [], fail = m => errs.push('FAIL ' + m);
  const ctx = await b.newContext({ ...devices['iPhone 13'], viewport:{width:390,height:844}, deviceScaleFactor:1, colorScheme:CS, serviceWorkers:'block', timezoneId:'Europe/Paris' });
  await ctx.addInitScript(`sessionStorage.setItem('kz-intro','1'); if (!sessionStorage.getItem('i')) { sessionStorage.setItem('i','1'); localStorage.setItem('kuzushi.v1', ${JSON.stringify(JSON.stringify(v2))}); }`);
  const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto((process.env.BASE || 'http://localhost:8791') + '/'); await p.waitForTimeout(900);
  // un résultat de Claude avec une ligne « pourquoi » : la rubrique arrive dans la fiche
  const imp = await p.evaluate(() => { const g = gFrom3({n:'X', ch:[{t:0, n:'A', l:[{r:'etape', texte:'Plante le genou', ids:'L1'}, {r:'pourquoi', texte:'Il bloque sa hanche', ids:'L2'}]}]}); return g.ch[0].pourquoi; });
  if (!Array.isArray(imp) || imp[0]?.texte !== 'Il bloque sa hanche') fail('import gFrom3 ' + JSON.stringify(imp));
  // un cours partagé garde la rubrique
  const keep = await p.evaluate(() => { const c = courseParse(JSON.stringify({kuzushi:"cours", v:1, valide:true, ...P().courses[0]})); return c.course && c.course.ch[0].pourquoi; });
  if (!keep || keep[0] !== course.ch[0].pourquoi[0]) fail('courseParse ' + JSON.stringify(keep));
  // la fiche l'affiche
  await p.evaluate(() => go("ecole", "fiche:c-pq:0")); await p.waitForTimeout(500);
  const sec = await p.evaluate(() => { const s = document.querySelector('.fs-why'); return s ? s.textContent : ''; });
  if (!/Pourquoi ça marche/.test(sec) || !/bloque sa hanche/.test(sec)) fail('section affichée « ' + sec + ' »');
  if (await p.evaluate(() => document.documentElement.scrollWidth) > 390) fail('débordement');
  // une fiche sans raison n'a pas la section
  await p.evaluate(() => go("ecole", "fiche:c-pq:1")); await p.waitForTimeout(400);
  if (await p.locator('.fs-why').count()) fail('section vide affichée');
  // modifiable, en révision, dans la recherche
  const o = await p.evaluate(() => ({ed:EDF.some(([k]) => k === 'pourquoi'), rev:revAsks({v:P().courses[0], c:P().courses[0].ch[0], i:0}).some(a => /Pourquoi/.test(a.q) && /bloque sa hanche/.test(a.a))}));
  if (!o.ed || !o.rev) fail('édition / révision ' + JSON.stringify(o));
  console.log(errs.length ? errs.join('\n') : 'pourquoi OK'); await b.close(); if (errs.length) process.exit(1);
})();
