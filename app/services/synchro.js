/* Tako · services/synchro.js
   Tes appareils disent toujours la même chose, sans rien toucher. */
"use strict";
/* ============================== LA SYNCHRO (6.5) ==============================
   « le pc toujours pareil que le telephone ». On branche l'autre appareil une fois, avec un lien ; ensuite, tout se suit tout seul.

   Une donnée a une adresse, celle de l'historique (« logs/2026-12-30_lun », « prof/weights/2026-12-30 », « cours/<id> ») et l'heure de son dernier
   changement. D'un appareil à l'autre, adresse par adresse, le changement le plus récent l'emporte : noter une séance sur le téléphone et lire une
   fiche sur le PC au même moment ne s'effacent pas l'un l'autre. Une chose effacée garde son heure, sans valeur : elle ne revient pas.

   Chaque appareil n'écrit que sa propre branche du dépôt privé, synchro/<appareil>, un seul commit sans passé, remplacé à chaque fois (le dépôt ne
   grossit pas), et lit celles des autres. Tout est chiffré par une clé que seul le lien de branchement porte : un ami invité ne peut rien y lire.

   Les garde-fous :
   - ce que Tako note seul (un cours compté, un réglage recalculé) ne l'emporte jamais sur ce que la personne a fait ailleurs ;
   - des données à moitié perdues au lancement ne sont pas prises pour des suppressions : on reprend celles des autres ;
   - un appareil plus ancien attend d'être à jour avant de prendre ce qu'un plus récent a écrit ;
   - l'appareil qu'on branche garde d'abord une copie de ce qu'il avait (filet.js) ; et ce qui arrive se voit, et se défait, dans « Ce qui a changé ».
   Les vidéos gardées sur un appareil, les sons, la taille du texte et le thème restent à lui. */
const SYK = "kuzushi.synchro", SY = {c:null, T:{}, H:{}, O:new Map(), cs:null, vu:{}, der:0, pret:false, envoi:false, lit:false, att:"", err:"", at:0, touche:0, p:null,
  open(){ return idbOuvre(this, "kuzushi-synchro", 1, db => db.createObjectStore("s")); }};
const SY_ICI = /^prof\/(vib|voix|sound|lockBell|launch|vue|gyro|fkSz|fkBg)(\/|$)/, SY_GARDE = /^(logs|checkins|cours|prof\/vk|prof\/weights)\//;
const syLis = () => { try { return JSON.parse(localStorage.getItem(SYK) || "null"); } catch { return null; } }, syMet = c => { SY.c = c; try { c ? localStorage.setItem(SYK, JSON.stringify(c)) : localStorage.removeItem(SYK); } catch {} };
const syOn = () => !!SY.c?.cle && bkOk(), syHeure = () => SY.der = Math.max(Date.now(), SY.der + 1);
const syTx = (mode, f) => idbFait(SY, db => new Promise((ok, ko) => { const t = db.transaction("s", mode), q = f(t.objectStore("s")); t.oncomplete = () => ok(q?.result); t.onerror = t.onabort = () => ko(t.error); }));
const syRange = () => { clearTimeout(SY.rt); SY.rt = setTimeout(() => syTx("readwrite", o => o.put({T:SY.T, H:SY.H}, "etat")).catch(() => {}), 150); };
/* Ce qui voyage : les morceaux de l'historique (HI.vu, déjà calculés à chaque enregistrement), et les cours, par leur empreinte */
function syMorceaux(){
  const M = new Map(); for (const [a, t] of HI.vu || []) if (!SY_ICI.test(a)) M.set(a, t);
  if (!CS.ready) { for (const [a, t] of SY.O) if (a.startsWith("cours/")) M.set(a, t); return M; }
  if (!SY.ch || SY.cs !== CS.saved || CS.off) { SY.ch = new Map((DB.prof.courses || []).map(v => ["cours/" + v.id, "c:" + flSum(JSON.stringify(v))])); SY.cs = CS.saved; }
  for (const [a, t] of SY.ch) M.set(a, t); return M; }
