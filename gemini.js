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
5. Fiches détaillées : une fiche doit permettre de refaire la technique sans revoir la vidéo. "det" = toutes les étapes et tous les détails donnés, dans l'ordre d'exécution, un par ligne, chacun avec sa seconde : placement des mains, des pieds, des genoux, des hanches, de la tête, direction et angle, timing, pression, ce qu'on regarde ou ce qu'on sent. Phrases courtes, à l'impératif pour un geste. Ne résume pas : un détail donné par l'instructeur = une ligne (souvent 8 à 20 lignes par fiche). "grip" : prises et contrôles ; "appui" : appuis, déplacements, transferts de poids ; "ctrl" : les points sur lesquels l'instructeur insiste ; seulement s'ils sont dits ou clairement montrés.
6. N'écris pas les rubriques vides. "test" : un seul point concret à tenter au prochain sparring, tiré de ce que dit l'instructeur.
Toutes les secondes comptent depuis le début de la vidéo entière.`;
const gPrompt1 = () => `Tu regardes un cours vidéo de grappling (JJB, no-gi, lutte) pour en faire des fiches de révision dans l'app Kuzushi. Écoute l'instructeur et regarde les démonstrations.
${GRULES}
Champs du cours : "n" titre, "a" instructeur, "dur" durée en secondes, "lang" langue parlée, "disc" discipline (JJB gi, no-gi, lutte, judo…), "d" ce que le cours apprend en une ou deux phrases, "termes" les termes techniques employés avec leur sens en français, "ch" les fiches.`;
const gPromptR = (a, b) => `Tu transcris un passage d'un cours vidéo de grappling, de ${a} s à ${b} s, pour garder la source exacte du cours.
"lignes" : tout ce que dit l'instructeur, phrase par phrase, dans l'ordre, sans rien résumer ni sauter : "s" la seconde (depuis le début de la vidéo entière), "dit" le texte dans la langue d'origine, "fr" sa traduction française fidèle (garde le terme anglais courant entre parenthèses).
"vu" : ce que montrent les images et que l'instructeur ne dit pas (position des mains, des pieds, des hanches, changements de position), seulement ce qui est visible sans ambiguïté, avec la seconde.
N'invente rien. Si un mot est inaudible, écris [inaudible].`;
const gPromptV = (a, b, F) => `Voici les fiches que tu as écrites pour le passage de ${a} s à ${b} s de la vidéo. Revois ce passage attentivement, image par image.
Pour chaque fiche : corrige les secondes des détails pour qu'elles tombent sur le moment exact, retire ce que le passage ne montre pas et que l'instructeur ne dit pas, passe dans "doute" ce qui reste incertain. N'ajoute que ce que tu vois ou entends clairement. Garde exactement le même nom ("n") et la même seconde de début ("t") pour chaque fiche.
${GRULES}
Fiches : ${JSON.stringify(F)}`;
const GVERIF = {type:"object", properties:{ch:{type:"array", items:GFICHE}}, required:["ch"]};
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
   Tout ce qui peut partir tout de suite part tout de suite, en parallèle, en arrière-plan chez Google :
   les fiches (vidéo entière) et la source mot à mot (par tranches de 30 min). Ces demandes continuent même app fermée.
   Quand les fiches sont là, la vérification de près part à son tour (par tranches de 10 min). L'app n'a besoin d'être
   ouverte qu'un instant entre deux vagues : à chaque ouverture, elle relève ce qui est fini et lance la suite.
   Découpage d'un passage : d'abord avec images serrées, puis sans, puis par simple consigne si Google refuse. */
