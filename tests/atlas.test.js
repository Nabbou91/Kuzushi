// 2.143 — « Par position » (atlas.js) : tous les cours réunis position par position ; aller là où une option mène et revenir sur ses pas ;
// la même technique chez deux instructeurs ne fait qu'une ligne ; la fiche y ramène ; les deux colonnes sur ordinateur.
const {chromium, devices} = require('./pw'), COURS = require('./fixtures/deux-cours');
const CS = process.env.CS || 'light', OUT = __dirname + '/shots/' + CS + '-ATLAS-'; const errs = [], fail = m => { errs.push('FAIL ' + m); console.log('FAIL', m); };
const v1 = L => ({v:1, logs:{}, prof:{age:24, height:173, startW:71.4, blockStart:'2026-11-23', weights:{}, courses:L}, meta:{onboarded:true, hideInstall:true, vu:'2026-12-23', neuf:'3.0'}});
(async () => {
  const b = await chromium.launch();
  const mk = async (L, pc) => {
    const ctx = await b.newContext({...(pc ? {viewport:{width:1440,height:900}} : {...devices['iPhone 13'], viewport:{width:390,height:844}}), deviceScaleFactor:1, colorScheme:CS, serviceWorkers:'block', timezoneId:'Europe/Paris', reducedMotion:'reduce'});
    await ctx.clock.install({time:new Date('2026-12-23T18:00:00+01:00')}); await ctx.route(/raw\.githubusercontent|api\.github|ytimg/, r => r.abort());
    await ctx.addInitScript(`sessionStorage.setItem('kz-intro','1'); if (!localStorage.getItem('kuzushi.v1')) localStorage.setItem('kuzushi.v1', ${JSON.stringify(JSON.stringify(v1(L)))});`);
    const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error' && !/Failed to load|ERR_FAILED/.test(m.text())) errs.push(m.text()); });
    p.setDefaultTimeout(6000); await p.goto((process.env.BASE || 'http://localhost:8791') + '/'); await p.clock.runFor(900); return p;
  };
  const p = await mk(COURS), run = ms => p.clock.runFor(ms), txt = (s, q = p) => q.evaluate(s => document.querySelector(s)?.innerText.replace(/\s+/g, ' ').trim() || '', s), sub = () => p.evaluate(() => state.sub), tap = async (s, q = p) => { await q.click(s); await q.clock.runFor(400); };
  const large = async n => { const w = await p.evaluate(() => document.documentElement.scrollWidth); if (w > 390) fail(`${n} déborde : ${w}`); };
  const petits = async n => { const L = await p.evaluate(() => [...document.querySelectorAll('#view button')].filter(b => b.offsetWidth && b.getBoundingClientRect().height < 43.5 && getComputedStyle(b, '::after').position !== 'absolute').map(b => b.innerText.slice(0, 20) + ' ' + Math.round(b.getBoundingClientRect().height))); if (L.length) fail(`${n} : trop petit pour le doigt ${L}`); };

  // 1. du Dojo à la liste : les positions dans l'ordre du combat, avec ce qu'on sait faire de chacune
  await p.evaluate(() => go('ecole')); await run(400);
  if (!/6 options depuis 5 positions/.test(await txt('[data-sub="positions"]'))) fail('la ligne du Dojo : ' + await txt('[data-sub="positions"]'));
  await tap('[data-sub="positions"]'); await p.screenshot({path:OUT + '1-liste.png'});
  const L = await p.evaluate(() => [...document.querySelectorAll('.at-f')].map(f => f.querySelector('h2').innerText + ' : ' + [...f.querySelectorAll('.mj-r')].map(r => r.innerText.replace(/\s+/g, ' ').trim()).join(', ')).join(' | '));
  if (L !== 'Passer sa garde : Headquarters 3 options, Leg drag 1 option, Demi-garde 1 option | Contrôler et finir : Side control 1 option, Mount arrivée') fail('la liste : ' + L); await large('la liste'); await petits('la liste');

  // 2. une position : rangée par destination ; Leg drag, montré par deux instructeurs, ne fait qu'une ligne
  await tap('[data-sub="pos:headquarters"]'); await p.screenshot({path:OUT + '2-position.png'}); await large('une position'); await petits('une position');
  const G = await p.evaluate(() => [...document.querySelectorAll('.pn-g')].map(g => g.querySelector('.pn-gh b').innerText + ' : ' + [...g.querySelectorAll(':scope>.pn-r')].map(r => (r.querySelector('.pn-t>b').innerText + ' ' + (r.querySelector('.pn-d')?.innerText || '')).replace(/\s+/g, ' ').trim()).join(' / ')).join(' | '));
  if (G !== "À savoir d'abord : Rester lourd | Side control : Knee cut Ana Essai · 1 réaction / Smash pass Bruno Essai | Leg drag : Leg drag Ana Essai, Bruno Essai") fail('les options : ' + G);
  // une option dépliée : ses deux fiches, chacune par le nom de son instructeur
  await tap('.pn-g:last-child .pn-b'); const F = await p.evaluate(() => [...document.querySelectorAll('.pn-g:last-child [data-act="pn-f"]')].map(x => x.innerText.trim()));
  if (F.length !== 2 || !/Ana/.test(F[0]) || !/Bruno/.test(F[1])) fail('ses deux fiches : ' + JSON.stringify(F));

  // 3. la fiche, puis retour à la position, sur l'option qu'on lisait
  await tap('.pn-g:last-child [data-act="pn-f"][data-k="cours-b"]'); if (await sub() !== 'fiche:cours-b:1') fail('ouvrir la fiche : ' + await sub());
  await p.evaluate(() => document.querySelector('[data-act="at-fback"]')?.click()); await run(400); if (await sub() !== 'pos:headquarters') fail('revenir de la fiche : ' + await sub());
  // ouverte depuis une position, son arrivée mène à la position ; ouverte depuis le cours, au plan de ce cours
  await p.evaluate(() => { const r = [...document.querySelectorAll('.pn-g:last-child .pn-b')][0]; if (r.getAttribute('aria-expanded') === 'false') r.click(); }); await run(300); await tap('.pn-g:last-child [data-act="pn-f"][data-k="cours-a"]');
  if (!/Depuis Headquarters → mène à Leg drag/.test(await txt('.fk-path'))) fail('le fil de la fiche : ' + await txt('.fk-path'));
  await p.evaluate(() => document.querySelector('.fk-path .nx').click()); await run(400); if (await sub() !== 'pos:leg-drag') fail('la fiche mène à : ' + await sub());
  await p.evaluate(() => go('ecole', 'video:cours-a')); await run(200); await p.evaluate(() => go('ecole', 'fiche:cours-a:2')); await run(300); await p.evaluate(() => document.querySelector('.fk-path .nx').click()); await run(400);
  if (await p.evaluate(() => state.tab + ':' + state.crf) !== 'jeu:cours-a') fail('la fiche d\'un cours mène à son plan : ' + await p.evaluate(() => state.tab + ':' + state.crf));

  // 4. suivre le combat : Headquarters → Side control → Mount, puis revenir pas à pas
  await p.evaluate(() => { state.atH = []; go('ecole', 'positions'); }); await run(300); await tap('[data-sub="pos:headquarters"]'); await tap('.pn-gh[data-k="p:Side control"]');
  if (await sub() !== 'pos:side-control' || !/Headquarters/.test(await txt('.back')) || !/Depuis.*Headquarters.*Demi-garde|Depuis.*Demi-garde.*Headquarters/.test(await txt('.at-de'))) fail('aller là où ça mène : ' + await sub() + ' ' + await txt('.at-de'));
  await tap('.pn-gh[data-k="p:Mount"]'); if (await sub() !== 'pos:mount' || !/Aucun de tes cours/.test(await txt('.pn-end'))) fail('une arrivée sans suite : ' + await txt('#view')); await tap('.back'); if (await sub() !== 'pos:side-control') fail('un pas en arrière : ' + await sub());
  await tap('.back'); if (await sub() !== 'pos:headquarters' || !/Positions/.test(await txt('.back'))) fail('deux pas en arrière : ' + await sub()); await tap('.back'); if (await sub() !== 'positions') fail('la liste au bout : ' + await sub());

  // 5. réviser : les noms se cachent, un toucher les montre ; les réactions
  await tap('[data-sub="pos:headquarters"]'); await tap('[data-act="pn-rx"]'); if (!/bloque ta hanche/.test(await txt('#pn-l')) || !await p.evaluate(() => { const r = document.querySelector('.pn-r.lui'); return r.getBoundingClientRect().height > 20; })) fail('réactions'); await tap('[data-act="pn-rx"]');
  await tap('[data-act="crf-hide"]'); if (!/Tout montrer/.test(await txt('.pn-tools'))) fail('réviser'); await p.screenshot({path:OUT + '3-reviser.png'}); await tap('[data-act="crf-hide"]');

  // 6. un seul cours : son plan suffit, pas de ligne en plus
  const u = await mk(COURS.slice(0, 1)); await u.evaluate(() => go('ecole')); await u.clock.runFor(400); if (await u.locator('[data-sub="positions"]').count()) fail('« Par position » avec un seul cours'); await u.context().close();

  // 7. ordinateur : la liste reste à gauche, la position à droite
  const q = await mk(COURS, true); await q.evaluate(() => go('ecole', 'positions')); await q.clock.runFor(400); await q.click('.at-side [data-sub="pos:side-control"]'); await q.clock.runFor(400); await q.screenshot({path:OUT + '4-pc.png'});
  const PC = await q.evaluate(() => { const a = document.querySelector('.at-side').getBoundingClientRect(), m = document.querySelector('.at-main').getBoundingClientRect(); return {cote:a.right <= m.left, h1:document.querySelector('.at-main h1').innerText, ici:document.querySelector('.at-side [aria-current]').innerText.replace(/\s+/g, ' '), w:document.documentElement.scrollWidth}; });
  if (!PC.cote || PC.h1 !== 'Side control' || !/^Side control/.test(PC.ici) || PC.w > 1440) fail('ordinateur : ' + JSON.stringify(PC));

  console.log(errs.length ? errs.join('\n') : 'atlas OK'); await b.close(); if (errs.length) process.exitCode = 1;
})();
