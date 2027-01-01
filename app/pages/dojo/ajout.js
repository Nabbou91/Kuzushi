/* Tako · pages/dojo/ajout.js
   Ajouter un cours : un lien ou une vidéo, et c'est tout. */
"use strict";
/* Sous le lien collé : ce qu'on prend. Rien à choisir quand le lien n'est pas celui d'une liste. */
function gPlVoir(){
  const box = $("#g-pl"), u = $("#g-url")?.value || "", id = plIdOf(u), yt = ytIdOf(u); if (!box) return; if (box.dataset.k === (id || "")) return; box.dataset.k = id || ""; box.hidden = !id; if (!id) { box.innerHTML = ""; return; }
  const n = (i, l, p) => `<div class="field"><label for="g-pl-${i}">${l}</label><input class="input" id="g-pl-${i}" inputmode="numeric" maxlength="3" autocomplete="off" placeholder="${p}"></div>`;
  box.innerHTML = `${yt ? seg("g-pl-m", "tout", [["tout", "Toute la liste"], ["une", "Cette vidéo"]]) : ""}<div class="grid2 g-pl-n">${n("de", "De la vidéo", "1")}${n("a", "à la vidéo", "la dernière")}</div>`;
}
const gPlMode = v => { const b = $("#g-pl"); if (!b) return; b.dataset.m = v; b.querySelectorAll('[data-act="g-pl-m"]').forEach(x => x.setAttribute("aria-pressed", String(x.dataset.v === v))); b.querySelector(".g-pl-n").hidden = v === "une"; };
function gLien(){
  const box = $("#g-fst"), say = (m, bad) => { if (box && box.isConnected) { box.hidden = false; box.textContent = m; box.classList.toggle("bad", !!bad); } else toast(m); };
  const L = ajAvant($("#g-url")?.value || ""); if (!L) return; /* 4.10 : une invitation, des fiches, un cours qui existe déjà, ou pas de clé : réglé dans ajout.js */
  const {yt, pl} = L, vu = AJ.vu[yt || "pl:" + pl]?.n || "";
  if (pl && !(yt && $("#g-pl")?.dataset.m === "une")) {
    const nb = i => { const x = ($("#g-pl-" + i)?.value || "").trim(); return !x ? null : /^[1-9]\d{0,2}$/.test(x) ? +x : NaN; }, de = nb("de") ?? 1, a = nb("a");
    if (Number.isNaN(de) || Number.isNaN(a) || a != null && a < de) return say("Écris deux numéros de vidéo, du plus petit au plus grand (par exemple de 2 à 11), ou laisse vide pour toute la liste.", true);
    const liste = {id:pl, ...(de > 1 ? {de} : {}), ...(a ? {a} : {})}, e = gAdd({lien:1, liste, fid:"yl-" + pl.toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 24) + (de > 1 || a ? `-${de}-${a || "fin"}` : ""), name:(!yt && vu || "Liste YouTube") + (de > 1 || a ? `, ${a ? `vidéos ${de} à ${a}` : `à partir de la vidéo ${de}`}` : ""), at:Date.now(), lang:gLang(), gh:1}); if (e) say(e, true); return;
  }
  const old = VIDEOS.find(v => v.yt === yt && v.by === "lien");
  const e = gAdd({lien:1, yt, fid:old?.id || "yt-" + yt, name:vu, at:Date.now(), lang:gLang(), gh:1}); if (e) say(e, true);
}
/* ============================== AJOUTER UN COURS (4.10) ==============================
   « Il a une vidéo, un lien, un truc, et il galère à faire tout le process. » Un ami tombait sur une clé GitHub, un dépôt, un texte à coller
   dans une IA. Maintenant c'est la même chose pour tout le monde : il colle un lien ou choisit une vidéo, et l'app fait le cours.
   1. Ce qu'on colle est reconnu (ajLit) : une vidéo ou une liste YouTube, l'invitation d'un ami, des fiches déjà faites. YouTube donne le titre
      et la chaîne sans compte ni clé : on voit tout de suite que c'est la bonne vidéo.
   2. Quelqu'un a déjà fait ce cours : il se prend dans la Bibliothèque, sans rien refaire.
   3. Avec la clé (la sienne, ou l'invitation d'un ami), l'analyse part et tout se fait sans lui (atelier.js, attente.js).
   4. Sans clé, un toucher envoie la vidéo à celui qui fait les cours. Le cours arrive ensuite tout seul, par la Bibliothèque (ajArrive).
   P().attend = [{yt, n, a, at, qui}] : les vidéos demandées à un ami. Rien de tout ça ne parle de GitHub, de Whisper ni de JSON à l'écran. */
