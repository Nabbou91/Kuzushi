// 2.70, refait en 2.137 : Mon jeu. Un onglet ; rien de pré-rempli à part le départ (« on checke ») ; ton jeu est le même plan que celui
// d'un cours : chaque position numérotée, tes options, ses réactions avec ta réponse dessous, « Ta réponse ? » quand elle manque ;
// une action sans arrivée porte sa suite ; une branche supprimée emporte sa technique ; tout se modifie sur place.
const { chromium, devices } = require('playwright');
const CS = process.env.CS || 'light', OUT = __dirname + '/shots/' + CS + '-J';
const v1 = {v:1, logs:{}, prof:{age:24, height:173, startW:71.4, blockStart:"2026-11-23", weights:{}}, meta:{onboarded:true, hideInstall:true}};
(async () => {
  const b = await chromium.launch(), errs = [], fail = m => errs.push('FAIL ' + m);
  const ctx = await b.newContext({ ...devices['iPhone 13'], viewport:{width:390,height:844}, deviceScaleFactor:1, colorScheme:CS, serviceWorkers:'block', timezoneId:'Europe/Paris' });
  await ctx.clock.setSystemTime(new Date('2026-12-10T19:00:00+01:00'));
  await ctx.addInitScript(`sessionStorage.setItem('kz-intro','1'); if (!sessionStorage.getItem('i')) { sessionStorage.setItem('i','1'); localStorage.setItem('kuzushi.v1', ${JSON.stringify(JSON.stringify(v1))}); }`);
  const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errs.push(m.text()); });
  await p.goto((process.env.BASE || 'http://localhost:8791') + '/'); await p.waitForTimeout(700);
  await p.evaluate(() => { if (typeof BGX !== 'undefined') BGX.hold = true; });
  const ov = async n => { const sw = await p.evaluate(() => document.documentElement.scrollWidth); if (sw > 390) errs.push('OVERFLOW ' + n); };
  const shot = async n => { try { await p.screenshot({path:OUT + n + '.png', fullPage:true, timeout:15000}); } catch {} };
  const txt = () => p.evaluate(() => document.querySelector('#view').innerText);
  const at = async id => { await p.evaluate(id => { jGoTo(id); render(); }, id); await p.waitForTimeout(150); };
  /* Ajouter comme dans l'app : les boutons sous une position, ou ceux d'une ligne dépliée quand la suite s'accroche à une action */
  const add = async (from, w, n, to) => { await at(from);
    if (!await p.locator(`[data-act="jx-add"][data-k="${from}"][data-v="${w}"]`).count()) { const e = await p.evaluate(id => jIn(id)[0].id, from); await p.click(`.pn-r[data-id="e:${e}"] > .pn-b`); await p.waitForTimeout(400); }
    await p.locator(`[data-act="jx-add"][data-k="${from}"][data-v="${w}"]`).first().click(); await p.waitForTimeout(250);
    await p.fill('#jq-n', n); await p.fill('#jq-b', to); await p.click('[data-act="jx-save"]:not([data-v])'); await p.waitForTimeout(300); };
  /* Le texte d'une position, et celui d'une ligne */
  const pos = id => p.evaluate(id => (document.querySelector(`.pn-s[data-id="p:${id}"]`)?.innerText || '').replace(/\s+/g, ' '), id);
  const row = n => p.evaluate(n => { const e = jeu().e.find(e => e.n === n), r = e && document.querySelector(`.pn-r[data-id="e:${e.id}"]`); return r ? r.innerText.replace(/\s+/g, ' ') : ''; }, n);
  const edit = async id => { if (!await p.locator(`.pn-r[data-id="e:${id}"].open`).count()) { await p.click(`.pn-r[data-id="e:${id}"] > .pn-b`); await p.waitForTimeout(400); } await p.click(`[data-act="jx-e"][data-k="${id}"]`); await p.waitForTimeout(250); };
  const sid = n => p.evaluate(n => jFind(n)?.id, n);

  // 1. L'onglet, et le départ seul
  if (await p.locator('.tabbar button').count() !== 5) fail('cinq onglets');
  await p.click('.tabbar [data-tab="jeu"]'); await p.waitForTimeout(300);
  // la page Mon jeu : l'affiche de ton jeu à dessiner, un seul bouton plein, et les plans des cours
  const hub = await txt();
  if (!/Mon jeu/.test(hub) || !/Dessine ton combat/.test(hub) || !/Plans de cours/.test(hub) || !/Créer mon jeu/.test(hub) || await p.locator('#view .btn.cta').count() !== 1 || await p.locator('.pn').count()) fail('page Mon jeu : ' + hub.slice(0, 300));
  await p.click('[data-act="jx-edit"]'); await p.waitForTimeout(300);
  const t0 = await txt(); if (!/Mon jeu/.test(t0) || !/Début du combat : on checke/.test(t0) || !/Qu'est-ce que tu fais/.test(t0) || !await p.locator('[data-act="jx-home"]').count() || await p.locator('.pn-r').count()) fail('départ seul : ' + t0.slice(0, 300));
  await shot('0-vide'); await ov('vide');
  // Le retour ramène à la page Mon jeu, et « Créer mon jeu » rouvre le plan
  await p.click('[data-act="jx-home"]'); await p.waitForTimeout(300);
  if (!/Plans de cours/.test(await txt())) fail('retour à la page Mon jeu');
  await p.click('[data-act="jx-edit"]'); await p.waitForTimeout(300);
  if (!/Début du combat : on checke/.test(await txt())) fail('rouvrir son jeu');

  // 2. Je tire la garde → ma garde ; s'il passe en knee cut → sous le côté ; je recompose → ma garde (relié) ; triangle → soumission
  await add('start', 'moi', 'Tirer la garde', 'Ma garde');
  const g = await sid('Ma garde'); if (!g) fail('situation « Ma garde » créée');
  await add(g, 'lui', 'Il passe en knee cut', 'Sous le côté');
  // la réaction mène « Sous le côté » : la position où il t'emmène, et c'est là qu'il manque ta réponse
  if (!/S'il passe en knee cut → Sous le côté/.test(await pos(g))) fail('réaction et son arrivée : ' + await pos(g));
  if (!/1 sans réponse/.test(await txt())) fail('le compte des réactions sans réponse');
  const c = await sid('Sous le côté');
  await add(c, 'moi', 'Recomposer la garde', 'ma garde');
  await add(g, 'moi', 'Triangle', 'Soumission');
  if (!/Ta réponse \?/.test(await pos(c)) && !/Recomposer la garde → Ma garde/.test(await pos(c))) fail('ta réponse sous sa position : ' + await pos(c));
  const tg = await txt(); if (/sans réponse/.test(tg) || !/Triangle ✓ Soumission/.test(await pos(g))) fail('réponse donnée, et une option qui finit : ' + (await pos(g)));
  const PL = await p.evaluate(() => ({n:[...document.querySelectorAll('.pn-s')].map(s => s.querySelector('.pn-o').textContent + ' ' + s.querySelector('.pn-hb b').textContent), w:[...document.querySelectorAll('.pn-wi')].map(w => w.dataset.a + '>' + w.dataset.b + (w.classList.contains('lui') ? '!' : '')).sort(), art:document.querySelectorAll('#pn-art .pa-s').length}));
  if (PL.n.join('|') !== '1 Début du combat : on checke|2 Ma garde|3 Sous le côté' || PL.art !== 3 || PL.w.join() !== [`p:start>p:${g}`, `p:${g}>p:${c}!`, `p:${c}>p:${g}`].sort().join()) fail('trois positions, un fil par arrivée : ' + JSON.stringify(PL));
  const J = await p.evaluate(() => ({s:jeu().s.length, e:jeu().e.length, techs:DB.techs.map(t => t.n)}));
  if (J.s !== 4 || J.e !== 4 || J.techs.join() !== 'Tirer la garde,Recomposer la garde,Triangle') fail('jeu construit : ' + JSON.stringify(J));
  await shot('1-situation'); await ov('situation');

  // 3. Le numéro d'une option mène à sa position ; en quittant l'onglet puis en revenant, on retrouve son endroit
  await at('start'); await p.click(`.pn-s[data-id="p:start"] .pn-r .pn-p[data-k="p:${g}"]`); await p.waitForTimeout(800);
  if (!await p.locator(`.pn-s[data-id="p:${g}"]`).evaluate(e => { const t = e.getBoundingClientRect().top; return t > 20 && t < 400; })) fail('le numéro mène à la position');
  const y0 = await p.evaluate(() => { const s = document.querySelector('#scroller'); s.scrollTop = 260; return s.scrollTop; }); await p.waitForTimeout(150);
  await p.click('.tabbar [data-tab="jour"]'); await p.waitForTimeout(200); await p.click('.tabbar [data-tab="jeu"]'); await p.waitForTimeout(350);
  const y1 = await p.evaluate(() => [document.querySelector('#scroller').scrollTop, !!document.querySelector('#pn')]);
  if (!y1[1] || Math.abs(y1[0] - y0) > 4) fail('reprendre là où on s\'était arrêté ' + JSON.stringify([y0, y1]));

  // 4. S'il sprawl sur mon single leg : sans réponse
  await add('start', 'moi', 'Single leg', 'Single leg');
  const sl = await sid('Single leg'); await add(sl, 'lui', 'Il sprawl', 'Front headlock subi');
  const fh = await sid('Front headlock subi');
  if (!/1 sans réponse/.test(await txt()) || !/Ta réponse \?/.test(await pos(fh))) fail('sans réponse : ' + await pos(fh));
  await p.evaluate(() => { document.querySelector('#scroller').scrollTop = 0; }); await p.click('[data-act="pn-miss"]'); await p.waitForTimeout(800);
  if (!await p.locator(`.pn-s[data-id="p:${fh}"].hl`).count()) fail('« sans réponse » mène à la position où elle manque');

  // 5. Tout replier : le jeu tient dans l'écran, une ligne par position ; réviser cache tes options, pas ses réactions
  await p.click('[data-act="pn-all"]'); await p.waitForTimeout(300);
  if (await p.locator('.pn-s.fold').count() !== 5 || await p.locator('.pn-r').count()) fail('tout replier');
  await shot('2-replie'); await ov('replié'); await p.click('[data-act="pn-all"]'); await p.waitForTimeout(300);
  await p.click('[data-act="crf-hide"]'); await p.waitForTimeout(300); const hd = await p.evaluate(() => document.querySelector('#pn-l').innerText);
  if (/Triangle|Tirer la garde/.test(hd) || !/Tu fais quoi \?/.test(hd) || !/S'il passe en knee cut/.test(hd)) fail('réviser son jeu sur le plan : ' + hd.slice(0, 300));
  await p.click('[data-act="crf-hide"]'); await p.waitForTimeout(300);

  // 6. La séance positionnelle d'une situation
  await p.click(`.pn-s[data-id="p:${c}"] .pn-e`); await p.waitForTimeout(250);
  await p.click('[data-act="pg-drill"]'); await p.waitForTimeout(250);
  const dr = await p.evaluate(() => document.querySelector('.sheet').innerText);
  if (!/Depuis ton jeu/.test(dr) || !/Recomposer la garde/i.test(dr)) fail('séance positionnelle du jeu : ' + dr.slice(0, 300));
  await p.evaluate(() => closeSheet());

  // 8. Modifier une branche, puis la supprimer (la suite part avec, sauf ce qui reste relié)
  await at(g);
  const e1 = await p.evaluate(() => jeu().e.find(e => e.n === 'passe en knee cut').id);
  await edit(e1);
  await p.fill('#jq-n', 'Il passe en toreando'); await p.click('[data-act="jx-save"]'); await p.waitForTimeout(250);
  if (!/S'il passe en toreando/.test(await pos(g))) fail('branche modifiée');
  await edit(e1); await p.click('[data-act="jx-del"]'); await p.waitForTimeout(250);
  const J2 = await p.evaluate(() => ({s:jeu().s.map(s => s.n), e:jeu().e.length}));
  if (J2.s.includes('Sous le côté') || !J2.s.includes('Ma garde') || J2.e !== 4) fail('suppression : ' + JSON.stringify(J2));

  // 9. Une action sans arrivée : la suite s'accroche à l'action
  await add('start', 'moi', 'Je tire la garde assis', '');
  const x = await p.evaluate(() => jeu().s.find(s => s.x && s.n === 'tire la garde assis')?.id);
  if (!/Tire la garde assis/.test(await row('tire la garde assis'))) fail('action sans arrivée : sa ligne');
  await add(x, 'lui', 'Il se relève et recule', '');
  const y = await p.evaluate(() => jeu().s.find(s => s.x && s.n === 'se relève et recule')?.id);
  // la réaction se lit sous l'action dépliée, avec « Ta réponse ? » ; repliée, l'action dit qu'une réaction attend
  if (!/S'il se relève et recule Ta réponse \?/.test(await row('tire la garde assis'))) fail('après une action : ' + await row('tire la garde assis'));
  await p.click(`.pn-r[data-id="e:${await p.evaluate(() => jeu().e.find(e => e.n === 'tire la garde assis').id)}"] > .pn-b`); await p.waitForTimeout(400);
  if (!/1 réaction/.test(await p.evaluate(() => document.querySelector(`.pn-r[data-id="e:${jeu().e.find(e => e.n === 'tire la garde assis').id}"]`).textContent))) fail('« 1 réaction » sur l\'action repliée');
  await add(y, 'moi', 'Je le suis en single leg', '');
  const e2 = await p.evaluate(() => jeu().e.find(e => e.n === 'tire la garde assis').id);
  await at('start'); await edit(e2);
  await p.fill('#jq-b', 'Ma garde'); await p.click('[data-act="jx-save"]'); await p.waitForTimeout(300);
  const J3 = await p.evaluate(e2 => { const e = jeu().e.find(z => z.id === e2), b = jS(e.b); return {b:b.n, x:!!b.x, kids:jOut(b.id).map(z => z.n)}; }, e2);
  if (J3.b !== 'Ma garde' || J3.x || !J3.kids.includes('se relève et recule') || !J3.kids.includes('Triangle')) fail('arrivée ajoutée après coup : ' + JSON.stringify(J3));

  // 10. Une branche ajoutée par erreur puis supprimée : sa technique part avec (et « Annuler » remet tout)
  const nT = await p.evaluate(() => DB.techs.length);
  await add('start', 'moi', 'Je fais une erreur', '');
  if (await p.evaluate(() => DB.techs.some(t => t.n === 'Fais une erreur')) !== true) fail('« Je » en trop retiré du nom');
  const eErr = await p.evaluate(() => jeu().e.find(e => e.n === 'fais une erreur').id);
  await at('start'); await edit(eErr); await p.click('[data-act="jx-del"]'); await p.waitForTimeout(300);
  if (await p.evaluate(() => DB.techs.length) !== nT) fail('technique de la branche supprimée');
  await p.click('#toast button'); await p.waitForTimeout(300);
  if (await p.evaluate(() => DB.techs.some(t => t.n === 'Fais une erreur') && jeu().e.some(e => e.n === 'fais une erreur')) !== true) fail('annuler remet la branche et sa technique');

  // 11. Rechargé : tout est là ; la page Mon jeu montre ton jeu dessiné, et l'ouvre d'un geste
  const before = await p.evaluate(() => jeu().e.length);
  await p.reload(); await p.waitForTimeout(700); if (await p.evaluate(() => jeu().e.length) !== before) fail('après rechargement');
  await p.evaluate(() => { state.jxEdit = false; go('jeu'); }); await p.waitForTimeout(300);
  if (!/Mon jeu\s+\d+ positions · \d+ options/.test(await p.evaluate(() => document.querySelector('.mj-p')?.innerText || '')) || await p.locator('.mj-p svg.pa .pa-s').count() < 3 || /Créer mon jeu/.test(await txt())) fail('ton jeu sur la page Mon jeu : ' + (await txt()).slice(0, 300));
  await shot('3-page'); await ov('page'); await p.click('.mj-p'); await p.waitForTimeout(300); if (!await p.locator('#pn').count()) fail('ouvrir ton jeu');

  console.log(errs.length ? errs.join('\n') : 'jeu OK');
  process.exitCode = errs.length ? 1 : 0; await b.close();
})();
