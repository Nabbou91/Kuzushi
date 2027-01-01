// 6.0 : l'app gardée sur le téléphone, avec le vrai service worker. À l'installation, il met bout à bout les scripts d'un même dossier : on vérifie que
// l'app assemblée marche partout sans réseau, qu'une panne y retrouve son fichier et sa ligne, qu'un domaine cassé n'emporte pas les autres, et qu'une
// réserve vidée ou abîmée se remplace toute seule.
const { chromium, devices } = require('./pw'), fs = require('fs'), path = require('path');
if ((process.env.CS || 'light') !== 'light') { console.log('rien à voir en sombre'); process.exit(0); }
const BASE = (process.env.BASE || 'http://localhost:8791') + '/', R = path.join(__dirname, '..') + '/';
const seed = `if (location.protocol !== 'about:' && !localStorage.getItem('kuzushi.v1')) { sessionStorage.setItem('kz-intro', '1'); localStorage.setItem('kuzushi.v1', ${JSON.stringify(JSON.stringify({v:1, logs:{}, prof:{age:24, height:173, startW:71.4, blockStart:'2026-11-23', weights:{'2026-12-20':71.2}}, meta:{onboarded:true, hideInstall:true}}))}); }`;
(async () => {
  const errs = [], fail = m => errs.push('FAIL ' + m), b = await chromium.launch(), ctx = await b.newContext({...devices['iPhone 13'], deviceScaleFactor:1, timezoneId:'Europe/Paris', serviceWorkers:'allow', reducedMotion:'reduce'});
  await ctx.addInitScript(seed); const p = await ctx.newPage(), J = (f, a) => p.evaluate(f, a); let sait = false; p.on('pageerror', e => { if (!sait) errs.push(e.message); });
  const prete = () => p.waitForFunction(() => window.render && document.querySelector('#view h1'), null, {timeout:20000}), paquets = () => J(() => ({l:Object.keys(window.TAKO_LIGNES || {}).length, s:[...document.scripts].filter(x => x.src).length, c:document.querySelectorAll('link[rel="stylesheet"]').length}));
  // 1. la première visite lit les vrais fichiers, puis l'app s'installe
  await p.goto(BASE); await prete(); let z = await paquets(); if (z.l || z.s < 100) fail('première visite : ' + JSON.stringify(z)); await J(() => navigator.serviceWorker.ready.then(r => r.active.state === 'activated' || new Promise(f => r.active.addEventListener('statechange', f, {once:true}))));
  // 2. sans réseau : assemblée, et chaque page s'affiche
  await ctx.setOffline(true); await p.reload(); await prete(); z = await paquets(); if (!z.l || z.s > 20 || z.c !== 1) fail('hors ligne, pas assemblée : ' + JSON.stringify(z));
  const P = await J(async () => { const o = []; for (const a of ['jour', 'jour/yagura', 'seances', 'seances/semaine', 'jeu', 'ecole', 'ecole/biblio', 'nutrition', 'progres', 'profil', 'profil/donnees', 'profil/guide', 'profil/installer']) { const [t, s] = a.split('/'); go(t, s || null); await new Promise(f => setTimeout(f, 30)); const v = document.querySelector('#view'); if (!v.querySelector('h1') || v.querySelector('[data-act="hard-reload"]')) o.push(a + ' : ' + v.innerText.slice(0, 80)); } return o; }); P.forEach(x => fail('hors ligne ' + x));
  const L = await J(async () => { const r = []; for (const u of ['app/pages/jeu/pdf-police.js', 'icons/koro.webp', 'icons/avatar.webp', 'fonts/geist-latin-wght-normal.woff2']) try { if (!(await fetch(u)).ok) r.push(u); } catch { r.push(u); } return r.concat(document.fonts.check('500 15px Geist') ? [] : 'police Geist').concat(getComputedStyle(document.body).getPropertyValue('--surf') ? [] : 'styles'); }); L.forEach(x => fail('hors ligne, il manque ' + x));
  // 3. une panne y dit son vrai fichier et sa vraie ligne
  const q = await J(() => { try { cvNom(null); } catch (e) { panneNote(e, 'essai'); } const x = pannes()[0]; localStorage.removeItem('kuzushi.pannes'); return x?.p || ''; }), m = /(app\/[\w./-]+\.js):(\d+)/g, lu = [...q.matchAll(m)].map(x => [x[1], fs.existsSync(R + x[1]) ? fs.readFileSync(R + x[1], 'utf8').split('\n')[x[2] - 1] || '' : null]);
  if (!lu.length || lu.some(x => x[1] === null) || !lu.some(([f, l]) => f === 'app/interface/cadran.js' && /const cvNom = /.test(l))) fail('la panne ne retrouve pas sa ligne : ' + q);
  // 4. un domaine cassé (le script de Forme ne se lit plus) : la page de Forme le dit, tout le reste marche
  await ctx.setOffline(false); sait = true; await J(async () => { const c = await caches.open((await caches.keys()).find(k => k.startsWith('kuzushi-'))); await c.put('app/tout/pages-forme.js', new Response('throw new Error("cassé");', {headers:{'Content-Type':'text/javascript'}})); sessionStorage.setItem('kz-autofix', String(Date.now())); });
  await p.reload(); await prete(); const D = await J(async () => { const o = {}; for (const t of ['jour', 'seances', 'ecole', 'nutrition', 'profil']) { go(t); await new Promise(f => setTimeout(f, 30)); o[t] = !!document.querySelector('#view h1') && !document.querySelector('#view [data-act="hard-reload"]'); } return o; });
  if (!D.jour || !D.seances || !D.ecole || !D.profil) fail('un domaine cassé emporte les autres : ' + JSON.stringify(D)); if (D.nutrition) fail('le domaine cassé paraît marcher');
  // 5. « Recharger l'app » répare ; et une réserve vidée par le téléphone : les vrais fichiers reviennent par le réseau
  await J(() => go('nutrition')); await p.waitForSelector('[data-act="hard-reload"]'); sait = false; await Promise.all([p.waitForNavigation(), p.click('[data-act="hard-reload"]')]); await prete(); await J(() => go('nutrition')); if (!await J(() => !!document.querySelector('#view h1') && !document.querySelector('#view [data-act="hard-reload"]'))) fail('Recharger ne répare pas');
  await J(async () => { for (const k of await caches.keys()) await caches.delete(k); }); await p.reload(); await prete(); z = await paquets(); if (z.l || z.s < 100) fail('réserve vidée : ' + JSON.stringify(z));
  console.log(errs.length ? [...new Set(errs)].join('\n') : 'horsligne OK'); if (errs.length) process.exitCode = 1; await b.close();
})();
