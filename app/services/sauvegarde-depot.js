/* Tako · services/sauvegarde-depot.js
   La copie de tes données dans ton dépôt privé, à la main ou chaque jour. */
"use strict";
/* ============================== SAUVEGARDES SUR GITHUB (2.122.1) ==============================
   Simple et à la main : « Sauvegarder sur GitHub » écrit tes données (cours, progression, Mon jeu, séances ; pas les vidéos)
   dans ton dépôt privé des fiches, sauvegardes/<date>_<appareil>.json.gz ; sur n'importe quel appareil branché avec la clé,
   « Récupérer » liste ces sauvegardes et en restaure une (comme un fichier de sauvegarde).
   Le lien « #cle=… s:1 » branche un autre appareil et ouvre aussitôt la liste.
   2.144 : la même chose toute seule, une fois par jour, seulement si on l'allume (interrupteur de la page). */
const BK_DIR = "sauvegardes", BK_MAX = 20;
const bkDev = () => /iPad/.test(navigator.userAgent) ? "iPad" : /iPhone/.test(navigator.userAgent) ? "iPhone" : /Android/.test(navigator.userAgent) ? "Android" : "PC";
const bkOk = () => !!clCfg().token && !ajInv();
const BK = {list:null, busy:false, err:""};
async function bkGz(txt){ if (typeof CompressionStream !== "function") return new Blob([txt]);
  return new Response(new Blob([txt]).stream().pipeThrough(new CompressionStream("gzip"))).blob(); }
async function bkUnGz(blob){ const b = new Uint8Array(await blob.slice(0, 2).arrayBuffer());
  if (b[0] !== 0x1f || b[1] !== 0x8b) return blob.text();
  return new Response(blob.stream().pipeThrough(new DecompressionStream("gzip"))).text(); }
async function bkB64(blob){ const u = new Uint8Array(await blob.arrayBuffer()); let s = ""; for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode(...u.subarray(i, i + 0x8000)); return btoa(s); }
const bkName = (d = new Date()) => { const z = n => String(n).padStart(2, "0"); return `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}_${z(d.getHours())}-${z(d.getMinutes())}-${z(d.getSeconds())}_${bkDev()}.json.gz`; };
function bkInfo(f){ const m = /^(\d{4})-(\d\d)-(\d\d)_(\d\d)-(\d\d)(?:-(\d\d))?_(.+?)\.json(?:\.gz)?$/.exec(f.name); if (!m) return null;
  return {name:f.name, sha:f.sha, size:f.size, dev:m[7], at:new Date(+m[1], m[2] - 1, +m[3], +m[4], +m[5], +(m[6] || 0)).getTime()}; }
async function bkList(){ const r = await ghApi(`contents/${BK_DIR}`, {ok404:true});
  return (Array.isArray(r) ? r : []).map(bkInfo).filter(Boolean).sort((a, b) => b.at - a.at); }
async function bkEcrit(){
  for (let i = 0; !CS.ready && i < 20; i++) await new Promise(ok => setTimeout(ok, 250)); /* jamais sans les cours : ils arrivent juste après l'ouverture */
  await ghApi(`contents/${BK_DIR}/${bkName()}`, {method:"PUT", to:180000, body:JSON.stringify({message:`Tako : sauvegarde du ${bkDev()}`, content:await bkB64(await bkGz(JSON.stringify({app:"kuzushi", at:new Date().toISOString(), dev:bkDev(), ver:VERSION, ...DB})))})});
  DB.meta.lastGh = Date.now(); persist(); bkaSet({...bkaGet(), at:Date.now(), sig:bkSig(), ko:undefined});
  let L = await bkList().catch(() => null); const X = L ? bkTrop(L) : [];
  for (const f of X) await ghApi(`contents/${BK_DIR}/${f.name}`, {method:"DELETE", body:JSON.stringify({message:"Tako : ancienne sauvegarde retirée", sha:f.sha})}).catch(() => {});
  BK.list = L ? L.filter(f => !X.includes(f)) : null;
}
/* Au-delà de 20 sauvegardes d'un même appareil, on retire les plus anciennes, sauf les 7 dernières et la dernière de chacune des
   12 dernières semaines : trois mois en arrière restent récupérables, même avec une sauvegarde par jour. */
function bkTrop(L){
  const X = [], sem = t => mondayOf(ds(new Date(t))), limite = Date.now() - 12 * 7 * 864e5;
  [...new Set(L.map(f => f.dev))].forEach(d => { const D = L.filter(f => f.dev === d); if (D.length <= BK_MAX) return;
    const vues = new Set(), garde = new Set(D.slice(0, 7)); D.forEach(f => { const w = sem(f.at); if (f.at > limite && !vues.has(w)) { vues.add(w); garde.add(f); } });
    X.push(...D.filter(f => !garde.has(f)).reverse().slice(0, D.length - BK_MAX)); });
  return X;
}
async function bkSave(){
  if (!bkOk() || BK.busy) return; BK.busy = true; BK.err = ""; toast("Sauvegarde sur GitHub…", null, null, 120000); if (state.sub === "pc") render();
  try { await bkEcrit(); toast("Sauvegardé sur GitHub : récupère-le sur n'importe quel appareil."); }
  catch (e) { BK.err = e.message || "La sauvegarde n'a pas pu partir."; toast(BK.err); }
  finally { BK.busy = false; if (state.sub === "pc") render(); } }
