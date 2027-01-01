// App iPhone simulée (avant la 1.3) : Santé (sommeil, pesée, VFC), sauvegarde dans Fichiers, rappels, vibrations, barre d'état, mise à jour signalée
const { chromium, devices } = require('./pw');
const CS = process.env.CS || 'light';
const v1 = {v:1, logs:{}, prof:{age:24, height:173, startW:71.4, blockStart:"2026-12-07", weights:{}}, meta:{onboarded:true, hideInstall:true}};
(async () => {
  const b = await chromium.launch(), errs = [], fail = m => errs.push('FAIL ' + m);
  const ctx = await b.newContext({ ...devices['iPhone 13'], colorScheme:CS, serviceWorkers:'block', timezoneId:'Europe/Paris' });
  await ctx.clock.setSystemTime(new Date('2026-12-09T07:10:00+01:00'));
  await ctx.addInitScript(`sessionStorage.setItem('kz-intro','1'); if (!sessionStorage.getItem('i')) { sessionStorage.setItem('i','1'); localStorage.setItem('kuzushi.v1', ${JSON.stringify(JSON.stringify(v1))}); }
    window.__c = []; const files = {};
    const iso = (d, h) => new Date(Date.parse(d + 'T00:00:00+01:00') + h * 36e5).toISOString();
    const samples = {
      sleep: [{startDate: iso('2026-12-08', 23.5), endDate: iso('2026-12-09', 3), value: 210, sleepState: 'core'}, {startDate: iso('2026-12-09', 3), endDate: iso('2026-12-09', 3.3), value: 18, sleepState: 'awake'}, {startDate: iso('2026-12-09', 3.3), endDate: iso('2026-12-09', 6.4), value: 186, sleepState: 'deep'}],
      weight: [{startDate: iso('2026-12-09', 7), value: 70.64}],
      restingHeartRate: [], heartRateVariability: []
    };
    for (let i = 0; i < 35; i++) { const d = new Date(Date.parse('2026-12-09T08:00:00+01:00') - i * 864e5).toISOString(); samples.restingHeartRate.push({startDate:d, value: i < 7 ? 58 : 52}); samples.heartRateVariability.push({startDate:d, value: i < 7 ? 48 : 62}); }
    const P = (n, impl) => new Proxy({}, {get:(t, k) => (...a) => { window.__c.push(n + '.' + k); return Promise.resolve(impl[k] ? impl[k](...a) : {}); }});
    window.Capacitor = {isNativePlatform: () => true, Plugins: {
      Haptics: P('Hap', {}), StatusBar: P('SB', {setStyle: a => window.__c.push('SB ' + a.style)}), KeepAwake: P('KA', {}), Share: P('Share', {}),
      LocalNotifications: P('LN', {checkPermissions: () => ({display:'granted'}), schedule: a => { window.__sched = (window.__sched || []).concat(a.notifications); }, addListener: (n, fn) => { window.__ln = fn; return {remove(){}}; }}),
      Filesystem: P('FS', {writeFile: a => { files[a.path] = a.data.length; return {uri:'file:///' + a.path}; }, readdir: () => ({files: Object.keys(files).filter(f => f.startsWith('Tako/')).map(f => ({name: f.slice(5)}))}), deleteFile: a => { delete files[a.path]; }}),
      Health: P('HK', {isAvailable: () => ({available:true}), readSamples: a => ({samples: samples[a.dataType] || []}), saveSample: a => { window.__saved = a; }})
    }}; window.__files = files;`);
  const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto((process.env.BASE || 'http://localhost:8791') + '/'); await p.waitForTimeout(2200);
  // sauvegarde automatique au lancement
  const f1 = await p.evaluate(() => Object.keys(window.__files)); console.log('fichiers', f1.join(' ')); if (!f1.includes('Tako/sauvegarde-2026-12-09.json')) fail('sauvegarde auto');
  // réglages iPhone dans Profil, connexion à Santé
  await p.evaluate(() => go('profil')); await p.waitForTimeout(200);
  if (!await p.locator('[data-act="hk-connect"]').count()) fail('section App iPhone absente');
  // app iPhone d'avant la 1.3 (sans plugin d'orientation) : elle le dit et explique la mise à jour
  if (!/Mise à jour à faire/.test(await p.textContent('.screen'))) fail('mise à jour de l\'app iPhone non signalée');
  await p.click('[data-act="n-update"]'); await p.waitForSelector('.sheet');
  if (!await p.locator('.sheet a[href="https://github.com/Nabbou91/Kuzushi/releases/tag/ios"]').count() || !/AltStore/.test(await p.textContent('.sheet'))) fail('marche à suivre pour la mise à jour');
  await p.evaluate(() => closeSheet()); await p.waitForTimeout(200);
  await p.click('[data-act="hk-connect"]'); await p.waitForTimeout(500);
  const st = await p.evaluate(() => ({ck:checkin(), w:P().weights['2026-12-09'], h:DB.health.d['2026-12-09'], tr:hkTrend()}));
  console.log('santé', JSON.stringify(st));
  if (st.ck?.sleepH !== 6.5 || st.ck.sleepSrc !== 'montre') fail('sommeil non repris');
  if (st.w !== 70.6) fail('pesée non importée');
  if (!st.tr || st.tr.hrv7 !== 48) fail('tendance VFC');
  // rappel du bilan : 7 h 30 ; aujourd'hui sauté si le bilan est fait
  await p.evaluate(() => { window.__sched = []; go("profil", "rappels"); }); await p.waitForTimeout(200);
  await p.click('[data-act="pf-remind"][data-v="07:30"]'); await p.waitForTimeout(300);
  const sc = await p.evaluate(() => (window.__sched || []).filter(n => n.id < 110).map(n => n.id + '@' + new Date(n.schedule.at).toISOString())); console.log('rappels', sc.length, sc[0]);
  if (sc.length < 6) fail('rappels non programmés');
  // bilan du matin prérempli : on complète, Yagura voit la montre
  await p.click('[data-act="tab"][data-tab="jour"]'); await p.waitForTimeout(200);
  await p.evaluate(() => { P().jourHide = []; persist(); state.ckEdit = true; render(); }); await p.waitForTimeout(150); /* 6.2 : la carte entière ; d'elle-même, elle ne demande que ce qui manque */
  const lab = await p.textContent('.ck-q .ck-l small'); console.log('bilan :', lab); if (!/montre/.test(lab)) fail('mention montre');
  for (const [f, v] of [['forme', 3]]) await p.click(`[data-act="ck"][data-f="${f}"][data-v="${v}"]`);
  await p.waitForTimeout(300);
  const yg = await p.evaluate(() => ygState().sig.A.map(a => a.k)); console.log('Yagura fond', yg.join(',')); if (!yg.includes('montre')) fail('signal montre absent');
  // pesée notée dans l'app → enregistrée dans Santé ; vibrations ; barre d'état
  await p.fill('#wIn', '70.9'); await p.click('[data-act="w-save"]'); await p.waitForTimeout(200);
  const sv = await p.evaluate(() => window.__saved); console.log('Santé reçoit', JSON.stringify(sv)); if (!sv || sv.value !== 70.9) fail('pesée non envoyée à Santé');
  const calls = await p.evaluate(() => window.__c); console.log('vibrations', calls.filter(c => c.startsWith('Hap')).length, '| barre', calls.filter(c => c.startsWith('SB ')).join(','));
  if (!calls.some(c => c.startsWith('Hap'))) fail('pas de vibration');
  // export par la feuille de partage
  await p.evaluate(() => go("profil")); await p.click('[data-act="go"][data-sub="donnees"]'); await p.click('[data-act="export"]'); await p.waitForTimeout(300);
  if (!(await p.evaluate(() => window.__c.includes('Share.share')))) fail('export sans partage');
  console.log('errors', JSON.stringify(errs)); process.exitCode = errs.length ? 1 : 0; await b.close();
})();
