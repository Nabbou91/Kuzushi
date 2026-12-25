// 2.147 — le singe : chaque bouton de chaque page est touché une fois, en repartant à chaque fois du même état. Aucun ne doit planter, vider
// l'écran ni le faire déborder. Avant ça, deux contrôles sur le texte du code : une action écrite dans un bouton est bien reliée à quelque chose,
// et aucune n'a deux « case » (le deuxième ne sert jamais : c'est ce qui avait cassé « Créer la séance » de tapis de la 2.107 à la 2.146).
const {chromium, devices} = require('./pw'), fs = require('fs'), path = require('path');
const CS = process.env.CS || 'light', R = path.join(__dirname, '..'), errs = [], fail = m => { errs.push(m); console.log('FAIL', m); };
const DORIAN = require('./fixtures/dorian-course.json'), ONLY = (process.env.P || '').split(',').filter(Boolean);

/* ---------- le texte du code ---------- */
const src = fs.readFileSync(R + '/index.html', 'utf8').match(/src="([\w-]+\.js)\?/g).map(x => x.slice(5, -1)).filter(f => f !== 'pdffont.js').map(f => [f, fs.readFileSync(path.join(R, f), 'utf8')]);
const tout = src.map(x => x[1]).join('\n'), noms = [...new Set([...tout.matchAll(/data-act="([a-z][\w-]*)"/g)].map(m => m[1]))], reste = tout.replace(/data-act="[^"]*"/g, '');
const seuls = noms.filter(n => !n.startsWith('pf-') && !reste.includes(`"${n}"`)); if (noms.length < 300 || seuls.length) fail('bouton relié à rien : ' + seuls.join(', ') + ' (' + noms.length + ' actions)');
src.forEach(([f, t]) => { /* les « case » d'un même switch ont la même indentation */
  t.split(/\bswitch\s*\(/).slice(1).forEach(b => { const ind = (b.match(/\n( +)case "/) || [])[1]; if (!ind) return; const L = []; for (const l of b.split('\n').slice(1)) { if (l.startsWith(ind + 'case "')) L.push(...[...l.matchAll(/case "([^"]+)":/g)].map(m => m[1])); else if (l.trim() && l.search(/\S/) < ind.length) break; }
    const D = L.filter((x, i) => L.indexOf(x) !== i); if (D.length) fail(f + ' : deux « case » pour ' + D.join(', ')); }); });

/* ---------- toucher ---------- */
const PAGES = [['jour'], ['jour', 'yagura'], ['jour', 'bilan'], ['seances'], ['seances', 'semaine'], ['seances', 'perso'], ['seances', 'SALLE'], ['seances', 'SALLE', `state.mode = 'edit'; render()`], ['seances', 'SALLE', `diOpen('SALLE')`], ['seances', 'TAPIS'], ['seances', 'CARDIO'], ['seances', 'mob'],
  ['progres'], ['progres', 'm:squat-high-bar'], ['jeu'], ['ecole'], ['ecole', 'video:C0'], ['ecole', 'fiche:C0:3'], ['ecole', 'carte:C0'], ['ecole', 'revision'], ['ecole', null, `cardsStart('course', VIDEOS[0].id)`], ['ecole', 'biblio'], ['ecole', 'import'], ['ecole', 'analyse'], ['ecole', 'edit:C0:3'], ['nutrition'],
  ['profil'], ['profil', 'moi'], ['profil', 'entrainement'], ['profil', 'app'], ['profil', 'comp'], ['profil', 'comp', `P().comp = addDays(today(), 5); P().compClass = 72; render()`], ['profil', 'jourj', `P().comp = today(); render()`], ['profil', 'fond'], ['profil', 'rappels'], ['profil', 'corps'], ['profil', 'donnees'], ['profil', 'pc'], ['profil', 'fiches-claude'], ['profil', 'installer'], ['profil', 'guide']];
const SAUTE = /^(upd-|bk-now|export|csv|share)/; /* téléchargements et mises à jour */
(async () => {
  const b = await chromium.launch(), ctx = await b.newContext({...devices['iPhone 13'], viewport:{width:390, height:844}, deviceScaleFactor:1, colorScheme:CS, serviceWorkers:'block', timezoneId:'Europe/Paris', reducedMotion:'reduce', acceptDownloads:true});
  await ctx.route(/raw\.githubusercontent|api\.github|ytimg|googleapis|youtube|bilibili/, r => r.abort()); await ctx.clock.setSystemTime(new Date('2026-12-23T17:00:00+01:00'));
  const v1 = {v:1, logs:{}, prof:{name:'Léa', age:24, height:173, startW:71.4, blockStart:'2026-11-23', weights:{}, courses:[DORIAN]}, meta:{onboarded:true, hideInstall:true}};
  await ctx.addInitScript(`Object.defineProperty(navigator, 'standalone', {get:() => true}); sessionStorage.setItem('kz-intro', '1'); if (!sessionStorage.getItem('i')) { sessionStorage.setItem('i', '1'); localStorage.setItem('kuzushi.v1', ${JSON.stringify(JSON.stringify(v1))}); }
    window.open = () => null; window.print = () => {}; window.confirm = () => false; window.alert = () => {}; window.prompt = () => null; navigator.share = async () => { const e = new Error('annulé'); e.name = 'AbortError'; throw e; };`);
  const p = await ctx.newPage(); let ici = '', t0 = Date.now(), n = 0; p.setDefaultTimeout(8000); p.on('dialog', d => d.dismiss().catch(() => {}));
  p.on('pageerror', e => fail(`${ici} : ${e.message} ${(e.stack || '').split('\n')[1]?.trim().slice(0, 90) || ''}`)); p.on('console', m => { if (m.type() === 'error' && !/Failed to load resource|ERR_FAILED/.test(m.text())) fail(`${ici} : ${m.text()}`); });
  await p.goto((process.env.BASE || 'http://localhost:8791') + '/'); await p.waitForFunction(() => typeof DB !== 'undefined' && typeof onClick === 'function' && VIDEOS.length); await p.waitForTimeout(500);
  await p.evaluate(async () => {
    /* six semaines d'entraînement, un cours commencé, des pesées */
    const T = today(); for (let i = 42; i >= 1; i--) { const d = addDays(T, -i); daySess(pd(d).getDay()).forEach((s, j) => { if ((i * 7 + j) % 6 === 0) return; const l = {kind:s.id, date:d, savedAt:+pd(d) + 72e6, done:true}; if (s.type === 'salle') { l.sets = {}; s.ex.forEach(e => { l.sets[e.k] = Array.from({length:e.s}, (_, q) => ({kg:noLoad(e) ? null : 40 + (42 - i) / 7 * 2.5, r:e.r[0], rir:e.rir[0], done:true, t:+pd(d) + 432e5 + q * 12e4})); }); } else if (s.type !== 'mobilite') { l.minutes = s.dur; l.rpe = 6; } DB.logs[d + '_' + s.id] = l; }); if (i % 3) P().weights[d] = 72 + (42 - i) * .02; }
    const v = VIDEOS[0]; v.ch.forEach((c, i) => { if (i < 12) vkSet(fkey(v, i), {seen:addDays(T, -9), st:i < 5 ? 'maitrise' : 'cours', stAt:addDays(T, -9), h:[[addDays(T, -9), 'cours']], sr:{due:addDays(T, i % 3 - 1), iv:3, n:1, last:addDays(T, -4), g:1}}); }); P().vlast = {[v.id]:4}; DB.meta.vu = T; DB.meta.matLast = null; ygState.memo = null; vSync(); persist(); flush(); await new Promise(r => setTimeout(r, 200));
    const S0 = JSON.stringify(DB), ST = JSON.stringify(state), id = {C0:v.id, SALLE:sessions('salle')[0].id, TAPIS:sessions('combat')[0].id, CARDIO:sessions('cardio')[0]?.id}, met = x => x && x.replace(/C0|SALLE|TAPIS|CARDIO/g, k => id[k]);
    window.__pose = (tab, sub, js) => { closeSheet(true); document.querySelectorAll('.scrim-out,.mv-old,#toast').forEach(x => x.remove()); if (run) { try { runClose(true); } catch {} run = null; document.getElementById('runner')?.remove(); document.body.classList.remove('run-on'); } document.getElementById('fin')?.remove(); if (timer.end) { try { stopTimer(); } catch {} }
      DB = normalize(JSON.parse(S0)); const z = JSON.parse(ST); Object.keys(state).forEach(k => { if (!(k in z)) delete state[k]; }); Object.assign(state, z); vSync(); ygState.memo = null; ['kuzushi.direct', 'kuzushi.run', 'kuzushi.gemjob', 'kuzushi.gemq'].forEach(k => localStorage.removeItem(k)); go(tab, met(sub) || null); if (js) (0, eval)(met(js)); };
    window.__act = () => [...document.querySelectorAll('#view [data-act]')].filter(e => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(e).visibility !== 'hidden' && !e.disabled; });
  });
  for (const [tab, sub, js] of PAGES) {
    ici = [tab, sub, js && js.slice(0, 30)].filter(Boolean).join(' › '); if (ONLY.length && !ONLY.some(x => ici.includes(x))) continue;
    await p.evaluate(z => __pose(...z), [tab, sub, js]); await p.waitForTimeout(40);
    /* une fois chaque action de la page */
    const L = await p.evaluate(() => { const vu = new Set(); return __act().map((e, i) => [i, e.dataset.act]).filter(([, a]) => !vu.has(a) && vu.add(a)); }); if (!L.length && sub !== 'installer') fail(ici + ' : aucun bouton');
    for (const [i, a] of L) { if (SAUTE.test(a)) continue; n++; const page = ici; ici = page + ' › ' + a;
      const r = await p.evaluate(async ([z, i]) => { __pose(...z); const e = __act()[i]; if (!e) return null; e.click ? e.click() : e.dispatchEvent(new MouseEvent('click', {bubbles:true, cancelable:true})); await new Promise(ok => setTimeout(ok, 40)); return {vide:!document.querySelector('#view').textContent.trim() && !document.querySelector('#runner'), w:document.documentElement.scrollWidth}; }, [[tab, sub, js], i]).catch(e => ({err:e.message.split('\n')[0]}));
      if (r?.err) fail(ici + ' : ' + r.err); else if (r?.vide) fail(ici + ' : écran vide'); else if (r?.w > 390) fail(ici + ' : déborde ' + r.w); ici = page; }
  }
  if (!ONLY.length && n < 200) fail('seulement ' + n + ' boutons touchés'); console.log(`${n} boutons, ${Math.round((Date.now() - t0) / 1000)} s`); console.log(errs.length ? 'errors ' + JSON.stringify(errs) : 'OK'); process.exitCode = errs.length ? 1 : 0; await b.close();
})().catch(e => { console.log('errors', JSON.stringify(errs), e.stack.slice(0, 900)); process.exit(1); });
