# Raccourci « Pour Tako » : télécharge sur l'iPhone, dans l'app a-Shell, la vidéo d'un lien (YouTube, Bilibili et la plupart des sites)
# en 360 à 480p, assez net pour Whisper et les images des fiches, et 3 à 4 fois plus léger à envoyer que la 720p.
# Le fichier s'appelle « Titre [identifiant].mp4 » : Tako en tire le nom du cours et le lien vers la vidéo d'origine.
# Il est rangé dans Fichiers › a-Shell › Tako. Usage (dans a-Shell) : python3 ~/Documents/tako.py "<lien>"  (guillemets : un lien contient souvent « & »)
import os, re, sys

# Le lien peut arriver entouré de texte (« Regarde ça : https://… »), coupé en plusieurs morceaux (sans guillemets),
# ou encadré de guillemets : on prend le premier lien http qu'on trouve dans tout ce qui est reçu.
recu = " ".join(sys.argv[1:]).strip()
m = re.search(r"https?://[^\s\"'<>]+", recu)
if not m:
    print("Pas de lien reçu. Le script a reçu : « %s »" % (recu[:200] or "rien"))
    print("Dans l'app Raccourcis, ouvre « Pour Tako » : dans Execute Command, entre les guillemets, il faut la variable bleue")
    print("« Entrée du raccourci » (touche le mot et choisis-la dans la barre au-dessus du clavier), pas le texte tapé.")
    print("Vérifie aussi, en haut du raccourci, que « Reçoit » accepte les URL et le texte, depuis la feuille de partage.")
    sys.exit(1)
url = m.group(0)
dest = os.path.expanduser("~/Documents/Tako")
os.makedirs(dest, exist_ok=True)
os.chdir(dest)
try:
    import yt_dlp
except ImportError:
    print("yt-dlp n'est pas installé : dans a-Shell, tape  pip install yt-dlp")
    sys.exit(1)
opts = {
    "format": "18/b[height<=480][ext=mp4]/bv*[height<=480]+ba/b[height<=480]/b",
    "merge_output_format": "mp4",
    "outtmpl": "%(title).80s [%(id)s].%(ext)s",
    "noplaylist": True,
    "restrictfilenames": False,
}
try:
    with yt_dlp.YoutubeDL(opts) as y:
        y.download([url])
except Exception as e:
    print("\nÉchec du téléchargement :", e)
    print("Mise à jour de yt-dlp (les sites changent souvent)…")
    os.system("pip install -U yt-dlp")
    print("\nC'est à jour : relance le raccourci. Si ça échoue encore, la vidéo est peut-être privée ou réservée aux membres.")
    sys.exit(1)
print("\nPrêt : la vidéo est dans Fichiers › a-Shell › Tako.")
print("Ouvre Tako › École › Ajouter un cours › Choisir le fichier vidéo.")
