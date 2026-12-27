/* ============================== L'AMBIANCE (4.7) ==============================
   « j'aime bien les fonds, sauf que c'est juste un petit bout, et le reste de la page est vraiment monotone, sombre et uni. J'aimerais que
   tout le fond soit accordé avec l'image, et que ça fasse une ambiance avec. »

   La page est donc le sol sur lequel la scène se reflète : l'image se renverse sous elle-même et s'étire jusqu'en bas, de plus en plus floue,
   comme une lumière sur de l'eau. Rien n'est inventé, ni ajouté au paquet : ce sont les couleurs de l'image, à leur place, calculées sur
   l'appareil dans une toute petite toile (72 points de large) que l'écran agrandit. Elle ne coûte rien : aucun flou n'est demandé au
   navigateur, et rien ne bouge quand on ne touche à rien.

   On lit dessus : la lumière de chaque point est plafonnée la nuit (AMB_L), et a un plancher le jour. Un texte posé n'importe où sur la page
   reste donc lisible, quelle que soit l'image ; ambiance.test.js le mesure.

     ambPeint    la toile d'une page : les couleurs de l'image, leur reflet, et trois couleurs pour les voiles ;
     ambPose     la met dans #aura, derrière la page, et fond l'ancienne dans la nouvelle ;
     ambCopie    la page qui s'en va (mouv.js) emporte la sienne. */
"use strict";
/* La lumière que la page ne dépasse pas la nuit, ou sous laquelle elle ne descend pas le jour : une page d'onglet, une page où l'on étudie */
const AMB_L = [[.0255, .0125], [.76, .85]];
/* 4.7.1, le juste milieu : « pour les fond desfois c'est un peu trop ». La vivacité que la page ne dépasse pas, telle que l'œil la voit, près de l'image
   puis tout en bas (la nuit, le jour) ; et la part de lumière perdue en descendant. Mesuré à mi-chemin entre la 4.6, presque noire, et la 4.7.0 */
const AMB_C = [[.13, .074], [.066, .038]], AMB_F = [.52, .45];
/* Une couleur dans les mesures de l'œil (OKLab), ramenée sous la vivacité m, en douceur : un rouge vif perd beaucoup, un gris bleu presque rien */
const amVif = (E, m) => { const l = Math.cbrt(.4122214708 * E[0] + .5363325363 * E[1] + .0514459929 * E[2]), a = Math.cbrt(.2119034982 * E[0] + .6806995451 * E[1] + .1073969566 * E[2]), b = Math.cbrt(.0883024619 * E[0] + .2817188376 * E[1] + .6299787005 * E[2]), L = .2104542553 * l + .793617785 * a - .0040720468 * b; let A = 1.9779984951 * l - 2.428592205 * a + .4505937099 * b, B = .0259040371 * l + .7827717662 * a - .808675766 * b;
  const c = Math.hypot(A, B); if (c < 1e-5) return; const k = m * (1 - Math.exp(-c / m)) / c; A *= k; B *= k; const x = (L + .3963377774 * A + .2158037573 * B) ** 3, y = (L - .1055613458 * A - .0638541728 * B) ** 3, z = (L - .0894841775 * A - 1.291485548 * B) ** 3;
  E[0] = Math.max(0, 4.0767416621 * x - 3.3077115913 * y + .2309699292 * z); E[1] = Math.max(0, -1.2684380046 * x + 2.6097574011 * y - .3413193965 * z); E[2] = Math.max(0, -.0041960863 * x - .7034186147 * y + 1.707614701 * z); };