/* Ce qui a bougé depuis la dernière fois prend l'heure de maintenant ; ce que Tako a fait seul, à peine plus que l'heure qu'il avait */
function syNote(){
  if (!syOn() || !SY.pret || SY.c.neuf) return 0; const M = syMorceaux(), t = syHeure(), main = Date.now() - SY.touche < 9e4; let n = 0;
  const pose = (a, x) => { SY.T[a] = main && !/"auto":true/.test(a.startsWith("logs/") && x || "") ? t : (SY.T[a] || 0) + 1; if (x === undefined) { SY.O.delete(a); delete SY.H[a]; } else { SY.O.set(a, x); SY.H[a] = flSum(x); } n++; };
  for (const [a, x] of M) if (SY.O.get(a) !== x) pose(a, x); for (const a of [...SY.O.keys()]) if (!M.has(a)) pose(a);
  if (n) { syRange(); syMet({...SY.c, reste:t}); syBientot(); } return n; } /* reste : ce qui n'est pas encore parti, et le reste si l'app se ferme en plein envoi */

/* ---------- Le chiffre ---------- */
const syCle = () => SY.k?.[0] === SY.c.cle ? SY.k[1] : (SY.k = [SY.c.cle, crypto.subtle.importKey("raw", Uint8Array.from(atob(SY.c.cle), c => c.charCodeAt(0)), "AES-GCM", false, ["encrypt", "decrypt"])])[1];
async function syFerme(o){ const iv = crypto.getRandomValues(new Uint8Array(12)), d = await (await bkGz(JSON.stringify(o))).arrayBuffer(), c = await crypto.subtle.encrypt({name:"AES-GCM", iv}, await syCle(), d); return bkB64(new Blob([iv, c])); }
async function syOuvre(b){ const u = new Uint8Array(await b.arrayBuffer()), d = await crypto.subtle.decrypt({name:"AES-GCM", iv:u.slice(0, 12)}, await syCle(), u.slice(12)); return JSON.parse(await bkUnGz(new Blob([d]))); }

