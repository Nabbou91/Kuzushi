// 2.148 : la première ouverture : installer d'abord, les deux pages, seulement les cours, refaire sans rien perdre
const { chromium, devices } = require('./pw');
const CS = process.env.CS || 'light', OUT = __dirname + '/shots/' + CS + '-debut-', BASE = process.env.BASE || 'http://localhost:8791';
(async () => {
  const b = await chromium.launch(), errs = [], fail = m => errs.push(m);
  const mk = async (sa, o = {}) => {
    const ctx = await b.newContext({...devices['iPhone 13'], viewport:{width:390, height:844}, deviceScaleFactor:1, colorScheme:CS, serviceWorkers:'block', timezoneId:'Europe/Paris', ...o});
    await ctx.route(/raw\.githubusercontent|api\.github|ytimg/, r => r.abort()); await ctx.clock.setSystemTime(new Date('2026-12-23T17:00:00+01:00'));
    await ctx.addInitScript(`sessionStorage.setItem('kz-intro','1');${sa ? "Object.defineProperty(navigator,'standalone',{get:()=>true});" : ''}`);
    const p = await ctx.newPage(); p.on('pageerror', e => fail('PAGE ' + e.message)); p.on('console', m => { if (m.type() === 'error' && !/ERR_FAILED/.test(m.text())) fail('CONS ' + m.text()); });
    await p.goto(BASE + '/'); await p.waitForSelector('.ob0'); return [ctx, p];
  };
  const large = async (p, n) => { const w = await p.evaluate(() => document.documentElement.scrollWidth); if (w > await p.evaluate(() => innerWidth)) fail(n + ' déborde : ' + w); };
  const jour = (p, d, v) => p.click(`[data-act="ob-day"][data-d="${d}"][data-v="${v}"]`);

  // Dans Safari : l'écran d'accueil d'abord, sans bloquer
  let [ctx, p] = await mk(false);
  if (!/écran d'accueil/.test(await p.textContent('.ob0-a')) || await p.locator('[data-act="onb-next"]').count()) fail('Safari : l\'installation ne passe pas en premier');
  await p.screenshot({path:OUT + 'safari.png'}); await p.click('[data-act="onb-web"]'); if (!await p.locator('[data-act="onb-next"]').count()) fail('Safari : impossible de continuer'); await ctx.close();

  // Installée : les deux pages
  [ctx, p] = await mk(true);
  if (await p.locator('.ob0-a').count()) fail('installée : elle demande encore de l\'installer');
  await large(p, 'accueil'); await p.click('[data-act="onb-next"]');
  /* 4.11 : la semaine tout de suite ; l'âge, le poids et l'objectif attendent dans Forme */
  if (await p.locator('#ob-age, .ob-r').count()) fail('la première ouverture demande encore l\'âge ou l\'objectif'); await p.click('[data-act="onb-prev"]'); if (!await p.locator('.ob0').count()) fail('retour à l\'accueil'); await p.click('[data-act="onb-next"]');
  await p.click('[data-act="onb-finish"]'); if (!await p.locator('.ob-w').count()) fail('une semaine vide passe');
  if (await p.locator('[data-f="classStart"]').count()) fail('horaires de cours sans cours');
  for (const [d, v] of [[1,'salle'],[4,'salle'],[1,'nogi'],[3,'nogi'],[6,'cardio']]) await jour(p, d, v);
  if (!/2 fois/.test(await p.textContent('.ob-a >> nth=0')) || !await p.locator('[data-f="classStart"]').count()) fail('la semaine ne suit pas les touchers');
  await jour(p, 6, 'cardio'); await jour(p, 6, 'cardio'); await large(p, 'semaine'); await p.screenshot({path:OUT + 'semaine.png'});
  await p.click('[data-act="onb-next"]'); const vu = await p.$$eval('.ob-s>div', L => L.map(e => [e.querySelector('b').textContent, e.querySelector('p').textContent])); if (vu.length !== 2) fail('séances montrées : ' + vu.length);
  await p.click('.ob-p summary'); const ex = vu[0][1].split(', ')[1]; await p.fill('#ob-dislikes', 'squat'); await p.click('[data-act="ob-set"][data-v="basique"]');
  await p.waitForFunction(() => !/squat/i.test([...document.querySelectorAll('.ob-s>div p')].map(e => e.textContent).join())).catch(() => fail('l\'exercice évité reste dans l\'aperçu'));
  const vu2 = await p.$$eval('.ob-s>div', L => L.map(e => [e.querySelector('b').textContent, e.querySelector('p').textContent])); if (JSON.stringify(vu2) === JSON.stringify(vu)) fail('le matériel ne change rien'); await large(p, 'salle'); await p.screenshot({path:OUT + 'salle.png', fullPage:true});
  await p.click('[data-act="onb-finish"]'); await p.waitForSelector('.tabbar');
  const r = await p.evaluate(() => ({L:sessions('salle').map(s => [s.name, s.ex.map(e => e.n).join(', ')]), w:ORDER.map(d => daySess(d).map(s => s.type[0]).join('')).join(' '), a:[P().age, P().height, P().startW, P().goal, P().equip, P().dislikes], tab:state.tab, onb:DB.meta.onboarded, neuf:DB.meta.neuf})); if (!r.neuf) fail('un nouveau verra « Quoi de neuf »');
  if (JSON.stringify(r.L) !== JSON.stringify(vu2)) fail('les séances créées ne sont pas celles montrées : ' + JSON.stringify([r.L, vu2]));
  if (r.w !== 'scm m cm sm m cm m' || r.a.join() !== ',,,maintien,basique,squat' || r.tab !== 'jour' || !r.onb) fail('fin : ' + JSON.stringify(r)); await p.screenshot({path:OUT + 'jour.png'});

  // Refaire : ma semaine est déjà là, je peux quitter, et la dernière page dit ce qui s'en va
  await p.evaluate(() => { P().name = 'Léa'; go('profil'); document.querySelector('[data-k="pfadv"]').open = true; }); await p.click('[data-act="onb-restart"]'); await p.waitForSelector('#ob-age');
  if (await p.inputValue('#ob-name') !== 'Léa') fail('refaire : le prénom est perdu'); await p.fill('#ob-age', '240'); await p.click('[data-act="onb-next"]'); if (!await p.locator('#ob-age').count()) fail('un âge de 240 ans passe'); await p.fill('#ob-age', '24'); await large(p, 'toi'); await p.click('[data-act="onb-next"]'); await p.click('[data-act="ob-set"][data-v="masse"]'); if (!await p.locator('#ob-goalW').count()) fail('prise de masse : pas de poids visé'); await p.click('[data-act="ob-set"][data-v="maintien"]'); if (await p.locator('#ob-goalW').count()) fail('maintien : le poids visé reste'); await p.click('[data-act="onb-prev"]'); await p.click('[data-act="onb-prev"]'); if (await p.evaluate(() => !!state.onb || sessions('salle').length !== 2 || state.tab !== 'profil')) fail('quitter a changé quelque chose');
  await p.evaluate(() => startOnb()); for (let i = 0; i < 2; i++) await p.click('[data-act="onb-next"]'); if (await p.locator('.ob-w [aria-pressed="true"]').count() !== 5) fail('refaire : la semaine actuelle n\'est pas reprise');
  await p.click('[data-act="onb-next"]'); if (!/Remplacer/.test(await p.textContent('.ob-go')) || !/historique/.test(await p.textContent('.ob-go'))) fail('refaire : rien ne dit ce qui est remplacé'); const nW = await p.evaluate(() => weights().length); await p.click('[data-act="onb-finish"]'); await p.waitForFunction(() => !state.onb);
  if (await p.evaluate(() => weights().length) !== nW) fail('refaire a inventé une pesée'); await ctx.close();

  // Seulement les cours : le Dojo, rien d'inventé, et l'app s'ouvre là
  [ctx, p] = await mk(true); await p.click('[data-act="onb-skip"]'); await p.waitForFunction(() => !state.onb && state.tab === 'ecole');
  const c = await p.evaluate(() => ({a:[P().age, P().height, P().startW], w:weights().length, s:Object.values(DB.week).flat().length, k:[kcalFor(1), protFor(), curW()]})); if (c.a.some(x => x != null) || c.w || c.s || c.k.some(x => !(x > 0))) fail('cours : ' + JSON.stringify(c));
  await p.evaluate(() => { flush(); go('nutrition'); }); if (!/âge|taille/i.test(await p.textContent('.su-eat>.jw-c'))) fail('Forme ne dit pas que le calcul est moyen'); await p.screenshot({path:OUT + 'forme.png'});
  await p.evaluate(() => go('jour')); if (!/semaine/i.test(await p.textContent('.jo'))) fail('Le jour ne propose pas de préparer la semaine'); await p.screenshot({path:OUT + 'cours-jour.png'}); await p.reload(); await p.waitForSelector('.tabbar'); if (await p.evaluate(() => state.tab) !== 'ecole') fail('l\'app ne s\'ouvre pas sur le Dojo'); await ctx.close();

  // 3.0, quoi de neuf : dit à qui se servait déjà de l'app (même venu d'une version qui ne notait rien), plus jamais une fois lu ;
  // recouvert par un autre message, il revient à l'ouverture suivante ; chaque ligne mène quelque part ; À propos ; une page disparue
  { const ctx = await b.newContext({...devices['iPhone 13'], viewport:{width:390, height:844}, deviceScaleFactor:1, colorScheme:CS, serviceWorkers:'block', timezoneId:'Europe/Paris'});
    await ctx.route(/raw\.githubusercontent|api\.github|ytimg/, r => r.abort()); await ctx.clock.setSystemTime(new Date('2026-12-23T17:00:00+01:00'));
    await ctx.addInitScript(`sessionStorage.setItem('kz-intro','1'); sessionStorage.removeItem('kz-neuf'); if (!localStorage.getItem('kuzushi.v1')) localStorage.setItem('kuzushi.v1', ${JSON.stringify(JSON.stringify({v:1, logs:{}, prof:{age:24, height:173, startW:71.4, blockStart:'2026-11-23', weights:{}}, meta:{onboarded:true, hideInstall:true}}))});`);
    const p = await ctx.newPage(); p.on('pageerror', e => fail('PAGE ' + e.message)); await p.goto(BASE + '/'); await p.waitForSelector('#toast button', {timeout:9000}).catch(() => fail('quoi de neuf : rien ne le dit'));
    await p.evaluate(() => { toast('Autre message'); flush(); }); await p.waitForTimeout(200); if (await p.evaluate(() => DB.meta.neuf)) fail('quoi de neuf : recouvert, et déjà compté comme lu');
    await p.evaluate(() => { P().launch = 'ecole'; persist(); flush(); }); await p.reload(); await p.waitForSelector('#toast button', {timeout:9000}).catch(() => fail('quoi de neuf : recouvert, il ne revient pas (ouverture sur le Dojo)')); await p.evaluate(() => { P().launch = 'jour'; persist(); });
    if (!(await p.textContent('#toast')).startsWith('Tako ' + await p.evaluate(() => NEUF_V)) || await p.evaluate(() => VERSION.split('.')[0] !== NEUF_V.split('.')[0])) fail('quoi de neuf : ' + await p.textContent('#toast')); await p.click('#toast button'); if (await p.evaluate(() => state.sub) !== 'neuf') fail('« Voir » ne mène pas à la page'); await large(p, 'quoi de neuf'); await p.screenshot({path:OUT + 'neuf.png'});
    const n = await p.locator('#view .pf-l .li').count(); if (n < 6 || n !== await p.evaluate(() => NEUF().length)) fail('quoi de neuf : ' + n + ' lignes');
    for (let i = 0; i < n; i++) { await p.evaluate(() => { closeSheet(true); go('profil', 'neuf'); }); const t = await p.locator('#view .pf-l .li b').nth(i).innerText(); await p.locator('#view .pf-l .li').nth(i).click(); await p.waitForTimeout(60); if (await p.evaluate(() => state.sub === 'neuf' && !document.querySelector('#scrim') || view().innerText.length < 20)) fail(`« ${t} » ne mène nulle part`); }
    await p.evaluate(() => { closeSheet(true); go('profil', 'installer'); go('profil', 'neuf'); }); await p.click('#view .back'); if (!(await p.textContent('.ap-v')).startsWith('Tako ' + await p.evaluate(() => VERSION))) fail('À propos'); await large(p, 'à propos');
    await p.evaluate(() => go('profil', 'page-disparue')); if (!await p.locator('.pgrp').count()) fail('une page disparue laisse un écran vide');
    await p.evaluate(() => { flush(); }); await p.reload(); await p.waitForSelector('.tabbar'); await p.waitForTimeout(3300); if (/beaucoup de choses ont changé/.test(await p.evaluate(() => document.querySelector('#toast')?.innerText || ''))) fail('quoi de neuf : dit deux fois'); await ctx.close(); }

  // Petit téléphone et ordinateur
  for (const [n, o] of [['petit', {viewport:{width:320, height:568}}], ['pc', {viewport:{width:1440, height:900}, isMobile:false, hasTouch:false}]]) { [ctx, p] = await mk(true, o); await large(p, n + ' accueil'); await p.screenshot({path:`${OUT}${n}-0.png`}); await p.click('[data-act="onb-next"]'); await jour(p, 1, 'salle'); await jour(p, 2, 'jjb'); await large(p, n + ' semaine'); await p.screenshot({path:`${OUT}${n}-3.png`}); await p.click('[data-act="onb-next"]'); await large(p, n + ' salle'); await p.screenshot({path:`${OUT}${n}-4.png`}); await ctx.close(); }
  console.log(errs.length ? 'ÉCHEC\n' + errs.join('\n') : 'OK première ouverture'); process.exitCode = errs.length ? 1 : 0; await b.close();
})();