const AMB = {el:null, cle:null, cache:new Map(), p:new Map()};
const amLin = Float32Array.from({length:256}, (_, i) => i <= 10 ? i / 3294.6 : ((i / 255 + .055) / 1.055) ** 2.4);
const amS = v => v <= 0 ? 0 : v >= 1 ? 255 : 255 * (v <= .0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - .055);
const amCo = h => [1, 3, 5].map(i => amLin[parseInt(h.slice(i, i + 2), 16)]);
const amHex = c => "#" + c.map(v => Math.round(amS(v)).toString(16).padStart(2, "0")).join("");
const amLu = (r, g, b) => .2126 * r + .7152 * g + .0722 * b;
const amDoux = t => (t = clamp(t, 0, 1), t * t * (3 - 2 * t));
/* Un flou : trois moyennes glissantes de suite, dans chaque sens ; les bords se prolongent. Quatre voies : la couleur, pesée par sa vivacité, et ce
   poids. Sans lui, le bleu et l'orange d'une même image donnaient un brun de boue. */
function amFlou(A, w, h, s){
  const r = Math.max(1, Math.round((Math.sqrt(4 * s * s + 1) - 1) / 2)), n = 2 * r + 1; let S = Float32Array.from(A), T = new Float32Array(A.length);
  for (let k = 0; k < 6; k++) { const H = k % 2 === 0, L = H ? h : w, N = H ? w : h, pas = H ? 4 : 4 * w, saut = H ? 4 * w : 4;
    for (let l = 0; l < L; l++) for (let c = 0; c < 4; c++) { const o = l * saut + c, a = S[o], z = S[o + (N - 1) * pas]; let m = a * r; for (let i = 0; i < r; i++) m += S[o + Math.min(i, N - 1) * pas];
      for (let i = 0; i < N; i++) { m += i + r < N ? S[o + (i + r) * pas] : z; T[o + i * pas] = m / n; m -= i - r >= 0 ? S[o + (i - r) * pas] : a; } }
    [S, T] = [T, S]; }
  return S;
}
/* W, H : l'écran ; y1 : là où la scène finit, son reflet commence ; j : le jour ; q : le calme (0, un onglet ; 1, une page où l'on étudie) ;
   haut, lum : l'ombre et la lumière de la scène ; dessine(x) : elle, dans les mesures de l'écran */
