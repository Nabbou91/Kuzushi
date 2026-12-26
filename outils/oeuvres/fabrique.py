"""La fabrique des œuvres de Tako (4.1, 4.2).

    python3 outils/oeuvres/fabrique.py            tout refaire
    python3 outils/oeuvres/fabrique.py tigre a:faucon     seulement ces fichiers

Il prend les photos du Metropolitan Museum of Art (licence CC0, accès libre) dans leur dépôt public
(storage.googleapis.com/gcs-public-data--met/<numéro>/0.jpg), les garde dans CACHE, et écrit dans oeuvres/ :
  - les scènes : une image grise, où le gris dit la force du trait (0 : rien, 255 : plein). oeuvres.js la teinte à l'écran, en or la
    nuit, en encre le jour. D'une laque on garde l'or (ce qui est plus clair que le noir), d'une peinture l'encre (ce qui est plus
    sombre que la soie) ;
  - la lune et le soleil ;
  - les affiches des cours (a/) : la peinture entière, en encre noire transparente, à poser sur une couleur.
Il faut numpy, opencv et pillow. La liste des œuvres est dans LISEZMOI.md."""
import os, sys, io, urllib.request
from concurrent.futures import ThreadPoolExecutor
import cv2, numpy as np
from PIL import Image
Image.MAX_IMAGE_PIXELS = None
ICI = os.path.dirname(os.path.abspath(__file__)); SORTIE = os.path.normpath(os.path.join(ICI, "..", "..", "oeuvres")); CACHE = os.environ.get("CACHE_MET", os.path.join(os.path.expanduser("~"), ".cache", "tako-met"))
os.makedirs(CACHE, exist_ok=True); os.makedirs(os.path.join(SORTIE, "a"), exist_ok=True)

def photo(i, n=0):
    f = os.path.join(CACHE, f"{i}-{n}.jpg" if n else f"{i}.jpg")
    if not os.path.exists(f): open(f, "wb").write(urllib.request.urlopen(f"https://storage.googleapis.com/gcs-public-data--met/{i}/{n}.jpg", timeout=90).read())
    return cv2.imread(f)
doux = lambda v, a, b: np.clip((v - a) / (b - a), 0, 1)
lab = lambda im: cv2.cvtColor((im / 255).astype(np.float32), cv2.COLOR_BGR2LAB)
def grille(h, w): y, x = np.mgrid[0:h, 0:w].astype(np.float32); return x / w, y / h
def coupe(im, b): h, w = im.shape[:2]; return im[int(b[1] * h):int(b[3] * h), int(b[0] * w):int(b[2] * w)]
def gris(nom, a, W, q=72):
    h, w = a.shape; im = Image.fromarray((np.clip(a, 0, 1) * 255).astype(np.uint8), "L").resize((W, round(h * W / w)), Image.LANCZOS); f = os.path.join(SORTIE, nom + ".webp"); im.convert("RGB").save(f, quality=q, method=6); print(f"{nom}.webp {im.size[0]}×{im.size[1]} {os.path.getsize(f) // 1024} Ko")

