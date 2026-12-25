// Prévenir l'appareil qui attend (2.144) : une notification quand les fiches sont prêtes, ou quand l'analyse s'est arrêtée.
//   node previens.js <id> [<id>…]       la demande nomme son appareil ("avis": "<appareil>") ; sans lui, rien ne part
//   node previens.js essai <appareil>   la notification d'essai, juste après « Me prévenir » dans l'app (action Avis)
// appareils/<appareil>.json est écrit par l'app : l'adresse de notification de cet appareil, une paire de clés faite sur lui, et
// "pour": les demandes déjà parties quand on a touché « Me prévenir » (les modifier relancerait l'écoute).
// Le message est chiffré pour lui seul (RFC 8291) : Apple ou Google le transportent sans pouvoir le lire.
// Rien d'autre que node. Un envoi raté ne fait jamais échouer l'action : l'app retrouve ses fiches en s'ouvrant, comme avant.
"use strict";
const fs = require("fs"), crypto = require("crypto");
const lire = f => { try { return JSON.parse(fs.readFileSync(f, "utf8")); } catch { return null; } };
const u64 = b => Buffer.from(b).toString("base64url"), de64 = s => Buffer.from(String(s || ""), "base64url");
const court = (s, n) => (s = String(s || "").replace(/\s+/g, " ").trim()).length > n ? s.slice(0, n - 1).trimEnd() + "…" : s;
/* On n'écrit qu'aux services de notification des navigateurs, jamais à une autre adresse glissée dans le fichier d'un appareil */
const SERVICES = /(^|\.)(push\.apple\.com|fcm\.googleapis\.com|push\.services\.mozilla\.com|notify\.windows\.com)$/;
/* La signature demande un contact : une adresse neutre (example.com n'appartient à personne), jamais celle de quelqu'un */
const CONTACT = "mailto:contact@example.com";

/* RFC 8291 (la clé, tirée des clés de l'appareil et d'une clé jetable) et RFC 8188 (aes128gcm, un seul bloc).
   « jetable » et « sel » ne servent qu'à l'essai, qui refait l'exemple de la norme. */
