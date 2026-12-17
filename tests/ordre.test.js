// Ordre des séances d'une journée : échauffement avant, souplesse après, flèches pour changer l'ordre
const { chromium, devices } = require('playwright');
const CS = process.env.CS || 'light', OUT = __dirname + '/shots/' + CS + '-O';
const v1 = {v:1, logs:{}, prof:{age:24, height:173, startW:71.4, blockStart:"2026-12-07", weights:{}}, meta:{onboarded:true, hideInstall:true}};
(async () => {
  const b = await chromium.launch(), errs = [], fail = m => errs.push('FAIL ' + m);
  const ctx = await b.newContext({ ...devices['iPhone 13'], viewport:{width:390,height:844}, deviceScaleFactor:1, colorScheme:CS, serviceWorkers:'block', timezoneId:'Europe/Paris' });
  await ctx.clock.setSystemTime(new Date('2026-12-07T10:00:00+01:00'));
  await ctx.addInitScript(`sessionStorage.setItem('kz-intro','1'); if (!sessionStorage.getItem('i')) { sessionStorage.setItem('i','1'); localStorage.setItem('kuzushi.v1', ${JSON.stringify(JSON.stringify(v1))}); }`);
  const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  const ov = async n => { const sw = await p.evaluate(() => document.documentElement.scrollWidth); if (sw > 390) errs.push('OVERFLOW ' + n); };
  await p.goto((process.env.BASE || 'http://localhost:8791') + '/'); await p.waitForTimeout(400);
  // le cas de lundi : souplesse et échauffement ajoutés après coup, en fin de liste
  await p.evaluate(() => { DB.week[1] = ["puissance", "fin-soir", "echauffement"].filter(id => DB.sessions[id] || id === "fin-soir");
    DB.sessions["fin-soir"] = {id:"fin-soir", type:"mobilite", name:"Souplesse du soir", items:[...CATALOG.ROUTINES.fin.items], dur:12}; DB.order.push("fin-soir");
    DB.week[1] = ["puissance", "fin-soir", "echauffement"]; delete DB.meta.dayOrder; persist(); });
  await p.reload(); await p.waitForTimeout(400);
  const o1 = await p.evaluate(() => dayIds(1)); console.log('après correction', o1.join(' > '));
  if (o1.join() !== 'echauffement,puissance,fin-soir') fail('ordre auto ' + o1);
  // ajout d'une routine « Avant le tapis » un lundi : elle va avant la salle
  await p.evaluate(() => { const s = routineSession("tapis"); DB.week[1] = dayInsert(DB.week[1], s.id); persist(); render(); });
  const o2 = await p.evaluate(() => dayIds(1)); console.log('ajout', o2.join(' > '));
  if (o2.indexOf('puissance') < o2.indexOf('avant-tapis')) fail('ajout mal placé');
  // changer l'ordre à la main
  await p.click('[data-act="day-ord"]'); await p.waitForTimeout(150);
  await p.screenshot({path:OUT + '0-ordre.png', fullPage:true}); await ov('ordre');
  await p.click('.ordl [data-act="day-mv"][data-k="fin-soir"][data-v="-1"]'); await p.waitForTimeout(150);
  const o3 = await p.evaluate(() => dayIds(1)); console.log('monté', o3.join(' > '));
  if (o3.indexOf('fin-soir') !== o2.indexOf('fin-soir') - 1) fail('flèche sans effet');
  await p.click('[data-act="day-ord"]'); await p.waitForTimeout(150);
  const btn = (await p.textContent('.sec .btn.block')).trim(); console.log('bouton:', btn);
  // l'ordre reste après rechargement
  await p.reload(); await p.waitForTimeout(300);
  if ((await p.evaluate(() => dayIds(1))).join() !== o3.join()) fail('ordre perdu au rechargement');
  // dans Ma semaine
  await p.click('[data-act="tab"][data-tab="seances"]'); await p.click('[data-act="go"][data-sub="semaine"]'); await p.waitForTimeout(200);
  await p.screenshot({path:OUT + '1-semaine.png', fullPage:true}); await ov('semaine');
  if (!await p.locator('.wko .ordl').count()) fail('ordre absent de Ma semaine');
  /* 2.107 : Ma semaine en grille (une case par séance et par jour), l'accueil d'Entraînement avec la séance du jour et les routines repliées */
  const WG = await p.evaluate(() => ({cells:document.querySelectorAll('.wkg .wkc').length, n:DB.order.length, on:document.querySelectorAll('.wkg .wkc.on').length, plan:ORDER.reduce((a, d) => a + dayIds(d).length, 0)}));
  if (WG.cells !== WG.n * 7 || WG.on !== WG.plan) fail('grille de la semaine ' + JSON.stringify(WG));
  await p.evaluate(() => go('seances')); await p.waitForTimeout(200);
  const EN = await p.evaluate(() => ({card:!!document.querySelector('.tday'), go:document.querySelector('.tday-go')?.dataset.k || '', rt:!!document.querySelector('details.rt-more:not([open])'), names:sessions('salle').map(s => s.name)}));
  if (!EN.card || !EN.rt || EN.names.some(n => /^(Puissance|Lutteur|Volume|Force)$/.test(n))) fail('accueil Entraînement ' + JSON.stringify(EN));
  console.log('errors', JSON.stringify(errs)); process.exitCode = errs.length ? 1 : 0; await b.close();
})();
