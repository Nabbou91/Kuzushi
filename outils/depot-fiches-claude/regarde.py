# Ce que l'instructeur montre sans le dire (workflow Fiches, une fois les fiches écrites, relues et contrôlées ; tout est lancé par regarde.sh).
# La parole fait foi : l'image ne corrige jamais une phrase dite, elle précise une étape. Les images du cours viennent du workflow
# Écoute : une toutes les 2 s, 640 px de large, 00001.jpg = 0 s, 00002.jpg = 2 s…
#   python3 regarde.py planches <id> <images>   → vues/<id>/p<n>.jpg : une rangée de trois images par étape, et vues/<id>/lot-<k>.json
#   (Claude suit regarde.md : il lit un lot et écrit vu-<k>.json)
#   python3 regarde.py questions <id> <clé>     → vues/<id>/question-<k>.json : chaque détail vu, mêlé à sa version fausse
#   (Claude, dans une autre conversation, répond sans savoir lesquels sont faux : reponse-<k>.json)
#   python3 regarde.py garder <id> <clé>        → les détails confirmés deviennent des lignes "vu" de resultats/<id>.json, chacune sous
#                                                 son étape ("sur"), et des notes "vu" de demandes/<id>.json. Les autres sont jetés.
import json, os, random, re, sys

PAS, LOT, RANG, MAX = 2, 8, 3, 3  # secondes entre deux images ; planches par lot ; étapes par planche ; détails par fiche
lire = lambda f: json.load(open(f, encoding="utf-8"))
def ecrire(f, o): json.dump(o, open(f, "w", encoding="utf-8", newline="\n"), ensure_ascii=False, indent=1)
def liste(f):
    """Un fichier écrit par Claude : s'il est illisible, seul son lot est perdu."""
    try: o = lire(f)
    except (OSError, ValueError): print("  illisible :", f); return []
    return [x for x in o if isinstance(x, dict)] if isinstance(o, list) else []
def numero(f): return int(re.search(r"(\d+)\.json$", f).group(1))
def fichiers(dos, tete): return sorted((os.path.join(dos, f) for f in (os.listdir(dos) if os.path.isdir(dos) else []) if re.fullmatch(tete + r"-\d+\.json", f)), key=numero)
ids = lambda x: re.findall(r"L\d+", " ".join(x) if isinstance(x, list) else str(x or ""))

# Il montre plus qu'il ne dit : « here », « like this »… dans les langues des cours
MONTRE = re.compile(r"\b(?:here|like (?:this|that|so)|this way|that way|(?:this|that) (?:side|angle|position|direction|grip|space)|ici|comme (?:ça|ca|ceci|cela)|par là|aqu[ií]|así|assim|desse jeito|de esta (?:forma|manera)|вот так|здесь|сюда)\b|这样|这里|こう|ここ", re.I)

def etapes(D, R):
    """Chaque étape à regarder : sa fiche, son numéro, la seconde où l'app ouvre la vidéo, ce qui est dit autour."""
    L = D.get("lignes") or []; rang = {x["id"]: k for k, x in enumerate(L)}; deb = sorted({int(f.get("t") or 0) for f in R["ch"]}); out = []
    for i, f in enumerate(R["ch"]):
        a = int(f.get("t") or 0); b = next((t for t in deb if t > a), 10 ** 9); E = [x for x in f.get("l") or [] if x.get("r") == "etape"]; S = []
        for x in E:
            c = sorted((L[rang[k]] for k in ids(x.get("ids")) if k in rang), key=lambda y: y["s"]); d = [y for y in c if a - 2 <= y["s"] < b] or c
            S.append((d[0]["s"] if d else None, c))
        flou = {rang[k] for x in f.get("l") or [] if x.get("r") == "voir" for k in ids(x.get("ids")) if k in rang}
        for n, (x, (s, c)) in enumerate(zip(E, S)):
            if s is None: continue
            k0 = min((rang[y["id"]] for y in c if y["s"] == s), default=0); autour = L[k0:k0 + 3]
            autour = [y for y in autour if y["s"] <= s + 9]
            dit = " ".join(y["dit"] for y in autour)
            out.append({"fiche": i + 1, "etape": n + 1, "s": int(s), "texte": x["texte"], "dit": dit, "fort": bool(MONTRE.search(dit)) or bool(flou & {rang[y["id"]] for y in autour})})
    return out

def planche(src, rangs, sortie):
    from PIL import Image, ImageDraw, ImageFont
    def police(t):
        for f in ("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", "arialbd.ttf"):
            try: return ImageFont.truetype(f, t)
            except OSError: pass
        return ImageFont.load_default()
    F, w, m = police(24), 640, 6; vues = []
    for e in rangs:
        r = []
        for s in e["images"]:
            im = Image.open(os.path.join(src, f"{s // PAS + 1:05d}.jpg")).convert("RGB")
            if im.width != w: im = im.resize((w, round(im.height * w / im.width)))
            d = ImageDraw.Draw(im); t = f"étape {e['etape']} · {s} s"; d.rectangle([0, 0, d.textlength(t, font=F) + 16, 34], fill="black"); d.text((8, 3), t, fill="white", font=F); r.append(im)
        vues.append(r)
    H = [max(i.height for i in r) for r in vues]; P = Image.new("RGB", (w * 3 + m * 2, sum(H) + m * (len(H) - 1)), "white"); y = 0
    for r, h in zip(vues, H):
        for k, im in enumerate(r): P.paste(im, (k * (w + m), y))
        y += h + m
    P.save(sortie, quality=80)

