"use strict";
/* ============================== BIBLIOTHÈQUE (2.66) ==============================
   Les cours que les amis partagent, chacun prend ce qu'il veut. Rien à installer pour prendre : juste l'app et le lien
   d'invitation (…/#club=<compte/dépôt>:<code>). Les fichiers sont dans un dépôt GitHub public, mais chiffrés sur le
   téléphone (AES-GCM, clé tirée du code par PBKDF2) : sans le code, on ne lit rien. Lire passe par raw.githubusercontent.com
   (sans compte) ; partager demande une clé GitHub qui peut écrire dans ce dépôt (celle de « Claude pour les fiches »).
   Dans le dépôt : club.json (sel et témoin, en clair), index.bin (la liste), c/<id>.bin (un cours), c/<id>/<n>.bin (l'image
   de la fiche n). Partent seulement les fiches et leurs images : jamais la vidéo, les notes, les statuts ni les révisions.
   Le code et le dépôt restent sur ce téléphone (kuzushi.club), hors des sauvegardes.
   2.67 : une seule bibliothèque commune, rejointe d'office (BIB_DEF) : plus rien à créer ni de lien à coller. Son code est
   dans l'app, donc public : le chiffrement ne fait plus que cacher les cours aux moteurs de recherche et aux curieux.
   Les cours faits sur ce téléphone y partent tout seuls (bibSweep) avec la clé GitHub, sauf ceux qu'on retire (P().bibNo). */
const BIB_K = "kuzushi.club", BIB_DEF = {repo:"Nabbou91/tako-biblio", code:"UNG6ce6ezfRDWzCYBvtPhef6"};
const bibCfg = () => { let o; try { o = JSON.parse(localStorage.getItem(BIB_K) || "null"); } catch {} return o?.off ? {} : o?.repo ? o : {...(window.BIBDEF || BIB_DEF)}; };
const bibSet = o => { try { o ? localStorage.setItem(BIB_K, JSON.stringify(o)) : localStorage.removeItem(BIB_K); } catch {} bibState.key = null; bibState.list = null; };
const bibOn = () => !!(bibCfg().repo && bibCfg().code);
const bibState = {list:null, err:null, busy:null, key:null, q:"", loading:false, werr:null, can:null, sweep:0, fail:{}};
const bibLink = () => { const c = bibCfg(); return `${location.origin}${location.pathname.replace(/index\.html$/, "")}#club=${c.repo}:${c.code}`; };
const BIB_RE = /club=([\w.-]+\/[\w.-]+):([A-Za-z0-9]{12,64})/;

/* ---------- Chiffrement ---------- */
const bibTE = new TextEncoder(), bibTD = new TextDecoder();
const bibB64 = u8 => { let s = ""; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000)); return btoa(s); };
const bibU8 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
async function bibDerive(code, salt){
  const base = await crypto.subtle.importKey("raw", bibTE.encode(code), "PBKDF2", false, ["deriveKey"]);
  return crypto.subtle.deriveKey({name:"PBKDF2", salt, iterations:200000, hash:"SHA-256"}, base, {name:"AES-GCM", length:256}, false, ["encrypt", "decrypt"]);
}
async function bibEnc(key, u8){ const iv = crypto.getRandomValues(new Uint8Array(12)), ct = new Uint8Array(await crypto.subtle.encrypt({name:"AES-GCM", iv}, key, u8));
  const o = new Uint8Array(12 + ct.length); o.set(iv); o.set(ct, 12); return o; }
async function bibDec(key, u8){ return new Uint8Array(await crypto.subtle.decrypt({name:"AES-GCM", iv:u8.subarray(0, 12)}, key, u8.subarray(12))); }
const bibCode = () => { const A = "abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789", r = crypto.getRandomValues(new Uint8Array(20)); return [...r].map(x => A[x % A.length]).join(""); };

