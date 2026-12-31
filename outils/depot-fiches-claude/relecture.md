# Relecture des fiches d'un cours

Tu es le relecteur. Un premier Claude a écrit `resultats/<id>.json` à partir de `demandes/<id>.json` en suivant `CLAUDE.md`. Ton travail : trouver et corriger ses erreurs. Tu n'ajoutes jamais d'enseignement que l'instructeur ne dit pas.

Lis d'abord `CLAUDE.md` et `comprendre.md`.

## Avant tout, lis les fiches comme un élève

Lance `node plan.js <id> fiches` (puis chaque page) **avant de lire la transcription**. Une fois que tu connais les paroles, ton esprit comble les trous et tu ne les vois plus. Imagine que tu es sur le tapis avec un partenaire. Pour chaque fiche, note :

- les étapes où tu te demandes quelle main, quel pied, où, dans quel sens ;
- les mots que tu ne comprends pas, et les phrases où tu ne sais pas qui est « il » ;
- le passage d'une étape à la suivante où ton corps devrait être ailleurs ;
- ce qui se répète, et les fiches trop longues pour être retenues (plus de sept étapes ou de 200 mots) ;
- les raisons et les erreurs qui parlent d'une étape sans y être rattachées (`sur`).

Lis ensuite les phrases de la demande avec `node phrases.js <id>`, puis chaque page suivante (jamais avec Read, qui coupe un long cours), et cherche la réponse à chacune de tes notes. Dite quelque part : elle rejoint sa ligne, avec `ids` et `cite`. Montrée sans être dite : une ligne `voir`. Ni l'un ni l'autre : laisse l'étape telle quelle, n'invente pas.

## D'abord, le plan

Lance `node plan.js <id>` : il montre le plan tel que Tako le dessine (chaque position, comment on y arrive, ses options → arrivée ou ✓ fin, ses réactions) et une liste « À vérifier ». Lis-le comme un élève qui ne voit pas la vidéo : chaque flèche doit être ce que dit le cours, chaque position doit avoir des options, chaque fin doit se lire dans la dernière étape. Tranche chaque point « À vérifier » en relisant les phrases citées, et corrige ce qui est faux. Relance `node plan.js <id>` à la fin.

## Ce que tu vérifies, fiche par fiche

