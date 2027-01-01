/* Tako · pages/jeu/jeu.js
   Mon jeu : ton arbre à toi, et le plan d'un cours. */
"use strict";
const jPlay = e => { const f = jFiche(jTechOf(e)); return f ? `<button class="jc-pl" data-act="fk-at" data-k="${esc(f.v.id)}" data-v="${f.v.ch[f.i].t || 0}" aria-label="Revoir le passage">${I.play}</button>` : ""; };
/* Où mène une branche, en une ligne */
/* 2.137 : aller à une situation, c'est ouvrir ton jeu et l'amener sous les yeux. Une situation cachée (x) vit sous la ligne de son action. */
function jGoTo(id){
  const inl = s => s && s.id !== JROOT && (s.x || (jEnd(s) && !jOut(s.id).length)), to = {st:"p:" + JROOT, o:null}; let s = jS(id), g = 0;
  while (inl(s) && g++ < 60) { const e = jIn(s.id)[0]; if (!e) break; if (!to.o) to.o = "e:" + e.id; else if (e.w === "moi") pnOpen().add("e:" + e.id); s = jS(e.a); }
  if (s && !inl(s)) to.st = "p:" + s.id; state.pnTo = to; go("jeu", "mien");
}
/* Le choix du jeu, quand il y en a plusieurs ; créer, renommer et supprimer sont dans « Plus » */
function jGameBar(){
  const G = jGames(), cur = P().jeuId;
  return `<div class="jg">${Object.entries(G).map(([id, g]) => `<button class="jg-c" data-act="jx-game" data-k="${id}" aria-pressed="${id === cur}">${esc(g.n)}</button>`).join("")}</div>`;
}
function jGameSheet(id){
  const g = id ? jGames()[id] : null;
  openSheet(`<h2>${g ? "Ce jeu" : "Nouveau jeu"}</h2><p class="small">${g ? "" : "Un autre arbre, qui part de son propre départ : en gi, en no-gi, ton jeu de garde, ton jeu debout…"}</p>
    <div style="margin-top:12px">${field("jg-n", "Nom", g?.n || "", `maxlength="30" placeholder="Ex. : No-gi, Jeu de garde, Debout"`)}</div>
    ${g ? "" : field("jg-r", "Le départ", "", `maxlength="50" placeholder="Début du combat : on checke"`)}
    <button class="btn block" style="margin-top:14px" data-act="jx-gsave" data-k="${id || ""}">${g ? "Renommer" : "Créer"}</button>
    ${g && Object.keys(jGames()).length > 1 ? `<button class="btn block line" style="margin-top:8px;color:var(--rouge)" data-act="jx-gdel" data-k="${id}">${I.trash}Supprimer ce jeu</button>` : ""}`);
}
/* ---------- La page Mon jeu (2.138) ----------
   Ton jeu d'abord : ses positions par leur nom, chacune s'ouvre d'un toucher. Puis le plan de chaque cours : son image, d'où il part, ce qu'il contient. */
