// Ajouter un cours : fichier de fiches refusé s'il est mal formé, validation fiche par fiche et point par point, publication, partage, retrait
const { chromium, devices } = require('playwright');
const CS = process.env.CS || 'light', OUT = __dirname + '/shots/' + CS + '-C';
const v1 = {v:1, logs:{}, prof:{age:24, height:173, startW:71.4, blockStart:"2026-11-23", weights:{}}, meta:{onboarded:true, hideInstall:true}};
const COURS = {kuzushi:"cours", v:1, n:"Demi-garde moderne", a:"Instructeur test", dur:1800, lang:"anglais, transcription automatique", d:"Les bases de la demi-garde.", ch:[
  {t:0, n:"Cadres", pos:"Demi-garde, sur le dos", idee:"Empêcher l'aplatissement.", det:[["Avant-bras dans le cou", 14], ["Genou en bouclier (knee shield)", 30]], err:["Rester à plat"], test:"Garder le bouclier", doute:[["Main sur la hanche, vue sur les images mais non dite", 41], ["Le pied crochète la cheville", 55]]},
  {t:120, n:"Crochet sous l'aisselle", pos:"Demi-garde", idee:"Prendre l'underhook.", det:[["Bras sous l'aisselle (underhook)", 125]], doute:[["Nom incertain : dogfight", 160]]},
  {t:300, n:"Fiche en trop", pos:"Debout", det:[["Rien d'utile", 301]]}]};
