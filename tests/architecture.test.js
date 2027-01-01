// 6.0 — l'organisation du code, lue dans le code (outils/archi/graphe.js). Les étages : noyau, données, calculs, services, interface, pages. Un
// fichier ne se sert jamais d'un étage au-dessus du sien, et un domaine de pages (jour, seances, dojo, jeu, forme, profil, ouverture) ne
// connaît pas les autres : il passe par une adresse (go), un bouton (data-act), une carte (bloc) ou un moment (quand, annonce).
const fs = require('fs'), path = require('path'), G_ = require('../outils/archi/graphe'), errs = [], fail = m => { errs.push(m); console.log('FAIL', m); };
if ((process.env.CS || 'light') !== 'light') { console.log('rien à voir en sombre'); process.exit(0); }
const G = G_.lire(), R = G_.R, court = f => f.replace(/^app\//, '').replace(/\.js$/, '');
/* 1. les liens */
G_.defendus(G).forEach(x => fail(`${court(x.de)}:${x.l} se sert de « ${x.nom} », qui est dans ${court(x.vers)} : ${G_.couche(x.vers) > G_.couche(x.de) ? 'un étage au-dessus' : 'un autre domaine'}`));
/* 2. les noms : tous les scripts partagent les mêmes ; le deuxième écraserait le premier en silence */
G.double.forEach(x => fail('deux fois le même nom : ' + x));
G_.orphelins(G).forEach(x => fail('ne sert à rien : ' + x));
/* 3. les boutons : chacun est relié à quelque chose (et à une seule : agir refuse un nom déjà pris) */
const B = G_.boutons(G); if (B.mis.size < 300) fail('boutons non lus : ' + B.mis.size); B.sansReponse.forEach(([a, s]) => fail(`bouton relié à rien : ${a} (${[...s].map(court).join(', ')})`));
/* 4. les fichiers : aucun hors de la liste d'index.html, aucun trop gros pour être lu d'une traite (les données à part) */
const tous = fs.readdirSync(path.join(R, 'app'), {recursive:true}).map(f => 'app/' + f.split(path.sep).join('/')).filter(f => f.endsWith('.js'));
tous.filter(f => !G.I[f] && !/pdf-police\.js$/.test(f)).forEach(f => fail(f + ' n\'est pas dans index.html : il ne se chargera jamais'));
const GROS = {'app/donnees/lexique.js':1, 'app/donnees/catalogue.js':1, 'app/interface/corps-traces.js':1};
G.F.filter(f => !GROS[f] && G.I[f].src.length > 60000).forEach(f => fail(`${f} : ${Math.round(G.I[f].src.length / 1000)} Ko, à couper en deux`));
/* 5. l'en-tête : chaque fichier dit ce qu'il fait, et son vrai nom */
G.F.forEach(f => { const s = G.I[f].src, t = /^\/\* Tako · ([\w./-]+)\n([\s\S]*?)\*\//.exec(s); if (!t) fail(f + ' : il manque l\'en-tête « Tako · chemin », puis ce qu\'il fait'); else if ('app/' + t[1] !== f) fail(`${f} : l'en-tête dit ${t[1]}`); });
if (!require('../outils/archi/carte').ajour()) fail('ARCHITECTURE.md : la carte n\'est plus à jour, relance « node outils/archi/carte.js »');
/* 6. les couches du bas ne touchent pas à l'écran : elles tournent aussi sans navigateur (outils/force/monde.js) */
const ECRAN = /\bdocument\.(?!hidden|visibilityState)|\bview\(\)|\.innerHTML\b/; G.F.filter(f => G_.couche(f) === 1 || G_.couche(f) === 2).forEach(f => G.I[f].src.split('\n').forEach((l, i) => { const x = l.replace(/\/\*.*?\*\//g, ''); if (ECRAN.test(x)) fail(`${f}:${i + 1} touche à l'écran : ${x.trim().slice(0, 90)}`); }));
/* 6 bis. rien ne répond pendant qu'un fichier se charge : un évènement ou une minuterie tomberait avant que les fichiers suivants existent */
const HATIF = new Set(['addEventListener', 'setTimeout', 'setInterval', 'requestAnimationFrame', 'then']), acorn = require('acorn');
const hatif = (n, f) => { if (!n || typeof n.type !== 'string') return; if (n.type === 'CallExpression') { const c = n.callee, nom = c.type === 'Identifier' ? c.name : c.type === 'MemberExpression' ? c.property.name : ''; if (HATIF.has(nom)) fail(`${f}:${n.loc.start.line} répond pendant que l'app se charge (${nom}) : passe par ecoute(…) ou quand("pret", …)`); if (nom === 'forEach' && n.arguments[0]?.body) hatif(n.arguments[0].body, f); }
  if (/Function/.test(n.type)) return; for (const k in n) if (k !== 'loc') [].concat(n[k]).forEach(x => x && typeof x.type === 'string' && hatif(x, f)); };
G.F.filter(f => !/depart\.js$|noyau\/(erreurs|registre)\.js$|donnees\/ouvrir\.js$/.test(f)).forEach(f => acorn.parse(G.I[f].src, {ecmaVersion:2024, sourceType:'script', locations:true}).body.filter(x => /^(ExpressionStatement|IfStatement|VariableDeclaration)$/.test(x.type)).forEach(x => hatif(x, f)));
/* 7. les homonymes de style : un nom qui couvre l'écran (position:fixed) n'est écrit que par un fichier. En 6.0, le menu du doigt gardé s'appelait
   « tn », comme le chiffre du repos : ce chiffre couvrait tout l'écran et prenait tous les touchers. Ceux-ci se partagent exprès : */
const PARTAGE = {runner:'les plein écran', 'cd-bas':'la réponse sous le pouce'}, couvre = new Set(), ecrit = {}, met = (c, f) => { if (/^[a-z][\w-]*$/i.test(c)) (ecrit[c] ||= new Set()).add(f); };
const feuilles = fs.readdirSync(path.join(R, 'styles')).filter(f => f.endsWith('.css')).map(f => fs.readFileSync(path.join(R, 'styles', f), 'utf8')).join('\n').replace(/\/\*[\s\S]*?\*\//g, '');
for (const m of feuilles.matchAll(/([^{}]+)\{([^{}]*)\}/g)) if (/position:\s*fixed/.test(m[2])) m[1].split(',').forEach(x => { const y = /^\s*\.([\w-]+)(::?[\w-]+)?\s*$/.exec(x); if (y) couvre.add(y[1]); });
G.F.forEach(f => { const s = G.I[f].src; for (const m of s.matchAll(/class="([^"]*)"/g)) m[1].replace(/\$\{(?:[^{}]|\{[^{}]*\})*\}/g, ' ').split(/\s+/).forEach(c => met(c, f)); for (const m of s.matchAll(/className = "([^"]*)"|classList\.(?:add|toggle)\("([\w-]+)"/g)) (m[1] || m[2] || '').split(/\s+/).forEach(c => met(c, f)); });
if (couvre.size < 10) fail('styles plein écran non lus : ' + couvre.size); couvre.forEach(c => { if (!PARTAGE[c] && ecrit[c]?.size > 1) fail(`« ${c} » couvre l'écran et sert à deux choses : ${[...ecrit[c]].map(court).join(', ')}`); });
console.log(errs.length ? errs.length + ' FAIL' : `architecture OK (${G.F.length} fichiers, ${Object.keys(G.ou).length} noms, ${B.mis.size} boutons, aucun lien défendu)`); process.exitCode = errs.length ? 1 : 0;