function chiffre(texte, p256dh, auth, {sel = crypto.randomBytes(16), jetable = null} = {}) {
  const ec = crypto.createECDH("prime256v1"); if (jetable) ec.setPrivateKey(jetable); else ec.generateKeys();
  const lui = de64(p256dh), moi = ec.getPublicKey(), hk = (s, k, info, n) => Buffer.from(crypto.hkdfSync("sha256", k, s, info, n));
  const k = hk(de64(auth), ec.computeSecret(lui), Buffer.concat([Buffer.from("WebPush: info\0"), lui, moi]), 32);
  const c = crypto.createCipheriv("aes-128-gcm", hk(sel, k, Buffer.from("Content-Encoding: aes128gcm\0"), 16), hk(sel, k, Buffer.from("Content-Encoding: nonce\0"), 12));
  const corps = [c.update(Buffer.concat([Buffer.from(texte), Buffer.from([2])])), c.final(), c.getAuthTag()], tete = Buffer.alloc(21);
  sel.copy(tete); tete.writeUInt32BE(4096, 16); tete[20] = moi.length;
  return Buffer.concat([tete, moi, ...corps]);
}
/* RFC 8292 : la signature qui prouve que le message vient de l'app à laquelle l'appareil s'est abonné. Valable 12 h (24 au plus). */
function jeton(ep, A, t = Date.now()) {
  const p = de64(A.pub), jwk = {kty:"EC", crv:"P-256", x:u64(p.subarray(1, 33)), y:u64(p.subarray(33, 65)), d:A.prv};
  const s = [{typ:"JWT", alg:"ES256"}, {aud:new URL(ep).origin, exp:Math.floor(t / 1000) + 12 * 3600, sub:CONTACT}].map(o => u64(JSON.stringify(o))).join(".");
  return s + "." + u64(crypto.sign("sha256", Buffer.from(s), {key:crypto.createPrivateKey({key:jwk, format:"jwk"}), dsaEncoding:"ieee-p1363"}));
}
/* Ce que dit la notification. Rien (null) quand il n'y a rien à dire : l'écoute est finie, Claude va écrire. */
function message(id) {
  const D = lire(`demandes/${id}.json`) || {}, R = lire(`resultats/${id}.json`), n = court(R?.n || D.titre, 70), T = n ? `« ${n} »` : "Ton cours", ko = String(R?.erreur || D.erreur || "").replace(/\s*Le journal de l'action.*$/, "");
  if (ko) return {id, titre:"L'analyse s'est arrêtée", texte:`${T} : ${court(ko, 140)}`};
  if (R?.ch?.length) return {id, titre:"Tes fiches sont prêtes", texte:`${T} : ${R.ch.length > 1 ? R.ch.length + " fiches" : "une fiche"}.`};
  if (D.fiches === "ami" && D.lignes?.length) return {id, titre:"Ton cours est écouté", texte:`${T} : il reste à faire écrire les fiches par ton IA.`};
  return null;
}
const ESSAI = {id:"essai", titre:"C'est branché", texte:"Tako te préviendra ici quand un cours sera prêt."};
/* Le format « déclaratif » de Safari (iOS 18.4) : l'iPhone affiche la notification lui-même, sans réveiller l'app. Les autres
   navigateurs, et les iPhone plus anciens, passent par sw.js, qui lit le même message. */
const charge = (A, m) => JSON.stringify({web_push:8030, notification:{title:m.titre, body:m.texte, navigate:`${A.app}#pret=${encodeURIComponent(m.id)}`, lang:"fr", dir:"ltr", tag:`tako-${m.id}`}});
async function envoie(A, m, attend = 4000) {
  const u = new URL(A.ep);
  if (u.protocol !== "https:" || !SERVICES.test(u.hostname)) throw new Error(`adresse de notification inconnue (${u.hostname})`);
  if (!/^https:\/\//.test(A.app || "")) throw new Error("l'adresse de l'app manque");
  const corps = chiffre(charge(A, m), A.p256dh, A.auth);
  for (let k = 0; ; k++) {
    let r = null, err;
    try { r = await fetch(A.ep, {method:"POST", body:corps, headers:{Authorization:`vapid t=${jeton(A.ep, A)}, k=${A.pub}`, "Content-Encoding":"aes128gcm", "Content-Type":"application/octet-stream",
      TTL:String(2 * 86400), Urgency:"high"}}); } catch (e) { err = e.cause?.code || e.message; }
    if (r?.ok) return r.status;
    if (r) err = `${r.status} ${court(await r.text().catch(() => ""), 200)}`;
    /* 404 ou 410 : l'appareil s'est désabonné (app supprimée, notifications coupées). L'app se réabonne d'elle-même en s'ouvrant. */
    if (k >= 2 || (r && r.status < 500 && r.status !== 429)) throw new Error(err);
    await new Promise(f => setTimeout(f, attend * (k + 1)));
  }
}
const appareilDe = id => { const a = lire(`demandes/${id}.json`)?.avis; if (a) return a;
  try { return fs.readdirSync("appareils").find(f => (lire("appareils/" + f)?.pour || []).includes(id))?.replace(/\.json$/, ""); } catch { return null; } };
async function previens(id) {
  const essai = id === "essai", a = essai ? process.argv[3] : appareilDe(id);
  if (!/^[a-z0-9]{6,24}$/.test(a || "")) return console.log(`${id} : aucun appareil à prévenir`);
  const A = lire(`appareils/${a}.json`), m = essai ? ESSAI : message(id);
  if (!A?.ep || !m) return console.log(`${id} : ${A?.ep ? "rien à annoncer" : "l'appareil ne veut plus être prévenu"}`);
  try { console.log(`${id} : ${A.nom || "appareil"} prévenu (${await envoie(A, m)})`); } catch (e) { console.log(`${id} : notification non envoyée, ${e.message}`); }
}
module.exports = {chiffre, jeton, message, charge, envoie, previens, ESSAI, SERVICES};
if (require.main === module) (async () => { const [c, ...r] = process.argv.slice(2); for (const id of c === "essai" ? ["essai"] : [c, ...r].filter(Boolean)) await previens(id); })();
