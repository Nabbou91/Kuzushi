/* ============================== UN LIEN YOUTUBE → UN COURS ==============================
   Gemini (Google) regarde la vidéo à partir de son lien : rien n'est téléchargé. Gratuit avec une clé personnelle
   (Google AI Studio, sans carte), dans la limite de 8 h de vidéo YouTube par jour.
   1. Écoute : tout ce que dit l'instructeur, mot à mot.
   2. Fiches : Gemini regarde la vidéo en s'appuyant sur cette transcription, avec un lexique et des règles fixes.
   3. Vérification sans intervention : contrôles par le code, vérification à l'aveugle de chaque ligne, second avis sur
      les points clés, relecture critique. Ce qui n'est pas confirmé est retiré. Détail plus bas (« Le travail »).
   La clé reste sur ce téléphone, hors des sauvegardes et des partages. L'analyse tourne chez Google : si l'app est
   fermée en route, elle reprend où elle en était à la réouverture. */
const GEM_URL = "https://generativelanguage.googleapis.com/v1beta/interactions";
const GEM_MODELS = ["gemini-3.8-flash", "gemini-3.6-flash", "gemini-2.5-flash"];
const GKEY = "kuzushi.gemini", GJOB = "kuzushi.gemjob";
const gemKey = () => { try { return localStorage.getItem(GKEY) || ""; } catch { return ""; } };
const gemSetKey = k => { try { k ? localStorage.setItem(GKEY, k.trim()) : localStorage.removeItem(GKEY); } catch {} };
const gJob = () => { try { return JSON.parse(localStorage.getItem(GJOB) || "null"); } catch { return null; } };
const gSave = j => { try { j ? localStorage.setItem(GJOB, JSON.stringify(j)) : localStorage.removeItem(GJOB); } catch {} };
/* youtube.com/watch?v=…, youtu.be/…, /shorts/…, /live/…, m.youtube.com */
function ytId(u){ const m = String(u || "").trim().match(/(?:youtube\.com\/(?:watch\?(?:.*&)?v=|shorts\/|live\/|embed\/)|youtu\.be\/)([\w-]{11})/); return m ? m[1] : null; }

/* Ce que Gemini doit rendre : des objets plutôt que des paires, que le lecteur de fiches sait aussi lire. */
const GPOINT = {type:"object", properties:{texte:{type:"string"}, seconde:{type:"integer"}, source:{type:"string", enum:["dit", "vu"]}}, required:["texte", "seconde"]};
const GLIST = {type:"array", items:{type:"string"}};
const GFICHE = {type:"object", properties:{t:{type:"integer"}, n:{type:"string"}, chap:{type:"string"}, pos:{type:"string"}, idee:{type:"string"}, det:{type:"array", items:GPOINT},
  ctrl:GLIST, grip:GLIST, appui:GLIST, err:GLIST, react:GLIST, next:GLIST, instr:GLIST, test:{type:"string"}, doute:{type:"array", items:GPOINT}}, required:["t", "n", "det"]};
const GCOURS = {type:"object", properties:{n:{type:"string"}, a:{type:"string"}, dur:{type:"integer"}, lang:{type:"string"}, disc:{type:"string"}, d:{type:"string"},
  termes:{type:"array", items:{type:"object", properties:{terme:{type:"string"}, fr:{type:"string"}}, required:["terme", "fr"]}},
  roles:{type:"object", properties:{attaquant:{type:"string"}, partenaire:{type:"string"}}}, miroir:{type:"boolean"}, ch:{type:"array", items:GFICHE}}, required:["n", "a", "dur", "ch"]};
/* Le rapport brut : tout ce qui est dit (texte d'origine + français) et tout ce qui se voit, seconde par seconde. C'est la source. */
const GRAPPORT = {type:"object", properties:{lignes:{type:"array", items:{type:"object", properties:{s:{type:"integer"}, dit:{type:"string"}, fr:{type:"string"}}, required:["s", "dit", "fr"]}},
  vu:{type:"array", items:{type:"object", properties:{s:{type:"integer"}, texte:{type:"string"}}, required:["s", "texte"]}}}, required:["lignes", "vu"]};
/* Lexique no-gi : les mêmes choses portent toujours les mêmes noms, Gemini n'invente pas de nom de technique */
const GLEX = ["crochet sous l'aisselle (underhook)", "bras par-dessus (overhook)", "prise de nuque (collar tie)", "deux contre un (2-on-1)", "contrôle du poignet (wrist control)", "cadre (frame)", "appui (post)", "passer le bras dessous (pummel)",
  "cravate avant (front headlock)", "attaque une jambe (single leg)", "attaque deux jambes (double leg)", "ramassage de cheville (ankle pick)", "étalement (sprawl)", "tirer la tête (snap down)", "bras par-dessus en défense (whizzer)",
  "garde fermée (closed guard)", "demi-garde (half guard)", "bouclier du genou (knee shield)", "garde papillon (butterfly guard)", "garde De La Riva (DLR)", "De La Riva inversée (reverse DLR)", "garde X (X-guard)", "single leg X (SLX)", "garde K (K-guard)", "tibia contre tibia (shin to shin)",
  "renversement (sweep)", "passage de garde (guard pass)", "passage en coupe du genou (knee cut)", "torreando", "leg drag", "passage en empilant (stack pass)", "over-under", "passage body lock", "remonter en lutte (wrestle up)",
  "montée (mount)", "contrôle latéral (side control)", "nord-sud (north-south)", "genou sur le ventre (knee on belly)", "tortue (turtle)", "dos (back control)", "ceinture de sécurité (seatbelt)", "crochets (hooks)", "triangle de jambes au corps (body triangle)", "crossface",
  "échappement de hanche (shrimp)", "pont (bridge)", "roulade granby (granby roll)", "inversion",
  "ashi garami", "ashi extérieur (outside ashi)", "selle (saddle / inside sankaku / 411)", "50/50", "clé de talon intérieure (inside heel hook)", "clé de talon extérieure (outside heel hook)", "clé de genou (kneebar)", "clé d'orteils (toe hold)", "clé de cheville droite (straight ankle lock)",
  "kimura", "americana", "clé de bras (armbar)", "triangle", "triangle de bras (arm triangle)", "d'arce", "anaconda", "guillotine", "étranglement arrière (rear naked choke)",
  "prise gable (gable grip)", "prise en S (S-grip)", "prise figure 4 (figure four / kimura grip)"].join(", ");
