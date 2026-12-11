/* ============================== UN LIEN YOUTUBE → UN COURS ==============================
   Gemini (Google) regarde la vidéo à partir de son lien : rien n'est téléchargé. Gratuit avec une clé personnelle
   (Google AI Studio, sans carte), dans la limite de 8 h de vidéo YouTube par jour.
   « La parole fait foi » : écoute par deux modèles (départagés par un troisième), fiches extraites de ce qui est dit et
   contrôlées par le code, retenues par deux extractions ; détails seulement visibles confirmés par deux vérifications à
   l'aveugle ; relecture critique. Ce qui n'est pas confirmé est retiré. Détail plus bas (« Le travail »).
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

/* Fiches extraites : chaque ligne cite les phrases dites (identifiants « L12 ») d'où elle vient.
   Format volontairement plat (une liste de lignes par fiche, rubrique en étiquette, identifiants en simple texte) :
   un format de réponse trop imbriqué peut faire échouer Google. */
const GRUB = ["etape", "vu", "idee", "pos", "ctrl", "grip", "appui", "err", "react", "next", "instr", "pourquoi", "test"];
const GC3 = {type:"object", properties:{n:{type:"string"}, a:{type:"string"}, lang:{type:"string"}, disc:{type:"string"}, d:{type:"string"}, roles:{type:"string"}, miroir:{type:"boolean"},
  termes:{type:"array", items:{type:"object", properties:{terme:{type:"string"}, fr:{type:"string"}}, required:["terme", "fr"]}},
  ch:{type:"array", items:{type:"object", properties:{t:{type:"integer"}, n:{type:"string"}, chap:{type:"string"},
    l:{type:"array", items:{type:"object", properties:{r:{type:"string", enum:GRUB}, texte:{type:"string"}, ids:{type:"string"}, s:{type:"integer"}}, required:["r", "texte"]}}}, required:["t", "n", "l"]}}}, required:["n", "ch"]};
const GC3TXT = `Réponds uniquement avec un objet JSON, sans rien autour, de cette forme :
{"n":"titre","a":"instructeur","lang":"anglais","disc":"no-gi","d":"…","roles":"attaquant : …, partenaire : …","miroir":false,"termes":[{"terme":"knee cut","fr":"passage en coupe du genou"}],
 "ch":[{"t":125,"n":"nom de la fiche","chap":"…","l":[{"r":"etape","texte":"…","ids":"L12 L13"},{"r":"vu","texte":"…","ids":"","s":131},{"r":"err","texte":"…","ids":"L15"}]}]}`;
/* Lignes plates → fiches à rubriques (étapes et détails « det », listes, objectif…) */
/* Les noms de techniques mal traduits sont remis (headquarters, weave…), partout dans un cours */
const lexDeep = o => typeof lexFix !== "function" ? o : Array.isArray(o) ? o.map(lexDeep) : o && typeof o === "object" ? Object.fromEntries(Object.entries(o).map(([k, v]) => [k, /^(id|ids|yt|url|src|jid|s|t)$/.test(k) ? v : lexDeep(v)])) : lexFix(o);
function gFrom3(o){ if (!o || !Array.isArray(o.ch)) return null; o = lexDeep(o); const ids = x => String(Array.isArray(x) ? x.join(" ") : x || "").match(/L\d+/g) || [];
  const roles = typeof o.roles === "string" ? o.roles : o.roles && typeof o.roles === "object" ? [o.roles.attaquant && "attaquant : " + o.roles.attaquant, o.roles.partenaire && "partenaire : " + o.roles.partenaire].filter(Boolean).join(", ") : "";
  /* Tolère aussi des fiches à rubriques (det, grip…), si Gemini répond ainsi sans format imposé */
  const it_ = x => typeof x === "string" ? {texte:x, ids:[]} : {texte:x?.texte, ids:ids(x?.ids)};
  return {...o, roles, ch:o.ch.map(f => { const g = {t:f.t, n:f.n, chap:f.chap, det:gArr(f.det).map(d => ({...it_(d), source:d?.source === "vu" ? "vu" : "dit", ...(d?.source === "vu" ? {seconde:d.seconde ?? d.s} : {})}))};
    GLS.forEach(r => { if (Array.isArray(f[r])) g[r] = f[r].map(it_); }); GL1.forEach(r => { if (f[r]) g[r] = it_(f[r]); });
    gArr(f.l || f.lignes).forEach(x => { const r = String(x?.r || "etape"), it = {texte:x?.texte, ids:ids(x?.ids)};
      if (r === "vu") g.det.push({...it, source:"vu", seconde:x.s ?? x.seconde}); else if (r === "etape" || !GRUB.includes(r)) g.det.push({...it, source:"dit"});
      else if (["idee", "pos", "test"].includes(r)) { if (!g[r]) g[r] = it; } else (g[r] ||= []).push(it); });
    return g; })}; }
const gPromptE = (J, vid, k = 0, free = false) => { const [a, b] = gEsl(J, k), part = (J.eN || 1) > 1;
  return `Tu fais des fiches de révision à partir d'un cours vidéo de grappling (JJB, no-gi, lutte) pour l'app Tako. ${vid ? `Tu as ${part ? "un passage de la vidéo" : "la vidéo"} et, plus bas, tout ce que dit l'instructeur${part ? " pendant ce passage" : ""}.` : `Tu as, plus bas, tout ce que dit l'instructeur${part ? " pendant un passage du cours" : ""}.`}${part ? ` Le passage va de ${a} s à ${b} s (${mmss(a)} à ${mmss(b)}) ; toutes les secondes comptent depuis le début de la vidéo entière.` : ""}
La parole de l'instructeur fait foi. Chaque phrase a un identifiant : « L12 [125] traduction ‹ texte d'origine › » (125 = seconde dans la vidéo).
Règles :
1. Chaque ligne de fiche reprend une ou plusieurs de ces phrases et cite leurs identifiants dans "ids", séparés par des espaces (« L12 L13 »). Reformule au plus court en gardant leurs mots (à l'impératif pour un geste), sans rien ajouter : aucun détail, aucune explication, aucune connaissance de JJB absente des phrases citées.
2. Seulement l'enseignement : pas l'introduction, la publicité, les anecdotes, les remerciements ni les généralités.
3. Sois exhaustif : chaque phrase d'enseignement se retrouve dans une fiche, une idée par ligne, dans l'ordre d'exécution. Rubrique de chaque ligne ("r") : "etape" les étapes et les détails ; "grip" les prises et contrôles ; "appui" les appuis et déplacements ; "ctrl" ce sur quoi il insiste ; "err" les erreurs ; "react" les réactions de l'adversaire ; "next" les enchaînements ; "instr" ses autres conseils ; "pourquoi" les raisons qu'il donne (pourquoi ça marche, à quoi sert un détail) ; "idee" l'objectif (une ligne) ; "pos" la position de départ (une ligne) ; "test" un point à tenter au sparring (une ligne).
4. Une fiche = une séquence enseignée d'un bloc (technique, situation, idée). "t" = seconde de début. Noms courts, tous différents. "chap" : le chapitre du cours. "l" : ses lignes.
5. Gauche et droite : exactement comme les dit l'instructeur. Pour bien le comprendre : il parle le plus souvent du point de vue de celui qui fait la technique, et « sa jambe », « son bras » sont alors ceux du partenaire ; near / far = le côté du partenaire le plus proche / le plus loin de soi ; inside / outside = entre ses bras ou ses jambes, ou à l'extérieur. « S'il fait ça… » annonce une réaction ("react"), et ce qu'il fait ensuite un enchaînement ("next"). Une démonstration ratée, une blague ou une hésitation n'est pas un enseignement. Si tu ne sais pas qui fait quoi, n'écris pas la ligne.
6. Les noms de techniques et de positions restent tels que les grapplers les disent en France, le plus souvent en anglais (headquarters, knee cut, leg drag, weave, reverse body lock…) : ne les traduis jamais mot à mot. Pour une action traduite, garde le terme anglais entre parenthèses. Lexique (terme → comment l'écrire : ce que c'est), qui sert à nommer juste et à comprendre, jamais à ajouter ce que l'instructeur ne dit pas :
${typeof lexFor === "function" ? lexFor(gTrLines(J, a, b)).map(lexLine).join("\n") || GLEX : GLEX}
${vid ? `7. Tu vois aussi la vidéo : tu peux ajouter une ligne "r": "vu" pour un détail que l'instructeur montre sans le dire, avec sa seconde "s" et "ids" vide, seulement s'il est net à l'image et utile pour refaire la technique (gauche et droite du point de vue de l'attaquant). Ces lignes seront revérifiées deux fois à l'aveugle : n'en mets aucune en cas de doute.
8. "roles" : qui est qui, décrit par la tenue. "miroir" : true si l'image est inversée par rapport à ce que dit l'instructeur.
` : `7. Pas de ligne "vu" : tu n'as pas la vidéo.
`}Champs du cours : "n" titre, "a" instructeur, "lang" langue parlée par l'instructeur (celle du texte d'origine ‹ ›), "disc" discipline (JJB gi, no-gi, lutte, judo…), "d" ce que le cours apprend en une ou deux phrases, "termes" les termes techniques employés avec leur sens en français, "ch" les fiches.${gCtx(J)}${free ? "\n\n" + GC3TXT : ""}

Phrases :
${gTrLines(J, a, b)}`; };
/* Le rapport brut : tout ce qui est dit (texte d'origine + français) et tout ce qui se voit, seconde par seconde. C'est la source. */
const GRAPPORT = {type:"object", properties:{lignes:{type:"array", items:{type:"object", properties:{s:{type:"integer"}, dit:{type:"string"}}, required:["s", "dit"]}}}, required:["lignes"]};
/* Lexique (lexique.js) : les mêmes choses portent toujours les mêmes noms, les noms propres ne se traduisent pas */
const GLEX = typeof LEX_TXT === "string" ? LEX_TXT : "", GKEEP = typeof LEX_KEEP === "object" ? LEX_KEEP.join(", ") : "", GOUIE = typeof LEX_OUIE_TXT === "string" ? LEX_OUIE_TXT : "";
/* Contexte : titre de la vidéo (pour le vocabulaire seulement) et erreurs relevées par les vérifications précédentes */
function gCtx(J){ const m = J?.meta, E = gErrs();
  return (m?.title ? `\nTitre de la vidéo : « ${m.title} »${m.author ? `, chaîne : ${m.author}` : ""}. Sers-t'en seulement pour reconnaître le cours et son vocabulaire : une fiche ne contient que ce que montre et dit cette vidéo.` : "")
    + (E.length ? `\nErreurs relevées par la vérification dans tes analyses précédentes, à ne pas refaire :\n${E.map(e => "- " + e).join("\n")}` : ""); }
/* Carnet d'erreurs : ce que la vérification a retiré, renvoyé à Gemini aux analyses suivantes (30 au plus, gardé sur ce téléphone) */
const GERR = "kuzushi.gemerr";
const gErrs = () => { try { return JSON.parse(localStorage.getItem(GERR) || "[]").slice(-15).map(e => `« ${e.t} » : ${e.r}`); } catch { return []; } };
function gErrsAdd(L){ if (!L.length) return; try { const A = JSON.parse(localStorage.getItem(GERR) || "[]"), seen = new Set(A.map(e => e.t));
  L.forEach(e => { if (!seen.has(e.t)) { A.push(e); seen.add(e.t); } }); localStorage.setItem(GERR, JSON.stringify(A.slice(-30))); } catch {} }
/* 2.56 : l'écoute ne fait qu'une chose, recopier mot à mot ce qui est dit (la traduction et le tri viennent après, sur le texte).
   Un modèle qui doit aussi traduire, trier et décrire l'image résume : un tiers de ce que disait l'instructeur se perdait. */
const gPromptR = (a, b) => `Tu fais la transcription mot à mot ${a || b ? `d'un passage d'un cours vidéo de grappling, de ${a} s à ${b ? b + " s" : "la fin"} (${mmss(a)} à ${b ? mmss(b) : "la fin"})` : "d'un cours vidéo de grappling en entier"}, comme un sous-titreur professionnel.
Transcris la voix (la bande son), jamais les sous-titres ni les textes incrustés à l'image.
"lignes" : chaque phrase prononcée, dans l'ordre, une ligne par phrase : "s" la seconde où elle commence (comptée depuis le début de la vidéo entière), "dit" exactement les mots dits, dans la langue où ils sont dits.
Écris tout : chaque phrase, même courte (« Okay, so from here. »), même répétée, même hésitante. Ne regroupe jamais deux phrases, ne résume jamais, ne saute rien, ne corrige pas sa façon de parler. Quand l'instructeur parle sans arrêt, il y a souvent 15 à 30 phrases par minute.
Quand il se tait (démonstration en silence), n'écris rien pour ce moment. N'invente rien : un mot inaudible s'écrit [inaudible].
Les noms de techniques et de positions s'écrivent comme les grapplers les écrivent (${GKEEP}), même quand le son est trompeur : ${GOUIE}.`;
/* La traduction et le tri, sur le texte seul, après l'écoute */
const gPromptY = L => `Voici, phrase par phrase, ce que dit un instructeur dans un cours vidéo de grappling (JJB, no-gi, lutte). Pour chaque phrase, donne :
"fr" : sa traduction française fidèle, complète, sans rien résumer ni ajouter. Garde le terme anglais courant entre parenthèses pour une action traduite. Ne traduis jamais les noms de techniques et de positions : laisse-les tels quels (${GKEEP}). Si la phrase est déjà en français, recopie-la.
"ens" : false si la phrase n'enseigne rien (bonjour, présentation, publicité, abonnement, remerciements, anecdote sans rapport avec la technique), sinon true. Dans le doute, true.
Réponds pour chaque "i", sans en oublier.
Phrases :
${L.map((l, i) => `${i} [${l.s}] ${l.dit}`).join("\n")}`;
const GY = {type:"object", properties:{l:{type:"array", items:{type:"object", properties:{i:{type:"integer"}, fr:{type:"string"}, ens:{type:"boolean"}}, required:["i", "fr", "ens"]}}}, required:["l"]};
/* Ce que montrent les images, à part (pour Claude et la source du cours) */
const gPromptO = (a, b) => `Tu observes les images d'un passage d'un cours vidéo de grappling, de ${a} s à ${b} s (${mmss(a)} à ${mmss(b)}). Ne transcris pas la voix.
"vu" : ce que montrent les images et que l'instructeur ne dit peut-être pas : position des mains, des pieds, des genoux, des hanches, de la tête, changements de position, de qui fait quoi. Seulement ce qui est visible sans ambiguïté, avec la seconde (depuis le début de la vidéo entière). N'invente rien.`;
const GO = {type:"object", properties:{vu:{type:"array", items:{type:"object", properties:{s:{type:"integer"}, texte:{type:"string"}}, required:["s", "texte"]}}}, required:["vu"]};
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
  let r; try { r = await tfetch(url, {...opt, headers:{"x-goog-api-key":gemKey(), "Content-Type":"application/json", ...(opt.headers || {})}}, 60000); }
  catch { throw new GemErr("Pas de connexion avec Google.", "net"); }
  let j = null; try { j = await r.json(); } catch {}
  if (r.ok) return j;
  const msg = j?.error?.message || "";
  if (/ACCESS_TOKEN_TYPE_UNSUPPORTED/.test(JSON.stringify(j || ""))) throw new GemErr("Google refuse ce type de clé pour l'instant (souci connu de certaines clés AQ.). Supprime-la dans AI Studio, crée-en une nouvelle et colle-la dans Profil › Clé Gemini.", "key");
  if (r.status === 400 && /api key|API_KEY/i.test(msg) || r.status === 401 || r.status === 403) throw new GemErr("La clé Gemini est refusée. Vérifie-la dans Profil › Clé Gemini.", "key");
  if (r.status === 400 && /resolution/i.test(msg)) throw new GemErr(msg, "res");
  if (r.status === 400 && /thinking|generation_config/i.test(msg)) throw new GemErr(msg, "think");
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
  return fam === "b" ? [...GEM_MODELS.filter(m => m !== a), a, ...GEM_LITE] : fam === "lite" ? [...GEM_LITE, ...GEM_MODELS] : [...GEM_MODELS, ...GEM_LITE]; }
/* 2.56.2 : le quota gratuit du jour est compté par modèle (une vingtaine de demandes chacun). Un modèle épuisé est sauté jusqu'à la
   remise à zéro (9 h à Paris) et le suivant prend le relais ; on n'attend le lendemain que si tous sont épuisés. */
