// N'importe quel cours doit passer : des cours inventés (langues, longueur, son difficile), de la transcription au contrôle.
// Usage : node essais/robustesse.js     (travaille dans un dossier temporaire, ne touche ni demandes/ ni resultats/)
"use strict";
const fs = require("fs"), os = require("os"), path = require("path"), {spawnSync} = require("child_process");
const R = path.join(__dirname, ".."), T = fs.mkdtempSync(path.join(os.tmpdir(), "tako-")); let ko = 0;
for (const f of ["verifie.js", "plan.js", "phrases.js", "ecoute.js", "lexique.js"]) fs.copyFileSync(path.join(R, f), path.join(T, f));
for (const d of ["demandes", "resultats", "parties"]) fs.mkdirSync(path.join(T, d));
const lance = (...a) => { const r = spawnSync(process.execPath, a, {cwd:T, encoding:"utf8", maxBuffer:1e8}); return {c:r.status, t:r.stdout + r.stderr}; };
const lis = f => JSON.parse(fs.readFileSync(path.join(T, f), "utf8")), ecris = (f, o) => fs.writeFileSync(path.join(T, f), typeof o === "string" ? o : JSON.stringify(o));
const dit = (n, ok, plus = "") => { if (!ok) ko++; console.log(`${ok ? "OK  " : "ÉCHEC"} ${n}${ok ? "" : " : " + String(plus).slice(0, 700)}`); };
/* une écoute : [seconde, phrase] → mots horodatés, comme Whisper */
function ecoute(id, langue, L, extra = {}){
  const cjk = /[\u3040-\u30ff\u3400-\u9fff]/, d = path.join(T, "son-" + id); fs.mkdirSync(d);
  ecris(`demandes/${id}.json`, {kuzushi:"demande", v:3, id, titre:"Essai " + id, envoi:"envoi/" + id, langue:extra.voulue || langue});
  const lignes = L.map(([s, t]) => ({s, e:s + 3, dit:t, mots:(cjk.test(t) ? [...t] : t.split(" ").map(w => " " + w)).map((w, i, A) => [s + i * 3 / A.length, w])}));
  fs.writeFileSync(path.join(d, "morceau-0.json"), JSON.stringify({i:0, dur:(L.at(-1)?.[0] || 0) + 5, langue, lignes}));
  const r = lance("ecoute.js", "assemble", id, d); return r.c ? r : lis(`demandes/${id}.json`);
}
const ligne = (r, texte, ids, cite) => ({r, texte, ids, cite});
/* un cours de deux phrases d'enseignement dans chaque langue ; la même fiche doit passer, et un mauvais côté doit être refusé */
const LANG = {
  pt:[["Faz a pegada no braço direito dele.", "Depois sobe o quadril para o triângulo."], "pegada no braço direito", "sobe o quadril para o triângulo"],
  es:[["Agarra el brazo derecho del rival.", "Luego sube la cadera para el triángulo."], "Agarra el brazo derecho", "sube la cadera para el triángulo"],
  fr:[["Attrape le bras droit de l'adversaire.", "Ensuite monte la hanche pour le triangle."], "Attrape le bras droit", "monte la hanche pour le triangle"],
  ru:[["Возьми его правую руку двумя руками.", "Потом подними бедра и закрой треугольник."], "Возьми его правую руку", "подними бедра и закрой треугольник"],
  zh:[["首先抓住他的右手。", "然后抬起臀部做三角绞。"], "抓住他的右手", "抬起臀部做三角绞"],
  ja:[["まず相手の右腕をつかみます。", "次に腰を上げて三角絞めに入ります。"], "相手の右腕をつかみ", "腰を上げて三角絞め"],
  en:[["Grab his right arm with both hands.", "Then lift your hips up for the triangle."], "Grab his right arm", "lift your hips up for the triangle"]};
