/* ============================== UN LIEN YOUTUBE → UN COURS ==============================
   Gemini (Google) regarde la vidéo à partir de son lien : rien n'est téléchargé. Gratuit avec une clé personnelle
   (Google AI Studio, sans carte), dans la limite de 8 h de vidéo YouTube par jour.
   1. Passe complète : le son et une image par seconde → les fiches, avec leurs secondes, l'incertain dans « doute ».
   2. Vérification de près : chaque séquence revue seule, 3 images par seconde, pour corriger les secondes et écarter
      ce qui n'est pas visible ni dit. Si le quota du jour est atteint, les fiches de la passe 1 sont gardées.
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
  termes:{type:"array", items:{type:"object", properties:{terme:{type:"string"}, fr:{type:"string"}}, required:["terme", "fr"]}}, ch:{type:"array", items:GFICHE}}, required:["n", "a", "dur", "ch"]};
/* Le rapport brut : tout ce qui est dit (texte d'origine + français) et tout ce qui se voit, seconde par seconde. C'est la source. */
const GRAPPORT = {type:"object", properties:{lignes:{type:"array", items:{type:"object", properties:{s:{type:"integer"}, dit:{type:"string"}, fr:{type:"string"}}, required:["s", "dit", "fr"]}},
  vu:{type:"array", items:{type:"object", properties:{s:{type:"integer"}, texte:{type:"string"}}, required:["s", "texte"]}}}, required:["lignes", "vu"]};
const GRULES = `Règles :
1. Ne rien inventer. Une fiche ne contient que ce que l'instructeur dit, ou ce que les images montrent sans ambiguïté. Aucun détail biomécanique, grip, réaction ou enchaînement absent du cours.
2. Chaque détail indique sa source : "dit" (l'instructeur le dit) ou "vu" (seulement visible à l'image, sans ambiguïté). Ce qui est incertain va dans "doute", jamais ailleurs, toujours avec la seconde.
3. En français, fidèle au sens. Garde le terme anglais courant entre parenthèses : « crochet sous l'aisselle (underhook) ».
4. Une fiche = une séquence enseignée d'un bloc (technique, situation, idée). "t" = seconde de début dans la vidéo. Fiches dans l'ordre, noms tous différents, courts. "chap" : le chapitre du cours (même nom pour les fiches d'un même chapitre).
5. "det" : étapes et détails, chacun avec la seconde où il est dit ou montré. Phrases courtes, à l'impératif pour un geste. "grip" : prises et contrôles ; "appui" : appuis, déplacements, transferts de poids ; seulement s'ils sont dits ou clairement montrés.
6. N'écris pas les rubriques vides. "test" : un seul point concret à tenter au prochain sparring, tiré de ce que dit l'instructeur.
Toutes les secondes comptent depuis le début de la vidéo entière.`;
const gPrompt1 = () => `Tu regardes un cours vidéo de grappling (JJB, no-gi, lutte) pour en faire des fiches de révision dans l'app Kuzushi. Écoute l'instructeur et regarde les démonstrations.
${GRULES}
Champs du cours : "n" titre, "a" instructeur, "dur" durée en secondes, "lang" langue parlée, "disc" discipline (JJB gi, no-gi, lutte, judo…), "d" ce que le cours apprend en une ou deux phrases, "termes" les termes techniques employés avec leur sens en français, "ch" les fiches.`;
const gPromptR = (a, b) => `Tu transcris un passage d'un cours vidéo de grappling, de ${a} s à ${b} s, pour garder la source exacte du cours.
"lignes" : tout ce que dit l'instructeur, phrase par phrase, dans l'ordre, sans rien résumer ni sauter : "s" la seconde (depuis le début de la vidéo entière), "dit" le texte dans la langue d'origine, "fr" sa traduction française fidèle (garde le terme anglais courant entre parenthèses).
"vu" : ce que montrent les images et que l'instructeur ne dit pas (position des mains, des pieds, des hanches, changements de position), seulement ce qui est visible sans ambiguïté, avec la seconde.
N'invente rien. Si un mot est inaudible, écris [inaudible].`;
const gPrompt2 = f => `Voici la fiche que tu as écrite pour ce passage de la vidéo (le passage seul t'est montré, image par image). Revois-le attentivement.
Corrige les secondes des détails pour qu'elles tombent sur le moment exact. Retire ce que le passage ne montre pas et que l'instructeur ne dit pas. Ce qui reste incertain passe dans "doute". N'ajoute que ce que tu vois ou entends clairement.
${GRULES}
Fiche : ${JSON.stringify(f)}
Rends la fiche corrigée, au même format, avec le même nom ("n") et la même seconde de début ("t").`;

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
  if (r.status === 429) throw new GemErr("Quota gratuit du jour atteint chez Google. Réessaie demain : ce qui est fait est gardé.", "quota");
  if (r.status === 404) throw new GemErr(msg || "Modèle introuvable.", "model");
  throw new GemErr(msg ? `Google a répondu : ${msg.slice(0, 200)}` : `Erreur ${r.status} chez Google.`, "http");
}
const gText = j => { if (!j) return ""; if (typeof j.output_text === "string") return j.output_text;
  const st = (j.steps || []).filter(s => s.type === "model_output").flatMap(s => s.content || []).filter(c => c.type === "text").map(c => c.text).join("");
  return st || j.candidates?.[0]?.content?.parts?.map(p => p.text || "").join("") || ""; };