const RSLICE = 1800, VSLICE = 600, RONE = 2400;
const PROC = [p => ({type:"static", ...p}), ({fps, ...p}) => ({type:"static", ...p}), ({fps, start_offset, end_offset}) => ({type:"static", start_offset:start_offset + "s", end_offset:end_offset + "s"})];
const gState = {busy:false, msg:"", err:null, ready:{}};
const gWaitMs = ms => new Promise(ok => setTimeout(ok, ms));
/* Durée avant les fiches, pour lancer la source en même temps : fichier lu sur place, ou lecteur YouTube caché */
async function gProbeDur(J){
  if (J.fid) { const b = await vBlob(J.fid); if (!b) return null; const vd = document.createElement("video"); vd.preload = "metadata"; vd.muted = true; vd.src = URL.createObjectURL(b);
    const d = await new Promise(ok => { vd.onloadedmetadata = () => ok(vd.duration); vd.onerror = () => ok(null); setTimeout(() => ok(null), 8000); }); URL.revokeObjectURL(vd.src); return Number.isFinite(d) && d > 0 ? Math.round(d) : null; }
  if (J.yt) { try { const YT = await Promise.race([ytLoad(), gWaitMs(8000).then(() => null)]); if (!YT) return null; const box = document.createElement("div"); box.style.cssText = "position:fixed;left:-9999px;width:2px;height:2px"; const h = document.createElement("div"); box.appendChild(h); document.body.appendChild(box);
    const d = await new Promise(ok => { const pl = new YT.Player(h, {videoId:J.yt, width:2, height:2, playerVars:{playsinline:1, mute:1, controls:0}, events:{onReady(){ ok(pl.getDuration()); }, onError(){ ok(null); }}}); setTimeout(() => ok(null), 10000); }); box.remove(); return d > 0 ? Math.round(d) : null; } catch { return null; } }
  return null;
}
/* Lance une demande. Avec un passage : essaie les façons de découper que Google accepte, et retient la bonne. */
async function gLaunch(key, text, schema, clip){
  for (;;) {
    let J = gJob(); const vp = await gVideo(gSay), mode = J.proc || 0;
    const part = clip && mode < PROC.length ? {...vp, processing:PROC[mode](clip)} : vp, txt = clip && mode >= PROC.length ? text + gRange(clip.start_offset, clip.end_offset) : text;
    try { const r = await gStart([part, {type:"text", text:txt}], schema); J = gJob(); J.req[key] = {id:r.id, st:"run", at:Date.now()}; gSave(J);
      if (r.status && !["in_progress", "requires_continuation"].includes(r.status)) gState.ready[key] = r; /* déjà fini : pas besoin de redemander */
      return; }
    catch (e) {
      if (e.code === "proc" && clip && mode < PROC.length) { gSave({...gJob(), proc:mode + 1}); continue; }
      J = gJob(); const q = J.req[key] || {};
      if (e.code === "quota") { J.req[key] = {st:"wait", at:Date.now() + 45000, n:(q.n || 0) + 1}; if (J.req[key].n > 6) J.req[key] = {st:"err", msg:"quota du jour atteint"}; gSave(J); return; }
      if (e.code === "key" || e.code === "net" || e.code === "upload") throw e;
      J.req[key] = {st:"err", msg:e.message}; gSave(J); return;
    }
  }
}
function gSay(m){ gState.msg = m; gTick(); }
async function gRun(){
  if (gState.busy || !gJob()) return; gState.busy = true; gState.err = null;
  try {
    let J = gJob(); J.req ||= {}; J.t0 ||= Date.now(); if (J.req.main?.st === "err") delete J.req.main;
    /* Analyse commencée avec la 2.37.1 : ses fiches sont gardées, seule la suite repart */
    if (J.draft && !J.req.main) { J.req.main = {st:"done"}; J.rap ||= {lignes:[], vu:[]}; delete J.proc; } gSave(J);
    if (J.fid && !J.fileUri) await gVideo(gSay);
    if (!J.dur && !gJob().probed) { gSay("Mesure de la durée de la vidéo…"); const d = await gProbeDur(gJob()); gSave({...gJob(), dur:d || null, probed:true}); }
    for (;;) {
      J = gJob(); if (!J) return;
      const dur = J.dur || J.draft?.dur;
      /* 1re vague : fiches + source mot à mot */
      if (!J.req.main) { gSay("Envoi de la demande à Gemini…"); await gLaunch("main", gPrompt1(), GCOURS); continue; }
      if (dur && !J.rN) { const n = dur <= RONE ? 1 : Math.ceil(dur / RSLICE); gSave({...gJob(), rN:n, rap:gJob().rap || {lignes:[], vu:[]}}); continue; }
      for (let k = 0; J.rN && k < J.rN; k++) { const q = J.req["r" + k];
        if (!q || (q.st === "wait" && Date.now() > q.at)) { const a = J.rN === 1 ? 0 : k * RSLICE, b = J.rN === 1 ? dur : Math.min(dur, a + RSLICE); gSay(`Lancement de la source mot à mot (${k + 1} sur ${J.rN})…`);
          await gLaunch("r" + k, gPromptR(a, b), GRAPPORT, J.rN === 1 ? null : {start_offset:a, end_offset:b}); await gWaitMs(1500); J = gJob(); } }
      /* 2e vague : vérification de près, quand les fiches sont là */
      if (J.draft && !J.skip && !J.vN) { const n = Math.ceil(J.draft.dur / VSLICE); gSave({...gJob(), vN:n}); continue; }
      for (let k = 0; J.draft && !J.skip && J.vN && k < J.vN; k++) { const q = J.req["v" + k], a = k * VSLICE, b = Math.min(J.draft.dur, a + VSLICE), F = J.draft.ch.filter(c => c.t >= a && c.t < b);
        if (!F.length) { if (!q) { J.req["v" + k] = {st:"done"}; gSave(J); } continue; }
        if ((J.proc || 0) >= PROC.length) { if (!q) { J.req["v" + k] = {st:"err", msg:"découpage refusé par Google"}; gSave(J); } continue; }
        if (!q || (q.st === "wait" && Date.now() > q.at)) { gSay(`Lancement de la vérification de près (${k + 1} sur ${J.vN})…`); await gLaunch("v" + k, gPromptV(a, b, F), GVERIF, {start_offset:a, end_offset:b, fps:2}); await gWaitMs(1500); J = gJob(); } }
      /* Relève de tout ce qui tourne chez Google */
      const run = Object.entries(J.req).filter(([, q]) => q.st === "run");
      for (const [key, q] of run) {
        let r = gState.ready[key]; delete gState.ready[key];
        if (!r) try { r = await gFetch(`${GEM_URL}/${encodeURIComponent(q.id)}`); } catch (e) { if (e.code === "key") throw e;
          /* Google ne retrouve plus la demande (ou réseau) : après 5 essais, la partie est notée comme ratée */
          J = gJob(); const f = (J.req[key].fails || 0) + 1; J.req[key] = f >= 5 ? {st:"err", msg:e.message} : {...J.req[key], fails:f}; gSave(J); continue; }
        J = gJob(); J.last = Date.now();
        if (["in_progress", "requires_continuation"].includes(r?.status)) { gSave(J); continue; }
        if (r?.status !== "completed") { J.req[key] = {st:"err", msg:"Google n'a pas pu traiter cette partie"}; gSave(J); continue; }
        const o = gJson(gText(r));
        if (key === "main") { const c = o && courseParse(JSON.stringify({...o, kuzushi:"cours"}));
          if (!c || c.err) { J.req.main = {st:"err", msg:"réponse illisible"}; gSave(J); throw new GemErr("La réponse de Gemini pour les fiches n'a pas pu être lue. Réessaie.", "parse"); }
          J.draft = {...c.course, dur:J.dur || c.course.dur}; }
        else if (key[0] === "r" && o) { const k = +key.slice(1), a = J.rN === 1 ? -1e9 : k * RSLICE - 2, b = J.rN === 1 ? 1e9 : (k + 1) * RSLICE + 2, ok = x => Number.isFinite(+x.s) && +x.s >= a && +x.s <= b;
          J.rap ||= {lignes:[], vu:[]};
          J.rap.lignes.push(...(o.lignes || []).filter(ok).map(x => ({s:Math.round(+x.s), dit:String(x.dit || "").slice(0, 600), fr:String(x.fr || "").slice(0, 600)})));
          J.rap.vu.push(...(o.vu || []).filter(ok).map(x => ({s:Math.round(+x.s), texte:String(x.texte || "").slice(0, 400)}))); }
        else if (key[0] === "v" && o?.ch && J.draft) { o.ch.forEach(f => { const i = J.draft.ch.findIndex(c => c.n === f.n); if (i < 0) return; const old = J.draft.ch[i];
            const r2 = courseParse(JSON.stringify({kuzushi:"cours", n:"x", dur:J.draft.dur, ch:[{...f, t:old.t, n:old.n}]}));
            if (r2 && !r2.err) { J.draft.ch[i] = {...r2.course.ch[0], t:old.t, n:old.n, ...(old.chap && !r2.course.ch[0].chap ? {chap:old.chap} : {})}; J.draft.checked = (J.draft.checked || 0) + 1; } }); }
        J.req[key] = {st:"done", at:Date.now()}; gSave(J);
      }
      J = gJob();
      if (J.req.main?.st === "err") throw new GemErr(`Les fiches n'ont pas pu être faites (${J.req.main.msg}). Réessaie.`, "fail");
      const fin = k => ["done", "err"].includes(J.req[k]?.st), rKeys = ["main", ...Array.from({length:J.rN || 0}, (_, k) => "r" + k)], vKeys = J.skip ? [] : Array.from({length:J.vN || 0}, (_, k) => "v" + k);
      /* Fiches et source prêtes : le cours est publié tout de suite, on peut réviser pendant la vérification de près */
      if (!J.published && J.draft && J.rN && rKeys.every(fin)) { await gPublish(); continue; }
      if (J.published && (J.skip || J.vN) && vKeys.every(fin)) return gFinish();
      gSay(gStatus(J)); await gWaitMs(3000);
    }
  } catch (e) { gState.err = e.message || "Erreur inattendue."; gState.code = e.code; }
  finally { gState.busy = false; gTick(); }
}
async function gPublish(){
  const J = gJob();
  const c = {...J.draft, id:J.reid || J.fid || J.draft.id, raw:!!J.rap?.lignes?.length, lang:(J.draft.lang || "vidéo") + ", analyse Gemini", ...(J.yt ? {src:"youtube", yt:J.yt, url:`https://www.youtube.com/watch?v=${J.yt}`} : {src:"file"})};
  if (J.rap?.lignes?.length) await VDB.put(c.id, {rap:{lignes:J.rap.lignes.sort((a, b) => a.s - b.s), vu:J.rap.vu.sort((a, b) => a.s - b.s)}, gemini:J.draft, at:today()}, "raw").catch(() => {});
  const stay = state.tab === "ecole" && state.sub === "analyse";
  gSave({...gJob(), published:true, cid:c.id, pubCh:JSON.stringify(c.ch)});
  vSync(); courseSave(c, VIDEOS.find(v => v.id === c.id)); if (stay) render();
  toast(`${c.ch.length} fiches prêtes : tu peux déjà réviser. La vérification de près continue.`, "Voir", () => go("ecole", "video:" + c.id), 7000);
}
/* Vérification terminée : les fiches vérifiées remplacent celles de la première passe, sauf si tu les as corrigées entre-temps */
function gFinish(){
  const J = gJob(), v = vidOf(J.cid), errs = Object.values(J.req).filter(q => q.st === "err").length;
  gSave(null); gState.busy = false;
  if (v && J.draft.checked && JSON.stringify(v.ch) === J.pubCh) { const {local, over, ...base} = v; courseSave({...base, ch:J.draft.ch}, v); }
  if (state.tab === "ecole" && state.sub === "analyse") go("ecole", v ? "video:" + v.id : null);
  toast(J.draft.checked ? `${J.draft.checked} fiche${J.draft.checked > 1 ? "s" : ""} vérifiée${J.draft.checked > 1 ? "s" : ""} de près${errs ? `, ${errs} partie${errs > 1 ? "s" : ""} sans vérification (quota ou refus de Google)` : ""}.` : "Analyse terminée.", null, null, 6000);
}
/* ---------- Ce que l'écran montre, en direct ---------- */
const gAgo = t => { const s = Math.max(0, Math.round((Date.now() - t) / 1000)); return s < 60 ? `${s} s` : `${Math.floor(s / 60)} min ${String(s % 60).padStart(2, "0")} s`; };
function gSteps(J){
  const st = k => J.req?.[k]?.st, group = (p, n) => { const L = Array.from({length:n || 0}, (_, k) => st(p + k)); return {n:n || 0, done:L.filter(x => x === "done").length, err:L.filter(x => x === "err").length}; };
  const R = group("r", J.rN), V = group("v", J.vN), out = [];
  if (J.fid) { const u = J.up, pc = u ? Math.floor(u.off / u.size * 100) : 0;
    out.push({n:J.fileUri ? "Vidéo envoyée à Google" : u?.done ? "Google prépare la vidéo" : `Envoi de la vidéo à Google · ${pc} %`, s:J.fileUri ? "done" : "run", since:u?.done ? J.prep || u.last : u?.t0, up:!J.fileUri && u && !u.done ? u : null}); }
  out.push({n:"Gemini regarde la vidéo et écrit les fiches", s:st("main") === "done" ? "done" : st("main") === "err" ? "err" : J.req?.main ? "run" : "todo", since:J.req?.main?.at});
  out.push({n:`Source mot à mot${R.n > 1 ? ` (${R.done} sur ${R.n})` : ""}`, s:!R.n ? "todo" : R.done + R.err === R.n ? (R.err === R.n ? "err" : "done") : "run", since:J.req?.r0?.at});
  out.push({n:J.published ? "Fiches publiées : tu peux réviser" : "Publication des fiches", s:J.published ? "done" : "todo"});
  if (!J.skip) out.push({n:`Vérification de près${V.n > 1 ? ` (${V.done} sur ${V.n})` : ""}`, s:!V.n ? "todo" : V.done + V.err === V.n ? (V.err === V.n ? "err" : "done") : "run", since:J.req?.v0?.at});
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
      <ol class="ga-steps">${S.map(x => `<li class="${x.s}"><span class="ga-ic">${ic[x.s]}</span><span>${esc(x.n)}${x.up ? `<small>${upTxt(x.up)}</small><span class="ga-up"><i style="width:${(x.up.off / x.up.size * 100).toFixed(1)}%"></i></span>` : x.s === "run" && x.since ? `<small>depuis <b data-since="${x.since}">${gAgo(x.since)}</b></small>` : x.s === "err" ? `<small>n'a pas abouti</small>` : ""}</span></li>`).join("")}</ol>
      ${gState.err ? `<p class="ga-err">${esc(gState.err)}</p><button class="btn block" data-act="g-retry">Réessayer</button>${gState.code === "key" ? `<button class="btn block sec" style="margin-top:8px" data-act="go" data-tab="profil" data-sub="gemini">Vérifier ma clé</button>` : ""}`
        : `<p class="small ga-last">${J.fid && !J.fileUri ? "Garde l'app ouverte pendant l'envoi : l'iPhone met en pause un envoi en arrière-plan. S'il est coupé, il reprend où il s'était arrêté." : J.last ? `Dernière nouvelle de Google : il y a ${gAgo(J.last)}` : "En attente de la première réponse de Google"}</p>${J.published ? `<button class="btn block" data-act="go" data-tab="ecole" data-sub="video:${esc(J.cid)}">Voir les fiches</button>` : ""}${J.draft && !J.skip ? `<button class="btn block line" style="margin-top:8px" data-act="g-skip">${J.published ? "Arrêter la vérification de près" : "Garder les fiches sans vérifier de près"}</button>` : ""}`}
      <button class="linkbtn" style="margin-top:10px" data-act="g-abort">Abandonner l'analyse</button></div>
    <p class="small">Les demandes tournent chez Google, même app fermée : tu peux partir. En revenant, l'app récupère ce qui est fini : les fiches sont publiées dès qu'elles sont prêtes, la vérification de près les met à jour ensuite. Les points incertains restent marqués « à vérifier ».</p>`;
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
