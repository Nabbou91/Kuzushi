/* Tako · pages/jeu/carte.js
   Les réactions d'un cours, et en mettre une dans ton jeu. */
"use strict";
function renderCarte(id){
  const v = vidOf(id); if (!v) return go("ecole");
  if (state.crOpen?.v !== v.id) state.crOpen = {v:v.id, s:new Set()};
  const O = state.crOpen.s, G = crGroups(v), tf = i => typeof techOfFiche === "function" ? techOfFiche(v, i) : null, placed = i => tf(i) && jPlaced(tf(i).id);
  const ref = (i, tx) => { const j = crRef(v, i, tx); return j >= 0 ? `<button class="cr-ref" data-act="cr-go" data-k="${j}">${I.chev}Fiche « ${esc(v.ch[j].n)} »</button>` : ""; };
  const fiche = i => { const c = v.ch[i], R = (c.react || []).map((tx, r) => ({tx, r})).filter(x => crSplit(crTx(x.tx)).lui), N = (c.next || []).map(crTx).filter(Boolean), open = O.has(i);
    const cnt = [R.length ? pl(R.length, "réaction") : "", N.length ? pl(N.length, "suite") : ""].filter(Boolean).join(" · ");
    return `<div class="cr-f${open ? " open" : ""}" id="cr-f${i}"><div class="cr-fh"><button class="cr-t" data-act="cr-tg" data-k="${i}" aria-expanded="${open}"><b>${esc(c.n)}</b>${c.idee ? `<small>${esc(c.idee)}</small>` : ""}${cnt ? `<small class="cr-c">${cnt}</small>` : ""}</button>
      <button class="cr-play" data-act="fk-at" data-k="${esc(v.id)}" data-v="${c.t || 0}" aria-label="Lancer le passage">${I.play}${vMm(v, c.t || 0)}</button></div>
      ${open ? `<div class="cr-b">${c.pos ? `<p class="cr-pos">Départ : ${esc(c.pos)}</p>` : ""}
        ${R.map(({tx, r}) => { const z = crSplit(tx), j = crRef(v, i, tx); return `<div class="cr-p"><div><span class="cr-who l">${I.warn}S'il</span> ${esc(z.lui)}</div>
          ${z.moi ? `<div class="cr-a"><span class="cr-who m">${I.bolt}Je</span> ${esc(z.moi)}</div>` : ""}<button class="linkbtn cr-eq" data-act="fk-at" data-k="${esc(v.id)}" data-v="${c.t || 0}">${I.play}Écouter ce passage · ${mmss(c.t || 0)}</button>${ref(i, tx)}
          <button class="linkbtn cr-add" data-act="jx-react" data-k="${esc(v.id)}" data-v="${i}:${r}">${I.add}Dans mon jeu</button></div>`; }).join("")}
        ${N.map(tx => `<div class="cr-p nx"><div><span class="cr-who m">${I.chev}Ensuite</span> ${esc(tx)}</div><button class="linkbtn cr-eq" data-act="fk-at" data-k="${esc(v.id)}" data-v="${c.t || 0}">${I.play}Écouter ce passage · ${mmss(c.t || 0)}</button>${ref(i, tx)}</div>`).join("")}
        <div class="cr-ft">${placed(i) ? `<button class="cr-in" data-act="jx-go" data-k="${jOu(tf(i).id).a}" data-v="${jOu(tf(i).id).g}">${I.check}Dans ton jeu</button>` : `<button class="btn sm sec" data-act="jx-placef" data-k="${esc(v.id)}" data-v="${i}">${I.add}Dans mon jeu</button>`}
          <button class="linkbtn" data-act="go" data-tab="ecole" data-sub="fiche:${esc(v.id)}:${i}">Toute la fiche</button></div></div>` : ""}</div>`; };
  const nR = crRxN(v), nN = v.ch.reduce((a, c) => a + (c.next?.length || 0), 0);
  ecris(backTo("ecole", esc(v.n.length > 26 ? v.n.slice(0, 24) + "…" : v.n), "video:" + v.id) + H("Réactions et suites", `${esc(v.n)} · ${pl(v.ch.length, "fiche")}, ${pl(nR, "réaction")} de l'adversaire, ${pl(nN, "enchaînement")}.`) + `
    <div class="row cr-tools"><button class="linkbtn" data-act="cr-all" data-v="${O.size ? 0 : 1}">${O.size ? "Tout replier" : "Tout déplier"}</button></div>
    ${G.map(g => `<section class="cr-g"><h2 class="cr-gh"><span>${esc(g.n)}</span>${(t => t ? `<span class="jv-tag">${t}</span>` : "")(NODE[g.k] ? (NODE[g.k].s === "dom" || NODE[g.k].s === "top" ? "dessus" : NODE[g.k].s === "bot" || NODE[g.k].s === "inf" ? "dessous" : g.k === "debout" ? "debout" : "") : "")}</h2><div class="cr-l">${g.L.map(fiche).join("")}</div></section>`).join("")}`);
  if (state.crFocus != null) { const i = state.crFocus; state.crFocus = null; requestAnimationFrame(() => { const el = document.getElementById("cr-f" + i); el?.scrollIntoView({block:"start", behavior:"smooth"}); el?.classList.add("cr-fl"); setTimeout(() => el?.classList.remove("cr-fl"), 1500); }); }
}

