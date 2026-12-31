// 5.0 : les affiches en plans (anime.js, plans.js). Elles viennent du site de l'app, chiffrées (heros/), celle de la page ouverte d'abord ; elles se
// gardent, et marchent sans réseau. La toile vit quand on la touche et s'arrête quand on lit. Ici les images sont inventées : les vraies sont
// protégées. Avant de changer le vrai paquet : ANIME=../kuzushi-fiches/anime CS=dark node tests/plans.test.js
const { ouvrir } = require('./plans-monde'), fs = require('fs'), path = require('path');
(async () => {
  const {fail, nF, monde, bilan, P0, nuit, OUT, VRAI} = await ouvrir();
  const n = nuit ? 'n' : 'j', cles = M => M.J(async () => (await (await caches.open(ANC)).keys()).length);

  // 1. l'affiche de la page d'abord, puis tout le reste, chacune une fois ; la page prend ses couleurs
  { const M = await monde({gl:1, vif:1, libre:1}), {J, p, w} = M; await M.pret(); await M.vu(); const k = await J(() => document.querySelector('.pl')?.dataset.k), f = Object.values(P0.o.plans[k]?.f || {});
    if (!k || !f.every(x => M.G.vu.indexOf(x) > 0 && M.G.vu.indexOf(x) <= f.length + 1)) fail(`l'affiche de la page n'arrive pas la première : ${M.G.vu.slice(0, 6)}`);
    await p.waitForFunction(() => !ANI.trou && !ANI.job, null, {timeout:20000}); if (await cles(M) !== nF || M.G.vu.length !== nF + 1 || new Set(M.G.vu).size !== nF + 1) fail(`tout n'est pas là une seule fois : ${await cles(M)} gardées, ${M.G.vu.length} demandes pour ${nF}`);
    const C = await J(() => [document.documentElement.dataset.ani, getComputedStyle(document.body).getPropertyValue('--haut').trim(), document.querySelector('meta[name="theme-color"]').content]); if (C[0] !== `p-${k}-${n}` || C[1] !== P0.o.plans[k][nuit ? 'pn' : 'pj'][1] || C[2] !== C[1]) fail('les couleurs de la page ' + C);

    // 2. la toile prend le relais des images, bouge, puis s'arrête d'elle-même ; un geste la réveille
    await p.waitForFunction(() => document.querySelector('.pl.gl .pl-c'), null, {timeout:9000}).catch(() => fail('la toile ne vient pas'));
    const R = await J(async () => { const t = ms => new Promise(r => setTimeout(r, ms)), tourne = () => PLN.raf !== 0; PLN.vif = 0; const a = tourne(); for (let i = 0; i < 200 && tourne(); i++) await t(150); const b = tourne(), x0 = PLN.inc.x; dispatchEvent(new PointerEvent('pointermove', {clientX:20, clientY:90})); await t(600); return {a, b, c:tourne(), dx:Math.abs(PLN.inc.x - x0), err:PLN.gl.getError(), mot:document.querySelector('#view .mot').style.transform}; });
    if (!R.a || R.b || !R.c || R.dx < .05 || R.err || !/translate3d/.test(R.mot)) fail('la vie de la scène ' + JSON.stringify(R));
    // la page qui s'en va emporte une photo, la toile suit la nouvelle
    const V = await J(async () => { go('seances'); const o = document.querySelector('.mv-old .pl .pl-c'), x = o && o !== PLN.cv && o.getContext('2d').getImageData(o.width / 2 | 0, o.height / 3 | 0, 1, 1).data[3]; await new Promise(r => setTimeout(r, 900)); return [x, document.querySelectorAll('.pl').length, view().contains(PLN.cv)]; }); if (V[0] !== 255 || V[1] !== 1 || !V[2]) fail('changer de page ' + V);
    // 5.0.1 : en défilant, l'image se dissout sous l'heure au lieu d'être coupée net, et tirer la page l'agrandit sans découvrir de bande
    const Q = await J(async () => { PLN.vif = 0; scroller().scrollTop = 160; await new Promise(r => setTimeout(r, 400)); plDessine(); const c = document.createElement('canvas'), k = PLN.cv; c.width = k.width; c.height = k.height; const x = c.getContext('2d'); x.drawImage(k, 0, 0); const a = y => x.getImageData(c.width / 2 | 0, Math.round(y * PLN.D), 1, 1).data[3], r = [a(160), a(200), a(330)]; scroller().scrollTop = 0; await new Promise(r => setTimeout(r, 200)); return r; }); if (Q[0] > 12 || Q[1] <= Q[0] || Q[1] >= Q[2] || Q[2] < 250) fail('le haut de l\'image en défilant ' + Q);
    // deux pages qui portent la même affiche : elle est bien sur la nouvelle
    const D = await J(async k => { ANI.f = k; go('jour'); go('seances'); go('jeu'); await new Promise(r => setTimeout(r, 500)); const v = !!document.querySelector('#view .pl'); ANI.f = null; return v; }, k); if (!D) fail("la même affiche sur deux pages de suite n'est que sur la première");
    // la carte graphique lâche : les images reprennent
    const P = await J(async () => { PLN.gl.getExtension('WEBGL_lose_context').loseContext(); await new Promise(r => setTimeout(r, 300)); const e = document.querySelector('#view .pl'); return [e.classList.contains('gl'), getComputedStyle(e.querySelector('.pl-i')).visibility, [...e.querySelectorAll('img')].every(i => i.naturalWidth)]; }); if (P[0] || P[1] !== 'visible' || !P[2]) fail('contexte perdu ' + P);
    // 3. sans réseau, tout reste
    await M.ctx.setOffline(true); const H = await J(async () => { ANI.u = {}; ANI.k = {}; const o = []; for (const t of ['jour', 'ecole', 'nutrition']) { go(t); await new Promise(r => setTimeout(r, 350)); o.push([...document.querySelectorAll('#view .pl img')].every(i => i.naturalWidth)); } return o; }); if (H.includes(false)) fail('hors ligne ' + H); await M.fin(); }

  // 4. le site ne répond pas : la page est la même, sans image ; coupé en route, on reprend où on en était
  { const M = await monde({sans:1}); await M.w(500); const r = await M.J(() => [aniOn(), !!document.querySelector('.pl'), document.querySelector('.mot').getBoundingClientRect().height > 40, !!document.querySelector('.hs-go')]); if (r.join() !== 'false,false,true,true') fail('sans images ' + r); await M.p.screenshot({path:OUT + '-sans.png'}); await M.fin();
    const G = {ko:new Set(['h3'])}, N = await monde({G}); await N.pret(); await N.p.waitForFunction(() => !ANI.job, null, {timeout:20000}); const a = [await cles(N), await N.J(() => !!ANI.trou && JSON.parse(localStorage.getItem(ANK)).reste)]; N.G.ko.clear(); N.G.vu.length = 0; await N.J(() => aniSuite()); const b = [await cles(N), await N.J(() => ANI.trou)]; if (P0.o.files.h3 && (a.join() !== `${nF - 1},1` || b.join() !== `${nF},false` || N.G.vu.join() !== 'pack,h3')) fail(`reprendre : ${a} puis ${b}, demandé ${N.G.vu}`);
    // 5. une image change : elle seule se reprend, l'ancienne s'en va
    const o = JSON.parse(JSON.stringify(P0.o)), f = Object.keys(o.files)[0]; o.v = '2'; o.files[f][0] = o.files[f][0].replace(/^./, c => c === 'a' ? 'b' : 'a'); N.G.P = {F:P0.F, o}; N.G.vu.length = 0; await N.J(() => aniSuite(true)); await N.p.waitForFunction(() => !ANI.job); if (N.G.vu.sort().join() !== [f, 'pack'].sort().join() || await cles(N) !== nF || await N.J(() => ANI.m.v) !== '2') fail(`mise à jour : ${N.G.vu}, ${await cles(N)}`);
    // 6. un paquet hostile : aucun texte ne devient du code, une couleur n'est qu'une couleur, un paquet incomplet est refusé
    const h = JSON.parse(JSON.stringify(P0.o)), K = Object.keys(h.plans); h.v = 'mal'; for (const k of K) { h.plans[k].n = '<img src=x onerror="window.PIRATE=1">'; h.plans[k].nu = ['a', 1, 1]; } h.plans[K[0]].o = 'red;background:url(x)'; const L = await N.J(h => { const m = aniLit(h); if (!m) return null; ANI.m = m; go('profil', 'oeuvres'); return [Object.keys(m.plans).length, Object.values(m.plans).some(c => c.nu)]; }, h); await N.w(200);
    if (!L || L[0] !== K.length - 1 || L[1] || await N.J(() => window.PIRATE)) fail('paquet hostile ' + L); const T = await N.J(o => [{...o, tours:{...o.tours, fin:[]}}, {...o, plans:null}, {...o, heros:{}}, {v:'3'}, null].map(aniLit), P0.o); if (T.some(Boolean)) fail('un paquet incomplet est accepté'); await N.fin(); }

  // 7. « Uni » les enlève, « Les affiches » les ramènent ; un jour passé et une page qu'on étudie n'en ont pas
  { const M = await monde(), {J} = M; await M.pret(); const r = await J(() => { const o = [], v = () => !!document.querySelector('#view .pl'); bgSave({...bgPrefs(), id:'aucun'}); bgMount(); render(); o.push(v()); bgSave({...bgPrefs(), id:'oeuvres'}); bgMount(); render(); o.push(v()); state.day = addDays(today(), -1); render(); o.push(v()); state.day = null; for (const s of ['video:c-a', 'fiche:c-a:0']) { go('ecole', s); o.push(v()); } cardsStart('tout'); o.push(v()); go('jeu'); state.crf = 'c-a'; render(); o.push(v()); state.crf = null; return o; }); if (r.join() !== 'false,true,false,false,false,false,false') fail('où elles sont ' + r);
    // un jour l'une, un jour l'autre, et jamais la même tous les lundis
    const T = await J(() => { const t = Array.from({length:14}, (_, i) => aniRelais(['a', 'b', 'c'], addDays(today(), i))), s = [0, 7, 14].map(i => aniRelais([1, 2, 3, 4, 5, 6, 7], addDays(today(), i))); return [t.every((x, i) => !i || x !== t[i - 1]), new Set(s).size]; }); if (!T[0] || T[1] !== 3) fail('le relais ' + T);
    await J(() => go('profil', 'oeuvres')); await M.vu(); const g = await J(() => document.querySelectorAll('.ps-l figure').length); if (g !== Object.values(P0.o.tours).flat().length) fail('la galerie ' + g); await M.p.screenshot({path:OUT + '-galerie.png'}); await M.fin(); }

  // 8. le vrai heros/ : tout y est, rien en clair, et trois pixels par point (417 points de large)
  { const H = path.join(__dirname, '../heros'), F = fs.readdirSync(H), M = await monde({vrai:1}); await M.pret(); const m = await M.J(() => ANI.m), att = new Set(['pack.bin', ...Object.values(m.files).map(z => z[0] + '.bin')]); if (F.length !== att.size || F.some(f => !att.has(f))) fail(`heros/ : ${F.length} fichiers pour ${att.size}`);
    for (const f of F) { const b = fs.readFileSync(path.join(H, f)).subarray(0, 16).toString('latin1'); if (/RIFF|WEBP|PNG|JFIF/.test(b)) fail(f + ' est en clair'); }
    const t = await M.J(async () => { const o = [], L = Object.entries(ANI.m.plans).filter((_, i) => i % 6 === 0); for (const [k, c] of L) for (const z of ['a', 'b']) if (c.f[z]) { if (!await ambIm(c.f[z])) { o.push(k + ' absente'); continue; } const w = ANI.k[c.f[z]].naturalWidth; if (w < 1250) o.push(`${k}${z} ${w} px`); } return o; }); if (t.length) fail('trop petites : ' + t); await M.fin(); }
  await bilan('plans');
})();
