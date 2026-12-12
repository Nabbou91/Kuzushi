# Les images des fiches (workflow Fiches, après les fiches de Claude). Les images du cours ont été tirées de la vidéo par le workflow
# Écoute : une toutes les 2 s, 640 px de large, nommées 00001.jpg (0 s), 00002.jpg (2 s)…
#   python3 illustre.py planches <id> <dossier d'images>
#       → planches/<n>.jpg : pour chaque fiche, 3 images candidates côte à côte (A, B, C), nettes, prises pendant ce que la fiche
#         décrit (la position, les étapes, le contrôle), et planches/index.json (fiche, titre, position, étapes, candidates).
#   python3 illustre.py garder <id> <dossier d'images>
#       → lit planches/choix.json (le choix de Claude : {"0": "B", "1": null, …}) et dépose resultats/<id>/<n>.jpg
#         et resultats/<id>/images.json, que l'app récupère avec les fiches.
# Une fiche sans bonne image n'en a pas : l'app garde alors celle qu'elle tire elle-même de la vidéo du téléphone.
import json, os, re, shutil, sys
from PIL import Image, ImageDraw, ImageFilter, ImageFont, ImageStat

cmd, jid, src = sys.argv[1], sys.argv[2], sys.argv[3]
PAS = 2.0  # secondes entre deux images du cours
lire = lambda f: json.load(open(f, encoding="utf-8"))
D, R = lire(f"demandes/{jid}.json"), lire(f"resultats/{jid}.json")
S = {x["id"]: float(x["s"]) for x in D.get("lignes") or [] if "id" in x and "s" in x}
images = sorted(f for f in os.listdir(src) if re.fullmatch(r"\d+\.jpg", f))
quand = lambda f: (int(f[:-4]) - 1) * PAS
ids = lambda x: re.findall(r"L\d+", " ".join(x) if isinstance(x, list) else str(x or ""))
MONTRE = {"pos", "etape", "ctrl", "grip", "appui", "vu", "react", "idee"}


def nettete(f):
    g = Image.open(os.path.join(src, f)).convert("L").resize((160, 90))
    st = ImageStat.Stat(g)
    if st.mean[0] < 25 or st.stddev[0] < 12: return 0  # noire, unie
    return ImageStat.Stat(g.filter(ImageFilter.FIND_EDGES)).var[0]


def candidates(fiche):
    # Les moments où la fiche montre quelque chose : chaque phrase citée par une ligne qui décrit le geste, et les 8 s qui suivent
    # (l'instructeur dit, puis montre). À défaut, toute la fiche.
    T = sorted({S[i] for l in fiche.get("l") or [] if l.get("r") in MONTRE for i in ids(l.get("ids")) if i in S})
    if not T: T = sorted({S[i] for l in fiche.get("l") or [] for i in ids(l.get("ids")) if i in S})
    if not T: return []
    pris = sorted({f for t in T for f in images if t - 1 <= quand(f) <= t + 8})
    if not pris: return []
    # Trois moments éloignés (début, milieu, fin de la démonstration), l'image la plus nette de chacun
    n = min(3, len(pris)); out = []
    for k in range(n):
        part = pris[k * len(pris) // n:(k + 1) * len(pris) // n]
        best = max(part, key=nettete)
        if nettete(best) > 0: out.append(best)
    return out


def police(t):
    for f in ("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf",):
        try: return ImageFont.truetype(f, t)
        except OSError: pass
    return ImageFont.load_default()


if cmd == "planches":
    os.makedirs("planches", exist_ok=True); idx = []
    for n, fi in enumerate(R.get("ch") or []):
        c = candidates(fi)
        if not c: continue
        ims = [Image.open(os.path.join(src, f)).convert("RGB") for f in c]
        w = 420; ims = [im.resize((w, round(im.height * w / im.width))) for im in ims]; h = max(im.height for im in ims)
        pl = Image.new("RGB", (w * len(ims) + 8 * (len(ims) - 1), h), "white"); d = ImageDraw.Draw(pl); F = police(30)
        for k, im in enumerate(ims):
            x = k * (w + 8); pl.paste(im, (x, 0)); d.rectangle([x, 0, x + 44, 44], fill="black"); d.text((x + 11, 5), "ABC"[k], fill="white", font=F)
        pl.save(f"planches/{n}.jpg", quality=80)
        txt = lambda r: [l.get("texte", "") for l in fi.get("l") or [] if l.get("r") == r]
        idx.append({"fiche": n, "titre": fi.get("n", ""), "position": txt("pos")[:1], "etapes": txt("etape")[:4], "images": c, "planche": f"planches/{n}.jpg"})
    json.dump(idx, open("planches/index.json", "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    print(f"{len(idx)} planches sur {len(R.get('ch') or [])} fiches")

elif cmd == "garder":
    idx = {x["fiche"]: x for x in lire("planches/index.json")}
    try: C = lire("planches/choix.json")
    except Exception: C = {}
    os.makedirs(f"resultats/{jid}", exist_ok=True); M = {}
    for n, x in idx.items():
        k = C.get(str(n))
        if not isinstance(k, str) or k not in "ABC"[:len(x["images"])] or not k: continue
        f = x["images"]["ABC".index(k)]
        shutil.copy(os.path.join(src, f), f"resultats/{jid}/{n}.jpg"); M[str(n)] = {"f": f"{n}.jpg", "t": quand(f), "n": x["titre"]}
    json.dump({"v": 1, "ch": M}, open(f"resultats/{jid}/images.json", "w", encoding="utf-8"), ensure_ascii=False)
    print(f"{len(M)} images gardées sur {len(idx)} planches")
