/* Tako · pages/jeu/technique.js
   La page d'une technique de ton jeu, et son exercice de position. */
"use strict";
function drillHtml(d){
  const F = d.fiches || nodeFiches(d.node, 3);
  return `<div class="pg-dr"><span class="eyebrow">${esc(d.why)}</span><b>${esc(d.t)}</b>
    <dl><dt>Départ</dt><dd>${esc(d.dep)}</dd><dt>Toi</dt><dd>${esc(d.toi)}</dd><dt>Partenaire</dt><dd>${esc(d.lui)}</dd><dt>Volume</dt><dd>${esc(drillVol())}. À chaque fin d'action, on repart de la position.</dd></dl>
    ${F.length ? `<div class="pg-fl"><span class="small">Fiches :</span>${F.map(([vid, i, n]) => `<button class="linkbtn" data-act="go" data-tab="ecole" data-sub="fiche:${esc(vid)}:${i}">${esc(n)}</button>`).join("")}</div>` : ""}</div>`;
}
function drillSheet(id){
  const d = id ? drillOf(id) : null;
  openSheet(`<h2>Séance positionnelle</h2><p class="small">Une position de départ, un but pour chacun, et on recommence.</p>${d ? drillHtml(d) + `<button class="btn block" style="margin-top:14px" data-act="pg-rnd" data-k="${esc(id)}">${I.play}Lancer les ${drillRnd().n} rounds</button>` : `<p class="small">Ouvre une situation de ton jeu pour avoir sa séance.</p>`}`);
}

/* ---------- Fiche → ton jeu ---------- */
function pgFicheTech(v, i){
  const t = techOfFiche(v, i);
  if (t) { const je = typeof jeu === "function" ? jeu().e.find(x => x.t === t.id) : null;
    if (je) return `<button class="pg-ft" data-act="jx-go" data-k="${je.a}"><i style="--k:var(--tapis)"></i><span><b>Dans ton jeu</b><small>Depuis « ${esc(jLbl(jS(je.a)))} »</small></span>${I.chev}</button>`;
    return `<button class="btn sm block sec pg-ft-add" data-act="jx-place" data-k="${t.id}">${I.add}Placer dans mon jeu</button>`; }
  return `<button class="btn sm block sec pg-ft-add" data-act="pg-fiche-tech" data-k="${esc(v.id)}" data-v="${i}">${I.add}Ajouter à mon jeu</button>`;
}
function ficheToTech(vid, i){
  const v = vidOf(vid), c = v?.ch[i]; if (!c || techOfFiche(v, i)) return;
  const disc = /no.?gi|grappling/i.test(v.disc || "") ? "nogi" : /jjb|\bgi\b|kimono/i.test(v.disc || "") ? "jjb" : "both";
  const from = nodeFiche(c) || nodeGuess(v.n) || "garde", to = toGuess(c.n) || toGuess(c.idee) || (c.next?.length ? nodeGuess(c.next[0]) : null);
  const t = {id:uid("tech"), created:today(), updated:today(), n:String(c.n).slice(0, 60), from, to:to && to !== from ? to : null, pos:NODE2POS[from], disc, status:"decouverte", review:true, video:null, note:"", src:{v:v.id, c:i, n:c.n}};
  DB.techs.push(t); persist(); render(); if (typeof jPlaceSheet === "function") jPlaceSheet(t.id);
}

