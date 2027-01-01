/* graphe.js : qui dépend de qui dans l'app, lu dans le code (aucune exécution).
     node outils/archi/graphe.js                     l'état des lieux : couches, domaines, liens défendus, noms et boutons orphelins
     node outils/archi/graphe.js app/pages/…/x.js    ce fichier : ce qu'il prend ailleurs, et qui se sert de lui
     node outils/archi/graphe.js nom                 où ce nom est défini, et qui s'en sert
   Les scripts partagent tous les mêmes noms (pas de modules) : ce qui remplace « import » ici, c'est ce contrôle (tests/architecture.test.js). */
const fs = require('fs'), path = require('path'), A = require('acorn'), R = path.join(__dirname, '../..');
const COUCHES = ['noyau', 'donnees', 'calculs', 'services', 'interface', 'pages'], OPT = {ecmaVersion:2024, sourceType:'script', locations:true}, HORS = new Set(['type', 'start', 'end', 'loc', 'range']);
const noms = p => { const o = [], g = q => { if (!q) return; if (q.type === 'Identifier') o.push(q.name); else if (q.type === 'ObjectPattern') q.properties.forEach(z => g(z.value || z.argument)); else if (q.type === 'ArrayPattern') q.elements.forEach(g); else if (q.type === 'AssignmentPattern') g(q.left); else if (q.type === 'RestElement') g(q.argument); }; g(p); return o; };
/* ce qu'un bloc déclare pour lui-même : ses variables (jusqu'aux blocs du dedans) et ses fonctions */
function locaux(corps){ const s = new Set(), h = n => { if (!n || typeof n.type !== 'string') return; if (n.type === 'VariableDeclaration') n.declarations.forEach(d => noms(d.id).forEach(x => s.add(x))); if (n.type === 'FunctionDeclaration' || n.type === 'ClassDeclaration') { s.add(n.id.name); return; } if (/Function/.test(n.type)) return; for (const k in n) if (!HORS.has(k)) { const v = n[k]; Array.isArray(v) ? v.forEach(h) : v && typeof v.type === 'string' && h(v); } }; h(corps); return s; }
/* les noms d'ailleurs dont une instruction se sert : nom → lignes */
function libres(racine){ const U = new Map(), voir = (n, P) => { if (!n || typeof n.type !== 'string') return; const t = n.type;
    if (/Function/.test(t)) { const s = new Set(n.params.flatMap(noms)); if (n.id && t === 'FunctionExpression') s.add(n.id.name); locaux(n.body).forEach(x => s.add(x)); const Q = [...P, s]; n.params.forEach(p => voir(p, Q)); voir(n.body, Q); return; }
    if (t === 'CatchClause') { voir(n.body, [...P, new Set(n.param ? noms(n.param) : [])]); return; } if (t === 'BlockStatement' && !P.length) { const Q = [locaux(n)]; n.body.forEach(x => voir(x, Q)); return; }
    if (t === 'Identifier') { if (!P.some(s => s.has(n.name))) (U.get(n.name) || U.set(n.name, []).get(n.name)).push(n.loc.start.line); return; }
    if (t === 'MemberExpression') { voir(n.object, P); if (n.computed) voir(n.property, P); return; } if (t === 'Property' || t === 'PropertyDefinition' || t === 'MethodDefinition') { if (n.computed) voir(n.key, P); voir(n.value, P); return; }
    if (t === 'LabeledStatement') { voir(n.body, P); return; } if (t === 'BreakStatement' || t === 'ContinueStatement') return;
    for (const k in n) if (!HORS.has(k)) { const v = n[k]; Array.isArray(v) ? v.forEach(x => x && voir(x, P)) : v && typeof v.type === 'string' && voir(v, P); } }; voir(racine, []); return U; }
