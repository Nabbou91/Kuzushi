/* Tako · pages/seances/salle.js
   Une séance de salle, en liste : les exercices, les séries, la fin. */
"use strict";
/* Sous le nom d'un exercice, pendant qu'un changement court */
function foAjHtml(k){ const a = foAjOn(k); return a && !a.fini ? `<p class="fo-aj"><span>${esc(foCap(foAjDit(a)))}.</span> <button class="linkbtn" data-act="fo-no" data-k="${esc(k)}">Annuler</button></p>` : ""; }
/* Sur la page d'un mouvement : le changement en cours, sinon la raison du blocage et ce que Tako propose */
function foBloqHtml(ex, t, where){
  const k = ex.k, a = foAjOn(k), p = Object.entries(P().fo || {}).find(([, x]) => x.par === k && !x.fini), sec = h => `<section class="jw-c su-w"><div class="h2row"><h2>Pour débloquer</h2></div>${h}</section>`, bt = (act, l, at = "") => `<button class="btn sm sec" data-act="${act}" data-k="${esc(k)}"${at}>${l}</button>`;
  if (a && !a.fini) return sec(`<p>${a.w ? `${esc(foCap(a.w))} : ${esc(foAjDit(a))}` : esc(foCap(foAjDit(a)))}. Ensuite, Tako remet comme avant.</p>${bt("fo-no", "Remettre comme avant")}`);
  if (p) return `<section class="jw-c su-w"><div class="h2row"><h2>À la place de ${esc(p[1].n.toLowerCase())}</h2></div><p>${esc(foCap(foAjDit(p[1])))}.</p><button class="btn sm sec" data-act="fo-no" data-k="${esc(p[0])}">Reprendre ${esc(p[1].n.toLowerCase())}</button></section>`;
  if (t.st !== "stuck" && t.st !== "down") return ""; const W = suWhy(t); if (W.k !== "plateau" || !where.length) return sec(`<p>${esc(W.t)}</p>`);
  const q = foSuivant(ex, where[0]), av = `${ex.r[0]}-${ex.r[1]}`; if (q.t === "variante") return sec(`<p>${esc(W.t)} Change de variante pendant cinq semaines, puis reviens : ${esc(q.n.toLowerCase())}, par exemple.</p><div class="fo-b">${bt("fo-go", `Passer à ${esc(q.n.toLowerCase())}`)}${bt("su-swap", "En choisir une autre")}</div>`);
  return sec(`<p>${esc(W.t)} ${q.t === "reps" ? `Quatre semaines à ${q.r.join("-")} reps au lieu de ${av}, puis retour.` : "Une série de plus pendant quatre semaines, puis retour."} Tako le fera de lui-même, un mouvement à la fois.</p>${bt("fo-go", "Commencer maintenant")}`);
}
/* Ce que tu peux soulever aujourd'hui, pour plusieurs nombres de reps */
function foTable(ex){
  if (noLoad(ex) || ex.t === "carry" || ex.u === "s") return ""; const to = today(), E = foEtat(ex, foJ7(to)); if (!E.F || E.F.n < 3 || E.trou > 60) return ""; const R = ex.t === "explo" ? [1, 2, 3, 5] : ex.r[0] >= 10 ? [8, 10, 12, 15] : [3, 5, 8, 12], L = R.map(n => [n, foPour(ex, E, n, 2, to)]); if (L[3][1] <= 0 && ex.load !== "lest") return "";
  return `<section class="jw-c fo-t"><div class="h2row"><h2>Ce que tu peux soulever</h2></div><div>${L.map(([n, kg]) => `<p><b>${ex.load === "lest" ? "+" : ""}${fk(kg)}<small> kg</small></b><span>${n} rep${foS(n)}</span></p>`).join("")}</div><p class="small">En gardant 2 reps en réserve${ex.load === "hal" ? ", par haltère" : ex.load === "lest" ? ", en plus de ton poids" : ""}.</p></section>`;
}
/* À la fin d'une séance : ce qui change la prochaine fois. Ce qui ne change pas tient en une ligne */
function foApresHtml(x, c, neuf){
  const A = foApres(x, c), L = A.L.filter(z => z.d), R = A.L.filter(z => !z.d && z.loin), n = A.L.length - L.length, quand = DAYN[pd(A.d).getDay()].toLowerCase(); if (!A.L.length) return "";
  if (A.dech) return `<section class="fc-p"><h3>La prochaine fois, ${quand}</h3><p>Semaine de décharge : moitié des séries, charges −10 %. Tu arrives frais, et tout repart la semaine d'après.</p></section>`;
  return `<section class="fc-p"><h3>La prochaine fois, ${quand}</h3>${L.length ? `<div class="fc-n">${L.map(z => `<div><span>${esc(z.n)}</span><b>${fk(z.de)} → ${fk(z.a)} kg</b></div>`).join("")}</div>` : ""}
    <p>${L.length ? n ? `${n > 1 ? `Les ${n} autres gardent leur charge` : "L'autre garde sa charge"}${R.length ? " : tu montes d'abord en reps" : ""}.` : "" : `Mêmes charges partout${R.length ? " : tu montes d'abord en reps" : ", le temps de confirmer"}.`}</p>
    ${neuf ? `<p class="fo-aj"><b>${esc(neuf.n)}</b> : ${esc(neuf.y.replace(/^[^:]+ : /, ""))} <button class="linkbtn" data-act="fo-no" data-k="${esc(neuf.k || "")}">Annuler</button></p>` : ""}</section>`;
}
function foClick(b){
  const {k, v} = b.dataset, a = b.dataset.act;
  if (a === "fo-no") { if (!foRetour(k, true)) return true; persist(); if ($("#scrim")) closeSheet(true); render(); toast("Remis comme avant."); }
  else if (a === "fo-go") { const s = sessions("salle").find(z => z.ex.some(e => e.k === k)), ex = s?.ex.find(e => e.k === k); if (!ex) return true; const q = foSuivant(ex, s), n = foPose4({...ex}, s, q, ""); if (!n) return true; persist(); render(); toast(`${foCap(n.c)}.`, "Annuler", () => { foRetour(k, true); persist(); render(); }); }
  else if (a === "fo-dech") { const p = P(), d = blockStart(today()), was = [p.dech, p.dechY]; p.dech = {...(p.dech || {}), [d]:+v}; p.dechY = null; p.dechVu = mondayOf(today()); state.draft = {}; persist(); render(); toast(+v === blockWeek(today()) ? "Décharge cette semaine." : `La décharge attend la semaine ${v}.`, "Annuler", () => { [p.dech, p.dechY] = was; state.draft = {}; persist(); render(); }); }
  else if (a === "fo-dur") { const s = S(v) || sessions("salle").find(z => z.ex.some(e => e.k === k)), i = s ? s.ex.findIndex(e => e.k === k) : -1, n = i >= 0 && foDurN(s.ex[i]); if (!n) return true; const old = s.ex[i]; s.ex[i] = {...exFromCat(n.id), ss:old.ss}; state.draft = {}; persist(); render(); toast(`${old.n} remplacé par ${n.n.toLowerCase()}.`, "Annuler", () => { const j = s.ex.findIndex(e => e.k === n.id); if (j >= 0) s.ex[j] = old; state.draft = {}; persist(); render(); }); }
  else return false;
  return true;
}
function draftFor(ex, c, sug, lv){
  const key = state.sel + ":" + ex.k; const arr = doneSets(c, ex);
  if (state.edit && state.edit.k === ex.k) { const s = (c.sets[ex.k] || [])[state.edit.i] || {}; return state.draft[key] ||= {kg:num(s.kg) ?? sug.kg ?? null, r:num(s.r) ?? sug.reps}; }
  if (!state.draft[key] || state.draft[key].n !== arr.length) { const last = arr[arr.length-1]; state.draft[key] = {n:arr.length, kg:lv.kg ?? (last ? num(last.kg) : null) ?? sug.kg ?? null, r:last ? lv.r ?? num(last.r) : sug.reps}; }
  return state.draft[key];
}
function exCard(ex, i, c, ss){
  const es = exState(ex, c), open = state.open === i, sug = suggest(ex, c), lv = live(ex, c, sug), nl = noLoad(ex);
  const cls = es.done ? "done" : (currentEx(c) === i ? "on" : "");
  const arr = c.sets[ex.k] || [], dn = arr.filter(x => x && x.done);
  const loadShown = nl ? null : dn.length ? num(dn[dn.length-1].kg) : sug.kg;
  const right = nl ? `<span class="ld">${rangeTxt(ex)}<small>${repsLabel(ex)}</small></span>` : `<span class="ld">${loadShown != null ? fk(loadShown) : "?"}<small>${unitShort(ex)}</small></span>`;
  const head = `<button class="exh" data-act="toggle" data-i="${i}" aria-expanded="${open}"><span class="ex-v">${coMini(ex)}<span class="badge${es.skip ? " sk" : ""}">${es.skip ? "–" : es.done ? I.check : i + 1}</span></span><span><span class="nm">${esc(ex.n)}</span><span class="mt">${es.skip ? `<b class="skb">${es.d ? `Arrêté après ${es.d} série${es.d > 1 ? "s" : ""}` : "Sauté"}</b> · ` : ""}${ss ? `<b class="ssb">Supersérie avec ${esc(ygEt(ss.g.filter(j => j !== i).map(j => exsToday(cs(), c)[j].n)))}</b> · ` : ""}${ex.from ? "remplace " + esc((cs().ex.find(e => e.k === ex.from) || {}).n || "") + " · " : ""}${es.skip ? `${es.plan} × ${rangeTxt(ex)} ${repsLabel(ex)} prévues` : `${es.n} × ${rangeTxt(ex)} ${repsLabel(ex)} · réserve ${rirTxt({rir:sug.q || ex.rir})}`}${ex.t === "explo" ? " · vite" : ""}${painFor(ex) ? " · douleur" : ""}</span></span><span>${right}${!es.d && !es.skip && sug.d ? `<span class="exd${sug.d < 0 ? " m" : ""}">${sug.d > 0 ? "+" : "−"}${fk(Math.abs(sug.d))}</span>` : `<span class="pips">${Array.from({length:es.n}, (_, j) => `<i class="${j < es.d ? "f" : ""}"></i>`).join("")}</span>`}</span></button>`;
  if (!open) return `<article class="ex ${cls}${ss ? " ss" : ""}" id="ex${i}">${head}</article>`;
  const dft = draftFor(ex, c, sug, lv), editing = state.edit && state.edit.k === ex.k, u = repsLabel(ex);
  const setsHtml = arr.map((s, j) => s && s.done ? `<button class="ds" data-act="edit-set" data-i="${i}" data-j="${j}" aria-label="Modifier la série ${j+1}"><span class="sn">S${j+1}</span><b>${nl ? "" : fk(num(s.kg)) + " × "}${esc(s.r)}<small> ${nl || ex.t === "carry" ? u : ""}</small></b><span class="r">${s.rir != null ? (ex.t === "carry" ? ["au bout","5 m de marge","10 m de marge","20 m+ de marge"][s.rir] : "réserve " + (s.rir >= 4 ? "4+" : s.rir)) : ""}</span></button>` : "").join("");
  const rirs = ex.t === "carry" ? [[0,"Au bout"],[1,"5 m"],[2,"10 m"],[3,"20 m+"]] : [[0,"0"],[1,"1"],[2,"2"],[3,"3"],[4,"4+"]];
  const qv = sug.q || ex.rir, tgt = v => v >= qv[0] && v <= qv[1];
  const W_ = !dn.length && !es.skip ? warmSets(ex, dft.kg ?? sug.kg, warmFirst(exsToday(cs(), c), i)) : [], wk = j => `${wday()}:${state.sel}:${ex.k}:${j}`;
  const editor = (!es.done || editing) ? `<div class="editor">
      <div class="lab"><span>${editing ? `Modifier la série ${state.edit.i + 1}` : `Série <b>${dn.length + 1}</b> sur ${es.n}`}</span>${editing ? `<button class="tlink" data-act="edit-cancel">Annuler</button>` : `<span>${rangeTxt(ex)} ${u} visé${u === "reps" ? "es" : "s"}</span>`}</div>
      <div class="two">
        ${nl ? "" : `<div class="stepper"><button data-act="d-step" data-i="${i}" data-f="kg" data-d="-1" aria-label="Moins de charge">${I.minus}</button><label class="val"><input data-draft="kg" data-i="${i}" inputmode="decimal" value="${fin(dft.kg)}" style="--len:${lenOf(fin(dft.kg))}" placeholder="?" aria-label="Charge"><span class="u">${unitOf(ex)}</span></label><button data-act="d-step" data-i="${i}" data-f="kg" data-d="1" aria-label="Plus de charge">${I.add}</button></div>`}
        <div class="stepper"><button data-act="d-step" data-i="${i}" data-f="r" data-d="-1" aria-label="Moins">${I.minus}</button><label class="val"><input data-draft="r" data-i="${i}" inputmode="numeric" value="${dft.r ?? ""}" style="--len:${lenOf(dft.r)}" aria-label="${u}"><span class="u">${u}</span></label><button data-act="d-step" data-i="${i}" data-f="r" data-d="1" aria-label="Plus">${I.add}</button></div>
      </div>
      <div class="rir-q">${ex.t === "carry" ? "Quelle marge te restait-il à la fin ?" : u === "s" ? "Combien de secondes aurais-tu encore tenu ? (en reps : 1 = 5 s)" : "Combien de reps te restait-il ?"}</div>
      <div class="rirs${ex.t === "carry" ? " c4 text" : ""}">${rirs.map(([v, l]) => `<button class="${tgt(v) ? "tgt" : ""}" data-act="log" data-i="${i}" data-v="${v}" aria-label="${ex.t === "carry" ? l : l + " en réserve"}, valider la série">${l}${tgt(v) ? "<small>visé</small>" : "<small>&nbsp;</small>"}</button>`).join("")}</div>
      ${allLogs().length < 4 ? `<p class="rir-hint">Touche la réponse : la série est enregistrée et le repos démarre.</p>` : ""}
      ${editing ? `<button class="btn sm line block" style="margin-top:10px;color:var(--rouge)" data-act="del-set" data-i="${i}">Supprimer cette série</button>` : ""}
    </div>` : "";
  const tips = (ex.tips || []).length ? `<ul class="tips" style="margin-top:6px">${ex.tips.map(t => `<li>${esc(t)}</li>`).join("")}</ul>` : "";
  const pn = painFor(ex), painHtml = pn ? `<div class="${pn.level >= 6 ? "alert" : "note"}" style="margin:0 0 10px"><b>Douleur ${esc(pn.zone.toLowerCase())} (${pn.level}/10).</b> ${pn.level >= 6 ? "Remplace cet exercice aujourd'hui." : "Charge allégée, arrête si ça monte."}${pn.level >= 6 ? ` <button class="linkbtn" data-act="swap" data-i="${i}">Remplacer</button>` : ""}</div>` : "";
  /* 2.48 : la saisie d'abord. Au-dessus : la note perso, la dernière fois et, avant la 1re série, la montée en charge.
     Dessous : comment charger la barre et pourquoi cette charge. */
  const note = exNote(ex.k), noteHtml = `<button class="exnote${note ? "" : " empty"}" data-act="ex-note" data-k="${ex.k}">${I.pencil}<span>${note ? esc(note) : "Ajouter une note (réglage, prise…)"}</span></button>`;
  const wuHtml = W_.length ? `<div class="wu"><span class="k">${W_.length > 1 ? "Montée en charge" : "Série de rappel"}</span><div class="wu-l">${W_.map((w, j) => `<button class="wu-s" data-act="wu" data-v="${wk(j)}" aria-pressed="${!!state.wu?.[wk(j)]}"><b>${esc(w.t)}</b><small>× ${w.r}</small></button>`).join("")}</div></div>` : "";
  /* 2.107 : le dessin de la barre se déplie à la demande ; la raison de la charge reste en petit */
  const info = `${!nl && ex.bar && dft.kg != null && !es.done ? `<details class="ex-bar"><summary>${I.chev}Comment charger la barre</summary>${barbell(dft.kg)}</details>` : ""}`;
  return `<article class="ex ${cls}${ss ? " ss" : ""}" id="ex${i}">${head}<div class="exb">${painHtml}
    ${noteHtml}
    ${lastLine(sug.last, ex)}
    ${dn.length || es.skip ? "" : `<p class="why">${diGras(sug.why)}</p>`}${foAjHtml(ex.k)}${sug.haut && foDurN(ex) && !dn.length ? `<button class="btn sm sec fo-dur" data-act="fo-dur" data-k="${esc(ex.k)}" data-v="${esc(state.sel)}">Passer à ${esc(foDurN(ex).n.toLowerCase())}</button>` : ""}
    ${es.skip ? `<div class="note" style="margin-top:10px"><b>${es.d ? `Arrêté après ${es.d} série${es.d > 1 ? "s" : ""} sur ${es.plan}.` : "Sauté aujourd'hui."}</b> La séance peut se terminer sans lui, et la prochaine fois tu repars de ta dernière vraie séance. <button class="linkbtn" data-act="unskip-ex" data-i="${i}">Reprendre</button></div>` : ""}
    ${wuHtml}
    ${setsHtml ? `<div class="done-sets">${setsHtml}</div>` : ""}
    ${editor}
    ${es.skip || (!lv.w && /^(?:Série 1 |Fais ta première)/.test(lv.t)) ? "" : `<div class="live${lv.w ? " warn" : ""}">${lv.w ? I.warn : I.bolt}<span>${esc(lv.t)}</span></div>`}
    ${info ? `<div class="load lite">${info}</div>` : ""}
    <div class="ex-acts"><details class="tech"><summary>Technique</summary><p>${esc(ex.cue || "Pas encore de consignes pour cet exercice.")}</p>${tips}</details>${!dn.length && !es.skip ? `<button class="ex-a" data-act="swap" data-i="${i}">${ex.from ? "Changer encore" : "Remplacer"}</button>` : ""}${!es.done ? `<button class="ex-a skipbtn" data-act="skip-ex" data-i="${i}">${dn.length ? `Arrêter ici (${dn.length}/${es.n})` : "Sauter"}</button>` : ""}</div>
  </div></article>`;
}
/* Note perso d'un exercice : gardée d'une séance à l'autre (réglage de machine, largeur de prise…) */
const exNote = k => (DB.exNotes || {})[k] || "";
function exNoteSheet(k){
  const ex = catEx(k) || {n:k};
  openSheet(`<h2>Note : ${esc(ex.n)}</h2><p class="small">Elle s'affiche à chaque séance sur cet exercice.</p>
    <div class="field" style="margin-top:12px"><textarea id="exnote-t" rows="3" maxlength="200" placeholder="Ex. : siège cran 4, prise large">${esc(exNote(k))}</textarea></div>
    <div class="grid2" style="margin-top:12px">${exNote(k) ? `<button class="btn sec" data-act="ex-note-del" data-k="${k}">Effacer</button>` : `<button class="btn sec" data-act="close-sheet">Annuler</button>`}<button class="btn" data-act="ex-note-save" data-k="${k}">Enregistrer</button></div>`);
  setTimeout(() => document.getElementById("exnote-t")?.focus(), 50);
}
/* Saisie après coup : le nombre de séries vraiment faites par exercice (0 = sauté), charges et reps préremplies. */
const anyDone = c => Object.values(c.sets || {}).some(a => (a || []).some(z => z && z.done));
const quickOn = c => state.quick ?? (pastDay() && !anyDone(c));
function quickRows(x, c){
  const key = wday() + ":" + x.id + ":" + (c.express ? 1 : 0) + ":" + (c.forme || "");
  if (state.qd?.key !== key) state.qd = {key, rows:exsToday(x, c).map(ex => { const es = exState(ex, c), dn = doneSets(c, ex), last = dn[dn.length - 1], sug = suggest(ex, c), plan = es.skip ? es.plan : es.n;
    return {k:ex.k, plan, n:es.skip ? dn.length : dn.length || plan, kg:noLoad(ex) ? null : last ? num(last.kg) : sug.kg ?? null, r:last ? num(last.r) : num(sug.reps) ?? (ex.r ? ex.r[1] : null)}; })};
  return state.qd.rows;
}
function quickList(x, c){
  const L = exsToday(x, c), R = quickRows(x, c), plural = n => n > 1 ? "s" : "";
  return `<section class="card quick">
    <p class="small" style="margin:0">Mets le nombre de séries vraiment faites, <b>0 si tu as sauté l'exercice</b>. Charges et reps sont préremplies avec ce qui était prévu : corrige si besoin.</p>
    ${L.map((ex, i) => { const r = R[i], nl = noLoad(ex), u = repsLabel(ex); return `<div class="qrow${r.n ? "" : " off"}">
      <div class="qh"><div class="qn"><b>${esc(ex.n)}</b><small>${r.n ? (r.n < r.plan ? `<em>${r.n} série${plural(r.n)} sur ${r.plan}</em>` : `${r.n} série${plural(r.n)}`) : "<em>Sauté</em>"} · prévu ${r.plan} × ${esc(rangeTxt(ex))}</small></div>
        <div class="qst"><button data-act="q-n" data-i="${i}" data-d="-1" aria-label="Une série de moins" ${r.n ? "" : "disabled"}>${I.minus}</button><b>${r.n}</b><button data-act="q-n" data-i="${i}" data-d="1" aria-label="Une série de plus">${I.add}</button></div></div>
      ${r.n ? `<div class="qv">${nl ? "" : `<label><input data-q="kg" data-i="${i}" inputmode="decimal" value="${fin(r.kg)}" placeholder="?" class="${r.kg == null ? "need" : ""}" aria-label="Charge, ${esc(ex.n)}"><span>${unitOf(ex)}</span></label><i>×</i>`}<label><input data-q="r" data-i="${i}" inputmode="numeric" value="${r.r ?? ""}" placeholder="?" aria-label="${u}, ${esc(ex.n)}"><span>${u}</span></label></div>` : ""}
    </div>`; }).join("")}
    <button class="btn block" style="margin-top:6px" data-act="q-save">${I.check}Enregistrer la séance</button>
  </section>`;
}
function renderSalle(x){
  const c = cur(), m = modifiers(c), quand = decFrom(x.id), combatSameDay = sessOn(quand || wday()).some(s => s.type === "combat");
  if (!x.ex.length) { ecris(sessBack() + H(esc(x.name)) + `<div class="card"><p style="margin:0">Cette séance est vide.</p><div class="row mt"><button class="btn sm" data-act="edit-mode">${I.pencil}Ajouter des exercices</button></div></div>`); return; }
  if (state.open == null && anyDone(c)) { const ce = currentEx(c, x); state.open = ce < 0 ? null : ce; }
  const L = exsToday(x, c), SS = ssGroups(L), all = L.map(ex => exState(ex, c)), tot = all.reduce((a, e) => a + e.n, 0), dn = all.reduce((a, e) => a + Math.min(e.d, e.n), 0), finished = all.every(e => e.done);
  const sib = sessions("salle").filter(s => s.id !== x.id), past = pastDay(), q = quickOn(c), fo = c.forme || "normal";
  /* 2.140 : la séance se fait en direct, plein écran (direct.js). Ici, le détail : ce qui est prévu, ce qui a été noté. */
  const line = [dn || past ? "" : quand ? decCap(decJour(quand)) : "Hors de ta semaine", dn ? `${dn} série${dn > 1 ? "s" : ""} sur ${tot}` : `${L.length} exercice${L.length > 1 ? "s" : ""}`, dn || !foDuree(x, c) ? "" : `${c.express ? 30 : foDuree(x, c)} min`].filter(Boolean).join(" · ");
  const vals = [c.express ? "30 minutes" : "Séance complète", ({fatigue:"fatigué", normal:"forme normale", forme:"en forme"})[fo], q ? "notée après coup" : ""].filter(Boolean).join(" · ");
  ecris(`${sessBack()}${pastBanner()}
  <header class="top"><div>${motSeance(x)}<p class="sub">${motReste(x)}${esc(line)}</p></div><div class="sl-b">${decBtn(x)}<button class="ibtn" data-act="edit-mode" aria-label="Modifier la séance">${I.pencil}</button></div></header>
  ${dn ? `<div class="progress" aria-hidden="true">${all.map(e => `<span><i style="width:${(Math.min(e.d, e.n) / e.n * 100).toFixed(0)}%"></i></span>`).join("")}</div>` : ""}
  ${finished || q || past ? "" : `<button class="btn block cta sl-go" data-act="di-open" data-k="${x.id}">${I.play}${dn ? "Reprendre" : "Commencer"}</button>`}
  <details class="cmore sec sl-set" data-k="slset"${state.cmore?.slset ? " open" : ""}><summary><b>Réglages du jour</b><small>${vals}</small></summary><div class="sl-o">
    <p>Durée</p><div class="seg" role="group" aria-label="Durée de la séance">${[[0,"Complète"],[1,"30 min"]].map(([v, l]) => `<button data-act="express" data-v="${v}" aria-pressed="${!!c.express === !!v}"${v ? ' aria-label="Express 30 min"' : ' aria-label="Séance complète"'}>${l}</button>`).join("")}</div>
    ${c.express ? `<small>Les trois premiers exercices, trois séries au plus, deux minutes de repos au plus.</small>` : ""}
    <p>Ta forme</p><div class="seg" role="group" aria-label="Forme du jour">${[["fatigue","Fatigué"],["normal","Normal"],["forme","En forme"]].map(([k, l]) => `<button data-act="forme" data-k="${k}" aria-pressed="${fo === k}">${l}</button>`).join("")}</div>
    <p>Noter</p><div class="seg" role="group" aria-label="Façon de noter">${[[0,"Série par série"],[1,"Après coup"]].map(([v, l]) => `<button data-act="q-mode" data-v="${v}" aria-pressed="${q === !!v}">${l}</button>`).join("")}</div></div></details>
  ${reprise() && blockWeek() <= 2 ? `<div class="note"><b>Reprise, semaine ${blockWeek()} :</b> ${blockWeek() === 1 ? "70 %" : "85 %"} de tes charges d'avant la pause. Garde ${blockWeek() === 1 ? "au moins 3" : "2-3"} reps en réserve.</div>` : ""}
  ${m.recup ? `<div class="alert yg-al"><b>Récupération.</b> Moitié des séries, charges −10 %. <button class="linkbtn" data-act="yg-off" data-v="${ygGymId(x.id)}">Annuler</button></div>` : m.taper && !m.deload ? `<div class="alert yg-al"><b>Affûtage.</b> Moitié des séries, charges gardées : tu restes vif, la fatigue part.${!getLog(wday(), x.id) ? ` <button class="linkbtn" data-act="yg-off" data-v="${ygGymId(x.id)}">Annuler</button>` : ""}</div>` : m.deload ? `<div class="alert"><b>Semaine de décharge.</b> ${foDechDit()?.w === blockWeek() && foDechDit().tot ? `${esc(foDechDit().t.split(" : ")[0])}. ` : ""}Moitié des séries, charges −10 %.${past || dn ? "" : ` <button class="linkbtn" data-act="fo-dech" data-v="${Math.min(12, blockWeek() + 1)}">La semaine prochaine plutôt</button>`}</div>` : m.tired ? `<div class="alert"><b>${ygGym(x.id) === "fatigue" ? (ygComp() ? "Affûtage" : "Séance allégée") : "Mode fatigué"} :</b> une série de moins par exercice, charges gardées. Garde 3 reps en réserve.${ygGym(x.id) === "fatigue" && !getLog(wday(), x.id) ? ` <button class="linkbtn" data-act="yg-off" data-v="${ygGymId(x.id)}">Annuler</button>` : ""}</div>` : ""}
  ${finished ? "" : `<p class="small sl-tip">${[past || q ? "" : foResume(x, c), combatSameDay ? "Tapis le même jour : ne va jamais à l'échec" : m.deload || m.taper || m.tired ? "" : "Pas de tapis ce jour-là : tu peux viser le bas de la réserve"].filter(Boolean).map(t => t + ".").join(" ")}</p>`}
  ${q ? quickList(x, c) : `<div class="exs">${L.map((ex, i) => exCard(ex, i, c, SS[i])).join("")}</div>`}
  ${finished && !q ? finishCard(c, x) : ""}
  ${!finished && !q ? `<div class="sec">${watchBlock(wday() + "_" + x.id, c.watch)}</div>` : ""}
  ${sib.length ? `<section class="sec sl-sib"><h2>Tes autres séances de salle</h2>${sib.map(s => `<button class="sm-l" data-act="open" data-k="${s.id}"><span><b>${esc(s.name)}</b><small>${esc(dowsOf(s.id).map(d => DAYN[d]).join(", ") || "Hors de ta semaine")}</small></span>${I.chev}</button>`).join("")}</section>` : ""}
  ${getLog(wday(), x.id) ? `<p class="small" style="margin-top:20px;text-align:center">Séance du ${esc(fmtDate(c.date, {weekday:"long", day:"numeric", month:"long"}))} · <button class="linkbtn" data-act="clear-sess">Effacer</button></p>` : ""}`);
}
/* Ce qu'une séance de salle a donné : durée, tonnage, records (la carte et l'écran de fin) */
function finData(c, x){
  const times = [], recs = [], ton = log => exsToday(x, log).reduce((a, ex) => a + (ex.t === "carry" || noLoad(ex) ? 0 : doneSets(log, ex).reduce((t, s) => t + (num(s.kg) || 0) * (num(s.r) || 0), 0)), 0);
  exsToday(x, c).forEach(ex => { doneSets(c, ex).forEach(s => { if (s.t) times.push(s.t); }); const b = bestOf(c, ex); const prev = Math.max(0, ...exLogs(ex).filter(d => d.date < c.date).map(d => bestOf(d, ex))); if (b && prev && b > prev * 1.005) recs.push({n:ex.n, d:Math.round((b / prev - 1) * 100)}); });
  const vol = ton(c), last = allLogs().filter(l => l.kind === x.id && l.date < c.date && l.sets && !foMou(l)).sort((a, b) => a.date < b.date ? 1 : -1)[0], pv = last ? ton(last) : 0;
  const dv = pv ? Math.round((vol / pv - 1) * 100) : null;
  const dur = times.length > 1 ? logMin(c) : null; /* les mêmes minutes que dans Progrès et le bilan du mois */
  return {recs, vol, dv, dur};
}
const finSalle = (c, x) => { const F = finData(c, x), t = Math.round(F.vol / 100) / 10; return [[F.dur, "min"], t >= .1 ? [t, t >= 2 ? "tonnes" : "tonne"] : [null], F.recs.length ? [F.recs.length, F.recs.length > 1 ? "records" : "record"] : [null]]; };
function finishCard(c, x){
  const {recs, vol, dv, dur} = finData(c, x), mob = sessions("mobilite")[0];
  /* 2.140 : une phrase au lieu de trois cases, les records par leur nom, et plus rien à remplir : l'effort se déduit des réserves */
  const t = Math.round(vol / 100) / 10, line = [dur ? `${dur} min` : "", t >= .1 ? `${fk(t)} tonne${t >= 2 ? "s" : ""} soulevée${t >= 2 ? "s" : ""}` : "", dv ? `${Math.abs(dv)} % de ${dv > 0 ? "plus" : "moins"} que la dernière fois` : ""].filter(Boolean).join(", ");
  return `<section class="finish fc"><h2>Séance terminée</h2>${line ? `<p>${line}.</p>` : ""}
    ${recs.length ? `<div class="recs">${recs.map(r => `<div><span>${esc(r.n)}</span><b>record, +${r.d} %</b></div>`).join("")}</div>` : ""}
    ${foApresHtml(x, c, Object.entries(P().fo || {}).filter(([k, a]) => a.d === c.date && !a.fini && x.ex.some(e => e.k === k)).map(([k, a]) => ({...a, k}))[0])}
    <details class="fc-d"${c.rpe ? " open" : ""}><summary>${c.rpe ? "Séance ressentie" : "Dire comment tu l'as ressentie"}</summary><div class="scale">${[1,2,3,4,5,6,7,8,9,10].map(v => `<button data-act="rpe" data-v="${v}" aria-pressed="${num(c.rpe) === v}">${v}</button>`).join("")}</div><div class="scale-ends"><span>1 · très facile</span><span>10 · à fond</span></div></details></section>
    <div class="sec">${watchBlock(wday() + "_" + x.id, c.watch)}</div>
    ${mob ? `<button class="sm-l" style="margin-top:10px" data-act="open" data-k="${mob.id}"><span><b>${esc(mob.name)}</b><small>${esc(subOf(mob))}</small></span>${I.chev}</button>` : ""}`;
}

/* ============================== PARTAGÉ ============================== */
/* barre chargée : disques olympiques, épaisseurs à l'échelle */
const PL = [[25,"var(--red)",17,82],[20,"var(--blue)",15,82],[15,"var(--yellow)",13,82],[10,"var(--green)",11,82],[5,"var(--white)",9,56],[2.5,"var(--red)",7,44],[1.25,"var(--chrome)",6,36]];
function plateList(kg){ let side = (kg - 20) / 2; const out = []; if (side <= 0) return out; for (const p of PL) while (side >= p[0] - 1e-9) { out.push(p); side -= p[0]; } return out; }
function collapse(pl){ const out = []; pl.forEach(p => { const l = out[out.length-1]; if (l && l[0] === p[0]) l[2]++; else out.push([p[0], p[1], 1]); }); return out; }
function barbell(kg){
  const pl = plateList(kg), cy = 46; let x1 = 112, x2 = 248, parts = "";
  pl.forEach(([w, c, t, h]) => { x1 -= t + 1.5; parts += `<rect x="${x1}" y="${cy - h/2}" width="${t}" height="${h}" rx="2.5" fill="${c}"/><rect x="${x1}" y="${cy - h/2}" width="${t}" height="3" rx="1.5" fill="#fff" opacity=".18"/>`; x2 += 1.5; parts += `<rect x="${x2}" y="${cy - h/2}" width="${t}" height="${h}" rx="2.5" fill="${c}"/><rect x="${x2}" y="${cy - h/2}" width="${t}" height="3" rx="1.5" fill="#fff" opacity=".18"/>`; x2 += t; });
  const lab = pl.length ? "Par côté : " + pl.map(p => fk(p[0])).join(" + ") + " kg" : "Barre seule";
  return `<svg class="barbell" viewBox="0 0 360 92" role="img" aria-label="${esc(lab)}"><rect x="6" y="${cy-3}" width="348" height="6" rx="3" fill="var(--chrome)"/><rect x="${x1-7}" y="${cy-7}" width="7" height="14" rx="2" fill="var(--chrome)"/><rect x="${x2}" y="${cy-7}" width="7" height="14" rx="2" fill="var(--chrome)"/><rect x="112" y="${cy-11}" width="5" height="22" rx="1.5" fill="var(--chrome)"/><rect x="243" y="${cy-11}" width="5" height="22" rx="1.5" fill="var(--chrome)"/>${parts}</svg>
  <div class="plates">${pl.length ? `<span>Par côté</span>` + collapse(pl).map(([w, c, n]) => `<span><i class="dot" style="--k:${c}"></i>${n > 1 ? n + " × " : ""}${fk(w)}</span>`).join("") : "<span>Barre seule, 20 kg</span>"}</div>`;
}
/* Montée en charge : complète sur le premier gros mouvement d'un groupe musculaire, une série de rappel ensuite.
   Barre seule d'abord, puis des paliers qui raccourcissent en reps à mesure que la charge monte. */
const WARM_G = ["explo", "jambes", "post", "pousse", "tire"];
function warmSets(ex, kg, first){
  if (kg == null || noLoad(ex) || ex.t === "carry" || !WARM_G.includes(catEx(ex.k)?.g || ex.g)) return [];
  const st = ex.load === "hal" ? 2 : ex.step || 2.5, ex3 = ex.t === "explo", R = r => ex3 ? Math.min(r, 3) : r;
  if (ex.load === "lest") return first ? [{t:"Poids du corps", r:R(5)}, ...(kg >= 10 ? [{t:"+" + fk(rnd(kg * .5, st)) + " kg", r:R(3)}] : [])] : kg >= 10 ? [{t:"+" + fk(rnd(kg * .5, st)) + " kg", r:R(3)}] : [];
  if (kg < (ex.load === "hal" ? 14 : 30)) return [];
  if (!first) return [{t:fk(rnd(kg * .7, st)) + " kg", r:R(3)}];
  const steps = kg >= 100 ? [[.4, 5], [.6, 3], [.75, 2], [.87, 1]] : kg >= 60 ? [[.5, 5], [.7, 3], [.85, 1]] : [[.5, 5], [.75, 2]];
  const out = ex.bar && kg >= 40 ? [{t:"Barre seule", r:R(8), kg:20}] : [];
  steps.forEach(([p, r]) => { const w = rnd(kg * p, st); if (w > (out[out.length - 1]?.kg ?? 0) + st / 2 && w < kg && (!ex.bar || w > 20)) out.push({t:fk(w) + " kg", r:R(r), kg:w}); });
  return out;
}
/* Premier exercice de son groupe dans la séance du jour ? */
const warmFirst = (L, i) => { const g = x => catEx(x.k)?.g || x.g; return !L.slice(0, i).some(e => g(e) === g(L[i]) && !noLoad(e)); };
function lastLine(h, ex){
  if (!h) return ""; const d = pd(h.date), days = Math.round((pd(wday()) - d) / 864e5), nl = noLoad(ex);
  const when = days === 7 ? `${DAYN[d.getDay()]} dernier` : days < 7 ? DAYN[d.getDay()] : fmtDate(h.date, {weekday:"short", day:"numeric", month:"short"});
  return `<div class="last"><span>${esc(when)}</span><b>${h.sets.map(x => nl ? esc(x.r) : `${fk(num(x.kg))}<i>×</i>${esc(x.r ?? "–")}`).map(t => `<span class="ls">${t}</span>`).join(" ")}${nl ? ` <small>${repsLabel(ex)}</small>` : ""}</b></div>`;
}

/* ---------- remplacement rapide ---------- */
function swapSheet(i, perm = false){
  const x = cs(), plan = x.ex[i], c = cur(), now = exsToday(x, c)[i], alts = alternatives(plan, x).filter(e => e.id !== now.k);
  sheetState.swap = {i, perm};
  openSheet(`<h2>Remplacer ${esc(plan.n)}</h2><p class="small">Des exercices qui travaillent la même chose${P().equip !== "complete" ? " avec ton matériel" : ""}, sans ceux que tu évites ni ceux qui chargent une douleur.</p>
    <div class="field" style="margin-top:10px">${seg("swap-perm", perm ? 1 : 0, [[0,"Juste aujourd'hui"],[1,"Pour de bon"]])}</div>
    <div class="list" style="margin-top:10px">${alts.map(e => `<button class="li co-li2" data-act="swap-go" data-k="${e.id}">${coMini(e)}<span><b>${esc(e.n)}</b><span>${esc(CATALOG.GROUPS[e.g])} · ${e.s} × ${e.r[0] === e.r[1] ? e.r[0] : e.r[0] + "-" + e.r[1]}</span></span><span class="chev">${I.chev}</span></button>`).join("") || `<p class="small" style="padding:14px">Pas d'équivalent évident dans le catalogue.</p>`}</div>
    ${now.from ? `<button class="btn block sec" style="margin-top:10px" data-act="swap-undo">Revenir à ${esc(plan.n)}</button>` : ""}
    <button class="btn block line" style="margin-top:10px" data-act="swap-all">${I.search}Tout le catalogue</button>`);
}
const exByIndex = i => exsToday(cs(), cur())[+i];
function quickSave(){
  document.activeElement?.blur?.();
  const x = cs(), c = cur(), L = exsToday(x, c), R = state.qd?.rows; if (!R || R.length !== L.length) { render(); return; }
  const bad = L.find((ex, i) => R[i].n && ((!noLoad(ex) && R[i].kg == null) || R[i].r == null)); if (bad) { toast(`${bad.n} : indique ${noLoad(bad) ? "les " + repsLabel(bad) : "la charge et les reps"}.`); return; }
  c.sets ||= {}; c.skip ||= {};
  L.forEach((ex, i) => { const r = R[i], kg = noLoad(ex) ? null : r.kg, arr = (c.sets[ex.k] || []).filter(z => z && z.done);
    arr.forEach(z => { if (z.q) { z.kg = kg; z.r = r.r; } });
    const out = arr.slice(0, r.n); while (out.length < r.n) out.push({kg, r:r.r, rir:ex.rir ? ex.rir[0] : 2, done:true, q:true});
    if (out.length) c.sets[ex.k] = out; else delete c.sets[ex.k];
    if (r.n < r.plan) c.skip[ex.k] = true; else delete c.skip[ex.k]; });
  foMarque(c); putLog(c); const sk = L.filter((ex, i) => !R[i].n).length, part = L.filter((ex, i) => R[i].n && R[i].n < R[i].plan).length;
  state.quick = false; state.qd = null; state.draft = {}; state.open = null; render();
  toast(`Séance enregistrée${sk ? ` · ${sk} sauté${sk > 1 ? "s" : ""}` : ""}${part ? ` · ${part} incomplet${part > 1 ? "s" : ""}` : ""}.`);
}
function logSet(i, v){
  const x = cs(), ex = exByIndex(i), c = cur(), key = state.sel + ":" + ex.k, d = state.draft[key] || {}, dir = typeof diOn === "function" && diOn();
  const kg = noLoad(ex) ? null : num(d.kg), r = num(d.r);
  if ((!noLoad(ex) && kg == null) || r == null) { toast(noLoad(ex) ? `Indique les ${repsLabel(ex)}.` : "Indique la charge et les reps."); return; }
  c.sets = c.sets || {}; const arr = c.sets[ex.k] = c.sets[ex.k] || [];
  if (state.edit && state.edit.k === ex.k) { const idx = state.edit.i; arr[idx] = {...arr[idx], kg, r, rir:+v, done:true}; state.edit = null; delete state.draft[key]; putLog(c); render(); toast(`Série ${idx + 1} modifiée.`); return; }
  const idx = arr.filter(z => z && z.done).length, before = JSON.stringify(arr);
  arr.splice(idx, arr.length - idx, {kg, r, rir:+v, done:true, t:Date.now()}); foMarque(c);
  putLog(c);
  const L = exsToday(x, c), es = exState(ex, c), allDone = L.every(e => exState(e, c).done), grp = ssGroups(L)[+i];
  let rest = es.done ? ex.rest : foPause(ex, c), label = ex.n, next = false; /* 4.8 : le repos suit ce que la série a coûté */
  if (grp) {
    const g = grp.g, nx = g.slice(g.indexOf(+i) + 1).find(k => !exState(L[k], c).done);
    if (nx != null) { state.open = nx; rest = 15; label = "Enchaîne : " + L[nx].n; next = true; }
    else { const first = g.find(k => !exState(L[k], c).done), after = L.findIndex(e => !exState(e, c).done); state.open = first != null ? first : after < 0 ? null : after; rest = Math.max(...g.map(k => L[k].rest)); label = state.open != null ? L[state.open].n : ""; next = first == null; }
  } else if (es.done) { const nx = L.findIndex(e => !exState(e, c).done); state.open = nx < 0 ? null : nx; label = L[state.open]?.n || ""; next = true; }
  render();
  const undo = () => { const c2 = cur(); c2.sets[ex.k] = JSON.parse(before); putLog(c2); if (!exState(ex, c2).done) state.open = +i; state.draft[key] = {n:idx, kg, r}; if (dir && state.sub === x.id) state.mode = "direct"; stopRest(); render(); };
  const art = document.getElementById("ex" + i); if (art) { const ds = art.querySelectorAll(".ds"); popFx(ds[ds.length - 1]); const pf = art.querySelectorAll(".pips i.f"); popFx(pf[pf.length - 1]); if (es.done) popFx(art.querySelector(".badge")); }
  /* 2.136 : la dernière série ouvre l'écran de fin (la tour, une fenêtre de plus) ; le détail attend dessous */
  if (allDone && wday() === today()) foTick(true); finShow.dit = allDone && wday() === today() ? foApresDit(x, c) : "";
  const fin = allDone && wday() === today() && finShow(x, finSalle(c, x), undo); finShow.dit = "";
  if (allDone) setTimeout(() => { const f = document.querySelector(".finish"); if (f) { f.scrollIntoView({behavior:fin ? "auto" : "smooth", block:"center"}); if (!fin) { popFx(f); burst(f); } } }, fin ? 300 : 80);
  if (allDone) SFX.finish(); else if (es.done) SFX.done(); else SFX.set(idx);
  if (!allDone) startRest(rest, label, next); else stopRest();
  if (state.open != null && state.open !== +i) setTimeout(() => document.getElementById("ex" + state.open)?.scrollIntoView({behavior:"smooth", block:"start"}), 60);
  /* 2.136 : le message et « Annuler » s'affichent dans le chrono, cinq secondes : plus rien ne couvre la série suivante */
  const did = `${kg != null ? fk(kg) + " × " : ""}${r}${noLoad(ex) ? " " + repsLabel(ex) : ""}, réserve ${v >= 4 && ex.t !== "carry" ? "4+" : v}`;
  if (!allDone) { timer.say = {t:`Série ${idx + 1} notée`, s:did, fn:undo, until:Date.now() + 5000}; tickTimer(); if (dir) { DI.did = {n:ex.n, t:`Série ${idx + 1} : ${diTxt(ex, kg, r)}, réserve ${v >= 4 && ex.t !== "carry" ? "4+" : v}`, fn:undo}; diRested(); } } else if (!fin) toast(`Série ${idx + 1} : ${did}.`, "Annuler", undo);
}

/* ce que font ses boutons */
agir({
  "swap-perm": (b, {v}) => { sheetState.swap.perm = v === "1"; setPressed(b); },
  "edit-mode": () => { state.mode = "edit"; state.edit = null; render(); toTop(); },
  toggle: b => { const i = +b.dataset.i; state.open = state.open === i ? -1 : i; state.edit = null; render(); if (state.open === i) document.getElementById("ex" + i)?.scrollIntoView({block:"nearest", behavior:"smooth"}); },
  forme: (b, {k}) => { const c = cur(); c.forme = k; putLog(c); state.draft = {}; render(); },
  "d-step": b => { const ex = exByIndex(b.dataset.i), key = state.sel + ":" + ex.k, d = state.draft[key]; if (!d) return; const f = b.dataset.f, dir = +b.dataset.d;
      if (f === "kg" && d.kg == null) d.kg = ex.load === "lest" ? 0 : ex.load === "hal" ? 10 : ex.bar ? 20 : 10;
      else d[f] = f === "kg" ? foVers(foPalier(ex), num(d.kg) || 0, dir) : Math.max(0, (num(d[f]) || 0) + dir * repStep(ex));
      const inp = document.querySelector(`input[data-draft="${f}"][data-i="${b.dataset.i}"]`); if (inp) { inp.value = f === "kg" ? fin(d[f]) : d[f]; inp.style.setProperty("--len", lenOf(inp.value)); }
      if (f === "kg") { const art = document.getElementById("ex" + b.dataset.i); if (ex.bar && !art?.querySelector(".barbell")) { render(); return; } const big = art?.querySelector(".load .big"); if (big) big.firstChild.nodeValue = fk(d.kg); const bb = art?.querySelector(".barbell"); if (bb && ex.bar) { const wrap = document.createElement("div"); wrap.innerHTML = barbell(d.kg); bb.nextElementSibling?.remove(); bb.replaceWith(...wrap.childNodes); } } },
  log: (b, {v}) => logSet(b.dataset.i, +v),
  wu: (b, {v}) => { (state.wu ||= {})[v] = !state.wu[v]; b.setAttribute("aria-pressed", String(state.wu[v])); },
  "q-mode": (b, {v}) => { state.quick = v === "1"; state.qd = null; state.open = null; render(); },
  "q-n": b => { const r = state.qd?.rows?.[+b.dataset.i]; if (!r) return; r.n = clamp(r.n + +b.dataset.d, 0, r.plan + 3); render(); },
  "q-save": () => quickSave(),
  "edit-set": b => { const ex = exByIndex(b.dataset.i); state.edit = {k:ex.k, i:+b.dataset.j}; delete state.draft[state.sel + ":" + ex.k]; render(); },
  "edit-cancel": () => { const ex = exsToday(cs(), cur()).find(z => z.k === state.edit?.k); state.edit = null; if (ex) delete state.draft[state.sel + ":" + ex.k]; render(); },
  "del-set": b => { const ex = exByIndex(b.dataset.i), c = cur(); (c.sets[ex.k] || []).splice(state.edit.i, 1); state.edit = null; delete state.draft[state.sel + ":" + ex.k]; putLog(c); render(); toast("Série supprimée."); },
  "clear-sess": () => openSheet(`<h2>Effacer la séance du jour ?</h2><p class="small">Toutes les séries de ${esc(cs().name)} notées aujourd'hui seront supprimées.</p><button class="btn block dng" style="margin-top:12px" data-act="clear-go">Effacer</button>`),
  "clear-go": () => { delete DB.logs[logId(wday(), state.sel)]; persist(); state.draft = {}; state.open = null; closeSheet(); stopRest(); render(); toast("Séance effacée."); },
  "ex-note": (b, {k}) => exNoteSheet(k),
  "ex-note-save ex-note-del": (b, {k, a}) => { const t = a === "ex-note-del" ? "" : ($("#exnote-t")?.value || "").trim().slice(0, 200); DB.exNotes ||= {}; if (t) DB.exNotes[k] = t; else delete DB.exNotes[k]; persist(); closeSheet(); render(); toast(t ? "Note enregistrée." : "Note effacée."); },
  "skip-ex unskip-ex": (b, {a}) => { const ex = exByIndex(b.dataset.i), c = cur(); if (!ex) return; c.skip = c.skip || {}; c.sets = c.sets || {};
      if (a === "skip-ex") c.skip[ex.k] = true; else delete c.skip[ex.k]; putLog(c);
      const L = exsToday(cs(), c), allDone = L.every(e => exState(e, c).done), nx = currentEx(c); state.open = a === "unskip-ex" ? +b.dataset.i : nx < 0 ? null : nx;
      render(); if (a === "skip-ex") { toast(allDone ? "Exercice sauté. Séance terminée !" : `${ex.n} : sauté.`, "Annuler", () => { delete c.skip[ex.k]; putLog(c); state.open = +b.dataset.i; render(); }); if (allDone) { SFX.finish(); stopRest(); setTimeout(() => { const f = document.querySelector(".finish"); if (f) { f.scrollIntoView({behavior:"smooth", block:"center"}); popFx(f); } }, 80); } else if (state.open != null) setTimeout(() => document.getElementById("ex" + state.open)?.scrollIntoView({behavior:"smooth", block:"start"}), 60); } },
  swap: b => swapSheet(+b.dataset.i),
  "swap-go": (b, {k}) => { const s = cs(), i = sheetState.swap.i, plan = s.ex[i], e = exFromCat(k); if (!e || !plan) return;
      if (sheetState.swap.perm) { s.ex[i] = {...e, ss:plan.ss}; const c = getLog(wday(), s.id); if (c?.swap) { delete c.swap[plan.k]; putLog(c); } toast(`« ${plan.n} » remplacé par « ${e.n} » dans la séance.`); }
      else { const c = cur(); c.swap = {...(c.swap || {}), [plan.k]:e}; putLog(c); toast(`Aujourd'hui : ${e.n} à la place de ${plan.n}.`); }
      state.draft = {}; persist(); closeSheet(); render(); },
  "swap-undo": () => { const c = cur(), plan = cs().ex[sheetState.swap.i]; if (c.swap) delete c.swap[plan.k]; putLog(c); state.draft = {}; closeSheet(); render(); toast(`Retour à ${plan.n}.`); },
  "swap-all": () => { const i = sheetState.swap.i; closeSheet(); pickSheet("swap", i); },
  express: (b, {v}) => { const c = cur(); c.express = v === "1"; putLog(c); state.open = null; state.draft = {}; render(); }
});
famille("fo-", (a, b) => foClick(b));
champ("[data-draft]", {fini: t => { const ex = exByIndex(t.dataset.i), d = state.draft[state.sel + ":" + ex.k]; if (d) { d[t.dataset.draft] = num(t.value); renderSoon(); } }});
champ("[data-q]", {frappe: t => { const r = state.qd?.rows?.[+t.dataset.i]; if (r) r[t.dataset.q] = num(t.value); t.classList.toggle("need", num(t.value) == null); }, fini: t => { const r = state.qd?.rows?.[+t.dataset.i]; if (r) r[t.dataset.q] = num(t.value); }});
sorte("salle", x => { state.sel = x.id; return state.mode === "edit" ? renderSalleEdit(x) : state.mode === "direct" ? renderDirect(x) : renderSalle(x); });
