/* Tako · noyau/bases.js
   Ouvrir une base du téléphone (IndexedDB) et s'en servir, même quand iOS a coupé la connexion pendant que l'app dormait. */
"use strict";
/* 2.64 : les cours (P().courses, 40 à 80 Ko chacun) ne tiennent pas longtemps dans localStorage (environ 5 Mo pour tout) :
   ils vivent dans IndexedDB (base « kuzushi-cours »). En mémoire rien ne change, P().courses reste un tableau.
   Prudence : ils ne quittent localStorage qu'une fois la copie IndexedDB confirmée ; si IndexedDB ne marche pas, ils y restent. */
/* iOS coupe parfois la connexion à une base quand l'app dort : tout échouait alors jusqu'à la prochaine ouverture (4.14). La base o se
   rouvre quand sa connexion se ferme, et une opération qui trouve porte close recommence une fois. */
const idbOuvre = (o, nom, v, neuf) => o.p ||= new Promise((ok, ko) => { try { const r = indexedDB.open(nom, v); r.onupgradeneeded = () => neuf(r.result); r.onsuccess = () => { r.result.onclose = () => { o.p = null; }; ok(r.result); }; r.onerror = () => { o.p = null; ko(r.error); }; } catch (e) { o.p = null; ko(e); } });
const idbFait = async (o, f) => { try { return await f(await o.open()); } catch (e) { if (!/InvalidState|UnknownError|AbortError/.test(e?.name || "")) throw e; o.p = null; return f(await o.open()); } };
