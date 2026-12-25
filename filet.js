/* ============================== LE FILET (2.147) ==============================
   Tes données vivent dans la mémoire du navigateur (localStorage). iOS peut la vider ou la faire revenir en arrière, un stockage plein peut
   refuser d'écrire, et un geste de travers peut effacer une semaine. Une copie de chaque jour est donc rangée à part, dans IndexedDB
   « kuzushi-filet », sans rien demander : l'état où tu as laissé l'app, les sept derniers jours, puis un par semaine sur un mois.
   Au lancement, si la mémoire est vide ou plus ancienne que la dernière copie, Tako le dit et propose de la reprendre.
   Ce n'est pas une sauvegarde contre un téléphone perdu : tout reste sur l'appareil.
   Magasin « i » : {k, at, maj, n, c, sig, ch} ; magasin « d » : les données compressées, sous la même clé. Les cours, bien plus lourds et
   qui changent peu, ne sont rangés qu'une fois (« c:<empreinte> », citée par ch). k = la date, ou « avant:<heure> » juste avant une restauration. */
"use strict";
const FL = {p:null, busy:null, perdu:null, sig:"",
  open(){ return this.p ||= new Promise((ok, ko) => { try { const r = indexedDB.open("kuzushi-filet", 1); r.onupgradeneeded = () => { r.result.createObjectStore("i", {keyPath:"k"}); r.result.createObjectStore("d"); }; r.onsuccess = () => ok(r.result); r.onerror = () => ko(r.error); } catch (e) { ko(e); } }); },
  async tx(mode, f){ const db = await this.open(); return new Promise((ok, ko) => { const t = db.transaction(["i", "d"], mode); let q; q = f(t.objectStore("i"), t.objectStore("d")); t.oncomplete = () => ok(q && "result" in q ? q.result : undefined); t.onerror = t.onabort = () => ko(t.error); }); },
  async liste(){ return (await this.tx("readonly", i => i.getAll()) || []).sort((a, b) => b.at - a.at); }
};
const flSum = t => { let h = 5381; for (let i = 0; i < t.length; i++) h = (h * 33 ^ t.charCodeAt(i)) >>> 0; return t.length + "." + h.toString(36); };
const flGz = async t => new Uint8Array(await (await bkGz(t)).arrayBuffer());
/* Les données sans les cours ni les réglages techniques (meta, qui changent à chaque ouverture), et leur empreinte */
function flEtat(){ const {courses, ...prof} = DB.prof, {meta, ...o} = {...DB, prof}, t = JSON.stringify(o), c = Array.isArray(courses) && courses.length ? JSON.stringify(courses) : "", ch = c ? "c:" + flSum(c) : ""; return {t, c, ch, meta, courses, sig:flSum(t) + ch}; }
/* Garder l'état du moment. Tout ce qui se lit dans DB est lu avant la première attente : on peut remplacer DB juste après l'appel. */
function flGarde(k = today()){
  if (!DB.meta.onboarded || !CS.ready) return Promise.resolve(false);
  const {t, c, ch, meta, courses, sig} = flEtat(), av = !/^\d/.test(k); if (!av && sig === FL.sig) return Promise.resolve(false); /* rien n'a changé depuis la dernière copie */
  const z = {k, at:Date.now(), maj:meta.maj || 0, n:Object.keys(DB.logs).length, c:c ? courses.length : 0, sig, ch}, tout = `{"meta":${JSON.stringify(meta)},${t.slice(1)}`; if (!av) FL.sig = sig;
  return FL.busy = (FL.busy || Promise.resolve()).then(async () => {
    let L = await FL.liste(); const riche = L.find(x => x.k === k && (x.n > z.n + 1 || x.c > z.c + 1));
    /* la copie du jour contenait bien plus (mémoire vidée, puis Tako recommencé à zéro) : elle n'est pas écrasée, elle change de nom */
    if (riche) { const d0 = await FL.tx("readonly", (i, D) => D.get(k)), v = {...riche, k:"avant:" + riche.at}; await FL.tx("readwrite", (i, D) => { i.put(v); D.put(d0, v.k); }); L = [...L.filter(x => x !== riche), v]; }
    const d = await flGz(tout), dc = ch && !L.some(x => x.ch === ch) ? await flGz(c) : null, X = flTrop([z, ...L.filter(x => x.k !== k)]), garde = new Set([z, ...L].filter(x => !X.includes(x.k)).map(x => x.ch).filter(Boolean));
    await FL.tx("readwrite", (i, D) => { i.put(z); D.put(d, k); if (dc) D.put(dc, ch); X.forEach(x => { i.delete(x); D.delete(x); }); L.forEach(x => { if (x.ch && !garde.has(x.ch)) D.delete(x.ch); }); });
    return true; }).catch(() => { if (!av) FL.sig = ""; return false; });
}
/* Ce qui est de trop : on garde sept jours, puis la dernière copie de chacune des quatre semaines d'avant, et deux « juste avant de tout remplacer » */
function flTrop(L){
  const J = L.filter(z => /^\d/.test(z.k)).sort((a, b) => a.k < b.k ? 1 : -1), A = L.filter(z => !/^\d/.test(z.k)).sort((a, b) => b.at - a.at), sem = new Set();
  return [...J.slice(7).filter(z => { const w = mondayOf(z.k); if (sem.has(w) || sem.size >= 4) return true; sem.add(w); return false; }), ...A.filter((z, i) => i > 1 || Date.now() - z.at > 30 * 864e5)].map(z => z.k);
}
async function flLit(k){
  const L = await FL.liste(), z = L.find(x => x.k === k); if (!z) throw new Error("Cette copie n'est plus là.");
  const lire = async q => JSON.parse(await bkUnGz(new Blob([await FL.tx("readonly", (i, d) => d.get(q))])));
  const o = await lire(k); if (z.ch) o.prof.courses = await lire(z.ch); if (!o.logs || !o.sessions) throw new Error("Cette copie n'est pas lisible."); return o;
}
/* Remettre une copie à la place des données. L'état qu'on quitte est gardé d'abord, sauf quand il n'y a rien (mémoire vidée) ; s'il n'a pas
   pu l'être (téléphone plein), rien ne change tant qu'on ne le demande pas une deuxième fois. */
