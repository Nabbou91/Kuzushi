/* Tako · pages/dojo/invitation.js
   Inviter un ami, et recevoir une invitation : un seul lien. */
"use strict";
const clUse = c => ajAccepte(c);
function clLinkUse(){
  const txt = $("#cl-link")?.value || "", fc = bgPrivCode(txt); if (fc) return void bgPrivUnlock(fc);
  const c = clParse(txt); if (!c) return toast("Ce n'est pas un lien d'invitation pour les fiches (il contient « #cle= »).");
  if (c.sync) return void bkUse(c);
  clUse(c);
}
/* 4.11 : ouverte par son icône, l'app reçoit l'invitation que l'icône porte (index.html), à chaque lancement : elle ne sert que s'il n'y a pas
   encore de clé, et sans rien dire. Dans Safari, l'adresse garde l'invitation : c'est elle que l'icône prendra. */
function clHash(){
  const c = clParse(location.hash); if (!c) return;
  const url = location.href, ote = () => history.replaceState(null, "", location.pathname + location.search);
  /* 2.122.1 : le lien « Sauvegardes GitHub » branche la clé et ouvre la liste des sauvegardes */
  if (c.sync) { ote(); return void bkUse(c); }
  if (obSafari()) return ajSafari(c, url);
  ote(); if (/iP(hone|ad|od)/.test(navigator.userAgent) && standalone()) return ajIcone(c);
  setTimeout(() => ajAccepte(c), 500);
}
addEventListener("load", clHash);
/* L'invitation touchée alors que Tako est déjà ouvert dans un onglet : la page repart, pour que l'icône la prenne aussi */
addEventListener("hashchange", () => { if (CL_RE.test(location.hash)) location.reload(); });
/* « J'ai une invitation » : le même champ, pour elle seule. Le bouton « Coller » suffit : une invitation reconnue est acceptée aussitôt */
function ajInvSheet(){
  openSheet(`<h2>Colle l'invitation</h2><p class="aj-p">Copie le message ${esc(ajDe())} en entier, puis touche Coller. C'est à faire une seule fois.</p><div class="aj">
    <div class="aj-f"><input class="input" id="g-url" type="text" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" aria-label="Invitation" placeholder="Invitation"><button class="btn sm sec" data-act="aj-coller">Coller</button></div>
    <div id="aj-v" role="status"></div><button class="btn block cta" id="aj-go" data-act="g-lien">Accepter l'invitation</button>
    <p class="small g-fst" id="g-fst" role="status" hidden></p></div>`);
  $("#g-url").dataset.inv = 1; $("#g-url").addEventListener("input", ajVoit);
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
    <div class="field"><label>Qui écrit ses fiches ?</label>${seg("aj-qui", ia ? "ia" : "", [["ia", "Son Gemini"], ["", "Ton Claude"]])}</div>
    <p class="small">${ia ? "Gemini écrit ses fiches, avec sa clé gratuite : Tako l'accompagne pour la mettre. Ton abonnement Claude ne sert pas." : "Il n'a rien d'autre à faire. Chaque cours prend un peu de ton abonnement Claude."}</p>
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
  const avant = clCfg(); if (avant.token === c.token && !ajInv()) return feuilleDit("C'est ta propre invitation : envoie-la à un ami.");
  feuilleDit("Un instant…"); clSet({...c, inv:true}); clState.msg = ""; clState.list = null; bibState.can = null; bibState.werr = null;
  /* sans réseau, on la garde : elle servira au prochain cours */
  try { await ghApi(""); } catch (e) { if (e.code === "ghkey") { clSet(avant.token ? avant : null); return feuilleDit(`Cette invitation ne marche plus : demande-en une nouvelle${c.de ? ` à ${c.de}` : ""}.`, true); } }
  hap("done"); const f = AJ.fichier, z = AJ.suite || (P().attend || []).at(-1); AJ.fichier = null; AJ.suite = null;
  if (gJob() && (gState.err || gState.wait)) { closeSheet(true); go("ecole", "analyse"); return ajReprend(); }
  if (f) { closeSheet(true); return gNewFile(f); }
  if (z?.yt) { closeSheet(true); return ajLance(z); }
  if (z?.pl) return courseAddSheet(plUrl(z.pl));
  if (state.onb) { closeSheet(true); return toast("Invitation acceptée : tes vidéos deviendront des cours."); }
  if (c.ami && !iaOn()) { toast("Invitation acceptée. Dernière chose : la clé Gemini."); return iaGuide(0); }
  openSheet(`<h2>C'est branché</h2><p class="aj-p">${c.ami ? `Donne une vidéo à Tako : il l'écoute, puis Gemini écrit les fiches.` : "Donne une vidéo à Tako, il en fait un cours. Une demi-heure en général, même l'app fermée."}</p><div class="aj"><button class="btn block cta" data-act="c-add">Ajouter un cours</button></div>`);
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
bloc("reglages", ajInvRow);
/* la première ouverture : l'invitation du lien, ou celle déjà acceptée sur cet appareil */
quand("invitation", () => AJ.lien?.c || (ajInv() ? clCfg() : undefined));
quand("invitation-prendre", () => { if (AJ.lien) ajIci(); });
offre("trouver", () => ({t:"Inviter un ami", mots:"partager envoyer application cle lien", a:`data-act="aj-invite"`, s:() => "Lui envoyer Tako"}));
