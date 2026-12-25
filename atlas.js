/* ============================== LES POSITIONS (2.143) ==============================
   Chaque cours a son plan (plan.js). Ici, tous tes cours n'en font qu'un : « je suis en headquarters, qu'est-ce que je sais faire
   d'ici ? » a une seule réponse, quel que soit le cours. Une page par position : ses options, rangées par l'endroit où elles mènent ;
   toucher cet endroit y va, comme dans le combat, et le retour revient sur ses pas.
   Même modèle et mêmes gestes que le plan d'un cours ; une ligne porte en plus ses fiches (fis) et ses instructeurs (par). Une technique
   montrée au même endroit par deux instructeurs, et qui mène au même endroit, ne fait qu'une ligne. */
"use strict";
/* L'ordre du combat, et ses quatre moments. Une position hors de la liste (un ancien cours) va avec les passages. */
const AT_FAM = [
  ["Lutte", ["Debout", "Collar tie", "Russian tie", "Underhook debout", "Overhook debout", "Body lock debout", "Sa jambe en main", "Front headlock", "Il tient ta jambe"]],
  ["Passer sa garde", ["Garde ouverte adverse", "Garde assise adverse", "Sa garde fermée", "Chevilles contrôlées", "Contrôle des tibias", "Toreando", "Headquarters", "Adversaire sur le dos", "Jambes en l'air", "Stack", "Leg drag", "Back step", "Adversaire inversé", "Demi-garde", "Jambes emmêlées"]],
  ["Contrôler et finir", ["Side control", "Nord-sud", "Knee on belly", "Mount", "Tortue adverse", "Son dos"]],
  ["En dessous", ["Ta garde fermée", "Ta garde ouverte", "Ta demi-garde", "Ta tortue", "Sit out", "Sous le side control", "Sous le mount", "Il a ton dos"]]];
const AT_ORD = new Map(AT_FAM.flatMap(([, L], f) => L.map((n, i) => [jNorm(n), f * 100 + i])));
const atRang = n => AT_ORD.get(jNorm(n)) ?? 190;
const atCours = () => VIDEOS.filter(v => (v.ch || []).length > 1);
/* L'instructeur, sinon le nom du cours : ce qui distingue deux cours */
const atQui = v => vAuthor(v) || v.n;
/* « Smash pass depuis headquarters », rangé sous Headquarters, est le même que « Smash pass » */
const atCle = (n, base) => jNorm(n).replace(/\([^)]*\)/g, " ").replace(new RegExp("\\s(?:depuis|en|sur)\\s+(?:l[ae]s?\\s+|l['’])?" + jNorm(base).replace(/[^a-z0-9 ]/g, ".") + "\\b.*$"), "").replace(/[^a-z0-9]+/g, " ").trim();
const atSub = st => "pos:" + crSitKey(String(st).slice(2));

/* ---------- Le modèle : tous les plans, position par position ---------- */
const AT = {k:null, M:null};
function pnTous(){
  const L = atCours(), k = L.map(v => v.id + v.ch.length + v.ch.map((c, i) => vkStatus(fkey(v, i))[0]).join("")).join("|"); if (AT.k === k && AT.L?.every((x, i) => x === L[i].ch)) return AT.M;
  const B = new Map(), id = (r, v) => ({...r, id:r.id + "@" + v.id, to:r.to.map(t => ({st:t.st, o:t.o ? t.o + "@" + v.id : undefined})), kids:r.kids.map(k => id(k, v))});
  L.forEach(v => pnCoursLu(v).st.forEach(s => {
    const z = B.get(s.id) || B.set(s.id, {id:s.id, k:s.k, n:s.n, sub:"", notes:[], flow:[], rows:[], cle:new Map()}).get(s.id);
    s.notes.forEach(x => z.notes.push({...x, v:v.id})); s.flow.forEach(t => { if (!z.flow.some(y => y.st === t.st)) z.flow.push({st:t.st}); });
    s.rows.forEach(r0 => { const r = {...id(r0, v), fis:[r0.fi], par:[atQui(v)]}, k = [atCle(r.n, s.n), r.to[0]?.st || "", jNorm(pnTete(r.fin)), jNorm(r.cond)].join("|"), m = z.cle.get(k);
      if (!m) { z.cle.set(k, r); z.rows.push(r); return; }
      m.fis.push(r0.fi); if (!m.par.includes(atQui(v))) m.par.push(atQui(v)); const vu = new Set(m.kids.map(x => x.w + jNorm(x.n))); r.kids.forEach(x => { if (!vu.has(x.w + jNorm(x.n))) m.kids.push(x); }); }); }));
  const M = pnFin({src:"t", st:[...B.values()].sort((a, b) => atRang(a.n) - atRang(b.n))}); M.nC = L.length;
  /* un seul instructeur à une position : son nom se dit une fois, en haut ; sinon chaque option porte le sien */
  M.st.forEach(s => { const P = new Set(s.rows.flatMap(r => r.par)); s.qui = P.size === 1 ? [...P][0] : ""; if (s.qui) s.rows.forEach(r => { r.par = null; }); });
  Object.assign(AT, {k, M, L:L.map(v => v.ch)}); return M;
}
/* La ligne d'une fiche, où qu'elle soit rangée */
const atLigne = (vid, i) => [...pnTous().rows.values()].find(z => z.r === z.top && z.r.fis?.some(f => f[0] === vid && f[1] === i)) || null;
/* À partir de deux cours : avec un seul, son plan dit déjà tout */
const atOn = () => atCours().length > 1;

