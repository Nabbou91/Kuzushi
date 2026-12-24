// Claude regarde les images (2.134) : tout le chemin de regarde.sh avec un cours inventé, des images unies et un faux Claude.
// Usage : node essais/regarde.js     (dossier temporaire, aucun appel à Claude ; demande python3 avec pillow, et bash)
"use strict";
const fs = require("fs"), os = require("os"), path = require("path"), {spawnSync} = require("child_process");
const R = path.join(__dirname, ".."), T = fs.mkdtempSync(path.join(os.tmpdir(), "tako-vue-")), BIN = path.join(T, "bin"); let ko = 0;
const PY = process.env.PY || (process.platform === "win32" ? "python" : "python3");
for (const f of ["verifie.js", "plan.js", "regarde.py", "regarde.sh", "regarde.md", "ecoute.js"]) fs.copyFileSync(path.join(R, f), path.join(T, f));
for (const d of ["demandes", "resultats", "img", "bin"]) fs.mkdirSync(path.join(T, d));
const dit = (n, ok, plus = "") => { if (!ok) ko++; console.log(`${ok ? "OK  " : "ÉCHEC"} ${n}${ok ? "" : " : " + String(plus).slice(0, 1500)}`); };
const lis = f => JSON.parse(fs.readFileSync(path.join(T, f), "utf8")), ecris = (f, o) => fs.writeFileSync(path.join(T, f), typeof o === "string" ? o : JSON.stringify(o));
/* le cours : trois fiches ; il montre dans les deux premières, il dit tout dans la troisième */
const L = [], ch = [], dire = (s, t) => { L.push({id:"L" + L.length, s, e:s + 3, dit:t}); return "L" + (L.length - 1); };
const fiche = (t, n, P, vers) => { const l = [], I = P.map(([s, d, f]) => [dire(s, d), d, f]);
  l.push({r:"idee", texte:"Contourner ses jambes pour finir sur le côté", ids:I[0][0], cite:I[0][1]}, {r:"pos", texte:"Toreando", ids:I[0][0], cite:I[0][1]});
  I.forEach(([id, d, f]) => l.push({r:"etape", texte:f, ids:id, cite:d})); l.push({r:"vers", texte:vers}); ch.push({t, n, l}); };
fiche(10, "Tourner autour des chevilles", [[10, "I put my hand here on his leg", "Pose ta main sur sa jambe"], [21, "then I step around like this", "Fais un pas autour de lui"], [30, "I drop my hips to the mat", "Descends tes hanches au tapis"], [41, "and I walk this way with my feet", "Marche avec tes pieds"]], "Fin : passage");
fiche(60, "Pousser son genou loin de toi", [[60, "push the knee away from you", "Pousse son genou loin de toi"], [70, "and I just go like that with my chest", "Avance avec ta poitrine"]], "Fin : passage");
fiche(100, "Attraper ses deux poignets", [[100, "grab both of his wrists tightly", "Attrape ses deux poignets fermement"], [110, "pull his wrists down to the mat", "Tire ses poignets vers le tapis"]], "Fin : passage");
const D = {kuzushi:"demande", v:3, id:"vue", titre:"Essai", vue:true, envoi:"envoi/vue", langue:"en", vu:[], lignes:L, lexique:[]}, F = {n:"Essai", a:"X", lang:"anglais", d:"Essai", termes:[], ch};
const neuf = () => { ecris("demandes/vue.json", D); ecris("resultats/vue.json", F); };
/* le faux Claude : il écrit des détails (dont trois mauvais), puis répond ; MODE change son comportement */
fs.writeFileSync(path.join(BIN, "faux.js"), `const fs = require("fs"), p = process.argv.join(" "), M = process.env.MODE || "", lis = f => JSON.parse(fs.readFileSync(f, "utf8"));
if (M === "panne") process.exit(1);
if (!fs.existsSync("regarde.md") || fs.existsSync("resultats") || fs.existsSync("../cle.json") && false) { console.error("mauvais dossier"); process.exit(1); }
let m = p.match(/écris vu-(\\d+)\\.json/); if (m) { const V = [];
  lis("lot-" + m[1] + ".json").planches.forEach(q => { if (!fs.existsSync(q.planche)) throw new Error("pas de planche " + q.planche); q.etapes.forEach(e => V.push({fiche:q.fiche, etape:e.etape, s:e.images[1],
    texte:q.fiche === 1 && e.etape === 2 ? "Ton pied droit se pose près de sa tête" : q.fiche === 2 && e.etape === 1 ? "Ton coude reste contre ton ventre" : "Ta main se pose sur sa hanche, le bras tendu, numéro " + q.fiche + e.etape,
    piege:q.fiche === 2 && e.etape === 1 ? "Ton coude reste contre ton dos" : "Ta main se pose sur sa hanche, le bras plié, numéro " + q.fiche + e.etape})); });
  fs.writeFileSync("vu-" + m[1] + ".json", M === "casse" ? "{" : JSON.stringify(V)); process.exit(0); }
m = p.match(/écris reponse-(\\d+)\\.json/); if (m) { if (fs.readdirSync(".").some(f => /^vu-/.test(f))) throw new Error("les réponses sont sous ses yeux");
  /* il se trompe sur le coude : il dit vrai aux deux versions, donc ce détail doit tomber */
  fs.writeFileSync("reponse-" + m[1] + ".json", JSON.stringify(lis("question-" + m[1] + ".json").map(q => ({q:q.q, reponse:/coude|tendu/.test(q.phrase) ? "vrai" : "faux"})))); }`);