const AJ = {vu:{}, suite:null, fichier:null, occupe:false, lien:null};

/* ---------- Ce qu'on colle ---------- */
const AJ_SITES = {bilibili:"Bilibili", b23:"Bilibili", instagram:"Instagram", tiktok:"TikTok", facebook:"Facebook", fb:"Facebook", vimeo:"Vimeo", twitter:"X", x:"X", dailymotion:"Dailymotion", rutube:"Rutube"};
function ajLit(txt){
  const s = String(txt || "").trim(); if (!s) return {k:"vide"};
  const c = clParse(s); if (c) return {k:"inv", c}; if (/#cle=/.test(s)) return {k:"coupe"};
  if (BIB_RE.test(s)) return {k:"bib"};
  const pl = plIdOf(s), yt = ytIdOf(s); if (pl || yt) return {k:pl ? "pl" : "yt", pl, yt};
  if (/^(?:```(?:json)?\s*)?\{/.test(s)) return {k:"fiches"};
  const h = /https?:\/\/([^\s\/?#]+)/i.exec(s)?.[1].toLowerCase(); if (!h) return {k:"mot"};
  return {k:"site", yt0:/(^|\.)youtu(be\.com|\.be)$/.test(h), n:AJ_SITES[h.split(".").slice(-2)[0]] || ""};
}
/* Pourquoi rien ne part, et quoi faire à la place */
const ajNon = L => L.k === "vide" ? "Colle d'abord le lien d'une vidéo YouTube, ou choisis une vidéo." : L.k === "coupe" ? "Cette invitation est incomplète : recopie le message en entier."
  : L.k === "mot" ? "Ce n'est pas un lien. Dans YouTube, touche Partager, puis Copier le lien." : L.yt0 ? "C'est une page YouTube, pas une vidéo. Ouvre la vidéo, touche Partager, puis Copier le lien."
  : `Tako ne sait pas lire ${L.n ? `une vidéo ${L.n} depuis son lien` : "ce lien"}. Enregistre la vidéo sur ${ICI()}, puis touche « Choisir une vidéo ».`;
/* Le titre et la chaîne, demandés à YouTube (oEmbed). Rien ne dépend de la réponse : sans réseau, la vidéo part quand même */
async function ajTitre(L){
  const id = L.k === "pl" && !L.yt ? "pl:" + L.pl : L.yt; if (AJ.vu[id]) return AJ.vu[id];
  try { const r = await tfetch("https://www.youtube.com/oembed?format=json&url=" + encodeURIComponent(L.yt ? "https://www.youtube.com/watch?v=" + L.yt : plUrl(L.pl)), {}, 8000);
    if (r.status === 404 || r.status === 400) return AJ.vu[id] = {ko:1}; if (!r.ok) return null; const o = await r.json();
    return AJ.vu[id] = {n:String(o.title || "").trim().slice(0, 120), a:String(o.author_name || "").trim().slice(0, 60)}; } catch { return null; }
}
/* Sa miniature ; sans réseau, elle s'efface au lieu de laisser un cadre vide */
const ajMini = yt => `<span class="aj-i"><img src="https://i.ytimg.com/vi/${yt}/mqdefault.jpg" alt="" onerror="this.parentNode.remove()"></span>`;
const ajBib = yt => yt && bibOn() ? (bibState.list || []).filter(e => ajYt(e) === yt).sort((a, b) => (b.ver || 0) - (a.ver || 0))[0] || null : null;
async function ajBibSait(){
  if (!bibOn()) return; if (!bibState.list) { bibLoad(); for (let i = 0; i < 80 && bibState.loading; i++) await new Promise(r => setTimeout(r, 100)); }
  const L = (bibState.list || []).filter(e => !e.yt && e.vid === "YouTube" && !(e.id in bibState.yts)).slice(0, 12); if (!L.length) return;
  const key = await bibKeyGet().catch(() => null); if (key) await Promise.all(L.map(async e => { try { bibState.yts[e.id] = (await bibJson(key, await bibGet(`c/${e.id}.bin`))).yt || ""; } catch {} }));
}
/* Le sien : le même cours, déjà au Dojo (un cours fait avec Gemini peut être refait en mieux) */
const ajMien = L => L.k === "yt" ? ytWhisper(L.yt) || VIDEOS.find(v => v.yt === L.yt && v.by === "lien" && !clOn()) : null;

/* ---------- La feuille ---------- */
const AJ_FILE = `accept="video/*,.mp4,.mov,.m4v,.webm,.flv,.avi,.3gp,.mpg" data-gfile="1" hidden`;
function courseAddSheet(txt){
  const cl = clOn();
  openSheet(`<h2>Ajouter un cours</h2><p class="aj-p">Donne une vidéo à Tako : il l'écoute en entier, et il en fait un cours.</p><div class="aj">
    <div class="aj-f"><input class="input" id="g-url" type="text" inputmode="url" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" aria-label="Lien YouTube de la vidéo" placeholder="Lien YouTube"><button class="btn sm sec" data-act="aj-coller">Coller</button></div>
    <div id="aj-v" role="status"></div><div id="g-pl" hidden></div>
    <button class="btn block cta" id="aj-go" data-act="g-lien">Faire le cours</button>
    <p class="small g-fst" id="g-fst" role="status" hidden></p>
    <p class="small aj-h" id="aj-h">Dans YouTube, touche Partager, puis Copier le lien.</p>
    <label class="btn block sec aj-fi">${I.upload}Choisir une vidéo<input type="file" ${AJ_FILE}></label>
    <details class="fk-plus"><summary>Plus</summary><div class="ca">
      <h3>Une vidéo d'un autre site</h3><p class="small">Instagram, TikTok, Bilibili : enregistre-la sur ${ICI()}, puis choisis-la ici.${cl && !ajInv() ? ` Pour Bilibili, <button class="linkbtn" data-act="racc">le raccourci « Pour Tako »</button> la télécharge.` : ""}</p>
      <h3>Des fiches déjà faites</h3><label class="btn block sec">${I.upload}Importer un fichier de fiches<input type="file" accept="application/json,.json,.txt" data-cfile="1" hidden></label>
      ${cl ? `<div class="field"><label for="g-lang">Langue de l'instructeur, si Tako se trompe</label><select class="input" id="g-lang" data-glang="1">${[["en-US", "Anglais"], ["fr-FR", "Français"], ["pt-BR", "Portugais"], ["es-ES", "Espagnol"], ["zh-CN", "Chinois"], ["ja-JP", "Japonais"], ["ru-RU", "Russe"]].map(([v, l]) => `<option value="${v}"${gLang() === v ? " selected" : ""}>${l}</option>`).join("")}</select></div>` : ""}</div></details></div>`);
  const i = $("#g-url"); i.addEventListener("input", ajVoit); if (txt) { i.value = txt; ajVoit(); }
  if (bibOn() && !bibState.list) ajBibSait();
}
/* Sous le champ : la vidéo reconnue, et ce que le bouton va faire */
function ajVoit(){
  const i = $("#g-url"), box = $("#aj-v"), go = $("#aj-go"), st = $("#g-fst"); if (!i || !box || !go) return; if (st) st.hidden = true;
  const L = ajLit(i.value), vid = L.k === "yt" || L.k === "pl", x = vid ? AJ.vu[L.yt || "pl:" + L.pl] : null, m = ajMien(L), b = !m && L.k === "yt" ? ajBib(L.yt) : null; gPlVoir(); if ($("#aj-h")) $("#aj-h").hidden = L.k !== "vide";
  const dit = x?.ko ? `YouTube ne trouve pas cette ${L.k === "pl" ? "liste" : "vidéo"}. Vérifie le lien : elle est peut-être privée.` : m ? "Il est déjà dans ton Dojo." : b ? `Ce cours existe déjà${b.by ? `, fait par ${b.by}` : ""} : ${pl(b.nf, "fiche")}.` : "";
  const h = vid ? `<div class="aj-vid">${L.yt ? ajMini(L.yt) : `<span class="aj-l">${I.fiche}</span>`}<span><b>${esc(x?.n || (L.k === "pl" && !L.yt ? "Liste YouTube" : "Vidéo YouTube"))}</b>${x?.a ? `<small>${esc(x.a)}</small>` : ""}${dit ? `<em>${esc(dit)}</em>` : ""}</span></div>`
    : L.k === "inv" ? `<p class="aj-ok">${I.check}<span>${L.c.sync ? "C'est bien ton lien." : L.c.de ? `C'est l'invitation ${esc(ajD(L.c.de))}.` : "C'est bien une invitation."}</span></p>` : L.k === "fiches" || L.k === "bib" ? `<p class="aj-ok">${I.check}<span>${L.k === "bib" ? "Une Bibliothèque partagée." : "Des fiches déjà faites."}</span></p>` : L.k === "vide" ? "" : `<p class="aj-ko">${esc(ajNon(L))}</p>`;
  if (box._h !== h) { box._h = h; box.innerHTML = h; frTypo(box); }
  go.textContent = L.c?.sync || i.dataset.inv === "moi" && L.k === "vide" ? "Brancher" : L.k === "inv" ? "Accepter l'invitation" : L.k === "bib" ? "Ouvrir la Bibliothèque" : L.k === "fiches" ? "Voir ces fiches" : m ? "Ouvrir le cours" : b ? "Prendre ce cours" : i.dataset.inv && L.k === "vide" ? "Accepter l'invitation" : "Faire le cours";
  if (vid && !x) ajTitre(L).then(z => { if (z && $("#g-url") === i) ajVoit(); });
  if (vid && L.yt && !ajVoit.bib) { ajVoit.bib = ajBibSait().then(() => { if ($("#g-url") === i) ajVoit(); }); }
}
async function ajColler(){
  const i = $("#g-url"); if (!i) return; let t = null; try { t = await navigator.clipboard.readText(); } catch {}
  if (t == null) { i.focus(); return feuilleDit("Garde le doigt dans le champ, puis touche « Coller »."); }
  if (!t.trim()) return feuilleDit(i.dataset.inv ? "Rien n'est copié pour l'instant. Garde le doigt sur le message, puis touche Copier." : "Rien n'est copié pour l'instant. Dans YouTube, touche Partager, puis Copier le lien.", true); i.value = t.trim(); ajVoit(); hap("tap"); if (i.dataset.inv && ajLit(i.value).k === "inv") ajAccepte(ajLit(i.value).c);
}
/* Le bouton : tout ce qui n'est pas une vidéo à analyser est réglé ici. Renvoie la vidéo quand il faut l'analyser (gLien, atelier.js) */
function ajAvant(txt){
  const L = ajLit(txt);
  if (L.k === "inv") { ajAccepte(L.c); return null; }
  if (L.k === "bib") { closeSheet(); bibJoin(txt); return null; }
  if (L.k === "fiches") { const e = courseOpen(txt); if (e) feuilleDit(e, true); return null; }
  if (L.k !== "yt" && L.k !== "pl") { feuilleDit(ajNon(L), true); return null; }
  /* YouTube ne la trouve pas : on le dit une fois. Un second toucher l'envoie quand même (YouTube se trompe parfois sur une vidéo non répertoriée) */
  { const id = L.yt || "pl:" + L.pl; if (AJ.vu[id]?.ko && AJ.force !== id) { AJ.force = id; feuilleDit("YouTube ne trouve pas cette vidéo. Vérifie le lien, ou enregistre-la et choisis-la ici. Touche encore pour essayer quand même.", true); return null; } }
  const une = L.k === "yt" || $("#g-pl")?.dataset.m === "une" && L.yt, m = une && ajMien({...L, k:"yt"}), b = une && !m && ajBib(L.yt);
  if (m) { closeSheet(); go("ecole", "video:" + m.id); return null; }
  if (b) { closeSheet(); bibTake(b.id, true); return null; }
  if (!clOn()) { ajSans(L, une); return null; }
  return L;
}

/* ---------- Sans clé : la vidéo part chez celui qui fait les cours ---------- */
function ajSans(L, une){
  const x = AJ.vu[L.yt || "pl:" + L.pl] || {}, z = {yt:une ? L.yt : "", pl:une ? "" : L.pl, n:x.n || "", a:x.a || ""}; AJ.suite = z;
  openSheet(`<h2>Envoie-la ${esc(ajA())}</h2><p class="aj-p">Les cours se font avec son compte. Une fois la vidéo lancée, le cours arrive tout seul dans ton Dojo.</p><div class="aj">
    ${z.yt ? `<div class="aj-vid">${ajMini(z.yt)}<span><b>${esc(z.n || "Vidéo YouTube")}</b>${z.a ? `<small>${esc(z.a)}</small>` : ""}</span></div>` : ""}
    <button class="btn block cta" data-act="aj-demande">${I.share}Envoyer la vidéo ${esc(ajA())}</button>
    <button class="btn block sec" data-act="aj-recu">J'ai une invitation</button>
    <p class="small">Avec une invitation ${esc(ajDe())}, tes vidéos deviennent des cours sans rien demander.</p></div>`);
}
/* Sa propre vidéo : un fichier ne s'envoie pas dans un message, il faut l'invitation. Elle se colle une fois, et la vidéo choisie part aussitôt */
function ajSansFichier(f){
  AJ.fichier = f; AJ.suite = null;
  openSheet(`<h2>Il te faut une invitation</h2><p class="aj-p">Les cours se font avec le compte ${esc(ajDe())}. Son invitation est un message à coller ici, une seule fois.</p><div class="aj">
    <button class="btn block cta" data-act="aj-demande-inv">${I.share}La demander ${esc(ajA())}</button>
    <button class="btn block sec" data-act="aj-recu">J'ai une invitation</button>
    <p class="small">Ta vidéo est aussi sur YouTube ? Son lien suffit, sans invitation.</p></div>`);
}
/* Le partage du téléphone, sinon le presse-papier. false : il a refermé la fenêtre de partage */
async function ajPartage(text, dit){
  try { if (navigator.share) { await navigator.share({text}); return true; } } catch (e) { if (e?.name === "AbortError") return false; }
  try { await navigator.clipboard.writeText(text); toast(dit, null, null, 6000); return true; } catch { openSheet(`<h2>À envoyer</h2><textarea readonly class="aj-t">${esc(text)}</textarea>`); return true; }
}
async function ajDemande(){
  const z = AJ.suite; if (!z) return; const lien = z.yt ? "https://youtu.be/" + z.yt : plUrl(z.pl);
  if (!await ajPartage(`Tu peux en faire un cours dans Tako ? ${z.n ? `« ${z.n} » ` : ""}${lien}\n\n(Copie ce message, puis dans Tako : Dojo, le + en haut, Coller.)`, `Message copié : envoie-le ${ajA()}.`)) return;
  if (z.yt) { P().attend = [...(P().attend || []).filter(q => q.yt !== z.yt), {yt:z.yt, n:z.n, a:z.a, at:today(), qui:ajQui()}].slice(-12); persist(); }
  AJ.suite = null; if (!document.querySelector(".aj-t")) closeSheet(); go("ecole"); toast(z.yt ? "C'est demandé. Le cours arrivera ici tout seul." : "C'est demandé. Le cours sera dans « Chez tes amis ».", null, null, 5000);
}
/* Les vidéos demandées, sur l'accueil du Dojo */
const ajCartes = () => (P().attend || []).map(z => `<div class="card aj-vid aj-at">${ajMini(esc(z.yt))}<span><b>${esc(z.n || "Vidéo YouTube")}</b><small>${clOn() ? "" : `Demandé${z.qui ? ` à ${esc(z.qui)}` : ""} ${z.at === today() ? "aujourd'hui" : `le ${esc(fmtDate(z.at, {day:"numeric", month:"long"}))}`}. Il arrivera ici.`}</small>${clOn() ? `<button class="btn sm" data-act="aj-lance" data-k="${esc(z.yt)}">Faire le cours</button>` : ""}</span><button class="aj-x" data-act="aj-non" data-k="${esc(z.yt)}" aria-label="Ne plus attendre ce cours">${I.close || "×"}</button></div>`).join("");
/* La Bibliothèque vient d'être lue : un cours attendu y est arrivé */
async function ajArrive(){
  if (AJ.occupe || !(P().attend || []).length) return; AJ.occupe = true;
  try { await ajBibSait(); for (const z of [...P().attend]) { const e = ajBib(z.yt), v = VIDEOS.find(v => v.yt === z.yt && v.ch?.length); if (!e && !v) continue; if (e && !v && !await bibTake(e.id, "arrive")) continue; P().attend = P().attend.filter(q => q.yt !== z.yt); persist(); if (state.tab === "ecole" && !state.sub) render(); } }
  catch {} finally { AJ.occupe = false; }
}

function ajClick(a, b){
  const k = b.dataset.k;
  if (a === "aj-coller") ajColler();
  else if (a === "aj-demande") ajDemande();
  else if (a === "aj-recu") ajInvSheet();
  else if (a === "aj-non") { P().attend = (P().attend || []).filter(q => q.yt !== k); persist(); render(); }
  else if (a === "aj-lance") { const z = (P().attend || []).find(q => q.yt === k); if (z) ajLance(z); }
  else if (a === "aj-invite") ajInvite();
  else if (a === "aj-moi") ajMoi();
  else if (a === "aj-qui") { P().invQui = b.dataset.v === "ia" ? "ia" : "claude"; persist(); ajInvite(); }
  else if (a === "aj-inviter") ajPartage(ajMsg(iaInv()), "Invitation copiée : envoie-la à ton ami, en privé.").then(ok => { if (ok && !document.querySelector(".aj-t")) closeSheet(); });
  else if (a === "aj-demande-inv") ajPartage("Tu peux m'envoyer une invitation Tako, pour que mes vidéos deviennent des cours ? C'est dans ton Tako : Profil, Inviter un ami.", `Message copié : envoie-le ${ajA()}.`);
  else if (a === "aj-pc") ajPartage("Tu peux allumer ton PC quelques minutes ? Tako attend qu'il récupère la vidéo de mon cours.", `Message copié : envoie-le ${ajA()}.`);
  else if (a === "aj-pose") ajPose();
  else if (a === "aj-deja") ajDeja();
  else if (a === "aj-ici") ajIci();
  else return false;
  return true;
}
/* Un cours attendu : l'app regarde s'il est arrivé en s'ouvrant, puis en revenant au premier plan (toutes les dix minutes au plus) */
const ajGuette = () => { if ((P().attend || []).length && bibOn() && navigator.onLine !== false && Date.now() - (ajGuette.t || 0) > 6e5) { ajGuette.t = Date.now(); bibLoad(true); } };
addEventListener("load", () => setTimeout(ajGuette, window.AJMS || 4000));
document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") ajGuette(); });

/* ce que font ses boutons */
agir({
  "c-add": () => courseAddSheet(),
  "g-lien": () => gLien(),
  "g-pl-m": (b, {v}) => gPlMode(v)
});
famille("aj-", ajClick);
champ("#g-url", {frappe:() => { gPlVoir(); }});
champ("[data-glang]", {fini: t => { try { localStorage.setItem(GLANG, t.value); } catch {} }});
champ("[data-gfile]", {fini: t => { const f = fichier(t); if (f) gNewFile(f); }});
champ("[data-cfile]", {fini: t => { const f = fichier(t); if (f) f.text().then(tx => { const err = courseOpen(tx); if (err) openSheet(`<h2>Fichier non reconnu</h2><p>${esc(err)}</p><p class="small">Il faut un fichier de fiches Tako (partagé depuis un cours) ou un résultat d'analyse (resultats/&lt;id&gt;.json).</p>`); }); }});
quand("bibliotheque", ajArrive, 30); /* 4.10 : un cours demandé à un ami y est peut-être arrivé */
quand("sans-invitation", ajSansFichier);
offre("trouver", () => ({t:"Ajouter un cours", mots:"video youtube lien importer analyse fiches invitation coller", a:`data-act="c-add"`, s:() => "Un lien YouTube ou ta vidéo, Tako fait le reste"}));
