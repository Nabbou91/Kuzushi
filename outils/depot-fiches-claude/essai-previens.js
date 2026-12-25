// Prévenir le téléphone (2.144) : l'exemple de la norme, puis tout le chemin avec un faux service de notification qui déchiffre
// comme le ferait un téléphone. Usage : node essais/previens.js     (dossier temporaire, aucun réseau, aucune vraie adresse)
"use strict";
const fs = require("fs"), os = require("os"), path = require("path"), crypto = require("crypto"), {spawnSync} = require("child_process");
const X = require("../previens.js"), T = fs.mkdtempSync(path.join(os.tmpdir(), "tako-avis-")); let ko = 0;
const dit = (n, ok, plus = "") => { if (!ok) ko++; console.log(`${ok ? "OK  " : "ÉCHEC"} ${n}${ok ? "" : " : " + String(plus).slice(0, 900)}`); };
const de64 = s => Buffer.from(s, "base64url"), u64 = b => Buffer.from(b).toString("base64url"), ecris = (f, o) => fs.writeFileSync(path.join(T, f), typeof o === "string" ? o : JSON.stringify(o));
/* RFC 8291, annexe A : mêmes clés, même sel, donc exactement les mêmes octets */
const N = {texte:"When I grow up, I want to be a watermelon", auth:"BTBZMqHH6r4Tts7J_aSIgg", jetable:"yfWPiYE-n46HLnH0KqZOF1fJJU3MYrct3AELtAQ-oRw", sel:"DGv6ra1nlYgDCS1FRnbzlw",
  p256dh:"BCVxsr7N_eNgVRqvHtD0zTZsEc6-VV-JvLexhqUzORcxaOzi6-AYWXvTBHm4bjyPjs7Vd8pZGH6SRpkNtoIAiw4",
  corps:"DGv6ra1nlYgDCS1FRnbzlwAAEABBBP4z9KsN6nGRTbVYI_c7VJSPQTBtkgcy27mlmlMoZIIgDll6e3vCYLocInmYWAmS6TlzAC8wEqKK6PBru3jl7A_yl95bQpu6cVPTpK4Mqgkf1CXztLVBSt2Ks3oZwbuwXPXLWyouBWLVWGNWQexSgSxsj_Qulcy4a-fN"};
const c = u64(X.chiffre(N.texte, N.p256dh, N.auth, {sel:de64(N.sel), jetable:de64(N.jetable)}));
dit("l'exemple de la norme RFC 8291, octet pour octet", c === N.corps, c);
/* un téléphone : ses clés, et de quoi déchiffrer ce qu'il reçoit */
const tel = crypto.createECDH("prime256v1"); tel.generateKeys(); const auth = crypto.randomBytes(16);
const lis = b => { const sel = b.subarray(0, 16), n = b[20], lui = b.subarray(21, 21 + n), hk = (s, k, i, l) => Buffer.from(crypto.hkdfSync("sha256", k, s, i, l));
  const k = hk(auth, tel.computeSecret(lui), Buffer.concat([Buffer.from("WebPush: info\0"), tel.getPublicKey(), lui]), 32), corps = b.subarray(21 + n);
  const d = crypto.createDecipheriv("aes-128-gcm", hk(sel, k, Buffer.from("Content-Encoding: aes128gcm\0"), 16), hk(sel, k, Buffer.from("Content-Encoding: nonce\0"), 12)); d.setAuthTag(corps.subarray(-16));
  const t = Buffer.concat([d.update(corps.subarray(0, -16)), d.final()]); if (t.at(-1) !== 2) throw new Error("bloc mal fini"); return JSON.parse(t.subarray(0, -1).toString("utf8")); };