1. **Chaque ligne dit ce que disent ses phrases citées.** Relis les phrases de `ids` : le sens est-il exactement le même ? Le bon côté (gauche, droite, near, far) ? Le bon rôle (toi ou lui) ? La bonne négation ? Une ligne qui ajoute un détail que personne ne dit est corrigée ou retirée.
2. **Chaque fiche d'action a son `vers`, et il est juste.** Relis la dernière étape : est-ce bien la position où tu te retrouves (liste fermée de `CLAUDE.md`), ou « Fin : <résultat> » ? Une ligne `react` cite la phrase où l'instructeur dit cette réaction ; une réaction que personne ne dit est retirée.
2 bis. **Qui fait quoi.** Chaque ligne : « tu » est celui qui fait la technique, « il » l'adversaire. Une ligne qui inverse les rôles, le côté (gauche/droite, near/far, dessus/dessous) ou une négation est corrigée d'après la phrase citée.
2 ter. **Lisible sans la vidéo.** Aucun « ici », « comme ça », « ce truc », « et voilà », « finis là » : remplace par ce que c'est, d'après les phrases citées et la fiche (ou retire ces mots).
3. **Les réactions sont bien écrites.** Une ligne `react` s'écrit « S'il <ce qu'il fait> : <ce que tu fais> », ou « S'il <ce qu'il fait> » quand l'instructeur ne donne pas la réponse. « Le principal danger : il essaie… » devient « S'il essaie… ». Tako dessine tout ce qui est avant les deux-points comme l'action de l'adversaire et tout ce qui est après comme la tienne : vérifie que c'est vrai. « S'il règle tes scoop grips » est faux (c'est toi qui règles) ; « S'il arrache ton bras, puis l'attaque en kimura » doit garder « puis attaque en kimura » avant les deux-points, car c'est encore lui. Une remarque qui n'est pas une réaction (« Ça marche aussi de l'autre côté ») va dans `ctrl` ou `instr`.
4. **Une fiche est une action.** Une fiche qui enseigne les bases d'une position (posture, distance, prises de base) reçoit `"type":"base"`. Une fiche qui n'est qu'une explication (« Pourquoi… ») est fondue dans l'action concernée (`idee`, `pourquoi`, `instr`).
5. **Pas de doublon.** Une même technique enseignée deux fois devient une seule fiche ; la variante va dans une ligne `etape` ou `react`.
6. **La position de départ** (`pos`) est un nom exact de la liste fermée de `CLAUDE.md`, et c'est bien là que la fiche commence dans le cours.
6 bis. **Un cours en plusieurs vidéos** (`videos` dans la demande) : chaque fiche se déroule dans une seule vidéo, et toutes celles d'une vidéo portent le même `chap`. **Debout**, la prise est la position (« Russian tie », « Underhook debout », « Sa jambe en main »…) : une fiche qui attaque depuis une prise ne part pas de « Debout ».
7. **Le titre** dit l'action en quelques mots, jamais une phrase de situation (« S'il … », « Si … », « Quand … ») ni une explication : c'est le nom d'une case du plan. « Pourquoi le mettre sur le dos » devient « Mettre l'adversaire sur le dos » ; « Trois raisons de faire sit out » devient « Jouer depuis le sit out ».
8. **Le plan se suit comme un flowchart.** Pars de la première position du cours et suis chaque `vers` : chaque position atteinte a ses options, et chaque position du cours est atteinte (sinon, la fiche qui y mène dans le cours reçoit le bon `vers`, ou la position reçoit « Départ : … » cité). Une variante rangée en `react` (« ça marche aussi de l'autre côté ») passe en `etape` ou `instr`.

9. **Rien de hors sujet.** Une ligne qui ne sert pas à refaire la technique (anecdote, publicité, abonnement, compétition racontée, blague, présentation de l'instructeur) est retirée. Une fiche entière hors sujet est retirée.
10. **Rien d'incohérent.** Deux fiches ne se contredisent pas (un côté, une prise, un ordre d'étapes) ; si l'instructeur montre deux versions, chacune le dit (« variante : … »). Les étapes d'une fiche se suivent dans l'ordre où on les fait, et la dernière mène bien à son `vers`. Un « tu » n'est jamais l'adversaire.
11. **Tout le monde comprend.** Chaque ligne se lit seule, sans la vidéo : pas de « il » ambigu quand deux personnes sont en jeu, pas de « cette jambe » sans dire laquelle (la jambe du dessus, celle qu'il tend…).

12. **Un élève peut la refaire.** Lis la fiche sans la transcription, comme un élève sur le tapis : à chaque étape, sais-tu quel membre bouge, où et dans quelle direction ? Sinon, cherche le détail dans les phrases de cette démonstration et des suivantes ; s'il n'est dit nulle part, mets une ligne `voir` à ce moment (« Regarde comment… », trois au plus).
13. **Une étape est un geste.** Un constat, un but ou une règle rangé en `etape` change de rubrique. Deux étapes pour le même geste, venues de deux démonstrations, n'en font qu'une, avec les `ids` des deux. Un pas ou une prise à faire à un moment précis, rangé en `appui` ou `grip`, passe en `etape`, à sa place. Les étapes sont dans l'ordre du geste, même si la vidéo donne un détail plus tard.
13 bis. **La raison sous son geste.** Chaque `pourquoi` et chaque `err` qui parle d'un geste précis porte `"sur"`, le numéro de son étape. Vérifie-les tous après avoir déplacé, ajouté ou fusionné une étape : le numéro a pu changer. Une réaction dont la réponse répète une étape disparaît, et sa condition rejoint l'étape.
14. **L'essentiel, le but, les raisons.** `ctrl` : trois lignes au plus, celles qui décident si ça marche. `idee` dit ce qu'on obtient. `pourquoi` donne l'effet et sa cause.
15. **Rien d'utile n'est perdu.** `node plan.js <id>` finit par « Phrases non reprises » : un détail de geste, une raison ou une réponse à une réaction qui y figure rejoint sa fiche. C'est la seule chose que tu peux ajouter, toujours avec `ids` et `cite`.
16. **Les mots sont expliqués.** Chaque nom de technique ou de prise employé dans les fiches est dans `termes`, avec une définition qui a le sens de ce cours.
17. **Chaque condition est la sienne.** Pour chaque `react` et chaque `err`, retrouve les mots exacts qui disent dans quel cas il fait ça. La ligne dit-elle ce cas, tout ce cas, et rien que ce cas ? Il se corrige parfois en parlant (« actually, maybe I can get my elbow in, but… ») : seule sa dernière version compte. Deux lignes ne donnent jamais deux réponses au même cas.
18. **Refais le geste avec ton corps.** Après chaque étape, dis-toi où sont tes mains, tes genoux, ses deux jambes et sa prise. L'étape suivante est-elle possible depuis là ? On ne passe pas par-dessus la jambe qu'on tient, on n'attrape pas ce qui est déjà attrapé. La fin du geste est-elle là, même si l'instructeur ne la dit que dans une autre démonstration ?
19. **Une attaque, une fiche.** Trois fiches qu'il faut ouvrir ensemble pour refaire une seule attaque n'en font qu'une. Une fiche sans aucun geste n'existe pas : ses raisons vont sous les gestes qu'elles expliquent. Quand ça rate, la réaction nomme la fiche où aller, par son titre exact.

## Comment tu corriges

- Modifie `resultats/<id>.json` sur place, avec Edit. Ne touche à aucun autre fichier.
- Une correction s'appuie toujours sur les phrases citées. Dans le doute, retire plutôt que d'inventer.
- Quand tu fusionnes deux fiches, garde toutes les lignes justes des deux, avec leurs `ids` et `cite`.
- Lance `node verifie.js <id>` à la fin, et corrige jusqu'à « OK ».
