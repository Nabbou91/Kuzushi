# kuzushi-fiches (privé)

Boîte aux lettres entre l'app Kuzushi et l'IA qui écrit les fiches. L'app envoie la vidéo d'un cours (branche `envoi/<id>`) et dépose `demandes/<id>.json` ; l'action **Écoute** la transcrit avec Whisper et écrit les phrases dans la demande ; l'action **Fiches** fait écrire les fiches par Claude Code avec l'abonnement Claude (secret `CLAUDE_CODE_OAUTH_TOKEN`), les contrôle avec `verifie.js`, et les dépose dans `resultats/<id>.json`, que l'app récupère.

## Quand le quota de Claude est épuisé

L'action **Fiches** ne s'arrête plus sur un échec de Claude : `gemini.js` prend le relais pour les demandes qui n'ont pas encore de fiches valides. Gemini reçoit les mêmes règles (`CLAUDE.md`, `comprendre.md`, `lexique.md`, `carte.md`) et la même demande, écrit `resultats/<id>.json`, puis `verifie.js` contrôle et Gemini corrige les problèmes signalés (jusqu'à trois passages). Claude reste prioritaire : si ses fiches sont valides, Gemini ne les touche pas.

Pour l'activer, ajouter le secret **`GEMINI_API_KEY`** (clé gratuite sur [AI Studio](https://aistudio.google.com/apikey)). Sans ce secret, seules les fiches de Claude sont produites, comme avant. La variable de dépôt `GEMINI_MODEL` permet de choisir le modèle (par défaut `gemini-2.5-flash`, ou plusieurs modèles séparés par des virgules).

Privé : les transcriptions de cours ne doivent pas être publiques.

## Une liste YouTube entière (3.1)

Une demande avec `"liste":{"id":"PL…"}` (et, pour une partie, `"de":2,"a":11`) devient **un seul cours**. Le PC de la maison récupère les vidéos l'une après l'autre (`lien.js`), `montage.sh` les remet bout à bout, et la demande garde `videos` : l'adresse, le titre, la seconde de début et la durée de chacune. L'app ouvre donc la bonne vidéo pour chaque fiche. 99 vidéos et 5 heures au plus par cours. Essai, sans réseau : `node essais/liste.js`.

## Fiches faites chez soi (sans quota, sans GitHub)

Le transcript de Whisper est déjà dans `demandes/<id>.json`. `local.js` permet de tout faire de son côté :

- `node local.js texte <id>` → `exports/<id>-transcription.txt` : le cours horodaté, lisible.
- `node local.js prompt <id>` → `prompts/<id>.md` : tout le nécessaire (règles, lexique entendu, demande) à coller dans n'importe quelle IA, même gratuite. `--chunks` le découpe pour une IA à petit contexte.
- `node local.js ollama <id> [modele]` → écrit les fiches avec **Ollama** sur l'ordinateur (aucune clé, aucun réseau), puis lance `verifie.js`.
- `node local.js fusion <id>` → réunit les réponses `resultats/<id>-01.json`, `-02`… écrites à la main ou par une autre IA.
- `node local.js check <id>` → `node verifie.js <id>`.
- `node local.js export <id>` → `exports/kuzushi-cours-<id>.json`, le fichier à ouvrir dans Tako : **École → Ajouter un cours → Importer un fichier de fiches** (AirDrop, mail, Fichiers). Le cours s'ajoute directement, sans passer par GitHub.

`prompts/` et `exports/` contiennent le cours : ils sont dans `.gitignore`. Sur un téléphone, un modèle local d'une heure de cours n'est pas réaliste : on génère sur l'ordinateur (ou avec une IA en ligne par copier-coller), puis on envoie le fichier exporté au téléphone. Le secours Gemini ci-dessous reste la solution automatique quand Claude est à court de quota.

## Prévenir le téléphone (2.144)

Dans l'app, « Me prévenir quand c'est prêt » dépose `appareils/<id>.json` : l'adresse de notification de cet appareil et une paire
de clés faite sur lui. À la fin de Fiches (ou d'Écoute pour la demande d'un ami, ou quand quelque chose a échoué), `previens.js`
lui envoie un message chiffré, qu'Apple ou Google transportent sans pouvoir le lire.

- L'action **Avis** envoie une notification d'essai quand un appareil vient de se brancher.
- Rien n'arrive ? Ouvre le journal de l'action Fiches, étape « Prévenir le téléphone » : il dit ce qu'a répondu Apple ou Google.
  « 410 » : l'appareil s'est désabonné ; l'app se réabonne d'elle-même à la prochaine ouverture.
- Dans l'app, Profil › Rappels coupe tout et efface le fichier de l'appareil.
- `appareils/` contient des clés privées : ce dossier reste dans ce dépôt privé.
- Essai sans réseau : `node essais/previens.js`.
