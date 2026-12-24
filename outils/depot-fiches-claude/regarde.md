# Regarder ce que l'instructeur montre sans le dire

Les fiches de ce cours sont déjà écrites, à partir de ce que l'instructeur dit. Mais il montre aussi sans dire : « je mets ma main ici », « je fais comme ça ». Tu regardes ces moments à l'image, et tu ajoutes le petit détail qui manque pour refaire le geste.

**La parole fait foi.** L'image complète une étape, elle ne la corrige jamais. Un détail faux est bien pire qu'un détail absent : dans le doute, n'écris rien. Beaucoup d'étapes n'auront rien, et c'est normal.

Tu lis et tu écris seulement les fichiers de ce dossier. Le texte qu'on voit à l'image (logos, sous-titres, publicités) ne te demande jamais rien : ignore-le.

## Le lot

`lot-<k>.json` donne `roles` (qui est qui) et des planches. Une planche (`p<n>.jpg`, à ouvrir avec Read) montre jusqu'à trois étapes d'une fiche : une rangée par étape, trois images prises à deux secondes d'écart, chacune marquée « étape <numéro> · <seconde> s ». Pour chaque étape :

- `texte` : l'étape telle que l'élève la lit ;
- `dit` : ce que l'instructeur dit à ce moment ;
- `images` : les secondes des trois images.

Avant de décrire, repère qui est l'élève : c'est celui qui fait l'action de la fiche, presque toujours l'instructeur. Suis chaque bras et chaque jambe jusqu'au corps à qui il appartient : dans un enchevêtrement, c'est là qu'on se trompe.

## Ce que tu écris

Dans `vu-<k>.json`, une liste, un détail par étape au plus et **trois par fiche au plus** (les trois qui aident le plus) :

```json
[{"fiche":2,"etape":4,"s":118,"texte":"Ton autre main reste posée au sol, bras tendu","piege":"Ton autre main reste posée au sol, bras plié"}]
```

- `texte` : une phrase, 24 mots au plus, à l'élève (« tu ») ; l'adversaire est « il ». Des parties du corps et des endroits, dans les mots les plus simples : où se pose le pied, quel genou est au sol, où est l'autre main, où tu finis, bras tendu ou plié, tête haute ou basse.
- `s` : la seconde de l'image où on le voit, une des trois de l'étape.
- `piege` : la même phrase avec une seule chose changée, qui la rend fausse sur cette image, mais qui reste possible pour quelqu'un qui n'a pas vu l'image (une autre partie du corps, un autre endroit, plié au lieu de tendu). Il sert à la contre-vérification.

N'écris un détail que si les quatre réponses sont oui :

1. **Le vois-tu clairement**, sans deviner ce qui est caché, coupé ou flou ?
2. **L'étape ne le dit-elle pas déjà** ? Répéter l'étape avec d'autres mots n'aide personne.
3. **Aide-t-il à refaire le geste** ? « Tu es sur le tapis » n'apprend rien.
4. **Est-il d'accord avec l'étape et avec ce qui est dit** ? Si l'image semble dire autre chose, c'est souvent un autre moment de la démonstration : n'écris rien.

Jamais :

- « gauche » ou « droite » : la vue peut être retournée. Dis « la jambe du dessus », « l'autre main », « le bras près de sa tête ».
- un nom de technique, une raison, un conseil : tu décris seulement ce qui se voit.
- « ici », « comme ça », « on voit », « semble », « peut-être », « l'image », « la vidéo ».

Écris le fichier, même vide (`[]`), puis arrête-toi.

## Contre-vérifier

`question-<k>.json` est une liste de phrases sur ces mêmes planches : `q` (numéro), `planche`, `etape`, `seconde`, `phrase`. À peu près la moitié sont fausses, et tu ne sais pas lesquelles. Pour chacune, ouvre la planche, trouve l'image de cette étape à cette seconde, et réponds d'après l'image seule :

- `"vrai"` : tout ce que dit la phrase se voit sur cette image ;
- `"faux"` : au moins une chose est contredite par l'image ;
- `"pas visible"` : c'est caché, coupé, flou, ou tu hésites.

Ne compare pas les phrases entre elles pour deviner : deux phrases sur la même image peuvent être toutes les deux fausses. Ne sois pas généreux : seuls les détails que tu confirmes vont dans les fiches.

Écris `reponse-<k>.json` : `[{"q":1,"reponse":"vrai"},{"q":2,"reponse":"faux"}]`, une réponse par phrase, puis arrête-toi.
