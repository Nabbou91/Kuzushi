# kuzushi-fiches (privé)

Boîte aux lettres entre l'app Kuzushi et Claude Code. L'app dépose `demandes/<id>.json` (ce que dit l'instructeur, transcrit par Gemini) ; l'action **Fiches** fait écrire les fiches par Claude Code avec l'abonnement Claude (secret `CLAUDE_CODE_OAUTH_TOKEN`), les contrôle avec `verifie.js`, et les dépose dans `resultats/<id>.json`, que l'app récupère.

Privé : les transcriptions de cours ne doivent pas être publiques.

## Installation (copie de secours)

Ce dossier est le contenu du dépôt privé `kuzushi-fiches`. Le fichier `fiches.yml` va dans `.github/workflows/fiches.yml` de ce dépôt (ici il est rangé à part pour ne pas tourner dans le dépôt public de l'app). Les dossiers `demandes/` et `resultats/` doivent exister. `CLAUDE.md`, `comprendre.md`, `carte.md`, `lexique.md` et `verifie.js` vont à la racine du dépôt (`carte.md` et `lexique.md` sont générés depuis `lexique.js` de l'app).
