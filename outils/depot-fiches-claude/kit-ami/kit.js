// Le kit de l'IA d'un ami : tout ce qu'il faut pour écrire des fiches comme le Claude du dépôt, sans dépôt ni outils.
//   node kit-ami/kit.js        refait 2-vocabulaire.md, 3-carte.md, 4-exemple.md et kit-complet.md, puis contrôle le tout
// Écrits à la main : 1-consigne.md, 5-relecture.md, exemple.json ([demande, fiches], un cours inventé). Le reste vient de lexique.md,
// comprendre.md et carte.md : après un changement là-bas (ou dans CLAUDE.md, verifie.js), relancer ce script et relire 1-consigne.md.
"use strict";
const fs = require("fs"), path = require("path"), os = require("os"), {execFileSync} = require("child_process");
const K = __dirname, D = path.join(K, ".."), lis = f => fs.readFileSync(path.join(D, f), "utf8"), ecris = (f, t) => fs.writeFileSync(path.join(K, f), t.trim() + "\n");
/* 2. Le vocabulaire : les 875 termes, puis les mots que la transcription entend de travers */
const lex = lis("lexique.md"), nb = /: (\d+) termes/.exec(lex)[1], ouie = /<!-- ouie -->\n([\s\S]+?)<!-- \/ouie -->/.exec(lis("comprendre.md"))[1].trim();
ecris("2-vocabulaire.md", `# Le vocabulaire du grappling (JJB, no-gi, lutte, judo)

${nb} termes. Il sert à **nommer juste** et à **comprendre**, jamais à ajouter : une fiche ne contient que ce que disent les phrases citées.

- **Écrire** : la seule façon d'écrire ce terme dans une fiche. Quand elle reprend l'anglais, c'est un nom propre : ne le traduis jamais.
- **Ce que c'est** : pour comprendre l'instructeur et choisir la bonne rubrique. Ne recopie pas cette définition dans une étape.
- **Aussi** : les autres noms du même geste, et les faux amis.

${lex.slice(lex.indexOf("\n## Positions et gardes")).trim()}

## Les mots mal entendus

La transcription automatique écrit souvent de travers. Écris le bon terme seulement si la position et les phrases voisines le confirment ; \`cite\` garde toujours les mots tels qu'ils sont transcrits.

${ouie}`);
/* 3. La carte : la logique des positions, sans la liste fermée (elle est dans la consigne) */
const carte = lis("carte.md");
ecris("3-carte.md", `# La carte des positions

D'une position on attaque, l'adversaire réagit, on enchaîne ou on sort. Cette carte donne cette logique pour que tu **reconnaisses** ce que l'instructeur montre : la position de départ qu'il ne nomme qu'à moitié, une réaction, une suite, un mot mal transcrit qui ne colle pas avec la position.

**Elle ne sert jamais à remplir une fiche.** Une attaque ou une réaction d'ici n'entre dans une fiche que si l'instructeur la dit. S'il dit autre chose, c'est lui qui a raison.

${carte.slice(carte.indexOf("\n## Garde fermée (dessous)")).trim()}`);
/* 4. L'exemple : le cours, ses fiches, et pourquoi elles sont bonnes */
const [dem, res] = JSON.parse(fs.readFileSync(path.join(K, "exemple.json"), "utf8"));
const joli = R => { const {ch, termes, ...t} = R; return `{${JSON.stringify(t).slice(1, -1)},\n "termes":[${termes.map(x => JSON.stringify(x)).join(",\n  ")}],\n "ch":[\n${ch.map(({l, ...f}) => ` {${JSON.stringify(f).slice(1, -1)},"l":[\n${l.map(x => "   " + JSON.stringify(x)).join(",\n")}]}`).join(",\n")}]}`; };
ecris("4-exemple.md", `# Un exemple complet

Un petit cours inventé de trois minutes, puis ses fiches telles qu'il faut les rendre. Ne recopie jamais ces phrases : regarde comment c'est fait.

## Le cours

| | s | dit |
|---|---|---|
${dem.lignes.map(x => `| ${x.id} | ${x.s} | ${x.dit} |`).join("\n")}

## La réponse

\`\`\`json
${joli(res)}
\`\`\`

## Pourquoi ces fiches sont bonnes

- **Rien d'inutile** : l'abonnement (L1), l'anecdote (L3), « let me do that again » (L11) et le lien (L23) ne donnent aucune ligne.
- **Le mot mal entendu** : L2 dit « need cut ». La position (headquarters) et la suite (le genou qui traverse la cuisse) le confirment : c'est « knee cut ».
- **Une seule démonstration** : la main et l'underhook sont dits deux fois (L6 et L12, L7 et L12). Une étape chacun, qui cite les deux phrases. La poitrine lourde n'est dite que la deuxième fois : elle devient une étape, **à sa place**, avant de glisser.
- **Montré sans être dit** (L10, « I just go like this ») : une ligne \`voir\`, pas une étape inventée.
- **« Don't let him »** (L8) est une erreur à éviter, rangée sous l'étape 2 avec \`sur\`. La raison de L13 est sous l'étape 3, celle qu'elle explique.
- **La question** (L15) : seule la réponse compte, et comme elle décide de tout, elle passe en \`ctrl\`.
- **La réaction** (L16) dit ce qu'il fait, et nomme la fiche qui y répond par son **titre exact**.
- **Le plan se suit** : Headquarters → Side control, ou Headquarters → Back step → Side control. Aucune position ne reste seule.
- **La base** (tenir le headquarters) est une fiche \`"type":"base"\`, sans \`vers\`.
- **Les côtés** : « ta main gauche », « son genou droit », « son bras éloigné », exactement comme il les dit.

## La même chose, ratée

| Raté | Pourquoi | Bon |
|---|---|---|
| « Fais le knee cut comme ça » | on ne voit pas la vidéo | « Glisse ton genou droit en travers de sa cuisse, jusqu'au sol » |
| « Contrôle bien son bras » | quel bras, comment ? | « Passe ton bras droit sous son bras éloigné : c'est ton underhook » |
| « Attrape son col avec ta main droite » | personne ne le dit : ajouté de mémoire | rien |
| \`etape\` « Laisse-le prendre l'underhook » | la négation a disparu | \`err\` « Ne le laisse pas prendre l'underhook en premier : … » |
| \`react\` « Le knee shield est dangereux » | ce n'est pas ce qu'il fait | « S'il met son genou gauche en travers de ta poitrine : … » |
| titre « Pourquoi mettre de la pression » | une explication n'est pas une option | un \`pourquoi\` sous l'étape concernée |
| \`idee\` « C'est très important » | ne dit pas ce qu'on obtient | « Traverser sa cuisse avec ton genou pour arriver en side control » |
| \`pos\` « Quand il a mis son knee shield » | hors de la liste fermée | « Headquarters, bloqué par le knee shield » |
| \`cite\` « push his knee down » | les mots exacts sont « push his right knee down » | recopie sans rien enlever |`);
/* Tout en un seul fichier, pour une IA qui n'en prend qu'un */
const P = ["1-consigne.md", "4-exemple.md", "5-relecture.md", "3-carte.md", "2-vocabulaire.md"], txt = f => fs.readFileSync(path.join(K, f), "utf8").trim();
ecris("kit-complet.md", P.map(f => `<!-- ${f} -->\n${txt(f)}`).join("\n\n\n"));
/* ---------- Contrôles : l'exemple passe le vrai verifie.js et le vrai plan.js ; la consigne dit la même liste et les mêmes rubriques que le contrôle */
const pb = [], V = lis("verifie.js"), POS = JSON.parse(/const POS_FIX = (\[[^\]]+\])/.exec(V)[1]), RUB = JSON.parse(/const RUB = (\[[^\]]+\])/.exec(V)[1]), C = txt("1-consigne.md");
const liste = /recopié lettre pour lettre :\n\n(.+)\n/.exec(C)?.[1].split(" · ") || [], m = [...POS].filter(x => !liste.includes(x)), t = liste.filter(x => !POS.includes(x)); if (m.length || t.length) pb.push(`liste fermée : manque ${m.join(", ") || "rien"} ; en trop ${t.join(", ") || "rien"}`);
RUB.filter(r => r !== "vu" && !C.includes("`" + r + "`")).forEach(r => pb.push(`rubrique jamais expliquée : ${r}`));
[...C.matchAll(/^\| (`[a-z]+`(?:, `[a-z]+`)*) \|/gm)].flatMap(x => x[1].match(/[a-z]+/g)).filter(r => r !== "r" && !RUB.includes(r)).forEach(r => pb.push(`rubrique inconnue du contrôle : ${r}`));
P.forEach(f => { const x = /node (?:verifie|plan|phrases)|resultats\/|demandes\/|\bGemini\b|\bGitHub\b/.exec(txt(f)); if (x) pb.push(`${f} parle d'un outil que l'ami n'a pas : ${x[0]}`); });
/* Le guide court (court.md, relire.md), celui que l'app envoie : la même liste, les mêmes rubriques, assez court pour ChatGPT gratuit, et son exemple passe le contrôle */
{ const c = txt("court.md"), li = [...c.slice(c.indexOf("# 3."), c.indexOf("# 4.")).matchAll(/\*\*([^*]+)\*\*/g)].map(x => x[1]), m = POS.filter(x => !li.includes(x)); if (m.length) pb.push(`court.md, positions oubliées : ${m.join(", ")}`);
  RUB.filter(r => !["vu", "test"].includes(r) && !c.includes("`" + r + "`")).forEach(r => pb.push(`court.md, rubrique jamais expliquée : ${r}`)); if (c.length > 14500) pb.push(`court.md : ${c.length} caractères, trop long, une IA légère le survolerait`);
  ["court.md", "relire.md", "prof.md"].forEach(f => { const x = /node (?:verifie|plan|phrases)|resultats\/|demandes\/|\bGemini\b|\bGitHub\b/.exec(txt(f)); if (x) pb.push(`${f} parle d'un outil que l'ami n'a pas : ${x[0]}`); });
  const pr = txt("prof.md"), mp = POS.filter(x => !pr.includes(x)); if (mp.length) pb.push(`prof.md, positions oubliées : ${mp.join(", ")}`); try { JSON.parse(/\n(\{"note":7,[\s\S]+?\n\]\})\n/.exec(pr)[1]); } catch (e) { pb.push("prof.md, l'exemple de réponse n'est pas un JSON valide : " + e.message); }
  const L = [...c.matchAll(/`(L\d+) \[(\d+)\] ([^`]+)`/g)].map(x => ({id:x[1], s:+x[2], dit:x[3]})), R = JSON.parse(/```json\n([\s\S]+?)```/.exec(c)[1]), D2 = fs.mkdtempSync(path.join(os.tmpdir(), "court-")); ["demandes", "resultats"].forEach(d => fs.mkdirSync(path.join(D2, d)));
  fs.writeFileSync(path.join(D2, "demandes/ex.json"), JSON.stringify({id:"ex", v:3, duree:90, lexique:[], lignes:L})); fs.writeFileSync(path.join(D2, "resultats/ex.json"), JSON.stringify(R)); try { execFileSync(process.execPath, [path.join(D, "verifie.js"), "ex"], {cwd:D2, encoding:"utf8"}); } catch (e) { pb.push("court.md, son exemple est refusé : " + e.stdout); } fs.rmSync(D2, {recursive:true}); }
const T = fs.mkdtempSync(path.join(os.tmpdir(), "kit-")); for (const d of ["demandes", "resultats"]) fs.mkdirSync(path.join(T, d));
fs.writeFileSync(path.join(T, "demandes/ex.json"), JSON.stringify(dem)); fs.writeFileSync(path.join(T, "resultats/ex.json"), JSON.stringify(res));
const lance = s => { try { return [0, execFileSync(process.execPath, [path.join(D, s), "ex"], {cwd:T, encoding:"utf8"})]; } catch (e) { return [1, String(e.stdout || e.message)]; } };
const [v, vo] = lance("verifie.js"), [, po] = lance("plan.js"); fs.rmSync(T, {recursive:true}); if (v) pb.push("l'exemple est refusé : " + vo); if (!/À vérifier : rien\./.test(po) || /Phrases non reprises/.test(po)) pb.push("le plan de l'exemple : " + po.slice(-600));
const jet = f => Math.round(txt(f).length / 3.4 / 100) / 10; console.log(P.concat("kit-complet.md").map(f => `${f.padEnd(18)} ${String(txt(f).length).padStart(6)} caractères, environ ${jet(f)} k jetons`).join("\n")); console.log(pb.length ? "PROBLÈMES\n- " + pb.join("\n- ") : `OK : ${POS.length} positions, ${RUB.length - 1} rubriques, ${nb} termes, exemple accepté.`); process.exitCode = pb.length ? 1 : 0;
