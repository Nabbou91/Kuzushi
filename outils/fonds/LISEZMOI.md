# Fonds de Tako

Les onze fonds de Tako (2.94.0) sont des illustrations existantes, style anime, portrait, trouvées sur le web. Elles sont livrées telles quelles, sans animation, dans `fonds/`, sous forme de JPEG à leur qualité d'origine.

Les originaux sont aussi gardés sur le disque, dans `outils/fonds/candidats/` (non versionné).

## Fichiers livrés (`fonds/`)

| Scène | Fichier | Taille | Image d'origine |
|-------|---------|--------|-----------------|
| `toit` | `toit.jpg` | 2600×5632 | `candidats/01-toit-ville.jpg` |
| `cerisiers` | `cerisiers.jpg` | 2308×4096 | `candidats/04-cerisiers-ville.jpg` |
| `fenetre` | `fenetre.jpg` | 2160×3858 | `candidats/05-fenetre-ville-lune.jpg` |
| `montagne` | `montagne.jpg` | 2208×3903 | `candidats/06-montagne-etoilee.jpg` |
| `chat` | `chat.jpg` | 2208×3924 | `candidats/07-chat-etoiles.jpg` |
| `cote` | `cote.jpg` | 2208×3924 | `candidats/10-cote-cerisiers.jpg` |
| `lune` | `lune.jpg` | 2208×4416 | `candidats/11-ville-lunaire.jpg` |
| `ruelle` | `ruelle.jpg` | 2208×3939 | `candidats/12-rue-sunset.jpg` |
| `sakura` | `sakura.jpg` | 2208×3924 | `candidats/13-sakura-sunset.jpg` |
| `gare` | `gare.jpg` | 2208×4416 | `candidats/14-gare-sunset.jpg` |
| `neon` | `neon.jpg` | 1080×1920 | `candidats/15-chat-neon.jpg` |

Chaque image est copiée telle quelle depuis `candidats/` (aucune retouche, aucune compression). Le service worker les garde dans le cache `tako-fonds-3` une fois choisies.

## Les fonds Frieren (2.109.0)

Neuf décors de fantasy paisible dans l'esprit de Frieren, générés avec Gemini à partir d'un prompt qui impose :
- un ciel bleu nuit uni dans les 15 % du haut, où s'écrivent les titres ;
- le sujet entre 55 et 90 % de la hauteur, là où les pages laissent voir le fond ;
- les couleurs de l'app : bleu nuit, indigo, bleu-vert, petites lumières ambrées.

Gemini les a rendus en 672×1454 (756×1344 pour le phare, recadré au centre). Ils sont agrandis en 1170×2532 (Lanczos, léger renforcement de netteté) et enregistrés en JPEG qualité 88. Les originaux sont dans `candidats/frieren/` (non versionné).

| Scène | Fichier | Image d'origine |
|-------|---------|-----------------|
| `village` | `village.jpg` | `candidats/frieren/01_village_vallee_nuit.png` |
| `ponton` | `ponton.jpg` | `candidats/frieren/02_ponton_lac_barque.png` |
| `ruines` | `ruines.jpg` | `candidats/frieren/03_ruines_tour_mage.png` |
| `foret` | `foret.jpg` | `candidats/frieren/04_sentier_foret_panneau.png` |
| `hameau` | `hameau.jpg` | `candidats/frieren/05_hameau_montagne_neige.png` |
| `fleurs` | `fleurs.jpg` | `candidats/frieren/06_champ_fleurs_bleues_chateau.png` |
| `pont` | `pont.jpg` | `candidats/frieren/07_vieux_pont_pierre_riviere.png` |
| `feu` | `feu.jpg` | `candidats/frieren/08_colline_arbre_feu_camp.png` |
| `phare` | `phare.jpg` | `candidats/frieren/09_falaise_phare_mer.png` |
