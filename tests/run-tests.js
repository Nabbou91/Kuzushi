#!/usr/bin/env node
/* Lanceur de tests Playwright : parallèle, matrice réduite, filtres par nom.
   npm test                    → tous les tests, plusieurs en même temps
   npm test -- plancours jeu   → seulement les tests dont le nom contient « plancours » ou « jeu »
   JOBS=4 npm test             → forcer le nombre d'exécutions simultanées (par défaut : jusqu'à 8)
   CS=dark npm test            → un seul thème pour tous les tests (vérification ciblée)

   Matrice : les tests listés dans VISUAL vérifient l'apparence (rendu, captures clair+sombre) ;
   les autres ne vérifient que la logique et les données : un seul thème suffit.
   Chaque exécution garde sa sortie dans un journal à part : un échec affiche le journal
   du seul test fautif, sans mélanger les 50 autres. */
"use strict";
const { spawn } = require("child_process");
const fs = require("fs");
const os = require("os");
const path = require("path");

const ROOT = path.join(__dirname, "..");

/* Les tests qui passent en clair ET en sombre. Les autres tournent en clair seulement.
   Pour faire basculer un test d'une liste à l'autre : changer son nom ici. */
const VISUAL = new Set(['accueil', 'ajout', 'ouverture', 'oeuvres', 'anime', 'anime-ecrans', 'ambiance', 'cadran', 'direct', 'guide', 'hanche', 'comparer', 'tapis', 'suivi', 'force-ecrans', 'mouvements', 'lecture', 'perso', 'drill', 'lecteur', 'devine',
  "ergonomie", "fonds", "recup",               // couleurs, fonds, Récupération et le corps
  "jeu", "jeucours", "plancours", "plan", "carte",      // Mon jeu et les plans
  "etude", "lecteur", "orientation", "videos",  // fiche vidéo et plein écran
  "retour", "suppression", "saut-chrono"        // gestes et zones de toucher
]);

const filters = process.argv.slice(2).map(s => s.toLowerCase());
const files = fs.readdirSync(__dirname).filter(f => f.endsWith(".test.js")).sort()
  .filter(f => !filters.length || filters.some(k => f.toLowerCase().includes(k)));
if (!files.length) { console.error("Aucun test ne correspond : " + filters.join(", ")); process.exit(1); }

const forced = process.env.CS;
const BASE = process.env.BASE || "http://localhost:8791";

const tasks = [];
for (const f of files) {
  const base = f.replace(/\.test\.js$/, "");
  const themes = forced ? [forced] : (VISUAL.has(base) ? ["light", "dark"] : ["light"]);
  for (const cs of themes) tasks.push({ f, base, cs });
}

/* Contrôle préalable : les tests ont besoin du serveur de l'app (npm run serve). */
function checkServer() {
  return new Promise(resolve => {
    const u = new URL(BASE), mod = require(u.protocol === "https:" ? "https" : "http");
    const req = mod.get(u, r => { r.resume(); resolve(r.statusCode >= 200 && r.statusCode < 400); });
    req.on("error", () => resolve(false));
    req.setTimeout(4000, () => { req.destroy(); resolve(false); });
  });
}

const jobs = Math.max(1, Math.min(Number(process.env.JOBS) || os.cpus().length, 8));
const GUARD = 6 * 60 * 1000; // un test qui rame plus de 6 min est tué et compté en échec
const started = Date.now();

let next = 0, finished = 0;
const results = [];

checkServer().then(ok => {
  if (!ok) {
    console.error(`Serveur introuvable sur ${BASE} : lance d'abord « npm run serve » (ou BASE=<url> pour un autre serveur).`);
    process.exit(1);
  }
  console.log(`${tasks.length} exécution(s) (${files.length} fichier(s)), ${jobs} en parallèle...`);
  for (let i = 0; i < Math.min(jobs, tasks.length); i++) run(tasks[next++]);
});

function run(t) {
  const child = spawn(process.execPath, [path.join(__dirname, t.f)], { cwd: ROOT, env: { ...process.env, CS: t.cs } });
  let out = "", killed = false;
  const guard = setTimeout(() => { killed = true; child.kill(); }, GUARD);
  child.stdout.on("data", d => out += d);
  child.stderr.on("data", d => out += d);
  child.on("close", code => {
    clearTimeout(guard);
    if (killed) { code = 1; out += `\n[garde-fou] interrompu après ${GUARD / 60000} min`; }
    results.push({ ...t, code, out });
    console.log(`${code === 0 ? "OK  " : "FAIL"} ${t.base} (${t.cs})`);
    if (++finished === tasks.length) finish();
    else if (next < tasks.length) run(tasks[next++]);
  });
}

function finish() {
  const bad = results.filter(r => r.code !== 0)
    .sort((a, b) => a.base.localeCompare(b.base) || a.cs.localeCompare(b.cs));
  for (const r of bad) console.log(`\n---- ECHEC : ${r.base} (${r.cs}) ----\n${r.out.trim()}`);
  if (bad.length) { console.log(`\nTESTS EN ECHEC (${bad.length})`); process.exitCode = 1; }
  else console.log(`\nTOUS LES TESTS SONT VERTS en ${Math.round((Date.now() - started) / 1000)}s`);
}
