/* Tako · services/prevenir.js
   « Tes fiches sont prêtes » : l'abonnement de cet appareil aux notifications. (Pas « avis.js » : des bloqueurs de pub le coupent.) */
"use strict";
/* ---------- 2. Être prévenu ----------
   Au toucher de « Me prévenir », l'app demande l'accord du téléphone, fabrique une paire de clés rien que pour cet appareil, s'abonne,
   et range l'adresse de notification et les clés dans appareils/<id>.json du dépôt privé. À la fin d'une analyse, l'action GitHub
   (previens.js) envoie un message chiffré pour cet appareil : Apple ou Google le transportent sans pouvoir le lire. Rien n'est déposé
   tant qu'on n'a pas touché « Me prévenir » ; couper retire l'abonnement et le fichier.
   localStorage « kuzushi.avis » = {id, ep, at} : propre à cet appareil, jamais dans une sauvegarde.
   Sur iPhone, les notifications d'une app web n'existent que depuis l'écran d'accueil (iOS 16.4). */
const AVK = "kuzushi.avis", AV = {busy:false, err:""};
const avGet = () => { try { return JSON.parse(localStorage.getItem(AVK) || "null"); } catch { return null; } };
const avSet = o => { try { o ? localStorage.setItem(AVK, JSON.stringify(o)) : localStorage.removeItem(AVK); } catch {} };
const avPeut = () => !NATIVE && "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
/* "" : rien à proposer ici ; "app" : il faut l'ouvrir depuis l'écran d'accueil ; "non" : refusé dans les réglages ; "off" ; "on" */
const avEtat = () => !clOn() || NATIVE ? "" : !avPeut() ? /iP(hone|ad|od)/.test(navigator.userAgent) && !standalone() ? "app" : "" : Notification.permission === "denied" ? "non" : avGet() && Notification.permission === "granted" ? "on" : "off";
const avId = () => avEtat() === "on" ? avGet().id : null;
const AV_NON = () => PC() ? "Les notifications de Tako sont bloquées : touche l'icône à gauche de l'adresse, puis autorise-les." : "Les notifications de Tako sont coupées sur ce téléphone : Réglages › Notifications › Tako.";
const avB64 = b => btoa(String.fromCharCode(...b)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const avPret = () => Promise.race([navigator.serviceWorker.ready, new Promise((_, ko) => setTimeout(() => ko(new Error("Tako n'a pas fini de s'installer. Ferme-le, rouvre-le, puis réessaie.")), window.AVMS || 10000))]);
const avMaj = () => { if ((state.tab === "ecole" && state.sub === "analyse") || (state.tab === "profil" && state.sub === "rappels")) render(); };
async function avAbonne(essai){
  const reg = await avPret(), K = await crypto.subtle.generateKey({name:"ECDSA", namedCurve:"P-256"}, true, ["sign", "verify"]), pub = new Uint8Array(await crypto.subtle.exportKey("raw", K.publicKey)), prv = (await crypto.subtle.exportKey("jwk", K.privateKey)).d;
  await (await reg.pushManager.getSubscription())?.unsubscribe(); /* un abonnement fait avec une autre clé bloquerait le nouveau */
  const s = (await reg.pushManager.subscribe({userVisibleOnly:true, applicationServerKey:pub})).toJSON(), id = avGet()?.id || Array.from(crypto.getRandomValues(new Uint8Array(12)), x => "abcdefghijklmnopqrstuvwxyz0123456789"[x % 36]).join("");
  const J = gJob(), jid = J?.up?.done && J.req?.cl?.st !== "ami" && J.req?.cl?.jid, F = `contents/appareils/${id}.json`, vieux = await ghApi(F, {ok404:true});
  const A = {v:1, nom:bkDev(), app:location.origin + location.pathname.replace(/index\.html$/, ""), ep:s.endpoint, p256dh:s.keys.p256dh, auth:s.keys.auth, pub:avB64(pub), prv, ...(jid ? {pour:[jid]} : {}), at:new Date().toISOString()};
  await ghApi(F, {method:"PUT", body:JSON.stringify({message:`appareil ${A.nom}${essai ? " : essai" : ""}`, content:ghB64(JSON.stringify(A)), ...(vieux?.sha ? {sha:vieux.sha} : {})})});
  avSet({id, ep:s.endpoint, at:Date.now()});
}
async function avOn(){
  if (AV.busy || !avPeut()) return; AV.busy = true; AV.err = "";
  const accord = Notification.requestPermission(); avMaj(); /* tout de suite : l'iPhone n'accepte la question que pendant le toucher */
  try { const r = await accord; if (r === "granted") { await avAbonne(true); toast("C'est branché : une notification d'essai arrive dans la minute.", null, null, 6000); } else if (r !== "denied") AV.err = "Il faut toucher « Autoriser » pour être prévenu."; }
  catch (e) { AV.err = e?.name === "GemErr" || e instanceof GemErr || /install/.test(e?.message || "") ? e.message : `Ça n'a pas marché (${e?.message || "raison inconnue"}). Réessaie.`; }
  AV.busy = false; avMaj();
}
async function avOff(){
  const A = avGet(); avSet(null); AV.err = ""; avMaj(); toast(`Plus de notification sur ${ICI()}.`);
  try { await (await (await avPret()).pushManager.getSubscription())?.unsubscribe(); } catch {}
  try { const f = A && await ghApi(`contents/appareils/${A.id}.json`, {ok404:true}); if (f?.sha) await ghApi(`contents/appareils/${A.id}.json`, {method:"DELETE", body:JSON.stringify({message:`appareil ${bkDev()} retiré`, sha:f.sha})}); } catch {} /* hors ligne : le service de notification répondra « désabonné » */
}
/* À l'ouverture : l'iPhone change parfois l'adresse d'un abonnement, ou l'oublie. L'app le refait alors sans rien demander. */
async function avVerifie(){
  const A = avGet(); if (!A || avEtat() !== "on") return;
  try { const s = await (await avPret()).pushManager.getSubscription(); if (s?.endpoint !== A.ep) await avAbonne(false); } catch {}
}
/* La notification est touchée (…/#pret=<demande>) : le cours s'il est là, sinon l'analyse, qui va chercher les fiches et l'ouvre */
function avOuvre(jid){
  if (!jid || jid === "essai") { go("jour"); return toast("C'est branché : Tako te préviendra comme ça."); }
  const v = VIDEOS.find(v => v.jid === jid); if (v) return go("ecole", "video:" + v.id);
  const J = gJob(); if (J?.req?.cl?.jid === jid) { gState.rn = 0; gState.wait = null; J.req.cl.runChk = 0; gSave(J); go("ecole", "analyse"); return gResume(); }
  go("ecole", null); if (clOn()) annonce("cours-pret", jid);
}
const AV_RE = /#pret=([\w-]+)/;
function avHash(){
  const m = AV_RE.exec(location.hash); if (m) history.replaceState(null, "", location.pathname + location.search);
  /* gardé deux minutes : une mise à jour peut recharger l'app juste après l'ouverture */
  let g = null; try { if (m) sessionStorage.setItem("kz-pret", m[1] + " " + Date.now()); g = (sessionStorage.getItem("kz-pret") || "").split(" "); setTimeout(() => sessionStorage.removeItem("kz-pret"), 20000); } catch {}
  const jid = m?.[1] || (g?.[1] > Date.now() - 120000 ? g[0] : null); if (jid && DB.meta.onboarded) setTimeout(() => avOuvre(jid), 350);
}
addEventListener("load", () => { avHash(); setTimeout(avVerifie, 4000); }); addEventListener("hashchange", () => { if (AV_RE.test(location.hash)) avHash(); });
if ("serviceWorker" in navigator) navigator.serviceWorker.addEventListener?.("message", e => { const m = AV_RE.exec(String(e.data?.avis || "")); if (m) avOuvre(m[1]); });
