/* Tous les tests passent par ici : c'est Playwright, plus une chose. Depuis la 2.142 l'app pose de vraies espaces insécables
   (« 76 kg », « Charge : »). Un test cherche des mots, pas des espaces : tout texte lu revient avec des espaces normales. */
const pw = require('playwright');
const plat = v => typeof v === 'string' ? v.replace(/\u00a0/g, ' ') : Array.isArray(v) ? v.map(plat) : v;
/* dans la page : innerText et textContent */
const DANS = () => { for (const [O, k] of [[HTMLElement.prototype, 'innerText'], [Node.prototype, 'textContent']]) {
  const d = Object.getOwnPropertyDescriptor(O, k), g = d.get; Object.defineProperty(O, k, {...d, get(){ const v = g.call(this); return typeof v === 'string' ? v.replace(/\u00a0/g, ' ') : v; }}); } };
/* 3.0.1 : « Tako 3.0 : beaucoup de choses ont changé » s'affiche après 2,5 s chez qui n'a pas encore vu la page : déjà dit, sauf dans debut.test.js */
const DIT = () => { try { sessionStorage.setItem('kz-neuf', '1'); } catch {} };
/* 3.1.1 : la vraie Bibliothèque montre les miniatures YouTube de ses cours ; un test ne dépend pas de YouTube : une image d'un point, sauf si le test en donne une autre */
const VIGNETTE = r => r.fulfill({contentType:'image/gif', headers:{'Access-Control-Allow-Origin':'*'}, body:Buffer.from('R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7', 'base64')});
/* côté test : page.textContent(), locator.innerText()… */
const lire = o => { const P = Object.getPrototypeOf(o); if (P.plat) return; P.plat = true;
  for (const k of ['textContent', 'innerText', 'allTextContents', 'allInnerTexts']) { const f = P[k]; if (f) P[k] = async function(...a){ return plat(await f.apply(this, a)); }; } };
const launch = async o => { const b = await pw.chromium.launch(o), nc = b.newContext.bind(b);
  b.newContext = async c => { const x = await nc(c), np = x.newPage.bind(x); await x.addInitScript(DANS); await x.addInitScript(DIT); await x.route('https://i.ytimg.com/**', VIGNETTE); x.newPage = async () => { const p = await np(); lire(p); lire(p.locator('x')); return p; }; return x; };
  return b; };
module.exports = {chromium:{launch}, devices:pw.devices};
