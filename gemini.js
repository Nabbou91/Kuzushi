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

/* Ce que Gemini doit rendre : des objets plutôt que des paires, que le lecteur de fiches sait aussi lire. */
const GPOINT = {type:"object", properties:{texte:{type:"string"}, seconde:{type:"integer"}, source:{type:"string", enum:["dit", "vu"]}}, required:["texte", "seconde"]};
const GLIST = {type:"array", items:{type:"string"}};
const GFICHE = {type:"object", properties:{t:{type:"integer"}, n:{type:"string"}, chap:{type:"string"}, pos:{type:"string"}, idee:{type:"string"}, det:{type:"array", items:GPOINT},
  ctrl:GLIST, grip:GLIST, appui:GLIST, err:GLIST, react:GLIST, next:GLIST, instr:GLIST, test:{type:"string"}, doute:{type:"array", items:GPOINT}}, required:["t", "n", "det"]};
const GCOURS = {type:"object", properties:{n:{type:"string"}, a:{type:"string"}, dur:{type:"integer"}, lang:{type:"string"}, disc:{type:"string"}, d:{type:"string"},
  termes:{type:"array", items:{type:"object", properties:{terme:{type:"string"}, fr:{type:"string"}}, required:["terme", "fr"]}},
  roles:{type:"object", properties:{attaquant:{type:"string"}, partenaire:{type:"string"}}}, miroir:{type:"boolean"}, ch:{type:"array", items:GFICHE}}, required:["n", "a", "dur", "ch"]};
/* Fiches extraites : chaque ligne cite les phrases dites (identifiants « L12 ») d'où elle vient.
   Format volontairement plat (une liste de lignes par fiche, rubrique en étiquette, identifiants en simple texte) :
   un format de réponse trop imbriqué peut faire échouer Google. */
const GRUB = ["etape", "vu", "idee", "pos", "ctrl", "grip", "appui", "err", "react", "next", "instr", "test"];
const GC3 = {type:"object", properties:{n:{type:"string"}, a:{type:"string"}, lang:{type:"string"}, disc:{type:"string"}, d:{type:"string"}, roles:{type:"string"}, miroir:{type:"boolean"},
  termes:{type:"array", items:{type:"object", properties:{terme:{type:"string"}, fr:{type:"string"}}, required:["terme", "fr"]}},
  ch:{type:"array", items:{type:"object", properties:{t:{type:"integer"}, n:{type:"string"}, chap:{type:"string"},
    l:{type:"array", items:{type:"object", properties:{r:{type:"string", enum:GRUB}, texte:{type:"string"}, ids:{type:"string"}, s:{type:"integer"}}, required:["r", "texte"]}}}, required:["t", "n", "l"]}}}, required:["n", "ch"]};
const GC3TXT = `Réponds uniquement avec un objet JSON, sans rien autour, de cette forme :
{"n":"titre","a":"instructeur","lang":"anglais","disc":"no-gi","d":"…","roles":"attaquant : …, partenaire : …","miroir":false,"termes":[{"terme":"knee cut","fr":"passage en coupe du genou"}],
 "ch":[{"t":125,"n":"nom de la fiche","chap":"…","l":[{"r":"etape","texte":"…","ids":"L12 L13"},{"r":"vu","texte":"…","ids":"","s":131},{"r":"err","texte":"…","ids":"L15"}]}]}`;
