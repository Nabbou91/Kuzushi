/* Les héros pour tout le monde (4.4) : node outils/heros/chiffre.js [../kuzushi-fiches/anime]
   Le paquet en clair (les images et pack.json) reste dans le dépôt privé des fiches, dossier anime/. Ces images sont protégées : ici, dans
   heros/, il n'y en a qu'une copie chiffrée (AES-GCM) avec le code de la bibliothèque commune (BIB_DEF, biblio.js). L'app de chacun la lit
   d'elle-même (aniSuite, anime.js). JAMAIS une image en clair dans ce dépôt, qui est public.
     heros/pack.bin       sel (16 octets) | iv (12) | pack.json chiffré
     heros/<empreinte>.bin    iv (12) | l'image chiffrée ; l'empreinte est celle de pack.json
   Un fichier qui n'a pas changé garde les mêmes octets (l'iv vient du contenu) : git ne voit que ce qui bouge. Pousser suffit, sans nouvelle
   version : chaque app regarde heros/pack.bin toutes les douze heures. */
const fs = require("fs"), path = require("path"), C = require("crypto"), R = path.join(__dirname, "../.."), S = path.join(R, "heros"), P = path.resolve(process.argv[2] || path.join(R, "../kuzushi-fiches/anime"));
const code = /BIB_DEF = \{repo:"[^"]+", code:"([^"]+)"/.exec(fs.readFileSync(path.join(R, "app/services/bibliotheque.js"), "utf8"))[1], lit = f => fs.existsSync(f) ? fs.readFileSync(f) : null, vieux = lit(path.join(S, "pack.bin"));
const sel = vieux ? vieux.subarray(0, 16) : C.randomBytes(16), cle = C.pbkdf2Sync(code, sel, 200000, 32, "sha256"); /* comme bibDerive */
const ferme = b => { const iv = C.createHmac("sha256", cle).update(b).digest().subarray(0, 12), c = C.createCipheriv("aes-256-gcm", cle, iv); return Buffer.concat([iv, c.update(b), c.final(), c.getAuthTag()]); };
const ouvre = b => { const d = C.createDecipheriv("aes-256-gcm", cle, b.subarray(0, 12)); d.setAuthTag(b.subarray(-16)); return Buffer.concat([d.update(b.subarray(12, -16)), d.final()]); };
const o = JSON.parse(fs.readFileSync(path.join(P, "pack.json"), "utf8")), garde = new Set(["pack.bin"]); fs.mkdirSync(S, {recursive:true}); let n = 0, t = 0;
const pose = (f, b) => { garde.add(f); t += b.length; const a = lit(path.join(S, f)); if (a && a.equals(b)) return; fs.writeFileSync(path.join(S, f), b); n++; };
for (const [k, [h, z]] of Object.entries(o.files)) { const b = fs.readFileSync(path.join(P, k + ".webp")); if (b.length !== z || !C.createHash("sha256").update(b).digest("hex").startsWith(h)) throw new Error(k + ".webp ne correspond pas à pack.json : relancer images.py"); pose(h + ".bin", ferme(b)); }
pose("pack.bin", Buffer.concat([sel, ferme(Buffer.from(JSON.stringify(o)))]));
for (const f of fs.readdirSync(S)) if (!garde.has(f)) { fs.unlinkSync(path.join(S, f)); console.log("retiré", f); } /* une image remplacée */
/* relu comme l'app le fera */
const m = JSON.parse(ouvre(lit(path.join(S, "pack.bin")).subarray(16))); for (const [k, [h, z]] of Object.entries(m.files)) { const b = ouvre(lit(path.join(S, h + ".bin"))); if (b.length !== z || !C.createHash("sha256").update(b).digest("hex").startsWith(h)) throw new Error("mal chiffré : " + k); }
console.log(`paquet ${m.v} : ${Object.keys(m.files).length} images, ${(t / 1e6).toFixed(1)} Mo, ${n} fichier${n > 1 ? "s" : ""} écrit${n > 1 ? "s" : ""}`);
