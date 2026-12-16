# Fonds animés de Tako

Les onze fonds de Tako (2.93.1) sont des illustrations existantes, style anime, portrait, trouvées sur le web. Cinq ont été animées en boucle par une IA hébergée gratuite (Wan 2.2 sur Hugging Face, Vider.ai), les six autres par une animation locale légère (particules, étoiles, nuages, lueurs), car les services gratuits étaient saturés. Toutes sont livrées en WebP animé.

Les images de départ restent sur le disque, dans `outils/fonds/candidats/` (16 Mo, non versionnées) ; seuls les fonds livrés sont dans le dépôt.

## Fichiers livrés (`fonds/`)

| Scène | WebP animé | Vignette fixe | Image de départ | Animation |
|-------|------------|---------------|-----------------|-----------|
| `toit` | `toit.webp` | `toit.jpg` | `candidats/01-toit-ville.jpg` | Wan 2.2 14B (Upsampler, Hugging Face) |
| `cerisiers` | `cerisiers.webp` | `cerisiers.jpg` | `candidats/04-cerisiers-ville.jpg` | Wan 2.2 14B (Upsampler, Hugging Face) |
| `fenetre` | `fenetre.webp` | `fenetre.jpg` | `candidats/05-fenetre-ville-lune.jpg` | Wan 2.2 14B (Upsampler, Hugging Face) |
| `montagne` | `montagne.webp` | `montagne.jpg` | `candidats/06-montagne-etoilee.jpg` | Vider.ai (gratuit, sans compte) |
| `chat` | `chat.webp` | `chat.jpg` | `candidats/07-chat-etoiles.jpg` | Vider.ai |
| `cote` | `cote.webp` | `cote.jpg` | `candidats/10-cote-cerisiers.jpg` | Animation locale légère (pétales, nuages) |
| `lune` | `lune.webp` | `lune.jpg` | `candidats/11-ville-lunaire.jpg` | Animation locale légère (étoiles, nuages) |
| `ruelle` | `ruelle.webp` | `ruelle.jpg` | `candidats/12-rue-sunset.jpg` | Animation locale légère (feuilles, lueurs) |
| `sakura` | `sakura.webp` | `sakura.jpg` | `candidats/13-sakura-sunset.jpg` | Animation locale légère (pétales, nuages) |
| `gare` | `gare.webp` | `gare.jpg` | `candidats/14-gare-sunset.jpg` | Animation locale légère (feuilles, lueurs) |
| `neon` | `neon.webp` | `neon.jpg` | `candidats/15-chat-neon.jpg` | Animation locale légère (lueurs néon) |

- **WebP animé** : 720 px de large, 12 images par seconde, qualité 78, boucle infinie, environ 1,3 à 2,3 Mo.
- **Vignette fixe** : première image du WebP, 540 px de large, JPEG qualité 80. C'est elle qui s'affiche dans le choix du fond et quand « Réduire les animations » est actif.
- Les clips Vider.ai portent une marque « Free AI Preview » en bas : elle est recadrée (bas de l'image retiré) avant l'encodage.
- Les six animations locales (cote, lune, ruelle, sakura, gare, neon) gardent l'image fixe et ajoutent par-dessus des pétales ou des feuilles qui tombent, des étoiles qui scintillent, un voile de nuages qui glisse et des lueurs qui respirent ; l'image ne bouge pas, ce qui garde chaque fichier léger.

## Comment les refaire

1. Prendre l'image de départ dans `candidats/`.
2. L'envoyer sur un générateur image → vidéo gratuit (Wan 2.2 sur Hugging Face, Vider.ai) avec ce prompt :
   `Subtle looping motion. <mouvement doux de la scène>. No camera movement, no people, no new objects, keep the scene identical.`
3. Convertir le MP4 en WebP animé (ezgif.com, outil vidéo → WebP) : 480 px de large, 12 images par seconde, qualité 70, boucle infinie.
4. Recadrer la marque éventuelle en bas, agrandir à 720 px de large (Lanczos + léger renfort de netteté), enregistrer en WebP qualité 78, puis la vignette fixe (première image, 540 px de large, JPEG qualité 80).
5. Copier les deux fichiers dans `fonds/` sous le nom de la scène (tableau ci-dessus).