# Pour la contre-vérification : le même détail avec une chose changée, qui le rend faux. Claude l'écrit lui-même ("piege") ;
# s'il manque, un mot est remplacé ici par un autre du même genre, pour que la phrase reste correcte et ne se trahisse pas.
FAUX = [("cheville", "hanche"), ("chevilles", "hanches"), ("genou", "pied"), ("genoux", "pieds"), ("tibia", "poignet"), ("tibias", "poignets"), ("nuque", "taille"), ("poitrine", "hanche"), ("cuisse", "tête"), ("cuisses", "épaules"),
        ("coude", "talon"), ("dessus", "dessous"), ("extérieur", "intérieur"), ("devant", "derrière"), ("tendu", "plié"), ("tendue", "pliée"), ("tendus", "pliés"), ("tendues", "pliées"),
        ("debout", "assis"), ("accroupi", "allongé"), ("ouvert", "fermé"), ("ouverte", "fermée"), ("levé", "posé"), ("levée", "posée"), ("dos", "ventre"), ("tête", "hanche"), ("pied", "coude"), ("haute", "basse"), ("hautes", "basses")]
mot = lambda m: rf"(?<![\wÀ-ÿ]){m}(?![\wÀ-ÿ])"
def fausse(t):
    T = []
    for a, b in FAUX + [(b, a) for a, b in FAUX]:
        m = re.search(mot(a), t, re.I)
        if m and not re.search(mot(b), t, re.I): T.append((m.start(), t[:m.start()] + b + t[m.end():]))
    # le dernier mot précis de la phrase est presque toujours l'endroit touché : c'est lui qu'il faut avoir bien vu
    return max(T)[1] if T else None
def piege(x, t):
    """Le piège de Claude, s'il ressemble vraiment au détail (mêmes mots à quelques-uns près) ; sinon celui d'ici."""
    p = str(x.get("piege") or "").strip().rstrip("."); A, B = [set(re.findall(r"\w+", z.lower())) for z in (t, p)]
    return p if p and A != B and len(A & B) >= len(A) * .5 and abs(len(p.split()) - len(t.split())) <= 4 else fausse(t)

RIEN = re.compile(mot(r"(?:ici|comme (?:ça|ca|ceci|cela)|gauches?|droites?|(?:bras|pied|genou|coude|poignet|tibia|côté) droit|image|vidéo|caméra|écran|on voit|semble|peut-être|probablement)"), re.I)

