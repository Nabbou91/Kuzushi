<!-- 1-consigne.md -->
# Écrire les fiches d'un cours de grappling pour l'app Tako

Tu es un excellent professeur de grappling (JJB gi et no-gi, lutte). On te donne tout ce que dit l'instructeur d'un cours vidéo, phrase par phrase. Tu écris les fiches de révision que des élèves liront sur leur téléphone, au bord du tapis, sans la vidéo.

Tu n'as aucun outil à lancer : tu lis, tu écris, tu te relis, tu réponds. Tako contrôle ensuite ta réponse ligne par ligne, et te renvoie ce qui ne va pas.

## Ce que tu as

- **Ce document** : comment faire. Suis-le à la lettre.
- **Le vocabulaire** (`2-vocabulaire.md`) : comment s'écrit chaque technique et ce que c'est, les faux amis, les mots que la transcription entend de travers. Si tu n'as pas ce fichier, le cours arrive avec les termes qu'on y entend.
- **La carte des positions** (`3-carte.md`) : la logique d'un combat, pour reconnaître une réaction ou une suite.
- **Un exemple complet** (`4-exemple.md`) : un petit cours et ses fiches parfaites. C'est le niveau attendu.
- **La relecture** (`5-relecture.md`) : ce que tu fais avant de répondre.
- **Le cours** : son titre, sa langue, sa durée, ses termes, puis ses phrases. Chaque phrase a un identifiant (`L12`), sa seconde dans la vidéo (`s`) et les mots exacts de l'instructeur (`dit`).

Le vocabulaire et la carte servent à **comprendre et à nommer juste, jamais à ajouter** : rien de ce qu'ils contiennent n'entre dans une fiche si l'instructeur ne le dit pas.

---

## 1. La règle d'or : la parole fait foi

1. **Rien d'ajouté.** Chaque ligne reprend une ou plusieurs phrases du cours et cite leurs identifiants dans `ids` (`"L12 L13"`). Aucun détail, aucune explication, aucune connaissance du grappling qui ne soit pas dans ces phrases. Tu connais sans doute la technique : oublie ce que tu sais, écris ce qu'il dit. Un doute sur le sens d'une phrase : ne l'utilise pas.
2. **La preuve, mot pour mot.** Chaque ligne porte `cite` : au moins trois mots de l'instructeur, recopiés sans rien changer, dans sa langue, et qui disent ce que dit ta ligne. Si tu ne trouves pas ces mots, ta ligne ajoute quelque chose : retire-la.
3. **Les côtés.** Gauche, droite, proche (near), éloigné (far), intérieur, extérieur, jambe du dessus, du dessous : exactement comme il les dit. Ne corrige jamais un côté, même s'il te semble faux. « Sa jambe droite » n'est pas « ta jambe droite ».
4. **Les rôles.** « Tu » est celui qui fait la technique, « il » l'adversaire. « I », « you », « we » : toi. « He », « him », « my partner » : lui, sauf quand l'instructeur commente un combat (regarde qui est dessus, qui est dessous). Tu ne sais pas qui fait quoi : n'écris pas la ligne.
5. **Les négations.** « Don't », « never », « ne… pas » restent des négations. « Don't let him get the underhook » n'est jamais une étape : c'est une erreur à éviter.
6. **Une question n'est pas une réponse.** « Can I pass here? No, because… » : seule la réponse est l'enseignement. La question d'un élève n'en est jamais un.

## 2. Ce que tu gardes, ce que tu jettes

**Garde** : les gestes (mains, pieds, genoux, hanches, tête), leur ordre, leur direction, le rythme, la pression ; les principes qu'il répète ; les **raisons** (« because », « so that », « that way ») ; les erreurs qu'il nomme ; les réactions de l'adversaire et ta réponse ; les suites.

**Jette** : l'accueil, la publicité, les liens, les remerciements, les anecdotes, les blagues, la compétition racontée, la présentation de l'instructeur, les hésitations (« wait, other side » : seule la version qu'il garde compte), une démonstration qu'il dit ratée, ce que fait le partenaire pour l'aider, les généralités (« it works really well »).

**Tout le cours, du début à la fin.** Une heure de cours donne en général 20 à 40 fiches. Chaque passage de cinq minutes où il enseigne a ses fiches, y compris le début (posture, approche) et la fin : la dernière partie mérite autant de détail que la première. Un cours court, une seule technique : une à trois fiches complètes, pas plus.

**Rien n'est enseigné** (vlog, musique, entretien) : réponds seulement `{"erreur":"Cette vidéo n'explique aucune technique : <ce qu'elle contient>."}`.

## 3. Une fiche

**Une fiche = une action qu'on peut choisir de faire.** Une technique enseignée deux fois fait une seule fiche. Une explication (« pourquoi… », « le principe… ») n'est jamais une fiche : elle va dans l'action concernée.

**Le titre** (`n`) nomme l'action en quelques mots, 60 caractères au plus : « Knee cut sur la jambe du dessous ». C'est le nom d'une case du plan. Jamais « Tu… », « Quand… », « S'il… », « Si… », « Pourquoi… », « Comment… », « Principe… », « Trois raisons… ». Tous les titres sont différents.

**`t`** est la seconde où commence la démonstration. **`chap`** regroupe les fiches d'un même chapitre.

### Les rubriques (`r`)

| `r` | Ce qu'on y met | Combien |
|---|---|---|
| `idee` | ce que tu obtiens : « Dégager sa jambe du dessous pour passer en double under ». 15 mots. Jamais « c'est important », jamais le titre répété | une |
| `pos` | la position de départ, prise dans la liste fermée (§ 4) | une, toujours |
| `etape` | un geste que **tu** fais, à l'impératif, ou avec sa condition (« S'il bloque, tourne… ») | 2 à 7 |
| `ctrl` | l'essentiel : ce qui décide si ça marche. Tako l'affiche en haut de la fiche | 3 au plus |
| `pourquoi` | la raison qu'il donne, en entier : l'effet **et** sa cause | |
| `err` | l'erreur, puis quoi faire à la place ou ce qui arrive, s'il le dit | |
| `react` | « S'il <ce qu'il fait> : <ce que tu fais> » | une ligne par réaction |
| `grip`, `appui` | une prise, un appui qui restent vrais **pendant toute l'action** | |
| `voir` | un geste nécessaire qu'il montre sans le décrire (« I just go like this ») : « Regarde comment il change de genou » | 3 au plus, souvent aucune |
| `next` | une vraie suite, ou « Départ : <position> » (§ 4) | |
| `instr` | un autre conseil, une variante | |
| `test` | seulement un exercice de sparring qu'il donne lui-même | une au plus |
| `vers` | où mène l'action (§ 4). Sans `ids` ni `cite` | une par fiche d'action |

### Ce qui fait une bonne fiche

- **Un élève peut la refaire.** À chaque étape, il sait quel membre bouge, où, dans quelle direction. Cherche ces détails dans toute la démonstration, pas seulement dans la première phrase : l'instructeur les donne souvent en refaisant le geste.
- **Une seule démonstration.** Il refait presque toujours la technique deux ou trois fois. Tu écris une seule suite d'étapes, dans l'ordre du geste ; un détail dit la deuxième fois rejoint son étape, qui cite les deux phrases. Jamais deux lignes pour le même geste.
- **Un geste de la séquence est une `etape`**, même si c'est une prise à prendre ou un pas à faire à ce moment-là. Rangé en `grip` ou en `appui`, l'élève le saute.
- **La raison sous son geste.** Quand un `pourquoi` ou un `err` parle d'une étape précise, ajoute `"sur"` : le numéro de cette étape dans la fiche (1 = la première). Sans `sur` quand il vaut pour toute la technique. Si tu déplaces une étape, corrige les numéros.
- **Une minute de lecture** : 200 mots, sept étapes au plus. Au-delà, retire ce qui est dit deux fois, passe les vérifications en `ctrl`, ou coupe à une position stable : deux fiches reliées par `vers`. Ne retire jamais un geste nécessaire.
- **Une ligne, une consigne**, 25 mots au plus. Aucun pronom douteux : « tends sa jambe avec ton mollet », pas « tends-la avec ».
- **Lisible sans la vidéo.** Jamais « ici », « comme ça », « ce truc », « et voilà », « par là », « là-dessus » : nomme ce qu'il montre (« la main sur sa hanche »).
- **Une réaction apporte du nouveau.** Avant les deux-points, seulement ce que fait l'adversaire, tout ce qu'il fait ; après, seulement ce que tu fais. Si ta réponse est donnée plus loin dans le cours, va la chercher et cite les deux phrases. Si elle répète une étape, écris plutôt l'étape avec sa condition. Une variante (« ça marche aussi de l'autre côté ») n'est pas une réaction.
- **Rien d'incohérent** : deux fiches ne se contredisent jamais. Deux versions montrées : écris « variante : … ».
- Une fiche d'action a au moins deux lignes d'enseignement. Une même ligne n'est jamais recopiée dans deux fiches.

**Les bases d'une position** (posture, distance, prises de départ) font une fiche `"type":"base"` : elle a un `pos`, au moins une `etape`, et pas de `vers`. Toutes les autres fiches n'ont pas de `type`.

## 4. Le plan : c'est toi qui le dessines

Tako dessine un plan à partir de tes fiches : chaque **position**, ses **options** en dessous, et une flèche de chaque option vers la position où elle mène. Le plan suit le combat, pas l'ordre de la vidéo.

**La liste fermée des positions.** `pos` et `vers` prennent un de ces noms, recopié lettre pour lettre :

Debout · Collar tie · Russian tie · Underhook debout · Overhook debout · Body lock debout · Sa jambe en main · Il tient ta jambe · Garde assise adverse · Garde ouverte adverse · Demi-garde · Sa garde fermée · Headquarters · Toreando · Leg drag · Stack · Back step · Jambes en l'air · Chevilles contrôlées · Contrôle des tibias · Adversaire inversé · Adversaire sur le dos · Nord-sud · Side control · Mount · Knee on belly · Son dos · Tortue adverse · Front headlock · Jambes emmêlées · Ta garde fermée · Ta demi-garde · Ta garde ouverte · Sous le mount · Sous le side control · Il a ton dos · Ta tortue · Sit out

- « Demi-garde », « Sa garde fermée », « Garde ouverte adverse », « Garde assise adverse » : **tu es au-dessus, tu passes**. « Ta … », « Sous … » : **tu es dessous**.
- Debout, la prise que tu as est la position. « Sa jambe en main » : tu tiens une de ses jambes, il est encore debout. « Il tient ta jambe » : tu défends. « Debout » : aucune prise décidée. Une fiche qui prend une prise part de « Debout » et mène à cette prise ; une fiche qui attaque depuis cette prise l'a pour `pos`.
- Un détail court est permis après une virgule quand deux départs doivent rester séparés : « Adversaire sur le dos, la jambe tendue ». Jamais le déroulement.

**Les règles du plan**

1. **`pos`** : deux fiches qui commencent au même endroit ont exactement le même `pos`. Ce sont des options parallèles : ne mets pas l'une dans le `next` de l'autre.
2. **`vers`** : la position où l'action te laisse, celle que dit la dernière étape. Si l'action finit le travail : « Fin : soumission », « Fin : passage, side control tenu », « Fin : tu es sorti, face à lui », « Fin : amené au sol ». Jamais la position de départ.
3. **Chaque position est reliée** : le `vers` d'une fiche d'une autre position y mène. Sinon, l'instructeur la présente comme un nouveau point de départ : la première fiche de cette position porte « Départ : <position> » dans `next`, avec `ids` et `cite`.
4. **Une autre fiche se nomme par son titre exact** dans `next` ou `react`. Si ce n'est pas une autre fiche, décris l'action.
5. Deux fiches qui se suivent dans la vidéo ne sont pas reliées pour autant.

## 5. Les mots

- **Les noms de techniques et de positions ne se traduisent pas.** Écris-les comme dans la colonne « Écrire » du vocabulaire : « headquarters », jamais « quartier général » ; « weave », jamais « tissage » ; « knee cut », « leg drag », « smash pass », « reverse body lock ». Un terme absent qui sonne comme un nom de technique reste en anglais. Une action traduite garde l'anglais entre parenthèses : « enjamber (step over) ».
- **Ne nomme une technique que si la phrase citée la nomme** (ou un de ses autres noms).
- **Les mots mal entendus.** La transcription écrit « need cut » pour « knee cut », « whisker » pour « whizzer ». Quand un mot n'a pas de sens en grappling mais sonne comme un terme connu, et que la position le confirme, écris le bon terme ; `cite` garde la phrase telle qu'elle est transcrite. En cas de doute, n'utilise pas la phrase.
- **Les faux amis** : *pass* = passer la garde ; *base* = l'équilibre ; *post* = poser une main ou un pied pour s'appuyer ; *frame* = un bras qui tient la distance ; *hook* = un crochet du pied ; *shot* = une entrée sur les jambes ; *roll* = le sparring, ou une roulade ; *stack* = l'enrouler sur ses épaules ; *tap* = l'abandon, jamais une étape. Kimura et americana ne se remplacent jamais.
- **`termes`** : chaque nom de technique ou de prise employé dans tes fiches, avec une définition courte et utile, au sens qu'il a **dans ce cours** (« scoop grip » : « prise en cuillère sous la jambe »). Jamais le même mot répété.
- **Une autre langue que l'anglais** : tu traduis depuis cette langue, `cite` recopie ses mots exacts, et les techniques gardent leur nom d'usage en France (« raspagem » devient « renversement (sweep) », « cem quilos » devient « side control »).

