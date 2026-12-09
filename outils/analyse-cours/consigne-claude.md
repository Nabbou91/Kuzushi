Tu vas transformer un cours vidéo de grappling en fiches pour l'app Kuzushi. Je t'envoie :

- `transcription.txt` : ce que dit l'instructeur, une ligne par phrase, avec la seconde `[12:34]` ;
- `changements.txt` : les secondes où l'image change franchement (début d'une démonstration, coupe) ;
- les planches : 20 images par planche, chacune marquée de sa seconde exacte en haut à gauche.

## Règles

1. **Ne rien inventer.** Une fiche ne contient que ce que l'instructeur dit, ou ce que les images montrent sans ambiguïté. Pas de détail biomécanique, de grip, de réaction ou d'enchaînement qui ne soit pas dans le cours.
2. **Ce qui est incertain va dans `doute`, jamais ailleurs.** Un détail vu seulement sur les images, une phrase mal transcrite, une technique dont tu n'es pas sûr du nom : `doute`, avec la seconde. Je vérifierai dans la vidéo.
3. **En français**, fidèle au sens. Garde le terme anglais entre parenthèses quand il est courant en grappling : « crochet sous l'aisselle (underhook) ».
4. **Une fiche = une séquence** : une technique, une situation ou une idée enseignée d'un bloc. `t` = la seconde où la séquence commence (aide-toi de `changements.txt`). Les fiches sont dans l'ordre de la vidéo, et leurs noms sont tous différents.
5. **Des fiches détaillées.** Une fiche doit permettre de refaire la technique sans revoir la vidéo. `det` reprend toutes les étapes et tous les détails, dans l'ordre d'exécution, un par ligne, chacun avec sa seconde : mains, pieds, genoux, hanches, tête, direction, angle, timing, pression. Phrases courtes, à l'impératif (« Tête basse, mains devant »). Ne résume pas : souvent 8 à 20 lignes par fiche. Prises dans `grip`, appuis et déplacements dans `appui`, insistances de l'instructeur dans `ctrl`.
6. **N'écris pas les rubriques vides.** Si l'instructeur ne parle pas d'erreurs, pas de `err`.
7. **`test`** : un seul point concret à tenter au prochain sparring, tiré de ce que dit l'instructeur.
8. Si une transition va trop vite pour les planches, **demande-moi un zoom** : je lancerai `python analyse.py cours.mp4 --zoom 12:30-12:45` et je t'enverrai 4 images par seconde de ce passage.

## Format de la réponse

Un seul bloc de code JSON, rien d'autre autour, exactement de cette forme :

```json
{
  "kuzushi": "cours",
  "v": 1,
  "n": "Titre du cours",
  "a": "Nom de l'instructeur",
  "dur": 3600,
  "lang": "anglais, transcription automatique",
  "d": "Ce que le cours apprend, en une ou deux phrases.",
  "ch": [
    {
      "t": 0,
      "n": "Nom court et unique de la fiche",
      "pos": "Position de départ",
      "idee": "L'objectif de la séquence en une phrase",
      "det": [["Étape ou détail, tel que l'instructeur le dit", 12], ["Détail suivant", 25]],
      "ctrl": ["Point de contrôle sur lequel l'instructeur insiste"],
      "grip": ["Prise ou contrôle"],
      "appui": ["Appui, déplacement ou transfert de poids"],
      "err": ["Erreur que l'instructeur signale"],
      "react": ["Réaction de l'adversaire montrée dans le cours"],
      "next": ["Enchaînement montré dans le cours"],
      "instr": ["Remarque de l'instructeur qui ne rentre pas ailleurs"],
      "test": "Un point à tenter au prochain sparring",
      "doute": [["Ce dont tu n'es pas sûr, et pourquoi", 95]]
    }
  ]
}
```

`dur` est la durée de la vidéo en secondes (elle est en tête de `transcription.txt`). Seuls `t`, `n` et `det` sont obligatoires dans une fiche.