/* Lignes plates → fiches à rubriques (étapes et détails « det », listes, objectif…) */
function gFrom3(o){ if (!o || !Array.isArray(o.ch)) return null; const ids = x => String(Array.isArray(x) ? x.join(" ") : x || "").match(/L\d+/g) || [];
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
  return `Tu fais des fiches de révision à partir d'un cours vidéo de grappling (JJB, no-gi, lutte) pour l'app Kuzushi. ${vid ? `Tu as ${part ? "un passage de la vidéo" : "la vidéo"} et, plus bas, tout ce que dit l'instructeur${part ? " pendant ce passage" : ""}.` : `Tu as, plus bas, tout ce que dit l'instructeur${part ? " pendant un passage du cours" : ""}.`}${part ? ` Le passage va de ${a} s à ${b} s (${mmss(a)} à ${mmss(b)}) ; toutes les secondes comptent depuis le début de la vidéo entière.` : ""}
La parole de l'instructeur fait foi. Chaque phrase a un identifiant : « L12 [125] traduction ‹ texte d'origine › » (125 = seconde dans la vidéo).
Règles :
1. Chaque ligne de fiche reprend une ou plusieurs de ces phrases et cite leurs identifiants dans "ids", séparés par des espaces (« L12 L13 »). Reformule au plus court en gardant leurs mots (à l'impératif pour un geste), sans rien ajouter : aucun détail, aucune explication, aucune connaissance de JJB absente des phrases citées.
2. Seulement l'enseignement : pas l'introduction, la publicité, les anecdotes, les remerciements ni les généralités.
3. Sois exhaustif : chaque phrase d'enseignement se retrouve dans une fiche, une idée par ligne, dans l'ordre d'exécution. Rubrique de chaque ligne ("r") : "etape" les étapes et les détails ; "grip" les prises et contrôles ; "appui" les appuis et déplacements ; "ctrl" ce sur quoi il insiste ; "err" les erreurs ; "react" les réactions de l'adversaire ; "next" les enchaînements ; "instr" ses autres conseils ; "idee" l'objectif (une ligne) ; "pos" la position de départ (une ligne) ; "test" un point à tenter au sparring (une ligne).
4. Une fiche = une séquence enseignée d'un bloc (technique, situation, idée). "t" = seconde de début. Noms courts, tous différents. "chap" : le chapitre du cours. "l" : ses lignes.
5. Gauche et droite : exactement comme les dit l'instructeur.
6. En français, garde le terme anglais courant entre parenthèses. Vocabulaire : ${GLEX}.
${vid ? `7. Tu vois aussi la vidéo : tu peux ajouter une ligne "r": "vu" pour un détail que l'instructeur montre sans le dire, avec sa seconde "s" et "ids" vide, seulement s'il est net à l'image et utile pour refaire la technique (gauche et droite du point de vue de l'attaquant). Ces lignes seront revérifiées deux fois à l'aveugle : n'en mets aucune en cas de doute.
8. "roles" : qui est qui, décrit par la tenue. "miroir" : true si l'image est inversée par rapport à ce que dit l'instructeur.
` : `7. Pas de ligne "vu" : tu n'as pas la vidéo.
`}Champs du cours : "n" titre, "a" instructeur, "lang" langue parlée par l'instructeur (celle du texte d'origine ‹ ›), "disc" discipline (JJB gi, no-gi, lutte, judo…), "d" ce que le cours apprend en une ou deux phrases, "termes" les termes techniques employés avec leur sens en français, "ch" les fiches.${gCtx(J)}${free ? "\n\n" + GC3TXT : ""}

Phrases :
${gTrLines(J, a, b)}`; };
/* Le rapport brut : tout ce qui est dit (texte d'origine + français) et tout ce qui se voit, seconde par seconde. C'est la source. */
const GRAPPORT = {type:"object", properties:{lignes:{type:"array", items:{type:"object", properties:{s:{type:"integer"}, dit:{type:"string"}, fr:{type:"string"}, ens:{type:"boolean"}}, required:["s", "dit", "fr"]}},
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
Transcris la voix (la bande son), jamais les sous-titres ni les textes incrustés à l'image, même s'il y en a.
"lignes" : tout ce que dit l'instructeur à voix haute, phrase par phrase, dans l'ordre, sans rien résumer ni sauter : "s" la seconde (depuis le début de la vidéo entière), "dit" exactement ce qu'il dit, dans la langue où il le dit, "fr" sa traduction française fidèle (garde le terme anglais courant entre parenthèses), "ens" false si la phrase n'enseigne rien (introduction, publicité, anecdote, remerciements), sinon true.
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
  return fam === "b" ? [...GEM_MODELS.filter(m => m !== a), a] : fam === "lite" ? [...GEM_LITE, ...GEM_MODELS] : GEM_MODELS; }
async function gStart(input, schema, fam = "a", think = null){
  const job = gJob() || {}; let last;
  for (const model of [fam === "a" ? job.mods?.a || job.model : job.mods?.[fam], ...gModels(fam, job)].filter((m, i, a) => m && a.indexOf(m) === i)) {
    try { const j = await gFetch(GEM_URL, {method:"POST", body:JSON.stringify({model, input, background:true, store:true, ...(schema ? {response_format:{type:"text", mime_type:"application/json", schema}} : {}), ...(think ? {generation_config:{thinking_level:think}} : {})})});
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
const TSLICE = 600, VSLICE = 600;
const PROC = [({start_offset:a, end_offset:b, fps}) => ({type:"static", start_offset:a + "s", end_offset:b + "s", ...(fps ? {fps} : {})}), ({start_offset:a, end_offset:b}) => ({type:"static", start_offset:a + "s", end_offset:b + "s"}),
  p => ({type:"static", ...p}), ({fps, ...p}) => ({type:"static", ...p})];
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
/* Lance une demande. o.clip : un passage ; o.video:false : texte seul ; o.fam : famille de modèles ; o.res : image en haute
   qualité ; o.think : réflexion poussée. Ce que Google refuse (découpage, qualité, réflexion) est retiré, puis on réessaie. */
async function gLaunch(key, text, schema, o = {}){
  const {clip = null, fam = "a", video = true, res = false, think = null} = o;
  for (;;) {
    let J = gJob(); const mode = J.proc || 0, no = J.noopt || {}; let input;
    if (video) { const vp = await gVideo(gSay), part = res && !no.res ? {...vp, resolution:res === true ? "high" : res} : vp;
      input = [clip && mode < PROC.length ? {...part, processing:PROC[mode](clip)} : part, {type:"text", text:clip && mode >= PROC.length ? text + gRange(clip.start_offset, clip.end_offset) : text}]; }
    else input = [{type:"text", text}];
    try { const r = await gStart(input, schema, fam, think && !no[fam + "T"] ? think : null); J = gJob(); J.req[key] = {id:r.id, st:"run", at:Date.now()}; gSave(J);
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
  fb:[{video:false, fam:"b", think:"high"}, {video:false, fam:"b"}, {video:false, fam:"b", free:true}, {video:false, fam:"a", free:true}]};
const gEsl = (J, k) => (J.eN || 1) > 1 ? [k * ESLICE, Math.min(J.dur, (k + 1) * ESLICE)] : [0, 1e9];
function gNext(J, key, why){ const m = /^(f[ab])\d+$/.exec(key); if (!m || !J.fm) return false; const n = (J.fm[key] || 0) + 1; if (n >= GEM_EX[m[1]].length) return false;
  J.fm[key] = n; J.req[key] = {st:"wait", at:Date.now() + 2000, why}; return true; }
function gSay(m){ gState.msg = m; gTick(); }
const gDue = q => !q || (q.st === "wait" && Date.now() > q.at);
const gFin = (J, k) => ["done", "err"].includes(J.req?.[k]?.st);
const gOk = (J, k) => J.req?.[k]?.st === "done";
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
/* true : confirmée ; false : démentie ; null : rien de comparable */
function gCmp(l, O){
  const W = gToks(l.dit); if (!W.length || !O?.length) return null;
  const near = O.filter(x => Math.abs(x.s - l.s) <= 30 && gCjk(x.dit) === gCjk(l.dit)); if (!near.length) return null;
  const S = new Set(near.flatMap(x => gToks(x.dit))), S8 = new Set(near.filter(x => Math.abs(x.s - l.s) <= 8).flatMap(x => gToks(x.dit)));
  if (W.some(w => GOPP[w] && !S.has(w) && S8.has(GOPP[w]))) return false;
  return W.filter(w => S.has(w)).length / W.length >= (W.length < 3 ? 1 : .6); }
const gSl = (J, k) => J.dur ? {start_offset:k * TSLICE, end_offset:Math.min(J.dur, (k + 1) * TSLICE)} : null;
/* Les phrases encore douteuses d'une tranche : pas (encore) confirmées par l'autre transcription */
function gPending(J, k){ const A = J.tx.a[k], B = J.tx.b[k], base = A?.length ? A : B; if (!base?.length) return []; const O = A?.length ? B : null;
  return base.filter(l => gToks(l.dit).length && gCmp(l, O) !== true); }
/* Verdict par phrase : confirmée par une autre transcription (« ok »), démentie (« no »), ou non recoupée (« na ») */
function gSlice(J, k){ const A = J.tx.a[k], B = J.tx.b[k], X = J.tx.x[k], base = A?.length ? A : B || [], O = [A?.length ? B : null, X].filter(o => o?.length);
  const L = base.map(l => { const v = O.map(o => gCmp(l, o)); return {...l, st:!gToks(l.dit).length ? "no" : v.includes(true) ? "ok" : v.includes(false) ? "no" : "na"}; });
  const ok = L.filter(l => l.st === "ok").length, no = L.filter(l => l.st === "no" && gToks(l.dit).length).length, guard = ok + no >= 5 && ok < (ok + no) * .4;
  (J.tst ||= {})[k] = {a:A?.length || 0, b:B?.length || 0, x:X?.length || 0, ok, no, guard, cjk:[A, B, X].map(T => T?.length ? Math.round(T.filter(x => gCjk(x.dit)).length / T.length * 100) : null)};
  return guard ? L.map(l => l.st === "no" && gToks(l.dit).length ? {...l, st:"na"} : l) : L; }
const gCitable = J => (J.tr || []).filter(x => x.st !== "no" && x.ens);
const gTrLines = (J, a = 0, b = 1e9) => gCitable(J).filter(x => x.s >= a && x.s < b).map(x => `${x.id} [${x.s}] ${x.fr}${x.dit && x.dit !== x.fr ? ` ‹ ${x.dit} ›` : ""}`).join("\n").slice(0, 150000);
/* ---------- Les fiches : extraites de ce qui est dit, contrôlées par le code ---------- */
const GWS = new Set("avec dans pour sous vers entre comme mais plus tres bien donc puis quand cette leur leurs elle elles ils nous vous sont etre avoir fait faire tout tous toute toutes votre notre aussi alors encore ainsi chaque".split(" "));
const gWords = t => String(t || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/\([^)]*\)/g, " ").split(/[^a-z0-9]+/).filter(w => w.length >= 4 && !GWS.has(w)).map(w => w.slice(0, 5));
/* Une ligne est valable si elle cite des phrases citables et en reprend au moins la moitié des mots */
function gCite(it, T){
  const L = (Array.isArray(it?.ids) ? it.ids : []).map(id => T[id]).filter(x => x && x.st !== "no" && x.ens); if (!L.length || !String(it.texte || "").trim()) return null;
  const W = gWords(it.texte), S = new Set(L.flatMap(x => gWords(x.fr)));
  if (W.length && W.filter(w => S.has(w)).length / W.length < .5) return null;
  return {s:Math.min(...L.map(x => x.s)), na:L.some(x => x.st === "na"), ids:L.map(x => x.id)};
}
const GLS = ["ctrl", "grip", "appui", "err", "react", "next", "instr"], GL1 = ["idee", "pos", "test"];
const gArr = x => Array.isArray(x) ? x : x ? [x] : [];
function gAssemble(J){
  /* Les passages extraits, mis bout à bout ; le cours (titre, instructeur…) vient du premier */
  const T = Object.fromEntries((J.tr || []).map(x => [x.id, x])), K = Object.keys(J.fa || {}).map(Number).sort((a, b) => a - b), fa = J.fa[K[0]], dur = J.dur || +fa.dur || 0, items = [], names = new Set();
  const fbIds = Object.fromEntries(K.map(k => [k, J.fb?.[k] ? new Set(gArr(J.fb[k].ch).flatMap(f => gArr(f.det).flatMap(d => Array.isArray(d?.ids) ? d.ids : []))) : null]));
  const termes = [...new Map(K.flatMap(k => gArr(J.fa[k].termes)).filter(x => x?.terme).map(x => [String(x.terme).toLowerCase(), x])).values()];
  let dropped = 0;
  const ch = K.flatMap(k => gArr(J.fa[k].ch).map(f => ({...f, _k:k}))).map((f, fi) => {
    const [ea, eb] = gEsl(J, f._k), fbI = fbIds[f._k];
    const det = [], doute = [], retire = [], seen = new Set(), dup = t => { const k = gWords(t).join(" ") || t; if (seen.has(k)) return true; seen.add(k); return false; };
    gArr(f.det).forEach(d => { const tx = String(d?.texte || "").trim().slice(0, 300); if (!tx || dup(tx)) return;
      if (d.source === "vu") { const s = Number.isFinite(+d.seconde) ? Math.round(+d.seconde) : null;
        if (s == null || s < Math.max(0, ea - 5) || s > Math.min(eb + 5, dur ? dur + 2 : 1e9)) retire.push([tx, s, "seconde hors de la vidéo"]); else { doute.push([tx, s, "vu"]); items.push({fi, s, texte:tx}); } return; }
      const c = gCite(d, T); if (!c) { retire.push([tx, null, "ne reprend aucune phrase dite"]); return; }
      if (fbI && !c.ids.some(id => fbI.has(id))) { retire.push([tx, c.s, "retenue par une seule des deux extractions"]); return; }
      det.push([tx, c.s]); }); /* phrase « non recoupée » (pas de seconde écoute comparable) : gardée, la ligne Fiabilité le dit */
    const g = {t:Number.isFinite(+f.t) ? Math.max(0, Math.round(+f.t)) : 0, n:String(f.n || "").trim().slice(0, 80) || "Fiche", ...(f.chap ? {chap:String(f.chap).slice(0, 60)} : {})};
    GLS.forEach(fl => { const A = gArr(f[fl]).filter(it => { const tx = String(it?.texte || "").trim(); if (!tx) return false; if (gCite(it, T)) return true; retire.push([tx.slice(0, 300), null, "ne reprend aucune phrase dite"]); return false; }).map(it => String(it.texte).trim());
      if (A.length) g[fl] = A; });
    GL1.forEach(fl => { const it = f[fl], tx = String(it?.texte || "").trim(); if (!tx) return; if (gCite(it, T)) g[fl] = tx; else retire.push([tx.slice(0, 300), null, "ne reprend aucune phrase dite"]); });
    if (!det.length && !doute.length) { dropped++; return null; } /* rien d'enseigné qui tienne : la fiche ne sert à rien */
    const first = Math.min(...[...det, ...doute].map(d => d[1]).filter(Number.isFinite)); if (Number.isFinite(first) && first < g.t) g.t = Math.max(0, first - 2);
    while (names.has(g.n)) g.n += " (suite)"; names.add(g.n);
    return {...g, det, ...(doute.length ? {doute} : {}), ...(retire.length ? {retire} : {}), _fi:fi};
  }).filter(Boolean);
  if (!ch.length) return {err:"vide"};
  const r = courseParse(JSON.stringify({kuzushi:"cours", n:String(fa.n || J.meta?.title || "Cours"), a:fa.a, dur:dur || undefined, lang:fa.lang, disc:fa.disc, d:fa.d, termes, ch:ch.map(({_fi, ...c}) => c)}));
  if (!r || r.err) return {err:r?.err || "réponse illisible"};
  /* Les détails visibles à revérifier, rattachés à leur fiche (dans l'ordre final) */
  const course = {...r.course, dur:dur || r.course.dur}, idx = ch.map(c => course.ch.findIndex(x => x.n === c.n));
  const its = items.map((x, j) => ({...x, fi:idx[ch.findIndex(c => c._fi === x.fi)], id:"u" + j})).filter(x => x.fi >= 0);
  const sl = s => Math.min(Math.floor(s / VSLICE), Math.floor(Math.max(0, course.dur - 1) / VSLICE));
  return {course, chk:{items:its.map(x => ({...x, k:sl(x.s)})), vS:[...new Set(its.map(x => sl(x.s)))].sort((a, b) => a - b), qs:{}, ans:{}, V:{}, dropped}};
}
const gRoles = J => typeof J.roles === "string" ? J.roles : J.roles?.attaquant ? `attaquant = ${J.roles.attaquant}${J.roles.partenaire ? `, partenaire = ${J.roles.partenaire}` : ""}` : "";
const gClip = (J, A) => { const dur = J.draft.dur || 1e9, a = Math.max(0, Math.min(...A.map(x => x.s)) - 6), b = Math.min(dur, Math.max(...A.map(x => x.s)) + 6); return {start_offset:a, end_offset:Math.max(b, a + 2)}; };
/* Ce que Google renvoie pour une transcription, gardé seulement dans le passage demandé */
function gLines(o, a, b){ let L = (o?.lignes || []).filter(x => Number.isFinite(+x.s));
  if (a > 0 && b < 1e8 && L.length) { const inR = L.filter(x => +x.s >= a - 2 && +x.s <= b + 2).length, rel = L.filter(x => +x.s >= 0 && +x.s <= b - a + 2).length;
    if (inR < L.length * .5 && rel >= L.length * .8) L = L.map(x => ({...x, s:+x.s + a})); }
  return L.filter(x => +x.s >= a - 2 && +x.s <= b + 2).map(x => ({s:Math.round(+x.s), dit:String(x.dit || "").slice(0, 600), fr:String(x.fr || "").slice(0, 600), ...(x.ens === false ? {ens:false} : {})})); }
/* ---------- La boucle ---------- */
async function gRun(){
  if (gState.busy || !gJob()) return; gState.busy = true; gState.err = null;
  try {
    let J = gJob(); J.req ||= {}; J.t0 ||= Date.now(); /* Réessayer après des fiches ratées : extraction refaite de zéro (la double écoute est gardée) */
    if (J.tr && !J.draft && (J.req.fa || Object.keys(J.req).some(k => /^f[ab]\d/.test(k) && J.req[k].st === "err") && Object.keys(J.req).filter(k => /^fa\d/.test(k)).every(k => gFin(J, k)))) {
      Object.keys(J.req).filter(k => /^f[ab]\d*$/.test(k)).forEach(k => delete J.req[k]); delete J.fa; delete J.fb; delete J.fm; delete J.eN; }
    /* Analyse commencée avec une version d'avant : publiée, elle est close telle quelle ; sinon elle repart avec la nouvelle méthode
       (l'envoi du fichier à Google est gardé) */
    if (J.pv !== 3) {
      if (J.published) { gAbort(); toast("L'analyse précédente est close : ses fiches restent. « Refaire l'analyse » sur le cours applique la nouvelle vérification.", null, null, 8000); return; }
      const keep = ["url", "yt", "fid", "name", "size", "at", "reid", "up", "fileUri", "mime", "fileAt", "dur", "probed", "meta", "mods", "model", "t0"];
      J = {...Object.fromEntries(keep.filter(k => J[k] !== undefined).map(k => [k, J[k]])), pv:3, req:{}};
    }
    gSave(J);
    if (J.fid && !J.fileUri) await gVideo(gSay);
    if (!J.dur && !gJob().probed) { gSay("Mesure de la durée de la vidéo…"); const d = await gProbeDur(gJob()); gSave({...gJob(), dur:d || null, probed:true, ...(gJob().fid && !gJob().meta ? {meta:{title:gJob().name || ""}} : {})}); }
    for (;;) {
      J = gJob(); if (!J) return;
      /* 1. Écoute, deux fois, puis départage */
      if (!J.tN) { gSave({...J, tN:J.dur ? Math.ceil(J.dur / TSLICE) : 1, tx:{a:{}, b:{}, x:{}, ok:{}}}); continue; }
      if (!J.tr) {
        for (let k = 0; k < J.tN; k++) { const sl = gSl(J, k), a = sl?.start_offset || 0, b = sl?.end_offset || 0;
          if (gDue(J.req["ta" + k])) { gSay(`Écoute du cours (${k + 1} sur ${J.tN})…`); await gLaunch("ta" + k, gPromptR(a, b), GRAPPORT, {clip:sl}); await gWaitMs(1200); J = gJob(); }
          if (gDue(J.req["tb" + k])) { gSay(`Seconde écoute (${k + 1} sur ${J.tN})…`); await gLaunch("tb" + k, gPromptR(a, b), GRAPPORT, {clip:sl, fam:"lite"}); await gWaitMs(1200); J = gJob(); }
          if (gFin(J, "ta" + k) && gFin(J, "tb" + k) && !J.tx.ok[k]) { const P_ = gPending(J, k);
            if (!P_.length || gFin(J, "x" + k)) { J.tx.ok[k] = 1; gSave(J); }
            else if (gDue(J.req["x" + k])) { const c = sl && {start_offset:Math.max(a, Math.min(...P_.map(l => l.s)) - 5), end_offset:Math.min(b, Math.max(...P_.map(l => l.s)) + 20)};
              gSay(`Départage des passages douteux (${k + 1} sur ${J.tN})…`); await gLaunch("x" + k, gPromptR(c?.start_offset || 0, c?.end_offset || 0), GRAPPORT, {clip:c, fam:"b"}); await gWaitMs(1200); J = gJob(); } } }
        if (Array.from({length:J.tN}, (_, k) => k).every(k => J.tx.ok[k])) {
          const tr = Array.from({length:J.tN}, (_, k) => gSlice(J, k)).flat().sort((p, q) => p.s - q.s).map((l, i) => ({id:"L" + i, s:l.s, dit:l.dit, fr:l.fr, ens:l.ens !== false, st:l.st}));
          const {tx, ...rest} = J; gSave({...rest, tr, trN:{ok:tr.filter(x => x.st === "ok").length, all:tr.length}}); continue; }
      }
      /* 2. Les fiches, extraites deux fois */
      if (J.tr && !J.draft) {
        if (clOn() && !J.noCl && gCitable(J).length) {
          if (J.byCl) { const d = gAssemble(J); if (d.err) { gNoCl(J, d.err === "vide" ? "aucune de ses lignes n'a passé les contrôles" : "réponse illisible"); continue; }
            const {fa, fb, ...rest} = J; gSave({...rest, draft:d.course, chk:d.chk, x2:false, exd:[[0, "claude", "", 0, 0, ""]]}); continue; }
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
          const exd = eK.map(k => [gEsl(J, k)[0], J.req["fa" + k]?.st, J.req["fb" + k]?.st, J.fm?.["fa" + k] || 0, J.fm?.["fb" + k] || 0, String(J.req["fa" + k]?.msg || J.req["fb" + k]?.msg || "").slice(0, 200)]);
          const {fa, fb, ...rest} = J; gSave({...rest, draft:d.course, chk:d.chk, x2:eK.every(k => fb[k] || !fa[k]), exd}); continue; }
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
        if (blind && gDue(J.req.c)) { gSay("Relecture critique…"); await gLaunch("c", gPromptC(gBuild(J, false).map(f => ({n:f.n, pos:f.pos, det:f.det.map(d => d[0]), grip:f.grip, appui:f.appui, next:f.next})), roles), GC, {video:false, think:"high"}); continue; }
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
        if (r?.status !== "completed") { const info = r ? JSON.stringify(Object.fromEntries(Object.entries(r).filter(([k]) => !/^(id|steps|outputs?|input|model|status|created|updated|response_format|role)$/.test(k)))) : "";
          const why = `Google : ${r?.status || "sans réponse"}${r?.error?.message ? " — " + String(r.error.message).slice(0, 200) : info && info !== "{}" ? " — " + info.slice(0, 300) : ""}`;
          if (!gNext(J, key, why)) J.req[key] = {st:"err", msg:why}; gSave(J); continue; }
        const o = gJson(gText(r)), k = +key.replace(/^\D+/, ""); let ok = !!o;
        if (/^t[ab]\d|^x\d/.test(key) && o && J.tx) { const sl = gSl(J, k), a = sl ? sl.start_offset : -1e9, b = sl ? sl.end_offset : 1e9;
          J.tx[key[0] === "x" ? "x" : key[1]][k] = gLines(o, a, b);
          if (key[1] === "a") { const sh = (o.lignes || []).length && J.tx.a[k]?.length && Math.abs((J.tx.a[k][0].s) - +o.lignes[0].s) > 5 ? a : 0;
            J.rvu = [...(J.rvu || []), ...(o.vu || []).filter(x => Number.isFinite(+x.s)).map(x => ({s:Math.round(+x.s + sh), texte:String(x.texte || "").slice(0, 400)})).filter(x => x.s >= a - 2 && x.s <= b + 2)]; } }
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
      if (moved) continue;
      gSay(gStatus(J)); await gWaitMs(3000);
    }
  } catch (e) { gState.err = e.message || "Erreur inattendue."; gState.code = e.code; }
  finally { gState.busy = false; gTick(); }
}
async function gPublish(){
  const J = gJob();
  const c = {...J.draft, id:J.reid || J.fid || J.draft.id, chk:1, ...(J.byCl ? {by:"claude"} : {}), raw:!!J.tr?.length, lang:(J.draft.lang || "vidéo") + ", analyse Gemini", ...(J.yt ? {src:"youtube", yt:J.yt, url:`https://www.youtube.com/watch?v=${J.yt}`} : {src:"file"})};
  if (J.tr?.length) await VDB.put(c.id, {rap:{lignes:J.tr.map(({id, ens, ...x}) => x), vu:(J.rvu || []).sort((a, b) => a.s - b.s)}, gemini:J.draft, at:today()}, "raw").catch(() => {});
  const stay = state.tab === "ecole" && state.sub === "analyse";
  gSave({...gJob(), published:true, cid:c.id, pubCh:JSON.stringify(c.ch)});
  vSync(); courseSave(c, VIDEOS.find(v => v.id === c.id)); if (stay) render();
  toast(`${c.ch.length} fiches prêtes : tu peux déjà réviser. La vérification continue.`, "Voir", () => go("ecole", "video:" + c.id), 7000);
}
/* Les fiches finales : les détails visibles confirmés deux fois rejoignent les étapes, les autres partent en bas de la fiche
   (« retiré par la vérification »), ce qui n'a pas pu être vérifié reste « à vérifier ». Puis la relecture critique. */
function gBuild(J, withCrit){
  const C = J.chk, mir = gMirror(J), nDet = J.draft.ch.reduce((s, f) => s + f.det.length, 0);
  const crit = withCrit && C.crit && C.crit.length <= Math.max(3, nDet * .15) ? C.crit : [];
  const why = v => v.v === "cote" ? "gauche et droite inversés à l'image" : v.v === "invisible" ? "pas visible à ce moment" : v.r || "démenti en revoyant le passage";
  return J.draft.ch.map((f, fi) => {
    const g = {...f, det:[...f.det]}, doute = [...(f.doute || [])], retire = [...(f.retire || [])];
    C.items.filter(x => x.fi === fi).forEach(x => { const v = C.V[x.id]; if (!v) return; const i = doute.findIndex(d => d[0] === x.texte && d[1] === x.s); if (i < 0) return; doute.splice(i, 1);
      if (v.v === "ok" || v.v === "cote" && mir) g.det.push([x.texte, x.s, "vu"]); else retire.push([x.texte, x.s, why(v)]); });
    const cut = t => crit.find(c => c.fiche === f.n && c.texte.trim() === String(t).trim());
    g.det = g.det.filter(d => { const c = cut(d[0]); if (c) retire.push([d[0], d[1], "relecture : " + c.raison]); return !c; });
    GLS.forEach(fl => { if (!g[fl]) return; g[fl] = g[fl].filter(t => { const c = cut(t); if (c) retire.push([t, null, "relecture : " + c.raison]); return !c; }); if (!g[fl].length) delete g[fl]; });
    GL1.forEach(fl => { const c = g[fl] && cut(g[fl]); if (c) { retire.push([g[fl], null, "relecture : " + c.raison]); delete g[fl]; } });
    g.det.sort((a, b) => a[1] - b[1]);
    if (doute.length) g.doute = doute; else delete g.doute;
    if (retire.length) g.retire = retire.slice(0, 40); else delete g.retire;
    return g;
  });
}
/* Vidéo retournée en miroir : Gemini l'a vu, ou la plupart des écarts ne sont que gauche/droite inversés */
function gMirror(J){ if (J.miroir) return true; const V = Object.values(J.chk?.V || {}), co = V.filter(v => v.v === "cote").length, fa = V.filter(v => v.v === "faux").length; return co >= 3 && co >= 2 * fa; }
function gFinish(){
  const J = gJob(), v = vidOf(J.cid), ch = gBuild(J, true);
  const n = a => ch.reduce((s, f) => s + (f[a]?.length || 0), 0), vu = ch.reduce((s, f) => s + f.det.filter(d => d[2] === "vu").length, 0);
  const rel = {tr:[J.trN?.ok || 0, J.trN?.all || 0], x2:!!J.x2, vu:[vu, J.chk.items.length], det:n("det"), ret:n("retire"), open:n("doute"), by:J.byCl ? "claude" : "gemini", ...(J.clErr ? {clErr:J.clErr} : {}), diag:{t:J.tst || {}, e:J.exd || []}};
  gErrsAdd(ch.flatMap(f => (f.retire || []).filter(r => !/pas visible|hors de la vidéo|une seule/.test(r[2])).map(r => ({t:String(r[0]).slice(0, 160), r:r[2]}))));
  gSave(null); gState.busy = false;
  if (v) { const {local, over, chk, ...base} = v; courseSave({...base, rel, ch:JSON.stringify(v.ch) === J.pubCh ? ch : v.ch}, v); }
  if (state.tab === "ecole" && state.sub === "analyse") go("ecole", v ? "video:" + v.id : null);
  toast(`Vérification terminée : ${rel.det} ligne${rel.det > 1 ? "s" : ""} confirmée${rel.det > 1 ? "s" : ""}, ${rel.ret} retirée${rel.ret > 1 ? "s" : ""}${rel.open ? `, ${rel.open} non confirmée${rel.open > 1 ? "s" : ""}` : ""}.`, null, null, 7000);
}
/* L'analyse abandonnée : le cours déjà publié n'est plus marqué « vérification en cours » */
function gAbort(){ const J = gJob(), v = J?.cid && vidOf(J.cid); if (v?.chk) { const {local, over, chk, ...base} = v; courseSave(base); } gSave(null); }
/* ---------- Ce que l'écran montre, en direct ---------- */
const gAgo = t => { const s = Math.max(0, Math.round((Date.now() - t) / 1000)); return s < 60 ? `${s} s` : `${Math.floor(s / 60)} min ${String(s % 60).padStart(2, "0")} s`; };
const gHour = t => new Date(t).toLocaleTimeString("fr-FR", {hour:"2-digit", minute:"2-digit"});
function gSteps(J){
  const st = k => J.req?.[k]?.st, R = n => Array.from({length:n || 0}, (_, k) => k), keys = (p, L) => (L || []).map(k => p + k);
  const group = K => ({n:K.length, done:K.filter(k => st(k) === "done").length, err:K.filter(k => st(k) === "err").length, day:K.map(k => J.req?.[k]).filter(q => q?.st === "wait" && q.day).map(q => q.at).sort()[0], at:K.map(k => J.req?.[k]?.at).filter(t => t && t <= Date.now()).sort()[0]});
  const step = (n, K, on, cnt = true) => { const G = group(K), s = !on || !G.n ? "todo" : G.done + G.err === G.n ? (G.err === G.n ? "err" : "done") : "run";
    return {n:n + (cnt && G.n > 1 ? ` (${G.done} sur ${G.n})` : ""), s, since:G.at, day:s === "run" ? G.day : null}; };
  const C = J.chk, out = [], tK = R(J.tN).flatMap(k => ["ta" + k, "tb" + k]), xK = R(J.tN).filter(k => J.req?.["x" + k]).map(k => "x" + k);
  if (J.fid) { const u = J.up, pc = u ? Math.floor(u.off / u.size * 100) : 0;
    out.push({n:J.fileUri ? "Vidéo envoyée à Google" : u?.done ? "Google prépare la vidéo" : `Envoi de la vidéo à Google · ${pc} %`, s:J.fileUri ? "done" : "run", since:u?.done ? J.prep || u.last : u?.t0, up:!J.fileUri && u && !u.done ? u : null}); }
  const ears = J.tr ? {n:"Écoute du cours, deux fois", s:"done"} : step("Écoute du cours, deux fois", tK, true, false);
  if (!J.tr && ears.s !== "todo") { const d = group(tK).done; ears.n += ` (${d} sur ${tK.length})`; }
  out.push(ears);
  if (xK.length || J.tr && J.trN && J.trN.ok < J.trN.all) out.push(J.tr ? {n:"Départage des phrases douteuses", s:"done"} : step("Départage des phrases douteuses", xK, true));
  const q = J.req?.cl;
  if (q || clOn() && !J.noCl && !J.draft) out.push({n:J.byCl || J.draft && !J.noCl ? "Claude a fait les fiches (ton abonnement)" : J.noCl ? "Claude n'a pas pu faire les fiches" : "Claude fait les fiches (ton abonnement)",
    s:J.byCl || J.draft && !J.noCl ? "done" : J.noCl ? "err" : q ? "run" : "todo", since:q?.st === "run" ? q.at : null, why:J.noCl ? J.clErr : null, note:q?.st === "run" ? (q.run === "in_progress" ? "Claude est au travail sur GitHub" : q.run === "queued" ? "en file d'attente chez GitHub" : "demande envoyée à GitHub") : null});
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
    out.push(step("Relecture critique", ["c"], !!J.req?.c));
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
async function ghApi(path, {raw = false, ok404 = false, ...opt} = {}){
  const c = clCfg(); let r;
  try { r = await tfetch(`https://api.github.com/repos/${c.repo}${path ? "/" + path : ""}`, {...opt, cache:"no-store", headers:{Authorization:`Bearer ${c.token}`, Accept:raw ? "application/vnd.github.raw+json" : "application/vnd.github+json", "X-GitHub-Api-Version":"2022-11-28", ...(opt.body ? {"Content-Type":"application/json"} : {})}}, 30000); }
  catch { throw new GemErr("GitHub ne répond pas (connexion ?).", "ghnet"); }
  if (r.status === 404 && ok404) return null;
  if (r.status === 401) throw new GemErr("GitHub refuse la clé : elle est fausse ou expirée. Profil › Claude pour les fiches.", "ghkey");
  if (r.status === 403 || r.status === 404) throw new GemErr(`GitHub refuse l'accès au dépôt ${c.repo} : vérifie son nom, et les droits de la clé (Contents en lecture et écriture, Actions en lecture).`, "ghkey");
  if (!r.ok) { const m = (await r.json().catch(() => null))?.message; throw new GemErr(`GitHub a répondu ${r.status}${m ? " : " + String(m).slice(0, 160) : ""}.`, "ghnet"); }
  return raw ? r.text() : r.json().catch(() => null);
}
/* Ce que reçoit Claude : les phrases citables, les notes « vu » de Gemini, le carnet d'erreurs, le lexique */
const gDemande = (J, jid) => ({kuzushi:"demande", v:1, id:jid, titre:J.meta?.title || J.name || "", source:J.yt ? `https://www.youtube.com/watch?v=${J.yt}` : "fichier vidéo", duree:J.dur || null,
  lignes:gCitable(J).map(({id, s, dit, fr, st}) => ({id, s, dit, fr, ...(st === "na" ? {non_recoupee:true} : {})})), vu:(J.rvu || []).map(x => ({s:x.s, texte:x.texte})), carnet:gErrs(), lexique:GLEX});
function gNoCl(J, why){ J = {...gJob()}; J.noCl = 1; J.clErr = why; if (J.req.cl) J.req.cl = {...J.req.cl, st:"err", msg:why}; gSave(J); }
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
    const run = (runs?.workflow_runs || []).find(r => String(r.head_commit?.message || "").includes(q.jid) || String(r.display_title || "").includes(q.jid));
    J = gJob(); J.req.cl = {...J.req.cl, runChk:Date.now(), run:run ? run.status : "attente"}; gSave(J);
    if (run?.status === "completed" && run.conclusion !== "success" && Date.now() - Date.parse(run.updated_at || 0) > 60000) return gNoCl(J, `l'action GitHub a échoué (${run.conclusion})`);
  }
  if (Date.now() - q.at > 90 * 60e3) return gNoCl(gJob(), "pas de réponse de Claude en 1 h 30");
}
const clState = {msg:""};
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
    <div class="card"><div class="field"><label for="cl-repo">Dépôt privé</label><input class="input" id="cl-repo" value="${esc(c.repo || "Nabbou91/kuzushi-fiches")}" autocomplete="off" autocapitalize="off" spellcheck="false"></div>
      <div class="field" style="margin-top:10px"><label for="cl-tok">Clé GitHub, limitée à ce dépôt</label><input class="input" id="cl-tok" value="${esc(c.token || "")}" placeholder="github_pat_…" autocomplete="off" autocapitalize="off" spellcheck="false"></div>
      <button class="btn block" style="margin-top:12px" data-act="cl-cfg-save">Enregistrer et vérifier</button>${c.token ? `<button class="btn block line" style="margin-top:8px" data-act="cl-cfg-del">Retirer</button>` : ""}
      ${clState.msg ? `<p class="small cl-st" style="margin:10px 0 0">${esc(clState.msg)}</p>` : ""}</div>
    <p class="small">La clé reste sur ce téléphone : jamais dans les sauvegardes ni les partages. Sans elle, Gemini fait les fiches seul.</p>`;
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
      <ol class="ga-steps">${S.map(x => `<li class="${x.s}"><span class="ga-ic">${ic[x.s]}</span><span>${esc(x.n)}${x.up ? `<small>${upTxt(x.up)}</small><span class="ga-up"><i style="width:${(x.up.off / x.up.size * 100).toFixed(1)}%"></i></span>` : x.s === "run" && x.since ? `<small>${x.note ? esc(x.note) + " · " : ""}depuis <b data-since="${x.since}">${gAgo(x.since)}</b>${x.day ? ` · quota du jour atteint chez Google, reprise vers ${gHour(x.day)}` : ""}</small>` : x.day ? `<small>quota du jour atteint chez Google, reprise vers ${gHour(x.day)}</small>` : x.s === "err" ? `<small>${x.why ? esc(x.why) + " : Gemini prend le relais" : "n'a pas abouti"}</small>` : ""}</span></li>`).join("")}</ol>
      ${gState.err ? `<p class="ga-err">${esc(gState.err)}</p><button class="btn block" data-act="g-retry">Réessayer</button>${gState.code === "key" ? `<button class="btn block sec" style="margin-top:8px" data-act="go" data-tab="profil" data-sub="gemini">Vérifier ma clé</button>` : ""}${/^gh/.test(gState.code || "") ? `<button class="btn block sec" style="margin-top:8px" data-act="go" data-tab="profil" data-sub="fiches-claude">Vérifier la clé GitHub</button><button class="btn block line" style="margin-top:8px" data-act="g-nocl">Faire les fiches avec Gemini cette fois</button>` : ""}`
        : `<p class="small ga-last">${J.fid && !J.fileUri ? "Garde l'app ouverte pendant l'envoi : l'iPhone met en pause un envoi en arrière-plan. S'il est coupé, il reprend où il s'était arrêté." : J.last ? `Dernière nouvelle de Google : il y a ${gAgo(J.last)}` : "En attente de la première réponse de Google"}</p>${J.published ? `<button class="btn block" data-act="go" data-tab="ecole" data-sub="video:${esc(J.cid)}">Voir les fiches</button>` : ""}${J.draft && !J.skip ? `<button class="btn block line" style="margin-top:8px" data-act="g-skip">${J.published ? "Arrêter la vérification" : "Garder les fiches sans les vérifier"}</button>` : ""}`}
      <button class="linkbtn" style="margin-top:10px" data-act="g-abort">Abandonner l'analyse</button></div>
    <p class="small">Les demandes tournent chez Google, même app fermée : tu peux partir. En revenant, l'app récupère ce qui est fini et lance la suite. La parole de l'instructeur fait foi : chaque ligne de fiche reprend une phrase qu'il dit, entendue pareil par deux écoutes indépendantes et retenue par deux extractions. Un détail seulement visible n'est gardé que si deux vérifications à l'aveugle le confirment. Ce qui ne passe pas est retiré (en bas de la fiche, si tu es curieux). Si le quota gratuit du jour est atteint, la suite repart après 9 h, à la prochaine ouverture de l'app.</p>`;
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
