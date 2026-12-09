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
const GPOINT = {type:"object", properties:{texte:{type:"string"}, seconde:{type:"integer"}}, required:["texte", "seconde"]};
const GLIST = {type:"array", items:{type:"string"}};
const GFICHE = {type:"object", properties:{t:{type:"integer"}, n:{type:"string"}, pos:{type:"string"}, idee:{type:"string"}, det:{type:"array", items:GPOINT},
  ctrl:GLIST, err:GLIST, react:GLIST, next:GLIST, instr:GLIST, test:{type:"string"}, doute:{type:"array", items:GPOINT}}, required:["t", "n", "det"]};
const GCOURS = {type:"object", properties:{n:{type:"string"}, a:{type:"string"}, dur:{type:"integer"}, lang:{type:"string"}, d:{type:"string"}, ch:{type:"array", items:GFICHE}}, required:["n", "a", "dur", "ch"]};
const GRULES = `Règles :
1. Ne rien inventer. Une fiche ne contient que ce que l'instructeur dit, ou ce que les images montrent sans ambiguïté. Aucun détail biomécanique, grip, réaction ou enchaînement absent du cours.
2. Ce qui est incertain va dans "doute", jamais ailleurs : un détail vu seulement à l'image, une phrase mal comprise, un nom de technique dont tu n'es pas sûr. Toujours avec la seconde.
3. En français, fidèle au sens. Garde le terme anglais courant entre parenthèses : « crochet sous l'aisselle (underhook) ».
4. Une fiche = une séquence enseignée d'un bloc (technique, situation, idée). "t" = seconde de début dans la vidéo. Fiches dans l'ordre, noms tous différents, courts.
5. "det" : étapes et détails, chacun avec la seconde où il est dit ou montré. Phrases courtes, à l'impératif pour un geste.
6. N'écris pas les rubriques vides. "test" : un seul point concret à tenter au prochain sparring, tiré de ce que dit l'instructeur.
Toutes les secondes comptent depuis le début de la vidéo entière.`;
const gPrompt1 = () => `Tu regardes un cours vidéo de grappling (JJB, no-gi, lutte) pour en faire des fiches de révision dans l'app Kuzushi. Écoute l'instructeur et regarde les démonstrations.
${GRULES}
Champs du cours : "n" titre, "a" instructeur, "dur" durée en secondes, "lang" langue parlée, "d" ce que le cours apprend en une ou deux phrases, "ch" les fiches.`;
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

