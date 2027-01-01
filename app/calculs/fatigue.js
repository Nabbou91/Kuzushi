/* Tako · calculs/fatigue.js
   Ce qui reste dans chaque muscle après tes séances. */
"use strict";
/* ---------- Ce que tes séances ont laissé dans chaque muscle ----------
   Une estimation, dite comme telle : une série près de l'échec compte plus qu'une série facile, un muscle qui aide compte pour moitié
   (exMus, donnees/muscles.js), la fatigue s'efface de moitié en un jour environ. Dix séries dures demandent donc trois jours, quatre ou cinq en demandent
   deux. Repères : après 8 séries de 10, la force n'est pas toute revenue à 72 h (Bartolomei 2017) ; trois séries jusqu'à l'échec retardent la
   récupération de 24 à 48 h (Morán-Navarro 2017). Ce qu'une heure de tapis laisse dans chaque muscle (CO_TAPIS) n'a pas d'étude : c'est à l'œil. */
const CO_TAU = 1.5, CO_SEUIL = [1.8, 4.2], CO_VU = 8;
const CO_RIR = r => r == null ? 1 : clamp(1.3 - .15 * r, .6, 1.3), coReste = n => Math.exp(-Math.max(0, n - .4) / CO_TAU);
const CO_TAPIS = {biceps:2, dos:1.5, cou:1.5, adduct:1.5, fessiers:1, cuisses:1, ischios:1, epaules:1, pecs:.5, triceps:.5}, CO_CARDIO = {cuisses:2, fessiers:1, ischios:1, adduct:.5};
function coLog(l){
  const s = SL(l), o = {}, add = (m, v) => { o[m] = (o[m] || 0) + v; }; if (!s) return o;
  if (s.type === "salle") Object.keys(l.sets || {}).forEach(k => { const ex = s.ex?.find(e => e.k === k) || l.swap && Object.values(l.swap).find(e => e.k === k) || {k, g:catEx(k)?.g}, q = doneSets(l, {k}).reduce((a, x) => a + CO_RIR(num(x.rir)), 0); if (q) Object.entries(exMus(ex)).forEach(([m, w]) => add(m, w * q)); });
  else { const T = s.type === "combat" ? CO_TAPIS : s.type === "cardio" ? CO_CARDIO : null, min = T ? logMin(l) : 0; if (min) Object.entries(T).forEach(([m, w]) => add(m, w * min / 60 * (num(l.rpe) || RPE_DEF(s)) / 6.5)); }
  return o;
}
/* Chaque muscle aujourd'hui : etat 0 en forme, 1 un peu de fatigue, 2 encore de la fatigue ; dans : combien de jours avant qu'elle parte ; par : la séance qui a le plus compté */
function coMuscles(d = today()){
  const L = allLogs().filter(l => l.date <= d && l.date > addDays(d, -CO_VU)).map(l => ({l, n:dayDiff(d, l.date), o:coLog(l)}));
  return MUSC.map(([k, n]) => { const X = L.filter(z => z.o[k] > .2), v = j => X.reduce((a, z) => a + z.o[k] * coReste(z.n + j), 0), f = v(0); let dans = 0; while (dans < 7 && v(dans) >= CO_SEUIL[0]) dans++;
    const par = X.slice().sort((a, b) => b.o[k] * coReste(b.n) - a.o[k] * coReste(a.n))[0]; return {k, n, f, etat:f >= CO_SEUIL[1] ? 2 : f >= CO_SEUIL[0] ? 1 : 0, dans, par:par ? {l:par.l, n:par.n, q:par.o[k]} : null}; });
}
const coQuand = n => n <= 0 ? "aujourd'hui" : n === 1 ? "demain" : DAYN[pd(addDays(today(), n)).getDay()].toLowerCase(), coHier = n => n <= 0 ? "aujourd'hui" : n === 1 ? "hier" : DAYN[pd(addDays(today(), -n)).getDay()].toLowerCase();
