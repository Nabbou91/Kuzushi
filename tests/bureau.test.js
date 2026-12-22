// 2.124 : Tako sur PC. Menu à gauche (avec Profil), fenêtres au milieu, raccourcis clavier, glisser une vidéo sur un cours.
const { chromium } = require('playwright');
const D = require('./fixtures/dorian-course.json');
const CS = process.env.CS || 'light', BASE = process.env.BASE || 'http://localhost:8791';
const v1 = {v:1, logs:{}, prof:{age:24, height:173, startW:71.4, blockStart:"2026-11-23", weights:{}, courses:[D]}, meta:{onboarded:true, hideInstall:true}};
(async () => {
  const b = await chromium.launch(), errs = [], fail = m => errs.push('FAIL ' + m);
  const ctx = await b.newContext({viewport:{width:1440, height:900}, colorScheme:CS, serviceWorkers:'block', timezoneId:'Europe/Paris'});
  await ctx.addInitScript(`sessionStorage.setItem('kz-intro','1'); localStorage.setItem('kuzushi.v1', ${JSON.stringify(JSON.stringify(v1))});`);
  const p = await ctx.newPage();
  p.on('pageerror', e => errs.push('pageerror ' + e.message));
  p.on('console', m => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errs.push('console ' + m.text()); });
  await p.goto(BASE + '/'); await p.waitForTimeout(1200);
  // menu à gauche, contenu à sa droite
  const L = await p.evaluate(() => { const t = document.querySelector('.tabbar').getBoundingClientRect(), s = document.getElementById('scroller').getBoundingClientRect(), bs = [...document.querySelectorAll('.tabbar button')].map(x => Math.round(x.getBoundingClientRect().top));
    return {tl:t.left, tw:t.width, th:t.height, sl:s.left, vert:bs.every((y, i) => !i || y > bs[i - 1]), pc:PC(), w:document.documentElement.scrollWidth}; });
  if (L.tl > 30 || L.tw > 240 || L.th < 600 || L.sl < 200 || !L.vert || !L.pc || L.w > 1440) fail('menu à gauche : ' + JSON.stringify(L));
  await p.click('.tb-prof'); await p.waitForTimeout(500);
  if (await p.evaluate(() => state.tab) !== 'profil') fail('lien Profil du menu');
  await p.keyboard.press('4'); await p.waitForTimeout(500);
  if (await p.evaluate(() => state.tab) !== 'ecole') fail('touche 4 → Dojo');
  // fenêtre au milieu
  await p.click('#view .btn:has-text("Ajouter")'); await p.waitForTimeout(600);
  const sh = await p.evaluate(() => { const r = document.querySelector('.sheet').getBoundingClientRect(); return {top:r.top, bottom:innerHeight - r.bottom}; });
  if (sh.top < 20 || Math.abs(sh.top - sh.bottom) > 40) fail('fenêtre centrée : ' + JSON.stringify(sh));
  await p.keyboard.press('Escape'); await p.waitForTimeout(400);
  // fiche : ← → changent de fiche, le menu reste là, les mots disent « clic droit »
  await p.evaluate(() => go('ecole', 'fiche:' + 'olivarez-outside' + ':2')); await p.waitForTimeout(900);
  await p.keyboard.press('ArrowRight'); await p.waitForTimeout(600);
  if (await p.evaluate(() => state.sub) !== 'fiche:olivarez-outside:3') fail('→ fiche suivante');
  await p.keyboard.press('ArrowLeft'); await p.waitForTimeout(600);
  if (await p.evaluate(() => state.sub) !== 'fiche:olivarez-outside:2') fail('← fiche précédente');
  const T = await p.evaluate(() => document.getElementById('view').innerText);
  if (/du téléphone/.test(T) || !/ordinateur/.test(T)) fail('mots du PC sur la fiche');
  if (await p.evaluate(() => getComputedStyle(document.querySelector('.tabbar')).display) === 'none') fail('menu caché sur une fiche');
  // glisser une vidéo sur le cours l'enregistre
  await p.evaluate(() => { window.__saved = null; vSave = (id, f) => { window.__saved = [id, f.name]; }; });
  await p.evaluate(() => { const dt = new DataTransfer(); dt.items.add(new File([new Uint8Array(8)], 'cours.mp4', {type:'video/mp4'}));
    document.getElementById('view').dispatchEvent(new DragEvent('dragover', {dataTransfer:dt, bubbles:true, cancelable:true}));
    document.getElementById('view').dispatchEvent(new DragEvent('drop', {dataTransfer:dt, bubbles:true, cancelable:true})); });
  const sv = await p.evaluate(() => window.__saved);
  if (!sv || sv[0] !== 'olivarez-outside' || sv[1] !== 'cours.mp4') fail('glisser la vidéo : ' + JSON.stringify(sv));
  await p.screenshot({path:`tests/shots/${CS}-BUREAU-fiche.png`});
  await b.close();
  errs.forEach(e => console.log(e)); console.log(errs.length ? 'ECHEC' : 'OK'); process.exitCode = errs.length ? 1 : 0;
})();
