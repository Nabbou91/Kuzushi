/* Tako · pages/seances/echange.js
   Demander une séance à une IA, en recevoir une d'un ami. */
"use strict";
/* ============================== IA (Claude ou ChatGPT, sur le compte de l'utilisateur) ============================== */
const AI = {
  claude:{n:"Claude", url:q => "https://claude.ai/new?q=" + encodeURIComponent(q), base:"https://claude.ai/new"},
  chatgpt:{n:"ChatGPT", url:q => "https://chatgpt.com/?q=" + encodeURIComponent(q), base:"https://chatgpt.com/"}
};
const aiName = () => (AI[P().ai] || AI.claude).n;
function aiSend(prompt){
  const a = AI[P().ai] || AI.claude;
  try { navigator.clipboard?.writeText(prompt).catch(() => {}); } catch {}
  window.open(prompt.length < 5500 ? a.url(prompt) : a.base, "_blank", "noopener");
}
const EX_JSON = `{"n":"Nom de l'exercice","t":"hyp","load":"kg","bar":false,"s":3,"r":[8,12],"rir":[1,2],"rest":90,"step":2.5,"u":"","cue":"Consignes d'exécution en 2-3 phrases.","tips":["Conseil 1","Conseil 2","Conseil 3"]}`;
const EX_RULES = `Règles du JSON : "t" vaut "explo" (exercice de vitesse, peu de reps), "hyp" (force et muscle) ou "carry" (porté, reps en mètres) ; "load" vaut "kg" (barre, machine, kettlebell), "hal" (kg par haltère), "lest" (kg ajoutés au poids du corps) ou "aucune" (poids du corps ou élastique) ; "bar" vaut true si c'est une barre olympique de 20 kg ; "s" = séries ; "r" = fourchette de reps ; "rir" = reps gardées en réserve en fin de série ; "rest" = repos en secondes ; "step" = palier de charge en kg ; "u" vaut "s" si les reps sont des secondes, sinon "". Textes en français, tutoiement.`;
function profileText(){
  const p = P(), ws = weightStats(), w = ws.a1 ?? ws.last ?? num(p.startW);
  const who = [p.name && `prénom ${p.name}`, p.sex === "f" ? "femme" : "homme", p.age && `${p.age} ans`, p.height && `${p.height} cm`, w && `${f1(w)} kg`, `objectif : ${GOALS[p.goal].toLowerCase()}${p.goal === "masse" || p.goal === "seche" ? ` (${f1(num(p.rate) || .5)} kg par semaine)` : ""}`, p.goalW && `poids visé ${p.goalW} kg`, `niveau ${({debutant:"débutant", inter:"intermédiaire", avance:"avancé"})[p.level] || "intermédiaire"} en musculation`, `matériel : ${({complete:"salle complète", basique:"salle basique (haltères, banc, barre de traction)", maison:"à la maison (haltères, élastiques, barre de traction)"})[p.equip] || "salle complète"}`].filter(Boolean).join(", ");
  const wk = ORDER.map(d => DAYN[d] + " : " + (daySess(d).filter(s => s.type !== "mobilite").map(s => s.type === "salle" ? "salle " + s.name : s.type === "combat" ? discOf(s).n + " (" + (CATALOG.MODES[s.mode] || CATALOG.MODES.normal).n.toLowerCase() + ")" : s.name).join(" + ") || "repos")).join(" ; ");
  return `Je pratique le JJB et/ou le grappling no-gi, et la musculation. Moi : ${who}.\n${p.coachNotes ? "À savoir : " + p.coachNotes + "\n" : ""}${activePains().length ? "Douleurs en cours : " + activePains().map(x => `${ZONES[x.zone].n.toLowerCase()}${x.side && x.side !== "deux" ? " " + x.side : ""} ${painLevel(x)}/10 depuis le ${fmtDate(x.start, {day:"numeric", month:"long"})}`).join(", ") + "\n" : ""}${(DB.techs || []).filter(t => t.status !== "sparring").length ? "Techniques que je travaille : " + DB.techs.filter(t => t.status !== "sparring").slice(0, 8).map(t => `${t.n} (${t.pos.toLowerCase()})`).join(", ") + "\n" : ""}${p.likes ? "Exercices que je veux garder : " + p.likes + "\n" : ""}${p.dislikes ? "Exercices à éviter : " + p.dislikes + "\n" : ""}Ma semaine : ${wk}.`;
}
function promptExercise(name, sessName){
  return `${profileText()}\n\nJe veux ajouter l'exercice « ${name} » à ma séance de salle${sessName ? " « " + sessName + " »" : ""}.\n1. Explique-moi comment bien l'exécuter (placement, mouvement, erreurs fréquentes, ce que je dois sentir).\n2. Dis-moi ce qu'il apporte pour le JJB et le grappling.\n3. Propose les séries, reps, réserve et repos adaptés à mon objectif.\n\nTermine ta réponse par ce bloc JSON rempli, entre trois accents graves, pour que je le colle dans mon app Tako :\n\`\`\`json\n{"kuzushi":"exercice",${EX_JSON.slice(1)}\n\`\`\`\n${EX_RULES}`;
}
/* Réponse collée : on prend le premier bloc JSON qui contient "kuzushi". */
function parseAI(txt){
  const s = String(txt || ""), c = []; let m; const re = /```(?:json)?\s*([\s\S]*?)```/g;
  while ((m = re.exec(s))) c.push(m[1]);
  const i = s.indexOf("{"), j = s.lastIndexOf("}"); if (i >= 0 && j > i) c.push(s.slice(i, j + 1));
  for (const x of c.flatMap(z => [z, z.replace(/[“”]/g, '"')])) { try { const o = JSON.parse(x); if (o && typeof o === "object" && (o.kuzushi || o.n || o.seances || o.ex)) return o; } catch {} }
  return null;
}
function shareSheet(list){
  const url = shareUrl(list); sheetState.shareUrl = url;
  openSheet(`<h2>Partager ${list.length > 1 ? "ton programme" : "« " + esc(list[0].name) + " »"}</h2><p class="small">Le lien contient ${list.length > 1 ? "tes séances" : "la séance"}, sans tes charges ni ton historique. Ton pote l'ouvre sur son téléphone et l'ajoute à son Tako.</p>
    <button class="btn block" style="margin-top:12px" data-act="share-go">${I.share}Envoyer le lien</button>
    <button class="btn block sec" style="margin-top:8px" data-act="share-copy">${I.copy}Copier le lien</button>`);
}
function importShareSheet(o){
  sheetState.incoming = o;
  openSheet(`<h2>Séance${o.seances.length > 1 ? "s" : ""} partagée${o.seances.length > 1 ? "s" : ""}</h2><p class="small">Quelqu'un t'a envoyé ${o.seances.length > 1 ? o.seances.length + " séances" : "une séance"}. Elles s'ajoutent à tes séances de salle : place-les ensuite dans ta semaine.</p>
    ${o.seances.map(s => `<div class="card" style="margin-top:10px"><b>${esc(s.name)}</b><p class="small">${esc((Array.isArray(s.ex) ? s.ex : []).map(e => e?.n || "").filter(Boolean).join(", "))}</p></div>`).join("")}
    <button class="btn block" style="margin-top:12px" data-act="share-import">Ajouter à mes séances</button>`);
}
/* L'assistant de son choix explique un exercice écrit à la main ; sa réponse se colle ici */
function openPaste(){
  openSheet(`<h2>Coller la réponse</h2><p class="small">Dans ${aiName()}, copie toute la réponse, puis colle-la ici : les consignes et les séries se mettent sur l'exercice.</p>
    <textarea id="aipaste" placeholder="Appuie ici, puis Coller" style="margin-top:10px"></textarea>
    <button class="btn block" style="margin-top:12px" data-act="ai-import">Importer</button><p class="small" id="aimsg"></p>`);
}
function aiImport(){
  const msg = t => { const el = $("#aimsg"); if (el) el.textContent = t; }, o = parseAI($("#aipaste")?.value);
  if (!o) return msg("Je ne trouve pas le bloc de code dans ce texte. Copie toute la réponse, jusqu'au bloc qui commence par { et finit par }.");
  const {sid, i} = sheetState.ai || {}, x = S(sid), old = x?.ex?.[i], e = cleanEx(o);
  if (!e) return msg("L'exercice n'a pas de nom : vérifie la réponse.");
  if (!old) return msg("Cet exercice n'est plus dans ta séance.");
  x.ex[i] = {...e, k:old.k, n:old.n, start:old.start}; persist(); closeSheet(); state.draft = {}; render(); toast(`« ${old.n} » mis à jour.`);
}
function dedupe(ex){ const seen = new Set(); ex.forEach((e, i) => { while (seen.has(e.k)) e.k += "-" + i; seen.add(e.k); }); return ex; }

