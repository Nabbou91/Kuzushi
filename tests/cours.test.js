// Ajouter un cours : fichier de fiches refusé s'il est mal formé, validation fiche par fiche, points incertains rangés dans la fiche, publication, partage, retrait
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
  const fs = require('fs'), F = n => __dirname + '/shots/cours-' + n + '.json';
  await p.click('[data-act="c-add"] >> nth=0'); await p.waitForSelector('input[data-cfile]', {state:'attached'}); await shot({path:OUT + '0-ajouter.png'});
  const sheet = await p.textContent('.sheet'); if (/AI Studio|Coller le texte|Kit pour l'ordinateur/.test(sheet)) fail('anciennes façons encore proposées');
  // fichier illisible, puis fiche sans seconde : refusés avec une raison
  const imp = async (name, body) => { fs.writeFileSync(F(name), body); await p.locator('input[data-cfile]').setInputFiles(F(name)); await p.waitForTimeout(400); };
  await imp('illisible', 'voici les fiches !'); if (!/JSON invalide/.test(await p.evaluate(() => document.body.innerText))) fail('fichier illisible accepté');
  await p.evaluate(() => { closeSheet(); go("seances", "videos"); }); await p.click('[data-act="c-add"] >> nth=0'); await p.waitForSelector('input[data-cfile]', {state:'attached'});
  await imp('sans-seconde', JSON.stringify({kuzushi:"cours", n:"X", ch:[{n:"Sans seconde", det:[]}]})); if (!/Aucune fiche valable/.test(await p.evaluate(() => document.body.innerText))) fail('fiche sans seconde acceptée');
  // un fichier de fiches non validé : écran de validation ; les anciens points « à vérifier » sont rangés dans la fiche
  await p.evaluate(() => { closeSheet(); go("seances", "videos"); }); await p.click('[data-act="c-add"] >> nth=0'); await p.waitForSelector('input[data-cfile]', {state:'attached'});
  await imp('a-valider', '```json\n' + JSON.stringify(COURS) + '\n```'); await ov('validation');
  if (await p.evaluate(() => state.sub) !== 'import') fail('écran de validation');
  if (/vérifier/i.test(await p.textContent('.screen'))) fail('« à vérifier » encore affiché');
  await shot({path:OUT + '1-validation.png'});
  await p.click('[data-act="ci-keep"][data-v="2"]'); await p.waitForTimeout(150);
  await p.fill('#c-n', 'Demi-garde moderne (test)');
  if (!/Publier 2 fiches/.test(await p.textContent('[data-act="c-pub"]'))) fail('compte des fiches gardées');
  await p.click('[data-act="c-pub"]'); await p.waitForTimeout(400);
  const C = await p.evaluate(() => P().courses[0]); console.log('cours', JSON.stringify({n:C.n, ch:C.ch.map(c => [c.n, c.det.map(d => d[1]).join('/'), c.doute ? 'doute' : ''])}));
  if (C.n !== 'Demi-garde moderne (test)' || C.ch.length !== 2 || C.ch[0].det.map(d => d[1]).join('/') !== '14/30/41/55' || C.ch[1].det.map(d => d[1]).join('/') !== '125/160' || C.ch.some(c => c.doute)) fail('publication : points incertains rangés dans les étapes');
  if (!/video:/.test(await p.evaluate(() => state.sub))) fail('page du cours après publication');
  await shot({path:OUT + '2-cours.png'}); await ov('cours');
  // la fiche n'a plus de section « à vérifier » ; la révision connaît le cours
  await p.evaluate(id => go("seances", `fiche:${id}:1`), C.id); await p.waitForTimeout(300);
  if (await p.locator('.fs h2:text("À vérifier")').count()) fail('section « À vérifier » encore là');
  if (!/Nom incertain : dogfight/.test(await p.textContent('.vc-d'))) fail('point incertain absent des étapes');
  if (!await p.evaluate(id => allFiches().some(z => z.v.id === id), C.id)) fail('cours absent de la révision');
  // migration : un cours déjà gardé avec des points « à vérifier » les retrouve dans ses étapes, une fois
  const MG = await p.evaluate(() => { const db = {meta:{}, prof:{courses:[{id:"m", ch:[{t:0, n:"A", det:[["a", 5]], doute:[["b", 2], ["c sans seconde", null]]}]}]}, sessions:{}, week:{}};
    upgrade(db); const f = db.prof.courses[0].ch[0]; return {det:f.det.map(d => d[0]).join(','), instr:(f.instr || []).join(','), doute:!!f.doute, flag:db.meta.doute2612}; });
  if (MG.det !== 'b,a' || MG.instr !== 'c sans seconde' || MG.doute || !MG.flag) fail('migration des points à vérifier ' + JSON.stringify(MG));
  await p.evaluate(id => vkSet(fkey(vidOf(id), 0), {note:'ma note', fav:true}), C.id);
  // partage : les fiches seules, déjà validées
  await p.evaluate(id => go("seances", "video:" + id), C.id); await p.waitForTimeout(300);
  const [dl] = await Promise.all([p.waitForEvent('download', {timeout:5000}).catch(() => null), p.click('[data-act="c-share"]')]);
  let shared = null; if (dl) { const fs = require('fs'); shared = JSON.parse(fs.readFileSync(await dl.path(), 'utf8')); }
  console.log('partage', shared && JSON.stringify({valide:shared.valide, n:shared.n, ch:shared.ch.length, video:'blob' in shared || 'file' in shared}));
  if (!shared || !shared.valide || shared.ch.length !== 2) fail('fichier partagé');
  // retrait, puis réimport du fichier partagé : direct, sans validation, notes retrouvées
  await p.click('[data-act="c-del-ask"]'); await p.click('[data-act="c-rm"]'); await p.waitForTimeout(300);
  if (await p.evaluate(() => (P().courses || []).length)) fail('retrait du cours');
  if (await p.locator('.vch, .list').filter({hasText:'Demi-garde moderne'}).count()) fail('cours encore listé');
  require('fs').writeFileSync(__dirname + '/shots/cours-partage.json', JSON.stringify(shared));
  await p.click('[data-act="c-add"] >> nth=0'); await p.waitForSelector('input[data-cfile]', {state:'attached'});
  await p.locator('input[data-cfile]').setInputFiles(__dirname + '/shots/cours-partage.json'); await p.waitForTimeout(600);
  const R = await p.evaluate(id => ({sub:state.sub, n:(P().courses || []).length, note:vk(fkey(vidOf(id), 0)).note}), C.id);
  console.log('réimport', JSON.stringify(R)); if (R.sub !== 'video:' + C.id || R.n !== 1 || R.note !== 'ma note') fail('réimport du fichier partagé');
  // un résultat écrit ailleurs (IA locale, dépôt kuzushi-fiches) s'importe aussi : ses lignes deviennent des étapes datées
  await p.evaluate(() => { closeSheet(); go("seances", "videos"); }); await p.click('[data-act="c-add"] >> nth=0'); await p.waitForSelector('input[data-cfile]', {state:'attached'});
  const RES = {n:"Cours importé d'ailleurs", a:"Coach", lang:"anglais", disc:"no-gi", d:"Un cours écrit à la maison.", ch:[
    {t:0, n:"Fiche importée", chap:"Chapitre importé", l:[
      {r:"idee", texte:"Objectif importé", ids:"L1", cite:"at the start"},
      {r:"etape", texte:"Première étape importée", ids:"L1", cite:"at the start"},
      {r:"err", texte:"Erreur importée", ids:"L2", cite:"don't do that"}]}]};
  await imp('resultat', JSON.stringify(RES)); await p.waitForTimeout(300);
  if (await p.evaluate(() => state.sub) !== 'import') fail('résultat importé : écran de validation');
  if (!/1 fiches proposées/.test(await p.textContent('.screen'))) fail('résultat importé : compte des fiches');
  await p.click('[data-act="c-pub"]'); await p.waitForTimeout(400);
  const RI = await p.evaluate(() => P().courses.find(c => c.n === "Cours importé d'ailleurs"));
  if (!RI || RI.ch.length !== 1 || RI.ch[0].det[0][1] !== 0 || !RI.ch[0].err || RI.ch[0].chap !== 'Chapitre importé') fail('résultat importé : ' + JSON.stringify(RI && RI.ch[0]));
  // 2.79 : la même réponse d'IA, collée depuis le téléphone (au lieu d'un fichier), passe par le même contrôle
  await p.evaluate(() => { closeSheet(); go("seances", "videos"); }); await p.click('[data-act="c-add"] >> nth=0'); await p.waitForTimeout(200);
  await p.click('[data-act="c-paste"]'); await p.waitForSelector('#c-paste', {timeout:5000}).catch(() => fail('bouton « Coller les fiches d\'une IA » absent'));
  await p.fill('#c-paste', JSON.stringify({...RES, n:"Cours collé"})); await p.click('[data-act="c-paste-go"]'); await p.waitForTimeout(300);
  if (await p.evaluate(() => state.sub) !== 'import') fail('fiches collées : écran de validation');
  if (!/1 fiches proposées/.test(await p.textContent('.screen'))) fail('fiches collées : compte des fiches');
  await p.click('[data-act="c-pub"]'); await p.waitForTimeout(400);
  const RC = await p.evaluate(() => P().courses.find(c => c.n === "Cours collé"));
  if (!RC || RC.ch.length !== 1 || RC.ch[0].det[0][1] !== 0) fail('fiches collées : ' + JSON.stringify(RC && RC.ch[0]));
  // un cours livré avec l'app change de fiches à une mise à jour : la progression suit le moment de la vidéo
  const UP = await p.evaluate(() => { const v = VIDEOS.find(x => x.id === 'olivarez-outside'), f = v.ch[2], oldN = 'Ancien nom de fiche';
    P().vsnap['olivarez-outside'] = v.ch.map((c, i) => [i === 2 ? oldN : c.n, c.t]); vkSet('olivarez-outside/' + slug(oldN), {note:'progression gardée', st:'retravailler'});
    vSnap(); return {note:vk(fkey(v, 2)).note, st:vk(fkey(v, 2)).st, gone:!P().vk['olivarez-outside/' + slug(oldN)], snap:P().vsnap['olivarez-outside'][2][0] === f.n}; });
  console.log('mise à jour d\'un cours livré', JSON.stringify(UP)); if (UP.note !== 'progression gardée' || !UP.gone || !UP.snap) fail('progression perdue quand un cours livré change');
  console.log('errors', JSON.stringify(errs)); process.exitCode = errs.length ? 1 : 0; await b.close();
})();