/* ---------- Le travail, étape par étape, repris s'il a été coupé ---------- */
const gState = {busy:false, msg:"", err:null};
async function gRun(){
  if (gState.busy) return; const job = gJob(); if (!job) return; gState.busy = true; gState.err = null;
  const say = m => { gState.msg = m; if (state.sub === "analyse") render(); };
  try {
    if (!job.draft) {
      say("Gemini regarde la vidéo et écoute l'instructeur. Compte 1 à 4 minutes : tu peux laisser l'app ouverte en fond.");
      let j = job.iid ? await gFetch(`${GEM_URL}/${encodeURIComponent(job.iid)}`) : null;
      if (!j) { j = await gStart([{type:"video", uri:job.url}, {type:"text", text:gPrompt1()}], GCOURS); gSave({...gJob(), iid:j.id}); }
      const o = gJson(await gWait(j, () => say(gState.msg)));
      const r = o && courseParse(JSON.stringify({...o, kuzushi:"cours"}));
      if (!r || r.err) throw new GemErr("La réponse de Gemini n'a pas pu être lue" + (r?.err ? ` : ${r.err}` : "."), "parse");
      gSave({...gJob(), draft:r.course, iid:null, i:0});
    }
    /* Vérification de près, séquence par séquence */
    let J = gJob();
    while (!J.skip && J.i < J.draft.ch.length) {
      const c = J.draft.ch[J.i], end = J.draft.ch[J.i + 1]?.t ?? J.draft.dur;
      say(`Vérification de près : fiche ${J.i + 1} sur ${J.draft.ch.length}, « ${c.n} ».`);
      try {
        let j = J.iid ? await gFetch(`${GEM_URL}/${encodeURIComponent(J.iid)}`) : null;
        if (!j) { const {doute, ...f} = c; j = await gStart([{type:"video", uri:J.url, processing:{type:"static", fps:3, start_offset:Math.max(0, c.t), end_offset:Math.max(c.t + 5, end)}}, {type:"text", text:gPrompt2({...f, doute})}], GFICHE); gSave({...gJob(), iid:j.id}); }
        const o = gJson(await gWait(j));
        const r = o && courseParse(JSON.stringify({kuzushi:"cours", n:"x", dur:J.draft.dur, ch:[{...o, t:c.t, n:c.n}]}));
        if (r && !r.err) { J = gJob(); J.draft.ch[J.i] = {...r.course.ch[0], t:c.t, n:c.n}; J.draft.checked = (J.draft.checked || 0) + 1; }
        else J = gJob();
      } catch (e) { if (e.code === "quota") { J = {...gJob(), skip:true, note:"Vérification de près arrêtée : quota du jour atteint. Les fiches de la première passe sont gardées."}; gSave(J); break; } if (e.code !== "fail" && e.code !== "parse") throw e; J = gJob(); }
      J.i++; J.iid = null; gSave(J);
      if (J.i < J.draft.ch.length) await new Promise(ok => setTimeout(ok, 4000)); /* le niveau gratuit limite le nombre de demandes par minute */
    }
    J = gJob(); const c = {...J.draft, src:"youtube", yt:J.yt, url:`https://www.youtube.com/watch?v=${J.yt}`, lang:(J.draft.lang || "vidéo YouTube") + ", analyse Gemini"};
    gSave(null); gState.busy = false; coursePublish(c);
    toast(`${c.ch.length} fiches prêtes${J.note ? ". " + J.note : J.draft.checked ? `, ${J.draft.checked} vérifiées de près` : ""}.`, null, null, 6000);
    return;
  } catch (e) { gState.err = e.message || "Erreur inattendue."; gState.code = e.code; }
  gState.busy = false; if (state.sub === "analyse") render();
}
function gNew(url){
  const id = ytId(url); if (!id) return "Ce n'est pas un lien de vidéo YouTube (youtube.com/watch?v=… ou youtu.be/…).";
  if (!gemKey()) return "Ajoute d'abord ta clé Gemini gratuite (une fois) : Profil › Clé Gemini.";
  if (gJob()) return "Une analyse est déjà en cours : attends qu'elle finisse ou abandonne-la (Mes vidéos).";
  gSave({url:`https://www.youtube.com/watch?v=${id}`, yt:id, at:Date.now()}); closeSheet(); go("seances", "analyse"); gRun(); return null;
}

/* ---------- Écrans ---------- */
function renderAnalyse(){
  const J = gJob(), B = backTo("seances", "Mes vidéos", "videos");
  if (!J) { view().innerHTML = B + H("Aucune analyse en cours", "Colle un lien YouTube dans Mes vidéos › Ajouter un cours."); return; }
  if (!gState.busy && !gState.err) gRun();
  const n = J.draft?.ch.length || 0, pct = !J.draft ? .15 : .25 + .75 * (J.i || 0) / Math.max(1, n);
  view().innerHTML = B + H("Analyse du cours", J.draft ? esc(J.draft.n) : "Vidéo YouTube") + `
    <div class="card ga"><img class="ga-th" src="https://i.ytimg.com/vi/${esc(J.yt)}/hqdefault.jpg" alt="" onerror="this.remove()">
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
      <div class="field" style="margin-top:14px"><label for="g-key">Ta clé</label><input class="input" id="g-key" value="${esc(k)}" placeholder="AIza…" autocomplete="off" autocapitalize="off" spellcheck="false"></div>
      <button class="btn block" style="margin-top:10px" data-act="g-key-save">Enregistrer</button>${k ? `<button class="btn block line" style="margin-top:8px" data-act="g-key-del">Retirer la clé</button>` : ""}</div>
    <p class="small">Gratuit jusqu'à 8 h de vidéo YouTube par jour, vidéos publiques seulement. Au niveau gratuit, Google peut se servir des demandes pour améliorer ses produits : ici, un lien public et la consigne.</p>`;
}
/* À la réouverture de l'app : une analyse coupée reprend toute seule. */
addEventListener("load", () => setTimeout(() => { if (gJob() && gemKey()) gRun(); }, 1500));