function ambPeint({W, H, y1, j, q, haut, lum, dessine}){
  const cw = W >= 700 ? 112 : 72, k = cw / W, hs = Math.max(8, Math.round(y1 * k)), ho = Math.max(hs, Math.round(H * k)), su = Math.min(2.4, Math.max(1, W / 390)) * k, Y1 = y1 * k, cap = AMB_L[j ? 1 : 0][0] * (1 - q) + AMB_L[j ? 1 : 0][1] * q, T = (w, h) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; };
  const s = T(cw, hs), x = s.getContext("2d", {willReadFrequently:true}); x.imageSmoothingQuality = "high"; x.fillStyle = amHex(haut); x.fillRect(0, 0, cw, hs); x.save(); x.scale(k, k); dessine(x); x.restore();
  const D = x.getImageData(0, 0, cw, hs).data, A = new Float32Array(cw * hs * 4);
  for (let i = 0; i < D.length; i += 4) { const r = amLin[D[i]], g = amLin[D[i + 1]], b = amLin[D[i + 2]], M = Math.max(r, g, b), v = .1 + ((M - Math.min(r, g, b)) / (M + .02)) ** 1.5; A[i] = r * v; A[i + 1] = g * v; A[i + 2] = b * v; A[i + 3] = v; }
  /* la teinte d'un gris : l'ombre de la scène. Un jaune ou un vert d'olive, une fois sombre, fait de la boue : il penche vers elle aussi ; et si elle est brune, vers le grenat */
  const boue = (r, g, b) => { const M = Math.max(r, g, b), d = M - Math.min(r, g, b); if (d < 1e-6 || M === b) return 0; const h = M === r ? 60 * (g - b) / d : 120 + 60 * (b - r) / d; return amDoux((h - 7) / 17) * amDoux((112 - h) / 30); };
  const lh = amLu(...haut) || .1, ll = amLu(...lum) || .1, bh = j ? 0 : .7 * boue(...haut), te = haut.map((v, i) => Math.max(0, (j ? v / lh * .5 + lum[i] / ll * .5 : 1 + (v / lh - 1) * 1.3) * (1 - bh) + [2.7, .56, .5][i] * bh));
  /* une couleur c, amenée à la lumière n, sa vivacité multipliée par v, teintée de a ; puis le plafond, ou le plancher */
  const E = [0, 0, 0], regle = (r, g, b, n, v, a, pale) => { const l = Math.max(1e-6, amLu(r, g, b)), z = n / l; E[0] = r * z; E[1] = g * z; E[2] = b * z; for (let c = 0; c < 3; c++) { const u = Math.max(0, n + (E[c] - n) * v) * (1 - a) + (1 + (te[c] - 1) * pale) * n * a; E[c] = j ? Math.min(1, u) : u; } const m = amLu(E[0], E[1], E[2]);
    if (!j) { if (m > cap) for (let c = 0; c < 3; c++) E[c] *= cap / m; } else { const n = Math.min(E[0], E[1], E[2]), w = Math.max(0, (cap - m) / Math.max(.02, 1 - m), (.34 - n) / (1 - n)); /* le jour, un pastel : aucune couleur ne crie, même un gazon en plein soleil */ if (w > 0) for (let c = 0; c < 3; c++) E[c] = E[c] * (1 - w) + w; } };
  /* 1. les couleurs : un premier flou, puis chaque point prend sa lumière et sa vivacité. Le reste ne fait plus que des moyennes : rien ne tache */
  const B = amFlou(A, cw, hs, 9 * su), M = new Float32Array(cw * hs * 4), L = []; for (let i = 0; i < B.length; i += 4) { const v = B[i + 3]; B[i] /= v; B[i + 1] /= v; B[i + 2] /= v; if (i % 20 === 0) L.push(amLu(B[i], B[i + 1], B[i + 2])); }
  L.sort((a, b) => a - b); const p9 = Math.max(.004, L[L.length * .85 | 0]), p5 = Math.max(.01, L[L.length >> 1]);
  for (let i = 0; i < B.length; i += 4) { const r = B[i], g = B[i + 1], b = B[i + 2], X = Math.max(r, g, b, 1e-5), gris = 1 - Math.min(1, 1.5 * (X - Math.min(r, g, b)) / X), l = amLu(r, g, b), z = j ? 1.1 * l / p5 : 2.8 * l / p9, bo = boue(r, g, b);
    regle(r, g, b, (j ? 1 : cap) * z / (1 + z), j ? 1.3 : 1.45, Math.min(.9, j ? .06 + .4 * gris + .3 * bo : .1 + .5 * gris + .8 * bo), 1); for (let c = 0; c < 3; c++) M[i + c] = j ? E[c] * .84 + .16 : E[c]; M[i + 3] = 1; }
  /* 2. le reflet : l'image renversée sous elle-même, étirée jusqu'en bas s'il le faut, plus floue à mesure qu'elle s'éloigne (et derrière la scène, d'où elle ne se voit que quand on défile) */
  const F = [14, 34, 76].map(v => amFlou(M, cw, hs, v * su)), O = new Float32Array(cw * ho * 3), rr = Math.min(1, (ho - Y1) / Y1), m = [0, 0, 0], G = [];
  for (let y = 0; y < ho; y++) { const d = Math.max(0, (y - Y1) / Math.max(1, ho - Y1)), v = y < Y1 ? y : Y1 - d * rr * Y1, a = clamp(Math.floor(v), 0, hs - 1), b = Math.min(hs - 1, a + 1), f = clamp(v - a, 0, 1), n = y < Y1 ? .7 + .9 * amDoux(((Y1 - y) / k - 50) / 170) : .7 + 1.3 * amDoux(d * 1.9), i = Math.min(1, Math.floor(n)), e = n - i;
    const N = F[i], Q = F[i + 1], p00 = (1 - f) * (1 - e), p01 = f * (1 - e), p10 = (1 - f) * e, p11 = f * e, g = 1 - AMB_F[j ? 1 : 0] * d, h = j ? AMB_F[1] * d : 0, bas = y > Y1 - 60 * k;
    for (let X = 0; X < cw; X++) { const A0 = (a * cw + X) * 4, B0 = (b * cw + X) * 4, o = (y * cw + X) * 3; for (let c = 0; c < 3; c++) O[o + c] = (N[A0 + c] * p00 + N[B0 + c] * p01 + Q[A0 + c] * p10 + Q[B0 + c] * p11) * g + h; if (bas && X % 3 === 0) { G.push(amLu(O[o], O[o + 1], O[o + 2])); for (let c = 0; c < 3; c++) m[c] += O[o + c]; } } }
  /* 3. l'étalonnage : mélanger des couleurs les éteint. La page reprend sa lumière (le plus clair touche le plafond), sa vivacité, et aucun coin ne reste noir. Tout en haut, la couleur de la barre d'état */
  for (let c = 0; c < 3; c++) m[c] /= G.length; G.sort((a, b) => a - b); const p8 = Math.max(1e-4, G[G.length * .8 | 0]), f0 = j ? 0 : .22;
  for (let y = 0; y < ho; y++) { const t = amDoux(y / k / 66), d = clamp((y - Y1) / Math.max(1, ho - Y1), 0, 1), vif = AMB_C[j ? 1 : 0][0] * (1 - d) + AMB_C[j ? 1 : 0][1] * d; for (let o = y * cw * 3, z = o + cw * 3; o < z; o += 3) { const r = O[o] * (1 - f0) + m[0] * f0, g = O[o + 1] * (1 - f0) + m[1] * f0, b = O[o + 2] * (1 - f0) + m[2] * f0, l = amLu(r, g, b), X = Math.max(r, g, b, 1e-5), gris = 1 - Math.min(1, 2.2 * (X - Math.min(r, g, b)) / X);
      regle(r, g, b, j ? l : cap * (1 - Math.exp(-1.7 * l / p8)), j ? 1.6 : 1.3, (j ? .5 : .4) * gris, j ? .3 : 1); amVif(E, vif); if (!j) { const m = amLu(E[0], E[1], E[2]); if (m > cap) for (let c = 0; c < 3; c++) E[c] *= cap / m; } for (let c = 0; c < 3; c++) O[o + c] = haut[c] * (1 - t) + E[c] * t; } }
  const moy = (x0, x1, a, b) => { const m = [0, 0, 0]; let n = 0; for (let y = clamp(Math.round(a * k), 0, ho - 1); y <= clamp(Math.round(b * k), 0, ho - 1); y++) for (let X = Math.round(x0 * cw); X < x1 * cw; X++) { const o = (y * cw + X) * 3; for (let c = 0; c < 3; c++) m[c] += O[o + c]; n++; } return m.map(v => v / Math.max(1, n)); };
  /* tout en bas, une seule couleur : la page y disparaît sous la barre */
  const vb = moy(0, 1, H - 128, H - 70); for (let y = Math.max(0, Math.floor((H - 130) * k)); y < ho; y++) { const t = amDoux((y / k - H + 130) / 66); for (let o = y * cw * 3, z = o + cw * 3; o < z; o++) O[o] = O[o] * (1 - t) + vb[o % 3] * t; }
  const el = T(cw, ho), z = el.getContext("2d"), I = z.createImageData(cw, ho); for (let i = 0, o = 0; i < I.data.length; i += 4) { for (let c = 0; c < 3; c++) I.data[i + c] = amS(O[o++]) + .5; I.data[i + 3] = 255; } z.putImageData(I, 0, 0);
  el.className = "am-c"; el.setAttribute("aria-hidden", "true"); const v = (...a) => amHex(moy(...a).map(z => j ? z * .7 + .3 : z * .55)); /* un voile passe sur l'image, plus vive que la page : un peu plus sombre qu'elle la nuit, un peu plus clair le jour */
  el.amb = {va:v(0, .62, y1 - 120, y1 + 6), vm:v(0, .6, 84, 210), vl:amHex(moy(0, .7, y1 - 40, y1 + 20)), vp:amHex(moy(0, 1, 206, 244)), vb:amHex(vb)}; return el;
}
/* Une image, en petit, une fois pour toutes : c'est la seule étape qui coûte (elle se décode en entier). aniAvance la fait d'avance, quand l'app est tranquille */
function ambPetit(f){ const n = ANI.m.files[f]?.[0], i = ANI.k[f]; if (AMB.p.has(n)) return AMB.p.get(n); if (!i?.naturalWidth) return null; const w = Math.min(200, i.naturalWidth), c = document.createElement("canvas"); c.width = w; c.height = Math.max(1, Math.round(w * i.naturalHeight / i.naturalWidth)); const x = c.getContext("2d"); x.imageSmoothingQuality = "high"; x.drawImage(i, 0, 0, w, c.height); AMB.p.set(n, c); return c; }
/* La scène k, dessinée comme anime.js l'a posée : ses couleurs, son image, ses lueurs, celui qui passe devant */
function ambScene(k, {x0, y0, u, t, W, y1}){ const C = ANI.m.scenes[k]; return x => {
  if (C.c.length) { const [a, b] = [C.c[0][1], C.c[C.c.length - 1][1]].map(v => y0 + v * u), g = x.createLinearGradient(0, a, 0, Math.max(a + 1, b)); C.c.forEach(([z, y]) => g.addColorStop(clamp((y0 + y * u - a) / Math.max(1, b - a), 0, 1), z)); x.fillStyle = g; x.fillRect(0, 0, W, y1); }
  const im = C.f && ambPetit(C.f), [ix, iy, iw] = t || C.i || [0, 0, 390]; if (im) { x.globalAlpha = .8; x.drawImage(im, 0, 0, W, y1); x.globalAlpha = 1; x.drawImage(im, x0 + ix * u, y0 + iy * u, iw * u, iw * u * im.height / im.width); } /* d'abord étirée partout : là où l'image s'arrête, sa couleur continue */
  C.h.forEach(([hx, hy, rx, ry, z, o]) => { x.save(); x.globalAlpha = o; x.translate(x0 + hx * u, y0 + hy * u); x.scale(rx * u, ry * u); const g = x.createRadialGradient(0, 0, 0, 0, 0, 1); g.addColorStop(0, z); g.addColorStop(1, z + "00"); x.fillStyle = g; x.fillRect(-1, -1, 2, 2); x.restore(); });
  const f = C.g && ambPetit(C.g.f); if (f) { const [fx, fy, fw] = C.g.i; x.drawImage(f, x0 + fx * u, y0 + fy * u, fw * u, fw * u * f.height / f.width); } }; }
