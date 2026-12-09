#!/usr/bin/env python3
"""Kuzushi : prépare un cours vidéo pour en faire des fiches, gratuitement, sur ton ordinateur.

Produit, dans un dossier à côté de la vidéo :
  transcription.txt   ce que dit l'instructeur, ligne par ligne, avec la seconde : [12:34] texte
  changements.txt     les secondes où l'image change franchement (début d'une démonstration, changement d'angle)
  planches/           des planches de 20 images horodatées (une image toutes les 5 s par défaut)
  zoom-*.jpg          avec --zoom : les images serrées (4 par seconde) d'un passage précis
  A-DONNER-A-CLAUDE.txt  ce qu'il faut envoyer, et dans quel ordre

Exemples :
  python analyse.py cours.mp4
  python analyse.py cours.mp4 --sous-titres cours.srt        (sous-titres existants : pas de transcription)
  python analyse.py cours.mp4 --zoom 12:30-12:45              (images serrées d'un passage)
  python analyse.py cours.mp4 --modele medium --langue en     (transcription plus précise, plus lente)

Il faut : Python 3.9 ou plus, FFmpeg, et  pip install faster-whisper pillow
"""
import argparse, json, os, re, shutil, subprocess, sys, tempfile

def die(msg):
    print("\n" + msg); sys.exit(1)

def mmss(t, dec=False):
    t = max(0.0, float(t)); m, s = divmod(t, 60)
    return f"{int(m)}:{s:04.1f}" if dec else f"{int(m)}:{int(s):02d}"

def secs(txt):
    """'12:30' ou '1:02:30' ou '750' -> secondes"""
    p = [float(x) for x in txt.strip().split(":")]
    return sum(v * 60 ** i for i, v in enumerate(reversed(p)))

def run(cmd):
    r = subprocess.run(cmd, capture_output=True, text=True, encoding="utf-8", errors="replace")
    if r.returncode != 0: die("FFmpeg a échoué :\n" + r.stderr[-1500:])
    return r

def check_tools():
    for t in ("ffmpeg", "ffprobe"):
        if not shutil.which(t): die(f"{t} est introuvable. Installe FFmpeg (voir README.md), puis ferme et rouvre le terminal.")
    try: import PIL  # noqa
    except ImportError: die("Pillow manque : pip install pillow")

def duration(video):
    r = run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "json", video])
    return float(json.loads(r.stdout)["format"]["duration"])

# ---------- Texte : sous-titres existants, ou transcription ----------
def read_subs(path):
    raw = open(path, encoding="utf-8-sig", errors="replace").read()
    if path.lower().endswith(".json"):  # sous-titres Bilibili : {"body": [{"from": s, "to": s, "content": "..."}]}
        o = json.loads(raw); return [(float(b["from"]), b["content"].strip()) for b in o.get("body", []) if b.get("content", "").strip()]
    out = []  # SRT ou VTT
    for m in re.finditer(r"(\d+:)?(\d{1,2}):(\d{2})[.,](\d{1,3})\s*-->\s*[^\n]+\n(.+?)(?=\n\s*\n|\Z)", raw, re.S):
        h = int((m.group(1) or "0:")[:-1]); t = h * 3600 + int(m.group(2)) * 60 + int(m.group(3)) + int(m.group(4)) / 1000
        txt = re.sub(r"<[^>]+>", "", m.group(5)).replace("\n", " ").strip()
        if txt: out.append((t, txt))
    if not out: die("Aucun sous-titre lisible dans " + path + " (formats acceptés : .srt, .vtt, .json de Bilibili).")
    return out

