# Kuzushi

Carnet d'entraînement pour iPhone : salle, tapis (grappling, JJB) et cardio.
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
| `app.js` | Toute l'app : programme, moteur de charge, écrans |
| `sw.js` | Service worker : cache hors ligne et mises à jour |
| `manifest.webmanifest` | Nom, icônes, mode plein écran |
| `icons/`, `splash/`, `fonts/` | Icônes, écrans de lancement, polices locales |

## Mettre en ligne une nouvelle version

1. Modifier les fichiers.
2. Changer `VERSION` dans `sw.js` (et dans `app.js` pour l'affichage).
3. Pousser sur `main`. L'app propose « Recharger » au prochain lancement.

## Licences

Police Inter sous licence SIL Open Font License 1.1 (voir `fonts/`).