for (const [k, [ph, c1, c2]] of Object.entries(LANG)) {
  const D = ecoute("l" + k, k, ph.map((t, i) => [10 + i * 8, t]), {voulue:"en-US"});
  dit(`${k} : une phrase par phrase dite`, D.lignes?.length === 2, JSON.stringify(D.lignes || D.t));
  dit(`${k} : langue entendue notée`, String(D.langue).slice(0, 2) === k, D.langue);
  dit(`${k} : « triangle » reconnu`, D.lexique?.some(x => x.terme === "triangle"), JSON.stringify(D.lexique));
  const F = cote => ({n:"Essai", a:"X", lang:k, d:"Essai", termes:[], ch:[{t:10, n:"Triangle depuis la garde", l:[ligne("idee", "Finir en triangle depuis le dos", "L1", c2), ligne("pos", "Ta garde fermée", "L0", c1),
    ligne("etape", `Attrape son bras ${cote} à deux mains`, "L0", c1), ligne("etape", "Monte les hanches pour le triangle", "L1", c2), {r:"vers", texte:"Fin : soumission"}]}]});
  ecris(`resultats/l${k}.json`, F("droit")); let v = lance("verifie.js", "l" + k); dit(`${k} : la fiche juste passe`, v.c === 0, v.t);
  ecris(`resultats/l${k}.json`, F("gauche")); v = lance("verifie.js", "l" + k); dit(`${k} : le mauvais côté est refusé`, v.c === 1 && /gauche/.test(v.t), v.t);
  const x = F("droit"); x.ch[0].l[2].cite = k === "zh" ? "从来没有说过的话" : k === "ja" ? "言っていない言葉です" : "never said those words"; ecris(`resultats/l${k}.json`, x); v = lance("verifie.js", "l" + k); dit(`${k} : une citation inventée est refusée`, v.c === 1 && /mot pour mot/.test(v.t), v.t);
}
/* Whisper sans ponctuation, et phrase répétée en boucle */
{ const D = ecoute("brut", "en", Array.from({length:30}, (_, i) => [i * 12, `now I put my left hand on his hip and I step around with my right foot number ${i}`]));
  dit("sans ponctuation : coupé aux pauses", D.lignes?.length >= 10 && D.lignes.every(x => x.dit.length <= 400), D.lignes?.length);
  const B = ecoute("boucle", "en", [[1, "Grab the leg."], ...Array.from({length:40}, (_, i) => [5 + i * 3, "Thank you."]), [200, "Now pass."]]);
  dit("phrase en boucle : retirée", B.lignes?.length === 4, B.lignes?.length); }
/* Quatre heures : tout se lit en pages qui tiennent dans une lecture, tout s'écrit en parties, un trou se voit */
{ const N = 2880, D = ecoute("long", "en", Array.from({length:N}, (_, i) => [i * 5, `Step number ${i} put your knee on the ${i % 2 ? "far" : "near"} hip and drive forward until he turns away.`]));
  dit("4 h : toutes les phrases gardées", D.lignes?.length === N, D.lignes?.length);
  const n = +(lance("phrases.js", "long").t.match(/(\d+) page/) || [])[1], vus = new Set(); let gros = 0;
  for (let p = 1; p <= n; p++) { const t = lance("phrases.js", "long", String(p)).t; gros = Math.max(gros, t.length); (t.match(/^L\d+/gm) || []).forEach(x => vus.add(x)); }
  dit(`4 h : ${n} pages, aucune phrase perdue`, vus.size === N && gros < 25000, vus.size + " / " + gros);
  const f = i => ({t:i * 5, n:`Pression numéro ${i}`, l:[ligne("idee", `Le faire tourner au moment ${i}`, `L${i}`, "until he turns away"), ligne("pos", "Demi-garde", `L${i}`, "put your knee on"), ligne("etape", `Pose le genou sur sa hanche, passage ${i}`, `L${i}`, "put your knee on"), ligne("etape", `Pousse vers l'avant, moment ${i}`, `L${i + 1}`, "drive forward until he turns"), {r:"vers", texte:"Side control"}]});
  const I = Array.from({length:48}, (_, i) => i * 60), tete = {n:"Long", a:"X", lang:"anglais", disc:"no-gi", d:"Essai"};
  [0, 1, 2].forEach(k => ecris(`parties/long-0${k + 1}.json`, {...(k ? {} : tete), termes:[{terme:"knee", fr:"genou"}], ch:I.slice(k * 16, k * 16 + 16).map(f)}));
  const a = lance("phrases.js", "assemble", "long"), v = lance("verifie.js", "long"); dit("4 h : parties assemblées et acceptées", a.c === 0 && v.c === 0 && lis("resultats/long.json").ch.length === 48 && lis("resultats/long.json").termes.length === 1, a.t + v.t);
  fs.unlinkSync(path.join(T, "parties/long-02.json")); lance("phrases.js", "assemble", "long"); dit("4 h : une partie oubliée est signalée", /Passage .* aucune ligne de fiche/.test(lance("verifie.js", "long").t)); }
/* Rien d'enseigné, rien d'entendu */
{ ecoute("vlog", "en", [[1, "What's up guys."], [5, "Today we go to the beach."]]); ecris("resultats/vlog.json", {erreur:"Cette vidéo n'explique aucune technique : un vlog à la plage."}); dit("vlog : raison acceptée", lance("verifie.js", "vlog").c === 0);
  ecris("resultats/vlog.json", {n:"x", ch:[]}); dit("vlog : cours vide refusé", lance("verifie.js", "vlog").c === 1);
  ecoute("muet", "en", []); dit("rien d'entendu : dit à l'app", /aucune phrase/.test(lis("resultats/muet.json").erreur || "")); }
fs.rmSync(T, {recursive:true, force:true}); console.log(ko ? `${ko} échec(s)` : "Tout passe."); process.exit(ko ? 1 : 0);
