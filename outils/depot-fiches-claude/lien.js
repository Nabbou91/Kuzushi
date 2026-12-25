// Une vidéo YouTube donnée par son lien (demande avec "lien", sans "envoi") : le PC de la maison récupère le son
// (YouTube bloque les machines de GitHub, pas une connexion de la maison), le dépose dans la branche envoi/<id> comme si
// l'app avait envoyé la vidéo, puis relance l'Écoute (Whisper) : la suite ne change pas.
//   node lien.js prochaine   → id=… de la prochaine demande par lien (rien s'il n'y en a pas). Sur une machine de GitHub.
//   node lien.js telecharge  → sur le PC (runner « tako ») : yt-dlp, branche envoi/<id>, demande complétée, Écoute relancée.
//                              Avec "vue": true, il prend aussi l'image (480p au plus), pour que Claude voie ce qui est montré sans être dit.
// 3.1 : une liste YouTube entière, ou une partie ("liste":{"id":"PL…","de":1,"a":11}), devient un seul cours : les vidéos se suivent,
// et la demande dit où commence chacune ("videos":[{yt,titre,debut,duree}]). montage.sh les remet bout à bout sur GitHub.
// En cas d'échec, resultats/<id>.json dit l'erreur à l'app, qui s'arrête et le dit.
"use strict";
const fs = require("fs"), path = require("path"), { execFileSync } = require("child_process");
const cmd = process.argv[2];
const lire = f => { try { return JSON.parse(fs.readFileSync(f, "utf8")); } catch { return null; } };
const attend = () => fs.readdirSync("demandes").filter(f => f.endsWith(".json")).sort().map(f => [f.replace(/\.json$/, ""), lire(path.join("demandes", f))])
  .filter(([i, d]) => d?.lien && !d.envoi && !d.lignes && !fs.existsSync(`resultats/${i}.json`));
const ytId = s => (String(s || "").match(/(?:v=|youtu\.be\/|shorts\/|live\/|embed\/)([A-Za-z0-9_-]{11})/) || [])[1];
const run = (exe, args, opt = {}) => execFileSync(exe, args, { encoding: "utf8", maxBuffer: 64 << 20, ...opt }).trim();
const git = (...a) => run("git", a);

/* Une vidéo → {f: le fichier, dur, titre}. Le son seul (pas de conversion : ffmpeg le lit tel quel sur GitHub) ; node sert à déchiffrer la page de YouTube.
   YouTube refuse parfois un téléchargement (403) : on réessaie, puis avec d'autres clients.
   2.134 : avec l'image quand la demande le veut ; si elle ne vient pas, le son seul suffit pour faire les fiches. */
function prend(yt, tmp, vue) {
  const MWEB = ["--extractor-args", "youtube:player_client=mweb"], SON = "ba/b", FILM = "b[height<=480][filesize_approx<?900M]/bv*[height<=480][filesize_approx<?900M]+ba";
  let info = "", err = null;
  for (const [format, extra] of [...(vue ? [[FILM, []], [FILM, MWEB]] : []), [SON, []], [SON, []], [SON, MWEB], [SON, MWEB]]) {
    for (const f of fs.readdirSync(tmp)) fs.rmSync(path.join(tmp, f), { force: true });
    try { info = run("yt-dlp", ["--encoding", "utf-8", "-f", format, "--no-playlist", "--no-progress", "--no-warnings", ...extra, "-o", path.join(tmp, "son.%(ext)s"),
      "--print", "after_move:%(duration)s\t%(title)s", "--", "https://www.youtube.com/watch?v=" + yt]); err = null; break; }
    catch (e) { err = e; console.log("  essai raté : " + String(e.stderr || e.message).trim().split("\n").pop());
      if (/private|unavailable|removed|members/i.test(String(e.stderr || ""))) break; } }
  if (err) throw err;
  const [dur, ...t] = info.split("\n").pop().split("\t"), f = fs.readdirSync(tmp).find(x => x.startsWith("son."));
  if (!f) throw new Error("yt-dlp n'a rien téléchargé"); if (!(+dur > 0)) throw new Error("YouTube ne dit pas la durée de la vidéo");
  return { f: path.join(tmp, f), dur: +dur, titre: t.join("\t").trim() };
}

