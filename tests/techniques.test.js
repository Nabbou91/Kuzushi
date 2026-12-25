const { chromium, devices } = require('./pw');
const CS = process.env.CS || 'light', OUT = __dirname + '/shots/' + CS + '-T';
const d = n => { const x = new Date(); x.setDate(x.getDate() - n); return x.toISOString().slice(0, 10); };
const v1 = {v:1, logs:{[d(2) + '_grappling']:{kind:'grappling', date:d(2), rpe:7, notes:"Front headlock : j'ai perdu le menton. Garder le coude serré.", minutes:90}, [d(5) + '_jjbflow']:{kind:'jjbflow', date:d(5), notes:"Passage toreando : contrôler les genoux avant de passer."}}, prof:{age:24, height:173, startW:71.4, blockStart:"2026-11-09", weights:{}}, meta:{onboarded:true, hideInstall:true}};
(async () => {
  const b = await chromium.launch(), errs = [];
  const ctx = await b.newContext({ ...devices['iPhone 13'], viewport:{width:390,height:844}, deviceScaleFactor:1, colorScheme:CS });
  await ctx.addInitScript(`sessionStorage.setItem('kz-intro','1'); if (!sessionStorage.getItem('i')) { sessionStorage.setItem('i','1'); localStorage.setItem('kuzushi.v1', ${JSON.stringify(JSON.stringify(v1))}); }`);
  const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  const ov = async n => { const sw = await p.evaluate(() => document.documentElement.scrollWidth); if (sw > 390) errs.push('OVERFLOW ' + n); };
  await p.goto((process.env.BASE || 'http://localhost:8791') + '/'); await p.waitForTimeout(600);
  console.log('warm session:', await p.evaluate(() => !!S("avant-tapis") && S("avant-tapis").items.join(",")));
  await p.click('[data-act="tab"][data-tab="seances"]'); await p.evaluate(() => { document.querySelector('.sm-all').open = true; }); await p.click('.sm-all [data-act="open"][data-k="grappling"]'); await p.waitForTimeout(150);
  /* 2.73 : la séance tapis n'a plus de « Techniques travaillées » ni de sparring express ; une technique se règle par sa fiche (nom, note, vidéo) */
  if (await p.locator('[data-act="tech-link"], .pg-sp').count()) errs.push('FAIL techniques ou sparring encore sur la séance');
  if (!/Ta dernière note[\s\S]*perdu le menton/.test(await p.evaluate(() => document.querySelector('#view').innerText))) errs.push('FAIL avant le cours : dernières notes');
  await p.evaluate(() => { DB.techs.push({id:'g1', n:'Guillotine bras dedans', pos:'Debout', disc:'both', status:'decouverte', review:false, created:'2026-12-01', updated:'2026-12-01', note:'', video:null}); techSheet(techOf('g1')); }); await p.waitForTimeout(150);
  await p.fill('#tq-video', 'https://www.youtube.com/watch?v=abc'); await p.fill('#tq-note', 'Coude serré'); await p.screenshot({path:OUT + '1-sheet.png'});
  await p.click('[data-act="tech-save"]'); await p.waitForTimeout(150);
  const t = await p.evaluate(() => techOf('g1')); if (t.note !== 'Coude serré' || !/abc/.test(t.video) || t.n !== 'Guillotine bras dedans') errs.push('FAIL technique enregistrée ' + JSON.stringify(t));
  await p.screenshot({path:OUT + '2-tapis.png', fullPage:true}); await ov('tapis');
  await p.click('[data-act="run"]'); await p.waitForTimeout(300); await p.screenshot({path:OUT + '3-warm.png'}); await p.click('#runner [data-act="run-close"] >> nth=0');
  await p.evaluate(() => go("seances", "techniques")); await p.waitForTimeout(150);
  if (await p.evaluate(() => state.tab) !== 'jeu') errs.push('FAIL Mes techniques mène à Mon jeu');
  await p.screenshot({path:OUT + '4-techs.png', fullPage:true}); await ov('techs');
  await p.click('[data-act="tab"][data-tab="jour"]'); await p.waitForTimeout(150);
  console.log('tip:', (await p.$$eval('.tips li', e => e.map(x => x.textContent))).find(t => t.includes('revoir')));
  console.log('errors', JSON.stringify(errs)); process.exitCode = errs.length ? 1 : 0; await b.close();
})();
