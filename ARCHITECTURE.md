# L'architecture de Tako

Tako est un site statique : du HTML, du CSS et du JavaScript lus tels quels par le navigateur. Rien à fabriquer, aucune dépendance, aucun serveur : ce
qui est poussé sur `main` est en ligne, et tes données ne quittent pas ton téléphone. Ce choix tient toujours depuis la 1.0. Ce qui a changé en 6.0,
c'est l'intérieur : quarante gros fichiers qui se connaissaient tous sont devenus cent quarante petits, rangés par étages, qui se branchent.

## Les étages

Un fichier peut se servir de ce qui est en dessous de lui, jamais de ce qui est au-dessus. `tests/architecture.test.js` le vérifie dans le code.

| Étage | Dossier | Ce qu'il sait | Ce qu'il ignore |
|---|---|---|---|
| 6 | `app/pages/<domaine>/` | ce qu'on voit et ce qu'on touche, domaine par domaine | les autres domaines |
| 5 | `app/interface/` | dessiner, naviguer, ouvrir une feuille, suivre un geste | quelle page existe |
| 4 | `app/services/` | GitHub, Gemini, la bibliothèque, les copies, la mise à jour | l'écran |
| 3 | `app/calculs/` | les charges, la récupération, les plans, la révision | l'écran et le réseau |
| 2 | `app/donnees/` | tes données : les lire, les ranger, les mettre à niveau, leur historique | ce qu'on en calcule |
| 1 | `app/noyau/` | les dates, les textes, les icônes, les bases, le tableau de branchement | tout le reste |

Les trois étages du bas tournent sans navigateur (`outils/monde.js`) : un calcul s'essaie en une seconde, sur un an de séances inventées.

Deux domaines de pages ne s'appellent jamais. Pour se parler, ils passent par une **adresse** (`go("jour", "bilan")`), un **bouton** (`data-act="open"`), une
**carte** posée chez l'autre (`bloc`), un **moment** (`quand`, `annonce`) ou une **offre** à la recherche (`offre`).

## Se brancher

Le cœur ne connaît aucun écran. Chaque fichier se branche à ses dernières lignes (`app/noyau/registre.js`) :

```js
page("profil/exemple", renderExemple, {nom:"Exemple"});         // l'écran d'une adresse, et son nom pour le « retour » de la page suivante
agir({"ex-ok": (b, {k, v, e}) => { … }});                       // ce que fait un bouton data-act="ex-ok"
champ("[data-exemple]", {fini: t => { … }});                    // un champ : frappe (à chaque lettre), fini (quand on le quitte)
bloc("jour", exempleCarte, 50);                                 // une carte sur la page d'un autre, à son rang
quand("dessine", exempleApres);                                 // après chaque dessin ; aussi : retour, cache, enregistre, seconde, minute, route…
offre("faire", ({brut}) => /^exemple/.test(brut) && {t:"Faire l'exemple", fait:() => { … }});   // une phrase que la recherche sait faire
tenir("onglet:jour", () => [{t:"L'exemple", a:`data-act="ex-ok"`}]);                            // un raccourci quand on garde le doigt
ecoute(window, "resize", exempleTaille);                        // un évènement du téléphone : rien ne répond avant que l'app soit toute là
```

Ajouter une fonction : un fichier dans le bon dossier, sa balise dans `index.html`, et c'est tout. La retirer : enlever le fichier. Deux boutons ou
deux fonctions du même nom, un bouton relié à rien, un fichier oublié dans `index.html` : l'essai d'architecture le dit.

## Ce qui se passe quand on touche l'écran

1. `interface/evenements.js` reçoit le toucher et demande au registre qui s'occupe de `data-act`.
2. L'action change les données (`DB`, `P()`) par `geste("Série supprimée.", () => { … })` : c'est fait, enregistré, redessiné, et « Annuler » remet
   exactement ce qui a bougé. Plus de « Tu es sûr ? ».
3. `persist()` enregistre (`donnees/modele.js`), et `donnees/historique.js` note la différence, morceau par morceau, avec son heure. C'est la page
   « Ce qui a changé », et c'est aussi ce qu'il faudrait à deux appareils pour se mettre d'accord.