async function gStart(input, schema){
  const job = gJob() || {}; let last;
  for (const model of [job.model, ...GEM_MODELS].filter((m, i, a) => m && a.indexOf(m) === i)) {
    try { const j = await gFetch(GEM_URL, {method:"POST", body:JSON.stringify({model, input, background:true, store:true, response_format:{type:"text", mime_type:"application/json", schema}})});
      gSave({...gJob(), model}); return j; }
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
async function gUpload(blob, name, say){
  const mime = blob.type || "video/mp4", H_ = {"x-goog-api-key":gemKey()};
  let r; try { r = await fetch(GUP, {method:"POST", headers:{...H_, "X-Goog-Upload-Protocol":"resumable", "X-Goog-Upload-Command":"start", "X-Goog-Upload-Header-Content-Length":String(blob.size), "X-Goog-Upload-Header-Content-Type":mime, "Content-Type":"application/json"}, body:JSON.stringify({file:{display_name:name.slice(0, 120)}})}); }
  catch { throw new GemErr("L'envoi du fichier vers Google est bloqué depuis ce navigateur. Utilise l'autre chemin : « Préparer pour Google AI Studio ».", "upload"); }
  if (!r.ok) { if (r.status === 400 || r.status === 401 || r.status === 403) throw new GemErr("La clé Gemini est refusée. Vérifie-la dans Profil › Clé Gemini.", "key"); throw new GemErr(`Google refuse le fichier (erreur ${r.status}).`, "upload"); }
  const url = r.headers.get("x-goog-upload-url"); if (!url) throw new GemErr("Google n'a pas donné d'adresse d'envoi (bloqué par le navigateur). Utilise « Préparer pour Google AI Studio ».", "upload");
  const CH = window.GCHUNK || 8 * 1024 * 1024; let off = 0, res = null;
  while (off < blob.size) {
    const end = Math.min(blob.size, off + CH), last = end >= blob.size;
    let tries = 0;
    for (;;) { try { res = await fetch(url, {method:"POST", headers:{"X-Goog-Upload-Offset":String(off), "X-Goog-Upload-Command":last ? "upload, finalize" : "upload"}, body:blob.slice(off, end)}); if (res.ok) break; } catch {}
      if (++tries >= 3) throw new GemErr("L'envoi s'est coupé. Réessaie sur une bonne connexion (wifi).", "net"); await new Promise(ok => setTimeout(ok, 2000 * tries)); }
    off = end; say(`Envoi de la vidéo à Google : ${Math.round(off / blob.size * 100)} % (${mb(off)} sur ${mb(blob.size)}).`);
  }
  let f = (await res.json().catch(() => null))?.file; if (!f?.uri) throw new GemErr("Google n'a pas confirmé la réception du fichier.", "upload");
  for (let n = 0; f.state && f.state !== "ACTIVE" && n < 200; n++) { if (f.state === "FAILED") throw new GemErr("Google n'a pas pu lire ce fichier vidéo (format ?). Essaie un MP4.", "fail");
    say("Google prépare la vidéo…"); await new Promise(ok => setTimeout(ok, 4000)); f = await gFetch(GFILES + f.name); }
  return {uri:f.uri, mime:f.mimeType || mime};
}
/* La vidéo telle que Gemini la reçoit : lien YouTube, ou fichier envoyé (renvoyé s'il a plus de 46 h) */
async function gVideo(say){
  let J = gJob(); if (J.yt) return {type:"video", uri:J.url};
  if (!J.fileUri || Date.now() - (J.fileAt || 0) > 46 * 3600e3) {
    const blob = await vBlob(J.fid); if (!blob) throw new GemErr("Le fichier vidéo n'est plus sur ce téléphone. Recommence l'ajout du cours.", "fail");
    const f = await gUpload(blob, J.name || "cours", say); J = {...gJob(), fileUri:f.uri, mime:f.mime, fileAt:Date.now()}; gSave(J);
  }
  return {type:"video", uri:J.fileUri, mime_type:J.mime || "video/mp4"};
}
const gPause = () => new Promise(ok => setTimeout(ok, 4000)); /* le niveau gratuit limite le nombre de demandes par minute */
/* Une demande, reprise si l'app a été fermée pendant qu'elle tournait chez Google */
async function gAsk(slot, input, schema, onTick){
  let j = gJob()[slot] ? await gFetch(`${GEM_URL}/${encodeURIComponent(gJob()[slot])}`).catch(() => null) : null;
  if (!j) { j = await gStart(input, schema); gSave({...gJob(), [slot]:j.id}); }
  const t = await gWait(j, onTick); gSave({...gJob(), [slot]:null}); return gJson(t);
}

/* ---------- Le travail, étape par étape, repris s'il a été coupé ----------
   1. (fichier) envoi · 2. fiches · 3. rapport brut, par tranches de 30 min · 4. vérification de près · 5. publication */
const gState = {busy:false, msg:"", err:null};
const RSLICE = 1800;
async function gRun(){
  if (gState.busy) return; if (!gJob()) return; gState.busy = true; gState.err = null;
  const say = m => { gState.msg = m; if (state.sub === "analyse") render(); };
  try {
    let J = gJob();
    if (!J.draft) {
      const vp = await gVideo(say);
      say("Gemini regarde la vidéo et écoute l'instructeur. Compte 1 à 5 minutes : tu peux laisser l'app ouverte en fond.");
      const o = await gAsk("iid", [vp, {type:"text", text:gPrompt1()}], GCOURS, () => say(gState.msg));
      const r = o && courseParse(JSON.stringify({...o, kuzushi:"cours"}));
      if (!r || r.err) throw new GemErr("La réponse de Gemini n'a pas pu être lue" + (r?.err ? ` : ${r.err}` : "."), "parse");
      gSave({...gJob(), draft:r.course, i:0, ri:0, rap:{lignes:[], vu:[]}});
    }
    /* Rapport brut : ce qui est dit et ce qui se voit, tranche par tranche, sans résumé */
    J = gJob();
    while (!J.skipR && J.ri * RSLICE < J.draft.dur) {
      const a = J.ri * RSLICE, b = Math.min(J.draft.dur, a + RSLICE), nb = Math.ceil(J.draft.dur / RSLICE);
      say(`Rapport mot à mot : tranche ${J.ri + 1} sur ${nb} (${mmss(a)} à ${mmss(b)}).`);
      try { const vp = await gVideo(say);
        const o = await gAsk("rid", [{...vp, processing:{type:"static", fps:1, start_offset:a, end_offset:b}}, {type:"text", text:gPromptR(a, b)}], GRAPPORT);
        J = gJob(); if (o) { const ok = x => Number.isFinite(+x.s) && +x.s >= a - 2 && +x.s <= b + 2;
          J.rap.lignes.push(...(o.lignes || []).filter(ok).map(x => ({s:Math.round(+x.s), dit:String(x.dit || "").slice(0, 600), fr:String(x.fr || "").slice(0, 600)})));
          J.rap.vu.push(...(o.vu || []).filter(ok).map(x => ({s:Math.round(+x.s), texte:String(x.texte || "").slice(0, 400)}))); }
      } catch (e) { if (e.code === "quota") { J = {...gJob(), skipR:true, skip:true, note:"Quota du jour atteint : rapport incomplet, fiches de la première passe gardées."}; gSave(J); break; } if (e.code !== "fail" && e.code !== "parse") throw e; J = gJob(); }
      J.ri++; gSave(J); if (J.ri * RSLICE < J.draft.dur) await gPause();
    }
    /* Vérification de près, séquence par séquence, 3 images par seconde */
    J = gJob();
    while (!J.skip && J.i < J.draft.ch.length) {
      const c = J.draft.ch[J.i], end = J.draft.ch[J.i + 1]?.t ?? J.draft.dur;
      say(`Vérification de près : fiche ${J.i + 1} sur ${J.draft.ch.length}, « ${c.n} ».`);
      await gPause();
      try { const vp = await gVideo(say);
        const o = await gAsk("vid", [{...vp, processing:{type:"static", fps:3, start_offset:Math.max(0, c.t), end_offset:Math.max(c.t + 5, end)}}, {type:"text", text:gPrompt2(c)}], GFICHE);
        const r = o && courseParse(JSON.stringify({kuzushi:"cours", n:"x", dur:J.draft.dur, ch:[{...o, t:c.t, n:c.n}]}));
        J = gJob(); if (r && !r.err) { J.draft.ch[J.i] = {...r.course.ch[0], t:c.t, n:c.n, ...(c.chap && !r.course.ch[0].chap ? {chap:c.chap} : {})}; J.draft.checked = (J.draft.checked || 0) + 1; }
      } catch (e) { if (e.code === "quota") { J = {...gJob(), skip:true, note:"Vérification de près arrêtée : quota du jour atteint. Les fiches de la première passe sont gardées."}; gSave(J); break; } if (e.code !== "fail" && e.code !== "parse") throw e; J = gJob(); }
      J.i++; gSave(J);
    }
    /* Publication : le cours, et à part, le rapport brut (la source, pour Claude et pour revenir au texte) */
    J = gJob();
    const c = {...J.draft, id:J.fid || J.draft.id, raw:!!J.rap?.lignes?.length, lang:(J.draft.lang || "vidéo") + ", analyse Gemini",
      ...(J.yt ? {src:"youtube", yt:J.yt, url:`https://www.youtube.com/watch?v=${J.yt}`} : {src:"file"})};
    if (J.rap?.lignes?.length) await VDB.put(c.id, {rap:J.rap, gemini:J.draft, at:today()}, "raw").catch(() => {});
    gSave(null); gState.busy = false; coursePublish(c);
    toast(`${c.ch.length} fiches prêtes${J.note ? ". " + J.note : J.draft.checked ? `, ${J.draft.checked} vérifiées de près` : ""}.`, null, null, 6000);
    return;
  } catch (e) { gState.err = e.message || "Erreur inattendue."; gState.code = e.code; }
  gState.busy = false; if (state.sub === "analyse") render();
}
function gNew(url){
  const id = ytId(url); if (!id) return "Ce n'est pas un lien de vidéo YouTube (youtube.com/watch?v=… ou youtu.be/…). Pour Bilibili : télécharge la vidéo et choisis le fichier juste en dessous.";
  if (!gemKey()) return "Ajoute d'abord ta clé Gemini gratuite (une fois) : Profil › Clé Gemini.";
  if (gJob()) return "Une analyse est déjà en cours : attends qu'elle finisse ou abandonne-la (onglet École).";
  gSave({url:`https://www.youtube.com/watch?v=${id}`, yt:id, at:Date.now()}); closeSheet(); go("ecole", "analyse"); gRun(); return null;
}
/* Un fichier choisi sur le téléphone : gardé ici (lecture hors ligne), envoyé à Google pour l'analyse */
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
function renderAnalyse(){
  const J = gJob(), B = backTo("ecole", "École");
  if (!J) { view().innerHTML = B + H("Aucune analyse en cours", "Colle un lien YouTube dans Mes vidéos › Ajouter un cours."); return; }
  if (!gState.busy && !gState.err) gRun();
  const n = J.draft?.ch.length || 0, nb = J.draft ? Math.ceil(J.draft.dur / RSLICE) : 1, pct = !J.draft ? .12 : .25 + .3 * Math.min(1, (J.ri || 0) / nb) + .45 * (J.i || 0) / Math.max(1, n);
  view().innerHTML = B + H("Analyse du cours", J.draft ? esc(J.draft.n) : J.yt ? "Vidéo YouTube" : esc(J.name || "Fichier vidéo")) + `
    <div class="card ga">${J.yt ? `<img class="ga-th" src="https://i.ytimg.com/vi/${esc(J.yt)}/hqdefault.jpg" alt="" onerror="this.remove()">` : ""}
      <div class="ga-bar"><i style="transform:scaleX(${gState.err ? 0 : pct})"></i></div>
      ${gState.err ? `<p class="ga-err">${esc(gState.err)}</p><button class="btn block" data-act="g-retry">Réessayer</button>${gState.code === "key" ? `<button class="btn block sec" style="margin-top:8px" data-act="go" data-tab="profil" data-sub="gemini">Vérifier ma clé</button>` : ""}`
        : `<p class="ga-msg">${esc(gState.msg || "Préparation…")}</p>${J.draft && !J.skip ? `<button class="btn block line" data-act="g-skip">Garder les fiches sans vérifier de près</button>` : ""}`}
      <button class="linkbtn" style="margin-top:10px" data-act="g-abort">Abandonner l'analyse</button></div>
    <p class="small">Tout se passe chez Google : tu peux fermer l'app, l'analyse reprend à la réouverture. Les points incertains resteront marqués « à vérifier » dans les fiches.</p>`;
}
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
