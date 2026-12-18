// Le plan d'un cours tel que Tako le dessine (2.118), pour le relire comme un élève avant de publier.
// Usage : node plan.js <id>     (lit resultats/<id>.json). Ne modifie rien.
// Affiche chaque position, comment on y arrive, ses bases, ses options (→ arrivée ou ✓ fin) et ses réactions,
// puis « À vérifier » : ce qu'une machine ne peut pas trancher (un passage de dessus à dessous, une fin qui ne se lit pas
// dans la dernière étape, une même action à deux endroits…). Chaque point se tranche en relisant les phrases citées.
const fs = require("fs");
const id = process.argv[2];
if (!id) { console.error("Usage : node plan.js <id>"); process.exit(2); }
const R = JSON.parse(fs.readFileSync(`resultats/${id}.json`, "utf8"));
const plat = t => String(t || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[’']/g, "'").replace(/[^a-z0-9']+/g, " ").trim();
/* la liste fermée vient de verifie.js, pour rester la même */
const POS = JSON.parse(fs.readFileSync(__dirname + "/verifie.js", "utf8").match(/const POS_FIX = (\[[^\]]+\])/)[1]);
const NOM = Object.fromEntries(POS.map(p => [plat(p), p]));
/* toi dessous (ou qui te défends) : passer de l'un à l'autre doit être un renversement, une sortie ou une erreur dite */
const DESSOUS = new Set(["Ta garde fermée", "Ta demi-garde", "Ta garde ouverte", "Sous le mount", "Sous le side control", "Il a ton dos", "Ta tortue", "Sit out"].map(plat));
const NEUTRE = new Set(["Debout", "Jambes emmêlées"].map(plat));
const tete = t => plat(String(t || "").split(/[,;(:]/)[0]);
const lig = (f, r) => (f.l || []).filter(x => x.r === r).map(x => String(x.texte || "").trim()).filter(Boolean);
const F = (R.ch || []).map((f, i) => {
  const pos = lig(f, "pos")[0] || "", vers = lig(f, "vers")[0] || "", E = lig(f, "etape");
  return {i, n: f.n, base: f.type === "base", pos, b: tete(pos), vers, vb: /^fin\s*:/i.test(vers) ? null : tete(vers), fin: (vers.match(/^fin\s*:\s*(.+)$/i) || [])[1] || "",
    der: E[E.length - 1] || "", react: lig(f, "react"), dep: lig(f, "next").some(t => /^\s*D[ée]part\s*:/i.test(t))};
});
const ordre = [...new Set(F.map(f => f.b).filter(Boolean))];
const nom = b => NOM[b] || b;
const vient = b => F.filter(f => !f.base && f.vb === b && f.b !== b);
const out = [], warn = [];
out.push(`Plan de ${id} — ${R.n || ""}`);
/* parcours depuis la première position, en suivant les arrivées */
const vu = new Set(), file = [];
if (ordre[0]) { vu.add(ordre[0]); file.push(ordre[0]); }
F.filter(f => f.dep && f.b).forEach(f => { if (!vu.has(f.b)) { vu.add(f.b); file.push(f.b); } });
while (file.length) { const a = file.shift(); F.filter(f => f.b === a && !f.base && f.vb && !vu.has(f.vb)).forEach(f => { vu.add(f.vb); file.push(f.vb); }); }
const toutes = [...ordre, ...[...new Set(F.map(f => f.vb).filter(Boolean))].filter(b => !ordre.includes(b))];
toutes.forEach((b, k) => {
  const ici = F.filter(f => f.b === b), opts = ici.filter(f => !f.base), bases = ici.filter(f => f.base), arr = vient(b);
  const comment = k === 0 ? "départ du cours" : ici.some(f => f.dep) ? "nouveau départ (« Départ : »)" : arr.length ? "par " + arr.map(f => `« ${f.n} »`).join(", ") : "RIEN N'Y MÈNE";
  out.push(`\n== ${nom(b)}${ordre.includes(b) ? "" : " (arrivée seulement)"} — ${comment}`);
  bases.forEach(f => out.push(`   base : ${f.n}`));
  opts.forEach(f => {
    out.push(`   • ${f.n}  ${f.vb ? "→ " + nom(f.vb) : f.fin ? "✓ " + f.fin : "(AUCUNE ARRIVÉE)"}${f.pos && plat(f.pos) !== b ? `   [cas : ${f.pos}]` : ""}`);
    if (f.der) out.push(`       dernière étape : ${f.der.slice(0, 140)}`);
    f.react.forEach(t => out.push(`       ${t.slice(0, 140)}`));
  });
  if (!opts.length && ordre.includes(b)) warn.push(`« ${nom(b)} » n'a que des bases, aucune option : l'élève y arrive et ne sait pas quoi faire. Une option du cours y commence-t-elle ?`);
});
/* les points à trancher en relisant */
F.filter(f => !f.base && f.b && f.vb).forEach(f => {
  const a = DESSOUS.has(f.b), z = DESSOUS.has(f.vb);
  if (!NEUTRE.has(f.b) && !NEUTRE.has(f.vb) && a !== z) warn.push(`« ${f.n} » va de « ${nom(f.b)} » (${a ? "dessous" : "dessus"}) à « ${nom(f.vb)} » (${z ? "dessous" : "dessus"}) : est-ce bien un ${a ? "renversement ou une sortie" : "retournement subi"} que dit l'instructeur ? Sinon corrige "pos" ou "vers".`);
});
F.filter(f => !f.base && f.fin && /soumission|finis|tap/i.test(f.fin) && !/soumission|finis|finir|tap|serre|étrangl|clé|lock|choke|arm ?bar|kimura|d'arce|guillotine|triangle|heel|kneebar/i.test(f.der + " " + f.n)).forEach(f =>
  warn.push(`« ${f.n} » finit en « ${f.fin} », mais ni son titre ni sa dernière étape ne parlent d'une soumission : vérifie la fin.`));
const titres = new Map(); F.filter(f => !f.base).forEach(f => { const k = plat(f.n); if (titres.has(k) && titres.get(k) !== f.b) warn.push(`« ${f.n} » est une option de deux positions différentes : une technique, une fiche.`); titres.set(k, f.b); });
ordre.filter(b => !vu.has(b)).forEach(b => warn.push(`« ${nom(b)} » n'est atteinte par aucune arrivée depuis le départ.`));
F.filter(f => !f.base && f.vb && f.vb === f.b).forEach(f => warn.push(`« ${f.n} » arrive là où elle part : c'est une base, ou son arrivée est ailleurs.`));
console.log(out.join("\n"));
console.log(warn.length ? `\nÀ vérifier (${warn.length}) :\n- ` + warn.join("\n- ") : "\nÀ vérifier : rien.");