/* ---------- Envoyer ---------- */
const syPost = (p, o, method = "POST") => ghApi(p, {method, to:90000, body:JSON.stringify(o)}), syRef = id => "synchro/" + id;
const syBlob = async o => (await syPost("git/blobs", {content:await syFerme(o), encoding:"base64"})).sha;
async function syEnvoie(){
  if (!syOn() || !SY.pret || SY.c.neuf || !SY.c.reste || SY.envoi || navigator.onLine === false) return; SY.envoi = true; const moi = SY.c.id, reste = SY.c.reste;
  try {
    const R = [], B = SY.c.blobs || {}, B2 = {}, L = new Map((DB.prof.courses || []).map(v => [v.id, v]));
    for (const [a, x] of SY.O) { if (a.startsWith("cours/")) B2[x.slice(2)] = B[x.slice(2)] || L.get(a.slice(6)); R.push([a, SY.T[a] || 0, x]); } for (const a in SY.T) if (!SY.O.has(a)) R.push([a, SY.T[a], null]);
    for (const h in B2) if (typeof B2[h] !== "string") { B2[h] = await syBlob(B2[h]); syMet({...SY.c, blobs:{...SY.c.blobs, [h]:B2[h]}}); } /* un cours ne part qu'une fois */
    const etat = await syBlob({v:1, id:moi, nom:SY.c.nom, ver:VERSION, at:Date.now(), R}), f = (path, sha) => ({path, sha, mode:"100644", type:"blob"});
    const t = await syPost("git/trees", {tree:[f("etat", etat), ...Object.entries(B2).map(([h, sha]) => f("c-" + h, sha))]}), c = await syPost("git/commits", {message:"Tako : synchro", tree:t.sha, parents:[]});
    if (SY.c.br) try { await syPost("git/refs/heads/" + syRef(moi), {sha:c.sha, force:true}, "PATCH"); } catch (e) { if (!/422|404|n'existe|does not exist/.test(e.message)) throw e; SY.c.br = 0; }
    if (!SY.c.br) await syPost("git/refs", {ref:"refs/heads/" + syRef(moi), sha:c.sha}).catch(e => { if (!/already exists/.test(e.message)) throw e; return syPost("git/refs/heads/" + syRef(moi), {sha:c.sha, force:true}, "PATCH"); });
    syMet({...SY.c, br:1, blobs:B2, ...(SY.c.reste === reste ? {reste:undefined} : {})}); SY.err = ""; SY.at = Date.now();
  } catch (e) { if (SY.c && /422/.test(e.message)) syMet({...SY.c, blobs:undefined}); SY.err = e.message || "GitHub ne répond pas."; syBientot(window.SYMS ? 600 : 30000); } finally { SY.envoi = false; syDit(); }
  if (SY.c?.reste && !SY.err) syBientot(); }
/* deux secondes après le dernier geste ; quand on n'arrête pas (une longue révision), un envoi toutes les trente secondes, pour rester sous ce que GitHub accepte en une heure */
function syBientot(ms = window.SYMS || 2000){ clearTimeout(SY.et); SY.et = setTimeout(syEnvoie, Math.max(ms, window.SYMS ? 0 : SY.at + 30000 - Date.now())); }

/* ---------- Recevoir ---------- */
async function syRegarde(){
  if (!syOn() || !SY.pret || SY.lit || SY.envoi || document.hidden || navigator.onLine === false) return 0; SY.lit = true; let n = 0;
  try {
    const F = []; SY.att = ""; for (const r of await ghApi("git/matching-refs/heads/synchro/", {ok404:true}) || []) { const id = r.ref.slice("refs/heads/synchro/".length), sha = r.object.sha; if (id === SY.c.id || SY.vu[id] === sha) continue;
      const b = await ghApi(`contents/etat?ref=${encodeURIComponent(syRef(id))}`, {raw:true, blob:true, ok404:true}); if (!b) continue; let f; try { f = await syOuvre(b); } catch { SY.vu[id] = sha; continue; } /* une branche d'une autre clé : pas à nous */ F.push([f, id, sha]); }
    for (const [f, id, sha] of F.sort((a, b) => b[0].at - a[0].at)) { if (newer(f.ver, VERSION)) { SY.att = f.nom; continue; } n += await syFond(f, id); SY.vu[id] = sha; (SY.c.app ||= {})[id] = [f.nom, f.at]; syMet(SY.c); }
    SY.err = ""; SY.lu = Date.now();
  } catch (e) { SY.err = e.message || "GitHub ne répond pas."; } finally { SY.lit = false; syDit(); }
  return n; }
/* Fondre ce qu'un autre appareil sait dans ce qu'on a ici. Tout ce qui manque se télécharge d'abord : on n'écrit que si tout est là */
async function syFond(F, id){
  hiNote(); syNote(); const neuf = SY.c.neuf, ici = syMorceaux(), prend = [], la = new Set(); if (neuf) for (const [a, x] of ici) SY.O.set(a, x);
  for (const [a, t, x] of F.R) { SY.der = Math.max(SY.der, t); la.add(a); if (SY_ICI.test(a)) continue; const y = SY.O.get(a) ?? null, ti = SY.T[a] || 0; if (x === y) { SY.T[a] = Math.max(t, ti); continue; } if (neuf || t > ti || t === ti && (x || "") > (y || "")) prend.push([a, t, x]); }
  const C = {}; for (const [a, , x] of prend) if (a.startsWith("cours/") && x) C[a] = await syOuvre(await ghApi(`contents/c-${x.slice(2)}?ref=${encodeURIComponent(syRef(id))}`, {raw:true, blob:true, to:90000}));
  if (neuf) { await flGarde("avant:" + Date.now()); const t = syHeure(); /* ce que lui seul avait : gardé si c'est du vécu ou un cours, oublié si c'est un réglage de départ */
    for (const [a, x] of ici) if (!la.has(a)) SY_GARDE.test(a) && !/"auto":true/.test(x) ? SY.T[a] = t : prend.push([a, undefined, null]); }
  hiNote(); if (!neuf) syNote(); let n = 0; /* pendant le téléchargement, on a pu toucher à quelque chose : c'est plus récent, ça reste */
  for (const [a, t, x] of prend) { if (!neuf && (SY.T[a] || 0) > t) continue;
    if (a.startsWith("cours/")) { const L = DB.prof.courses ||= [], i = L.findIndex(v => v.id === a.slice(6)); if (x) i >= 0 ? L[i] = C[a] : L.push(C[a]); else if (i >= 0) L.splice(i, 1); SY.ch = null; } else hiPose(a, x);
    if (x == null) { SY.O.delete(a); delete SY.H[a]; } else { SY.O.set(a, x); SY.H[a] = flSum(x); } if (t === undefined) delete SY.T[a]; else SY.T[a] = t; n++; }
  if (neuf) { syMet({...SY.c, neuf:undefined, reste:1}); DB = upgrade(normalize(DB)); DB.meta = {...DB.meta, onboarded:true, vu:today()}; hiNote(); SY.ch = null; SY.O = syMorceaux(); SY.H = {}; for (const [a, x] of SY.O) SY.H[a] = flSum(x); syBientot(); }
  if (!n && !neuf) { syRange(); return 0; } hiNote(`Reçu de ton ${F.nom}`); syRange(); flush(); vSync(); annonce("donnees"); annonce("synchro-recue", neuf ? F.nom : ""); if (Object.keys(C).length) annonce("synchro-cours", Object.values(C)); if (!neuf) renderLibre(); return n; }

/* ---------- La vie de tous les jours ---------- */
const syDit = () => annonce("synchro");
function syTour(){ clearTimeout(SY.tt); SY.tt = setTimeout(async () => { await syRegarde(); syTour(); }, window.SYTOUR || (SY.c?.neuf ? 4000 : Date.now() - SY.touche < 3e5 ? 12000 : 60000)); }
async function syOuvreTout(){
  SY.c = syLis(); if (!syOn()) return; SY.pret = false; const z = await syTx("readonly", o => o.get("etat")).catch(() => null); for (let i = 0; !CS.ready && i < 200; i++) await new Promise(r => setTimeout(r, 50)); if (!CS.ready) return;
  SY.T = z?.T || {}; SY.H = z?.H || {}; SY.der = Math.max(0, ...Object.values(SY.T)); SY.ch = null; const M = syMorceaux(), K = Object.keys(SY.H), perdu = K.filter(a => !M.has(a)).length;
  /* la mémoire de l'appareil s'est vidée, en partie ou en entier : ce ne sont pas des suppressions. Il reprend ce que les autres savent */
  if (!z || perdu > 30 && perdu > K.length * .4) { SY.T = {}; SY.H = {}; }
  const connu = Object.keys(SY.H).length; SY.O = new Map(); for (const [a, x] of M) { const h = flSum(x); if (connu && SY.H[a] !== h) continue; /* changé sans qu'on le voie (l'app fermée d'un coup) : syNote va le voir */ SY.O.set(a, x); SY.H[a] = h; } if (connu) for (const a of K) if (!M.has(a)) SY.O.set(a, "");
  SY.pret = true; if (connu) syNote(); /* vu seulement au lancement (une mise à jour qui range les données) : à peine plus que l'heure d'avant */ syRange(); if (!SY.c.neuf && !SY.c.br) syMet({...SY.c, reste:1}); if (SY.c.reste) syBientot(300); await syRegarde(); syTour(); }
/* Le premier appareil fabrique la clé ; l'autre la reçoit dans le lien, et prend tout ce que le premier sait */
function syCommence(){ if (SY.c?.cle) return; syMet({cle:btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(32)))), id:uid("a").replace(/[^a-z0-9]/gi, "").slice(-8), nom:bkDev()}); SY.T = {}; SY.H = {}; syOuvreTout(); }
function syRejoint(cle){ if (SY.c?.cle === cle) return syRegarde(); syMet({cle, id:uid("a").replace(/[^a-z0-9]/gi, "").slice(-8), nom:bkDev(), neuf:1}); SY.vu = {}; syTx("readwrite", o => o.delete("etat")).catch(() => {}).then(syOuvreTout); }
async function syArrete(){ const c = SY.c; syMet(null); SY.pret = false; clearTimeout(SY.et); clearTimeout(SY.tt); syDit(); syTx("readwrite", o => o.delete("etat")).catch(() => {}); if (c?.br) await ghApi("git/refs/heads/" + syRef(c.id), {method:"DELETE"}).catch(() => {}); }
quand("enregistre", syNote, 60); /* après l'historique, qui vient de relire les données */
quand("cache", () => { if (!SY.pret) return; clearTimeout(SY.rt); syTx("readwrite", o => o.put({T:SY.T, H:SY.H}, "etat")).catch(() => {}); clearTimeout(SY.et); syEnvoie(); }, 90);
quand("pret", () => { syOuvreTout(); });
for (const e of ["pointerdown", "keydown"]) ecoute(document, e, () => { SY.touche = Date.now(); }, {passive:true, capture:true});
ecoute(document, "visibilitychange", () => { if (!document.hidden) { SY.touche = Math.max(SY.touche, Date.now() - 1e5); setTimeout(() => { syRegarde(); syTour(); }, 300); } });
ecoute(window, "online", () => { syBientot(500); syRegarde(); });