/* ---------- Lecture (sans compte) ---------- */
async function bibGet(path, repo){
  const rp = repo || bibCfg().repo; let r;
  try { r = await tfetch(`https://raw.githubusercontent.com/${rp}/main/${path}?t=${Math.floor(Date.now() / 30000)}`, {cache:"no-store"}, 60000); }
  catch { throw new Error("La bibliothèque ne répond pas (connexion ?)."); }
  if (r.status === 404) return null; if (!r.ok) throw new Error(`La bibliothèque a répondu ${r.status}.`);
  return new Uint8Array(await r.arrayBuffer());
}
/* La clé du club, vérifiée sur le témoin de club.json : un code faux le dit tout de suite */
async function bibKeyGet(){
  if (bibState.key) return bibState.key; const c = bibCfg(); if (!c.repo || !c.code) throw new Error("Pas de bibliothèque sur ce téléphone.");
  const j = await bibGet("club.json"); if (!j) throw new Error(`Pas de bibliothèque dans le dépôt ${c.repo}.`);
  let o; try { o = JSON.parse(bibTD.decode(j)); } catch { throw new Error("Bibliothèque illisible."); }
  const key = await bibDerive(c.code, bibU8(o.salt));
  try { if (bibTD.decode(await bibDec(key, bibU8(o.chk))) !== "tako-club") throw 0; } catch { throw new Error("Ce code ne correspond pas à la bibliothèque : demande un nouveau lien d'invitation."); }
  /* 2.123 : une lecture lancée avant un changement de bibliothèque ne garde pas l'ancienne clé */
  if (bibCfg().repo === c.repo && bibCfg().code === c.code) bibState.key = key;
  return key;
}
const bibJson = async (key, u8) => JSON.parse(bibTD.decode(await bibDec(key, u8)));
const bibSeal = async (key, o) => bibEnc(key, bibTE.encode(JSON.stringify(o)));
async function bibLoad(force){
  if (bibState.loading || (bibState.list && !force)) return; bibState.loading = true; bibState.err = null;
  try { const key = await bibKeyGet(), u8 = await bibGet("index.bin"); bibState.list = u8 ? (await bibJson(key, u8)).c || [] : []; }
  catch (e) { bibState.err = e.message || "Bibliothèque illisible."; }
  bibState.loading = false; if (state.tab === "ecole" && state.sub === "biblio") render(); else cvAmisFill();
  ajArrive(); /* 4.10 : un cours demandé à un ami y est peut-être arrivé */
}
/* 4.10 : le même cours fait deux fois (même vidéo, ou même durée à deux secondes près quand l'une des deux ne dit pas la sienne) ne se propose
   qu'une fois : celui qu'on a déjà, sinon le plus récent. Le tien et ceux que tu as pris restent toujours visibles. */
const bibJumeau = (a, b) => a !== b && (ajYt(a) && ajYt(b) ? ajYt(a) === ajYt(b) : a.dur > 120 && Math.abs(a.dur - b.dur) <= 2);
const bibVus = () => { const L = bibState.list || [], a = e => bibEst(e) || !!bibMine(e.id); return L.filter(e => a(e) || !L.some(f => bibJumeau(e, f) && (a(f) || (f.ver || 0) > (e.ver || 0)))); };

/* ---------- Écriture (clé GitHub) : un seul commit par partage, via l'API git ---------- */
const bibApi = (path, o = {}) => ghApi(path, {...o, repo:bibCfg().repo});
async function bibCommit(build, msg){
  for (let k = 0; k < 4; k++) {
    const ref = await bibApi("git/ref/heads/main", {ok404:true}); if (!ref) throw new Error("Le dépôt de la bibliothèque est vide.");
    const base = ref.object.sha, bc = await bibApi(`git/commits/${base}`), files = await build();
    const tree = [];
    for (const f of files) {
      if (f.u8 == null) { tree.push({path:f.path, mode:"100644", type:"blob", sha:null}); continue; }
      const b = await bibApi("git/blobs", {method:"POST", body:JSON.stringify({content:bibB64(f.u8), encoding:"base64"}), to:120000});
      tree.push({path:f.path, mode:"100644", type:"blob", sha:b.sha}); if (bibState.busy) { bibState.busy.n++; bibTick(); }
    }
    const t = await bibApi("git/trees", {method:"POST", body:JSON.stringify({base_tree:bc.tree.sha, tree})});
    const cm = await bibApi("git/commits", {method:"POST", body:JSON.stringify({message:msg, tree:t.sha, parents:[base]})});
    try { await bibApi("git/refs/heads/main", {method:"PATCH", body:JSON.stringify({sha:cm.sha})}); return; }
    catch (e) { if (e.code === "ghkey") throw e; /* quelqu'un a partagé en même temps : on relit et on recommence */ }
  }
  throw new Error("La bibliothèque change trop vite : réessaie dans une minute.");
}
/* 2.123.3 : un fichier chiffré relu par l'API. Pas en « raw » : GitHub peut prendre un petit fichier binaire pour du texte et le
   renvoyer transformé (drills.bin : 62 octets au lieu de 42, d'où « The operation failed for an operation-specific reason »).
   Le contenu en base64 (ou le blob git au-delà de 1 Mo) arrive tel quel. */