/* la paire de clés de l'abonnement, faite comme dans l'app (WebCrypto, export jwk) */
const {privateKey, publicKey} = crypto.generateKeyPairSync("ec", {namedCurve:"P-256"}), J = privateKey.export({format:"jwk"});
const A = {v:1, nom:"iPhone", app:"https://exemple.test/app/", ep:"https://web.push.apple.com/abc", p256dh:u64(tel.getPublicKey()), auth:u64(auth), pub:u64(Buffer.concat([Buffer.from([4]), de64(J.x), de64(J.y)])), prv:J.d};
for (const d of ["demandes", "resultats", "appareils"]) fs.mkdirSync(path.join(T, d));
ecris("appareils/abc12345.json", A); ecris("appareils/pirate01.json", {...A, ep:"https://exemple.test/vol"}); ecris("appareils/tard0001.json", {...A, nom:"PC", ep:"https://fcm.googleapis.com/fcm/send/x", pour:["autre", "tard"]});
const F = {n:"Passer la demi-garde", ch:[{}, {}, {}]}, D = {avis:"abc12345", titre:"Half guard passing"};
ecris("demandes/pret.json", D); ecris("resultats/pret.json", F); ecris("demandes/rate.json", D); ecris("resultats/rate.json", {erreur:"Claude n'a pas produit de fiches : son quota est peut-être épuisé. Le journal de l'action Fiches, sur GitHub, dit pourquoi."});
ecris("demandes/ecoute.json", {...D, lignes:[{}]}); ecris("demandes/ami.json", {...D, fiches:"ami", lignes:[{}]}); ecris("demandes/long.json", D); ecris("resultats/long.json", {erreur:"x".repeat(900)}); ecris("demandes/tard.json", {titre:"Déjà parti"}); ecris("resultats/tard.json", {n:"Déjà parti", ch:[{}]}); ecris("demandes/muet.json", {titre:"Sans appareil"}); ecris("resultats/muet.json", F);
ecris("demandes/coupe.json", {...D, avis:"parti0000"}); ecris("resultats/coupe.json", F); ecris("demandes/vol.json", {...D, avis:"pirate01"}); ecris("resultats/vol.json", F); ecris("demandes/chemin.json", {...D, avis:"../demandes/pret"}); ecris("resultats/chemin.json", F);
process.chdir(T);
(async () => {
  const recu = [], dits = []; let reponses = []; const log = console.log;
  global.fetch = async (u, o) => { recu.push({u, h:o.headers, m:lis(o.body), n:o.body.length}); const s = reponses.shift() || 201; if (s === "coupe") throw new Error("coupé"); return {ok:s < 300, status:s, text:async () => `{"reason":"essai ${s}"}`}; };
  const va = async (id, ...rep) => { recu.length = 0; dits.length = 0; reponses = rep; console.log = (...x) => dits.push(x.join(" ")); const st = global.setTimeout; global.setTimeout = f => st(f, 0); try { await X.previens(id); } finally { console.log = log; global.setTimeout = st; } return dits.join("\n"); };
  await va("pret"); const r = recu[0];
  dit("fiches prêtes : le titre du cours et le nombre de fiches", r && r.m.notification.title === "Tes fiches sont prêtes" && r.m.notification.body === "« Passer la demi-garde » : 3 fiches.", JSON.stringify(r?.m));
  dit("format déclaratif de Safari, qui ouvre l'app sur ce cours", r.m.web_push === 8030 && r.m.notification.navigate === "https://exemple.test/app/#pret=pret", JSON.stringify(r.m));
  dit("envoyé au bon endroit, tout de suite, gardé deux jours", r.u === A.ep && r.h.Urgency === "high" && +r.h.TTL === 172800 && r.h["Content-Encoding"] === "aes128gcm", JSON.stringify(r.h));
  const [, t, k] = r.h.Authorization.match(/^vapid t=(\S+), k=(\S+)$/) || [], [h, p, s] = t.split("."), P = JSON.parse(de64(p));
  dit("signé avec la clé de l'abonnement", k === A.pub && crypto.verify("sha256", Buffer.from(h + "." + p), {key:publicKey, dsaEncoding:"ieee-p1363"}, de64(s)) && JSON.parse(de64(h)).alg === "ES256");
  dit("la signature vise Apple, pour moins de 24 h, sans l'adresse de personne", P.aud === "https://web.push.apple.com" && P.exp - Date.now() / 1000 < 86400 && P.exp - Date.now() / 1000 > 3600 && P.sub === "mailto:contact@example.com", JSON.stringify(P));
  dit("analyse arrêtée : dit pourquoi, sans dépasser", /arrêtée/.test((await va("rate"), recu[0].m.notification.title)) && /« Half guard passing » : Claude n'a pas produit de fiches : son quota est peut-être épuisé\.$/.test(recu[0].m.notification.body), JSON.stringify(recu[0]?.m));
  await va("long"); dit("une raison interminable est coupée", recu[0].m.notification.body.length < 240 && recu[0].n < 4096, recu[0]?.n);
  await va("tard"); dit("« Me prévenir » touché une fois l'analyse partie : l'appareil le note", recu[0]?.u.includes("fcm.googleapis.com") && recu[0].m.notification.body === "« Déjà parti » : une fiche." && JSON.parse(de64(recu[0].h.Authorization.split(/[ .]/)[2])).aud === "https://fcm.googleapis.com", JSON.stringify(recu[0]?.m));
  dit("demande d'un ami, écoutée : c'est à son IA", (await va("ami"), /ton IA/.test(recu[0]?.m.notification.body)));
  for (const [id, quoi] of [["ecoute", /rien à annoncer/], ["muet", /aucun appareil/], ["coupe", /ne veut plus/], ["vol", /adresse de notification inconnue/], ["chemin", /aucun appareil/], ["inconnue", /aucun appareil/]]) { const x = await va(id); dit(`« ${id} » : rien ne part`, !recu.length && quoi.test(x), x); }
  dit("service en panne : trois essais, puis tant pis", /non envoyée/.test(await va("pret", 503, "coupe", 500)) && recu.length === 3, recu.length);
  dit("service en panne une fois : l'essai suivant passe", /prévenu/.test(await va("pret", 503)) && recu.length === 2);
  dit("appareil désabonné (410) : un seul essai", /410/.test(await va("pret", 410)) && recu.length === 1);
  process.argv[3] = "abc12345"; dit("la notification d'essai", /prévenu/.test(await va("essai")) && recu[0].m.notification.title === "C'est branché");
  const sp = spawnSync(process.execPath, [path.join(__dirname, "../previens.js"), "muet", "ecoute"], {cwd:T, encoding:"utf8"}); dit("en ligne de commande, sans réseau", sp.status === 0 && /muet : aucun appareil/.test(sp.stdout) && /ecoute : rien/.test(sp.stdout), sp.stdout + sp.stderr);
  process.chdir(os.tmpdir()); fs.rmSync(T, {recursive:true, force:true});
  console.log(ko ? `${ko} échec(s)` : "Tout est bon."); process.exitCode = ko ? 1 : 0;
})();
