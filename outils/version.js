// Monter la version, partout à la fois : node outils/version.js 6.0.1
// sw.js (le nom de la réserve hors ligne, et ce qui fait proposer la mise à jour), app/noyau/outils.js (la version affichée) et chaque ?v= d'index.html.
// Il reste à écrire l'entrée en haut des « Notes de version » du README ; tests/version.test.js vérifie que tout concorde.
const fs = require('fs'), path = require('path'), R = path.join(__dirname, '..') + '/', v = process.argv[2];
if (!/^\d+\.\d+(\.\d+)?$/.test(v || '')) { console.error('Donne la version : node outils/version.js 6.0.1'); process.exit(1); }
const avant = /VERSION = "([\d.]+)"/.exec(fs.readFileSync(R + 'sw.js', 'utf8'))[1]; let n = 0;
const change = (f, re, par) => { const s = fs.readFileSync(R + f, 'utf8'), t = s.replace(re, (...m) => { n++; return par(...m); }); fs.writeFileSync(R + f, t); };
change('sw.js', /VERSION = "[\d.]+"/, () => `VERSION = "${v}"`); change('app/noyau/outils.js', /VERSION = "[\d.]+"/, () => `VERSION = "${v}"`); change('index.html', /(\.(?:js|css))\?v=[\d.]+/g, (m, x) => `${x}?v=${v}`);
console.log(`${avant} → ${v}, à ${n} endroits.${fs.readFileSync(R + 'README.md', 'utf8').includes(`**${v}**`) ? '' : ' Il manque la note de version dans README.md.'}`);
