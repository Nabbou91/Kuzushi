# AGENTS.md — Instructions permanentes pour OpenCode (dépôt kuzushi-fiches / atelier de production des fiches)

Ce fichier donne à OpenCode les règles opérationnelles pour développer et maintenir l'atelier de production des fiches de cours **kuzushi-fiches** de manière fiable et autonome.

## 1. Présentation du projet

- **Dépôt privé** : "boîte aux lettres" entre l'application **Tako** (dépôt `Kuzushi`) et Claude Code.
- **Flux** : l'app envoie la vidéo d'un cours (branche `envoi/<id>`) et dépose `demandes/<id>.json` ; l'action GitHub **Écoute** transcrit le son avec Whisper et écrit les phrases dans la demande ; l'action GitHub **Fiches** fait écrire les fiches par Claude Code avec l'abonnement Claude (secret `CLAUDE_CODE_OAUTH_TOKEN`), les contrôle avec `verifie.js`, et les dépose dans `resultats/<id>.json`, que l'app récupère.
- **Confidentialité** : les transcriptions de cours (`demandes/`) et les fiches produites (`resultats/`) contiennent de vraies données utilisateur. Elles ne doivent jamais être rendues publiques ni copiées dans le dépôt public `Kuzushi`.

## 2. Avant de modifier quoi que ce soit

1. **Lire `CLAUDE.md`** : règle d'or ("la parole fait foi"), format de fiche (rubriques `etape`, `idee`, `pos`, `ctrl`, `grip`, `appui`, `err`, `react`, `next`, `instr`, `pourquoi`, `test`, `vu`, `voir`, `vers`), format de ligne (`ids`, `cite`, `texte`, `r`, `s`), méthode de travail, relecture finale. C'est la documentation de référence.
2. **Lire `comprendre.md`** : comment lire un cours (rôles, côtés, mots mal entendus, faux amis, relecture finale).
3. **Lire `lexique.md`** : lexique de grappling (875 termes) et `carte.md` : carte des positions.
4. **Ne jamais modifier `lexique.md` ni `carte.md` à la main** : ils sont générés depuis `lexique.js` du dépôt `Kuzushi`.

## 3. Règle « la parole fait foi »