const GRULES = `Règles :
1. Ne rien inventer. Une fiche ne contient que ce que l'instructeur dit, ou ce que les images montrent sans ambiguïté. Aucun détail biomécanique, grip, réaction ou enchaînement absent du cours.
2. Chaque détail indique sa source : "dit" (l'instructeur le dit) ou "vu" (seulement visible à l'image, sans ambiguïté). Ce qui est incertain va dans "doute", jamais ailleurs, toujours avec la seconde.
3. En français, fidèle au sens. Garde le terme anglais courant entre parenthèses : « crochet sous l'aisselle (underhook) ».
4. Une fiche = une séquence enseignée d'un bloc (technique, situation, idée). "t" = seconde de début dans la vidéo. Fiches dans l'ordre, noms tous différents, courts. "chap" : le chapitre du cours (même nom pour les fiches d'un même chapitre).
5. Fiches détaillées : une fiche doit permettre de refaire la technique sans revoir la vidéo. "det" = toutes les étapes et tous les détails donnés, dans l'ordre d'exécution, un par ligne, chacun avec sa seconde : placement des mains, des pieds, des genoux, des hanches, de la tête, direction et angle, timing, pression, ce qu'on regarde ou ce qu'on sent. Phrases courtes, à l'impératif pour un geste. Ne résume pas : un détail donné par l'instructeur = une ligne (souvent 8 à 20 lignes par fiche). "grip" : prises et contrôles ; "appui" : appuis, déplacements, transferts de poids ; "ctrl" : les points sur lesquels l'instructeur insiste ; seulement s'ils sont dits ou clairement montrés.
6. N'écris pas les rubriques vides. "test" : un seul point concret à tenter au prochain sparring, tiré de ce que dit l'instructeur.
7. Gauche et droite : toujours du point de vue de celui qui fait la technique (l'attaquant), jamais de la caméra. Les côtés viennent d'abord de ce que dit l'instructeur. Si l'image paraît inversée par rapport à ce qu'il dit (vidéo retournée en miroir), suis la parole et mets "miroir": true. Si le côté n'est ni dit ni certain à l'image, n'écris pas de côté.
8. "roles" : qui est qui, décrit par la tenue dès le début ("attaquant" : celui qui fait la technique, "partenaire" : l'autre). Ensuite, nomme-les toujours ainsi.
9. Une ligne absente vaut mieux qu'une ligne devinée. Chaque ligne "vu" doit se voir clairement à sa seconde ; chaque ligne "dit" doit être dite par l'instructeur près de sa seconde. Dans le doute, mets-la dans "doute" ou ne l'écris pas.
Vocabulaire à employer (terme français, terme anglais entre parenthèses) : ${GLEX}.
Toutes les secondes comptent depuis le début de la vidéo entière.`;
const gPrompt1 = (J = null) => `Tu regardes un cours vidéo de grappling (JJB, no-gi, lutte) pour en faire des fiches de révision dans l'app Kuzushi. Écoute l'instructeur et regarde les démonstrations.
${GRULES}
Champs du cours : "n" titre, "a" instructeur, "dur" durée en secondes, "lang" langue parlée, "disc" discipline (JJB gi, no-gi, lutte, judo…), "d" ce que le cours apprend en une ou deux phrases, "termes" les termes techniques employés avec leur sens en français, "ch" les fiches.
"roles" qui est qui, "miroir" true seulement si l'image est inversée par rapport à ce que dit l'instructeur.${gCtx(J)}${gTrans(J)}`;
/* Contexte : titre de la vidéo (pour le vocabulaire seulement) et erreurs relevées par les vérifications précédentes */
function gCtx(J){ const m = J?.meta, E = gErrs();
  return (m?.title ? `\nTitre de la vidéo : « ${m.title} »${m.author ? `, chaîne : ${m.author}` : ""}. Sers-t'en seulement pour reconnaître le cours et son vocabulaire : une fiche ne contient que ce que montre et dit cette vidéo.` : "")
    + (E.length ? `\nErreurs relevées par la vérification dans tes analyses précédentes, à ne pas refaire :\n${E.map(e => "- " + e).join("\n")}` : ""); }
/* Ce que dit l'instructeur, transcrit avant : les fiches s'appuient dessus */
function gTrans(J){ const L = (J?.rap?.lignes || []).slice().sort((a, b) => a.s - b.s); if (!L.length) return "";
  return `\n\nCe que dit l'instructeur (transcription faite avant, « [seconde] traduction ») : appuie-toi dessus pour les lignes "dit" et leurs secondes.\n${L.map(x => `[${x.s}] ${x.fr}`).join("\n").slice(0, 120000)}`; }
/* Carnet d'erreurs : ce que la vérification a retiré, renvoyé à Gemini aux analyses suivantes (30 au plus, gardé sur ce téléphone) */
const GERR = "kuzushi.gemerr";
const gErrs = () => { try { return JSON.parse(localStorage.getItem(GERR) || "[]").slice(-15).map(e => `« ${e.t} » : ${e.r}`); } catch { return []; } };
function gErrsAdd(L){ if (!L.length) return; try { const A = JSON.parse(localStorage.getItem(GERR) || "[]"), seen = new Set(A.map(e => e.t));
  L.forEach(e => { if (!seen.has(e.t)) { A.push(e); seen.add(e.t); } }); localStorage.setItem(GERR, JSON.stringify(A.slice(-30))); } catch {} }
const gPromptR = (a, b) => `Tu transcris ${a || b ? `un passage d'un cours vidéo de grappling, de ${a} s à ${b ? b + " s" : "la fin"}` : "un cours vidéo de grappling en entier"}, pour garder la source exacte du cours.
"lignes" : tout ce que dit l'instructeur, phrase par phrase, dans l'ordre, sans rien résumer ni sauter : "s" la seconde (depuis le début de la vidéo entière), "dit" le texte dans la langue d'origine, "fr" sa traduction française fidèle (garde le terme anglais courant entre parenthèses).
"vu" : ce que montrent les images et que l'instructeur ne dit pas (position des mains, des pieds, des hanches, changements de position), seulement ce qui est visible sans ambiguïté, avec la seconde.
N'invente rien. Si un mot est inaudible, écris [inaudible].`;
/* Vérification à l'aveugle, en trois temps :
   1. questions neutres tirées de chaque ligne à vérifier, sans la réponse (texte seul, modèle léger) ;
   2. Gemini revoit chaque moment et décrit ce qu'il voit, sans connaître la fiche (et un second modèle pour les points clés) ;
   3. comparaison de la ligne et des descriptions (texte seul), et contrôle des rubriques avec ce que dit l'instructeur. */
const gPromptQ = (Q, roles) => `Tu prépares des questions de contrôle pour vérifier des notes prises sur une vidéo de grappling, sans révéler la réponse à celui qui va regarder.
Pour chaque note, écris une question neutre qui fait décrire ce qui se passe à ce moment. Elle nomme le sujet (qui, quelle partie du corps) mais jamais l'action, la prise, le placement ou le côté affirmés. Pas « la main gauche tient-elle le poignet ? » mais « que font les deux mains de l'attaquant ? ». Ne donne jamais gauche ou droite.
"cle" : true si la note porte sur une prise, un appui, un placement précis ou un timing.
${roles ? `Qui est qui : ${roles}.\n` : ""}Notes : ${JSON.stringify(Q)}`;
const GQ = {type:"object", properties:{q:{type:"array", items:{type:"object", properties:{id:{type:"string"}, question:{type:"string"}, cle:{type:"boolean"}}, required:["id", "question"]}}}, required:["q"]};
const gPromptB = (a, b, Q, roles) => `Tu regardes un passage d'un cours vidéo de grappling, de ${a} s à ${b} s (secondes comptées depuis le début de la vidéo entière).${roles ? ` Qui est qui : ${roles}.` : ""}
Pour chaque question, regarde et écoute le moment indiqué (quelques secondes autour) et décris précisément ce qui se passe : quelle main, quel pied, où, quelle prise, de quel côté (du point de vue de l'attaquant), et ce que dit l'instructeur à ce moment.
Décris seulement ce que tu vois ou entends. Si ce n'est pas visible à ce moment (caché, hors champ, flou), mets "visible": false.
Questions : ${JSON.stringify(Q)}`;
const GB = {type:"object", properties:{r:{type:"array", items:{type:"object", properties:{id:{type:"string"}, reponse:{type:"string"}, visible:{type:"boolean"}}, required:["id", "reponse"]}}}, required:["r"]};
const gPromptJ = (D, L) => `Tu compares des notes prises sur une vidéo de grappling avec ce qu'un observateur, qui ne connaissait pas les notes, a décrit en revoyant chaque moment.
"d" : pour chaque note, un verdict :
- "ok" : la description confirme la note (mêmes faits, même avec d'autres mots) ;
- "cote" : tout concorde sauf gauche et droite, inversés ;
- "faux" : la description contredit la note ou montre autre chose ;
- "invisible" : la description ne permet pas de confirmer (pas visible, trop vague).
Quand une note a deux descriptions, il faut que les deux la confirment pour "ok". "raison" : quelques mots.
"l" : pour chaque point de fiche, "appuye": true seulement si la transcription de ce que dit l'instructeur, ou les notes de la même fiche que tu as jugées "ok", le soutiennent clairement ; sinon false, avec la raison.
Notes : ${JSON.stringify(D)}
Points : ${JSON.stringify(L)}`;
const GJ = {type:"object", properties:{d:{type:"array", items:{type:"object", properties:{id:{type:"string"}, verdict:{type:"string", enum:["ok", "cote", "faux", "invisible"]}, raison:{type:"string"}}, required:["id", "verdict"]}},
  l:{type:"array", items:{type:"object", properties:{id:{type:"string"}, appuye:{type:"boolean"}, raison:{type:"string"}}, required:["id", "appuye"]}}}, required:["d", "l"]};
