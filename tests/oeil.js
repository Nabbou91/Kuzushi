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
  for (const e of document.querySelectorAll('body *')) {
    if (e.closest('svg') && e.tagName !== 'svg' || /^(SCRIPT|STYLE|CANVAS|VIDEO|IFRAME)$/.test(e.tagName) || e.closest('.scrim-out,#aura,[hidden],.vh')) continue;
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
    if (image) continue; const f = voiles.reduceRight((a, v) => sur(v, a), fond || nb(S(document.documentElement).backgroundColor) || [255, 255, 255, 1]), a = c[3] * op; if (a < .06) continue; /* caché exprès */ const k = ecart(sur([c[0], c[1], c[2], a], f), f), gros = parseFloat(s.fontSize) >= 24;
    if (k < (gros ? 2.95 : 4.4)) R.push(`trop pâle (${k.toFixed(1)}) : ${dit(e)} « ${t.slice(0, 40)} »`);
  }
  return [...new Set(R)].map(x => x + (oui ? `, page ${oui}` : ''));
};
const vus = new Set();
if (process.env.OEIL !== '0') process.on('exit', () => { if (!vus.size) return; console.log([...vus].slice(0, 12).map(x => 'FAIL œil : ' + x).join('\n')); process.exitCode = 1; });
/* page.screenshot() relit aussi la page. Un défaut compte s'il est là deux fois de suite, à l'identique : un texte qui apparaît en fondu
   n'a jamais deux fois le même contraste. */
exports.ouvrir = p => { if (process.env.OEIL === '0') return; const f = p.screenshot.bind(p);
  p.screenshot = async (...a) => { const v = await f(...a); try { let L = await p.evaluate(LIRE); for (let i = 0; i < 3 && (L === null || L.length); i++) { await new Promise(r => setTimeout(r, 450)); const M = await p.evaluate(LIRE); if (L && M) { M.filter(x => L.includes(x)).forEach(x => vus.add(x)); break; } L = M; } } catch {} return v; }; };
