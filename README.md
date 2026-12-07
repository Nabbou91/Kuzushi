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
| `screens.js` | Les écrans |
| `app.js` | Actions, minuteurs, Apple Watch, démarrage |
| `sw.js` | Service worker : cache hors ligne et mises à jour |
| `manifest.webmanifest` | Nom, icônes, mode plein écran |
| `icons/`, `splash/`, `fonts/` | Icônes, écrans de lancement, polices locales |

## Mettre en ligne une nouvelle version

1. Modifier les fichiers.
2. Changer `VERSION` dans `sw.js` (et dans `core.js` pour l'affichage).
3. Pousser sur `main`. L'app propose « Recharger » au prochain lancement.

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
