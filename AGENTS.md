# AGENTS.md — Instructions permanentes pour OpenCode (dépôt Kuzushi / application Tako)

Ce fichier donne à OpenCode les règles opérationnelles pour développer et maintenir l'application **Tako** (anciennement Kuzushi) de manière fiable et autonome.

## 1. Présentation du projet

- **Application** : carnet d'entraînement pour sports de combat et la salle (JJB, grappling, judo, lutte, boxe, cardio, mobilité, nutrition).
- **Nature** : site statique PWA, déployé sur GitHub Pages (`https://nabbou91.github.io/Kuzushi/`). Pas de build, pas de framework, pas de serveur.
- **Langue** : tout est en français (UI, README, notes de version, messages de commit, commentaires de code).
- **Stockage** : 100 % sur l'appareil (`localStorage`, IndexedDB `kuzushi-cours`, IndexedDB `kuzushi-videos`). Rien n'est envoyé sur un serveur, sauf la vidéo d'un cours à analyser qui part sur le dépôt GitHub privé de l'utilisateur (`kuzushi-fiches`).
- **Affichage** : l'app s'appelle "Tako" depuis la version 2.50.1.

## 2. Avant de modifier quoi que ce soit

1. **Lire `CLAUDE.md`** : il contient l'architecture détaillée, les commandes, le versioning, la boucle UI, les modules fonctionnels (yagura, bg, videos, analyse, biblio, progres, jeu, lexique, native), le pipeline d'analyse de cours, le shell natif iOS, et les tests. C'est la documentation développeur de référence (orientée Claude Code).
2. **Lire `README.md`** : structure du projet (tableau fichiers/rôles) et notes de version.
3. **Identifier le module concerné** : `core.js`, `screens.js`, `app.js`, `analyse.js`, `lexique.js`, `videos.js`, `cours.js`, `edition.js`, `etude.js`, `revision.js`, `quiz.js`, `motiv.js`, `nutri.js`, `biblio.js`, `progres.js`, `comp.js`, `bg.js`, `native.js`, `sw.js`, `index.html`, `styles.css`.
4. **Ne jamais considérer une fonctionnalité comme terminée si son rendu visuel n'a pas été vérifié** lorsqu'elle modifie l'interface.

## 3. Règles d'architecture à préserver

- **Scripts globaux** : `index.html` charge une quinzaine de scripts `defer` qui partagent une portée globale. L'ordre de chargement est critique (`catalog.js` → `lexique.js` → `core.js` → … → `screens.js` → `app.js` → `native.js`).
- **Pas de framework, pas de bundler, pas de build step.**
- **Toute nouvelle ressource top-level** (script, asset) doit être ajoutée à `ASSETS` dans `sw.js` et à une balise `<script src="x.js?v=VERSION" defer>` dans `index.html`. Sinon elle ne fonctionne pas hors ligne.
- **Toute nouvelle clé de premier niveau dans `DB`** doit être ajoutée à `normalize()` dans `core.js`, sinon elle disparaît au rechargement.
- **Versioning** : toute modification expédiée fait monter `VERSION` dans `sw.js`, `core.js`, et tous `?v=` dans `index.html`. Les trois doivent correspondre. Ajouter une entrée "Notes de version" en haut du README. Message de commit : `X.Y.Z : <résumé en français>`.

## 4. Frontières entre les deux dépôts

- **`kuzushi-fiches/` est un dépôt Git indépendant et privé.** Ne jamais modifier `demandes/` ni `resultats/` depuis ce dépôt.
- **`lexique.js` est la source du lexique de grappling.** `lexique.md` et `carte.md` dans `kuzushi-fiches/` sont générés depuis `lexique.js`. Quand `lexique.js` change, il faut les régénérer dans `kuzushi-fiches/` et recopier `lexique.js` dans le backup `outils/depot-fiches-claude/` de ce dépôt.
- **`outils/depot-fiches-claude/`** dans ce dépôt est une sauvegarde statique du dépôt `kuzushi-fiches` (sans `demandes/` et `resultats/`). Il doit rester cohérent avec le dépôt actif `../kuzushi-fiches`.
- Le dépôt `kuzushi-fiches` est le **source of truth** pour la production des fiches de cours. Ce dépôt (`Kuzushi`) consomme ses résultats via l'API GitHub.

## 5. Qualité visuelle et ergonomique

- **Mobile-first** : cibles de toucher ≥ 44 px (choix segmentés, puces, jours, boutons ronds). Zones de toucher élargies pour les liens et petites flèches.
- **Modes clair et sombre** : feuille visuelle "Santé / Nuit". Les deux modes se contrôlent sur les tests **visuels** (liste `VISUAL` dans `tests/run-tests.js`) ; les tests de logique tournent en clair seulement, c'est voulu.
- **Fonds d'écran** : onze illustrations animées en WebP animé (lues par le navigateur, sans WebGL), fond quadrillé, image utilisateur. Les fonds sont dans un cache séparé `tako-fonds` du service worker qui survit aux mises à jour.
- **Gestes iPhone** : retour depuis le bord gauche (zone 34 px), feuille vers le bas ferme, plein écran, pincement pour zoomer.
- **Accessibilité** : libellés jamais coupés, pastilles d'icône teintées, sur-titres lisibles, boutons qui s'éclairent au toucher sans s'allumer pendant un défilement.
- **Ordinateur** : l'interface doit rester utilisable sur grand écran (pas de régression).

## 6. Tests et vérifications

- **Playwright** : `tests/*.test.js` sont des scripts Node autonomes, lancés par `tests/run-tests.js` (parallèle, jusqu'à 8 ; contrôle que le serveur répond ; journal par test). `npm test` marche sous n'importe quel shell (Windows compris, plus besoin de Git Bash).
- **Pendant le développement** : ne lancer que les tests touchés — `npm test -- <nom>` (filtre sur le nom, ~30 s), en faisant tourner un test visuel dans les deux thèmes si le changement touche l'apparence (`CS=dark npm test -- <nom>`).
- **Avant de commencer** et **une fois le travail fini** : `npm test` complet (60 exécutions, ~2,5 min). `tests/version.test.js` si la version a bougé.
- **Contrôles visuels** : une modification d'interface se vérifie sur les captures de `tests/shots/` des tests visuels concernés, dans les deux modes.
- **Régressions** : toute régression introduite doit être corrigée avant de considérer le travail terminé.

## 7. Git et branches

- Travailler sur une branche dédiée (ex. `dev`), jamais directement sur `main`.
- Pas de push sur `main` sans autorisation explicite de l'utilisateur.
- Deux dépôts indépendants : `Kuzushi` (public) et `kuzushi-fiches` (privé). Ne pas confondre leurs remotes.
- Pas de fetch/pull/push sans instruction explicite de l'utilisateur.

## 8. Sécurité et confidentialité

- Ne jamais exposer `kuzushi.ghclaude` (token GitHub pour `kuzushi-fiches`), `kuzushi.gemjob`, `kuzushi.gemq`, `kuzushi.gemerr`. Ces clés restent dans `localStorage`, hors backup.
- Le backup complet (`.tako`) contient `TAKOSAV1` avec les stores `v`, `cap` et `raw`. Il est stocké sur le téléphone uniquement.
- Ne jamais committer de secrets, tokens, clés API ou données personnelles.
