/* Tako · pages/jeu/positions.js
   ============================== LES POSITIONS (2.143) ==============================
   Chaque cours a son plan (plan.js). Ici, tous tes cours n'en font qu'un : « je suis en headquarters, qu'est-ce que je sais faire
   d'ici ? » a une seule réponse, quel que soit le cours. Une page par position : ses options, rangées par l'endroit où elles mènent ;
   toucher cet endroit y va, comme dans le combat, et le retour revient sur ses pas.
   Même modèle et mêmes gestes que le plan d'un cours ; une ligne porte en plus ses fiches (fis) et ses instructeurs (par). Une technique
   montrée au même endroit par deux instructeurs, et qui mène au même endroit, ne fait qu'une ligne. */
"use strict";
const atSub = st => "pos:" + crSitKey(String(st).slice(2));
/* La ligne d'une fiche, où qu'elle soit rangée */
const atLigne = (vid, i) => [...pnTous().rows.values()].find(z => z.r === z.top && z.r.fis?.some(f => f[0] === vid && f[1] === i)) || null;

/* ---------- Les pages ---------- */
const atCompte = s => { const n = s.rows.filter(r => r.w === "moi").length; return n ? pl(n, "option") : s.notes.length ? pl(s.notes.length, "fiche") : "arrivée"; };
function atListe(M, ici){
  return AT_FAM.map(([t], f) => { const L = M.st.filter(s => Math.floor(atRang(s.n) / 100) === f); return !L.length ? "" : `<section class="sec at-f"><h2>${t}</h2><div class="mj-me">${L.map(s => `<button class="mj-r${s.id === ici ? " ici" : ""}" data-act="go" data-tab="ecole" data-sub="${esc(atSub(s.id))}"${s.id === ici ? ` aria-current="true"` : ""}><b>${esc(s.n)}</b><small>${atCompte(s)}</small></button>`).join("")}</div></section>`; }).join("");
}
function renderPositions(){
  if (typeof vSync === "function") vSync(); setAccent("var(--tapis)"); const M = pnTous(); if (!M.st.length) return go("ecole");
  if (pnPc()) return renderPosition(crSitKey((M.by.get(state.atP) || M.st[0]).k), true);
  state.atH = []; state.crfHide = false; PN.key = null;
  ecris(`${backTo("ecole", "Dojo")}<header class="top pn-top"><div><h1>Positions</h1><p class="sub">${pl(M.nO, "option")} dans tes ${M.nC} cours</p></div></header>${atListe(M)}`);
}
function renderPosition(key, seul){
  if (typeof vSync === "function") vSync(); setAccent("var(--tapis)"); const M = pnTous(), s = M.st.find(z => crSitKey(z.k) === key), pc = pnPc(); if (!s) { state.sub = "positions"; return M.st.length && !seul ? renderPositions() : go("ecole"); }
  const H0 = state.atH ||= [], av = H0.length ? M.st.find(z => crSitKey(z.k) === H0.at(-1)) : null, rx = s.rows.some(r => r.w !== "lui" && r.kids.length), n = s.rows.filter(r => r.w === "moi").length;
  state.atP = s.id; PN.m = M; PN.cur = s.id; PN.key = "t"; PN.pc = pc; PN.w = innerWidth; PN.back = null;
  const page = `<header class="top pn-top"><div><h1 style="${bigT(s.n, 38)}">${esc(s.n)}</h1><p class="sub">${[n ? pl(n, "option") : "", s.qui ? esc(s.qui) : ""].filter(Boolean).join(" · ")}</p></div></header>
    ${s.from.size ? `<nav class="at-de" aria-label="D'où l'on y arrive"><span>Depuis</span><div>${[...s.from].map(id => `<button class="pn-go" data-act="pn-go" data-k="${esc(id)}">${esc(M.by.get(id).n)}</button>`).join("")}</div></nav>` : ""}
    <div class="pn seul at-p" id="pn">${n ? `<div class="pn-tools"><button class="chip" data-act="crf-hide" aria-pressed="${!!state.crfHide}">${I.eye}${state.crfHide ? "Tout montrer" : "Réviser"}</button>${rx ? `<button class="chip" data-act="pn-rx" aria-pressed="${!!state.pnRx}">Réactions</button>` : ""}<button class="chip" data-act="dg-open">Driller</button></div>` : ""}
    <div class="pn-l" id="pn-l"><section class="pn-s" data-id="${esc(s.id)}">${pnBlocs(M, s)}${!s.rows.length && !s.flow.length ? `<p class="pn-end">Aucun de tes cours ne montre encore quoi faire d'ici.</p>` : ""}</section></div></div>`;
  ecris(pc ? `${backTo("ecole", "Dojo")}<div class="at-pc"><aside class="at-side">${atListe(M, s.id)}</aside><div class="at-main">${page}</div></div>`
    : `<button class="back" data-act="at-back" data-pk="ecole/${av ? esc(atSub(av.id)) : "positions"}">${I.back}${av ? esc(av.n) : "Positions"}</button>${page}`);
  pnAfter();
}
/* Aller là où l'option mène : la position d'où l'on vient reste à un geste */
function atGo(st, o){
  const z = pnTous().by.get(st), cur = /^pos:(.+)$/.exec(state.atFrom || state.sub || "")?.[1]; if (!z) return; const key = crSitKey(z.k);
  if (cur && cur !== key) { const H0 = state.atH ||= []; if (H0.at(-1) === key) { H0.pop(); NAV.hint = "pop"; } else { H0.push(cur); if (H0.length > 30) H0.shift(); } }
  if (typeof hap === "function") hap("tap"); if (o) state.pnTo = {st, o}; go("ecole", atSub(st));
}
function atClick(a, k, v){
  if (a === "at-go") atGo(k, v || null);
  else if (a === "at-back") { const p = (state.atH ||= []).pop(); NAV.hint = "pop"; go("ecole", p ? "pos:" + p : "positions"); }
  /* de retour d'une fiche : son option s'allume */
  else if (a === "at-fback") { const m = /^fiche:(.+):(\d+)$/.exec(state.sub || ""), z = m && atLigne(m[1], +m[2]); NAV.hint = "pop"; go("ecole", state.atFrom || "positions"); if (z && z.s.id === state.atP) requestAnimationFrame(() => pnWas(z.r.id)); }
  else return false;
  return true;
}
/* La ligne du Dojo */
function atRow(){ if (!atOn()) return ""; const M = pnTous(); return `<button class="li" data-act="go" data-tab="ecole" data-sub="positions"><span class="ic" style="--k:var(--tapis)">${I.tjeu}</span><span><b>Par position</b><span>${pl(M.nO, "option")} depuis ${pl(M.st.length, "position")}</span></span><span class="chev">${I.chev}</span></button>`; }
famille("at-", (a, b, {k, v}) => atClick(a, k, v));
page("ecole/positions", renderPositions);
page("ecole/pos:", renderPosition);
bloc("dojo", () => atOn() ? `<div class="list at-row">${atRow()}</div>` : "");
