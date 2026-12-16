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
- **Piste** : replier dans un seul bouton « … » les actions rares (**Recentrer**, zoom **− / +**, **PDF**) ; ne garder visibles que « Pas à pas », « Tout déplier », « Plein écran ».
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

## 4. Les autres sections

### 4.1 Aujourd'hui — une page, une priorité
- **Aujourd'hui** : l'accueil empile beaucoup de cartes (installation, jour J, check-in, douleurs, programme, Yagura, calories, repas, rappels, révision, pesée, coach). L'utilisateur peut déjà choisir ses cartes.
- **Piste** : garder par défaut la séance du jour en grand, puis 2 ou 3 cartes utiles du moment (ex. check-in du matin, calories si objectif poids). Les autres passent derrière « Choisir les cartes » ; les cartes déjà masquées restent masquées.
- **Piste** : masquer une carte vide ou déjà faite (ex. pesée notée ✓, séance finie) plutôt que de la laisser prendre la place.
- **Pourquoi** : on ouvre l'app et on voit quoi faire. Moins de défilement avant le bouton « Commencer ».
- **Coût** : petit à moyen (le choix de cartes existe déjà).

### 4.2 Entraînement — séance en salle : moins de bruit pendant la séance
- **Aujourd'hui** : dans une séance, l'exercice ouvert montre la saisie, puis la note, la dernière fois, les séries faites, les conseils, l'échange avec l'IA, le bouton sauter. Les autres exercices montrent leur en-tête.
- **Piste** : pendant la séance, n'afficher que ce qu'on utilise : le numéro, la charge × reps, les pastilles de séries, et le bouton de validation. Replier « Technique et conseils », les notes et « Pourquoi cette charge » derrière un petit chevron déjà présent.
- **Piste** : le repos et la séance en cours dans une barre compacte en bas (au lieu d'un bloc qui pousse le contenu).
- **Pourquoi** : le téléphone est posé au sol, on lit entre deux séries. Une carte = une action.
- **Coût** : moyen.

### 4.3 Entraînement — listes et semaine
- **Aujourd'hui** : la liste des séances sépare salle, tapis, cardio, mobilité avec plusieurs boutons par section ; « Ma semaine » montre des puces pour chaque séance chaque jour.
- **Piste** : un seul bouton « + » en haut de l'écran qui demande le type ; garder les actions rares (Partager, Programme par l'IA) dans une feuille.
- **Piste** : dans « Ma semaine », une ligne par jour, et toucher le jour ouvre les séances. Moins de puces, plus lisible sur petit écran.
- **Coût** : petit à moyen.

### 4.4 Mon jeu — jeu et techniques
- **Aujourd'hui** : Mon jeu mélange situations, jeu courant, techniques et plan de cours dans le même onglet.
- **Piste** : garder le jeu visible, et regrouper les techniques derrière un onglet secondaire (déjà accessible depuis Entraînement).
- **Piste** : dans le jeu, montrer les 3 situations les plus utiles d'abord (celles qui se répètent en sparring), le reste derrière « Tout voir ».
- **Coût** : moyen (attention à ne pas casser les raccourcis existants).

### 4.5 École — cours, fiches, révision, quiz
- **Aujourd'hui** : la page École est un mélange de cours vidéo, révision du jour, quiz, bibliothèque, analyses en cours et techniques.
- **Piste** : en haut, la « carte du jour » : révision à faire (nombre) ou fiche à reprendre, puis la liste des cours. Le reste (bibliothèque, analyse, import, quiz libre) dans une rangée de raccourcis.
- **Piste** : dans une fiche, une seule barre d'actions en bas (extraire, marquer, suivant) au lieu d'une série de boutons sous le texte.
- **Piste** : quiz et révision : une question par écran, avec la barre de progression ; pas d'autre contenu autour.
- **Pourquoi** : École est la section la plus dense ; on ne sait pas toujours quoi ouvrir.
- **Coût** : moyen (à faire écran par écran).

