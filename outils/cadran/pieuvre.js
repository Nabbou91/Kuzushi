/* La pieuvre de l'icône, en silhouette : node outils/cadran/pieuvre.js
   La crème du dessin devient une forme, sans couleur : la page lui donne la sienne (un masque, dans styles.css). Le sceau rouge reste dehors.
     icons/tako.webp     en grand, pour l'ouverture et l'image de lancement (lancement.js, à relancer ensuite)
     icons/pieuvre.webp  en petit, pour l'avatar
   Jusqu'à la 4.2, elle était gravée sur une médaille de métal : l'utilisateur n'aime pas les pièces. */
const { chromium } = require("playwright"), fs = require("fs"), path = require("path"), R = path.join(__dirname, "../..");
(async () => { const b = await chromium.launch(), p = await b.newPage(); p.on("pageerror", e => { console.error(e.message); process.exitCode = 1; });
  const F = await p.evaluate(async u => { const S = 764, im = new Image(); im.src = u; await im.decode(); const T = w => { const c = document.createElement("canvas"); c.width = c.height = w; return [c, c.getContext("2d", {willReadFrequently:true})]; };
    const [c, x] = T(S); x.drawImage(im, 130, 133, S, S, 0, 0, S, S); const D = x.getImageData(0, 0, S, S), d = D.data;
    for (let i = 0; i < S * S; i++) { const [r, v, l] = [d[i * 4], d[i * 4 + 1], d[i * 4 + 2]], a = (r * .3 + v * .59 + l * .11 - 34) / 204, X = i % S / S, Y = (i / S | 0) / S, rouge = r - l > 60 || X > .85 && Y > .85; d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = 0; d[i * 4 + 3] = rouge ? 0 : Math.round(Math.max(0, Math.min(1, a)) * 17) * 15; }
    x.putImageData(D, 0, 0); const [m, z] = T(192); z.imageSmoothingQuality = "high"; z.drawImage(c, 0, 0, 192, 192);
    return {tako:c.toDataURL("image/webp", .7), pieuvre:m.toDataURL("image/webp", .7)}; }, "data:image/png;base64," + fs.readFileSync(path.join(R, "icons/icon-1024.png")).toString("base64"));
  for (const [k, u] of Object.entries(F)) { const f = Buffer.from(u.split(",")[1], "base64"); fs.writeFileSync(path.join(R, "icons", k + ".webp"), f); console.log(k + ".webp", Math.round(f.length / 1024) + " Ko"); }
  await b.close(); })();
