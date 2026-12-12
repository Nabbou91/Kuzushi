// Onglet École : un cours analysé, sa source,
// correction d'une fiche livrée avec l'app puis retour à l'original, source d'une fiche
const { chromium, devices } = require('playwright');
const fs = require('fs');
const CS = process.env.CS || 'light', OUT = __dirname + '/shots/' + CS + '-S';
const v1 = {v:1, logs:{}, prof:{age:24, height:173, startW:71.4, blockStart:"2026-11-23", weights:{}}, meta:{onboarded:true, hideInstall:true}};
(async () => {
  const b = await chromium.launch(), errs = [], fail = m => errs.push('FAIL ' + m);
  const ctx = await b.newContext({ ...devices['iPhone 13'], viewport:{width:390,height:844}, deviceScaleFactor:1, colorScheme:CS, serviceWorkers:'block', timezoneId:'Europe/Paris', permissions:['clipboard-read', 'clipboard-write'] });
  await ctx.addInitScript(`sessionStorage.setItem('kz-intro','1'); if (!sessionStorage.getItem('i')) { sessionStorage.setItem('i','1'); localStorage.setItem('kuzushi.v1', ${JSON.stringify(JSON.stringify(v1))}); }`);
  const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error' && !/429|Failed to load resource/.test(m.text())) errs.push(m.text()); });
  const ov = async n => { const sw = await p.evaluate(() => document.documentElement.scrollWidth); if (sw > 390) errs.push('OVERFLOW ' + n); };
  const shot = async (o, el) => { try { await (el ? p.locator(el).screenshot({...o, timeout:15000}) : p.screenshot({...o, timeout:15000})); } catch (e) { console.log('capture ignorée'); } };
  await p.goto((process.env.BASE || 'http://localhost:8791') + '/'); await p.waitForTimeout(600);
  await p.evaluate(() => { if (typeof BGX !== 'undefined') BGX.hold = true; window.GCHUNK = 256 * 1024; });
  // l'onglet École existe et mène aux cours
  if (!await p.locator('.tabbar [data-tab="ecole"]').count()) fail('onglet École absent');
  await p.click('.tabbar [data-tab="ecole"]'); await p.waitForTimeout(300); await ov('école');
  if (!await p.locator('.ec-c').count()) fail('cours absents de l\'École');
  // 2.58 : un cours analysé (sur GitHub) avec sa source, publié sur le téléphone ; son analyse est testée dans github.test.js
  const C = {c:await p.evaluate(async () => {
    const c = {id:'c-test', n:"Garde papillon", a:"Coach B", dur:61, lang:"chinois, écoute Whisper", disc:"no-gi", d:"Les sweeps en papillon.", src:'file', by:'claude', raw:true, termes:[["butterfly hook", "crochet papillon"]],
      rel:{tr:[2, 2], det:3, ret:0, by:'claude', ecoute:'whisper'},
      ch:[{t:0, n:"Crochets", chap:"Bases", pos:"Assis", idee:"Placer les crochets.", det:[["Crochets sous les cuisses", 5], ["Dos rond", 8, "vu"]]}, {t:30, n:"Sweep", chap:"Bases", pos:"Assis", idee:"Renverser.", det:[["Lève la jambe", 35]]}]};
    await VDB.put(c.id, new Blob([new Uint8Array(2048)], {type:'video/webm'}));
    await VDB.put(c.id, {rap:{lignes:[{s:5, dit:"钩子放在大腿下", fr:"Crochets sous les cuisses"}, {s:35, dit:"抬腿", fr:"Lève la jambe"}], vu:[{s:8, texte:"Dos rond"}]}, at:today()}, "raw");
    courseSave(c); return c; })};
  // la fiche : chapitre, détail « vu », source consultable
  await p.evaluate(id => { go("ecole", `fiche:${id}:0`); vkSet(fkey(vidOf(id), 0), {note:'ma note', st:'retravailler'}); render(); }, C.c.id); await p.waitForTimeout(500);
  if (!/vu à l'image/.test(await p.textContent('.vc-d'))) fail('détail vu à l\'image non marqué');
  await p.click('[data-act="fk-src"]'); await p.waitForSelector('.src-l'); const src = await p.textContent('.src-l');
  if (!/Crochets sous les cuisses/.test(src) || !/Dos rond/.test(src)) fail('source de la fiche'); await p.waitForTimeout(600); await shot({path:OUT + '1-source.png'}); await p.evaluate(() => closeSheet());
  // « Refaire l'analyse » pour un cours tiré d'un fichier
  await p.evaluate(id => go("ecole", "video:" + id), C.c.id); await p.waitForTimeout(300);
  if (await p.locator('[data-act="cl-open"]').count() || !await p.locator('[data-act="g-redo"]').count()) fail('boutons de la page du cours');
  // correction à la main d'une fiche livrée avec l'app, puis retour à l'original
  await p.evaluate(() => { vkSet(fkey(vidOf('olivarez-outside'), 2), {note:'note olivarez'}); go("ecole", "fiche:olivarez-outside:2"); }); await p.waitForTimeout(300);
  await p.click('[data-sub="edit:olivarez-outside:2"]'); await p.waitForSelector('#ed-n'); await p.waitForTimeout(600); await shot({path:OUT + '3-corriger.png'}); await ov('corriger');
  await p.fill('#ed-n', 'Penché en avant'); await p.fill('#ed-det', 'pas de temps ici'); await p.click('[data-act="ed-save"]'); await p.waitForTimeout(150);
  if (!/pas de temps/.test(await p.textContent('#ed-err'))) fail('ligne sans temps acceptée');
  const det = await p.inputValue('#ed-det').catch(() => ''); await p.fill('#ed-det', '4:10 Nuque, puis front headlock serré\n4:30 Il se rejette en arrière (vu)');
  await p.click('[data-act="ed-save"]'); await p.waitForTimeout(400);
  const E = await p.evaluate(() => { const v = vidOf('olivarez-outside'), i = v.ch.findIndex(c => c.n === 'Penché en avant'); return {over:v.over, i, det:v.ch[i]?.det, note:vk(fkey(v, i)).note, sub:state.sub}; });
  console.log('correction', JSON.stringify(E)); if (!E.over || E.i < 0 || E.det?.[1]?.[2] !== 'vu' || E.det?.[0]?.[1] !== 250 || E.note !== 'note olivarez') fail('correction d\'une fiche livrée');
  await p.evaluate(() => go("ecole", "video:olivarez-outside")); await p.waitForTimeout(300);
  await p.click('[data-act="c-del-ask"]'); await p.click('[data-act="c-del"]'); await p.waitForTimeout(300);
  const R = await p.evaluate(() => ({over:vidOf('olivarez-outside').over, n:vidOf('olivarez-outside').ch[2].n, courses:(P().courses || []).length}));
  console.log('retour', JSON.stringify(R)); if (R.over || R.n === 'Penché en avant') fail('retour aux fiches d\'origine');
  console.log('errors', JSON.stringify(errs)); process.exitCode = errs.length ? 1 : 0; await b.close();
})();