async function bibApiBytes(path){ const r = await bibApi(`contents/${path}`, {ok404:true}); if (!r) return null;
  /* le blob git d'abord : ses octets sont exacts (le base64 de « contents » peut être transformé, lui aussi) */
  if (r.sha && r.git_url) { const g = await bibApi(`git/blobs/${r.sha}`).catch(e => { if (e.code === "ghkey") throw e; return null; });
    if (g?.encoding === "base64" && g.content != null) { const u = bibU8(g.content.replace(/\s/g, "")); if (!r.size || u.length === r.size) return u; } }
  if (r.encoding === "base64" && r.content && bibU8(r.content.replace(/\s/g, "")).length === r.size) return bibU8(r.content.replace(/\s/g, ""));
  const bl = await bibApi(`contents/${path}`, {raw:true, blob:true, ok404:true}); return bl ? new Uint8Array(await bl.arrayBuffer()) : null; }
/* La liste, relue par l'API (à jour à la seconde) avant chaque écriture */
async function bibIndexNow(key){ const u8 = await bibApiBytes("index.bin"); return u8 ? (await bibJson(key, u8)).c || [] : []; }
/* Les fichiers d'un cours dans le dépôt (c/<id>.bin et ses images) */
async function bibFiles(bid){ const T = await bibApi("git/trees/main?recursive=1"); return (T.tree || []).filter(x => x.type === "blob" && (x.path === `c/${bid}.bin` || x.path.startsWith(`c/${bid}/`))).map(x => x.path); }
function bibTick(){ const el = document.getElementById("bib-prog"), B = bibState.busy; if (el && B) el.textContent = `${B.what} : ${B.n} sur ${B.tot}`; }