/* ---------- Actions ---------- */
function pgAct(a, k, v, b){
  if (a === "pg-drill") drillSheet(k || null);
  /* le chrono tourne avec le but de chacun sous les yeux */
  else if (a === "pg-rnd") { const d = drillOf(k); if (d) startRunner(null, "rounds", {R:{...drillRnd(), i:`Départ : ${d.dep}. Toi : ${d.toi}. Lui : ${d.lui}.`}}); }
  else if (a === "pg-fiche-tech") { if (typeof jPlaceSheet === "function") jPlaceSheet(null, [k, +v]); else ficheToTech(k, +v); }
  else return false;
  return true;
}
function techSheet(t, link, from){
  if (t && typeof techs === "function") techs();
  const z = sheetState.tech = {id:t?.id || null, from:t?.from || from || "garde", to:t ? t.to || "" : "", pos:t?.pos || CATALOG.POS[4], disc:t?.disc || (S(state.sub)?.disc) || "both", status:t?.status || "decouverte", review:t ? !!t.review : true, link:link || null};
  openSheet(`<h2>${t ? esc(t.n) : "Nouvelle technique"}</h2>
    <div style="display:flex;flex-direction:column;gap:12px;margin-top:12px">
      ${field("tq-n", "Nom", t?.n || "", `maxlength="60" placeholder="Ex. : triangle depuis la garde fermée"`)}
      ${t && typeof jeu === "function" && jeu().e.some(e => e.t === t.id) ? (e => `<button class="pg-ft" data-act="jx-go" data-k="${e.a}"><i style="--k:var(--tapis)"></i><span><b>Dans ton jeu</b><small>Depuis « ${esc(jLbl(jS(e.a)))} »</small></span>${I.chev}</button>`)(jeu().e.find(e => e.t === t.id)) : ""}
      ${t?.src && vidOf(t.src.v) ? `<button class="btn sm block sec" data-act="go" data-tab="ecole" data-sub="fiche:${esc(t.src.v)}:${t.src.c}">${I.play}Ouvrir sa fiche · ${esc(vidOf(t.src.v).n.slice(0, 40))}</button>` : ""}
      ${field("tq-video", "Lien vers une vidéo (optionnel)", t?.video || "", `inputmode="url" placeholder="https://…"`)}
      <div class="field"><label for="tq-note">Détails à retenir</label><textarea id="tq-note" placeholder="Ex. : couper l'angle, tirer la tête avant de fermer.">${esc(t?.note || "")}</textarea></div>
    </div>
    <button class="btn block" style="margin-top:14px" data-act="tech-save">Enregistrer</button>
    ${t ? `    ${t.video ? `<a class="btn block sm sec" style="margin-top:8px" href="${esc(t.video)}" target="_blank" rel="noopener">${I.play}Vidéo</a>` : ""}

    <button class="btn block line" style="margin-top:8px;color:var(--rouge)" data-act="del" data-v="tech" data-k="${t.id}">${I.trash}Supprimer</button>` : ""}`);
}

/* ce que font ses boutons */
agir({
  "tech-edit": (b, {k}) => techSheet(techOf(k)),
  "tech-save": () => { const z = sheetState.tech, n = String($("#tq-n")?.value || "").trim().slice(0, 60); if (!n) { toast("Donne un nom à la technique."); return; }
      let t = z.id ? techOf(z.id) : null; const fields = {n, pos:typeof NODE2POS !== "undefined" ? NODE2POS[z.from] || z.pos : z.pos, ...(typeof NODE2POS !== "undefined" ? {from:z.from, to:z.to && z.to !== z.from ? z.to : null} : {}), disc:z.disc, status:z.status, review:z.review, video:safeUrl($("#tq-video")?.value), note:String($("#tq-note")?.value || "").slice(0, 1000), updated:today()};
      if (t) Object.assign(t, fields); else { t = {id:uid("tech"), created:today(), ...fields}; DB.techs.push(t); }
      if (z.link && S(z.link)) { const d = getLog(wday(), z.link) || {kind:z.link, date:wday()}; d.techs = [...new Set([...(d.techs || []), t.id])]; putLog(d); }
      if ($("#tq-video")?.value.trim() && !fields.video) toast("Lien ignoré : il doit commencer par https://"); else toast(z.id ? "Technique enregistrée." : "Technique ajoutée.");
      persist(); closeSheet(); render(); }
});
famille("pg-", (a, b, {k, v}) => pgAct(a, k, v, b));
bloc("fiche/plus", pgFicheTech);
