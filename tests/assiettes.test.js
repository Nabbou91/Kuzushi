// Journée en assiettes : portions qui tombent sur la cible, échanges, courses, question du soir, mensurations
const { chromium, devices } = require('playwright');
const CS = process.env.CS || 'light', OUT = __dirname + '/shots/' + CS + '-N';
const v1 = {v:1, logs:{}, prof:{age:24, height:173, startW:71.4, blockStart:"2026-11-23", weights:{}}, meta:{onboarded:true, hideInstall:true}};
(async () => {
  const b = await chromium.launch(), errs = [], fail = m => errs.push('FAIL ' + m);
  const ctx = await b.newContext({ ...devices['iPhone 13'], viewport:{width:390,height:844}, deviceScaleFactor:1, colorScheme:CS, serviceWorkers:'block', timezoneId:'Europe/Paris' });
  await ctx.clock.install({time:new Date('2026-12-09T20:30:00+01:00')});
  await ctx.addInitScript(`sessionStorage.setItem('kz-intro','1'); if (!sessionStorage.getItem('i')) { sessionStorage.setItem('i','1'); localStorage.setItem('kuzushi.v1', ${JSON.stringify(JSON.stringify(v1))}); }`);
  const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  /* Les captures ne servent qu'à regarder : sur le serveur de GitHub, l'une d'elles bloque parfois, sans effet sur l'app. */
  const shot = async (o, el) => { try { await (el ? p.locator(el).screenshot({...o, timeout:15000}) : p.screenshot({...o, timeout:15000})); } catch (e) { console.log('capture ignorée :', o.path.split('/').pop()); } };
  const ov = async n => { const sw = await p.evaluate(() => document.documentElement.scrollWidth); if (sw > 390) errs.push('OVERFLOW ' + n); };
  await p.goto((process.env.BASE || 'http://localhost:8791') + '/'); await p.waitForTimeout(500);
  await p.evaluate(() => { if (typeof BGX !== 'undefined') BGX.hold = true; }); // fond animé en pause : le serveur de GitHub est lent
  const days = await p.evaluate(() => ORDER.map(d => { const D = mealPlan(d); return {d, t:D.T.k, k:Math.round(D.tot.kcal), pr:D.T.pr, p:Math.round(D.tot.p), shake:D.M.some(m => m.id === "shk"), pdj:D.M[0].it.map(i => i.k + i.q).join(",")}; }));
  days.forEach(x => { if (Math.abs(x.k - x.t) > 120) fail(`jour ${x.d} : ${x.k} kcal pour ${x.t}`); if (x.p < x.pr - 10) fail(`jour ${x.d} : protéines ${x.p} pour ${x.pr}`); if (x.pdj !== 'levain100,yaourt1,huile20,miel8,jus1,banane1') fail('petit-déjeuner modifié'); });
  console.log(days.map(x => `${x.d}:${x.k}/${x.t} ${x.p}p${x.shake ? ' +shake' : ''}`).join(' | '));
  // Aujourd'hui : question du soir
  if (!await p.locator('.eat').count()) fail('question du soir absente à 20 h 30');
  await p.click('.eat [data-act="n-eat"][data-v="-1"]'); await p.waitForTimeout(150);
  if (await p.evaluate(() => P().eat[today()]) !== -1) fail('réponse du soir non gardée');
  if (await p.locator('.eat').count()) fail('question du soir encore là après réponse');
  // Nutrition
  await p.evaluate(() => go("nutrition", null)); await p.waitForTimeout(400); await ov('nutrition');
  // 2.50 : les repas sont dans un volet repliable de l'onglet Corps ; il reste ouvert quand l'écran se redessine
  await p.click('details.cmore[data-k="repas"] > summary'); await p.waitForTimeout(200);
  await shot({path:OUT + '0-nutrition.png'});
  await shot({path:OUT + '1-assiettes.png'}, '.meals');
  // échange pâtes → semoule : même glucides à peu près, total toujours sur la cible
  const before = await p.evaluate(() => { const D = mealPlan(new Date().getDay()); return D.M.find(m => m.id === "dej").it.find(i => i.base === "pates").q; });
  await p.click('[data-act="n-swap"][data-v="dej.pates"]');
  if (!await p.locator('[data-act="n-swap-go"]').first().isVisible({timeout:3000}).catch(() => false)) { console.log('feuille ouverte par script'); await p.evaluate(() => foodSwapSheet('dej.pates')); }
  await p.waitForSelector('[data-act="n-swap-go"][data-k="semoule"]', {timeout:60000}); await shot({path:OUT + '2-echange.png'});
  await p.click('[data-act="n-swap-go"][data-k="semoule"]', {timeout:60000}); await p.waitForTimeout(300);
  const after = await p.evaluate(() => { const D = mealPlan(new Date().getDay()); const i = D.M.find(m => m.id === "dej").it.find(i => i.base === "pates"); return {k:i.k, q:i.q, tot:Math.round(D.tot.kcal), t:D.T.k}; });
  console.log('échange', before, '→', JSON.stringify(after)); if (after.k !== 'semoule' || Math.abs(after.tot - after.t) > 120) fail('échange');
  // autre jour
  await p.click('.ndays [data-v="4"]'); await p.waitForTimeout(150); if (await p.evaluate(() => state.ndow) !== 4) fail('choix du jour');
  // 2.50 : plus de liste de courses
  if (await p.locator('[data-act="n-courses"]').count()) fail('bouton courses encore là');
  if (!await p.evaluate(() => document.querySelector('details.cmore[data-k="repas"]').open)) fail('volet des repas refermé après un changement');
  // mensurations
  await p.locator('[data-meas="bras"]').fill('36.5'); await p.locator('[data-meas="cuisse"]').fill('58'); await p.locator('[data-meas="taille"]').fill('78');
  await p.click('[data-act="n-meas-save"]'); await p.waitForTimeout(200);
  const m = await p.evaluate(() => P().meas[today()]); console.log('mesures', JSON.stringify(m)); if (m?.bras !== 36.5 || m?.taille !== 78) fail('mensurations');
  await shot({path:OUT + '4-mesures.png'}, '.sec:has(h2:text("Mensurations"))');
  // bilan : 3 jours « moins » → on tient le plan avant d'ajouter des calories
  await p.evaluate(() => { const e = P().eat; e[addDays(today(), -1)] = -1; e[addDays(today(), -2)] = -1; for (let i = 0; i <= 13; i++) P().weights[addDays(today(), -i)] = 71; persist(); });
  const props = await p.evaluate(() => bilanProps().map(x => x.id)); console.log('bilan', props.join(' '));
  if (!props.includes('plan') || props.includes('kcal')) fail('bilan : il faut tenir le plan avant d\'ajouter des calories');
  // modèle neutre (nouvel utilisateur) : la cible est tenue tous les jours, sans le petit-déjeuner de personne
  const neutre = await p.evaluate(() => { delete P().meals; delete P().swaps; persist(); return ORDER.map(d => { const D = mealPlan(d); return {d, t:D.T.k, k:Math.round(D.tot.kcal), pr:D.T.pr, p:Math.round(D.tot.p)}; }); });
  console.log('modèle neutre', neutre.map(x => `${x.d}:${x.k}/${x.t} ${x.p}p`).join(' | '));
  neutre.forEach(x => { if (Math.abs(x.k - x.t) > 120) fail(`neutre jour ${x.d} : ${x.k} kcal pour ${x.t}`); if (x.p < x.pr - 10) fail(`neutre jour ${x.d} : protéines ${x.p} pour ${x.pr}`); });
  // éditeur : ajouter une pomme au petit-déjeuner, la fixer à 2, la retirer, revenir au modèle
  await p.evaluate(() => { closeSheet(); go("nutrition", null); }); await p.waitForTimeout(300);
  await p.click('[data-act="n-edit"]'); await p.waitForTimeout(150);
  await p.click('[data-act="n-add"][data-v="pdj"]'); await p.waitForSelector('[data-act="n-add-go"][data-k="pomme"]'); await p.waitForTimeout(700); await shot({path:OUT + '5-ajouter.png'});
  await p.click('[data-act="n-add-go"][data-k="pomme"]'); await p.waitForTimeout(200);
  if (!await p.evaluate(() => P().meals.pdj.some(x => x[0] === 'pomme'))) fail('ajout de la pomme');
  await shot({path:OUT + '6-edition.png'}, '.meals');
  await p.click('[data-act="n-it"][data-v="pdj.pomme"]'); await p.waitForSelector('[data-act="n-it-mode"][data-v="f"]');
  await p.click('[data-act="n-it-mode"][data-v="f"]'); await p.waitForTimeout(150);
  await p.click('[data-act="n-it-q"][data-d="1"]'); await p.waitForTimeout(700); await shot({path:OUT + '7-portion.png'});
  const pom = await p.evaluate(() => { const x = P().meals.pdj.find(x => x[0] === 'pomme'); const D = mealPlan(new Date().getDay()); return {x, q:D.M[0].it.find(i => i.k === 'pomme')?.q}; });
  console.log('pomme', JSON.stringify(pom)); if (pom.x.length !== 2 || pom.x[1] !== 2 || pom.q !== 2) fail('portion fixe');
  await p.click('[data-act="n-it-del"]'); await p.waitForTimeout(150);
  if (await p.evaluate(() => P().meals.pdj.some(x => x[0] === 'pomme'))) fail('retrait');
  // créer son propre aliment depuis l'étiquette, l'ajouter, le modifier, le supprimer
  const orphan = await p.evaluate(() => Object.keys(FOODS).filter(k => !groupOf(k))); if (orphan.length) fail('aliments sans famille : ' + orphan.join(','));
  await p.click('[data-act="n-add"][data-v="dej"]'); await p.waitForSelector('[data-act="n-new"]'); await p.click('[data-act="n-new"]');
  await p.waitForSelector('#nf-n'); await p.fill('#nf-n', 'Couscous de maman'); await p.click('[data-act="nf-u"][data-v="px"]');
  await p.click('[data-act="nf-save"]'); await p.waitForTimeout(150);
  if (!/calories/.test(await p.locator('#nf-err').innerText())) fail('formulaire : calories manquantes non signalées');
  await p.fill('#nf-kcal', '650'); await p.fill('#nf-p', '30'); await p.fill('#nf-g', '80'); await p.fill('#nf-l', '22');
  await p.click('[data-act="nf-grp"][data-v="feculent"]'); await p.waitForTimeout(600); await shot({path:OUT + '8-nouvel-aliment.png'});
  await p.click('[data-act="nf-save"]'); await p.waitForTimeout(250);
  const mine = await p.evaluate(() => { const k = Object.keys(P().foods)[0], D = mealPlan(new Date().getDay()), it = D.M.find(m => m.id === 'dej').it.find(i => i.k === k);
    return {k, f:P().foods[k], q:it?.q, txt:it && qtyTxt(k, it.q), tot:Math.round(D.tot.kcal), t:D.T.k, sw:swapList('feculent').includes(k)}; });
  console.log('aliment perso', JSON.stringify(mine));
  if (!mine.f || mine.f.kcal !== 650 || !mine.f.px || !mine.q || !mine.sw || Math.abs(mine.tot - mine.t) > 150) fail('aliment perso');
  await shot({path:OUT + '9-repas-perso.png'}, '.meals');
  await p.click(`[data-act="n-it"][data-v="dej.${mine.k}"]`); await p.waitForSelector('[data-act="n-new"][data-k]'); await p.click('[data-act="n-new"][data-k]');
  await p.waitForSelector('#nf-kcal'); if (await p.inputValue('#nf-kcal') !== '650') fail('valeurs reprises à la modification');
  await p.fill('#nf-kcal', '600'); await p.click('[data-act="nf-save"]'); await p.waitForTimeout(200);
  if (await p.evaluate(k => P().foods[k].kcal, mine.k) !== 600) fail('modification de l\'aliment');
  await p.click(`[data-act="n-it"][data-v="dej.${mine.k}"]`); await p.click('[data-act="n-new"][data-k]'); await p.waitForSelector('[data-act="nf-del"]'); await p.click('[data-act="nf-del"]'); await p.waitForTimeout(200);
  const gone = await p.evaluate(k => ({f:!!(P().foods || {})[k], inMeal:Object.values(P().meals || {}).some(L => L.some(x => x[0] === k)), cat:!!FOODS[k]}), mine.k);
  if (gone.f || gone.inMeal || gone.cat) fail('suppression de l\'aliment ' + JSON.stringify(gone));
  await p.click('[data-act="n-reset"]'); await p.waitForTimeout(150); if (await p.evaluate(() => !!P().meals)) fail('retour au modèle');
  await ov('édition');
  // muscles prioritaires et horaires des cours, dans le profil
  await p.evaluate(() => go("profil", "moi")); await p.waitForTimeout(300);
  const cou0 = await p.evaluate(() => musPrio().includes('cou')); if (!cou0) fail('priorités reprises du profil existant');
  await p.click('[data-act="mus-prio"][data-v="cou"]'); await p.click('[data-act="pf-classStart"][data-v="18:30"]'); await p.waitForTimeout(150);
  const pr = await p.evaluate(() => ({mp:P().musPrio, cou:musWeek().find(m => m.k === 'cou'), col:colAt()})); console.log('profil', JSON.stringify(pr));
  if (pr.mp.includes('cou') || pr.cou.lo !== 2 || pr.col !== '16:30') fail('priorités ou horaires');
  await ov('profil');
  console.log('errors', JSON.stringify(errs)); process.exitCode = errs.length ? 1 : 0; await b.close();
})();