(async () => {
  const b = await chromium.launch(), errs = [], fail = m => errs.push('FAIL ' + m);
  const ctx = await b.newContext({ ...devices['iPhone 13'], viewport:{width:390,height:844}, deviceScaleFactor:1, colorScheme:CS, serviceWorkers:'block', timezoneId:'Europe/Paris', acceptDownloads:true });
  await ctx.addInitScript(`sessionStorage.setItem('kz-intro','1'); if (!sessionStorage.getItem('i')) { sessionStorage.setItem('i','1'); localStorage.setItem('kuzushi.v1', ${JSON.stringify(JSON.stringify(v1))}); }`);
  const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  const ov = async n => { const sw = await p.evaluate(() => document.documentElement.scrollWidth); if (sw > 390) errs.push('OVERFLOW ' + n); };
  const shot = async (o, el) => { try { await (el ? p.locator(el).screenshot({...o, timeout:15000}) : p.screenshot({...o, timeout:15000})); } catch (e) { console.log('capture ignorée'); } };
  await p.goto((process.env.BASE || 'http://localhost:8791') + '/'); await p.waitForTimeout(600);
  await p.evaluate(() => { if (typeof BGX !== 'undefined') BGX.hold = true; go("seances", "videos"); }); await p.waitForTimeout(300);
  await p.click('[data-act="c-add"] >> nth=0'); await p.click('.ca-more summary'); await p.waitForSelector('[data-act="c-paste"]'); await shot({path:OUT + '0-ajouter.png'});
  // texte illisible, puis fiche sans seconde : refusés avec une raison
  await p.click('[data-act="c-paste"]'); await p.waitForSelector('#c-txt');
  await p.fill('#c-txt', 'voici les fiches !'); await p.click('[data-act="c-paste-go"]'); await p.waitForTimeout(150);
  if (!/JSON invalide/.test(await p.textContent('#c-err'))) fail('texte illisible accepté');
  await p.fill('#c-txt', JSON.stringify({kuzushi:"cours", n:"X", ch:[{n:"Sans seconde", det:[]}]})); await p.click('[data-act="c-paste-go"]'); await p.waitForTimeout(150);
  if (!/Aucune fiche valable/.test(await p.textContent('#c-err'))) fail('fiche sans seconde acceptée');
  // le bloc de code tel que Claude le rend
  await p.fill('#c-txt', '```json\n' + JSON.stringify(COURS) + '\n```'); await p.click('[data-act="c-paste-go"]'); await p.waitForTimeout(400); await ov('validation');
  if (await p.evaluate(() => state.sub) !== 'import') fail('écran de validation');
  if (!/3 points à vérifier/.test(await p.textContent('.screen'))) fail('points à vérifier annoncés');
  await shot({path:OUT + '1-validation.png'});
  // écarter la fiche en trop ; confirmer un point, en écarter un, en laisser un en suspens
  await p.click('[data-act="ci-keep"][data-v="2"]'); await p.click('[data-act="ci-dz"][data-v="0:0:1"]'); await p.click('[data-act="ci-dz"][data-v="0:1:0"]'); await p.waitForTimeout(150);
  await p.fill('#c-n', 'Demi-garde moderne (test)');
  if (!/Publier 2 fiches/.test(await p.textContent('[data-act="c-pub"]'))) fail('compte des fiches gardées');
  await p.click('[data-act="c-pub"]'); await p.waitForTimeout(400);
  const C = await p.evaluate(() => P().courses[0]); console.log('cours', JSON.stringify({n:C.n, ch:C.ch.map(c => [c.n, c.det.length, c.doute?.length || 0])}));
  if (C.n !== 'Demi-garde moderne (test)' || C.ch.length !== 2 || C.ch[0].det.length !== 3 || C.ch[0].det[2][1] !== 41 || C.ch[0].doute || C.ch[1].doute?.length !== 1) fail('publication');
  if (!/video:/.test(await p.evaluate(() => state.sub))) fail('page du cours après publication');
  await shot({path:OUT + '2-cours.png'}); await ov('cours');
  // la fiche montre son point en suspens ; la révision connaît le cours
  await p.evaluate(id => go("seances", `fiche:${id}:1`), C.id); await p.waitForTimeout(300);
  if (!await p.locator('.fs h2:text("À vérifier")').count()) fail('point à vérifier dans la fiche');
  if (!await p.evaluate(id => allFiches().some(z => z.v.id === id), C.id)) fail('cours absent de la révision');
  await p.evaluate(id => vkSet(fkey(vidOf(id), 0), {note:'ma note', fav:true}), C.id);
  // partage : les fiches seules, déjà validées
  await p.evaluate(id => go("seances", "video:" + id), C.id); await p.waitForTimeout(300);
  const [dl] = await Promise.all([p.waitForEvent('download', {timeout:5000}).catch(() => null), p.click('[data-act="c-share"]')]);
  let shared = null; if (dl) { const fs = require('fs'); shared = JSON.parse(fs.readFileSync(await dl.path(), 'utf8')); }
  console.log('partage', shared && JSON.stringify({valide:shared.valide, n:shared.n, ch:shared.ch.length, video:'blob' in shared || 'file' in shared}));
  if (!shared || !shared.valide || shared.ch.length !== 2) fail('fichier partagé');
  // retrait, puis réimport du fichier partagé : direct, sans validation, notes retrouvées
  await p.click('[data-act="c-del-ask"]'); await p.click('[data-act="c-del"]'); await p.waitForTimeout(300);
  if (await p.evaluate(() => (P().courses || []).length)) fail('retrait du cours');
  if (await p.locator('.vch, .list').filter({hasText:'Demi-garde moderne'}).count()) fail('cours encore listé');
  require('fs').writeFileSync(__dirname + '/shots/cours-partage.json', JSON.stringify(shared));
  await p.click('[data-act="c-add"] >> nth=0'); await p.waitForSelector('input[data-cfile]', {state:'attached'});
  await p.locator('input[data-cfile]').setInputFiles(__dirname + '/shots/cours-partage.json'); await p.waitForTimeout(600);
  const R = await p.evaluate(id => ({sub:state.sub, n:(P().courses || []).length, note:vk(fkey(vidOf(id), 0)).note}), C.id);
  console.log('réimport', JSON.stringify(R)); if (R.sub !== 'video:' + C.id || R.n !== 1 || R.note !== 'ma note') fail('réimport du fichier partagé');
  console.log('errors', JSON.stringify(errs)); process.exitCode = errs.length ? 1 : 0; await b.close();
})();
