// L'écoute d'une vidéo envoyée par l'app, par Whisper sur GitHub (workflow ecoute.yml).
//   node ecoute.js prochaine            → id=…, envoi=…, langue=…, images=1 (sauf "images": false) de la prochaine demande à écouter (rien s'il n'y en a pas)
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
      console.log(`id=${i}\nenvoi=${d.envoi}\nlangue=${String(d.langue || "en").slice(0, 2).toLowerCase()}\nimages=${d.images === false ? "" : "1"}`); break; } }
  process.exit(0);
}
if (cmd === "assemble") {
  const F = `demandes/${id}.json`, D = lire(F); if (!D) throw new Error("demande introuvable : " + id);
  const P = fs.existsSync(dir) ? fs.readdirSync(dir).filter(f => /^morceau-\d+\.json$/.test(f)).map(f => lire(path.join(dir, f))).filter(Boolean) : [];
  const ctx = vm.createContext({}); vm.runInContext(fs.readFileSync("lexique.js", "utf8") + "\n;this.LEX=LEX;this.LEX_OUIE=LEX_OUIE;this.lexFor=lexFor;", ctx);
  const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const OUIE = ctx.LEX_OUIE.map(([a, b]) => [new RegExp(`\\b${esc(a)}(s?)\\b`, "gi"), b]);
  const fix = t => OUIE.reduce((t, [r, b]) => t.replace(r, (m, s) => b + s), t);
  const W = P.flatMap(p => p.lignes || []).sort((a, b) => a.s - b.s), S = []; let cur = null;
  for (const seg of W) for (const [t, w] of (seg.mots?.length ? seg.mots : [[seg.s, " " + seg.dit]])) {
    if (!cur) cur = {s: Math.round(t), dit: ""};
    cur.dit += w;
    if (/[.?!]["']?\s*$/.test(w) || cur.dit.length > 400) { S.push(cur); cur = null; } }
  if (cur) S.push(cur);
  const lignes = S.map(x => ({s: x.s, dit: fix(x.dit.replace(/\s+/g, " ").trim())})).filter(x => x.dit).map((x, i) => ({id: "L" + i, ...x}));
  const dur = Math.round(Math.max(0, ...P.map(p => +p.dur || 0))) || null;
  if (!lignes.length) {
    fs.writeFileSync(`resultats/${id}.json`, JSON.stringify({erreur: P.length ? "Whisper n'a entendu aucune phrase dans cette vidéo (son coupé, ou musique seule ?)." : "La vidéo envoyée n'a pas pu être lue sur GitHub (envoi incomplet ?). Renvoie-la depuis l'app."}));
    console.log("rien d'entendu : erreur déposée"); process.exit(0); }
  const lexique = ctx.lexFor(lignes.map(x => x.dit).join("\n")).map(([r, t, w, d, v]) => ({terme: t, ecrire: w, sens: d, rubrique: r, ...(v ? {aussi: v} : {})}));
  const {envoi, morceaux, taille, ...rest} = D;
  fs.writeFileSync(F, JSON.stringify({...rest, v: 3, duree: dur || D.duree || null, transcription: "whisper", lignes, vu: [], carnet: D.carnet || [], lexique}));
  console.log(`${lignes.length} phrases, ${lexique.length} termes du lexique, ${P.length} morceaux, ${dur} s`);
}
