/* Tako · services/sauvegarde.js
   Sortir toutes tes données dans un fichier, et les reprendre. */
"use strict";
/* ============================== BILAN DU MOIS, PARTAGE ============================== */
/* 2.66 : rappel de sauvegarde. Avec tes propres cours, la sauvegarde complète (vidéos, images, sources) tous les 30 jours :
   ils ne sont que sur ce téléphone. Sinon la sauvegarde simple tous les 21 jours (l'app iPhone la fait seule chaque jour).
   Pas le premier jour : on laisse 14 jours après le premier cours. « Plus tard » : une semaine.
   2.144 : plus aucun rappel quand la sauvegarde de chaque jour est allumée, sauf si elle ne part plus depuis dix jours. Avec la clé
   GitHub, le rappel propose de l'allumer. */
function backupNeed(){
  const M = DB.meta, D = 864e5, now = Date.now(); if (M.bakLater && now < M.bakLater) return null;
  if (bkaOn()) { const A = bkaGet(); return A.ko && now - (A.at || 0) > 10 * D ? "panne" : null; }
  if (myCourses().length) { if (!M.bakFrom) { M.bakFrom = now; persist(); }
    if (!M.lastFull ? now - M.bakFrom > 14 * D : now - M.lastFull > 30 * D) return "full"; }
  if (Object.keys(DB.logs).length >= 8 && (!M.lastBackup || now - M.lastBackup > 21 * D)) return "plain";
  return null;
}

/* ============================== SAUVEGARDE ============================== */
function exportData(){
  if (NATIVE && typeof nExport === "function") { nExport(); return; }
  const name = `kuzushi-sauvegarde-${today()}.json`, blob = new Blob([JSON.stringify({app:"kuzushi", at:new Date().toISOString(), ...DB}, null, 1)], {type:"application/json"});
  const done = () => { DB.meta.lastBackup = Date.now(); persist(); render(); };
  try { const file = new File([blob], name, {type:"application/json"}); if (navigator.canShare && navigator.canShare({files:[file]})) { navigator.share({files:[file], title:"Sauvegarde Tako"}).then(done).catch(() => {}); return; } } catch {}
  const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000); done();
}
/* 2.64 : la sauvegarde complète (.tako) emporte aussi ce qui vit dans IndexedDB : vidéos, images des fiches, sources des cours.
   Format : « TAKOSAV1 », la taille de l'en-tête, l'en-tête JSON (données + liste des fichiers), puis les fichiers bout à bout.
   Les vidéos ne passent jamais en mémoire d'un bloc : le fichier est assemblé à partir des Blob tels quels. */
const FULL_MAGIC = "TAKOSAV1";
async function fullParts(){ const files = [], parts = [];
  for (const st of ["v", "cap", "raw"]) { let ks = []; try { ks = await VDB.keys(st); } catch {}
    for (const id of ks) { let val = null; try { val = await VDB.get(id, st); } catch {} if (val == null) continue;
      if (val instanceof Blob) { files.push({st, id, type:val.type || "", size:val.size}); parts.push(val); } else files.push({st, id, json:val}); } }
  return {files, parts}; }
async function fullSize(){ const {files} = await fullParts(); return {n:files.filter(f => f.st === "v").length, size:files.reduce((a, f) => a + (f.size || 0), 0)}; }
async function exportFull(){
  toast("Préparation de la sauvegarde complète…", null, null, 120000);
  try { const {files, parts} = await fullParts(), hb = new Blob([JSON.stringify({app:"tako", full:1, at:new Date().toISOString(), db:DB, files})]);
    const blob = new Blob([FULL_MAGIC + "\n" + hb.size + "\n", hb, ...parts], {type:"application/octet-stream"}), name = `tako-complet-${today()}.tako`;
    const done = () => { DB.meta.lastBackup = Date.now(); DB.meta.lastFull = Date.now(); persist(); render(); toast("Sauvegarde complète prête."); };
    if (NATIVE && typeof nExportBlob === "function" && await nExportBlob(blob, name)) { done(); return; }
    try { const file = new File([blob], name, {type:"application/octet-stream"}); if (navigator.canShare && navigator.canShare({files:[file]})) { toast("Choisis « Enregistrer dans Fichiers »."); await navigator.share({files:[file], title:"Sauvegarde complète Tako"}); done(); return; } } catch (e) { if (e?.name === "AbortError") { toast("Sauvegarde annulée."); return; } }
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 4000); done();
  } catch { toast("La sauvegarde complète n'a pas pu être préparée."); } }
let pendingImport = null, pendingFull = null;
async function readFull(file){ const top = await file.slice(0, 40).text(); if (!top.startsWith(FULL_MAGIC + "\n")) return null;
  const nl = top.indexOf("\n", FULL_MAGIC.length + 1), len = parseInt(top.slice(FULL_MAGIC.length + 1, nl), 10), off = new Blob([top.slice(0, nl + 1)]).size;
  const head = JSON.parse(await file.slice(off, off + len).text()); return {head, file, pos:off + len}; }
