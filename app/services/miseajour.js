/* Tako · services/miseajour.js
   Le service worker : hors ligne, et passer à une nouvelle version sans couper ce que tu fais. */
"use strict";
const UPD = {reg:null, w:null, at:0};
/* 2.123.2 : une mise à jour prête s'applique au prochain changement d'écran, si rien n'est en cours (séance, minuteur, vidéo
   d'une fiche, feuille ouverte, saisie) ; l'app se recharge directement sur l'écran demandé. */
function updSafe(){ const a = document.activeElement;
  return !annonce("occupe") && !document.body.classList.contains("studying") && !$("#scrim") && !(a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)); }
function updGo(tab, sub){ if (!UPD.w || !updSafe()) return false;
  try { flush(); sessionStorage.setItem("kz-after", JSON.stringify({tab, sub, at:Date.now()})); } catch {}
  UPD.w.postMessage("skip"); setTimeout(() => location.reload(), 2500); return true; }
function updAfter(){ let o = null; try { o = JSON.parse(sessionStorage.getItem("kz-after") || "null"); sessionStorage.removeItem("kz-after"); } catch {}
  return o && Date.now() - o.at < 60000 ? o : null; }
function checkUpdate(){ if (UPD.w) { UPD.w.postMessage("skip"); return; } if (!UPD.reg) { toast("Mises à jour indisponibles ici."); return; } toast("Recherche d'une mise à jour…"); UPD.at = Date.now();
  UPD.reg.update().then(() => setTimeout(() => { if (!UPD.w && !UPD.reg.installing) toast(`Tu as la dernière version (${VERSION}).`); }, 2500)).catch(() => toast("Pas de réseau : réessaie plus tard.")); }
function registerSW(){
  if (!("serviceWorker" in navigator)) return;
  navigator.serviceWorker.register("sw.js").then(reg => {
    /* iOS garde l'app ouverte en arrière-plan des jours entiers : on cherche aussi une mise à jour à chaque retour dans l'app,
       et l'avis reste affiché tant qu'on ne l'a pas touché. */
    /* 2.122.2 : la mise à jour se fait sans rien demander. Juste après l'ouverture, ou quand on quitte l'app, elle s'applique
       aussitôt ; en pleine utilisation, un seul avis, et elle s'applique la prochaine fois qu'on quitte l'app.
       Après une mise en ligne, le serveur de GitHub peut encore donner quelques minutes l'ancien sw.js : une version qui n'est pas
       plus récente que celle-ci est ignorée (avant, l'app proposait de « recharger » vers l'ancienne, puis la nouvelle…). */
    const verOf = w => new Promise(ok => { try { const ch = new MessageChannel(); ch.port1.onmessage = e => ok(String(e.data || "")); w.postMessage("ver", [ch.port2]); setTimeout(() => ok(""), 3000); } catch { ok(""); } });
    const newer = (a, b) => { const x = a.split(".").map(Number), y = b.split(".").map(Number); for (let i = 0; i < 3; i++) if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) > (y[i] || 0); return false; };
    const prompt = async w => { if (!w || UPD.w === w) return; const v = await verOf(w);
      if (v && !newer(v, VERSION)) return;
      UPD.w = w;
      /* 2.123.2 : plus aucun avis. En pleine utilisation, elle s'installe au prochain changement d'écran (updGo), à l'écran demandé */
      if (document.hidden || performance.now() < 15000) { w.postMessage("skip"); return; }
      if (state.tab === "profil") render(); };
    UPD.reg = reg;
    if (reg.waiting && navigator.serviceWorker.controller) prompt(reg.waiting);
    reg.addEventListener("updatefound", () => { const w = reg.installing; w?.addEventListener("statechange", () => { if (w.state === "installed" && navigator.serviceWorker.controller) prompt(w); }); });
    setInterval(() => reg.update().catch(() => {}), 60 * 60 * 1000);
    document.addEventListener("visibilitychange", () => { if (document.hidden) { if (UPD.w) UPD.w.postMessage("skip"); return; } if (Date.now() - (UPD.at || 0) > 120000) { UPD.at = Date.now(); reg.update().catch(() => {}); } });
  }).catch(() => {});
  /* Premier lancement : le service worker prend la main sur une page déjà à jour, inutile de la recharger (plus de clignotement).
     Ensuite, chaque changement (nouvelle version acceptée) recharge une fois. */
  let reloaded = false, ctrl = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.addEventListener("controllerchange", () => { if (!ctrl) { ctrl = true; return; } if (!reloaded) { reloaded = true; location.reload(); } });
}
