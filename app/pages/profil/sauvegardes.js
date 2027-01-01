/* Tako · pages/profil/sauvegardes.js
   Les copies de tes données, à l'écran. */
"use strict";
function backupCard(){
  const k = backupNeed(); if (!k) return ""; const d = t => Math.floor((Date.now() - t) / 864e5), M = DB.meta;
  const gh = bkOk(), later = `<button class="btn sm line" data-act="bak-later">Plus tard</button>`;
  return `<div class="note bak"><b>Sauvegarde :</b> ${k === "panne" ? `celle de chaque jour ne part plus. ${esc(bkaGet().ko.m)}` : gh ? `tes données ne sont que sur ${ICI()}. Tako peut en garder une copie chaque jour, tout seul, dans ton dépôt GitHub privé.`
      : k === "full" ? `tes cours, leurs vidéos et leurs images ne sont que sur ce téléphone${M.lastFull ? ` (dernière sauvegarde complète il y a ${d(M.lastFull)} jours)` : ""}. Une sauvegarde complète les met à l'abri : garde le fichier dans iCloud Drive.`
      : `${M.lastBackup ? `la dernière date de ${d(M.lastBackup)} jours` : "tu n'en as jamais fait"}. Un fichier dans iCloud, dix secondes.`}
    <div class="bak-b">${gh ? `<button class="btn sm" data-act="go" data-tab="profil" data-sub="pc">Voir</button>` : `<button class="btn sm" data-act="${k === "full" ? "export-full" : "export"}">Sauvegarder</button>`}${later}</div></div>`;
}
const bkRow = f => `<button class="li noic" data-act="bk-get" data-v="${esc(f.name)}"><span><b>${esc(bkWhen(f.at))}</b><span>${esc(f.dev)} · ${Math.max(1, Math.round(f.size / 1024))} Ko</span></span><span class="chev">${I.chev}</span></button>`;
const bkRows = () => BK.err ? `<p class="small" style="color:var(--red)">${esc(BK.err)}</p>` : !BK.list ? `<p class="small">Chargement…</p>`
  : !BK.list.length ? `<p class="small">Aucune sauvegarde sur GitHub pour l'instant.</p>`
  : `<div class="list">${BK.list.slice(0, 4).map(bkRow).join("")}</div>${BK.list.length > 4 ? `<details class="cmore" data-k="bkold"${state.cmore?.bkold ? " open" : ""}><summary><b>Les plus anciennes</b><small>${BK.list.length - 4}</small></summary><div class="list">${BK.list.slice(4).map(bkRow).join("")}</div></details>` : ""}`;
function bkSheet(){ BK.list = null; openSheet(`<h2>Tes sauvegardes sur GitHub</h2><p class="small">Choisis celle à récupérer sur cet appareil.</p><div id="bk-sheet">${bkRows()}</div>`); bkLoad(); }
async function bkLinkCopy(){ const url = bkLink(); if (!url) return;
  try { await navigator.clipboard.writeText(url); toast("Lien copié. Envoie-le-toi (mail, WhatsApp…) et ouvre-le sur l'autre appareil. Il contient ta clé GitHub : garde-le pour toi.", null, null, 8000); }
  catch { openSheet(`<h2>Lien pour un autre appareil</h2><p class="small">Copie-le et ouvre-le sur l'autre appareil. Il contient ta clé GitHub : garde-le pour toi.</p><textarea readonly style="width:100%;min-height:110px">${esc(url)}</textarea>`); } }
