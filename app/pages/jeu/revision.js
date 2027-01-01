/* Tako · pages/jeu/revision.js
   Réviser ton jeu. */
"use strict";
/* ============================== RÉVISER TON JEU (2.73) ==============================
   Des questions tirées de ton jeu : « tu es en demi-garde, il cherche le crossface : tu fais quoi ? », puis ta réponse
   (et le passage du cours). Révision espacée : su → l'intervalle double, à revoir → demain. P().jrev[clé] = {n (prochaine date), i (jours)} */
function jRevAll(){
  const j = jeu(), Q = [];
  j.e.filter(e => e.w === "lui").forEach(e => { const A = jOut(e.b).filter(x => x.w === "moi"); if (A.length) Q.push({k:"r:" + e.id, sit:jLbl(jS(e.a)), q:`S'il ${e.n}, tu fais quoi ?`, A}); });
  j.s.filter(s => !s.x && !jEnd(s)).forEach(s => { const A = jOut(s.id).filter(x => x.w === "moi"); if (A.length >= 2) Q.push({k:"s:" + s.id, sit:s.n, q:"Quelles sont tes options d'ici ?", A}); });
  return Q;
}
const jRevDue = () => { const R = P().jrev || {}, d = today(); return jRevAll().filter(q => !R[q.k] || R[q.k].n <= d); };
function jRevCard(where){
  const N = jRevDue().length; if (!N) return "";
  return `<${where === "before" ? "div" : "section"} class="${where === "before" ? "bc-sec" : "sec"}"><button class="${where === "before" ? "" : "card "}jr-c" data-act="jx-rev"><span class="jv-ic" style="--k:var(--c)">${I.tjeu}</span><span><b>Réviser ton jeu</b><small>${pl(N, "question")} · environ ${Math.max(1, Math.round(N * 0.3))} min</small></span>${I.chev}</button></${where === "before" ? "div" : "section"}>`;
}
function jRevSheet(){
  const z = sheetState.jr; if (!z) return; const q = z.L[z.i];
  if (!q) { openSheet(`<h2>C'est fait</h2><p class="small">${pl(z.ok, "réponse")} sue${z.ok > 1 ? "s" : ""} sur ${z.L.length}. Les autres reviendront demain.</p><button class="btn block" style="margin-top:14px" data-act="close-sheet">Fermer</button>`); render(); return; }
  openSheet(`<span class="eyebrow">Question ${z.i + 1} sur ${z.L.length}</span><p class="jr-sit">Tu es en « ${esc(q.sit)} »</p><h2 class="jr-q">${esc(q.q)}</h2>
    ${z.shown ? `<div class="jr-a">${q.A.map(e => `<div class="jr-r"><span><em>Je</em> ${esc(jLow(e.n))}${jS(e.b) && !jS(e.b).x ? ` <small>→ ${esc(jS(e.b).n)}</small>` : ""}</span>${jPlay(e)}</div>`).join("")}</div>
      <div class="grid2" style="margin-top:14px"><button class="btn sec" data-act="jx-rko">À revoir</button><button class="btn" data-act="jx-rok">Je savais</button></div>`
    : `<button class="btn block" style="margin-top:16px" data-act="jx-rshow">Voir ma réponse</button>`}`);
}
function jRevMark(ok){
  const z = sheetState.jr, q = z?.L[z.i]; if (!q) return; const R = P().jrev ||= {}, cur = R[q.k]?.i || 1, i = ok ? Math.min(60, cur * 2) : 1;
  R[q.k] = {n:addDays(today(), i), i}; if (ok) z.ok++; z.i++; z.shown = false; persist(); jRevSheet();
}
bloc("jour", z => z.past ? "" : jRevCard("jour"), 70);
bloc("avant-cours", () => { const n = jRevDue().length; return n ? ligne(`data-act="jx-rev"`, "Réviser ton jeu", `${pl(n, "question")}, environ ${Math.max(1, Math.round(n * .3))} min`) : ""; }, 10);
