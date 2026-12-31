// Le monde des essais des héros (plans.test.js, plans-ecrans.test.js) : un faux paquet, chiffré comme le vrai (heros/), et de quoi mesurer.
// Avec ANIME=<dossier>, le vrai paquet, en clair, du dépôt privé.
const { chromium, devices } = require('./pw'), { surImage } = require('./oeil'), fs = require('fs'), path = require('path'), zlib = require('zlib'), crypto = require('crypto');
const CS = process.env.CS || 'light', OUT = __dirname + '/shots/' + CS + '-ANI', nuit = CS === 'dark', VRAI = process.env.ANIME && path.resolve(process.env.ANIME), BASE = (process.env.BASE || 'http://localhost:8791') + '/';

/* ---------- Un faux paquet ---------- */
const CRC = (() => { const T = Array.from({length:256}, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ c >>> 1 : c >>> 1; return c >>> 0; }); return b => { let c = ~0; for (const x of b) c = T[(c ^ x) & 255] ^ c >>> 8; return ~c >>> 0; }; })();
const png = (w, h, f) => { const raw = Buffer.alloc((w * 4 + 1) * h), bloc = (t, d) => { const l = Buffer.alloc(4), c = Buffer.alloc(4), x = Buffer.concat([Buffer.from(t), d]); l.writeUInt32BE(d.length); c.writeUInt32BE(CRC(x)); return Buffer.concat([l, x, c]); }; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) raw.set(f(x / w, y / h), y * (w * 4 + 1) + 1 + x * 4);
  const H = Buffer.alloc(13); H.writeUInt32BE(w, 0); H.writeUInt32BE(h, 4); H.set([8, 6, 0, 0, 0], 8); return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), bloc('IHDR', H), bloc('IDAT', zlib.deflateSync(raw)), bloc('IEND', Buffer.alloc(0))]); };
const tache = (j, t) => (x, y) => { const v = .5 + .5 * Math.sin(x * 23 + t) * Math.sin(y * 17 + t * 2), a = j ? 150 : 14, b = j ? 105 : 74; return [a + b * v, a + b * (1 - v) * .8, a + b * .6, 255]; }, corps = t => (x, y) => { const d = ((x - .5) / .42) ** 2 + ((y - .52) / .48) ** 2; return [200, 90 + 30 * t, 70, d < 1 ? 255 : 0]; };
/* un fond, un personnage, une carte de profondeur ; « u » n'a pas de décor, « h » passe devant le mot, « p » n'a pas de personnage */
const plat = c => () => [...c, 255], faux = () => { const F = {fa:png(90, 119, tache(0, 1)), fb:png(90, 119, corps(0)), fm:png(30, 40, plat([110, 90, 0])), ca:png(90, 119, tache(1, 2)), h1:png(60, 110, corps(1)), h2:png(70, 110, corps(2)), h3:png(80, 110, corps(3)), h4:png(50, 110, corps(4))};
  const N = ['#ff4f7d', '#1d0c26', '#0c0712', '#2a1531', '#1b0e22', '#3d2046', '#29142f'], D = ['#a3304f', '#fbdfe7', '#fbf1f1', '#ffffff', '#fff7f9', '#ffffff', '#fdeef2'], S = (f, o = {}) => ({f, r:1.32, l:'#ff9dbb', o:'#9e2f52', pn:N, pj:D, fy:.2, n:'Un héros', s:'Un animé', ...o});
  const plans = {xa:S({a:'fa', b:'fb', m:'fm'}), xc:S({a:'ca', b:'fb', m:'fm'}, {nu:[.8, .75, .8]}), xu:S({b:'fb', m:'fm'}), xh:S({a:'fa', b:'fb', m:'fm'}, {h:1}), xp:S({a:'ca', m:'fm'})};
  const heros = {}; for (const k of ['h1', 'h2', 'h3', 'h4']) heros[k] = {f:k, n:'Héros ' + k, s:'Un animé', a:'Un auteur', c:['#5a2413', '#8a3a1c', '#d8823c'], p:N, q:D, k:[92, 2, -15], d:[44, 1, -20], h:[92, 2, 4]};
  const tours = {}; ['tapis', 'salle', 'repos', 'chrono', 'seances', 'jeu', 'ecole', 'nutrition', 'progres', 'profil', 'fin'].forEach((t, i) => { const K = Object.keys(plans); tours[t] = [K[i % 5], K[(i + 1) % 5]]; }); tours.ecole = ['xh', 'xa'];
  return {F, o:{v:'1', files:Object.fromEntries(Object.entries(F).map(([k, b]) => [k, [crypto.createHash('sha256').update(b).digest('hex').slice(0, 10), b.length]])), plans, heros, tours}}; };