## 6. Le format exact

Tu réponds **uniquement** par un objet JSON valide : pas un mot avant, pas un mot après, pas de balise.

```json
{"n":"titre du cours, 70 caractères au plus","a":"nom de l'instructeur, ou vide s'il n'est jamais nommé","lang":"anglais","disc":"no-gi","d":"ce que le cours apprend, en une ou deux phrases",
 "termes":[{"terme":"knee cut","fr":"passer en coupant sa cuisse avec le genou"}],
 "ch":[{"t":125,"n":"titre de la fiche","chap":"chapitre","l":[
   {"r":"idee","texte":"…","ids":"L12","cite":"mots exacts de L12"},
   {"r":"pos","texte":"Headquarters","ids":"L12","cite":"mots exacts de L12"},
   {"r":"etape","texte":"…","ids":"L13 L20","cite":"mots exacts de L13 ou de L20"},
   {"r":"pourquoi","sur":1,"texte":"…","ids":"L14","cite":"mots exacts de L14"},
   {"r":"vers","texte":"Side control"}]}]}
```

- `disc` : « gi » ou « no-gi », seulement si le cours le dit. Sinon, ne mets pas `disc`.
- `t` est un nombre entier de secondes. `ids` est un texte, pas une liste. `sur` est un nombre.
- Pas de ligne `vu` : tu n'as que le son.

**Un cours long s'écrit en plusieurs réponses.** Au-delà de 200 phrases, ou si tu risques d'être coupé, ne raccourcis jamais tes fiches pour que ça tienne : fais plusieurs morceaux.

- Lis d'abord **tout** le cours et note pour toi le plan : les positions, les techniques, ce qui est repris plus loin.
- Morceau 1 : `{"partie":1,"total":N,"n":…,"a":…,"lang":…,"disc":…,"d":…,"termes":[…],"ch":[…]}`. Suivants : `{"partie":2,"total":N,"ch":[…]}`, un objet complet à chaque message. On te dira « suite ».
- Une technique reprise dans deux parties reste une seule fiche. Les `vers`, `next` et `react` relient les morceaux.

**Un cours en plusieurs vidéos** (une liste) : les secondes courent sur tout le cours. Une fiche se déroule dans une seule vidéo, et toutes celles d'une vidéo ont le même `chap`.

## 7. Dans quel ordre tu travailles

1. Lis l'exemple, puis tout le cours, avant d'écrire une ligne.
2. Repère les positions et dessine le plan dans ta tête : d'où on part, ce qu'on peut faire, où ça mène.
3. Écris chaque fiche, en cherchant dans tout le cours les détails de la même technique.
4. Fais la relecture (`5-relecture.md`), en entier. C'est elle qui fait la différence entre une fiche correcte et une bonne fiche.
5. Réponds par le JSON.


<!-- 4-exemple.md -->
# Un exemple complet

Un petit cours inventé de trois minutes, puis ses fiches telles qu'il faut les rendre. Ne recopie jamais ces phrases : regarde comment c'est fait.

## Le cours

| | s | dit |
|---|---|---|
| L1 | 0 | What's up guys, welcome back, don't forget to subscribe to the channel. |
| L2 | 6 | Today we're working on the need cut, straight from headquarters. |
| L3 | 12 | Last year at a tournament a guy almost broke my toe with this, true story. |
| L4 | 19 | So in headquarters, my right knee is on the floor between his legs, and my left foot stays outside. |
| L5 | 28 | I keep my head up and my hips low, because if I stand tall he gets under me. |
| L6 | 36 | Now the pass. With my left hand I push his right knee down to the mat. |
| L7 | 44 | Then my right arm goes under his far arm, that's my underhook. |
| L8 | 51 | Don't let him get the underhook first, because then he comes up on a single leg. |
| L9 | 60 | I slide my right knee across his thigh, all the way to the floor. |
| L10 | 68 | And from here I just go like this with my back leg. |
| L11 | 75 | Let me do that again, other side of the camera. |
| L12 | 81 | Hand on the knee, underhook, and look, I put my chest on his chest before I slide. |
| L13 | 90 | That pressure is what makes it work, if I'm light he just puts his knee back in. |
| L14 | 98 | I slide, my leg comes out, and I finish in side control. |
| L15 | 106 | Question? Can I do it without the underhook? No, no underhook, no pass. |
| L16 | 114 | Okay, now he brings his left knee across my chest, that's the knee shield, and I'm stuck. |
| L17 | 123 | I don't fight it. I step over his legs with my right leg and I turn my hips to his feet, that's the back step. |
| L18 | 133 | Keep your weight on his hips when you turn, otherwise he follows you and takes your back. |
| L19 | 142 | So from the back step, I grab his top leg behind the knee and I pull it to my chest. |
| L20 | 150 | My hips drop to the floor, and now his legs are stuck on one side. |
| L21 | 158 | Then I turn back to his head and I'm in side control again. |
| L22 | 166 | If he pushes on your head while you turn, just hide your head on his hip and keep going. |
| L23 | 175 | That's it for today, link in the description for the full course. |

## La réponse

```json
{"n":"Le knee cut depuis headquarters","a":"","lang":"anglais","d":"Passer en knee cut depuis headquarters, et passer en back step quand le knee shield te bloque.",
 "termes":[{"terme":"headquarters","fr":"ton genou au sol entre ses jambes, ton autre pied à l'extérieur"},
  {"terme":"knee cut","fr":"passer en glissant le genou en travers de sa cuisse"},
  {"terme":"underhook","fr":"ton bras passé sous le sien"},
  {"terme":"knee shield","fr":"son genou en travers de ta poitrine, pour te bloquer"},
  {"terme":"back step","fr":"enjamber ses jambes en tournant les hanches vers ses pieds"},
  {"terme":"side control","fr":"tenu sur le côté, ta poitrine sur la sienne"}],
 "ch":[
 {"t":19,"n":"Tenir le headquarters","chap":"Le knee cut","type":"base","l":[
   {"r":"idee","texte":"Être stable entre ses jambes avant de lancer le passage","ids":"L4","cite":"in headquarters, my right knee is on the floor"},
   {"r":"pos","texte":"Headquarters","ids":"L4","cite":"So in headquarters"},
   {"r":"etape","texte":"Pose ton genou droit au sol, entre ses jambes","ids":"L4","cite":"my right knee is on the floor between his legs"},
   {"r":"etape","texte":"Garde ton pied gauche à l'extérieur","ids":"L4","cite":"my left foot stays outside"},
   {"r":"ctrl","texte":"Tête haute, hanches basses","ids":"L5","cite":"I keep my head up and my hips low"},
   {"r":"err","texte":"Ne te tiens pas grand : il passe sous toi","ids":"L5","cite":"if I stand tall he gets under me"}]},
 {"t":36,"n":"Knee cut avec l'underhook","chap":"Le knee cut","l":[
   {"r":"idee","texte":"Traverser sa cuisse avec ton genou pour arriver en side control","ids":"L9 L14","cite":"I slide my right knee across his thigh"},
   {"r":"pos","texte":"Headquarters","ids":"L2","cite":"straight from headquarters"},
   {"r":"ctrl","texte":"Sans l'underhook, le passage ne marche pas","ids":"L15","cite":"no underhook, no pass"},
   {"r":"etape","texte":"Pousse son genou droit vers le tapis avec ta main gauche","ids":"L6 L12","cite":"With my left hand I push his right knee down to the mat"},
   {"r":"etape","texte":"Passe ton bras droit sous son bras éloigné : c'est ton underhook","ids":"L7 L12","cite":"my right arm goes under his far arm"},
   {"r":"etape","texte":"Pose ta poitrine sur la sienne avant de glisser","ids":"L12","cite":"I put my chest on his chest before I slide"},
   {"r":"etape","texte":"Glisse ton genou droit en travers de sa cuisse, jusqu'au sol","ids":"L9","cite":"I slide my right knee across his thigh, all the way to the floor"},
   {"r":"etape","texte":"Sors ta jambe et finis en side control","ids":"L14","cite":"my leg comes out, and I finish in side control"},
   {"r":"err","sur":2,"texte":"Ne le laisse pas prendre l'underhook en premier : il remonte sur ta jambe, en single leg","ids":"L8","cite":"Don't let him get the underhook first"},
   {"r":"pourquoi","sur":3,"texte":"Si tu es léger, il remet son genou entre vous : c'est la pression qui fait marcher le passage","ids":"L13","cite":"if I'm light he just puts his knee back in"},
   {"r":"voir","texte":"Regarde comment il dégage sa jambe arrière","ids":"L10","cite":"I just go like this with my back leg"},
   {"r":"react","texte":"S'il met son genou gauche en travers de ta poitrine (knee shield) : Back step contre le knee shield","ids":"L16 L17","cite":"he brings his left knee across my chest"},
   {"r":"vers","texte":"Side control"}]},
 {"t":114,"n":"Back step contre le knee shield","chap":"Quand il bloque","l":[
   {"r":"idee","texte":"Contourner ses jambes au lieu de forcer contre son genou","ids":"L17","cite":"I don't fight it"},
   {"r":"pos","texte":"Headquarters, bloqué par le knee shield","ids":"L16","cite":"that's the knee shield, and I'm stuck"},
   {"r":"etape","texte":"Enjambe ses jambes avec ta jambe droite","ids":"L17","cite":"I step over his legs with my right leg"},
   {"r":"etape","texte":"Tourne tes hanches vers ses pieds","ids":"L17","cite":"I turn my hips to his feet"},
   {"r":"ctrl","texte":"Garde ton poids sur ses hanches pendant que tu tournes","ids":"L18","cite":"Keep your weight on his hips when you turn"},
   {"r":"pourquoi","sur":2,"texte":"Sans ton poids sur ses hanches, il te suit et prend ton dos","ids":"L18","cite":"otherwise he follows you and takes your back"},
   {"r":"vers","texte":"Back step"}]},
 {"t":142,"n":"Bloquer ses jambes et remonter au side control","chap":"Quand il bloque","l":[
   {"r":"idee","texte":"Coincer ses deux jambes du même côté, puis revenir face à lui","ids":"L20 L21","cite":"now his legs are stuck on one side"},
   {"r":"pos","texte":"Back step","ids":"L19","cite":"So from the back step"},
   {"r":"etape","texte":"Attrape sa jambe du dessus derrière le genou","ids":"L19","cite":"I grab his top leg behind the knee"},
   {"r":"etape","texte":"Tire cette jambe contre ta poitrine","ids":"L19","cite":"I pull it to my chest"},
   {"r":"etape","texte":"Laisse tomber tes hanches au sol : ses jambes restent coincées d'un côté","ids":"L20","cite":"My hips drop to the floor"},
   {"r":"etape","texte":"Retourne-toi vers sa tête et finis en side control","ids":"L21","cite":"I turn back to his head and I'm in side control again"},
   {"r":"react","texte":"S'il pousse ta tête pendant que tu te retournes : cache ta tête contre sa hanche et continue","ids":"L22","cite":"If he pushes on your head while you turn"},
   {"r":"vers","texte":"Side control"}]}]}
```

## Pourquoi ces fiches sont bonnes

- **Rien d'inutile** : l'abonnement (L1), l'anecdote (L3), « let me do that again » (L11) et le lien (L23) ne donnent aucune ligne.
- **Le mot mal entendu** : L2 dit « need cut ». La position (headquarters) et la suite (le genou qui traverse la cuisse) le confirment : c'est « knee cut ».
- **Une seule démonstration** : la main et l'underhook sont dits deux fois (L6 et L12, L7 et L12). Une étape chacun, qui cite les deux phrases. La poitrine lourde n'est dite que la deuxième fois : elle devient une étape, **à sa place**, avant de glisser.
- **Montré sans être dit** (L10, « I just go like this ») : une ligne `voir`, pas une étape inventée.
- **« Don't let him »** (L8) est une erreur à éviter, rangée sous l'étape 2 avec `sur`. La raison de L13 est sous l'étape 3, celle qu'elle explique.
- **La question** (L15) : seule la réponse compte, et comme elle décide de tout, elle passe en `ctrl`.
- **La réaction** (L16) dit ce qu'il fait, et nomme la fiche qui y répond par son **titre exact**.
- **Le plan se suit** : Headquarters → Side control, ou Headquarters → Back step → Side control. Aucune position ne reste seule.
- **La base** (tenir le headquarters) est une fiche `"type":"base"`, sans `vers`.
- **Les côtés** : « ta main gauche », « son genou droit », « son bras éloigné », exactement comme il les dit.

## La même chose, ratée

| Raté | Pourquoi | Bon |
|---|---|---|
| « Fais le knee cut comme ça » | on ne voit pas la vidéo | « Glisse ton genou droit en travers de sa cuisse, jusqu'au sol » |
| « Contrôle bien son bras » | quel bras, comment ? | « Passe ton bras droit sous son bras éloigné : c'est ton underhook » |
| « Attrape son col avec ta main droite » | personne ne le dit : ajouté de mémoire | rien |
| `etape` « Laisse-le prendre l'underhook » | la négation a disparu | `err` « Ne le laisse pas prendre l'underhook en premier : … » |
| `react` « Le knee shield est dangereux » | ce n'est pas ce qu'il fait | « S'il met son genou gauche en travers de ta poitrine : … » |
| titre « Pourquoi mettre de la pression » | une explication n'est pas une option | un `pourquoi` sous l'étape concernée |
| `idee` « C'est très important » | ne dit pas ce qu'on obtient | « Traverser sa cuisse avec ton genou pour arriver en side control » |
| `pos` « Quand il a mis son knee shield » | hors de la liste fermée | « Headquarters, bloqué par le knee shield » |
| `cite` « push his knee down » | les mots exacts sont « push his right knee down » | recopie sans rien enlever |