const gPromptC = (F, roles) => `Tu es un coach de grappling exigeant. Voici des fiches tirées d'un cours vidéo, déjà vérifiées ligne par ligne.${roles ? ` Qui est qui : ${roles}.` : ""}
Cherche seulement les erreurs certaines : une position ou une prise impossible, une contradiction entre deux lignes (gauche et droite, dessus et dessous), une étape incompatible avec la position de départ, un enchaînement qui ne colle pas avec la fiche suivante. Ne signale rien par goût ou par manque de détail.
Pour chaque erreur certaine : "fiche" le nom exact de la fiche, "texte" la ligne exacte recopiée mot pour mot, "raison".
Fiches : ${JSON.stringify(F)}`;
const GC = {type:"object", properties:{pb:{type:"array", items:{type:"object", properties:{fiche:{type:"string"}, texte:{type:"string"}, raison:{type:"string"}}, required:["fiche", "texte", "raison"]}}}, required:["pb"]};
const gRange = (a, b) => `\n\nNe traite que le passage de ${a} s à ${b} s de la vidéo (de ${mmss(a)} à ${mmss(b)}).`;

/* ---------- Appel ----------
   L'interaction tourne en arrière-plan chez Google ; on interroge jusqu'au résultat. */
class GemErr extends Error { constructor(m, code){ super(m); this.code = code; } }
async function gFetch(url, opt = {}){
  let r; try { r = await fetch(url, {...opt, headers:{"x-goog-api-key":gemKey(), "Content-Type":"application/json", ...(opt.headers || {})}}); }
  catch { throw new GemErr("Pas de connexion avec Google. Vérifie le réseau et réessaie.", "net"); }
  let j = null; try { j = await r.json(); } catch {}
  if (r.ok) return j;
  const msg = j?.error?.message || "";
  if (/ACCESS_TOKEN_TYPE_UNSUPPORTED/.test(JSON.stringify(j || ""))) throw new GemErr("Google refuse ce type de clé pour l'instant (souci connu de certaines clés AQ.). Supprime-la dans AI Studio, crée-en une nouvelle et colle-la dans Profil › Clé Gemini.", "key");
  if (r.status === 400 && /api key|API_KEY/i.test(msg) || r.status === 401 || r.status === 403) throw new GemErr("La clé Gemini est refusée. Vérifie-la dans Profil › Clé Gemini.", "key");
  if (r.status === 400 && /processing/i.test(msg)) throw new GemErr(msg, "proc");
  if (r.status === 429) throw /PerDay|per day/i.test(JSON.stringify(j || "")) ? new GemErr("Quota gratuit du jour atteint chez Google.", "quotaDay") : new GemErr("Trop de demandes en une minute chez Google.", "quota");
  if (r.status === 404) throw new GemErr(msg || "Modèle introuvable.", "model");
  throw new GemErr(msg ? `Google a répondu : ${msg.slice(0, 200)}` : `Erreur ${r.status} chez Google.`, "http");
}
const gText = j => { if (!j) return ""; if (typeof j.output_text === "string") return j.output_text;
  const st = (j.steps || []).filter(s => s.type === "model_output").flatMap(s => s.content || []).filter(c => c.type === "text").map(c => c.text).join("");
  return st || j.candidates?.[0]?.content?.parts?.map(p => p.text || "").join("") || ""; };
/* Trois familles de modèles : "a" le principal, "b" un autre modèle pour le second avis (regard indépendant, et son propre quota),
   "lite" le modèle léger pour le texte seul (500 demandes par jour au lieu de 20). Chaque famille retient le modèle qui répond. */
const GEM_LITE = ["gemini-3.5-flash-lite", "gemini-3.1-flash-lite", "gemini-2.5-flash-lite"];
function gModels(fam, J){ const a = J.mods?.a || J.model || GEM_MODELS[0];
  return fam === "b" ? [...GEM_MODELS.filter(m => m !== a), a] : fam === "lite" ? [...GEM_LITE, ...GEM_MODELS] : GEM_MODELS; }
async function gStart(input, schema, fam = "a"){
  const job = gJob() || {}; let last;
  for (const model of [fam === "a" ? job.mods?.a || job.model : job.mods?.[fam], ...gModels(fam, job)].filter((m, i, a) => m && a.indexOf(m) === i)) {
    try { const j = await gFetch(GEM_URL, {method:"POST", body:JSON.stringify({model, input, background:true, store:true, response_format:{type:"text", mime_type:"application/json", schema}})});
      const K = gJob(); gSave({...K, mods:{...(K.mods || {}), [fam]:model}}); return j; }
    catch (e) { last = e; if (e.code !== "model") throw e; }
  }
  throw last;
}
async function gWait(j, onTick){
  const t0 = Date.now();
  while (j && ["in_progress", "requires_continuation"].includes(j.status)) {
    if (Date.now() - t0 > 15 * 60e3) throw new GemErr("L'analyse dure trop longtemps. Réessaie plus tard.", "slow");
    await new Promise(ok => setTimeout(ok, 3000)); onTick?.();
    j = await gFetch(`${GEM_URL}/${encodeURIComponent(j.id)}`);
  }
  if (!j || j.status !== "completed") throw new GemErr(j?.status === "failed" ? "Google n'a pas pu analyser cette vidéo (privée, trop longue, ou refusée)." : "Analyse interrompue chez Google.", "fail");
  return gText(j);
}
const gJson = t => { try { return JSON.parse(String(t).replace(/^```(json)?\s*|\s*```\s*$/g, "")); } catch { return null; } };

/* ---------- Fichier vidéo (Bilibili, téléphone) ----------
   Envoyé à Google par morceaux de 8 Mo (protocole « resumable »), gardé 48 h chez Google, puis effacé par eux.
   Le fichier reste aussi sur ce téléphone, pour la lecture hors ligne. */
const GUP = "https://generativelanguage.googleapis.com/upload/v1beta/files", GFILES = "https://generativelanguage.googleapis.com/v1beta/";
/* Une requête qui ne répond pas finit par être abandonnée (sinon l'écran reste figé sans rien dire) */
async function tfetch(url, opt, ms){ const ac = new AbortController(), t = setTimeout(() => ac.abort(), ms); try { return await fetch(url, {...opt, signal:ac.signal}); } finally { clearTimeout(t); } }
/* Envoi par morceaux de 8 Mo. L'adresse d'envoi et l'avancement sont gardés : si l'app est fermée pendant l'envoi
   (l'iPhone met en pause un envoi en arrière-plan), il reprend au morceau où il s'était arrêté. */
