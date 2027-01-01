// 2.67.3 : une seule version partout (sw.js, core.js, et chaque ?v= de index.html), sinon un téléphone peut mélanger
// des fichiers de deux versions ; et si un écran plante quand même, l'app le dit avec « Recharger l'app ».
const fs = require('fs'), path = require('path'), { chromium, devices } = require('./pw');
const R = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8'), errs = [], fail = m => errs.push('FAIL ' + m);
const vs = R('sw.js').match(/VERSION = "([\d.]+)"/)[1], vc = R('app/noyau/outils.js').match(/VERSION = "([\d.]+)"/)[1];
const html = R('index.html'), refs = [...html.matchAll(/(?:src|href)="([\w./-]+\.(?:js|css))(\?v=([\d.]+))?"/g)];
if (vs !== vc) fail(`sw.js ${vs} ≠ app/noyau/outils.js ${vc}`);
refs.forEach(m => { if (m[3] !== vs) fail(`index.html : ${m[1]} en ?v=${m[3] || '(rien)'} au lieu de ${vs}`); });
if (refs.filter(m => m[1].endsWith('.js')).length < 15) fail('scripts de index.html introuvables');
/* 6.0 : la liste des fichiers n'est plus qu'à un endroit, index.html : le service worker la lit en s'installant, puis met bout à bout les fichiers
   d'un même dossier. On l'installe pour de faux : chaque fichier de la page doit se retrouver entier dans un paquet, à la ligne annoncée, demandé
   avec la bonne version. Le vrai service worker, dans un vrai navigateur : horsligne.test.js. */
const installe = async () => { const E = {}, gardes = new Map(), lus = [], dossier = path.join(__dirname, '..');
  const rep = f => ({ok:fs.existsSync(path.join(dossier, f)), status:404, clone(){ return this; }, text:async () => fs.readFileSync(path.join(dossier, f), 'utf8')});
  require('vm').runInNewContext(R('sw.js'), {self:{addEventListener:(k, f) => { E[k] = f; }, location:{origin:'https://exemple.test'}}, URL, setTimeout:f => f(), Request:class { constructor(u){ this.url = u; } }, Response:class { constructor(t, o){ this.t = t; this.o = o; } }, console,
    fetch:async r => { lus.push(r.url); return rep(r.url.replace(/\?.*/, '')); }, caches:{open:async () => ({put:async (u, r) => { gardes.set(String(u.url || u), r); }})}});
  await new Promise((fini, ko) => E.install({waitUntil:p => p.then(fini, ko)}));
  const page = gardes.get('index.html')?.t || '', L = JSON.parse(/TAKO_LIGNES=(\{.*?\})<\/script>/.exec(page)?.[1] || '{}'), ou = {}; Object.entries(L).forEach(([k, z]) => z.forEach(([n, u]) => { ou[u] = [k, n]; }));
  refs.forEach(m => { const [k, n] = ou[m[1]] || [], t = R(m[1]).replace(/\s*$/, '\n'), P = gardes.get(k)?.t; if (!P) return fail(`${m[1]} n'est dans aucun paquet`); if (!P.split('\n').slice(n - 1).join('\n').startsWith(t)) fail(`${m[1]} : pas à la ligne ${n} de ${k}`); if (!page.includes(`${k}?v=${vs}"`)) fail(`la page gardée ne demande pas ${k}`); });
  const ordre = refs.map(m => ou[m[1]]?.[0]).filter((k, i, A) => k !== A[i - 1]); if (new Set(ordre).size !== ordre.length) fail('un dossier est coupé en deux dans index.html, l\'ordre de chargement changerait : ' + ordre.join(' '));
  lus.filter(u => /\.(js|css)/.test(u) && !u.endsWith('?v=' + vs)).forEach(u => fail('demandé sans version : ' + u));
  if (!gardes.has('app/pages/jeu/pdf-police.js') || !gardes.has('fonts/geist-latin-wght-normal.woff2')) fail('la police manque hors ligne'); };
/* 2.141 : tous les scripts partagent les mêmes noms. Deux fonctions du même nom ne font aucune erreur : la dernière chargée remplace
   l'autre en silence, et un écran change ailleurs. */
const noms = {}; refs.filter(m => m[1].endsWith('.js')).forEach(m => { for (const z of R(m[1]).matchAll(/^(?:async )?function\*? ([\w$]+)|^(?:const|let|var) ([\w$]+)/gm)) (noms[z[1] || z[2]] ||= []).push(m[1]); });
Object.entries(noms).forEach(([n, f]) => { if (f.length > 1) fail(`« ${n} » est défini dans ${f.join(' et ')}`); });
if (Object.keys(noms).length < 500) fail('noms des scripts non lus ' + Object.keys(noms).length);
(async () => {
  await installe().catch(e => fail('le service worker ne s\'installe pas : ' + e.message));
  const CS = process.env.CS || 'light', b = await chromium.launch();
  const ctx = await b.newContext({ ...devices['iPhone 13'], viewport:{width:390,height:844}, colorScheme:CS, serviceWorkers:'block', timezoneId:'Europe/Paris' });
  await ctx.addInitScript(`sessionStorage.setItem('kz-intro','1'); localStorage.setItem('kuzushi.v1', ${JSON.stringify(JSON.stringify({v:1, logs:{}, prof:{age:24, height:173, startW:71.4, blockStart:"2026-11-23", weights:{}}, meta:{onboarded:true, hideInstall:true}}))});`);
  const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message));
  await p.goto((process.env.BASE || 'http://localhost:8791') + '/'); await p.waitForTimeout(700);
  const r = await p.evaluate(() => { const E = PAGES.get('ecole'), old = E.dessine; E.dessine = () => { throw new Error('bibRow is not defined'); }; go('ecole', null);
    const t = document.querySelector('#view').innerText, btn = !!document.querySelector('[data-act="hard-reload"]'); E.dessine = old; go('ecole', null);
    return {t, btn, back:document.querySelector('#view').innerText.slice(0, 40)}; });
  if (!/n'a pas pu s'afficher/.test(r.t) || !/bibRow/.test(r.t) || !r.btn) fail('écran de secours : ' + JSON.stringify(r));
  if (/n'a pas pu/.test(r.back)) fail('la page revient normalement ensuite');
  console.log(errs.length ? errs.join('\n') : 'version OK ' + vs);
  process.exitCode = errs.length ? 1 : 0; await b.close();
})();