# ---------- D'une peinture, l'encre ----------
def encre(im, W=1500, t0=6, t1=46, k=90, haut=8, q=70):
    s = W / im.shape[1]; im = cv2.resize(im, (W, round(im.shape[0] * s)), interpolation=cv2.INTER_AREA if s < 1 else cv2.INTER_CUBIC); h, w = im.shape[:2]; L = lab(im)[..., 0]
    # la soie, estimée partout : le plus clair autour de chaque point, bridé près de sa valeur courante, très lissé
    p = cv2.resize(L, (w // 6, h // 6), interpolation=cv2.INTER_AREA); kk = max(3, k // 6 | 1); f = cv2.dilate(cv2.GaussianBlur(p, (0, 0), 1), cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (kk, kk))); m = np.percentile(f, q)
    f = cv2.GaussianBlur(np.clip(f, m - haut, m + haut * .6), (0, 0), kk * 1.4); f = cv2.resize(f, (w, h), interpolation=cv2.INTER_CUBIC); return np.clip((f - L - t0) / (t1 - t0), 0, 1), im
def bords(a, g=.02, d=.02, h=.02, b=.02): X, Y = grille(*a.shape); return a * doux(X, 0, max(g, 1e-4)) * doux(1 - X, 0, max(d, 1e-4)) * doux(Y, 0, max(h, 1e-4)) * doux(1 - Y, 0, max(b, 1e-4))
def efface(a, *boites, flou=9):
    """efface des rectangles (x0, y0, x1, y1, en parts de l'image) : signatures, cachets, ce qui n'est pas la scène"""
    h, w = a.shape; m = np.ones((h, w), np.float32)
    for x0, y0, x1, y1 in boites: m[int(y0 * h):int(y1 * h), int(x0 * w):int(x1 * w)] = 0
    return a * cv2.GaussianBlur(m, (0, 0), flou)
def net(a, bas=.06, haut=1.0): return doux(a, bas, haut)

def prise():
    """Hokusai : un homme en renverse un autre par la jambe"""
    a, _ = encre(photo(57263), 1500, t0=16, t1=58, k=60); a = net(a, .08); h, w = a.shape
    # les poussières : tout ce qui ne tient pas à un trait
    n, lb, st, _ = cv2.connectedComponentsWithStats((a > .25).astype(np.uint8), connectivity=8); petit = np.array([s[4] < 40 for s in st]); petit[0] = False; a[cv2.dilate((petit[lb]).astype(np.uint8), np.ones((5, 5), np.uint8)) > 0] = 0
    gris("prise", bords(a, .012, .012, .012, .012), 1300)
def lutteurs():
    """Kuniteru : deux lutteurs de sumo au corps à corps"""
    a, _ = encre(coupe(photo(45809), (.0, .02, 1, .99)), 1900, t0=8, t1=34); a = net(a, .1)
    # les plis de la feuille : un trait vertical qui ne bouge pas ; ce qui le croise reste
    for x in (.334, .658, .06, .10, .855, .88): c = slice(int((x - .012) * a.shape[1]), int((x + .012) * a.shape[1])); a[:, c] = np.clip(a[:, c] - 1.6 * cv2.blur(cv2.morphologyEx(a[:, c], cv2.MORPH_OPEN, np.ones((41, 1), np.uint8)), (1, 9)), 0, 1)
    a = efface(a, (.205, .10, .25, .27), (.70, .06, .735, .23), (.255, .70, .33, .97), (.38, .66, .43, .95), (.555, .66, .66, .93), (.695, .66, .725, .93), (.60, .9, .70, .99), (.18, .9, .23, .99), (.81, .9, .85, .99), (.665, .735, .715, .935), (.275, .66, .305, .72), flou=5)
    gris("lutteurs", bords(a, .02, .02, .03, .03), 1500)
def tigre():
    """Kyosai : un tigre descend d'un rocher"""
    a, _ = encre(coupe(photo(57229), (.27, .07, .86, .93)), 1700, t0=5, t1=52, k=240); a = net(a, .05); gris("tigre", bords(a, .02, .12, .015, .03), 1400)
def rugit():
    """Hokusai : un tigre, gueule ouverte"""
    a, _ = encre(coupe(photo(57300), (.075, .05, .94, .87)), 1500, t0=9, t1=46); gris("rugit", bords(net(a, .1), .03, .03, .03, .03), 1200)
def carpe():
    """Kyosai : une carpe dans un tourbillon"""
    a, _ = encre(coupe(photo(54617), (.02, .012, .98, .985)), 1300, t0=5, t1=42, k=90); a = efface(net(a, .06) ** .78, (.80, .79, 1, .98)); gris("carpe", bords(a, .03, .34, .06, .05), 1100) # le tourbillon continue hors de la feuille : il s'efface au lieu d'être coupé
def oie():
    """Seitei : une oie sauvage pique vers l'eau"""
    a, _ = encre(coupe(photo(54674), (.02, .012, .98, .985)), 1300, t0=8, t1=54, k=300); a = efface(net(a, .09), (.75, .70, .95, .95)); gris("oie", bords(a), 1100)
def chouette():
    """Nichokuan : une chouette sous la lune"""
    a, _ = encre(coupe(photo(77198), (.292, .058, .708, .945)), 1100, t0=7, t1=50, k=200); h, w = a.shape; a = net(a, .08)[int(.418 * h):int(.862 * h), :int(.74 * w)]; gris("chouette", bords(a, .2, .02, .05, .02), 760)
def aigle():
    """Kyosai : un rapace sur une branche enneigée"""
    a, _ = encre(coupe(photo(54638), (.025, .015, .975, .985)), 1300, t0=9, t1=52, k=200); a = efface(net(a, .09), (.77, .80, .97, .99)); gris("aigle", bords(a, .03, .02, .03, .04), 1100)
def fuji():
    """Kyosai : le mont Fuji"""
    a, _ = encre(coupe(photo(54610), (.025, .015, .975, .985)), 1300, t0=6, t1=50, k=200); a = efface(net(a, .06), (.83, .10, .99, .34)); gris("fuji", bords(a, .03, .03, .05, .04), 1100)
def grue():
    """Taki Katei : une grue dans les vagues, sous les pêches"""
    a, _ = encre(coupe(photo(57163), (.03, .025, .985, .975)), 1700, t0=8, t1=54, k=120); a = efface(net(a, .09), (.90, .02, .995, .25)); gris("grue", bords(a, .03, .02, .03, .03), 1400)
def album(nom, n, boite, *mots, W=1200, pli=None, t1=30, gros=.55):
    """Hokusai, vingt-cinq dessins préparatoires pour un livre de guerriers (numéro 50915). boite : la scène dans la photo ; mots : les
    inscriptions, à effacer ; pli : la pliure du milieu, en part de la scène ; gros : le trait, très fin, est épaissi pour rester
    lisible sur un téléphone"""
    a, _ = encre(coupe(photo(50915, n), boite), 1600, t0=7, t1=t1, k=70); a = net(a, .12); a = np.maximum(a, gros * cv2.dilate(a, np.ones((3, 3), np.uint8)))
    if pli: # on l'enlève là où il n'y a rien autour : dans un vêtement, elle ne se voit pas
        c = slice(int((pli - .012) * a.shape[1]), int((pli + .012) * a.shape[1])); vide = 1 - np.clip(cv2.blur(a, (161, 61))[:, c] * 9, 0, 1); a[:, c] = np.clip(a[:, c] - 1.6 * vide * cv2.blur(cv2.morphologyEx(a[:, c], cv2.MORPH_OPEN, np.ones((41, 1), np.uint8)), (1, 9)), 0, 1)
    gris(nom, bords(efface(a, *mots, flou=4), .03, .03, .03, .03), W)
def origine(): album("origine", 1, (.17, .13, .80, .84), (.12, .02, .235, .24), (.70, .70, .87, .99), pli=.51, t1=22, gros=.8)
def tenaille(): album("tenaille", 13, (.17, .125, .80, .85), (.80, .09, .93, .36), pli=.508)
def pierre(): album("pierre", 12, (.17, .125, .80, .845), (.72, .0, .985, .27), (.76, .24, .93, .345), pli=.503, t1=24, gros=.7)
def serpent(): album("serpent", 16, (.17, .125, .80, .85), (.0, .0, .185, .245), (.0, .24, .085, .37), pli=.503, t1=38, gros=.2)
def tresors(): album("tresors", 0, (.50, .16, .815, .74), W=1000, t1=26, gros=.6)
def branche():
    """Tan'yu : une branche de prunier. Un tronc, des bifurcations : l'image d'un plan de jeu"""
    a, _ = encre(coupe(photo(49099), (.352, .30, .925, .985)), 1700, t0=11, t1=36, k=200, q=75); a = efface(net(a, .2), (.955, 0, 1, .22), (0, .36, .03, 1)); gris("branche", bords(a, .02, .02, .02, .02), 1300)
# ---------- D'une laque, l'or ----------
def baie():
    """Anonyme : le couvercle d'une boîte laquée, une baie au clair de lune. Photographié en biais : redressé jusqu'à ce que la lune
    soit ronde, puis séparé en plans (mer, pins, lune) pour que la page leur donne de la profondeur"""
    im = photo(45500); f = lambda x, y: (1050 + 2 * x, 120 + 2 * y); W, H = 1200, 3260
    M = cv2.getPerspectiveTransform(np.float32([f(98, 26), f(574, 26), f(634, 1040), f(40, 1040)]), np.float32([(0, 0), (W, 0), (W, H), (0, H)]))
    L = lab(cv2.warpPerspective(im, M, (W, H), flags=cv2.INTER_LANCZOS4))[..., 0]; p = cv2.resize(L, None, fx=.25, fy=.25, interpolation=cv2.INTER_AREA)
    # le voile du studio sur le noir
    v = cv2.GaussianBlur(cv2.erode(cv2.GaussianBlur(p, (0, 0), 1.5), cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (25, 25))), (0, 0), 14); v = cv2.resize(np.minimum(v, 24), (W, H), interpolation=cv2.INTER_CUBIC)
    a = np.clip((L - v - 13) / 33, 0, 1) ** 1.15; y, x = np.mgrid[0:H, 0:W].astype(np.float32); r = np.hypot(x - 854, y - 274); sans = doux(r, 176, 186); cote = doux(x, 14, 70) * doux(W - x, 14, 70)
    d = a * sans * cote * doux(y, 330, 470) * doux(1190 - y, 0, 150) * (1 - ((x > 540) & (y > 1085)).astype(np.float32)); gris("baie-mer", d[330:1190], 1000, 66)
    d = a * doux(x, 8, 60) * doux(W - x, 6, 40) * doux(y, 1085, 1150) * doux(3150 - y, 0, 260); gris("baie-pins", d[1085:3150], 1000, 66)
    g = cv2.GaussianBlur(L, (0, 0), 1); m = np.median(g[r < 150]); t = np.clip(.86 + (g - m) * .035, .55, 1) * np.clip(165 - r, 0, 1); gris("lune", t[274 - 170:274 + 170, 854 - 170:854 + 170], 340, 80)

def poudre():
    """Anonyme : le ciel d'une écritoire laquée. On ne garde que les grains d'or, sans la brume entre eux"""
    im = photo(53695)[424:760, 262:1262]; L = lab(im)[..., 0]; h, w = L.shape; y, x = np.mgrid[0:h, 0:w].astype(np.float32); t = L - cv2.GaussianBlur(cv2.morphologyEx(L, cv2.MORPH_OPEN, np.ones((5, 5), np.uint8)), (0, 0), 2); a = np.clip((t - 9) / 26, 0, 1)
    a *= doux(np.hypot(x - 698, y - 158), 66, 74) * (1 - ((x > 90) & (x < 420) & (y > 132 + np.abs(x - 246) * .86)).astype(np.float32)); gris("poudre", a * doux(y, 6, 40) * doux(x, 0, 40) * doux(w - x, 0, 40) * doux(h - y, 0, 200), 1000, 70)

# ---------- L'aube ----------
def aube():
    """Kyosai : un vol de corbeaux à l'aube. L'arbre d'un côté, les oiseaux de l'autre ; son petit soleil s'en va, celui de Zeshin le remplace"""
    im = photo(54611)[70:3720, 70:2713]; a, im2 = encre(im, 1700, t0=6, t1=44, k=120); h, w = a.shape; X, Y = grille(h, w); A = lab(im2)[..., 1]
    a *= 1 - .9 * doux(cv2.GaussianBlur(A, (0, 0), 2) - np.median(A), 3, 7); a = efface(a, (.913, .171, .973, .309), flou=3)
    vol = (X < .315) & (Y < .166) & ~((X > .237) & (Y > .114)); seul = net(a, .07); seul[(X < .326) & (Y < .171) & ~((X > .237) & (Y > .114))] = 0
    gris("aube", seul * doux(X, .02, .06) * doux(1 - X, 0, .03) * doux(Y, 0, .02) * doux(1 - Y, 0, .03), 1200)
    v = np.where(vol, net(a, .22), 0); gris("vol", v[int(.029 * h):int(.171 * h), int(.053 * w):int(.315 * w)], 500)
def soleil():
    """Zeshin : le soleil levant. Son rouge et sa brume, sans la soie"""
    im = photo(57195); H = im.shape[0]; k = H / 1300; s = im[int(32 * k):int(1240 * k), int(126 * k):int(480 * k)]; Z = lab(s); h, w = Z.shape[:2]; A = Z[..., 1]; b = np.median(A[-600:-200]); al = np.clip((A - b - 3) / (np.percentile(A, 99.5) - b - 3), 0, 1)
    q = w / 475; cx, cy, r = 240 * q, 843 * q, 165 * q; g = Z[..., 0]; t = np.clip(cv2.GaussianBlur(al, (61, 9), 0) - (g - cv2.GaussianBlur(g, (0, 0), 14)) * .02, 0, 1); y, x = np.mgrid[0:h, 0:w].astype(np.float32); d = np.hypot(x - cx, y - cy)
    x0, x1, y0, y1 = [int(v) for v in (cx - r - 3, cx + r + 3, cy - r - 3, cy + r + 3)]; gris("soleil", (np.clip(r - d, 0, 1) * (.72 + .28 * t))[y0:y1, x0:x1], 380, 78)
    trou = d < r * 1.04; l = np.array([np.median(t[i][~trou[i]]) if (~trou[i]).any() else 0 for i in range(h)]); m = cv2.GaussianBlur(np.where(trou, l[:, None] + 0 * t, t), (81, 3), 0)[int(215 * q):int(690 * q)]; Y = grille(*m.shape)[1]; gris("brume", m * doux(Y, 0, .3) * doux(1 - Y, 0, .35), 600, 50)

# ---------- Les affiches des cours (4.2) ----------
# clé : numéro au musée, cadre (gauche, haut, droite, en parts de la photo ; la hauteur suit, 4/3 de la largeur), puis ce qu'on efface
# (signatures, cachets, en parts du cadre). La peinture remplit la carte : une encre noire, transparente, posée sur la couleur du cours.
AFFICHES = dict(corbeau=(54627, (.04, .03, .96), (.0, .72, .17, .97)), neige=(54640, (.05, .04, .95), (.74, .72, .97, .99)), faucon=(45723, (.235, .205, .835)), chat=(54626, (.05, .03, .95), (.80, .73, .97, .97)), grue=(53409, (.29, .3, .70), (.86, .0, .98, .19)),
    herons=(78135, (.20, .375, .80), (.0, .9, .15, 1)), faisan=(57278, (.115, .01, .62)), kintaro=(49102, (.03, .012, .97)), saule=(54642, (.05, .03, .95), (.80, .36, .98, .70)), bambou=(54618, (.05, .03, .95), (.74, .78, .92, .99)), pins=(54609, (.05, .03, .95), (.80, .74, .98, .97)),
    lune=(54631, (.05, .03, .95), (.0, .74, .17, .97)), automne=(54673, (.05, .03, .95), (.08, .66, .22, .82)), cerisier=(54644, (.05, .03, .95), (.72, .68, .88, .85)))
FORCE = dict(faucon=1.75, chat=1.35, grue=1.7, herons=1.6, automne=1.35, cerisier=1.3) # les encres douces, un peu renforcées
def affiche(nom, num, cadre, *boites, W=720):
    im = photo(num); h, w = im.shape[:2]; x0, y0, x1 = cadre; l = (x1 - x0) * w; im = im[int(y0 * h):min(h, int(y0 * h + l * 4 / 3)), int(x0 * w):int(x1 * w)]; im = cv2.resize(im, (W, W * 4 // 3), interpolation=cv2.INTER_AREA)
    if boites:
        m = np.zeros(im.shape[:2], np.uint8); H = im.shape[0]
        for a, b, c, d in boites: m[int(b * H):int(d * H), int(a * W):int(c * W)] = 255
        g = cv2.GaussianBlur(im, (0, 0), 3); fond = cv2.inpaint(cv2.resize(g, None, fx=.25, fy=.25, interpolation=cv2.INTER_AREA), cv2.resize(m, None, fx=.25, fy=.25, interpolation=cv2.INTER_NEAREST), 6, cv2.INPAINT_TELEA)
        k = cv2.GaussianBlur(m.astype(np.float32) / 255, (0, 0), 5)[..., None]; im = (im * (1 - k) + cv2.resize(fond, (W, H), interpolation=cv2.INTER_CUBIC) * k).astype(np.uint8)
    # la soie ou le papier devient transparent ; ce qui est plus sombre devient de l'encre
    g = (im @ np.array([.11, .59, .30])).astype(np.float32); p = cv2.resize(g, None, fx=.18, fy=.18, interpolation=cv2.INTER_AREA); f = cv2.GaussianBlur(cv2.morphologyEx(p, cv2.MORPH_CLOSE, np.ones((31, 31), np.uint8)), (0, 0), 14); f = cv2.resize(f, (W, im.shape[0]))
    a = np.clip((1 - np.clip(g / np.maximum(f, 1), 0, 1) - .05) / .72 * FORCE.get(nom, 1), 0, 1) ** .92 * .95; f = os.path.join(SORTIE, "a", nom + ".webp")
    Image.fromarray(np.dstack([np.full_like(a, 9), np.full_like(a, 9), np.full_like(a, 16), a * 255]).astype(np.uint8), "RGBA").save(f, quality=60, method=6, alpha_quality=62); return f"a/{nom} {os.path.getsize(f) // 1024} Ko"

def tortue():
    """Hokusai (attribué) : une tortue à longue queue, signe de longue vie"""
    a, _ = encre(coupe(photo(57252), (.045, .13, .92, .9)), 1500, t0=18, t1=64, k=60); a = net(a, .1)
    n, lb, st, _ = cv2.connectedComponentsWithStats((a > .25).astype(np.uint8), connectivity=8); petit = np.array([s[4] < 60 for s in st]); petit[0] = False; a[cv2.dilate((petit[lb]).astype(np.uint8), np.ones((5, 5), np.uint8)) > 0] = 0
    gris("tortue", bords(a, .02, .02, .02, .02), 1300)

TOUT = dict(prise=prise, lutteurs=lutteurs, tigre=tigre, rugit=rugit, carpe=carpe, oie=oie, chouette=chouette, aigle=aigle, fuji=fuji, grue=grue, origine=origine, tenaille=tenaille, pierre=pierre, serpent=serpent, tresors=tresors, branche=branche, baie=baie, poudre=poudre, aube=aube, soleil=soleil, tortue=tortue)
if __name__ == "__main__":
    cv2.setNumThreads(1); L = sys.argv[1:] or [*TOUT, *("a:" + k for k in AFFICHES)]
    for n in [n for n in L if n in TOUT]: TOUT[n]()
    with ThreadPoolExecutor(4) as ex: print(*ex.map(lambda n: affiche(n[2:], *AFFICHES[n[2:]]), [n for n in L if n.startswith("a:")]), sep="  ")
