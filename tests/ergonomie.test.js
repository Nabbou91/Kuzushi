// Ergonomie (2.44) : cibles de 44 px, retour au toucher, feuille tirée vers le bas, retour par le bord gauche (app installée),
// sommeil entièrement visible, ligne d'aliment touchable, fiche : contenu d'abord, puis « Où tu en es »
const { chromium, devices } = require('./pw');
const CS = process.env.CS || 'light', OUT = __dirname + '/shots/' + CS + '-G';
const DORIAN = require('./fixtures/dorian-course.json');
const v1 = {v:1, logs:{}, prof:{age:24, height:173, startW:71.4, blockStart:"2026-11-23", weights:{}, courses:[DORIAN]}, meta:{onboarded:true, hideInstall:true}};
(async () => {
  const b = await chromium.launch(), errs = [], fail = m => errs.push('FAIL ' + m);
  const mk = async standalone => {
    const ctx = await b.newContext({ ...devices['iPhone 13'], viewport:{width:390,height:844}, deviceScaleFactor:1, colorScheme:CS, serviceWorkers:'block', timezoneId:'Europe/Paris', reducedMotion:'reduce' });
    await ctx.addInitScript(`sessionStorage.setItem('kz-intro','1'); if (!sessionStorage.getItem('i')) { sessionStorage.setItem('i','1'); localStorage.setItem('kuzushi.v1', ${JSON.stringify(JSON.stringify(v1))}); }`);
    if (standalone) await ctx.addInitScript(`Object.defineProperty(navigator, 'standalone', {get:() => true});`);
    const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
    await p.goto((process.env.BASE || 'http://localhost:8791') + '/'); await p.waitForTimeout(600);
    await p.evaluate(() => { if (typeof BGX !== 'undefined') BGX.hold = true; });
    return p;
  };
  /* Un doigt qui glisse d'un point à un autre, en touches réelles (touchstart, touchmove, touchend) */
  const drag = (p, x0, y0, x1, y1, steps = 8, ms = 12) => p.evaluate(async ([x0, y0, x1, y1, steps, ms]) => {
    const el = document.elementFromPoint(x0, y0), T = (x, y) => new Touch({identifier:7, target:el, clientX:x, clientY:y});
    el.dispatchEvent(new TouchEvent('touchstart', {bubbles:true, touches:[T(x0, y0)], changedTouches:[T(x0, y0)]}));
    for (let i = 1; i <= steps; i++) { const x = x0 + (x1 - x0) * i / steps, y = y0 + (y1 - y0) * i / steps; await new Promise(r => setTimeout(r, ms)); el.dispatchEvent(new TouchEvent('touchmove', {bubbles:true, touches:[T(x, y)], changedTouches:[T(x, y)]})); }
    el.dispatchEvent(new TouchEvent('touchend', {bubbles:true, touches:[], changedTouches:[T(x1, y1)]}));
  }, [x0, y0, x1, y1, steps, ms]);
  const ov = async (p, n) => { const sw = await p.evaluate(() => document.documentElement.scrollWidth); if (sw > 390) fail('débordement ' + n); };

  const p = await mk(true);
  await p.evaluate(() => { P().jourHide = []; persist(); state.ckEdit = true; render(); }); await p.waitForTimeout(150);
  // Aujourd'hui : les neuf durées de sommeil tiennent sur une ligne (2.50), 44 px, de la même largeur que la forme
  const ck = await p.evaluate(() => { const card = document.querySelector('.ck-grid').closest('.card').getBoundingClientRect();
    const S = [...document.querySelectorAll('[data-f="sleepH"]')].map(b => b.getBoundingClientRect()), F = [...document.querySelectorAll('[data-f="forme"]')].map(b => b.getBoundingClientRect());
    return {n:S.length, inside:S.every(r => r.left >= card.left && r.right <= card.right + .5), h:Math.min(...S.map(r => r.height), ...F.map(r => r.height)), line:S.every(r => Math.abs(r.top - S[0].top) < 1), col:Math.abs(S[0].left - F[0].left) < 1 && Math.abs(S[8].right - F[4].right) < 1}; });
  console.log('sommeil', JSON.stringify(ck)); if (ck.n !== 9 || !ck.inside || ck.h < 44 || !ck.line || !ck.col) fail('sommeil : tout visible sur une ligne, 44 px, aligné sur la forme');
  await p.locator('.ck-grid').first().screenshot({path:OUT + '0-matin.png'});
  // cibles : contrôles segmentés, puces et boutons ronds de l'écran Profil › Mon profil
  await p.evaluate(() => go('profil', 'entrainement')); await p.waitForTimeout(300); await ov(p, 'niveau, horaires');
  const sz = await p.evaluate(() => ({seg:Math.min(...[...document.querySelectorAll('.seg button')].map(b => b.getBoundingClientRect().height)), chip:Math.min(...[...document.querySelectorAll('.chip:not(.static)')].map(b => b.getBoundingClientRect().height)),
    t:[...document.querySelectorAll('[data-act="pf-classStart"],[data-act="pf-nClassEnd"]')].map(b => Math.round(b.getBoundingClientRect().height))}));
  console.log('tailles', JSON.stringify(sz)); if (sz.t.length < 10 || sz.seg < 44 || sz.chip < 40) fail('cibles trop petites');
  if (sz.t.some(h => h > 46)) fail('heure coupée sur deux lignes');
  // retour au toucher : allumé après un instant, éteint dès que le doigt glisse (défilement)
  await p.evaluate(() => go('profil')); await p.waitForTimeout(300);
  const pr = await p.evaluate(async () => { const el = document.querySelector('.li'), r = el.getBoundingClientRect(), T = (x, y) => new Touch({identifier:3, target:el, clientX:x, clientY:y});
    el.dispatchEvent(new TouchEvent('touchstart', {bubbles:true, touches:[T(r.left + 40, r.top + 20)], changedTouches:[T(r.left + 40, r.top + 20)]}));
    const a = el.classList.contains('prs'); await new Promise(o => setTimeout(o, 120)); const on = el.classList.contains('prs'), bg = getComputedStyle(el).backgroundImage;
    el.dispatchEvent(new TouchEvent('touchmove', {bubbles:true, touches:[T(r.left + 40, r.top + 45)], changedTouches:[T(r.left + 40, r.top + 45)]}));
    const off = !el.classList.contains('prs'); el.dispatchEvent(new TouchEvent('touchend', {bubbles:true, touches:[], changedTouches:[T(r.left + 40, r.top + 45)]}));
    return {a, on, bg:bg !== 'none', off}; });
  console.log('appui', JSON.stringify(pr)); if (pr.a || !pr.on || !pr.bg || !pr.off) fail('retour au toucher');
  // retour par le bord gauche (app installée) : Profil › Mon profil → Profil ; un petit geste ne fait rien
  await p.evaluate(() => go('profil', 'moi')); await p.waitForTimeout(300);
  await drag(p, 6, 420, 50, 424); await p.waitForTimeout(400);
  if (await p.evaluate(() => state.sub) !== 'moi') fail('petit geste : retour inattendu');
  await drag(p, 6, 420, 230, 426); await p.waitForTimeout(500);
  const back = await p.evaluate(() => ({sub:state.sub, tf:document.getElementById('view').style.transform}));
  console.log('bord gauche', JSON.stringify(back)); if (back.sub !== null || back.tf) fail('retour par le bord gauche');
  // l'aide : accessible depuis Profil, une question à la fois
  await p.evaluate(() => go('profil')); await p.waitForTimeout(200);
  await p.click('[data-act="go"][data-sub="guide"]'); await p.waitForTimeout(300);
  const guide = await p.evaluate(() => document.querySelector('#view').textContent);
  if (!/Aide/.test(guide) || !/Installer l'app/.test(guide) || !/Bibliothèque/.test(guide) || !/Sauvegarde/.test(guide)) fail('aide absente');
  await p.click('.ai-l summary >> nth=2'); if (await p.locator('.ai-l details[open]').count() !== 1) fail('aide : la question ne s\'ouvre pas'); await ov(p, 'guide');
  // le bord gauche part d'une ligne qu'on peut glisser pour supprimer (douleurs) : le retour passe quand même, rien n'est supprimé
  await p.evaluate(() => { (DB.pains ||= []).push({id:"pain-t", zone:"genou", side:"gauche", start:today(), end:null, lv:{[today()]:3}}); persist(); go('profil'); go('profil', 'corps'); }); await p.waitForTimeout(400);
  const rowY = await p.evaluate(() => { const r = document.querySelector('.sw .li').getBoundingClientRect(); return r.top + r.height / 2; });
  if (!await p.evaluate(y => !!document.elementFromPoint(20, y).closest('.sw'), rowY)) fail('la ligne ne touche pas le bord');
  await drag(p, 20, rowY, 240, rowY + 4); await p.waitForTimeout(500);
  const pn = await p.evaluate(() => ({sub:state.sub, n:DB.pains.length}));
  console.log('bord gauche sur une ligne', JSON.stringify(pn)); if (pn.sub !== null || pn.n !== 1) fail('retour depuis une ligne glissable');
  // une fiche : retour au cours ; glisser au milieu de l'écran ne revient pas en arrière
  await p.evaluate(() => { go('ecole', 'video:olivarez-outside'); go('ecole', 'fiche:olivarez-outside:2'); }); await p.waitForTimeout(400);
  await drag(p, 200, 420, 380, 426); await p.waitForTimeout(400);
  /* 2.96 : glisser sur le côté d'une fiche passe à la fiche voisine ; on reste dans les fiches du cours, pas de retour */
  const sb = await p.evaluate(() => state.sub); if (!/^fiche:olivarez-outside:/.test(sb || '')) fail('glisser hors du bord : retour inattendu ' + sb);
  await p.evaluate(() => { go('ecole', 'video:olivarez-outside'); go('ecole', 'fiche:olivarez-outside:2'); }); await p.waitForTimeout(300);
  // fiche : le contenu d'abord, puis « Où tu en es » et la note ; la vidéo absente tient sur une ligne
  const fk = await p.evaluate(() => { const H = [...document.querySelectorAll('.fs > h2, .fk-notes > summary')].map(h => /note/i.test(h.textContent) && h.tagName === 'SUMMARY' ? 'Ma note' : h.textContent); const mini = document.querySelector('.vloc-mini'); return {H, mini:mini ? Math.round(mini.getBoundingClientRect().height) : 0, file:!!document.querySelector('.vloc-mini input[data-vfile]')}; });
  console.log('fiche', JSON.stringify(fk));
  if (fk.H[0] !== 'Objectif' || fk.H.includes('Où tu en es')) fail('ordre de la fiche');
  // 2.124.1 : fiche réduite : le statut sous le contenu, tout le reste rangé dans « Plus »
  const MIN = await p.evaluate(() => { const c = document.querySelector('.fk-card'), st = document.getElementById('fk-me'), pl = document.querySelector('details.fk-plus');
    return {after:!!(c && st && c.compareDocumentPosition(st) & 4), plus:!!pl && !pl.open, inPlus:['[data-act="qz-fiche"]', '[data-act="dg-fiche"]', '#fk-note', '.fk-more', '[data-act="fk-rm"]'].every(q => !document.querySelector(q) || document.querySelector(q).closest('details.fk-plus')),
      band:!!document.getElementById('fkenav'), eyebrow:!!document.querySelector('#view .eyebrow') }; });
  if (!MIN.after || !MIN.plus || !MIN.inPlus || MIN.band || MIN.eyebrow) fail('fiche réduite : ' + JSON.stringify(MIN));
  if (!fk.mini || fk.mini > 110 || !fk.file) fail('carte vidéo compacte');
  await drag(p, 6, 420, 230, 426); await p.waitForTimeout(500);
  if (await p.evaluate(() => state.sub) !== 'video:olivarez-outside') fail('retour de la fiche au cours');
  // feuille : tirée vers le bas, elle se ferme ; un petit geste la laisse
  await p.evaluate(() => courseAddSheet()); await p.waitForTimeout(400);
  let g = await p.locator('.sheet .grab').boundingBox();
  await drag(p, 195, g.y + 30, 195, g.y + 60); await p.waitForTimeout(400);
  if (!await p.locator('#scrim').count()) fail('petit geste : feuille fermée');
  if (await p.evaluate(() => document.querySelector('.sheet').style.transform)) fail('feuille pas revenue en place');
  g = await p.locator('.sheet .grab').boundingBox();
  await drag(p, 195, g.y + 30, 195, g.y + 260); await p.waitForTimeout(500);
  if (await p.locator('#scrim').count()) fail('feuille tirée vers le bas : pas fermée');
  // feuille défilée : glisser vers le bas fait défiler, ne ferme pas
  await p.evaluate(() => openSheet('<h2>Longue</h2>' + '<p>ligne</p>'.repeat(80))); await p.waitForTimeout(300);
  await p.evaluate(() => { document.querySelector('.sheet').scrollTop = 300; });
  await drag(p, 195, 500, 195, 760); await p.waitForTimeout(400);
  if (!await p.locator('#scrim').count()) fail('feuille défilée fermée par erreur');
  await p.evaluate(() => closeSheet());
  // Séance : un seul bouton principal, les réglages repliés mais dits, une rangée par réglage une fois ouverts
  await p.evaluate(() => go('seances', 'puissance')); await p.waitForTimeout(400); await ov(p, 'séance');
  const S0 = await p.evaluate(() => ({cta:document.querySelectorAll('#view .btn.cta').length, open:document.querySelector('.sl-set').open, dit:document.querySelector('.sl-set summary').innerText, ex:document.querySelector('#ex0').getBoundingClientRect().top}));
  if (S0.cta !== 1 || S0.open || !/Séance complète · forme normale/.test(S0.dit) || S0.ex > 500) /* 4.1 : l'œuvre de la séance prend 90 px en haut ; le premier exercice reste au-dessus du milieu de l'écran, les suivants se voient */ fail('haut de la séance ' + JSON.stringify(S0));
  await p.click('.sl-set summary'); await p.waitForTimeout(150);
  const rows = await p.evaluate(() => [...document.querySelectorAll('.sl-set .seg')].map(s => new Set([...s.children].map(b => Math.round(b.getBoundingClientRect().top))).size));
  console.log('rangées de réglages', JSON.stringify(rows)); if (rows.join() !== '1,1,1') fail('réglages de séance');
  await p.screenshot({path:OUT + '1-seance.png'});
  // École : « Ajouter » est un vrai bouton, « Mes techniques » une ligne
  await p.evaluate(() => go('ecole')); await p.waitForTimeout(300); await ov(p, 'école');
  const ec = await p.evaluate(() => { const bb = document.querySelector('#ec-amis [data-sub="biblio"]'); return {add:Math.round(document.querySelector('header.top [data-act="c-add"]').getBoundingClientRect().height), biblio:!!bb, top:!!bb && bb.getBoundingClientRect().top > document.querySelector('.cv-row').getBoundingClientRect().bottom, jeu:!!document.querySelector('#view .li[data-tab="jeu"]')}; });
  if (ec.add < 40 || !ec.biblio || !ec.top || ec.jeu) fail('école ' + JSON.stringify(ec));
  // Récupération › Séries de la semaine et Profil › Muscles prioritaires : plus de gainage
  await p.evaluate(() => { go('jour', 'yagura'); state.coV = 'series'; render(); }); await p.waitForTimeout(400);
  const yg = await p.evaluate(() => { state.coV = null; const M = [...new Set([...document.querySelectorAll('.co-g [data-m]')].map(e => e.dataset.m))]; return {n:M.length, g:M.includes('gainage')}; });
  await p.evaluate(() => go('profil', 'entrainement')); await p.waitForTimeout(300);
  const gp = await p.evaluate(() => !!document.querySelector('[data-act="mus-prio"][data-v="gainage"]'));
  console.log('séries par muscle', JSON.stringify(yg), 'priorité gainage', gp); if (yg.n !== 10 || yg.g || gp) fail('gainage encore là');
  // Safari (pas installée) : le bord gauche appartient au navigateur, l'app ne fait rien
  const q = await mk(false);
  await q.evaluate(() => go('profil', 'moi')); await q.waitForTimeout(300);
  await drag(q, 6, 420, 230, 426); await q.waitForTimeout(500);
  if (await q.evaluate(() => state.sub) !== 'moi') fail('Safari : geste du navigateur intercepté');
  console.log(errs.length ? errs.join('\n') : 'OK');
  await b.close(); process.exitCode = errs.length ? 1 : 0;
})();
