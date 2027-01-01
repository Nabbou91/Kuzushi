// 6.0 : « Ce qui a changé » (un seul changement se défait, même des jours plus tard, sans toucher aux autres) et « Ce qui a coincé » (les pannes restent
// sur l'appareil, se disent en français, se copient, s'effacent).
const { chromium, devices } = require('./pw');
const CS = process.env.CS || 'light', BASE = (process.env.BASE || 'http://localhost:8791') + '/', OUT = __dirname + `/shots/historique-${CS}-`;
const ex = [{k:'front-squat', n:'Front squat', t:'hyp', load:'kg', bar:true, s:3, r:[6, 8], rir:[1, 2], rest:120, step:2.5}], S_ = (id, type, name, o = {}) => ({id, type, name, ...o});
const v2 = {v:2, sessions:{jambes:S_('jambes', 'salle', 'Jambes', {ex}), tapis:S_('tapis', 'combat', 'Grappling', {dur:90})}, order:['jambes', 'tapis'], week:{1:['jambes'], 2:['tapis'], 3:['jambes'], 4:[], 5:['tapis'], 6:[], 0:[]}, logs:{}, prof:{age:24, height:173, startW:73, blockStart:'2026-11-23', weights:{'2026-12-22':72.9}}, pains:[], meta:{onboarded:true, hideInstall:true, lastExport:'2026-12-22', matAsk:0}};
const seed = `Object.defineProperty(navigator, 'standalone', {get:() => true}); sessionStorage.setItem('kz-intro','1'); if (!localStorage.getItem('kuzushi.v1')) localStorage.setItem('kuzushi.v1', ${JSON.stringify(JSON.stringify(v2))});`;
(async () => {
  const b = await chromium.launch(), errs = [], fail = m => errs.push('FAIL ' + m), w = ms => new Promise(r => setTimeout(r, ms));
  const ctx = await b.newContext({...devices['iPhone 13'], colorScheme:CS, serviceWorkers:'block', timezoneId:'Europe/Paris', reducedMotion:'reduce', permissions:['clipboard-read', 'clipboard-write']}); await ctx.clock.setSystemTime(new Date('2026-12-23T17:40:00+01:00')); await ctx.addInitScript(seed); await ctx.route(/raw\.githubusercontent|api\.github|ytimg/, r => r.abort());
  const p = await ctx.newPage(), J = (f, a) => p.evaluate(f, a); let sait = false; p.on('pageerror', e => { if (!sait) errs.push(e.message); }); const ouvre = async () => { await p.goto(BASE); await p.waitForFunction(() => window.render && document.querySelector('#view h1')); await w(150); };
  const lignes = () => J(() => [...document.querySelectorAll('.ch-l li')].map(l => l.querySelector('p').innerText.replace(/\s+/g, ' ') + (l.querySelector('button') ? '' : ' [annulé]'))), liste = async () => { await J(() => { go('jour'); CH.L = null; go('profil', 'historique'); }); await p.waitForFunction(() => CH.L && document.querySelector('.ch-l, .screen')); await w(60); return lignes(); };
  await ouvre(); await J(() => hiNote()); if ((await liste()).length || !/Rien n'a encore changé/.test(await p.innerText('#view'))) fail('une liste vide');

  // trois changements, trois jours ; le premier se défait sans toucher aux deux autres
  await J(() => { pesee(72.4); geste('Front squat : 3 séries au lieu de 4.', () => { S('jambes').ex[0].s = 4; }); }); await J(async () => { flush(); await hiListe(); });
  await ctx.clock.setSystemTime(new Date('2026-12-24T18:00:00+01:00')); await ouvre(); await J(() => { pesee(72.2); geste('Douleur notée : genou droit, 4 sur 10.', () => { DB.pains.push({id:'pp', zone:'genou', side:'droite', start:today(), end:null, lv:{[today()]:4}}); }); }); await J(() => flush());
  await ctx.clock.setSystemTime(new Date('2026-12-27T09:00:00+01:00')); await ouvre(); let L = await liste();
  if (L.length !== 4 || !L.some(x => /genou/i.test(x)) || !L.some(x => /Front squat/.test(x)) || L.filter(x => /72,[24]|Poids|Pes/.test(x)).length !== 2) fail('la liste : ' + JSON.stringify(L)); if (L.some(x => /undefined|null|\{|prof\/|logs\//.test(x))) fail('du code dans la liste : ' + L.join(' | '));
  const jours = await p.locator('.ch-j h2').allInnerTexts(); if (jours.join() !== 'Jeudi 24 décembre,Mercredi 23 décembre') fail('les jours : ' + jours); await p.screenshot({path:OUT + '1-liste.png'});
  await p.click('.ch-l li:has-text("Front squat") button'); await w(80); let d = await J(() => ({s:S('jambes').ex[0].s, w:P().weights, n:DB.pains.length, t:document.querySelector('#toast')?.textContent || ''})); if (d.s !== 3 || d.w['2026-12-23'] !== 72.4 || d.w['2026-12-24'] !== 72.2 || d.n !== 1 || !/Remis comme avant/.test(d.t)) fail('un seul changement défait : ' + JSON.stringify(d));
  L = await lignes(); if (L.filter(x => /annulé/.test(x)).length !== 1) fail('il se dit annulé : ' + L.join(' | '));
  // ce qui a rechangé depuis demande de confirmer
  await J(() => { P().weights['2026-12-23'] = 70; persist(); flush(); }); await liste(); const pes = '.ch-j:last-of-type .ch-l li:has-text("72,4") button'; await p.click(pes); await w(80); if (await J(() => P().weights['2026-12-23']) !== 70 || !/Annuler quand même/.test(await p.innerText('.ch-j:last-of-type'))) fail('il a rechangé depuis : rien ne bouge sans le redire'); await p.click('.ch-l button:has-text("quand même")'); await w(80); if (await J(() => P().weights['2026-12-23']) != null) fail('« quand même » remet l\'avant : ' + await J(() => P().weights['2026-12-23']));
  // dans la recherche
  await J(() => { pesee(71.9); srOpen(); }); await p.fill('#ec-q', 'annuler'); await w(60); const A = await p.locator('.sheet').innerText(); if (!/Annuler : /.test(A) || !/Ce qui a changé/.test(A)) fail('« annuler » dans la recherche : ' + A.slice(0, 120)); await p.click('.sheet [data-act="sr-fait"]'); await w(80); if (await J(() => P().weights[today()]) != null) fail('« annuler » défait la pesée');

  // ce qui a coincé
  await J(() => { closeSheet(true); go('profil', 'installer'); }); if (await p.locator('.ap-k').count()) fail('rien n\'a coincé, rien à dire'); sait = true;
  await J(() => { const E = PAGES.get('ecole'), o = E.dessine; sessionStorage.setItem('kz-autofix', String(Date.now())); E.dessine = () => { throw new Error('bibRow is not defined'); }; go('ecole'); go('jour'); go('ecole'); E.dessine = o; go('profil', 'installer'); }); await w(60);
  let t = await p.innerText('.ap-k summary'); if (!/Un petit problème noté/.test(t)) fail('le résumé : ' + t); await p.click('.ap-k summary'); await w(60); t = await p.innerText('.ap-k'); if (!/27 décembre, sur Dojo/.test(t) || !/2 fois/.test(t) || !/Rien n'est envoyé/.test(t)) fail('la panne : ' + t); await p.screenshot({path:OUT + '2-coince.png'});
  await p.click('[data-act="panne-copie"]'); await w(80); const c = await J(() => navigator.clipboard.readText()); if (!/^Tako \d/.test(c) || !/bibRow is not defined/.test(c) || !/page ecole/.test(c)) fail('la copie : ' + c.slice(0, 200)); await p.click('[data-act="panne-efface"]'); await w(60); if (await p.locator('.ap-k').count() || await J(() => pannes().length)) fail('la liste ne s\'efface pas');
  console.log(errs.length ? [...new Set(errs)].join('\n') : 'historique OK (' + CS + ')'); if (errs.length) process.exitCode = 1; await b.close();
})();
