// Fiches faites chez soi : rien ne part sur GitHub, aucune clé, aucun quota.
//   node local.js prompt <id>            → prompts/<id>.md : tout le nécessaire à coller dans n'importe quelle IA (Claude, ChatGPT, Ollama…)
//   node local.js prompt <id> --chunks   → prompts/<id>-01.md, -02… : le cours découpé pour une IA à petit contexte
//   node local.js ollama <id> [modele]   → les fiches écrites par Ollama (localhost:11434), puis vérifiées par verifie.js
//   node local.js check <id>             → node verifie.js <id>
//   node local.js export <id>            → exports/kuzushi-cours-<id>.json : le fichier à importer dans Tako (École → Ajouter un cours → Importer un fichier de fiches)
// Les fichiers prompts/ et exports/ contiennent le cours : ils restent privés (voir .gitignore).
const fs = require("fs");
const { execFileSync } = require("child_process");

const lire = f => fs.readFileSync(f, "utf8");
const json = f => { try { return JSON.parse(lire(f)); } catch { return null; } };
const esc = s => String(s || "");
const GLS = ["ctrl", "grip", "appui", "err", "react", "next", "instr", "pourquoi"];
const GL1 = ["idee", "pos", "test"];

function demande(id) {
  const D = json(`demandes/${id}.json`);
  if (!D) throw new Error(`demandes/${id}.json introuvable`);
  if (!Array.isArray(D.lignes) || !D.lignes.length) throw new Error(`demandes/${id}.json n'a pas encore ses phrases (Whisper n'a pas fini).`);
  return D;
}
function docs(nom) { return ["CLAUDE.md", "comprendre.md", "carte.md"].filter(f => fs.existsSync(f)).map(f => `\n===== ${f} =====\n${lire(f)}`).join(""); }
function lexique(D) {
  const L = Array.isArray(D.lexique) ? D.lexique : [];
  return L.length ? L.map(x => `- ${x.terme} → écrire « ${x.ecrire || x.terme} »${x.sens ? " : " + x.sens : ""}`).join("\n") : "(aucun terme relevé)";
}
function lignesTexte(L) {
  return L.map(x => `${x.id} [${Math.round(x.s)} s] ${x.dit}${x.fr ? `\n   (fr) ${x.fr}` : ""}`).join("\n");
}
/* La demande réduite à ce qui sert à écrire : le transcript, les notes visuelles, le carnet d'erreurs.
   Le lexique complet reste à part (trop gros pour une IA locale) ; les termes entendus sont donnés. */
function demandeUtile(D, lignes) {
  return JSON.stringify({ id: D.id, titre: D.titre, source: D.source, duree: D.duree, langue: D.langue,
    transcription: D.transcription, vu: D.vu || [], carnet: D.carnet || [], lignes });
}
const CONSIGNE = `Tu es un excellent professeur de grappling (JJB, no-gi, lutte) et tu écris les fiches de révision de l'app Tako.
Tu appliques à la lettre la règle d'or « la parole fait foi » : chaque ligne de fiche ne reprend que ce que dit l'instructeur,
cite ses phrases par leurs identifiants (\"ids\"), et pour une transcription Whisper recopie les mots exacts de l'instructeur dans \"cite\".
Tu écris tout en français, sauf les noms de techniques et de positions, qui restent en anglais comme dans le lexique.
Tu réponds UNIQUEMENT par un objet JSON valide : aucun commentaire, aucune balise Markdown, aucun texte avant ou après.`;

