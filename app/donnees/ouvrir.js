/* Tako · donnees/ouvrir.js
   Les données se lisent une seule fois, quand toute la couche est prête : DB, puis les cours rangés dans leur base. */
"use strict";
let DB = load();
const MAJ0 = DB.meta.maj || 0; /* l'heure du dernier enregistrement retrouvé au lancement (filet.js) */
/* Au démarrage : on reprend les cours rangés dans IndexedDB (ceux encore dans localStorage, plus récents, l'emportent) */
(function coursesLoad(){ const boot = Array.isArray(DB.prof.courses);
  const done = () => { CS.ready = true; if (Array.isArray(DB.prof.courses)) persist(); };
  try { CDB.get().then(v => {
    if (Array.isArray(v)) { CS.saved = JSON.stringify(v);
      if (!boot) { const mem = DB.prof.courses || []; DB.prof.courses = [...v.filter(x => !mem.some(m => m.id === x.id)), ...mem];
        setTimeout(() => { try { vSync(); render(); } catch {} }, 0); } }
    done(); }).catch(() => { CS.off = true; done(); }); } catch { CS.off = true; done(); }
})();
quand("cache", flush, 10); /* iOS peut fermer l'app à tout moment : rien n'attend */
jeu(); /* le jeu ouvert existe toujours : le lire ne change plus rien aux données */
hiEcart(); /* d'où l'on part : ce qui changera ensuite se verra (historique.js) */
