# Les œuvres de Tako (4.1, 4.2)

Toutes viennent du **Metropolitan Museum of Art**, New York, qui les donne au domaine public (licence CC0 : usage libre, sans demander ni citer ; Tako les cite quand même, dans Profil › À propos › Les œuvres). Rien n'est dessiné en code : l'utilisateur a rejeté deux fois des décors dessinés ainsi.

`fabrique.py` prend les photos dans le dépôt public du musée (`storage.googleapis.com/gcs-public-data--met/<numéro>/0.jpg`) et écrit `oeuvres/`. Il lui faut Python, numpy, opencv et pillow :

```sh
pip install numpy opencv-python-headless pillow
python3 outils/oeuvres/fabrique.py                      # tout
python3 outils/oeuvres/fabrique.py tigre a:faucon       # seulement ces fichiers
```

Si un fichier de `oeuvres/` change, renommer la réserve hors ligne : `OCACHE` dans `sw.js` et `OE_RESERVE` dans `oeuvres.js`, le même nom.

## La règle

- **L'or la nuit, l'encre le jour.** Une scène est une image grise : 0, rien ; 255, le trait plein. `oeuvres.js` la teinte à l'écran (or, encre ou rouge). Une seule image sert donc aux deux thèmes, et pèse de 3 à 300 Ko.
- D'une **laque**, on garde la poudre d'or : ce qui est plus clair que le noir, une fois enlevé le voile des lampes du studio.
- D'une **peinture**, on garde l'encre : ce qui est plus sombre que la soie ou le papier, estimés partout.
- Les signatures, les cachets et les plis de la feuille sont effacés : on ne montre que la scène.
- Une **affiche de cours** est la peinture entière, cadrée en 3 sur 4 : le papier devient transparent, l'encre reste noire, et l'app la pose sur la couleur du cours.

## Les scènes

| Fichier | Œuvre | Numéro | Où |
|---|---|---|---|
| `baie-mer`, `baie-pins`, `lune` | Boîte laquée, baie au clair de lune, Japon, XIXᵉ siècle | 45500 | Le jour quand tout est fait ; la lune, partout ; la fin d'une séance ; Profil |
| `poudre` | Écritoire laquée, le mont Fuji au clair de lune, XIXᵉ siècle | 53695 | Le ciel de la nuit |
| `aube`, `vol` | Kawanabe Kyōsai, Vol de corbeaux à l'aube, vers 1887 | 54611 | La même chose, le jour |
| `soleil`, `brume` | Shibata Zeshin, Soleil levant, XIXᵉ siècle | 57195 | La semaine et le ciel, le jour |
| `prise` | Attribué à Katsushika Hokusai, deux hommes au corps à corps | 57263 | Le tapis |
| `lutteurs` | Utagawa Kuniteru, deux lutteurs de sumo, XIXᵉ siècle | 45809 | Le tapis ; Par position |
| `tenaille`, `origine` | Katsushika Hokusai, album *Ehon Katsushika-buri*, vers 1836, planches 13 (Shimamura Danjō) et 1 | 50915 | Le tapis. La planche 1 montre Nomi no Sukune et Taima no Kehaya, le combat légendaire qui fonde la lutte japonaise |
| `carpe` | Kawanabe Kyōsai, carpe dans un tourbillon, vers 1887 | 54617 | Le tapis en souplesse |
| `serpent` | Hokusai, même album, planche 16 : Wada Heita face au serpent géant | 50915 | Le tapis en souplesse |
| `tigre` | Kawanabe Kyōsai, tigre, avant 1870 | 57229 | La salle |
| `pierre` | Hokusai, même album, planche 12 : Fuwa Bansaku éprouve sa force sur un lion de pierre | 50915 | La salle |
| `rugit` | École de Hokusai, tigre, XIXᵉ siècle | 57300 | La salle ; Compétition |
| `oie` | Watanabe Seitei, oie sauvage, vers 1887 | 54674 | Le cardio |
| `chouette` | Soga Nichokuan, chouette sous la lune, début du XVIIᵉ siècle | 77198 | La souplesse |
| `aigle` | Kawanabe Kyōsai, rapace, vers 1887 | 54638 | Séances |
| `branche` | Kano Tan'yū, branche de prunier, 1670 | 49099 | Mon jeu : un tronc, des bifurcations |
| `grue` | Taki Katei, grue dans les vagues sous un pêcher, XIXᵉ siècle | 57163 | Forme : au Japon, la grue et la pêche disent une longue vie |
| `tortue` | Attribuée à Katsushika Hokusai, tortue à longue queue | 57252 | Dojo |
| `fuji` | Kawanabe Kyōsai, le mont Fuji, vers 1887 | 54610 | Progrès |
| `tresors` | Hokusai, même album, planche 0 : Tawara Tōda reçoit les trésors du palais du Dragon (détail) | 50915 | Ta semaine : ce qu'elle t'a rapporté |

## Les affiches des cours (`oeuvres/a/`)

| Fichier | Œuvre | Numéro |
|---|---|---|
| `corbeau`, `neige`, `lune`, `pins`, `bambou`, `saule` | Kawanabe Kyōsai, six feuilles d'album aux corbeaux, vers 1887 | 54627, 54640, 54631, 54609, 54618, 54642 |
| `chat` | Kawanabe Kyōsai, chat dans les roseaux, vers 1887 | 54626 |
| `kintaro` | Kintarō et la carpe géante, estampe peinte à la main, sans nom d'auteur, XIXᵉ siècle | 49102 |
| `faisan` | École de Hokusai, faisan et serpent | 57278 |
| `grue` | Itō Jakuchū, grues, 1795 | 53409 |
| `faucon` | Kano Tsunenobu, album de faucons, XVIIᵉ–XVIIIᵉ siècle | 45723 |
| `herons` | Sakai Hōitsu, aigrettes au bord de l'eau | 78135 |
| `automne`, `cerisier` | Watanabe Seitei, deux feuilles d'album aux oiseaux, vers 1887 | 54673, 54644 |

Les gardes de sabre de la 4.1 ont été retirées en 4.2 : « les pièces c'est moche ». Ne pas remettre d'objet rond ni de photo de métal.
