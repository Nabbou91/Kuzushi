/* Tako · pages/dojo/biblio.js
   La bibliothèque partagée, à l'écran. */
"use strict";
/* Ouvert depuis un lien d'invitation */
function bibHash(){
  const m = BIB_RE.exec(location.hash || ""); if (!m) return;
  history.replaceState(null, "", location.pathname + location.search);
  const c = bibCfg(), url = `${location.origin}${location.pathname.replace(/index\.html$/, "")}#club=${m[1]}:${m[2]}`;
  if (!(c.repo === m[1] && c.code === m[2])) bibSet({repo:m[1], code:m[2]});
  /* Sur iPhone, un lien s'ouvre dans Safari, jamais dans l'app de l'écran d'accueil (qui a ses propres données) :
     on explique, et le lien est copié pour être collé dans l'app */
  const app = standalone();
  setTimeout(() => { go("ecole", "biblio"); bibLoad(true);
    if (app) return toast("Bienvenue dans la bibliothèque : prends les cours que tu veux.");
    openSheet(`<h2>Bienvenue dans la bibliothèque</h2><p class="small">Tu peux prendre des cours ici, dans Safari. Pour les avoir dans l'app Tako :</p>
      <ol class="small racc"><li>Si ce n'est pas fait : bouton Partager de Safari › <b>Sur l'écran d'accueil</b>.</li><li>Copie le lien d'invitation ci-dessous.</li><li>Dans l'app : Dojo, touche <b>+</b> en haut, puis <b>Coller</b>.</li></ol>
      <button class="btn block" data-act="bib-copy" data-k="${esc(url)}">Copier le lien d'invitation</button>`); }, 300);
}
function bibNameSheet(id){
  openSheet(`<h2>Ton prénom</h2><p class="small">Il s'affiche à côté des cours que tu partages, pour que tes amis sachent de qui ils viennent.</p>
    <div class="field"><input class="input" id="bib-name" maxlength="30" autocomplete="given-name" placeholder="Prénom"></div>
    <button class="btn block" style="margin-top:10px" data-act="bib-name" data-k="${esc(id)}">Partager</button>`);
  setTimeout(() => $("#bib-name")?.focus(), 60);
}
/* L'interrupteur d'un de tes cours : retiré (et retenu, pour ne pas repartir), ou remis */
function bibToggle(id){
  const s = (P().bibOut || {})[id];
  if (bibNo(id)) { delete P().bibNo[id]; persist(); render(); bibSweep(); return; }
  (P().bibNo ||= {})[id] = 1; persist(); render();
  if (s) bibUnshare(s.id);
}