/* ce que font ses boutons */
agir({
  "ai-ex": b => { const s = cs(), i = +b.dataset.i; sheetState.ai = {sid:s.id, i}; aiSend(promptExercise(s.ex[i].n, s.name)); openPaste(); },
  "ai-import": () => aiImport(),
  share: (b, {v}) => shareSheet(v === "all" ? sessions("salle") : [cs()]),
  "share-go": () => { const u = sheetState.shareUrl; if (navigator.share) navigator.share({title:"Séance Tako", text:"Ma séance dans Tako :", url:u}).catch(() => {}); else { try { navigator.clipboard.writeText(u); toast("Lien copié."); } catch {} } },
  "share-copy": () => { try { navigator.clipboard.writeText(sheetState.shareUrl).then(() => toast("Lien copié.")).catch(() => toast("Copie impossible.")); } catch {} },
  "share-import": () => { const o = sheetState.incoming; if (!o) return; const made = o.seances.map(s => ({name:String(s.name || "Séance").slice(0, 40), ex:dedupe((Array.isArray(s.ex) ? s.ex : []).map(o => { const e = cleanEx(o); return e && {...e, src:"partage", ss:typeof o.ss === "string" ? o.ss.slice(0, 40) : null}; }).filter(Boolean))})).filter(s => s.ex.length).map(s => addSession({id:uid("salle"), type:"salle", name:s.name, dur:60, ex:s.ex}));
      made.forEach(fixSS); sheetState.incoming = null; persist(); closeSheet(); go("seances", "semaine"); toast(`${made.length} séance${made.length > 1 ? "s" : ""} ajoutée${made.length > 1 ? "s" : ""}. Place-les dans ta semaine.`); }
});