async function gUpload(blob, name, say){
  const mime = blob.type || "video/mp4", CH = window.GCHUNK || 8 * 1024 * 1024;
  let J = gJob(), up = J.up && J.up.size === blob.size && Date.now() - J.up.at0 < 5 * 86400e3 ? J.up : null;
  if (!up) {
    let r; try { r = await tfetch(GUP, {method:"POST", headers:{"x-goog-api-key":gemKey(), "X-Goog-Upload-Protocol":"resumable", "X-Goog-Upload-Command":"start", "X-Goog-Upload-Header-Content-Length":String(blob.size), "X-Goog-Upload-Header-Content-Type":mime, "Content-Type":"application/json"}, body:JSON.stringify({file:{display_name:name.slice(0, 120)}})}, 30000); }
    catch { throw new GemErr("Google ne répond pas pour l'envoi du fichier (connexion, ou envoi bloqué depuis ce navigateur). Réessaie ; si ça recommence, utilise « Préparer pour Google AI Studio ».", "upload"); }
    if (!r.ok) { const m = (await r.json().catch(() => null))?.error?.message || ""; if (r.status === 401 || r.status === 403 || /api key/i.test(m)) throw new GemErr("La clé Gemini est refusée. Vérifie-la dans Profil › Clé Gemini.", "key"); throw new GemErr(`Google refuse le fichier${m ? " : " + m.slice(0, 160) : ` (erreur ${r.status})`}.`, "upload"); }
    const url = r.headers.get("x-goog-upload-url"); if (!url) throw new GemErr("Google n'a pas donné d'adresse d'envoi (bloqué par le navigateur). Utilise « Préparer pour Google AI Studio ».", "upload");
    up = {url, off:0, size:blob.size, at0:Date.now(), t0:Date.now()}; gSave({...gJob(), up});
  }
  up = {...up, t0:Date.now(), off0:up.off}; gSave({...gJob(), up});
  let res = null;
  while (up.off < blob.size) {
    const end = Math.min(blob.size, up.off + CH), last = end >= blob.size; let tries = 0;
    for (;;) {
      try { res = await tfetch(up.url, {method:"POST", headers:{"X-Goog-Upload-Offset":String(up.off), "X-Goog-Upload-Command":last ? "upload, finalize" : "upload"}, body:blob.slice(up.off, end)}, 180000);
        if (res.ok) break;
        if (res.status >= 400 && res.status < 500) { gSave({...gJob(), up:null}); throw new GemErr("Google a refusé la reprise de l'envoi : il repart du début. Touche « Réessayer ».", "upload"); } }
      catch (e) { if (e instanceof GemErr) throw e; }
      if (++tries >= 3) throw new GemErr("L'envoi n'avance plus (connexion trop faible ou coupée). Touche « Réessayer » : il reprendra où il s'est arrêté.", "net");
      await new Promise(ok => setTimeout(ok, 3000 * tries));
    }
    up = {...up, off:end, last:Date.now()}; gSave({...gJob(), up}); say("");
  }
  let f = (await res.json().catch(() => null))?.file; if (!f?.uri) { gSave({...gJob(), up:null}); throw new GemErr("Google n'a pas confirmé la réception du fichier. Touche « Réessayer ».", "upload"); }
  gSave({...gJob(), up:{...up, done:true}});
  for (let n = 0; f.state && f.state !== "ACTIVE" && n < 200; n++) { if (f.state === "FAILED") throw new GemErr("Google n'a pas pu lire ce fichier vidéo (format ?). Essaie un MP4.", "fail");
    gSave({...gJob(), prep:Date.now()}); say(""); await new Promise(ok => setTimeout(ok, 4000)); f = await gFetch(GFILES + f.name); }
  return {uri:f.uri, mime:f.mimeType || mime};
}
async function gVideo(say){
  let J = gJob(); if (J.yt) return {type:"video", uri:J.url};
  if (!J.fileUri || Date.now() - (J.fileAt || 0) > 46 * 3600e3) {
    const blob = await vBlob(J.fid); if (!blob) throw new GemErr("Le fichier vidéo n'est plus sur ce téléphone. Recommence l'ajout du cours.", "fail");
    const f = await gUpload(blob, J.name || "cours", say); J = {...gJob(), fileUri:f.uri, mime:f.mime, fileAt:Date.now()}; gSave(J);
  }
  return {type:"video", uri:J.fileUri, mime_type:J.mime || "video/mp4"};
}
/* ---------- Le travail ----------
   Tout tourne chez Google en arrière-plan : l'app n'a besoin d'être ouverte qu'un instant entre deux étapes.
   1. Écoute : ce que dit l'instructeur, mot à mot (par tranches de 30 min).
   2. Fiches : Gemini regarde la vidéo en s'appuyant sur cette transcription. Publiées aussitôt, marquées « vérification en cours ».
   3. Contrôles par le code : secondes hors de la vidéo, doublons ; une ligne « dit » retrouvée dans la transcription est confirmée.
   4. Vérification à l'aveugle des autres lignes (questions neutres, descriptions sans la fiche, second avis sur les points clés),
      comparaison, puis relecture critique. Ce qui n'est pas confirmé est retiré de la fiche (gardé en bas, consultable).
   Quota du jour atteint : la suite repart d'elle-même après la remise à zéro chez Google (9 h, heure de Paris).
   Découpage d'un passage : d'abord avec images serrées, puis sans, puis par simple consigne si Google refuse. */
const RSLICE = 1800, VSLICE = 600, RONE = 2400;
const PROC = [p => ({type:"static", ...p}), ({fps, ...p}) => ({type:"static", ...p}), ({fps, start_offset, end_offset}) => ({type:"static", start_offset:start_offset + "s", end_offset:end_offset + "s"})];
const gState = {busy:false, msg:"", err:null, ready:{}};
const gWaitMs = ms => new Promise(ok => setTimeout(ok, ms));
const gLive = st => ["in_progress", "requires_continuation"].includes(st);
/* Remise à zéro du quota gratuit : minuit à Los Angeles (9 h à Paris), plus 5 min de marge */
function gNextDay(){ try { const T = Object.fromEntries(new Intl.DateTimeFormat("en-US", {timeZone:"America/Los_Angeles", hourCycle:"h23", hour:"2-digit", minute:"2-digit", second:"2-digit"}).formatToParts(new Date()).map(x => [x.type, +x.value]));
  const s = (T.hour % 24) * 3600 + T.minute * 60 + T.second; if (Number.isFinite(s)) return Date.now() + (86400 - s) * 1000 + 5 * 60e3; } catch {} return Date.now() + 3600e3; }
/* Durée (et titre, pour YouTube) avant tout : fichier lu sur place, ou lecteur YouTube caché */
async function gProbeDur(J){
  if (J.fid) { const b = await vBlob(J.fid); if (!b) return null; const vd = document.createElement("video"); vd.preload = "metadata"; vd.muted = true; vd.src = URL.createObjectURL(b);
    const d = await new Promise(ok => { vd.onloadedmetadata = () => ok(vd.duration); vd.onerror = () => ok(null); setTimeout(() => ok(null), 8000); }); URL.revokeObjectURL(vd.src); return Number.isFinite(d) && d > 0 ? Math.round(d) : null; }
  if (J.yt) { try { const YT = await Promise.race([ytLoad(), gWaitMs(8000).then(() => null)]); if (!YT) return null; const box = document.createElement("div"); box.style.cssText = "position:fixed;left:-9999px;width:2px;height:2px"; const h = document.createElement("div"); box.appendChild(h); document.body.appendChild(box);
    const d = await new Promise(ok => { const pl = new YT.Player(h, {videoId:J.yt, width:2, height:2, playerVars:{playsinline:1, mute:1, controls:0}, events:{onReady(){
      try { const m = pl.getVideoData?.(); if (m?.title) gSave({...gJob(), meta:{title:String(m.title).slice(0, 200), author:String(m.author || "").slice(0, 100)}}); } catch {}
      ok(pl.getDuration()); }, onError(){ ok(null); }}}); setTimeout(() => ok(null), 10000); }); box.remove(); return d > 0 ? Math.round(d) : null; } catch { return null; } }
  return null;
}
/* Lance une demande. o.clip : un passage de la vidéo ; o.video:false : texte seul ; o.fam : la famille de modèles. */
async function gLaunch(key, text, schema, o = {}){
  const {clip = null, fam = "a", video = true} = o;
  for (;;) {
    let J = gJob(); const mode = J.proc || 0; let input;
    if (video) { const vp = await gVideo(gSay); input = [clip && mode < PROC.length ? {...vp, processing:PROC[mode](clip)} : vp, {type:"text", text:clip && mode >= PROC.length ? text + gRange(clip.start_offset, clip.end_offset) : text}]; }
    else input = [{type:"text", text}];
    try { const r = await gStart(input, schema, fam); J = gJob(); J.req[key] = {id:r.id, st:"run", at:Date.now()}; gSave(J);
      if (r.status && !gLive(r.status)) gState.ready[key] = r; /* déjà fini : pas besoin de redemander */
      return; }
    catch (e) {
      if (e.code === "proc" && clip && mode < PROC.length) { gSave({...gJob(), proc:mode + 1}); continue; }
      J = gJob(); const q = J.req[key] || {};
      /* Trop de demandes dans la minute : on réessaie dans une minute. Quota du jour : après la remise à zéro. */
      if (e.code === "quota") { const n = (q.n || 0) + 1; J.req[key] = n > 20 ? {st:"wait", day:1, at:gNextDay()} : {st:"wait", at:Date.now() + 65000, n}; gSave(J); return; }
      if (e.code === "quotaDay") { J.req[key] = {st:"wait", day:1, at:q.day && Date.now() - q.at < 3 * 3600e3 ? Date.now() + 3600e3 : gNextDay()}; gSave(J); return; }
      if (e.code === "key" || e.code === "net" || e.code === "upload") throw e;
      J.req[key] = {st:"err", msg:e.message}; gSave(J); return;
    }
  }
}
function gSay(m){ gState.msg = m; gTick(); }
const gDue = q => !q || (q.st === "wait" && Date.now() > q.at);
const gFin = (J, k) => ["done", "err"].includes(J.req?.[k]?.st);
/* ---------- Contrôles par le code ---------- */
const GSTOP = new Set("avec dans pour sous vers entre comme mais plus tres bien donc puis quand cette leur leurs elle elles ils nous vous sont etre avoir fait faire tout tous toute toutes votre notre aussi alors encore ainsi chaque dessus dessous".split(" "));
const gWords = t => String(t || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/\([^)]*\)/g, " ").split(/[^a-z0-9]+/).filter(w => w.length >= 4 && !GSTOP.has(w)).map(w => w.slice(0, 5));
/* Une ligne « dit » est confirmée si au moins 60 % de ses mots se retrouvent dans ce que dit l'instructeur, à 20 s près */
function gHeard(text, s, L){ const W = gWords(text); if (W.length < 3) return false;
  const T = new Set(L.filter(x => Math.abs(x.s - s) <= 20).flatMap(x => gWords(x.fr + " " + x.dit))); return W.filter(w => T.has(w)).length / W.length >= .6; }