/* ---------- Écran ---------- */
function renderBiblio(){
  const c = bibCfg(), can = clOn(), B = bibState.busy;
  const head = backTo("ecole", "Dojo") + H("Bibliothèque", "Les cours de tous ceux qui utilisent Tako. Prends ceux que tu veux : tes notes et tes révisions restent à toi.");
  if (!bibOn()) {
    ecris(head + `<div class="card"><p class="small" style="margin:0 0 8px">Tu as quitté la bibliothèque sur ce téléphone.</p>
        <button class="btn block" data-act="bib-back">Revenir dans la bibliothèque</button></div>`);
    return;
  }
  if (can && bibState.can == null && !bibState.sweep && !bibState.wait) bibSweep();
  if (!bibState.list && !bibState.err) bibLoad();
  const q = norm(bibState.q || ""), L = bibVus().filter(e => !q || norm(`${e.n} ${e.a} ${e.by} ${e.disc}`).includes(q));
  /* 2.148 : les mêmes affiches qu'au Dojo ; en toucher une dit ce qu'elle contient et propose de la prendre */
  const row = e => { const m = bibMine(e.id), a = vAuthor(e), st = B?.id === e.id ? `<small id="bib-prog" role="status">…</small>` : bibEst(e) ? `<small>Le tien</small>` : m ? (bibNewer(m) ? `<small class="bib-up">Nouvelle version</small>` : `<small class="bib-ok">${I.check}Pris</small>`) : `<small>Partagé par ${esc(e.by || "un ami")}</small>`;
    return `<button class="cv-c" data-act="bib-see" data-k="${esc(e.id)}"><span class="cv-i">${cvImg(m || {id:e.id, n:e.n, a:e.a, nf:e.nf, ch:[]})}</span><b>${esc(e.n)}</b><small>${a ? esc(a) + " · " : ""}${e.nf} fiche${e.nf > 1 ? "s" : ""}</small>${st}</button>`; };
  const mineList = can ? bibOwn() : [];
  ecris(head + `
    ${can && bibState.werr && !ajInv() ? `<div class="alert">${esc(bibState.werr)} <button class="linkbtn" data-act="bib-recheck">Réessayer</button></div>` : ""}
    ${bibState.err ? `<div class="alert">${esc(bibState.err)} <button class="linkbtn" data-act="bib-reload">Réessayer</button></div>` : ""}
    ${bibVus().length > 5 ? `<div class="field bib-q"><input class="input" id="bib-q" type="search" placeholder="Chercher un cours, un instructeur…" value="${esc(bibState.q || "")}"></div>` : ""}
    ${!bibState.list && !bibState.err ? `<p class="small">Chargement…</p>` : bibState.list && !bibState.list.length ? `<div class="note">La bibliothèque est vide pour l'instant.</div>` : ""}
    <div class="bib-l">${L.map(row).join("")}</div>
    ${ajInvLigne()}
    ${B && !B.id ? `<p class="small" id="bib-prog" role="status">${esc(B.what)}…</p>` : ""}
    ${can && mineList.length ? `<section class="sec"><h2>Ce que tu partages</h2><div class="list">${mineList.map(v => bibRow(v)).join("")}</div>
      <p class="small">Tes cours y vont tout seuls. Partent les fiches et leurs images, jamais la vidéo, tes notes ni tes révisions.</p></section>` : ""}
    <details class="fk-plus"><summary>Plus</summary><div class="fk-pl">
      ${can && mineList.length ? `<div class="field"><label for="bib-me">Ton prénom, affiché à côté de tes cours</label><input class="input" id="bib-me" maxlength="30" autocomplete="given-name" placeholder="Prénom" value="${esc(P().name || "")}"></div>` : ""}
      <button class="btn block line" data-act="bib-leave">Quitter la bibliothèque</button></div></details>`);
  bibTick();
  $("#bib-me")?.addEventListener("change", ev => { const n = ev.target.value.trim().slice(0, 30); if (n === (P().name || "")) return; P().name = n;
    Object.values(P().bibOut || {}).forEach(s => { s.sig = ""; }); persist(); bibSweep(); });
  $("#bib-q")?.addEventListener("input", ev => { bibState.q = ev.target.value; const cur = ev.target.selectionStart; render(); const i = $("#bib-q"); if (i) { i.focus(); try { i.setSelectionRange(cur, cur); } catch {} } });
}
function bibSee(e){
  const m = bibMine(e.id), up = m && bibNewer(m), mine = bibEst(e), own = mine ? Object.entries(P().bibOut || {}).find(([, x]) => x.id === e.id)?.[0] : m?.id, there = own && vidOf(own);
  const meta = [vAuthor(e), e.dur ? Math.round(e.dur / 60) + " min" : "", `${e.nf} fiche${e.nf > 1 ? "s" : ""}`, e.vid ? "vidéo " + e.vid : ""].filter(Boolean).join(" · "), par = `${mine ? "Partagé par toi" : `Partagé par ${e.by || "un ami"}`}${e.at ? ", le " + fmtDate(e.at, {day:"numeric", month:"long"}) : ""}`;
  openSheet(`<div class="cv-i cv-see">${cvImg({id:e.id, n:e.n, a:e.a, nf:e.nf, ch:[]})}</div><h2>${esc(e.n)}</h2><p class="small">${esc(meta)}<br>${esc(par)}</p>${e.d ? `<p>${esc(e.d)}</p>` : ""}
    ${there && !up ? `<button class="btn block" style="margin-top:14px" data-act="go" data-tab="ecole" data-sub="video:${esc(own)}">Ouvrir le cours</button>` : mine ? "" : `<button class="btn block" style="margin-top:14px" data-act="bib-take" data-k="${esc(e.id)}">${up ? "Prendre la nouvelle version" : "Prendre ce cours"}</button>`}
    ${mine && clOn() ? `<button class="btn block line" style="margin-top:8px" data-act="bib-unshare" data-k="${esc(e.id)}">Retirer de la bibliothèque</button>` : ""}`);
}
/* La ligne d'un de tes cours, avec son interrupteur (page du cours et écran Bibliothèque) */
function bibRow(v){ const on = !bibNo(v.id), s = (P().bibOut || {})[v.id], fail = (bibState.fail || {})[v.id];
  const st = !on ? "Pas dans la bibliothèque" : fail ? `Échec de l'envoi : ${fail}` : s && s.sig === bibSig(v) ? "Dans la bibliothèque : tes amis peuvent le prendre" : bibState.werr ? "En attente : ta clé GitHub ne peut pas écrire dans la bibliothèque" : bibState.wait ? "Partira dès que GitHub répond" : s ? "Mise à jour en cours d'envoi" : "Envoi en cours";
  return `<button class="li noic" data-act="bib-tgl" data-k="${esc(v.id)}" aria-pressed="${on}"${bibState.busy ? " disabled" : ""}><span><b>${esc(v.n)}</b><span>${esc(st)}</span></span><span class="tgl${on ? " on" : ""}" aria-hidden="true"></span></button>${fail ? `<button class="btn sm line block" style="margin:6px 0 0" data-act="bib-retry" data-k="${esc(v.id)}">Réessayer l'envoi</button>` : ""}`; }
function bibAct(a, k){
  if (a === "bib-take") { closeSheet(); bibTake(k); }
  /* 2.136 : un cours d'ami touché au Dojo : ce qu'il contient, et un bouton pour le prendre */
  else if (a === "bib-see") { const e = (bibState.list || []).find(x => x.id === k); if (e) bibSee(e); }
  else if (a === "bib-share") bibShare(k);
  else if (a === "bib-unshare") { closeSheet(); bibUnshare(k); }
  else if (a === "bib-copy") { try { navigator.clipboard.writeText(k).then(() => toast("Lien copié : colle-le dans l'app."), () => toast(k, null, null, 15000)); } catch { toast(k, null, null, 15000); } }
  else if (a === "bib-reload") { bibState.list = null; bibState.err = null; bibState.key = null; bibLoad(true); render(); }
  else if (a === "bib-retry") { if (bibState.fail) delete bibState.fail[k]; bibState.can = null; bibState.werr = null; render(); bibSweep(); }
  else if (a === "bib-tgl") bibToggle(k);
  else if (a === "bib-back") { bibSet(null); bibLoad(true); render(); }
  else if (a === "bib-recheck") { bibState.can = null; bibState.werr = null; render(); bibSweep(); }
  else if (a === "bib-leave") { bibSet({off:1}); render(); toast("Bibliothèque oubliée sur ce téléphone. Les cours pris restent."); }
  else if (a === "bib-name") { const n = ($("#bib-name")?.value || "").trim().slice(0, 30); if (!n) return true; P().name = n; persist(); closeSheet(); bibShare(k); }
  else return false;
  return true;
}
addEventListener("load", () => { bibHash(); setTimeout(bibSweep, 4000); });
addEventListener("online", () => bibSweep());
document.addEventListener("visibilitychange", () => { if (!document.hidden && bibState.wait && Date.now() - bibState.wait > 60000) bibSweep(); });
famille("bib-", (a, b, {k}) => bibAct(a, k));
page("ecole/biblio", renderBiblio);
quand("bibliotheque", () => { if (state.tab === "ecole" && state.sub === "biblio") renderLibre(); }, 10);
quand("bib-prenom", bibNameSheet);
offre("trouver", () => ({t:"Bibliothèque", mots:"cours amis partager prendre", a:`data-act="go" data-tab="ecole" data-sub="biblio"`, s:() => "Les cours de tes amis"}));
