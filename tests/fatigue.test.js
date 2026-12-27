// 2.145 : Yagura juge la fatigue à partir des séances, sans bilan du matin. Une semaine habituelle ne déclenche rien, un signe seul non plus,
// deux signes différents allègent la journée ; jamais « feu vert » sans bilan, et une récupération ne démarre pas toute seule.
const { chromium, devices } = require('./pw');
const CS = process.env.CS || 'light', OUT = __dirname + '/shots/' + CS + '-F';
const v1 = {v:1, logs:{}, prof:{age:24, height:173, startW:71.4, blockStart:"2026-11-23", weights:{}}, meta:{onboarded:true, hideInstall:true}};
(async () => {
  const b = await chromium.launch(), errs = [], fail = m => errs.push('FAIL ' + m);
  const ctx = await b.newContext({ ...devices['iPhone 13'], viewport:{width:390,height:844}, deviceScaleFactor:1, colorScheme:CS, serviceWorkers:'block', timezoneId:'Europe/Paris' });
  await ctx.route(/raw\.githubusercontent|api\.github|ytimg/, r => r.abort());
  await ctx.clock.setSystemTime(new Date('2026-12-14T08:30:00+01:00')); // lundi
  await ctx.addInitScript(`sessionStorage.setItem('kz-intro','1'); if (!sessionStorage.getItem('i')) { sessionStorage.setItem('i','1'); localStorage.setItem('kuzushi.v1', ${JSON.stringify(JSON.stringify(v1))}); }`);
  const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error' && !/ERR_FAILED/.test(m.text())) errs.push(m.text()); });
  await p.goto((process.env.BASE || 'http://localhost:8791') + '/'); await p.waitForTimeout(400);
  /* n jours d'historique : chaque séance prévue a été faite, comme d'habitude (à la salle, avec la réserve demandée) */
  await p.evaluate(() => { P().matAuto = false;
    window.hist = (de, a, f = {}) => { for (let i = de; i <= a; i++) { const d = addDays(today(), -i); daySess(pd(d).getDay()).forEach(s => { if (s.type === 'mobilite') return; const sets = {};
      if (s.type === 'salle') s.ex.forEach(e => { sets[e.k] = Array.from({length:e.s}, () => ({kg:40, r:e.r[0], rir:Math.max(0, (e.rir || [2])[0] - (f.dur || 0)), done:true})); });
      putLog({kind:s.id, date:d, done:true, minutes:Math.round((s.dur || 60) * (f.min || 1)), rpe:f.rpe || 7, ...(s.type === 'salle' ? {sets} : {})}); }); } };
    window.etat = () => { ygState.memo = null; const st = ygState(); return {e:st.etat, s:st.sig.S.concat(st.sig.A).map(x => x.k), d:ygDecisions().filter(x => x.on).length, t:ygTitre(st), l:ygLead(st)}; };
    DB.logs = {}; hist(1, 6); persist(); });
  // moins de deux semaines : elle apprend, et le dit sans réclamer de bilan
  const e0 = await p.evaluate(() => etat()); console.log('6 jours', JSON.stringify(e0));
  if (e0.e !== null || e0.t !== 'Tako apprend' || !/^Encore \d+ jours/.test(e0.l) || !/rien à remplir/.test(e0.l)) fail('début ' + JSON.stringify(e0));
  // une semaine habituelle, regardée chaque jour : jamais allégée, jamais « feu vert »
  const vus = [];
  for (let j = 0; j < 7; j++) { await ctx.clock.setSystemTime(new Date(Date.UTC(2026, 11, 14 + j, 8, 30))); vus.push(await p.evaluate(() => { DB.logs = {}; hist(1, 40); return etat(); })); }
  console.log('semaine habituelle', vus.map(v => v.e + (v.s.length ? '(' + v.s + ')' : '')).join(' '));
  if (vus.some(v => v.e !== 'tiens' || v.s.length || v.d)) fail('semaine habituelle signalée ' + JSON.stringify(vus.filter(v => v.e !== 'tiens' || v.s.length)));
  await ctx.clock.setSystemTime(new Date('2026-12-18T08:30:00+01:00')); // vendredi
  // trois jours plus durs que d'habitude : un signe seul, le plan ne bouge pas
  const e1 = await p.evaluate(() => { DB.logs = {}; hist(4, 40); hist(1, 3, {min:2, rpe:9}); return etat(); }); console.log('un signe', JSON.stringify(e1));
  if (e1.e !== 'tiens' || e1.s.join() !== 'charge' || e1.d || !/signe isolé/.test(e1.l)) fail('un signe ' + JSON.stringify(e1));
  // les mêmes, et des séries bien plus près de l'échec que prévu : la journée s'allège, sans aucun bilan
  const e2 = await p.evaluate(() => { DB.logs = {}; hist(8, 40); hist(1, 7, {dur:2}); hist(1, 3, {min:2, rpe:9, dur:2}); return etat(); }); console.log('deux signes', JSON.stringify(e2));
  if (e2.e !== 'allege' || !['charge', 'serie'].every(k => e2.s.includes(k)) || !e2.d) fail('deux signes ' + JSON.stringify(e2));
  // trois signes ou plus : toujours « allège », la récupération de cinq jours ne part pas toute seule ; lancée, elle continue
  const e3 = await p.evaluate(() => { DB.pains = [{id:'p', zone:'genou', side:'droite', start:addDays(today(), -1), end:null, lv:{[today()]:7}}]; const a = etat(); ygTick(); const r = YG().recup; YG().recup = {from:addDays(today(), -1), to:addDays(today(), 3)}; const z = etat(); YG().recup = null; return {a:a.e, n:a.s.length, r, z:z.e}; }); console.log('trois signes', JSON.stringify(e3));
  if (e3.a !== 'allege' || e3.n < 3 || e3.r || e3.z !== 'recup') fail('récupération ' + JSON.stringify(e3));
  // une douleur plus notée depuis dix jours ne pèse plus sur l'état
  const e4 = await p.evaluate(() => { DB.logs = {}; hist(1, 40); DB.pains = [{id:'p', zone:'genou', side:'droite', start:addDays(today(), -12), end:null, lv:{[addDays(today(), -10)]:5}}]; return etat(); });
  if (e4.s.includes('corps')) fail('vieille douleur ' + JSON.stringify(e4));
  // « À surveiller » : une ligne par séance, avec les exercices nommés
  const c = await p.evaluate(() => { DB.pains[0].lv[today()] = 4; ygState.memo = null; return ygConflicts(); }); console.log('à surveiller', JSON.stringify(c));
  if (!c.length || new Set(c.map(x => x.k)).size !== c.length || !/^Douleur : genou 4\/10\. Tako allège /.test(c[0].t)) fail('à surveiller ' + JSON.stringify(c));
  // la page, depuis Séances : l'état en une ligne, puis retour à Séances
  await p.evaluate(() => { DB.pains = []; ygState.memo = null; persist(); go('seances'); }); await p.waitForTimeout(250);
  const li = p.locator('.et-2 [data-sub="yagura"]'); if (!/Suis ton plan/.test(await li.textContent())) fail('ligne de Séances ' + await li.textContent());
  await li.click(); await p.waitForTimeout(500); await p.screenshot({path:OUT + '0-yagura.png'});
  if ((await p.innerText('#view h1')).replace(/\s+/g, ' ') !== 'Suis ton plan') fail('titre ' + await p.innerText('#view h1'));
  if (await p.evaluate(() => document.documentElement.scrollWidth) > 390) fail('page trop large');
  if (await p.locator('.yg-page .sec h2', {hasText:'Ce que ça change'}).count()) fail('section vide affichée');
  await p.click('#view .back'); await p.waitForTimeout(250); if (await p.evaluate(() => state.tab) !== 'seances') fail('retour ' + await p.evaluate(() => state.tab));
  // le bilan de la semaine arrive sans rien allumer, le dimanche soir
  await ctx.clock.setSystemTime(new Date('2026-12-20T17:30:00+01:00')); await p.evaluate(() => { DB.logs = {}; hist(0, 40); persist(); go('jour'); }); await p.waitForTimeout(300);
  const bl = await p.locator('.yg-bil').textContent().catch(() => ''); console.log('dimanche', bl); if (!/^Ta semaine\d+ h/.test(bl)) fail('bilan absent par défaut : ' + bl);
  await p.click('.yg-bil'); await p.waitForTimeout(400); await p.screenshot({path:OUT + '1-semaine.png'});
  const w = await p.textContent('#view'); if (!/comme d'habitude/.test(w) || !/La semaine prochaine/.test(w) || /UA|undefined|NaN/.test(w)) fail('bilan ' + w.slice(0, 300));
  // en milieu de semaine : ce qui est fait jusqu'ici, sans jugement ni séance de ce soir « manquée »
  await ctx.clock.setSystemTime(new Date('2026-12-16T08:30:00+01:00')); const m = await p.evaluate(() => { DB.logs = {}; hist(1, 40); go('jour', 'bilan'); return {miss:Object.values(bilanWeek().miss).flat().length, t:document.getElementById('view').textContent}; });
  if (m.miss || !/pour l'instant/.test(m.t) || /La semaine prochaine/.test(m.t)) fail('milieu de semaine ' + JSON.stringify(m).slice(0, 300));
  console.log('errors', JSON.stringify(errs)); process.exitCode = errs.length ? 1 : 0; await b.close();
})();
