// 2.136 : les mouvements (page qui part, image du cours qui voyage, fenêtre qui redescend, geste retour) et les nouvelles pages :
// Le jour, Dojo, page d'un cours, fin de séance. Rien ne reste derrière, rien n'attend l'animation, tout s'arrête si on réduit les animations.
const { chromium, devices } = require('./pw');
const CS = process.env.CS || 'light', OUT = __dirname + '/shots/' + CS + '-MOUV-', BASE = (process.env.BASE || 'http://localhost:8791') + '/';
const ch = (n, k) => Array.from({length:n}, (_, i) => ({t:i * 60, chap:i < k ? "Entrer" : "Finir", n:"Fiche " + (i + 1), pos:"Debout", idee:"Idée " + (i + 1), det:[["Étape " + (i + 1), i * 60 + 5]]}));
const cours = [["c1", "Le passage de garde en pression", "Prénom Nom"], ["c2", "La demi-garde du dessous", "Autre Personne"], ["c3", "Les étranglements de dos", ""], ["c4", "Les chutes", ""]].map(([id, n, a], i) => ({id, n, a, dur:900, d:"Un cours inventé pour les tests, avec une description assez longue pour tenir sur plus de deux lignes à l'écran du téléphone.", ch:ch(8 - i, 4)}));
const v2 = {v:1, logs:{}, prof:{age:24, height:173, startW:71.4, blockStart:"2026-11-23", weights:{}, courses:cours}, meta:{onboarded:true, hideInstall:true, lastExport:"2026-12-22"}};
const seed = `Object.defineProperty(navigator, 'standalone', {get:() => true}); sessionStorage.setItem('kz-intro','1'); if (window === top && !sessionStorage.getItem('i')) { sessionStorage.setItem('i','1'); localStorage.setItem('kuzushi.v1', ${JSON.stringify(JSON.stringify(v2))}); }`;
(async () => {
  const b = await chromium.launch(), errs = [], fail = m => errs.push('FAIL ' + m), w = ms => new Promise(r => setTimeout(r, ms));
  const page = async (o = {}) => { const ctx = await b.newContext({...devices['iPhone 13'], viewport:{width:390, height:844}, deviceScaleFactor:1, colorScheme:CS, serviceWorkers:'block', timezoneId:'Europe/Paris', ...o});
    await ctx.clock.setSystemTime(new Date('2026-12-23T17:40:00+01:00')); await ctx.addInitScript(seed); await ctx.route(/raw\.githubusercontent|api\.github|ytimg/, r => r.abort());
    const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error' && !/Failed to load/.test(m.text())) errs.push(m.text()); });
    await p.goto(BASE); await p.waitForTimeout(900); await p.evaluate(() => { if (typeof BGX !== 'undefined') BGX.hold = true; }); return p; };
  const p = await page(), J = f => p.evaluate(f), restes = () => J(() => document.querySelectorAll('.mv-old,.mv-fly,.mv-hid,.scrim-out,.toast.out').length);
  const tab = t => p.evaluate(t => document.querySelector(`.tabbar [data-tab="${t}"]`).click(), t);

  // 1. un onglet : l'ancienne page s'efface, sans nom ni bouton, puis disparaît
  const G = await J(() => { document.querySelector('.tabbar [data-tab="ecole"]').click(); const o = document.querySelector('.mv-old'), ids = [...document.querySelectorAll('[id]')].map(e => e.id); return {o:!!o, inert:o?.inert, act:o?.querySelectorAll('[data-act],[id]').length, dbl:ids.filter((x, i) => ids.indexOf(x) !== i), txt:/Aujourd'hui/.test(o?.textContent || ''), h1:document.querySelector('#view h1').textContent}; });
  if (!G.o || !G.inert || G.act || G.dbl.length || !G.txt || G.h1 !== 'Dojo') fail('ancienne page : ' + JSON.stringify(G));
  await w(900); if (await restes()) fail('une ancienne page reste après l\'onglet');
  // des touchers très rapprochés : le dernier gagne, rien ne reste
  await J(async () => { for (const t of ['jour', 'seances', 'jeu', 'nutrition', 'ecole']) { document.querySelector(`.tabbar [data-tab="${t}"]`).click(); await new Promise(r => setTimeout(r, 25)); } }); await w(900);
  if (await J(() => state.tab) !== 'ecole' || await restes()) fail('touchers rapprochés : ' + await restes());

  /* 4.0 : ce qui voyage est la vraie plaque ; à l'arrivée, sa copie et le haut de la page sont superposables (sinon tout saute quand elle s'efface) */
  const copie = q => q.evaluate(() => { window.pareil = () => { const F = document.querySelector('.mv-fly'), a = F?.querySelector('.cv-hero'), b = [...document.querySelectorAll('#view .cv-hero')][0]; if (!a || !b) return 'pas de copie'; F.getAnimations({subtree:true}).forEach(x => { x.pause(); x.currentTime = x.effect.getComputedTiming().endTime; }); const o = [['', a, b]].concat(['.cv-nom', 'h1', '.cv-m', '.cv-ho'].map(s => [s, a.querySelector(s), b.querySelector(s)])).concat([['la garde', F.querySelector('.mv-w>.tsu'), b.querySelector('.tsu')]]).filter(([, x, y]) => { const p = x.getBoundingClientRect(), r = y.getBoundingClientRect(); return ['left', 'top', 'width', 'height'].some(k => Math.abs(p[k] - r[k]) > .6) || getComputedStyle(x).fontSize !== getComputedStyle(y).fontSize; }).map(z => z[0] || 'plaque'); F.getAnimations({subtree:true}).forEach(x => { x.currentTime = 0; x.play(); }); return o.join(); }; });
  await copie(p);
  // 2. la plaque du cours voyage ; au retour, la page et la rangée sont où on les a laissées
  await J(() => { const r = document.querySelector('.cv-row'); r.scrollLeft = 300; }); await w(150);
  const x0 = await J(() => document.querySelector('.cv-row').scrollLeft);
  const O = await J(() => { document.querySelector('.cv-c[data-sub="video:c3"]').click(); return {fly:document.querySelectorAll('.mv-fly').length, hid:document.querySelector('.cv-hero')?.classList.contains('mv-hid'), on:document.body.classList.contains('cv-on'), pareil:pareil()}; });
  if (O.fly !== 1 || !O.hid || !O.on || O.pareil) fail('ouverture d\'un cours : ' + JSON.stringify(O)); await w(1200);
  if (await restes()) fail('image voyageuse encore là'); try { await p.screenshot({path:OUT + 'cours.png'}); } catch {}
  const R = await J(() => { document.querySelector('.cv-back').click(); return document.querySelectorAll('.mv-fly').length; }); await w(1200);
  const x1 = await J(() => document.querySelector('.cv-row').scrollLeft);
  if (R !== 1 || await restes() || Math.abs(x1 - x0) > 4 || await J(() => document.body.classList.contains('cv-on'))) fail('retour au Dojo : ' + JSON.stringify([R, x0, x1]));

  // 3. les fenêtres : fermées tout de suite pour l'app, elles redescendent ; une fenêtre en remplace une autre sans rejouer l'entrée
  await p.click('#view [data-act="c-add"]'); await w(500);
  const S1 = await J(() => { openSheet('<h2>Deux</h2><button class="btn" data-act="close-sheet">Fermer</button>'); return [document.querySelectorAll('#scrim').length, document.querySelector('#scrim').classList.contains('swap')]; });
  const S2 = await J(() => { closeSheet(); return [!!document.querySelector('#scrim'), document.querySelectorAll('.scrim-out').length, document.querySelector('.scrim-out')?.inert]; }); await w(500);
  if (S1[0] !== 1 || !S1[1] || S2[0] || S2[1] !== 1 || !S2[2] || await restes()) fail('fenêtres : ' + JSON.stringify([S1, S2]));

  // 4. la page d'un cours : l'essentiel, le plan aller-retour, le reste dans « Plus »
  await J(() => go('ecole', 'video:c1')); await w(700);
  const C = await J(() => ({h:document.querySelector('.cv-t h1').textContent, go:document.querySelector('.vprog-go').innerText.trim(), ch:document.querySelectorAll('.cv-ch').length, k:document.querySelector('.cv-k').textContent, seg:document.querySelectorAll('.cv-ho .an path:not(.mn)').length, li:document.querySelectorAll('.vrow').length, haut:document.querySelector('.cv-hero').getBoundingClientRect().top, plus:!!document.querySelector('.vc-plus:not([open]) [data-act="v-del-ask"], .vc-plus:not([open]) [data-act*="del"]'), lar:document.documentElement.scrollWidth}));
  if (!/pression/.test(C.h) || !/Commencer . fiche 1/.test(C.go) || C.ch !== 2 || C.k !== '' || C.seg !== 8 || C.li !== 8 || C.haut !== 0 || !C.plus || C.lar > 390) fail('page du cours : ' + JSON.stringify(C));
  await p.click('.cr-go'); await w(600); if (!/Le cours/.test(await J(() => document.querySelector('#view .back')?.textContent || ''))) fail('le plan ne propose pas de revenir au cours');
  await p.click('#view .back'); await w(700); if (await J(() => state.sub) !== 'video:c1') fail('retour du plan : ' + await J(() => state.sub));

  // 5. geste depuis le bord gauche : la page d'avant est dessous pendant le glissement, et rien ne rejoue ensuite
  await J(() => { go('ecole'); }); await w(300); await p.evaluate(() => document.querySelector('.cv-c[data-sub="video:c1"]').click()); await w(800);
  const E = await J(async () => { const el = document.getElementById('scroller'), T = x => new Touch({identifier:1, target:el, clientX:x, clientY:500}), f = (t, x) => el.dispatchEvent(new TouchEvent(t, {bubbles:true, cancelable:true, touches:t === 'touchend' ? [] : [T(x)], changedTouches:[T(x)]}));
    f('touchstart', 12); for (const x of [30, 70, 120, 200]) { await new Promise(r => setTimeout(r, 20)); f('touchmove', x); } const u = document.querySelector('.mv-under'), o = {u:!!u, txt:/Mes cours/.test(u?.textContent || ''), clip:u?.style.clipPath}; f('touchend', 200); await new Promise(r => setTimeout(r, 260)); o.sub = state.sub; o.fly = document.querySelectorAll('.mv-fly,.mv-pop').length; return o; }); await w(400);
  if (!E.u || !E.txt || !/inset/.test(E.clip) || E.sub !== null || E.fly || await restes()) fail('geste retour : ' + JSON.stringify(E));

  // 6. Le jour : la semaine, la séance en grand, un seul grand bouton ; un rond passé ouvre ce jour-là
  await tab('jour'); await w(700); try { await p.screenshot({path:OUT + 'jour.png'}); } catch {}
  const D = await J(() => { document.querySelector('.daybtn').click(); const n = document.querySelector('.rd-n'), r = n.getBoundingClientRect(); return {j:document.querySelectorAll('.jw button').length, auj:document.querySelectorAll('.jw .n').length, fut:document.querySelectorAll('.jw button:disabled').length, h:Math.min(...[...document.querySelectorAll('.jw button')].map(x => x.getBoundingClientRect().height)), cta:document.querySelectorAll('.btn.cta').length, dr:r.right, coupe:n.scrollWidth > n.clientWidth + 1, h2:[...document.querySelectorAll('#view h2')].map(x => x.textContent)}; });
  if (D.j !== 14 || D.auj !== 1 || D.fut !== 0 || D.h < 44 || D.cta !== 1 || D.dr > 390 || D.coupe || !D.h2.includes('Au programme') || !D.h2.includes('Ensuite')) fail('Le jour : ' + JSON.stringify(D));
  await p.evaluate(() => document.querySelector('.jw [data-v="2026-12-21"]').click()); await w(500); if (await J(() => state.day) !== '2026-12-21' && !/lundi/i.test(await J(() => document.querySelector('#view').textContent))) fail('un jour passé ne s\'ouvre pas');
  await J(() => { state.day = null; state.dayPick = false; go('jour'); });

  // 7. une série notée : le message est dans le chrono, « Annuler » marche, plus rien ne couvre la page
  const sid = await J(() => { const s = daySess(3).find(s => s.type === 'salle'); go('seances', s.id); return s.id; }); await w(500);
  const note = () => J(() => { const x = cs(), c = cur(), L = exsToday(x, c), i = L.findIndex(e => !exState(e, c).done), e = L[i]; state.draft[state.sel + ':' + e.k] = {kg:noLoad(e) ? null : 60, r:5}; logSet(i, 2); const c2 = cur(); return L.reduce((a, e) => a + (c2.sets[e.k] || []).filter(z => z?.done).length, 0); });
  if (await note() !== 1) fail('série non notée'); await w(300); try { await p.screenshot({path:OUT + 'serie.png'}); } catch {}
  const M = await J(() => ({say:document.querySelector('#timer').classList.contains('say'), t:document.querySelector('#timer').innerText, toast:!!document.querySelector('#toast')}));
  if (!M.say || !/Série 1 notée/.test(M.t) || !/Annuler/.test(M.t) || M.toast) fail('message d\'une série : ' + JSON.stringify(M));
  await p.click('.tundo'); await w(300); if (await J(() => Object.values(cur().sets).flat().filter(z => z?.done).length) !== 0) fail('« Annuler » ne retire pas la série');

  // 8. la dernière série : un segment de plus sur le cadran, la coche, les chiffres, et l'annulation possible
  await J(() => { const x = cs(), c = cur(); exsToday(x, c).forEach((e, j) => { const n = e.s || 3; c.sets[e.k] = Array.from({length:n}, (_, k) => ({kg:60, r:5, rir:2, done:true, t:Date.now() - 36e5 + (j * 6 + k) * 6e4})); }); const z = exsToday(x, c).pop(); c.sets[z.k].pop(); putLog(c); render(); });
  await note(); await w(1900); try { await p.screenshot({path:OUT + 'fin.png'}); } catch {}
  const Z = await J(() => { const f = document.querySelector('#fin'), q = x => f?.querySelectorAll(x).length; return {on:f?.classList.contains('on'), t:f?.innerText, lu:q('.an .lu'), ok:semWeek().ok, lune:+q('.rd-l') && +(f.querySelector('.rd-l').dataset.p) * semWeek().plan, avant:+f.querySelector('.rd-l').dataset.de, scene:q('.fin-oe .oe-p'), bas:f?.querySelector('[data-act="fin-undo"]')?.getBoundingClientRect().bottom, timer:document.querySelector('#timer').hidden}; });
  if (!Z.on || !/c'est fait/.test(Z.t) || !/Première séance de la semaine/.test(Z.t) || !/min/.test(Z.t) || Z.lu !== Z.ok || Z.ok !== 1 || Math.abs(Z.lune - Z.ok) > .01 || Z.avant !== 0 || Z.scene < 3 || Z.bas > 844 || !Z.timer) fail('fin de séance : ' + JSON.stringify(Z));
  await p.click('[data-act="fin-ok"]'); await w(500); if (await J(() => !!document.querySelector('.fin')) || !await J(() => !!document.querySelector('.finish'))) fail('« Continuer » ne rend pas la séance');
  await J(() => { const x = cs(), c = cur(), z = exsToday(x, c).pop(); c.sets[z.k].pop(); putLog(c); render(); }); const avant = await J(() => Object.values(cur().sets).flat().filter(z => z?.done).length); await note(); await w(1200); await p.click('[data-act="fin-undo"]'); await w(500);
  if (await J(() => Object.values(cur().sets).flat().filter(z => z?.done).length) !== avant || await J(() => !!document.querySelector('.fin'))) fail('annuler la dernière série');

  // 9. le Dojo : l'affiche ouvre la bonne fiche, un cours d'ami se regarde avant d'être pris
  await J(() => { P().vlast = {c2:3}; vkSet(fkey(vidOf('c2'), 3), {seen:today()}); go('ecole'); }); await w(600); try { await p.screenshot({path:OUT + 'dojo.png'}); } catch {}
  const K = await J(() => ({post:document.querySelector('.cv-post').dataset.sub, t:document.querySelector('.cv-post').innerText, first:document.querySelector('.cv-c').dataset.sub, n:document.querySelectorAll('.cv-c').length, h:[...document.querySelectorAll('.cd-entries button')].map(x => Math.round(x.getBoundingClientRect().height)), lar:document.documentElement.scrollWidth}));
  if (K.post !== 'fiche:c2:3' || !/Reprendre[\s\S]*Fiche 4 sur 7/.test(K.t) || K.first !== 'video:c2' || K.n < 4 || K.h.some(x => x < 44) || K.lar > 390) fail('Dojo : ' + JSON.stringify(K));
  if (!await J(() => { bibState.list = [{id:'zz', n:'Cours d\'un ami', a:'Quelqu\'un', nf:9, by:'Ami'}]; cvAmisFill(); const e = document.querySelector('[data-act="bib-see"]'); e?.click(); return !!e && /Prendre ce cours/.test(document.querySelector('#scrim')?.textContent || ''); })) fail('cours d\'un ami : pas d\'aperçu');
  await J(() => closeSheet(true)); if (await restes()) fail('fermeture immédiate'); await p.close();

  // 9 bis. sur PC, la plaque arrive à sa place, aux mêmes tailles
  { const q = await page({viewport:{width:1440, height:900}, isMobile:false, hasTouch:false}); await copie(q); await q.evaluate(() => go('ecole')); await q.waitForTimeout(500); const z = await q.evaluate(() => { document.querySelector('.cv-c').click(); return document.querySelectorAll('.mv-fly').length + pareil(); }); if (z !== '1') fail('PC, ouverture d\'un cours : ' + z); await q.waitForTimeout(900); if (await q.evaluate(() => document.querySelectorAll('.mv-fly,.mv-hid').length)) fail('PC : la plaque voyageuse reste'); await q.close(); }

  // 10. animations réduites : aucune page fantôme, aucune image qui voyage, la fin de séance s'affiche entière
  const q = await page({reducedMotion:'reduce'});
  const Q = await q.evaluate(() => { go('ecole'); const a = document.querySelectorAll('.mv-old').length; document.querySelector('.cv-c').click(); const b = document.querySelectorAll('.mv-old,.mv-fly').length; openSheet('<h2>Un</h2>'); closeSheet(); const c = document.querySelectorAll('.scrim-out').length; const s = daySess(3).find(s => s.type === 'salle'); finShow(s, [[42, 'min'], [6.5, 'tonnes']], null); const t = document.querySelector('.fin-n').innerText; finHide(); return {a, b, c, t, f:document.querySelectorAll('.fin').length}; });
  if (Q.a || Q.b || Q.c || Q.f || !/42/.test(Q.t) || !/6,5/.test(Q.t)) fail('animations réduites : ' + JSON.stringify(Q));
  console.log(CS, errs.length ? errs.join('\n') : 'OK'); process.exitCode = errs.length ? 1 : 0; await b.close();
})().catch(e => { console.error(e); process.exit(1); });
