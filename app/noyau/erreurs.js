/* Tako · noyau/erreurs.js
   Les pannes : notées sur l'appareil, jamais envoyées, et dites en clair.
   Une panne ne doit ni se taire ni tout emporter (6.0). Chaque erreur est gardée sur l'appareil (les trente dernières, jamais envoyées), avec
   l'écran et la version : Profil › À propos les montre et sait les copier, pour que le défaut se retrouve au lieu de se deviner. */
"use strict";
const ERR_K = "kuzushi.pannes", ERR_MAX = 30;
const pannes = () => { try { const L = JSON.parse(localStorage.getItem(ERR_K) || "[]"); return Array.isArray(L) ? L : []; } catch { return []; } };
/* Sur le téléphone, les fichiers d'un dossier sont mis bout à bout (sw.js) : « app/tout/pages-jour.js:812 » redevient « app/pages/jour/bilan.js:36 » */
const panneLigne = (m, k, n) => { const L = window.TAKO_LIGNES?.[k]?.filter(([d]) => d <= +n).pop(); return L ? `${L[1]}:${+n - L[0] + 1}` : m; };
/* ou : ce que Tako faisait. La même panne au même endroit ne prend qu'une ligne, avec son nombre */
function panneNote(e, ou){
  try { const m = String(e?.message || e || "?").slice(0, 240), p = String(e?.stack || "").split("\n").slice(1, 5).map(l => l.trim().replace(/^at /, "").replace(/https?:\/\/[^\s)]*?\/(app\/|[\w.-]+\.js)/g, "$1").replace(/\?v=[\d.]+/g, "").replace(/(app\/tout\/[\w-]+\.js):(\d+)/g, panneLigne)).join(" ‹ ").slice(0, 500), L = pannes(), d = L.find(x => x.m === m && x.ou === ou && x.v === VERSION);
    if (d) { d.n = (d.n || 1) + 1; d.at = Date.now(); } else L.unshift({m, ou, p, v:VERSION, at:Date.now(), n:1}); localStorage.setItem(ERR_K, JSON.stringify(L.slice(0, ERR_MAX))); } catch {}
}
/* Noter, et laisser quand même l'erreur remonter : la console et les essais la voient */
function erreur(e, ou){ panneNote(e, ou); erreur.vue = e; if (typeof reportError === "function") reportError(e); else setTimeout(() => { throw e; }); }
addEventListener("error", ev => { if (ev.error && ev.error !== erreur.vue) panneNote(ev.error, "app"); });
addEventListener("unhandledrejection", ev => { const e = ev.reason; if (e && !/AbortError|NetworkError|Load failed|Failed to fetch/.test(e.name + " " + e.message)) panneNote(e, "attente"); });
