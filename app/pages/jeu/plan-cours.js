/* Tako · pages/jeu/plan-cours.js
   Le plan d'un cours : l'ouvrir, le partager, le mettre dans ton jeu, le remettre au propre. */
"use strict";
function crfIssues(v){
  const fl = crfFlow(v), out = [], meta = fl.meta;
  const noPos = v.ch.filter((c, i) => !crfIsNote(c) && !String(c.pos || "").trim()).length;
  if (noPos) out.push(`${pl(noPos, "fiche")} sans position de départ (« pos »).`);
  if (!meta.fixed) out.push("Les positions de départ sont du texte libre : Tako doit les deviner.");
  let noAns = 0, badSuite = 0;
  v.ch.forEach(c => { if (crfIsNote(c)) return;
    (c.react || []).map(crTx).filter(Boolean).forEach(tx => { const z = crSplit(tx); if (z.lui && !z.moi) noAns++; });
    [...(c.next || []), ...(c.react || [])].map(t => String(crTx(t) || "").trim()).forEach(t => {
      const m = t.match(/^(?:→\s*)?Suite\s*:\s*(.+)$/i); if (!m) return;
      const want = jNorm(m[1].split(/[.!?;(]/)[0].trim());
      if (![...fl.bases.keys()].some(b => { const nb = jNorm(b); return nb === want || want.startsWith(nb + " ") || want.startsWith(nb + ","); })) badSuite++;
    }); });
  if (noAns) out.push(`${pl(noAns, "réaction")} de l'adversaire sans réponse de ta part dans la fiche.`);
  if (badSuite) out.push(`${pl(badSuite, "suite")} « Suite : … » ne correspond à aucune situation du plan.`);
  const isol = fl.steps.filter(s => !s.parent).length;
  if (isol > 1) out.push(`${pl(isol - 1, "étape")} sans lien avec le départ.`);
  return out;
}
/* « #plan=<cours>:<étape> » ouvre le plan d'un cours */
function crfHash(){ const m = /^#plan=([^:]+)(?::(\d+))?$/.exec(location.hash || ""); if (!m) return null; let id = m[1]; try { id = decodeURIComponent(id); } catch {} return {id, step:+m[2] || 0}; }
/* Ouvrir le plan d'un cours : au départ, ou à une position (depuis le fil d'une fiche, un lien, une recherche) */
function crfOpen(id, o = {}){
  const cv = vidOf(id); if (!cv?.ch?.length) return false;
  const steps = crfFlowList(crfFlow(cv)), stage = o.stage != null ? o.stage : o.step ? steps[+o.step]?.g.base : null, same = state.crf === id;
  navKeep(); closeSheet(); $("#toast")?.remove();
  /* le retour ramène d'où l'on vient : la page du cours ou une de ses fiches ; une fiche ouverte depuis le plan n'y compte pas */
  if (!(same && state.crfFrom)) state.crfV = state.tab === "ecole" && [`video:${id}`, `fiche:${id}`].some(z => (state.sub || "") === z || (state.sub || "").startsWith(z + ":")) ? state.sub : null;
  if (!same) { state.pnO = new Set(); state.crfHide = false; state.cxShow = new Set(); state.crfAdv = false; state.crfPdfMode = "full"; state.crfPdfFull = false; }
  state.tab = "jeu"; state.sub = null; state.mode = null; state.jxEdit = false; state.crf = id; state.crfFrom = null; PN.back = null;
  if (stage != null) state.pnTo = {st:"p:" + stage, o:o.opt != null ? "o:" + o.opt : null};
  render(); toTop(); return true;
}
function crfClose(){ const from = state.crfV; navKeep(); state.crf = null; state.crfV = null; state.crfFrom = null; state.crfAdv = false; state.crfHide = false; PN.back = null; NAV.hint = "pop"; if (from) go("ecole", from); else { state.jxEdit = false; go("jeu"); } }
/* La page d'un plan. Une seule vue (plan.js), et « Plus » pour le reste : vérifier, placer dans ton jeu, PDF. */
function crfPlanView(v){
  const M = pnCours(v), marks = crfMarksRead(v.id);
  const pdfMode = state.crfPdfMode === "plan" || state.crfPdfMode === "steps" ? state.crfPdfMode : "full";
  const nRev = M.st.filter(s => s.rows.some(r => r.fi && marks[r.fi[1]] === "rev")).length;
  const pdfModes = `<div class="cf-pdfmodes" role="group" aria-label="Ce que contient le PDF">
      <button class="chip" data-act="crf-pdfmode" data-v="full" aria-pressed="${pdfMode === "full"}">Tout le plan</button>
      <button class="chip" data-act="crf-pdfmode" data-v="plan" aria-pressed="${pdfMode === "plan"}">Plan seul</button>
      <button class="chip" data-act="crf-pdfmode" data-v="steps" aria-pressed="${pdfMode === "steps"}"${nRev ? "" : " disabled"}>Étapes à revoir${nRev ? ` (${nRev})` : ""}</button>
      <button class="chip" data-act="crf-pdffull" aria-pressed="${!!state.crfPdfFull}">Fiches complètes</button>
    </div>`;
  const vRec = crfValidRead(v.id), vOk = !!(vRec && vRec.sig === crfSig(v)), vIss = vOk ? [] : crfIssues(v);
  const validHtml = `<section class="sec cf-valid" id="cf-valid"><h2>Le plan est-il juste ?</h2>
    ${vOk ? `<p class="small cf-vok">${I.check}Plan validé le ${esc(vRec.at || "")}. Une nouvelle analyse le redemandera.</p><button class="linkbtn" data-act="crf-ok-del">Annuler la validation</button>`
      : `<p class="small">Vérifie les options et là où elles mènent. Si tout est juste, valide.</p>${vIss.length ? `<ul class="small cf-vlist">${vIss.map(x => `<li>${esc(x)}</li>`).join("")}</ul>` : `<p class="small cf-vok">${I.check}Aucun défaut repéré.</p>`}<button class="btn block sec" data-act="crf-ok">Oui, ce plan est juste</button>`}
    ${vIss.length ? `<button class="btn block sec cf-tidy" style="margin-top:8px" data-act="crf-tidy">Remettre ce plan au propre</button><p class="small">${v.tidy ? `Déjà remis au propre le ${esc(v.tidy)}. ` : ""}Sans réanalyser la vidéo : Gemini range les positions, réécrit les réactions et ajoute les suites écrites dans les fiches.</p>` : ""}</section>`;
  const from = state.crfV || "", back = /^video:/.test(from) ? "Le cours" : /^fiche:/.test(from) ? "La fiche" : "Mon jeu";
  ecris(`<button class="back" data-act="crf-back" data-pk="${from ? "ecole/" + esc(from) : "jeu/"}">${I.back}${back}</button><header class="top pn-top"><div><h1 style="${bigT(v.n, 34)}">${esc(v.n)}</h1><p class="sub">${mjSum(M)}${M.nR ? ` · ${pl(M.nR, "réaction")}` : ""}</p></div></header>
    ${pnHtml(M)}
    <details class="cf-adv"${state.crfAdv ? " open" : ""}><summary>Plus <small>· ton jeu, PDF, vérifier le plan</small></summary>
    <section class="sec"><h2>Ce plan dans ton jeu</h2><p class="small">Chaque position reliée devient une situation, chaque fiche ton option, chaque réaction « s'il… → je… ». Rien n'est écrasé.</p><button class="btn block sec" data-act="crf-jeu">${I.tjeu}Placer dans « ${esc(jGames()[P().jeuId].n)} »</button></section>
    <section class="sec"><h2>Le plan en PDF</h2><p class="small">Le plan, puis toutes les options, réactions et suites de chaque étape, avec un sommaire et des liens.</p>${pdfModes}<p class="small cf-pdfprev" id="cf-pdfprev"></p><button class="btn block sec" data-act="crf-print" data-k="${pdfMode}">Télécharger le PDF</button></section>
    ${validHtml}
    </details>`);
  const advEl = view().querySelector(".cf-adv"), prev = () => { if (!advEl.open) return; const e = $("#cf-pdfprev"); if (e) requestAnimationFrame(() => { if (e.isConnected) e.textContent = crfPdfPreview(v, pdfMode); }); };
  advEl.addEventListener("toggle", () => { state.crfAdv = advEl.open; prev(); }); prev();
  pnAfter();
}
/* Les fiches d'un cours dans ton jeu : les positions en situations, les fiches en options (leur technique), les réactions
   en « s'il… » puis la réponse. `o.chap` limite à un chapitre, `o.rx === false` n'ajoute pas les réactions.
   Ce qui existe déjà ne bouge pas ; un deuxième export n'ajoute rien en double. */
/* 2.95 : retirer de mon jeu ce qui vient de ce cours (pour le replacer proprement avec « Refaire »). */
function crfJeuRemove(v){
  const j = jeu(), techIds = new Set((DB.techs || []).filter(t => t.src?.v === v.id || t.srcR?.v === v.id).map(t => t.id));
  const rxSet = new Set();
  (v.ch || []).forEach(c => (c.react || []).map(crTx).filter(Boolean).forEach(tx => { const z = crSplit(tx); if (z.lui) { const nl = jNorm(jClean(z.lui, "lui")); if (nl) rxSet.add(nl); } }));
  const killSit = new Set(), before = j.e.length;
  j.e = j.e.filter(e => {
    if (e.t && techIds.has(e.t)) return false;
    if (e.cr === v.id) return false;
    if (e.w === "lui" && rxSet.has(jNorm(e.n)) && jS(e.b)?.x) { killSit.add(e.b); return false; }
    return true;
  });
  if (killSit.size) j.e = j.e.filter(e => !killSit.has(e.a));
  j.s.forEach(s => { if (s.cr === v.id && s.dep && !j.e.some(e => e.a === s.id)) delete s.dep; });
  jPrune();
  return before - j.e.length;
}
/* 2.99 : l'envoi d'un plan dans ton jeu suit le plan lui-même. Chaque étape devient une situation, ses fiches des options
   qui mènent à l'étape écrite dans le cours ; une étape que rien n'atteint devient un autre départ (jamais une fausse option
   au check) ; une réponse qui nomme une fiche du cours devient cette fiche ; aucun doublon (même fiche, même nom au même endroit).
   o.dry : seulement compter ce qui serait ajouté (aperçu), sans rien changer. */
function crfToJeu(v, o = {}){
  const snap = jSnap();
  if (o.rebuild) crfJeuRemove(v);
  const j = jeu(), gn = jGames()[P().jeuId].n, fl = crfFlow(v), stepOf = {};
  fl.steps.forEach(st => st.g.items.forEach(i => { stepOf[i] = st; }));
  const inChap = i => !o.chap || String(v.ch[i].chap || "").trim() === o.chap;
  const S = v.ch.map((c, i) => i).filter(i => !crfIsNote(v.ch[i]) && stepOf[i] && inChap(i));
  if (!S.length) return o.dry ? {sit:0, opt:0, rx:0, dep:0} : 0;
  const made = new Set(), C = {sit:0, opt:0, rx:0, dep:0};
  const sit = base => { const nm = String(base || "Départ").slice(0, 60), f = jeu().s.find(s => !s.x && jNorm(s.n) === jNorm(nm)); if (f) return f;
    const s = {id:uid("js"), n:nm, note:"", cr:v.id}; j.s.push(s); made.add(s.id); C.sit++; return s; };
  const hidden = (n, note = "") => { const s = {id:uid("js"), n, note, x:1, cr:v.id}; j.s.push(s); return s; };
  const has = (a, n, w) => j.e.some(e => e.a === a && e.w === w && jNorm(e.n) === jNorm(n));
  const techFor = i => { let t = typeof techOfFiche === "function" ? techOfFiche(v, i) : null; if (!t && typeof ficheTechObj === "function") { t = ficheTechObj(v.id, i); if (t) DB.techs.push(t); } return t; };
  const arrival = i => { const d = (fl.dests[i] || [])[0]; return d && d !== stepOf[i].g.base ? sit(d) : null; };
  const placed = i => { const t = typeof techOfFiche === "function" ? techOfFiche(v, i) : null; return t && j.e.some(e => e.t === t.id); };
  S.forEach(i => {
    const c = v.ch[i], from = sit(stepOf[i].g.base), nm = String(c.n).slice(0, 60);
    if (!has(from.id, nm, "moi") && !placed(i)) {
      const to = arrival(i) || hidden(nm, crfFin(c) ? "Fin : " + crfFin(c) : ""), t = techFor(i); /* 2.118 : la fin de l'option suit dans le jeu */
      j.e.push({id:uid("je"), a:from.id, b:to.id, w:"moi", n:nm, cr:v.id, ...(t ? {t:t.id} : {})}); C.opt++;
    }
    if (o.rx === false) return;
    (c.react || []).map(crTx).forEach(tx => {
      const z = crfRxClean(tx); if (!z || has(from.id, z.lui, "lui")) return;
      const mid = hidden(z.lui); j.e.push({id:uid("je"), a:from.id, b:mid.id, w:"lui", n:z.lui, cr:v.id}); C.rx++;
      if (!z.moi) return;
      const r = crRef(v, i, z.moi);
      if (r >= 0 && r !== i && !crfIsNote(v.ch[r])) { const t = techFor(r), nm2 = String(v.ch[r].n).slice(0, 60), to = (stepOf[r] ? arrival(r) : null) || hidden(nm2);
        j.e.push({id:uid("je"), a:mid.id, b:to.id, w:"moi", n:nm2, cr:v.id, ...(t ? {t:t.id} : {})}); }
      else j.e.push({id:uid("je"), a:mid.id, b:hidden(z.moi).id, w:"moi", n:z.moi, cr:v.id});
    });
  });
  /* Ce que rien n'atteint depuis le check devient un autre départ. */
  { const T = jTree(); made.forEach(id => { if (!(id in T.home)) { const s = jS(id); if (s) { s.dep = 1; C.dep++; } } }); }
  if (o.dry) { const z = JSON.parse(snap); P().jeux = z.g; P().jeuId = z.id; DB.techs = z.t; return C; }
  jPrune(); persist(); render();
  const ne = C.opt + C.rx;
  if (ne || C.sit) toast(`Ajouté à « ${gn} » : ${pl(C.opt, "option")}, ${pl(C.rx, "réaction")}${C.dep ? `, ${C.dep > 1 ? C.dep + " autres départs" : "1 autre départ"}` : ""}.`, "Annuler", jUndo(snap), 8000);
  else toast("Ce plan est déjà dans ton jeu.");
  return ne;
}
/* ============================== 2.99 : REMETTRE UN PLAN AU PROPRE, SANS RÉANALYSER ==============================
   Pour un cours fait avant la 2.95 : positions en texte libre, réactions mal écrites, liens absents. On donne les fiches
   existantes à Gemini (4.13 : avec sa clé, plus rien à copier) avec des règles strictes ; elle ne fait que réécrire ce qui
   existe : la position de départ (liste fermée), le titre, « base », les réactions (une par ligne d'origine, jamais une de plus)
   et les liens (« Suite : <position> » ou titre exact d'une autre fiche). Tako vérifie tout, applique, et permet d'annuler. */
const crfLines = (c, k) => (c[k] || []).map(crTx).filter(Boolean);
function crfTidyPrompt(v){
  const F = v.ch.map((c, i) => {
    const L = [`#${i} « ${c.n} »${c.chap ? ` (chapitre : ${c.chap})` : ""}`, `pos : ${c.pos || "(aucune)"}`];
    if (c.idee) L.push(`idée : ${crTx(c.idee)}`);
    const et = (c.det || []).map(d => crTx(Array.isArray(d) ? d[0] : d)).filter(Boolean).slice(0, 6); if (et.length) L.push(`étapes : ${et.join(" / ")}`);
    crfLines(c, "react").forEach((t, k) => L.push(`react ${k} : ${t}`));
    crfLines(c, "next").forEach(t => L.push(`next : ${t}`));
    return L.join("\n");
  }).join("\n\n");
  return `Tu remets au propre le plan d'un cours de grappling dans l'app Tako. Tu n'inventes RIEN : tu réécris seulement ce qui est écrit ci-dessous.
Réponds UNIQUEMENT par un objet JSON : {"fiches":[{"i":0,"n":"…","pos":"…","type":"base","react":["…",null],"next":["…"]}]}, une entrée par fiche.

Règles :
- "pos" : la position de départ, un nom EXACT de cette liste, puis si besoin un détail court après une virgule : ${CRF_POS.map(x => `« ${x} »`).join(", ")}. Lis la position d'origine et les étapes pour choisir.
- "n" : le titre, l'action en quelques mots (« Knee cut sur la jambe du dessous »), jamais une phrase de situation ni une explication (« Pourquoi le mettre sur le dos » devient « Mettre l'adversaire sur le dos »). Garde le titre d'origine s'il est déjà bon.
- "type":"base" seulement pour une fiche qui enseigne les bases d'une position (posture, distance, prises de base) et non une action ; sinon, pas de "type".
- "react" : EXACTEMENT une case par ligne « react » d'origine, dans le même ordre. Réécris-la « S'il <ce qu'il fait> : <ce que tu fais> », ou « S'il <ce qu'il fait> » si la ligne ne dit pas ta réponse. Si ta réponse est une autre fiche, écris son titre exact. Mets null pour une ligne qui n'est pas une réaction de l'adversaire. N'ajoute aucune réaction.
- "next" : garde les suites d'origine (un titre exact d'une autre fiche si c'en est une). Ajoute « Suite : <nom de la liste> » seulement si l'idée ou les étapes de la fiche disent clairement que l'action t'amène à cette position. Ne relie jamais deux fiches parce qu'elles se suivent dans la vidéo.

Le cours : « ${v.n} »${v.a ? ` (${v.a})` : ""}, ${v.ch.length} fiches.

${F}`;
}
function crfTidyApply(v, text){
  const objs = typeof gJsonAll === "function" ? gJsonAll(text) : (() => { try { return [JSON.parse(text)]; } catch { return []; } })();
  const R = objs.find(o => Array.isArray(o?.fiches)); if (!R) return {err:"Je ne trouve pas de réponse au bon format (elle commence par « { » et contient \"fiches\")."};
  const nv = JSON.parse(JSON.stringify(v)), titles = new Set(v.ch.map(c => jNorm(c.n))), C = {pos:0, n:0, rx:0, nx:0, base:0, out:0};
  R.fiches.forEach(f => {
    const i = +f?.i, c = nv.ch[i]; if (!c || !Number.isInteger(i)) return;
    const pf = typeof f.pos === "string" ? crfPosFixed(f.pos.trim().slice(0, 90)) : null;
    if (pf && f.pos.trim() !== c.pos) { c.pos = f.pos.trim().slice(0, 90); C.pos++; }
    const n = typeof f.n === "string" ? f.n.trim() : "";
    if (n && n !== c.n && n.length <= 60 && !/^(?:tu|quand|lorsque|lorsqu)\b/i.test(n) && !titles.has(jNorm(n))) { c.n = n; titles.add(jNorm(n)); C.n++; }
    if (f.type === "base" && c.type !== "base") { c.type = "base"; C.base++; } else if (f.type == null && c.type === "base") delete c.type;
    const orig = c.react || [];
    if (Array.isArray(f.react) && f.react.length === orig.length) {
      const out = [];
      orig.forEach((o, k) => { const t = f.react[k];
        if (t === null) { C.out++; return; }
        if (typeof t === "string" && crfRxClean(t.trim())) { const tt = t.trim().slice(0, 240); if (tt !== crTx(o)) C.rx++; out.push(o && typeof o === "object" ? {...o, texte:tt} : tt); }
        else out.push(o); });
      c.react = out;
    }
    if (Array.isArray(f.next)) {
      const old = new Set(crfLines(v.ch[i], "next").map(jNorm)), out = [];
      f.next.filter(t => typeof t === "string").map(t => t.trim()).filter(Boolean).forEach(t => {
        const m = t.match(/^(?:→\s*)?Suite\s*:\s*(.+)$/i);
        if (m) { if (crfPosFixed(m[1])) { out.push(`Suite : ${m[1].trim()}`); if (!old.has(jNorm(t))) C.nx++; } return; }
        if (old.has(jNorm(t)) || titles.has(jNorm(t)) || nv.ch.some(x => jNorm(x.n) === jNorm(t))) out.push(t);
      });
      /* une suite d'origine non reprise reste */
      crfLines(v.ch[i], "next").forEach(t => { if (!out.some(x => jNorm(x) === jNorm(t)) && !/^(?:→\s*)?Suite\s*:/i.test(t) && !f.next.some(x => typeof x === "string" && jNorm(x) === jNorm(t))) out.push(t); });
      c.next = out;
    }
  });
  if (!C.pos && !C.n && !C.rx && !C.nx && !C.base && !C.out) return {err:"La réponse ne change rien au plan."};
  nv.tidy = today();
  return {nv, C};
}
function crfTidySheet(){
  const v = vidOf(state.crf); if (!v) return; if (!iaOn()) return annonce("cle-gemini");
  openSheet(`<h2>Remettre ce plan au propre</h2><p class="aj-p">Pour un cours fait avant la 2.95 : Gemini range chaque fiche à sa position de départ, réécrit les réactions et relie les suites que les fiches disent.</p><div class="aj">
    <button class="btn block cta" data-act="crf-tidy-go">Ranger ce plan</button><p class="small g-fst" id="g-fst" role="status" hidden></p>
    <p class="small">Il ne réécoute pas la vidéo et n'ajoute aucun enseignement. Tako vérifie sa réponse, et tu peux annuler.</p></div>`);
}
async function crfTidyGo(b){
  const v = vidOf(state.crf); if (!v || b?.disabled) return; if (b) b.disabled = true; feuilleDit("Gemini range le plan, une minute ou deux. Garde cette page ouverte.");
  let r; try { r = crfTidyApply(v, await iaUne(crfTidyPrompt(v))); } catch (e) { r = {err:e.message || "Gemini ne répond pas pour l'instant."}; }
  if (r.err) { if (b?.isConnected) { b.disabled = false; feuilleDit(r.err, true); } return; }
  const old = JSON.parse(JSON.stringify(v)), C = r.C;
  courseSave(r.nv, old); closeSheet(); render();
  toast(`Plan remis au propre : ${pl(C.pos, "position")}, ${pl(C.rx, "réaction")} réécrite${C.rx > 1 ? "s" : ""}, ${pl(C.nx, "suite")}${C.base ? `, ${pl(C.base, "fiche")} de base` : ""}.`, "Annuler", () => { courseSave(old, r.nv); render(); }, 10000);
}
function crfPrevTxt(v, chap, rx, redo){
  const C = crfToJeu(v, {chap, rx, rebuild:redo, dry:true});
  return C.opt + C.rx + C.sit ? `<b>Aperçu :</b> ${pl(C.sit, "situation")}, ${pl(C.opt, "option")}, ${pl(C.rx, "réaction")}${C.dep ? `, ${C.dep > 1 ? C.dep + " autres départs" : "1 autre départ"}` : ""}.` : "Tout ce plan est déjà dans ton jeu.";
}
function crfSheet(v){
  if (!v) return; sheetState.crfJ = v.id;
  const chaps = [...new Set(v.ch.map(c => String(c.chap || "").trim()).filter(Boolean))];
  const nRx = crRxN(v);
  openSheet(`<h2>Placer dans « ${esc(jGames()[P().jeuId].n)} » ?</h2>
    <p class="small">Chaque étape du plan devient une situation, chaque fiche une option qui mène là où le cours le dit, et chaque réaction bien écrite devient « s'il… → je… ». Une étape que rien ne relie devient un autre départ. Ce qui est déjà dans ton jeu ne bouge pas.</p>
    <p class="small cf-prev" id="crf-prev">${crfPrevTxt(v, chaps.length > 1 ? chaps[0] : "", true)}</p>
    ${chaps.length > 1 ? `<div class="field" style="margin-top:12px"><label for="crf-chap">Quelles fiches</label><select class="input" id="crf-chap">
      ${chaps.map((c, i) => `<option value="${esc(c)}"${i === 0 ? " selected" : ""}>${esc(c)} (${pl(v.ch.filter(x => String(x.chap || "").trim() === c).length, "fiche")})</option>`).join("")}
      <option value="">Tout le cours (${pl(v.ch.length, "fiche")})</option>
    </select><p class="small" style="margin-top:6px">Un chapitre suffit pour commencer : « tout le cours » relie sept chapitres et fait un jeu très large.</p></div>` : ""}
    ${nRx ? `<label class="row" style="margin-top:12px;align-items:center;gap:9px"><input type="checkbox" id="crf-rx" checked> Ajouter ses réactions « s'il… → je… » (${pl(nRx, "réaction")})</label>` : ""}
    <label class="row" style="margin-top:12px;align-items:center;gap:9px"><input type="checkbox" id="crf-redo"> Refaire : retirer d'abord de ce jeu ce qui vient de ce cours</label>
    <button class="btn block" style="margin-top:14px" data-act="crf-jeu-go">${I.add}Placer</button>`);
  /* L'aperçu suit les choix (chapitre, réactions, refaire). */
  setTimeout(() => document.querySelector(".sheet")?.addEventListener("change", () => { const el = $("#crf-prev"); if (el) el.innerHTML = crfPrevTxt(v, $("#crf-chap")?.value || "", $("#crf-rx")?.checked !== false, $("#crf-redo")?.checked === true); }), 0);
}
function crfAct(a, k, v, b){
  if (a === "crf-open") return crfOpen(k), true;
  if (a === "crf-at") return crfOpen(v, {stage:k, opt:b?.dataset.i}), true;
  if (a === "crf-hide") { state.crfHide = !state.crfHide; state.cxShow = new Set(); if (state.crfHide) state.pnO = new Set(); render(); return true; }
  if (a === "crf-back") { crfClose(); return true; }
  if (a === "crf-go-back") { const o = /^fiche:.+:(\d+)$/.exec(state.sub || "")?.[1]; state.crfFrom = false; go("jeu"); if (state.crf && o != null) requestAnimationFrame(() => pnWas("o:" + o)); return true; }
  if (a === "crf-pdfmode") { state.crfPdfMode = v === "plan" || v === "steps" ? v : "full"; render(); return true; }
  if (a === "crf-pdffull") { state.crfPdfFull = !state.crfPdfFull; crfPdfPreview.c = {}; render(); return true; }
  if (a === "crf-jeu") { crfSheet(vidOf(state.crf)); return true; }
  /* 2.137 : commencer son jeu avec le plan d'un cours, depuis la page Mon jeu */
  if (a === "crf-from") { const L = VIDEOS.filter(x => (x.ch || []).length > 1); openSheet(`<h2>Partir d'un cours</h2><p class="small">Ses positions, ses options et ses réactions deviennent ton jeu. Tu gardes, tu changes, tu enlèves ce que tu veux.</p>
    <div class="list" style="margin-top:12px">${L.map(x => `<button class="li noic" data-act="crf-from-go" data-k="${esc(x.id)}"><span><b>${esc(x.n)}</b><span>${pl(x.ch.length, "fiche")}</span></span><span class="chev">${I.chev}</span></button>`).join("")}</div>`); return true; }
  if (a === "crf-from-go") { const cv = vidOf(k); if (cv) crfSheet(cv); return true; }
  if (a === "crf-tidy") { closeSheet(); setTimeout(crfTidySheet, 60); return true; }
  if (a === "crf-tidy-go") { crfTidyGo(b); return true; }
  if (a === "crf-jeu-go") {
    const chap = document.getElementById("crf-chap")?.value || "";
    const rx = document.getElementById("crf-rx")?.checked !== false, redo = document.getElementById("crf-redo")?.checked === true;
    const cv = vidOf(sheetState.crfJ || state.crf); closeSheet(); if (!cv) return true;
    if (!state.crf && !state.jxEdit) { navKeep(); state.jxEdit = true; } crfToJeu(cv, {chap, rx, rebuild:redo}); return true;
  }
  if (a === "crf-ok") { const cv = vidOf(state.crf); if (cv) { crfValidSave(cv.id, true); render(); toast("Plan validé."); } return true; }
  if (a === "crf-ok-del") { const cv = vidOf(state.crf); if (cv) { crfValidSave(cv.id, false); render(); toast("Validation retirée."); } return true; }
  if (a === "crf-print") { closeSheet(); const cv = vidOf(state.crf); if (cv) crfPdfGo(cv, state.crfPdfMode || "full", !!state.crfPdfFull); return true; }
  return false;
}
famille(/^(crf|cx)-/, (a, b, {k, v}) => crfAct(a, k, v, b));