if (cmd === "prochaine") { const n = attend()[0]; if (n) console.log(`id=${n[0]}`); process.exit(0); }

if (cmd === "telecharge") (async () => {
  // yt-dlp installé par winget : le runner, lancé avant l'installation, n'a pas toujours le PATH à jour
  const W = path.join(process.env.LOCALAPPDATA || "", "Microsoft", "WinGet");
  const dirs = [path.join(W, "Links"), ...(fs.existsSync(path.join(W, "Packages")) ? fs.readdirSync(path.join(W, "Packages")).filter(d => /yt-dlp|Deno/i.test(d)).flatMap(d => { const p = path.join(W, "Packages", d);
    return [p, ...fs.readdirSync(p).map(x => path.join(p, x, "bin")).filter(b => fs.existsSync(b))]; }) : [])];
  process.env.PATH = [process.env.PATH, ...dirs].join(path.delimiter);
  console.log("yt-dlp " + run("yt-dlp", ["--version"]));
  git("config", "user.name", "Kuzushi fiches"); git("config", "user.email", "kuzushi-fiches@users.noreply.github.com");
  const pousse = msg => { git("add", "demandes", "resultats"); git("commit", "-q", "-m", msg);
    for (let k = 0; ; k++) { try { git("pull", "--rebase", "-q"); git("push", "-q"); return; } catch (e) { if (k >= 3) throw e; } } };
  let fait = 0;
  for (const [id, d] of attend()) {
    const tmp = path.join(process.env.RUNNER_TEMP || require("os").tmpdir(), "tako-" + id);
    fs.rmSync(tmp, { recursive: true, force: true }); fs.mkdirSync(tmp, { recursive: true });
    console.log(`${id} : ${d.lien}`);
    let quoi = "";
    try {
      let L, nomListe = "";
      if (d.liste) {
        const { id: pl, de = 1, a = "" } = d.liste; if (!/^[\w-]{12,}$/.test(pl || "")) throw new Error("ce n'est pas une liste YouTube");
        const t = run("yt-dlp", ["--encoding", "utf-8", "--flat-playlist", "--no-warnings", "--playlist-items", `${+de || 1}:${+a || ""}`, "--print", "%(id)s\t%(duration)s\t%(playlist_title)s\t%(title)s", "--", "https://www.youtube.com/playlist?list=" + pl]);
        L = t.split("\n").map(l => l.split("\t")).filter(x => /^[\w-]{11}$/.test(x[0]) && !/^\[(?:Private|Deleted) video\]$/i.test(x[3] || "")).map(([yt, s, p, ...n]) => { nomListe ||= p === "NA" ? "" : p; return { yt, s: +s || 0, titre: n.join(" ").trim() }; });
        L = L.filter((x, k) => L.findIndex(y => y.yt === x.yt) === k);
        if (!L.length) throw new Error("la liste est vide, privée ou introuvable"); if (L.length > 99) throw new Error(`la liste a ${L.length} vidéos, 99 au plus : prends-en une partie`);
        const h = L.reduce((n, x) => n + x.s, 0) / 3600; if (h > 5) throw new Error(`la liste dure ${h.toFixed(1)} h, 5 h au plus : prends-en une partie`);
      } else { const yt = ytId(d.lien); if (!yt) throw new Error("ce n'est pas un lien de vidéo YouTube"); L = [{ yt }]; }
      // la branche envoi/<id>, comme un envoi de l'app : des morceaux de 45 Mo (GitHub refuse un fichier de plus de 100 Mo)
      const arbre = [], videos = []; let taille = 0, morceaux = 0, debut = 0;
      for (const [n, x] of L.entries()) {
        quoi = d.liste ? `vidéo ${n + 1} sur ${L.length}, « ${x.titre} » : ` : "";
        const v = prend(x.yt, tmp, d.vue === true); console.log(`  ${quoi}${path.basename(v.f)}, ${(fs.statSync(v.f).size / 1e6).toFixed(1)} Mo, ${v.dur} s`);
        const t = fs.statSync(v.f).size, M = 45e6, src = fs.openSync(v.f, "r"), nb = Math.max(1, Math.ceil(t / M));
        for (let k = 0; k < nb; k++) {
          const B = Buffer.alloc(Math.min(M, t - k * M)), p = path.join(tmp, "morceau");
          for (let lu = 0; lu < B.length;) { const r = fs.readSync(src, B, lu, B.length - lu, k * M + lu); if (!r) break; lu += r; }
          fs.writeFileSync(p, B); arbre.push(`100644 blob ${git("hash-object", "-w", "--no-filters", p)}\t${d.liste ? "v" + String(n).padStart(2, "0") : "video"}.${String(k).padStart(3, "0")}\n`);
        }
        fs.closeSync(src); taille += t; morceaux += nb;
        /* une durée paire, une seconde de silence au moins entre deux vidéos : aucune phrase n'est à cheval, et les images (une toutes les 2 s) tombent juste */
        const duree = 2 * Math.ceil((Math.ceil(v.dur) + 1) / 2); videos.push({ yt: x.yt, titre: x.titre || v.titre, debut, duree }); debut += duree; x.dur = v.dur; x.titre ||= v.titre;
      }
      quoi = "";
      const tree = run("git", ["mktree"], { input: arbre.join("") });
      const cm = git("commit-tree", tree, "-m", `envoi ${id} (lien YouTube, son récupéré par le PC)`);
      git("push", "-q", "-f", "origin", `${cm}:refs/heads/envoi/${id}`);
      const D = lire(`demandes/${id}.json`);
      fs.writeFileSync(`demandes/${id}.json`, JSON.stringify({ ...D, envoi: `envoi/${id}`, morceaux, taille, duree: d.liste ? debut : Math.round(L[0].dur) || D.duree || null,
        titre: D.titre || (d.liste ? nomListe : L[0].titre) || "", source: d.liste ? "https://www.youtube.com/playlist?list=" + d.liste.id : "https://www.youtube.com/watch?v=" + L[0].yt, ...(d.liste ? { videos } : {}) }));
      pousse(`lien ${id} : son récupéré`); fait++;
    } catch (e) {
      const m = String(e.stderr || e.message || e).split("\n").filter(l => /ERROR|error/i.test(l)).pop() || String(e.message || e).split("\n")[0];
      console.log("  échec : " + quoi + m);
      const pourquoi = /private|Private video/i.test(m) ? "la vidéo est privée" : /unavailable|removed|not available/i.test(m) ? "la vidéo n'est pas disponible"
        : /Sign in|bot/i.test(m) ? "YouTube demande de se connecter, même depuis le PC" : /members|join/i.test(m) ? "la vidéo est réservée aux membres de la chaîne" : m.slice(0, 200);
      fs.writeFileSync(`resultats/${id}.json`, JSON.stringify({ erreur: d.liste ? `Le PC n'a pas pu récupérer la liste YouTube (${quoi}${pourquoi}).` : `Le PC n'a pas pu récupérer la vidéo YouTube (${pourquoi}). Télécharge-la, puis ajoute-la comme fichier.` }));
      pousse(`lien ${id} : échec`);
      try { console.log("  " + run(process.execPath, ["previens.js", id])); } catch {} /* le téléphone est prévenu (2.144) */
    } finally { fs.rmSync(tmp, { recursive: true, force: true }); }
  }
  // l'Écoute ne part pas toute seule d'un push fait par l'action : on la relance
  if (fait) {
    const r = await fetch(`${process.env.GITHUB_API_URL || "https://api.github.com"}/repos/${process.env.GITHUB_REPOSITORY}/actions/workflows/ecoute.yml/dispatches`, { method: "POST",
      headers: { Authorization: `Bearer ${process.env.GH_TOKEN}`, Accept: "application/vnd.github+json" }, body: JSON.stringify({ ref: "main" }) });
    console.log(`Écoute relancée : ${r.status}`); if (!r.ok) process.exitCode = 1;
  }
})().catch(e => { console.error(e); process.exit(1); });