/* Créer la bibliothèque (une fois, par celui qui a le dépôt) */
async function bibCreate(repo){
  repo = String(repo || "").trim().replace(/^https?:\/\/github\.com\//, "").replace(/\.git$|\/$/g, "");
  if (!/^[\w.-]+\/[\w.-]+$/.test(repo)) return toast("Le dépôt s'écrit compte/nom, par exemple Nabbou91/tako-biblio.");
  bibState.busy = {what:"Création", n:0, tot:2}; render();
  try {
    const R = await ghApi("", {repo}); if (R?.permissions && !R.permissions.push) throw new Error(`Ta clé GitHub ne peut pas écrire dans ${repo} : ajoute ce dépôt à ta clé (Contents en lecture et écriture).`);
    if (await ghApi("contents/club.json", {repo, ok404:true})) throw new Error("Ce dépôt a déjà une bibliothèque : colle ton lien d'invitation pour la rejoindre.");
    const code = bibCode(), salt = crypto.getRandomValues(new Uint8Array(16)), key = await bibDerive(code, salt);
    const club = {v:1, salt:bibB64(salt), chk:bibB64(await bibEnc(key, bibTE.encode("tako-club")))};
    await ghApi("contents/club.json", {repo, method:"PUT", body:JSON.stringify({message:"Bibliothèque Tako", content:bibB64(bibTE.encode(JSON.stringify(club)))})});
    bibSet({repo, code}); bibState.key = key;
    await ghApi("contents/index.bin", {repo, method:"PUT", body:JSON.stringify({message:"Liste vide", content:bibB64(await bibSeal(key, {v:1, c:[]}))})});
    bibState.list = []; toast("Bibliothèque créée. Invite tes amis avec le lien.", "Inviter", bibInvite, 8000);
  } catch (e) { toast(e.message); }
  bibState.busy = null; render();
}
function bibJoin(txt){
  const m = BIB_RE.exec(String(txt || "")); if (!m) return toast("Ce n'est pas un lien d'invitation Tako (il contient « #club= »).");
  bibSet({repo:m[1], code:m[2]}); bibLoad(true); go("ecole", "biblio"); toast("Bibliothèque ajoutée.");
}
/* Ouvert depuis un lien d'invitation */
function bibHash(){
  const m = BIB_RE.exec(location.hash || ""); if (!m) return;
  history.replaceState(null, "", location.pathname + location.search);
  const c = bibCfg(), url = `${location.origin}${location.pathname.replace(/index\.html$/, "")}#club=${m[1]}:${m[2]}`;
  if (!(c.repo === m[1] && c.code === m[2])) bibSet({repo:m[1], code:m[2]});
  /* Sur iPhone, un lien s'ouvre dans Safari, jamais dans l'app de l'écran d'accueil (qui a ses propres données) :
     on explique, et le lien est copié pour être collé dans l'app */
  const app = typeof standalone === "function" && standalone();
  setTimeout(() => { go("ecole", "biblio"); bibLoad(true);
    if (app) return toast("Bienvenue dans la bibliothèque : prends les cours que tu veux.");
    openSheet(`<h2>Bienvenue dans la bibliothèque</h2><p class="small">Tu peux prendre des cours ici, dans Safari. Pour les avoir dans l'app Tako :</p>
      <ol class="small racc"><li>Si ce n'est pas fait : bouton Partager de Safari › <b>Sur l'écran d'accueil</b>.</li><li>Copie le lien d'invitation ci-dessous.</li><li>Dans l'app : Dojo › Bibliothèque › <b>Coller le lien d'invitation</b>.</li></ol>
      <button class="btn block" data-act="bib-copy" data-k="${esc(url)}">Copier le lien d'invitation</button>`); }, 300);
}
async function bibInvite(){
  const url = bibLink(), text = "Rejoins ma bibliothèque de cours dans Tako : ouvre ce lien sur ton iPhone. Si tu as déjà Tako sur l'écran d'accueil, copie le lien et colle-le dans l'app (Dojo › Bibliothèque).";
  try { if (navigator.share) { await navigator.share({title:"Bibliothèque Tako", text, url}); return; } } catch (e) { if (e?.name === "AbortError") return; }
  try { await navigator.clipboard.writeText(url); toast("Lien copié : envoie-le à tes amis."); } catch { toast("Copie impossible : " + url, null, null, 12000); }
}

/* ---------- Partager un cours ---------- */
function bibPayload(v){
  const {local, added, over, edited, raw, chk, jid, was, side, bib, ...c} = v;
  if (c.rel) { const {diag, holes, ...r} = c.rel; c.rel = r; }
  return {kuzushi:"cours", v:1, valide:true, ...c};
}
/* Ce qui change quand un cours change (fiches, titre, images reçues) : s'il diffère de ce qui est parti, on renvoie */
const bibSig = v => `${v.ch.length}:${JSON.stringify(v.ch).length}:${String(v.n || "").length}:${(P().ill || {})[v.id] ? 1 : 0}`;
const bibNo = id => !!(P().bibNo || {})[id];
const bibOwn = () => VIDEOS.filter(v => v.local && !v.bib && v.ch?.length);
const BIB_WERR = () => `Tes cours ne partent pas dans la bibliothèque : ta clé GitHub ne peut pas écrire dans ${bibCfg().repo}. Sur github.com › Settings › Developer settings › Fine-grained tokens › ta clé › Repository access, ajoute « ${(bibCfg().repo || "").split("/")[1]} » (Contents : lecture et écriture).`;
/* La clé peut-elle écrire dans la bibliothèque ? (une fois par lancement ; faux si elle ne peut pas, null si pas de réseau) */
async function bibCanWrite(){
  if (bibState.can != null) return bibState.can;
  try { const R = await bibApi(""); bibState.can = !(R?.permissions && !R.permissions.push); }
  catch (e) { if (e.code !== "ghkey") return null; bibState.can = false; }
  bibState.werr = bibState.can ? null : BIB_WERR(); return bibState.can;
}
/* Envoie les cours de ce téléphone qui ne sont pas (ou plus) à jour dans la bibliothèque, un par un */
async function bibSweep(){
  if (bibState.sweep || bibState.busy || !bibOn() || typeof clOn !== "function" || !clOn() || navigator.onLine === false) return;
  const todoL = bibOwn().filter(v => !bibNo(v.id) && (P().bibOut || {})[v.id]?.sig !== bibSig(v));
  if (!todoL.length) return; bibState.sweep = 1; let nw = 0;
  try { const can = await bibCanWrite();
    /* 3.0.1 : pas de réseau, ce n'est pas un échec : la ligne du cours le dit, rien n'interrompt, et l'envoi repart tout seul */
    bibState.wait = can == null ? Date.now() : 0;
    if (can !== true) { if (state.tab === "ecole") render(); return; }
    for (const v of todoL) { const was = !!(P().bibOut || {})[v.id]; if (!await bibShare(v.id, true)) break; if (!was) nw++; }
    if (nw) toast(nw > 1 ? `${nw} de tes cours sont dans la bibliothèque.` : "Ton cours est dans la bibliothèque : tes amis peuvent le prendre.", "Voir", () => go("ecole", "biblio"), 6000);
  } finally { bibState.sweep = 0; }
}
async function bibShare(id, quiet){
  const v = vidOf(id); if (!v || bibState.busy) return false;
  if (!quiet && !P().name) return bibNameSheet(id), false;
  const imgs = []; for (let i = 0; i < v.ch.length; i++) { const b = await VDB.get(fkey(v, i), "cap").catch(() => null); if (b?.size) imgs.push([i, b]); }
  (bibState.fail ||= {}); delete bibState.fail[id];
  bibState.busy = {what:"Envoi", n:0, tot:imgs.length + 2}; render();
  let ok = false;
  try {
    const key = await bibKeyGet(), bid = slug(v.id).slice(0, 60) || "cours", ver = Date.now(), mine = (P().bibOut ||= {});
    const base = bibPayload(v), course = {...base, img:imgs.map(([i]) => i), by:P().name, ver};
    const pics = []; for (const [i, b] of imgs) pics.push({path:`c/${bid}/${i}.bin`, u8:await bibEnc(key, new Uint8Array(await b.arrayBuffer()))});
    const cu8 = await bibSeal(key, course);
    await bibCommit(async () => {
      const A = await bibIndexNow(key), old = A.find(x => x.id === bid), L = A.filter(x => x.id !== bid);
      L.unshift({id:bid, n:v.n, a:v.a, dur:v.dur, nf:v.ch.length, ni:imgs.length, d:String(v.d || "").slice(0, 200), disc:v.disc || "", by:P().name, at:today(), ver, ...(old ? {maj:1} : {}), ...(v.yt || v.src === "bilibili" ? {vid:v.yt ? "YouTube" : "Bilibili"} : {}), ...(v.yt ? {yt:v.yt} : {})});
      /* une mise à jour : les images d'avant qui n'ont plus de fiche sont retirées */
      const stale = old ? (await bibFiles(bid)).filter(p => /\/\d+\.bin$/.test(p) && !pics.some(f => f.path === p)).map(path => ({path, u8:null})) : [];
      return [...pics, {path:`c/${bid}.bin`, u8:cu8}, {path:"index.bin", u8:await bibSeal(key, {v:1, c:L})}, ...stale];
    }, `${mine[v.id] ? "mise à jour" : "partage"} : ${v.n}`.slice(0, 100));
    mine[v.id] = {id:bid, ver, sig:bibSig(v)}; if (P().bibNo) delete P().bibNo[v.id]; persist(); bibState.list = null; bibLoad(true);
    ok = true;
    if (!quiet) toast(`« ${v.n} » est dans la bibliothèque, avec ${imgs.length} image${imgs.length > 1 ? "s" : ""}.`);
  } catch (e) {
    if (e.code === "ghkey") { bibState.can = false; bibState.werr = BIB_WERR(); }
    if (quiet && e.off) { bibState.wait = Date.now(); return false; }
    const msg = e.code === "ghkey" ? bibState.werr : (e.message || "Partage impossible.");
    (bibState.fail ||= {})[id] = msg;
    toast(msg, null, null, 9000);
  } finally { bibState.busy = null; render(); }
  return ok;
}
async function bibUnshare(bid){
  if (bibState.busy) return; bibState.busy = {what:"Retrait", n:0, tot:1}; render();
  try { const key = await bibKeyGet();
    await bibCommit(async () => { const L = await bibIndexNow(key);
      return [{path:"index.bin", u8:await bibSeal(key, {v:1, c:L.filter(x => x.id !== bid)})}, ...(await bibFiles(bid)).map(path => ({path, u8:null}))]; }, `retrait : ${bid}`);
    Object.keys(P().bibOut || {}).forEach(k => { if (P().bibOut[k].id === bid) { delete P().bibOut[k]; (P().bibNo ||= {})[k] = 1; } }); persist();
    bibState.list = (bibState.list || []).filter(x => x.id !== bid); toast("Cours retiré de la bibliothèque. Ceux qui l'ont pris le gardent.");
  } catch (e) { toast(e.message); }
  bibState.busy = null; render();
}
function bibNameSheet(id){
  openSheet(`<h2>Ton prénom</h2><p class="small">Il s'affiche à côté des cours que tu partages, pour que tes amis sachent de qui ils viennent.</p>
    <div class="field"><input class="input" id="bib-name" maxlength="30" autocomplete="given-name" placeholder="Prénom"></div>
    <button class="btn block" style="margin-top:10px" data-act="bib-name" data-k="${esc(id)}">Partager</button>`);
  setTimeout(() => $("#bib-name")?.focus(), 60);
}

/* ---------- Prendre un cours ---------- */
/* 4.10 : vers = true : le cours s'ouvre dès qu'il est là ; "arrive" : il était attendu, il se pose tout seul. Renvoie vrai s'il est pris */
async function bibTake(bid, vers){
  if (bibState.busy) return false; const e = (bibState.list || []).find(x => x.id === bid); if (!e) return false; let ok = false;
  bibState.busy = {what:"Réception", n:0, tot:(e.ni || 0) + 1, id:bid}; render();
  try {
    const key = await bibKeyGet(), u8 = await bibGet(`c/${bid}.bin`); if (!u8) throw new Error("Ce cours n'est plus dans la bibliothèque.");
    const o = await bibJson(key, u8), r = courseParse(JSON.stringify(o)); if (r.err) throw new Error(r.err);
    bibState.busy.n++; bibTick();
    const c = {...r.course, ...(o.rel ? {rel:o.rel} : {}), ...(o.by ? {by:o.by} : {}), bib:{id:bid, ver:o.ver || e.ver, from:o.by || e.by || ""}};
    vSync(); const prev = VIDEOS.find(v => v.id === c.id); courseSave(c, prev);
    let n = 0; for (const i of o.img || []) { const b = await bibGet(`c/${bid}/${i}.bin`); bibState.busy.n++; bibTick(); if (!b || !c.ch[i]) continue;
      const blob = new Blob([await bibDec(key, b)], {type:"image/jpeg"}), fk = fkey(c, i); await VDB.put(fk, blob, "cap");
      if (capUrl[fk]) URL.revokeObjectURL(capUrl[fk]); capUrl[fk] = URL.createObjectURL(blob); n++; }
    (P().ill ||= {})[c.id] = 1; persist();
    ok = true; P().attend = (P().attend || []).filter(z => z.yt !== c.yt); persist();
    if (vers === true) { bibState.busy = null; go("ecole", "video:" + c.id); toast(`« ${c.n} » est dans ton Dojo.`); }
    else toast(vers ? `Ton cours est arrivé : « ${c.n} ».` : `${prev ? "Mis à jour" : "Ajouté"} : « ${c.n} », ${pl(c.ch.length, "fiche")}.`, "Voir", () => go("ecole", "video:" + c.id), 8000);
  } catch (err) { if (vers !== "arrive") toast(err.message || "Impossible de prendre ce cours."); }
  bibState.busy = null; render(); return ok;
}
/* Un cours pris : celui de la bibliothèque est-il plus récent ? */
const bibMine = bid => VIDEOS.find(v => v.bib?.id === bid);
/* L'interrupteur d'un de tes cours : retiré (et retenu, pour ne pas repartir), ou remis */
function bibToggle(id){
  const s = (P().bibOut || {})[id];
  if (bibNo(id)) { delete P().bibNo[id]; persist(); render(); bibSweep(); return; }
  (P().bibNo ||= {})[id] = 1; persist(); render();
  if (s) bibUnshare(s.id);
}
const bibNewer = v => { const e = v?.bib && (bibState.list || []).find(x => x.id === v.bib.id); return !!e && (e.ver || 0) > (v.bib.ver || 0); };

/* ---------- Changer le code (retirer quelqu'un) ---------- */
async function bibRotate(){
  if (bibState.busy) return; const c = bibCfg();
  try {
    const old = await bibKeyGet(), T = await bibApi("git/trees/main?recursive=1"), paths = (T.tree || []).filter(x => x.type === "blob" && /\.bin$/.test(x.path)).map(x => x.path);
    bibState.busy = {what:"Nouveau code", n:0, tot:paths.length + 1}; render();
    const code = bibCode(), salt = crypto.getRandomValues(new Uint8Array(16)), key = await bibDerive(code, salt), files = [];
    for (const p of paths) { const b = await bibApiBytes(p); if (!b) continue; files.push({path:p, u8:await bibEnc(key, await bibDec(old, b))}); }
    const club = {v:1, salt:bibB64(salt), chk:bibB64(await bibEnc(key, bibTE.encode("tako-club")))};
    await bibCommit(async () => [...files, {path:"club.json", u8:bibTE.encode(JSON.stringify(club))}], "nouveau code");
    bibSet({repo:c.repo, code}); bibState.key = key; bibLoad(true);
    toast("Nouveau code : les anciens liens ne marchent plus. Renvoie le nouveau à ceux que tu gardes.", "Inviter", bibInvite, 10000);
  } catch (e) { toast(e.message || "Changement impossible."); }
  bibState.busy = null; render();
}

/* ---------- Écran ---------- */
function renderBiblio(){
  const c = bibCfg(), can = typeof clOn === "function" && clOn(), B = bibState.busy;
  const head = backTo("ecole", "Dojo") + H("Bibliothèque", "Les cours de tous ceux qui utilisent Tako. Prends ceux que tu veux : tes notes et tes révisions restent à toi.");
  if (!bibOn()) {
    view().innerHTML = head + `<div class="card"><p class="small" style="margin:0 0 8px">Tu as quitté la bibliothèque sur ce téléphone.</p>
        <button class="btn block" data-act="bib-back">Revenir dans la bibliothèque</button></div>`;
    return;
  }
  if (can && bibState.can == null && !bibState.sweep && !bibState.wait) bibSweep();
  if (!bibState.list && !bibState.err) bibLoad();
  const q = norm(bibState.q || ""), L = bibVus().filter(e => !q || norm(`${e.n} ${e.a} ${e.by} ${e.disc}`).includes(q));
  /* 2.148 : les mêmes affiches qu'au Dojo ; en toucher une dit ce qu'elle contient et propose de la prendre */
  const row = e => { const m = bibMine(e.id), a = vAuthor(e), st = B?.id === e.id ? `<small id="bib-prog" role="status">…</small>` : bibEst(e) ? `<small>Le tien</small>` : m ? (bibNewer(m) ? `<small class="bib-up">Nouvelle version</small>` : `<small class="bib-ok">${I.check}Pris</small>`) : `<small>Partagé par ${esc(e.by || "un ami")}</small>`;
    return `<button class="cv-c" data-act="bib-see" data-k="${esc(e.id)}"><span class="cv-i">${cvImg(m || {id:e.id, n:e.n, a:e.a, nf:e.nf, ch:[]})}</span><b>${esc(e.n)}</b><small>${a ? esc(a) + " · " : ""}${e.nf} fiche${e.nf > 1 ? "s" : ""}</small>${st}</button>`; };
  const mineList = can ? bibOwn() : [];
  view().innerHTML = head + `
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
      <button class="btn block line" data-act="bib-leave">Quitter la bibliothèque</button></div></details>`;
  bibTick();
  $("#bib-me")?.addEventListener("change", ev => { const n = ev.target.value.trim().slice(0, 30); if (n === (P().name || "")) return; P().name = n;
    Object.values(P().bibOut || {}).forEach(s => { s.sig = ""; }); persist(); bibSweep(); });
  $("#bib-q")?.addEventListener("input", ev => { bibState.q = ev.target.value; const cur = ev.target.selectionStart; render(); const i = $("#bib-q"); if (i) { i.focus(); try { i.setSelectionRange(cur, cur); } catch {} } });
}
/* Ce que contient un cours de la bibliothèque, et la seule chose à en faire : le prendre, le mettre à jour, l'ouvrir ; ou, si c'est le tien, l'en retirer */
const bibEst = e => Object.values(P().bibOut || {}).some(x => x.id === e.id);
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
  if (a === "bib-join") bibJoin($("#bib-join")?.value);
  else if (a === "bib-create") bibCreate($("#bib-repo")?.value);
  else if (a === "bib-take") { closeSheet(); bibTake(k); }
  /* 2.136 : un cours d'ami touché au Dojo : ce qu'il contient, et un bouton pour le prendre */
  else if (a === "bib-see") { const e = (bibState.list || []).find(x => x.id === k); if (e) bibSee(e); }
  else if (a === "bib-share") bibShare(k);
  else if (a === "bib-unshare") { closeSheet(); bibUnshare(k); }
  else if (a === "bib-invite") bibInvite();
  else if (a === "bib-paste") { try { navigator.clipboard.readText().then(t => BIB_RE.test(t) ? bibJoin(t) : toast("Pas de lien d'invitation dans le presse-papier : copie-le d'abord, ou colle-le dans le champ."), () => toast("Colle le lien dans le champ en dessous.")); } catch { toast("Colle le lien dans le champ en dessous."); } }
  else if (a === "bib-copy") { try { navigator.clipboard.writeText(k).then(() => toast("Lien copié : colle-le dans l'app."), () => toast(k, null, null, 15000)); } catch { toast(k, null, null, 15000); } }
  else if (a === "bib-reload") { bibState.list = null; bibState.err = null; bibState.key = null; bibLoad(true); render(); }
  else if (a === "bib-retry") { if (bibState.fail) delete bibState.fail[k]; bibState.can = null; bibState.werr = null; render(); bibSweep(); }
  else if (a === "bib-tgl") bibToggle(k);
  else if (a === "bib-back") { bibSet(null); bibLoad(true); render(); }
  else if (a === "bib-recheck") { bibState.can = null; bibState.werr = null; render(); bibSweep(); }
  else if (a === "bib-leave") { bibSet({off:1}); render(); toast("Bibliothèque oubliée sur ce téléphone. Les cours pris restent."); }
  else if (a === "bib-rotate-ask") openSheet(`<h2>Changer le code ?</h2><p class="small">Tout est rechiffré avec un nouveau code : les anciens liens d'invitation ne marchent plus, y compris chez tes amis. Tu leur renverras le nouveau lien. Les cours qu'ils ont déjà pris restent chez eux.</p><button class="btn block" data-act="bib-rotate">Changer le code</button>`);
  else if (a === "bib-rotate") { closeSheet(); bibRotate(); }
  else if (a === "bib-name") { const n = ($("#bib-name")?.value || "").trim().slice(0, 30); if (!n) return true; P().name = n; persist(); closeSheet(); bibShare(k); }
  else return false;
  return true;
}
addEventListener("load", () => { bibHash(); setTimeout(bibSweep, 4000); });
addEventListener("online", () => bibSweep());
document.addEventListener("visibilitychange", () => { if (!document.hidden && bibState.wait && Date.now() - bibState.wait > 60000) bibSweep(); });
