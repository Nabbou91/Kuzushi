// node essais/raison.js : la raison d'un échec, dite en français
const {raison} = require("../raison.js"), now = new Date("2026-12-28T14:41:00Z"), ko = [], voit = (t, r) => { const x = raison(t, now); if (x !== r) ko.push(`${t}\n   attendu : ${r}\n   rendu   : ${x}`); };
voit("You've hit your weekly limit · resets Dec 31, 6am (UTC)", "Ton Claude a fini son quota de la semaine, il repart le jeudi 31 décembre à 7 h.");
voit("You've hit your session limit · resets 7:30pm (UTC)", "Ton Claude a fini son quota, il repart à 20 h 30.");
voit("You've hit your limit · resets 3am (UTC)", "Ton Claude a fini son quota, il repart le mardi 29 décembre à 4 h.");
voit("You've hit your weekly limit · resets Jan 2, 12pm (UTC)", "Ton Claude a fini son quota de la semaine, il repart le samedi 2 janvier à 13 h.");
voit("You've hit your weekly limit", "Ton Claude a fini son quota de la semaine.");
if (!/jeton a expiré/.test(raison("API Error: 401 OAuth token has expired", now))) ko.push("jeton expiré");
if (!/Le journal de l'action/.test(raison("", now))) ko.push("raison inconnue");
console.log(ko.length ? "ÉCHEC\n- " + ko.join("\n- ") : "raison OK"); process.exitCode = ko.length ? 1 : 0;