const GL = ["idee", "pos", "ctrl", "grip", "appui", "err", "react", "next", "instr", "test"];
const gArr = x => Array.isArray(x) ? x : x ? [x] : [];
function gPrep(J){
  const D = J.draft, dur = D.dur || 1e9, L = J.rap?.lignes || [], V = {}, items = [], lists = [];
  D.ch.forEach((f, fi) => {
    const seen = new Set(); f.det = f.det.filter(d => { const k = gWords(d[0]).join(" ") || d[0]; if (seen.has(k)) return false; seen.add(k); return true; });
    [["d", f.det], ["u", f.doute || []]].forEach(([p, A]) => A.forEach((d, j) => { const id = `f${fi}${p}${j}`, s = d[1];
      if (s == null || s < 0 || s > dur + 2) { V[id] = {v:"faux", r:"seconde hors de la vidéo"}; return; }
      if (p === "d" && !d[2] && gHeard(d[0], s, L)) { V[id] = {v:"ok", r:"dit par l'instructeur"}; return; }
      items.push({id, s, texte:d[0]}); }));
    GL.forEach(fl => gArr(f[fl]).forEach((t, j) => lists.push({id:`f${fi}${fl}${j}`, fi, texte:t})));
  });
  const sl = x => Math.min(Math.floor(x / VSLICE), Math.floor(Math.max(0, dur - 1) / VSLICE));
  const vS = [...new Set(items.map(x => sl(x.s)))].sort((a, b) => a - b), jS = [...new Set([...vS, ...lists.map(x => sl(D.ch[x.fi].t))])].sort((a, b) => a - b);
  return {V, items:items.map(x => ({...x, k:sl(x.s)})), lists:lists.map(x => ({...x, k:sl(D.ch[x.fi].t)})), vS, jS, LV:{}, qs:{}, ans:{}};
}
const gRoles = J => J.roles?.attaquant ? `attaquant = ${J.roles.attaquant}${J.roles.partenaire ? `, partenaire = ${J.roles.partenaire}` : ""}` : "";
const gClip = (J, A) => { const dur = J.draft.dur || 1e9, a = Math.max(0, Math.min(...A.map(x => x.s)) - 6), b = Math.min(dur, Math.max(...A.map(x => x.s)) + 6); return {start_offset:a, end_offset:Math.max(b, a + 2)}; };
/* ---------- La boucle ---------- */
async function gRun(){
  if (gState.busy || !gJob()) return; gState.busy = true; gState.err = null;
  try {
    let J = gJob(); J.req ||= {}; J.t0 ||= Date.now(); if (J.req.main?.st === "err") delete J.req.main;
    /* Analyse commencée avec la 2.37.1 : ses fiches sont gardées, seule la suite repart */
    if (J.draft && !J.req.main) { J.req.main = {st:"done"}; J.rap ||= {lignes:[], vu:[]}; delete J.proc; }
    /* Analyse commencée avant la vérification à l'aveugle : l'ancienne vérification est remplacée par la nouvelle */
    if (!J.pv) { J.pv = 2; if (J.model && !J.mods) J.mods = {a:J.model}; Object.keys(J.req).filter(k => k[0] === "v").forEach(k => delete J.req[k]); delete J.vN; }
    gSave(J);
    if (J.fid && !J.fileUri) await gVideo(gSay);
    if (!J.dur && !gJob().probed) { gSay("Mesure de la durée de la vidéo…"); const d = await gProbeDur(gJob()); gSave({...gJob(), dur:d || null, probed:true, ...(gJob().fid && !gJob().meta ? {meta:{title:gJob().name || ""}} : {})}); }
    for (;;) {
      J = gJob(); if (!J) return;
      const dur = J.dur || J.draft?.dur;
      /* 1. Écoute d'abord : ce que dit l'instructeur */
      if (!J.rN) { const n = !dur || dur <= RONE ? 1 : Math.ceil(dur / RSLICE); gSave({...gJob(), rN:n, rap:gJob().rap || {lignes:[], vu:[]}}); continue; }
      for (let k = 0; k < J.rN; k++) if (gDue(J.req["r" + k])) { const a = J.rN === 1 ? 0 : k * RSLICE, b = J.rN === 1 ? dur : Math.min(dur, a + RSLICE); gSay(`Écoute du cours (${k + 1} sur ${J.rN})…`);
        await gLaunch("r" + k, gPromptR(a, b || 0), GRAPPORT, {clip:J.rN === 1 ? null : {start_offset:a, end_offset:b}}); await gWaitMs(1500); J = gJob(); }
      const rKeys = Array.from({length:J.rN}, (_, k) => "r" + k);
      /* 2. Les fiches, une fois la transcription là */
      if (rKeys.every(k => gFin(J, k)) && gDue(J.req.main)) { gSay("Envoi de la demande à Gemini…"); await gLaunch("main", gPrompt1(J), GCOURS); continue; }
      /* 3. Contrôles par le code, puis publication */
      if (J.draft && !J.chk) { gSave({...J, chk:gPrep(J)}); continue; }
      if (!J.published && J.chk && rKeys.every(k => gFin(J, k))) { await gPublish(); continue; }
      /* 4. Vérification à l'aveugle */
      if (J.published && !J.skip) {
        const C = J.chk, roles = gRoles(J);
        if (!C.items.length && !J.req.q) { J.req.q = {st:"done"}; gSave(J); continue; }
        if (gDue(J.req.q)) { gSay("Préparation des questions de contrôle…"); await gLaunch("q", gPromptQ(C.items.map(x => ({id:x.id, note:x.texte})), roles), GQ, {video:false, fam:"lite"}); await gWaitMs(1500); J = gJob(); }
        if (gFin(J, "q")) for (const k of C.vS) {
          const A = J.chk.items.filter(x => x.k === k), Q = x => ({id:x.id, seconde:x.s, question:J.chk.qs[x.id]?.question || "Décris précisément ce que font l'attaquant et le partenaire (mains, pieds, hanches, tête) et ce que dit l'instructeur."});
          if (gDue(J.req["v" + k])) { gSay(`Vérification à l'aveugle (passage ${mmss(k * VSLICE)})…`); await gLaunch("v" + k, gPromptB(k * VSLICE, Math.min(J.draft.dur, (k + 1) * VSLICE), A.map(Q), roles), GB, {clip:{...gClip(J, A), fps:2}}); await gWaitMs(1500); J = gJob(); }
          const K = A.filter(x => J.chk.qs[x.id]?.cle);
          if (K.length && gDue(J.req["w" + k])) { gSay(`Second avis sur les points clés (passage ${mmss(k * VSLICE)})…`); await gLaunch("w" + k, gPromptB(k * VSLICE, Math.min(J.draft.dur, (k + 1) * VSLICE), K.map(Q), roles), GB, {clip:{...gClip(J, K), fps:2}, fam:"b"}); await gWaitMs(1500); J = gJob(); }
        }
        if (gFin(J, "q")) for (const k of C.jS) {
          const A = J.chk.items.filter(x => x.k === k), needW = A.some(x => J.chk.qs[x.id]?.cle);
          if (A.length && (!gFin(J, "v" + k) || needW && !gFin(J, "w" + k)) || !gDue(J.req["j" + k])) continue;
          const D = A.filter(x => J.chk.ans[x.id]?.[0]).map(x => ({id:x.id, note:x.texte, description1:J.chk.ans[x.id][0], ...(J.chk.ans[x.id][1] ? {description2:J.chk.ans[x.id][1]} : {})}));
          const Ls = J.chk.lists.filter(x => x.k === k), L = Ls.map(x => { const f = J.draft.ch[x.fi], nx = J.draft.ch[x.fi + 1]?.t ?? J.draft.dur;
            return {id:x.id, fiche:f.n, point:x.texte, transcription:(J.rap?.lignes || []).filter(y => y.s >= f.t - 5 && y.s <= nx + 5).map(y => y.fr).join(" ").slice(0, 6000),
              notes:f.det.filter((d, j) => J.chk.V[`f${x.fi}d${j}`]?.v === "ok").map(d => d[0])}; });
          if (!D.length && !L.length) { J.req["j" + k] = {st:"done"}; gSave(J); continue; }
          gSay(`Comparaison des réponses (passage ${mmss(k * VSLICE)})…`); await gLaunch("j" + k, gPromptJ(D, L), GJ, {video:false, fam:"lite"}); await gWaitMs(1500); J = gJob();
        }
        if (gFin(J, "q") && C.jS.every(k => gFin(J, "j" + k)) && gDue(J.req.c)) { gSay("Relecture critique…"); await gLaunch("c", gPromptC(gBuild(J, true).map(f => ({n:f.n, pos:f.pos, det:f.det.map(d => d[0]), grip:f.grip, appui:f.appui, next:f.next})), gRoles(J)), GC, {video:false}); continue; }
      }
      /* Relève de tout ce qui tourne chez Google ; dès qu'une partie est finie, l'étape suivante part sans attendre */
      let moved = false;
      for (const [key, q] of Object.entries(J.req).filter(([, q]) => q.st === "run")) {
        let r = gState.ready[key]; delete gState.ready[key];
        if (!r) try { r = await gFetch(`${GEM_URL}/${encodeURIComponent(q.id)}`); } catch (e) { if (e.code === "key") throw e;
          /* Google ne retrouve plus la demande (ou réseau) : après 5 essais, la partie est notée comme ratée */
          J = gJob(); const f = (J.req[key].fails || 0) + 1; J.req[key] = f >= 5 ? {st:"err", msg:e.message} : {...J.req[key], fails:f}; gSave(J); continue; }
        J = gJob(); J.last = Date.now();
        if (gLive(r?.status)) { gSave(J); continue; }
        moved = true;
        if (r?.status !== "completed") { J.req[key] = {st:"err", msg:"Google n'a pas pu traiter cette partie"}; gSave(J); continue; }
        const o = gJson(gText(r)), k = +key.slice(1);
        if (key === "main") { const c = o && courseParse(JSON.stringify({...o, kuzushi:"cours"}));
          if (!c || c.err) { J.req.main = {st:"err", msg:"réponse illisible"}; gSave(J); throw new GemErr("La réponse de Gemini pour les fiches n'a pas pu être lue. Réessaie.", "parse"); }
          J.draft = {...c.course, dur:J.dur || c.course.dur}; J.roles = o.roles && typeof o.roles === "object" ? {attaquant:String(o.roles.attaquant || "").slice(0, 120), partenaire:String(o.roles.partenaire || "").slice(0, 120)} : null; J.miroir = o.miroir === true; }
        else if (key[0] === "r" && o) { const a = J.rN === 1 ? -1e9 : k * RSLICE - 2, b = J.rN === 1 ? 1e9 : (k + 1) * RSLICE + 2, ok = x => Number.isFinite(+x.s) && +x.s >= a && +x.s <= b;
          J.rap ||= {lignes:[], vu:[]};
          J.rap.lignes.push(...(o.lignes || []).filter(ok).map(x => ({s:Math.round(+x.s), dit:String(x.dit || "").slice(0, 600), fr:String(x.fr || "").slice(0, 600)})));
          J.rap.vu.push(...(o.vu || []).filter(ok).map(x => ({s:Math.round(+x.s), texte:String(x.texte || "").slice(0, 400)}))); }
        else if (key === "q" && o?.q) o.q.forEach(x => { if (J.chk.items.some(y => y.id === x.id)) J.chk.qs[x.id] = {question:String(x.question || "").slice(0, 300), cle:x.cle === true}; });
        else if ((key[0] === "v" || key[0] === "w") && o?.r) { const p = key[0] === "v" ? 0 : 1;
          o.r.forEach(x => { if (!J.chk.items.some(y => y.id === x.id && y.k === k)) return; (J.chk.ans[x.id] ||= [null, null])[p] = x.visible === false ? "(pas visible à ce moment)" : String(x.reponse || "").slice(0, 600); }); }
        else if (key[0] === "j" && o) {
          (o.d || []).forEach(x => { if (J.chk.items.some(y => y.id === x.id) && ["ok", "cote", "faux", "invisible"].includes(x.verdict)) J.chk.V[x.id] = {v:x.verdict, r:String(x.raison || "").slice(0, 160)}; });
          (o.l || []).forEach(x => { if (J.chk.lists.some(y => y.id === x.id)) J.chk.LV[x.id] = {ok:x.appuye !== false, r:String(x.raison || "").slice(0, 160)}; }); }
        else if (key === "c" && o?.pb) J.chk.crit = o.pb.slice(0, 40).map(x => ({fiche:String(x.fiche || ""), texte:String(x.texte || ""), raison:String(x.raison || "").slice(0, 160)}));
        J.req[key] = {st:"done", at:Date.now()}; gSave(J);
      }
      J = gJob();
      if (J.req.main?.st === "err") throw new GemErr(`Les fiches n'ont pas pu être faites (${J.req.main.msg}). Réessaie.`, "fail");
      if (J.published && (J.skip || gFin(J, "c"))) return gFinish();
      if (moved) continue;
      gSay(gStatus(J)); await gWaitMs(3000);
    }
  } catch (e) { gState.err = e.message || "Erreur inattendue."; gState.code = e.code; }
  finally { gState.busy = false; gTick(); }
}
async function gPublish(){
  const J = gJob();
  const c = {...J.draft, id:J.reid || J.fid || J.draft.id, chk:1, raw:!!J.rap?.lignes?.length, lang:(J.draft.lang || "vidéo") + ", analyse Gemini", ...(J.yt ? {src:"youtube", yt:J.yt, url:`https://www.youtube.com/watch?v=${J.yt}`} : {src:"file"})};
  if (J.rap?.lignes?.length) await VDB.put(c.id, {rap:{lignes:J.rap.lignes.sort((a, b) => a.s - b.s), vu:J.rap.vu.sort((a, b) => a.s - b.s)}, gemini:J.draft, at:today()}, "raw").catch(() => {});
  const stay = state.tab === "ecole" && state.sub === "analyse";
  gSave({...gJob(), published:true, cid:c.id, pubCh:JSON.stringify(c.ch)});
  vSync(); courseSave(c, VIDEOS.find(v => v.id === c.id)); if (stay) render();
  toast(`${c.ch.length} fiches prêtes : tu peux déjà réviser. La vérification continue.`, "Voir", () => go("ecole", "video:" + c.id), 7000);
}
/* Les fiches vérifiées : ce qui est confirmé reste, ce qui est démenti part en bas de la fiche (« retiré par la vérification »),
   ce qui n'a pas pu être vérifié (quota, refus de Google, arrêt) reste « à vérifier ». */
