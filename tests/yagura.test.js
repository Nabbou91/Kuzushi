// Yagura : bilan avec nuit courte + douleur → état « Allège », réglages appliqués, notification, annulation, verrou, écran de la tour
const { chromium, devices } = require('./pw');
const CS = process.env.CS || 'light', OUT = __dirname + '/shots/' + CS + '-Y';
const v1 = {v:1, logs:{}, prof:{age:24, height:173, startW:71.4, blockStart:"2026-11-23", weights:{}}, meta:{onboarded:true, hideInstall:true}};
(async () => {
  const b = await chromium.launch(), errs = [], fail = m => errs.push('FAIL ' + m);
  const ctx = await b.newContext({ ...devices['iPhone 13'], viewport:{width:390,height:844}, deviceScaleFactor:1, colorScheme:CS, serviceWorkers:'block', timezoneId:'Europe/Paris' });
  await ctx.clock.setSystemTime(new Date('2026-12-07T08:30:00+01:00'));
  await ctx.addInitScript(`sessionStorage.setItem('kz-intro','1'); if (!sessionStorage.getItem('i')) { sessionStorage.setItem('i','1'); localStorage.setItem('kuzushi.v1', ${JSON.stringify(JSON.stringify(v1))}); }`);
  const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  const ov = async n => { const sw = await p.evaluate(() => document.documentElement.scrollWidth); if (sw > 390) errs.push('OVERFLOW ' + n); };
  await p.goto((process.env.BASE || 'http://localhost:8791') + '/'); await p.waitForTimeout(400);
  await p.evaluate(() => { P().jourHide = []; persist(); render(); }); await p.waitForTimeout(150);
  // 10 jours de bilans normaux, une douleur à la côte
  await p.evaluate(() => { for (let i = 1; i <= 10; i++) DB.checkins[addDays(today(), -i)] = {sleepH:7.5, fresh:4, energy:4, stress:4};
    DB.pains.push({id:"p1", zone:"cotes", side:"gauche", start:"2026-12-06", end:null, lv:{"2026-12-06":3}}); persist(); render(); });
  await p.waitForTimeout(200);
  if (await p.evaluate(() => ygState().etat) !== null) fail('état sans bilan');
  // bilan du matin : 6 h, fraîcheur 2, énergie 3, stress 3
  await p.click('[data-act="ck"][data-f="sleepH"][data-v="6"]'); await p.click('[data-act="ck"][data-f="forme"][data-v="3"]');
  await p.waitForTimeout(900);
  const st = await p.evaluate(() => ({e:ygState().etat, s:ygState().sig.S.map(x => x.k), d:ygDecisions().map(d => d.id + (d.on ? '' : '(off)'))}));
  console.log('état', st.e, '| signaux', st.s.join(','), '| décisions', st.d.join(' '));
  if (st.e !== 'allege') fail('état attendu allege, reçu ' + st.e);
  if (!st.d.includes('salle-puissance') || !st.d.includes('tapis-grappling') || !st.d.includes('sommeil')) fail('décisions manquantes');
  if (st.d.some(x => x.startsWith('tapis-jjbflow'))) fail('le flow ne doit pas être allégé');
  const toastTxt = await p.textContent('#toast').catch(() => ''); console.log('toast:', toastTxt);
  if (!/Tako a allégé/.test(toastTxt)) fail('pas de notification');
  await p.screenshot({path:OUT + '0-jour.png', fullPage:true}); await ov('jour');
  // la salle : une série de moins, charges gardées
  const gym = await p.evaluate(() => { state.sel = "puissance"; const c = cur(), ex = S("puissance").ex[1]; return {forme:c.forme, n:setsToday(ex, c), s:ex.s, f:modifiers(c).f}; });
  console.log('salle', JSON.stringify(gym)); if (gym.forme !== 'fatigue' || gym.n !== Math.max(2, gym.s - 1) || gym.f !== 1) fail('salle non allégée correctement');
  // écran de la tour
  await p.click('#toast button'); await p.waitForTimeout(1200);
  if (!await p.locator('.yg-page').count()) fail('écran Yagura absent');
  await p.screenshot({path:OUT + '1-tour.png'}); await p.screenshot({path:OUT + '2-tour-full.png', fullPage:true}); await ov('tour');
  /* 2.145 : ce qui pèse passe en premier, marqué ; ce que Yagura a changé porte le nom de la séance */
  const g = await p.evaluate(() => ({t:document.querySelector('#view h1').innerText.replace(/\s+/g, ' '), f:[...document.querySelectorAll('.yg-page .yg-fs>div')].map(d => (d.className ? '!' : '') + d.querySelector('span').textContent), d:[...document.querySelectorAll('.yg-dec b')].map(b => b.textContent), c:document.querySelectorAll('.yg-dec .yg-btn[data-act=open]').length})); console.log('page', JSON.stringify(g));
  if (g.t !== "Allège aujourd'hui" || g.f.slice(0, 3).join() !== '!Sommeil,!Forme ce matin,!Douleurs' || !g.d.includes('Grappling') || !g.d.includes('Cette nuit')) fail('page Yagura ' + JSON.stringify(g));
  // annuler le réglage du tapis
  await p.click('.yg-dec [data-act="yg-off"][data-v="tapis-grappling"]'); await p.waitForTimeout(300);
  if (await p.evaluate(() => !!ygMat("grappling"))) fail('annulation tapis sans effet');
  // verrouiller la salle
  await p.evaluate(() => document.querySelectorAll('details.yg-plus').forEach(d => d.open = true)); await p.click('.yg-k[data-v="salle"]'); await p.waitForTimeout(300);
  if (await p.evaluate(() => ygGym("puissance"))) fail('verrou salle sans effet');
  const log = await p.evaluate(() => YG().log.map(l => l.t)); console.log('journal', log.length, '|', log[0]);
  if (log.length < 3) fail('journal incomplet');
  // persistance après rechargement
  await p.reload(); await p.waitForTimeout(500);
  const per = await p.evaluate(() => ({lock:YG().lock.salle, off:(YG().off[today()] || {})['tapis-grappling'], ck:checkin().sleepH}));
  if (!per.lock || !per.off || per.ck !== 6) fail('pas de persistance ' + JSON.stringify(per));
  // le hero s'arrête quand on quitte l'écran
  await p.click('[data-act="tab"][data-tab="jour"]'); await p.waitForTimeout(300);
  if (await p.evaluate(() => typeof BGX !== 'undefined' && BGX.hold)) fail('fond principal resté en pause');
  console.log('errors', JSON.stringify(errs)); process.exitCode = errs.length ? 1 : 0; await b.close();
})();
