// Une liste YouTube devient un seul cours (3.1) : le PC (faux yt-dlp), la branche, le son et les images remis bout à bout, les phrases, le contrôle.
// Usage : node essais/liste.js     (ffmpeg nécessaire ; tout se passe dans un dossier temporaire, avec un faux GitHub)
"use strict";
const fs = require("fs"), os = require("os"), path = require("path"), http = require("http"), {spawnSync, spawn, execFileSync} = require("child_process");
const R = path.join(__dirname, ".."), T = fs.mkdtempSync(path.join(os.tmpdir(), "tako-l-")), W = path.join(T, "d"); let ko = 0;
const dit = (n, ok, plus = "") => { if (!ok) ko++; console.log(`${ok ? "OK  " : "ÉCHEC"} ${n}${ok ? "" : " : " + String(typeof plus === "string" ? plus : JSON.stringify(plus)).slice(0, 700)}`); };
const sh = (exe, a, o = {}) => { const r = spawnSync(exe, a, {cwd:W, encoding:"utf8", maxBuffer:1e9, ...o}); return {c:r.status, t:(r.stdout || "") + (r.stderr || ""), o:r.stdout}; };
const lis = f => JSON.parse(fs.readFileSync(path.join(W, f), "utf8")), ecris = (f, o) => fs.writeFileSync(path.join(W, f), typeof o === "string" ? o : JSON.stringify(o));
(async () => {
  // trois vidéos : une note et une couleur chacune, de durées qui ne tombent pas juste ; une quatrième est privée
  const V = [["aaaaaaaaaaa", 7.4, 440, "red", "Захват руки сбоку (часть 1)"], ["bbbbbbbbbbb", 12, 880, "lime", "Захват руки снизу"], ["ccccccccccc", 5.9, 1320, "blue", "Захват туловища"]], bin = path.join(T, "bin"), src = path.join(T, "src"); fs.mkdirSync(bin); fs.mkdirSync(src);
  for (const [i, d, hz, c] of V) execFileSync("ffmpeg", ["-nostdin", "-loglevel", "error", "-f", "lavfi", "-i", `color=${c}:s=320x240:r=25:d=${d}`, "-f", "lavfi", "-i", `sine=${hz}:d=${d}`, "-shortest", "-pix_fmt", "yuv420p", path.join(src, i + ".mp4")]);
  fs.writeFileSync(path.join(bin, "yt-dlp"), `#!/usr/bin/env node
const fs = require("fs"), a = process.argv.slice(2), V = ${JSON.stringify(V)}, u = a.at(-1);
if (a.includes("--version")) return console.log("faux");
if (a.includes("--flat-playlist")) { if (/PLprive/.test(u)) { console.error("ERROR: The playlist does not exist."); process.exit(1); } const [de, a_] = a[a.indexOf("--playlist-items") + 1].split(":").map(Number); const L = [...V.map(x => [x[0], Math.floor(x[1]), "Ma liste", x[4]]), ["ddddddddddd", "NA", "Ma liste", "[Private video]"]]; return L.slice(de - 1, a_ || 99).forEach(x => console.log(x.join("\\t"))); }
const y = u.slice(-11), x = V.find(z => z[0] === y); if (!x) { console.error("ERROR: Video unavailable"); process.exit(1); }
const o = a[a.indexOf("-o") + 1].replace("%(ext)s", "mp4"); fs.copyFileSync(${JSON.stringify(src)} + "/" + y + ".mp4", o); console.log(Math.floor(x[1]) + "\\t" + x[4]);`); fs.chmodSync(path.join(bin, "yt-dlp"), 0o755);
  // le dépôt : une copie des scripts, et un « origin » local
  execFileSync("git", ["init", "-q", "--bare", "-b", "main", path.join(T, "origin.git")]); execFileSync("git", ["clone", "-q", path.join(T, "origin.git"), W], {stdio:"ignore"});
  for (const f of ["verifie.js", "plan.js", "phrases.js", "ecoute.js", "lexique.js", "lien.js", "montage.sh"]) fs.copyFileSync(path.join(R, f), path.join(W, f)); for (const d of ["demandes", "resultats"]) { fs.mkdirSync(path.join(W, d)); ecris(d + "/.garde", ""); }
  ecris("demandes/l1.json", {kuzushi:"demande", v:3, id:"l1", vue:true, titre:"", lien:"https://www.youtube.com/playlist?list=PLessai1234567", liste:{id:"PLessai1234567"}, langue:"ru-RU"});
  ecris("demandes/l2.json", {kuzushi:"demande", v:3, id:"l2", titre:"Partie", lien:"x", liste:{id:"PLessai1234567", de:2, a:3}, langue:"ru-RU"});
  ecris("demandes/l3.json", {kuzushi:"demande", v:3, id:"l3", titre:"", lien:"x", liste:{id:"PLprive1234567"}, langue:"ru-RU"});
  ecris("demandes/u1.json", {kuzushi:"demande", v:3, id:"u1", titre:"", lien:"https://www.youtube.com/watch?v=aaaaaaaaaaa", langue:"en-US"});
  const G = (...a) => sh("git", ["-c", "user.name=x", "-c", "user.email=x@x", ...a]); G("add", "-A"); G("commit", "-qm", "depart"); G("push", "-q", "origin", "HEAD:main"); G("branch", "-u", "origin/main");
  let relance = 0; const S = http.createServer((q, r) => { relance++; r.writeHead(204); r.end(); }); await new Promise(ok => S.listen(0, ok));
  const env = {...process.env, PATH:bin + ":" + process.env.PATH, RUNNER_TEMP:T, GITHUB_API_URL:`http://127.0.0.1:${S.address().port}`, GITHUB_REPOSITORY:"a/b", GH_TOKEN:"x", NO_PROXY:"127.0.0.1", no_proxy:"127.0.0.1"};
  const r = await new Promise(ok => { const p = spawn(process.execPath, ["lien.js", "telecharge"], {cwd:W, env}); let t = ""; p.stdout.on("data", x => t += x); p.stderr.on("data", x => t += x); p.on("close", c => ok({c, t})); }); S.close();
  const D = lis("demandes/l1.json"), v = D.videos || [];
  dit("le PC prend toute la liste, l'écoute repart une fois", r.c === 0 && v.length === 3 && relance === 1, r.t);
  dit("chaque vidéo a son début, une durée paire et un silence après", JSON.stringify(v.map(x => [x.yt[0], x.debut, x.duree])) === JSON.stringify([["a", 0, 8], ["b", 8, 14], ["c", 22, 6]]), v); // 7 s lues par yt-dlp → 8 ; 12 → 14 ; 5 → 6
  dit("titres, durée totale et adresse de la liste", v[0].titre === V[0][4] && D.duree === 28 && D.titre === "Ma liste" && /list=PLessai/.test(D.source), D);
  dit("une partie de liste (2 à 3)", lis("demandes/l2.json").videos?.map(x => x.yt[0] + x.debut).join() === "b0,c14", lis("demandes/l2.json"));
  dit("une liste introuvable le dit", /liste YouTube/.test(fs.existsSync(path.join(W, "resultats/l3.json")) && lis("resultats/l3.json").erreur || ""), r.t);
  { const u = lis("demandes/u1.json"); dit("un lien seul : comme avant", u.envoi === "envoi/u1" && !u.videos && u.duree === 7 && u.titre === V[0][4] && G("ls-tree", "--name-only", "origin/envoi/u1").o.trim() === "video.000", u); }
  // sur GitHub : le son, puis les images
  G("fetch", "-q", "--depth", "1", "origin", "refs/heads/envoi/l1"); let m = sh("bash", ["montage.sh", "son", "l1"]);
  const dur = +sh("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", "cours.opus"]).o; dit("le son fait la durée annoncée", Math.abs(dur - 28) < .1, m.t + dur);
  /* la note entendue à un instant : passages par zéro */
  const pcm = execFileSync("ffmpeg", ["-loglevel", "error", "-i", path.join(W, "cours.opus"), "-f", "s16le", "-ac", "1", "-ar", "16000", "-"], {maxBuffer:1e9}), S16 = new Int16Array(pcm.buffer, pcm.byteOffset, pcm.length >> 1);
  const note = t => { const A = S16.subarray(t * 16000, (t + .5) * 16000); let n = 0, mx = 0; for (let i = 1; i < A.length; i++) { if ((A[i] >= 0) !== (A[i - 1] >= 0)) n++; mx = Math.max(mx, Math.abs(A[i])); } return mx < 200 ? 0 : Math.round(n / 20) * 20; };
  const N = [1, 8.2, 19, 20.6, 22.2, 27].map(note), pres = (a, b) => Math.abs(a - b) <= 40; dit("chaque vidéo commence à sa seconde, un silence les sépare", pres(N[0], 440) && pres(N[1], 880) && pres(N[2], 880) && N[3] === 0 && pres(N[4], 1320) && pres(N[5], 1320), N);
  m = sh("bash", ["montage.sh", "images", "l1"]); const I = fs.readdirSync(path.join(W, "img")).sort();
  const coul = n => { const b = execFileSync("ffmpeg", ["-loglevel", "error", "-i", path.join(W, "img", String(n).padStart(5, "0") + ".jpg"), "-vf", "scale=1:1", "-f", "rawvideo", "-pix_fmt", "rgb24", "-"]); return b[0] > 150 ? "r" : b[1] > 150 ? "v" : b[2] > 150 ? "b" : "?"; };
  dit("l'image n° s/2+1 est bien celle de la seconde s", I.includes("00001.jpg") && coul(1) === "r" && coul(5) === "v" && coul(9) === "v" && coul(12) === "b", m.t + I.join());
  dit("aucun trou dans les images, même pendant le silence entre deux vidéos", I.length === 14 && coul(4) === "r" && coul(11) === "v" && coul(14) === "b", I.join());
  sh("rm", ["-rf", "img", "cours.opus"]); G("fetch", "-q", "--depth", "1", "origin", "refs/heads/envoi/u1"); m = sh("bash", ["montage.sh", "son", "u1"]); const du = +sh("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", "cours.opus"]).o; m = sh("bash", ["montage.sh", "images", "u1"]);
  dit("une vidéo seule : le son et les images comme avant", Math.abs(du - 7.4) < .15 && fs.readdirSync(path.join(W, "img")).length === 4, du + m.t);
  // l'écoute : une phrase ne passe pas d'une vidéo à l'autre, et les pages annoncent chaque vidéo
  fs.mkdirSync(path.join(W, "son")); const mots = (s, t) => ({s, e:s + 2, dit:t, mots:t.split(" ").map((w, i) => [s + i * .3, " " + w])});
  ecris("son/morceau-0.json", {i:0, dur:28, langue:"ru", lignes:[mots(1, "Возьми его правую руку двумя руками"), mots(8.1, "Подними плечо и зайди за спину."), mots(23, "Обхвати туловище двумя руками.")]});
  m = sh("node", ["ecoute.js", "assemble", "l1", "son"]); const E = lis("demandes/l1.json"); dit("une phrase par vidéo, « videos » gardé", E.lignes?.length === 3 && E.videos?.length === 3 && !E.envoi, m.t + JSON.stringify(E.lignes));
  m = sh("node", ["phrases.js", "l1"]).t; dit("les pages annoncent chaque vidéo", (m.match(/=== Vidéo \d sur 3 : /g) || []).length === 3 && /Vidéo 2 sur 3 : « Захват руки снизу », de 8 s à 22 s/.test(m), m);
  const l = (r, texte, ids, cite) => ({r, texte, ids, cite}), F = t => ({n:"Essai", a:"X", lang:"russe", d:"Essai", termes:[], ch:[
    {t:1, n:"Prendre le Russian tie", chap:"Russian tie", l:[l("idee", "Contrôler son bras", "L0", "правую руку двумя руками"), l("pos", "Debout", "L0", "Возьми его правую руку"), l("etape", "Attrape son bras droit à deux mains", "L0", "Возьми его правую руку"), l("ctrl", "Garde les deux mains sur son bras", "L0", "руку двумя руками"), {r:"vers", texte:"Russian tie"}]},
    {t, n:"Passer derrière lui", chap:"Underhook", l:[l("idee", "Arriver dans son dos", "L1", "зайди за спину"), l("pos", "Russian tie", "L1", "Подними плечо и"), l("etape", "Monte l'épaule", "L1", "Подними плечо и"), l("etape", "Passe derrière lui", "L1", "зайди за спину"), {r:"vers", texte:"Son dos"}]}]});
  ecris("resultats/l1.json", F(8)); m = sh("node", ["verifie.js", "l1"]); dit("les prises debout sont des positions, la fiche juste passe", m.c === 0, m.t); m = sh("node", ["plan.js", "l1"]); dit("le plan suit les prises", /== Russian tie — par « Prendre le Russian tie »/.test(m.t), m.t);
  ecris("resultats/l1.json", F(23)); m = sh("node", ["verifie.js", "l1"]); dit("une fiche qui ouvre la mauvaise vidéo est refusée", m.c === 1 && /commence dans la vidéo 3/.test(m.t), m.t);
  fs.rmSync(T, {recursive:true, force:true}); console.log(ko ? `\n${ko} échec(s)` : "\nTout passe."); process.exit(ko ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