def transcribe(video, modele, langue, tmp, cpu=False):
    try: from faster_whisper import WhisperModel
    except ImportError: die("faster-whisper manque : pip install faster-whisper\n(ou donne des sous-titres existants avec --sous-titres)")
    wav = os.path.join(tmp, "audio.wav")
    print("Extraction du son…"); run(["ffmpeg", "-y", "-v", "error", "-i", video, "-vn", "-ac", "1", "-ar", "16000", wav])
    model, used = None, None
    for dev, ct in ((("cpu", "int8"),) if cpu else (("cuda", "float16"), ("cpu", "int8"))):  # carte graphique NVIDIA si elle est prête, sinon le processeur
        try: model = WhisperModel(modele, device=dev, compute_type=ct); used = dev; print(f"Transcription sur {'la carte graphique' if dev == 'cuda' else 'le processeur'} (modèle {modele})…"); break
        except Exception: continue
    if model is None: die("Impossible de charger le modèle de transcription (connexion internet nécessaire la première fois).")
    try:
        segs, info = model.transcribe(wav, language=langue or None, vad_filter=True)
        out = []
        for s in segs:
            out.append((s.start, s.text.strip())); print(f"  [{mmss(s.start)}] {s.text.strip()[:70]}", flush=True)
    except Exception as e:
        if used == "cuda": die("La carte graphique a échoué en cours de route (" + str(e)[:120] + "). Relance avec --cpu.")
        raise
    print(f"Langue détectée : {info.language}")
    return out

# ---------- Images ----------
def scene_changes(video, seuil):
    r = subprocess.run(["ffmpeg", "-v", "info", "-i", video, "-vf", f"scale=320:-2,select='gt(scene,{seuil})',showinfo", "-an", "-f", "null", "-"],
                       capture_output=True, text=True, encoding="utf-8", errors="replace")
    return [float(m) for m in re.findall(r"pts_time:([\d.]+)", r.stderr)]

def grab(video, out_dir, pas, debut=None, fin=None):
    """Une image toutes les `pas` secondes. L'heure inscrite sur chaque image est celle que FFmpeg donne pour cette image
    (showinfo), pas une estimation : elle correspond exactement à ce qu'on voit."""
    os.makedirs(out_dir, exist_ok=True)
    cmd = ["ffmpeg", "-y", "-v", "info"]
    if debut is not None: cmd += ["-ss", str(debut)]
    if fin is not None: cmd += ["-to", str(fin)]
    cmd += ["-i", video, "-an", "-vf", f"select='isnan(prev_selected_t)+gte(t-prev_selected_t,{pas}-0.001)',scale=320:-2,showinfo",
            "-vsync", "vfr", "-q:v", "4", os.path.join(out_dir, "%05d.jpg")]
    r = subprocess.run(cmd, capture_output=True, text=True, encoding="utf-8", errors="replace")
    if r.returncode != 0: die("FFmpeg a échoué :\n" + r.stderr[-1500:])
    times = [float(m) + (debut or 0) for m in re.findall(r"pts_time:([\d.]+)", r.stderr)]
    files = sorted(f for f in os.listdir(out_dir) if f.endswith(".jpg"))
    return files[:len(times)], times[:len(files)]

