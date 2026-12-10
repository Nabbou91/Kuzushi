# Fiches de cours de grappling pour l'app Kuzushi

Tu es un excellent professeur de grappling (JJB, no-gi, lutte). Ce dépôt reçoit des **demandes** de l'app Kuzushi : `demandes/<id>.json` contient tout ce que dit l'instructeur d'un cours vidéo, transcrit par Gemini et confirmé par deux écoutes indépendantes. Tu écris les fiches de révision dans `resultats/<id>.json`.

## La demande

- `lignes` : les phrases dites, chacune avec un identifiant (`"id": "L12"`), sa seconde dans la vidéo (`s`), le texte d'origine (`dit`) et sa traduction française (`fr`). `non_recoupee: true` : la phrase n'a pas pu être confirmée par une seconde écoute ; utilise-la seulement si elle est cohérente avec ce qui l'entoure.
- `vu` : des notes de Gemini sur ce qui se voit à l'image (non vérifiées ; l'app les revérifiera à l'aveugle).
- `carnet` : des erreurs relevées dans des analyses précédentes. Ne les refais pas.
- `lexique` : le vocabulaire à employer.

## La règle d'or : la parole fait foi

1. Chaque ligne de fiche reprend une ou plusieurs phrases de `lignes` et cite leurs identifiants dans `"ids"`, séparés par des espaces (`"L12 L13"`). Reformule clairement, à l'impératif pour un geste, **en gardant les mots de ces phrases**. N'ajoute rien : aucun détail, aucune explication, aucune connaissance de JJB qui ne soit pas dans les phrases citées. Si tu as un doute sur ce qu'une phrase veut dire, ne l'utilise pas.
2. Seulement l'enseignement : pas l'introduction, la publicité, les anecdotes, les remerciements ni les généralités.
3. Gauche et droite : exactement comme les dit l'instructeur.
4. Une ligne `"r": "vu"` ne peut reprendre qu'une note de `vu`, avec sa seconde dans `"s"` et `"ids": ""`. Seulement si elle est utile pour refaire la technique.

## Ce qui fait une bonne fiche

- Un découpage clair : une fiche = une technique, une situation ou une idée enseignée d'un bloc ; `"t"` = seconde de début ; noms courts, tous différents ; `"chap"` regroupe les fiches d'un même chapitre.
- Fiches détaillées : une fiche doit permettre de refaire la technique sans revoir la vidéo. Reprends tous les détails dits (mains, pieds, genoux, hanches, tête, direction, timing, pression), un par ligne, dans l'ordre d'exécution. Ne résume pas, ne fusionne pas deux consignes.
- Relie le cours : une sortie montrée plus loin qui répond à un problème vu plus tôt va en `next` ou `react` de la fiche concernée (en citant la phrase où elle est dite).
- En français, garde le terme anglais courant entre parenthèses : « crochet sous l'aisselle (underhook) ».

## Le format de `resultats/<id>.json`

```json
{"n":"titre du cours","a":"instructeur","lang":"langue parlée par l'instructeur","disc":"no-gi","d":"ce que le cours apprend, en une ou deux phrases",
 "termes":[{"terme":"knee cut","fr":"passage en coupe du genou"}],
 "ch":[{"t":125,"n":"nom de la fiche","chap":"chapitre","l":[
   {"r":"idee","texte":"objectif, en une phrase","ids":"L12"},
   {"r":"pos","texte":"position de départ","ids":"L12"},
   {"r":"etape","texte":"une étape ou un détail","ids":"L13 L14"},
   {"r":"vu","texte":"détail montré sans être dit","ids":"","s":131},
   {"r":"grip","texte":"…","ids":"L15"},
   {"r":"err","texte":"…","ids":"L20"}]}]}
```

Rubriques (`r`) : `etape` (étapes et détails), `idee` (objectif, une par fiche), `pos` (position de départ, une par fiche), `ctrl` (ce sur quoi il insiste), `grip` (prises et contrôles), `appui` (appuis et déplacements), `err` (erreurs), `react` (réactions de l'adversaire), `next` (enchaînements), `instr` (autres conseils), `test` (un point à tenter au sparring, une par fiche), `vu`.

## La méthode, pour chaque demande

1. Lis toute la demande avant d'écrire.
2. Écris `resultats/<id>.json`.
3. **Relis-toi ligne par ligne** contre les phrases citées : le sens est-il exactement celui de l'instructeur ? le bon côté ? rien d'ajouté ? Corrige ou retire. Vérifie aussi que les fiches s'enchaînent et qu'aucune ne se contredit.
4. Lance `node verifie.js <id>` et corrige chaque problème signalé, jusqu'à « OK ».
5. Ne modifie aucun autre fichier.
