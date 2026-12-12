// 2.56.1 — revenir en arrière et supprimer : bouton retour flottant quand on a défilé, geste depuis le bord gauche (app installée),
// cours livré avec l'app retiré puis rétabli, cours et fiches supprimés en glissant vers la gauche, avec « Annuler »
const { chromium, devices } = require('playwright');
const CS = process.env.CS || 'light', OUT = __dirname + '/shots/' + CS + '-R';
const course = {id:"c-mine", n:"Mon cours", a:"Test", dur:600, lang:"anglais", d:"Cours de test.", ch:[0, 1, 2, 3, 4, 5].map(i => ({t:i * 60, n:"Fiche " + i, pos:"Debout", idee:"Idée " + i, det:[["Détail " + i, i * 60 + 5]]}))};
const v2 = {v:2, prof:{age:24, height:173, startW:71.4, blockStart:"2026-11-23", weights:{}, courses:[course]}, sessions:{}, meta:{onboarded:true, hideInstall:true}};
(async () => {
  const b = await chromium.launch(), errs = [], fail = m => errs.push('FAIL ' + m);
  const ctx = await b.newContext({ ...devices['iPhone 13'], viewport:{width:390,height:844}, deviceScaleFactor:1, colorScheme:CS, serviceWorkers:'block', timezoneId:'Europe/Paris' });
  /* comme l'app installée (écran d'accueil) : le geste du bord gauche appartient à l'app */
  await ctx.addInitScript(`Object.defineProperty(navigator, 'standalone', {get:() => true}); sessionStorage.setItem('kz-intro','1'); if (!sessionStorage.getItem('i')) { sessionStorage.setItem('i','1'); localStorage.setItem('kuzushi.v1', ${JSON.stringify(JSON.stringify(v2))}); }`);
  const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error' && !/Failed to load/.test(m.text())) errs.push(m.text()); });
  await p.goto((process.env.BASE || 'http://localhost:8791') + '/'); await p.waitForTimeout(900);
  await p.evaluate(() => { if (typeof BGX !== 'undefined') BGX.hold = true; });
  const touch = (pts, sel) => p.evaluate(async ([pts, sel]) => { const el = (sel ? document.querySelector(sel) : document.elementFromPoint(pts[0][0], pts[0][1])) || document.getElementById("scroller") || document.body;
    const T = (x, y) => new Touch({identifier:1, target:el, clientX:x, clientY:y}), fire = (type, x, y) => el.dispatchEvent(new TouchEvent(type, {bubbles:true, cancelable:true, touches:type === 'touchend' ? [] : [T(x, y)], changedTouches:[T(x, y)]}));
    fire('touchstart', ...pts[0]); for (const q of pts.slice(1)) { await new Promise(r => setTimeout(r, 16)); fire('touchmove', ...q); } fire('touchend', ...pts[pts.length - 1]); }, [pts, sel]);
  // 1. bouton retour flottant : caché en haut, visible après défilement, et il ramène en arrière
  await p.evaluate(() => go('ecole', 'video:c-mine')); await p.waitForTimeout(500);
  const nb0 = await p.evaluate(() => document.getElementById('navback')?.classList.contains('on'));
  // 2.66.1 : « Retour » à moitié sous le haut de l'écran (sous la barre d'état sur iPhone) : le bouton flottant prend le relais
  await p.evaluate(() => { document.getElementById('scroller').scrollTop = 30; }); await p.waitForTimeout(400);
  if (!await p.evaluate(() => document.getElementById('navback').classList.contains('on'))) fail('bouton flottant quand « Retour » est à moitié caché');
  await p.evaluate(() => { const s = document.getElementById('scroller'); s.scrollTop = s.scrollHeight; }); await p.waitForTimeout(400);
  const nb1 = await p.evaluate(() => { const n = document.getElementById('navback'); const r = n.getBoundingClientRect(); return {on:n.classList.contains('on'), txt:n.innerText, x:r.left, y:r.top, hit:document.elementFromPoint(r.left + 20, r.top + 20)?.closest('#navback') === n}; });
  console.log('bouton retour', nb0, JSON.stringify(nb1));
  if (nb0 || !nb1.on || !/École/.test(nb1.txt) || nb1.x > 20 || nb1.y > 70 || !nb1.hit) fail('bouton retour flottant ' + JSON.stringify([nb0, nb1]));
  try { await p.screenshot({path:OUT + '1-bouton-retour.png'}); } catch {}
  await p.click('#navback'); await p.waitForTimeout(500);
  if (await p.evaluate(() => state.sub) !== null) fail('le bouton ramène à l\'École');
  // 2. glisser depuis le bord gauche revient en arrière
  await p.evaluate(() => go('ecole', 'fiche:c-mine:2')); await p.waitForTimeout(500);
  await touch([[20, 500], [40, 502], [80, 503], [130, 505], [170, 506]]); await p.waitForTimeout(700);
  const after = await p.evaluate(() => state.sub); if (after !== 'video:c-mine') fail('geste depuis le bord : ' + after);
  // 3. une fiche glissée vers la gauche : « Supprimer », puis Annuler
  await p.waitForTimeout(300);
  await p.evaluate(() => { document.querySelector('#vc3').scrollIntoView({block:'center'}); const r = document.querySelector('#vc3').getBoundingClientRect(); window.__y = r.top + r.height / 2; });
  const y3 = await p.evaluate(() => window.__y);
  await touch([[300, y3], [285, y3], [250, y3], [200, y3], [180, y3]]); await p.waitForTimeout(400);
  const open = await p.evaluate(() => !!document.querySelector('#vc3')?.closest('.sw')?.classList.contains('open')); if (!open) fail('fiche glissée : bouton Supprimer');
  try { await p.screenshot({path:OUT + '2-glisser-fiche.png'}); } catch {}
  await p.evaluate(() => document.querySelector('#vc3').closest('.sw').querySelector('.sw-del').click()); await p.waitForTimeout(400);
  const F = await p.evaluate(() => vidOf('c-mine').ch.map(c => c.n).join(',')); if (F !== 'Fiche 0,Fiche 1,Fiche 2,Fiche 4,Fiche 5') fail('fiche supprimée : ' + F);
  await p.click('#toast button'); await p.waitForTimeout(300);
  if (await p.evaluate(() => vidOf('c-mine').ch.length) !== 6) fail('Annuler rend la fiche');
  // 4. depuis la page de la fiche
  await p.evaluate(() => go('ecole', 'fiche:c-mine:5')); await p.waitForTimeout(400);
  await p.click('[data-act="fk-rm-ask"]'); await p.click('[data-act="fk-rm"]'); await p.waitForTimeout(400);
  if (await p.evaluate(() => vidOf('c-mine').ch.length) !== 5 || await p.evaluate(() => state.sub) !== 'video:c-mine') fail('fiche supprimée depuis sa page');
  // 5. un cours livré avec l'app : supprimé (masqué), puis rétabli
  const built = await p.evaluate(() => VIDEOS.find(v => !v.local)?.id); if (!built) fail('cours livré absent');
  await p.evaluate(id => go('ecole', 'video:' + id), built); await p.waitForTimeout(500);
  await p.click('[data-act="c-del-ask"]'); await p.click('[data-act="c-rm"]'); await p.waitForTimeout(500);
  const gone = await p.evaluate(id => ({v:!!vidOf(id), sub:state.sub, list:!!document.querySelector(`[data-sub="video:${id}"]`), unhide:!!document.querySelector('[data-act="c-unhide"]'), fiches:allFiches().some(z => z.v.id === id)}), built);
  console.log('cours livré retiré', JSON.stringify(gone)); if (gone.v || gone.list || !gone.unhide || gone.fiches || gone.sub) fail('cours livré retiré');
  await p.reload(); await p.waitForTimeout(900);
  if (await p.evaluate(id => !!vidOf(id), built)) fail('cours livré revenu après réouverture');
  await p.evaluate(() => go('ecole', null)); await p.waitForTimeout(300); await p.click('[data-act="c-unhide"]'); await p.waitForTimeout(300);
  if (!await p.evaluate(id => !!vidOf(id), built)) fail('cours rétabli');
  // 6. un cours glissé vers la gauche dans l'École
  const yc = await p.evaluate(() => { const e = document.querySelector('[data-sub="video:c-mine"]'); e.scrollIntoView({block:'center'}); const r = e.getBoundingClientRect(); return r.top + r.height / 2; });
  await touch([[330, yc], [310, yc], [270, yc], [220, yc], [200, yc]]); await p.waitForTimeout(400);
  try { await p.screenshot({path:OUT + '3-glisser-cours.png'}); } catch {}
  await p.evaluate(() => document.querySelector('[data-sub="video:c-mine"]').closest('.sw').querySelector('.sw-del').click()); await p.waitForTimeout(400);
  if (await p.evaluate(() => !!vidOf('c-mine'))) fail('cours supprimé en glissant');
  if (await p.evaluate(() => document.documentElement.scrollWidth) > 390) fail('débordement');
  console.log(errs.length ? errs.join('\n') : 'retour OK'); await b.close(); if (errs.length) process.exit(1);
})();