const GEX = "kuzushi.gemex";
function gExh(){ try { const o = JSON.parse(localStorage.getItem(GEX) || "{}"), now = Date.now(); return Object.fromEntries(Object.entries(o).filter(([, t]) => t > now)); } catch { return {}; } }
function gExhAdd(m){ try { const o = gExh(); o[m] = gNextDay(); localStorage.setItem(GEX, JSON.stringify(o)); } catch {} }
async function gStart(input, schema, fam = "a", think = null){
  const job = gJob() || {}, X = gExh(); let last, tried = 0;
  for (const model of [fam === "a" ? job.mods?.a || job.model : job.mods?.[fam], ...gModels(fam, job)].filter((m, i, a) => m && a.indexOf(m) === i)) {
    if (X[model]) continue; tried++;
    try { const j = await gFetch(GEM_URL, {method:"POST", body:JSON.stringify({model, input, background:true, store:true, ...(schema ? {response_format:{type:"text", mime_type:"application/json", schema}} : {}), ...(think ? {generation_config:{thinking_level:think}} : {})})});
      const K = gJob(); gSave({...K, mods:{...(K.mods || {}), [fam]:model}}); return j; }
    catch (e) { last = e; if (e.code === "quotaDay") { gExhAdd(model); continue; } if (e.code !== "model") throw e; }
  }
  if (!tried || last?.code === "quotaDay") throw new GemErr("Quota gratuit du jour atteint chez Google, pour tous les modèles.", "quotaDay");
  throw last;
}
const gJson = t => { const x = String(t || "").replace(/^```(json)?\s*|\s*```\s*$/g, ""); try { return JSON.parse(x); } catch {}
  const a = x.indexOf("{"), b = x.lastIndexOf("}"); if (a < 0 || b <= a) return null; try { return JSON.parse(x.slice(a, b + 1)); } catch { return null; } };

/* ---------- Fichier vidéo (Bilibili, téléphone) ----------
   Envoyé à Google par morceaux de 8 Mo (protocole « resumable »), gardé 48 h chez Google, puis effacé par eux.
   Le fichier reste aussi sur ce téléphone, pour la lecture hors ligne. */
const GUP = "https://generativelanguage.googleapis.com/upload/v1beta/files", GFILES = "https://generativelanguage.googleapis.com/v1beta/";
/* Une requête qui ne répond pas finit par être abandonnée (sinon l'écran reste figé sans rien dire) */
async function tfetch(url, opt, ms){ const ac = new AbortController(), t = setTimeout(() => ac.abort(), ms); try { return await fetch(url, {...opt, signal:ac.signal}); } finally { clearTimeout(t); } }
/* Envoi par morceaux de 8 Mo. L'adresse d'envoi et l'avancement sont gardés : si l'app est fermée pendant l'envoi
   (l'iPhone met en pause un envoi en arrière-plan), il reprend au morceau où il s'était arrêté. */
async function gUpload(blob, name, say){
  const mime = gMime(blob, name) || blob.type || "video/mp4", CH = window.GCHUNK || 8 * 1024 * 1024;
  let J = gJob(), up = J.up && J.up.size === blob.size && Date.now() - J.up.at0 < 5 * 86400e3 ? J.up : null;
  if (!up) {
    let r; try { r = await tfetch(GUP, {method:"POST", headers:{"x-goog-api-key":gemKey(), "X-Goog-Upload-Protocol":"resumable", "X-Goog-Upload-Command":"start", "X-Goog-Upload-Header-Content-Length":String(blob.size), "X-Goog-Upload-Header-Content-Type":mime, "Content-Type":"application/json"}, body:JSON.stringify({file:{display_name:name.slice(0, 120)}})}, 30000); }
    catch { throw new GemErr("Google ne répond pas pour l'envoi du fichier (connexion coupée ?). De préférence en wifi.", "net"); }
    if (!r.ok) { const m = (await r.json().catch(() => null))?.error?.message || ""; if (r.status === 401 || r.status === 403 || /api key/i.test(m)) throw new GemErr("La clé Gemini est refusée. Vérifie-la dans Profil › Clé Gemini.", "key"); throw new GemErr(`Google refuse le fichier${m ? " : " + m.slice(0, 160) : ` (erreur ${r.status})`}.`, "upload"); }
    const url = r.headers.get("x-goog-upload-url"); if (!url) throw new GemErr("Google n'a pas donné d'adresse d'envoi.", "net");
    up = {url, off:0, size:blob.size, at0:Date.now(), t0:Date.now()}; gSave({...gJob(), up});
  }
  up = {...up, t0:Date.now(), off0:up.off}; gSave({...gJob(), up});
  let res = null;
  while (up.off < blob.size) {
    const end = Math.min(blob.size, up.off + CH), last = end >= blob.size; let tries = 0;
    for (;;) {
      try { res = await tfetch(up.url, {method:"POST", headers:{"X-Goog-Upload-Offset":String(up.off), "X-Goog-Upload-Command":last ? "upload, finalize" : "upload"}, body:blob.slice(up.off, end)}, 180000);
        if (res.ok) break;
        if (res.status >= 400 && res.status < 500) { gSave({...gJob(), up:null}); throw new GemErr("Google a refusé la reprise de l'envoi : il repart du début.", "net"); } }
      catch (e) { if (e instanceof GemErr) throw e; }
      if (++tries >= 3) throw new GemErr("L'envoi n'avance plus (connexion trop faible ou coupée). Il reprendra où il s'est arrêté.", "net");
      await new Promise(ok => setTimeout(ok, 3000 * tries));
    }
    up = {...up, off:end, last:Date.now()}; gSave({...gJob(), up}); say("");
  }
  let f = (await res.json().catch(() => null))?.file; if (!f?.uri) { gSave({...gJob(), up:null}); throw new GemErr("Google n'a pas confirmé la réception du fichier : l'envoi repart.", "net"); }
  gSave({...gJob(), up:{...up, done:true}});
  for (let n = 0; f.state && f.state !== "ACTIVE" && n < 200; n++) { if (f.state === "FAILED") throw new GemErr("Google n'a pas pu lire ce fichier vidéo (format ?). Essaie un MP4.", "fail");
    gSave({...gJob(), prep:Date.now()}); say(""); await new Promise(ok => setTimeout(ok, 4000)); f = await gFetch(GFILES + f.name); }
  /* 2.56.4 : la durée que Google a lue dans le fichier (plus sûre que celle du lecteur, qu'un fichier mal écrit peut tromper) */
  const gd = parseFloat(String(f.videoMetadata?.videoDuration || "").replace(/s$/, ""));
  return {uri:f.uri, mime:f.mimeType || mime, dur:gd > 0 ? Math.round(gd) : null};
}
async function gVideo(say){
  let J = gJob(); if (J.yt) return {type:"video", uri:J.url};
  if (!J.fileUri || Date.now() - (J.fileAt || 0) > 46 * 3600e3) {
    const blob = await vBlob(J.fid); if (!blob) throw new GemErr("Le fichier vidéo n'est plus sur ce téléphone. Recommence l'ajout du cours.", "fail");
    const f = await gUpload(blob, J.name || "cours", say); J = {...gJob(), fileUri:f.uri, mime:f.mime, fileAt:Date.now(), ...(f.dur ? {gdur:f.dur} : {})}; gSave(J);
  }
  return {type:"video", uri:J.fileUri, mime_type:J.mime || "video/mp4"};
}
/* ---------- Le travail : « la parole fait foi » ----------
   Tout tourne chez Google en arrière-plan : l'app n'a besoin d'être ouverte qu'un instant entre deux étapes.
   1. Écoute, deux fois : deux modèles différents transcrivent chaque tranche de 10 min. Le code compare phrase par phrase ;
      les phrases sur lesquelles ils divergent sont réécoutées par un troisième modèle, et gardées à la majorité.
   2. Fiches extraites, pas rédigées : chaque ligne cite les phrases dites d'où elle vient. Le code vérifie que ces phrases
      existent, sont confirmées, enseignent quelque chose, et que la ligne en reprend les mots. Deux extractions séparées
      (deux modèles) : une ligne n'est gardée que si les deux ont retenu les mêmes phrases.
   3. Détails visibles mais non dits : gardés seulement si deux vérifications à l'aveugle (deux modèles, image en haute
      qualité) les confirment. Puis relecture critique. Ce qui n'est pas confirmé est retiré (gardé en bas de la fiche).
   Quota du jour atteint : la suite repart d'elle-même après la remise à zéro chez Google (9 h, heure de Paris).
   Découpage d'un passage : plusieurs écritures essayées, puis simple consigne si Google refuse. */
const TSLICE = 300, VSLICE = 600, OSLICE = 1200, YGRP = 4;
const PROC = [({start_offset:a, end_offset:b, fps}) => ({type:"static", start_offset:a + "s", end_offset:b + "s", ...(fps ? {fps} : {})}), ({start_offset:a, end_offset:b}) => ({type:"static", start_offset:a + "s", end_offset:b + "s"}),
  p => ({type:"static", ...p}), ({fps, ...p}) => ({type:"static", ...p})];
const gState = {busy:false, msg:"", err:null, ready:{}, wait:null, rn:0};
/* 2.56.6 : coupure réseau, Google ou GitHub qui ne répondent pas, app mise en arrière-plan : ce n'est pas un échec. L'analyse
   reprend toute seule (au retour du réseau, au retour dans l'app, ou après une attente de plus en plus longue), sans « Réessayer ».
   Après 8 reprises sans aucun progrès, l'erreur s'affiche comme avant. */
const GTRANS = new Set(["net", "ghnet", "slow"]);
const gDelay = n => Math.min(300e3, (window.GRETRY || 10e3) * 2 ** Math.max(0, n - 1));
function gResume(){
  clearTimeout(gState.rt); if (gState.busy || !gemKey() && !gJob()?.gh) return;
  if (!gJob()) return gQueueNext();
  if (gState.err && !GTRANS.has(gState.code)) return; /* une vraie erreur attend ta décision */
  gState.err = null; gRun();
}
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
/* Lance une demande. o.clip : un passage ; o.video:false : texte seul ; o.fam : famille de modèles ; o.res : image en haute
   qualité ; o.think : réflexion poussée. Ce que Google refuse (découpage, qualité, réflexion) est retiré, puis on réessaie. */
async function gLaunch(key, text, schema, o = {}){
  const {clip = null, fam = "a", video = true, res = false, think = null} = o;
  for (;;) {
    let J = gJob(); const mode = J.proc || 0, no = J.noopt || {}; let input;
    if (video) { const vp = await gVideo(gSay), part = res && !no.res ? {...vp, resolution:res === true ? "high" : res} : vp;
      input = [clip && mode < PROC.length ? {...part, processing:PROC[mode](clip)} : part, {type:"text", text:clip && mode >= PROC.length ? text + gRange(clip.start_offset, clip.end_offset) : text}]; }
    else input = [{type:"text", text}];
    try { const r = await gStart(input, schema, fam, think && !no[fam + "T"] ? think : null); J = gJob(); J.req[key] = {id:r.id, st:"run", at:Date.now()}; gSave(J); gState.rn = 0;
      if (r.status && !gLive(r.status)) gState.ready[key] = r; /* déjà fini : pas besoin de redemander */
      return; }
    catch (e) {
      if (e.code === "proc" && clip && mode < PROC.length) { gSave({...gJob(), proc:mode + 1}); continue; }
      if (e.code === "res" && res && !no.res) { gSave({...gJob(), noopt:{...no, res:1}}); continue; }
      if (e.code === "think" && think && !no[fam + "T"]) { gSave({...gJob(), noopt:{...no, [fam + "T"]:1}}); continue; }
      J = gJob(); const q = J.req[key] || {};
      /* Trop de demandes dans la minute : on réessaie dans une minute. Quota du jour : après la remise à zéro. */
      if (e.code === "quota") { const n = (q.n || 0) + 1; J.req[key] = n > 20 ? {st:"wait", day:1, at:gNextDay()} : {st:"wait", at:Date.now() + 65000, n}; gSave(J); return; }
      if (e.code === "quotaDay") { J.req[key] = {st:"wait", day:1, at:q.day && Date.now() - q.at < 3 * 3600e3 ? Date.now() + 3600e3 : gNextDay()}; gSave(J); return; }
      if (e.code === "key" || e.code === "net" || e.code === "upload") throw e;
      if (!gNext(J, key, e.message)) J.req[key] = {st:"err", msg:e.message}; gSave(J); return;
    }
  }
}
/* Les fiches : si Google n'y arrive pas, on change de façon de faire (sans réflexion poussée, puis sur le texte seul),
   sans rien demander. Renvoie true si un nouvel essai est prévu. */
const ESLICE = 1200, ERONE = 1500;
const GEM_EX = {fa:[{video:true, res:"low", think:"high"}, {video:true, res:"low"}, {video:false, think:"high"}, {video:false, free:true}, {video:false, fam:"b", free:true}],
  fb:[{video:false, fam:"b", think:"high"}, {video:false, fam:"b"}, {video:false, fam:"b", free:true}, {video:false, fam:"a", free:true}],
  /* 2.56 : une écoute ou une traduction ratée est refaite par un autre modèle, au lieu de laisser un trou */
  /* 2.56.2 : pour écouter, l'image ne sert à rien : basse résolution, quatre fois moins de jetons (et de quota par minute) */
  ta:[{fam:"a", res:"low"}, {fam:"b", res:"low"}, {fam:"lite", res:"low"}], tb:[{fam:"lite", res:"low"}, {fam:"b", res:"low"}, {fam:"a", res:"low"}], x:[{fam:"b", res:"low"}, {fam:"a", res:"low"}, {fam:"lite", res:"low"}], y:[{fam:"lite"}, {fam:"b"}, {fam:"a"}]};
const gYks = (J, g) => Array.from({length:YGRP}, (_, i) => g * YGRP + i).filter(k => k < J.tN);
const gMode = (J, key) => { const m = /^(t[ab]|x|y)\d+$/.exec(key); return m ? GEM_EX[m[1]][J.fm?.[key] || 0] : {}; };
const gEsl = (J, k) => (J.eN || 1) > 1 ? [k * ESLICE, Math.min(J.dur, (k + 1) * ESLICE)] : [0, 1e9];
function gNext(J, key, why){ const m = /^(f[ab]|t[ab]|x|y)\d+$/.exec(key); if (!m) return false; J.fm ||= {}; const n = (J.fm[key] || 0) + 1; if (n >= GEM_EX[m[1]].length) return false;
  J.fm[key] = n; J.req[key] = {st:"wait", at:Date.now() + 2000, why}; return true; }
function gSay(m){ gState.msg = m; gTick(); }
const gDue = q => !q || (q.st === "wait" && Date.now() > q.at);
const gFin = (J, k) => ["done", "err"].includes(J.req?.[k]?.st);
/* ---------- Comparaison de deux transcriptions ----------
   Mots de la langue parlée (chinois, japonais, coréen par paires de caractères), sans les mots outils. Une phrase est confirmée
   si 60 % de ses mots se retrouvent dans l'autre transcription autour du même moment (±30 s : les modèles ne placent pas les
   secondes pareil). Elle est démentie si l'autre a entendu autre chose, ou le côté opposé (gauche/droite…) au même instant.
   Une autre transcription vide, ou dans une autre langue (sous-titres lus au lieu de la voix), ne compte pas comme un démenti.
   Garde-fou : si moins de 40 % des phrases d'une tranche concordent, c'est la comparaison qui ne marche pas pour cette tranche
   (pas 60 % d'erreurs) ; ses phrases restent alors « non recoupées » au lieu d'être jetées. */
