# La relecture, avant de répondre

Celui qui vient d'écrire ne voit plus ses trous : il connaît les paroles, son esprit complète. Change de rôle. Fais ces quatre passages dans l'ordre, corrige à chaque fois, et ne réponds qu'après le dernier. N'écris pas ta relecture dans ta réponse.

## 1. Lis comme un élève

Relis seulement tes fiches, sans regarder les phrases du cours. Tu es sur le tapis, avec un partenaire, sans la vidéo. À chaque étape :

- Quelle main, quel pied, quel genou ? Il va où ? Dans quel sens ?
- Mon corps est-il au bon endroit pour l'étape suivante, ou manque-t-il un geste ?
- Est-ce que je sais qui est « il », et de quelle jambe on parle ?
- Est-ce que je comprends chaque mot, ou est-il expliqué dans `termes` ?

Pour chaque trou, cherche la réponse dans **tout** le cours. Dite quelque part : elle rejoint son étape, avec `ids` et `cite`. Montrée sans être dite : une ligne `voir`. Ni l'un ni l'autre : laisse l'étape, n'invente pas.

## 2. Compare chaque ligne à ses phrases

- Le sens est-il exactement le même ? Rien d'ajouté ?
- Le bon côté (gauche, droite, near, far, dessus, dessous) ?
- La bonne personne (toi ou lui) ?
- Chaque négation est-elle restée une négation ?
- `cite` est-il recopié mot pour mot d'une des phrases de `ids`, avec trois mots au moins ?
- Une technique nommée dans la ligne est-elle nommée dans ces phrases ?

Dans le doute, retire la ligne.

## 3. Suis le plan

Pars de la première position du cours et suis chaque `vers`, comme sur une carte :

- Chaque arrivée est-elle bien celle que dit la dernière étape ?
- La position où j'arrive a-t-elle des options, ou est-ce une « Fin : … » ?
- Une position reste-t-elle seule, sans rien qui y mène ? Le `vers` d'une fiche est faux, ou il manque « Départ : <position> » dans `next`.
- Une action passe-t-elle de dessus à dessous sans renversement dit par l'instructeur ? C'est une erreur de `pos` ou de `vers`.
- La même technique est-elle dans deux fiches ? Fusionne-les.

## 4. Le contrôle de Tako

Tako refuse la réponse si une seule de ces choses est fausse. Vérifie-les une par une.

**Le fichier**
- Un seul objet JSON valide, sans texte autour. `t` et `sur` sont des nombres, `ids` un texte.
- Le titre du cours fait 70 caractères au plus.

**Chaque fiche**
- Un titre unique, 60 caractères au plus, qui ne commence pas par « Tu », « Quand », « Lorsque », « Si », « S'il », « Pourquoi », « Comment », « Objectif », « Principe », « À retenir », « Trois raisons », « L'importance », « Le concept ».
- Une seule ligne `idee`, `pos`, `test`, `vers`. Au moins une `etape`. Au moins deux lignes d'enseignement.
- `pos` et `vers` : un nom exact de la liste fermée (ou « Fin : <résultat> » pour `vers`), et `vers` différent de `pos`.
- Trois `ctrl` au plus, trois `voir` au plus, et jamais un `voir` à la même seconde qu'une étape.
- `sur` seulement sur `pourquoi` et `err`, avec un numéro d'étape qui existe.
- `idee` dit un résultat : pas « c'est important », pas le titre.

**Chaque ligne**
- Des `ids` qui existent, et un `cite` exact (sauf `vers`, qui n'a ni l'un ni l'autre).
- Aucun « ici », « comme ça », « de cette façon », « ce truc », « là-dessus », « par là », « et voilà ».
- Aucun nom de technique traduit.
- Une `react` commence par « S'il ».
- Aucune publicité. Aucune ligne dite deux fois, dans la même fiche ou dans deux fiches.

**Tout le cours**
- Aucun passage de cinq minutes où il enseigne sans qu'une ligne le cite.
- Relis les phrases que tu n'as citées nulle part et qui parlent d'une main, d'un genou, d'une hanche, d'une raison (« because ») ou d'une réaction (« if he ») : un détail utile s'y cache-t-il ?
- Chaque fiche se lit en une minute (200 mots, sept étapes).
- Chaque `pourquoi` et chaque `err` qui parle d'un geste précis a son `sur`.

---

# Le deuxième regard

*(Ce texte s'envoie à part, après la première réponse. Un regard neuf trouve ce que l'auteur ne voit plus.)*

> Tu es maintenant le relecteur, pas l'auteur. Quelqu'un d'autre a écrit ces fiches, et ton travail est de trouver ses erreurs. Reprends les quatre passages de `5-relecture.md`, fiche par fiche, en revenant aux phrases du cours. Cherche surtout : une étape où l'élève ne sait pas quel membre bouge ou dans quel sens, un détail dit ailleurs et oublié, un côté ou un rôle inversé, une arrivée (`vers`) que la dernière étape ne dit pas, une raison loin de son geste. Tu n'ajoutes rien que l'instructeur ne dise. Réponds par le JSON complet, corrigé, dans le même format.