/* Une réaction d'un cours dans ton jeu : « s'il … » puis ta réponse, depuis la situation de ton choix */
function jReactSheet(vid, i, r){
  const v = vidOf(vid), tx = crTx(v?.ch[i]?.react?.[r]); if (!tx) return; const z = crSplit(tx), T = jTree();
  const L = jeu().s.filter(s => !jEnd(s) && s.id in T.home).sort((a, b) => T.depth[a.id] - T.depth[b.id]);
  openSheet(`<h2>Dans mon jeu</h2><p class="small"><b>S'il</b> ${esc(z.lui)}${z.moi ? ` → <b>je</b> ${esc(z.moi)}` : ""}</p><p class="small">Depuis quelle situation de ton jeu ?</p>
    <div class="list" style="margin-top:10px">${L.map(s => `<button class="li noic" data-act="jx-reactat" data-k="${s.id}" data-v="${esc(vid)}:${i}:${r}"><span><b>${esc(jLbl(s))}</b></span><span class="chev">${I.chev}</span></button>`).join("")}</div>`);
}
function jReactAdd(sid, vid, i, r, here){
  const v = vidOf(vid), tx = crTx(v?.ch[i]?.react?.[r]); if (!tx || !jS(sid)) return; const z = crSplit(tx), j = jeu(), snap = jSnap();
  const lui = jClean(z.lui, "lui"), mid = {id:uid("js"), n:lui, note:"", x:1}; j.s.push(mid); j.e.push({id:uid("je"), a:sid, b:mid.id, w:"lui", n:lui, cr:v.id});
  if (z.moi) { const moi = jClean(z.moi, "moi"), end = {id:uid("js"), n:moi, note:"", x:1}, t = {id:uid("tech"), created:today(), updated:today(), n:jCap(moi), from:nodeGuess(jS(sid).n) || "garde", to:toGuess(moi), pos:NODE2POS[nodeGuess(jS(sid).n) || "garde"], disc:"both", status:"decouverte", review:false, video:null, note:"", jeu:1, srcR:{v:v.id, c:i, r}};
    j.s.push(end); DB.techs.push(t); j.e.push({id:uid("je"), a:mid.id, b:end.id, w:"moi", n:moi, t:t.id, cr:v.id}); }
  persist(); closeSheet(); render();
  if (here) toast(z.moi ? "Ajouté : sa réaction et ta réponse." : "Ajouté. Il te reste à trouver ta réponse.", "Annuler", jUndo(snap), 5000);
  else toast(z.moi ? "Ajouté à ton jeu : sa réaction et ta réponse." : "Ajouté à ton jeu. Il te reste à trouver ta réponse.", "Voir", () => { jGoTo(sid); go("jeu"); }, 6000);
  return snap;
}

/* ce que font ses boutons */
agir({
  "cr-tg": (b, {k}) => { if (!state.crOpen) return; const S0 = state.crOpen.s, i = +k; S0.has(i) ? S0.delete(i) : S0.add(i); render(); },
  "cr-all": (b, {v}) => { if (!state.crOpen) return; const v0 = vidOf(state.crOpen.v); state.crOpen.s = new Set(v === "1" && v0 ? v0.ch.map((_, i) => i) : []); render(); },
  "cr-go": (b, {k}) => { if (!state.crOpen) return; state.crOpen.s.add(+k); state.crFocus = +k; render(); }
});
page("ecole/carte:", renderCarte);