function gBuild(J, withCrit){
  const C = J.chk, mir = gMirror(J), st = id => { const v = C.V[id]; return !v ? null : v.v === "ok" || v.v === "cote" && mir ? "ok" : "no"; };
  const why = id => { const v = C.V[id]; return v.v === "cote" ? "gauche et droite inversés à l'image" : v.v === "invisible" ? "pas visible à ce moment" : v.r || "démenti en revoyant le passage"; };
  const crit = withCrit && C.crit && C.crit.length <= Math.max(3, C.items.length * .25) ? C.crit : [];
  return J.draft.ch.map((f, fi) => {
    const g = {...f, det:[]}, doute = [], retire = [], cut = t => crit.find(x => x.fiche === f.n && x.texte.trim() === t.trim());
    [["d", f.det], ["u", f.doute || []]].forEach(([p, A]) => A.forEach((d, j) => { const id = `f${fi}${p}${j}`, s = st(id), cr = s === "ok" && cut(d[0]);
      if (cr) retire.push([d[0], d[1], "relecture : " + cr.raison]); else if (s === "ok") g.det.push(p === "u" ? [d[0], d[1], "vu"] : d); else if (s === "no") retire.push([d[0], d[1], why(id)]); else doute.push([d[0], d[1]]); }));
    g.det.sort((a, b) => a[1] - b[1]);
    GL.forEach(fl => { const A = gArr(f[fl]).filter((t, j) => { const v = C.LV[`f${fi}${fl}${j}`]; if (v && !v.ok) { retire.push([t, null, v.r || "ni dit ni confirmé"]); return false; }
      const cr = cut(t); if (cr) { retire.push([t, null, "relecture : " + cr.raison]); return false; } return true; });
      if (Array.isArray(f[fl])) { if (A.length) g[fl] = A; else delete g[fl]; } else if (f[fl]) { if (A.length) g[fl] = A[0]; else delete g[fl]; } });
    if (doute.length) g.doute = doute; else delete g.doute;
    if (retire.length) g.retire = retire.slice(0, 40); else delete g.retire;
    return g;
  });
}
/* Vidéo retournée en miroir : Gemini l'a vu, ou la plupart des écarts ne sont que gauche/droite inversés */
function gMirror(J){ if (J.miroir) return true; const V = Object.values(J.chk?.V || {}), co = V.filter(v => v.v === "cote").length, fa = V.filter(v => v.v === "faux").length; return co >= 3 && co >= 2 * fa; }
function gFinish(){
  const J = gJob(), v = vidOf(J.cid), ch = gBuild(J, true);
  const n = a => ch.reduce((s, f) => s + (f[a]?.length || 0), 0), kept = n("det"), cut = n("retire"), open = n("doute");
  gErrsAdd(ch.flatMap(f => (f.retire || []).filter(r => !/pas visible|hors de la vidéo/.test(r[2])).map(r => ({t:r[0].slice(0, 160), r:r[2]}))));
  gSave(null); gState.busy = false;
  if (v) { const {local, over, chk, ...base} = v; courseSave({...base, ch:JSON.stringify(v.ch) === J.pubCh ? ch : v.ch}, v); }
  if (state.tab === "ecole" && state.sub === "analyse") go("ecole", v ? "video:" + v.id : null);
  toast(`Vérification terminée : ${kept} détail${kept > 1 ? "s" : ""} confirmé${kept > 1 ? "s" : ""}, ${cut} retiré${cut > 1 ? "s" : ""}${open ? `, ${open} non vérifié${open > 1 ? "s" : ""}` : ""}.`, null, null, 7000);
}
/* L'analyse abandonnée : le cours déjà publié n'est plus marqué « vérification en cours » */
function gAbort(){ const J = gJob(), v = J?.cid && vidOf(J.cid); if (v?.chk) { const {local, over, chk, ...base} = v; courseSave(base); } gSave(null); }
/* ---------- Ce que l'écran montre, en direct ---------- */
const gAgo = t => { const s = Math.max(0, Math.round((Date.now() - t) / 1000)); return s < 60 ? `${s} s` : `${Math.floor(s / 60)} min ${String(s % 60).padStart(2, "0")} s`; };
const gHour = t => new Date(t).toLocaleTimeString("fr-FR", {hour:"2-digit", minute:"2-digit"});
function gSteps(J){
  const st = k => J.req?.[k]?.st, keys = (p, L) => (L || []).map(k => p + k);
  const group = K => ({n:K.length, done:K.filter(k => st(k) === "done").length, err:K.filter(k => st(k) === "err").length, day:K.map(k => J.req?.[k]).filter(q => q?.st === "wait" && q.day).map(q => q.at).sort()[0], at:K.map(k => J.req?.[k]?.at).filter(t => t && t <= Date.now()).sort()[0]});
  const step = (n, K, on) => { const G = group(K), s = !on || !G.n ? "todo" : G.done + G.err === G.n ? (G.err === G.n ? "err" : "done") : "run";
    return {n:n + (G.n > 1 ? ` (${G.done} sur ${G.n})` : ""), s, since:G.at, day:s === "run" ? G.day : null}; };
  const C = J.chk, out = [], cle = C ? C.vS.filter(k => C.items.some(x => x.k === k && C.qs[x.id]?.cle)) : [];
  if (J.fid) { const u = J.up, pc = u ? Math.floor(u.off / u.size * 100) : 0;
    out.push({n:J.fileUri ? "Vidéo envoyée à Google" : u?.done ? "Google prépare la vidéo" : `Envoi de la vidéo à Google · ${pc} %`, s:J.fileUri ? "done" : "run", since:u?.done ? J.prep || u.last : u?.t0, up:!J.fileUri && u && !u.done ? u : null}); }
  out.push(step("Écoute du cours : ce que dit l'instructeur", keys("r", Array.from({length:J.rN || 0}, (_, k) => k)), true));
  out.push(step("Gemini regarde la vidéo et écrit les fiches", ["main"], !!J.req?.main));
  out.push({n:J.published ? "Fiches publiées : tu peux réviser" : "Publication des fiches", s:J.published ? "done" : "todo"});
  if (!J.skip) {
    out.push(step("Questions de contrôle", ["q"], !!J.req?.q));
    out.push(step("Vérification à l'aveugle", keys("v", C?.vS), gFin(J, "q")));
    if (cle.length) out.push(step("Second avis sur les points clés", keys("w", cle), true));
    out.push(step("Comparaison des réponses", keys("j", C?.jS), !!C && C.jS.some(k => J.req?.["j" + k])));
    out.push(step("Relecture critique", ["c"], !!J.req?.c));
  }
  return out;
}
/* « 160 Mo sur 430 Mo · encore 3 min », calculé sur la vitesse réelle de cet envoi */
function upTxt(u){ const sent = u.off - (u.off0 || 0), secs = (Date.now() - u.t0) / 1000, rate = secs > 3 && sent > 0 ? sent / secs : 0, left = rate ? (u.size - u.off) / rate : null;
  const m = n => n < 1e7 ? f1(n / 1e6) + " Mo" : mb(n);
  return `${m(u.off)} sur ${m(u.size)}${left != null ? ` · encore ${left < 90 ? "1 min environ" : `${Math.round(left / 60)} min environ`}` : " · calcul de la vitesse…"}`; }
