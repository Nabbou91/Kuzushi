// Programme rééquilibré (2.45) : Yagura le propose quand les séries par muscle sortent des cibles, on l'applique sur les mêmes jours,
// la séance lourde avant le repos, tout tombe dans les cibles, l'historique suit, et on peut revenir à l'ancien.
const { chromium, devices } = require('./pw'); const fs = require('fs');
const CS = process.env.CS || 'light', OUT = __dirname + '/shots/' + CS + '-P';
const src = fs.readFileSync(__dirname + '/parcours.test.js', 'utf8').replace(/\r\n/g, '\n'), v1 = eval('(' + src.slice(src.indexOf('const v1 = ') + 11, src.indexOf(';\n(async')) + ')');
(async () => {
  const b = await chromium.launch(), errs = [], fail = m => errs.push('FAIL ' + m);
  const ctx = await b.newContext({ ...devices['iPhone 13'], viewport:{width:390,height:844}, deviceScaleFactor:1, colorScheme:CS, serviceWorkers:'block', timezoneId:'Europe/Paris', reducedMotion:'reduce' });
  await ctx.addInitScript(`sessionStorage.setItem('kz-intro','1'); if (!sessionStorage.getItem('i')) { sessionStorage.setItem('i','1'); localStorage.setItem('kuzushi.v1', ${JSON.stringify(JSON.stringify(v1))}); }`);
  const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto((process.env.BASE || 'http://localhost:8791') + '/'); await p.waitForTimeout(700);
  await p.evaluate(() => { if (typeof BGX !== 'undefined') BGX.hold = true; });
  const ov = async n => { if (await p.evaluate(() => document.documentElement.scrollWidth) > 390) fail('débordement ' + n); };
  // la semaine type : salle mardi, jeudi, samedi ; tapis lundi, mercredi, jeudi, vendredi
  await p.evaluate(() => { const g = DB.order.find(id => S(id).type === "combat"); DB.week = {0:[], 1:[g], 2:["puissance"], 3:[g], 4:[g, "lutteur"], 5:[g], 6:["volume"]}; persist(); go('seances'); });
  await p.waitForTimeout(300);
  const before = await p.evaluate(() => ({mus:musWeek().map(m => [m.k, m.plan]), logs:allLogs().length, hist:exLogs({k:"squat-high-bar"}).length, ex:sessions("salle").map(s => s.ex.length), names:sessions("salle").map(s => s.name).join(",")}));
  console.log('avant', JSON.stringify(before));
  if (!await p.locator('[data-act="prog-see"]').count()) fail('pas de proposition dans Séances');
  await p.screenshot({path:OUT + '0-seances.png'}); await ov('séances');
  await p.click('[data-act="prog-see"]'); await p.waitForTimeout(300);
  const sh = await p.textContent('.sheet'); await p.screenshot({path:OUT + '1-feuille.png'});
  /* 2.107 : les séances portent un nom qui dit leur contenu ; leur rôle (Volume, Lutteur, Force) reste dans `role` */
  if (!/Mardi : .*volume/.test(sh) || !/Jeudi : .*léger/.test(sh) || !/Samedi : .*force/.test(sh)) fail('séances mal posées sur les jours : ' + sh.slice(0, 300));
  await p.click('[data-act="prog-apply"]'); await p.waitForTimeout(300);
  const after = await p.evaluate(() => ({mus:musWeek().map(m => [m.k, m.plan, m.lo, m.hi]), logs:allLogs().length, hist:exLogs({k:"squat-high-bar"}).length,
    s:sessions("salle").map(s => [s.id, s.name, dowsOf(s.id).join(), s.ex.map(e => e.k + ":" + e.s).join(" ")]), card:!!document.querySelector('[data-act="prog-see"]'), bak:!!P().progBak}));
  console.log('après', JSON.stringify(after));
  const out = after.mus.filter(([, v, lo, hi]) => v < lo || v > hi); if (out.length) fail('muscles hors cible après : ' + JSON.stringify(out));
  if (after.s.some(x => x[3].split(" ").length > 6)) fail('plus de 6 exercices');
  const by = Object.fromEntries(after.s.map(x => [x[0], x]));
  if (!/· volume$/.test(by.puissance[1]) || !/· léger$/.test(by.lutteur[1]) || !/· force$/.test(by.volume[1]) || !/squat-high-bar:3/.test(by.volume[3]) || !/landmine-press:4/.test(by.lutteur[3]) || !/rowing-poitrine-appuyee:4/.test(by.puissance[3]) || !/presse-a-cuisses:4/.test(by.puissance[3]) || /push-press|pendulum/.test(after.s.map(x => x[3]).join())) fail('contenu des séances');
  if (after.logs !== before.logs || after.hist !== before.hist || !after.hist) fail('historique perdu');
  if (after.card || !after.bak) fail('proposition encore là ou ancien programme non gardé');
  // la charge du squat suit son historique dans sa nouvelle séance
  const sug = await p.evaluate(() => { const x = S("volume"), ex = x.ex.find(e => e.k === "squat-high-bar"); return suggest(ex, {date:today(), sets:{}}).kg; });
  console.log('squat proposé', sug); if (!sug) fail('pas de charge proposée pour le squat');
  // Récupération, sous « Séries de la semaine » : revenir à l'ancien
  await p.evaluate(() => go('jour', 'yagura')); await p.waitForTimeout(400); await p.click('[data-act="co-v"][data-v="series"]'); await p.waitForTimeout(100); await ov('récupération');
  if (!await p.locator('[data-act="prog-undo"]').count()) fail('pas de retour possible dans Récupération');
  await p.click('[data-act="prog-undo"]'); await p.waitForTimeout(300);
  const back = await p.evaluate(() => ({mus:musWeek().map(m => [m.k, m.plan]), names:sessions("salle").map(s => s.name).join(","), ex:sessions("salle").map(s => s.ex.length)}));
  console.log('annulé', JSON.stringify(back));
  if (JSON.stringify(back.mus) !== JSON.stringify(before.mus) || back.names !== before.names || JSON.stringify(back.ex) !== JSON.stringify(before.ex)) fail('retour à l\'ancien programme');
  if (await p.locator('[data-act="prog-see"]').count()) fail('reproposé après annulation');
  // « Ne plus proposer »
  await p.evaluate(() => { delete P().prog245; persist(); go('seances'); }); await p.waitForTimeout(300);
  await p.click('[data-act="prog-see"]'); await p.waitForTimeout(200); await p.click('[data-act="prog-no"]'); await p.waitForTimeout(200);
  if (await p.locator('[data-act="prog-see"]').count()) fail('ne plus proposer');
  // qui avait appliqué une version précédente (2.45, 2.46) se voit proposer la version auditée, et l'applique
  const v2 = await p.evaluate(async () => {
    const V1 = {puissance:"pendulum-squat:3 fente-bulgare:3 leg-curl-assis:3 rowing-poulie-assis:4 developpe-couche-halteres:4", lutteur:"push-press:4 tirage-vertical:4 face-pull:3 curl-marteau:3 adducteurs:3 cou-a-l-elastique:2", volume:"power-clean-du-sol:4 squat-high-bar:4 souleve-de-terre-roumain:3 tractions-lestees:4 cou-a-l-elastique:2"};
    Object.entries(V1).forEach(([id, l]) => { S(id).ex = l.split(" ").map(x => { const [k, n] = x.split(":"); return exFromCat(k, {s:+n}); }); });
    Object.assign(P(), {prog245:"on", progV:2}); persist(); go('seances');
    const card = document.querySelector('[data-act="prog-see"]')?.textContent || "";
    progApply(); const after = sessions("salle").map(s => s.ex.map(e => e.k + ":" + e.s).join(" ")).join(" | ");
    return {card, after, again:!!progOffer(), out:musWeek().filter(m => m.plan < m.lo || m.plan > m.hi).map(m => m.k)};
  });
  console.log('version revue', JSON.stringify(v2));
  if (!/revu/.test(v2.card) || !/rowing-poitrine-appuyee:4/.test(v2.after) || !/landmine-press:4/.test(v2.after) || !/squat-high-bar:3/.test(v2.after) || v2.again || v2.out.length) fail('passage à la version revue');
  // un nouveau venu (3 séances générées) : dans les cibles d'emblée, 6 exercices au plus, rien à proposer
  const gen = await p.evaluate(() => { const L = genSalle(3, "complete", "inter"); sessions("salle").forEach((s, i) => { s.ex = L[i].ex; }); delete P().prog245;
    return {mus:musWeek().filter(m => m.plan < m.lo || m.plan > m.hi).map(m => m.k), n:L.map(s => s.ex.length), offer:!!progOffer()}; });
  console.log('généré', JSON.stringify(gen)); if (gen.mus.length || gen.n.some(n => n > 6) || gen.offer) fail('programme généré hors cible');
  console.log(errs.length ? errs.join('\n') : 'OK');
  await b.close(); process.exitCode = errs.length ? 1 : 0;
})();