4. `render()` cherche la page de l'adresse. Elle rend un texte HTML ; `noyau/peindre.js` le compare à celui d'avant et ne touche que ce qui diffère :
   le clavier reste ouvert, un volet reste déplié, VoiceOver garde sa place. Un élément dont l'identité compte porte `data-cle`.
5. « dessine » est annoncé : les courbes, l'affiche, la vidéo se remettent en place d'elles-mêmes.

## Naviguer

`interface/fil.js` garde le fil : la suite des pages ouvertes, où chacune en était (hauteur, jour, étage d'un plan). « Retour » ramène à la page d'où
l'on vient, telle qu'on l'avait laissée ; une adresse ouverte directement ramène à son parent, donné par `backTo(…)`. Le fil est gardé
(`kuzushi.ici`) : si le téléphone ferme Tako, il rouvre la même page pendant une demi-heure. Une page de passage (une feuille de réglage, un quiz)
le dit avec `passe`.

## Les données

Tout est dans `DB`, un seul objet, gardé dans `localStorage["kuzushi.v1"]` ; les cours, plus gros, dans la base `kuzushi-cours`, les vidéos dans
`kuzushi-videos`, une copie de chaque jour dans `kuzushi-filet`, les changements du mois dans `kuzushi-historique`. Une donnée ancienne se lit toujours :
`normalize()` puis `upgrade()` la mettent à niveau. Lire ne change rien : tout ce qui écrit passe par une action.

## Les styles

`styles/` : quinze feuilles, dans l'ordre d'`index.html`. `jetons.css` d'abord (couleurs, ombres, tailles, arrondis), puis `avant.css`, le fonds
d'avant la 4.0, enfermé dans `@layer avant` : n'importe quelle règle ailleurs l'emporte sur lui. Ensuite une feuille par domaine.

## Hors ligne

`sw.js` lit la liste des fichiers dans `index.html`, la seule à tenir, et met bout à bout ceux d'un même dossier : sur le téléphone, l'app est faite de
quinze paquets au lieu de cent cinquante fichiers. Un domaine cassé n'emporte pas les autres. Si la réserve manque ou s'abîme, les vrais fichiers
reviennent par le réseau.

## Les garde-fous

- Une panne s'affiche sur sa page, se répare en rechargeant, et se note sur l'appareil : Profil › À propos › « Ce qui a coincé » (`noyau/erreurs.js`).
- `npm test` : cent trente essais dans un vrai navigateur. Quatre tiennent la maison : `architecture` (les étages, les noms, les boutons), `acces`
  (l'accessibilité de chaque page), `horsligne` (le vrai service worker), `version` (un seul numéro partout). `tests/oeil.js` relit chaque capture
  comme quelqu'un qui étudie dessus : un texte trop pâle ou coupé fait échouer l'essai.
- `node outils/version.js 6.0.1` monte la version partout à la fois.

## La carte

Écrite par `node outils/archi/carte.js`, d'après la deuxième ligne de chaque fichier. Ne pas la modifier à la main.

<!-- carte -->
### 1. Le noyau

- `app/noyau/outils.js` : Les petits outils de tout le monde : dates, nombres, textes.
- `app/noyau/icones.js` : Les icônes, dessinées en SVG : I.nom.
- `app/noyau/bases.js` : Ouvrir une base du téléphone (IndexedDB) et s'en servir, même quand iOS a coupé la connexion pendant que l'app dormait.
- `app/noyau/appareil.js` : Sur quoi Tako tourne : Safari, app installée, app native, ordinateur, animations réduites.
- `app/noyau/registre.js` : Le tableau de branchement : chaque fichier y pose ses pages, ses boutons, ses cartes, et le cœur ne connaît personne.
- `app/noyau/erreurs.js` : Les pannes : notées sur l'appareil, jamais envoyées, et dites en clair.
- `app/noyau/prises.js` : Ce que les couches du bas demandent à l'écran sans le connaître : dire quelque chose, redessiner, changer de page, ouvrir une feuille.
- `app/noyau/peindre.js` : Écrire une page sans la refaire : seul ce qui change est touché.

### 2. Les données

- `app/donnees/catalogue.js` : Les exercices, les méthodes de cardio, les étirements et les routines que Tako connaît d'office.
- `app/donnees/lexique.js` : Les mots du grappling : leur sens, leurs autres noms, leurs fautes d'écoute.
- `app/donnees/muscles.js` : Quels muscles chaque exercice fait travailler.
- `app/donnees/modele.js` : Tout ce que Tako garde : DB, sa lecture au lancement, son enregistrement (persist, flush) et la mise à niveau des anciennes données.
- `app/donnees/seances.js` : Tes séances : leurs sortes, leurs exercices, en ajouter, en retirer, en construire une.
- `app/donnees/semaine.js` : Quelle séance quel jour : la semaine type (DB.week), et ce qui change une seule fois (DB.dec).
- `app/donnees/carnet.js` : Ce que tu as fait : les séances notées, jour par jour (DB.logs).
- `app/donnees/douleurs.js` : Tes douleurs : les zones, ce qui est en cours, et ce qu'elles changent à une séance.
- `app/donnees/cours.js` : Tes cours vidéo et leurs fiches : les lire, les ranger, les mettre à niveau, savoir où tu en es de chacune.
- `app/donnees/videos.js` : Les vidéos gardées sur le téléphone (base kuzushi-videos).
- `app/donnees/jeux.js` : Mon jeu : les positions et les actions de ton arbre, et le lien entre une fiche et une technique.
- `app/donnees/historique.js` : Ce qui a changé depuis un mois, et le défaire, une chose à la fois.
- `app/donnees/ouvrir.js` : Les données se lisent une seule fois, quand toute la couche est prête : DB, puis les cours rangés dans leur base.

### 3. Les calculs

- `app/calculs/energie.js` : Calories, protéines, poids et sa tendance.
- `app/calculs/bloc.js` : Le bloc de douze semaines, ce que la séance du jour demande (séries, charges) et où elle en est.
- `app/calculs/semaine.js` : La semaine, calculée : ce qui est prévu, ce qui est fait, et une séance faite un autre jour que le sien.
- `app/calculs/charge.js` : La charge d'entraînement des derniers jours, le sommeil et la forme du matin.
- `app/calculs/competition.js` : La préparation d'une compétition : dans combien de jours, quelle phase.
- `app/calculs/force.js` : La force, mouvement par mouvement : quelle charge, combien de reps, quand monter, tenir ou baisser.
- `app/calculs/recuperation.js` : Ta récupération : suivre le plan, ou alléger, d'après tes séances.
- `app/calculs/fraicheur.js` : La fraîcheur sur dix : les matins passés, aujourd'hui, les jours qui viennent.
- `app/calculs/fatigue.js` : Ce qui reste dans chaque muscle après tes séances.
- `app/calculs/bilan.js` : Le bilan de la semaine et celui du mois, en chiffres, et ce que Tako propose.
- `app/calculs/regularite.js` : Combien de semaines de suite tu tiens ton programme.
- `app/calculs/hanches.js` : Ouvrir les hanches : où tu en es, et ce que tes réponses changent.
- `app/calculs/programme.js` : Un programme mieux réparti, et le nom qu'une séance mérite d'après ses exercices.
- `app/calculs/positions.js` : Deviner d'où part une fiche ou une action, et fabriquer l'exercice de position d'une situation.
- `app/calculs/plan-cours.js` : Le plan d'un cours, calculé depuis ses fiches : les positions, les options, où chacune mène.
- `app/calculs/plan.js` : Le plan en données : les positions, leurs options, où chacune mène.
- `app/calculs/revision.js` : La révision espacée : quelles fiches revoir aujourd'hui, et quand les revoir ensuite.
- `app/calculs/quiz.js` : Les questions d'entraînement, fabriquées depuis les fiches.
- `app/calculs/progression.js` : Où en est chaque mouvement de salle sur douze semaines, pourquoi, et quoi faire.
- `app/calculs/etapes.js` : Les étapes d'une séance guidée : cardio, étirements, rounds, drill.

### 4. Les services

- `app/services/depot.js` : Le dépôt privé des fiches, par l'API de GitHub : la clé de cet appareil et les appels.
- `app/services/bibliotheque.js` : La bibliothèque partagée : lire, chiffrer, publier les cours des uns et des autres.
- `app/services/atelier.js` : Faire un cours depuis une vidéo ou un lien : envoyer, attendre Whisper puis l'IA, contrôler chaque ligne, publier.
- `app/services/gemini.js` : Gemini écrit, relit et corrige les fiches, avec la clé gratuite de cet appareil.
- `app/services/filet.js` : Le filet : une copie de tes données chaque jour, rangée à part, au cas où la mémoire du navigateur se viderait.
- `app/services/sauvegarde.js` : Sortir toutes tes données dans un fichier, et les reprendre.
- `app/services/sauvegarde-depot.js` : La copie de tes données dans ton dépôt privé, à la main ou chaque jour.
- `app/services/synchro.js` : Tes appareils disent toujours la même chose, sans rien toucher.
- `app/services/miseajour.js` : Le service worker : hors ligne, et passer à une nouvelle version sans couper ce que tu fais.
- `app/services/prevenir.js` : « Tes fiches sont prêtes » : l'abonnement de cet appareil aux notifications.
- `app/services/partage.js` : Une séance dans un lien.
- `app/services/natif.js` : Ce que seule l'app native sait faire : rappels, Santé, orientation.

### 5. L'interface

- `app/interface/ecran.js` : La page et son défilement, la couleur de la barre d'état, les espaces insécables.
- `app/interface/composants.js` : Les pièces de toutes les pages : titre, retour, choix, champ, réglage, ligne.
- `app/interface/seance.js` : Ce qu'on montre d'une séance partout pareil : sa ligne, son heure, sa durée, le bouton pour la déplacer.
- `app/interface/cours.js` : Ce qu'on montre d'un cours partout pareil : sa plaque, son avancement, son nom en grand.
- `app/interface/fenetres.js` : Les feuilles qui montent du bas et les messages.
- `app/interface/sons.js` : Les sons, tous fabriqués ici, et les vibrations.
- `app/interface/veille.js` : Garder l'écran allumé quand il le faut, et seulement là.
- `app/interface/cadran.js` : Le cadran : un anneau, un segment par chose à faire ; et la plaque de chaque cours.
- `app/interface/mouvements.js` : Les passages : l'ancienne page s'efface, la nouvelle arrive, une carte s'ouvre en page.
- `app/interface/navigation.js` : Aller d'un écran à l'autre, revenir, garder sa place.
- `app/interface/fil.js` : Le fil : les pages par où tu es passé, pour revenir d'où tu viens et reprendre où tu en étais.
- `app/interface/rendu.js` : Dessiner l'écran ouvert : trouver sa page, l'écrire, et l'annoncer.
- `app/interface/gestes.js` : Les gestes : glisser une ligne pour la supprimer, revenir depuis le bord, tirer une feuille vers le bas.
- `app/interface/glisser.js` : Ranger du doigt : tenir une ligne, la déplacer, la poser.
- `app/interface/tenir.js` : Garder le doigt : les raccourcis d'un onglet, d'un cours ou d'une fiche.
- `app/interface/minuterie.js` : Le repos entre deux séries.
- `app/interface/seance-guidee.js` : Le plein écran d'une séance guidée, une étape à la fois.
- `app/interface/coque.js` : Ce qui entoure les pages : la barre du bas, le repos, la place de la page dans l'écran du téléphone.
- `app/interface/evenements.js` : Un toucher, une touche, un champ : trouver qui s'en charge (registre.js).
- `app/interface/courbes.js` : Un seul composant pour toutes les courbes : crv(id, spec) ; la grande valeur au-dessus suit le doigt.
- `app/interface/corps-traces.js` : Les tracés du corps, homme et femme, de face et de dos, écrits par outils/corps/fabrique.js, jamais à la main.
- `app/interface/corps.js` : Le corps, dessiné : muscles fatigués, séries de la semaine, vignette d'un exercice.
- `app/interface/lecteur-video.js` : Lire une vidéo, qu'elle soit sur le téléphone ou sur YouTube, avec les mêmes gestes.

### 5. L'interface : les affiches

- `app/interface/affiches/scene.js` : Le rendu d'une affiche : le relief, la lumière qui suit le doigt, l'éclat, l'air.
- `app/interface/affiches/paquet.js` : Les affiches et les héros : aller les chercher, les déchiffrer, les garder sur l'appareil.
- `app/interface/affiches/heros.js` : Quelle affiche sur quelle page, à tour de rôle, et le héros de chaque cours.
- `app/interface/affiches/plans.js` : Poser l'affiche dans la page et la faire vivre : le mot, la place, le mouvement, le passage d'une page à l'autre.
- `app/interface/affiches/ambiance.js` : Les couleurs de l'affiche, reflétées jusqu'en bas de la page.
- `app/interface/affiches/fond.js` : Les fonds d'écran : une illustration, ta photo, ou un fond privé.

### 6. Le jour

- `app/pages/jour/jour.js` : Le jour : ce que tu fais maintenant, puis le reste.
- `app/pages/jour/recuperation.js` : Récupération : ta fraîcheur, les jours qui viennent, et ton corps.
- `app/pages/jour/semaine-bilan.js` : Ta semaine : ce qui est fait, tes records, ce qui coince.

### 6. Séances

- `app/pages/seances/seances.js` : Séances : la semaine, jour par jour, et déplacer une séance.
- `app/pages/seances/salle.js` : Une séance de salle, en liste : les exercices, les séries, la fin.
- `app/pages/seances/regler.js` : Régler ta semaine type et le contenu d'une séance.
- `app/pages/seances/direct.js` : La salle en direct : la séance en plein écran, un exercice à la fois, le repos entre deux.
- `app/pages/seances/guide.js` : Les séances guidées : cardio, étirements et rounds, une étape à la fois.
- `app/pages/seances/hanches.js` : Ouvrir les hanches : un test, puis trois étapes qui avancent toutes seules.
- `app/pages/seances/tapis.js` : Le tapis : un cours prévu se compte tout seul, et ce qu'il faut savoir avant d'y aller.
- `app/pages/seances/perso.js` : Tes séances à toi : cardio sur mesure, tes exercices, tes étirements.
- `app/pages/seances/montre.js` : Importer une séance de l'Apple Watch.
- `app/pages/seances/programme.js` : Un programme mieux réparti et les muscles à faire passer devant.
- `app/pages/seances/echange.js` : Demander une séance à une IA, en recevoir une d'un ami.
- `app/pages/seances/progres.js` : Progrès : tes mouvements, tes semaines, le calendrier.

### 6. Dojo

- `app/pages/dojo/dojo.js` : Le Dojo : reprendre, réviser, tes cours, ceux de tes amis.
- `app/pages/dojo/cours.js` : La page d'un cours.
- `app/pages/dojo/fiche.js` : Une fiche : les étapes, les réactions, les mots.
- `app/pages/dojo/lecteur.js` : La vidéo d'une fiche : boucle, vitesse, barre, plein écran.
- `app/pages/dojo/lecteur-gestes.js` : Les doigts sur la vidéo d'une fiche : toucher, glisser, pincer, chercher sur la barre, et la même chose quand l'image est tournée.
- `app/pages/dojo/edition.js` : Modifier une fiche à la main, ou en écrire une.
- `app/pages/dojo/revision.js` : Réviser : la série du jour, et les cartes.
- `app/pages/dojo/quiz.js` : S'entraîner sur ses fiches : les questions, une par une.
- `app/pages/dojo/devine.js` : Devine la suite : la vidéo s'arrête juste avant le geste.
- `app/pages/dojo/driller.js` : Driller à deux : une technique à la fois, toi puis ton partenaire, sans toucher l'écran.
- `app/pages/dojo/comparer.js` : Te comparer : ta vidéo joue sous celle de l'instructeur, la même étape au même moment.
- `app/pages/dojo/ajout.js` : Ajouter un cours : un lien ou une vidéo, et c'est tout.
- `app/pages/dojo/invitation.js` : Inviter un ami, et recevoir une invitation : un seul lien.
- `app/pages/dojo/fiches-claude.js` : Qui écrit les fiches : la clé, l'invitation, les cours déjà faits.
- `app/pages/dojo/gemini.js` : Mettre sa clé Gemini, pas à pas, et demander à Gemini de finir un cours.
- `app/pages/dojo/import.js` : Recevoir un cours tout fait, le valider, le publier.
- `app/pages/dojo/attente.js` : Un cours se fait : où il en est, et quand il sera prêt.
- `app/pages/dojo/biblio.js` : La bibliothèque partagée, à l'écran.
- `app/pages/dojo/club.js` : Le drill du club : ce qu'on va travailler ensemble, et le réviser avant.

### 6. Mon jeu

- `app/pages/jeu/plan.js` : Le plan : un seul dessin pour celui d'un cours et pour ton jeu.
- `app/pages/jeu/jeu.js` : Mon jeu : ton arbre à toi, et le plan d'un cours.
- `app/pages/jeu/carte.js` : Les réactions d'un cours, et en mettre une dans ton jeu.
- `app/pages/jeu/plan-cours.js` : Le plan d'un cours : l'ouvrir, le partager, le mettre dans ton jeu, le remettre au propre.
- `app/pages/jeu/revision.js` : Réviser ton jeu.
- `app/pages/jeu/technique.js` : La page d'une technique de ton jeu, et son exercice de position.
- `app/pages/jeu/pdf.js` : Le plan d'un cours en PDF, fabriqué sur le téléphone.
- `app/pages/jeu/positions.js` : Les positions : tout ce que tes cours t'apprennent depuis une même position.

### 6. Forme

- `app/pages/forme/forme.js` : Forme : ton poids, ce qu'il y a à manger aujourd'hui.
- `app/pages/forme/douleurs.js` : Tes douleurs : montrer du doigt, sur le corps, l'endroit qui fait mal, et dire comment ça va.

### 6. Profil

- `app/pages/profil/profil.js` : Moi : les réglages, chacun avec sa valeur.
- `app/pages/profil/fond.js` : Fond d'écran : les affiches, un fond uni, une illustration ou ta photo.
- `app/pages/profil/personnages.js` : Les personnages : qui est sur chaque affiche, et choisir le héros d'un cours.
- `app/pages/profil/sauvegardes.js` : Les copies de tes données, à l'écran.
- `app/pages/profil/appareils.js` : Ton téléphone et ton PC : les brancher une fois, puis voir qu'ils se suivent.
- `app/pages/profil/filet.js` : Les copies du filet, à l'écran : revenir à l'état d'un autre jour.
- `app/pages/profil/historique.js` : Ce qui a changé : un mois de changements, jour par jour, dits en clair.
- `app/pages/profil/rappels.js` : Les notifications, à régler.
- `app/pages/profil/aide.js` : Aide : des questions repliées.
- `app/pages/profil/apropos.js` : À propos : la version, l'installation, ce qui est nouveau, envoyer Tako à un ami.
- `app/pages/profil/competition.js` : Ta préparation : dans combien de jours, ce qu'on fait maintenant, la suite.
- `app/pages/profil/jour-j.js` : Le jour J d'une compétition : ton plan de jeu, et quoi faire entre deux combats.

### 6. L'ouverture

- `app/pages/ouverture/debut.js` : La première ouverture : ta semaine et ta salle, en deux pages.
- `app/pages/ouverture/intro.js` : L'ouverture de l'app : Koro-sensei, le cadran qui se ferme, l'iris.

### 6. La recherche

- `app/pages/chercher.js` : Chercher ou faire : la loupe ronde trouve tout, et fait ce qu'on lui écrit.

### Le départ

- `app/depart.js` : Tout est chargé : Tako démarre.
<!-- /carte -->