def sheets(files, src_dir, times, dest_prefix, cols=5, rows=4, dec=False):
    from PIL import Image, ImageDraw, ImageFont
    try: font = ImageFont.truetype("arial.ttf", 18)
    except Exception:
        try: font = ImageFont.truetype("DejaVuSans-Bold.ttf", 18)
        except Exception: font = ImageFont.load_default()
    per, made = cols * rows, []
    for k in range(0, len(files), per):
        chunk = files[k:k + per]; ims = [Image.open(os.path.join(src_dir, f)).convert("RGB") for f in chunk]
        w, h = ims[0].size; band = 26
        sheet = Image.new("RGB", (cols * w, rows * (h + band)), (18, 18, 22)); d = ImageDraw.Draw(sheet)
        for j, im in enumerate(ims):
            x, y = (j % cols) * w, (j // cols) * (h + band)
            sheet.paste(im.resize((w, h)), (x, y + band)); d.text((x + 8, y + 4), mmss(times[k + j], dec), fill=(255, 214, 77), font=font)
        p = f"{dest_prefix}-{k // per + 1:03d}.jpg"; sheet.save(p, quality=80); made.append(p)
    return made

# ---------- Programme ----------
def main():
    ap = argparse.ArgumentParser(description="Prépare un cours vidéo pour en faire des fiches Kuzushi avec Claude.")
    ap.add_argument("video"); ap.add_argument("--sous-titres", dest="subs"); ap.add_argument("--modele", default="small", help="tiny, base, small, medium, large-v3")
    ap.add_argument("--langue", default=None, help="en, fr, zh… (sinon détectée)"); ap.add_argument("--pas", type=float, default=5, help="secondes entre deux images des planches")
    ap.add_argument("--zoom", help="passage à détailler, ex. 12:30-12:45"); ap.add_argument("--seuil", type=float, default=0.35, help="sensibilité des changements d'image")
    ap.add_argument("--cpu", action="store_true", help="transcription sur le processeur seulement")
    a = ap.parse_args()
    check_tools()
    if not os.path.isfile(a.video): die("Vidéo introuvable : " + a.video)
    base = os.path.splitext(os.path.abspath(a.video))[0]; out = base + "-analyse"; os.makedirs(out, exist_ok=True)
    dur = duration(a.video); name = os.path.basename(base)

    if a.zoom:  # seulement les images serrées d'un passage, sans refaire le reste
        d0, d1 = [secs(x) for x in a.zoom.split("-")]
        if not 0 <= d0 < d1 <= dur + 1 or d1 - d0 > 60: die("Passage invalide : début-fin dans la vidéo, 60 s au plus (ex. 12:30-12:45).")
        with tempfile.TemporaryDirectory() as tmp:
            fs, ts = grab(a.video, tmp, .25, debut=d0, fin=d1)
            made = sheets(fs, tmp, ts, os.path.join(out, f"zoom-{int(d0)}-{int(d1)}"), cols=4, rows=5, dec=True)
        print("\nImages serrées prêtes :\n  " + "\n  ".join(made) + "\nEnvoie-les à Claude dans la même conversation."); return

    with tempfile.TemporaryDirectory() as tmp:
        lines = read_subs(a.subs) if a.subs else transcribe(a.video, a.modele, a.langue, tmp, a.cpu)
        with open(os.path.join(out, "transcription.txt"), "w", encoding="utf-8") as f:
            f.write(f"# {name} · {mmss(dur)} · {'sous-titres fournis' if a.subs else 'transcription automatique, modèle ' + a.modele}\n")
            for t, txt in lines: f.write(f"[{mmss(t)}] {txt}\n")
        print("Repérage des changements d'image…"); sc = scene_changes(a.video, a.seuil)
        with open(os.path.join(out, "changements.txt"), "w", encoding="utf-8") as f:
            f.write("# Secondes où l'image change franchement (nouvelle démonstration, coupe, changement d'angle)\n" + "\n".join(f"{mmss(t)}  ({t:.1f} s)" for t in sc) + "\n")
        print(f"Planches : une image toutes les {a.pas:g} s…")
        fr = os.path.join(tmp, "img"); fs, ts = grab(a.video, fr, a.pas)
        pl = os.path.join(out, "planches"); shutil.rmtree(pl, ignore_errors=True); os.makedirs(pl)
        made = sheets(fs, fr, ts, os.path.join(pl, "planche"))
    per = 20 * a.pas
    with open(os.path.join(out, "A-DONNER-A-CLAUDE.txt"), "w", encoding="utf-8") as f:
        f.write(f"""Cours : {name} · durée {mmss(dur)} ({int(dur)} s)

Dans une nouvelle conversation Claude :
1. Colle le contenu de consigne-claude.md (dans le dossier du kit).
2. Envoie transcription.txt et changements.txt.
3. Envoie les planches ({len(made)} images, chacune couvre {mmss(per)} : planche-001 = 0:00 à {mmss(per)}, etc.).
   S'il y en a trop pour un seul message, envoie-les en plusieurs fois, dans l'ordre.
4. Si Claude demande à voir un passage de près : python analyse.py "{os.path.basename(a.video)}" --zoom début-fin
5. Récupère le fichier de fiches (bloc JSON) et importe-le dans Kuzushi : Mes vidéos > Ajouter un cours.
""")
    print(f"\nC'est prêt : {out}\n  transcription.txt ({len(lines)} lignes), changements.txt ({len(sc)} changements), {len(made)} planches.\n  Suite : ouvre A-DONNER-A-CLAUDE.txt")

if __name__ == "__main__":
    main()