const mjSum = M => `${pl(M.st.length, "position")} · ${pl(M.nO, "option")}`, mjNom = n => !n || n === "Mon jeu" ? "Ton jeu" : n;
/* D'où part un plan : les positions où aucune option n'arrive */
const mjDe = M => { const L = M.st.filter(s => !s.from.size && s.rows.length).map(s => s.n); return (L.length ? L : M.st.slice(0, 1).map(s => s.n)).map((n, i) => i ? jLow(n) : n).join(", "); };
function renderJeu(){
  setAccent("var(--tapis)"); if (jGc()) persist();
  if (state.crf) { const cv = vidOf(state.crf); if (cv && (cv.ch || []).length) return crfPlanView(cv); state.crf = null; }
  if (state.jxEdit) return jMineView();
  PN.key = null; const plans = VIDEOS.filter(x => (x.ch || []).length > 1), G = Object.entries(jGames()).filter(([, g]) => (g.e || []).length), cur = G.find(([id]) => id === P().jeuId) || G[0], others = G.filter(z => z !== cur);
  const M = cur ? pnJeu(cur[0]) : null, due = cur && cur[0] === P().jeuId ? jRevDue().length : 0, max = pnPc() ? 12 : 5, L = M ? M.st.length <= max + 1 ? M.st : M.st.slice(0, max) : [];
  const mine = cur ? `<section class="mj-me"><button class="mj-p" data-act="jx-open" data-k="${esc(cur[0])}"><span><b style="${bigT(mjNom(cur[1].n), 30)}">${esc(mjNom(cur[1].n))}</b><small>${mjSum(M)}${M.nQ ? ` · ${M.nQ} sans réponse` : ""}</small></span>${I.chev}</button>
      ${L.map(s => { const [t, k] = pnCompte(M, s); return `<button class="mj-r" data-act="jx-open" data-k="${esc(cur[0])}" data-v="${esc(s.id)}"><b>${esc(s.n)}</b><small class="${k}">${t}</small></button>`; }).join("")}
      ${L.length < M.st.length ? `<button class="mj-r tout" data-act="jx-open" data-k="${esc(cur[0])}"><b>Les ${M.st.length} positions</b></button>` : ""}
      ${due ? `<div class="mj-b"><button class="btn block cta mj-rev" data-act="jx-rev">Réviser ton jeu · ${pl(Math.min(12, due), "question")}</button></div>` : ""}</section>`
    : `<section class="mj-me"><div class="mj-v"><h2>Écris ton jeu</h2><p>Tes positions, ce que tu y fais, ce qu'il peut répondre. ${plans.length ? "Pars du plan d'un cours et garde ce qui te va." : ""}</p></div>
      <div class="mj-b">${plans.length ? `<button class="btn block cta" data-act="crf-from">Partir d'un cours</button><button class="btn block sec" data-act="jx-edit">Écrire le mien</button>` : `<button class="btn block cta" data-act="jx-edit">Écrire mon jeu</button>`}</div></section>`;
  ecris(`<header class="top"><div><h1 class="mot">Mon jeu</h1></div></header>` + mine
    + (others.length ? `<section class="sec"><h2>Tes autres jeux</h2><div class="mj-l">${others.map(([id, g]) => { const M = pnJeu(id); return `<button class="mj-c jeu" data-act="jx-open" data-k="${esc(id)}"><span><b>${esc(mjNom(g.n))}</b><small class="de">Depuis : ${esc(mjDe(M))}</small><small>${mjSum(M)}</small></span>${I.chev}</button>`; }).join("")}</div></section>` : "")
    + `<section class="sec"><h2>Plans de cours</h2>${plans.length ? `<div class="mj-l">${plans.map(x => { const M = pnCoursLu(x); return `<button class="mj-c" data-act="crf-open" data-k="${esc(x.id)}"><span class="cv-i">${cvImg(x)}</span><span><b>${esc(x.n)}</b><small class="de">Depuis : ${esc(mjDe(M))}</small><small>${mjSum(M)}</small></span></button>`; }).join("")}</div>` : `<p class="small">Chaque cours du Dojo apparaît ici avec son plan.</p>`}</section>`);
}
/* Ton jeu, ouvert : le même plan que pour un cours, avec de quoi l'écrire */
function jMineView(){
  vSync();
  const M = pnJeu(), G = Object.keys(jGames()).length, n = jGames()[P().jeuId].n, vide = !M.nO && !M.nR;
  ecris(`${backTo("jeu", "Mon jeu")}<header class="top pn-top"><div><h1 style="${bigT(mjNom(n), 34)}">${esc(mjNom(n))}</h1><p class="sub">${vide ? "Ton combat depuis le check : tes options, ses réactions, tes réponses." : mjSum(M) + (M.nR ? ` · ${pl(M.nR, "réaction")}` : "")}</p></div></header>
    ${G > 1 ? jGameBar() : ""}${pnHtml(M)}
    <details class="cf-adv" data-menu><summary>Plus <small>· partir d'un cours, plusieurs jeux</small></summary><div class="mj-plus">
      ${VIDEOS.some(x => (x.ch || []).length > 1) ? `<button class="btn block sec" data-act="crf-from">${I.tecole}Ajouter le plan d'un cours</button>` : ""}
      <button class="btn block sec" data-act="jx-gedit">${I.pencil}Renommer${G > 1 ? " ou supprimer" : ""} ce jeu</button><button class="btn block sec" data-act="jx-gnew">${I.add}Nouveau jeu</button></div></details>`);
  pnAfter();
}
/* ---------- Les feuilles ---------- */
const jChips = (L, tgt) => L.map(n => `<button class="chip" data-act="jx-fill" data-k="${tgt}" data-v="${esc(n)}">${esc(n)}</button>`).join("");
function jEdgeSheet(a, w, eid, tech, fiche){
  const e = eid ? jE(eid) : null, s = jS(a), b = e ? jS(e.b) : null; w = e?.w || w;
  const t0 = tech ? techOf(tech) : e ? jTechOf(e) : null, fc = fiche ? vidOf(fiche[0])?.ch[fiche[1]] : null;
  sheetState.jx = {a, w, id:e?.id || null, t:t0?.id || null, f:fc ? fiche : null};
  const known = jeu().s.filter(x => x.id !== a && !x.x).map(x => x.n), sug = JSUG.filter(n => !known.some(k => jNorm(k) === jNorm(n)));
  const free = w === "moi" && !fc ? (DB.techs || []).filter(t => (!jPlaced(t.id) && !t.nojeu) || t.id === t0?.id).slice(0, 12).map(t => t.n) : [];
  openSheet(`<h2>${w === "moi" ? "Ce que tu fais" : "Ce qu'il peut faire"}</h2><p class="small">${s?.x ? esc(jLbl(s)) : `Depuis « ${esc(s?.n || "")} »`}</p>
    <div style="display:flex;flex-direction:column;gap:12px;margin-top:12px">
      ${field("jq-n", w === "moi" ? "Je fais" : "Il fait", e?.n || t0?.n || fc?.n || "", `maxlength="90" placeholder="${w === "moi" ? "Ex. : single leg, sous-crochet, garde papillon" : "Ex. : il sprawl, il casse ma posture, il passe en knee cut"}"`)}
      ${free.length ? `<div class="chips">${jChips(free, "jq-n")}</div>` : ""}
      ${field("jq-b", (w === "moi" ? "Et ça t'amène à" : "Et là, tu te retrouves") + " <small>(facultatif)</small>", b && !b.x ? b.n : "", `maxlength="50" placeholder="Une position, si ça change : ${w === "moi" ? "son dos, soumission…" : "sous le côté…"}"`)}
      <p class="small" style="margin:-6px 0 0">Laisse vide si c'est juste une action : la suite s'accroche à elle.</p>
      ${known.length ? `<div class="field"><label>Déjà dans ton jeu (pour relier)</label><div class="chips">${jChips(known, "jq-b")}</div></div>` : ""}
      <details class="jx-more"><summary>Idées de situations</summary><div class="chips">${jChips(sug, "jq-b")}</div></details>
      ${e && w === "moi" && t0 ? (f => `<p class="small" style="margin:0">${f ? `De la fiche « ${esc(f.v.ch[f.i].n)} » · ${esc(VST[vkStatus(fkey(f.v, f.i))][0].toLowerCase())}. <button class="linkbtn" data-act="go" data-tab="ecole" data-sub="fiche:${esc(f.v.id)}:${f.i}">Ouvrir la fiche</button>` : `<button class="linkbtn" data-act="tech-edit" data-k="${t0.id}">Note et vidéo de la technique</button>`}</p>`)(jFiche(t0)) : ""}
    </div>
    <button class="btn block" style="margin-top:14px" data-act="jx-save">Enregistrer</button>
    ${e ? "" : `<button class="btn block sec" style="margin-top:8px" data-act="jx-save" data-v="again">${I.add}Enregistrer et ${w === "lui" ? "ajouter une autre réaction" : "ajouter une autre option"}</button>`}
    ${e ? `<button class="btn block line" style="margin-top:8px;color:var(--rouge)" data-act="jx-del" data-k="${e.id}">${I.trash}Supprimer cette branche</button>` : ""}`);
}
function jSitSheet(id){
  const s = jS(id); if (!s) return; const out = jOut(id), inn = jIn(id), node = nodeGuess(s.n), F = node ? nodeFiches(node, 4) : [];
  openSheet(`<h2>${esc(s.n)}</h2>
    ${inn.length ? `<p class="small">On y arrive par : ${inn.map(e => `${e.w === "moi" ? "" : "s'il "}${esc(e.n)}`).join(" · ")}</p>` : ""}
    <div style="display:flex;flex-direction:column;gap:12px;margin-top:12px">
      ${field("jq-sn", "Nom de la situation", s.n, `maxlength="50"`)}
      <div class="field"><label for="jq-note">Ce qu'il faut retenir ici</label><textarea id="jq-note" placeholder="Ex. : d'abord la tête, ne jamais rester à plat.">${esc(s.note || "")}</textarea></div></div>
    <div class="grid2" style="margin-top:12px"><button class="btn sm sec" data-act="jx-add" data-k="${id}" data-v="moi">${I.add}Je fais</button><button class="btn sm sec" data-act="jx-add" data-k="${id}" data-v="lui">${I.add}S'il fait</button></div>
    ${!jEnd(s) && id !== JROOT ? `<button class="btn sm block" style="margin-top:8px" data-act="pg-drill" data-k="j:${id}">Séance positionnelle d'ici</button>` : ""}
    ${F.length ? `<div class="bc-sec"><span class="eyebrow">Fiches du Dojo</span><div class="pg-fl">${F.map(([vid, i, n]) => `<button class="linkbtn" data-act="go" data-tab="ecole" data-sub="fiche:${esc(vid)}:${i}">${esc(n)}</button>`).join("")}</div></div>` : ""}
    <button class="btn block" style="margin-top:14px" data-act="jx-ssave" data-k="${id}">Enregistrer</button>
    ${id !== JROOT ? `<button class="btn block line" style="margin-top:8px;color:var(--rouge)" data-act="jx-sdel" data-k="${id}">${I.trash}Supprimer la situation${out.length ? " et sa suite" : ""}</button>` : ""}`);
}
function jPlaceSheet(tid, fiche){
  const t = tid ? techOf(tid) : null, n = t?.n || (fiche ? vidOf(fiche[0])?.ch[fiche[1]]?.n : ""); if (!n) return;
  const T = jTree(), L = jeu().s.filter(s => !jEnd(s) && s.id in T.home).sort((a, b) => T.depth[a.id] - T.depth[b.id]);
  openSheet(`<h2>Placer « ${esc(n)} »</h2><p class="small">Depuis quelle situation tu la fais ? Tu choisiras ensuite où elle t'amène.</p>
    <div class="list" style="margin-top:10px">${L.map(s => `<button class="li noic" data-act="jx-placeat" data-k="${s.id}" data-v="${t ? t.id : "f:" + fiche.join(":")}"><span><b>${esc(jLbl(s))}</b>${s.id === JROOT ? "" : `<span>${"· ".repeat(Math.min(T.depth[s.id], 4))}${esc(jIn(s.id)[0]?.n || "")}</span>`}</span><span class="chev">${I.chev}</span></button>`).join("")}</div>`);
}

/* ---------- Actions ---------- */
function jAct(a, k, v, b){
  const j = jeu();
  if (a === "jx-open") { if (jGames()[k]) P().jeuId = k; if (v) state.pnTo = {st:v, o:null}; persist(); a = "jx-edit"; }
  if (a === "jx-edit") { state.pnO = new Set(); state.crfHide = false; PN.back = null; go("jeu", "mien"); }
  else if (a === "jx-add") { closeSheet(); setTimeout(() => jEdgeSheet(k, v), 60); }
  else if (a === "jx-e") { const e = jE(k); if (e) jEdgeSheet(e.a, e.w, e.id); }
  else if (a === "jx-s") jSitSheet(k);
  else if (a === "jx-go") { if (v && jGames()[v] && v !== P().jeuId) { P().jeuId = v; persist(); } if (!jS(k)) return true; jGoTo(k); }
  else if (a === "jx-fill") { const el = $("#" + k); if (el) { el.value = v; if (k === "jq-n") { const t = (DB.techs || []).find(t => t.n === v); if (t) sheetState.jx.t = t.id; } } }
  else if (a === "jx-save") { const z = sheetState.jx; let n = String($("#jq-n")?.value || "").trim().slice(0, 90), bn = String($("#jq-b")?.value || "").trim().slice(0, 50);
    if (!n) { toast(z.w === "moi" ? "Écris ce que tu fais." : "Écris ce qu'il fait."); return true; }
    if (!z.t && !z.f) n = jClean(n, z.w);
    const snap = jSnap(); let e = z.id ? jE(z.id) : null; const old = e ? jS(e.b) : null, only = old && jIn(old.id).length === 1;
    let dest;
    if (!bn) { /* juste une action : la suite s'accroche à elle */
      if (old && (old.x || only)) { dest = old; old.x = 1; old.n = n; }
      else { dest = {id:uid("js"), n, note:"", x:1}; j.s.push(dest); } }
    else { dest = jFind(bn);
      if (old && only && (old.x || jNorm(old.n) !== jNorm(bn))) {
        if (dest && dest.id !== old.id) { /* rejoint une situation existante : la suite de l'action part avec */
          j.e.forEach(x => { if (x.a === old.id) x.a = dest.id; if (x.b === old.id && x !== e) x.b = dest.id; }); j.s = j.s.filter(x => x.id !== old.id); }
        else { delete old.x; old.n = bn; dest = old; } }
      if (!dest) { dest = {id:uid("js"), n:bn, note:""}; j.s.push(dest); } }
    if (!e) { e = {id:uid("je"), a:z.a, w:z.w}; j.e.push(e); }
    e.n = n; e.b = dest.id;
    if (z.w === "moi") { let t = z.t ? techOf(z.t) : jTechOf(e);
      if (t && t.n !== jCap(n) && !z.t) t.n = jCap(n);
      if (!t && z.f) { t = ficheTechObj(z.f[0], z.f[1]); if (t) { t.n = jCap(n); DB.techs.push(t); } }
      if (!t) { const fr = nodeGuess(jS(z.a)?.n) || nodeGuess(n) || "debout", to = (JEND.test(bn) ? "sub" : nodeGuess(bn) || toGuess(n));
        t = {id:uid("tech"), created:today(), updated:today(), n:jCap(n), from:fr, to, pos:NODE2POS[fr] || "Debout", disc:"both", status:"decouverte", review:false, video:null, note:"", jeu:1}; DB.techs.push(t); }
      e.t = t.id; }
    jPrune(); jGc(); persist(); closeSheet(); render();
    if (v === "again") { jEdgeSheet(z.a, z.w); setTimeout(() => $("#jq-n")?.focus(), 50); toast(`« ${n} » ajouté. ${z.w === "lui" ? "Une autre réaction ?" : "Une autre option ?"}`, "Annuler", () => { closeSheet(); jUndo(snap)(); }, 4000); return true; }
    toast(z.id ? "Branche modifiée." : !jEnd(dest) && !jOut(dest.id).length ? (z.w === "lui" ? "Ajouté. Et là, ta réponse ?" : "Ajouté. Et s'il réagit ?") : "Branche ajoutée.", "Annuler", jUndo(snap), 5000); }
  else if (a === "jx-del") { const snap = jSnap(); j.e = j.e.filter(e => e.id !== k); jPrune(); jGc(); persist(); closeSheet(); render(); toast("Branche supprimée.", "Annuler", jUndo(snap), 6000); }
  else if (a === "jx-ssave") { const s = jS(k), n = String($("#jq-sn")?.value || "").trim().slice(0, 50); if (!s) return true;
    if (n) { const other = jFind(n); if (other && other.id !== s.id) { toast("Une autre situation porte déjà ce nom."); return true; } s.n = n; }
    s.note = String($("#jq-note")?.value || "").slice(0, 600); persist(); closeSheet(); render(); }
  else if (a === "jx-sdel") { const snap = jSnap(); j.e = j.e.filter(e => e.b !== k && e.a !== k); j.s = j.s.filter(s => s.id !== k); jPrune(); jGc(); persist(); closeSheet(); render(); toast("Situation supprimée.", "Annuler", jUndo(snap), 6000); }
  else if (a === "jx-place") jPlaceSheet(k);
  else if (a === "jx-game") { P().jeuId = k; persist(); render(); }
  else if (a === "jx-gnew") jGameSheet(null);
  else if (a === "jx-gedit") jGameSheet(P().jeuId);
  else if (a === "jx-gsave") { const n = String($("#jg-n")?.value || "").trim().slice(0, 30); if (!n) { toast("Donne un nom à ce jeu."); return true; }
    if (k) jGames()[k].n = n;
    else { const id = uid("g"), r = String($("#jg-r")?.value || "").trim().slice(0, 50); jGames()[id] = {n, s:[{id:JROOT, n:r || "Début du combat : on checke", note:""}], e:[]}; P().jeuId = id; }
    persist(); closeSheet(); render(); }
  else if (a === "jx-gdel") { const snap = jSnap(), n = jGames()[k]?.n; delete P().jeux[k]; P().jeuId = Object.keys(P().jeux)[0]; jGc(); persist(); closeSheet(); render(); toast(`« ${n} » supprimé.`, "Annuler", jUndo(snap), 8000); }
  else if (a === "jx-rev") { const L = jRevDue().sort(() => Math.random() - .5).slice(0, 12); sheetState.jr = {L, i:0, ok:0, shown:false}; jRevSheet(); }
  else if (a === "jx-rshow") { if (sheetState.jr) { sheetState.jr.shown = true; jRevSheet(); } }
  else if (a === "jx-rok" || a === "jx-rko") jRevMark(a === "jx-rok");
  else if (a === "jx-react") { const [i, r] = v.split(":").map(Number); jReactSheet(k, i, r); }
  else if (a === "jx-reactat") { const p = v.split(":"), r = +p.pop(), i = +p.pop(); jReactAdd(k, p.join(":"), i, r); }
  else if (a === "jx-placef") jPlaceSheet(null, [k, +v]);
  else if (a === "jx-placeat") { closeSheet(); const f = v.startsWith("f:") ? [v.slice(2, v.lastIndexOf(":")), +v.slice(v.lastIndexOf(":") + 1)] : null; setTimeout(() => jEdgeSheet(k, "moi", null, f ? null : v, f), 60); }
  else return false;
  return true;
}
famille("jx-", (a, b, {k, v}) => jAct(a, k, v, b));
page("jeu", renderJeu, {nom: () => state.crf ? "Le plan" : state.jxEdit ? "Ton jeu" : "Mon jeu", affiche: s => aniG("jeu", !s && !state.crf && !state.jxEdit)});
/* les techniques avaient leur page : elles vivent dans Mon jeu */
quand("route", () => { if ((state.tab === "seances" || state.tab === "ecole") && state.sub === "techniques") { state.tab = "jeu"; state.sub = null; } }, 5);
/* son adresse : « plan:<cours> », « mien » (ton jeu, ouvert), ou rien (la page Mon jeu) */
quand("va", (tab, sub) => { if (tab !== "jeu") return; const m = /^plan:(.+)$/.exec(sub || ""); state.crf = m ? m[1] : null; state.jxEdit = sub === "mien"; return null; });
/* de retour d'une fiche au plan : son option s'allume */
quand("arrive", (de, ou) => { const m = /^ecole\/fiche:(.+):(\d+)$/.exec(de || ""); if (m && ou === "jeu/plan:" + m[1]) requestAnimationFrame(() => pnWas("o:" + m[2])); });
tenir("onglet:jeu", () => [{t:jGames()[P().jeuId]?.e?.length ? "Ouvrir ton jeu" : "Écrire ton jeu", a:`data-act="jx-edit"`}, atOn() && {t:"Par position", a:`data-act="go" data-tab="ecole" data-sub="positions"`}, VIDEOS.some(x => (x.ch || []).length > 1) && {t:"Ajouter le plan d'un cours", a:`data-act="crf-from"`}]);
