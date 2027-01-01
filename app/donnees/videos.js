/* Tako · donnees/videos.js
   Les vidéos gardées sur le téléphone (base kuzushi-videos). */
"use strict";
/* ---------- La vidéo sur le téléphone ----------
   On choisit une fois le fichier (depuis Fichiers) : il est gardé dans le stockage de l'app (IndexedDB), sur ce
   téléphone seulement, jamais sur GitHub. Toucher un détail lance la vidéo dans l'app, à la bonne seconde. */
const VDB = {
  /* v : les fichiers vidéo · cap : l'image de chaque fiche (2.33) · raw : le rapport brut de Gemini, la source d'un cours (2.37) */
  open(){ return idbOuvre(this, "kuzushi-videos", 3, db => ["v", "cap", "raw"].forEach(n => { if (!db.objectStoreNames.contains(n)) db.createObjectStore(n); })); },
  run(mode, f, st = "v"){ return idbFait(this, db => new Promise((ok, ko) => { const tx = db.transaction(st, mode), q = f(tx.objectStore(st)); tx.oncomplete = () => ok(q?.result); tx.onerror = () => ko(tx.error); tx.onabort = () => ko(tx.error); })); },
  get(id, st){ return this.run("readonly", s => s.get(id), st); },
  put(id, blob, st){ return this.run("readwrite", s => s.put(blob, id), st); },
  del(id, st){ return this.run("readwrite", s => s.delete(id), st); },
  keys(st){ return this.run("readonly", s => s.getAllKeys(), st); }
};
const vMem = {}, vInfo = {};
/* 2.56.6 : une nouvelle analyse publiée à côté de son cours (P().valias : nouvel id → cours d'origine) lit la vidéo du cours d'origine */
const vAlias = id => P().valias?.[id] || null;
const vSame = id => { const r = vAlias(id) || id; return [r, ...Object.keys(P().valias || {}).filter(x => P().valias[x] === r)]; };
async function vBlob(id){ if (vMem[id]) return vMem[id]; try { const a = vAlias(id), b = await VDB.get(id) || (a ? await VDB.get(a) : null); if (b) vMem[id] = b; return b || null; } catch { return null; } }
async function vLocalCheck(id){ const b = await vBlob(id), had = vInfo[id]; vInfo[id] = b ? {size:b.size, saved:!vMem[id]?.temp} : null;
  if (JSON.stringify(had) !== JSON.stringify(vInfo[id]) && (state.sub || "").includes(":" + id)) render(); }
/* un autre fichier choisi pour ce cours : le lecteur ne rouvre pas l'ancien */
/* l'adresse de lecture de chaque vidéo gardée ici ; la retirer ferme d'abord le lecteur qui s'en sert */
const vUrls = {};
function vUrlOff(id){ annonce("video-retiree", id); if (vUrls[id]) { URL.revokeObjectURL(vUrls[id]); delete vUrls[id]; } }
/* 4.14 : les vidéos gardées dont le cours est parti. Rien ne les retirait : elles prenaient la place sans qu'on puisse les voir. */
async function vSeules(){
  if (!CS.ready || CS.off) return []; /* sans la liste des cours, toutes les vidéos auraient l'air seules */
  const C = new Set([...myCourses().map(c => c.id), ...VIDEOS.map(v => v.id), ...Object.values(P().valias || {})]), L = [];
  for (const id of await VDB.keys("v").catch(() => [])) if (!C.has(id)) { const b = await VDB.get(id).catch(() => null); L.push({id, size:b?.size || 0}); } return L;
}
async function vSeulesOff(ids){ for (const id of ids) { await VDB.del(id).catch(() => {}); await VDB.del(id, "raw").catch(() => {}); delete vMem[id]; delete vInfo[id]; vUrlOff(id); } }
const capUrl = {};
