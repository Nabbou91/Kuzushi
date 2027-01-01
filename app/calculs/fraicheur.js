/* Tako · calculs/fraicheur.js
   La fraîcheur sur dix : les matins passés, aujourd'hui, les jours qui viennent. */
"use strict";
/* ---------- La fraîcheur, sur 10 ----------
   Chaque séance pèse ses minutes fois son effort (logLoad, carnet.js) et s'efface en quelques jours. On compare ce qu'il en reste le matin à
   tes quatre dernières semaines : 7 un matin ordinaire, 9 après du repos, 4 après trois jours très durs. Ce que Tako sait d'aujourd'hui
   (une nuit courte, des séries plus dures, une douleur) enlève des points, de moins en moins les jours suivants. C'est une estimation. */
const ET_TAU = 2.2, ET_PASSE = 13, ET_SUITE = 6, etReste = n => Math.exp(-Math.max(0, n - .4) / ET_TAU), etNote = z => 10 / (1 + (z / 1.35) ** 2.2);
const ET_SIG = {sommeil:w => w, forme:w => w, stress:() => .5, serie:() => 1, repos:() => .5, corps:w => .5 * w, fond:() => 1, perf:() => 1, montre:() => 1};
/* Le cercle ne contredit jamais le titre : « Allège » ne s'écrit pas à côté d'un cercle plein */
const ET_BORNE = {pousse:[8, 10], tiens:[4.6, 10], allege:[2.6, 4.4], recup:[1, 2.4]};
/* Ce que pèse une séance prévue : comme les cinq dernières fois, sinon sa durée et son effort habituel */
const etPrevu = (s, logs) => { const L = logs.filter(l => l.kind === s.id && logMin(l)).sort((a, b) => a.date < b.date ? 1 : -1).slice(0, 5).map(logLoad); return L.length ? ygAvg(L) : (num(s.dur) || 60) * RPE_DEF(s); };
/* Les jours, d'il y a deux semaines à dans six jours : {i, d, f : la fraîcheur du matin, fait : les séances faites, plan : celles qui restent} */
function etJours(st = ygState()){
  const t = today(), logs = allLogs(), m = loadsByDay(), U = {}, E = {}, FA = {}, PL = {}, k0 = Object.keys(m).sort()[0]; if (!st.etat || !k0) return [];
  logs.forEach(l => { if (l.date <= t && l.date >= addDays(t, -ET_PASSE) && logMin(l)) (FA[l.date] ||= []).push(SL(l)); });
  for (let i = -46; i <= ET_SUITE; i++) { const d = addDays(t, i), z = m[d], P_ = i < 0 ? [] : sessOn(d).filter(s => s.type !== "mobilite" && !(i === 0 && sessDone(s, t))); PL[i] = P_; U[i] = (z ? z.salle + z.combat + z.cardio : 0) + P_.reduce((a, s) => a + (E[s.id] ??= etPrevu(s, logs)), 0); }
  const F = i => { let f = 0; for (let n = 1; n <= 14; n++) f += (U[i - n] || 0) * etReste(n); return f; }, N = []; for (let i = -27; i <= 0; i++) if (dayDiff(addDays(t, i), k0) >= 5) N.push(F(i));
  if (N.length < 7) return []; /* pas encore de quoi comparer : aucun chiffre plutôt qu'un chiffre inventé */
  const norm = ygAvg(N), mal = st.sig.S.concat(st.sig.A).reduce((a, s) => a + (ET_SIG[s.k]?.(s.w || 1) || 0), 0) - (st.etat === "pousse" ? 1 : 0), [lo, hi] = ET_BORNE[st.etat];
  return Array.from({length:ET_PASSE + ET_SUITE + 1}, (_, j) => { const i = j - ET_PASSE, d = addDays(t, i), v = etNote(norm ? F(i) / norm : 0); return {i, d, f:clamp(i < 0 ? v : i ? v - mal * .5 ** i : clamp(v - mal, lo, hi), 1, 10), fait:FA[d] || [], plan:PL[i] || []}; });
}
const etFrais = J => Math.round(J.find(z => z.i === 0)?.f || 0);
/* Ce que compte le cercle : ta fraîcheur ; tant qu'il n'y a pas de quoi la mesurer, la forme notée ce matin, sinon les jours de séances déjà notés */
function etMesure(st, J){
  if (J.length) { const f = etFrais(J); return {v:f, n:10, t:`Fraîcheur ${f} sur 10`}; }
  const c = checkin(), f = st.etat && ckDone(c) ? Math.round(readiness(c)) : 0, j = Math.min(YG_JOURS, loadStats().days);
  return f ? {v:f, n:5, t:`Forme ${f} sur 5 ce matin`} : {v:j, n:YG_JOURS, t:`${st.etat || ygComp() ? "Tako apprend, " : ""}${j} jour${suPl(j)} sur ${YG_JOURS}`};
}
