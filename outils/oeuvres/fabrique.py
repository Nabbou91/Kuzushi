"""La fabrique des œuvres de Tako (4.1).

    python3 outils/oeuvres/fabrique.py            tout refaire
    python3 outils/oeuvres/fabrique.py tigre g:araignee   seulement ces fichiers

Il prend les photos du Metropolitan Museum of Art (licence CC0, accès libre) dans leur dépôt public
(storage.googleapis.com/gcs-public-data--met/<numéro>/0.jpg), les garde dans CACHE, et écrit dans oeuvres/ :
  - les scènes : une image grise, où le gris dit la force du trait (0 : rien, 255 : plein). oeuvres.js la teinte à l'écran, en or la
    nuit, en encre le jour. D'une laque on garde l'or (ce qui est plus clair que le noir), d'une peinture l'encre (ce qui est plus
    sombre que la soie) ;
  - la lune et le soleil ;
  - les gardes de sabre, détourées, jours compris.
Il faut numpy, opencv et pillow. La liste des œuvres est dans LISEZMOI.md."""
import os, sys, io, urllib.request
from concurrent.futures import ThreadPoolExecutor
import cv2, numpy as np
from PIL import Image
Image.MAX_IMAGE_PIXELS = None
ICI = os.path.dirname(os.path.abspath(__file__)); SORTIE = os.path.normpath(os.path.join(ICI, "..", "..", "oeuvres")); CACHE = os.environ.get("CACHE_MET", os.path.join(os.path.expanduser("~"), ".cache", "tako-met"))
os.makedirs(CACHE, exist_ok=True); os.makedirs(os.path.join(SORTIE, "g"), exist_ok=True)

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

# ---------- Les gardes de sabre ----------
# clé : numéro au musée, réglages du détourage
GARDES = dict(pieuvre=(30046,), phenix=(29929,), dragon=(29534,), lune=(34919,), eclair=(29954,), grue=(30002, dict(lisse=4)), araignee=(35143, dict(petit=.00012, lisse=1)), bambou=(24623,), chevaux=(34977,), roue=(29982, dict(lisse=4)), paulownia=(28604,), filets=(30017,), heron=(24712,),
    libellules=(30075,), lierre=(29977, dict(lisse=3.5)), eventails=(29984, dict(petit=.0002, lisse=1.2)), ajoure=(30025, dict(petit=.0002, gr=2.4, lisse=1.2)), fuji=(26407,), argent=(23060, dict(petit=.006, plein=((.79, .42), (.72, .36), (.80, .50), (.76, .46)))), fleur=(30074, dict(lisse=3)), vigne=(30089,), pivoines=(23059,), pluviers=(30042,), pavillons=(34925, dict(lisse=3)), pecheur=(24626, dict(bord=34)),
    vague=(30005, dict(lisse=4.5)), lions=(34421, dict(gr=3.2, Lo=34)), tigre=(26335, dict(petit=.0004, lisse=2)), gourdes=(29510,), volubilis=(30060, dict(lisse=3.5)), corbeaux=(34453, dict(gr=3, Lo=40, lisse=3)))
def surface(L, m):
    h, w = L.shape[:2]; X, Y = grille(h, w); X = X - .5; Y = Y - .5; A = np.stack([X ** i * Y ** j for i in range(3) for j in range(3 - i)], -1).reshape(-1, 6); m = m.reshape(-1); o = np.zeros_like(L)
    for c in range(3): k = np.linalg.lstsq(A[m], L[..., c].reshape(-1)[m], rcond=None)[0]; o[..., c] = (A @ k).reshape(h, w)
    return o