const gStatus = J => { const s = gSteps(J).find(x => x.s === "run"); return s ? s.n + "…" : "Préparation…"; };
function gPct(J){ const S = gSteps(J), w = x => x.s === "done" || x.s === "err" ? 1 : x.s === "run" ? .35 : 0; return S.reduce((a, x) => a + w(x), 0) / S.length; }
/* Toutes les secondes, sans redessiner l'écran : temps écoulé, dernière nouvelle de Google, étape en cours */
function gTick(){
  if (state.tab !== "ecole" || state.sub !== "analyse") return;
  const J = gJob(), el = document.querySelector(".ga"); if (!J || !el) return;
  if (el.dataset.sig !== JSON.stringify([gSteps(J), !!gState.err])) return render();
  el.querySelectorAll("[data-since]").forEach(x => { x.textContent = gAgo(+x.dataset.since); });
  const L = el.querySelector(".ga-last"); if (L && J.fid && !J.fileUri) L.textContent = "Garde l'app ouverte pendant l'envoi : l'iPhone met en pause un envoi en arrière-plan. S'il est coupé, il reprend où il s'était arrêté."; else if (L) L.textContent = J.last ? `Dernière nouvelle de Google : il y a ${gAgo(J.last)}` : "En attente de la première réponse de Google";
  el.querySelector(".ga-bar i").style.transform = `scaleX(${gState.err ? 0 : gPct(J)})`;
}
setInterval(gTick, 1000);
function renderAnalyse(){
  const J = gJob(), B = backTo("ecole", "École");
  if (!J) { view().innerHTML = B + H("Aucune analyse en cours", "Colle un lien YouTube ou choisis une vidéo : École › Ajouter un cours."); return; }
  if (!gState.busy && !gState.err) setTimeout(gRun, 0);
  const S = gSteps(J), sig = JSON.stringify([S, !!gState.err]), ic = {done:I.check, err:I.close || "×", run:'<i class="ga-spin"></i>', todo:'<i class="ga-dot"></i>'};
  view().innerHTML = B + H("Analyse du cours", J.draft ? esc(J.draft.n) : J.yt ? "Vidéo YouTube" : esc(J.name || "Fichier vidéo")) + `
    <div class="card ga" data-sig="${esc(sig)}">${J.yt ? `<img class="ga-th" src="https://i.ytimg.com/vi/${esc(J.yt)}/hqdefault.jpg" alt="" onerror="this.remove()">` : ""}
      <div class="ga-bar${S.some(x => x.s === "run") && !gState.err ? " live" : ""}"><i style="transform:scaleX(${gState.err ? 0 : gPct(J)})"></i></div>
      <ol class="ga-steps">${S.map(x => `<li class="${x.s}"><span class="ga-ic">${ic[x.s]}</span><span>${esc(x.n)}${x.up ? `<small>${upTxt(x.up)}</small><span class="ga-up"><i style="width:${(x.up.off / x.up.size * 100).toFixed(1)}%"></i></span>` : x.s === "run" && x.since ? `<small>depuis <b data-since="${x.since}">${gAgo(x.since)}</b>${x.day ? ` · quota du jour atteint chez Google, reprise vers ${gHour(x.day)}` : ""}</small>` : x.day ? `<small>quota du jour atteint chez Google, reprise vers ${gHour(x.day)}</small>` : x.s === "err" ? `<small>n'a pas abouti</small>` : ""}</span></li>`).join("")}</ol>
      ${gState.err ? `<p class="ga-err">${esc(gState.err)}</p><button class="btn block" data-act="g-retry">Réessayer</button>${gState.code === "key" ? `<button class="btn block sec" style="margin-top:8px" data-act="go" data-tab="profil" data-sub="gemini">Vérifier ma clé</button>` : ""}`
        : `<p class="small ga-last">${J.fid && !J.fileUri ? "Garde l'app ouverte pendant l'envoi : l'iPhone met en pause un envoi en arrière-plan. S'il est coupé, il reprend où il s'était arrêté." : J.last ? `Dernière nouvelle de Google : il y a ${gAgo(J.last)}` : "En attente de la première réponse de Google"}</p>${J.published ? `<button class="btn block" data-act="go" data-tab="ecole" data-sub="video:${esc(J.cid)}">Voir les fiches</button>` : ""}${J.draft && !J.skip ? `<button class="btn block line" style="margin-top:8px" data-act="g-skip">${J.published ? "Arrêter la vérification" : "Garder les fiches sans les vérifier"}</button>` : ""}`}
      <button class="linkbtn" style="margin-top:10px" data-act="g-abort">Abandonner l'analyse</button></div>
    <p class="small">Les demandes tournent chez Google, même app fermée : tu peux partir. En revenant, l'app récupère ce qui est fini et lance la suite. Les fiches sont publiées dès qu'elles sont prêtes, puis chaque détail est revérifié à l'aveugle : ce qui n'est pas confirmé est retiré de la fiche (tu le retrouves en bas, si tu es curieux). Si le quota gratuit du jour est atteint, la suite repart après 9 h, à la prochaine ouverture de l'app.</p>`;
}
function gNew(url){
  const id = ytId(url); if (!id) return "Ce n'est pas un lien de vidéo YouTube (youtube.com/watch?v=… ou youtu.be/…). Pour Bilibili : télécharge la vidéo et choisis le fichier juste en dessous.";
  if (!gemKey()) return "Ajoute d'abord ta clé Gemini gratuite (une fois) : Profil › Clé Gemini.";
  if (gJob()) return "Une analyse est déjà en cours : attends qu'elle finisse ou abandonne-la (onglet École).";
  gSave({url:`https://www.youtube.com/watch?v=${id}`, yt:id, at:Date.now()}); closeSheet(); go("ecole", "analyse"); gRun(); return null;
}
/* Un fichier choisi sur le téléphone : gardé ici (lecture hors ligne), envoyé à Google pour l'analyse */
/* Refaire l'analyse d'un cours (consigne plus détaillée, ou première analyse ratée) : même cours, progression gardée */
async function gRedo(id){
  const v = vidOf(id); if (!v) return;
  if (!gemKey()) return toast("Ajoute d'abord ta clé Gemini gratuite : Profil › Clé Gemini.");
  if (gJob()) return toast("Une analyse est déjà en cours : attends qu'elle finisse ou abandonne-la.");
  if (v.yt) gSave({url:`https://www.youtube.com/watch?v=${v.yt}`, yt:v.yt, at:Date.now(), reid:id});
  else { const b = await vBlob(id); if (!b) return toast("Choisis d'abord le fichier vidéo de ce cours sur le téléphone : il est envoyé à Google pour l'analyse.");
    gSave({fid:id, name:v.n, size:b.size, at:Date.now(), reid:id}); }
  closeSheet(); go("ecole", "analyse"); gRun();
}
async function gNewFile(file){
  if (!gemKey()) { toast("Ajoute d'abord ta clé Gemini gratuite : Profil › Clé Gemini."); return; }
  if (gJob()) { toast("Une analyse est déjà en cours : attends qu'elle finisse ou abandonne-la."); return; }
  if (file.size > 2e9) { toast("Fichier trop lourd pour Google (2 Go au plus). Exporte-le en 720p."); return; }
  const fid = "c" + Date.now().toString(36);
  toast("Enregistrement de la vidéo sur le téléphone…", null, null, 60000);
  try { await VDB.put(fid, file); } catch { toast("Plus de place sur le téléphone pour garder cette vidéo."); return; }
  gSave({fid, name:file.name.replace(/\.[^.]+$/, ""), size:file.size, at:Date.now()}); closeSheet(); go("ecole", "analyse"); gRun();
}
/* ---------- Écrans ---------- */
function renderGemKey(){
  const k = gemKey();
  view().innerHTML = backTo("profil", "Profil") + H("Clé Gemini", "Pour analyser un cours à partir d'un lien YouTube. Gratuite, sans carte bancaire.") + `
    <div class="card"><ol class="ca-steps" style="margin-top:0"><li><b>Ouvre Google AI Studio</b><span>aistudio.google.com/apikey, avec ton compte Google.</span></li>
      <li><b>Crée une clé</b><span>« Create API key », puis copie-la.</span></li><li><b>Colle-la ici</b><span>Elle reste sur ce téléphone : jamais dans les sauvegardes ni les partages.</span></li></ol>
      <a class="btn block sec" style="margin-top:12px" href="https://aistudio.google.com/apikey" target="_blank" rel="noopener">Ouvrir Google AI Studio</a>
      <div class="field" style="margin-top:14px"><label for="g-key">Ta clé</label><input class="input" id="g-key" value="${esc(k)}" placeholder="AQ.…" autocomplete="off" autocapitalize="off" spellcheck="false"></div>
      <button class="btn block" style="margin-top:10px" data-act="g-key-save">Enregistrer</button>${k ? `<button class="btn block line" style="margin-top:8px" data-act="g-key-del">Retirer la clé</button>` : ""}</div>
    <p class="small">Gratuit jusqu'à 8 h de vidéo YouTube par jour, vidéos publiques seulement. Au niveau gratuit, Google peut se servir des demandes pour améliorer ses produits : ici, un lien public et la consigne.</p>`;
}
/* À la réouverture de l'app : une analyse coupée reprend toute seule. */
addEventListener("load", () => setTimeout(() => { if (gJob() && gemKey()) gRun(); }, 1500));

