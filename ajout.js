"use strict";
/* ============================== AJOUTER UN COURS (4.10) ==============================
   « Il a une vidéo, un lien, un truc, et il galère à faire tout le process. » Un ami tombait sur une clé GitHub, un dépôt, un texte à coller
   dans une IA. Maintenant c'est la même chose pour tout le monde : il colle un lien ou choisit une vidéo, et l'app fait le cours.
   1. Ce qu'on colle est reconnu (ajLit) : une vidéo ou une liste YouTube, l'invitation d'un ami, des fiches déjà faites. YouTube donne le titre
      et la chaîne sans compte ni clé : on voit tout de suite que c'est la bonne vidéo.
   2. Quelqu'un a déjà fait ce cours : il se prend dans la Bibliothèque, sans rien refaire.
   3. Avec la clé (la sienne, ou l'invitation d'un ami), l'analyse part et tout se fait sans lui (atelier.js, attente.js).
   4. Sans clé, un toucher envoie la vidéo à celui qui fait les cours. Le cours arrive ensuite tout seul, par la Bibliothèque (ajArrive).
   P().attend = [{yt, n, a, at, qui}] : les vidéos demandées à un ami. Rien de tout ça ne parle de GitHub, de Whisper ni de JSON à l'écran. */
const AJ = {vu:{}, yts:{}, suite:null, fichier:null, occupe:false, lien:null};
const ajInv = () => !!(clCfg().inv || clCfg().ami); /* cet appareil se sert de l'invitation d'un ami, pas de sa propre clé */
/* Celui qui fait les cours : le nom de l'invitation, sinon le prénom le plus présent dans la Bibliothèque */
function ajQui(){
  if (clCfg().de) return clCfg().de; const N = {}; (bibState.list || []).forEach(e => { if (e.by) N[e.by] = (N[e.by] || 0) + 1; });
  return Object.keys(N).sort((a, b) => N[b] - N[a])[0] || "";
}
const ajD = n => /^(?:[aeiouàâéèêëîïôûü]|y[^aeiouéè])/i.test(n) ? `d'${n}` : `de ${n}`, ajA = () => `à ${ajQui() || "ton ami"}`, ajDe = () => ajD(ajQui() || "ton ami");

