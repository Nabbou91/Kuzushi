// Vérifie les fiches de Claude avant leur envoi à l'app : mêmes contrôles que l'app (la parole fait foi).
// Usage : node verifie.js <id>   (lit demandes/<id>.json et resultats/<id>.json)
// Affiche chaque problème ; code de sortie 1 s'il en reste.
const fs = require("fs");
const id = process.argv[2]; if (!id) { console.error("Usage : node verifie.js <id>"); process.exit(2); }
const lire = f => { try { return JSON.parse(fs.readFileSync(f, "utf8")); } catch (e) { return {__err:e.message}; } };
const D = lire(`demandes/${id}.json`), R = lire(`resultats/${id}.json`), P = [];
if (D.__err) { console.error("Demande illisible : " + D.__err); process.exit(2); }
if (R.__err) { console.log("PROBLÈME resultats/" + id + ".json n'est pas un JSON valide : " + R.__err); process.exit(1); }
const RUB = ["etape", "vu", "idee", "pos", "ctrl", "grip", "appui", "err", "react", "next", "instr", "pourquoi", "test", "vers", "voir"];
/* 2.117 : des mots qui renvoient à l'image de la vidéo (« ici », « comme ça ») : à l'écrit, on ne sait pas de quoi il s'agit. */
const DEIC = /(?<![\wÀ-ÿ])(?:ici|comme (?:ça|ca|ceci|cela)|de cette fa[çc]on|ce truc|là-dessus|par là|et voilà|boom|finis là|tu y es)(?![\wÀ-ÿ])/i;
const STOP = new Set("avec dans pour sous vers entre comme mais plus tres bien donc puis quand cette leur leurs elle elles ils nous vous sont etre avoir fait faire tout tous toute toutes votre notre aussi alors encore ainsi chaque".split(" "));
const mots = t => String(t || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/\([^)]*\)/g, " ").split(/[^a-z0-9]+/).filter(w => w.length >= 4 && !STOP.has(w)).map(w => w.slice(0, 5));
/* Texte « à plat » pour comparer une citation : minuscules, sans accents ni ponctuation, espaces simples */
const plat = t => String(t || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").normalize("NFC").replace(/[’']/g, "'").replace(/[^\p{L}\p{N}']+/gu, " ").trim();
/* Un côté dit dans la ligne qui n'est jamais dit dans les phrases citées, alors que l'autre l'est */
const cotes = (t, dits) => { const l = t.toLowerCase(), d = " " + plat(dits) + " ", G = / (?:left|gauche|esquerd[ao]s?|izquierd[ao]s?|лев(?:ая|ую|ои|ыи|ое|ого|ым|ом)) |左/, D_ = / (?:right|droite?|direit[ao]s?|derech[ao]s?|прав(?:ая|ую|ои|ыи|ое|ого|ым|ом)) |右/;
  if (/\bgauche\b/.test(l) && !G.test(d) && D_.test(d)) return "la ligne dit « gauche », l'instructeur dit la droite (« right »)";
  if (/\bdroite\b|\b(bras|pied|genou|coude|c[oô]t[ée]|poignet|talon|crochet|underhook|overhook|grip) droit\b/.test(l.replace(/en ligne droite/g, "")) && !D_.test(d) && G.test(d)) return "la ligne dit « droite », l'instructeur dit la gauche (« left »)";
  return ""; };
