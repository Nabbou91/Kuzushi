/* L'œil (4.0.1). À chaque photo qu'il prend, un essai relit l'écran comme quelqu'un qui révise : un texte trop pâle pour son fond, une icône
   sans taille, un mot ou un nombre coupé net font échouer l'essai. En 4.0.0, « Te comparer » est parti en ligne avec un texte crème
   sur fond crème, et un triangle de lecture géant attendait sur une page de cours : tous les essais étaient verts, aucun ne regardait.
   Ce qui bouge encore est relu un peu plus tard. OEIL=0 l'éteint. */
const LIRE = () => {
  if (document.querySelector('.mv-old,.mv-fly,#intro')) return null; /* une page qui s'en va */
  if (typeof RG !== 'undefined' && RG.el) return []; /* une ligne est tenue : le reste s'efface exprès */
  const R = [], S = getComputedStyle, B = e => e.getBoundingClientRect(), nb = c => { const m = c.match(/-?[\d.]+(?:e-?\d+)?/g); if (!m) return null; const k = /color\(srgb/.test(c) ? 255 : 1; return [m[0] * k, m[1] * k, m[2] * k, m[3] === undefined ? 1 : +m[3]]; };
  const dit = e => e.tagName.toLowerCase() + (typeof e.className === 'string' && e.className.trim() ? '.' + e.className.trim().split(/\s+/).slice(0, 3).join('.') : ''), sur = (a, b) => [0, 1, 2].map(i => a[i] * a[3] + b[i] * (1 - a[3]));
  const lum = v => v.slice(0, 3).map(x => { x /= 255; return x <= .03928 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4; }).reduce((a, x, i) => a + x * [.2126, .7152, .0722][i], 0), ecart = (a, b) => { a = lum(a); b = lum(b); return (Math.max(a, b) + .05) / (Math.min(a, b) + .05); };
  /* la couleur d'un dégradé à la hauteur du texte (tous vont de haut en bas, à quelques degrés près) */
  const coupe = (t, d = 0, L = [''], i = 0) => { for (const c of t) { if (c === '(') d++; if (c === ')') d--; if (c === ',' && !d) L.push(''); else L[L.length - 1] += c; } return L.map(x => x.trim()); };
  const degrade = (g, f) => { const P = coupe(g.slice(g.indexOf('(') + 1, -1)).filter(x => /rgb|color\(/.test(x)).map(x => { const c = x.match(/(?:rgba?|color)\([^)]*\)/)[0], p = x.replace(c, '').match(/(-?[\d.]+)(%|px)/); return [nb(c), p ? p[2] === '%' ? p[1] / 100 : null : null]; }); if (!P.length) return null;
    P.forEach((x, i) => { if (x[1] == null) x[1] = P.length < 2 ? 0 : i / (P.length - 1); }); if (f <= P[0][1]) return P[0][0]; for (let i = 1; i < P.length; i++) if (f <= P[i][1]) { const [a, u] = P[i - 1], [b, v] = P[i], k = v > u ? (f - u) / (v - u) : 1; return a.map((x, j) => x + (b[j] - x) * k); } return P[P.length - 1][0]; };
  /* ce qu'un fond peint derrière le texte : [opaque, voiles]. Un motif plus petit que le texte (un trait dans la marge) ne compte pas. */
  const teintes = (z, b, r) => { const f = b.height ? (r.top + r.height / 2 - b.top) / b.height : .5, T = coupe(z.backgroundSize), L = []; coupe(z.backgroundImage).forEach((g, i) => { if (!/gradient/.test(g)) return; const m = (T[i] || '').match(/^([\d.]+)px(?: ([\d.]+)px)?/); if (m && (+m[1] < r.width * .7 || m[2] && +m[2] < r.height * .7)) return; const c = degrade(g, Math.max(0, Math.min(1, f))); if (c) L.push(c); }); const c = nb(z.backgroundColor); if (c) L.push(c);
    const V = []; for (const x of L) { if (x[3] > .9) return [x, V]; if (x[3] > .02) V.push(x); } return [null, V]; };
  const oui = typeof state !== 'undefined' ? [state.tab, state.sub && String(state.sub).split(':')[0], state.mode].filter(Boolean).join('/') : '';
  const FIN = document.getElementById('fin');
  /* 5.0 : sur l'affiche d'une page (.pl), on ne sait pas non plus : plans.test.js mesure ces textes-là sur les vrais pixels */
  const PLB = [...document.querySelectorAll('.pl')].map(B), dessus = r => PLB.some(b => r.top < b.bottom && r.bottom > b.top && r.left < b.right && r.right > b.left);
  for (const e of document.querySelectorAll('body *')) {
    if (e.closest('svg') && e.tagName !== 'svg' || /^(SCRIPT|STYLE|CANVAS|VIDEO|IFRAME)$/.test(e.tagName) || e.closest('.scrim-out,#aura,[hidden],.vh')) continue; if (FIN && !FIN.contains(e)) continue; /* la page est cachée derrière */
    const r = B(e); if (r.width < 3 || r.height < 3 || r.bottom < 0 || r.top > innerHeight) continue; const s = S(e); if (s.visibility === 'hidden') continue;
    if (e.tagName === 'svg') { if (r.width > 60 && r.height > 60 && !e.getAttribute('class') && !e.closest('.an,.crv,.pn,.pn-map,.rond')) R.push(`icône géante, ${Math.round(r.width)} px, dans ${dit(e.parentElement)}`); continue; }
    if (e.tagName === 'INPUT') { if (/decimal|numeric/.test(e.inputMode) && e.value && e.scrollWidth > e.clientWidth + 1) R.push(`nombre coupé : ${e.value} dans ${dit(e.parentElement)}`); continue; }
    const t = [...e.childNodes].filter(x => x.nodeType === 3 && x.nodeValue.trim()).map(x => x.nodeValue.trim()).join(' '); if (!t || e.closest('option,select')) continue;
    if (/hidden|clip/.test(s.overflowX) && s.textOverflow !== 'ellipsis' && s.webkitLineClamp === 'none' && e.scrollWidth > e.clientWidth + 2 && s.whiteSpace !== 'normal') R.push(`mot coupé : ${dit(e)} « ${t.slice(0, 40)} »`);
    /* trop pâle : on remonte jusqu'à un fond opaque, en gardant les voiles traversés */
    if (e.disabled || e.closest('[disabled],[aria-disabled=true]') || document.body.classList.contains('bg-on')) continue;
    let op = 1, fond = null, image = false; const voiles = [], c = nb(s.color); if (!c) continue;
    for (let q = e; q; q = q.parentElement) { const z = S(q); op *= +z.opacity; if (fond || image) continue; if (/url\(/.test(z.backgroundImage) || q.matches('.vs-media,.cm-p,.dg-v,.cvz,.cv-hero,.cv-post,.ob0')) { image = true; continue; } /* sur une image, on ne sait pas */
      for (const k of ['::before', '::after']) { const p = S(q, k); if (p.content === 'none' || p.position !== 'absolute' || parseFloat(p.width) < r.width * .8 || parseFloat(p.height) < r.height * .8) continue; const [o] = teintes(p, r, r); if (o) { fond = o; break; } } if (fond) continue;
      const [o, v] = teintes(z, B(q), r); voiles.push(...v); if (o) fond = o; }
    if (image || dessus(r) && !e.closest('.sheet,#toast,.tabbar,.btn')) continue; const f = voiles.reduceRight((a, v) => sur(v, a), fond || nb(S(document.documentElement).backgroundColor) || [255, 255, 255, 1]), a = c[3] * op; if (a < .06) continue; /* caché exprès */ const k = ecart(sur([c[0], c[1], c[2], a], f), f), gros = parseFloat(s.fontSize) >= 24;
    if (k < (gros ? 2.95 : 4.4)) R.push(`trop pâle (${k.toFixed(1)}) : ${dit(e)} « ${t.slice(0, 40)} »`);
  }
  return [...new Set(R)].map(x => x + (oui ? `, page ${oui}` : ''));
};
const vus = new Set();
if (process.env.OEIL !== '0') process.on('exit', () => { if (!vus.size) return; console.log([...vus].slice(0, 12).map(x => 'FAIL œil : ' + x).join('\n')); process.exitCode = 1; });
/* page.screenshot() relit aussi la page. Un défaut compte s'il est là deux fois de suite, à l'identique : un texte qui apparaît en fondu
   n'a jamais deux fois le même contraste. */
exports.ouvrir = p => { if (process.env.OEIL === '0') return; const f = p.screenshot.bind(p);
  p.screenshot = async (...a) => { const v = await f(...a); if (a[1]?.brut) return v; /* une mesure, pas une photo */ try { let L = await p.evaluate(LIRE); for (let i = 0; i < 3 && (L === null || L.length); i++) { await new Promise(r => setTimeout(r, 450)); const M = await p.evaluate(LIRE); if (L && M) { M.filter(x => L.includes(x)).forEach(x => vus.add(x)); break; } L = M; } } catch {} return v; }; };
/* Un texte posé sur une œuvre (4.1) : la photo de ce qu'il y a derrière lui, prise sans lui, puis l'écart de contraste par tranches, ligne
   par ligne : 8 px dans un petit texte (une lettre), un quart de sa taille dans un grand (un jambage). C'est la pire qui compte, et les trois quarts de ses points doivent se
   détacher du texte : dans un métal ciselé, les creux sombres cachaient les reflets. Une moyenne sur tout le texte laissait passer
   un « v » crème perdu dans une garde en argent. Il faut 3 pour un grand texte (24 px et plus), 4,5 pour un petit. */
exports.surImage = async (p, sel) => {
  const L = await p.evaluate(sel => [...document.querySelectorAll(sel)].filter(e => e.offsetWidth && !e.closest('.vh')).map((e, i) => { const R = [], W = document.createTreeWalker(e, NodeFilter.SHOW_TEXT); /* les lignes de lettres seulement : un bloc plus large que son texte faisait mesurer le vide à côté */ for (let n; (n = W.nextNode());) if (n.nodeValue.trim()) { const g = document.createRange(); g.selectNodeContents(n); R.push(...[...g.getClientRects()].filter(r => r.width > 2 && r.height > 2)); } const x = Math.min(...R.map(r => r.left)), y = Math.min(...R.map(r => r.top)), s = getComputedStyle(e); e.dataset.sur = i; return {i, t:e.innerText.trim().replace(/\s+/g, ' ').slice(0, 34), c:s.color, px:parseFloat(s.fontSize), L:R.map(r => [r.left - x, r.top - y, r.width, r.height]), r:{x, y, width:Math.max(...R.map(r => r.right)) - x, height:Math.max(...R.map(r => r.bottom)) - y}}; }).filter(z => z.t && z.r.y > 0 && z.r.y + z.r.height < innerHeight), sel);
  await p.evaluate(() => { const s = document.createElement('style'); s.id = 'sur-st'; s.textContent = '[data-sur],[data-sur] *{color:transparent!important;-webkit-text-fill-color:transparent!important}[data-sur] svg{visibility:hidden}'; document.head.append(s); });
  const O = []; for (const z of L) { const b = await p.screenshot({clip:z.r}, {brut:1}); O.push(await p.evaluate(async ([d, z]) => {
    const lum = v => { const f = x => { x /= 255; return x <= .03928 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4; }; return .2126 * f(v[0]) + .7152 * f(v[1]) + .0722 * f(v[2]); }, q = document.createElement('canvas'), x = q.getContext('2d', {willReadFrequently:true}); x.fillStyle = z.c; x.fillRect(0, 0, 1, 1); const t = lum(x.getImageData(0, 0, 1, 1).data), im = await createImageBitmap(await (await fetch('data:image/png;base64,' + d)).blob()); q.width = im.width; q.height = im.height; x.drawImage(im, 0, 0); const D = x.getImageData(0, 0, q.width, q.height).data, k = im.width / z.r.width, g = z.px >= 24, pas = Math.max(8, z.px * .25); let pire = 99, n = 0;
    /* la hauteur utile d'une ligne : celle des lettres, sans l'interligne */
    for (const [lx, ly, lw, lh] of z.L) for (let a = lx; a < lx + lw - pas * .4; a += pas) { const K = [], y0 = ly + lh / 2 - z.px * .42, y1 = ly + lh / 2 + z.px * .42; for (let v = Math.max(0, Math.round(y0 * k)); v < Math.min(q.height, y1 * k); v++) for (let u = Math.max(0, Math.round(a * k)); u < Math.min(q.width, (a + pas) * k); u++) { const i = (v * q.width + u) * 4, l = lum([D[i], D[i + 1], D[i + 2]]); K.push((Math.max(l, t) + .05) / (Math.min(l, t) + .05)); } if (!K.length) continue; n++; K.sort((a, b) => a - b); pire = Math.min(pire, K[K.length >> 2]); }
    return {t:z.t, n, pire:`${pire.toFixed(1)} sur la pire de ${n} tranches`, v:pire, ok:n > 0 && pire >= (g ? 3 : 4.5)}; }, [b.toString('base64'), z])); }
  await p.evaluate(() => { document.getElementById('sur-st')?.remove(); document.querySelectorAll('[data-sur]').forEach(e => { delete e.dataset.sur; }); }); return O;
};
