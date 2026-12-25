// Le plan d'un cours tel que Tako le dessine (2.118), pour le relire comme un élève avant de publier.
// Usage : node plan.js <id>             (lit resultats/<id>.json). Ne modifie rien.
//         node plan.js <id> fiches [page]   les fiches telles que l'élève les lit, sans les phrases de l'instructeur (2.133)
// Affiche chaque position, comment on y arrive, ses bases, ses options (→ arrivée ou ✓ fin) et ses réactions,
// puis « À vérifier » : ce qu'une machine ne peut pas trancher (un passage de dessus à dessous, une fin qui ne se lit pas
// dans la dernière étape, une même action à deux endroits…). Chaque point se tranche en relisant les phrases citées.
const fs = require("fs");
const id = process.argv[2];
if (!id) { console.error("Usage : node plan.js <id>"); process.exit(2); }
const R = JSON.parse(fs.readFileSync(`resultats/${id}.json`, "utf8"));
const plat = t => String(t || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").normalize("NFC").replace(/[’']/g, "'").replace(/[^\p{L}\p{N}']+/gu, " ").trim();
/* la liste fermée vient de verifie.js, pour rester la même */
const POS = JSON.parse(fs.readFileSync(__dirname + "/verifie.js", "utf8").match(/const POS_FIX = (\[[^\]]+\])/)[1]);
const NOM = Object.fromEntries(POS.map(p => [plat(p), p]));
/* toi dessous (ou qui te défends) : passer de l'un à l'autre doit être un renversement, une sortie ou une erreur dite */
const DESSOUS = new Set(["Ta garde fermée", "Ta demi-garde", "Ta garde ouverte", "Sous le mount", "Sous le side control", "Il a ton dos", "Ta tortue", "Sit out"].map(plat));
const NEUTRE = new Set(["Debout", "Collar tie", "Russian tie", "Underhook debout", "Overhook debout", "Body lock debout", "Sa jambe en main", "Il tient ta jambe", "Jambes emmêlées"].map(plat));
const tete = t => plat(String(t || "").split(/[,;(:]/)[0]);
const lig = (f, r) => (f.l || []).filter(x => x.r === r).map(x => String(x.texte || "").trim()).filter(Boolean);
/* 2.133 : la fiche seule, comme sur le téléphone : la raison et l'erreur sous leur étape. C'est la lecture qui montre ce qui manque. */
if (process.argv[3] === "fiches") {
  const T = [["pourquoi", "Pourquoi"], ["grip", "Prises"], ["appui", "Appuis"], ["instr", "Conseils"], ["err", "À éviter"], ["react", "Réactions"], ["next", "Enchaînements"], ["voir", "À regarder"]];
  const B = (R.ch || []).map((f, i) => { const l = f.l || [], E = l.filter(x => x.r === "etape"), o = [`## ${i + 1}. ${f.n}`, ...lig(f, "idee"), ...lig(f, "pos").map(t => "Départ : " + t), ...lig(f, "ctrl").map(t => "Essentiel : " + t)];
    E.forEach((x, k) => { o.push(`${k + 1}. ${x.texte}`); l.filter(y => y.sur === k + 1).forEach(y => o.push(`     (${y.r === "err" ? "à éviter" : y.r === "vu" ? "à l'image" : "pourquoi"}) ${y.texte}`)); });
    T.forEach(([r, n]) => l.filter(x => x.r === r && x.sur == null).forEach(x => o.push(`${n} : ${x.texte}`)));
    return o.concat(lig(f, "vers").map(t => "→ " + t)).join("\n"); });
  const G = [[]]; let t = 0; B.forEach(b => { if (t + b.length > 18000) { G.push([]); t = 0; } G[G.length - 1].push(b); t += b.length; });
  const p = Math.min(G.length, Math.max(1, +process.argv[4] || 1));
  console.log(`Les fiches de ${id}, page ${p} sur ${G.length}\n\n` + G[p - 1].join("\n\n") + (p < G.length ? `\n\nSuite : node plan.js ${id} fiches ${p + 1}` : "")); process.exit(0);
}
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
/* 2.131 : ce qu'aucune règle sûre ne peut refuser, mais qu'un relecteur doit regarder */
const NONGESTE = /^(?:ça |ca |c'est|ce |cette|il |elle |ses |son |sa |le |la |les |un |une |règle|tu es|tu as|tu ne|en général|mais)(?!\s*(?:fois|main|mains|genou|genoux|jambe|pied|bras|coude|tête|poitrine|hanches?)\b)/i;
(R.ch || []).forEach(f => {
  const E = lig(f, "etape");
  E.filter(t => NONGESTE.test(t)).forEach(t => warn.push(`« ${f.n} », étape « ${t.slice(0, 80)} » : est-ce un geste que tu fais ? Sinon, change de rubrique ou écris le geste.`));
  const sac = t => new Set(plat(t.replace(/\([^)]*\)/g, " ")).split(" ").filter(w => w.length > 3));
  E.forEach((t, k) => { const A = sac(t), j = E.slice(0, k).findIndex(u => { const B = sac(u), m = Math.min(A.size, B.size); return m >= 3 && [...A].filter(w => B.has(w)).length / m >= .8; });
    if (j >= 0) warn.push(`« ${f.n} », étapes ${j + 1} et ${k + 1} (« ${t.slice(0, 60)} ») : le même geste redit à une autre démonstration ? Fusionne-les.`); });
  /* 2.133 : une fiche se lit en une minute, et une suite de gestes se retient jusqu'à sept */
  if (E.length > 7) warn.push(`« ${f.n} » a ${E.length} étapes : un geste redit à fusionner, une vérification à passer en "ctrl", ou deux fiches à séparer à une position stable ? Si chaque geste est vraiment nécessaire, garde-les.`);
  const nm = (f.l || []).filter(x => !["pos", "vers"].includes(x.r)).reduce((s, x) => s + String(x.texte || "").split(/\s+/).length, 0);
  if (nm > 220) warn.push(`« ${f.n} » fait ${nm} mots (plus d'une minute de lecture) : retire ce qui est dit deux fois, ou coupe la fiche à une position stable.`);
  lig(f, "react").filter(t => t.includes(":")).forEach(t => { const A = sac(t.split(":").slice(1).join(":")), k = E.findIndex(u => { const B = sac(u); return A.size >= 3 && [...A].filter(w => B.has(w)).length / A.size >= .75; });
    if (k >= 0) warn.push(`« ${f.n} », réaction « ${t.slice(0, 80)} » : ta réponse est déjà l'étape ${k + 1}. Écris la condition dans l'étape et retire la réaction, ou dis ce que la réponse a de différent.`); });
  lig(f, "react").filter(t => !t.includes(":")).forEach(t => warn.push(`« ${f.n} », réaction « ${t.slice(0, 80)} » : la réponse est-elle dite ailleurs dans le cours ?`));
  [...E, ...lig(f, "ctrl"), ...lig(f, "err"), ...lig(f, "instr")].filter(t => t.split(/\s+/).length > 32).forEach(t => warn.push(`« ${f.n} », ligne « ${t.slice(0, 60)}… » : ${t.split(/\s+/).length} mots, sans doute deux consignes.`));
});
/* 2.133 : les raisons et les erreurs sans étape */
{ const X = (R.ch || []).flatMap(f => (f.l || []).filter(x => x.r === "pourquoi" || x.r === "err")), s = X.filter(x => x.sur != null).length;
  if (X.length > 3 && s / X.length < .3) warn.push(`${s} raison${s > 1 ? "s" : ""} ou erreur${s > 1 ? "s" : ""} sur ${X.length} dit${s > 1 ? "sent" : ""} l'étape qu'elle explique ("sur") : ajoute-le à chaque ligne qui parle d'un geste précis.`); }
/* Les phrases qui parlent du corps ou d'une réaction et qu'aucune ligne ne cite : l'auteur vérifie qu'il n'a rien perdu */
{ const D = JSON.parse(require("fs").readFileSync(`demandes/${id}.json`, "utf8"));
  const cit = new Set((R.ch || []).flatMap(f => (f.l || []).flatMap(x => String(x.ids || "").match(/L\d+/g) || [])));
  const CORPS = /\b(?:hands?|arms?|elbows?|knees?|legs?|foot|feet|hips?|heads?|shoulders?|chest|grips?|hooks?|wrists?|ankles?|thighs?|weight|pressure|frames?|because|so that|if he|if they|when he|when they)\b/i, HORS = /subscrib|patreon|link in|description|comment|channel|discount/i;
  const N = (D.lignes || []).filter(x => !cit.has(x.id) && CORPS.test(x.dit || "") && String(x.dit).split(/\s+/).length >= 7 && !HORS.test(x.dit));
  if (N.length) out.push(`\nPhrases non reprises (${N.length}) : un détail utile s'y cache-t-il ?\n` + N.map(x => `- ${x.id} ${String(x.dit).slice(0, 170)}`).join("\n")); }
console.log(out.join("\n"));
console.log(warn.length ? `\nÀ vérifier (${warn.length}) :\n- ` + warn.join("\n- ") : "\nÀ vérifier : rien.");
