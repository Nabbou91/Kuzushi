/* La pieuvre de l'icône, gravée comme sur une médaille : node outils/cadran/medaille.js
   L'encre du dessin devient un relief (plus elle est dense, plus elle monte), puis on calcule ce qu'une lumière venue d'en haut à
   gauche y accroche. L'image ne contient que des clairs et des ombres : posée sur la nuit, l'ivoire ou l'or, elle en prend la matière.
     icons/medaille.webp  le grand cadran (jour de repos, semaine complète)      icons/pieuvre.webp  la silhouette de l'avatar */
const { chromium } = require("playwright"), fs = require("fs"), path = require("path"), R = path.join(__dirname, "../..");
(async () => { const b = await chromium.launch(), p = await b.newPage(); p.on("pageerror", e => { console.error(e.message); process.exitCode = 1; });
  const F = await p.evaluate(async u => { const S = 660, im = new Image(); im.src = u; await im.decode(); const T = (w, h = w) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return [c, c.getContext("2d", {willReadFrequently:true})]; };
    const [c, x] = T(S); x.drawImage(im, 130, 133, 764, 764, 0, 0, S, S); const D = x.getImageData(0, 0, S, S).data, A = new Float32Array(S * S);
    /* la crème de l'icône est l'encre ; le sceau rouge et l'anneau peint restent dehors (le cadran a déjà le sien) */
    for (let i = 0; i < S * S; i++) { const l = (D[i * 4] * .3 + D[i * 4 + 1] * .59 + D[i * 4 + 2] * .11 - 34) / 204, X = i % S / S, Y = (i / S | 0) / S; A[i] = D[i * 4] - D[i * 4 + 2] > 60 || X > .85 && Y > .85 ? 0 : Math.max(0, Math.min(1, l)); }
    const flou = (Z, n) => { for (let k = 0; k < n; k++) { const N = new Float32Array(S * S); for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { let t = 0, q = 0; for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) { const X = Math.max(0, Math.min(S - 1, x + i)), Y = Math.max(0, Math.min(S - 1, y + j)), w = (2 - Math.abs(i)) * (2 - Math.abs(j)); t += Z[Y * S + X] * w; q += w; } N[y * S + x] = t / q; } Z = N; } return Z; };
    const f1 = flou(A, 2), f2 = flou(f1, 12), H = f1.map((v, i) => v * .6 + f2[i] * 1.5);
    const [o, y] = T(S), I = y.createImageData(S, S), at = (X, Y) => H[Math.max(0, Math.min(S - 1, Y)) * S + Math.max(0, Math.min(S - 1, X))];
    for (let Y = 0; Y < S; Y++) for (let X = 0; X < S; X++) { const i = Y * S + X, gx = at(X + 1, Y) - at(X - 1, Y), gy = at(X, Y + 1) - at(X, Y - 1), v = gx * .62 + gy * .78, r = Math.hypot(X - S / 2, Y - S / 2) / (S / 2), bord = Math.max(0, Math.min(1, (.985 - r) / .05)), q = v * (v > 0 ? 2.3 : 2.7), g = q > 0 ? 255 : 0; I.data[i * 4] = I.data[i * 4 + 1] = I.data[i * 4 + 2] = g; I.data[i * 4 + 3] = Math.round(Math.min(.9, Math.abs(q)) * bord * 255 / 14) * 14; }
    y.putImageData(I, 0, 0); const [m, z] = T(192), J = (() => { const [a, b] = T(S), d = b.createImageData(S, S); for (let i = 0; i < S * S; i++) d.data[i * 4 + 3] = A[i] * 255; b.putImageData(d, 0, 0); return a; })(); z.imageSmoothingQuality = "high"; z.drawImage(J, 0, 0, 192, 192);
    return {medaille:o.toDataURL("image/webp", .6), pieuvre:m.toDataURL("image/webp", .7)}; }, "data:image/png;base64," + fs.readFileSync(path.join(R, "icons/icon-1024.png")).toString("base64"));
  for (const [k, u] of Object.entries(F)) { const f = Buffer.from(u.split(",")[1], "base64"); fs.writeFileSync(path.join(R, "icons", k + ".webp"), f); console.log(k + ".webp", Math.round(f.length / 1024) + " Ko"); }
  await b.close(); })();
