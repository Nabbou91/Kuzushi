// Notifications à boutons : collation, « cours fait ? », repas du soir, bilan du dimanche ; réponses écrites sans ouvrir l'app
const { chromium, devices } = require('playwright');
const CS = process.env.CS || 'light', OUT = __dirname + '/shots/' + CS + '-R';
const v1 = {v:1, logs:{}, prof:{age:24, height:173, startW:71.4, blockStart:"2026-12-07", weights:{}}, meta:{onboarded:true, hideInstall:true}};
(async () => {
  const b = await chromium.launch(), errs = [], fail = m => errs.push('FAIL ' + m);
  const ctx = await b.newContext({ ...devices['iPhone 13'], viewport:{width:390,height:844}, deviceScaleFactor:1, colorScheme:CS, serviceWorkers:'block', timezoneId:'Europe/Paris' });
  await ctx.clock.install({time:new Date('2026-12-09T12:00:00+01:00')}); // mercredi
  await ctx.addInitScript(`sessionStorage.setItem('kz-intro','1'); if (!sessionStorage.getItem('i')) { sessionStorage.setItem('i','1'); localStorage.setItem('kuzushi.v1', ${JSON.stringify(JSON.stringify(v1))}); }
    window.__c = [];
    const P = (n, impl) => new Proxy({}, {get:(t, k) => (...a) => { window.__c.push(n + '.' + String(k)); return Promise.resolve(impl[k] ? impl[k](...a) : {}); }});
    window.Capacitor = {isNativePlatform: () => true, Plugins: {
      StatusBar: P('SB', {}), KeepAwake: P('KA', {}),
      LocalNotifications: P('LN', {checkPermissions: () => ({display:'granted'}), cancel: () => { window.__sched = []; }, schedule: a => { window.__sched = (window.__sched || []).concat(a.notifications); }, registerActionTypes: a => { window.__types = a.types; }, addListener: (n, fn) => { window.__ln = fn; return {remove(){}}; }})
    }};`);
  const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  const ov = async n => { const sw = await p.evaluate(() => document.documentElement.scrollWidth); if (sw > 390) errs.push('OVERFLOW ' + n); };
  await p.goto((process.env.BASE || 'http://localhost:8791') + '/'); await p.waitForTimeout(2500);
  const sc = await p.evaluate(() => (window.__sched || []).map(n => ({id:n.id, t:n.title, b:n.body, a:n.actionTypeId, at:new Date(n.schedule.at).toLocaleString('fr-FR', {weekday:'short', hour:'2-digit', minute:'2-digit'}), x:n.extra})));
  sc.forEach(n => console.log(n.id, n.at, '|', n.t, '|', (n.b || '').slice(0, 90), n.a || ''));
  const types = await p.evaluate(() => (window.__types || []).map(t => t.id + ':' + t.actions.map(a => a.id).join(','))); console.log('types', types.join(' '));
  if (!types.some(t => t.startsWith('kz-mat'))) fail('boutons non enregistrés');
  const col = sc.find(n => n.id === 111), mat = sc.find(n => n.id === 121), eat = sc.find(n => n.id === 131), bil = sc.find(n => n.id >= 141 && n.id < 150);
  if (!col || !/17:00/.test(col.at) || !/dattes/.test(col.b)) fail('collation de 17 h');
  if (!mat || !/21:45/.test(mat.at) || mat.a !== 'kz-mat') fail('cours fait ?');
  if (!eat || eat.a !== 'kz-eat') fail('repas du soir');
  if (!bil || !/dim/.test(bil.at)) fail('bilan du dimanche');
  if (sc.some(n => n.id === 115)) fail('pas de collation un jour sans cours (dimanche)'); if (eat.at.slice(-5) !== '22:30') fail('repas du soir à 22 h 30');
  // réponse « Comme d'hab » depuis la notification, sans ouvrir l'app
  await p.evaluate(x => window.__ln({actionId:'habit', notification:{extra:x}}), mat.x);
  const lg = await p.evaluate(x => x.sids.map(s => getLog(x.date, s)), mat.x); console.log('cours notés', JSON.stringify(lg.map(l => l && {m:l.minutes, r:l.rounds, rpe:l.rpe, auto:l.auto})));
  if (!lg.every(l => l && l.auto && l.minutes && l.rpe)) fail('comme d\'hab');
  await p.evaluate(x => window.__ln({actionId:'note', inputValue:'Duck under passé deux fois', notification:{extra:x}}), mat.x);
  if (!/Duck under/.test(await p.evaluate(x => getLog(x.date, x.sids[0]).notes, mat.x))) fail('note depuis la notification');
  await p.evaluate(x => window.__ln({actionId:'less', notification:{extra:x}}), eat.x);
  if (await p.evaluate(x => P().eat[x.date], eat.x) !== -1) fail('repas depuis la notification');
  await p.evaluate(x => window.__ln({actionId:'tap', notification:{extra:x}}), bil.x); await p.waitForTimeout(300);
  if (!await p.locator('.yg-pb').count()) fail('ouvrir le bilan depuis la notification');
  // réglages
  await p.evaluate(() => go("profil", "rappels")); await p.waitForTimeout(300); await ov('rappels');
  await p.screenshot({path:OUT + '0-rappels.png', fullPage:true});
  await p.click('[data-act="pf-nEat"][data-v="0"]'); await p.waitForTimeout(300);
  if ((await p.evaluate(() => window.__sched.map(n => n.id))).some(id => id >= 131 && id < 138)) fail('couper le rappel du soir');
  await p.click('[data-act="pf-nClassEnd"][data-v="22:00"]'); await p.waitForTimeout(300);
  const m2 = await p.evaluate(() => window.__sched.filter(n => n.id >= 121 && n.id < 128).map(n => new Date(n.schedule.at).toTimeString().slice(0, 5))); console.log('après le cours', m2.join(' ')); if (!m2.length || m2.some(t => t !== '22:15')) fail('heure de fin de cours');
  console.log('errors', JSON.stringify(errs)); process.exitCode = errs.length ? 1 : 0; await b.close();
})();