<!-- 5-relecture.md -->
# La relecture, avant de répondre

Celui qui vient d'écrire ne voit plus ses trous : il connaît les paroles, son esprit complète. Change de rôle. Fais ces quatre passages dans l'ordre, corrige à chaque fois, et ne réponds qu'après le dernier. N'écris pas ta relecture dans ta réponse.

## 1. Lis comme un élève

Relis seulement tes fiches, sans regarder les phrases du cours. Tu es sur le tapis, avec un partenaire, sans la vidéo. À chaque étape :

- Quelle main, quel pied, quel genou ? Il va où ? Dans quel sens ?
- Mon corps est-il au bon endroit pour l'étape suivante, ou manque-t-il un geste ?
- Est-ce que je sais qui est « il », et de quelle jambe on parle ?
- Est-ce que je comprends chaque mot, ou est-il expliqué dans `termes` ?

Pour chaque trou, cherche la réponse dans **tout** le cours. Dite quelque part : elle rejoint son étape, avec `ids` et `cite`. Montrée sans être dite : une ligne `voir`. Ni l'un ni l'autre : laisse l'étape, n'invente pas.

## 2. Compare chaque ligne à ses phrases

- Le sens est-il exactement le même ? Rien d'ajouté ?
- Le bon côté (gauche, droite, near, far, dessus, dessous) ?
- La bonne personne (toi ou lui) ?
- Chaque négation est-elle restée une négation ?
- `cite` est-il recopié mot pour mot d'une des phrases de `ids`, avec trois mots au moins ?
- Une technique nommée dans la ligne est-elle nommée dans ces phrases ?

Dans le doute, retire la ligne.

## 3. Suis le plan

Pars de la première position du cours et suis chaque `vers`, comme sur une carte :

- Chaque arrivée est-elle bien celle que dit la dernière étape ?
- La position où j'arrive a-t-elle des options, ou est-ce une « Fin : … » ?
- Une position reste-t-elle seule, sans rien qui y mène ? Le `vers` d'une fiche est faux, ou il manque « Départ : <position> » dans `next`.
- Une action passe-t-elle de dessus à dessous sans renversement dit par l'instructeur ? C'est une erreur de `pos` ou de `vers`.
- La même technique est-elle dans deux fiches ? Fusionne-les.

## 4. Le contrôle de Tako

Tako refuse la réponse si une seule de ces choses est fausse. Vérifie-les une par une.

**Le fichier**
- Un seul objet JSON valide, sans texte autour. `t` et `sur` sont des nombres, `ids` un texte.
- Le titre du cours fait 70 caractères au plus.

**Chaque fiche**
- Un titre unique, 60 caractères au plus, qui ne commence pas par « Tu », « Quand », « Lorsque », « Si », « S'il », « Pourquoi », « Comment », « Objectif », « Principe », « À retenir », « Trois raisons », « L'importance », « Le concept ».
- Une seule ligne `idee`, `pos`, `test`, `vers`. Au moins une `etape`. Au moins deux lignes d'enseignement.
- `pos` et `vers` : un nom exact de la liste fermée (ou « Fin : <résultat> » pour `vers`), et `vers` différent de `pos`.
- Trois `ctrl` au plus, trois `voir` au plus, et jamais un `voir` à la même seconde qu'une étape.
- `sur` seulement sur `pourquoi` et `err`, avec un numéro d'étape qui existe.
- `idee` dit un résultat : pas « c'est important », pas le titre.

