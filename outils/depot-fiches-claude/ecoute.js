// L'écoute d'une vidéo envoyée par l'app, par Whisper sur GitHub (workflow ecoute.yml).
//   node ecoute.js prochaine            → id=…, envoi=…, langue=…, images=1 (si "vue": true) de la prochaine demande à écouter (rien s'il n'y en a pas)
//   node ecoute.js assemble <id> <dir>  → les morceaux transcrits (dir/morceau-*.json) deviennent les phrases de la demande :
//      découpées au mot près, mots mal entendus corrigés (LEX_OUIE), termes du lexique entendus (lexFor). Pas de traduction :
//      Claude traduit lui-même. Rien d'entendu : resultats/<id>.json dit l'erreur à l'app.
"use strict";
const fs = require("fs"), vm = require("vm"), path = require("path");
const [cmd, id, dir] = process.argv.slice(2);
const lire = f => { try { return JSON.parse(fs.readFileSync(f, "utf8")); } catch { return null; } };
if (cmd === "prochaine") {
  for (const f of fs.readdirSync("demandes").filter(f => f.endsWith(".json")).sort()) {
    const d = lire(path.join("demandes", f)), i = f.replace(/\.json$/, "");
    if (d?.envoi && !d.lignes && !fs.existsSync(`resultats/${i}.json`)) {
      console.log(`id=${i}\nenvoi=${d.envoi}\nlangue=${String(d.langue || "en").slice(0, 2).toLowerCase()}\nimages=${d.vue === true || d.images === true ? "1" : ""}`); break; } }
  process.exit(0);
}
if (cmd === "assemble") {
  const F = `demandes/${id}.json`, D = lire(F); if (!D) throw new Error("demande introuvable : " + id);
  const P = fs.existsSync(dir) ? fs.readdirSync(dir).filter(f => /^morceau-\d+\.json$/.test(f)).map(f => lire(path.join(dir, f))).filter(Boolean) : [];
  const ctx = vm.createContext({}); vm.runInContext(fs.readFileSync("lexique.js", "utf8") + "\n;this.LEX=LEX;this.LEX_OUIE=LEX_OUIE;this.lexFor=lexFor;this.lexAlt=lexAlt;", ctx);
  const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const OUIE = ctx.LEX_OUIE.map(([a, b]) => [new RegExp(`\\b${esc(a)}(s?)\\b`, "gi"), b]);
  const fix = t => OUIE.reduce((t, [r, b]) => t.replace(r, (m, s) => b + s), t);
  const W = P.flatMap(p => p.lignes || []).sort((a, b) => a.s - b.s), S = [], CJK = /[\u3040-\u30ff\u3400-\u9fff]/; let cur = null, fin = 0;
  /* 3.1 : une liste de vidéos bout à bout : une phrase ne passe jamais d'une vidéo à la suivante */
  const VD = (D.videos || []).map(v => v.debut), quelle = t => VD.filter(d => t >= d - .5).length;
  for (const seg of W) for (const [t, w] of (seg.mots?.length ? seg.mots : [[seg.s, " " + seg.dit]])) {
    /* sans ponctuation, une vraie pause coupe aussi (2.132) ; chinois et japonais ont leurs propres points, et pas d'espaces */
    if (cur && t - fin > 1.5 && cur.dit.length > (CJK.test(cur.dit) ? 40 : 160)) { S.push(cur); cur = null; }
    if (cur && VD.length && quelle(t) !== quelle(fin)) { S.push(cur); cur = null; }
    if (!cur) cur = {s: Math.round(t), dit: ""};
    cur.dit += w; fin = t;
    if (/[.?!。！？…]["'”」』]?\s*$/.test(w) || cur.dit.length > (CJK.test(cur.dit) ? 120 : 400)) { S.push(cur); cur = null; } }
  if (cur) S.push(cur);
  /* Whisper répète parfois la même phrase en boucle sur un silence ou de la musique : on n'en garde qu'une */
  const memes = t => t.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim(); for (let i = S.length - 1; i > 1; i--) if (memes(S[i].dit) === memes(S[i - 1].dit) && memes(S[i].dit) === memes(S[i - 2].dit)) S.splice(i, 1);
  const lignes = S.map(x => ({s: x.s, dit: fix(x.dit.replace(/\s+/g, " ").trim())})).filter(x => x.dit).map((x, i) => ({id: "L" + i, ...x}));
  const dur = Math.round(Math.max(0, ...P.map(p => +p.dur || 0))) || null;
  if (!lignes.length) {
    fs.writeFileSync(`resultats/${id}.json`, JSON.stringify({erreur: P.length ? "Whisper n'a entendu aucune phrase dans cette vidéo (son coupé, ou musique seule ?)." : "La vidéo envoyée n'a pas pu être lue sur GitHub (envoi incomplet ?). Renvoie-la depuis l'app."}));
    console.log("rien d'entendu : erreur déposée"); process.exit(0); }
  const tout = lignes.map(x => x.dit).join("\n");
  const lexique = ctx.lexFor(tout).map(([r, t, w, d, v]) => { const alt = [v, ...ctx.lexAlt(t, tout)].filter(Boolean).join(", "); return {terme: t, ecrire: w, sens: d, rubrique: r, ...(alt ? {aussi: alt} : {})}; });
  /* la langue vraiment entendue : l'app a pu garder « Anglais » pour un cours en portugais */
  const vote = {}; P.forEach(p => { if (p.langue) vote[p.langue] = (vote[p.langue] || 0) + (p.lignes || []).length; });
  const langue = Object.entries(vote).sort((a, b) => b[1] - a[1])[0]?.[0], voulue = String(D.langue || "en").slice(0, 2).toLowerCase();
  const {envoi, morceaux, taille, ...rest} = D;
  const O = {...rest, ...(langue && langue !== voulue ? {langue} : {}), v: 3, duree: dur || D.duree || null, transcription: "whisper", vu: [], carnet: D.carnet || []};
  /* une phrase par ligne de fichier : sur une seule ligne, un cours de plus de 50 min ne se lisait pas en entier (2.132) */
  const rang = A => "[\n" + A.map(x => JSON.stringify(x)).join(",\n") + "]";
  fs.writeFileSync(F, JSON.stringify(O).slice(0, -1) + `,\n"lignes":${rang(lignes)},\n"lexique":${rang(lexique)}}\n`);
  console.log(`${lignes.length} phrases, ${lexique.length} termes du lexique, ${P.length} morceaux, ${dur} s`);
}
