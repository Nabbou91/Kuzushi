// 2.117 : l'arrivée de chaque option (« vers ») : lue depuis un résultat du dépôt des fiches, gardée sans citation,
// et c'est elle qui dessine les flèches du plan (même vers une position vue plus tôt dans la vidéo) ; « Fin : … » s'affiche sous l'option.
const { chromium, devices } = require('playwright');
const CS = process.env.CS || 'light', OUT = __dirname + '/shots/' + CS + '-VERS';
const v1 = {v:1, logs:{}, prof:{age:24, height:173, startW:71.4, blockStart:"2026-11-23", weights:{}}, meta:{onboarded:true, hideInstall:true}};
const L = (r, texte, ids, cite) => ({r, texte, ...(ids ? {ids} : {}), ...(cite ? {cite} : {})});
/* Un résultat au format du dépôt : la position « Stack » n'apparaît qu'après coup, la fiche 3 y revient plus tard */
const RES = {n:"Passer sous les jambes", a:"Coach", lang:"anglais", disc:"no-gi", d:"Un cours.", ch:[
  {t:10, n:"Choisir son passage", type:"base", l:[L("pos", "Garde ouverte adverse", "L1", "he is in open guard"), L("etape", "Regarde ses jambes", "L1", "look at his legs")]},
  {t:40, n:"Stack et d'arce", l:[L("pos", "Stack", "L3", "we are in the stack"), L("etape", "Verrouille le d'arce et finis", "L3", "lock the darce and finish"), L("vers", "Fin : soumission (d'arce)")]},
  {t:80, n:"Entrée par un flank", l:[L("pos", "Garde ouverte adverse", "L4", "throw a flank"), L("etape", "Lance un flank qui le force à lever les hanches", "L4", "throw a flank"), L("vers", "Stack")]},
  {t:120, n:"Back step", l:[L("pos", "Garde ouverte adverse", "L5", "back step to side"), L("etape", "Fais un back step", "L5", "back step to side"), L("vers", "Side control")]},
  {t:150, n:"Option sans arrivée connue", l:[L("pos", "Garde ouverte adverse", "L6", "another option here"), L("etape", "Une autre option", "L6", "another option here"), L("vers", "Une position inventée")]}]};
const TR = [["L1", 10, "he is in open guard, look at his legs"], ["L3", 40, "we are in the stack, lock the darce and finish"], ["L4", 80, "throw a flank"], ["L5", 120, "back step to side control"], ["L6", 150, "another option here"]]
  .map(([id, s, dit]) => ({id, s, dit, fr:"", ens:true, st:"ok"}));