async function restoreFiles(f){ let pos = f.pos, n = 0, bad = 0; const vids = f.head.files.filter(x => x.st === "v").length;
  for (const x of f.head.files) { try {
      if ("json" in x) await VDB.put(x.id, x.json, x.st);
      else { await VDB.put(x.id, f.file.slice(pos, pos + x.size, x.type), x.st); pos += x.size; if (x.st === "v") { n++; toast(`Vidéos restaurées : ${n} sur ${vids}…`, null, null, 60000); } }
    } catch { bad++; if (!("json" in x)) pos += x.size; } }
  Object.keys(vMem).forEach(k => delete vMem[k]); Object.keys(vInfo).forEach(k => delete vInfo[k]);
  toast(bad ? `Sauvegarde restaurée, sauf ${bad} fichier${bad > 1 ? "s" : ""} (stockage plein ?).` : "Sauvegarde complète restaurée."); render(); }
function importData(file){
  readFull(file).then(f => { if (!f) return importJson(file); if (!f.head?.db?.logs) throw 0; pendingImport = f.head.db; pendingFull = f;
    const v = f.head.files.filter(x => x.st === "v"), sz = f.head.files.reduce((a, x) => a + (x.size || 0), 0);
    openSheet(`<h2>Restaurer cette sauvegarde complète ?</h2><p class="small">${Object.keys(f.head.db.logs).length} séances notées, ${(f.head.db.prof?.courses || []).length} cours, ${v.length} vidéo${v.length > 1 ? "s" : ""} (${mb(sz)}), du ${esc(new Date(f.head.at).toLocaleDateString("fr-FR"))}. Tes données actuelles seront remplacées.</p><button class="btn block" style="margin-top:12px" data-act="import-go">Remplacer mes données</button>`);
  }).catch(() => toast("Ce fichier n'est pas une sauvegarde Tako.")); }
function importJson(file){
  pendingFull = null; const fr = new FileReader();
  fr.onload = () => { try { const o = JSON.parse(fr.result); if (!o || !o.logs || !(o.prof || o.sessions)) throw 0;
      pendingImport = o;
      openSheet(`<h2>Restaurer cette sauvegarde ?</h2><p class="small">${Object.keys(o.logs).length} séances notées, du ${esc(o.at ? new Date(o.at).toLocaleDateString("fr-FR") : "?")}. Tes données actuelles seront remplacées.</p><button class="btn block" style="margin-top:12px" data-act="import-go">Remplacer mes données</button>`);
    } catch { toast("Ce fichier n'est pas une sauvegarde Tako."); } };
  fr.readAsText(file);
}

/* ---------- Sauvegarde automatique dans Fichiers ---------- */
const backupJson = () => JSON.stringify({app:"kuzushi", at:new Date().toISOString(), ...DB}, null, 1);
async function nBackup(force){
  const F = NATIVE && CP("Filesystem"); if (!F) return false;
  if (!force && DB.meta.autoBackup === today()) return true;
  try {
    await F.writeFile({path:`Tako/sauvegarde-${today()}.json`, data:backupJson(), directory:"DOCUMENTS", encoding:"utf8", recursive:true});
    const L = (await F.readdir({path:"Tako", directory:"DOCUMENTS"})).files.map(f => f.name || f).filter(n => /^sauvegarde-\d{4}-\d{2}-\d{2}\.json$/.test(n)).sort();
    for (const n of L.slice(0, Math.max(0, L.length - 10))) await F.deleteFile({path:"Tako/" + n, directory:"DOCUMENTS"}).catch(() => {});
    DB.meta.autoBackup = today(); DB.meta.lastBackup = Date.now(); persist(); return true;
  } catch { return false; }
}
/* Export manuel : feuille de partage d'iOS (Fichiers, AirDrop, Messages…) */
async function nExport(){
  const F = CP("Filesystem"), Sh = CP("Share"); if (!F || !Sh) return false;
  try { const r = await F.writeFile({path:`kuzushi-sauvegarde-${today()}.json`, data:backupJson(), directory:"CACHE", encoding:"utf8"});
    await Sh.share({title:"Sauvegarde Tako", files:[r.uri]}); DB.meta.lastBackup = Date.now(); persist(); render(); return true; } catch { return true; }
}

/* Un gros fichier (sauvegarde complète) : écrit par morceaux de 3 Mo, pour ne jamais tout charger en mémoire */
async function nExportBlob(blob, name){
  const F = CP("Filesystem"), Sh = CP("Share"); if (!F || !Sh) return false;
  const b64 = b => new Promise((ok, ko) => { const r = new FileReader(); r.onload = () => ok(String(r.result).split(",")[1] || ""); r.onerror = ko; r.readAsDataURL(b); });
  try { await F.writeFile({path:name, data:"", directory:"CACHE"}); const N = 3 * 1024 * 1024;
    for (let i = 0; i < blob.size; i += N) await F.appendFile({path:name, data:await b64(blob.slice(i, i + N)), directory:"CACHE"});
    const {uri} = await F.getUri({path:name, directory:"CACHE"}); try { await Sh.share({title:"Sauvegarde complète Tako", files:[uri]}); } catch {} return true; } catch { return false; }
}
