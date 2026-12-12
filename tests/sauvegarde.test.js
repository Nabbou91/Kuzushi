// 2.64 : les cours passent de localStorage à IndexedDB (sans rien perdre), et la sauvegarde complète (.tako)
// emporte vidéos, images des fiches et sources, puis les restaure.
const { chromium, devices } = require('playwright');
const fs = require('fs');
const CS = process.env.CS || 'light', OUT = __dirname + '/shots/' + CS + '-S';
const cours = n => ({id:'c' + n, n:'Cours ' + n, ch:[{t:'Chapitre', f:[{id:'f' + n, n:'Fiche ' + n, etape:['Une étape']}]}], added:'2026-12-01'});
const v1 = {v:1, logs:{'2026-12-10_salle':{date:'2026-12-10', kind:'salle'}}, prof:{age:24, height:173, startW:71.4, blockStart:'2026-11-23', weights:{}}, meta:{onboarded:true, hideInstall:true}};
(async () => {
  const b = await chromium.launch(), errs = [], fail = m => errs.push('FAIL ' + m);
  const ctx = await b.newContext({ ...devices['iPhone 13'], viewport:{width:390,height:844}, deviceScaleFactor:1, colorScheme:CS, serviceWorkers:'block', acceptDownloads:true });
  await ctx.addInitScript(`sessionStorage.setItem('kz-intro','1'); if (!sessionStorage.getItem('i')) { sessionStorage.setItem('i','1'); localStorage.setItem('kuzushi.v1', ${JSON.stringify(JSON.stringify(v1))}); }`);
  const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  const base = (process.env.BASE || 'http://localhost:8791') + '/';
  await p.goto(base); await p.waitForTimeout(800);
  /* d'anciennes données : les cours sont encore dans localStorage */
  await p.evaluate(c => { CS.off = true; P().courses = c; flush(); }, [cours(1), cours(2)]);
  await p.reload(); await p.waitForTimeout(800);
  /* 1. les cours de localStorage passent dans IndexedDB, puis quittent localStorage */
  await p.evaluate(() => flush()); await p.waitForTimeout(400);
  const st = await p.evaluate(async () => ({ls:!!JSON.parse(localStorage.getItem('kuzushi.v1')).prof.courses, idb:((await CDB.get()) || []).length, mem:P().courses.length}));
  console.log('migration', JSON.stringify(st)); if (st.ls || st.idb !== 2 || st.mem !== 2) fail('migration des cours');
  /* 2. après rechargement, les cours reviennent d'IndexedDB ; une modification y est enregistrée */
  await p.reload(); await p.waitForTimeout(800);
  const back = await p.evaluate(async () => { const n = P().courses.length; P().courses.push({id:'c3', n:'Cours 3', ch:[]}); flush(); await new Promise(r => setTimeout(r, 300)); return {n, idb:((await CDB.get()) || []).length, ls:!!JSON.parse(localStorage.getItem('kuzushi.v1')).prof.courses}; });
  console.log('rechargé', JSON.stringify(back)); if (back.n !== 2 || back.idb !== 3 || back.ls) fail('cours après rechargement');
  /* 3. sauvegarde complète : une vidéo, une image de fiche, une source */
  await p.evaluate(async () => { await VDB.put('c1', new Blob([new Uint8Array(300000).fill(7)], {type:'video/mp4'})); await VDB.put('f1', new Blob(['image'], {type:'image/jpeg'}), 'cap'); await VDB.put('c1', {source:'texte brut', n:2}, 'raw'); });
  await p.evaluate(() => go('profil', 'donnees')); await p.waitForTimeout(600);
  const sz = await p.textContent('#fullsz'); console.log('taille affichée', sz); if (!/1 vidéo/.test(sz)) fail('taille de la sauvegarde complète');
  await p.screenshot({path:OUT + '0-donnees.png', fullPage:true});
  const [dl] = await Promise.all([p.waitForEvent('download'), p.click('[data-act="export-full"]')]);
  const file = OUT + '-complet.tako'; await dl.saveAs(file); const size = fs.statSync(file).size;
  console.log('fichier', dl.suggestedFilename(), size, 'octets'); if (!/\.tako$/.test(dl.suggestedFilename()) || size < 300000) fail('fichier .tako');
  /* 4. on efface tout, puis on restaure le fichier */
  await p.evaluate(async () => { for (const s of ['v', 'cap', 'raw']) for (const k of await VDB.keys(s)) await VDB.del(k, s); P().courses = []; DB.logs = {}; flush(); });
  await p.setInputFiles('#importIn', file); await p.waitForTimeout(500);
  const sheet = await p.textContent('#scrim'); console.log('feuille', sheet.replace(/\s+/g, ' ').slice(0, 120)); if (!/3 cours, 1 vidéo/.test(sheet)) fail('résumé avant restauration');
  await p.click('[data-act="import-go"]'); await p.waitForTimeout(1500);
  const r = await p.evaluate(async () => { const v = await VDB.get('c1'), c = await VDB.get('f1', 'cap'), raw = await VDB.get('c1', 'raw');
    return {courses:P().courses.length, logs:Object.keys(DB.logs).length, v:v?.size, vb:v ? new Uint8Array(await v.slice(0, 4).arrayBuffer()).join() : null, cap:c ? await c.text() : null, raw:raw?.source}; });
  console.log('restauré', JSON.stringify(r));
  if (r.courses !== 3 || r.logs !== 1 || r.v !== 300000 || r.vb !== '7,7,7,7' || r.cap !== 'image' || r.raw !== 'texte brut') fail('restauration complète');
  /* 5. une sauvegarde légère (.json) se restaure toujours */
  const json = await p.evaluate(() => JSON.stringify({app:'kuzushi', at:new Date().toISOString(), ...DB}));
  fs.writeFileSync(OUT + '-leger.json', json); await p.evaluate(() => go('profil', 'donnees')); await p.waitForTimeout(300); await p.setInputFiles('#importIn', OUT + '-leger.json'); await p.waitForTimeout(400);
  if (!/Restaurer cette sauvegarde \?/.test(await p.textContent('#scrim'))) fail('sauvegarde légère');
  await p.click('[data-act="import-go"]'); await p.waitForTimeout(300);
  if (await p.evaluate(() => P().courses.length) !== 3) fail('cours après sauvegarde légère');
  console.log('errors', JSON.stringify(errs)); process.exitCode = errs.length ? 1 : 0; await b.close();
})();
