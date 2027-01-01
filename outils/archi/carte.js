// La carte du code, dans ARCHITECTURE.md : ce que fait chaque fichier, d'après son propre en-tête. Ainsi elle ne peut pas mentir.
//   node outils/archi/carte.js            la réécrit
//   require('./carte').ajour()            vrai si elle est à jour (tests/architecture.test.js)
const fs = require('fs'), path = require('path'), R = path.join(__dirname, '..', '..') + '/', DOC = R + 'ARCHITECTURE.md';
const DOSSIERS = [['noyau', '1. Le noyau'], ['donnees', '2. Les données'], ['calculs', '3. Les calculs'], ['services', '4. Les services'], ['interface', '5. L\'interface'], ['interface/affiches', '5. L\'interface : les affiches'],
  ['pages/jour', '6. Le jour'], ['pages/seances', '6. Séances'], ['pages/dojo', '6. Dojo'], ['pages/jeu', '6. Mon jeu'], ['pages/forme', '6. Forme'], ['pages/profil', '6. Profil'], ['pages/ouverture', '6. L\'ouverture'], ['pages', '6. La recherche'], ['', 'Le départ']];
/* la première phrase de l'en-tête, juste sous le nom du fichier */
const dit = f => /^\/\*[^\n]*\n\s*([\s\S]*?[^\s.][.!?])(?=\s|\*\/)/.exec(fs.readFileSync(R + f, 'utf8'))[1].replace(/\s+/g, ' ');
function carte(){
  const F = [...fs.readFileSync(R + 'index.html', 'utf8').matchAll(/<script src="(app\/[\w./-]+\.js)/g)].map(m => m[1]), de = f => f.split('/').slice(1, -1).join('/');
  return DOSSIERS.map(([d, n]) => `### ${n}\n\n` + F.filter(f => de(f) === d).map(f => `- \`${f}\` : ${dit(f)}`).join('\n')).join('\n\n');
}
const pose = s => s.replace(/<!-- carte -->[\s\S]*<!-- \/carte -->/, () => `<!-- carte -->\n${carte()}\n<!-- /carte -->`);
module.exports = {ajour:() => { const s = fs.readFileSync(DOC, 'utf8'); return pose(s) === s; }};
if (require.main === module) { const s = fs.readFileSync(DOC, 'utf8'); fs.writeFileSync(DOC, pose(s)); console.log('la carte est à jour'); }