/* 2.132 : chinois et japonais s'écrivent sans espaces : on compte les caractères, pas les mots */
const CJK = /[\u3040-\u30ff\u3400-\u9fff]/;
const L = Object.fromEntries((D.lignes || []).map(x => [x.id, x])), VU = D.vu || [];
/* 2.132 : une vidéo où rien n'est enseigné : l'app affiche la raison, pas des fiches inventées */
if (R.erreur && !(R.ch || []).length) { console.log("OK : aucune fiche, raison donnée : " + R.erreur); process.exit(0); }
if (String(R.n || "").length > 70) P.push(`Titre du cours trop long (${R.n.length} caractères) : 70 au plus, sans la liste des techniques.`);
if (!Array.isArray(R.ch) || !R.ch.length) P.push("Aucune fiche (\"ch\" vide ou absent).");
/* Noms de techniques à ne jamais traduire (voir lexique.md) */
const TRAD = [[/quartier[- ]g[ée]n[ée]ral/i, "headquarters"], [/\btissage\b/i, "weave"], [/verrouillage de corps/i, "reverse body lock / body lock"], [/[ée]pinglage de jambe/i, "leg pin"]];
const noms = new Set();
/* Noms de techniques gardés en anglais (ceux du lexique de la demande qui s'écrivent comme on les dit), sans les mots trop courants, et leurs autres noms */
const BANAL = new Set(["base", "angle", "points", "sparring", "option", "frames", "frame", "tori", "switch", "snap", "position", "posture", "distance"]);
/* Les plus anciennes demandes ont un `lexique` en texte libre : on ne peut pas en tirer les noms à surveiller, mais il ne doit pas faire échouer le contrôle. */
const LEX = Array.isArray(D.lexique) ? D.lexique : [];
const TECH = LEX.filter(x => /^[a-z][a-z' -]{3,}$/i.test(x.ecrire || "") && x.ecrire.toLowerCase() === String(x.terme || "").toLowerCase() && !BANAL.has(x.ecrire.toLowerCase())).map(x => [x.ecrire.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, ""), String(x.aussi || "").toLowerCase().split(/[,;/]/).map(s => s.trim()).filter(Boolean)]);
(R.ch || []).forEach((f, i) => {
  const nom = `Fiche ${i + 1} « ${f.n || "?"} »`;
  if (!Number.isInteger(f.t) || f.t < 0) P.push(`${nom} : "t" doit être une seconde entière.`);
  if (!f.n || typeof f.n !== "string") P.push(`${nom} : nom manquant.`); else if (noms.has(f.n)) P.push(`${nom} : nom déjà utilisé par une autre fiche.`); else noms.add(f.n);
  TRAD.forEach(([r, w]) => { if (r.test(f.n || "")) P.push(`${nom} : nom de technique traduit dans le nom de la fiche. Écris « ${w} » (voir lexique.md).`); });
  if (!Array.isArray(f.l) || !f.l.length) { P.push(`${nom} : aucune ligne ("l").`); return; }
  const un = {};
  if (!f.l.some(x => x.r === "etape")) P.push(`${nom} : aucune ligne "etape".`);
  f.l.forEach(x => {
    const t = String(x.texte || "").trim(), ou = `${nom}, ligne « ${t.slice(0, 80)} »`;
    if (!RUB.includes(x.r)) return P.push(`${ou} : rubrique "${x.r}" inconnue.`);
    if (!t) return P.push(`${nom} : ligne vide.`);
    if (["idee", "pos", "test", "vers"].includes(x.r)) { if (un[x.r]) P.push(`${ou} : une seule ligne "${x.r}" par fiche.`); un[x.r] = 1; }
    if (x.r === "vers") return; /* l'arrivée se contrôle plus bas, avec la liste fermée */
    if (DEIC.test(t)) P.push(`${ou} : « ${t.match(DEIC)[0]} » renvoie à l'image de la vidéo. Écris ce que c'est (la main, la jambe, l'endroit précis), ou retire ces mots.`);
    if (x.r === "vu") { if (!Number.isInteger(x.s) || !VU.some(v => Math.abs(v.s - x.s) <= 5)) P.push(`${ou} : une ligne "vu" reprend une note "vu" de la demande, avec sa seconde "s".`); return; }
    const ids = String(x.ids || "").match(/L\d+/g) || [];
    if (!ids.length) return P.push(`${ou} : aucune phrase citée dans "ids".`);
    const C = ids.map(k => L[k]); if (C.some(c => !c)) return P.push(`${ou} : identifiant inconnu (${ids.filter(k => !L[k]).join(" ")}).`);
    /* Phrases sans traduction (transcription Whisper) : Claude traduit lui-même. On ne peut pas comparer les mots d'une ligne française
       à une phrase anglaise ; on vérifie qu'aucun nom de technique du lexique n'apparaît dans la ligne sans être dans les phrases citées. */
    if (C.every(c => !String(c.fr || "").trim())) { /* le nom de la liste fermée en tête de "pos" est un repère du plan, pas un mot de l'instructeur */
      const low = (x.r === "pos" ? t.replace(/^[^,;(:]*/, "") : t).toLowerCase(), dits = C.map(c => c.dit).join(" ").toLowerCase();
      const out = TECH.filter(([w, alt]) => new RegExp(`\\b${w}\\b`).test(low) && ![w, ...alt].some(a => dits.includes(a) || plat(dits).includes(plat(a))));
      if (out.length) P.push(`${ou} : technique absente des phrases citées (${out.map(x => x[0]).join(", ")}). Cite la phrase où il la nomme, ou retire-la.`);
      /* Le sens : "cite" recopie les mots exacts de l'instructeur qui disent ce que dit la ligne */
      const cite = plat(x.cite), dp = plat(C.map(c => c.dit).join(" "));
      if (!cite) P.push(`${ou} : "cite" manque. Recopie les mots exacts, dans la langue de l'instructeur, des phrases citées qui disent ce que dit la ligne.`);
      else if (!dp.includes(cite)) P.push(`${ou} : "cite" (« ${String(x.cite).slice(0, 60)} ») ne se trouve pas mot pour mot dans les phrases citées (${ids.join(" ")}). Recopie-les exactement, ou cite la bonne phrase.`);
      else if (CJK.test(cite) ? cite.replace(/ /g, "").length < Math.min(5, dp.replace(/ /g, "").length) : cite.split(" ").length < Math.min(3, dp.split(" ").length)) P.push(`${ou} : "cite" est trop court : au moins 3 mots de l'instructeur.`);
      /* Les côtés : « gauche » quand il ne dit que « right » (ou l'inverse) est presque toujours une erreur */
      const cote = cotes(t, dits); if (cote) P.push(`${ou} : ${cote}. Vérifie le côté dans les phrases citées.`);
      return; }
    const W = mots(t), S = new Set(C.flatMap(c => [...mots(c.fr), ...mots(c.dit)]));
    TRAD.forEach(([r, w]) => { if (r.test(t)) P.push(`${ou} : nom de technique traduit. Écris « ${w} » (voir lexique.md).`); });
    if (x.r !== "pos" && W.length && W.filter(w => S.has(w)).length / W.length < .5) P.push(`${ou} : reprend trop peu les mots des phrases citées (${ids.join(" ")}). Reformule avec leurs mots, ou retire la ligne.`);
  });
});
/* Tout le cours : chaque passage de 5 min où l'instructeur enseigne (au moins 8 phrases) a au moins une ligne de fiche */
{ const cite = new Set((R.ch || []).flatMap(f => (f.l || []).flatMap(x => String(x.ids || "").match(/L\d+/g) || [])));
  const fin = Math.max(0, ...(D.lignes || []).map(x => x.s)) + 1, mm = t => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, "0")}`;
  for (let a = 0; a < fin; a += 300) { const Lw = (D.lignes || []).filter(x => x.s >= a && x.s < a + 300);
    if (Lw.length >= 8 && !Lw.some(x => cite.has(x.id))) P.push(`Passage ${mm(a)} à ${mm(a + 300)} : ${Lw.length} phrases (${Lw[0].id} à ${Lw[Lw.length - 1].id}) et aucune ligne de fiche ne les cite. Fais les fiches de ce passage, ou vérifie qu'il n'enseigne vraiment rien.`); } }
/* 2.95 : les positions de départ prises dans la liste fermée, et les liens écrits (« Suite : <position> », titre exact d'une autre fiche). */
{
  const POS_FIX = ["Garde assise adverse", "Demi-garde", "Sa garde fermée", "Nord-sud", "Headquarters", "Toreando", "Jambes en l'air", "Stack", "Adversaire inversé", "Chevilles contrôlées", "Contrôle des tibias", "Back step", "Leg drag", "Adversaire sur le dos", "Debout", "Collar tie", "Russian tie", "Underhook debout", "Overhook debout", "Body lock debout", "Sa jambe en main", "Il tient ta jambe", "Ta garde fermée", "Ta demi-garde", "Ta garde ouverte", "Garde ouverte adverse", "Mount", "Sous le mount", "Side control", "Sous le side control", "Knee on belly", "Son dos", "Il a ton dos", "Tortue adverse", "Ta tortue", "Sit out", "Front headlock", "Jambes emmêlées"].map(plat);
  const heads = [], titles = [];
  (R.ch || []).forEach((f, i) => {
    const nom = `Fiche ${i + 1} « ${f.n || "?"} »`;
    const posT = (f.l || []).filter(x => x.r === "pos").map(x => String(x.texte || "").trim()).filter(Boolean);
    if (!posT.length) { P.push(`${nom} : aucune ligne "pos" (position de départ prise dans la liste fermée).`); return; }
    const head = plat(posT[0].split(/[,;(:]/)[0]);
    if (!POS_FIX.includes(head)) P.push(`${nom} : "pos" (« ${posT[0].slice(0, 60)} ») n'est pas dans la liste fermée des positions de départ.`);
    else heads.push(head);
    titles.push(plat(f.n || ""));
  });
  /* 2.117 : chaque fiche d'action dit où elle mène (« vers ») : une position de la liste fermée, ou « Fin : <résultat> ». */
  (R.ch || []).forEach((f, i) => {
    if (f.type === "base") return;
    const nom = `Fiche ${i + 1} « ${f.n || "?"} »`, v = (f.l || []).filter(x => x.r === "vers").map(x => String(x.texte || "").trim())[0];
    if (!v) return P.push(`${nom} : aucune ligne "vers" (où mène l'action : une position de la liste fermée, ou « Fin : <résultat> »).`);
    if (/^fin\s*:/i.test(v)) { if (v.replace(/^fin\s*:\s*/i, "").trim().length < 3) P.push(`${nom} : « ${v} » : dis le résultat après « Fin : » (soumission, sortie, il est passé…).`); return; }
    const h = plat(v.split(/[,;(:]/)[0]), pos = plat(String(((f.l || []).find(x => x.r === "pos") || {}).texte || "").split(/[,;(:]/)[0]);
    if (!POS_FIX.includes(h)) P.push(`${nom} : "vers" (« ${v.slice(0, 50)} ») n'est pas dans la liste fermée des positions. Prends-en une, ou écris « Fin : <résultat> ».`);
    else if (h === pos) P.push(`${nom} : "vers" est la position de départ. Si l'action ne change pas de position, écris où elle mène (« Fin : … ») ou la position suivante dite dans le cours.`);
  });
  (R.ch || []).forEach((f, i) => {
    const nom = `Fiche ${i + 1} « ${f.n || "?"} »`, own = plat(f.n || "");
    (f.l || []).forEach(x => {
      if (x.r !== "next" && x.r !== "react") return;
      const t = String(x.texte || "").trim(), pt = plat(t);
      if (own.length > 3 && pt.includes(own)) P.push(`${nom}, ligne « ${t.slice(0, 80)} » : la fiche se cite elle-même.`);
      const m = t.match(/^\s*(?:→\s*)?Suite\s*:\s*(.+)$/i);
      if (m) {
        const want = plat(m[1]).split(/[.!?;(]/)[0].trim();
        const okPos = heads.some(b => want === b || want.startsWith(b + " ") || want.startsWith(b + ","));
        const okTitle = titles.some(n => n.length > 3 && (n === want || want.includes(n)));
        if (!okPos && !okTitle) P.push(`${nom}, ligne « ${t.slice(0, 80)} » : « Suite : » ne nomme aucune position de départ ni aucune fiche du cours.`);
      }
    });
  });
}
/* 2.102 : le plan est un vrai flowchart. Chaque position de départ est reliée : une fiche d'une autre position y mène
   (« Suite : <position> »), ou l'instructeur la présente comme un nouveau départ (« Départ : <position> », cité comme une suite).
   Et chaque réaction a la forme que Tako dessine : « S'il <ce qu'il fait> » puis, s'il y a ta réponse, « : <ce que tu fais> ». */
{
  const base = f => plat(String(((f.l || []).find(x => x.r === "pos") || {}).texte || "").split(/[,;(:]/)[0]);
  const B = (R.ch || []).map(base), first = B.find(Boolean), lignes = f => (f.l || []).filter(x => x.r === "next" || x.r === "react").map(x => String(x.texte || "").trim());
  const vise = (t, re) => { const m = t.match(re); return m ? plat(m[1]).split(/[.!?;(]/)[0].trim() : null; };
  [...new Set(B.filter(Boolean))].forEach(b => {
    if (b === first) return;
    const fiches = B.map((x, i) => x === b ? i + 1 : 0).filter(Boolean);
    const versB = f => plat(String(((f.l || []).find(x => x.r === "vers") || {}).texte || "").split(/[,;(:]/)[0]);
    const atteinte = (R.ch || []).some((f, i) => B[i] !== b && versB(f) === b) || (R.ch || []).some((f, i) => B[i] !== b && lignes(f).some(t => { const w = vise(t, /^\s*(?:→\s*)?Suite\s*:\s*(.+)$/i); return w && (w === b || w.startsWith(b + " ") || w.startsWith(b + ",")); }));
    const depart = (R.ch || []).some((f, i) => B[i] === b && lignes(f).some(t => { const w = vise(t, /^\s*D[ée]part\s*:\s*(.+)$/i); return w && (w === b || w.startsWith(b)); }));
    if (!atteinte && !depart) P.push(`La position « ${b} » (fiche${fiches.length > 1 ? "s" : ""} ${fiches.join(", ")}) n'est reliée à rien : le plan la montrerait seule. Si une fiche d'une autre position y mène dans le cours, ajoute « Suite : ${b} » dans son "next" (en citant la phrase). Si l'instructeur repart de cette position comme d'un nouveau point de départ, ajoute « Départ : ${b} » dans le "next" de sa première fiche, en citant la phrase où il la met en place.`);
  });
  (R.ch || []).forEach((f, i) => (f.l || []).forEach(x => {
    if (x.r !== "react") return; const t = String(x.texte || "").trim();
    if (/^\s*(?:→\s*)?Suite\s*:/i.test(t)) return;
    if (!/^(?:s['’]ils?\b|si\s)/i.test(t)) P.push(`Fiche ${i + 1} « ${f.n || "?"} », react « ${t.slice(0, 70)} » : une réaction commence par « S'il … » (ce que fait l'adversaire). Une remarque va dans "ctrl", "err" ou "instr".`);
  }));
}
/* 3.1 : un cours en plusieurs vidéos : une fiche ouvre une seule vidéo, celle de ses étapes */
if (Array.isArray(D.videos) && D.videos.length > 1) {
  const V = D.videos, q = t => V.findIndex(v => t >= v.debut && t < v.debut + v.duree);
  (R.ch || []).forEach((f, i) => {
    const nom = `Fiche ${i + 1} « ${f.n || "?"} »`, k = q(f.t); if (k < 0) return P.push(`${nom} : "t" (${f.t}) ne tombe dans aucune vidéo du cours.`);
    const E = (f.l || []).filter(x => x.r === "etape"), ici = E.filter(x => (String(x.ids || "").match(/L\d+/g) || []).some(z => L[z] && q(L[z].s) === k));
    if (E.length && ici.length * 2 < E.length) P.push(`${nom} : elle commence dans la vidéo ${k + 1} (« ${V[k].titre} »), mais la plupart de ses étapes citent une autre vidéo. Mets "t" au début de la vraie démonstration, ou sépare les deux techniques.`);
  });
}
/* 2.99 : le type d'une fiche, les titres, et les doublons. (Les liens se prouvent déjà : chaque ligne next/react cite ses phrases.) */
{
  const seen = new Map();
  (R.ch || []).forEach((f, i) => {
    const nom = `Fiche ${i + 1} « ${f.n || "?"} »`, n = String(f.n || "").trim();
    if (f.type != null && f.type !== "base") P.push(`${nom} : "type" vaut seulement "base" (les bases d'une position), ou ne se met pas.`);
    if (/^(?:tu|quand|lorsque|lorsqu)\b/i.test(n) || n.length > 60) P.push(`${nom} : le titre doit dire l'action en quelques mots (pas « Tu… », « Quand… », 60 caractères au plus) ; la situation va dans "pos".`);
    /* 2.119 : un titre est le nom d'une case du plan : il dit ce que l'on fait, jamais une explication */
    if (/^(?:pourquoi|comment|objectif|principe|but\b|[àa] retenir|(?:les|\d+|deux|trois|quatre|cinq|six) raisons|la raison|l'int[ée]r[êe]t|l'importance|le concept|la th[ée]orie|introduction|conclusion|r[ée]sum[ée])/i.test(n)) P.push(`${nom} : le titre est une explication (« ${n.slice(0, 40)} »). C'est le nom d'une case du plan : écris ce que l'on fait (« Mettre l'adversaire sur le dos », « Jouer depuis le sit out »), et mets l'explication dans "idee" ou "pourquoi".`);
    /* 2.120 : « S'il … » est une réaction, pas le nom d'une case : le plan l'affichait comme une phrase */
    if (/^(?:s['’]ils?\b|si\s|quand\s|lorsqu)/i.test(n)) P.push(`${nom} : le titre est une situation (« ${n.slice(0, 40)} »). Écris l'action que tu fais (« Sortir quand il prend le seatbelt », « Revenir au seal off ») et mets la situation dans "pos" ou une réaction "S'il … : …".`);
    const pos = plat(String(((f.l || []).find(x => x.r === "pos") || {}).texte || "").split(/[,;(:]/)[0]), k = plat(n);
    if (!k) return;
    if (seen.has(k)) P.push(`${nom} : même titre que la fiche ${seen.get(k) + 1}. Une technique, une fiche : fusionne-les (la variante va dans une ligne "etape" ou "react").`);
    else {
      (R.ch || []).slice(0, i).forEach((g, j) => { const kg = plat(g.n), pg = plat(String(((g.l || []).find(x => x.r === "pos") || {}).texte || "").split(/[,;(:]/)[0]);
        if (pos && pos === pg && kg.split(" ").length >= 2 && k !== kg && (` ${k} `.includes(` ${kg} `) || ` ${kg} `.includes(` ${k} `))) P.push(`${nom} et fiche ${j + 1} « ${g.n} » : même départ et l'un des titres contient l'autre. Si c'est la même technique, fais-en une seule fiche.`); });
      seen.set(k, i);
    }
  });
}
/* 2.118 : rien de hors sujet, rien de répété, aucune fiche vide de sens. */
{
  const PUB = /\b(?:subscribe|like and subscribe|link in (?:the )?description|links? below|discount code|use (?:my |the )?code|merch|sponsored by|today'?s sponsor)\b/i;
  const ENS = ["etape", "ctrl", "grip", "appui", "err", "react", "instr", "pourquoi"], vus = new Map();
  (R.ch || []).forEach((f, i) => {
    const nom = `Fiche ${i + 1} « ${f.n || "?"} »`;
    if (f.type !== "base" && (f.l || []).filter(x => ENS.includes(x.r)).length < 2) P.push(`${nom} : trop maigre pour refaire la technique (moins de deux lignes d'enseignement). Ajoute les détails dits, ou fonds-la dans la fiche de la même technique.`);
    (f.l || []).forEach(x => {
      const t = String(x.texte || "").trim(), ids = String(x.ids || "").match(/L\d+/g) || [];
      if (ids.length && ids.every(k => L[k] && PUB.test(L[k].dit || ""))) P.push(`${nom}, ligne « ${t.slice(0, 70)} » : hors sujet (publicité, abonnement, liens). Retire-la.`);
      if (!ENS.includes(x.r) || x.r === "react") return;
      const k = plat(t); if (k.split(" ").length < 6) return;
      if (vus.has(k) && vus.get(k) !== i) P.push(`${nom}, ligne « ${t.slice(0, 70)} » : déjà écrite mot pour mot dans la fiche ${vus.get(k) + 1}. Garde-la dans la fiche où elle est enseignée.`);
      else vus.set(k, i);
    });
  });
}
/* 2.131 : une fiche qui sert : pas deux fois le même geste, un vrai objectif, l'essentiel en trois lignes, des mots expliqués. */
{
  const ENS = ["etape", "ctrl", "grip", "appui", "err", "instr", "pourquoi"];
  const sac = t => new Set(mots(t)), pareil = (a, b) => { const A = sac(a), B = sac(b); if (Math.min(A.size, B.size) < 4) return false; const n = [...A].filter(w => B.has(w)).length; return n / (A.size + B.size - n) >= .8; };
  (R.ch || []).forEach((f, i) => {
    const nom = `Fiche ${i + 1} « ${f.n || "?"} »`, l = Array.isArray(f.l) ? f.l : [], E = l.filter(x => ENS.includes(x.r));
    E.forEach((x, k) => { const y = E.slice(0, k).find(z => pareil(z.texte, x.texte)); if (y) P.push(`${nom}, ligne « ${String(x.texte).slice(0, 70)} » : dit la même chose que « ${String(y.texte).slice(0, 70)} ». Une seule ligne, qui cite les phrases des deux démonstrations.`); });
    const id_ = l.find(x => x.r === "idee"), it = plat(id_?.texte);
    if (id_ && (/(?:^|[^a-z])(?:c'est|est) (?:tres |vraiment )?(?:important|essentiel)/.test(it) || /^\s*(?:un|deux|trois|\d)\s*:/i.test(id_.texte) || it === plat(f.n))) P.push(`${nom} : l'objectif « ${String(id_.texte).slice(0, 70)} » ne dit pas ce qu'on obtient. Écris le résultat de l'action, avec les mots de l'instructeur.`);
    const nb = r => l.filter(x => x.r === r).length;
    if (nb("ctrl") > 3) P.push(`${nom} : ${nb("ctrl")} lignes "ctrl". Garde les trois qui décident si ça marche, passe les autres en "instr".`);
    /* 2.132 : chaque étape a déjà son bouton vers la vidéo : « voir » à la même seconde n'apporte rien */
    const sec = x => Math.min(...(String(x.ids || "").match(/L\d+/g) || []).map(k => L[k]?.s ?? Infinity)), SE = new Set(l.filter(x => x.r === "etape").map(sec));
    l.filter(x => x.r === "voir" && Number.isFinite(sec(x)) && SE.has(sec(x))).forEach(x => P.push(`${nom}, ligne "voir" « ${String(x.texte).slice(0, 70)} » : une étape ouvre déjà la vidéo à cette seconde. Retire-la, ou cite le moment où le geste est montré sans être décrit.`));
    /* 2.133 : « sur » rattache une raison ou une erreur à l'étape qu'elle explique (son numéro dans la fiche, 1 = la première) */
    l.filter(x => x.sur != null).forEach(x => { const ou = `${nom}, ligne « ${String(x.texte).slice(0, 70)} »`, n = nb("etape");
      if (!["pourquoi", "err", "vu"].includes(x.r)) P.push(`${ou} : "sur" ne va que sur "pourquoi", "err" et "vu".`);
      else if (!Number.isInteger(x.sur) || x.sur < 1 || x.sur > n) P.push(`${ou} : "sur" vaut ${JSON.stringify(x.sur)}, mais la fiche a ${n} étape${n > 1 ? "s" : ""} (numéros 1 à ${n}).`); });
    /* 2.134 : un détail vu à l'image (regarde.md) : court, sans côté (la vue peut être retournée), un par étape, trois par fiche */
    const V = l.filter(x => x.r === "vu" && x.sur != null);
    V.forEach((x, k) => { const ou = `${nom}, ligne "vu" « ${String(x.texte).slice(0, 70)} »`;
      if (/(?<![\wÀ-ÿ])(?:gauches?|droites?|(?:bras|pied|genou|coude|poignet|tibia|côté) droit)(?![\wÀ-ÿ])/i.test(x.texte)) P.push(`${ou} : pas de gauche ni de droite d'après une image, la vue peut être retournée.`);
      if (String(x.texte).trim().split(/\s+/).length > 24) P.push(`${ou} : trop long, 24 mots au plus.`);
      if (V.findIndex(y => y.sur === x.sur) !== k) P.push(`${ou} : l'étape ${x.sur} a déjà un détail vu à l'image.`); });
    if (V.length > 3) P.push(`${nom} : ${V.length} détails vus à l'image : trois au plus.`);
    if (nb("voir") > 3) P.push(`${nom} : ${nb("voir")} lignes "voir" : trois au plus. Ce qui est dit s'écrit en "etape".`);
  });
  const def = new Set(LEX.flatMap(x => [x.terme, x.ecrire].map(plat)));
  (Array.isArray(R.termes) ? R.termes : []).forEach(x => { const t = plat(x?.terme), fr = plat(x?.fr); if (t && (!fr || fr === t) && !def.has(t)) P.push(`Terme « ${x.terme} » : pas de définition. Écris dans "fr" ce qu'il désigne dans ce cours, ou retire-le.`); });
}
if (P.length) { console.log(`${P.length} problème(s) :\n- ` + P.join("\n- ")); process.exit(1); }
console.log(`OK : ${R.ch.length} fiches, ${R.ch.reduce((s, f) => s + f.l.length, 0)} lignes, toutes appuyées sur ce que dit l'instructeur.`);
