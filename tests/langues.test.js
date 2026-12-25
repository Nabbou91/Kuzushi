// 2.132 : un cours dans n'importe quelle langue garde ses fiches dans l'app ; cartes sans code HTML, questions utiles, taille du texte
const { chromium, devices } = require('./pw');
const CS = process.env.CS || 'light';
const v1 = {v:1, logs:{}, prof:{age:24, height:173, startW:71.4, blockStart:"2026-11-23", weights:{}}, meta:{onboarded:true, hideInstall:true}};
const cas = {
  pt:["Faz a pegada no braço direito dele.", "pegada no braço direito"], ru:["Возьми его правую руку двумя руками.", "Возьми его правую руку"],
  zh:["首先抓住他的右手。", "抓住他的右手"], ja:["まず相手の右腕をつかみます。", "相手の右腕をつかみ"], en:["Grab his right arm with both hands.", "Grab his right arm"]};
(async () => {
  const b = await chromium.launch(), errs = [], fail = m => errs.push('FAIL ' + m);
  const ctx = await b.newContext({ ...devices['iPhone 13'], viewport:{width:390,height:844}, deviceScaleFactor:1, colorScheme:CS, serviceWorkers:'block', timezoneId:'Europe/Paris' });
  await ctx.addInitScript(`sessionStorage.setItem('kz-intro','1'); localStorage.setItem('kuzushi.v1', localStorage.getItem('kuzushi.v1') || ${JSON.stringify(JSON.stringify(v1))});`);
  const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message));
  await p.goto((process.env.BASE || 'http://localhost:8791') + '/'); await p.waitForTimeout(600);
  const r = await p.evaluate(cas => Object.fromEntries(Object.entries(cas).map(([k, [dit, cite]]) => {
    const T = {L0:{id:"L0", s:3, dit, ens:true}}, L = (texte, c) => !!gCite({texte, ids:["L0"], cite:c}, T);
    return [k, [L("Attrape son bras droit", cite), L("Attrape son bras gauche", cite), L("Attrape son bras droit", k === "zh" ? "从来没有" : k === "ja" ? "言っていない" : k === "ru" ? "никогда не" : "never said")]]; })), cas);
  Object.entries(r).forEach(([k, x]) => { if (x.join() !== 'true,false,false') fail(`${k} : juste / mauvais côté / citation inventée : ${x}`); });
  /* cartes */
  const q = await p.evaluate(() => { const ch = [{t:1, n:"Sortir quand il part dans l'autre sens", pos:"Demi-garde, s'il part dans l'autre sens", idee:"Revenir dessus", vers:"Fin : tu es sorti", det:[["Pousse-le vers l'avant", 1], ["Tourne", 5]], ctrl:["Garde la tête basse"], react:["S'il te fait face : va à la hanche", "S'il recule"]}, {t:9, n:"Deux", idee:"y", type:"base", det:[["z", 9]]}];
    const v = {id:"ess", n:"Essai", ch}; VIDEOS.push(v); const A = revAsks({v, c:ch[0], i:0}).map(x => x.q);
    state.cards = {scope:"cours", id:"ess", items:revAsks({v, c:ch[0], i:0}).map(x => ({vid:"ess", i:0, k:"ess|0", q:x})), at:0, show:false, res:[]}; go("ecole", "cartes"); return A; });
  if (!q.includes("« Sortir quand il part dans l'autre sens » : s'il te fait face, que fais-tu ?") || !q.some(x => /^Où te mène/.test(x)) || q.some(x => /suite dans le cours/.test(x))) fail('questions : ' + JSON.stringify(q));
  await p.waitForTimeout(600); /* fin de l'animation d'arrivée */
  for (let i = 0; i < q.length; i++) {
    const t = await p.locator('#view').innerText(); if (/&#?\w+;/.test(t)) fail('code HTML affiché : ' + t.slice(0, 200));
    const y0 = await p.evaluate(() => document.querySelector('button[data-act="cd-show"]').getBoundingClientRect().top);
    await p.click('.cd-card'); await p.waitForTimeout(60); /* toucher la carte montre aussi la réponse */
    const y1 = await p.evaluate(() => document.querySelector('[data-act="cd-grade"]').getBoundingClientRect().top);
    if (Math.abs(y0 - y1) > 2) fail(`carte ${i + 1} : le bouton bouge de ${y0} à ${y1}`);
    const tb = await p.evaluate(() => { const r = document.querySelector('[data-act="cd-grade"]').getBoundingClientRect(); return {barre:document.querySelector('.tabbar').offsetHeight, bas:innerHeight - r.bottom, h:r.height}; }); /* 4.0 : les réponses sont seules en bas de l'écran, la barre s'efface */ if (tb.barre || tb.bas < 0 || tb.bas > 60 || tb.h < 44) fail('les réponses, en bas sous le pouce : ' + JSON.stringify(tb));
    await p.click('[data-act="cd-grade"][data-v="2"]'); await p.waitForTimeout(60); }
  /* taille du texte */
  await p.evaluate(() => go("ecole", "fiche:ess:0")); await p.waitForTimeout(400);
  const h = () => p.evaluate(() => document.querySelector('.fk-stepl li button').getBoundingClientRect().height), h0 = await h();
  await p.click('.fk-plus > summary'); await p.click('[data-act="fk-sz"][data-v="2"]'); await p.waitForTimeout(200);
  if (!(await h() > h0 * 1.15)) fail('texte très grand : ' + h0 + ' → ' + await h());
  if (await p.evaluate(() => document.documentElement.scrollWidth) > 390) fail('débordement');
  if (await p.evaluate(() => getComputedStyle(document.querySelector('#view'), '::after').display) === 'none') fail('fondu sous la pastille');
  await p.waitForTimeout(500); await p.reload(); await p.waitForTimeout(500); if (await p.evaluate(() => P().fkSz) !== 2) fail('taille gardée');
  console.log(errs.length ? errs.join('\n') : 'OK langues et cartes'); process.exitCode = errs.length ? 1 : 0; await b.close();
})();