### 4.6 Corps — nutrition et poids
- **Aujourd'hui** : la page Corps ouvre sur le poids, les calories, les filtres de repas, la forme, les mensurations, la semaine, les repas et le calcul, avec deux volets repliables.
- **Piste** : mettre la pesée du jour et le résultat « À manger / Protéines » en tête, puis replier la courbe, la forme et les mensurations (ouverts au toucher).
- **Piste** : un seul bloc « Repas du jour » avec ajout rapide ; la semaine et le calcul restent derrière « Le calcul et les réglages ».
- **Pourquoi** : écran plus court, geste quotidien (se peser, compter) plus rapide.
- **Coût** : petit à moyen.

### 4.7 Profil et réglages
- **Aujourd'hui** : le profil derrière la pieuvre mène à beaucoup de sous-écrans et options.
- **Piste** : une recherche dans les réglages, et des groupes clairs (Données, Affichage, Fonds, App, Claude/GitHub).
- **Piste** : les réglages rares (sauvegarde complète, réinitialiser, à propos) en bas, avec les actions qui modifient les données séparées des autres.
- **Coût** : moyen.

### 4.8 Transverse : gestes, feuilles, transitions
- **Une seule façon de fermer une feuille** : bouton, glisser vers le bas, toucher le fond. Déjà là ; vérifier que ça marche aussi en plein écran et dans le lecteur.
- **Transitions sobres** : garder le glissement entre écrans et le fondu entre onglets ; ne rien ajouter. Vérifier qu'une animation ne bloque jamais un toucher (durée max ~200 ms pour une feuille).
- **Chargement perçu** : quand un écran prend plus de 100 ms (École, Progrès, PDF), montrer un petit indicateur plutôt qu'un gel.
- **Police et texte** : l'écran ne doit pas « sauter » quand une police locale finit de charger. Charger les polices avant le premier rendu ou figer la hauteur des titres.

### 4.9 Quiz et tests athlète : les ranger, pas les jeter
- **Constat** : le quiz sur les fiches et les tests athlète (tractions, suspension, saut) servent rarement. Ils prennent de la place dans École, sur l'accueil (rappel « Tests athlète ») et dans Progrès, alors qu'on ouvre l'app surtout pour la séance et les fiches.
- **Piste** : ne plus leur donner de carte ni de bouton en tête. Les mettre dans une seule ligne « Plus » de l'onglet École ou du Profil, avec la révision et les autres outils peu utilisés.
- **Piste** : sur l'accueil, retirer le rappel « Tests athlète » des rappels par défaut (le garder seulement si la carte Tests est choisie).
- **Piste** : ne pas supprimer le code ni les données : ceux qui s'en servent retrouvent tout au même endroit. La révision du jour reste visible si elle est vraiment utilisée, sinon elle suit le même chemin.
- **Pourquoi** : moins de cartes, moins de textes, moins de boutons. L'app fait ce qu'on y vient faire.
- **Coût** : petit (retirer des blocs et regrouper des liens).

## 5. À éviter (pour ne pas surcharger)

- Pas de nouveau bouton dans les barres déjà pleines : préférer replier les actions rares.
- Pas de nouvelle animation de transition entre onglets : le changement net est déjà agréable et coûte moins.
- Pas de dépendance ni d'outil de build : l'app reste des scripts globaux, simples à charger hors ligne.
- Ne pas toucher aux données (`demandes/`, `resultats/` de `kuzushi-fiches`).

## Ordre suggéré

1. 1.4 moins de flous sur les fonds animés (gain immédiat, risque faible), et 4.8 chargement des polices.
2. 4.1 Aujourd'hui : une priorité, les cartes vides ou faites se rangent.
3. 4.2 Entraînement : séance en salle plus sobre pendant l'effort.
4. 1.1 cases dépliées repliées au-delà de 6 actions.
5. 1.2 et 3.1 plein écran plus simple et fond calme.
6. 2.2 pause des boucles cachées, 2.4 barre du plan allégée.
7. 4.5 École : carte du jour en tête, le reste en raccourcis.
8. 4.3 et 4.6 : semaine plus simple, page Corps plus courte.
