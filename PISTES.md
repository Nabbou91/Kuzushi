# Pistes — app plus fluide et plus agréable, sans surcharge

Note de travail, classée par valeur. Rien n'est encore codé ici.
Chaque piste dit ce que ça change pour l'utilisateur, pourquoi c'est utile et une idée de coût.

## 1. Valeur forte

### 1.1 Plan déplié : rester lisible et léger
- **Aujourd'hui** : chaque étape dépliée est une case de 164 px qui liste les noms d'actions. Une grande suite peut encore faire 300 px de haut.
- **Piste** : si une case dépasse ~6 actions, montrer les 4 premières et un « + n autres » qui déplie la case. On garde le même look, on raccourcit le plan.
- **Pourquoi** : moins de défilement, le plan reste une vue d'ensemble.
- **Coût** : petit (HTML + un booléen par case).

### 1.2 Plein écran mobile : une seule barre, des gestes simples
- **Aujourd'hui** : en plein écran il y a une barre en haut (Quitter, titre, Recentrer, PDF) et un pied en bas (étape choisie, Voir les options, Précédent, Suivant, zoom).
- **Piste** : garder la barre du haut ; mettre Précédent / Suivant / zoom dans une barre flottante compacte, et masquer le pied quand rien n'est sélectionné. Glisser à deux doigts pour se déplacer, pincer pour zoomer (déjà là), double toucher pour recentrer.
- **Pourquoi** : plus de place pour le plan, moins de boutons qui se ressemblent.
- **Coût** : moyen (CSS + gestes).

### 1.3 Retour et fermeture : un seul réflexe
- **Aujourd'hui** : Retour recule d'un cran (étape, suite, plein écran, dépliage). C'est bien, mais le geste du bord gauche et le bouton flottant font parfois autre chose.
- **Piste** : faire passer le geste du bord gauche par la même fonction que Retour. Un seul chemin pour « reculer ».
- **Pourquoi** : on ne se demande plus où on va atterrir.
- **Coût** : moyen (toucher à `crfAct` et au gestionnaire de gestes).

### 1.4 Moins de flous sur les fonds animés
- **Aujourd'hui** : sur Safari, `html.sf` retire déjà le flou des cartes et des listes. Sur Android/Chrome et sur ordinateur, chaque carte garde un `backdrop-filter` au-dessus d'un canvas WebGL.
- **Piste** : généraliser la version « opaque + légère transparence » à tous les appareils dès qu'un fond animé est actif. Garder le flou seulement pour les feuilles (sheet) et le lecteur.
- **Pourquoi** : c'est le plus gros gain de fluidité mesurable (défilement), sans changer le thème.
- **Coût** : petit (règle CSS + test des deux thèmes).

## 2. Valeur moyenne

### 2.1 Ne redessiner que ce qui change
- **Aujourd'hui** : `render()` réécrit tout `#view` en HTML à chaque action (toggle d'exercice, menu, case cochée).
- **Piste** : garder `render()` pour changer d'écran, et traiter en place les petites actions (cocher, plier/déplier, choisir un onglet). On le fait déjà pour le poids du chrono.
- **Pourquoi** : fin des petits sauts de défilement et des images perdues sur les longues listes.
- **Coût** : moyen à grand (à faire écran par écran, en commençant par Aujourd'hui et Entraînement).

### 2.2 Un seul rythme d'animation
- **Aujourd'hui** : plusieurs boucles tournent en même temps (fond WebGL, vignettes de fond, tour Yagura, tick d'analyse chaque seconde, chrono).
- **Piste** : quand la tour Yagura ou un plein écran opaque couvre le fond, mettre les boucles cachées en pause (le fond le fait déjà en 2.88). Une seule durée et une seule courbe pour les transitions (onglets, feuilles, cases).
- **Pourquoi** : batterie qui dure, animations qui semblent plus douces.
- **Coût** : petit.

### 2.3 Charger les scripts à la demande
- **Aujourd'hui** : une vingtaine de scripts sont chargés au démarrage, y compris l'école, l'analyse, la bibliothèque, même si on ne fait qu'ouvrir Aujourd'hui.
- **Piste** : le code reste global, mais on ne charge `analyse.js`, `biblio.js`, `pdffont.js` (la police PDF l'est déjà) qu'à l'ouverture de leur écran. `sw.js` les garde hors ligne.
- **Pourquoi** : démarrage plus rapide sur iPhone, moins de mémoire.
- **Coût** : moyen (attention à l'ordre et au hors ligne).

### 2.4 Recherche dans le plan : plus simple
- **Aujourd'hui** : le plan déplié a une recherche, un zoom, un bouton tout déplier / replier, pas à pas, plein écran, PDF, marques.
- **Piste** : replier dans un seul bouton « … » les actions rares (zoom, PDF, marques) en mode normal ; ne garder visibles que « Pas à pas », « Tout déplier », « Plein écran ».
- **Pourquoi** : la barre du plan est chargée ; moins de boutons = décision plus rapide.
- **Coût** : petit.

### 2.5 PDF : le faire sans bloquer l'écran
- **Aujourd'hui** : le PDF est construit dans la page (texte + police), ce qui peut figer un instant sur un long cours.
- **Piste** : un petit « Préparation du PDF… » avec la barre qui avance fiche par fiche, et la police chargée une seule fois pour toute la session.
- **Pourquoi** : l'utilisateur voit que ça travaille au lieu de croire que c'est planté.
- **Coût** : petit.

## 3. Valeur de confort

### 3.1 Plein écran : fond calme
- En plein écran, couper le fond animé et garder un aplat du thème. Le plan est le sujet ; le fond ne fait que consommer.
- **Coût** : petit.

### 3.2 Retour du défilement après un repli
- Mémoriser la position dans le plan avant d'ouvrir une fiche, y revenir exactement (déjà fait pour le plan, à vérifier pour le mode déplié et le plein écran).
- **Coût** : petit.

### 3.3 Mode sombre : contraste des flèches et des badges
- Vérifier les flèches bleues et les badges d'étape sur fond sombre avec les fonds animés clairs. Uniformiser l'opacité des traits.
- **Coût** : petit (visuel seulement).

### 3.4 Alléger le bas de l'écran
- La barre d'onglets et les pieds collants prennent de la place sur petit iPhone. Masquer la barre d'onglets quand on est en plein écran ou dans une fiche-lecteur.
- **Coût** : petit.

## 4. À éviter (pour ne pas surcharger)

- Pas de nouveau bouton dans les barres déjà pleines : préférer replier les actions rares.
- Pas de nouvelle animation de transition entre onglets : le changement net est déjà agréable et coûte moins.
- Pas de dépendance ni d'outil de build : l'app reste des scripts globaux, simples à charger hors ligne.
- Ne pas toucher aux données (`demandes/`, `resultats/` de `kuzushi-fiches`).

## Ordre suggéré

1. 1.4 moins de flous sur les fonds animés (gain immédiat, risque faible).
2. 1.1 cases dépliées repliées au-delà de 6 actions.
3. 1.2 et 3.1 plein écran plus simple et fond calme.
4. 2.2 pause des boucles cachées.
5. 2.4 barre du plan allégée.