- Chaque ligne de fiche reprend une ou plusieurs phrases de `lignes` et cite leurs identifiants dans `"ids"`.
- Reformule clairement, à l'impératif pour un geste, en gardant les mots des phrases citées.
- N'ajoute rien : aucun détail, aucune explication, aucune connaissance de grappling qui ne soit pas dans les phrases citées.
- Chaque ligne porte aussi `"cite"` : les mots exacts de l'instructeur, recopiés depuis `dit`.
- `verifie.js` contrôle que `cite` est bien dans les phrases citées et qu'une ligne ne dit pas « gauche » quand l'instructeur dit « right » (ni l'inverse).
- Une fiche ne contient que ce que l'instructeur dit. Jamais d'inférence externe.

## 4. Format de fiche et validateur

- Rubriques autorisées : `etape`, `idee`, `pos`, `ctrl`, `grip`, `appui`, `err`, `react`, `next`, `instr`, `pourquoi`, `test`, `vu`.
- Format de résultat : `resultats/<id>.json` avec `n`, `a`, `lang`, `disc`, `d`, `termes`, `ch[]` contenant des fiches avec `t`, `n`, `chap`, `l[]`.
- Avant de considérer une demande traitée, lancer `node verifie.js <id>` et corriger jusqu'à obtenir « OK ».

## 5. Frontières entre les deux dépôts

- **`lexique.js` du dépôt `Kuzushi` est la source du lexique.** Quand il change, regénérer `lexique.md` et `carte.md` ici, et recopier `lexique.js` dans le backup `outils/depot-fiches-claude/` du dépôt `Kuzushi`.
- **Ne jamais copier `demandes/` ni `resultats/` vers le dépôt `Kuzushi`.** Ces dossiers sont privés et restent uniquement dans `kuzushi-fiches`.
- Le dépôt `Kuzushi` consomme les résultats via l'API GitHub avec le token stocké dans `kuzushi.ghclaude`.

## 6. Workflows GitHub Actions

- `.github/workflows/ecoute.yml` : extrait le son de la vidéo, découpe en morceaux, transcrit avec Whisper (large-v3-turbo, jusqu'à 16 jobs parallèles), assemble les phrases dans `demandes/<id>.json`, supprime la branche `envoi/<id>`, déclenche le workflow Fiches.
- `.github/workflows/fiches.yml` : Claude Code écrit les fiches suivant `CLAUDE.md` (modèle opus, max 300 tours, seuls `node verifie.js`, `node plan.js` et `node phrases.js` autorisés en Bash), contrôle, dépose dans `resultats/<id>.json`, fait regarder à Claude ce qui est montré sans être dit (`regarde.sh`, `regarde.py`, `regarde.md`, si la demande dit `"vue": true`), commite et push sur `main`.
- **Secours Gemini** : si Claude échoue (quota épuisé, jeton absent) ou laisse des fiches invalides, l'étape « Gemini prend le relais » lance `gemini.js` sur les demandes restantes. Le script utilise `GEMINI_API_KEY` et les mêmes documents de règles, écrit `resultats/<id>.json`, puis corrige avec `verifie.js` (trois passages au plus). Claude reste prioritaire : les fiches déjà valides ne sont pas réécrites. Sans `GEMINI_API_KEY`, l'étape ne fait rien.
- **Fiches faites chez soi** : `local.js` travaille sans GitHub ni clé. `texte` sort la transcription Whisper, `prompt` prépare un document à coller dans n'importe quelle IA (`--chunks` pour un petit contexte), `ollama` écrit les fiches avec un modèle local, `fusion` réunit des morceaux, `check` lance `verifie.js`, et `export` produit un fichier `kuzushi-cours-<id>.json` importable dans Tako (École → Ajouter un cours → Importer un fichier de fiches). `prompts/` et `exports/` sont privés (`.gitignore`).
- Ne pas modifier ces workflows sans comprendre l'impact sur l'application `Kuzushi`.

## 7. Protection des données privées

- `demandes/` et `resultats/` contiennent des transcriptions et fiches de vrais utilisateurs. Ne jamais les exposer, les committer dans un dépôt public, ou les partager en dehors du dépôt privé.
- Le secret `CLAUDE_CODE_OAUTH_TOKEN` est configuré dans les secrets GitHub du dépôt. Ne jamais l'écrire dans un fichier.

## 8. Git et branches

- Travailler sur une branche dédiée (ex. `dev`), jamais directement sur `main`.
- Pas de push sur `main` sans autorisation explicite de l'utilisateur.
- Dépôt indépendant de `Kuzushi`. Remote : `https://github.com/Nabbou91/kuzushi-fiches`.
- Pas de fetch/pull/push sans instruction explicite de l'utilisateur.

## 9. Règles de travail communes (OpenCode)

- Analyser les fichiers concernés avant de les modifier.
- Privilégier les changements ciblés et préserver l'existant. Pas de réécriture inutile.
- Lancer les tests pertinents avant et après les modifications.
- Corriger les régressions introduites avant de terminer.
- Réaliser les modifications et vérifications sans demander une validation à chaque étape.
- Demander l'autorisation explicite de l'utilisateur avant tout push, merge vers `main`, publication ou opération risquée sur les données.
- Ne jamais exposer de secrets, tokens ou données privées.

## Avant de pousser un changement des contrôles ou de l'écoute

`node essais/robustesse.js` : des cours inventés (sept langues, quatre heures, sans ponctuation, phrase en boucle, rien d'enseigné) passent de la transcription au contrôle. Tout doit passer.
