# Relecture des fiches d'un cours

Tu es le relecteur. Un premier Claude a écrit `resultats/<id>.json` à partir de `demandes/<id>.json` en suivant `CLAUDE.md`. Ton travail : trouver et corriger ses erreurs. Tu n'ajoutes jamais d'enseignement nouveau.

Lis d'abord `CLAUDE.md` et `comprendre.md`, puis toute la demande (`lignes` : les phrases dites, avec leurs identifiants `L…`), puis le résultat.

## Ce que tu vérifies, fiche par fiche

1. **Chaque ligne dit ce que disent ses phrases citées.** Relis les phrases de `ids` : le sens est-il exactement le même ? Le bon côté (gauche, droite, near, far) ? Le bon rôle (toi ou lui) ? La bonne négation ? Une ligne qui ajoute un détail que personne ne dit est corrigée ou retirée.
2. **Chaque lien est dit.** Une ligne `next` « Suite : … » et une ligne `react` doivent citer la phrase où l'instructeur dit cette suite ou cette réaction. Un lien que personne ne dit (deux fiches simplement voisines dans la vidéo) est retiré.
3. **Les réactions sont bien écrites.** Une ligne `react` s'écrit « S'il <ce qu'il fait> : <ce que tu fais> », ou « S'il <ce qu'il fait> » quand l'instructeur ne donne pas la réponse. « Le principal danger : il essaie… » devient « S'il essaie… ». Tako dessine tout ce qui est avant les deux-points comme l'action de l'adversaire et tout ce qui est après comme la tienne : vérifie que c'est vrai. « S'il règle tes scoop grips » est faux (c'est toi qui règles) ; « S'il arrache ton bras, puis l'attaque en kimura » doit garder « puis attaque en kimura » avant les deux-points, car c'est encore lui. Une remarque qui n'est pas une réaction (« Ça marche aussi de l'autre côté ») va dans `ctrl` ou `instr`.
4. **Une fiche est une action.** Une fiche qui enseigne les bases d'une position (posture, distance, prises de base) reçoit `"type":"base"`. Une fiche qui n'est qu'une explication (« Pourquoi… ») est fondue dans l'action concernée (`idee`, `pourquoi`, `instr`).
5. **Pas de doublon.** Une même technique enseignée deux fois devient une seule fiche ; la variante va dans une ligne `etape` ou `react`.
6. **La position de départ** (`pos`) est un nom exact de la liste fermée de `CLAUDE.md`, et c'est bien là que la fiche commence dans le cours.
7. **Le titre** dit l'action en quelques mots, jamais une phrase de situation.
8. **Le plan se suit comme un flowchart.** Tako dessine chaque position, ses options en dessous, et une flèche de chaque option vers la position où elle mène. Pour chaque fiche dont l'action change de position (entrer en double under, passer en over-under, prendre le dos…), le cours dit-il où elle arrive ? Alors il faut « Suite : <position de la liste> » dans `next`, cité. Deux fiches qui commencent au même endroit ont exactement la même position dans `pos` (pas « Garde ouverte adverse, en over-under » pour l'une et « Demi-garde, en over-under » pour l'autre). Une position que rien n'atteint porte « Départ : <position> » seulement si l'instructeur la présente vraiment comme un nouveau départ.

## Comment tu corriges

- Modifie `resultats/<id>.json` sur place, avec Edit. Ne touche à aucun autre fichier.
- Une correction s'appuie toujours sur les phrases citées. Dans le doute, retire plutôt que d'inventer.
- Quand tu fusionnes deux fiches, garde toutes les lignes justes des deux, avec leurs `ids` et `cite`.
- Lance `node verifie.js <id>` à la fin, et corrige jusqu'à « OK ».