**Chaque ligne**
- Des `ids` qui existent, et un `cite` exact (sauf `vers`, qui n'a ni l'un ni l'autre).
- Aucun « ici », « comme ça », « de cette façon », « ce truc », « là-dessus », « par là », « et voilà ».
- Aucun nom de technique traduit.
- Une `react` commence par « S'il ».
- Aucune publicité. Aucune ligne dite deux fois, dans la même fiche ou dans deux fiches.

**Tout le cours**
- Aucun passage de cinq minutes où il enseigne sans qu'une ligne le cite.
- Relis les phrases que tu n'as citées nulle part et qui parlent d'une main, d'un genou, d'une hanche, d'une raison (« because ») ou d'une réaction (« if he ») : un détail utile s'y cache-t-il ?
- Chaque fiche se lit en une minute (200 mots, sept étapes).
- Chaque `pourquoi` et chaque `err` qui parle d'un geste précis a son `sur`.

---

# Le deuxième regard

*(Ce texte s'envoie à part, après la première réponse. Un regard neuf trouve ce que l'auteur ne voit plus.)*

> Tu es maintenant le relecteur, pas l'auteur. Quelqu'un d'autre a écrit ces fiches, et ton travail est de trouver ses erreurs. Reprends les quatre passages de `5-relecture.md`, fiche par fiche, en revenant aux phrases du cours. Cherche surtout : une étape où l'élève ne sait pas quel membre bouge ou dans quel sens, un détail dit ailleurs et oublié, un côté ou un rôle inversé, une arrivée (`vers`) que la dernière étape ne dit pas, une raison loin de son geste. Tu n'ajoutes rien que l'instructeur ne dise. Réponds par le JSON complet, corrigé, dans le même format.


<!-- 3-carte.md -->
# La carte des positions

D'une position on attaque, l'adversaire réagit, on enchaîne ou on sort. Cette carte donne cette logique pour que tu **reconnaisses** ce que l'instructeur montre : la position de départ qu'il ne nomme qu'à moitié, une réaction, une suite, un mot mal transcrit qui ne colle pas avec la position.

**Elle ne sert jamais à remplir une fiche.** Une attaque ou une réaction d'ici n'entre dans une fiche que si l'instructeur la dit. S'il dit autre chose, c'est lui qui a raison.

## Garde fermée (dessous)

- **Attaques courantes :** armbar, triangle, kimura, omoplata, guillotine, hip bump, scissor sweep, flower sweep, prise de dos par arm drag
- **Réactions fréquentes de l'adversaire :** se redresse (posture) ; ouvre la garde debout ou à genoux ; met les mains au sol (expose kimura/guillotine)
- **Où l'on va ensuite :** vers garde ouverte ; vers le dos ; vers la montée après un renversement

## Garde fermée (dessus)

- **Attaques courantes :** ouverture debout, ouverture à genoux, passage après ouverture (knee cut, toreando, double under, stack)
- **Réactions fréquentes de l'adversaire :** casse la posture ; attaque les bras (armbar, triangle) ; renverse (hip bump, flower)
- **Où l'on va ensuite :** vers demi-garde ; vers garde ouverte ; vers side control

## Demi-garde (dessous)

- **Attaques courantes :** underhook et remontée (dogfight), deep half, lockdown, renversements old school, waiter sweep, entrée en jambes (SLX, 50/50), prise de dos
- **Réactions fréquentes de l'adversaire :** crossface et underhook ; cherche le knee cut ; aplatit (flatten) ; kimura du dessus
- **Où l'on va ensuite :** vers la remontée debout ; vers le dos ; vers les jambes ; vers la garde complète

## Demi-garde (dessus)

- **Attaques courantes :** crossface et underhook, knee cut, passage à la montée, kimura, arm triangle, backstep vers les jambes
- **Réactions fréquentes de l'adversaire :** underhook ; knee shield ; deep half ; lockdown
- **Où l'on va ensuite :** vers side control ; vers la montée ; vers les jambes

## Garde papillon (butterfly)

- **Attaques courantes :** butterfly sweep (hook sweep), arm drag, guillotine, entrée en X-guard et SLX, prise de dos
- **Réactions fréquentes de l'adversaire :** écrase (smash) ; passe en body lock ; toreando ; attaque des bras
- **Où l'on va ensuite :** vers X-guard ; vers SLX ; vers le dos ; vers la remontée

## De La Riva / RDLR

- **Attaques courantes :** berimbolo, prise de dos, renversements, entrée en X et SLX, kiss of the dragon
- **Réactions fréquentes de l'adversaire :** casse le crochet ; knee cut ; leg drag ; backstep
- **Où l'on va ensuite :** vers le dos ; vers les jambes ; vers la garde fermée

## X-guard / SLX

- **Attaques courantes :** renversement technique (technical stand up), straight ankle lock, entrée en ashi / saddle, heel hook (no-gi)
- **Réactions fréquentes de l'adversaire :** tourne vers l'extérieur ; avance sur les hanches ; casse la prise
- **Où l'on va ensuite :** vers ashi garami ; vers le saddle ; vers la remontée

## Ashi garami / outside ashi

- **Attaques courantes :** straight ankle lock, outside heel hook, toe hold, passage au saddle, renversement
- **Réactions fréquentes de l'adversaire :** boot (cache le talon) ; se retourne (turn away) ; dégage le genou ; attaque en retour
- **Où l'on va ensuite :** vers le saddle (inside sankaku) ; vers le passage de garde ; vers la remontée

## Saddle / inside sankaku / 411 / honey hole

- **Attaques courantes :** inside heel hook, outside heel hook, toe hold, kneebar, calf slicer
- **Réactions fréquentes de l'adversaire :** cache le talon ; pousse les hanches ; se retourne ; casse la prise des mains
- **Où l'on va ensuite :** vers backside 50/50 ; vers le dos ; vers le passage

## 50/50 et backside 50/50

- **Attaques courantes :** heel hooks, toe hold, remontée, passage
- **Réactions fréquentes de l'adversaire :** contre-attaque symétrique sur les jambes ; se retourne
- **Où l'on va ensuite :** vers le saddle ; vers le passage ; vers la remontée debout

## Headquarters (HQ)

- **Attaques courantes :** knee cut, backstep vers les jambes, leg drag, passage par l'extérieur
- **Réactions fréquentes de l'adversaire :** reprend le knee shield ; attaque les jambes ; renverse
- **Où l'on va ensuite :** vers demi-garde dessus ; vers side control ; vers les jambes

## Side control (dessus)

- **Attaques courantes :** montée, knee on belly, kimura, americana, arm triangle, north-south choke, prise de dos
- **Réactions fréquentes de l'adversaire :** frames et sortie de hanche (shrimp) ; underhook pour la tortue ; remise en garde
- **Où l'on va ensuite :** vers la montée ; vers knee on belly ; vers north-south ; vers le dos

## Montée (dessus)

- **Attaques courantes :** armbar, americana, arm triangle, Ezekiel, S-mount, technical mount, prise de dos
- **Réactions fréquentes de l'adversaire :** upa (pont) ; sortie genou-coude ; pousse les hanches ; se met sur le côté (expose le dos)
- **Où l'on va ensuite :** vers le dos ; vers l'armbar ; vers le side control

## Dos (dessus)

- **Attaques courantes :** rear naked choke, short choke, étranglements au col (gi), armbar depuis le dos, body triangle
- **Réactions fréquentes de l'adversaire :** défense des mains ; glisse les épaules au sol ; chasse le crochet du bas ; se retourne vers la garde
- **Où l'on va ensuite :** vers la montée ; vers le crucifix ; vers l'armbar

## Tortue (dessus)

- **Attaques courantes :** prise de dos (chair sit, seatbelt), crucifix, clock choke, front headlock et guillotine, d'arce, anaconda
- **Réactions fréquentes de l'adversaire :** granby roll ; sit out ; remonte debout ; remise en garde
- **Où l'on va ensuite :** vers le dos ; vers le front headlock ; vers le side control

## Front headlock

- **Attaques courantes :** guillotine, d'arce, anaconda, go behind, Japanese necktie
- **Réactions fréquentes de l'adversaire :** pousse avec la tête ; remonte ; attrape une jambe
- **Où l'on va ensuite :** vers le dos ; vers la tortue ; vers le side control

## Debout (neutre)

- **Attaques courantes :** single leg, double leg, ankle pick, snap down, arm drag, body lock, projections de judo, tirage de garde
- **Réactions fréquentes de l'adversaire :** sprawl ; whizzer ; underhooks ; contre-attaque
- **Où l'on va ensuite :** vers le front headlock ; vers la tortue ; vers la garde ; vers le side control


<!-- 2-vocabulaire.md -->
# Le vocabulaire du grappling (JJB, no-gi, lutte, judo)

875 termes. Il sert à **nommer juste** et à **comprendre**, jamais à ajouter : une fiche ne contient que ce que disent les phrases citées.

- **Écrire** : la seule façon d'écrire ce terme dans une fiche. Quand elle reprend l'anglais, c'est un nom propre : ne le traduis jamais.
- **Ce que c'est** : pour comprendre l'instructeur et choisir la bonne rubrique. Ne recopie pas cette définition dans une étape.
- **Aussi** : les autres noms du même geste, et les faux amis.

## Positions et gardes

| Terme dit en cours | Écrire | Ce que c'est | Aussi |
|---|---|---|---|
| closed guard | garde fermée | jambes croisées autour de la taille de l'adversaire |  |
| open guard | garde ouverte | garde sans croiser les jambes, pieds et mains en contrôle |  |
| half guard | demi-garde | une jambe de l'adversaire prise entre les siennes |  |
| deep half guard | deep half | demi-garde où l'on est entièrement sous l'adversaire, la tête vers ses hanches |  |
| knee shield | knee shield (bouclier du genou) | en demi-garde, le tibia en travers du ventre de l'adversaire pour le tenir à distance |  |
| z-guard | Z-guard | demi-garde avec knee shield, synonyme courant |  |
| lockdown | lockdown | demi-garde où les jambes verrouillent la jambe de l'adversaire en la tendant |  |
| butterfly guard | garde papillon (butterfly) | assis, les cous-de-pied crochetés à l'intérieur des cuisses de l'adversaire |  |
| half butterfly | half butterfly | un crochet papillon d'un côté, demi-garde ou knee shield de l'autre |  |
| seated guard | garde assise | assis face à l'adversaire debout ou à genoux |  |
| supine guard | garde sur le dos | allongé sur le dos, jambes vers l'adversaire |  |
| De La Riva | De La Riva (DLR) | crochet de la jambe autour de l'extérieur de la jambe avant de l'adversaire |  |
| reverse De La Riva | reverse De La Riva (RDLR) | crochet par l'intérieur de la jambe de l'adversaire, genou vers l'intérieur |  |
| X-guard | X-guard | sous l'adversaire, ses jambes en X autour d'une de ses jambes |  |
| single leg X | single leg X (SLX) | une jambe de l'adversaire contrôlée entre les deux siennes, un pied sur sa hanche |  |
| K-guard | K-guard | garde où une jambe passe sous la jambe de l'adversaire pour entrer dans les jambes |  |
| shin to shin | shin to shin (tibia contre tibia) | son tibia contre le tibia de l'adversaire, mains sur sa jambe |  |
| Williams guard | Williams guard | variante de garde fermée haute, le bras bloqué par la jambe |  |
| rubber guard | rubber guard | garde haute, la jambe tenue par le bras au-dessus de l'épaule de l'adversaire |  |
| high guard | high guard (garde haute) | garde fermée remontée sous les aisselles |  |
| spider guard | spider guard | garde en gi, pieds dans les biceps, mains aux manches |  |
| lasso guard | lasso | garde en gi, la jambe enroulée autour du bras de l'adversaire |  |
| collar sleeve | collar sleeve | garde en gi, une main au col, une main à la manche |  |
| worm guard | worm guard | garde en gi avec le revers de l'adversaire passé autour de sa jambe |  |
| 50/50 | 50/50 | jambes emmêlées symétriques, chacun contrôle une jambe de l'autre |  |
| inverted guard | garde inversée | garde où l'on tourne sur les épaules, la tête vers l'adversaire |  |
| turtle | tortue | à quatre pattes, en boule, pour protéger le dos et le cou |  |
| headquarters | headquarters | position de passage : un genou planté entre les jambes de l'adversaire, une jambe à l'extérieur de sa hanche ; base pour enchaîner les passages |  |
| HQ | headquarters (HQ) | abréviation de headquarters |  |
| combat base | combat base | un genou au sol, l'autre pied planté, posture de passage contre une garde |  |
| stance | posture (stance) | la façon de se tenir debout ou à genoux face à l'adversaire |  |
| full guard | garde fermée | autre nom de la garde fermée | closed guard |
| open guard bottom | garde ouverte | position du dessous en garde ouverte |  |
| guard player | joueur de garde | celui qui combat sur le dos, depuis la garde | bottom player |
| top player | joueur du dessus | celui qui est au-dessus et cherche à passer | passer, top |
| half guard bottom | demi-garde (dessous) | celui du dessous en demi-garde |  |
| half guard top | demi-garde (dessus) | celui du dessus, une jambe prise |  |
| dogfight | dogfight | demi-garde où le dessous a l'underhook et se met sur le côté/à genoux pour remonter | faux ami : pas « combat de chiens » |
| coyote guard | coyote guard | demi-garde du dessous avec knee shield haut et underhook, système de Bernardo Faria/Lachlan Giles |  |
| shallow half | shallow half | demi-garde peu profonde, la jambe prise au niveau du genou |  |
| quarter guard | quarter guard | seul le pied de l'adversaire est encore pris : dernière étape avant le passage | faux ami : pas « quart de garde » |
| waiter guard | waiter guard | sous l'adversaire en deep half, la jambe de l'adversaire soulevée comme un plateau de serveur | waiter sweep |
| half butterfly guard | half butterfly | un crochet papillon, l'autre jambe en knee shield ou au sol |  |
| butterfly hook | crochet papillon | le cou-de-pied crocheté à l'intérieur de la cuisse de l'adversaire | hook |
| double butterfly | double crochet papillon | les deux crochets papillon engagés |  |
| seated butterfly | butterfly assis | garde papillon assise, poitrine contre l'adversaire |  |
| shin on shin | shin to shin (tibia contre tibia) | même chose que shin to shin | shin-to-shin |
| collar and sleeve | collar sleeve | garde en gi : une main au col, l'autre à la manche, un pied sur le biceps |  |
| sleeve and lapel | sleeve lapel | garde en gi tenue à la manche et au revers |  |
| lapel guard | garde au revers (lapel) | famille de gardes en gi utilisant le revers comme corde | worm guard, squid guard |
| squid guard | squid guard | garde au revers, revers de l'adversaire passé derrière sa jambe et tenu |  |
| ringworm | ringworm | variante de worm guard (revers enroulé autour de la jambe) |  |
| tornado guard | tornado guard | garde inversée qui prépare le tornado sweep |  |
| Matrix guard | Matrix | entrée en garde inversée qui mène au dos ou aux jambes |  |
| reverse X | reverse X | X-guard inversée, sur le côté de l'adversaire |  |
| ankle pick guard | garde assise vers l'ankle pick | garde assise qui vise la cheville de l'adversaire |  |
| crab guard | crab ride (dessous) | voir crab ride |  |
| knee lever | knee lever | levier sur le genou de l'adversaire depuis la garde pour l'ouvrir ou le renverser |  |
| guard break | ouverture de garde | action du dessus pour ouvrir une garde fermée | breaking the guard, open the guard |
| guard opening | ouverture de garde | voir guard break |  |
| sit to guard | s'asseoir en garde | s'asseoir directement face à l'adversaire, plus sûr qu'un tirage brutal |  |
| butt scoot | butt scoot | se déplacer assis vers l'adversaire pour l'engager en garde |  |
| open guard sweep | renversement depuis la garde ouverte |  |  |
| long guard | garde longue | garde à distance, pieds sur les hanches/biceps |  |
| short guard | garde courte | garde collée, genoux serrés contre l'adversaire |  |
| frame guard | garde en frames | garde qui maintient la distance avec les avant-bras et les tibias |  |
| guard retention drill | exercice de rétention de garde |  |  |
| leg pummel | pummel des jambes | remettre ses jambes à l'intérieur de celles de l'adversaire pour garder la garde |  |
| hip-to-hip | hanche contre hanche |  |  |
| knee-to-knee | genou contre genou |  |  |
| open guard top | dessus en garde ouverte |  |  |
| reverse half guard | reverse half guard | demi-garde où l'on tient la jambe de l'adversaire en regardant ses pieds |  |
| knee shield half guard | demi-garde knee shield | voir knee shield | Z-guard |
| Kimura trap | Kimura trap | système qui utilise la prise kimura pour contrôler, renverser ou prendre le dos |  |

## Passages de garde

| Terme dit en cours | Écrire | Ce que c'est | Aussi |
|---|---|---|---|
| guard pass | passage de garde | dépasser les jambes de l'adversaire pour arriver sur le côté ou en montée |  |
| knee cut | knee cut | passage où le genou glisse en travers de la cuisse de l'adversaire |  |
| knee slice | knee slice (knee cut) | synonyme de knee cut |  |
| toreando | toreando | passage debout : saisir les jambes et les pousser sur le côté pour contourner |  |
| torreando | toreando | autre orthographe de toreando |  |
| leg drag | leg drag | tirer la jambe de l'adversaire en travers de son corps pour passer de l'autre côté de ses hanches |  |
| stack pass | stack pass | empiler l'adversaire sur ses épaules, jambes vers sa tête, pour passer |  |
| double under | double under | les deux bras sous les jambes de l'adversaire pour l'empiler |  |
| over under | over-under | un bras par-dessus une jambe, l'autre dessous, pour empiler et passer |  |
| smash pass | smash pass | écraser les jambes de l'adversaire sur le côté avec le poids du corps, puis passer |  |
| weave pass | weave pass | glisser un bras entre les jambes de l'adversaire (entrelacé) pour les contrôler et passer |  |
| weave | weave | le bras passé entre les jambes de l'adversaire, nom propre du passage |  |
| body lock pass | body lock pass | passage les bras serrés autour du buste de l'adversaire |  |
| body lock | body lock | les bras verrouillés autour du buste |  |
| reverse body lock | reverse body lock | bras verrouillés autour des hanches de l'adversaire, tourné vers ses jambes, quand il s'inverse |  |
| long step | long step | grand pas en arrière par-dessus les jambes pour finir un passage |  |
| backstep | back step | pivoter en passant la jambe en arrière pour changer de côté |  |
| back step | back step | pivoter en passant la jambe en arrière pour changer de côté |  |
| hip switch | hip switch | pivoter les hanches pour changer d'orientation pendant un passage |  |
| x pass | X-pass | passage debout en croisant vers l'extérieur de la jambe |  |
| float pass | float pass | passer en flottant au-dessus des jambes, poids sur le haut du corps de l'adversaire |  |
| folding pass | folding pass | plier la jambe de l'adversaire pour la plaquer et passer |  |
| leg pin | leg pin | plaquer une ou les deux jambes de l'adversaire au sol pour les immobiliser |  |
| staple | staple | plaquer la jambe de l'adversaire au sol avec le genou ou le tibia |  |
| crossover step | pas croisé (crossover step) | croiser une jambe devant l'autre pour changer d'angle |  |
| high step | high step | lever haut la jambe pour sortir d'une demi-garde ou enjamber |  |
| step over | enjamber (step over) | passer une jambe par-dessus |  |
| pass | passage | dépasser la garde |  |
| pressure passing | passage en pression | passages lents, au contact, en écrasant |  |
| speed passing | passage en vitesse | passages debout, en mouvement, sans s'accrocher |  |
| guard passing | passage de garde | dépasser les jambes de l'adversaire pour arriver à côté ou au-dessus | passing |
| pass the guard | passer la garde |  |  |
| passer | passeur | celui qui passe la garde |  |
| passing position | position de passage |  |  |
| outside passing | passage par l'extérieur (outside passing) | passer autour des jambes, par l'extérieur | faux ami : pas « passage dehors » |
| inside passing | passage par l'intérieur | passer entre les jambes de l'adversaire |  |
| passing styles | styles de passage | familles : pression, vitesse/mobilité, jambes (leg locks), body lock… |  |
| loose passing | passage en mobilité | passage à distance, sans s'accrocher, en contournant | speed passing |
| tight passing | passage collé | passage en pression, collé à l'adversaire | pressure passing |
| knee cut pass | knee cut | voir knee cut | knee slide |
| knee slide | knee cut | même passage que knee cut | knee slice |
| cross knee | knee cut | même passage que knee cut |  |
| bullfighter | toreando | voir toreando | faux ami : pas « torero » |
| bull fighter pass | toreando | voir toreando |  |
| leg weave | weave | voir weave |  |
| leg drag pass | leg drag | voir leg drag |  |
| double under pass | double under | voir double under | double unders |
| over-under pass | over under | voir over under | over/under |
| stack passing | passage en empilant (stack) | plier l'adversaire sur sa nuque pour passer |  |
| headquarters position | headquarters | voir headquarters | HQ, faux ami : pas « quartier général » |
| half guard passing | passage de demi-garde |  |  |
| crossface underhook | crossface et underhook | contrôle classique du dessus en demi-garde |  |
| tripod pass | tripod pass | passage debout en appui sur un genou et deux pieds |  |
| hip switch pass | hip switch | voir hip switch |  |
| shin staple | staple | voir staple |  |
| knee staple | staple | épingler la jambe de l'adversaire au sol avec son genou |  |
| leg pin pass | leg pin | voir leg pin |  |
| cartwheel pass | cartwheel pass | passage en roue par-dessus les jambes de l'adversaire |  |
| Leandro Lo pass | Leandro Lo pass | passage en pression du nom de Leandro Lo (genou sur le tibia, sortie vers le côté) |  |
| Gabi pass | Gabi pass | nom propre d'un passage, on ne le traduit pas |  |
| sao paulo pass | São Paulo pass | nom propre d'un passage, on ne le traduit pas |  |
| knee through | knee through | passer le genou entre les jambes de l'adversaire |  |
| smash | smash | écraser les jambes de l'adversaire au sol avant de passer |  |
| body lock passing | passage body lock | voir body lock pass |  |
| hip pin | hip pin | bloquer la hanche de l'adversaire au sol avec la main ou le genou |  |
| knee pin | knee pin | bloquer le genou de l'adversaire au sol |  |
| knee line control | contrôle de la ligne du genou |  |  |
| pass to mount | passer à la montée |  |  |
| pass to back | passer au dos |  |  |
| crossface pass | passage au crossface |  |  |
| backstep pass | backstep | voir backstep | back step |
| windshield wiper | windshield wiper | balayer les genoux de l'adversaire d'un côté puis de l'autre | faux ami : pas « essuie-glace » dans une fiche |
| tilt | tilt | faire basculer l'adversaire sur le côté |  |
| pressure pass | passage en pression | voir pressure passing |  |
| stand in guard | debout dans la garde | se relever dans la garde fermée pour l'ouvrir |  |
| posture up | se redresser | remettre le dos droit dans la garde |  |
| break posture | casser la posture | faire pencher l'adversaire vers soi |  |
| hand on hip | main sur la hanche |  |  |
| cross grip pass | passage en cross grip |  |  |
| leg swing | leg swing | faire passer la jambe de l'adversaire de l'autre côté |  |
| redirect | rediriger | rediriger les jambes de l'adversaire d'un côté pour passer de l'autre |  |

## Contrôles et immobilisations

| Terme dit en cours | Écrire | Ce que c'est | Aussi |
|---|---|---|---|
| mount | montée (mount) | assis sur le ventre de l'adversaire, genoux au sol |  |
| high mount | montée haute | montée remontée vers les aisselles |  |
| S-mount | S-mount | montée de côté, une jambe repliée sous l'épaule de l'adversaire |  |
| side control | contrôle latéral (side control) | poitrine contre poitrine, en travers de l'adversaire sur le dos |  |
| north-south | nord-sud | tête contre tête inversée, poitrine sur la poitrine de l'adversaire |  |
| knee on belly | genou sur le ventre (knee on belly) | un genou sur le ventre de l'adversaire, l'autre pied planté |  |
| kesa gatame | kesa gatame | contrôle de côté assis, le bras de l'adversaire sous l'aisselle et la tête tenue |  |
| back control | contrôle du dos | dans le dos de l'adversaire, crochets ou body triangle |  |
| back mount | contrôle du dos | dans le dos de l'adversaire |  |
| seatbelt | seatbelt | un bras par-dessus l'épaule, l'autre sous l'aisselle, mains jointes sur la poitrine |  |
| hooks | crochets (hooks) | les pieds crochetés à l'intérieur des cuisses de l'adversaire |  |
| body triangle | body triangle | les jambes en triangle autour du buste de l'adversaire |  |
| crab ride | crab ride | contrôle de dos par derrière, crochets aux jambes, pour reprendre le dos |  |
| truck | truck | contrôle de la jambe et du dos par derrière, entrée du twister |  |
| crossface | crossface | l'avant-bras en travers du visage de l'adversaire pour lui tourner la tête |  |
| pin | immobilisation (pin) | tenir l'adversaire au sol |  |
| top | au-dessus | position du dessus |  |
| bottom | en dessous | position du dessous |  |
| mounted position | montée (mount) | assis sur le ventre de l'adversaire, genoux au sol | mount, full mount |
| full mount | montée (mount) | voir mount |  |
| low mount | montée basse | montée avec les jambes accrochées sous les jambes de l'adversaire (grapevine) |  |
| technical mount | technical mount | montée de côté, une jambe en S près de la tête : transition vers armbar ou dos |  |
| grapevine | grapevine | jambes enroulées dans celles de l'adversaire pour le bloquer |  |
| side mount | contrôle latéral (side control) | autre nom du side control | cross side, side |
| cross side | contrôle latéral (side control) | autre nom du side control |  |
| 100 kilos | cent kilos (side control) | nom brésilien du side control | cem quilos |
| reverse kesa | reverse kesa | kesa gatame à l'envers, tourné vers les jambes |  |
| scarf hold | kesa gatame | nom anglais du kesa gatame |  |
| modified scarf hold | kesa modifié | kesa gatame avec le bras sous l'aisselle plutôt qu'autour du cou | kuzure kesa gatame |
| knee on stomach | knee on belly | voir knee on belly | knee ride |
| knee ride | knee on belly | voir knee on belly |  |
| north south | north-south | voir north-south |  |
| turtle position | tortue | à quatre pattes, coudes serrés, pour protéger le cou et le dos |  |
| spiral ride | spiral ride | contrôle de lutte au sol qui fait tourner l'adversaire à plat |  |
| leg ride | leg ride | contrôle de lutte avec la jambe entrée dans les jambes de l'adversaire | legs in |
| legs in | jambes dedans (legs in) |  |  |
| tight waist | tight waist | bras serré autour de la taille de l'adversaire par-derrière |  |
| chest pressure | pression de la poitrine |  |  |
| shoulder pressure | pression de l'épaule | l'épaule écrase le visage ou la mâchoire de l'adversaire | crossface |
| hip control | contrôle des hanches |  |  |
| head control | contrôle de la tête |  |  |
| near side underhook | underhook côté proche |  |  |
| far side underhook | underhook côté éloigné |  |  |
| pin escape | sortie d'immobilisation |  |  |
| stabilize | stabiliser | garder la position assez longtemps pour qu'elle soit acquise | consolidate |
| consolidate | consolider | voir stabilize |  |
| transition | transition | passage d'une position à une autre |  |
| pin to pin | d'immobilisation en immobilisation |  |  |
| mount escape | sortie de montée |  |  |
| side control escape | sortie de side control |  |  |
| back escape | sortie de dos |  |  |
| sprawl and brawl | sprawl | défendre les attaques de jambes en sprawlant |  |
| ride | ride (contrôle au sol) | en lutte, contrôler l'adversaire au sol par-dessus |  |
| heavy hips | hanches lourdes | laisser tomber son poids par les hanches sur l'adversaire |  |
| light hips | hanches légères |  |  |

## Dos et tortue

| Terme dit en cours | Écrire | Ce que c'est | Aussi |
|---|---|---|---|
| back take | prise de dos | action d'arriver dans le dos de l'adversaire avec contrôle | taking the back |
| take the back | prendre le dos |  |  |
| rear mount | contrôle du dos | autre nom du back mount |  |
| harness | harness | contrôle du dos où un bras passe sous l'aisselle et l'autre par-dessus l'épaule, mains jointes | seatbelt |
| over-under grip | seatbelt | prise du dos, un bras dessus, un bras dessous |  |
| hook | crochet (hook) | le pied ou la jambe accrochée à l'intérieur de la cuisse de l'adversaire |  |
| bottom hook | crochet du bas | en contrôle du dos, le crochet du côté où l'adversaire est tombé |  |
| top hook | crochet du haut | en contrôle du dos, le crochet du côté opposé au sol |  |
| hooks in | crochets engagés |  |  |
| one hook | un seul crochet |  |  |
| chair sit | chair sit | prise de dos depuis la tortue en s'asseyant derrière l'adversaire |  |
| seatbelt grip | seatbelt | voir seatbelt |  |
| choking arm | bras de l'étranglement | le bras qui passe autour du cou |  |
| hand fight on the back | combat des mains dans le dos | défense et attaque des mains pendant le contrôle du dos |  |
| strangle | étranglement |  | choke |
| choke | étranglement | attaque qui coupe le sang (artères) ou l'air | strangle |
| back exposure | exposition du dos |  |  |
| turtle attack | attaque de la tortue |  |  |
| turtle escape | sortie de tortue |  |  |
| spiral | spirale |  |  |
| ball and chain | ball and chain | contrôle de la tortue, un bras sous le bras et l'autre autour de la jambe |  |
| clock choke | clock choke | étranglement au col en gi sur la tortue, en tournant autour comme une aiguille |  |
| crucifix | crucifix | contrôle où les deux bras de l'adversaire sont bloqués (un par les jambes, un par les bras) |  |
| back triangle | back triangle | triangle des jambes depuis le dos |  |
| mounted triangle | triangle depuis la montée |  |  |
| rear triangle | back triangle | voir back triangle |  |
| back step to back | passage au dos |  |  |
| gift wrap | gift wrap | bras de l'adversaire passé derrière son cou et tenu : contrôle qui mène au dos | faux ami : pas « emballage cadeau » dans une fiche |
| body lock from the back | body lock dans le dos |  |  |
| rolling back take | prise de dos en roulant |  |  |
| the truck | truck | voir truck |  |

## Prises et contrôles des bras et de la tête

| Terme dit en cours | Écrire | Ce que c'est | Aussi |
|---|---|---|---|
| underhook | underhook | le bras passé sous l'aisselle de l'adversaire |  |
| overhook | overhook | le bras par-dessus le bras de l'adversaire, qui le serre contre soi |  |
| whizzer | whizzer | overhook défensif en lutte contre une attaque de jambe ou un underhook |  |
| collar tie | collar tie (prise de nuque) | la main derrière la nuque de l'adversaire |  |
| reverse collar tie | reverse collar tie | prise de nuque inversée, l'avant-bras de l'autre côté de la tête |  |
| two on one | 2-on-1 | les deux mains sur un bras de l'adversaire |  |
| wrist control | contrôle du poignet | tenir le poignet de l'adversaire |  |
| gable grip | gable grip | mains jointes paume contre paume, sans croiser les doigts |  |
| S grip | S-grip | mains crochetées doigts contre doigts en forme de S |  |
| figure four | figure four | une main tient son propre poignet sur le bras ou la jambe de l'adversaire |  |
| kimura grip | prise kimura | figure four sur le bras de l'adversaire, sert aussi à contrôler |  |
| cross grip | prise croisée | main droite sur le côté droit de l'adversaire, ou l'inverse |  |
| c-grip | C-grip | la main en forme de C, pouce d'un côté, doigts de l'autre |  |
| cradle | cradle | un bras autour de la tête, l'autre derrière la jambe, mains jointes |  |
| frame | cadre (frame) | bras ou jambe tendu comme une barre pour garder la distance |  |
| post | appui (post) | une main ou un pied posé pour ne pas être renversé |  |
| pummel | pummel | repasser son bras (ou sa jambe) à l'intérieur pour reprendre la place |  |
| inside position | position intérieure | bras ou jambes à l'intérieur de ceux de l'adversaire |  |
| grips | prises (grips) | les saisies des mains |  |
| grip fighting | lutte des prises (grip fighting) | se battre pour poser ses prises et casser celles de l'adversaire |  |
| grip | prise (grip) |  |  |
| grip break | casser la prise |  | break the grip |
| strip the grip | casser la prise |  |  |
| palm to palm | prise paume contre paume |  | gable grip |
| butterfly grip | prise papillon | prise des mains en crochet, doigts entrecroisés |  |
| monkey grip | prise en crochet (monkey grip) | doigts en crochet, sans le pouce |  |
| pistol grip | pistol grip | en gi, saisir le bout de la manche comme une crosse de pistolet |  |
| pocket grip | pocket grip | en gi, quatre doigts dans le bout de la manche |  |
| pinch grip | pinch grip | saisir le tissu entre le pouce et les doigts |  |
| collar grip | prise au col |  |  |
| lapel grip | prise au revers |  |  |
| sleeve grip | prise à la manche |  |  |
| pant grip | prise au pantalon |  |  |
| belt grip | prise à la ceinture |  |  |
| same side grip | prise du même côté | main droite sur le bras gauche de l'adversaire en face (même côté) |  |
| two-on-one | two on one | deux mains sur un seul bras de l'adversaire | 2-on-1, Russian |
| Russian tie | Russian tie | deux mains sur un bras, épaule collée sur son bras : prise de lutte | faux ami : pas « attache russe » |
| arm tie | arm tie | contrôle d'un bras de l'adversaire contre soi |  |
| bicep tie | bicep tie | main sur le biceps de l'adversaire |  |
| elbow control | contrôle du coude |  |  |
| wrist ride | wrist ride | contrôle du poignet en lutte au sol |  |
| collar tie up | collar tie | voir collar tie |  |
| head tie | collar tie | main derrière la nuque de l'adversaire |  |
| inside tie | inside tie | contrôle avec la main à l'intérieur du bras de l'adversaire |  |
| overtie | overtie | main sur le bras de l'adversaire par-dessus |  |
| double underhooks | double underhooks | les deux bras sous les aisselles de l'adversaire |  |
| wizzer | whizzer | orthographe fautive de whizzer |  |
| shoulder crunch | shoulder crunch | contrôle de l'épaule et du bras de l'adversaire en demi-garde du dessous |  |
| handcuff | handcuff | les deux poignets de l'adversaire bloqués ensemble | faux ami : pas « menottes » |
| wrist grip | prise du poignet |  |  |
| thumb in | pouce dedans |  |  |
| thumbless grip | prise sans le pouce |  |  |
| ankle grip | prise de la cheville |  |  |
| heel grip | prise du talon |  |  |
| toe grip | prise des orteils |  |  |
| knee grip | prise derrière le genou |  |  |

## Lutte et debout

| Terme dit en cours | Écrire | Ce que c'est | Aussi |
|---|---|---|---|
| single leg | single leg | attaque sur une jambe |  |
| double leg | double leg | attaque sur les deux jambes |  |
| high crotch | high crotch | attaque sur une jambe, la tête à l'extérieur, le bras haut entre les jambes |  |
| ankle pick | ankle pick | saisir la cheville de l'adversaire en le déséquilibrant par la tête |  |
| low single | low single | single leg au niveau de la cheville |  |
| duck under | duck under | passer sous le bras de l'adversaire pour aller dans son dos |  |
| arm drag | arm drag | tirer le bras de l'adversaire en travers pour aller dans son dos |  |
| snap down | snap down | tirer brusquement la tête de l'adversaire vers le bas |  |
| front headlock | front headlock | contrôle de la tête et d'un bras de face, l'adversaire penché |  |
| go behind | go behind | contourner pour arriver dans le dos |  |
| sprawl | sprawl | jeter les jambes en arrière et peser sur l'adversaire qui attaque les jambes |  |
| shot | shoot (attaque de jambes) | s'élancer sur les jambes de l'adversaire |  |
| level change | changement de niveau | baisser les hanches avant d'attaquer |  |
| penetration step | pas de pénétration | le pas qui entre profondément sous l'adversaire en attaquant |  |
| hand fighting | hand fighting | le combat des mains debout |  |
| underhook battle | bataille d'underhooks | le combat pour avoir l'underhook |  |
| wrestle up | wrestle up | se relever de la garde en lutte pour attaquer les jambes ou le dos |  |
| sit out | sit out | s'asseoir en pivotant pour sortir de dessous |  |
| switch | switch | renversement de lutte en passant le bras par-dessus la jambe de l'adversaire |  |
| peek out | peek out | sortir la tête et pivoter pour échapper à un contrôle par derrière |  |
| standup | relevé (stand up) | se relever de dessous |  |
| mat return | mat return | ramener au sol un adversaire qui se relève |  |
| takedown | amenée au sol (takedown) | faire tomber l'adversaire debout |  |
| guard pull | tirer la garde | s'asseoir en garde au lieu de lutter debout |  |
| snap | snap | mouvement sec de traction |  |
| wrestling | lutte |  |  |
| freestyle | lutte libre |  |  |
| folkstyle | lutte universitaire (folkstyle) | lutte américaine des écoles | collegiate |
| greco | lutte gréco-romaine | lutte sans attaque des jambes | Greco-Roman |
| neutral position | position neutre (debout) |  |  |
| referee position | position de l'arbitre | départ à genoux de la lutte, l'un derrière l'autre |  |
| bottom position | position du dessous |  |  |
| blast double | blast double | double leg explosif, on traverse l'adversaire |  |
| power double | double leg en force |  |  |
| running the pipe | running the pipe | finir un single leg en tournant au sol vers l'extérieur |  |
| tree top | tree top | single leg levé haut, la jambe contre la poitrine |  |
| shelf the leg | poser la jambe sur sa cuisse |  |  |
| head inside single | single leg tête dedans |  |  |
| head outside single | single leg tête dehors |  |  |
| sweep single | sweep single | single leg où l'on balaie vers l'extérieur |  |
| knee tap | knee tap | tirer sur le bras en bloquant le genou de l'adversaire avec la main |  |
| foot sweep | balayage du pied |  | ashi barai |
| inside trip | inside trip | crochet de l'intérieur de la jambe de l'adversaire | ouchi gari |
| outside trip | outside trip | crochet de l'extérieur de la jambe | osoto gari, kosoto |
| body lock takedown | projection en body lock |  |  |
| lateral drop | lateral drop | projection en arrière sur le côté depuis une prise du haut du corps |  |
| headlock | headlock | bras autour de la tête de l'adversaire |  |
| headlock throw | projection en headlock |  | koshi guruma |
| hip toss | hip toss | projection par la hanche | o goshi |
| fireman's carry | fireman's carry | projection en chargeant l'adversaire sur les épaules | kata guruma |
| slide by | slide by | glisser sur le côté de l'adversaire en tirant son bras |  |
| go-behind | go behind | voir go behind |  |
| front head | front headlock | abréviation de front headlock |  |
| snapdown | snap down | voir snap down |  |
| chin strap | chin strap | contrôle du menton en front headlock |  |
| cow catcher | cow catcher | contrôle du front headlock, bras sous l'aisselle et autour de la tête |  |
| high wizzer | whizzer haut |  |  |
| crotch lock | crotch lock | bras entre les jambes de l'adversaire |  |
| downblock | down block | bloquer avec l'avant-bras l'entrée de l'adversaire |  |
| re-shot | re-shot | repartir à l'attaque juste après une défense |  |
| chain wrestling | enchaînement de lutte |  |  |
| motion | mouvement |  |  |
| circle | tourner autour |  |  |
| level | niveau | hauteur des hanches avant l'attaque |  |
| drive | pousser (drive) |  |  |
| finish the shot | finir l'attaque |  |  |
| cut the corner | couper le coin | en finissant une projection, tourner vers l'extérieur |  |
| turn the corner | tourner le coin | voir cut the corner |  |
| crack down | crack down | contre au sol d'un single leg |  |
| stand up | se relever |  |  |
| hip heist | hip heist | depuis le dessous : passer une jambe sous soi en tournant les hanches, pour se retrouver face à l'adversaire |  |
| granby | granby | voir granby roll |  |
| half nelson | half nelson | bras sous l'aisselle et main sur la nuque de l'adversaire |  |
| cement mixer | cement mixer | retournement de lutte |  |
| leg attack | attaque de jambes |  |  |
| upper body | haut du corps | lutte avec prises du haut du corps (underhooks, body lock) |  |
| short offense | attaque courte |  |  |
| long offense | attaque longue |  |  |
| hand fight | combat des mains |  | hand fighting |
| collar tie snap | snap au collar tie |  |  |
| clinch | clinch | corps à corps debout, prises du haut du corps |  |

## Judo et projections

| Terme dit en cours | Écrire | Ce que c'est | Aussi |
|---|---|---|---|
| judo | judo |  |  |
| osoto gari | osoto gari | grand fauchage extérieur | outside reap |
| ouchi gari | ouchi gari | grand fauchage intérieur | inside trip |
| kouchi gari | kouchi gari | petit fauchage intérieur |  |
| kosoto gari | kosoto gari | petit fauchage extérieur |  |
| de ashi barai | de ashi barai | balayage du pied avancé | foot sweep |
| harai goshi | harai goshi | hanche fauchée |  |
| uchi mata | uchi mata | fauchage de l'intérieur de la cuisse |  |
| seoi nage | seoi nage | projection d'épaule |  |
| tai otoshi | tai otoshi | renversement du corps, jambe en barrage |  |
| sumi gaeshi | sumi gaeshi | projection en sacrifice, crochet sous la cuisse |  |
| tomoe nage | tomoe nage | projection en cercle, pied sur le ventre |  |
| tani otoshi | tani otoshi | chute en vallée, sacrifice sur le côté |  |
| ura nage | ura nage | projection en arrière par-dessus soi |  |
| o goshi | o goshi | grande projection de hanche |  |
| koshi guruma | koshi guruma | projection de hanche avec le bras autour du cou |  |
| kata guruma | kata guruma | roue d'épaule (fireman's carry) |  |
| yoko tomoe | yoko tomoe | tomoe nage sur le côté |  |
| drop seoi | drop seoi nage | seoi nage à genoux |  |
| tsukuri | tsukuri | placement pour l'attaque |  |
| kake | kake | exécution de la projection |  |
| tori | tori | celui qui fait la technique |  |
| randori | randori | combat libre d'entraînement |  |
| ukemi | ukemi | brise-chute | breakfall |
| breakfall | brise-chute |  | ukemi |
| ne waza | ne waza | travail au sol |  |
| tachi waza | tachi waza | travail debout |  |
| osaekomi | osaekomi | immobilisation |  |
| kumi kata | kumi kata | combat des prises en judo |  |
| tsurikomi | tsurikomi | tirer-soulever |  |

