// Le moteur des fiches d'un ami (ia.js), sans navigateur : mêmes messages, mêmes réparations, mêmes contrôles que dans l'app.
// const {ctx, kit, demande} = require("./monde")   ctx : les fonctions de ia.js ; kit : kit-ami/ du dépôt des fiches ; demande(id) : un vrai cours
"use strict";
const fs = require("fs"), path = require("path"), os = require("os"), vm = require("vm"), {spawnSync} = require("child_process");
const APP = path.join(__dirname, "../.."), DEPOT = process.env.FICHES || path.join(APP, "../kuzushi-fiches"), lis = f => fs.readFileSync(f, "utf8");
/* Les quelques fonctions des autres fichiers dont ia.js se sert, prises telles quelles dans l'app */
const SRC = {"jeu.js":["jNorm", "CRF_POS", "SIT_BASES", "crPosLabel", "crSitQual", "crSitLegacyParts"], "atelier.js":["gVers", "gPlat", "gArr", "gJsonAll", "gMainFuse", "gLangFr"]};
function prends(f, N){ const L = lis(path.join(APP, f)).split("\n"), out = [];
  N.forEach(n => { const re = new RegExp(`^(?:const|let|var|function|async function) ${n}\\b|^const .*[ ,]${n} = `), i = L.findIndex(x => re.test(x)); if (i < 0) throw new Error(`${n} introuvable dans ${f}`);
    let j = i + 1; while (j < L.length && !/^(?:const|let|var|function|async|class|\/\*|\/\/|addEventListener|document|\(|if)/.test(L[j])) j++; out.push(L.slice(i, j).join("\n")); });
  return out.join("\n"); }
/* Le contrôle du dépôt : lancé pour de vrai, dans un dossier à part */
function gVerifie(src, D, R, ver){ const T = fs.mkdtempSync(path.join(os.tmpdir(), "ia-")); ["demandes", "resultats"].forEach(d => fs.mkdirSync(path.join(T, d))); fs.writeFileSync(path.join(T, "demandes/x.json"), JSON.stringify(D)); fs.writeFileSync(path.join(T, "resultats/x.json"), JSON.stringify(R)); fs.writeFileSync(path.join(T, "s.js"), src); if (ver) fs.writeFileSync(path.join(T, "verifie.js"), ver);
  const r = spawnSync(process.execPath, [path.join(T, "s.js"), "x"], {cwd:T, encoding:"utf8"}); fs.rmSync(T, {recursive:true}); return Promise.resolve({code:r.status, out:(r.stdout || "") + (r.stderr || "")}); }
const ctx = vm.createContext({console, gVerifie, localStorage:{getItem:() => null, setItem(){}, removeItem(){}}, addEventListener(){}, document:{addEventListener(){}}, setTimeout, clearTimeout});
vm.runInContext(Object.entries(SRC).map(([f, N]) => prends(f, N)).join("\n") + "\n" + lis(path.join(APP, "ia.js")).replace(/"use strict";/, "") + "\nthis.F = {iaCoupe, iaDem, iaPassage, iaMsgEcrit, iaMsgRelit, iaMsgCorrige, iaJoli, iaLit, iaRepare, iaRepareVer, iaControle, iaLignes, iaMieux, iaFond, iaTranches, iaMsgProf, iaPose, iaCorrige, gMainFuse, gVers, gPlat};", ctx);
const kit = {ecrire:lis(path.join(DEPOT, "kit-ami/court.md")), relire:lis(path.join(DEPOT, "kit-ami/relire.md")), prof:lis(path.join(DEPOT, "kit-ami/prof.md")), derniere:lis(path.join(DEPOT, "kit-ami/derniere.md")), verifie:lis(path.join(DEPOT, "verifie.js")), plan:lis(path.join(DEPOT, "plan.js"))};
const demande = id => { const D = JSON.parse(lis(path.join(DEPOT, "demandes", id + ".json"))); D.lignes = D.lignes.filter(x => x?.id && Number.isFinite(+x.s) && String(x.dit || "").trim()); return D; };
module.exports = {F:ctx.F, kit, demande, DEPOT, gVerifie};
