# Le kit de l'IA d'un ami

Tout ce que le Claude du dépôt sait pour écrire de bonnes fiches, réuni pour une IA qui n'a ni dépôt ni outils (ChatGPT gratuit, Gemini avec une clé…).

## Ce que l'app envoie (`ia.js` de Kuzushi, depuis la 4.12)

| Fichier | Ce que c'est |
|---|---|
| `court.md` | le guide envoyé avec chaque passage : les règles, les positions, les mots, un exemple. Moins de 14 500 caractères, car ChatGPT gratuit ne retient que 27 000 jetons, cours et réponse compris |
| `relire.md` | le second regard, envoyé avec ce que `verifie.js` et `plan.js` ont trouvé |
| `modeles.json` | les modèles Gemini, du meilleur au moins bon. Pas de « lite » : une IA trop légère inverse les rôles et mélange les techniques (2,5 sur 10 à l'aveugle) |

L'app lit ces fichiers (et `verifie.js`, `plan.js`) dans ce dépôt au moment d'écrire : une correction poussée ici sert tout de suite, sans nouvelle version de l'app. Elle coupe le cours en passages d'environ 110 phrases, répare ce qu'une machine sait réparer, contrôle, fait relire, corrige, puis réunit.

**Mesuré le 31 décembre 2026**, deux vrais cours jugés à l'aveugle par un professeur (un modèle Opus) : une IA de milieu de gamme avec ce guide 8 et 7 sur 10, avec les anciennes consignes 7,5 et 6, les fiches du Claude du dépôt 8,5 et 6,5 (les secondes, plus anciennes). Une IA très légère : 2,5. Ni Gemini ni ChatGPT n'ont été essayés pour de vrai. Banc : `outils/ia/monde.js` dans Kuzushi fait tourner le même moteur sans navigateur.

## Le kit complet, pour une IA qui prend un long fichier

| Fichier | Ce que c'est | Écrit |
|---|---|---|
| `1-consigne.md` | toutes les règles de `CLAUDE.md`, `comprendre.md` et `verifie.js`, sans les outils ni les répétitions | à la main |
| `2-vocabulaire.md` | les 875 termes et les mots mal entendus | par `kit.js` |
| `3-carte.md` | la logique des positions | par `kit.js` |
| `4-exemple.md` | un cours inventé, ses fiches parfaites, et les mêmes ratées | par `kit.js`, depuis `exemple.json` |
| `5-relecture.md` | les quatre relectures, le contrôle de Tako en clair, et le message du deuxième regard | à la main |
| `kit-complet.md` | les cinq à la suite, pour une IA qui ne prend qu'un fichier | par `kit.js` |

`node kit-ami/kit.js` refait le tout et le contrôle : l'exemple passe le vrai `verifie.js` et le vrai `plan.js`, la liste des positions et les rubriques sont celles du contrôle, et aucun texte ne parle d'un outil que l'ami n'a pas. À relancer après tout changement de `CLAUDE.md`, `comprendre.md`, `verifie.js` ou du lexique, en relisant `1-consigne.md`.