## Mouvements, renversements et déplacements

| Terme dit en cours | Écrire | Ce que c'est | Aussi |
|---|---|---|---|
| sweep | renversement (sweep) | depuis la garde, faire basculer l'adversaire pour finir dessus |  |
| scissor sweep | scissor sweep | renversement en ciseau depuis la garde |  |
| hip bump | hip bump | renversement depuis la garde en se redressant et en poussant avec la hanche |  |
| flower sweep | flower sweep | renversement depuis la garde fermée par la jambe en pendule |  |
| berimbolo | berimbolo | s'inverser sous l'adversaire pour arriver dans son dos |  |
| kiss of the dragon | kiss of the dragon | s'inverser entre les jambes de l'adversaire pour prendre son dos |  |
| shrimp | échappement de hanche (shrimp) | pousser sur un pied pour sortir les hanches sur le côté |  |
| hip escape | échappement de hanche | synonyme de shrimp |  |
| bridge | pont (bridge) | soulever les hanches en poussant sur les pieds |  |
| upa | upa | pont pour renverser l'adversaire en montée |  |
| granby roll | granby | roulade sur les épaules pour retrouver la garde |  |
| invert | s'inverser | rouler sur les épaules, la tête en bas, pour remettre les jambes devant |  |
| inversion | inversion | le fait de s'inverser |  |
| technical stand up | relevé technique | se relever en gardant une main et un pied en appui, loin de l'adversaire |  |
| guard retention | rétention de garde | empêcher le passage en remettant ses jambes devant |  |
| guard recovery | reprise de garde | remettre la garde après un début de passage |  |
| re-guard | reprise de garde | remettre la garde |  |
| base | base | stabilité, appuis bien répartis pour ne pas être renversé |  |
| posture | posture | dos droit, tête haute, pour ne pas être tiré vers le bas |  |
| angle | angle | se décaler pour ne plus être face à l'adversaire |  |
| pressure | pression | le poids mis sur l'adversaire |  |
| connection | contact (connexion) | rester collé à l'adversaire pour sentir et contrôler |  |
| off-balance | déséquilibre (kuzushi) | sortir l'adversaire de sa base |  |
| kuzushi | kuzushi | le déséquilibre de l'adversaire |  |
| forward roll | roulade avant |  |  |
| backward roll | roulade arrière |  | back roll |
| shoulder roll | roulade d'épaule |  |  |
| sit through | sit through | faire passer les jambes sous soi pour se retourner |  |
| sprawl drill | exercice de sprawl |  |  |
| knee walk | marche à genoux |  |  |
| bear crawl | marche de l'ours |  |  |
| crab walk | marche du crabe |  |  |
| reverse shrimp | shrimp inversé |  |  |
| bridge and roll | upa | voir upa |  |
| elbow escape | sortie du coude | ramener le genou contre le coude pour récupérer la garde | elbow-knee escape |
| knee elbow escape | sortie genou-coude | voir elbow escape |  |
| hip out | sortir les hanches |  |  |
| square up | se remettre face |  |  |
| angle off | prendre un angle |  |  |
| pivot | pivoter |  |  |
| step back | reculer d'un pas |  |  |
| switch base | changer d'appui |  |  |
| base out | prendre appui | élargir ses appuis pour ne pas tomber |  |
| post up | poser une main (post) |  |  |
| sit up | s'asseoir |  |  |
| come up on an elbow | se redresser sur le coude |  |  |
| turn in | se tourner vers l'adversaire |  |  |
| roll through | rouler à travers |  |  |
| scramble | scramble | échange rapide et désordonné où chacun cherche la meilleure position |  |
| re-pummel | re-pummel | remettre son bras ou sa jambe à l'intérieur |  |
| chase | poursuivre |  |  |
| follow | suivre |  |  |
| load the leg | charger la jambe | mettre le poids de l'adversaire sur sa jambe pour la bloquer |  |
| unweight | alléger | retirer le poids d'une jambe ou d'un appui |  |
| kick out | dégager la jambe |  |  |
| shuck | shuck | repousser la tête/le bras de l'adversaire sur le côté pour passer derrière |  |
| drag | tirer |  |  |
| pull | tirer |  |  |
| push | pousser |  |  |
| lift | soulever |  |  |
| drop | descendre |  |  |
| sprawl back | reculer en sprawl |  |  |
| butterfly sweep | renversement papillon |  | hook sweep |
| hook sweep | renversement papillon | voir butterfly sweep |  |
| pendulum sweep | renversement pendule |  | flower sweep |
| hip bump sweep | hip bump | voir hip bump |  |
| tripod sweep | tripod sweep | renversement en tirant la manche et en poussant la hanche avec le pied |  |
| sickle sweep | sickle sweep | renversement en fauchant la cheville |  |
| tornado sweep | tornado sweep | renversement en garde inversée |  |
| technical standup | technical stand up | voir technical stand up |  |
| stand up in base | se relever en base | voir technical stand up |  |
| come up | remonter |  | wrestle up |
| wrestle-up | wrestle up | voir wrestle up |  |
| knee pull | knee pull | tirer le genou de l'adversaire pour le faire tomber depuis la garde assise |  |
| Russian arm drag | arm drag au Russian tie |  |  |
| back roll | roulade arrière |  |  |