/* ---------- Les pages ---------- */
const atCompte = s => { const n = s.rows.filter(r => r.w === "moi").length; return n ? pl(n, "option") : s.notes.length ? pl(s.notes.length, "fiche") : "arrivée"; };
function atListe(M, ici){
  return AT_FAM.map(([t], f) => { const L = M.st.filter(s => Math.floor(atRang(s.n) / 100) === f); return !L.length ? "" : `<section class="sec at-f"><h2>${t}</h2><div class="mj-me">${L.map(s => `<button class="mj-r${s.id === ici ? " ici" : ""}" data-act="go" data-tab="ecole" data-sub="${esc(atSub(s.id))}"${s.id === ici ? ` aria-current="true"` : ""}><b>${esc(s.n)}</b><small>${atCompte(s)}</small></button>`).join("")}</div></section>`; }).join("");
}
function renderPositions(){
  if (typeof vSync === "function") vSync(); setAccent("var(--tapis)"); const M = pnTous(); if (!M.st.length) { state.sub = null; return renderVideos(); }
  if (pnPc()) return renderPosition(crSitKey((M.by.get(state.atP) || M.st[0]).k), true);
  state.atH = []; state.crfHide = false; PN.key = null;
  view().innerHTML = `${backTo("ecole", "Dojo")}<header class="top pn-top"><div><h1>Positions</h1><p class="sub">${pl(M.nO, "option")} dans tes ${M.nC} cours</p></div></header>${atListe(M)}`;
}
function renderPosition(key, seul){
  if (typeof vSync === "function") vSync(); setAccent("var(--tapis)"); const M = pnTous(), s = M.st.find(z => crSitKey(z.k) === key), pc = pnPc(); if (!s) { state.sub = "positions"; return M.st.length && !seul ? renderPositions() : renderVideos(); }
  const H0 = state.atH ||= [], av = H0.length ? M.st.find(z => crSitKey(z.k) === H0.at(-1)) : null, rx = s.rows.some(r => r.w !== "lui" && r.kids.length), n = s.rows.filter(r => r.w === "moi").length;
  state.atP = s.id; PN.m = M; PN.cur = s.id; PN.key = "t"; PN.pc = pc; PN.w = innerWidth; PN.back = null;
  const page = `<header class="top pn-top"><div><h1 style="${bigT(s.n, 38)}">${esc(s.n)}</h1><p class="sub">${[n ? pl(n, "option") : "", s.qui ? esc(s.qui) : ""].filter(Boolean).join(" · ")}</p></div></header>
    ${s.from.size ? `<nav class="at-de" aria-label="D'où l'on y arrive"><span>Depuis</span><div>${[...s.from].map(id => `<button class="pn-go" data-act="pn-go" data-k="${esc(id)}">${esc(M.by.get(id).n)}</button>`).join("")}</div></nav>` : ""}
    <div class="pn seul at-p" id="pn">${n ? `<div class="pn-tools"><button class="chip" data-act="crf-hide" aria-pressed="${!!state.crfHide}">${I.eye}${state.crfHide ? "Tout montrer" : "Réviser"}</button>${rx ? `<button class="chip" data-act="pn-rx" aria-pressed="${!!state.pnRx}">Réactions</button>` : ""}<button class="chip" data-act="dg-open">Driller</button></div>` : ""}
    <div class="pn-l" id="pn-l"><section class="pn-s" data-id="${esc(s.id)}">${pnBlocs(M, s)}${!s.rows.length && !s.flow.length ? `<p class="pn-end">Aucun de tes cours ne montre encore quoi faire d'ici.</p>` : ""}</section></div></div>`;
  view().innerHTML = pc ? `${backTo("ecole", "Dojo")}<div class="at-pc"><aside class="at-side">${atListe(M, s.id)}</aside><div class="at-main">${page}</div></div>`
    : `<button class="back" data-act="at-back" data-pk="ecole/${av ? esc(atSub(av.id)) : "positions"}">${I.back}${av ? esc(av.n) : "Positions"}</button>${page}`;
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