(async () => {
  const b = await chromium.launch(), errs = [], fail = m => errs.push('FAIL ' + m);
  const ctx = await b.newContext({ ...devices['iPhone 13'], viewport:{width:390,height:844}, deviceScaleFactor:1, colorScheme:CS, serviceWorkers:'block', timezoneId:'Europe/Paris' });
  await ctx.clock.setSystemTime(new Date('2026-12-18T19:00:00+01:00'));
  await ctx.addInitScript(`sessionStorage.setItem('kz-intro','1'); if (!sessionStorage.getItem('i')) { sessionStorage.setItem('i','1'); localStorage.setItem('kuzushi.v1', ${JSON.stringify(JSON.stringify(v1))}); }`);
  const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errs.push(m.text()); });
  await p.goto((process.env.BASE || 'http://localhost:8791') + '/'); await p.waitForTimeout(700);
  await p.evaluate(() => { if (typeof BGX !== 'undefined') BGX.hold = true; });

  // 1. Le résultat du dépôt importé tel quel (courseParse) : « vers » et « type » gardés
  const imp = await p.evaluate(r => { const o = courseParse(JSON.stringify(r)); return o.err || o.course.ch.map(c => [c.n, c.vers || "", c.type || ""]); }, RES);
  if (typeof imp === 'string') fail('import : ' + imp);
  else {
    const m = Object.fromEntries(imp.map(([n, v, t]) => [n, {v, t}]));
    if (m["Entrée par un flank"]?.v !== "Stack") fail('vers gardé à l\'import : ' + JSON.stringify(imp));
    if (m["Choisir son passage"]?.t !== "base") fail('type base gardé à l\'import : ' + JSON.stringify(imp));
  }

  // 2. Le chemin contrôlé (gFrom3 → gAssemble) : « vers » sans citation reste, une arrivée hors liste est écartée
  const asm = await p.evaluate(({r, tr}) => { const a = gAssemble({tr, dur:200, fa:{0:gFrom3(r)}, eN:1}); return a.err || a.course.ch.map(c => [c.n, c.vers || "", c.pos || "", (c.retire || []).length]); }, {r:RES, tr:TR});
  if (typeof asm === 'string') fail('assemblage : ' + asm);
  else {
    const m = Object.fromEntries(asm.map(([n, v, pos]) => [n, {v, pos}]));
    if (m["Entrée par un flank"]?.v !== "Stack") fail('vers après contrôle : ' + JSON.stringify(asm));
    if (m["Stack et d'arce"]?.v !== "Fin : soumission (d'arce)") fail('Fin après contrôle : ' + JSON.stringify(asm));
    if (m["Option sans arrivée connue"]?.v) fail('une arrivée hors de la liste fermée doit être écartée');
    if (m["Back step"]?.pos !== "Garde ouverte adverse") fail('pos de la liste fermée gardé : ' + JSON.stringify(asm));
    if (asm.some(x => x[3])) fail('aucune ligne retirée attendue : ' + JSON.stringify(asm));
  }

  // 3. Le plan : la flèche suit « vers », même vers « Stack » vu avant dans la vidéo ; « Side control » devient une étape d'arrivée
  const fl = await p.evaluate(r => { const c = courseParse(JSON.stringify(r)).course; c.id = 'vers-c'; courseSave(c); vSync();
    const v = VIDEOS.find(x => x.id === 'vers-c'), f = crfFlow(v), ix = n => v.ch.findIndex(c => c.n === n);
    return {flank:f.dests[ix("Entrée par un flank")], back:f.dests[ix("Back step")], darce:f.dests[ix("Stack et d'arce")], alt:f.steps.filter(s => s.alt).map(s => s.g.base), bases:f.steps.map(s => s.g.base)}; }, RES);
  if (JSON.stringify(fl.flank) !== '["Stack"]') fail('flèche vers Stack : ' + JSON.stringify(fl));
  if (JSON.stringify(fl.back) !== '["Side control"]') fail('flèche vers Side control (étape d\'arrivée) : ' + JSON.stringify(fl));
  if ((fl.darce || []).length) fail('une option « Fin : … » n\'a pas de flèche : ' + JSON.stringify(fl));
  if (fl.alt.length) fail('aucun autre départ attendu : ' + JSON.stringify(fl));

  // 3 bis. Une option « Fin : … » qui se dit « variante » n'hérite pas de l'arrivée de sa voisine (2.118)
  const vr = await p.evaluate(r => { const c = JSON.parse(JSON.stringify(courseParse(JSON.stringify(r)).course)); c.id = 'vers-v';
    const k = c.ch.findIndex(x => x.n === "Back step"); c.ch.splice(k + 1, 0, {...c.ch[k], t:c.ch[k].t + 5, n:"Variante du back step", vers:"Fin : passage"});
    courseSave(c); vSync(); const v = VIDEOS.find(x => x.id === 'vers-v'), f = crfFlow(v); return f.dests[v.ch.findIndex(x => x.n === "Variante du back step")] || []; }, RES);
  if (vr.length) fail('une variante finie hérite d\'une arrivée : ' + JSON.stringify(vr));

  // 3 ter. L'envoi dans Mon jeu : la fin d'une option suit, notée sur la situation où elle mène
  const mj = await p.evaluate(() => { const v = VIDEOS.find(x => x.id === 'vers-c'); crfToJeu(v); const j = jeu();
    const e = j.e.find(x => x.n === "Stack et d'arce"), b = e && j.s.find(s => s.id === e.b), f = j.e.find(x => x.n === "Entrée par un flank"), fb = f && j.s.find(s => s.id === f.b);
    return {note:b?.note || '', flank:fb?.n || ''}; });
  if (mj.note !== "Fin : soumission (d'arce)") fail('fin dans Mon jeu : ' + JSON.stringify(mj));
  if (mj.flank !== "Stack") fail('arrivée dans Mon jeu : ' + JSON.stringify(mj));

  // 4. Le plan : une option qui finit le travail le dit sous son nom, une option qui mène ailleurs porte le numéro de sa position
  await p.evaluate(() => go('jeu')); await p.waitForTimeout(300);
  await p.click('[data-act="crf-open"][data-k="vers-c"]'); await p.waitForTimeout(400);
  const pl = await p.evaluate(() => [...document.querySelectorAll('#pn-l .pn-s')].map(s => ({n:s.querySelector('.pn-hb b').textContent, u:s.querySelector('.pn-u').textContent.trim(), end:s.querySelector('.pn-end')?.textContent || '', o:[...s.querySelectorAll('.pn-r[data-id^="o:"]')].map(r => [r.querySelector('.pn-b b').textContent, r.querySelector('.pn-d')?.textContent.trim() || '', r.querySelector('.pn-ps').textContent.trim()])})));
  const o = Object.fromEntries(pl.flatMap(s => s.o.map(([n, d, k]) => [n, {d, k}]))), num = n => String(pl.findIndex(s => s.n === n) + 1);
  if (!/soumission \(d'arce\)/.test(o["Stack et d'arce"]?.d || '')) fail('« ✓ soumission (d\'arce) » sous l\'option : ' + JSON.stringify(pl));
  if (o["Entrée par un flank"]?.k !== num('Stack') || !/→ Stack/.test(o["Entrée par un flank"]?.d) || o["Back step"]?.k !== num('Side control')) fail('le numéro de la position d\'arrivée : ' + JSON.stringify(pl));
  if (pl[0]?.n !== 'Garde ouverte adverse' || pl[0].u !== 'Départ' || pl.length !== 3 || Object.keys(o).length !== 4) fail('le départ en premier, toutes les positions et toutes les options : ' + JSON.stringify(pl));
  if (!/s'arrête ici/.test(pl.find(s => s.n === 'Side control')?.end || '')) fail('une position d\'arrivée sans suite le dit : ' + JSON.stringify(pl));
  try { await p.screenshot({path:OUT + '-plan.png', fullPage:true, timeout:15000}); } catch {}
  if (await p.evaluate(() => document.documentElement.scrollWidth) > 390) errs.push('OVERFLOW plan');
  // 6. Un titre d'explication s'affiche comme l'action
  const tt = await p.evaluate(() => [crfTitle("Pourquoi mettre l'adversaire sur le dos"), crfTitle("Objectif : garder la tête basse"), crfTitle("Knee cut")]);
  if (JSON.stringify(tt) !== JSON.stringify(["Mettre l'adversaire sur le dos", "Garder la tête basse", "Knee cut"])) fail('crfTitle : ' + JSON.stringify(tt));

  await b.close();
  if (errs.length) { console.log(errs.join('\n')); process.exitCode = 1; } else console.log('OK vers (' + CS + ')');
})();
