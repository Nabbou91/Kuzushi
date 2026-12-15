// Fiches de secours : quand le quota de Claude est épuisé, Gemini écrit les fiches à sa place.
// Usage : GEMINI_API_KEY=... node gemini.js <id> [<id> ...]
// Lit demandes/<id>.json, écrit resultats/<id>.json, puis lance verifie.js et corrige les problèmes signalés.
// Les règles sont celles du dépôt : CLAUDE.md (la parole fait foi), comprendre.md, lexique.md et carte.md.
const fs = require("fs");
const { execFileSync } = require("child_process");

const CLE = process.env.GEMINI_API_KEY || "";
const BASE = process.env.GEMINI_BASE || "https://generativelanguage.googleapis.com/v1beta";
const MODELES = (process.env.GEMINI_MODEL || "gemini-2.5-flash").split(",").map(s => s.trim()).filter(Boolean);
const sleep = ms => new Promise(r => setTimeout(r, ms));

const lire = f => fs.readFileSync(f, "utf8");
const docs = ["CLAUDE.md", "comprendre.md", "lexique.md", "carte.md"].filter(f => fs.existsSync(f))
  .map(f => `\n\n===== ${f} =====\n${lire(f)}`).join("");
const SYSTEME = `Tu es un excellent professeur de grappling (JJB, no-gi, lutte) et tu écris les fiches de révision de l'app Tako.
Tu suis à la lettre toutes les règles ci-dessous : la règle d'or « la parole fait foi » avant tout — chaque ligne de fiche
ne reprend que ce que l'instructeur dit, cite ses phrases par leurs identifiants, et n'ajoute aucun détail extérieur.
Tu écris tout en français, sauf les noms de techniques et de positions, qui restent en anglais comme dans le lexique.
Tu réponds UNIQUEMENT par un objet JSON valide (aucun commentaire, aucune balise Markdown, aucun texte avant ou après).${docs}`;

function verifie(id) {
  try { return { ok: true, out: execFileSync(process.execPath, ["verifie.js", id], { encoding: "utf8" }) }; }
  catch (e) { return { ok: false, out: String((e.stdout || "") + (e.stderr || "")) }; }
}
function dejaFait(id) {
  if (process.env.GEMINI_FORCE === "1") return false;
  if (!fs.existsSync(`resultats/${id}.json`)) return false;
  return verifie(id).ok;
}
function demandePrompt(id) {
  const d = JSON.parse(lire(`demandes/${id}.json`));
  const utile = {
    kuzushi: d.kuzushi, v: d.v, id: d.id, titre: d.titre, source: d.source, duree: d.duree,
    langue: d.langue, transcription: d.transcription, lignes: d.lignes, vu: d.vu, carnet: d.carnet
  };
  return JSON.stringify(utile);
}
function extraire(t) {
  let s = String(t || "").trim().replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "");
  const a = s.indexOf("{"), b = s.lastIndexOf("}");
  if (a < 0 || b <= a) throw new Error("réponse sans objet JSON");
  return JSON.parse(s.slice(a, b + 1));
}
function bon(o) {
  return o && typeof o === "object" && Array.isArray(o.ch) && o.ch.length > 0 &&
    o.ch.every(f => f && typeof f.t === "number" && f.n && Array.isArray(f.l) && f.l.length);
}

async function api(modele, contenu) {
  let dernier = "";
  for (let k = 0; k < 5; k++) {
    let r, txt;
    try {
      r = await fetch(`${BASE}/models/${modele}:generateContent?key=${encodeURIComponent(CLE)}`, {
        method: "POST", headers: { "content-type": "application/json" },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: SYSTEME }] },
          contents: [{ role: "user", parts: [{ text: contenu }] }],
          generationConfig: { temperature: 0.15, maxOutputTokens: 65536, responseMimeType: "application/json" }
        })
      });
      txt = await r.text();
    } catch (e) {
      dernier = "réseau : " + e.message;
      if (k < 4) { await sleep(20000 * (k + 1)); continue; }
      throw new Error(dernier);
    }
    if (r.ok) {
      let j; try { j = JSON.parse(txt); } catch { throw new Error("réponse HTTP illisible"); }
      if (j.promptFeedback?.blockReason) throw new Error("requête bloquée : " + j.promptFeedback.blockReason);
      const c = j.candidates?.[0];
      const t = (c?.content?.parts || []).map(p => p.text || "").join("");
      if (!t) throw new Error("réponse vide" + (c?.finishReason ? " (" + c.finishReason + ")" : ""));
      if (c?.finishReason === "MAX_TOKENS") throw new Error("réponse tronquée (MAX_TOKENS)");
      return t;
    }
    dernier = `HTTP ${r.status} : ${txt.slice(0, 300)}`;
    // quota ou panne passagère : on attend et on réessaie
    if ((r.status === 429 || r.status >= 500) && k < 4) { await sleep(20000 * (k + 1)); continue; }
    throw new Error(dernier);
  }
  throw new Error(dernier);
}

