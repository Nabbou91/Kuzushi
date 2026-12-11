// Aide pour les tests : les demandes de l'écoute 2.56 (mot à mot, traduction et tri à part, images à part)
const isListen = t => /Tu fais la transcription mot à mot/.test(t);
const isTrad = t => /^Voici, phrase par phrase, ce que dit un instructeur/.test(t);
const isLook = t => /^Tu observes les images/.test(t);
/* Réponse de traduction : fr et ens tirés d'une table (texte d'origine → {fr, ens}) */
function trad(txt, table){ const rows = txt.split('Phrases :\n')[1].split('\n').filter(Boolean);
  return {l:rows.map(r => { const m = /^(\d+) \[(-?\d+)\] (.*)$/.exec(r); const f = table(m[3], +m[2]) || {}; return {i:+m[1], fr:f.fr || m[3], ens:f.ens !== false}; })}; }
/* Table tirée de lignes {s, dit, fr, ens} */
const tableOf = (...L) => { const M = new Map(); L.flat().forEach(l => { if (!M.has(l.dit)) M.set(l.dit, l); }); return dit => M.get(dit); };
module.exports = {isListen, isTrad, isLook, trad, tableOf};
