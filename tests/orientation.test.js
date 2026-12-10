// App iPhone 1.3 simulée (plugin d'orientation) : portrait partout, rotation libre sur la page d'une fiche avec vidéo,
// bouton « Paysage » qui force le paysage (même rotation verrouillée), retour au portrait en quittant la fiche
const { chromium, devices } = require('playwright');
const CS = process.env.CS || 'light', OUT = __dirname + '/shots/' + CS + '-O';
const v1 = {v:1, logs:{}, prof:{age:24, height:173, startW:71.4, blockStart:"2026-11-23", weights:{}}, meta:{onboarded:true, hideInstall:true}};
const CLIP = `VIDEOS.push({id:"clip", n:"Clip de test", a:"Test", src:"file", dur:60, lang:"test", d:"Vidéo de test.", ch:[
  {t:0, n:"Entrée", pos:"Debout", idee:"Entrer.", det:[["Premier détail", 2]]}, {t:10, n:"Passage", pos:"Assis", idee:"Passer.", det:[["Contrôle des chevilles", 11]]}]});`;
(async () => {
  const b = await chromium.launch({args:['--autoplay-policy=no-user-gesture-required']}), errs = [], fail = m => errs.push('FAIL ' + m);
  const ctx = await b.newContext({ ...devices['iPhone 13'], viewport:{width:390,height:844}, deviceScaleFactor:1, colorScheme:CS, serviceWorkers:'block', timezoneId:'Europe/Paris' });
  await ctx.addInitScript(`sessionStorage.setItem('kz-intro','1'); if (!sessionStorage.getItem('i')) { sessionStorage.setItem('i','1'); localStorage.setItem('kuzushi.v1', ${JSON.stringify(JSON.stringify(v1))}); }
    window.__o = []; const P = (n, impl) => new Proxy({}, {get:(t, k) => (...a) => Promise.resolve(impl[k] ? impl[k](...a) : {})});
    window.Capacitor = {isNativePlatform: () => true, Plugins: {ScreenOrientation: P('SO', {lock: a => window.__o.push('lock ' + a.orientation), unlock: () => window.__o.push('unlock')})}};`);
  await ctx.addInitScript(`addEventListener('DOMContentLoaded', () => { ${CLIP} });`);
  const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  const shot = async o => { try { await p.screenshot({...o, timeout:15000}); } catch (e) { console.log('capture ignorée'); } };
  await p.goto((process.env.BASE || 'http://localhost:8791') + '/'); await p.waitForTimeout(800);
  await p.evaluate(() => { if (typeof BGX !== 'undefined') BGX.hold = true; });
  const last = () => p.evaluate(() => window.__o[window.__o.length - 1]);
  await p.waitForFunction(() => window.__o.length, null, {timeout:5000}).catch(() => {});
  if (await last() !== 'lock portrait') fail('portrait au lancement : ' + await last());
  await p.evaluate(() => go("seances", "video:clip")); await p.waitForTimeout(300);
  await p.locator('input[data-vfile="clip"]').setInputFiles(__dirname + '/clip-test.webm'); await p.waitForTimeout(1500);
  await p.evaluate(() => go("ecole", "fiche:clip:1")); await p.waitForTimeout(1200);
  const A = await p.evaluate(() => ({cls:document.body.className, rot:getComputedStyle(document.querySelector('.vs-rot')).display, label:document.querySelector('.vs-rot').getAttribute('aria-label')}));
  console.log('fiche', JSON.stringify(A), await last());
  if (await last() !== 'unlock' || !/can-rotate/.test(A.cls) || A.rot === 'none' || A.label !== 'Plein écran') fail('rotation libre et bouton plein écran sur la fiche');
  await shot({path:OUT + '1-portrait.png'});
  await p.click('[data-act="vs-rot"]'); await p.waitForTimeout(200);
  if (await last() !== 'lock landscape' || !await p.evaluate(() => document.body.classList.contains('vs-land'))) fail('plein écran force le paysage : ' + await last());
  await p.setViewportSize({width:844, height:390}); await p.waitForTimeout(500);
  const B = await p.evaluate(() => ({rot:getComputedStyle(document.querySelector('.vs-rot')).display, label:document.querySelector('.vs-rot').getAttribute('aria-label'), vw:Math.round(document.getElementById('vstudy').getBoundingClientRect().width)}));
  console.log('paysage forcé', JSON.stringify(B)); if (B.rot === 'none' || B.label !== 'Quitter le plein écran' || B.vw < 480) fail('en paysage forcé : bouton « Quitter le plein écran » et vidéo à gauche');
  await shot({path:OUT + '2-paysage.png'});
  await p.click('[data-act="vs-rot"]'); await p.waitForTimeout(200);
  // quitter le plein écran téléphone tenu en paysage : portrait remis, comme YouTube ; redresser le téléphone rend la rotation libre
  if (await last() !== 'lock portrait') fail('quitter le plein écran : ' + await last());
  await p.evaluate(() => { vsMotionOn(); const m = (x, y) => dispatchEvent(new DeviceMotionEvent('devicemotion', {accelerationIncludingGravity:{x, y, z:0}})); });
  await p.setViewportSize({width:390, height:844}); await p.waitForTimeout(200);
  for (let k = 0; k < 8; k++) { await p.evaluate(() => dispatchEvent(new DeviceMotionEvent('devicemotion', {accelerationIncludingGravity:{x:0, y:-9.8, z:0}}))); await p.waitForTimeout(80); }
  if (await last() !== 'unlock') fail('téléphone redressé : rotation rendue ' + await last());
  // téléphone penché, rotation verrouillée (l'écran reste en portrait) : le capteur force le paysage
  for (let k = 0; k < 8; k++) { await p.evaluate(() => dispatchEvent(new DeviceMotionEvent('devicemotion', {accelerationIncludingGravity:{x:-9.8, y:0, z:0}}))); await p.waitForTimeout(80); }
  if (await last() !== 'lock landscape') fail('pencher le téléphone : ' + await last());
  for (let k = 0; k < 8; k++) { await p.evaluate(() => dispatchEvent(new DeviceMotionEvent('devicemotion', {accelerationIncludingGravity:{x:0, y:-9.8, z:0}}))); await p.waitForTimeout(80); }
  if (await last() !== 'unlock') fail('redresser après avoir penché : ' + await last());
  await p.evaluate(() => go("ecole", "video:clip")); await p.waitForTimeout(500);
  if (await last() !== 'lock portrait') fail('retour au portrait en quittant la fiche : ' + await last());
  await p.evaluate(() => go("profil", null)); await p.waitForTimeout(300);
  if (!/Son en mode silencieux et paysage : prêts/.test(await p.textContent('.screen'))) fail('profil : app à jour');
  console.log('appels', JSON.stringify(await p.evaluate(() => window.__o)));
  console.log('errors', JSON.stringify(errs)); process.exitCode = errs.length ? 1 : 0; await b.close();
})();
