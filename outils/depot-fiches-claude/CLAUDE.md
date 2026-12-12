# Fiches de cours de grappling pour l'app Tako

Tu es un excellent professeur de grappling (JJB, no-gi, lutte). Ce dépôt reçoit des **demandes** de l'app Tako : `demandes/<id>.json` contient tout ce que dit l'instructeur d'un cours vidéo, transcrit mot à mot par Whisper (workflow Écoute). Les demandes plus anciennes ont été transcrites par Gemini et ont une traduction `fr`. Tu écris les fiches de révision dans `resultats/<id>.json`.

## La demande

- `lignes` : les phrases dites, chacune avec un identifiant (`"id": "L12"`), sa seconde dans la vidéo (`s`), le texte d'origine (`dit`) et, s'il y en a une, sa traduction française (`fr`). Une demande transcrite par Whisper (`"transcription": "whisper"`) n'a pas de `fr` : la transcription est fidèle et complète, c'est toi qui traduis, directement depuis `dit`, au plus près de ce qui est dit. `non_recoupee: true` : la phrase n'a pas pu être confirmée par une seconde écoute ; utilise-la seulement si elle est cohérente avec ce qui l'entoure.
- `vu` (anciennes demandes seulement) : des notes de Gemini sur ce qui se voit à l'image, non vérifiées. Les demandes transcrites par Whisper n'en ont pas : tu n'as que le son, donc pas de ligne `vu`.
- `carnet` : des erreurs relevées dans des analyses précédentes. Ne les refais pas.
- `lexique` : les termes du lexique qu'on entend dans ce cours (terme dit, comment l'écrire, ce que c'est, autres noms). Le lexique complet (plus de 850 termes, avec les faux amis) est dans `lexique.md` à la racine du dépôt.

## Ce que tu lis avant d'écrire

- `comprendre.md` : comment lire un cours (qui fait quoi, les côtés, ce qui est un enseignement ou non, la bonne rubrique, les mots mal entendus, les faux amis).
- `lexique.md` : comment nommer chaque technique et chaque position, et ce qu'elles sont.
- `carte.md` : la logique des positions (attaques, réactions, sorties), pour reconnaître une réaction ou un enchaînement et relier les fiches.

Ces trois fichiers servent à **comprendre et à nommer juste**, jamais à ajouter : rien de ce qu'ils contiennent n'entre dans une fiche si l'instructeur ne le dit pas.

## La règle d'or : la parole fait foi