/* Le héros d'un cours, sur ses couleurs : la page du cours et ses fiches */
const ambHero = (k, W, y1) => x => { const h = ANI.m.heros[k], im = ambPetit(h.f), [a, b, c] = h.c, g = x.createRadialGradient(W * .64, y1 * .4, 0, W * .64, y1 * .4, y1 * .95); g.addColorStop(0, c); g.addColorStop(.5, b); g.addColorStop(1, a); x.fillStyle = g; x.fillRect(0, 0, W, y1);
  if (im) { const w = Math.min(W, 460) * .66; x.drawImage(im, W - w * 1.02, y1 * .06, w, w * im.height / im.width); } };
/* Yagura a sa peinture à elle (bg.js), à l'heure qu'il est : son ciel, son soleil, son eau. Ses couleurs, comme celles d'un héros : la nuit, puis le jour */
const AMB_T = {nuit:[["#c9d6ff", "#0b1226", "#0a1020", "#1a2740", "#121c30", "#273858", "#1a2740"], ["#34508f", "#dfe7f7", "#eef2fa", "#ffffff", "#f8faff", "#ffffff", "#edf2fc"]],
  or:[["#ffbf8c", "#24204a", "#150f20", "#34273f", "#241b2e", "#4a3854", "#33273f"], ["#9c4a24", "#f9dfd2", "#faf0ea", "#ffffff", "#fffaf7", "#ffffff", "#fdf0e9"]],
  jour:[["#bfe0ff", "#16365c", "#0c1a2c", "#1c3552", "#12263c", "#2a4a6e", "#1c3552"], ["#1c5f9e", "#cfe4f5", "#eef5fb", "#ffffff", "#f7fbff", "#ffffff", "#e9f3fc"]]};
