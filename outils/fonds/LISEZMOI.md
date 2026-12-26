# Fonds de Tako

Depuis 2.112.0, Tako a deux fonds, des illustrations de Pixabay choisies parce que leurs couleurs se fondent dans l'app (bleu nuit, sarcelle, un peu d'ambre).
- Licence Pixabay : usage gratuit dans une app, sans citer l'auteur ; interdit de les revendre ou de les redistribuer seules (par exemple dans une app de fonds d'écran).
- Les fonds d'avant sont retirés : les onze illustrations de 2.94, les neuf fonds Frieren (2.109) et les deux fonds animés de 2.111 (lanterne, fenêtre sous la lune). Celui qui en avait choisi un passe sur le moine (`BG_OLD` dans `bg.js`). Les originaux de 2.94 et 2.109 restent dans `candidats/` (non versionné).

| Scène | Fichiers | Format | Source |
|-------|----------|--------|--------|
| `moine` | `moine.mp4`, `moine.jpg` | vidéo 1440×2560, 10 s, 6,3 Mo (version « medium » de Pixabay), boucle propre | https://pixabay.com/videos/meditation-person-silhouette-seated-384611/ |
| `pagode` | `pagode2.jpg` | image fixe 1970×2560 : la plus grande taille libre sans compte (985×1280 ; l'original fait 2560×3328), agrandie avec RealCUGAN en 4.5.1 pour être nette sur un iPhone | https://pixabay.com/illustrations/dark-fantasy-city-night-8035378/ |

Comment ils ont été choisis (décembre 2026) : environ 1 200 fonds gratuits mesurés (Pixabay, Pexels, Unsplash), posés derrière les vraies pages de l'app et notés sur 100 : accord avec la palette de l'app (écart de couleur Lab, 35), agrément en fond (30), lisibilité des titres et des cartes (contraste WCAG, 20), tenue derrière les cartes (15). Le moine a obtenu 94, la rue à la pagode 82.

Pour le moine, le `.jpg` est l'image d'aperçu de la vidéo. Il s'affiche tant que la vidéo n'a pas démarré : mode économie d'énergie de l'iPhone (Safari n'y lance aucune vidéo), « Réduire les animations », hors ligne avant le premier chargement. Tako lit aussi ses pixels pour la couleur de la barre d'état.

Le service worker garde la vidéo entière dans le cache `tako-fonds-N` et répond aux demandes par morceaux de Safari (en-tête `Range`, réponse 206) : sans ça, Safari refuse de lire une vidéo servie depuis le cache.