function renderPc(){
  const ok = bkOk(), A = bkaGet(), last = bkLast();
  if (ok && !BK.list && !BK.err) setTimeout(bkLoad, 0);
  const clavier = [["Rechercher partout", "/ ou Ctrl + K"], ["Séance guidée, drill : pause", "Espace"], ["Séance guidée, drill : changer d'étape", "← / →"], ["Cartes : voir la réponse", "Espace"], ["Cartes : à revoir / je savais", "1 / 2"], ["Devine la suite : continuer / revoir", "Espace / R"], ["Fiche : lecture, pause", "Espace"], ["Fiche : reculer, avancer", "← / →"], ["Fiche : image par image", ", / ."], ["Fiche : plein écran", "F"], ["Revenir", "Échap"]];
  ecris(backTo("profil", "Profil") + H("Sauvegardes GitHub", "Cours, progression, Mon jeu, séances et profil, dans ton dépôt privé. Pas les vidéos.") + (!ok
    ? `<div class="card"><p style="margin:0">Il faut d'abord la clé GitHub de tes fiches : <b>Profil › Claude pour les fiches</b>${ajInv() ? " (l'invitation d'un ami ne sert pas pour ça)" : ""}. Le plus simple : sur ton téléphone, <b>Profil › Sauvegardes GitHub › Sur un autre appareil › Copier le lien</b>, puis ouvre ce lien ici.</p>
      <button class="btn block" style="margin-top:12px" data-act="go" data-tab="profil" data-sub="fiches-claude">Claude pour les fiches</button></div>`
    : `<div class="list"><button class="li noic" data-act="bk-auto" aria-pressed="${!!A.on}"><span><b>Chaque jour, toute seule</b><span>${A.ko && A.on ? `La dernière n'est pas partie : ${esc(A.ko.m)}` : "Quand tu ouvres Tako, si quelque chose a changé."}</span></span><span class="tgl${A.on ? " on" : ""}" aria-hidden="true"></span></button></div>
      <button class="btn block cta" style="margin-top:14px" data-act="bk-save"${BK.busy ? " disabled" : ""}>${BK.busy ? "Sauvegarde…" : "Sauvegarder maintenant"}</button>
      <p class="small bk-n">${last ? `Dernière sauvegarde d'ici : <b>${esc(last.replace(/^[AH]/, x => x.toLowerCase()))}</b>.` : `Rien n'a encore été sauvegardé depuis ${ICI()}.`} Un ami que tu as invité à faire ses fiches a la même clé : il pourrait ouvrir ces sauvegardes.</p>
    <section class="sec"><div class="h2row"><h2>Récupérer</h2><button class="tbtn" data-act="bk-load">Actualiser</button></div>${bkRows()}</section>
    <details class="fk-plus"${state.fkPlus === "pc" ? " open" : ""}><summary>Sur un autre appareil</summary><div class="card"><ol class="steps"><li>Copie le lien et envoie-le-toi (mail, WhatsApp Web…).</li><li>Ouvre-le sur l'autre appareil (sur PC, dans <b>Chrome</b> ou <b>Edge</b>) : la liste de tes sauvegardes s'ouvre, choisis la plus récente.</li><li>Sur PC, l'icône <b>Installer</b> au bout de la barre d'adresse en fait une app.</li></ol>
      <button class="btn block sec" style="margin-top:12px" data-act="bk-link">Copier le lien</button><p class="small">Il contient ta clé GitHub : ne le partage pas.</p></div></details>`)
    + (PC() ? `<section class="sec"><h2>Au clavier</h2><div class="card"><div class="kv">${clavier.map(([a, b]) => `<div><span>${a}</span><b>${b}</b></div>`).join("")}</div></div></section>` : ""));
}

/* ce que font ses boutons */
agir({
  export: () => exportData(),
  "export-full": () => exportFull(),
  "bak-later": () => { DB.meta.bakLater = Date.now() + 7 * 864e5; persist(); render(); toast("Je te le redemande dans une semaine."); },
  "bk-save": () => bkSave(),
  "bk-auto": () => bkaToggle(),
  "bk-load": () => { BK.list = null; render(); bkLoad(); },
  "bk-get": (b, {v}) => bkGet(v),
  "bk-link": () => bkLinkCopy(),
  "import-go": () => { if (pendingImport) { const m = pendingImport.meta || {}, full = pendingFull; flGarde("avant:" + Date.now()); DB = upgrade(normalize(pendingImport)); DB.meta = {...DB.meta, ...m, onboarded:true, lastBackup:Date.now(), vu:today()}; flush(); pendingImport = null; pendingFull = null; state.onb = null; closeSheet(); state.draft = {}; state.tab = "jour"; state.sub = null; if (typeof vSync === "function") vSync(); render(); if (full) { toast("Restauration des fichiers…", null, null, 60000); restoreFiles(full); } else toast("Sauvegarde restaurée."); } }
});
page("profil/pc", renderPc);
quand("sauvegardes", () => { if (state.sub === "pc" && state.tab === "profil") render(); const b = $("#bk-sheet"); if (b) b.innerHTML = bkRows(); });
quand("sauvegardes-choisir", bkSheet);
bloc("jour/rappels", backupCard, 90);
