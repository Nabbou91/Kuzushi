// Lire un cours page par page, et l'écrire partie par partie (2.132) : un long cours ne tient ni dans une lecture ni dans une écriture.
//   node phrases.js <id>            → le cours en bref, les termes entendus, et la page 1
//   node phrases.js <id> <page>     → une page de phrases : L12 [1:23, 83 s] ce que dit l'instructeur
//   node phrases.js assemble <id>   → parties/<id>-01.json, -02… (chacun {"ch":[…],"termes":[…]}, le premier avec n, a, lang, disc, d) → resultats/<id>.json
"use strict";
const fs = require("fs"), path = require("path"), PAGE = 14000;
const [a, b] = process.argv.slice(2), mm = t => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, "0")}`;
/* une ligne de fiche par ligne de fichier : lisible, et facile à corriger avec Edit */
const ecrire = R => { const {ch, termes, ...t} = R, J = JSON.stringify;
  return `{${Object.entries(t).map(([k, v]) => `${J(k)}:${J(v)}`).join(",")},\n"termes":[\n${(termes || []).map(x => J(x)).join(",\n")}],\n"ch":[\n${ch.map(({l, ...f}) => `{${Object.entries(f).map(([k, v]) => `${J(k)}:${J(v)}`).join(",")},"l":[\n${(l || []).map(x => " " + J(x)).join(",\n")}]}`).join(",\n")}]}\n`; };
if (a === "assemble") {
  const F = fs.existsSync("parties") ? fs.readdirSync("parties").filter(f => f.startsWith(b + "-") && /^\d+\.json$/.test(f.slice(b.length + 1))).sort() : [];
  if (!F.length) { console.error(`Aucun fichier parties/${b}-01.json.`); process.exit(2); }
  const O = F.map(f => { try { return JSON.parse(fs.readFileSync(path.join("parties", f), "utf8")); } catch (e) { console.error(`parties/${f} n'est pas un JSON valide : ${e.message}`); process.exit(1); } });
  const T = new Map(); O.forEach(o => (o.termes || []).forEach(x => { const k = String(x.terme || "").toLowerCase(); if (k && !T.has(k)) T.set(k, x); }));
  const {ch, termes, ...tete} = O[0]; fs.writeFileSync(`resultats/${b}.json`, ecrire({...tete, termes:[...T.values()], ch:O.flatMap(o => o.ch || [])}));
  console.log(`resultats/${b}.json : ${F.length} partie(s), ${O.reduce((n, o) => n + (o.ch || []).length, 0)} fiches, ${T.size} termes.`); process.exit(0);
}
if (!a) { console.error("Usage : node phrases.js <id> [page]   ou   node phrases.js assemble <id>"); process.exit(2); }
const D = JSON.parse(fs.readFileSync(`demandes/${a}.json`, "utf8")), pages = [[]], VD = D.videos || []; let n = 0, vu = -1;
for (const x of D.lignes || []) { const q = VD.findIndex(v => x.s >= v.debut && x.s < v.debut + v.duree), tv = q >= 0 && q !== vu ? `\n=== Vidéo ${q + 1} sur ${VD.length} : « ${VD[q].titre} », de ${VD[q].debut} s à ${VD[q].debut + VD[q].duree} s ===\n` : ""; if (q >= 0) vu = q;
  const t = tv + `${x.id} [${mm(x.s)}, ${x.s} s] ${x.dit}${x.fr ? `\n   (fr) ${x.fr}` : ""}${x.non_recoupee ? " (non recoupée)" : ""}`; if (n + t.length > PAGE) { pages.push([]); n = 0; } pages[pages.length - 1].push(t); n += t.length + 1; }
const p = Math.min(pages.length, Math.max(1, +b || 1));
if (p === 1) { console.log(`« ${D.titre || a} », ${mm(D.duree || 0)}, langue : ${D.langue || "en"}, ${(D.lignes || []).length} phrases, ${pages.length} page(s)${VD.length ? `, ${VD.length} vidéos à la suite (CLAUDE.md, « Un cours en plusieurs vidéos »)` : ""}.`);
  if (D.carnet?.length) console.log("Erreurs passées à ne pas refaire :\n" + D.carnet.map(x => "- " + (typeof x === "string" ? x : JSON.stringify(x))).join("\n"));
  console.log("Termes entendus : " + (Array.isArray(D.lexique) ? D.lexique.map(x => `${x.terme} → ${x.ecrire}`).join(" ; ") : String(D.lexique || ""))); }
if ((D.vu || []).length && p === 1) console.log("Notes « vu » : " + D.vu.map(x => `[${x.s} s] ${x.texte || x.vu || ""}`).join(" ; "));
console.log(`\n--- Page ${p} sur ${pages.length} ---\n` + pages[p - 1].join("\n"));
if (p < pages.length) console.log(`\nSuite : node phrases.js ${a} ${p + 1}`);
