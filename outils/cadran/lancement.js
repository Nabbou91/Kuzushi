/* Les images de lancement (dossier splash/) : le fond de l'ouverture (#intro), et rien d'autre.
   L'iPhone montre la sienne avant que la page existe, puis Koro-sensei arrive dessus : on ne voit qu'un écran de chargement. Jusqu'à la 4.5.0,
   elle portait déjà le logo et le cadran ; elle ne tombait jamais juste (la barre d'état n'a pas la même hauteur partout), et on voyait deux
   écrans : « ya une image qui apparait avant de voir le vrai écran de chargement ». N'y remettre aucun dessin.
     node outils/cadran/lancement.js     après avoir changé les couleurs de #intro ; puis changer aussi le « ?2 » des liens dans index.html */
const fs = require("fs"), path = require("path"), zlib = require("zlib"), R = path.join(__dirname, "../..");
/* largeur, hauteur, pixels par point, et la barre d'état : la page de l'app installée commence dessous, sa couleur est celle du haut du fond */
const T = [[375, 667, 2, 20], [414, 736, 3, 20], [375, 812, 3, 47], [414, 896, 2, 48], [414, 896, 3, 44], [390, 844, 3, 47], [428, 926, 3, 47], [393, 852, 3, 59], [430, 932, 3, 59], [402, 874, 3, 62], [420, 912, 3, 68], [440, 956, 3, 62]];
const css = fs.readFileSync(path.join(R, "styles.css"), "utf8"), lit = re => { const m = re.exec(css); if (!m) throw new Error("couleurs de #intro introuvables dans styles.css"); return [m[1], m[2]].map(c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16))); };
const C = {light:lit(/\n#intro\{--haut:(#[0-9a-f]{6});--bg:(#[0-9a-f]{6});/), dark:lit(/\(prefers-color-scheme:dark\)\{#intro\{--haut:(#[0-9a-f]{6});--bg:(#[0-9a-f]{6});/)};
const crc = b => { let c = ~0; for (const x of b) { c ^= x; for (let k = 0; k < 8; k++) c = c & 1 ? c >>> 1 ^ 0xedb88320 : c >>> 1; } return ~c >>> 0; };
const bloc = (t, d) => { const l = Buffer.alloc(4), c = Buffer.alloc(4), x = Buffer.concat([Buffer.from(t), d]); l.writeUInt32BE(d.length); c.writeUInt32BE(crc(x)); return Buffer.concat([l, x, c]); };
let n = 0;
for (const [theme, [haut, bas]] of Object.entries(C)) for (const [w, h, d, barre] of T) {
  const W = w * d, H = h * d, y0 = barre * d, L = Math.min(440, .54 * (h - barre)) * d, raw = Buffer.alloc((W * 3 + 1) * H);
  for (let y = 0; y < H; y++) { const t = Math.max(0, Math.min(1, (y + .5 - y0) / L)), c = haut.map((v, i) => Math.round(v + (bas[i] - v) * t)), o = y * (W * 3 + 1) + 1; raw[o - 1] = 1; for (let i = 0; i < 3; i++) raw[o + i] = c[i]; } /* une ligne d'une seule couleur : le premier pixel, puis zéro écart */
  const e = Buffer.alloc(13); e.writeUInt32BE(W, 0); e.writeUInt32BE(H, 4); e.set([8, 2, 0, 0, 0], 8);
  const f = Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), bloc("IHDR", e), bloc("IDAT", zlib.deflateSync(raw, {level:9})), bloc("IEND", Buffer.alloc(0))]);
  fs.writeFileSync(path.join(R, "splash", `splash-${theme}-${W}x${H}.png`), f); n += f.length; }
console.log(Math.round(n / 1024) + " Ko en tout");