const P0 = VRAI ? {F:Object.fromEntries(fs.readdirSync(VRAI).filter(f => f.endsWith('.webp')).map(f => [f.slice(0, -5), fs.readFileSync(path.join(VRAI, f))])), o:JSON.parse(fs.readFileSync(path.join(VRAI, 'pack.json')))} : faux();

const v1 = {v:1, logs:{}, prof:{name:'Léa', age:24, height:173, startW:71.4, blockStart:"2026-11-23", weights:{'2026-12-20':71, '2026-12-21':71.2, '2026-12-22':71.1, '2026-12-23':71.3}}, meta:{onboarded:true, hideInstall:true, neuf:'4.2'}};
const cours = (id, n, a, nf) => ({id, n, a, yt:'yt_' + id.replace(/\W/g, ''), dur:nf * 60, disc:'no-gi', lang:'fr', ch:Array.from({length:nf}, (_, i) => ({n:`Geste ${i + 1}`, t:i * 60, e:i * 60 + 50, pos:'Stack', idee:'Passer', det:[['Prends la cheville', i * 60 + 5], ['Avance la hanche', i * 60 + 20]]}))});
const C3 = [cours('c-a', 'Le passage', 'Dorian Olivarez', 6), cours('c-b', 'La lutte debout, des prises aux amenées au sol', 'Sergueï Beloglazov', 8), cours('c-c', 'La garde', 'Lachlan Giles', 9)];
/* chiffré comme outils/heros/chiffre.js : l'iv vient du contenu */
const CODE = /BIB_DEF = \{repo:"[^"]+", code:"([^"]+)"/.exec(fs.readFileSync(path.join(__dirname, '../biblio.js'), 'utf8'))[1], SEL = Buffer.alloc(16, 7), CLE = crypto.pbkdf2Sync(CODE, SEL, 200000, 32, 'sha256');
const ferme = b => { const iv = crypto.createHmac('sha256', CLE).update(b).digest().subarray(0, 12), c = crypto.createCipheriv('aes-256-gcm', CLE, iv); return Buffer.concat([iv, c.update(b), c.final(), c.getAuthTag()]); };
/* ouvrir() rend le navigateur, la liste des erreurs et tout ce qui sert aux deux essais */
exports.ouvrir = async () => {
  const b = await chromium.launch({args:['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']}), errs = [], fail = m => errs.push('FAIL ' + m), nF = Object.keys(P0.o.files).length;
  /* G : le site des héros. G.P, le paquet servi ; G.vu, ce qui a été demandé ; G.ko, ce qui échoue ; o.sans, rien ne répond ; o.vrai, les vrais fichiers de heros/ */
  const monde = async (o = {}) => { const G = {P:P0, vu:[], ko:new Set(), ...o.G}, W = o.W || 390, H = o.H || 844, pc = W > 999, ctx = await b.newContext({...(pc ? {} : devices['iPhone 13']), viewport:{width:W, height:H}, deviceScaleFactor:1, colorScheme:o.cs || CS, serviceWorkers:'block', timezoneId:'Europe/Paris', reducedMotion:o.vif ? 'no-preference' : 'reduce'});
    if (!o.libre) await ctx.clock.setSystemTime(new Date('2026-12-23T17:00:00+01:00')); await ctx.route(/youtube|ytimg/, r => r.abort());
    await ctx.route('https://api.github.com/**', r => r.fulfill({status:404, headers:{'Access-Control-Allow-Origin':'*'}, body:'{}'}));
    await ctx.route('**/heros/*.bin', r => { const f = /([\w]+)\.bin/.exec(r.request().url())[1], O = typeof G.P.o === 'string' ? {} : G.P.o.files || {}, nom = f === 'pack' ? 'pack' : Object.keys(O).find(k => O[k][0] === f) || f; G.vu.push(nom); if (o.vrai) return r.continue(); if (o.sans || G.ko.has(nom)) return r.fulfill({status:503, body:''});
      const x = f === 'pack' ? Buffer.concat([SEL, ferme(Buffer.from(typeof G.P.o === 'string' ? G.P.o : JSON.stringify(G.P.o)))]) : G.P.F[nom] && ferme(G.P.F[nom]); return r.fulfill(x ? {contentType:'application/octet-stream', body:x} : {status:404, body:''}); });
    await ctx.addInitScript(`window.PLGL = ${o.gl ? 1 : 0}; window.ANIMS = ${o.anims || 60}; ${o.intro ? '' : `sessionStorage.setItem('kz-intro','1');`} if (!sessionStorage.getItem('i')) { sessionStorage.setItem('i','1'); if (!localStorage.getItem('kuzushi.v1')) { ${o.neuf ? '' : `localStorage.setItem('kuzushi.v1', ${JSON.stringify(JSON.stringify({...v1, prof:{...v1.prof, courses:C3}}))});`} ${o.avant || ''} } }`);
    const p = await ctx.newPage(); p.setDefaultTimeout(12000); p.on('pageerror', e => errs.push((o.nom || '') + ' ' + e.message)); p.on('console', m => { if (m.type() === 'error' && !/Failed to load|ERR_FAILED|ERR_INTERNET/.test(m.text())) errs.push(m.text()); });
    if (o.encoche) { const c = await ctx.newCDPSession(p); await c.send('Emulation.setSafeAreaInsetsOverride', {insets:{top:47, topMax:47, bottom:34, bottomMax:34}}); }
    await p.goto(BASE); await p.waitForFunction(() => typeof ANI !== 'undefined'); const J = (f, a) => p.evaluate(f, a), w = ms => p.waitForTimeout(ms);
    const pret = async () => { await p.waitForFunction(() => ANI.m, null, {timeout:15000}); await J(() => { document.getElementById('toast')?.remove(); }); }, vu = async () => { await p.waitForFunction(() => [...document.querySelectorAll('img[data-ai]')].every(i => i.src && i.complete), null, {timeout:9000}).catch(() => fail('des images ne viennent pas')); await w(70); };
    return {ctx, p, G, J, w, pret, vu, fin:() => ctx.close()}; };
  const lis = async (M, quoi, sel, min) => { let T = await surImage(M.p, sel); if (T.some(t => t.v < 2)) { await M.w(500); T = await surImage(M.p, sel); } if (T.length < min) fail(`${quoi} : ${T.length} textes lus au lieu de ${min}`); T.filter(t => !t.ok).forEach(t => fail(`${quoi}, « ${t.t} » trop peu lisible : ${t.pire}`)); };
  const bilan = async nom => { console.log(errs.length ? errs.join('\n') : `${nom} OK (${VRAI ? 'le vrai paquet, ' + nF + ' images' : 'faux paquet'})`); process.exitCode = errs.length ? 1 : 0; await b.close(); };
  return {b, errs, fail, nF, monde, lis, bilan, P0, nuit, OUT, VRAI};
};
