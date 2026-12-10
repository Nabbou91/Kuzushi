# Kuzushi

Carnet d'entraînement pour les sports de combat et la salle : séances de salle personnalisables, combat (JJB, grappling, judo, lutte, boxe…), cardio, mobilité et nutrition.
Gratuit : les conseils et programmes passent par le Claude ou le ChatGPT de chaque utilisateur (copier-coller).
Une app web installable : icône sur l'écran d'accueil, plein écran, fonctionne hors ligne.

## Installer sur l'iPhone

1. Ouvrir le site dans **Safari**.
2. Bouton **Partager** → **Sur l'écran d'accueil** → vérifier que « Ouvrir comme app web » est activé → **Ajouter**.
3. Lancer Kuzushi depuis l'icône.

## Données

Toutes les données restent sur l'appareil (`localStorage`, clé `kuzushi.v1`). Rien n'est envoyé sur un serveur.
Sauvegarde et restauration au format JSON : **Plus → Sauvegarde**.

## Structure

| Fichier | Rôle |
|---|---|
| `index.html` | Page, balises iOS, écrans de lancement |
| `styles.css` | Système visuel « Santé / Nuit » (clair et sombre) |
| `catalog.js` | Catalogue intégré : exercices, étirements, disciplines, cardio, gabarits de programme |
| `core.js` | Données, migration, moteur de charge, calories, demandes à l'IA |
| `videos.js` | Cours vidéo et leurs fiches, vidéo gardée sur le téléphone (IndexedDB) |
| `cours.js` | Ajouter un cours, import d'un fichier de fiches partagé, partage aux potes |
| `gemini.js` | Lien YouTube ou fichier → cours : Gemini écoute (deux fois), Claude écrit les fiches avec l'abonnement via le dépôt privé (sinon Gemini), contrôles, vérification à l'aveugle, reprise, file d'attente |
| `outils/depot-fiches-claude/` | Copie du dépôt privé `kuzushi-fiches` : consigne de Claude, contrôle `verifie.js`, action GitHub |
| `edition.js` | Corriger une fiche à la main, y compris celles livrées avec l'app |
| `quiz.js` | Quiz à choix sur les fiches, quand on veut : fiche réussie validée, fiche ratée renvoyée en révision |
| `revision.js` | Révision du jour : répétition espacée sur les fiches |
| `etude.js` | Étude d'une fiche : extrait en boucle, statut, maîtrise, note, favori, image |
| `screens.js` | Les écrans |
| `app.js` | Actions, gestes (retour au toucher, feuilles, bord gauche), minuteurs, Apple Watch, démarrage |
| `sw.js` | Service worker : cache hors ligne et mises à jour |
| `manifest.webmanifest` | Nom, icônes, mode plein écran |
| `icons/`, `splash/`, `fonts/` | Icônes, écrans de lancement, polices locales |

## Mettre en ligne une nouvelle version

