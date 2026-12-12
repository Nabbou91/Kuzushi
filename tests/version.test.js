// 2.67.3 : une seule version partout (sw.js, core.js, et chaque ?v= de index.html), sinon un téléphone peut mélanger
// des fichiers de deux versions ; et si un écran plante quand même, l'app le dit avec « Recharger l'app ».
const fs = require('fs'), path = require('path'), { chromium, devices } = require('playwright');
const R = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8'), errs = [], fail = m => errs.push('FAIL ' + m);
const vs = R('sw.js').match(/VERSION = "([\d.]+)"/)[1], vc = R('core.js').match(/VERSION = "([\d.]+)"/)[1];
const html = R('index.html'), refs = [...html.matchAll(/(?:src|href)="([\w.-]+\.(?:js|css))(\?v=([\d.]+))?"/g)];
if (vs !== vc) fail(`sw.js ${vs} ≠ core.js ${vc}`);
refs.forEach(m => { if (m[3] !== vs) fail(`index.html : ${m[1]} en ?v=${m[3] || '(rien)'} au lieu de ${vs}`); });
if (refs.filter(m => m[1].endsWith('.js')).length < 15) fail('scripts de index.html introuvables');
const assets = R('sw.js').match(/const ASSETS = \[([\s\S]*?)\];/)[1];
refs.forEach(m => { if (!assets.includes(`"${m[1]}"`)) fail(`${m[1]} manque dans ASSETS de sw.js`); });
(async () => {
  const CS = process.env.CS || 'light', b = await chromium.launch();
  const ctx = await b.newContext({ ...devices['iPhone 13'], viewport:{width:390,height:844}, colorScheme:CS, serviceWorkers:'block', timezoneId:'Europe/Paris' });
  await ctx.addInitScript(`sessionStorage.setItem('kz-intro','1'); localStorage.setItem('kuzushi.v1', ${JSON.stringify(JSON.stringify({v:1, logs:{}, prof:{age:24, height:173, startW:71.4, blockStart:"2026-11-23", weights:{}}, meta:{onboarded:true, hideInstall:true}}))});`);
  const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message));
  await p.goto((process.env.BASE || 'http://localhost:8791') + '/'); await p.waitForTimeout(700);
  const r = await p.evaluate(() => { const old = renderEcole; renderEcole = () => { throw new Error('bibRow is not defined'); }; go('ecole', null);
    const t = document.querySelector('#view').innerText, btn = !!document.querySelector('[data-act="hard-reload"]'); renderEcole = old; go('ecole', null);
    return {t, btn, back:document.querySelector('#view').innerText.slice(0, 40)}; });
  if (!/n'a pas pu s'afficher/.test(r.t) || !/bibRow/.test(r.t) || !r.btn) fail('écran de secours : ' + JSON.stringify(r));
  if (/n'a pas pu/.test(r.back)) fail('la page revient normalement ensuite');
  console.log(errs.length ? errs.join('\n') : 'version OK ' + vs);
  process.exitCode = errs.length ? 1 : 0; await b.close();
})();
