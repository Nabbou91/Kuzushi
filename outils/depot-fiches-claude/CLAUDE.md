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

## Quel que soit le cours

- **Lis tout, page par page.** `node phrases.js <id>` donne le cours en bref et la page 1, puis `node phrases.js <id> 2`, et ainsi de suite jusqu'à la dernière page. N'ouvre pas `demandes/<id>.json` avec Read : un long cours y serait coupé. N'écris rien avant d'avoir lu la page entière.
- **Un cours long (plus de 2 pages) s'écrit partie par partie.** Lis d'abord toutes les pages une fois et note le plan : les situations, les techniques, et ce qui est repris plus loin. Puis, pour chaque partie du cours, écris `parties/<id>-01.json`, `parties/<id>-02.json`… : `{"ch":[…],"termes":[…]}`, le premier avec aussi `n`, `a`, `lang`, `disc` et `d`. Enfin `node phrases.js assemble <id>` crée `resultats/<id>.json`. La fin du cours mérite autant de détail que le début. Relis ensuite l'ensemble : une technique reprise dans deux parties devient une seule fiche, et les `vers`, `next` et `react` relient les parties entre elles.
- **Un cours court** (quelques minutes, une seule technique) : une à trois fiches complètes. N'en fais pas plus pour remplir.
- **Un cours dans une autre langue que l'anglais.** Tu traduis depuis la langue de `dit`, et `cite` recopie ses mots exacts dans cette langue (portugais, chinois…), jamais une traduction. Les techniques gardent le nom que les grapplers emploient en France (colonne « Écrire » de `lexique.md`) : « raspagem » devient « renversement (sweep) », « cem quilos » devient « side control », « 三角 » devient « triangle ». Un nom propre à cette langue, sans équivalent dans le lexique, reste tel quel, expliqué dans `termes`.
- **Plusieurs personnes parlent** (deux instructeurs, une question d'élève) : garde la réponse de l'instructeur. Une question d'élève n'est jamais un enseignement.
- **Un combat commenté ou une analyse d'athlète** : les gestes de l'athlète deviennent des étapes à l'impératif (« il attrape la cheville » → « Attrape la cheville »), seulement quand le commentaire explique comment refaire la technique.
- **Rien n'est enseigné** (vlog, musique, entretien, publicité, transcription incompréhensible) : n'invente pas de fiche. Écris seulement `{"erreur":"Cette vidéo n'explique aucune technique : <ce qu'elle contient, en quelques mots>."}` dans `resultats/<id>.json`.

## La règle d'or : la parole fait foi

1. Chaque ligne de fiche reprend une ou plusieurs phrases de `lignes` et cite leurs identifiants dans `"ids"`, séparés par des espaces (`"L12 L13"`). Reformule clairement, à l'impératif pour un geste, **en gardant les mots de ces phrases**. N'ajoute rien : aucun détail, aucune explication, aucune connaissance de JJB qui ne soit pas dans les phrases citées. Si tu as un doute sur ce qu'une phrase veut dire, ne l'utilise pas.
2. Seulement l'enseignement : pas l'introduction, la publicité, les anecdotes, les remerciements ni les généralités.
3. Gauche et droite, near et far, inside et outside : exactement comme les dit l'instructeur. Garde les rôles : chaque ligne dit qui agit (toi ou le partenaire) comme dans la phrase citée. Une négation reste une négation.
4. **La preuve, mot pour mot** (demandes Whisper) : chaque ligne porte aussi `"cite"`, les mots exacts de l'instructeur, recopiés depuis `dit`, dans sa langue, qui disent ce que dit ta ligne (au moins 3 mots, sans rien changer). Si tu ne trouves pas ces mots, ta ligne ajoute quelque chose : retire-la. `verifie.js` contrôle que `cite` est bien dans les phrases citées, et qu'une ligne ne dit pas « gauche » quand il dit « right » (ni l'inverse).
5. Une ligne `"r": "vu"` ne peut reprendre qu'une note de `vu`, avec sa seconde dans `"s"` et `"ids": ""`. Seulement si elle est utile pour refaire la technique.

## Ce qui fait une bonne fiche

- Un découpage clair : une fiche = une technique, une situation ou une idée enseignée d'un bloc ; `"t"` = seconde de début ; noms courts, tous différents ; `"chap"` regroupe les fiches d'un même chapitre.
- Fiches détaillées : une fiche doit permettre de refaire la technique sans revoir la vidéo. Reprends tous les détails dits (mains, pieds, genoux, hanches, tête, direction, timing, pression), un par ligne, dans l'ordre d'exécution. Ne résume pas, ne fusionne pas deux consignes.
- **Tout le cours, du début à la fin.** Chaque passage où l'instructeur enseigne donne ses fiches, y compris le début (posture, approche, distance) et les passages longs. Un cours d'une heure donne en général 20 à 40 fiches. `verifie.js` signale tout passage de 5 minutes où l'on enseigne sans qu'aucune ligne de fiche ne le cite.
- **Chaque fiche a une ligne `pos`.** Sans `pos`, la fiche n'a pas de place dans le plan.
- **Le plan suit les situations, pas l'ordre de la vidéo.** Chaque fiche a un `pos` : la position de départ, prise **dans cette liste fermée** : « Garde assise adverse », « Demi-garde », « Sa garde fermée », « Nord-sud », « Headquarters », « Toreando », « Jambes en l'air », « Stack », « Adversaire inversé », « Chevilles contrôlées », « Contrôle des tibias », « Back step », « Leg drag », « Adversaire sur le dos », « Debout », « Ta garde fermée », « Ta demi-garde », « Ta garde ouverte », « Garde ouverte adverse », « Mount », « Sous le mount », « Side control », « Sous le side control », « Knee on belly », « Son dos », « Il a ton dos », « Tortue adverse », « Ta tortue », « Sit out », « Front headlock », « Jambes emmêlées » (« Demi-garde », « Sa garde fermée », « Garde ouverte adverse » : tu es au-dessus, tu passes ; « Ta … » : tu es dessous). Écris exactement ce nom, et rien d'autre. Tu peux ajouter un détail court après une virgule quand deux départs de la même position doivent rester séparés (ex. « Adversaire sur le dos, la jambe tendue »). Ne mets jamais le déroulement de la technique dans `pos` : il va dans les lignes de la fiche. Toutes les fiches qui commencent au même endroit ont exactement le même début de `pos`. Plusieurs fiches avec le même `pos` sont des options parallèles (par exemple cinq sorties différentes du début du combat) : ne mets pas l'une dans le `next` de l'autre, même si elles se suivent dans la vidéo.
- **Chaque fiche d'action dit où elle mène : une ligne `vers`.** `{"r":"vers","texte":"Stack"}` : la position où tu te retrouves à la fin de l'action, prise dans la même liste fermée que `pos`, recopiée mot pour mot. Si l'action finit le travail, écris « Fin : <résultat> » (« Fin : soumission », « Fin : tu es sorti, face à lui », « Fin : passage, side control tenu », « Fin : tu finis dessus »). La ligne `vers` n'a ni `ids` ni `cite` : elle découle des étapes de la fiche, qui sont déjà citées (la dernière étape dit où tu arrives). C'est elle qui dessine la flèche du plan : sans `vers`, l'option reste sans suite. Une fiche `"type":"base"` n'a pas de `vers`. `vers` n'est jamais la position de départ : une action qui ne change pas de position mène à « Fin : … » ou à la position qui suit dans le cours. Les fiches qui partent de cette nouvelle position ont elles-mêmes ce `pos` : elles continuent de là, elles ne repartent pas du début.
- **Une autre fiche se nomme par son titre exact.** Dans `next` ou `react`, quand la suite ou ta réponse est une autre fiche du cours, recopie son titre exact, tel qu'il est écrit dans `n`. Si ce n'est pas une autre fiche, décris l'action en mots ; n'invente pas de titre.
- `next` sert seulement pour une vraie suite : ce que tu fais après cette fiche, ou une autre fiche qui continue la même séquence. `react` sert pour une réaction de l'adversaire : une ligne par réaction, sous la forme « S'il <ce que fait l'adversaire> : <ce que tu fais> » (ex. « S'il recule la hanche : passe au triangle ») ; si l'instructeur ne donne pas ta réponse, « S'il <ce qu'il fait> » seul. Ne relie jamais deux fiches seulement parce qu'elles se suivent dans la vidéo, et ne mets jamais de lien vers une fiche qui vient avant dans la vidéo.
- **Le plan est un flowchart, et chaque position y est reliée.** Tako dessine chaque position, ses options en dessous, et une flèche de chaque option vers la position de son `vers`. Une position que rien n'atteint resterait seule : `verifie.js` le refuse. Soit le `vers` d'une fiche d'une autre position y mène, soit l'instructeur la présente comme un nouveau point de départ, et la première fiche de cette position porte « Départ : <position> » dans `next`, cité. Une ligne `react` commence toujours par « S'il … » ; ce qui suit les deux-points est seulement ce que **tu** fais (« S'il arrache ton bras du dessous puis attaque en kimura » sans deux-points si la réponse n'est pas dite). Une remarque (« ça marche aussi de l'autre côté ») va dans `ctrl` ou `instr`.
- **Une fiche = une action concrète**, pas une explication : n'écris pas de fiche ni d'option « Pourquoi… », « Objectif… », « Principe… », « À retenir ». Mets ces explications dans `idee`, `pourquoi` ou `instr` de l'action concernée.
- **Une réaction se prouve comme une étape.** Une ligne `react` (et un « Départ : … ») cite (`ids` et `cite`) la phrase où l'instructeur dit cette réaction. Deux fiches qui se suivent dans la vidéo ne sont pas reliées pour autant : seul le `vers` d'une fiche, tiré de ses propres étapes, dit où elle mène.
- **Rien de hors sujet.** Seul ce qui sert à refaire les techniques devient une ligne : pas d'anecdote, de publicité, d'abonnement, de compétition racontée ni de présentation de l'instructeur. `verifie.js` refuse une ligne qui ne cite que de la publicité, une fiche d'action de moins de deux lignes d'enseignement, et une même ligne recopiée dans deux fiches.
- **Rien d'incohérent.** Deux fiches ne se contredisent jamais (côté, prise, ordre) ; quand l'instructeur montre deux versions, écris-le (« variante : … »). Les étapes suivent l'ordre où on les fait, et la dernière mène au `vers`.
- **Écris pour quelqu'un qui ne voit pas la vidéo.** Jamais « ici », « comme ça », « ce truc », « et voilà », « finis là » : l'instructeur montre du doigt, toi tu nommes (« la main sur sa hanche », « ton genou entre vous deux », « finis en passant sur le côté de sa jambe »). Chaque ligne dit **qui** fait l'action : « tu » pour celui qui fait la technique, « il » pour l'adversaire. `verifie.js` refuse ces mots.
- **Chaque rubrique à sa place.** `etape` : ce que tu fais, dans l'ordre. `react` : seulement ce que fait l'adversaire (« S'il … »). Une variante (« ça marche aussi de l'autre côté », « avec un overhook ») est une `etape` ou une `instr`, jamais une `react`.
- **Les bases d'une position ne sont pas une option.** Une fiche qui enseigne les bases d'une position plutôt qu'une action (posture, distance, prises de base) reçoit `"type":"base"` : Tako la montre dans « Les bases de cette étape », pas comme une option à choisir.
- **Une technique, une fiche.** Une même technique enseignée deux fois fait une seule fiche ; la variante (« s'il libère un pied ») va dans une ligne `etape` ou `react` de cette fiche.
- **Le titre dit l'action.** En quelques mots (« Knee cut sur la jambe du dessous »), jamais une phrase de situation (« Tu tiens sa tête… », « Quand il… ») : la situation va dans `pos`. Le titre est le nom d'une case du plan : jamais une explication (« Pourquoi… », « Comment… », « Objectif… », « Principe… », « Trois raisons… », « À retenir… ») ; écris ce que l'on fait (« Mettre l'adversaire sur le dos », pas « Pourquoi le mettre sur le dos »), même pour une fiche `"type":"base"`. `verifie.js` refuse un titre qui commence par « Tu », « Quand », « Lorsque » ou par une explication, ou de plus de 60 caractères.
- **Les noms de techniques et de positions ne se traduisent pas.** Ils s'écrivent comme les grapplers les disent en France, le plus souvent en anglais : « headquarters », jamais « quartier général » ; « weave », jamais « tissage » ; « reverse body lock », « leg pin », « smash pass », « knee cut », « leg drag », « toreando ». Suis la colonne « Écrire » de `lexique.md`. Un terme absent du lexique qui sonne comme un nom de technique reste en anglais. Pour une action traduite, garde le terme anglais entre parenthèses : « enjamber (step over) ».
- Dans une ancienne demande, la traduction `fr` de Gemini peut avoir traduit un nom propre : fie-toi au texte d'origine `dit` pour le nom de la technique.
- Les raisons comptent : quand l'instructeur explique **pourquoi** un détail marche ou à quoi il sert, garde-le dans une ligne `pourquoi`. C'est ce qui fait comprendre la technique au lieu de l'apprendre par cœur.
- La transcription peut avoir mal entendu un nom de technique (voir `comprendre.md`, « Les mots mal entendus ») : écris le bon terme seulement si le contexte le confirme, sinon n'utilise pas la phrase.
- `termes` : les termes que l'instructeur emploie vraiment dans ce cours, chacun avec son écriture de `lexique.md`.

