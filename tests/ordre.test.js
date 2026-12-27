// Ordre des séances d'une journée : échauffement avant, souplesse après, poignée pour changer l'ordre (au clavier ici ; au doigt : ranger.test.js)
const { chromium, devices } = require('./pw');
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
  await p.focus('[data-rgi="fin-soir"] .rg-h'); await p.keyboard.press('ArrowUp'); await p.waitForTimeout(150);
  const o0 = await p.evaluate(() => [idsOn(today()), dayIds(1)]); console.log('monté ce jour', o0[0].join(' > '));
  if (o0[0].indexOf('fin-soir') !== o2.indexOf('fin-soir') - 1) fail('poignée sans effet');
  if (o0[1].join() !== o2.join()) fail('la semaine type a changé sans qu\'on le demande');
  await p.click('#toast button'); await p.waitForTimeout(150); // « Tous les lundis »
  const o3 = await p.evaluate(() => dayIds(1)); if (o3.join() !== o0[0].join() || await p.evaluate(() => Object.keys(DB.dec).length)) fail('tous les lundis ' + o3);
  await p.click('.btn[data-act="day-ord"]'); await p.waitForTimeout(150);
  const btn = (await p.textContent('.sec .btn.block')).trim(); console.log('bouton:', btn);
  // l'ordre reste après rechargement
  await p.reload(); await p.waitForTimeout(300);
  if ((await p.evaluate(() => dayIds(1))).join() !== o3.join()) fail('ordre perdu au rechargement');
  // dans Ma semaine
  await p.click('[data-act="tab"][data-tab="seances"]'); await p.click('[data-act="go"][data-sub="semaine"]'); await p.waitForTimeout(200);
  await p.screenshot({path:OUT + '1-semaine.png', fullPage:true}); await ov('semaine');
  /* 2.146 : la semaine type se lit comme l'agenda : sept jours, chaque séance par son nom avec sa poignée, le reste dessous */
  const WG = await p.evaluate(() => ({j:document.querySelectorAll('.rg-d').length, on:document.querySelectorAll('.smw .rg-r .rg-h').length, plan:ORDER.reduce((a, d) => a + dayIds(d).filter(id => !daily(id)).length, 0), hors:document.querySelectorAll('[data-rgl="hors"] .rg-r').length, sans:DB.order.filter(id => !dowsOf(id).length).length}));
  if (WG.j !== 7 || WG.on !== WG.plan || WG.hors !== WG.sans) fail('la semaine type ' + JSON.stringify(WG));
  await p.evaluate(() => go('seances')); await p.waitForTimeout(200);
  const EN = await p.evaluate(() => ({card:!!document.querySelector('.tday'), go:document.querySelector('.tday-go')?.dataset.k || '', rt:!!document.querySelector('details.rt-more:not([open])'), names:sessions('salle').map(s => s.name)}));
  /* 4.10 : les routines toutes prêtes attendent la troisième séance notée */
  const RT = await p.evaluate(() => { const L = {...DB.logs}, avant = debute(), a = !!document.querySelector('.rt-more'); for (let i = 1; i < 5; i++) DB.logs['z' + i] = {kind:'salle', date:addDays(today(), -i), done:true}; render(); const b = !!document.querySelector('details.rt-more:not([open])'); DB.logs = L; render(); return [avant ? !a : a, b]; });
  if (EN.card || RT.includes(false) || EN.names.some(n => /^(Puissance|Lutteur|Volume|Force)$/.test(n))) fail('accueil Entraînement ' + JSON.stringify(EN));
  console.log('errors', JSON.stringify(errs)); process.exitCode = errs.length ? 1 : 0; await b.close();
})();