/* Secours sans envoi depuis le téléphone : la consigne à coller dans Google AI Studio (site gratuit), avec la vidéo. */
function gStudioText(){
  return `${gPrompt1()}

Réponds avec un seul bloc JSON, exactement de cette forme (les rubriques vides sont omises) :
{"kuzushi":"cours","n":"…","a":"…","dur":3600,"lang":"…","disc":"…","d":"…","termes":[{"terme":"…","fr":"…"}],
 "ch":[{"t":0,"n":"…","chap":"…","pos":"…","idee":"…","det":[{"texte":"…","seconde":12,"source":"dit"}],"ctrl":["…"],"grip":["…"],"appui":["…"],"err":["…"],"react":["…"],"next":["…"],"instr":["…"],"test":"…","doute":[{"texte":"…","seconde":40}]}]}`;
}
function gStudioSheet(){
  openSheet(`<h2>Avec Google AI Studio</h2><p class="small">Si l'envoi depuis le téléphone ne passe pas. Gratuit, sur ton ordinateur.</p>
    <ol class="ca-steps"><li><b>Copie la consigne</b><span>Bouton ci-dessous.</span></li><li><b>Ouvre AI Studio</b><span>aistudio.google.com, nouveau chat : ajoute la vidéo, colle la consigne, envoie.</span></li>
      <li><b>Recopie la réponse ici</b><span>École › Ajouter un cours › Coller le texte. Puis choisis la vidéo sur le téléphone.</span></li></ol>
    <button class="btn block" style="margin-top:12px" data-act="g-studio-copy">Copier la consigne</button>
    <a class="btn block sec" style="margin-top:8px" href="https://aistudio.google.com/" target="_blank" rel="noopener">Ouvrir Google AI Studio</a>`);
}
