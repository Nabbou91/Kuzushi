/* Tako · pages/seances/programme.js
   Un programme mieux réparti et les muscles à faire passer devant. */
"use strict";
function routineSession(key){
  const R = CATALOG.ROUTINES[key]; if (!R) return null;
  if (key === "hanche") return hxCreer(); /* calculs/hanches.js : une seule, elle avance d'étape en étape */
  const id = "r-" + key; if (S(id)) return S(id);
  const same = sessions("mobilite").find(s => (s.items || []).join() === R.items.join()); if (same) return same;
  return addSession({id, type:"mobilite", name:R.name, items:[...R.items], dur:R.dur});
}
function progCard(){ const o = progOffer(); if (!o) return "";
  return `<button class="sm-l" data-act="prog-see"><span><b>${o.upd ? "Programme revu" : "Un programme mieux réparti"}</b><small>${o.upd ? "Chaque muscle dans sa cible, presse profonde, landmine press" : o.off.length ? `${o.off.length} muscle${o.off.length > 1 ? "s ont" : " a"} trop ou trop peu de séries aujourd'hui` : "Tes séances sont trop longues"}</small></span>${I.chev}</button>`; }
function progSheet(){
  const o = progOffer(); if (!o) return;
  /* 4.9 : deux corps au lieu d'un tableau : où ton programme manque sa cible aujourd'hui, et après */
  const A = musWeek(), B = progMus(o.plan), fr = v => String(v).replace(".", ","), hors = L => L.filter(m => m.plan < m.lo || m.plan > m.hi), cl = L => k => { const m = L.find(z => z.k === k); return !m ? "" : m.plan < m.lo ? "v0" : m.plan > m.hi ? "v3" : "v2"; };
  const fig = (L, t) => { const n = hors(L).length; return `<figure><div>${coSvg("f", cl(L))}${coSvg("d", cl(L))}</div><figcaption><b>${t}</b><span>${n ? `${n} muscle${suPl(n)} hors cible` : "Tout dans la cible"}</span></figcaption></figure>`; };
  openSheet(`<h2>Programme rééquilibré</h2>
    <p class="small">Pensé autour de tes cours : la séance lourde juste avant le repos, le haut du corps léger le jour où tu luttes aussi. Mêmes jours, six exercices au plus, et tes charges suivent l'exercice.</p>
    <div class="co-av co-k">${fig(A, "Aujourd'hui")}${fig(B, "Après")}</div>
    <p class="co-c co-k">${[["v2", "Dans la cible"], ...(A.concat(B).some(m => m.plan < m.lo) ? [["v0", "Trop peu"]] : []), ...(A.concat(B).some(m => m.plan > m.hi) ? [["v3", "Trop"]] : [])].map(([c, n]) => `<span><i class="${c}"></i>${n}</span>`).join("")}</p>
    <div class="pr-l">${o.plan.map(x => `<details><summary><b>${esc(suCap(dowsOf(x.s.id).map(d => DAYN[d].toLowerCase()).join(", ")) || "Non placée")} : ${esc(x.name)}</b><small>${esc(x.ex.map(e => e.n).join(", "))}</small></summary>${x.ex.map(e => `<p>${coMini(e)}<span>${esc(e.n)}</span><b>${e.s} × ${esc(rangeTxt(e))}${e.u === "s" ? " s" : ""}</b></p>`).join("")}</details>`).join("")}
      <details><summary><b>Séries par muscle</b><small>Aujourd'hui, puis après</small></summary>${A.map((m, i) => `<p><span>${esc(m.n)}</span><b>${fr(m.plan)} → ${fr(B[i].plan)}</b></p>`).join("")}</details></div>
    <button class="btn block cta" style="margin-top:16px" data-act="prog-apply">Appliquer le programme</button>
    <button class="linkbtn" style="display:block;margin:14px auto 0" data-act="prog-no">Ne plus proposer</button>`);
}
function progApply(){
  const o = progOffer(); if (!o) return; const p = P();
  p.progBak = {at:today(), s:o.plan.map(x => ({id:x.s.id, name:x.s.name, dur:x.s.dur, ex:JSON.parse(JSON.stringify(x.s.ex))}))};
  o.plan.forEach(x => { if (!x.s.nameSet) x.s.name = x.name; x.s.role = x.role; x.s.ex = x.ex; x.s.dur = 60; });
  p.prog245 = "on"; p.progV = PROG_V; persist(); closeSheet(); render();
  toast("Programme appliqué.", "Annuler", progUndo, 9000);
}
function progUndo(){ const p = P(), b = p.progBak; if (!b) return;
  b.s.forEach(o => { const s = S(o.id); if (s) Object.assign(s, {name:o.name, dur:o.dur, ex:o.ex}); });
  delete p.progBak; p.prog245 = "undone"; p.progV = PROG_V; persist(); render(); toast("Ancien programme remis.");
}

/* ---------- Les muscles prioritaires (Profil › Niveau, horaires, bloc) ----------
   On les allume du doigt sur le corps ; la liste reste dessous, pour qui préfère lire. */
function coPrioDit(on){
  const nom = f => coNom(MUSC.filter(m => f(on.includes(m[0]))).map(([k]) => ({k}))), n = on.length, N = MUSC.length;
  return `<b>${esc(!n ? "Aucun pour l'instant" : n === N ? "Tous" : n > 6 ? `Tous, sauf ${nom(x => !x)}` : suCap(nom(x => x)))}.</b> <span>${!n ? "Touche ceux que tu veux faire grossir en premier." : n === N ? "Autant dire aucun : enlève ceux qui comptent moins." : "Plus de séries visées là, un volume d'entretien ailleurs."}</span>`;
}
function coPrio(){
  const on = musPrio(); return `<div class="field co-k co-q"><label>Muscles prioritaires</label>${coDeux(k => on.includes(k) ? "v2" : "", "co-u")}<p class="co-l" role="status">${coPrioDit(on)}</p>
    <details class="fk-plus co-li"><summary>Choisir dans une liste</summary><div class="chips">${MUSC.map(([k, n]) => `<button class="chip" data-act="mus-prio" data-v="${k}" aria-pressed="${on.includes(k)}">${esc(n)}</button>`).join("")}</div></details></div>`;
}
function coPrioSet(k){
  const L = [...musPrio()], j = L.indexOf(k), q = view()?.querySelector(".co-q"); if (j >= 0) L.splice(j, 1); else L.push(k); P().musPrio = L; ygState.memo = null; persist(); hap("tap"); if (!q) return render();
  const on = musPrio(), l = q.querySelector(".co-l"); q.querySelectorAll(".co-m").forEach(p => p.classList.toggle("v2", on.includes(p.dataset.m))); q.querySelectorAll(".chip").forEach(b => b.setAttribute("aria-pressed", String(on.includes(b.dataset.v)))); l.innerHTML = coPrioDit(on); frTypo(l);
}

/* ce que font ses boutons */
agir({
  "co-u": (b, {e}) => { const m = coSous(e); if (m) coPrioSet(m); },
  "mus-prio": (b, {v}) => coPrioSet(v),
  "prog-see": () => progSheet(),
  "prog-apply": () => progApply(),
  "prog-undo": () => progUndo(),
  "prog-no": () => { P().prog245 = "no"; persist(); closeSheet(); render(); toast("Tako ne le proposera plus."); },
  routine: (b, {k}) => { const s = routineSession(k); if (s) { persist(); k === "hanche" ? openSession(s.id) : startRunner(s.id); } },
  "routine-add": (b, {k}) => { const s = routineSession(k); persist(); if (s) openSession(s.id); }
});
bloc("reglages/entrainement", coPrio);