fs.writeFileSync(path.join(BIN, "claude"), `#!/usr/bin/env bash\nexec node "$(dirname "$0")/faux.js" "$@"\n`, {mode:0o755});
const im = spawnSync(PY, ["-c", "from PIL import Image\nfor i in range(1, 70): Image.new('RGB', (640, 360), (i * 3 % 255, 90, 120)).save('img/%05d.jpg' % i)"], {cwd:T, encoding:"utf8"}); if (im.status) { console.log("pillow manque : " + im.stderr); process.exit(1); }
const go = MODE => { neuf(); const r = spawnSync("bash", ["regarde.sh", "vue", "img"], {cwd:T, encoding:"utf8", env:{...process.env, MODE, PY, PATH:BIN + path.delimiter + process.env.PATH}}); return r.stdout + r.stderr; };
const verif = () => spawnSync(process.execPath, ["verifie.js", "vue"], {cwd:T, encoding:"utf8"});
neuf(); dit("le cours inventé passe le contrôle", verif().status === 0, verif().stdout);
const t = go(""), A = lis("resultats/vue.json"), B = lis("demandes/vue.json"), vu = i => A.ch[i].l.filter(x => x.r === "vu");
dit("planches : les fiches où il montre, pas celle où il dit tout", /3 planches, 6 étapes sur 8/.test(t), t);
dit("la seconde impaire commence à l'image d'après", lis("vues/vue/lot-1.json").planches[0].etapes[1].images.join() === "22,24,26", t);
dit("« pied droit » est jeté", /jeté.*mot interdit « pied droit »/.test(t), t);
dit("trois détails gardés dans la première fiche, sous leur étape", vu(0).map(x => x.sur).join() === "1,3,4" && A.ch[0].l.findIndex(x => x.r === "vu") === 3, JSON.stringify(A.ch[0].l));
dit("un détail confirmé avec sa version fausse tombe", vu(1).map(x => x.sur).join() === "2" && /jeté.*coude/.test(t), JSON.stringify(A.ch[1].l));
dit("la troisième fiche ne change pas", JSON.stringify(A.ch[2]) === JSON.stringify(F.ch[2]));
dit("les notes sont dans la demande", B.vu.length === 4 && B.vu.every(v => Number.isInteger(v.s) && v.texte) && B.lignes.length === L.length, JSON.stringify(B.vu));
dit("le résultat passe le contrôle", verif().status === 0, verif().stdout);
dit("lu sous son étape", /1\. Pose ta main sur sa jambe\n\s+\(à l'image\) Ta main se pose/.test(spawnSync(process.execPath, ["plan.js", "vue", "fiches"], {cwd:T, encoding:"utf8"}).stdout));
const sans = JSON.parse(JSON.stringify(A)); sans.ch.forEach(f => f.l = f.l.filter(x => x.r !== "vu")); dit("rien d'autre n'a bougé dans les fiches", JSON.stringify(sans) === JSON.stringify(F));
for (const m of ["panne", "casse"]) { const u = go(m); dit(`Claude en ${m} : les fiches d'avant restent`, JSON.stringify(lis("resultats/vue.json")) === JSON.stringify(F) && JSON.stringify(lis("demandes/vue.json")) === JSON.stringify(D), u); }
/* l'écoute ne tire les images que si la demande le veut */
for (const [d, v] of [[{vue:true, images:false}, "1"], [{images:false}, ""], [{}, ""]]) { fs.rmSync(path.join(T, "resultats/vue.json"), {force:true}); ecris("demandes/vue.json", {...D, vue:undefined, lignes:undefined, ...d});
  const o = spawnSync(process.execPath, ["ecoute.js", "prochaine"], {cwd:T, encoding:"utf8"}).stdout; dit(`prochaine ${JSON.stringify(d)} : images=${v}`, new RegExp(`^images=${v}$`, "m").test(o), o); }
fs.rmSync(T, {recursive:true, force:true});
console.log(ko ? `${ko} échec(s)` : "Tout passe."); process.exit(ko ? 1 : 0);