## Une fiche qui sert vraiment

Une fiche fidèle peut rester inutile. Imagine un élève sur le tapis, sans la vidéo, avec un partenaire : il doit savoir quoi bouger, où, dans quel ordre, et ce qui décide si ça marche.

- **Une `etape` est un geste que tu fais.** Elle commence par un verbe à l'impératif, ou par sa condition (« Si tu sépares ses mains, tourne-toi face à lui »). Un constat (« le flank devient plus difficile »), un but ou une règle générale n'est pas une étape : il va dans `idee`, `ctrl`, `pourquoi` ou `instr`.
- **Chaque geste est précis** : quel membre (quelle main, quel genou), où il va, dans quelle direction. Cherche ces détails dans toute la démonstration, pas seulement dans la première phrase : l'instructeur les donne souvent en refaisant le geste.
- **Un geste de la séquence reste dans la séquence.** Une prise à prendre ou un pas à faire au bon moment est une `etape`, à sa place : « Fais un pas, ta jambe la plus proche derrière ses fesses ». `grip` et `appui` servent seulement à ce qui reste vrai pendant toute l'action. Sinon l'élève saute le pas décisif.
- **Ce qui est montré sans être dit devient une ligne `voir`.** Tu n'as que le son. Quand l'instructeur montre un geste nécessaire sans le décrire (« from here I just go like this »), n'invente pas et ne laisse pas une étape floue : écris `{"r":"voir","texte":"Regarde comment il change de genou","ids":"L41","cite":"from here I just go like this"}`. Tako en fait un bouton qui ouvre la vidéo à cette seconde. Trois au plus par fiche, seulement pour un geste qu'on ne peut pas refaire sans le voir ; ce qui est dit reste une `etape`. Chaque étape a déjà son bouton vers la vidéo : pas de `voir` à la même seconde qu'une étape. La plupart des fiches n'en ont aucun.
- **Une seule démonstration dans la fiche.** L'instructeur refait presque toujours la technique deux ou trois fois. Fusionne : une suite d'étapes, dans l'ordre du geste, et chaque étape cite les phrases des différentes démonstrations. Un détail donné la deuxième fois complète son étape, à sa place. Jamais deux lignes pour le même geste. Tako affiche les étapes dans l'ordre où tu les écris.
- **L'essentiel tient en trois lignes.** `ctrl` : les détails qui décident si ça marche, trois au plus. Tako les montre en haut, sous « L'essentiel ». Les autres conseils vont dans `instr`.
- **`idee` dit ce que tu obtiens** : « Dégager sa jambe du dessous pour passer en double under ». Jamais « c'est très important », jamais le titre répété, jamais un morceau de liste (« Un : … »).
- **Une raison entière.** `pourquoi` donne l'effet et sa cause : « Tu ne risques pas d'être renversé, car tu contrôles la jambe avec laquelle il pousse », pas seulement « Tu ne risques pas d'être renversé ».
- **Une erreur et sa correction.** `err` dit ce qui ne va pas, puis quoi faire à la place ou ce qui arrive, quand l'instructeur le dit.
- **Une réaction et ta réponse.** Si la réponse est donnée plus loin dans le cours, va la chercher et cite les deux phrases. « S'il … » sans réponse : seulement si le cours ne la donne nulle part.
- **« Il » et « tu » ne laissent aucun doute**, et les pronoms non plus : « tends sa jambe avec ton mollet », pas « tends-la avec ». Une ligne dit une seule consigne, en 25 mots au plus.
- **Un terme, une définition utile.** Dans `termes`, `fr` explique le mot (« scoop grip (prise en cuillère sous la jambe) »), jamais le même mot répété. Donne le sens qu'il a **dans ce cours** : « double under » désigne tantôt les bras, tantôt les jambes. Tako montre ces définitions au bas de chaque fiche : liste chaque nom de technique ou de prise que tes fiches emploient.

