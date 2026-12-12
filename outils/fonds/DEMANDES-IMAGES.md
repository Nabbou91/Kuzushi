# Fonds animés de Tako : les images à faire

Les fonds de Tako partiront de vraies illustrations. Tu les fais faire (Midjourney, DALL·E, Firefly, ou un illustrateur), puis Claude les anime dans l'app : parallaxe quand tu bouges le téléphone, brume qui glisse, lumière qui respire, pétales, lanternes ou bulles par-dessus.

## Ce qu'il faut livrer

**Le minimum : une image par scène.**
- Format portrait, 1440 × 3120 px environ (rapport 9 : 19,5, celui d'un iPhone).
- PNG ou JPEG de bonne qualité.
- Avec une seule image, l'animation se fait par-dessus : brume, lumière, particules, léger mouvement de caméra.

**Le mieux : la même scène en 3 ou 4 calques.**
- Ciel, fond, plan moyen, premier plan, chacun en PNG transparent, même cadrage et même taille.
- Avec des calques, les plans bougent à des vitesses différentes : c'est ce qui donne la profondeur.
- Pour les obtenir : génère l'image entière, puis détoure chaque plan (Photoshop « Sélectionner le sujet », Photoroom, remove.bg, ou le remplissage génératif de Firefly pour recréer le ciel derrière les montagnes).

Dépose les fichiers dans `outils/fonds/<scène>/` (par exemple `outils/fonds/sakura/ciel.png`), ou envoie-les dans la conversation.

## La direction artistique

- **Couleurs de l'app** (celles de la tour Yagura) :
  - bleu de nuit `#121834` et `#1f2852` ;
  - or `#d9a441` et `#f0c56b` ;
  - vermillon `#cf3f2c` ;
  - indigo `#5856d6` et lavande `#93a5ff` ;
  - papier `#eef0f5`.
- **Style** : estampe japonaise moderne, à plat, aux contours nets, avec du grain de papier. Peu de détails dans le ciel, de beaux détails sur le sujet. Pas de photo réaliste, pas de 3D brillante.
- **Composition pour un téléphone** :
  - le milieu de l'écran est couvert par les cartes : le sujet vit dans le tiers haut et le quart bas ;
  - le haut (environ 12 %) reste calme, sous l'heure et la batterie ;
  - pas de texte, pas de signature, pas de cadre.
- **Ton** : cinq scènes sombres (bleu de nuit dominant) et une claire (papier), comme l'app en mode sombre et clair.

## Les demandes, scène par scène

Les demandes sont en anglais : les générateurs d'images les suivent mieux. Pour Midjourney, ajoute `--ar 9:19 --style raw --v 7` à la fin. Avec DALL·E ou Firefly, choisis le format portrait le plus haut.

À éviter dans chaque demande (champ « negative » quand il existe) : `text, letters, watermark, signature, frame, border, photo, 3d render, glossy, people, faces`.

### 1. Encre et brume (scène claire)

> Japanese sumi-e ink wash landscape, tall vertical composition. Layered misty mountain ridges painted in indigo ink fading into pale paper, small pine trees on the nearest ridges, soft drifting mist between the layers. A vermilion sun like a hanko seal in the upper third, a few delicate gold leaf clouds, three tiny birds. Off-white textured washi paper background. Palette: indigo #1f2852, pale paper #eef0f5, vermilion #cf3f2c, gold #d9a441. Calm empty middle area, refined and minimal, museum quality.

Calques : papier et soleil / montagnes lointaines / montagnes proches et pins / brume (à part si possible).

### 2. Lanternes

> Night lantern festival over a still lake, tall vertical composition, modern ukiyo-e print style. Dozens of glowing paper sky lanterns rising in the upper third, warm gold #f0c56b and vermilion #cf3f2c light, soft glow. Deep navy night sky #121834 with faint stars, a low dark hill silhouette on the horizon, the lanterns reflected in the calm water at the bottom. Flat colors, crisp shapes, subtle paper grain, quiet and poetic.

Calques : ciel / colline / lac et reflets / lanternes (à part si possible : Claude les fera monter).

### 3. Tako, la pieuvre

> A majestic octopus in deep ocean water, tall vertical composition, modern Japanese woodblock print style. Vermilion red octopus #cf3f2c with elegant curling tentacles showing rows of pale suckers, golden eyes #f0c56b, positioned in the lower third, tentacles reaching up and outward. Navy blue water #121834 to #1f2852, soft light rays from the surface in lavender #93a5ff, a few bubbles. Detailed, graceful, anatomically convincing, flat colors with fine linework, empty calm space in the middle.

Calques : eau et rayons / pieuvre (détourée) / bulles (Claude peut les faire).

### 4. Bassin aux koï

> Top-down view of a Japanese koi pond at night, tall vertical composition, modern ukiyo-e print style. Three koi fish: a kohaku (white with vermilion patches), a golden ogon, a showa (black, white and red), elegant bodies and translucent flowing fins. A few lily pads, one with a small pink lotus flower. Deep navy water #121834 with soft lavender light ripples #93a5ff. Fish near the top and bottom of the frame, calm empty water in the middle. Flat colors, fine detail, serene.

Calques : eau / nénuphars / chaque koï détouré à part (Claude les fera nager).

### 5. Sakura au crépuscule

> Cherry blossom branch at dusk, tall vertical composition, modern Japanese woodblock print style. A graceful dark sakura branch entering from the top left, covered in detailed five-petal blossoms with notched petals and golden stamens. Sky gradient from navy #121834 at the top through indigo to a warm vermilion and gold glow at the horizon, a pale gold full moon. Layered mountain silhouettes in the lower part, a small vermilion torii gate on a far hill. A few falling petals. Flat colors, crisp shapes, paper texture.

Calques : ciel et lune / montagnes et torii / branche en fleurs (détourée).

### 6. Aurore

> Northern lights over a mountain lake at night, tall vertical composition, modern ukiyo-e print style. Flowing aurora curtains in lavender #93a5ff and indigo #5856d6 with a hint of teal at the base, in the upper half. Snow-capped mountain peaks, a dark line of pine trees on the shore, the aurora softly reflected in the still lake at the bottom. Navy night sky #121834 with stars. Flat colors, elegant shapes, calm and majestic.

Calques : ciel et aurore / montagnes / sapins / lac.

## Après

Envoie une scène dès qu'elle te plaît, sans attendre les six. Claude l'intègre dans l'app, règle le mouvement et la lisibilité des cartes par-dessus en clair et en sombre, puis la met en ligne.