function promptComplet(id) {
  const D = demande(id), fichier = `prompts/${id}.md`;
  fs.mkdirSync("prompts", { recursive: true });
  fs.writeFileSync(fichier, `# Fiches du cours ${id}

Copie tout ce document dans ton IA (Claude, ChatGPT, Gemini, Ollama, LM Studio…) et envoie-le.
Elle doit répondre par un seul objet JSON : enregistre-le dans \`resultats/${id}.json\`, puis lance \`node verifie.js ${id}\`.

${CONSIGNE}

===== LES RÈGLES DU DÉPÔT =====
${docs()}

===== TERMES ENTENDUS DANS CE COURS =====
${lexique(D)}

===== LA DEMANDE (demandes/${id}.json) =====
${demandeUtile(D, D.lignes)}

===== CE QUE TU DOIS RÉPONDRE =====
Un seul objet JSON de la forme :
{"n":"titre du cours","a":"instructeur","lang":"langue","disc":"no-gi","d":"ce que le cours apprend",
 "termes":[{"terme":"knee cut","fr":"passage en coupe du genou"}],
 "ch":[{"t":125,"n":"nom de la fiche","chap":"chapitre","l":[
   {"r":"idee","texte":"objectif","ids":"L12","cite":"mots exacts de L12"},
   {"r":"etape","texte":"une étape","ids":"L13 L14","cite":"mots exacts de L13"},
   {"r":"pos","texte":"position de départ","ids":"L12"},
   {"r":"err","texte":"une erreur","ids":"L20"}]}]}
Tout le cours, du début à la fin (en général 20 à 40 fiches).`);
  console.log(`Écrit : ${fichier} (${Math.round(fs.statSync(fichier).size / 1024)} Ko).`);
  console.log(`À faire : colle ce fichier dans ton IA, enregistre sa réponse dans resultats/${id}.json, puis : node verifie.js ${id}`);
}
function decouper(L, max = 5000) {
  const P = []; let cur = [], n = 0;
  for (const x of L) {
    const t = `${x.id} ${x.dit} ${x.fr || ""}`.length;
    if (cur.length && n + t > max) { P.push(cur); cur = []; n = 0; }
    cur.push(x); n += t;
  }
  if (cur.length) P.push(cur);
  return P;
}
function promptMorceaux(id) {
  const D = demande(id), P = decouper(D.lignes), base = `prompts/${id}`;
  fs.mkdirSync("prompts", { recursive: true });
  P.forEach((L, i) => {
    const fichier = `${base}-${String(i + 1).padStart(2, "0")}.md`;
    fs.writeFileSync(fichier, `# Fiches du cours ${id} — morceau ${i + 1}/${P.length}

Copie tout ce document dans ton IA. Elle répond par un objet JSON {"ch":[...]} : garde-le dans un fichier
\`resultats/${id}-${String(i + 1).padStart(2, "0")}.json\`. À la fin, \`node local.js fusion ${id}\` réunit les morceaux,
puis \`node verifie.js ${id}\` contrôle.

${CONSIGNE}

===== LES RÈGLES DU DÉPÔT =====
${docs()}

===== TERMES ENTENDUS DANS CE COURS =====
${lexique(D)}

===== LE MORCEAU ${i + 1}/${P.length} (phrases ${L[0].id} à ${L[L.length - 1].id}) =====
${demandeUtile(D, L)}

Réponds seulement : {"ch":[{"t":…,"n":"…","chap":"…","l":[{"r":"etape","texte":"…","ids":"…","cite":"…"}]}]}
N'écris que les fiches de ce morceau.`);
  });
  console.log(`Écrit : ${P.length} fichier(s) prompts/${id}-01.md …`);
  console.log(`À faire : une réponse par morceau dans resultats/${id}-01.json …, puis node local.js fusion ${id}`);
  console.log(`Le plus simple reste « node local.js ollama ${id} » si Ollama est installé sur cet ordinateur.`);
}