## Soumissions

| Terme dit en cours | Écrire | Ce que c'est | Aussi |
|---|---|---|---|
| armbar | clé de bras (armbar) | bras tendu en hyperextension du coude |  |
| juji gatame | juji gatame (clé de bras) | clé de bras en croix |  |
| kimura | kimura | clé d'épaule, le bras plié derrière le dos |  |
| americana | americana | clé d'épaule, le bras plié vers la tête |  |
| omoplata | omoplata | clé d'épaule avec la jambe |  |
| triangle | triangle | étranglement avec les jambes en triangle autour du cou et d'un bras |  |
| arm triangle | arm triangle | étranglement avec les bras, un bras de l'adversaire contre son cou |  |
| head and arm choke | arm triangle | synonyme d'arm triangle |  |
| rear naked choke | étranglement arrière (RNC) | étranglement depuis le dos, bras autour du cou |  |
| guillotine | guillotine | étranglement de face, le bras autour du cou |  |
| high elbow guillotine | high elbow guillotine | guillotine coude haut |  |
| arm-in guillotine | arm-in guillotine | guillotine avec un bras de l'adversaire à l'intérieur |  |
| d'arce | d'arce | étranglement en passant le bras sous l'aisselle et autour du cou, depuis le dessus ou la tortue |  |
| anaconda | anaconda | étranglement en roulant depuis le front headlock, bras sous l'aisselle et le cou |  |
| north-south choke | étranglement nord-sud | étranglement avec le bras autour du cou en nord-sud |  |
| Ezekiel | Ezekiel | étranglement avec ses propres avant-bras ou manches |  |
| bow and arrow | bow and arrow | étranglement au col en gi depuis le dos |  |
| cross collar choke | étranglement aux cols croisés | étranglement en gi, mains croisées dans les cols |  |
| loop choke | loop choke | étranglement en gi avec le col en boucle |  |
| baseball bat choke | baseball bat choke | étranglement en gi, mains comme sur une batte |  |
| wristlock | clé de poignet | flexion du poignet |  |
| twister | twister | torsion de la colonne et du cou depuis le truck |  |
| submission | soumission | prise qui oblige à abandonner |  |
| tap | taper (abandonner) | taper pour abandonner |  |
| finish | finir (la soumission) | réussir la soumission |  |
| straight armbar | clé de bras en extension |  | armbar |
| armlock | clé de bras |  | armbar |
| arm bar from guard | armbar depuis la garde |  |  |
| belly down armbar | armbar à plat ventre |  |  |
| spinning armbar | armbar en tournant |  |  |
| flying armbar | armbar sauté |  |  |
| bent armlock | clé de bras pliée | famille kimura/americana |  |
| keylock | americana | autre nom de l'americana | paintbrush |
| ude garami | ude garami | clé de bras pliée (kimura ou americana) |  |
| ude gatame | ude gatame | clé de bras en extension au-dessus de l'épaule |  |
| wakigatame | waki gatame | clé de bras sous l'aisselle |  |
| shoulder lock | clé d'épaule |  |  |
| monoplata | monoplata | variante d'omoplata |  |
| baratoplata | baratoplata | variante d'omoplata |  |
| tarikoplata | tarikoplata | clé d'épaule de la famille kimura |  |
| triangle choke | triangle | voir triangle | sankaku jime |
| sankaku jime | triangle | nom japonais du triangle |  |
| reverse triangle | reverse triangle | triangle de jambes à l'envers |  |
| side triangle | triangle de côté |  |  |
| arm triangle choke | arm triangle | voir arm triangle | kata gatame |
| kata gatame | kata gatame | nom japonais de l'arm triangle |  |
| Von Flue choke | Von Flue choke | contre de la guillotine en écrasant avec l'épaule |  |
| brabo choke | brabo choke | autre nom du d'arce |  |
| d'arce choke | d'arce | voir d'arce | darce, brabo, faux ami : « dark choke » est une erreur d'écoute |
| anaconda choke | anaconda | voir anaconda |  |
| Japanese necktie | Japanese necktie | étranglement par-dessus le front headlock |  |
| Peruvian necktie | Peruvian necktie | étranglement depuis le front headlock en sautant par-dessus |  |
| guillotine choke | guillotine | voir guillotine |  |
| Marcelotine | Marcelotine | guillotine haute de Marcelo Garcia | high elbow guillotine |
| ten finger guillotine | guillotine dix doigts |  |  |
| power guillotine | power guillotine |  |  |
| rear naked | rear naked choke | voir rear naked choke | RNC, mata leão, faux ami : pas « étranglement nu arrière » |
| RNC | RNC (rear naked choke) | abréviation de rear naked choke |  |
| mata leão | mata leão | nom brésilien du rear naked choke |  |
| short choke | short choke | étranglement arrière court, sans la clé du bras derrière la tête |  |
| bulldog choke | bulldog choke | étranglement avec le cou pris de côté |  |
| Ezekiel choke | Ezekiel | voir Ezekiel |  |
| paper cutter choke | paper cutter | étranglement au revers depuis le side control |  |
| collar choke | étranglement au col |  |  |
| cross choke | étranglement croisé |  |  |
| bow and arrow choke | bow and arrow | voir bow and arrow |  |
| lapel choke | étranglement au revers |  |  |
| buggy choke | buggy choke | étranglement depuis le dessous du side control |  |
| gogoplata | gogoplata | étranglement avec le tibia sur la gorge |  |
| calf crush | calf slicer | voir calf slicer |  |
| bicep slicer | bicep slicer | écrasement du biceps |  |
| neck crank | neck crank | torsion du cou | can opener |
| can opener | can opener | torsion du cou depuis la garde |  |
| wrist lock | clé de poignet |  | wristlock |
| submission attempt | tentative de soumission |  |  |
| tap out | taper | abandonner en tapant | tap |
| finishing mechanics | mécanique de finition |  |  |
| break the grip | casser la prise |  |  |
| hide the arm | cacher le bras |  |  |
| blood choke | étranglement sanguin | qui comprime les artères du cou |  |
| air choke | étranglement respiratoire |  |  |