function lire(){
  const html = fs.readFileSync(path.join(R, 'index.html'), 'utf8'), F = [...html.matchAll(/<script src="([\w./-]+\.js)\?/g)].map(m => m[1]), ou = Object.create(null), I = {}, double = [];
  for (const f of F) { const src = fs.readFileSync(path.join(R, f), 'utf8'), ast = A.parse(src, OPT), D = []; for (const n of ast.body) { const L = n.id ? [n.id.name] : n.declarations ? n.declarations.flatMap(d => noms(d.id)) : []; L.forEach(x => { if (ou[x]) double.push(`${x} : ${ou[x]} et ${f}`); ou[x] = f; D.push({n:x, l:n.loc.start.line, t:n.end - n.start, fn:!!n.id}); }); } I[f] = {src, ast, D}; }
  const L = []; /* chaque lien : de, vers, nom, ligne */ const sert = Object.create(null);
  for (const f of F) for (const n of I[f].ast.body) for (const [x, l] of libres(n)) { const o = ou[x]; if (!o) continue; (sert[x] ||= new Set()).add(f); if (o !== f) L.push({de:f, vers:o, nom:x, l:l[0]}); }
  return {F, I, ou, L, sert, double, html};
}
const couche = f => { const i = COUCHES.indexOf(f.split('/')[1]); return i < 0 ? COUCHES.length : i; }, domaine = f => { const p = f.split('/'); return p[1] === 'pages' && p.length > 3 ? p[2] : ''; };
/* les liens défendus : vers une couche du dessus, ou d'un domaine de pages à un autre */
const defendus = G => G.L.filter(x => couche(x.vers) > couche(x.de) || domaine(x.de) && domaine(x.vers) && domaine(x.de) !== domaine(x.vers));
/* les boutons : ce que les pages affichent (data-act="…") et ce qui sait y répondre */
function boutons(G){
  const mis = new Map(), pris = new Set(), fam = []; for (const f of G.F) { const s = G.I[f].src; for (const m of s.matchAll(/data-act=\\?"([a-z][\w-]*)\\?"/g)) (mis.get(m[1]) || mis.set(m[1], new Set()).get(m[1])).add(f);
    for (const n of G.I[f].ast.body) { const c = n.type === 'ExpressionStatement' && n.expression.type === 'CallExpression' ? n.expression : null; if (!c) continue;
      if (c.callee.name === 'agir') c.arguments[0].properties.forEach(p => String(p.key.name ?? p.key.value).split(' ').forEach(a => pris.add(a))); else if (c.callee.name === 'famille') fam.push(c.arguments[0].regex ? new RegExp(c.arguments[0].regex.pattern) : new RegExp('^' + c.arguments[0].value)); } }
  return {mis, pris, fam, sansReponse:[...mis].filter(([a]) => !pris.has(a) && !fam.some(r => r.test(a)))};
}
/* jamais utilisés : ni par l'app, ni nommés dans la page, les essais ou les outils */
function orphelins(G){ const ailleurs = [G.html, ...['tests', 'outils'].flatMap(d => fs.readdirSync(path.join(R, d), {recursive:true}).filter(f => /\.js$/.test(f) && !/depot-fiches|node_modules/.test(f)).map(f => fs.readFileSync(path.join(R, d, f), 'utf8')))].join('\n');
  return Object.keys(G.ou).filter(x => !G.sert[x]).filter(x => !new RegExp('\\b' + x.replace(/\$/g, '\\$') + '\\b').test(ailleurs)).map(x => `${x} (${G.ou[x]})`); }
/* deux fichiers qui dépendent l'un de l'autre, de près ou de loin */
function cercles(G){ const V = {}; G.L.forEach(x => (V[x.de] ||= new Set()).add(x.vers)); let n = 0; const ix = {}, bas = {}, P = [], dans = {}, C = []; const va = v => { ix[v] = bas[v] = n++; P.push(v); dans[v] = 1; for (const w of V[v] || []) { if (ix[w] === undefined) { va(w); bas[v] = Math.min(bas[v], bas[w]); } else if (dans[w]) bas[v] = Math.min(bas[v], ix[w]); } if (bas[v] === ix[v]) { const c = []; let w; do { w = P.pop(); dans[w] = 0; c.push(w); } while (w !== v); if (c.length > 1) C.push(c); } }; G.F.forEach(f => ix[f] === undefined && va(f)); return C.sort((a, b) => b.length - a.length); }
module.exports = {lire, defendus, boutons, orphelins, cercles, couche, domaine, COUCHES, R};
if (require.main === module) {
  const G = lire(), q = process.argv[2], court = f => f.replace(/^app\//, '').replace(/\.js$/, '');
  const groupe = (L, k) => { const M = {}; L.forEach(x => (M[k(x)] ||= new Set()).add(x.nom + (k(x) === x.de ? '' : '') )); return Object.entries(M).sort((a, b) => b[1].size - a[1].size).map(([f, s]) => `  ${court(f)} (${s.size}) : ${[...s].join(' ')}`).join('\n'); };
  if (q && G.I[q]) { console.log(`${q} : ${(G.I[q].src.length / 1000).toFixed(1)} Ko, ${G.I[q].D.length} noms\nprend ailleurs\n${groupe(G.L.filter(x => x.de === q), x => x.vers)}\nsert à\n${groupe(G.L.filter(x => x.vers === q), x => x.de)}`); return; }
  if (q) { const f = G.ou[q]; console.log(f ? `${q} : ${f}:${G.I[f].D.find(d => d.n === q).l}\n` + G.L.filter(x => x.nom === q).map(x => `  ${x.de}:${x.l}`).join('\n') : `${q} n'existe pas`); return; }
  const D = defendus(G), M = {}; D.forEach(x => { const k = court(x.de) + ' → ' + court(x.vers); (M[k] ||= new Set()).add(x.nom + ':' + x.l); });
  console.log(`${G.F.length} fichiers, ${Object.keys(G.ou).length} noms, ${new Set(G.L.map(x => x.de + x.vers)).size} liens`); COUCHES.forEach((c, i) => { const L = G.F.filter(f => couche(f) === i); console.log(`  ${c} : ${L.length} fichiers, ${Math.round(L.reduce((a, f) => a + G.I[f].src.length, 0) / 1000)} Ko`); });
  console.log(`liens défendus : ${Object.keys(M).length}`); Object.entries(M).forEach(([k, s]) => console.log('  ' + k + ' : ' + [...s].join(' ')));
  if (G.double.length) console.log('deux fois le même nom :\n  ' + G.double.join('\n  ')); const B = boutons(G); console.log(`boutons : ${B.mis.size} affichés, sans réponse : ${B.sansReponse.map(([a, s]) => a + ' (' + [...s].map(court).join(', ') + ')').join(' · ') || 'aucun'}`);
  const O = orphelins(G); console.log(`jamais utilisés : ${O.length ? O.join(' · ') : 'aucun'}`); console.log(`cercles entre fichiers : ${cercles(G).map(c => c.length + ' (' + c.map(court).join(', ') + ')').join('\n  ') || 'aucun'}`);
}