/* ---------- Ollama, en local ---------- */
async function ollama(url, modele, messages, num_ctx) {
  const r = await fetch(`${url}/api/chat`, { method: "POST", headers: { "content-type": "application/json" },
    body: JSON.stringify({ model: modele, messages, stream: false, format: "json",
      options: { temperature: 0.1, num_ctx: num_ctx || 16384, num_predict: 8192 } }) });
  const t = await r.text();
  if (!r.ok) throw new Error(`Ollama ${r.status} : ${t.slice(0, 200)}`);
  const j = JSON.parse(t);
  return j.message?.content || "";
}
function extraire(t) {
  const s = String(t || "").trim().replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "");
  const a = s.indexOf("{"), b = s.lastIndexOf("}");
  if (a < 0 || b <= a) throw new Error("réponse sans objet JSON");
  return JSON.parse(s.slice(a, b + 1));
}
const sansAccent = s => String(s || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");

async function faireOllama(id, modele, url) {
  const D = demande(id), P = decouper(D.lignes, 6000), R = { n: D.titre || id, a: "", lang: "anglais", disc: "no-gi", d: "", termes: [], ch: [] };
  const systeme = `${CONSIGNE}\n\n${docs()}\n\n===== TERMES ENTENDUS DANS CE COURS =====\n${lexique(D)}`;
  const noms = new Set(), vus = new Set();
  console.log(`Ollama (${modele}) : ${P.length} morceau(x)…`);
  for (let i = 0; i < P.length; i++) {
    const L = P[i];
    const user = `Voici le morceau ${i + 1}/${P.length} d'un cours de grappling (${L[0].id} à ${L[L.length - 1].id}).\n` +
      `Écris ses fiches. Réponds seulement par {\"ch\":[...]} avec, pour chaque fiche, t, n, chap et des lignes l[] ` +
      `(chaque ligne : r, texte, ids, et \"cite\" avec les mots exacts de l'instructeur).\n` +
      (noms.size ? `Noms de fiches déjà écrits (réutilise-les exactement si une réaction ou un enchaînement y renvoie) : ${[...noms].slice(-40).join(" · ")}\n` : "") +
      `\n===== LA DEMANDE =====\n${demandeUtile(D, L)}`;
    let o = null;
    for (let essai = 1; essai <= 2 && !o; essai++) {
      try { o = extraire(await ollama(url, modele, [{ role: "system", content: systeme }, { role: "user", content: user }], 16384)); }
      catch (e) { console.error(`  morceau ${i + 1}${essai > 1 ? " (2e essai)" : ""} : ${e.message}`); }
    }
    if (!o) { console.error(`  morceau ${i + 1} abandonné.`); continue; }
    if (i === 0) for (const k of ["n", "a", "lang", "disc", "d"]) if (o[k]) R[k] = o[k];
    if (Array.isArray(o.termes)) R.termes.push(...o.termes.filter(x => x && x.terme));
    for (const f of (Array.isArray(o.ch) ? o.ch : [])) {
      if (!f || !f.n || !Number.isFinite(+f.t)) continue;
      let nom = String(f.n).slice(0, 80), k = sansAccent(nom);
      while (vus.has(k)) { nom += " (suite)"; k = sansAccent(nom); }
      vus.add(k); noms.add(nom);
      R.ch.push({ ...f, t: Math.max(0, Math.round(+f.t)), n: nom, chap: f.chap ? String(f.chap).slice(0, 60) : undefined, l: Array.isArray(f.l) ? f.l : [] });
    }
    console.log(`  morceau ${i + 1}/${P.length} : ${R.ch.length} fiche(s) au total.`);
  }
  if (!R.ch.length) throw new Error("Ollama n'a écrit aucune fiche.");
  R.ch.sort((a, b) => a.t - b.t);
  fs.mkdirSync("resultats", { recursive: true });
  fs.writeFileSync(`resultats/${id}.json`, JSON.stringify(R));
  console.log(`Écrit : resultats/${id}.json (${R.ch.length} fiches).`);
  const v = verifie(id); console.log(v.out.trim());
  if (!v.ok) console.log(`Relance « node local.js ollama ${id} » (le modèle est aléatoire), ou corrige à la main, puis node verifie.js ${id}.`);
}

/* ---------- Les morceaux écrits à la main / par une autre IA ---------- */
function fusionner(id) {
  const morceaux = fs.readdirSync("resultats").filter(f => new RegExp(`^${id}-\\d+\\.json$`).test(f)).sort();
  if (!morceaux.length) throw new Error(`aucun resultats/${id}-NN.json`);
  const R = { n: id, a: "", lang: "anglais", disc: "no-gi", d: "", termes: [], ch: [] }, noms = new Set();
  morceaux.forEach((f, i) => { const o = json(`resultats/${f}`); if (!o) return console.error(`  ${f} illisible`);
    if (i === 0) for (const k of ["n", "a", "lang", "disc", "d"]) if (o[k]) R[k] = o[k];
    if (Array.isArray(o.termes)) R.termes.push(...o.termes.filter(x => x && x.terme));
    for (const c of (o.ch || [])) { if (!c?.n) continue; while (noms.has(c.n)) c.n += " (suite)"; noms.add(c.n); R.ch.push(c); } });
  R.ch.sort((a, b) => (a.t || 0) - (b.t || 0));
  fs.writeFileSync(`resultats/${id}.json`, JSON.stringify(R));
  console.log(`Écrit : resultats/${id}.json (${R.ch.length} fiches, ${morceaux.length} morceaux).`);
  console.log(verifie(id).out.trim());
}

function verifie(id) {
  try { return { ok: true, out: execFileSync(process.execPath, ["verifie.js", id], { encoding: "utf8" }) }; }
  catch (e) { return { ok: false, out: String((e.stdout || "") + (e.stderr || "")) }; }
}

/* ---------- Le rendu de Whisper, lisible chez soi ---------- */
function transcription(id) {
  const D = demande(id), mm = t => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, "0")}`;
  fs.mkdirSync("exports", { recursive: true });
  const fichier = `exports/${id}-transcription.txt`;
  fs.writeFileSync(fichier, `# ${D.titre || id}\n${D.source || ""} · ${D.duree ? Math.round(D.duree / 60) + " min" : ""} · ${D.lignes.length} phrases\n\n` +
    D.lignes.map(x => `[${mm(Math.round(x.s))}] ${x.dit}${x.fr ? `\n      ${x.fr}` : ""}`).join("\n") + "\n");
  console.log(`Écrit : ${fichier} (${D.lignes.length} phrases).`);
}

