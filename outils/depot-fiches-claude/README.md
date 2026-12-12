# kuzushi-fiches (privé)

Boîte aux lettres entre l'app Kuzushi et Claude Code. L'app envoie la vidéo d'un cours (branche `envoi/<id>`) et dépose `demandes/<id>.json` ; l'action **Écoute** la transcrit avec Whisper et écrit les phrases dans la demande ; l'action **Fiches** fait écrire les fiches par Claude Code avec l'abonnement Claude (secret `CLAUDE_CODE_OAUTH_TOKEN`), les contrôle avec `verifie.js`, et les dépose dans `resultats/<id>.json`, que l'app récupère.

Privé : les transcriptions de cours ne doivent pas être publiques.

## Installation (copie de secours)

Ce dossier est le contenu du dépôt privé `kuzushi-fiches`. Les fichiers `fiches.yml` et `ecoute.yml` vont dans `.github/workflows/` de ce dépôt (ici il est rangé à part pour ne pas tourner dans le dépôt public de l'app). Les dossiers `demandes/` et `resultats/` doivent exister. `CLAUDE.md`, `comprendre.md`, `carte.md`, `lexique.md` et `verifie.js` vont à la racine du dépôt (`carte.md` et `lexique.md` sont générés depuis `lexique.js` de l'app).
