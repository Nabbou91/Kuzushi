// 2.49 — lexique du grappling : noms de techniques gardés (headquarters, weave…), donnés à Gemini et à Claude ;
// cours déjà enregistrés corrigés une fois ; une ligne « headquarters » reste valable quand la traduction disait « quartier général »
const { chromium, devices } = require('playwright');
const CS = process.env.CS || 'light';
const course = {id:"c-lex", n:"Passages", a:"Test", dur:600, lang:"anglais", disc:"no-gi", d:"Cours de test.", termes:[{terme:"headquarters", fr:"quartier général"}, {terme:"weave", fr:"tissage"}],
  ch:[{t:0, n:"Weave depuis le quartier général", pos:"Position de quartier général", idee:"Passer avec le tissage.", det:[["Pars du quartier général, genou entre ses jambes", 5], ["Verrouillage de corps inversé quand il s'inverse", 9]]}, {t:20, n:"Épinglage de jambe", pos:"Il est sur le dos", idee:"Plaquer.", det:[["Plaque sa jambe", 22]]}]};
const v2 = {v:2, prof:{age:24, height:173, startW:71.4, blockStart:"2026-11-23", weights:{}, courses:[course]}, sessions:{}, meta:{onboarded:true, hideInstall:true}};
(async () => {
  const b = await chromium.launch(), errs = [], fail = m => errs.push('FAIL ' + m);
  const ctx = await b.newContext({ ...devices['iPhone 13'], viewport:{width:390,height:844}, deviceScaleFactor:1, colorScheme:CS, serviceWorkers:'block', timezoneId:'Europe/Paris' });
  await ctx.addInitScript(`sessionStorage.setItem('kz-intro','1'); if (!sessionStorage.getItem('i')) { sessionStorage.setItem('i','1'); localStorage.setItem('kuzushi.v1', ${JSON.stringify(JSON.stringify(v2))}); }`);
  const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto((process.env.BASE || 'http://localhost:8791') + '/'); await p.waitForTimeout(900);
  const L = await p.evaluate(() => ({n:LEX.length, keep:['headquarters', 'weave', 'leg drag', 'knee cut', 'reverse body lock', 'smash pass', 'toreando'].filter(t => LEX_KEEP.includes(t)).length, half:LEX_KEEP.includes('half guard'),
    r:gPromptR(0, 0).includes('headquarters'), glex:/headquarters → headquarters/.test(GLEX), dup:LEX.length - new Set(LEX.map(e => e[1].toLowerCase())).size}));
  console.log('lexique', JSON.stringify(L));
  if (L.n < 200 || L.keep !== 7 || L.half || !L.r || !L.glex) fail('lexique ' + JSON.stringify(L));
  if (L.dup) fail('termes en double dans le lexique : ' + L.dup);
  // 2.55 : la demande envoyée à Claude porte les termes entendus dans le cours (le lexique complet est dans le dépôt des fiches)
  const D = await p.evaluate(() => { const J = {tr:[{id:'L1', s:5, dit:'Get to headquarters then kneecut, watch the hill hook', fr:'Va en quartier général puis knee cut', st:'ok', ens:true}], rvu:[]}; try { return gDemande(J, 'kx').lexique; } catch (e) { return String(e); } });
  if (!Array.isArray(D) || D.length > 120 || !D.some(x => x.terme === 'headquarters' && x.ecrire === 'headquarters' && x.sens) || !D.some(x => x.terme === 'knee cut')) fail('lexique de la demande ' + JSON.stringify(D).slice(0, 200));
  // 2.55 : lexique enrichi, mots mal entendus, carte des positions ; les consignes de Gemini les portent
  const L2 = await p.evaluate(() => ({n:LEX.length, cats:new Set(LEX.map(e => e[0])).size, ouie:LEX_OUIE.length, carte:LEX_CARTE.length, faux:LEX.filter(e => /faux ami/.test(e[4] || '')).length,
    tr:gPromptR(0, 0).includes('« kimora » → kimura'), pq:GRUB.includes('pourquoi') && GLS.includes('pourquoi'),
    sel:lexFor('he goes for the kimora, I do a kneecut from headquarters').map(e => e[1])}));
  console.log('lexique 2.55', JSON.stringify(L2));
  if (L2.n < 800 || L2.cats < 15 || L2.ouie < 100 || L2.carte < 15 || L2.faux < 5 || !L2.tr || !L2.pq || !L2.sel.includes('knee cut') || !L2.sel.includes('headquarters') || !L2.sel.includes('kimura') || L2.sel.length > 40) fail('lexique 2.55 ' + JSON.stringify(L2));
  // cours déjà enregistré : noms corrigés une fois, termes expliqués
  const C = await p.evaluate(() => { const c = P().courses[0]; return {n:c.ch.map(x => x.n), pos:c.ch[0].pos, det:c.ch[0].det.map(d => d[0]), t:c.termes, flag:DB.meta.lex2612}; });
  console.log('cours', JSON.stringify(C));
  if (!C.flag || C.n[0] !== 'Weave depuis le headquarters' || C.n[1] !== 'Leg pin' || C.pos !== 'Headquarters' || /quartier|tissage|Verrouillage/i.test(JSON.stringify(C))) fail('cours corrigé ' + JSON.stringify(C));
  if (!/genou planté entre les jambes/.test(C.t.find(x => x.terme === 'headquarters')?.fr || '')) fail('terme expliqué par le lexique');
  // contrôle des fiches : « headquarters » est repris du texte d'origine même si la traduction l'avait traduit
  const ok = await p.evaluate(() => { const T = {L1:{id:'L1', s:5, fr:'Mets-toi en quartier général, genou entre ses jambes', dit:'Get to headquarters, knee between his legs', st:'ok', ens:true}};
    return {a:!!gCite({texte:'Mets-toi en headquarters, genou entre ses jambes', ids:['L1']}, T), b:!!gCite({texte:'Attrape sa cheville et tire fort vers toi', ids:['L1']}, T)}; });
  if (!ok.a || ok.b) fail('contrôle des mots ' + JSON.stringify(ok));
  // un résultat de Claude encore mal traduit est corrigé à l'arrivée
  const imp = await p.evaluate(() => { const c = gFrom3({n:'X', ch:[{t:0, n:'Smash pass depuis le quartier général', l:[{r:'etape', texte:'Reste en quartier général', ids:'L1'}]}]}); return JSON.stringify(c); });
  if (/quartier/.test(imp)) fail('import non corrigé ' + imp.slice(0, 200));
  console.log(errs.length ? errs.join('\n') : 'lexique OK'); await b.close(); if (errs.length) process.exit(1);
})();