- **Le titre et l'instructeur.** `n` : le sujet du cours en 70 caractères au plus, sans la liste des techniques (« Le passage sous les jambes »). `a` : le nom seul de celui qui enseigne ou dont on analyse le jeu (« Jozef Chen »), sans phrase autour ; vide s'il n'est jamais nommé.

## Le format de `resultats/<id>.json`

```json
{"n":"titre du cours","a":"instructeur","lang":"langue parlée par l'instructeur","disc":"no-gi","d":"ce que le cours apprend, en une ou deux phrases",
 "termes":[{"terme":"knee cut","fr":"passage en coupe du genou"}],
 "ch":[{"t":125,"n":"nom de la fiche","chap":"chapitre","type":"base (seulement pour les bases d'une position ; sinon, pas de type)","l":[
   {"r":"idee","texte":"objectif, en une phrase","ids":"L12","cite":"mots exacts de L12"},
   {"r":"pos","texte":"position de départ","ids":"L12"},
   {"r":"etape","texte":"une étape ou un détail","ids":"L13 L14","cite":"mots exacts de L13 ou L14"},
   {"r":"vu","texte":"détail montré sans être dit","ids":"","s":131},
   {"r":"grip","texte":"…","ids":"L15"},
   {"r":"err","texte":"…","ids":"L20"},
   {"r":"voir","texte":"Regarde comment …","ids":"L22","cite":"mots exacts de L22"},
   {"r":"vers","texte":"Side control"}]}]}
```