const GCJK = /[\u1100-\u11ff\u3040-\u30ff\u3400-\u9fff\uac00-\ud7af]/;
const GSTOPW = new Set("the and you your this that with from have are was for but not just then they them his her him its our out get got into onto going gonna wanna want like here there what when where okay yeah all can will would should could now one two very really because about some more much also les des une est que qui pour dans avec pas sur par plus tout bien comme mais vous nous ils elle".split(" "));
const gToks = t => (String(t || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").match(/[\p{L}\p{N}]+/gu) || [])
  .flatMap(w => GCJK.test(w) ? (w.length < 2 ? [w] : Array.from({length:w.length - 1}, (_, i) => w.slice(i, i + 2))) : w.length >= 3 && !GSTOPW.has(w) ? [w] : []);
const GOPP = {left:"right", right:"left", gauche:"droite", droite:"gauche", droit:"gauche", inside:"outside", outside:"inside", near:"far", far:"near", top:"bottom", bottom:"top", over:"under", under:"over", izquierda:"derecha", derecha:"izquierda", esquerda:"direita", direita:"esquerda"};
const gCjk = t => GCJK.test(String(t || ""));
/* 2.56 : comparaison d'une phrase avec une autre écoute : "ok" (mêmes mots au même moment), "cote" (gauche/droite… inversés
   au même instant), "autre" (l'autre écoute a entendu autre chose ou n'a rien noté), null (rien de comparable) */
function gCmp(l, O, w = 30, th = .6){
  const W = gToks(l.dit); if (!W.length || !O?.length) return null;
  const near = O.filter(x => Math.abs(x.s - l.s) <= w && gCjk(x.dit) === gCjk(l.dit)); if (!near.length) return null;
  const S = new Set(near.flatMap(x => gToks(x.dit))), S8 = new Set(near.filter(x => Math.abs(x.s - l.s) <= 8).flatMap(x => gToks(x.dit)));
  if (W.some(w => GOPP[w] && !S.has(w) && S8.has(GOPP[w]))) return "cote";
  return W.filter(w => S.has(w)).length / W.length >= (W.length < 3 ? 1 : th) ? "ok" : "autre"; }
const gSl = (J, k) => J.dur ? {start_offset:k * TSLICE, end_offset:Math.min(J.dur, (k + 1) * TSLICE)} : null;
/* Toutes les phrases entendues par au moins une écoute (2.56 : avant, seule la première écoute comptait, et ce que la seconde
   était seule à entendre était perdu). Une phrase déjà là (au moins la moitié de ses mots, à 15 s près) n'est pas ajoutée deux fois. */
function gUnion(J, k){ const U = [], S = [["a", J.tx.a[k]], ["b", J.tx.b[k]], ["x", J.tx.x[k]]].filter(([, T]) => T?.length);
  /* une écoute dans une autre écriture que les autres (sous-titres chinois lus au lieu de la voix anglaise…) n'est pas ajoutée */
  const zh = T => T.filter(x => gCjk(x.dit)).length > T.length / 2, nz = S.filter(([, T]) => zh(T)).length, ref = nz * 2 > S.length || nz * 2 === S.length && S[0] && zh(S[0][1]);
  /* une phrase d'une autre écoute est « déjà là » si elle correspond à une phrase pas encore appariée d'une écoute précédente
     (à 30 s près, 60 % des mots dans les deux sens) ; deux phrases d'une même écoute ne sont jamais fusionnées (l'instructeur se répète) */
  S.filter(([, T]) => zh(T) === ref).forEach(([w, T]) => { const base = U.filter(u => !u.m);
    T.forEach(l => { const W = gToks(l.dit); if (!W.length) return;
      const c = base.filter(u => !u.m && Math.abs(u.s - l.s) <= 30 && gCjk(u.dit) === gCjk(l.dit)).map(u => { const Wu = gToks(u.dit), S = new Set(Wu), n = W.filter(x => S.has(x)).length;
          /* gauche contre droite (ou dedans/dehors…) : pas la même phrase, les deux versions restent et la comparaison tranche */
          if (W.some(x => GOPP[x] && !S.has(x) && S.has(GOPP[x]))) return [u, 0, 0]; return [u, Math.min(n / W.length, n / Math.max(1, Wu.length)), Math.abs(u.s - l.s)]; })
        .filter(([, r]) => r >= (W.length < 3 ? 1 : .6)).sort((p, q) => q[1] - p[1] || p[2] - q[2])[0];
      if (c) { c[0].m = 1; return; } U.push({...l, w}); }); U.forEach(u => delete u.m); });
  return U.sort((p, q) => p.s - q.s); }
/* Les passages à réécouter : phrases dont le côté diffère d'une écoute à l'autre, et silences de plus de 90 s */
function gHoles(J, k){ const sl = gSl(J, k), a = sl?.start_offset || 0, b = sl?.end_offset || (J.dur || 0), U = gUnion(J, k), A = J.tx.a[k], B = J.tx.b[k];
  /* 2.56.2 : seulement les phrases où les deux écoutes se contredisent sur le côté (une phrase d'une seule écoute est gardée de
     toute façon) : une troisième écoute par passage coûtait trop de quota */
  const P = U.filter(l => [A, B].filter(T => T !== (l.w === "a" ? A : l.w === "b" ? B : null)).some(T => gCmp(l, T) === "cote")).map(l => [l.s - 5, l.s + 20]);
  /* et les passages qu'une écoute a sautés : au moins 3 phrases d'affilée entendues par une seule (une phrase isolée reste, non recoupée) */
  if (A?.length && B?.length) { const one = U.map(l => !(l.w === "a" ? B : A).some(x => gCmp(l, [x], 30, .5) === "ok"));
    for (let i = 0; i < U.length;) { if (!one[i]) { i++; continue; } let j = i; while (j + 1 < U.length && one[j + 1] && U[j + 1].w === U[i].w) j++;
      if (j - i >= 2) P.push([U[i - 1]?.s ?? U[i].s - 15, U[j + 1]?.s ?? U[j].s + 20]); i = j + 1; } }
  const S = [a, ...U.map(l => l.s), b], G = []; for (let i = 1; i < S.length; i++) if (S[i] - S[i - 1] > 90) G.push([S[i - 1], S[i]]);
  if (!U.length && b > a) G.push([a, b]);
  /* 2.56.6 : passage presque vide (moins d'une phrase par minute sur au moins 2 min) : les deux écoutes ont pu sauter le même
     passage sans laisser de silence de 90 s ; il est réécouté en entier */
  else if (b - a >= 120 && U.length < Math.max(3, (b - a) / 60)) G.push([a, b]);
  return [...P, ...G].map(([p, q]) => [Math.max(a, p), Math.min(b, q)]).filter(([p, q]) => q > p); }
/* Verdict par phrase : confirmée par une autre écoute (« ok »), démentie parce qu'une autre a entendu le côté opposé au même
   instant (« no »), ou entendue par une seule écoute (« na » : gardée, signalée). */
function gSlice(J, k){ const A = J.tx.a[k], B = J.tx.b[k], X = J.tx.x[k], src = {a:A, b:B, x:X}, U = gUnion(J, k);
  const L = U.map(l => { const v = Object.entries(src).filter(([w, T]) => w !== l.w && T?.length).map(([, T]) => gCmp(l, T)); const {w, ...x} = l;
    return {...x, st:v.includes("ok") ? "ok" : v.includes("cote") ? "no" : "na"}; });
  (J.tst ||= {})[k] = {a:A?.length || 0, b:B?.length || 0, x:X?.length || 0, u:U.length, ok:L.filter(l => l.st === "ok").length, no:L.filter(l => l.st === "no").length, cjk:[A, B, X].map(T => T?.length ? Math.round(T.filter(x => gCjk(x.dit)).length / T.length * 100) : null)};
  return L; }
const gCitable = J => (J.tr || []).filter(x => x.st !== "no" && x.ens);
/* 2.56.6 : rien au-delà de la fin réelle de la vidéo (2 s de marge) : une phrase ou une image placée après la fin a été inventée
   (écoute découpée sur une mauvaise durée, ou modèle qui continue après la fin) */
const gIn = (J, s) => !J.dur || s <= J.dur + 2;
function gCut(J){ if (!J?.dur) return J; const f = A => Array.isArray(A) ? A.filter(x => gIn(J, x.s)) : A, o = {...J};
  if (J.tr) { o.tr = f(J.tr); if (o.tr.length !== J.tr.length) o.trN = {ok:o.tr.filter(x => x.st === "ok").length, all:o.tr.length}; }
  if (J.rvu) o.rvu = f(J.rvu); if (J.apL) o.apL = f(J.apL); return o; }
const gTrLines = (J, a = 0, b = 1e9) => gCitable(J).filter(x => x.s >= a && x.s < b).map(x => `${x.id} [${x.s}] ${x.fr}${x.dit && x.dit !== x.fr ? ` ‹ ${x.dit} ›` : ""}`).join("\n").slice(0, 150000);
/* ---------- Les fiches : extraites de ce qui est dit, contrôlées par le code ---------- */
const GWS = new Set("avec dans pour sous vers entre comme mais plus tres bien donc puis quand cette leur leurs elle elles ils nous vous sont etre avoir fait faire tout tous toute toutes votre notre aussi alors encore ainsi chaque".split(" "));
const gWords = t => String(t || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/\([^)]*\)/g, " ").split(/[^a-z0-9]+/).filter(w => w.length >= 4 && !GWS.has(w)).map(w => w.slice(0, 5));
/* Une ligne est valable si elle cite des phrases citables et en reprend au moins la moitié des mots */
function gCite(it, T){
  const L = (Array.isArray(it?.ids) ? it.ids : []).map(id => T[id]).filter(x => x && x.st !== "no" && x.ens); if (!L.length || !String(it.texte || "").trim()) return null;
  /* Les mots de la traduction et ceux du texte d'origine : un nom de technique gardé en anglais (« headquarters ») compte même si la traduction l'avait traduit */
  /* 2.57 : phrases transcrites par Whisper, sans traduction : Claude traduit lui-même et verifie.js a contrôlé les noms de techniques */
  if (L.every(x => !String(x.fr || "").trim())) return {s:Math.min(...L.map(x => x.s)), na:false, ids:L.map(x => x.id)};
  const W = gWords(it.texte), S = new Set(L.flatMap(x => [...gWords(typeof lexFix === "function" ? lexFix(x.fr) : x.fr), ...gWords(x.dit)]));
  if (W.length && W.filter(w => S.has(w)).length / W.length < .5) return null;
  return {s:Math.min(...L.map(x => x.s)), na:L.some(x => x.st === "na"), ids:L.map(x => x.id)};
}
const GLS = ["ctrl", "grip", "appui", "err", "react", "next", "instr", "pourquoi"], GL1 = ["idee", "pos", "test"];
const gArr = x => Array.isArray(x) ? x : x ? [x] : [];
function gAssemble(J){
  /* Les passages extraits, mis bout à bout ; le cours (titre, instructeur…) vient du premier */
  const T = Object.fromEntries((J.tr || []).map(x => [x.id, x])), items = [], names = new Set();
  /* 2.56 : pour chaque passage, l'extraction qui a gardé le plus de ce qui est dit (la seconde remplace la première quand celle-ci
     a raté ou presque rien gardé ; avant, un passage raté laissait un trou de 20 min) */
  const score = o => gArr(o?.ch).reduce((n, f) => n + gArr(f.det).filter(d => d?.source !== "vu" && gCite(d, T)).length + GLS.reduce((m, fl) => m + gArr(f[fl]).filter(it => gCite(it, T)).length, 0), 0);
  const KK = [...new Set([...Object.keys(J.fa || {}), ...Object.keys(J.fb || {})])].map(Number).sort((a, b) => a - b);
  const SRC = Object.fromEntries(KK.map(k => { const A = J.fa?.[k], B = J.fb?.[k], sa = A ? score(A) : -1, sb = B ? score(B) : -1; return [k, sb > sa * 1.15 ? B : A || B]; }).filter(([, o]) => o));
  const K = Object.keys(SRC).map(Number).sort((a, b) => a - b); if (!K.length) return {err:"vide"};
  const fa = J.fa?.[Object.keys(J.fa || {}).map(Number).sort((a, b) => a - b)[0]] || SRC[K[0]], dur = J.dur || Math.max(0, ...(J.tr || []).map(x => x.s)) + 30; /* 2.56.4 : jamais la durée « estimée » par Gemini */
  const termes = [...new Map(KK.flatMap(k => [...gArr(J.fa?.[k]?.termes), ...gArr(J.fb?.[k]?.termes)]).filter(x => x?.terme).map(x => [String(x.terme).toLowerCase(), x])).values()].map(x => { const L = typeof lexOf === "function" && lexOf(x.terme); return L ? {...x, fr:L[3]} : x; });
  let dropped = 0;
  const ch = K.flatMap(k => gArr(SRC[k].ch).map(f => ({...f, _k:k}))).map((f, fi) => {
    const [ea, eb] = gEsl(J, f._k);
    const det = [], retire = [], seen = new Set(), dup = t => { const k = gWords(t).join(" ") || t; if (seen.has(k)) return true; seen.add(k); return false; };
    gArr(f.det).forEach(d => { const tx = String(d?.texte || "").trim().slice(0, 300); if (!tx || dup(tx)) return;
      if (d.source === "vu") { const s = Number.isFinite(+d.seconde) ? Math.round(+d.seconde) : null;
        if (s == null || s < Math.max(0, ea - 5) || s > Math.min(eb + 5, dur ? dur + 2 : 1e9)) retire.push([tx, s, "seconde hors de la vidéo"]); else { det.push([tx, s, "vu"]); items.push({fi, s, texte:tx}); } return; }
      const c = gCite(d, T); if (!c) { retire.push([tx, null, "ne reprend aucune phrase dite"]); return; }
      /* 2.56 : une ligne retenue par une seule des deux extractions reste (elle cite des phrases dites et en reprend les mots) :
         la jeter faisait perdre des consignes justes */
      det.push([tx, c.s]); }); /* phrase « non recoupée » (pas de seconde écoute comparable) : gardée, la ligne Fiabilité le dit */
    const g = {t:Number.isFinite(+f.t) ? Math.max(0, Math.round(+f.t)) : 0, n:String(f.n || "").trim().slice(0, 80) || "Fiche", ...(f.chap ? {chap:String(f.chap).slice(0, 60)} : {})};
    GLS.forEach(fl => { const A = gArr(f[fl]).filter(it => { const tx = String(it?.texte || "").trim(); if (!tx) return false; if (gCite(it, T)) return true; retire.push([tx.slice(0, 300), null, "ne reprend aucune phrase dite"]); return false; }).map(it => String(it.texte).trim());
      if (A.length) g[fl] = A; });
    GL1.forEach(fl => { const it = f[fl], tx = String(it?.texte || "").trim(); if (!tx) return; if (gCite(it, T)) g[fl] = tx; else retire.push([tx.slice(0, 300), null, "ne reprend aucune phrase dite"]); });
    if (!det.length) { dropped++; return null; } /* rien d'enseigné qui tienne : la fiche ne sert à rien */
    det.sort((a, b) => a[1] - b[1]); const first = Math.min(...det.map(d => d[1]).filter(Number.isFinite)); if (Number.isFinite(first) && first < g.t) g.t = Math.max(0, first - 2);
    while (names.has(g.n)) g.n += " (suite)"; names.add(g.n);
    return {...g, det, ...(retire.length ? {retire} : {}), _fi:fi};
  }).filter(Boolean);
  if (!ch.length) return {err:"vide"};
  const holes = gHolesC(J, ch);
  const r = courseParse(JSON.stringify({kuzushi:"cours", n:String(fa.n || J.meta?.title || "Cours"), a:fa.a, dur:dur || undefined, lang:fa.lang, disc:fa.disc, d:fa.d, termes, ch:ch.map(({_fi, ...c}) => c)}));
  if (!r || r.err) return {err:r?.err || "réponse illisible"};
  /* Les détails visibles à revérifier, rattachés à leur fiche (dans l'ordre final) */
  const course = {...r.course, dur:dur || r.course.dur}, idx = ch.map(c => course.ch.findIndex(x => x.n === c.n));
  const its = items.map((x, j) => ({...x, fi:idx[ch.findIndex(c => c._fi === x.fi)], id:"u" + j})).filter(x => x.fi >= 0);
  const sl = s => Math.min(Math.floor(s / VSLICE), Math.floor(Math.max(0, course.dur - 1) / VSLICE));
  return {course, holes, chk:{items:its.map(x => ({...x, k:sl(x.s)})), vS:[...new Set(its.map(x => sl(x.s)))].sort((a, b) => a - b), qs:{}, ans:{}, V:{}, dropped}};
}
/* 2.56 : les passages où l'instructeur enseigne (au moins 8 phrases en 5 min) mais où aucune fiche n'a rien gardé */
function gHolesC(J, ch){ const C = gCitable(J), dur = J.dur || Math.max(0, ...C.map(x => x.s)) + 1, at = ch.flatMap(f => [f.t, ...f.det.map(d => d[1])]).filter(Number.isFinite), H = [];
  for (let a = 0; a < dur; a += TSLICE) { const b = Math.min(dur, a + TSLICE); if (C.filter(x => x.s >= a && x.s < b).length >= 8 && !at.some(s => s >= a && s < b)) {
    const last = H[H.length - 1]; if (last && last[1] === a) last[1] = b; else H.push([a, b]); } }
  return H; }
const gRoles = J => typeof J.roles === "string" ? J.roles : J.roles?.attaquant ? `attaquant = ${J.roles.attaquant}${J.roles.partenaire ? `, partenaire = ${J.roles.partenaire}` : ""}` : "";
const gClip = (J, A) => { const dur = J.draft.dur || 1e9, a = Math.max(0, Math.min(...A.map(x => x.s)) - 6), b = Math.min(dur, Math.max(...A.map(x => x.s)) + 6); return {start_offset:a, end_offset:Math.max(b, a + 2)}; };
/* Ce que Google renvoie pour une transcription, gardé seulement dans le passage demandé */
function gLines(o, a, b, a0 = a){ let L = (o?.lignes || []).filter(x => Number.isFinite(+x.s) && String(x.dit || "").trim());
  if (a0 > 0 && b < 1e8 && L.length) { const inR = L.filter(x => +x.s >= a0 - 2 && +x.s <= b + 2).length, rel = L.filter(x => +x.s >= 0 && +x.s <= b - a0 + 2).length;
    if (inR < L.length * .5 && rel >= L.length * .8) L = L.map(x => ({...x, s:+x.s + a0})); }
  return L.filter(x => +x.s >= a - 2 && +x.s <= b + 2).map(x => ({s:Math.round(+x.s), dit:String(x.dit || "").slice(0, 600)})); }
/* ---------- La boucle ---------- */
async function gRun(){
  if (gState.busy || !gJob()) return; gState.busy = true; gState.err = null; gState.wait = null; clearTimeout(gState.rt);
  try {
    let J = gJob(); J.req ||= {}; J.t0 ||= Date.now(); if (J.gh) { gSave(J); return await gGh(); } /* Réessayer après des fiches ratées : extraction refaite de zéro (la double écoute est gardée) */
    if (J.tr && !J.draft && (J.req.fa || Object.keys(J.req).some(k => /^f[ab]\d/.test(k) && J.req[k].st === "err") && Object.keys(J.req).filter(k => /^fa\d/.test(k)).every(k => gFin(J, k)))) {
      Object.keys(J.req).filter(k => /^f[ab]\d*$/.test(k)).forEach(k => delete J.req[k]); delete J.fa; delete J.fb; delete J.fm; delete J.eN; }
    /* Analyse commencée avec une version d'avant : publiée, elle est close telle quelle ; sinon elle repart avec la nouvelle méthode
       (l'envoi du fichier à Google est gardé) */
    if (J.pv !== 5) {
      if (J.published) { gAbort(); toast("L'analyse précédente est close : ses fiches restent. « Refaire l'analyse » sur le cours applique la nouvelle vérification.", null, null, 8000); return; }
      const keep = ["url", "yt", "fid", "name", "size", "at", "reid", "up", "fileUri", "mime", "fileAt", "dur", "probed", "meta", "mods", "model", "t0", "lang", "ap", "apL", "apTry"];
      J = {...Object.fromEntries(keep.filter(k => J[k] !== undefined).map(k => [k, J[k]])), pv:5, req:{}};
    }
    gSave(J);
    if (J.fid && !J.fileUri) await gVideo(gSay);
    if (J.fid && (!J.ap || J.ap.st === "no" && ["web", "app"].includes(J.ap.why) && TRP() && !J.tr)) await gIphone();
    if (!J.dur && !gJob().probed) { gSay("Mesure de la durée de la vidéo…"); const d0 = await gProbeDur(gJob()), d = d0 && d0 < 6 * 3600 ? d0 : null; gSave({...gJob(), dur:gJob().gdur || d || null, pdur:d0 || null, probed:true, ...(gJob().fid && !gJob().meta ? {meta:{title:gJob().name || ""}} : {})}); }
    /* 2.56.4 : durée du lecteur et durée lue par Google en désaccord : celle de Google fait foi. Si l'écoute avait déjà été découpée
       sur une mauvaise durée (passages après la fin de la vidéo, où Gemini invente), elle est refaite. */
    { const K = gJob(); if (K?.gdur && (!K.dur || Math.abs(K.dur - K.gdur) > Math.max(20, K.gdur * .03))) {
      const fix = {...K, dur:K.gdur, durFix:K.dur || null}; if (!K.tr && K.tN) { delete fix.tN; delete fix.tx; fix.req = Object.fromEntries(Object.entries(K.req || {}).filter(([k]) => !/^(t[ab]|x|y|o)\d+$/.test(k))); } gSave(fix); } }
    { const K = gJob(); if (K?.dur) gSave(gCut(K)); }
    for (;;) {
      J = gJob(); if (!J) return;
      if (J.fid && !J.ap && !J.tr && J.fileUri) { await gIphone(); continue; } /* « Réessayer avec l'iPhone » pendant l'écoute */
      /* 1. Écoute, deux fois, puis départage */
      if (!J.tN) { gSave({...J, tN:J.dur ? Math.ceil(J.dur / TSLICE) : 1, oN:J.dur ? Math.ceil(J.dur / OSLICE) : 1, tx:{a:{}, b:{}, x:{}, xw:{}, ok:{}, u:{}, y:{}}, fm:{...(J.fm || {})}}); continue; }
      if (!J.tr) {
        for (let k = 0; k < J.tN; k++) { const sl = gSl(J, k), a = sl?.start_offset || 0, b = sl?.end_offset || 0;
          /* 2.56 : la transcription mot à mot de l'iPhone tient lieu de première écoute (Gemini fait la seconde, qui la recoupe) */
          if (J.ap?.st === "done" && !["done", "run"].includes(J.req["ta" + k]?.st)) { J.tx.a[k] = (J.apL || []).filter(l => l.s >= a - 2 && l.s <= (b || 1e9) + 2 && (k === J.tN - 1 || l.s < b)); J.req["ta" + k] = {st:"done", at:Date.now(), by:"iphone"}; gSave(J); }
          if (gDue(J.req["ta" + k])) { gSay(`Écoute du cours, mot à mot (${k + 1} sur ${J.tN})…`); await gLaunch("ta" + k, gPromptR(a, b), GRAPPORT, {clip:sl, ...gMode(J, "ta" + k)}); await gWaitMs(1200); J = gJob(); }
          if (gDue(J.req["tb" + k])) { gSay(`Seconde écoute (${k + 1} sur ${J.tN})…`); await gLaunch("tb" + k, gPromptR(a, b), GRAPPORT, {clip:sl, ...gMode(J, "tb" + k)}); await gWaitMs(1200); J = gJob(); }
          if (gFin(J, "ta" + k) && gFin(J, "tb" + k) && !J.tx.ok[k]) { const H = gHoles(J, k);
            if (!H.length || gFin(J, "x" + k)) { J.tx.ok[k] = 1; J.tx.u[k] = gSlice(J, k); gSave(J); }
            else if (gDue(J.req["x" + k])) { const c = sl && {start_offset:Math.min(...H.map(h => h[0])), end_offset:Math.max(...H.map(h => h[1]))}; J.tx.xw[k] = c?.start_offset || 0; gSave(J);
              gSay(`Troisième écoute des passages incertains (${k + 1} sur ${J.tN})…`); await gLaunch("x" + k, gPromptR(c?.start_offset || 0, c?.end_offset || 0), GRAPPORT, {clip:c, ...gMode(J, "x" + k)}); await gWaitMs(1200); J = gJob(); } }
        }
        /* traduction et tri, sur le texte, par 20 min (2.56.2 : une demande pour quatre passages, pour ménager le quota) */
        for (let g = 0; g * YGRP < J.tN; g++) { const ks = gYks(J, g); if (!ks.every(k => J.tx.ok[k]) || ks.every(k => J.tx.y[k])) continue;
          const L = ks.flatMap(k => J.tx.u[k]); if (!L.length) { ks.forEach(k => { J.tx.y[k] = {}; }); gSave(J); continue; }
          if (gDue(J.req["y" + g])) { gSay(`Traduction de ce qui est dit (${g + 1} sur ${Math.ceil(J.tN / YGRP)})…`); await gLaunch("y" + g, gPromptY(L), GY, {video:false, ...gMode(J, "y" + g)}); await gWaitMs(1200); J = gJob(); }
          if (J.req["y" + g]?.st === "err" && !ks.every(k => J.tx.y[k])) { const why = J.req["y" + g].msg; J.req["y" + g] = {st:"wait", at:0}; J.fm["y" + g] = 0; gSave(J);
            throw new GemErr(`La traduction d'un passage (${mmss(ks[0] * TSLICE)} à ${mmss((ks[ks.length - 1] + 1) * TSLICE)}) n'a pas pu être faite (${why || "réponse illisible"}). Touche « Réessayer ».`, "ytr"); } }
        /* ce que montrent les images, à part, par passages de 10 min (modèle léger) */
        for (let k = 0; k < (J.oN || 0); k++) { const a = k * OSLICE, b = J.dur ? Math.min(J.dur, (k + 1) * OSLICE) : 0;
          if (gDue(J.req["o" + k])) { await gLaunch("o" + k, gPromptO(a, b), GO, {clip:J.dur ? {start_offset:a, end_offset:b} : null, fam:"lite"}); await gWaitMs(1200); J = gJob(); } }
        const K = Array.from({length:J.tN}, (_, k) => k);
        if (K.every(k => J.tx.ok[k] && J.tx.y[k]) && Array.from({length:J.oN || 0}, (_, k) => k).every(k => gFin(J, "o" + k))) {
          const tr = K.flatMap(k => J.tx.u[k].map((l, i) => { const y = J.tx.y[k][i]; return {s:l.s, dit:l.dit, fr:y?.fr || "", ens:y ? y.ens !== false : true, st:l.st}; })).filter(l => gIn(J, l.s))
            .sort((p, q) => p.s - q.s).map((l, i) => ({id:"L" + i, ...l}));
          if (!tr.length) throw new GemErr("Aucune phrase n'a été entendue dans cette vidéo (son coupé, ou musique seule ?). Rien n'a été publié.", "fail");
          const {tx, ...rest} = J; gSave({...rest, tr, trN:{ok:tr.filter(x => x.st === "ok").length, all:tr.length}}); continue; }
      }
      /* 2. Les fiches, extraites deux fois */
      if (J.tr && !J.draft) {
        /* 2.56 : Claude absent ou en échec : l'analyse s'arrête et le dit (avant, Gemini prenait le relais sans prévenir,
           et les fiches étaient bien moins complètes). Tu choisis : réparer Claude, ou Gemini cette fois. */
        if (J.clStop && !J.noCl) throw new GemErr(`Claude n'a pas pu faire les fiches (${J.clErr || "raison inconnue"}). Les fiches de Gemini seul sont bien moins complètes.`, "clfail");
        if (!clOn() && !J.noCl && !gemSeul() && gCitable(J).length) throw new GemErr("Claude n'est pas branché sur ce téléphone (la clé GitHub manque, par exemple après une réinstallation). Sans lui, les fiches seraient faites par Gemini seul, bien moins complètes. L'écoute est finie et gardée : branche Claude, puis touche « Réessayer ».", "clnone");
        if (clOn() && !J.noCl && gCitable(J).length) {
          if (J.byCl) { const d = gAssemble(J); if (d.err) { gNoCl(J, d.err === "vide" ? "aucune de ses lignes n'a passé les contrôles" : "réponse illisible"); continue; }
            const {fa, fb, ...rest} = J; gSave({...rest, draft:d.course, chk:d.chk, x2:false, holes:d.holes, exd:[[0, "claude", "", 0, 0, ""]]}); continue; }
          await gClaudeStep(); J = gJob(); if (J.byCl || J.noCl) continue;
          gSay("Claude fait les fiches…"); await gWaitMs(3000); continue;
        }
        if (!gCitable(J).length && !J.req.fa) throw new GemErr("Aucune phrase d'enseignement n'a pu être confirmée dans cette vidéo (son inaudible, ou pas un cours ?). Rien n'a été publié.", "fail");
        if (!J.eN) { gSave({...J, eN:J.dur > ERONE ? Math.ceil(J.dur / ESLICE) : 1, fa:{}, fb:{}, fm:{}}); continue; }
        for (let k = 0; k < J.eN; k++) {
          if (!gCitable(J).some(x => x.s >= gEsl(J, k)[0] && x.s < gEsl(J, k)[1])) { for (const w of ["fa", "fb"]) if (!J.req[w + k]) { J.req[w + k] = {st:"done"}; gSave(J); } continue; }
          for (const w of ["fa", "fb"]) if (gDue(J.req[w + k])) { const m = GEM_EX[w][J.fm[w + k] || 0], [a, b] = gEsl(J, k);
            gSay(w === "fa" ? `Fiches tirées de ce qui est dit (${k + 1} sur ${J.eN})…` : `Seconde extraction, par un autre modèle (${k + 1} sur ${J.eN})…`);
            await gLaunch(w + k, gPromptE(J, m.video, k, m.free), m.free ? null : GC3, {...m, ...(m.video && J.eN > 1 ? {clip:{start_offset:a, end_offset:b}} : {})}); await gWaitMs(1200); J = gJob(); }
        }
        const eK = Array.from({length:J.eN}, (_, k) => k);
        if (eK.every(k => gFin(J, "fa" + k) && gFin(J, "fb" + k))) {
          if (!eK.some(k => J.fa[k])) throw new GemErr(`Les fiches n'ont pas pu être faites, même après plusieurs façons d'essayer (${J.req.fa0?.msg || "réponse illisible"}). Touche « Réessayer ».`, "fail");
          const d = gAssemble(J); if (d.err) { J.req.fa = {st:"err", msg:d.err}; gSave(J); throw new GemErr(d.err === "vide" ? "Aucune ligne de fiche n'a passé les contrôles (aucune ne reprenait ce que dit l'instructeur). Réessaie : une nouvelle extraction sera faite." : "La réponse de Gemini pour les fiches n'a pas pu être lue. Réessaie.", "parse"); }
          /* 2.56 : un passage où l'on enseigne mais qui n'a rien donné est refait une fois, autrement (sur le texte seul) ; s'il reste vide,
             le cours le signale au lieu de le cacher */
          const redo = !J.redo && eK.filter(k => { const [a, b] = gEsl(J, k); return d.holes.some(([p, q]) => p < b && q > a); });
          if (redo && redo.length) { redo.forEach(k => { ["fa", "fb"].forEach(w => { delete J.req[w + k]; delete J[w][k]; }); J.fm["fa" + k] = 2; J.fm["fb" + k] = 1; }); J.redo = 1; gSave(J); continue; }
          const exd = eK.map(k => [gEsl(J, k)[0], J.req["fa" + k]?.st, J.req["fb" + k]?.st, J.fm?.["fa" + k] || 0, J.fm?.["fb" + k] || 0, String(J.req["fa" + k]?.msg || J.req["fb" + k]?.msg || "").slice(0, 200)]);
          const {fa, fb, ...rest} = J; gSave({...rest, draft:d.course, chk:d.chk, x2:eK.every(k => fb[k] || !fa[k]), holes:d.holes, exd}); continue; }
      }
      if (J.draft && !J.published) { await gPublish(); continue; }
      /* 3. Détails visibles : vérification à l'aveugle par deux modèles, puis relecture critique */
      if (J.published && !J.skip) {
        const C = J.chk, roles = gRoles(J);
        if (C.items.length) {
          if (gDue(J.req.q)) { gSay("Préparation des questions de contrôle…"); await gLaunch("q", gPromptQ(C.items.map(x => ({id:x.id, note:x.texte})), roles), GQ, {video:false, fam:"lite"}); await gWaitMs(1200); J = gJob(); }
          if (gFin(J, "q")) for (const k of C.vS) {
            const A = J.chk.items.filter(x => x.k === k), Q = x => ({id:x.id, seconde:x.s, question:J.chk.qs[x.id]?.question || "Décris précisément ce que font l'attaquant et le partenaire (mains, pieds, hanches, tête) et ce que dit l'instructeur."});
            const range = [k * VSLICE, Math.min(J.draft.dur, (k + 1) * VSLICE)], clip = {...gClip(J, A), fps:3};
            if (gDue(J.req["v" + k])) { gSay("Vérification à l'aveugle…"); await gLaunch("v" + k, gPromptB(...range, A.map(Q), roles), GB, {clip, res:true}); await gWaitMs(1200); J = gJob(); }
            if (gDue(J.req["w" + k])) { gSay("Second avis, par un autre modèle…"); await gLaunch("w" + k, gPromptB(...range, A.map(Q), roles), GB, {clip, res:true, fam:"b"}); await gWaitMs(1200); J = gJob(); }
            if (gFin(J, "v" + k) && gFin(J, "w" + k) && gDue(J.req["j" + k])) {
              const D = A.filter(x => J.chk.ans[x.id]?.[0] || J.chk.ans[x.id]?.[1]).map(x => ({id:x.id, note:x.texte, description1:J.chk.ans[x.id][0] || "(pas de réponse)", description2:J.chk.ans[x.id][1] || "(pas de réponse)"}));
              if (!D.length) { J.req["j" + k] = {st:"done"}; gSave(J); continue; }
              gSay("Comparaison des réponses…"); await gLaunch("j" + k, gPromptJ(D, []), GJ, {video:false, fam:"lite", think:"high"}); await gWaitMs(1200); J = gJob(); }
          }
        }
        const blind = !C.items.length || gFin(J, "q") && C.vS.every(k => gFin(J, "j" + k));
        /* Claude s'est déjà relu (et passé « verifie.js ») : pas de seconde relecture par Gemini, qui pourrait retirer des lignes justes */
        if (blind && J.byCl && !J.req.c) { J.req.c = {st:"done", at:Date.now()}; gSave(J); continue; }
        if (blind && gDue(J.req.c)) { gSay("Relecture critique…"); await gLaunch("c", gPromptC(gBuild(J, false).map(f => ({n:f.n, pos:f.pos, det:f.det.map(d => d[0]), grip:f.grip, appui:f.appui, next:f.next})), roles), GC, {video:false, think:"high"}); continue; }
      }
      /* Relève de tout ce qui tourne chez Google ; dès qu'une partie est finie, l'étape suivante part sans attendre */
      let moved = false;
      for (const [key, q] of Object.entries(J.req).filter(([, q]) => q.st === "run")) {
        let r = gState.ready[key]; delete gState.ready[key];
        if (!r) try { r = await gFetch(`${GEM_URL}/${encodeURIComponent(q.id)}`); } catch (e) { if (e.code === "key" || e.code === "net") throw e;
          /* Google ne retrouve plus la demande (ou réseau) : après 5 essais, la partie est notée comme ratée */
          J = gJob(); const f = (J.req[key].fails || 0) + 1; J.req[key] = f >= 5 ? {st:"err", msg:e.message} : {...J.req[key], fails:f}; gSave(J); continue; }
        J = gJob(); J.last = Date.now();
        if (gLive(r?.status)) { gSave(J); continue; }
        moved = true;
        if (r?.status !== "completed") { const info = r ? JSON.stringify(Object.fromEntries(Object.entries(r).filter(([k]) => !/^(id|steps|outputs?|input|model|status|created|updated|response_format|role)$/.test(k)))) : "";
          const why = `Google : ${r?.status || "sans réponse"}${r?.error?.message ? " — " + String(r.error.message).slice(0, 200) : info && info !== "{}" ? " — " + info.slice(0, 300) : ""}`;
          if (!gNext(J, key, why)) J.req[key] = {st:"err", msg:why}; gSave(J); continue; }
        const o = gJson(gText(r)), k = +key.replace(/^\D+/, ""); let ok = !!o;
        if (/^t[ab]\d|^x\d/.test(key) && o && J.tx) { const sl = gSl(J, k), a = sl ? sl.start_offset : -1e9, b = sl ? sl.end_offset : 1e9;
          ok = Array.isArray(o.lignes); if (!ok && gNext(J, key, "réponse illisible")) { gSave(J); continue; }
          if (ok) J.tx[key[0] === "x" ? "x" : key[1]][k] = gLines(o, a, b, key[0] === "x" ? J.tx.xw?.[k] ?? a : a); }
        else if (/^y\d/.test(key) && J.tx) { const ks = gYks(J, k), U = ks.flatMap(j => J.tx.u[j] || []), Y = Array.isArray(o?.l) ? o.l : [], M = {};
          Y.forEach(x => { const i = +x.i; if (Number.isInteger(i) && U[i] && String(x.fr || "").trim()) M[i] = {fr:String(x.fr).trim().slice(0, 600), ens:x.ens !== false}; });
          /* une traduction qui en oublie trop est refaite par un autre modèle */
          ok = Object.keys(M).length >= U.length * .9; if (!ok && gNext(J, key, `traduction incomplète (${Object.keys(M).length} sur ${U.length})`)) { gSave(J); continue; }
          if (ok) { let off = 0; ks.forEach(j => { const n = (J.tx.u[j] || []).length, Y_ = {}; for (let i = 0; i < n; i++) if (M[off + i]) Y_[i] = M[off + i]; J.tx.y[j] = Y_; off += n; }); } }
        else if (/^o\d/.test(key)) { const a = k * OSLICE, b = J.dur ? Math.min(J.dur, (k + 1) * OSLICE) : 1e9, V = (o?.vu || []).filter(x => Number.isFinite(+x.s) && String(x.texte || "").trim());
          const rel = a > 0 && V.length && V.filter(x => +x.s >= a - 2).length < V.length * .5 && V.every(x => +x.s <= b - a + 2) ? a : 0;
          J.rvu = [...(J.rvu || []).filter(x => x.s < a - 2 || x.s > b + 2), ...V.map(x => ({s:Math.round(+x.s + rel), texte:String(x.texte).slice(0, 400)})).filter(x => x.s >= a - 2 && x.s <= b + 2)]; ok = true; }
        else if (/^f[ab]\d/.test(key)) { const c = gFrom3(o); ok = !!c; if (ok) J[key.slice(0, 2)][k] = c; else if (gNext(J, key, "réponse illisible")) { gSave(J); continue; }
          if (key[1] === "a" && ok && !J.roles) { J.roles = String(J.fa[k].roles || "").slice(0, 240); J.miroir = J.fa[k].miroir === true; } }
        else if (key === "q" && o?.q) o.q.forEach(x => { if (J.chk.items.some(y => y.id === x.id)) J.chk.qs[x.id] = {question:String(x.question || "").slice(0, 300)}; });
        else if (/^[vw]\d/.test(key) && o?.r) { const p = key[0] === "v" ? 0 : 1;
          o.r.forEach(x => { if (!J.chk.items.some(y => y.id === x.id && y.k === k)) return; (J.chk.ans[x.id] ||= [null, null])[p] = x.visible === false ? "(pas visible à ce moment)" : String(x.reponse || "").slice(0, 600); }); }
        else if (/^j\d/.test(key) && o) (o.d || []).forEach(x => { if (J.chk.items.some(y => y.id === x.id) && ["ok", "cote", "faux", "invisible"].includes(x.verdict)) J.chk.V[x.id] = {v:x.verdict, r:String(x.raison || "").slice(0, 160)}; });
        else if (key === "c" && o?.pb) J.chk.crit = o.pb.slice(0, 40).map(x => ({fiche:String(x.fiche || ""), texte:String(x.texte || ""), raison:String(x.raison || "").slice(0, 160)}));
        J.req[key] = ok ? {st:"done", at:Date.now()} : {st:"err", msg:"réponse illisible"}; gSave(J);
      }
      J = gJob();
      if (J.published && (J.skip || gFin(J, "c"))) return gFinish();
      if (moved) { gState.rn = 0; continue; }
      gSay(gStatus(J)); await gWaitMs(3000);
    }
  } catch (e) {
    if (GTRANS.has(e.code) && gState.rn < 8) { gState.rn++; const ms = gDelay(gState.rn); gState.wait = {msg:e.message, at:Date.now() + ms, off:navigator.onLine === false}; gState.code = e.code; gState.rt = setTimeout(gResume, ms); }
    else { gState.err = e.message || "Erreur inattendue."; gState.code = e.code; gState.wait = null; } }
  finally { gState.busy = false; gTick(); }
}
async function gPublish(){
  const J = gJob();
  /* Deux vidéos YouTube différentes au même titre ne s'écrasent pas */
  let id = J.reid || J.fid || J.draft.id; if (!J.reid && J.yt) { const ex = vidOf(id); if (ex && ex.yt !== J.yt) id = id + "-" + J.yt.toLowerCase(); }
  /* 2.56.6 : « Refaire l'analyse » ne remplace jamais un cours qui a au moins 30 % de fiches en plus que la nouvelle version :
     elle est publiée à côté (« nouvelle analyse »), et partage la vidéo du cours sur le téléphone (P().valias) */
  const old = J.reid && vidOf(J.reid), side = !!old && (old.ch?.length || 0) >= J.draft.ch.length * 1.3;
  if (side) { id = J.reid + "-r" + Date.now().toString(36).slice(-5); (P().valias ||= {})[id] = J.reid; persist(); }
  const c = {...J.draft, id, chk:1, ...(side ? {n:`${J.draft.n || old.n} (nouvelle analyse)`.slice(0, 120), side:J.reid} : {}), ...(J.byCl ? {by:"claude"} : {}), raw:!!J.tr?.length, lang:(J.draft.lang || "vidéo") + (J.gh ? ", écoute Whisper" : ", analyse Gemini"), ...(J.req?.cl?.jid ? {jid:J.req.cl.jid} : {}), ...(J.yt ? {src:"youtube", yt:J.yt, url:`https://www.youtube.com/watch?v=${J.yt}`} : {src:"file"})};
  if (J.tr?.length) await VDB.put(c.id, {rap:{lignes:J.tr.map(({id, ens, ...x}) => x), vu:(J.rvu || []).sort((a, b) => a.s - b.s)}, gemini:J.draft, at:today()}, "raw").catch(() => {});
  const stay = state.tab === "ecole" && state.sub === "analyse";
  gSave({...gJob(), published:true, cid:c.id, pubCh:JSON.stringify(c.ch)});
  vSync(); courseSave(c, side ? undefined : VIDEOS.find(v => v.id === c.id)); if (stay) render();
  toast(side ? `La nouvelle analyse a ${c.ch.length} fiches, le cours actuel en a ${old.ch.length} : il est gardé tel quel, et la nouvelle version est publiée à côté.` : J.gh ? `${c.ch.length} fiches prêtes : tu peux réviser.` : `${c.ch.length} fiches prêtes : tu peux déjà réviser. La vérification continue.`, "Voir", () => go("ecole", "video:" + c.id), side ? 10000 : 7000);
}
/* Les fiches finales : les détails visibles confirmés deux fois rejoignent les étapes, les autres partent en bas de la fiche
   (« retiré par la vérification »), ce qui n'a pas pu être vérifié reste « à vérifier ». Puis la relecture critique. */
function gBuild(J, withCrit){
  const C = J.chk, mir = gMirror(J), nDet = J.draft.ch.reduce((s, f) => s + f.det.length, 0);
  const crit = withCrit && C.crit && C.crit.length <= Math.max(3, nDet * .15) ? C.crit : [];
  const why = v => v.v === "cote" ? "gauche et droite inversés à l'image" : v.v === "invisible" ? "pas visible à ce moment" : v.r || "démenti en revoyant le passage";
  return J.draft.ch.map((f, fi) => {
    /* Les détails visibles sont déjà dans les étapes : démentis, ils en sortent ; confirmés ou pas encore vérifiés, ils restent */
    const g = {...f, det:[...f.det]}, retire = [...(f.retire || [])];
    C.items.filter(x => x.fi === fi).forEach(x => { const v = C.V[x.id]; if (!v || v.v === "ok" || v.v === "cote" && mir) return;
      const i = g.det.findIndex(d => d[0] === x.texte && d[1] === x.s && d[2] === "vu"); if (i < 0) return; g.det.splice(i, 1); retire.push([x.texte, x.s, why(v)]); });
    const cut = t => crit.find(c => c.fiche === f.n && c.texte.trim() === String(t).trim());
    g.det = g.det.filter(d => { const c = cut(d[0]); if (c) retire.push([d[0], d[1], "relecture : " + c.raison]); return !c; });
    GLS.forEach(fl => { if (!g[fl]) return; g[fl] = g[fl].filter(t => { const c = cut(t); if (c) retire.push([t, null, "relecture : " + c.raison]); return !c; }); if (!g[fl].length) delete g[fl]; });
    GL1.forEach(fl => { const c = g[fl] && cut(g[fl]); if (c) { retire.push([g[fl], null, "relecture : " + c.raison]); delete g[fl]; } });
    g.det.sort((a, b) => a[1] - b[1]);
    if (retire.length) g.retire = retire.slice(0, 40); else delete g.retire;
    return g;
  });
}
/* Vidéo retournée en miroir : Gemini l'a vu, ou la plupart des écarts ne sont que gauche/droite inversés */
function gMirror(J){ if (J.miroir) return true; const V = Object.values(J.chk?.V || {}), co = V.filter(v => v.v === "cote").length, fa = V.filter(v => v.v === "faux").length; return co >= 3 && co >= 2 * fa; }
function gFinish(){
  const J = gJob(), v = vidOf(J.cid), ch = gBuild(J, true);
  const n = a => ch.reduce((s, f) => s + (f[a]?.length || 0), 0), mir = gMirror(J), vu = J.chk.items.filter(x => { const v = J.chk.V[x.id]; return v && (v.v === "ok" || v.v === "cote" && mir) && ch[x.fi]?.det.some(d => d[0] === x.texte && d[1] === x.s); }).length;
  const rel = {tr:[J.trN?.ok || 0, J.trN?.all || 0], x2:!!J.x2, vu:[vu, J.chk.items.length], det:n("det"), ret:n("retire"), open:n("doute"), by:J.byCl ? "claude" : "gemini", ...(J.gh ? {ecoute:"whisper"} : {}), ...(J.clErr ? {clErr:J.clErr} : {}), ...(J.holes?.length ? {holes:J.holes} : {}), diag:{t:J.tst || {}, e:J.exd || [], dur:[J.dur || null, J.pdur || null, J.gdur || null]}};
  gErrsAdd(ch.flatMap(f => (f.retire || []).filter(r => !/pas visible|hors de la vidéo|une seule/.test(r[2])).map(r => ({t:String(r[0]).slice(0, 160), r:r[2]}))));
  gSave(null); gState.busy = false;
  if (v) { const {local, over, chk, ...base} = v; courseSave({...base, rel, ch:JSON.stringify(v.ch) === J.pubCh ? ch : v.ch}, v); }
  if (state.tab === "ecole" && state.sub === "analyse") go("ecole", v ? "video:" + v.id : null);
  if (!J.gh) toast(`Vérification terminée : ${rel.det} ligne${rel.det > 1 ? "s" : ""} confirmée${rel.det > 1 ? "s" : ""}, ${rel.ret} retirée${rel.ret > 1 ? "s" : ""}${rel.open ? `, ${rel.open} non confirmée${rel.open > 1 ? "s" : ""}` : ""}.`, null, null, 7000);
  gQueueNext();
}
/* L'analyse abandonnée : le cours déjà publié n'est plus marqué « vérification en cours » */
function gAbort(){ const J = gJob(), v = J?.cid && vidOf(J.cid); if (v?.chk) { const {local, over, chk, ...base} = v; courseSave(base); } gSave(null); gQueueNext(); }
/* ---------- Ce que l'écran montre, en direct ---------- */
const gAgo = t => { const s = Math.max(0, Math.round((Date.now() - t) / 1000)); return s < 60 ? `${s} s` : `${Math.floor(s / 60)} min ${String(s % 60).padStart(2, "0")} s`; };
const gHour = t => new Date(t).toLocaleTimeString("fr-FR", {hour:"2-digit", minute:"2-digit"});
function gSteps(J){
  const st = k => J.req?.[k]?.st, R = n => Array.from({length:n || 0}, (_, k) => k), keys = (p, L) => (L || []).map(k => p + k);
  const group = K => ({n:K.length, done:K.filter(k => st(k) === "done").length, err:K.filter(k => st(k) === "err").length, day:K.map(k => J.req?.[k]).filter(q => q?.st === "wait" && q.day).map(q => q.at).sort()[0], at:K.map(k => J.req?.[k]?.at).filter(t => t && t <= Date.now()).sort()[0]});
  const step = (n, K, on, cnt = true) => { const G = group(K), s = !on || !G.n ? "todo" : G.done + G.err === G.n ? (G.err === G.n ? "err" : "done") : "run";
    return {n:n + (cnt && G.n > 1 ? ` (${G.done} sur ${G.n})` : ""), s, since:G.at, day:s === "run" ? G.day : null}; };
  if (J.gh) { const u = J.up, q = J.req?.cl, ko = J.clStop, pc = u?.size ? Math.floor(u.off / u.size * 100) : 0;
    return [{n:u?.done ? "Vidéo envoyée sur GitHub" : `Envoi de la vidéo sur GitHub · ${pc} %`, s:u?.done ? "done" : "run", since:u?.t0, up:u && !u.done ? u : null},
      {n:J.byCl ? "Écoute par Whisper, fiches par Claude" : ko ? "Claude n'a pas pu faire les fiches" : "Whisper écoute, puis Claude fait les fiches", s:J.byCl ? "done" : ko ? "err" : u?.done ? "run" : "todo", since:u?.done && q?.st === "run" ? q.at : null, why:ko ? J.clErr : null, raw:true,
        note:q?.st === "run" ? (q.run === "queued" ? "en file d'attente chez GitHub" : "sur GitHub, même app fermée") : null},
      {n:J.published ? "Fiches publiées : tu peux réviser" : "Publication des fiches", s:J.published ? "done" : "todo"}]; }
  const C = J.chk, out = [], tK = R(J.tN).flatMap(k => ["ta" + k, "tb" + k]), xK = R(J.tN).filter(k => J.req?.["x" + k]).map(k => "x" + k);
  if (J.fid) { const u = J.up, pc = u ? Math.floor(u.off / u.size * 100) : 0;
    out.push({n:J.fileUri ? "Vidéo envoyée à Google" : u?.done ? "Google prépare la vidéo" : `Envoi de la vidéo à Google · ${pc} %`, s:J.fileUri ? "done" : "run", since:u?.done ? J.prep || u.last : u?.t0, up:!J.fileUri && u && !u.done ? u : null}); }
  if (J.fid && J.ap?.st === "done") out.push({n:`L'iPhone a transcrit le cours, mot à mot (${J.ap.n} phrases)`, s:"done"});
  /* 2.56.2 : si l'iPhone n'a pas pu, on le dit, avec la raison (avant, l'étape disparaissait sans un mot) */
  else if (J.fid && J.ap && (J.ap.why !== "web" || typeof NATIVE !== "undefined" && NATIVE)) out.push({n:"L'iPhone n'a pas transcrit le cours", s:"err", why:GAPWHY[J.ap.why] || J.ap.msg || "raison inconnue", iph:!J.tr});
  else if (J.fid && TRP() && !J.ap && J.fileUri) out.push({n:"L'iPhone transcrit le cours, mot à mot", s:"run"});
  const ears = J.tr ? {n:J.ap?.st === "done" ? "Seconde écoute par Gemini, qui recoupe" : "Écoute mot à mot, deux fois", s:"done"} : step(J.ap?.st === "done" ? "Seconde écoute par Gemini, qui recoupe" : "Écoute mot à mot, deux fois", tK, true, false);
  if (!J.tr && ears.s !== "todo") { const d = group(tK).done; ears.n += ` (${d} sur ${tK.length})`; }
  out.push(ears);
  if (xK.length || J.tr && J.trN && J.trN.ok < J.trN.all) out.push(J.tr ? {n:"Troisième écoute des passages incertains", s:"done"} : step("Troisième écoute des passages incertains", xK, true));
  const yK = R(Math.ceil((J.tN || 0) / YGRP)).filter(k => J.req?.["y" + k]).map(k => "y" + k);
  if (yK.length || J.tr) out.push(J.tr ? {n:"Traduction et tri de ce qui est dit", s:"done"} : step("Traduction et tri de ce qui est dit", yK, true));
  const q = J.req?.cl;
  /* 2.56.3 : Claude pas branché : on le voit dès le début de l'analyse */
  if (!q && !clOn() && !J.noCl && !gemSeul() && !J.draft) out.push({n:"Claude n'est pas branché sur ce téléphone", s:"err", why:"la clé GitHub manque : branche-le dans Profil › Claude pour les fiches avant la fin de l'écoute, sinon l'analyse s'arrêtera pour te demander", raw:true});
  const clKo = J.noCl || J.clStop;
  if (q || clOn() && !J.noCl && !J.draft) out.push({n:J.byCl || J.draft && !clKo ? "Claude a fait les fiches (ton abonnement)" : clKo ? "Claude n'a pas pu faire les fiches" : "Claude fait les fiches (ton abonnement)",
    s:J.byCl || J.draft && !clKo ? "done" : clKo ? "err" : q ? "run" : "todo", since:q?.st === "run" ? q.at : null, why:clKo ? J.clErr : null, note:q?.st === "run" ? (q.run === "in_progress" ? "Claude est au travail sur GitHub" : q.run === "queued" ? "en file d'attente chez GitHub" : "demande envoyée à GitHub") : null});
  if (J.byCl) {}
  else if (J.draft) out.push({n:"Fiches tirées de ce qui est dit, deux fois", s:"done"});
  else if (clOn() && !J.noCl) {}
  else { const eK = R(J.eN), fa = keys("fa", eK), x = step("Fiches tirées de ce qui est dit, deux fois", [...fa, ...keys("fb", eK)], !!J.eN && fa.some(k => J.req?.[k]), false);
    if (fa.length && fa.every(k => st(k) === "err")) x.s = "err"; else if (x.s === "done" && fa.some(k => st(k) === "err")) x.s = "run";
    if (x.s === "run" && J.eN > 1) x.n += ` (${eK.filter(k => st("fa" + k) === "done").length} sur ${J.eN})`;
    if (x.s === "run" && Object.values(J.fm || {}).some(Boolean)) x.n += " · nouvel essai, autrement";
    out.push(x); }
  out.push({n:J.published ? "Fiches publiées : tu peux réviser" : "Publication des fiches", s:J.published ? "done" : "todo"});
  if (!J.skip) {
    if (!C || C.items.length) {
      out.push(step("Détails visuels : questions de contrôle", ["q"], !!J.req?.q));
      out.push(step("Vérification à l'aveugle, par deux modèles", [...keys("v", C?.vS), ...keys("w", C?.vS)], gFin(J, "q"), false));
      out.push(step("Comparaison des réponses", keys("j", C?.vS), !!C && C.vS.some(k => J.req?.["j" + k])));
    }
    out.push(J.byCl ? {n:"Relecture : faite par Claude", s:J.published ? "done" : "todo"} : step("Relecture critique", ["c"], !!J.req?.c));
  }
  return out;
}
/* ============================== CLAUDE FAIT LES FICHES (ton abonnement, via GitHub) ==============================
   L'app dépose ce que dit l'instructeur dans un dépôt GitHub privé (demandes/<id>.json). Une action GitHub y lance Claude Code
   avec l'abonnement Claude (jeton « claude setup-token » gardé dans les secrets du dépôt) : il écrit les fiches en citant les
   phrases dites, se relit, passe le contrôle « verifie.js », et dépose resultats/<id>.json, que l'app récupère et recontrôle.
   Aucune API payante. La clé GitHub (limitée à ce dépôt) reste sur ce téléphone, hors des sauvegardes et des partages.
   Si Claude n'y arrive pas, Gemini fait les fiches, sans rien demander. */
const CLK = "kuzushi.ghclaude";
const clCfg = () => { try { return JSON.parse(localStorage.getItem(CLK) || "null") || {}; } catch { return {}; } };
const clSet = c => { try { c ? localStorage.setItem(CLK, JSON.stringify(c)) : localStorage.removeItem(CLK); } catch {} };
const clOn = () => { const c = clCfg(); return !!(c.repo && c.token); };
const ghB64 = t => { const b = new TextEncoder().encode(t); let r = ""; for (let i = 0; i < b.length; i += 0x8000) r += String.fromCharCode.apply(null, b.subarray(i, i + 0x8000)); return btoa(r); };
async function ghApi(path, {raw = false, ok404 = false, to = 30000, ...opt} = {}){
  const c = clCfg(); let r;
  try { r = await tfetch(`https://api.github.com/repos/${c.repo}${path ? "/" + path : ""}`, {...opt, cache:"no-store", headers:{Authorization:`Bearer ${c.token}`, Accept:raw ? "application/vnd.github.raw+json" : "application/vnd.github+json", "X-GitHub-Api-Version":"2022-11-28", ...(opt.body ? {"Content-Type":"application/json"} : {})}}, to); }
  catch { throw new GemErr("GitHub ne répond pas (connexion ?).", "ghnet"); }
  if (r.status === 404 && ok404) return null;
  if (r.status === 401) throw new GemErr("GitHub refuse la clé : elle est fausse ou expirée. Profil › Claude pour les fiches.", "ghkey");
  if (r.status === 403 || r.status === 404) throw new GemErr(`GitHub refuse l'accès au dépôt ${c.repo} : vérifie son nom, et les droits de la clé (Contents en lecture et écriture, Actions en lecture).`, "ghkey");
  if (!r.ok) { const m = (await r.json().catch(() => null))?.message; throw new GemErr(`GitHub a répondu ${r.status}${m ? " : " + String(m).slice(0, 160) : ""}.`, "ghnet"); }
  return raw ? r.text() : r.json().catch(() => null);
}
/* Ce que reçoit Claude : les phrases citables, les notes « vu » de Gemini, le carnet d'erreurs, le lexique */
const gDemande = (J, jid) => ({kuzushi:"demande", v:1, id:jid, titre:J.meta?.title || J.name || "", source:J.yt ? `https://www.youtube.com/watch?v=${J.yt}` : "fichier vidéo", duree:J.dur || null,
  lignes:gCitable(J).map(({id, s, dit, fr, st}) => ({id, s, dit, fr, ...(st === "na" ? {non_recoupee:true} : {})})), vu:(J.rvu || []).map(x => ({s:x.s, texte:x.texte})), carnet:gErrs(), lexique:typeof LEX === "object" ? (typeof lexFor === "function" ? lexFor(gTrLines(J)) : LEX).map(([r, t, w, d, v]) => ({terme:t, ecrire:w, sens:d, rubrique:r, ...(v ? {aussi:v} : {})})) : []});
function gNoCl(J, why){ J = {...gJob()}; J.clStop = 1; J.clErr = why; if (J.req.cl) J.req.cl = {...J.req.cl, st:"err", msg:why}; gSave(J); }
/* « Toujours avec Gemini » : choisi une fois, plus de pause quand Claude n'est pas branché */
const GSEUL = "kuzushi.gemseul", gemSeul = () => { try { return localStorage.getItem(GSEUL) === "1"; } catch { return false; } };
/* Une étape : envoyer la demande, ou regarder si les fiches sont arrivées (toutes les 15 s), ou si l'action a échoué */
const gClTitle = J => (J.meta?.title || J.name || "cours").slice(0, 80);
/* Une demande déjà déposée pour ce cours depuis le début de cette analyse ? (d'après les messages de dépôt) */
async function gClFind(J){
  const C = await ghApi("commits?path=demandes&per_page=30", {ok404:true}).catch(e => { if (e.code === "ghkey") throw e; return null; });
  const hit = (Array.isArray(C) ? C : []).map(c => [/^demande (k\w+) : (.*)$/.exec(String(c.commit?.message || "").split("\n")[0]), Date.parse(c.commit?.committer?.date || c.commit?.author?.date || 0)])
    .find(([m, d]) => m && m[2].trim() === gClTitle(J).trim() && d >= (J.t0 || 0) - 120000);
  return hit ? hit[0][1] : null; }
async function gClaudeStep(){
  let J = gJob(); const q = J.req.cl, wait = window.GHPOLL || 15000;
  /* Envoi de la demande. GitHub peut l'enregistrer tout en répondant une erreur (409, coupure) : le numéro est gardé avant
     l'envoi, et on regarde si elle est arrivée avant de la renvoyer. Une demande déjà déposée pour ce cours est reprise. */
  if (!q || q.st === "send") {
    let jid = q?.jid || await gClFind(J);
    if (jid && await ghApi(`contents/demandes/${jid}.json`, {ok404:true}).catch(e => { if (e.code === "ghkey") throw e; return null; })) { J = gJob(); J.req.cl = {st:"run", at:Date.now(), jid}; gSave(J); return; }
    jid ||= "k" + Date.now().toString(36); J = gJob(); J.req.cl = {st:"send", at:Date.now(), jid}; gSave(J);
    const put = () => ghApi(`contents/demandes/${jid}.json`, {method:"PUT", body:JSON.stringify({message:`demande ${jid} : ${gClTitle(J)}`, content:ghB64(JSON.stringify(gDemande(J, jid)))})});
    try { await put(); }
    catch (e) { if (e.code === "ghkey") throw e; await gWaitMs(window.GHPOLL ? 50 : 4000);
      if (!await ghApi(`contents/demandes/${jid}.json`, {ok404:true}).catch(() => null)) { try { await put(); } catch (e2) { if (e2.code === "ghkey" || !await ghApi(`contents/demandes/${jid}.json`, {ok404:true}).catch(() => null)) throw e2; } } }
    J = gJob(); J.req.cl = {st:"run", at:Date.now(), jid}; gSave(J); return; }
  if (Date.now() - (q.polled || 0) < wait) return;
  J.req.cl = {...q, polled:Date.now()}; gSave(J);
  let t = null; try { t = await ghApi(`contents/resultats/${q.jid}.json`, {raw:true, ok404:true}); } catch (e) { if (e.code === "ghkey") throw e; return; }
  if (t != null) { const o = gJson(t), c = o && !o.erreur && gFrom3(o);
    if (!c) return gNoCl(J, o?.erreur || "réponse de Claude illisible");
    J = gJob(); J.fa = {0:c}; J.fb = {}; J.eN = 1; J.byCl = 1; J.req.cl = {...J.req.cl, st:"done", at:Date.now()}; gSave(J); return; }
  /* Pas encore là : l'action tourne-t-elle, a-t-elle échoué ? (toutes les 2 min) */
  if (Date.now() - (q.runChk || q.at) > 4 * wait) {
    let runs = null; try { runs = await ghApi("actions/runs?per_page=20"); } catch (e) { if (e.code === "ghkey") throw e; }
    const mine = (runs?.workflow_runs || []).filter(r => (String(r.head_commit?.message || "").includes(q.jid) || String(r.display_title || "").includes(q.jid)) && !(Date.parse(r.created_at || "") < q.at - 120000));
    /* 2.57 : deux actions par demande (Écoute et Fiches) : une seule en échec suffit à le dire */
    const run = mine.find(r => r.status === "completed" && !["success", "skipped", "neutral"].includes(r.conclusion)) || mine.find(r => r.status !== "completed") || mine[0];
    J = gJob(); J.req.cl = {...J.req.cl, runChk:Date.now(), run:run ? run.status : "attente"}; gSave(J);
    if (run?.status === "completed" && run.conclusion !== "success" && Date.now() - Date.parse(run.updated_at || 0) > 60000) return gNoCl(J, `l'action GitHub a échoué (${run.conclusion})`);
  }
  if (Date.now() - q.at > 180 * 60e3) return gNoCl(gJob(), "pas de réponse de Claude en 3 h");
}
/* ---------- 2.57 : une vidéo en fichier, tout sur GitHub (Whisper écoute, Claude fait les fiches) ----------
   La vidéo part en morceaux dans le dépôt privé (branche envoi/<id>), puis une demande sans phrases. Sur GitHub, le workflow Écoute
   transcrit le son avec Whisper sur plusieurs machines en même temps (~10 min pour une heure), écrit les phrases dans la demande,
   et Claude fait les fiches. L'app n'a besoin d'être ouverte que pendant l'envoi : ensuite tout tourne sur GitHub, et l'app
   récupère les fiches quand on la rouvre. Ni Gemini ni sa clé. */
const GHPART = () => window.GHPART || 12 * 1024 * 1024;
const gGhLast = J => !J.up?.done ? "Garde l'app ouverte pendant l'envoi : l'iPhone le met en pause en arrière-plan. S'il est coupé, il reprend où il s'était arrêté." : J.published ? "" : "Tu peux fermer l'app : tout continue sur GitHub.";
async function gGhSend(){
  let J = gJob(); const blob = await vBlob(J.fid); if (!blob) throw new GemErr("Le fichier vidéo n'est plus sur ce téléphone. Recommence l'ajout du cours.", "fail");
  const P_ = GHPART(), n = Math.ceil(blob.size / P_), jid = J.req.cl?.jid || "k" + Date.now().toString(36);
  let u = J.up?.gh && J.up.size === blob.size && Date.now() - J.up.at0 < 2 * 86400e3 ? J.up : {gh:1, size:blob.size, at0:Date.now(), off:0, sha:[]};
  u = {...u, t0:Date.now(), off0:u.off}; J.req.cl = {st:"up", at:J.req.cl?.at || Date.now(), jid}; gSave({...J, up:u});
  for (let i = u.sha.length; i < n; i++) {
    const content = await b64of(blob.slice(i * P_, Math.min(blob.size, (i + 1) * P_)));
    let r; for (let k = 0; ; k++) { try { r = await ghApi("git/blobs", {method:"POST", body:JSON.stringify({content, encoding:"base64"}), to:300000}); break; }
      catch (e) { if (e.code === "ghkey") throw e; if (k >= 2) throw new GemErr("L'envoi à GitHub n'avance plus (connexion trop faible ou coupée). Il reprendra où il s'est arrêté.", "ghnet"); await gWaitMs(3000 * (k + 1)); } }
    if (!r?.sha) throw new GemErr("GitHub n'a pas confirmé un morceau de la vidéo : il sera renvoyé.", "ghnet");
    const U = gJob().up; gSave({...gJob(), up:{...U, sha:[...U.sha, r.sha], off:Math.min(blob.size, (i + 1) * P_), last:Date.now()}}); gSay("");
  }
  u = gJob().up; const ref = `envoi/${jid}`;
  if (!await ghApi(`git/ref/heads/${ref}`, {ok404:true})) {
    const tree = await ghApi("git/trees", {method:"POST", body:JSON.stringify({tree:u.sha.map((sha, i) => ({path:`video.${String(i).padStart(3, "0")}`, mode:"100644", type:"blob", sha}))})});
    const cm = await ghApi("git/commits", {method:"POST", body:JSON.stringify({message:`envoi ${jid}`, tree:tree.sha, parents:[]})});
    await ghApi("git/refs", {method:"POST", body:JSON.stringify({ref:`refs/heads/${ref}`, sha:cm.sha})}); }
  await gGhDemande(gJob(), jid, {envoi:ref, morceaux:u.sha.length, taille:blob.size});
  J = gJob(); J.up = {...J.up, done:true}; J.req.cl = {st:"run", at:Date.now(), jid}; gSave(J);
}
async function gGhDemande(J, jid, more){
  const D = {kuzushi:"demande", v:3, id:jid, titre:J.name || "", source:"fichier vidéo", langue:J.lang || gLang(), carnet:gErrs(), cours:J.reid || J.fid, ...more};
  if (!await ghApi(`contents/demandes/${jid}.json`, {ok404:true})) await ghApi(`contents/demandes/${jid}.json`, {method:"PUT", body:JSON.stringify({message:`demande ${jid} : ${gClTitle(J)}`, content:ghB64(JSON.stringify(D))}), to:120000});
}
/* « Redemander à Claude » : l'écoute déjà faite (ou la vidéo déjà envoyée) resservent, sous un nouveau numéro de demande */
async function gGhAgain(){
  let J = gJob(); const q = J.req.cl, old = q.old && gJson(await ghApi(`contents/demandes/${q.old}.json`, {raw:true, ok404:true}) || "");
  if (old?.lignes) { const {id, ...rest} = old; await gGhDemande(J, q.jid, rest); }
  else if (old?.envoi && await ghApi(`git/ref/heads/${old.envoi}`, {ok404:true})) await gGhDemande(J, q.jid, {envoi:old.envoi, morceaux:old.morceaux, taille:old.taille});
  else { J = gJob(); J.up = null; J.req.cl = {st:"up", at:Date.now(), jid:q.jid}; gSave(J); return; } /* plus rien sur GitHub : la vidéo repart */
  J = gJob(); J.req.cl = {st:"run", at:Date.now(), jid:q.jid}; gSave(J);
}
async function gGh(){
  for (;;) {
    let J = gJob(); if (!J) return;
    if (!clOn()) throw new GemErr("Claude n'est pas branché sur ce téléphone (la clé GitHub manque, par exemple après une réinstallation). Branche-le dans Profil › Claude pour les fiches, puis touche « Réessayer ».", "clnone");
    if (J.clStop) throw new GemErr(`Claude n'a pas pu faire les fiches (${J.clErr || "raison inconnue"}).`, "clfail");
    if (!J.up?.done) { await gGhSend(); continue; }
    if (J.req.cl?.st === "send") { await gGhAgain(); continue; }
    if (!J.byCl) { await gClaudeStep(); J = gJob(); if (J.byCl || J.clStop) continue; gSay(""); await gWaitMs(3000); continue; }
    if (!J.tr) { /* les phrases entendues par Whisper, écrites dans la demande sur GitHub */
      const D = gJson(await ghApi(`contents/demandes/${J.req.cl.jid}.json`, {raw:true, to:120000}) || "");
      if (!D?.lignes?.length) { gNoCl(J, "les phrases de l'écoute sont introuvables sur GitHub"); continue; }
      const tr = D.lignes.filter(x => x?.id && Number.isFinite(+x.s) && String(x.dit || "").trim()).map(x => ({id:x.id, s:+x.s, dit:String(x.dit), fr:String(x.fr || ""), ens:true, st:"ok"}));
      gSave({...gJob(), tr, dur:D.duree || null, trN:{ok:tr.length, all:tr.length}}); continue; }
    if (!J.draft) { const d = gAssemble(J); if (d.err) { gNoCl(J, d.err === "vide" ? "aucune de ses lignes n'a passé les contrôles" : "réponse illisible"); continue; }
      const {fa, fb, ...rest} = J; gSave({...rest, draft:d.course, chk:d.chk, x2:false, holes:d.holes, skip:true, exd:[[0, "claude", "", 0, 0, ""]]}); continue; }
    if (!J.published) { await gPublish(); continue; }
    return gFinish();
  }
}
const clState = {msg:""};
/* 2.57 : les fiches faites sur GitHub, à récupérer dans l'app (app réinstallée, autre app du téléphone, essai fait à la main).
   Un cours déjà sur le téléphone pour la même vidéo est remplacé (notes, statuts et révisions suivent), sauf s'il a au moins 30 % de
   fiches en plus : les nouvelles fiches sont alors publiées à côté et partagent sa vidéo (même règle que « Refaire l'analyse »). */
async function clList(){
  clState.list = "Recherche sur GitHub…"; render();
  try { const R = await ghApi("contents/resultats", {ok404:true}) || [], C = await ghApi("commits?path=demandes&per_page=100", {ok404:true}) || [], T = {};
    C.forEach(c => { const m = /^demande ([\w-]+) : (.*)$/.exec(String(c.commit?.message || "").split("\n")[0]); if (m && !T[m[1]]) T[m[1]] = m[2]; });
    const have = new Set(VIDEOS.flatMap(v => [v.jid, ...(v.was || [])]).filter(Boolean));
    clState.list = (Array.isArray(R) ? R : []).map(f => String(f.name || "")).filter(n => /\.json$/.test(n) && !/^test/.test(n)).map(n => n.slice(0, -5)).reverse().map(id => ({id, t:T[id] || id, in:have.has(id)})); }
  catch (e) { clState.list = e.message; }
  render();
}
async function clImport(jid){
  if (clState.imp) return; clState.imp = jid; render();
  try {
    const [d, r] = (await Promise.all([ghApi(`contents/demandes/${jid}.json`, {raw:true, ok404:true, to:120000}), ghApi(`contents/resultats/${jid}.json`, {raw:true, ok404:true, to:120000})])).map(t => gJson(t || ""));
    if (!r || r.erreur) return toast(r?.erreur ? "Claude n'a pas fait ces fiches : " + r.erreur : "Ces fiches sont illisibles.");
    const tr = (d?.lignes || []).filter(x => x?.id && Number.isFinite(+x.s)).map(x => ({id:x.id, s:+x.s, dit:String(x.dit || ""), fr:String(x.fr || ""), ens:true, st:"ok"}));
    const f3 = gFrom3(r), a = f3 && gAssemble({tr, dur:d?.duree || null, fa:{0:f3}, eN:1}); if (!a || a.err) return toast("Aucune de ces fiches n'a passé les contrôles de l'app.");
    const yt = /[?&]v=([\w-]{11})/.exec(d?.source || "")?.[1];
    const base = d?.cours && vidOf(d.cours) || VIDEOS.find(v => !v.side && (yt ? v.yt === yt : v.src === "file" && d?.duree && Math.abs((v.dur || 0) - d.duree) <= 3));
    const side = !!base && (base.ch?.length || 0) >= a.course.ch.length * 1.3;
    const id = base && !side ? base.id : (base?.id || "gh") + "-" + jid.toLowerCase().replace(/[^a-z0-9]/g, "").slice(-8); if (vidOf(id)?.jid === jid) return go("ecole", "video:" + id);
    const n = k => a.course.ch.reduce((s, f) => s + (f[k]?.length || 0), 0);
    const c = {...a.course, id, by:"claude", jid, raw:!!tr.length, lang:(a.course.lang || "vidéo") + (d?.transcription === "whisper" ? ", écoute Whisper" : ", analyse Gemini"),
      rel:{tr:[tr.length, tr.length], x2:false, vu:[0, 0], det:n("det"), ret:n("retire"), open:0, by:"claude", ...(d?.transcription === "whisper" ? {ecoute:"whisper"} : {}), ...(a.holes?.length ? {holes:a.holes} : {})},
      ...(yt ? {src:"youtube", yt, url:`https://www.youtube.com/watch?v=${yt}`} : {src:"file"}), ...(side ? {n:`${a.course.n} (nouvelle analyse)`.slice(0, 120), side:base.id} : {}),
      ...(base && !side ? {was:[...(base.was || []), base.jid].filter(Boolean), ...(base.added ? {added:base.added} : {})} : {})};
    if (side && !yt) { (P().valias ||= {})[id] = base.id; persist(); }
    if (tr.length) await VDB.put(id, {rap:{lignes:tr.map(({id, ens, ...x}) => x), vu:[]}, at:today()}, "raw").catch(() => {});
    courseSave(c, base && !side ? base : undefined); if (Array.isArray(clState.list)) clState.list = clState.list.map(x => x.id === jid ? {...x, in:true} : x);
    toast(side ? `${c.ch.length} fiches ajoutées à côté de « ${base.n} », qui en a plus, avec sa vidéo.` : base ? `« ${base.n} » est remplacé par ces ${c.ch.length} fiches ; tes notes et révisions suivent.` : `${c.ch.length} fiches ajoutées.`, "Voir", () => go("ecole", "video:" + id), 9000);
  } catch (e) { toast(e.message); }
  finally { clState.imp = null; render(); }
}
async function clCfgSave(){
  const repo = ($("#cl-repo")?.value || "").trim().replace(/^https?:\/\/github\.com\//, "").replace(/\.git$|\/$/g, ""), token = ($("#cl-tok")?.value || "").trim();
  if (!/^[\w.-]+\/[\w.-]+$/.test(repo)) return toast("Le dépôt s'écrit compte/nom, par exemple Nabbou91/kuzushi-fiches.");
  if (!/^(github_pat_|ghp_)\w{20,}$/.test(token)) return toast("Cette clé ne ressemble pas à une clé GitHub : elle commence par github_pat_.");
  clSet({repo, token}); clState.msg = "Vérification…"; render();
  try { const R = await ghApi(""), kit = await ghApi("contents/CLAUDE.md", {ok404:true}), wf = await ghApi("contents/.github/workflows/fiches.yml", {ok404:true});
    clState.msg = !R?.private ? "Attention : ce dépôt est public. Rends-le privé (Settings › General › Danger Zone) : les transcriptions de cours ne doivent pas être publiques."
      : !kit || !wf ? "Clé et dépôt reconnus, mais le dépôt n'est pas encore équipé (CLAUDE.md et l'action Fiches)."
      : "Prêt : Claude fera tes prochaines fiches. Pense au secret CLAUDE_CODE_OAUTH_TOKEN dans le dépôt (l'app ne peut pas le voir)."; }
  catch (e) { clState.msg = e.message; }
  render();
}
function renderClaudeCfg(){
  const c = clCfg();
  view().innerHTML = backTo("profil", "Profil") + H("Claude pour les fiches", "Ton abonnement Claude écrit les fiches, sans API payante, grâce à un dépôt GitHub privé.") + `
    <div class="card"><div class="field"><label for="cl-repo">Dépôt privé</label><input class="input" id="cl-repo" value="${esc(c.repo || "")}" placeholder="ton-compte/kuzushi-fiches" autocomplete="off" autocapitalize="off" spellcheck="false"></div>
      <div class="field" style="margin-top:10px"><label for="cl-tok">Clé GitHub, limitée à ce dépôt</label><input class="input" id="cl-tok" value="${esc(c.token || "")}" placeholder="github_pat_…" autocomplete="off" autocapitalize="off" spellcheck="false"></div>
      <button class="btn block" style="margin-top:12px" data-act="cl-cfg-save">Enregistrer et vérifier</button>${c.token ? `<button class="btn block line" style="margin-top:8px" data-act="cl-cfg-del">Retirer</button>` : ""}
      ${clState.msg ? `<p class="small cl-st" style="margin:10px 0 0">${esc(clState.msg)}</p>` : ""}</div>
    <p class="small">La clé reste sur ce téléphone : jamais dans les sauvegardes ni les partages. Sans elle, Gemini fait les fiches seul.</p>
    ${c.token ? `<section class="sec cl-gh"><h2>Fiches faites sur GitHub</h2><p class="small">Toutes les fiches que Claude a faites sur ton dépôt. Utile après une réinstallation, ou pour l'autre app du téléphone.</p>
      ${Array.isArray(clState.list) ? clState.list.length ? `<div class="list">${clState.list.map(x => `<div class="li"><span><b>${esc(x.t)}</b><span>${x.in ? "déjà dans l'app" : esc(x.id)}</span></span>${x.in ? "" : `<button class="btn sm" data-act="cl-imp" data-v="${esc(x.id)}"${clState.imp ? " disabled" : ""}>${clState.imp === x.id ? "…" : "Ajouter"}</button>`}</div>`).join("")}</div>` : `<p class="small">Aucune fiche sur le dépôt.</p>` : clState.list ? `<p class="small">${esc(clState.list)}</p>` : ""}
      <button class="btn block sec" style="margin-top:8px" data-act="cl-list">${Array.isArray(clState.list) ? "Chercher à nouveau" : "Chercher sur GitHub"}</button></section>` : ""}`;
}
/* « 160 Mo sur 430 Mo · encore 3 min », calculé sur la vitesse réelle de cet envoi */
function upTxt(u){ const sent = u.off - (u.off0 || 0), secs = (Date.now() - u.t0) / 1000, rate = secs > 3 && sent > 0 ? sent / secs : 0, left = rate ? (u.size - u.off) / rate : null;
  const m = n => n < 1e7 ? f1(n / 1e6) + " Mo" : mb(n);
  return `${m(u.off)} sur ${m(u.size)}${left != null ? ` · encore ${left < 90 ? "1 min environ" : `${Math.round(left / 60)} min environ`}` : " · calcul de la vitesse…"}`; }
const gStatus = J => { const s = gSteps(J).find(x => x.s === "run"); return s ? s.n + "…" : "Préparation…"; };
function gPct(J){ const S = gSteps(J), w = x => x.s === "done" || x.s === "err" ? 1 : x.s === "run" ? .35 : 0; return S.reduce((a, x) => a + w(x), 0) / S.length; }
const gWaitTxt = () => { const w = gState.wait; if (!w) return ""; if (w.off && navigator.onLine === false) return "dès que le réseau revient"; const s = Math.max(0, Math.round((w.at - Date.now()) / 1000)); return s < 2 ? "maintenant" : s < 60 ? `dans ${s} s` : `dans ${Math.ceil(s / 60)} min`; };
/* Toutes les secondes, sans redessiner l'écran : temps écoulé, dernière nouvelle de Google, étape en cours */
function gTick(){
  if (state.tab !== "ecole" || state.sub !== "analyse") return;
  const J = gJob(), el = document.querySelector(".ga"); if (!J || !el) return;
  if (el.dataset.sig !== JSON.stringify([gSteps(J), !!gState.err, !!gState.wait])) return render();
  const W = el.querySelector(".ga-wait b"); if (W && gState.wait) W.textContent = gWaitTxt();
  el.querySelectorAll("[data-since]").forEach(x => { x.textContent = gAgo(+x.dataset.since); });
  const L = el.querySelector(".ga-last"); if (L && J.gh) L.textContent = gGhLast(J); else if (L && J.fid && !J.fileUri) L.textContent = "Garde l'app ouverte pendant l'envoi : l'iPhone met en pause un envoi en arrière-plan. S'il est coupé, il reprend où il s'était arrêté."; else if (L) L.textContent = J.last ? `Dernière nouvelle de Google : il y a ${gAgo(J.last)}` : "En attente de la première réponse de Google";
  el.querySelector(".ga-bar i").style.transform = `scaleX(${gState.err ? 0 : gPct(J)})`;
}
setInterval(gTick, 1000);
function renderAnalyse(){
  const J = gJob(), B = backTo("ecole", "École");
  if (!J) { view().innerHTML = B + H("Aucune analyse en cours", "Ajoute un cours : un lien YouTube suffit, ou une vidéo de ton téléphone.") + `<button class="btn block" style="margin-top:8px" data-act="c-add">${I.add}Ajouter un cours</button>`; return; }
  if (!gState.busy && !gState.err && !gState.wait) setTimeout(gRun, 0);
  const S = gSteps(J), sig = JSON.stringify([S, !!gState.err, !!gState.wait]), ic = {done:I.check, err:I.close || "×", run:'<i class="ga-spin"></i>', todo:'<i class="ga-dot"></i>'};
  view().innerHTML = B + H("Analyse du cours", J.draft ? esc(J.draft.n) : J.yt ? "Vidéo YouTube" : esc(J.name || "Fichier vidéo")) + `
    <div class="card ga" data-sig="${esc(sig)}">${J.yt ? `<img class="ga-th" src="https://i.ytimg.com/vi/${esc(J.yt)}/hqdefault.jpg" alt="" onerror="this.remove()">` : ""}
      <div class="ga-bar${S.some(x => x.s === "run") && !gState.err ? " live" : ""}"><i style="transform:scaleX(${gState.err ? 0 : gPct(J)})"></i></div>
      <ol class="ga-steps">${S.map(x => `<li class="${x.s}"><span class="ga-ic">${ic[x.s]}</span><span>${esc(x.n)}${x.up ? `<small>${upTxt(x.up)}</small><span class="ga-up"><i style="width:${(x.up.off / x.up.size * 100).toFixed(1)}%"></i></span>` : x.s === "run" && x.since ? `<small>${x.note ? esc(x.note) + " · " : ""}depuis <b data-since="${x.since}">${gAgo(x.since)}</b>${x.day ? ` · quota du jour atteint chez Google, reprise vers ${gHour(x.day)}` : ""}</small>` : x.day ? `<small>quota du jour atteint chez Google, reprise vers ${gHour(x.day)}</small>` : x.s === "err" ? `<small>${x.why ? esc(x.why) + (x.raw || !(J.noCl || gemSeul()) ? "" : " : Gemini prend le relais") : "n'a pas abouti"}</small>` : ""}</span></li>`).join("")}</ol>${S.some(x => x.iph) && TRP() ? `<button class="btn block sec" style="margin-top:10px" data-act="g-iphone">Réessayer avec l'iPhone</button>` : ""}
      ${gState.wait && !gState.err ? `<p class="small ga-wait">${esc(gState.wait.msg)} Rien n'est perdu : l'analyse reprend toute seule <b>${gWaitTxt()}</b>.</p><button class="btn block sec" data-act="g-retry">Reprendre maintenant</button>` : ""}
      ${gState.err ? `<p class="ga-err">${esc(gState.err)}</p>${gState.code === "clfail" ? "" : `<button class="btn block" data-act="g-retry">Réessayer</button>`}${gState.code === "key" ? `<button class="btn block sec" style="margin-top:8px" data-act="go" data-tab="profil" data-sub="gemini">Vérifier ma clé</button>` : ""}${/^gh/.test(gState.code || "") ? `<button class="btn block sec" style="margin-top:8px" data-act="go" data-tab="profil" data-sub="fiches-claude">Vérifier la clé GitHub</button>${J.gh ? "" : `<button class="btn block line" style="margin-top:8px" data-act="g-nocl">Faire les fiches avec Gemini cette fois</button>`}` : ""}${gState.code === "clfail" ? `<button class="btn block" style="margin-top:8px" data-act="g-clretry">Redemander à Claude</button>${J.gh ? "" : `<button class="btn block line" style="margin-top:8px" data-act="g-nocl">Faire les fiches avec Gemini cette fois</button>`}` : ""}${gState.code === "clnone" ? `<button class="btn block sec" style="margin-top:8px" data-act="go" data-tab="profil" data-sub="fiches-claude">Brancher Claude</button>${J.gh ? "" : `<button class="btn block line" style="margin-top:8px" data-act="g-nocl">Faire les fiches avec Gemini cette fois</button><button class="linkbtn" style="margin-top:8px" data-act="g-gemseul">Toujours avec Gemini, ne plus demander</button>`}` : ""}`
        : `<p class="small ga-last">${J.gh ? gGhLast(J) : J.fid && !J.fileUri ? "Garde l'app ouverte pendant l'envoi : l'iPhone met en pause un envoi en arrière-plan. S'il est coupé, il reprend où il s'était arrêté." : J.last ? `Dernière nouvelle de Google : il y a ${gAgo(J.last)}` : "En attente de la première réponse de Google"}</p>${J.published ? `<button class="btn block" data-act="go" data-tab="ecole" data-sub="video:${esc(J.cid)}">Voir les fiches</button>` : ""}${J.draft && !J.skip && !J.gh ? `<button class="btn block line" style="margin-top:8px" data-act="g-skip">${J.published ? "Arrêter la vérification" : "Garder les fiches sans les vérifier"}</button>` : ""}`}
      <button class="linkbtn" style="margin-top:10px" data-act="g-abort">Abandonner l'analyse</button></div>
    ${gQueue().length ? `<section class="sec"><h2>À suivre</h2><div class="list ga-q">${gQueue().map((x, i) => `<div class="li">${x.yt ? `<img class="ga-qth" src="https://i.ytimg.com/vi/${esc(x.yt)}/default.jpg" alt="" onerror="this.remove()">` : `<span class="ic">${I.play}</span>`}<span><b>${esc(gQLabel(x))}</b><span>${i === 0 ? "juste après" : `dans ${i + 1}`}</span></span><button class="linkbtn" data-act="g-q-del" data-v="${i}" aria-label="Retirer de la file">Retirer</button></div>`).join("")}</div></section>` : ""}
    ${J.gh ? `<p class="small">La vidéo part sur ton dépôt GitHub privé. Là-bas, Whisper écoute tout le cours (une dizaine de minutes pour une heure), puis Claude écrit les fiches en citant ce que dit l'instructeur, et se relit. Une fois la vidéo envoyée, tu peux fermer l'app : tout continue sur GitHub, et les fiches arrivent à la prochaine ouverture.</p>` : `<p class="small">Les demandes tournent chez Google, même app fermée : tu peux partir. En revenant, l'app récupère ce qui est fini et lance la suite. La parole de l'instructeur fait foi : chaque ligne de fiche reprend une phrase qu'il dit, entendue pareil par deux écoutes indépendantes et retenue par deux extractions. Un détail seulement visible n'est gardé que si deux vérifications à l'aveugle le confirment. Ce qui ne passe pas est retiré (en bas de la fiche, si tu es curieux). Si le quota gratuit du jour est atteint, la suite repart après 9 h, à la prochaine ouverture de l'app.</p>`}`;
}
/* ---------- File d'attente ----------
   Plusieurs vidéos à analyser : elles passent l'une après l'autre, toutes seules (attente du quota du jour comprise).
   Une vidéo choisie sur le téléphone est gardée tout de suite (lecture hors ligne) ; elle part chez Google à son tour. */
const GQK = "kuzushi.gemq";
const gQueue = () => { try { return JSON.parse(localStorage.getItem(GQK) || "[]"); } catch { return []; } };
const gQSet = q => { try { q.length ? localStorage.setItem(GQK, JSON.stringify(q)) : localStorage.removeItem(GQK); } catch {} };
const gSame = (a, b) => !!a && !!b && (a.reid && a.reid === b.reid || a.yt && a.yt === b.yt && !a.reid && !b.reid || a.fid && a.fid === b.fid || a.fid && b.fid && !a.reid && !b.reid && a.size === b.size && a.name === b.name);
/* Lance l'analyse tout de suite si rien ne tourne, sinon la met dans la file. Renvoie un message, ou rien. */
function gAdd(job){
  const J = gJob();
  if (gSame(J, job) || gQueue().some(x => gSame(x, job))) return "Cette vidéo est déjà en cours d'analyse ou dans la file.";
  closeSheet();
  if (!J) { gSave(job); go("ecole", "analyse"); gRun(); return null; }
  const q = [...gQueue(), job]; gQSet(q); render();
  toast(`Ajoutée à la file : ${q.length === 1 ? "elle passera juste après l'analyse en cours" : `${q.length} vidéos attendent leur tour`}.`, "Voir", () => go("ecole", "analyse"), 6000);
  return null;
}
/* L'analyse en cours est finie (ou abandonnée) : la suivante part toute seule */
function gQueueNext(){ if (gJob()) return; const q = gQueue(), n = q.shift(); gQSet(q); if (!n) return; gSave({...n, at:Date.now()}); setTimeout(() => { if (state.tab === "ecole" && !state.sub) render(); gRun(); }, 400); }
const gQLabel = x => x.reid ? (vidOf(x.reid)?.n || "Cours à refaire") : x.yt ? "Vidéo YouTube" : x.name || "Fichier vidéo";
function gNew(url){
  const id = ytId(url); if (!id) return "Ce n'est pas un lien de vidéo YouTube (youtube.com/watch?v=… ou youtu.be/…). Pour Bilibili : télécharge la vidéo et choisis le fichier juste en dessous.";
  if (!gemKey()) return "Ajoute d'abord ta clé Gemini gratuite (une fois) : Profil › Clé Gemini.";
  return gAdd({url:`https://www.youtube.com/watch?v=${id}`, yt:id, at:Date.now()});
}
/* Refaire l'analyse d'un cours (première analyse ratée, nouvelle méthode) : même cours, progression gardée */
async function gRedo(id){
  const v = vidOf(id); if (!v) return;
  if (!(clOn() && !v.yt) && !gemKey()) return toast("Ajoute d'abord ta clé Gemini gratuite : Profil › Clé Gemini.");
  let job;
  if (v.yt) job = {url:`https://www.youtube.com/watch?v=${v.yt}`, yt:v.yt, at:Date.now(), reid:id};
  else { const b = await vBlob(id); if (!b) return toast("Choisis d'abord le fichier vidéo de ce cours sur le téléphone : il est envoyé à Google pour l'analyse.");
    job = {fid:id, name:v.n, size:b.size, at:Date.now(), reid:id, ...(clOn() ? {gh:1, pv:5} : {})}; }
  const e = gAdd(job); if (e) toast(e);
}
/* Un fichier choisi sur le téléphone : gardé ici (lecture hors ligne), envoyé à Google pour l'analyse */
/* 2.55.1 : le type de fichier que Google lit (le téléphone le laisse parfois vide : on le déduit de l'extension) */
const GMIME = {mp4:"video/mp4", m4v:"video/mp4", mov:"video/quicktime", qt:"video/quicktime", webm:"video/webm", flv:"video/x-flv", avi:"video/avi", mpg:"video/mpeg", mpeg:"video/mpeg", "3gp":"video/3gpp", wmv:"video/wmv"};
function gMime(f, name){ const ext = String(name || f?.name || "").toLowerCase().match(/\.([a-z0-9]+)$/)?.[1] || "", t = String(f?.type || "").toLowerCase();
  if (ext === "mkv" || /matroska/.test(t)) return null; if (GMIME[ext]) return GMIME[ext]; return /^video\/(mp4|quicktime|webm|x-flv|avi|mpeg|3gpp|wmv|mov)$/.test(t) ? t : "video/mp4"; }
/* Un fichier vidéo choisi : l'analyse part tout de suite (le fichier est en mémoire), et il s'enregistre sur le téléphone en même temps.
   2.55.1 : ce qui se passe s'affiche dans la fenêtre « Ajouter un cours » (avant, les messages restaient cachés derrière elle). */
async function gNewFile(file){
  const box = $("#g-fst"), say = (m, bad) => { if (box && box.isConnected) { box.hidden = false; box.textContent = m; box.classList.toggle("bad", !!bad); } else toast(m); };
  const gh = clOn(); if (!gh && !gemKey()) return say("Branche d'abord Claude (Profil › Claude pour les fiches), ou ajoute ta clé Gemini gratuite (Profil › Clé Gemini).", true);
  if (!file.size) return say("Ce fichier est vide : le téléphone ne l'a pas transmis. Réessaie depuis l'app Fichiers.", true);
  if (file.size > 2e9) return say(`Fichier trop lourd (${mb(file.size)}, 2 Go au plus). Exporte-le en 720p.`, true);
  if (!gh && !gMime(file)) return say("Google ne lit pas les fichiers .mkv. Convertis la vidéo en .mp4 (ou télécharge-la en .mp4), puis choisis-la.", true);
  const fid = "c" + Date.now().toString(36);
  vMem[fid] = file; say(`${file.name} (${mb(file.size)}) : c'est parti.`);
  VDB.put(fid, file).then(() => { if (vMem[fid] === file) delete file.temp; vLocalCheck(fid); },
    () => { file.temp = true; toast("Pas assez de place pour garder la vidéo sur le téléphone : garde l'app ouverte jusqu'à la fin de l'envoi.", null, null, 8000); vLocalCheck(fid); });
  file.temp = true; /* jusqu'à ce qu'elle soit enregistrée */
  const e = gAdd({fid, name:file.name.replace(/\.[^.]+$/, ""), size:file.size, at:Date.now(), lang:gLang(), ...(gh ? {gh:1, pv:5} : {})}); if (e) say(e, true);
}
/* ---------- 2.56 : l'iPhone transcrit lui-même la vidéo, mot à mot, sans internet (app iPhone, iOS 26) ----------
   La vidéo est copiée dans le cache de l'app (par morceaux), la bande son est extraite et transcrite sur le téléphone, avec les
   noms de techniques comme vocabulaire. Si l'iPhone ne sait pas le faire (iOS plus ancien, langue non prise en charge), ou
   échoue, l'écoute se fait par Gemini comme avant, sans rien demander. */
const GLANG = "kuzushi.lang", gLang = () => { try { return localStorage.getItem(GLANG) || "en-US"; } catch { return "en-US"; } };
/* le module n'est là que dans l'app iPhone à jour (2.56 et après) : Capacitor le dit, au lieu d'un appel qui échouerait */
const TRP = () => typeof NATIVE !== "undefined" && NATIVE && (typeof window.Capacitor?.isPluginAvailable !== "function" || window.Capacitor.isPluginAvailable("Transcribe")) && CP("Transcribe");
const GAPWHY = {web:"l'app iPhone installée n'a pas la transcription : installe la dernière version (release « ios ») dans AltStore", app:"l'app iPhone installée n'est pas à jour (mets-la à jour dans AltStore)", ios:"il faut iOS 26", appareil:"cet iPhone ne propose pas la transcription", langue:"cette langue n'est pas prise en charge par l'iPhone", indisponible:"le module de l'iPhone n'a pas répondu"};
const b64of = blob => new Promise((ok, ko) => { const r = new FileReader(); r.onload = () => ok(String(r.result).split(",")[1] || ""); r.onerror = () => ko(r.error); r.readAsDataURL(blob); });
async function gIphone(){
  let J = gJob(); const T = TRP(), F = CP?.("Filesystem");
  if (!T || !F) { gSave({...J, ap:{st:"no", why:typeof NATIVE !== "undefined" && NATIVE ? "app" : "web"}}); return; }
  const STG = {copie:"pendant la copie de la vidéo", ecoute:"pendant la transcription"};
  if ((J.apTry || 0) >= 2) { gSave({...J, ap:{st:"err", msg:`l'app s'est rechargée deux fois ${STG[J.apStage] || "pendant le travail de l'iPhone"} (vidéo trop lourde pour la mémoire ?)`}}); return; }
  const lang = J.lang || gLang();
  let av = null, avErr = ""; try { av = await T.available({lang}); } catch (e) { avErr = String(e?.message || e).slice(0, 160); }
  if (!av?.ok) { gSave({...gJob(), ap:{st:"no", why:av?.why || "indisponible", ...(avErr ? {msg:avErr} : {})}}); return; }
  gSave({...gJob(), apTry:(J.apTry || 0) + 1});
  const blob = await vBlob(J.fid); if (!blob) { gSave({...gJob(), ap:{st:"err", msg:"vidéo absente"}}); return; }
  const ext = (String(blob.name || J.name || "").match(/\.(mp4|m4v|mov|webm)$/i)?.[1] || "mp4").toLowerCase(), path = "tako-ecoute." + ext, CH = 3 * 1024 * 1024;
  let h = null, keep = CP("KeepAwake");
  let stage = "copie"; const at = st => { stage = st; gSave({...gJob(), apStage:st}); };
  try { keep?.keepAwake?.().catch(() => {}); at("copie");
    await F.writeFile({path, data:"", directory:"CACHE"});
    for (let off = 0; off < blob.size; off += CH) { await F.appendFile({path, data:await b64of(blob.slice(off, off + CH)), directory:"CACHE"}); gSay(`Préparation de l'écoute sur l'iPhone · ${Math.min(99, Math.floor((off + CH) / blob.size * 100))} %`); }
    const uri = (await F.getUri({path, directory:"CACHE"})).uri; at("ecoute");
    h = await T.addListener?.("progress", e => gSay(e.etape === "modele" ? "L'iPhone installe sa transcription pour cette langue (une seule fois)…" : e.etape === "audio" ? "L'iPhone extrait la bande son…" : `L'iPhone écoute le cours, mot à mot · ${e.total ? Math.min(99, Math.floor(e.s / e.total * 100)) : 0} % (garde l'app ouverte)`));
    const r = await T.transcribe({uri, lang:av.locale || lang, words:typeof LEX_KEEP === "object" ? LEX_KEEP : []});
    const L = (r?.lines || []).filter(x => Number.isFinite(+x.s) && String(x.dit || "").trim()).map(x => ({s:Math.round(+x.s), dit:String(x.dit).trim().slice(0, 600)}));
    gSave({...gJob(), ap:L.length ? {st:"done", n:L.length, loc:av.locale || lang} : {st:"err", msg:"aucune phrase"}, apL:L});
  } catch (e) { gSave({...gJob(), ap:{st:"err", msg:`${STG[stage] || stage} : ${String(e?.message || e).slice(0, 200)}`}}); }
  finally { try { h?.remove?.(); } catch {} keep?.allowSleep?.().catch(() => {}); F.deleteFile({path, directory:"CACHE"}).catch(() => {}); }
}
/* Coller le lien copié (dans YouTube : Partager › Copier le lien) et lancer l'analyse */
async function gPaste(){
  let t = ""; try { t = await navigator.clipboard.readText(); } catch {}
  const f = $("#g-url"), e = $("#g-err"); if (f && t) f.value = t.trim();
  if (!t) { if (e) e.textContent = "Rien à coller : copie d'abord le lien de la vidéo (dans YouTube : Partager › Copier le lien)."; return; }
  const err = gNew(t.trim()); if (err && e) e.textContent = err;
}
/* ---------- Écrans ---------- */
function renderGemKey(){
  const k = gemKey();
  view().innerHTML = backTo("profil", "Profil") + H("Clé Gemini", "Pour analyser tes cours : lien YouTube ou fichier vidéo. Gratuite, sans carte bancaire.") + `
    <div class="card"><ol class="ca-steps" style="margin-top:0"><li><b>Ouvre Google AI Studio</b><span>aistudio.google.com/apikey, avec ton compte Google.</span></li>
      <li><b>Crée une clé</b><span>« Create API key », puis copie-la.</span></li><li><b>Colle-la ici</b><span>Elle reste sur ce téléphone : jamais dans les sauvegardes ni les partages.</span></li></ol>
      <a class="btn block sec" style="margin-top:12px" href="https://aistudio.google.com/apikey" target="_blank" rel="noopener">Ouvrir Google AI Studio</a>
      <div class="field" style="margin-top:14px"><label for="g-key">Ta clé</label><input class="input" id="g-key" value="${esc(k)}" placeholder="AQ.…" autocomplete="off" autocapitalize="off" spellcheck="false"></div>
      <button class="btn block" style="margin-top:10px" data-act="g-key-save">Enregistrer</button>${k ? `<button class="btn block line" style="margin-top:8px" data-act="g-key-del">Retirer la clé</button>` : ""}</div>
    <p class="small">Gratuit jusqu'à 8 h de vidéo YouTube par jour, vidéos publiques seulement. Au niveau gratuit, Google peut se servir des demandes pour améliorer ses produits : ici, un lien public et la consigne.</p>`;
}
/* À la réouverture de l'app : une analyse coupée reprend toute seule. */
addEventListener("load", () => setTimeout(() => { if (gJob()?.gh) return gRun(); if (!gemKey()) return; if (gJob()) gRun(); else gQueueNext(); }, 1500));
/* 2.56.6 : le réseau revient, ou tu reviens dans l'app : une analyse coupée repart sans attendre */
addEventListener("online", () => setTimeout(gResume, 800));
document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") setTimeout(gResume, 800); });