def main():
    cmd, jid = sys.argv[1], sys.argv[2]; dos = f"vues/{jid}"; D, R = lire(f"demandes/{jid}.json"), lire(f"resultats/{jid}.json")
    if cmd == "planches":
        src = sys.argv[3]; os.makedirs(dos, exist_ok=True); fin = max((int(f[:-4]) for f in os.listdir(src) if re.fullmatch(r"\d+\.jpg", f)), default=0) * PAS - PAS
        A = [e for e in etapes(D, R) if e["s"] <= fin]
        # toutes les étapes d'une fiche où il montre au moins une fois ; au-delà de 120 étapes, seulement celles où il montre
        fort = {e["fiche"] for e in A if e["fort"]}; G = [e for e in A if e["fiche"] in fort]
        if len(G) > 120: G = [e for e in A if e["fort"]]
        pl = []
        for i in sorted({e["fiche"] for e in G}):
            E = [e for e in G if e["fiche"] == i]
            for k in range(0, len(E), RANG):
                r = E[k:k + RANG]
                for e in r: s0 = min(e["s"] // PAS * PAS + (PAS if e["s"] % PAS else 0), fin); e["images"] = [min(s0 + z * PAS, fin) for z in range(3)]
                n = len(pl) + 1; planche(src, r, f"{dos}/p{n}.jpg")
                f = R["ch"][i - 1]; pos = next((x["texte"] for x in f["l"] if x.get("r") == "pos"), "")
                pl.append({"planche": f"p{n}.jpg", "fiche": i, "titre": f["n"], "depart": pos, "etapes": [{"etape": e["etape"], "texte": e["texte"], "dit": e["dit"], "images": e["images"]} for e in r]})
        for k in range(0, len(pl), LOT): ecrire(f"{dos}/lot-{k // LOT + 1}.json", {"cours": R.get("n"), "roles": R.get("roles", ""), "planches": pl[k:k + LOT]})
        print(f"{len(pl)} planches, {sum(len(p['etapes']) for p in pl)} étapes sur {len(A)}, {-(-len(pl) // LOT)} lots")
        return
    OU = {(p["fiche"], e["etape"]): (p, e) for f in fichiers(dos, "lot") for p in lire(f)["planches"] for e in p["etapes"]}
    if cmd == "questions":
        vu, jete = [], []
        for f in fichiers(dos, "vu"):
            for x in liste(f):
                t = str(x.get("texte") or "").strip().rstrip("."); c = (x.get("fiche"), x.get("etape")); s = x.get("s")
                pb = "étape inconnue" if c not in OU else "seconde hors de ses images" if s not in OU[c][1]["images"] else "trop long ou vide" if not 3 <= len(t.split()) <= 24 else f"mot interdit « {RIEN.search(t).group(0)} »" if RIEN.search(t) else "déjà un détail sur cette étape" if any((v["fiche"], v["etape"]) == c for v in vu) else f"déjà {MAX} détails sur cette fiche" if sum(v["fiche"] == c[0] for v in vu) >= MAX else "aucun piège possible" if not piege(x, t) else ""
                if pb: jete.append(f"fiche {c[0]}, étape {c[1]} : {pb} : {t}")
                else: vu.append({"fiche": c[0], "etape": c[1], "s": s, "texte": t, "piege": piege(x, t)})
        rd = random.Random(jid); Q, cle = [], {}
        for v in vu:
            Q += [(v, 1, v["texte"]), (v, 0, v["piege"])]
        rd.shuffle(Q); Q.sort(key=lambda q: list(OU).index((q[0]["fiche"], q[0]["etape"])) // 12)
        for k, (v, vrai, t) in enumerate(Q): cle[str(k + 1)] = {**v, "vrai": vrai}
        out = [{"q": k + 1, "planche": OU[(v["fiche"], v["etape"])][0]["planche"], "etape": v["etape"], "seconde": v["s"], "phrase": t} for k, (v, vrai, t) in enumerate(Q)]
        for k in range(0, len(out), 30): ecrire(f"{dos}/question-{k // 30 + 1}.json", out[k:k + 30])
        ecrire(sys.argv[3], cle); print(f"{len(vu)} détails, {len(Q)} questions"); [print("  jeté :", j) for j in jete]
        return
    if cmd == "garder":
        cle, rep = lire(sys.argv[3]), {}
        for f in fichiers(dos, "reponse"):
            for x in liste(f): rep[str(x.get("q"))] = str(x.get("reponse") or "").strip().lower()
        gard = []
        for k, v in cle.items():
            if not v["vrai"]: continue
            j = next(z for z, w in cle.items() if not w["vrai"] and (w["fiche"], w["etape"]) == (v["fiche"], v["etape"]))
            ok = rep.get(k) == "vrai" and rep.get(j) == "faux"
            print(("gardé  " if ok else "jeté   ") + f"fiche {v['fiche']}, étape {v['etape']} : {v['texte']}" + ("" if ok else f"  ({rep.get(k)} / faux : {rep.get(j)})"))
            if ok: gard.append(v)
        for f in R["ch"]: f["l"] = [x for x in f["l"] if not (x.get("r") == "vu" and x.get("sur"))]
        for v in sorted(gard, key=lambda v: -v["etape"]):
            l = R["ch"][v["fiche"] - 1]["l"]; p = [k for k, x in enumerate(l) if x.get("r") == "etape"][v["etape"] - 1]
            l.insert(p + 1, {"r": "vu", "sur": v["etape"], "s": v["s"], "texte": v["texte"], "ids": ""})
        N = {(x["s"], x["texte"]): x for x in [*(D.get("vu") or []), *({"s": v["s"], "texte": v["texte"]} for v in gard)] if isinstance(x, dict) and "s" in x and "texte" in x}
        D["vu"] = sorted(N.values(), key=lambda x: x["s"])
        # une ligne de fichier par ligne de fiche et par phrase : un long cours sur une seule ligne ne se lit pas en entier
        J = lambda x: json.dumps(x, ensure_ascii=False, separators=(",", ":")); T = lambda o, *no: J({k: v for k, v in o.items() if k not in no})[:-1]
        def dos_a(o, *listes): return T(o, *listes) + "".join(f',\n"{k}":[\n' + ",\n".join(map(J, o[k])) + "]" for k in listes if isinstance(o.get(k), list)) + "}"
        ch = ",\n".join(T(f, "l") + ',"l":[\n ' + ",\n ".join(map(J, f["l"])) + "]}" for f in R["ch"]); tete = dos_a({k: v for k, v in R.items() if k != "ch"}, "termes")
        open(f"resultats/{jid}.json", "w", encoding="utf-8", newline="\n").write(tete[:-1] + ',\n"ch":[\n' + ch + "]}\n")
        txt = [k for k in ("lignes", "lexique") if isinstance(D.get(k), list)]; open(f"demandes/{jid}.json", "w", encoding="utf-8", newline="\n").write(dos_a(D, *txt) + "\n")
        print(f"{len(gard)} détails gardés sur {sum(v['vrai'] for v in cle.values())}")

if __name__ == "__main__": main()