function dbRemet(o){
  DB = upgrade(normalize(o)); DB.meta = {...DB.meta, onboarded:true, vu:today()}; FL.sig = ""; FL.perdu = null; flush();
  Object.assign(state, {onb:null, draft:{}, tab:"jour", sub:null, mode:null, day:null, open:null, edit:null}); closeSheet(); if (typeof vSync === "function") vSync(); if (typeof ygState === "function") ygState.memo = null; render(); toTop(); flGarde();
}
async function flRemet(k, mot, force){
  try { const o = await flLit(k), av = DB.meta.onboarded ? "avant:" + Date.now() : null, garde = !!av && await flGarde(av);
    if (av && !garde && !force) return toast("Pas assez de place pour garder ce que tu as maintenant : rien n'a changé.", "Revenir quand même", () => flRemet(k, mot, true), 9000);
    dbRemet(o); toast(mot || `Tu es revenu à ${flDit(k)}.`, garde && !mot ? "Annuler" : null, garde && !mot ? () => flRemet(av, "Tout est comme avant.") : null, 9000); }
  catch (e) { toast(e.message || "Cette copie n'a pas pu être lue."); }
}
const flDit = k => { const d = /^\d/.test(k) ? k : ds(new Date(+k.slice(6))); return d === today() ? "aujourd'hui" : d === addDays(today(), -1) ? "hier" : fmtDate(d, {weekday:"long", day:"numeric", month:"long"}); };
const flQuand = z => { const t = new Date(z.at), d = ds(t), h = hmTxt(t.getHours() + ":" + t.getMinutes()); return `${d === today() ? "Aujourd'hui" : d === addDays(today(), -1) ? "Hier" : decCap(fmtDate(d, {weekday:"long", day:"numeric", month:"long"}))} à ${h}`; };
const flPl = (n, m) => `${n} ${m}${n > 1 ? "s" : ""}`;
async function flSheet(){
  let L = []; try { await FL.busy; const sig = flEtat().sig; L = (await FL.liste()).filter(z => z.sig !== sig); } catch {} /* pas la copie qui dit la même chose que maintenant */
  openSheet(`<h2>Revenir à un autre jour</h2><p class="small">Chaque jour où tu notes quelque chose, Tako garde une copie sur ${ICI()}.</p>
    ${L.length ? `<div class="list">${L.map(z => `<button class="li noic" data-act="fl-ask" data-v="${esc(z.k)}"><span><b>${esc(flQuand(z))}</b><span>${/^avant/.test(z.k) ? "Juste avant de tout remplacer · " : ""}${flPl(z.n, "séance")} notée${z.n > 1 ? "s" : ""}${z.c ? `, ${z.c} cours` : ""}</span></span><span class="chev">${I.chev}</span></button>`).join("")}</div>` : `<p>La première copie se fera quand tu quitteras l'app.</p>`}`);
}
async function flAsk(k){
  const z = (await FL.liste().catch(() => [])).find(x => x.k === k); if (!z) return; const n = allLogs().filter(l => (l.savedAt || 0) > z.at).length;
  openSheet(`<h2>Revenir à ${esc(flQuand(z).replace(/^[A-Z]/, x => x.toLowerCase()))} ?</h2><p>${n ? `${flPl(n, "séance")} notée${n > 1 ? "s" : ""} depuis ${n > 1 ? "partiront" : "partira"} de l'app.` : "Ce que tu as changé depuis partira de l'app."} L'état d'aujourd'hui reste gardé : tu pourras y revenir.</p>
    <button class="btn block" style="margin-top:14px" data-act="fl-go" data-v="${esc(k)}">Revenir à ${esc(flDit(k))}</button>`);
}
/* Au lancement. MAJ0 (core.js) = l'heure du dernier enregistrement trouvé dans la mémoire du navigateur. */
async function flBoot(){
  let L; try { L = await FL.liste(); } catch { return; }
  const z = L.find(x => /^\d/.test(x.k)); if (!z) return; FL.sig = z.sig; /* jamais un état qu'on a choisi de quitter (« avant: ») */
  if (!DB.meta.onboarded) { if (z.n || z.c) { FL.perdu = z; if (state.onb) render(); } return; }
  if (z.maj > MAJ0 + 2000 && !run && !$("#scrim")) openSheet(`<h2>Une copie plus récente est là</h2><p>La mémoire du navigateur est revenue en arrière. La copie faite ${esc(flQuand(z).replace(/^[A-Z]/, x => x.toLowerCase()))} compte ${flPl(z.n, "séance")} notée${z.n > 1 ? "s" : ""}, contre ${Object.keys(DB.logs).length} ici.</p>
    <button class="btn block" style="margin-top:14px" data-act="fl-go" data-v="${esc(z.k)}">Reprendre la copie</button><button class="btn block line" style="margin-top:8px" data-act="close-sheet">Garder ce qui est là</button>`, false);
}
/* La carte de la première ouverture, quand la mémoire a été vidée */
const flPerdu = () => FL.perdu ? `<div class="card fl-p"><b>Tes données sont encore là</b><p>La mémoire du navigateur a été vidée, mais Tako avait gardé une copie : ${esc(flQuand(FL.perdu).replace(/^[A-Z]/, x => x.toLowerCase()))}, ${flPl(FL.perdu.n, "séance")} notée${FL.perdu.n > 1 ? "s" : ""}${FL.perdu.c ? `, ${FL.perdu.c} cours` : ""}.</p><button class="btn block cta" data-act="fl-go" data-v="${esc(FL.perdu.k)}" data-m="Tes données sont revenues.">Les retrouver</button></div>` : "";
function flClick(a, b){
  if (a === "fl-open") flSheet(); else if (a === "fl-ask") flAsk(b.dataset.v); else if (a === "fl-go") { closeSheet(); flRemet(b.dataset.v, b.dataset.m); } else return false;
  return true;
}
addEventListener("load", () => { flBoot(); setTimeout(() => { if (!document.hidden) flGarde(); }, window.FLMS || 9000); });
