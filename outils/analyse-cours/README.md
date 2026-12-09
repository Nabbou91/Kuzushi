# Ajouter un cours à Kuzushi, gratuitement

**Vidéo YouTube publique ?** Pas besoin de ce kit : dans l'app, Mes vidéos › Ajouter un cours, colle le lien. Le kit sert pour les autres vidéos (Bilibili, fichiers).

La vidéo reste sur ton ordinateur et ton téléphone. Rien n'est envoyé à un serveur payant : la transcription tourne sur ton ordinateur, et les fiches sont écrites par Claude dans une conversation, avec ton abonnement habituel.

## Installer une fois (Windows)

1. **Python** : télécharge-le sur [python.org](https://www.python.org/downloads/) et, à l'installation, coche **« Add python.exe to PATH »**.
2. **FFmpeg** : ouvre le Terminal Windows et tape :
   ```
   winget install Gyan.FFmpeg
   ```
3. **Les deux modules** :
   ```
   pip install faster-whisper pillow
   ```
4. Ferme et rouvre le terminal.

La première transcription télécharge le modèle de reconnaissance vocale (environ 500 Mo pour `small`). Ensuite, tout marche hors ligne.

## Pour chaque cours

1. Mets la vidéo (MP4 de préférence) dans un dossier, avec `analyse.py` à côté, ouvre un terminal dans ce dossier et lance :
   ```
   python analyse.py "mon cours.mp4"
   ```
   Si tu as déjà les sous-titres (par exemple ceux de Bilibili récupérés depuis Chrome), donne-les : c'est plus rapide et souvent plus juste.
   ```
   python analyse.py "mon cours.mp4" --sous-titres "mon cours.srt"
   ```
   Un dossier `mon cours-analyse` apparaît, avec `A-DONNER-A-CLAUDE.txt` qui dit quoi faire.
2. **Dans une nouvelle conversation Claude** : colle `consigne-claude.md`, puis envoie `transcription.txt`, `changements.txt` et les planches. Claude te rend un bloc JSON.
3. **Dans Kuzushi** : Séances › Mes vidéos › Ajouter un cours. Importe le fichier (ou colle le texte), valide fiche par fiche, publie.
4. Choisis la vidéo sur le téléphone (Fichiers, ou AirDrop depuis l'ordinateur) : les extraits en boucle marchent.

## Options

| Option | Effet |
| --- | --- |
| `--sous-titres fichier` | Utilise des sous-titres existants (.srt, .vtt, .json de Bilibili) au lieu de transcrire |
| `--modele medium` | Transcription plus précise, plus lente (par défaut : `small`) |
| `--langue en` | Force la langue de l'instructeur (sinon détectée) |
| `--pas 3` | Une image toutes les 3 s au lieu de 5 |
| `--zoom 12:30-12:45` | 4 images par seconde d'un passage, quand Claude en a besoin (60 s au plus) |
| `--cpu` | Transcrit sur le processeur, si la carte graphique pose problème |

La transcription prend du temps sur le processeur : lance-la et fais autre chose. Avec une carte graphique NVIDIA déjà configurée pour CUDA, c'est beaucoup plus rapide ; sinon le script passe tout seul au processeur.

## Partager avec tes partenaires

Dans Kuzushi, sur la page du cours : **Partager les fiches**. Ils reçoivent un fichier qu'ils importent par Ajouter un cours ; ils n'ont pas à le revalider. La vidéo ne part jamais avec : chacun met la sienne sur son téléphone.