async function ecrire(id) {
  const demande = demandePrompt(id);
  let contenu = `Voici la demande demandes/${id}.json : tout ce que dit l'instructeur, phrase par phrase.\n` +
    `Écris le fichier resultats/${id}.json complet (le JSON seulement) en suivant CLAUDE.md, comprendre.md, lexique.md et carte.md.\n` +
    `Rappels : chaque ligne cite ses phrases dans "ids" et, pour une transcription Whisper, recopie les mots exacts de l'instructeur dans "cite". ` +
    `Tout le cours, du début à la fin (en général 20 à 40 fiches). Noms de techniques en anglais. Aucun détail inventé.\n\n${demande}`;
  let o = null, err = null;
  for (const modele of MODELES) {
    for (let essai = 1; essai <= 2 && !o; essai++) {
      try { console.log(`Gemini (${modele}) écrit les fiches de ${id}…${essai > 1 ? " (nouvel essai)" : ""}`); o = extraire(await api(modele, contenu)); }
      catch (e) {
        err = e; console.error(`  ${modele} : ${e.message}`);
        /* réponse coupée ou illisible : on redemande plus concis, sans changer les règles */
        if (/JSON|tronquée|vide|illisible/i.test(e.message))
          contenu += "\n\nRappel : ta réponse précédente était coupée ou illisible. Réponds par un seul objet JSON complet et valide (20 à 30 fiches au plus, lignes courtes) et n'écris rien d'autre.";
      }
    }
    if (o) break;
  }
  if (!o) throw err || new Error("aucun modèle Gemini disponible");
  if (!bon(o)) throw new Error("JSON reçu incomplet (pas de fiches)");

  fs.writeFileSync(`resultats/${id}.json`, JSON.stringify(o));
  console.log(`resultats/${id}.json écrit : ${o.ch.length} fiches.`);

  // Contrôle et correction, comme Claude : jusqu'à « OK »
  for (let tour = 1; tour <= 3; tour++) {
    const v = verifie(id);
    if (v.ok) { console.log(v.out.trim()); return; }
    console.log(`Contrôle ${tour} : ${v.out.split("\n")[0]}`);
    if (tour === 3) break;
    contenu = `Voici ta version de resultats/${id}.json et les problèmes signalés par verifie.js.\n` +
      `Corrige-les tous en suivant les règles (la parole fait foi), puis renvoie le JSON complet corrigé, rien d'autre.\n\n` +
      `===== verifie.js =====\n${v.out}\n\n===== resultats/${id}.json (à corriger) =====\n${JSON.stringify(o)}`;
    let n = null;
    for (const modele of MODELES) {
      try { n = extraire(await api(modele, contenu)); break; }
      catch (e) { console.error(`  correction ${modele} : ${e.message}`); }
    }
    if (!n || !bon(n)) { console.error("  correction impossible, la version précédente est gardée."); break; }
    o = n; fs.writeFileSync(`resultats/${id}.json`, JSON.stringify(o));
    console.log(`  correction ${tour} : ${o.ch.length} fiches.`);
  }
  console.log(verifie(id).out.trim());
}

(async () => {
  const ids = process.argv.slice(2).filter(s => /^[\w.-]+$/.test(s));
  if (!ids.length) { console.error("Usage : node gemini.js <id> [<id> ...]"); process.exit(2); }
  if (!CLE) { console.error("GEMINI_API_KEY manque : les fiches de secours ne peuvent pas être écrites."); process.exit(2); }
  let echec = 0;
  for (const id of ids) {
    if (!fs.existsSync(`demandes/${id}.json`)) { console.log(`${id} : pas de demande.`); continue; }
    const d = JSON.parse(lire(`demandes/${id}.json`));
    if (!Array.isArray(d.lignes) || !d.lignes.length) { console.log(`${id} : phrases pas encore transcrites.`); continue; }
    if (dejaFait(id)) { console.log(`${id} : fiches déjà là et valides.`); continue; }
    try { await ecrire(id); } catch (e) { echec++; console.error(`${id} : échec — ${e.message}`); }
    await sleep(5000);
  }
  process.exit(echec ? 1 : 0);
})();