const ambHeure = () => { const h = TOUR.phase(); return AMB_T[h] ? h : "or"; };
const ambTour = (W, y1) => x => { const Q = TOUR.pal(), r = y1 * .74, d = (a, b, L) => { const g = x.createLinearGradient(0, a, 0, b); L.forEach(([t, c]) => g.addColorStop(t, c)); x.fillStyle = g; x.fillRect(0, a, W, b - a + 1); }; d(0, r, Q.sky); d(r, y1, Q.water); const g = x.createRadialGradient(W * .14, r * .8, 0, W * .14, r * .8, W * .42); g.addColorStop(0, `rgba(${Q.path},.8)`); g.addColorStop(1, `rgba(${Q.path},0)`); x.fillStyle = g; x.fillRect(0, 0, W, y1); };
/* Le calme : une page où l'on lit et où l'on révise reste sombre ; la page d'un cours et les réglages sont entre les deux */
const ambCalme = () => ANI.x.s ? 0 : /^(fiche:|cartes|devine|quiz|edit:|carte:)/.test(state.sub || "") ? 1 : .5;
/* G : où anime.js vient de poser la scène ; sans elle, la même image, à sa place habituelle, sans qu'on la voie */
/* Rien ici ne doit pouvoir gêner la page : au moindre ennui (une toile refusée par le navigateur), elle garde son dégradé */
function ambPose(G){ try { ambMet(G); } catch (e) { ambOte(); } }
function ambMet(G){
  const hote = document.getElementById("aura"), X = ANI.x, p = hote && X?.p, m = p && /^(s|h|t)-(\w+?)(?:-([nj]))?$/.exec(p), S = m?.[1] === "s" && ANI.m?.scenes[m[2]], he = m?.[1] === "h" && ANI.m?.heros[m[2]], to = m?.[1] === "t" && AMB_T[m[2]];
  if (!S && !he && !to) return ambOte(); if (S && X.s && !G) return; /* aniCadre va le dire */
  const F = (S ? [S.f, S.g?.f] : he ? [he.f] : []).filter(Boolean), W = hote.clientWidth, H = hote.clientHeight, q = ambCalme(), j = S ? S.j : m[3] === "j", u0 = Math.max(1, W >= 700 ? 1.42 : W / 390), g = G || {x0:W >= 700 ? W - 390 * u0 : (W - 390 * u0) / 2, y0:0, u:u0, W, y1:S ? Math.min(H * .56, S.m[3] * u0) : Math.min(H * .5, 420)};
  if (!W || !H) return; g.y1 = clamp(g.y1, 120, H * .9);
  const cle = [p, ...F.map(f => ANI.m.files[f]?.[0]), W, H, q, ...[g.x0, g.y0, g.u * 100, g.y1].map(Math.round)].join("|"); if (AMB.cle === cle) return; AMB.cle = cle;
  /* pas encore décodée : la page garde l'ambiance d'avant, elle vient dès que l'image est là */
  const manque = F.filter(f => !ambPetit(f)); if (manque.length) { Promise.all(manque.map(ambIm)).then(ok => { if (AMB.cle !== cle) return; AMB.cle = null; if (ok.every(Boolean)) ambPose(G); }); return; }
  let el = AMB.cache.get(cle); if (!el) { const P = S ? S.p : he ? he[j ? "q" : "p"] : to[j ? 1 : 0]; el = ambPeint({W, H, y1:g.y1, j, q, haut:amCo(P[1]), lum:amCo(P[0]), dessine:S ? ambScene(m[2], g) : he ? ambHero(m[2], W, g.y1) : ambTour(W, g.y1)}); AMB.cache.set(cle, el); if (AMB.cache.size > 14) AMB.cache.delete(AMB.cache.keys().next().value); }
  const la = AMB.el; AMB.el = el; el.cle = cle; el.className = la && la !== el && !calm() ? "am-c vient" : "am-c"; hote.append(el); if (la && la !== el) { if (calm()) la.remove(); else setTimeout(() => { if (AMB.el !== la) la.remove(); }, 420); }
  const B = document.body.style; for (const [n, c] of Object.entries(el.amb)) B.setProperty("--" + n, c); document.documentElement.classList.add("amb-on");
}
const ambIm = f => { aniUrl(f); return Promise.resolve(ANI.q[f]).then(() => { if (!ANI.u[f]) return false; const i = ANI.k[f] ||= new Image(); if (!i.src) i.src = ANI.u[f]; return i.naturalWidth ? true : i.decode().then(() => true, () => false); }); };
function ambOte(){ if (!AMB.el && !AMB.cle) return; AMB.el?.remove(); AMB.el = AMB.cle = null; document.documentElement.classList.remove("amb-on"); ["va", "vm", "vl", "vp", "vb"].forEach(n => document.body.style.removeProperty("--" + n)); }
/* La page qui s'en va garde la sienne, et les couleurs de ses voiles, jusqu'au bout ; la recherche, qui couvre toute la page, prend celle de dessous */
function ambCopie(el, p){ const a = AMB.el; if (!a) return; try { const c = document.createElement("canvas"); c.width = a.width; c.height = a.height; c.className = "am-c"; c.setAttribute("aria-hidden", "true"); c.getContext("2d").drawImage(a, 0, 0); el.prepend(c); if (p) for (const n of ["va", "vm", "vl"]) p.style.setProperty("--" + n, a.amb[n]); } catch {} }
/* Une carte posée devant la scène : du verre dépoli, on devine l'image derrière sans qu'elle gêne la lecture */
const AMB_P = ".card,.list,.today,.st,.finish,.goal,.fc-d,.cmore,.hint-card,.tips,.jw,.jw-c,.smw,.sm-t,.sm-l,.sm-b,.daynote,.pn-g,.mj-me,.mj-l,.cr-l,.su-k,.su-l,.su-cal,.cp-d,.st-l,.dn-l,.rg-l,.ai-l,.pf-th,.dr-jour";
function ambVerre(bas){ view().querySelectorAll(AMB_P).forEach(e => e.classList.toggle("vr", oePlace(e).y < bas - 20 && !e.parentElement.closest(".vr"))); }
/* La fin d'une séance (aniFin) : la sienne, dans son écran à elle */
function ambFin(el, k, g){ const C = ANI.m.scenes[k], h = el.querySelector(".fin-oe"), W = el.clientWidth, H = el.clientHeight, F = [C.f, C.g?.f].filter(f => f && !ANI.k[f]?.naturalWidth); if (!h || !W || !H) return; if (F.length) { Promise.all(F.map(ambIm)).then(ok => { if (el.isConnected && ok.every(Boolean)) ambFin(el, k, g); }); return; }
  try { const c = ambPeint({W, H, y1:g.y1, j:C.j, q:.2, haut:amCo(C.p[1]), lum:amCo(C.p[0]), dessine:ambScene(k, {...g, W})}); h.querySelector(".am-c")?.remove(); h.prepend(c); el.style.setProperty("--bg", c.amb.va); } catch {} }
aniStyle();
