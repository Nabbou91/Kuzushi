# Fonds de Tako

Depuis 2.111.0, Tako n'a plus que deux fonds animés : des illustrations de Pixabay, en vidéo muette qui boucle.
- Licence Pixabay : usage gratuit dans une app, sans citer l'auteur ; interdit de les revendre ou de les redistribuer seules (par exemple dans une app de fonds d'écran).
- Les fonds d'avant sont retirés : les onze illustrations de 2.94 et les neuf fonds Frieren faits avec Gemini (2.109). Celui qui en avait choisi un passe sur un fond animé (`BG_OLD` dans `bg.js`). Leurs originaux restent dans `candidats/` (non versionné).

| Scène | Fichiers | Vidéo | Source |
|-------|----------|-------|--------|
| `lanterne` | `lanterne.mp4`, `lanterne.jpg` | 1440×2560, 25 s, 10,8 Mo (version « medium » de Pixabay) | https://pixabay.com/videos/winter-snow-mountain-forest-night-217925/ |
| `fenetrelune` | `fenetrelune.mp4`, `fenetrelune.jpg` | 1080×1920, 10 s, 3,7 Mo | https://pixabay.com/videos/crescent-moon-moonlight-winter-snow-126924/ |

Le `.jpg` est la première image de la vidéo. Il s'affiche tant que la vidéo n'a pas démarré : mode économie d'énergie de l'iPhone (Safari n'y lance aucune vidéo), « Réduire les animations », hors ligne avant le premier chargement. Tako lit aussi ses pixels pour la couleur de la barre d'état.

Le service worker garde la vidéo entière dans le cache `tako-fonds-N` et répond aux demandes par morceaux de Safari (en-tête `Range`, réponse 206) : sans ça, Safari refuse de lire une vidéo servie depuis le cache.