/* ---------- Le fichier à importer dans Tako ---------- */
function exporter(id) {
  const D = demande(id), R = json(`resultats/${id}.json`);
  if (!R || !Array.isArray(R.ch) || !R.ch.length) throw new Error(`resultats/${id}.json manquant ou vide`);
  const v = verifie(id);
  if (!v.ok) throw new Error(`les fiches ne passent pas verifie.js :\n${v.out}\nCorrige-les avant d'exporter.`);
  const T = Object.fromEntries((D.lignes || []).map(x => [x.id, x]));
  const sOf = x => { const S = String(x.ids || "").match(/L\d+/g)?.map(k => T[k]?.s).filter(Number.isFinite) || []; return S.length ? Math.round(Math.min(...S)) : null; };
  const ch = [];
  (R.ch || []).forEach(f => {
    if (!f?.n || !Number.isFinite(+f.t)) return;
    const g = { t: Math.max(0, Math.round(+f.t)), n: String(f.n).slice(0, 80) }, det = [];
    (Array.isArray(f.l) ? f.l : []).forEach(x => {
      const r = String(x.r || "etape"), tx = String(x.texte || "").trim(); if (!tx) return;
      if (r === "vu") { if (Number.isFinite(+x.s)) det.push([tx, Math.round(+x.s), "vu"]); return; }
      if (r === "etape") { const s = sOf(x); if (s != null) det.push([tx, s]); return; }
      if (GL1.includes(r)) { if (!g[r]) g[r] = tx; return; }
      if (GLS.includes(r)) (g[r] ||= []).push(tx);
    });
    if (!det.length) return;
    det.sort((a, b) => a[1] - b[1]);
    if (f.chap) g.chap = String(f.chap).slice(0, 60);
    ch.push({ ...g, det });
  });
  if (!ch.length) throw new Error("aucune fiche avec des étapes datées : impossible de créer le fichier Tako.");
  const termes = (Array.isArray(R.termes) ? R.termes : []).map(x => Array.isArray(x) ? [x[0], x[1]] : x?.terme ? [x.terme, x.fr || x.terme] : null).filter(x => x && x[0] && x[1]);
  const dur = parseInt(D.duree, 10) || Math.max(...ch.map(c => c.t)) + 60;
  const course = { kuzushi: "cours", v: 1, valide: true, id: String(id).replace(/[^a-z0-9-]+/gi, "-").toLowerCase(),
    n: String(R.n || D.titre || id).slice(0, 120), a: String(R.a || ""), dur, lang: R.lang || "transcription",
    ...(R.disc ? { disc: R.disc } : {}), d: String(R.d || "").slice(0, 500), ...(termes.length ? { termes } : {}), ch };
  fs.mkdirSync("exports", { recursive: true });
  const fichier = `exports/kuzushi-cours-${course.id}.json`;
  fs.writeFileSync(fichier, JSON.stringify(course, null, 1));
  console.log(`Écrit : ${fichier} (${ch.length} fiches, ${Math.round(fs.statSync(fichier).size / 1024)} Ko).`);
  console.log("Dans Tako : École → Ajouter un cours → « Importer un fichier de fiches », puis choisis ce fichier.");
}

/* ---------- Commandes ---------- */
const [cmd, id, arg] = process.argv.slice(2);
if (!cmd || !id) { console.error("Usage : node local.js prompt|texte|ollama|check|export|fusion <id> [modele|--chunks]"); process.exit(2); }
try {
  if (cmd === "prompt") arg === "--chunks" ? promptMorceaux(id) : promptComplet(id);
  else if (cmd === "texte") transcription(id);
  else if (cmd === "ollama") faireOllama(id, arg || process.env.OLLAMA_MODEL || "qwen2.5:14b", process.env.OLLAMA_URL || "http://127.0.0.1:11434").catch(e => { console.error(e.message); process.exit(1); });
  else if (cmd === "check") { const v = verifie(id); console.log(v.out.trim()); process.exit(v.ok ? 0 : 1); }
  else if (cmd === "export") exporter(id);
  else if (cmd === "fusion") fusionner(id);
  else { console.error(`Commande inconnue : ${cmd}`); process.exit(2); }
} catch (e) { console.error(e.message); process.exit(1); }