const ajPC = () => ajInv() ? `Le PC ${ajDe()}` : "Ton PC";
/* Une panne, dite à un ami : ni dépôt, ni clé, ni quota. Celui qui a la clé lit le vrai message, il en a besoin pour réparer */
function ajDit(m, code){
  m = String(m || "").replace(/\s*Le journal de l'action[^.]*\.?/, "").trim(); if (!ajInv()) return m;
  return code === "ghkey" ? `L'invitation ${ajDe()} ne marche plus.` : code === "ghnet" || /GitHub (ne répond|n'a pas confirmé|a répondu)|L'envoi à GitHub/.test(m) ? "La connexion est coupée ou trop faible."
    : /quota/.test(m) ? `Le compte ${ajDe()} a déjà fait beaucoup de cours. Réessaie dans quelques heures.` : /26 h/.test(m) ? `Le PC ${ajDe()} n'a pas répondu. Demande-lui de l'allumer, puis réessaie.`
    : m.replace(/^Le PC /, `Le PC ${ajDe()} `).replace(/(?:l'action GitHub|l'écoute sur GitHub) a échoué.*/, "Quelque chose n'a pas marché. Réessaie.").replace(/,? sur GitHub/g, "").replace(/\bWhisper\b/g, "Tako");
}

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
/* Le cours de cette vidéo dans la Bibliothèque. Les plus anciens n'y disent pas leur vidéo : on l'apprend une fois, dans leur fichier */
const ajYt = e => e.yt || AJ.yts[e.id] || "";
const ajBib = yt => yt && bibOn() ? (bibState.list || []).filter(e => ajYt(e) === yt).sort((a, b) => (b.ver || 0) - (a.ver || 0))[0] || null : null;
async function ajBibSait(){
  if (!bibOn()) return; if (!bibState.list) { bibLoad(); for (let i = 0; i < 80 && bibState.loading; i++) await new Promise(r => setTimeout(r, 100)); }
  const L = (bibState.list || []).filter(e => !e.yt && e.vid === "YouTube" && !(e.id in AJ.yts)).slice(0, 12); if (!L.length) return;
  const key = await bibKeyGet().catch(() => null); if (key) await Promise.all(L.map(async e => { try { AJ.yts[e.id] = (await bibJson(key, await bibGet(`c/${e.id}.bin`))).yt || ""; } catch {} }));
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
      <h3>Des fiches déjà faites</h3><label class="btn block sec">${I.upload}Importer un fichier de fiches<input type="file" accept="application/json,.json,.txt" data-cfile="1" hidden></label><button class="btn block sec" data-act="c-paste">Coller les fiches d'une IA</button>
      ${cl ? `<div class="field"><label for="g-lang">Langue de l'instructeur, si Tako se trompe</label><select class="input" id="g-lang" data-glang="1">${[["en-US", "Anglais"], ["fr-FR", "Français"], ["pt-BR", "Portugais"], ["es-ES", "Espagnol"], ["zh-CN", "Chinois"], ["ja-JP", "Japonais"], ["ru-RU", "Russe"]].map(([v, l]) => `<option value="${v}"${gLang() === v ? " selected" : ""}>${l}</option>`).join("")}</select></div>` : ""}
      <h3>Le faire toi-même, avec Gemini</h3><p class="small">Tako te donne un texte à copier dans l'app Gemini, et tu recolles sa réponse. Plus long, et moins juste.</p><button class="btn block sec" data-act="yt-add">Passer par Gemini</button></div></details></div>`);
  const i = $("#g-url"); i.addEventListener("input", ajVoit); if (txt) { i.value = txt; ajVoit(); }
  if (bibOn() && !bibState.list) ajBibSait();
}
/* « J'ai une invitation » : le même champ, pour elle seule. Le bouton « Coller » suffit : une invitation reconnue est acceptée aussitôt */
function ajInvSheet(){
  openSheet(`<h2>Colle l'invitation</h2><p class="aj-p">Copie le message ${esc(ajDe())} en entier, puis touche Coller. C'est à faire une seule fois.</p><div class="aj">
    <div class="aj-f"><input class="input" id="g-url" type="text" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" aria-label="Invitation" placeholder="Invitation"><button class="btn sm sec" data-act="aj-coller">Coller</button></div>
    <div id="aj-v" role="status"></div><button class="btn block cta" id="aj-go" data-act="g-lien">Accepter l'invitation</button>
    <p class="small g-fst" id="g-fst" role="status" hidden></p></div>`);
  $("#g-url").dataset.inv = 1; $("#g-url").addEventListener("input", ajVoit);
}
/* Sous le champ : la vidéo reconnue, et ce que le bouton va faire */
function ajVoit(){
  const i = $("#g-url"), box = $("#aj-v"), go = $("#aj-go"), st = $("#g-fst"); if (!i || !box || !go) return; if (st) st.hidden = true;
  const L = ajLit(i.value), vid = L.k === "yt" || L.k === "pl", x = vid ? AJ.vu[L.yt || "pl:" + L.pl] : null, m = ajMien(L), b = !m && L.k === "yt" ? ajBib(L.yt) : null; gPlVoir(); if ($("#aj-h")) $("#aj-h").hidden = L.k !== "vide";
  const dit = x?.ko ? `YouTube ne trouve pas cette ${L.k === "pl" ? "liste" : "vidéo"} . Vérifie le lien : elle est peut-être privée.` : m ? "Il est déjà dans ton Dojo." : b ? `Ce cours existe déjà${b.by ? `, fait par ${b.by}` : ""} : ${pl(b.nf, "fiche")}.` : "";
  const h = vid ? `<div class="aj-vid">${L.yt ? ajMini(L.yt) : `<span class="aj-l">${I.fiche}</span>`}<span><b>${esc(x?.n || (L.k === "pl" && !L.yt ? "Liste YouTube" : "Vidéo YouTube"))}</b>${x?.a ? `<small>${esc(x.a)}</small>` : ""}${dit ? `<em>${esc(dit)}</em>` : ""}</span></div>`
    : L.k === "inv" ? `<p class="aj-ok">${I.check}<span>${L.c.sync ? "C'est bien ton lien." : L.c.de ? `C'est l'invitation ${esc(ajD(L.c.de))}.` : "C'est bien une invitation."}</span></p>` : L.k === "fiches" || L.k === "bib" ? `<p class="aj-ok">${I.check}<span>${L.k === "bib" ? "Une Bibliothèque partagée." : "Des fiches déjà faites."}</span></p>` : L.k === "vide" ? "" : `<p class="aj-ko">${esc(ajNon(L))}</p>`;
  if (box._h !== h) { box._h = h; box.innerHTML = h; frTypo(box); }
  go.textContent = L.c?.sync || i.dataset.inv === "moi" && L.k === "vide" ? "Brancher" : L.k === "inv" ? "Accepter l'invitation" : L.k === "bib" ? "Ouvrir la Bibliothèque" : L.k === "fiches" ? "Voir ces fiches" : m ? "Ouvrir le cours" : b ? "Prendre ce cours" : i.dataset.inv && L.k === "vide" ? "Accepter l'invitation" : "Faire le cours";
  if (vid && !x) ajTitre(L).then(z => { if (z && $("#g-url") === i) ajVoit(); });
  if (vid && L.yt && !ajVoit.bib) { ajVoit.bib = ajBibSait().then(() => { if ($("#g-url") === i) ajVoit(); }); }
}
async function ajColler(){
  const i = $("#g-url"); if (!i) return; let t = null; try { t = await navigator.clipboard.readText(); } catch {}
  if (t == null) { i.focus(); return ajSay("Garde le doigt dans le champ, puis touche « Coller »."); }
  if (!t.trim()) return ajSay(i.dataset.inv ? "Rien n'est copié pour l'instant. Garde le doigt sur le message, puis touche Copier." : "Rien n'est copié pour l'instant. Dans YouTube, touche Partager, puis Copier le lien.", true); i.value = t.trim(); ajVoit(); hap("tap"); if (i.dataset.inv && ajLit(i.value).k === "inv") ajAccepte(ajLit(i.value).c);
}
function ajSay(m, bad){ const b = $("#g-fst"); if (b?.isConnected) { b.hidden = !m; b.textContent = m || ""; b.classList.toggle("bad", !!bad); frTypo(b); } else if (m) toast(m); }
/* Le bouton : tout ce qui n'est pas une vidéo à analyser est réglé ici. Renvoie la vidéo quand il faut l'analyser (gLien, atelier.js) */
function ajAvant(txt){
  const L = ajLit(txt);
  if (L.k === "inv") { ajAccepte(L.c); return null; }
  if (L.k === "bib") { closeSheet(); bibJoin(txt); return null; }
  if (L.k === "fiches") { const e = courseOpen(txt); if (e) ajSay(e, true); return null; }
  if (L.k !== "yt" && L.k !== "pl") { ajSay(ajNon(L), true); return null; }
  /* YouTube ne la trouve pas : on le dit une fois. Un second toucher l'envoie quand même (YouTube se trompe parfois sur une vidéo non répertoriée) */
  { const id = L.yt || "pl:" + L.pl; if (AJ.vu[id]?.ko && AJ.force !== id) { AJ.force = id; ajSay("YouTube ne trouve pas cette vidéo. Vérifie le lien, ou enregistre-la et choisis-la ici. Touche encore pour essayer quand même.", true); return null; } }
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

/* ---------- L'invitation ----------
   Celui qui a la clé l'envoie en un message ; l'ami colle ce message au même endroit que ses liens, et c'est branché.
   Elle porte la clé : l'écran le dit à celui qui l'envoie. « a » : c'est l'IA de l'ami qui écrira ses fiches (2.103), sinon le Claude du dépôt. */
/* 4.11 : un seul message, pour celui qui a déjà Tako comme pour celui qui ne l'a pas : la page ouverte le guide */
const iaInv = () => P().invQui !== "claude";
const ajMsg = ia => `Voici ton invitation Tako : tu lui donnes une vidéo de grappling, il en fait un cours. Tout est déjà branché.\n\nOuvre ce lien sur ton téléphone, il te guide. Garde-le pour toi.\n\n${clLink(ia)}`;
function ajInvite(){
  /* 4.10.1 : sans sa clé sur cet appareil, le même bouton copiait en silence le lien de l'app, et il croyait envoyer l'invitation */
  if (!clOn() || ajInv()) return openSheet(`<h2>Inviter un ami</h2><p class="aj-p">Envoie-lui Tako : il aura l'app et les cours de la Bibliothèque.</p><div class="aj">
    <button class="btn block cta" data-act="app-share">${I.share}Envoyer Tako</button>
    <h3 class="aj-t3">Pour que ses vidéos deviennent des cours</h3>
    <p class="small">Il lui faut aussi l'invitation de celui qui fait les cours${ajQui() ? ` (${esc(ajQui())})` : ""}. C'est toi ? ${PC() ? "Elle part de ton téléphone, là où tu ajoutes tes cours : ouvre Tako dessus, Profil, Inviter un ami." : "Elle part de l'appareil où tu ajoutes tes cours, pas de ce téléphone."}</p>
    <button class="btn block sec" data-act="aj-moi">C'est moi : brancher ${ICI()}</button></div>`);
  /* 4.12 : « mes amis vont soit utiliser GPT version free, soit Gemini via clé API dans l'app » : leur IA, sauf s'il choisit de prêter la sienne */
  const ia = iaInv();
  openSheet(`<h2>Inviter un ami</h2><p class="aj-p">Il ouvre ton message, et son Tako est prêt : ses vidéos deviennent des cours.</p><div class="aj">
    <div class="field"><label>Qui écrit ses fiches ?</label>${seg("aj-qui", ia ? "ia" : "", [["ia", "Son IA"], ["", "Ton Claude"]])}</div>
    <p class="small">${ia ? "Il choisit Gemini, qui fait tout seul avec une clé gratuite, ou ChatGPT, en copiant des messages. Ton abonnement Claude ne sert pas." : "Il n'a rien d'autre à faire. Chaque cours prend un peu de ton abonnement Claude."}</p>
    <button class="btn block cta" data-act="aj-inviter">${I.share}Envoyer l'invitation</button>
    <p class="small">Elle contient ta clé GitHub : avec elle, on peut lire et modifier ce dépôt, tes sauvegardes comprises. Envoie-la en privé, à quelqu'un de confiance.</p></div>`);
}
/* Brancher un autre de ses appareils pour inviter depuis là : son lien à lui (celui de « Sauvegardes GitHub »), collé ici */
function ajMoi(){
  openSheet(`<h2>Brancher ${ICI()}</h2><p class="aj-p">Il te faut ton lien, pris sur l'appareil où tu ajoutes tes cours.</p>
    <ol class="ca-steps"><li><b>Là-bas : Profil, Avancé, Sauvegardes GitHub</b></li><li><b>Sur un autre appareil, puis Copier le lien</b><span>Envoie-le-toi, par mail ou par message</span></li><li><b>Colle-le ici</b></li></ol><div class="aj">
    <div class="aj-f"><input class="input" id="g-url" type="text" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" aria-label="Ton lien" placeholder="Ton lien"><button class="btn sm sec" data-act="aj-coller">Coller</button></div>
    <div id="aj-v" role="status"></div><button class="btn block cta" id="aj-go" data-act="g-lien">Brancher</button>
    <p class="small g-fst" id="g-fst" role="status" hidden></p></div>`);
  $("#g-url").dataset.inv = "moi"; $("#g-url").addEventListener("input", ajVoit);
}
/* Une analyse arrêtée faute de clé (réinstallation, invitation périmée) repart avec la nouvelle */
const ajReprend = () => { gState.err = null; gState.wait = null; gState.rn = 0; gRun(); render(); };
/* La ligne « Inviter un ami », dans le Profil et la Bibliothèque : celui qui a la clé donne ses cours, les autres donnent l'app */
const ajInvLigne = () => clOn() && !ajInv() ? `<div class="list" style="margin-top:18px">${ajInvRow()}</div>` : "";
const ajInvRow = () => pfRow(I.share, "Inviter un ami", clOn() && !ajInv() ? "Ses vidéos deviennent des cours, toutes seules" : "Lui envoyer Tako", 'data-act="aj-invite"');
async function ajAccepte(c){
  if (c.sync) { if ($("#g-url")?.dataset.inv !== "moi") return bkUse(c); const {sync, ...k} = c; clSet(k); hap("done"); return ajInvite(); }
  const avant = clCfg(); if (avant.token === c.token && !ajInv()) return ajSay("C'est ta propre invitation : envoie-la à un ami.");
  ajSay("Un instant…"); clSet({...c, inv:true}); clState.msg = ""; clState.list = null; bibState.can = null; bibState.werr = null;
  /* sans réseau, on la garde : elle servira au prochain cours */
  try { await ghApi(""); } catch (e) { if (e.code === "ghkey") { clSet(avant.token ? avant : null); return ajSay(`Cette invitation ne marche plus : demande-en une nouvelle${c.de ? ` à ${c.de}` : ""}.`, true); } }
  hap("done"); const f = AJ.fichier, z = AJ.suite || (P().attend || []).at(-1); AJ.fichier = null; AJ.suite = null;
  if (gJob() && (gState.err || gState.wait)) { closeSheet(true); go("ecole", "analyse"); return ajReprend(); }
  if (f) { closeSheet(true); return gNewFile(f); }
  if (z?.yt) { closeSheet(true); return ajLance(z); }
  if (z?.pl) return courseAddSheet(plUrl(z.pl));
  if (state.onb) { closeSheet(true); return toast("Invitation acceptée : tes vidéos deviendront des cours."); }
  if (c.ami && !iaMode()) return iaChoix("C'est branché");
  openSheet(`<h2>C'est branché</h2><p class="aj-p">${c.ami ? `Donne une vidéo à Tako : il l'écoute, puis ${iaNom()} écrit les fiches.` : "Donne une vidéo à Tako, il en fait un cours. Une demi-heure en général, même l'app fermée."}</p><div class="aj"><button class="btn block cta" data-act="c-add">Ajouter un cours</button></div>`);
}
/* Une vidéo mise de côté faute de clé : elle part maintenant */
async function ajLance(z){
  await ajBibSait().catch(() => {}); P().attend = (P().attend || []).filter(q => q.yt !== z.yt); persist(); const b = ajBib(z.yt); if (b) return bibTake(b.id, true);
  const e = gAdd({lien:1, yt:z.yt, fid:"yt-" + z.yt, name:z.n || "", at:Date.now(), lang:gLang(), gh:1}); if (e) toast(e);
}
/* 4.11 : l'icône arrive avec l'invitation. Refusée ou rendue, elle ne revient pas au lancement suivant (kuzushi.clenon : son empreinte) */
const ajEmp = t => { let h = 5381; for (const x of String(t || "")) h = (h * 33 ^ x.charCodeAt(0)) >>> 0; return String(h); };
const ajNonMerci = t => { try { localStorage.setItem("kuzushi.clenon", ajEmp(t)); } catch {} };
function ajIcone(c){
  let non = ""; try { non = localStorage.getItem("kuzushi.clenon"); } catch {} if (clOn() || non === ajEmp(c.token)) return;
  clSet({...c, inv:true}); if (state.onb || state.tab === "ecole") render();
  ghApi("").catch(e => { if (e.code !== "ghkey" || clCfg().token !== c.token) return; clSet(null); ajNonMerci(c.token); toast(`L'invitation${c.de ? ` ${ajD(c.de)}` : ""} ne marche plus : demande-en une nouvelle.`, null, null, 7000); if (state.onb || state.tab === "ecole") render(); });
}
/* L'invitation ouverte dans Safari, sur iPhone. Pas encore l'icône : il la pose, et elle s'ouvre déjà branchée. Déjà l'icône : elle a ses propres
   données, il faut coller l'invitation dedans, une seule fois. Une question, puis une seule chose à faire. */
function ajSafari(c, url){
  AJ.lien = {c, url}; if (state.onb) render();
  setTimeout(() => openSheet(`<h2>${c.de ? `L'invitation ${esc(ajD(c.de))}` : "Ton invitation"}</h2><p class="aj-p">Avec elle, tes vidéos deviennent des cours. Tu as déjà Tako sur ton écran d'accueil ?</p><div class="aj">
    <button class="btn block cta" data-act="aj-pose">Pas encore</button><button class="btn block sec" data-act="aj-deja">Oui, j'ai déjà Tako</button></div>`), 400);
}
function ajPose(){
  if (state.onb) { state.onb.step = 0; delete state.onb.web; closeSheet(); render(); return toTop(); }
  openSheet(`<h2>Pose l'icône</h2><p class="aj-p">Tout est déjà branché dedans : rien à coller.</p>
    <ol class="ca-steps"><li><b>Touche Partager</b><span>en bas de Safari, ou dans son menu •••</span></li><li><b>Choisis « Sur l'écran d'accueil »</b><span>puis Ajouter</span></li><li><b>Ouvre Tako depuis son icône</b></li></ol><div class="aj"><button class="btn block sec" data-act="aj-ici">Rester dans Safari</button></div>`);
}
/* Le presse-papier s'écrit pendant le toucher, sinon l'iPhone refuse */
function ajDeja(){
  const url = AJ.lien?.url || "", dit = ok => openSheet(`<h2>${ok ? "C'est copié" : "Copie ce lien"}</h2>${ok ? "" : `<textarea readonly class="aj-t">${esc(url)}</textarea>`}
    <ol class="ca-steps"><li><b>Ouvre Tako depuis son icône</b></li><li><b>Dans le Dojo, touche + en haut</b></li><li><b>Touche Coller</b><span>C'est fini, tu n'auras plus à le refaire</span></li></ol>`);
  try { navigator.clipboard.writeText(url).then(() => dit(true), () => dit(false)); } catch { dit(false); }
}
/* Il reste dans Safari : l'invitation sert ici, et quitte l'adresse */
function ajIci(){ const c = AJ.lien?.c; AJ.lien = null; history.replaceState(null, "", location.pathname + location.search); if (c) { closeSheet(true); ajAccepte(c); } }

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