def garde(nom, num, r=None, T=600, marge=.06):
    """Est papier ce qui a la teinte du fond et son grain lisse, même dans l'ombre d'un jour ; est métal le reste. L'ombre portée est
    dans l'image : la lumière vient d'en haut, partout dans l'app"""
    r = r or {}; Lo, gr, ch, petit = r.get("Lo", 46), r.get("gr", 1.15), 5.5, r.get("petit", .0006)
    im = cv2.resize(photo(num), None, fx=.5, fy=.5, interpolation=cv2.INTER_AREA); H, W = im.shape[:2]; Z = lab(im); p = cv2.resize(Z, (W // 4, H // 4), interpolation=cv2.INTER_AREA); h, w = p.shape[:2]; m = np.zeros((h, w), bool); b = max(4, h // 40); m[:b] = m[-b:] = True; m[:, :b] = m[:, -b:] = True
    for _ in range(6): F = surface(p, m); d = p - F; m = (np.abs(d[..., 0]) < 7) & (np.hypot(d[..., 1], d[..., 2]) < 5)
    F = cv2.resize(F, (W, H), interpolation=cv2.INTER_CUBIC); d = cv2.GaussianBlur(Z, (0, 0), .8) - F; c = np.hypot(d[..., 1], d[..., 2]); g = Z[..., 0]; hp = cv2.erode(cv2.blur(np.abs(g - cv2.GaussianBlur(g, (0, 0), 1.4)), (7, 7)), np.ones((9, 9), np.uint8))
    papier = ((np.abs(d[..., 0]) < 9) & (c < ch)) | ((c < ch) & (hp < gr) & (g > Lo) & (d[..., 0] < 9)); O = cv2.morphologyEx((~papier).astype(np.uint8), cv2.MORPH_OPEN, np.ones((3, 3), np.uint8)); O = cv2.morphologyEx(O, cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (5, 5)))
    if r.get("bord"): C = cv2.morphologyEx(np.pad(O, 80), cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (r["bord"] * 2 + 1,) * 2))[80:-80, 80:-80]; X, Y = grille(H, W); O = np.where(np.abs(X - .5) > .27, C, O).astype(np.uint8) # un reflet mangeait le bord
    n, lb, st, _ = cv2.connectedComponentsWithStats(O); O = (lb == 1 + np.argmax(st[1:, 4])).astype(np.uint8); n, lb, st, _ = cv2.connectedComponentsWithStats(1 - O, connectivity=4); pt = np.array([s[4] < W * H * petit for s in st]); pt[0] = False; O[pt[lb]] = 1; B = np.argwhere(O) if r.get('plein') else None
    for x, y in r.get("plein", ()): # de faux jours : du métal aussi clair que le papier
        (y0, x0), (y1, x1) = B.min(0), B.max(0); v = lb[int(y0 + y * (y1 - y0)), int(x0 + x * (x1 - x0))]
        if v: O[lb == v] = 1
    O = (cv2.GaussianBlur(O.astype(np.float32), (0, 0), r.get("lisse", 6)) > .5).astype(np.uint8) # le contour, sans ses petites dents
    k = 5 if r.get("lisse", 6) > 4 else 3; O = cv2.erode(O, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (k, k))) # et sans le liseré du papier
    ys, xs = np.where(O); cc = max(np.ptp(xs), np.ptp(ys)); cx, cy = (xs.min() + xs.max()) / 2, (ys.min() + ys.max()) / 2; k = cc * (1 + 2 * marge) / T; sg = max(.5, k * .42); Mx = np.float32([[1 / k, 0, T / 2 - cx / k], [0, 1 / k, T * (.5 - marge * .22) - cy / k]])
    a = cv2.warpAffine(cv2.GaussianBlur(O.astype(np.float32), (0, 0), sg), Mx, (T, T)); q = cv2.warpAffine(cv2.GaussianBlur(im.astype(np.float32) * O[..., None], (0, 0), sg), Mx, (T, T))
    glisse = lambda dy, s: cv2.warpAffine(cv2.GaussianBlur(a, (0, 0), T * s), np.float32([[1, 0, 0], [0, 1, T * dy]]), (T, T)); om = 1 - (1 - .42 * glisse(.004, .004)) * (1 - .5 * glisse(.022, .018)); A = a + om * (1 - a); C = np.where(A[..., None] > .003, q / np.maximum(A[..., None], .003), 0)
    f = os.path.join(SORTIE, "g", nom + ".webp"); Image.fromarray(np.dstack([np.clip(C[..., ::-1], 0, 255), A * 255]).astype(np.uint8), "RGBA").save(f, quality=80, method=6, alpha_quality=70); return f"g/{nom} {os.path.getsize(f) // 1024} Ko"

TOUT = dict(prise=prise, lutteurs=lutteurs, tigre=tigre, rugit=rugit, carpe=carpe, oie=oie, chouette=chouette, aigle=aigle, fuji=fuji, grue=grue, origine=origine, tenaille=tenaille, pierre=pierre, serpent=serpent, tresors=tresors, branche=branche, baie=baie, poudre=poudre, aube=aube, soleil=soleil)
if __name__ == "__main__":
    cv2.setNumThreads(1); L = sys.argv[1:] or [*TOUT, *("g:" + k for k in GARDES)]
    for n in [n for n in L if n in TOUT]: TOUT[n]()
    with ThreadPoolExecutor(4) as ex: print(*ex.map(lambda n: garde(n[2:], *GARDES[n[2:]]), [n for n in L if n.startswith("g:")]), sep="  ")