1. Modifier les fichiers.
2. Changer `VERSION` dans `sw.js` (et dans `core.js` pour l'affichage).
3. Pousser sur `main`. L'app propose « Recharger » au prochain lancement.

## Notes de version

- **2.44.1 — Plus de gainage.** Yagura › Séries par muscle et Profil › Muscles prioritaires ne suivent plus le gainage.
- **2.44.0 — Ergonomie : tout se touche et tout se voit.** Cibles de 44 px partout (choix segmentés, puces, jours, boutons ronds) ; les liens et petites flèches gardent leur taille avec une zone de toucher élargie. Chaque bouton s'éclaire quand on appuie, sans s'allumer pendant un défilement. Gestes d'iPhone : tirer une feuille vers le bas la ferme ; dans l'app installée, glisser depuis le bord gauche revient en arrière. Aujourd'hui : les neuf durées de sommeil visibles d'un coup, sur la même grille que la forme. Fiche : le contenu d'abord, puis « Où tu en es » et ta note ; vidéo absente du téléphone en une ligne. Séance : « En direct / Après coup » et « Complète / 30 min » sur une rangée. Nutrition : toute la ligne d'un aliment se touche pour le changer ; courses et modification en boutons. École : « Ajouter » en vrai bouton, « Mes techniques » en ligne de liste, écrans vides avec leur action. Libellés jamais coupés (« 18 h 30 », « 0,25 kg », pesée « Kimono / Sans »), titres des listes en couleur de texte, icônes Rappels et Claude pour les fiches distinctes, toucher la valeur d'un compteur ouvre le clavier. Premier lancement sans rechargement. Corrigés : icône géante dans Claude ou ChatGPT, « cm cm » en Mensurations, glissement qui plantait sur ⇄.
- **2.43.1 — « Paysage » à la demande, mise à jour de l'app iPhone signalée.** Sur la page d'une fiche, le bouton « Paysage » (app iPhone 1.3) passe en paysage même si la rotation de l'iPhone est verrouillée, comme le plein écran de YouTube ; « Portrait » pour revenir. Portrait verrouillé dès le lancement. Une app iPhone plus ancienne le voit : Profil › App iPhone et la première fiche ouverte disent qu'il faut la 1.3 pour le son en mode silencieux et le paysage, avec la marche à suivre.
- **2.43.0 — File d'analyses, coller le lien, cours livrés mis à jour sans perte.** Plusieurs vidéos à analyser : elles passent l'une après l'autre, seules (attente du quota comprise), visibles et retirables dans « À suivre ». Bouton « Coller » pour lancer l'analyse du lien copié. Deux vidéos YouTube au même titre ne s'écrasent plus. Quand une mise à jour change les fiches d'un cours livré avec l'app, la progression de chacun suit le moment de la vidéo. Fiches de Claude : plus de seconde relecture par Gemini (Claude s'est déjà relu et contrôlé). Partage des fiches par la feuille de partage d'iOS dans l'app iPhone. Réglage Claude vide par défaut (chaque pote a son dépôt).
- **2.42.0 — Paysage, son en silencieux, ménage.** Page d'une fiche en paysage : la vidéo à gauche sur toute la hauteur, la fiche à droite qui défile, sans barre d'onglets ; bouton « Fiche » pour ne garder que la vidéo (choix gardé). App iPhone (nouvelle version via AltStore) : le son des vidéos sort même en mode silencieux, et l'app ne tourne en paysage que sur la page d'une fiche. Plus de section « À vérifier » : les points incertains rejoignent les étapes de la fiche (y compris dans les cours déjà gardés). Retirés : « Faire les fiches avec Claude » à la main (Claude les fait seul), le secours Google AI Studio, coller le texte, le kit pour l'ordinateur, la page de test de l'écran.
- **2.41.1 — Envoi à GitHub fiabilisé.** GitHub peut enregistrer la demande tout en répondant une erreur (409) : l'app garde le numéro avant l'envoi, regarde si la demande est arrivée avant de la renvoyer, et reprend une demande déjà déposée pour ce cours. Une phrase « non recoupée » (seconde écoute pas comparable) va dans la fiche au lieu de « à vérifier » ; la ligne Fiabilité le dit. Le message d'erreur de GitHub est affiché en entier.
- **2.41.0 — Claude fait les fiches, avec ton abonnement.** Nouveau réglage Profil › Claude pour les fiches (dépôt GitHub privé + clé limitée à ce dépôt, gardée sur le téléphone). Gemini transcrit toujours la voix (double écoute) ; l'app dépose la transcription dans le dépôt ; une action GitHub y lance Claude Code avec l'abonnement Claude (jeton `claude setup-token` dans les secrets du dépôt) : il écrit les fiches en citant les phrases dites, se relit, passe `verifie.js`, et l'app récupère et recontrôle chaque ligne. Les détails visuels restent revérifiés à l'aveugle par Gemini. Si l'action échoue ou ne répond pas, Gemini fait les fiches tout seul ; clé GitHub refusée : message clair et choix « avec Gemini cette fois ». Aucune API payante.
- **2.40.3 — Comparaison des deux écoutes réparée.** Elle jetait presque tout (6 % de phrases confirmées sur un cours Bilibili) : une écoute vide, ou faite sur les sous-titres chinois incrustés au lieu de la voix, ou des secondes placées autrement par l'autre modèle, comptaient comme des démentis. Désormais : consigne « la voix, jamais les sous-titres », secondes recalées quand un modèle compte depuis le début du passage, comparaison sur ±30 s sans les mots outils, démenti seulement si l'autre a entendu autre chose ou le côté opposé, et garde-fou quand une tranche ne concorde presque pas (phrases gardées « non recoupées » au lieu d'être jetées). « Détails de l'analyse » sur la page du cours, tranche par tranche.
- **2.40.2 — Extraction qui passe chez Google.** Le format de réponse des fiches est aplati (une liste de lignes par fiche, rubrique en étiquette, identifiants en simple texte) : l'ancien, très imbriqué, pouvait faire échouer Google sur toutes les tentatives. Passages de 20 min. Dernier recours sans format imposé (le JSON est retrouvé dans le texte), puis par l'autre modèle. En cas d'échec, le message garde tout ce que Google en dit.
- **2.40.1 — Fiches des longs cours.** L'extraction des fiches se fait par passages de 30 min (vidéo coupée au passage, image en basse qualité pour le repérage, seulement les phrases dites pendant ce passage). Si Google n'arrive pas au bout, l'app réessaie d'elle-même autrement : sans réflexion poussée, puis sur le texte seul. Le message d'erreur donne la réponse exacte de Google. Une analyse arrêtée à l'extraction reprend là, sans refaire la double écoute.
- **2.40.0 — « La parole fait foi ».** Nouvelle fabrication des fiches Gemini, sans intervention. Chaque tranche de 10 min est écoutée par deux modèles différents ; le code compare phrase par phrase (côtés et chiffres compris) et un troisième modèle départage les phrases douteuses, gardées à la majorité. Les fiches sont extraites, pas rédigées : chaque ligne cite les phrases dites d'où elle vient, et le code vérifie qu'elles existent, sont confirmées, enseignent quelque chose (pas l'intro ni la pub) et que la ligne en reprend les mots. Deux extractions séparées par deux modèles : une ligne n'est gardée que si les deux ont retenu les mêmes phrases. Un détail seulement visible n'est gardé que si deux vérifications à l'aveugle (deux modèles, image en haute qualité) le confirment. Réflexion poussée de Gemini sur les étapes clés. Indice de fiabilité sur la page du cours ; la source signale les phrases entendues autrement à la réécoute. Si Google refuse un réglage (découpage, qualité, réflexion), l'app réessaie sans.
- **2.39.0 — Fiches vérifiées sans intervention.** L'analyse Gemini écoute d'abord tout ce que dit l'instructeur, puis écrit les fiches en s'appuyant sur cette transcription, avec un lexique no-gi fixe, gauche/droite toujours du point de vue de l'attaquant (vidéo en miroir détectée), qui est qui fixé au début, et « une ligne absente vaut mieux qu'une ligne devinée ». Ensuite, sans rien demander : contrôles par le code (secondes hors vidéo, doublons, lignes dites retrouvées dans la transcription), vérification à l'aveugle de chaque autre ligne (questions neutres, Gemini décrit le moment sans connaître la fiche), second avis d'un autre modèle sur les points clés, comparaison, puis relecture critique. Ce qui n'est pas confirmé est retiré de la fiche (visible en bas, avec la raison) et alimente un carnet d'erreurs renvoyé aux analyses suivantes. Le quiz attend la fin de la vérification. Quota gratuit du jour atteint : la suite repart après 9 h, à la prochaine ouverture.
- **2.38.1 — Envoi des longues vidéos à Google.** L'envoi affiche le pourcentage, les Mo envoyés et le temps restant ; s'il est coupé (connexion, app fermée), « Réessayer » reprend où il s'était arrêté au lieu de tout renvoyer ; une connexion qui ne répond plus donne un message clair au lieu d'une attente sans fin. L'app doit rester ouverte pendant l'envoi (l'iPhone met en pause les envois en arrière-plan) ; la suite tourne chez Google.
- **2.38.0 — Quiz, barre de la vidéo au doigt, fiches plus détaillées.** Quiz à la demande (École, page d'un cours) : questions à choix tirées des fiches (détails, objectif, erreurs, suite du cours, position, points de contrôle), mauvaises réponses prises dans d'autres fiches et jamais proches de la bonne ; chaque réponse notée sur la fiche, fiche réussie → « je sais l'expliquer », fiche ratée → révision le lendemain. Lecteur des fiches : la barre se fait glisser au doigt (l'extrait, ou la vidéo entière en mode « Entière »). Consignes de Gemini, de Claude et du kit : fiches détaillées, un détail par ligne (mains, pieds, hanches, tête, timing…), sans résumer. « Refaire l'analyse, plus détaillée » sur les cours analysés par Gemini, progression gardée.
- **2.37.2 — Analyse fiable et suivie en direct.** Correctif : Google refusait le découpage d'un passage (« Invalid input at input[0].processing ») ; l'app essaie maintenant plusieurs façons de découper et retient celle que Google accepte, et une vidéo de 40 min ou moins n'est plus découpée du tout. Les fiches et la source partent en même temps chez Google et continuent app fermée ; les fiches sont publiées dès qu'elles sont prêtes, la vérification de près les met à jour ensuite. Écran d'analyse en direct : étapes, temps écoulé à la seconde, dernière nouvelle de Google.
- **2.37.0 — Onglet École.** Les instructionnels ont leur onglet : révision du jour, reprendre, cours avec progression, favoris, récents, techniques. Vidéo Bilibili ou fichier : choisie sur le téléphone, gardée pour la lecture hors ligne, envoyée à Gemini par morceaux de 8 Mo (secours : consigne pour Google AI Studio). Gemini garde la source mot à mot (texte d'origine + français, observations d'images) par tranches de 30 min, dans IndexedDB (`raw`). « Faire les fiches avec Claude » : dossier copié, réponse comparée aux fiches actuelles, détails sans passage correspondant ou explications de Claude rangés dans « à vérifier ». Chaque détail indique sa source (dit, vu, déduit). Rubriques prises et appuis, chapitres, discipline, termes techniques. Correction des fiches à la main (une copie remplace l'original, retour possible). Notes, statuts, révisions et résultats « à tester » suivent le moment de la vidéo quand les fiches changent.
- **2.36.0 — Un lien YouTube suffit.** Ajouter un cours › coller le lien : Gemini regarde la vidéo à partir du lien (rien n'est téléchargé), écrit les fiches, puis revoit chaque séquence seule à 3 images/s pour corriger les secondes et écarter ce qui n'est ni vu ni dit. Analyse en arrière-plan chez Google, reprise à la réouverture de l'app, arrêt propre si le quota gratuit du jour est atteint. Lecture dans le lecteur de Kuzushi (boucle, vitesse, Ajuster) via le lecteur officiel YouTube ; un fichier choisi sur le téléphone prend le relais hors ligne. Clé Gemini dans Profil, gardée hors des sauvegardes. Aussi : rappel « Révision du jour » (app AltStore), stockage marqué persistant, historique de chaque fiche, favoris et fiches récentes de tous les cours.
- **2.35.0 — Ajouter ses cours, gratuitement (phases 2 et 3 sans serveur).** Kit `outils/analyse-cours` : FFmpeg et faster-whisper sur l'ordinateur (ou sous-titres existants), planches d'images à la seconde exacte, zoom 4 images/s sur un passage, consigne pour Claude (ne rien inventer, l'incertain dans `doute`). Dans l'app : import du fichier ou du texte de Claude, contrôle de forme, validation fiche par fiche et point par point, publication dans `prof.courses`, partage des fiches validées (jamais la vidéo), retrait sans perdre notes et révisions. Correctif : la pastille numérotée des fiches était étirée en ovale.
- **2.34.0 — Images automatiques et révision du jour (phase 4).** Chaque fiche reçoit une image tirée de la vidéo du téléphone, au premier geste décrit ; une image vide est refusée et retentée. Révision du jour sur l'écran Aujourd'hui : les fiches étudiées reviennent le lendemain, une question tirée de la fiche, réponse révélée, Difficile (1 j), Moyen (×1,5), Facile (×2,5), 90 j au plus, 3 j au plus pour une fiche à retravailler. Mémorisation affichée sur la fiche. Série comptée en semaines. Données : `prof.vk[...].sr`, `prof.revDays`.
- **2.33.0 — Bibliothèque de grappling, phase 1.** Chaque fiche s'étudie avec son extrait de vidéo au-dessus (début → début de la fiche suivante, réglable), en boucle ou non, vidéo entière, vitesse 0,5× et 0,75×, fiche précédente et suivante. Par fiche : statut (à apprendre, en cours, à retravailler, maîtrisé), connaissance et pratique déclarées, note, favori, image prise depuis la vidéo. Données dans `prof.vk` (clé `vidéo/nom-de-la-fiche`), extraits réglés dans `prof.vseg`, images dans IndexedDB (`kuzushi-videos`, magasin `cap`). Rien d'existant n'est modifié ni effacé.

## Licences

Police Inter sous licence SIL Open Font License 1.1 (voir `fonts/`).

## Tests

Parcours complets sur iPhone simulé, en mode clair et sombre : migration des anciennes données, nouvel utilisateur, salle, tapis, cardio, douleurs, compétition, partage.

```sh
npm install && npx playwright install chromium
npm run serve &   # http://localhost:8791
npm test
```

GitHub Actions les lance à chaque push (`.github/workflows/tests.yml`) et garde les captures 7 jours.
