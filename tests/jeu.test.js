// 2.70, revu en 2.72 : Mon jeu. Un onglet ; rien de pré-rempli à part le départ (« on checke ») ; une situation à la fois :
// tes options, ses réactions (avec ta réponse sur la carte), la jauge de couverture ; le fil d'Ariane ; on reprend là où on
// s'était arrêté ; la vue d'ensemble repliée (2.73 : plus de sparring express) ; une action sans arrivée porte sa suite ; une branche supprimée emporte sa technique.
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
  const here = () => p.evaluate(() => jHere().id);
  const at = async id => { await p.evaluate(id => { jGoTo(id); render(); }, id); await p.waitForTimeout(150); };
  const add = async (from, w, n, to) => { await at(from);
    await p.click(`.jv-add[data-v="${w}"]`); await p.waitForTimeout(250);
    await p.fill('#jq-n', n); await p.fill('#jq-b', to); await p.click('[data-act="jx-save"]'); await p.waitForTimeout(300); };
  const sid = n => p.evaluate(n => jFind(n)?.id, n);

  // 1. L'onglet, et le départ seul
  if (await p.locator('.tabbar button').count() !== 5) fail('cinq onglets');
  await p.click('.tabbar [data-tab="jeu"]'); await p.waitForTimeout(300);
  // 2.97 : la page Mon jeu ne montre que les jeux des vidéos et le bouton pour créer son jeu
  const hub = await txt();
  if (!/Mon jeu/.test(hub) || !/Les jeux des vidéos/.test(hub) || !/Créer mon jeu/.test(hub) || !await p.locator('[data-act="jx-edit"]').count() || await p.locator('.jc').count()) fail('page Mon jeu : ' + hub.slice(0, 300));
  await p.click('[data-act="jx-edit"]'); await p.waitForTimeout(300);
  const t0 = await txt(); if (!/Mon jeu/.test(t0) || !/Début du combat : on checke/.test(t0) || !/Qu'est-ce que tu fais/.test(t0) || !await p.locator('[data-act="jx-home"]').count() || await p.locator('.jc').count()) fail('départ seul : ' + t0.slice(0, 300));
  await shot('0-vide'); await ov('vide');
  // Le retour ramène à la page Mon jeu, et « Créer mon jeu » rouvre l'arbre
  await p.click('[data-act="jx-home"]'); await p.waitForTimeout(300);
  if (!/Les jeux des vidéos/.test(await txt())) fail('retour à la page Mon jeu');
  await p.click('[data-act="jx-edit"]'); await p.waitForTimeout(300);
  if (!/Début du combat : on checke/.test(await txt())) fail('rouvrir son jeu');

  // 2. Je tire la garde → ma garde ; s'il passe en knee cut → sous le côté ; je recompose → ma garde (relié) ; triangle → soumission
  await add('start', 'moi', 'Tirer la garde', 'Ma garde');
  if (await here() !== 'start') fail('on reste sur la situation après un ajout');
  const g = await sid('Ma garde'); if (!g) fail('situation « Ma garde » créée');
  await add(g, 'lui', 'Il passe en knee cut', 'Sous le côté');
  await at(g); if (!/S'il passe en knee cut[\s\S]*Ta réponse \?/.test(await txt())) fail('réaction sans réponse sur sa carte');
  if (!/0 sur 1 de ses réactions ont une réponse/.test(await txt())) fail('jauge à 0');
  const c = await sid('Sous le côté');
  await add(c, 'moi', 'Recomposer la garde', 'ma garde');
  await add(g, 'moi', 'Triangle', 'Soumission');
  await at(g); const tg = await txt();
  if (!/→ Je recomposer la garde/.test(tg) || !/1 sur 1 de ses réactions ont une réponse/.test(tg)) fail('réponse sur la carte et jauge : ' + tg.slice(0, 500));
  const J = await p.evaluate(() => ({s:jeu().s.length, e:jeu().e.length, techs:DB.techs.map(t => t.n)}));
  if (J.s !== 4 || J.e !== 4 || J.techs.join() !== 'Tirer la garde,Recomposer la garde,Triangle') fail('jeu construit : ' + JSON.stringify(J));
  await shot('1-situation'); await ov('situation');

  // 3. Avancer en touchant les cartes, revenir par le fil d'Ariane ; reprendre là où on s'était arrêté
  await at('start'); await p.click(`.jc-go[data-k="${g}"]`); await p.waitForTimeout(250);
  if (await here() !== g) fail('avancer');
  await p.click(`.jc-go[data-k="${c}"]`); await p.waitForTimeout(250);
  const cr = await p.$$eval('.jv-cr .chip', e => e.map(x => x.textContent)); if (cr.join('|') !== 'Début du combat|Ma garde') fail('fil d\'Ariane ' + cr);
  await p.click(`.jv-cr .chip[data-k="${g}"]`); await p.waitForTimeout(250); if (await here() !== g) fail('revenir');
  await p.click('.tabbar [data-tab="jour"]'); await p.waitForTimeout(200); await p.click('.tabbar [data-tab="jeu"]'); await p.waitForTimeout(250);
  if (await here() !== g) fail('reprendre là où on s\'était arrêté');

  // 4. S'il sprawl sur mon single leg : sans réponse
  await add('start', 'moi', 'Single leg', 'Single leg');
  const sl = await sid('Single leg'); await add(sl, 'lui', 'Il sprawl', 'Front headlock subi');
  if (!/Sans réponse[\s\S]*Front headlock subi/.test(await txt())) fail('sans réponse');

  // 5. La vue d'ensemble : un arbre dessiné, une carte par situation, un trait par branche
  await p.click('[data-act="jx-view"][data-v="all"]'); await p.waitForTimeout(250);
  /* 2.102.2 : l'arbre tient dans la largeur du téléphone et ses cartes ne se chevauchent pas (avant, il s'étalait sur des milliers de pixels). */
  const TL = await p.evaluate(() => { const b = document.querySelector('#jt'), r = [...document.querySelectorAll('.jt-w')].map(e => e.getBoundingClientRect());
    return {sw:b.scrollWidth, cw:b.clientWidth, ov:r.some((a, i) => r.some((c, j) => i < j && a.left < c.right - 1 && c.left < a.right - 1 && a.top < c.bottom - 1 && c.top < a.bottom - 1))}; });
  /* 2.105 : la vue d'ensemble est une grande pieuvre (départ au centre, une tentacule par suite) : on s'y déplace et on zoome ;
     elle s'ouvre centrée sur la situation où tu es, et ses cartes ne se chevauchent pas. */
  const CT = await p.evaluate(() => { const b = document.querySelector('#jt'), c = b.querySelector('.jt-w.at') || b.querySelector('.jt-w[data-id="start"]'), r = b.getBoundingClientRect(), q = c.getBoundingClientRect();
    return Math.abs((q.left + q.right) / 2 - (r.left + r.right) / 2) < 60; });
  if (!CT) fail('vue d\'ensemble : pas centrée sur où tu en es');
  if (TL.ov) fail('vue d\'ensemble : cartes superposées');
  const rows = await p.$$eval('.jo-r', e => e.map(x => x.innerText.replace(/\s+/g, ' ').trim()));
  const ln = await p.$$eval('.jt-l', e => e.map(x => x.getAttribute('class')));
  if (rows.length !== 6 || !rows.some(r => /Front headlock subi.*\? ta réponse/.test(r)) || !rows.some(r => /Soumission.*fin/.test(r)) || !ln.some(c => / moi/.test(c)) || !ln.some(c => / lui/.test(c)) || ln.length < 5) fail('arbre : ' + JSON.stringify(rows) + JSON.stringify(ln));
  await shot('2-ensemble'); await ov('ensemble');
  await p.click(`.jo-r[data-k="${c}"]`); await p.waitForTimeout(250);
  if (await here() !== c || await p.evaluate(() => state.jxView) !== 'sit') fail('ouvrir depuis la vue d\'ensemble');

  // 6. La séance positionnelle d'une situation
  await p.click('.jv-h .jc-ed'); await p.waitForTimeout(250);
  await p.click('[data-act="pg-drill"]'); await p.waitForTimeout(250);
  const dr = await p.evaluate(() => document.querySelector('.sheet').innerText);
  if (!/Depuis ton jeu/.test(dr) || !/Recomposer la garde/i.test(dr)) fail('séance positionnelle du jeu : ' + dr.slice(0, 300));
  await p.evaluate(() => closeSheet());

  // 8. Modifier une branche, puis la supprimer (la suite part avec, sauf ce qui reste relié)
  await at(g);
  const e1 = await p.evaluate(() => jeu().e.find(e => e.n === 'passe en knee cut').id);
  await p.click(`.jc-ed[data-k="${e1}"]`); await p.waitForTimeout(250);
  await p.fill('#jq-n', 'Il passe en toreando'); await p.click('[data-act="jx-save"]'); await p.waitForTimeout(250);
  if (!/S'il passe en toreando/.test(await txt())) fail('branche modifiée');
  await p.click(`.jc-ed[data-k="${e1}"]`); await p.waitForTimeout(250); await p.click('[data-act="jx-del"]'); await p.waitForTimeout(250);
  const J2 = await p.evaluate(() => ({s:jeu().s.map(s => s.n), e:jeu().e.length}));
  if (J2.s.includes('Sous le côté') || !J2.s.includes('Ma garde') || J2.e !== 4) fail('suppression : ' + JSON.stringify(J2));

  // 9. Une action sans arrivée : la suite s'accroche à l'action
  await add('start', 'moi', 'Je tire la garde assis', '');
  const x = await p.evaluate(() => jeu().s.find(s => s.x && s.n === 'tire la garde assis')?.id);
  await at('start'); if (!/Tire la garde assis/.test(await txt())) fail('action sans arrivée : sa carte');
  await add(x, 'lui', 'Il se relève et recule', '');
  const y = await p.evaluate(() => jeu().s.find(s => s.x && s.n === 'se relève et recule')?.id);
  await at(x); if (!/Après « je tire la garde assis »/.test(await txt()) || !/S'il se relève et recule\s*Ta réponse \?/.test(await txt())) fail('après une action : ' + (await txt()).slice(0, 400));
  await at('start'); if (!/Tire la garde assis[\s\S]*puis 1 suite/.test(await txt())) fail('« puis 1 suite »');
  await add(y, 'moi', 'Je le suis en single leg', '');
  const e2 = await p.evaluate(() => jeu().e.find(e => e.n === 'tire la garde assis').id);
  await at('start'); await p.click(`.jc-ed[data-k="${e2}"]`); await p.waitForTimeout(250);
  await p.fill('#jq-b', 'Ma garde'); await p.click('[data-act="jx-save"]'); await p.waitForTimeout(300);
  const J3 = await p.evaluate(e2 => { const e = jeu().e.find(z => z.id === e2), b = jS(e.b); return {b:b.n, x:!!b.x, kids:jOut(b.id).map(z => z.n)}; }, e2);
  if (J3.b !== 'Ma garde' || J3.x || !J3.kids.includes('se relève et recule') || !J3.kids.includes('Triangle')) fail('arrivée ajoutée après coup : ' + JSON.stringify(J3));

  // 10. Une branche ajoutée par erreur puis supprimée : sa technique part avec (et « Annuler » remet tout)
  const nT = await p.evaluate(() => DB.techs.length);
  await add('start', 'moi', 'Je fais une erreur', '');
  if (await p.evaluate(() => DB.techs.some(t => t.n === 'Fais une erreur')) !== true) fail('« Je » en trop retiré du nom');
  const eErr = await p.evaluate(() => jeu().e.find(e => e.n === 'fais une erreur').id);
  await at('start'); await p.click(`.jc-ed[data-k="${eErr}"]`); await p.waitForTimeout(250); await p.click('[data-act="jx-del"]'); await p.waitForTimeout(300);
  if (await p.evaluate(() => DB.techs.length) !== nT) fail('technique de la branche supprimée');
  await p.click('#toast button'); await p.waitForTimeout(300);
  if (await p.evaluate(() => DB.techs.some(t => t.n === 'Fais une erreur') && jeu().e.some(e => e.n === 'fais une erreur')) !== true) fail('annuler remet la branche et sa technique');

  // 11. Rechargé : tout est là, et on reprend au même endroit
  const before = await p.evaluate(() => [jeu().e.length, jHere().id]);
  await p.reload(); await p.waitForTimeout(700);
  if (JSON.stringify(await p.evaluate(() => [jeu().e.length, jHere().id])) !== JSON.stringify(before)) fail('après rechargement');

  console.log(errs.length ? errs.join('\n') : 'jeu OK');
  process.exitCode = errs.length ? 1 : 0; await b.close();
})();