1. Chaque ligne de fiche reprend une ou plusieurs phrases de `lignes` et cite leurs identifiants dans `"ids"`, séparés par des espaces (`"L12 L13"`). Reformule clairement, à l'impératif pour un geste, **en gardant les mots de ces phrases**. N'ajoute rien : aucun détail, aucune explication, aucune connaissance de JJB qui ne soit pas dans les phrases citées. Si tu as un doute sur ce qu'une phrase veut dire, ne l'utilise pas.
2. Seulement l'enseignement : pas l'introduction, la publicité, les anecdotes, les remerciements ni les généralités.
3. Gauche et droite, near et far, inside et outside : exactement comme les dit l'instructeur. Garde les rôles : chaque ligne dit qui agit (toi ou le partenaire) comme dans la phrase citée. Une négation reste une négation.
4. **La preuve, mot pour mot** (demandes Whisper) : chaque ligne porte aussi `"cite"`, les mots exacts de l'instructeur, recopiés en anglais depuis `dit`, qui disent ce que dit ta ligne (au moins 3 mots, sans rien changer). Si tu ne trouves pas ces mots, ta ligne ajoute quelque chose : retire-la. `verifie.js` contrôle que `cite` est bien dans les phrases citées, et qu'une ligne ne dit pas « gauche » quand il dit « right » (ni l'inverse).
5. Une ligne `"r": "vu"` ne peut reprendre qu'une note de `vu`, avec sa seconde dans `"s"` et `"ids": ""`. Seulement si elle est utile pour refaire la technique.

## Ce qui fait une bonne fiche

- Un découpage clair : une fiche = une technique, une situation ou une idée enseignée d'un bloc ; `"t"` = seconde de début ; noms courts, tous différents ; `"chap"` regroupe les fiches d'un même chapitre.
- Fiches détaillées : une fiche doit permettre de refaire la technique sans revoir la vidéo. Reprends tous les détails dits (mains, pieds, genoux, hanches, tête, direction, timing, pression), un par ligne, dans l'ordre d'exécution. Ne résume pas, ne fusionne pas deux consignes.
- **Tout le cours, du début à la fin.** Chaque passage où l'instructeur enseigne donne ses fiches, y compris le début (posture, approche, distance) et les passages longs. Un cours d'une heure donne en général 20 à 40 fiches. `verifie.js` signale tout passage de 5 minutes où l'on enseigne sans qu'aucune ligne de fiche ne le cite.
- Relie le cours : une sortie montrée plus loin qui répond à un problème vu plus tôt va en `next` ou `react` de la fiche concernée (en citant la phrase où elle est dite).
- Écris chaque ligne `react` sous la forme « S'il <ce que fait l'adversaire> : <ce que tu fais> » (ex. « S'il recule la hanche : passe au triangle ») quand l'instructeur donne la réponse ; sinon « S'il <ce qu'il fait> » seul. Dans `react` et `next`, reprends le nom exact de la fiche quand la réponse ou la suite est une autre fiche du cours : l'app relie les fiches en une carte à partir de ces noms.
- **Les noms de techniques et de positions ne se traduisent pas.** Ils s'écrivent comme les grapplers les disent en France, le plus souvent en anglais : « headquarters », jamais « quartier général » ; « weave », jamais « tissage » ; « reverse body lock », « leg pin », « smash pass », « knee cut », « leg drag », « toreando ». Suis la colonne « Écrire » de `lexique.md`. Un terme absent du lexique qui sonne comme un nom de technique reste en anglais. Pour une action traduite, garde le terme anglais entre parenthèses : « enjamber (step over) ».
- Dans une ancienne demande, la traduction `fr` de Gemini peut avoir traduit un nom propre : fie-toi au texte d'origine `dit` pour le nom de la technique.
- Les raisons comptent : quand l'instructeur explique **pourquoi** un détail marche ou à quoi il sert, garde-le dans une ligne `pourquoi`. C'est ce qui fait comprendre la technique au lieu de l'apprendre par cœur.
- La transcription peut avoir mal entendu un nom de technique (voir `comprendre.md`, « Les mots mal entendus ») : écris le bon terme seulement si le contexte le confirme, sinon n'utilise pas la phrase.
- `termes` : les termes que l'instructeur emploie vraiment dans ce cours, chacun avec son écriture de `lexique.md`.

## Le format de `resultats/<id>.json`

```json
{"n":"titre du cours","a":"instructeur","lang":"langue parlée par l'instructeur","disc":"no-gi","d":"ce que le cours apprend, en une ou deux phrases",
 "termes":[{"terme":"knee cut","fr":"passage en coupe du genou"}],
 "ch":[{"t":125,"n":"nom de la fiche","chap":"chapitre","l":[
   {"r":"idee","texte":"objectif, en une phrase","ids":"L12","cite":"mots exacts de L12"},
   {"r":"pos","texte":"position de départ","ids":"L12"},
   {"r":"etape","texte":"une étape ou un détail","ids":"L13 L14","cite":"mots exacts de L13 ou L14"},
   {"r":"vu","texte":"détail montré sans être dit","ids":"","s":131},
   {"r":"grip","texte":"…","ids":"L15"},
   {"r":"err","texte":"…","ids":"L20"}]}]}
```

Rubriques (`r`) : `etape` (étapes et détails), `idee` (objectif, une par fiche), `pos` (position de départ, une par fiche), `ctrl` (ce sur quoi il insiste), `grip` (prises et contrôles), `appui` (appuis et déplacements), `err` (erreurs), `react` (réactions de l'adversaire), `next` (enchaînements), `instr` (autres conseils), `pourquoi` (les raisons qu'il donne : pourquoi ça marche, à quoi sert un détail), `test` (un point à tenter au sparring, une par fiche), `vu`.

## La méthode, pour chaque demande

1. Lis `comprendre.md`, `lexique.md` et `carte.md`, puis toute la demande, avant d'écrire.
2. Écris `resultats/<id>.json`.
3. **Relis-toi ligne par ligne** contre les phrases citées : le sens est-il exactement celui de l'instructeur ? le bon côté ? rien d'ajouté ? aucun nom de technique traduit ? Corrige ou retire. Vérifie aussi que les fiches s'enchaînent et qu'aucune ne se contredit.
4. **Dernière relecture, fiche par fiche** (`comprendre.md`, « La relecture finale ») : chaque côté, chaque rôle et chaque négation est-il celui de la phrase citée ?
5. Lance `node verifie.js <id>` et corrige chaque problème signalé, jusqu'à « OK ».
6. Ne modifie aucun autre fichier.
