// Mesure la justesse d'un cours de fiches (2.117) : le plan (arrivées, positions reliées) et la lisibilité des lignes.
// Usage : node audit.js <id> [<id> …]    (lit demandes/<id>.json et resultats/<id>.json)
//         node audit.js tout              (tous les résultats qui ont des fiches)
// Ne modifie rien. Le contrôle complet reste `node verifie.js <id>`.
const fs = require("fs"), { execFileSync } = require("child_process");
const plat = t => String(t || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").normalize("NFC").replace(/[’']/g, "'").replace(/[^\p{L}\p{N}']+/gu, " ").trim();
const DEIC = /(?<![\wÀ-ÿ])(?:ici|comme (?:ça|ca|ceci|cela)|de cette fa[çc]on|ce truc|là-dessus|par là|et voilà|boom|finis là)(?![\wÀ-ÿ])/i;
const tete = t => plat(String(t || "").split(/[,;(:]/)[0]);
let ids = process.argv.slice(2);
if (ids[0] === "tout") ids = fs.readdirSync("resultats").filter(f => f.endsWith(".json")).map(f => f.slice(0, -5));
if (!ids.length) { console.error("Usage : node audit.js <id> [<id> …] | tout"); process.exit(2); }
const pct = (a, b) => b ? Math.round(a / b * 100) + " %" : "–";
for (const id of ids) {
  let R; try { R = JSON.parse(fs.readFileSync(`resultats/${id}.json`, "utf8")); } catch { continue; }
  if (!Array.isArray(R.ch) || !R.ch.length) continue;
  const ligne = (f, r) => (f.l || []).filter(x => x.r === r).map(x => String(x.texte || "").trim());
  const act = R.ch.filter(f => f.type !== "base"), pos = R.ch.map(f => tete(ligne(f, "pos")[0]));
  const vers = R.ch.map(f => ligne(f, "vers")[0] || ""), suite = R.ch.map(f => [...ligne(f, "next"), ...ligne(f, "react")].map(t => (t.match(/^\s*(?:→\s*)?Suite\s*:\s*(.+)$/i) || [])[1]).filter(Boolean).map(tete));
  const fins = vers.filter(v => /^fin\s*:/i.test(v)).length, avec = act.filter(f => { const i = R.ch.indexOf(f); return vers[i] || suite[i].length; }).length;
  /* le plan : depuis la première position, en suivant les arrivées (vers ou « Suite : ») */
  const P = [...new Set(pos.filter(Boolean))], dep = new Set(R.ch.flatMap((f, i) => ligne(f, "next").filter(t => /^\s*D[ée]part\s*:/i.test(t)).map(() => pos[i])));
  const vu = new Set(P.length ? [P[0], ...dep] : []), file = [...vu];
  while (file.length) { const a = file.shift(); R.ch.forEach((f, i) => { if (pos[i] !== a) return; [tete(vers[i]), ...suite[i]].filter(b => b && !vu.has(b)).forEach(b => { vu.add(b); file.push(b); }); }); }
  const seules = P.filter(p => !vu.has(p));
  const L = R.ch.flatMap(f => (f.l || []).filter(x => x.r !== "vers"));
  const deic = L.filter(x => DEIC.test(String(x.texte || ""))).length;
  const reactKo = L.filter(x => x.r === "react" && !/^\s*(?:→\s*)?Suite\s*:/i.test(x.texte || "") && !/^(?:s['’]ils?\b|si\s)/i.test(String(x.texte || "").trim())).length;
  let ctrl = "OK"; try { execFileSync("node", ["verifie.js", id], {stdio:"pipe"}); } catch (e) { ctrl = (String(e.stdout || "").match(/^(\d+) problème/) || [, "?"])[1] + " problème(s)"; }
  console.log(`\n${id} — ${R.n || ""}`);
  console.log(`  fiches ${R.ch.length} · actions ${act.length} · bases ${R.ch.length - act.length}`);
  console.log(`  plan : ${avec}/${act.length} actions avec une arrivée (${pct(avec, act.length)}), dont ${fins} « Fin : … » · positions ${P.length}, reliées ${P.length - seules.length}${seules.length ? ` · seules : ${seules.join(", ")}` : ""}`);
  console.log(`  lignes : ${L.length} · renvois à la vidéo ${deic} · réactions mal formées ${reactKo}`);
  console.log(`  verifie.js : ${ctrl}`);
}