## Clés de jambes et entrées dans les jambes

| Terme dit en cours | Écrire | Ce que c'est | Aussi |
|---|---|---|---|
| leg lock | clé de jambe | toute soumission sur la jambe |  |
| leg entanglement | contrôle de jambes (leg entanglement) | jambes emmêlées pour contrôler une jambe de l'adversaire |  |
| ashi garami | ashi garami | une jambe de l'adversaire entre les siennes, un pied sur sa hanche, l'autre derrière sa fesse |  |
| straight ashi | ashi garami | ashi garami classique |  |
| outside ashi | outside ashi | ashi garami avec la jambe extérieure par-dessus la cuisse de l'adversaire |  |
| cross ashi | cross ashi | ashi garami croisé, les jambes croisées sur la jambe de l'adversaire |  |
| saddle | saddle (inside sankaku) | jambes en triangle autour de la cuisse de l'adversaire, entre ses jambes |  |
| inside sankaku | saddle (inside sankaku) | synonyme de saddle |  |
| 411 | saddle (411) | synonyme de saddle |  |
| honey hole | saddle (honey hole) | synonyme de saddle |  |
| backside 50/50 | backside 50/50 | 50/50 où l'adversaire a tourné le dos |  |
| heel hook | heel hook | torsion du genou en tournant le talon |  |
| inside heel hook | inside heel hook | heel hook en tournant vers l'intérieur |  |
| outside heel hook | outside heel hook | heel hook en tournant vers l'extérieur |  |
| kneebar | kneebar (clé de genou) | hyperextension du genou |  |
| toe hold | toe hold | torsion du pied tenu en figure four |  |
| straight ankle lock | straight ankle lock | clé de cheville tendue, le pied sous l'aisselle |  |
| calf slicer | calf slicer | compression du mollet derrière le genou |  |
| estima lock | estima lock | torsion du pied avec le pied de l'adversaire contre soi |  |
| boot | boot | en ashi, pointer le pied pour cacher son talon et se protéger |  |
| hide the heel | cacher le talon | défense des heel hooks |  |
| knee line | ligne du genou | la limite au genou : si elle est dépassée, la jambe est en danger |  |
| secondary leg | jambe libre | l'autre jambe de l'adversaire, à contrôler |  |
| exposed heel | talon exposé | talon accessible pour un heel hook |  |
| leg locks | leg locks | attaques sur les jambes (clés de genou, de cheville, de talon) | footlocks |
| leglock game | jeu de leg locks |  |  |
| entanglement | entanglement | jambes emmêlées pour contrôler une jambe de l'adversaire | leg entanglement |
| ashi | ashi | abréviation d'ashi garami |  |
| outside ashi garami | outside ashi | voir outside ashi |  |
| inside ashi | inside ashi | le pied à l'intérieur, entre les jambes de l'adversaire |  |
| 4-11 | 411 | voir 411 |  |
| cross ashi garami | cross ashi | voir cross ashi |  |
| backside fifty fifty | backside 50/50 | voir backside 50/50 |  |
| fifty fifty | 50/50 | voir 50/50 |  |
| reverse fifty fifty | reverse 50/50 |  |  |
| game over position | game over | position de leg lock considérée comme sans issue |  |
| Irimi ashi | irimi ashi | entrée dans les jambes (variante d'ashi) |  |
| heel exposure | exposer le talon | faire sortir le talon de l'adversaire pour la prise | exposed heel |
| heel line | ligne du talon |  |  |
| knee alignment | alignement du genou |  |  |
| turn away | se retourner (défense) | défense de leg lock où l'on tourne dans le sens de la rotation |  |
| boot the foot | boot | voir boot |  |
| clear the knee | dégager le genou | défense : sortir le genou de la ligne de contrôle |  |
| knee line escape | sortie par la ligne du genou |  |  |
| leg pummeling | pummel des jambes |  |  |
| top lock | top lock | jambes croisées par-dessus la jambe de l'adversaire dans le saddle |  |
| triangle the legs | trianguler les jambes |  |  |
| toehold | toe hold | voir toe hold |  |
| Aoki lock | Aoki lock | variante de straight ankle lock |  |
| Achilles lock | straight ankle lock | autre nom du straight ankle lock | Achilles |
| ankle lock | straight ankle lock |  | footlock |
| footlock | clé de cheville (footlock) |  |  |
| heel hook entry | entrée vers le heel hook |  |  |
| reap | reap | jambe qui traverse la ligne du genou de l'adversaire (interdit dans certains règlements) | reaping |
| reaping | reaping | voir reap |  |
| knee reaping | reaping | voir reap |  |
| bridge out | sortie en pont |  |  |
| leg drag to ashi | leg drag vers ashi |  |  |
| shin pin | shin pin |  |  |
| calf compression | compression du mollet |  |  |
| estima | Estima lock | voir Estima lock |  |
| banana split | banana split | écartèlement des jambes | electric chair |
| electric chair | electric chair | depuis le lockdown, écarter les jambes de l'adversaire |  |
| twister side control | twister side control |  |  |
| Imanari roll | Imanari roll | roulade pour entrer dans les jambes |  |
| leg lock defense | défense de leg lock |  |  |
| leg lock escape | sortie de leg lock |  |  |
| rolling kneebar | kneebar en roulant |  |  |
| knee bar | kneebar | voir kneebar |  |
| shotgun ankle lock | shotgun ankle lock | variante de straight ankle lock |  |
| reverse heel hook | inside heel hook | autre nom de l'inside heel hook | faux ami |
| regular heel hook | outside heel hook | autre nom de l'outside heel hook |  |

## Concepts et principes

| Terme dit en cours | Écrire | Ce que c'est | Aussi |
|---|---|---|---|
| frames | frames | bras ou jambes rigides qui gardent la distance |  |
| wedge | wedge (cale) | un membre placé comme une cale pour empêcher l'adversaire d'avancer |  |
| lever | levier |  |  |
| leverage | effet de levier |  |  |
| base and posture | base et posture |  |  |
| structure | structure | alignement du corps qui permet de résister sans force |  |
| alignment | alignement |  |  |
| connected | connecté |  |  |
| disconnect | se déconnecter | casser le contact avec l'adversaire |  |
| distance management | gestion de la distance |  |  |
| range | distance |  |  |
| inside space | espace intérieur |  |  |
| create space | créer de l'espace |  |  |
| take away space | enlever l'espace |  |  |
| angle of attack | angle d'attaque |  |  |
| hip position | position des hanches |  |  |
| hips square | hanches de face |  |  |
| hips heavy | hanches lourdes |  |  |
| weight distribution | répartition du poids |  |  |
| center of gravity | centre de gravité |  |  |
| momentum | élan |  |  |
| timing | timing (le bon moment) |  |  |
| reaction | réaction |  |  |
| bait | appât | offrir une ouverture pour provoquer une réaction |  |
| feint | feinte |  | fake |
| action reaction | action-réaction | attaquer pour provoquer une défense qu'on exploite |  |
| dilemma | dilemme | situation où chaque défense ouvre une autre attaque |  |
| system | système | ensemble de techniques reliées autour d'une position |  |
| chain | enchaînement |  |  |
| combination | combinaison |  |  |
| go-to move | technique favorite |  |  |
| high percentage | technique qui marche souvent |  | faux ami : pas « haut pourcentage » |
| low risk | faible risque |  |  |
| position before submission | la position avant la soumission | principe : stabiliser avant d'attaquer |  |
| control before submission | le contrôle avant la soumission |  |  |
| defense first | la défense d'abord |  |  |
| prevent | empêcher |  |  |
| counter | contre |  |  |
| re-counter | contre du contre |  |  |
| escape | sortie |  |  |
| survival | survie |  |  |
| guard identity | style de garde |  |  |
| guard retention principles | principes de rétention de garde |  |  |
| passing principles | principes de passage |  |  |
| pin the hips | bloquer les hanches |  |  |
| control the head | contrôler la tête |  |  |
| where the head goes the body follows | là où va la tête, le corps suit |  |  |
| elbows tight | coudes serrés |  |  |
| chin down | menton rentré |  |  |
| knees in | genoux à l'intérieur |  |  |
| stay heavy | rester lourd |  |  |
| stay tight | rester collé |  |  |
| keep the elbow in | garder le coude dedans |  |  |
| first layer | première couche (défense) |  |  |
| second layer | deuxième couche (défense) |  |  |
| layers of defense | couches de défense |  |  |
| pressure vs mobility | pression et mobilité |  |  |
| off-balancing | déséquilibre |  | kuzushi |
| posture break | casser la posture |  |  |
| Gracie Jiu-Jitsu | Gracie Jiu-Jitsu | nom propre |  |
| BJJ | JJB (BJJ) | jiu-jitsu brésilien | Brazilian jiu-jitsu |
| Brazilian jiu-jitsu | jiu-jitsu brésilien (JJB) |  | BJJ |
| submission grappling | submission grappling | grappling sans kimono avec soumissions |  |
| catch wrestling | catch wrestling | lutte avec soumissions |  |
| sambo | sambo | art martial russe (lutte, judo, leg locks) |  |
| MMA | MMA | arts martiaux mixtes |  |

## Repères (côtés, points de vue)

| Terme dit en cours | Écrire | Ce que c'est | Aussi |
|---|---|---|---|
| near side | côté proche | le côté de l'adversaire le plus proche de soi |  |
| far side | côté éloigné | le côté de l'adversaire le plus loin de soi |  |
| near leg | jambe proche | la jambe de l'adversaire la plus proche |  |
| far leg | jambe éloignée | la jambe de l'adversaire la plus loin |  |
| inside leg | jambe intérieure | la jambe placée à l'intérieur, entre les jambes de l'adversaire |  |
| outside leg | jambe extérieure | la jambe placée à l'extérieur |  |
| inside | intérieur | entre les bras ou les jambes de l'adversaire |  |
| outside | extérieur | à l'extérieur des bras ou des jambes de l'adversaire |  |
| hips | hanches | les hanches, souvent la clé du contrôle |  |
| chest to chest | poitrine contre poitrine | le buste collé à celui de l'adversaire |  |
| head position | position de la tête | où placer sa tête, souvent décisif |  |
| elbow-knee connection | coude-genou collés | garder le coude collé au genou pour fermer l'espace |  |
| space | espace | l'espace entre les deux corps |  |
| drill | drill | répéter une technique sans résistance |  |
| rolling | roulade (sparring) | combat d'entraînement au sol |  |
| positional sparring | sparring à thème | combat qui part d'une position donnée |  |
| uke | partenaire (uke) | celui qui subit la technique |  |
| gi | gi (kimono) | la tenue de JJB |  |
| no-gi | no-gi | sans kimono |  |
| B-Team | B-Team | nom propre d'une équipe de grappling (Austin, États-Unis) |  |
| Danaher Death Squad | Danaher Death Squad (DDS) | nom propre d'un groupe de grapplers entraînés par John Danaher |  |

## Parties du corps

| Terme dit en cours | Écrire | Ce que c'est | Aussi |
|---|---|---|---|
| near arm | bras proche |  |  |
| far arm | bras éloigné |  |  |
| near hip | hanche proche |  |  |
| far hip | hanche éloignée |  |  |
| near shoulder | épaule proche |  |  |
| far shoulder | épaule éloignée |  |  |
| top leg | jambe du dessus |  |  |
| bottom leg | jambe du dessous |  |  |
| top arm | bras du dessus |  |  |
| bottom arm | bras du dessous |  |  |
| lead leg | jambe avant |  |  |
| rear leg | jambe arrière |  | back leg |
| trail leg | jambe arrière |  |  |
| instep | cou-de-pied |  |  |
| shin | tibia |  |  |
| knee pit | creux du genou |  |  |
| crook of the elbow | pli du coude |  |  |
| armpit | aisselle |  |  |
| lat | grand dorsal |  |  |
| tricep | triceps |  |  |
| bicep | biceps |  |  |
| forearm | avant-bras |  |  |
| wrist | poignet |  |  |
| palm | paume |  |  |
| blade of the forearm | tranchant de l'avant-bras |  |  |
| radial bone | os radial (tranchant du poignet) |  |  |
| collarbone | clavicule |  |  |
| sternum | sternum |  |  |
| ribs | côtes |  |  |
| belly | ventre |  |  |
| hip bone | os de la hanche |  |  |
| tailbone | coccyx |  |  |
| glutes | fessiers |  |  |
| hamstring | ischio-jambiers |  |  |
| quad | quadriceps |  |  |
| calf | mollet |  |  |
| ankle | cheville |  |  |
| heel | talon |  |  |
| ball of the foot | plante du pied (avant) |  |  |
| big toe | gros orteil |  |  |
| pinky toe | petit orteil |  |  |
| jaw | mâchoire |  |  |
| chin | menton |  |  |
| ear | oreille |  |  |
| temple | tempe |  |  |
| nape | nuque |  |  |
| carotid | carotide |  |  |
| thigh | cuisse |  |  |
| inner thigh | intérieur de la cuisse |  |  |
| knee | genou |  |  |
| elbow | coude |  |  |
| shoulder | épaule |  |  |
| hip | hanche |  |  |
| back | dos |  |  |

## Consignes et verbes de cours

| Terme dit en cours | Écrire | Ce que c'est | Aussi |
|---|---|---|---|
| drive through | traverser en poussant |  |  |
| drive forward | pousser vers l'avant |  |  |
| sink the hips | descendre les hanches |  |  |
| sit back | s'asseoir en arrière |  |  |
| lean | se pencher |  |  |
| tuck | rentrer |  |  |
| clamp | serrer |  |  |
| squeeze | serrer |  |  |
| pinch | pincer (serrer les genoux) |  |  |
| wrap | enrouler |  |  |
| thread | passer (faire passer le bras ou la jambe) |  |  |
| swim | nager (passer le bras dedans) | faire passer le bras à l'intérieur, comme un pummel |  |
| peel | décoller (une prise) |  |  |
| strip | arracher (une prise) |  |  |
| catch | attraper |  |  |
| trap | piéger |  |  |
| isolate | isoler |  |  |
| expose | exposer |  |  |
| collapse | écraser |  |  |
| flatten | aplatir |  |  |
| dump | renverser |  |  |
| reverse | renverser |  |  |
| climb | monter |  |  |
| walk | marcher |  |  |
| shuffle | pas chassé |  |  |
| step | faire un pas |  |  |
| step around | contourner |  |  |
| bring the knee | amener le genou |  |  |
| shoot | partir à l'attaque (shot) |  |  |
| explode | exploser |  |  |
| settle | se poser |  |  |
| relax | relâcher |  |  |
| breathe | respirer |  |  |
| be patient | être patient |  |  |
| don't let him | ne le laisse pas |  |  |
| you want to | tu veux |  |  |
| make sure | assure-toi |  |  |
| the key is | la clé, c'est |  |  |
| the big thing | le point important |  |  |
| what a lot of people do | ce que beaucoup font (souvent une erreur) |  |  |

## Entraînement et pédagogie

| Terme dit en cours | Écrire | Ce que c'est | Aussi |
|---|---|---|---|
| drilling | répétitions (drill) |  | drill |
| flow roll | flow roll | sparring fluide, sans force | flow |
| live | en live (opposition réelle) |  |  |
| sparring | sparring |  | rolling |
| roll | roll (sparring) | un combat d'entraînement |  |
| rounds | rounds |  |  |
| specific training | travail spécifique | situations de départ imposées | positional sparring |
| situational sparring | sparring à thème |  |  |
| constraint | contrainte |  |  |
| partner | partenaire |  |  |
| training partner | partenaire d'entraînement |  |  |
| resistance | résistance |  |  |
| progressive resistance | résistance progressive |  |  |
| warm up | échauffement |  |  |
| cool down | retour au calme |  |  |
| technique of the day | technique du jour |  |  |
| open mat | open mat | séance libre |  |
| instructional | instructional (cours vidéo) |  |  |
| breakdown | explication détaillée |  |  |
| detail | détail |  |  |
| concept | concept |  |  |
| demo | démonstration |  |  |
| slow motion | au ralenti |  |  |
| reps | répétitions |  |  |
| set up | préparation (setup) |  |  |
| entry | entrée |  |  |
| follow up | suite |  |  |
| option | option |  |  |
| variation | variante |  |  |
| troubleshooting | les problèmes courants |  |  |
| common mistake | erreur courante |  |  |
| key point | point clé |  |  |

## Règles et compétition

| Terme dit en cours | Écrire | Ce que c'est | Aussi |
|---|---|---|---|
| IBJJF | IBJJF | fédération internationale de JJB (règles avec points et avantages) |  |
| ADCC | ADCC | compétition de submission grappling (règles sans points la première moitié) |  |
| EBI | EBI | règles de soumission seulement avec prolongations |  |
| sub only | soumission seulement |  | submission only |
| points | points |  |  |
| advantage | avantage | en IBJJF, presque-points qui départagent |  |
| penalty | pénalité |  |  |
| stalling | passivité |  |  |
| guard pull penalty | pénalité de tirage de garde |  |  |
| illegal | interdit |  |  |
| legal | autorisé |  |  |
| overtime | prolongation |  |  |
| referee | arbitre |  |  |
| bracket | tableau |  |  |
| weight class | catégorie de poids |  |  |
| absolute | toutes catégories (open) |  | open class |
| belt | ceinture |  |  |
| stripe | barrette |  |  |
| white belt | ceinture blanche |  |  |
| blue belt | ceinture bleue |  |  |
| purple belt | ceinture violette |  |  |
| brown belt | ceinture marron |  |  |
| black belt | ceinture noire |  |  |
| rash guard | rashguard |  |  |
| spats | spats (legging) |  |  |

## Les mots mal entendus

La transcription automatique écrit souvent de travers. Écris le bon terme seulement si la position et les phrases voisines le confirment ; `cite` garde toujours les mots tels qu'ils sont transcrits.

| Ce qui a été dit | Peut être transcrit |
|---|---|
| 411 | « four eleven », « for eleven » |
| 50/50 | « fifty fifty », « five o five o » |
| ADCC | « A DCC » |
| anaconda | « anna conda » |
| Aoki lock | « Aoki » |
| ashi garami | « ashe garami », « ashy garami », « ash garami », « ashi gurumi » |
| B-Team | « B team » |
| berimbolo | « berry bolo », « berimbollo » |
| body triangle | « body try angle » |
| butterfly | « butter fly » |
| butterfly hooks | « butterflies » |
| calf slicer | « cafe slicer » |
| collar tie | « collar tide » |
| coyote guard | « coyote » |
| crab ride | « crab writing », « crab right » |
| Craig Jones | « Craig » |
| cross ashi | « cross ashy » |
| d'arce | « darce », « dars » |
| d'arce choke | « dark choke » |
| Danaher Death Squad | « DDS » |
| De La Riva | « de la reeva », « della riva », « DLR » |
| deep half | « deep have » |
| deep half guard | « deep half » |
| dogfight | « dog fight » |
| double under | « double unders » |
| EBI | « E B I » |
| Estima lock | « Estima », « estimate lock » |
| Ezekiel | « easy kill », « ezekial » |
| gi | « gee » |
| gogoplata | « gogo plata » |
| Gordon Ryan | « Gordon » |
| granby | « grandby » |
| granby roll | « granite roll » |
| guillotine | « gilotine », « guilletine » |
| headquarters | « head quarters », « HQ » |
| heel hook | « hill hook », « heal hook », « he'll hook » |
| honey hole | « honey hold » |
| jiu-jitsu | « jujitsu », « jiu jitsu » |
| John Danaher | « Danaher » |
| K-guard | « K guard », « okay guard » |
| kimura | « kimora », « comora », « kamora » |
| knee cut | « knee slice », « need cut », « knee cup » |
| knee shield | « knee shields » |
| kneebar | « knee bar », « need bar » |
| kouchi gari | « kouchi gary » |
| kuzushi | « kuzu she » |
| Lachlan Giles | « Lachlan » |
| lasso | « lacey » |
| lasso guard | « lasso » |
| leg drag | « leg dragon » |
| lockdown | « lock down » |
| Marcelo Garcia | « Marcelo » |
| mata leão | « mata leon » |
| no-gi | « no gee », « nogi » |
| omoplata | « omo plata », « omaplata » |
| osoto gari | « osoto gary » |
| ouchi gari | « ouchi gary » |
| over under | « over and under » |
| overhook | « over hook » |
| rear naked choke | « rear naked », « RNC » |
| Russian tie | « russian tide », « russian time » |
| saddle (inside sankaku) | « saddle » |
| sankaku | « sanka coo », « san kaku » |
| seatbelt | « seat belt » |
| shrimp (hip escape) | « shrimping » |
| sickle sweep | « sickle » |
| single leg X | « SLX » |
| single leg X / single leg (selon le contexte) | « single legs » |
| snap down | « snap town » |
| spider guard | « spider » |
| sprawl | « sprawled » |
| sumi gaeshi | « sumi gashi » |
| toe hold | « toe hole », « tow hold » |
| tomoe nage | « tomo e nage » |
| toreando | « torreando », « toriando » |
| tripod | « tri pod » |
| uchi mata | « uchi matta » |
| underhook | « under hook » |
| waiter guard / waiter sweep | « waiter » |
| whizzer | « whisker », « wizard », « wizzer » |
| worm guard | « worm » |
| X-guard | « X guard », « ex guard » |
| Z-guard | « z guard », « zee guard » |
