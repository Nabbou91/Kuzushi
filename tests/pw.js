/* Tous les tests passent par ici : c'est Playwright, plus une chose. Depuis la 2.142 l'app pose de vraies espaces insécables
   (« 76 kg », « Charge : »). Un test cherche des mots, pas des espaces : tout texte lu revient avec des espaces normales. */
const pw = require('playwright'), oeil = require('./oeil');
const plat = v => typeof v === 'string' ? v.replace(/\u00a0/g, ' ') : Array.isArray(v) ? v.map(plat) : v;
/* dans la page : innerText et textContent */
const DANS = () => { for (const [O, k] of [[HTMLElement.prototype, 'innerText'], [Node.prototype, 'textContent']]) {
  const d = Object.getOwnPropertyDescriptor(O, k), g = d.get; Object.defineProperty(O, k, {...d, get(){ const v = g.call(this); return typeof v === 'string' ? v.replace(/\u00a0/g, ' ') : v; }}); } };
/* 3.0.1 : « Tako 3.0 : beaucoup de choses ont changé » s'affiche après 2,5 s chez qui n'a pas encore vu la page : déjà dit, sauf dans debut.test.js */
const DIT = () => { try { sessionStorage.setItem('kz-neuf', '1'); } catch {}
  /* 6.0 : rechargée, l'app revient où l'on était (fil.js). Un essai recharge pour relire ce qui est gardé, comme si on rouvrait l'app bien plus tard ; seuls fil.test.js et touchers.test.js veulent la reprise */
  try { if (!sessionStorage.getItem('reprise') && !localStorage.getItem('essai.reprise')) localStorage.removeItem('kuzushi.ici'); } catch {} };
/* 4.4 : les héros arrivent d'eux-mêmes chez tout le monde, une demi-seconde après l'ouverture. Un essai ne les a que s'il les demande (anime-monde.js) ;
   deux milliards de millisecondes, pas plus : au-delà, l'horloge figée des essais comprend « tout de suite » ;
   HEROS=1 npm test : tous les essais avec les vrais héros déjà connus de l'app, pour chercher ce qu'ils gênent (à lire à la main : ceux qui parlent du musée échouent) */
const HEROS = () => { if (!process.env.HEROS) return 'window.ANIMS ??= 2e9;'; const u = fs.readFileSync(path.join(__dirname, '../heros/pack.bin')), code = /BIB_DEF = \{repo:"[^"]+", code:"([^"]+)"/.exec(fs.readFileSync(path.join(__dirname, '../app/services/bibliotheque.js'), 'utf8'))[1], d = crypto.createDecipheriv('aes-256-gcm', crypto.pbkdf2Sync(code, u.subarray(0, 16), 200000, 32, 'sha256'), u.subarray(16, 28));
  d.setAuthTag(u.subarray(-16)); return `window.ANIMS ??= 2e9; try { if (!localStorage.getItem('kuzushi.anime')) localStorage.setItem('kuzushi.anime', JSON.stringify({at:Date.now(), av:'${/const VERSION = "([^"]+)"/.exec(fs.readFileSync(path.join(__dirname, '../app/noyau/outils.js'), 'utf8'))[1]}', m:${Buffer.concat([d.update(u.subarray(28, -16)), d.final()])}})); } catch {}`; };
/* 3.1.1 : la vraie Bibliothèque montre les miniatures YouTube de ses cours ; un test ne dépend pas de YouTube : une image d'un point, sauf si le test en donne une autre */
const VIGNETTE = r => r.fulfill({contentType:'image/gif', headers:{'Access-Control-Allow-Origin':'*'}, body:Buffer.from('R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7', 'base64')});
/* 4.10 : et le titre d'une vidéo collée ne se demande pas au vrai YouTube (oembed, plus bas) */
/* 4.0.1 : la Bibliothèque commune est un vrai dépôt public. Un test ne dépend pas de lui (le 25 décembre 2026, GitHub a répondu « 503 »
   et huit tests sont tombés) : en voici une fausse, chiffrée comme la vraie avec le code public de l'app, sauf si le test en donne une autre */
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const BIBLIO = (() => {
  const code = /BIB_DEF = \{repo:"[^"]+", code:"([^"]+)"/.exec(fs.readFileSync(path.join(__dirname, '../app/services/bibliotheque.js'), 'utf8'))[1], sel = crypto.randomBytes(16), cle = crypto.pbkdf2Sync(code, sel, 200000, 32, 'sha256');
  const ferme = t => { const iv = crypto.randomBytes(12), c = crypto.createCipheriv('aes-256-gcm', cle, iv); return Buffer.concat([iv, c.update(t, 'utf8'), c.final(), c.getAuthTag()]); };
  const cours = [['aaaa1111', "Le passage de garde par l'extérieur, en restant debout (outside passing)", 'Prénom Nom', 34, 4020], ['bbbb2222', 'La demi-garde du dessous', '', 9, 840], ['cccc3333', 'La lutte debout : prises et amenées au sol', 'Un Instructeur Au Nom Vraiment Très Long', 121, 28800]].map(([id, n, a, nf, dur], i) => ({id, n, a, dur, nf, ni:0, d:'Un cours inventé pour les tests.', disc:i ? 'no-gi' : '', by:i === 1 ? '' : 'Un ami', at:'2026-12-01', ver:1}));
  return {'club.json':JSON.stringify({v:1, salt:sel.toString('base64'), chk:ferme('tako-club').toString('base64')}), 'index.bin':ferme(JSON.stringify({c:cours})), 'drills.bin':ferme(JSON.stringify({v:1, d:[]}))};
})();
const RAW = r => { const f = BIBLIO[new URL(r.request().url()).pathname.split('/main/')[1]]; return r.fulfill({status:f ? 200 : 404, headers:{'Access-Control-Allow-Origin':'*'}, contentType:'application/octet-stream', body:f || ''}); };
/* côté test : page.textContent(), locator.innerText()… */
const lire = o => { const P = Object.getPrototypeOf(o); if (P.plat) return; P.plat = true;
  for (const k of ['textContent', 'innerText', 'allTextContents', 'allInnerTexts']) { const f = P[k]; if (f) P[k] = async function(...a){ return plat(await f.apply(this, a)); }; } };
const launch = async o => { const b = await pw.chromium.launch(o), nc = b.newContext.bind(b);
  b.newContext = async c => { const x = await nc(c), np = x.newPage.bind(x); await x.addInitScript(DANS); await x.addInitScript(DIT); await x.addInitScript(HEROS()); await x.route('https://i.ytimg.com/**', VIGNETTE); await x.route('https://www.youtube.com/oembed**', r => r.fulfill({headers:{'Access-Control-Allow-Origin':'*'}, json:{title:'Une vidéo inventée', author_name:'Une chaîne'}})); await x.route('https://raw.githubusercontent.com/**', RAW); x.newPage = async () => { const p = await np(); lire(p); lire(p.locator('x')); oeil.ouvrir(p); return p; }; return x; };
  return b; };
module.exports = {chromium:{launch}, devices:pw.devices};
