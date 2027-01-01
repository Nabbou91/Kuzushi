// Le moteur des fiches d'un ami (app/services/gemini.js), sans navigateur : mêmes messages, mêmes réparations, mêmes contrôles que dans l'app.
// const {F, kit, demande} = require("./monde")   F : les fonctions de gemini.js ; kit : kit-ami/ du dépôt des fiches ; demande(id) : un vrai cours
"use strict";
const fs = require("fs"), path = require("path"), os = require("os"), {spawnSync} = require("child_process");
const APP = path.join(__dirname, "../.."), DEPOT = process.env.FICHES || path.join(APP, "../kuzushi-fiches"), lis = f => fs.readFileSync(f, "utf8");
/* Le contrôle du dépôt : lancé pour de vrai, dans un dossier à part */
function gVerifie(src, D, R, ver){ const T = fs.mkdtempSync(path.join(os.tmpdir(), "ia-")); ["demandes", "resultats"].forEach(d => fs.mkdirSync(path.join(T, d))); fs.writeFileSync(path.join(T, "demandes/x.json"), JSON.stringify(D)); fs.writeFileSync(path.join(T, "resultats/x.json"), JSON.stringify(R)); fs.writeFileSync(path.join(T, "s.js"), src); if (ver) fs.writeFileSync(path.join(T, "verifie.js"), ver);
  const r = spawnSync(process.execPath, [path.join(T, "s.js"), "x"], {cwd:T, encoding:"utf8"}); fs.rmSync(T, {recursive:true}); return Promise.resolve({code:r.status, out:(r.stdout || "") + (r.stderr || "")}); }
/* l'app jusqu'aux services, sans écran ; seul le contrôle change : ici, un vrai programme au lieu d'un Worker */
const T = require("../monde")({couches:["noyau", "donnees", "calculs", "services"], plus:{setTimeout, clearTimeout}}); T.c.gVerifieNode = gVerifie; T.run("gVerifie = gVerifieNode");
const F = Object.fromEntries("iaCoupe iaDem iaPassage iaMsgEcrit iaMsgRelit iaMsgCorrige iaJoli iaLit iaRepare iaRepareVer iaControle iaLignes iaMieux iaFond iaTranches iaMsgProf iaPose iaCorrige gMainFuse gVers gPlat".split(" ").map(n => [n, T.run(n)]));
const kit = {ecrire:lis(path.join(DEPOT, "kit-ami/court.md")), relire:lis(path.join(DEPOT, "kit-ami/relire.md")), prof:lis(path.join(DEPOT, "kit-ami/prof.md")), derniere:lis(path.join(DEPOT, "kit-ami/derniere.md")), verifie:lis(path.join(DEPOT, "verifie.js")), plan:lis(path.join(DEPOT, "plan.js"))};
const demande = id => { const D = JSON.parse(lis(path.join(DEPOT, "demandes", id + ".json"))); D.lignes = D.lignes.filter(x => x?.id && Number.isFinite(+x.s) && String(x.dit || "").trim()); return D; };
module.exports = {F, kit, demande, DEPOT, gVerifie};