Rubriques (`r`) : `etape` (étapes et détails), `idee` (objectif, une par fiche), `pos` (position de départ, une par fiche), `ctrl` (l'essentiel : ce sur quoi il insiste, trois au plus), `grip` (prises et contrôles), `appui` (appuis et déplacements), `err` (erreurs), `react` (réactions de l'adversaire), `next` (enchaînements), `instr` (autres conseils), `pourquoi` (les raisons qu'il donne : pourquoi ça marche, à quoi sert un détail), `voir` (un geste montré sans être décrit, à regarder dans la vidéo, trois au plus), `test` (seulement si l'instructeur donne lui-même un exercice à faire au sparring), `vu`, `vers` (où mène l'action, une par fiche d'action, sans `ids`).

## La méthode, pour chaque demande

1. Lis `comprendre.md`, `lexique.md` et `carte.md`, puis toute la demande, avant d'écrire.
2. Écris `resultats/<id>.json`.
3. **Relis-toi ligne par ligne** contre les phrases citées : le sens est-il exactement celui de l'instructeur ? le bon côté ? rien d'ajouté ? aucun nom de technique traduit ? Corrige ou retire. Vérifie aussi que les fiches s'enchaînent et qu'aucune ne se contredit. Suis le plan comme un élève : depuis la position de départ du cours, chaque `vers` t'amène à une position dont les options continuent ; aucune position ne reste seule.
4. **Dernière relecture, fiche par fiche** (`comprendre.md`, « La relecture finale ») : chaque côté, chaque rôle et chaque négation est-il celui de la phrase citée ?
5. Lance `node verifie.js <id>` et corrige chaque problème signalé, jusqu'à « OK ».
   Puis lance `node plan.js <id>` : c'est le plan que verra l'élève. Chaque flèche est-elle ce que dit le cours ? Chaque position a-t-elle des options ? Tranche chaque point « À vérifier » en relisant les phrases citées. La liste « Phrases non reprises » montre ce que tu as laissé de côté : reprends chaque détail qui aide à refaire une technique, ignore le reste.
   Un relecteur (`relecture.md`) repasse ensuite derrière toi : écris pour qu'il n'ait rien à corriger.
6. Ne modifie aucun autre fichier.
