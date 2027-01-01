/* Tako · pages/jour/semaine-bilan.js
   Ta semaine : ce qui est fait, tes records, ce qui coince. */
"use strict";
function bilanApply(p){
  const Y = YG(), a = p.act;
  if (a.type === "sets") { const s = S(a.sid), e = s?.ex.find(x => x.k === a.k); if (e) e.s = clamp(e.s + a.d, 1, 8); }
  if (a.type === "light") Y.light = {from:addDays(bilanMon(), 7), to:addDays(bilanMon(), 13)};
  if (a.type === "kcal") { P().kcalAdj = (num(P().kcalAdj) || 0) + a.v; DB.meta.adjWeek = mondayOf(today()); }
}

/* ============================== TA SEMAINE ==============================
   Le héros et le cercle disent combien, les colonnes disent quand, et seulement ensuite ce qui a progressé, ce qui coince et ce qui change. */
const smJour = x => { const n = pd(x).getDate(); return n === 1 ? "1er" : n; };
function smJours(B){
  const COL = {combat:"var(--gt)", salle:"var(--gs)", cardio:"var(--gc)"}, H = {}; allLogs().forEach(l => { if (l.date < B.mon || l.date > B.sun) return; const m = logMin(l), s = SL(l); if (m && COL[s.type]) (H[l.date] ||= []).push({m, s}); });
  const T = ["combat", "salle", "cardio"].filter(k => Object.values(H).flat().some(z => z.s.type === k)); if (!T.length) return "";
  const tot = Object.values(H).flat().reduce((a, z) => a + z.m, 0), d = B.usual && B.fin ? B.tot - B.usual : null;
  /* ce qui reste à faire se devine : une colonne pâle, à la hauteur de ce qui est prévu */
  const cols = Array.from({length:7}, (_, i) => { const x = addDays(B.mon, i), L = H[x] || [], n = L.reduce((a, z) => a + z.m, 0), j = suCap(DAYN[pd(x).getDay()].toLowerCase()), R = x < today() ? [] : sessOn(x).filter(s => s.type !== "mobilite" && !sessDone(s, x)), r = R.reduce((a, s) => a + (num(durDe(s, x)) || 60), 0);
    return {v:T.map(k => [L.filter(z => z.s.type === k).reduce((a, z) => a + z.m, 0) / 60, COL[k]]).concat([[r / 60, "color-mix(in srgb,var(--ink) 13%,transparent)"]]), big:[n ? suH(n) : r ? suH(r) : "Repos", !n && r ? "prévues" : ""], sub:n ? `${j} : ${etNoms(L.map(z => z.s))}` : r ? `${j} : ${etNoms(R)}` : j, l:DAYN[pd(x).getDay()].slice(0, 3).toLowerCase()}; });
  return `<section class="sec sm7"><h2>Jour par jour</h2><div class="su-k">${crv("sem7", {h:150, label:"Heures d'entraînement, jour par jour", big:[suH(tot), ""], sub:!B.fin ? "pour l'instant" : d == null ? "en tout" : Math.abs(d) < 25 ? "comme d'habitude" : `${suH(Math.abs(d))} de ${d > 0 ? "plus" : "moins"} que d'habitude`, cols, n:7, u:"h", keys:T.map(k => [({combat:"Tapis", salle:"Salle", cardio:"Cardio"})[k], COL[k]])})}</div></section>`;
}
function renderBilan(){
  setAccent("var(--nuit2)");
  const B = bilanWeek(), Pp = bilanProps(B), Y = YG(); (Y.bilans ||= {})[B.mon] = {...(Y.bilans[B.mon] || {}), seen:true}; persist();
  const low = B.mus.filter(m => m.prio && m.done < m.lo), mo = x => fmtDate(x, {month:"long"}), per = `Du ${smJour(B.mon)}${mo(B.mon) === mo(B.sun) ? "" : ` ${mo(B.mon)}`} au ${smJour(B.sun)} ${mo(B.sun)}`;
  /* la semaine entière, même ce qui reste à faire : le cercle a un segment par séance */
  const jours = Array.from({length:7}, (_, i) => addDays(B.mon, i)), plan = jours.reduce((a, d) => a + sessOn(d).filter(s => s.type !== "mobilite").length, 0), ok = Object.values(B.plan).reduce((a, z) => a + z[0], 0), plein = plan > 0 && ok >= plan, p = plan ? ok / plan : 0;
  const M = Object.values(B.miss).flat(), lead = plein ? "Toutes tes séances sont faites. Bravo." : M.length ? `Manqué : ${M.slice(0, 3).map(x => x.replace(/ · /g, " ")).join(" ; ")}${M.length > 3 ? `, et ${M.length - 3} autre${suPl(M.length - 3)}` : ""}.` : B.fin ? "" : ok ? "Rien de manqué pour l'instant." : "La semaine commence.";
  const ko = [...B.drop.slice(0, 3).map(n => ({n, v:"En recul", s:"deux séances de suite"})), ...(low.length && B.plan.salle[0] ? [{n:"Pas assez de séries", v:suCap(ygEt(low.map(m => m.n.toLowerCase())))}] : []), ...B.pains.map(([n, l]) => ({n:"Douleur", v:`${n}, ${l}`}))], kg = B.ws.d;
  const cor = [...(B.sleep != null ? [[hh(Math.round(B.sleep * 4) / 4), "de sommeil"]] : []), ...(B.ready != null ? [[`${f1(B.ready)}<small> / 5</small>`, "forme du matin"]] : []), ...(kg != null ? [[Math.abs(kg) < .05 ? "Stable" : `${kg > 0 ? "+" : "−"}${f1(Math.abs(kg))}<small> kg</small>`, "ton poids"]] : [])];
  ecris(`${etRetour()}
  ${etHaut(per, p, plan || 12, !plan && !B.tot ? "Ta semaine" : plein ? "Semaine complète" : plan ? `${ok} séance${suPl(ok)} sur ${plan}` : suH(B.tot), plan ? lead : B.tot ? "d'entraînement, sans rien de prévu." : `Rien de noté ${B.fin ? "cette semaine" : "pour l'instant"}.`)}
  <div class="yg-page yg-pb"><div>
    ${smJours(B)}
    ${B.rec.length ? `<section class="sec"><h2>Tes records</h2>${ygRows(B.rec.slice(0, 5))}${B.rec.length > 5 ? `<p class="small">Et ${B.rec.length - 5} autre${suPl(B.rec.length - 5)}, dans Progrès.</p>` : ""}</section>` : ""}
    ${cor.length ? `<section class="sec"><h2>Ton corps</h2><div class="su-k sm-c">${cor.map(([v, t]) => `<div><b>${v}</b><span>${t}</span></div>`).join("")}</div></section>` : ""}
  </div><div>
    ${B.fin ? `<section class="sec"><h2>La semaine prochaine</h2><div class="yg-ds">${Pp.length ? Pp.map(p => `<div class="yg-dec col${p.st === false ? " off" : ""}"><div><b>${esc(p.t)}</b><small>${esc(p.why)}</small></div>${p.id === "assid" ? "" : p.st == null ? `<div class="yg-two"><button class="btn sm sec" data-act="bil-no" data-v="${p.id}">Non</button><button class="btn sm" data-act="bil-ok" data-v="${p.id}">Oui</button></div>` : `<span class="yg-tag">${p.st ? "Appliqué" : "Refusé"}</span>`}</div>`).join("") : `<div class="yg-dec"><div><b>Rien à changer</b><small>Garde le même programme.</small></div></div>`}</div></section>` : ""}
    ${foSemaine(B.mon).length ? `<section class="sec"><h2>Ce que Tako a changé</h2>${ygRows(foSemaine(B.mon).map(z => ({n:z.n, v:z.v})))}</section>` : ""}
    ${ko.length ? `<section class="sec"><h2>Ce qui coince</h2>${ygRows(ko)}</section>` : ""}
    ${B.fin ? "" : `<p class="small sm-fin">Dimanche soir, Tako te proposera ici les réglages de la semaine suivante.</p>`}
    <button class="sm-l yg-sem" data-act="go" data-tab="progres"><span><b>Progrès</b><small>${esc(suResume())}</small></span>${I.chev}</button>
  </div></div>`);
}

/* ce que font ses boutons */
agir({
  "bil-ok bil-no": (b, {v, a}) => { const B = bilanWeek(), p = bilanProps(B).find(z => z.id === v), Y = YG(); if (!p) return; const rec = (Y.bilans ||= {})[B.mon] ||= {}; (rec.acc ||= {})[v] = a === "bil-ok";
      if (a === "bil-ok") bilanApply(p); ygLog(`Bilan du dimanche : ${a === "bil-ok" ? "accepté" : "refusé"} « ${p.t} ».`); ygState.memo = null; persist(); render(); toast(a === "bil-ok" ? "Appliqué pour la semaine prochaine." : "Noté : rien ne change."); }
});
page("jour/bilan", renderBilan, {nom:"Ta semaine", affiche: () => aniR(aniPg("fin"), "etat")});
offre("trouver", () => ({t:"Ta semaine", mots:"bilan resume semaine dimanche reglage", a:`data-act="go" data-tab="jour" data-sub="bilan"`, s:() => "Ce que tu as fait, et la suite"}));