/* ---------- Chaque jour, toute seule ----------
   Au plus une par jour, à l'ouverture ou au retour dans l'app, si quelque chose a changé depuis la dernière, sans rien afficher. Éteinte
   tant qu'on ne l'allume pas, et réglée appareil par appareil : localStorage « kuzushi.bkauto » = {on, at, sig, ko:{m, at}}. */
const BKAK = "kuzushi.bkauto";
const bkaGet = () => { try { return JSON.parse(localStorage.getItem(BKAK) || "null") || {}; } catch { return {}; } };
const bkaSet = o => { try { localStorage.setItem(BKAK, JSON.stringify(o)); } catch {} };
const bkaOn = () => bkOk() && !!bkaGet().on;
/* L'empreinte des données : les réglages techniques (meta) changent à chaque ouverture, ils ne comptent pas */
const bkSig = () => { const {meta, ...o} = DB, t = JSON.stringify(o); let h = 5381; for (let i = 0; i < t.length; i++) h = (h * 33 ^ t.charCodeAt(i)) >>> 0; return t.length + "." + h.toString(36); };
async function bkAuto(){
  const A = bkaGet(), now = Date.now(); if (!bkaOn() || BK.busy || document.hidden || navigator.onLine === false || !DB.meta.onboarded) return;
  if (!CS.ready || now - (A.at || 0) < 20 * 36e5 || now - (A.ko?.at || 0) < 30 * 6e4) return; /* CS.ready : jamais avant que les cours soient chargés */
  if (A.sig === bkSig()) return;
  BK.busy = true; try { await bkEcrit(); } catch (e) { bkaSet({...bkaGet(), ko:{m:e.message || "GitHub ne répond pas.", at:Date.now()}}); } finally { BK.busy = false; }
  if (state.tab === "profil" && state.sub === "pc") render();
}
const bkAutoSoon = () => setTimeout(() => (window.requestIdleCallback || (f => f()))(() => bkAuto()), window.BKAMS || 6000);
ecoute(window, "load", bkAutoSoon); ecoute(document, "visibilitychange", () => { if (!document.hidden) bkAutoSoon(); });
function bkaToggle(){
  const A = bkaGet(), on = !A.on; bkaSet({...A, on:on || undefined, ko:undefined}); delete DB.meta.bakLater; persist(); render();
  if (on) bkSave(); else toast("Plus de sauvegarde automatique. Celles déjà faites restent sur GitHub.");
}
async function bkLoad(){ if (!bkOk()) return; BK.err = "";
  try { BK.list = await bkList(); } catch (e) { BK.err = e.message || "Liste impossible."; BK.list = []; }
  annonce("sauvegardes"); }
const bkWhen = t => { const d = ds(new Date(t)), h = hmTxt(new Date(t).getHours() + ":" + new Date(t).getMinutes()); return `${d === today() ? "Aujourd'hui" : d === addDays(today(), -1) ? "Hier" : fmtDate(d, {weekday:"short", day:"numeric", month:"short"})} à ${h}`; };
async function bkGet(name){
  toast("Lecture de la sauvegarde…", null, null, 120000);
  try { const blob = await ghApi(`contents/${BK_DIR}/${encodeURIComponent(name)}`, {raw:true, blob:true, to:180000});
    const o = JSON.parse(await bkUnGz(blob)); if (!o || !o.logs || !o.prof) throw new Error("Cette sauvegarde n'est pas lisible.");
    $("#toast")?.remove(); pendingImport = o; pendingFull = null;
    openSheet(`<h2>Récupérer cette sauvegarde ?</h2><p class="small">Faite ${esc(bkWhen(Date.parse(o.at) || Date.now()).replace(/^[AH]/, x => x.toLowerCase()))} sur ${esc(o.dev || "un appareil")} : ${(o.prof.courses || []).length} cours, ta progression, Mon jeu et ${Object.keys(o.logs).length} séances notées.</p>
      <p class="small">Ce qui est sur cet appareil est remplacé. Les vidéos ne voyagent pas : celles en ligne se lisent ici, une vidéo gardée sur un téléphone se choisit une fois ici.</p>
      <button class="btn block" data-act="import-go">Récupérer</button>`);
  } catch (e) { toast(e.message || "La sauvegarde n'a pas pu être lue."); } }
/* Le lien qui branche un autre appareil : le dépôt et la clé (comme l'invitation), plus s:1 qui ouvre la liste des sauvegardes */
const bkLink = () => { const c = clCfg(); return c.token ? `${location.origin}${location.pathname.replace(/index\.html$/, "")}#cle=${b64e(JSON.stringify({r:c.repo, t:c.token, s:1, ...(SY.c?.cle ? {k:SY.c.cle} : {})}))}` : ""; };
/* avec la clé de la synchro (6.5), l'appareil prend tout ce que l'autre sait, puis le suit ; un ancien lien ouvre la liste des sauvegardes */
function bkUse(c){ const {sync, k:cle, ...k} = c; clSet(k); clState.msg = ""; clState.list = null; if (cle) { syRejoint(cle); return setTimeout(() => annonce("synchro-branche"), 400); } setTimeout(() => annonce("sauvegardes-choisir"), 400); }
const bkLast = () => { const A = bkaGet(), t = Math.max(A.at || 0, DB.meta.lastGh || 0); return t ? bkWhen(t) : ""; };
