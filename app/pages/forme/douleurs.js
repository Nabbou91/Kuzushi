/* Tako · pages/forme/douleurs.js
   Tes douleurs : montrer du doigt, sur le corps, l'endroit qui fait mal, et dire comment ça va.
   (4.9, « Améliore surtout ce qui date » : avant, une douleur se choisissait dans une liste.) */
"use strict";
function coZone(e){
  const g = e.target.closest?.(".co-g"); if (!g) return null; const r = g.getBoundingClientRect(), v = g.dataset.vue, c = coFig(v), x = (e.clientX - r.left) / r.width * c.w, y = (e.clientY - r.top) / r.height * c.h; let top = null;
  Object.entries(c.z).forEach(([k, A]) => A.forEach(([a, b], i) => { const d = Math.hypot(a - x, (b - y) * (k === "cotes" ? .75 : 1)); if (!top || d < top.d) top = {d, k, side:CO_SEUL.includes(k) ? "deux" : coCote(v, i)}; })); return top;
}
/* Les points rouges : là où ça fait mal, plus gros quand ça fait plus mal */
const coPoints = L => v => L.flatMap(p => (coFig(v).z[p.zone] || []).map(([x, y], i) => [x, y, coCote(v, i)]).filter(z => CO_SEUL.includes(p.zone) || p.side === "deux" || !p.side || z[2] === p.side).map(([x, y]) => `<g class="co-p${p.lv >= 6 ? " fort" : ""}"${p.id ? ` data-act="pain-edit" data-k="${p.id}"` : ""} transform="translate(${x} ${y})"><circle r="${62 + (p.lv || 0) * 3}"/><circle r="42"/>${p.lv ? `<text y="18">${p.lv}</text>` : ""}</g>`)).join("");
const coMal = () => activePains().map(p => ({id:p.id, zone:p.zone, side:p.side, lv:painLevel(p)}));
const coNomZ = z => painN({zone:z.zone, side:z.side});
function painSheet(p){
  const z = sheetState.pain = {id:p?.id || null, zone:p?.zone || null, side:p?.side || "deux", lv:p ? (p.lv?.[today()] ?? painLevel(p)) : null};
  openSheet(`<h2 id="pz-n">${p ? esc(painN(p)) : "Où as-tu mal ?"}</h2><p class="small" id="pz-a">${p ? `Depuis le ${esc(fmtDate(p.start, {day:"numeric", month:"long"}))}. Et aujourd'hui ?` : "Touche l'endroit sur la silhouette."}</p>
    <div class="co-z${p ? " fixe" : ""}">${coDeux(() => "", p ? "" : "co-z", coPoints(z.zone ? [z] : []))}</div>
    <div class="co-lv"${z.zone ? "" : " hidden"}>${p ? "" : `<div class="co-cote"${CO_SEUL.includes(z.zone) ? " hidden" : ""}>${seg("pain-side", z.side, [["gauche", "Gauche"], ["droite", "Droite"], ["deux", "Les deux"]])}</div>`}
      <div class="scale" role="group" aria-label="Intensité, de 1 à 10">${[1,2,3,4,5,6,7,8,9,10].map(v => `<button data-act="pain-lv" data-v="${v}" aria-pressed="${z.lv === v}">${v}</button>`).join("")}</div><div class="scale-ends"><span>Gêne légère</span><span>Insupportable</span></div>
      <button class="btn block cta" data-act="pain-save">${p ? "Noter" : "Enregistrer"}</button></div>
    ${p ? `<div class="grid2 co-fin"><button class="btn sm" data-act="pain-heal">${I.check}C'est guéri</button><button class="btn sm dng" data-act="del" data-v="pain" data-k="${p.id}">Supprimer</button></div>` : `<details class="fk-plus co-li"><summary>Choisir dans une liste</summary><div class="chips" id="pz">${Object.entries(ZONES).map(([k, Z]) => `<button class="chip" data-act="pain-zone" data-v="${k}" aria-pressed="${z.zone === k}">${Z.n}</button>`).join("")}</div></details>`}
    <p class="small">Tako allège les exercices qui chargent cette zone, ou te propose de les remplacer. Une douleur forte, qui gonfle, ou qui dure plus de quelques jours : médecin ou kiné.</p>`);
}
/* L'endroit choisi : son nom devient le titre, l'intensité apparaît */
function coChoisi(){
  const z = sheetState.pain, sh = document.querySelector(".sheet"), n = sh?.querySelector("#pz-n"); if (!z || !n) return; n.textContent = coNomZ(z); sh.querySelector("#pz-a").textContent = "À quel point, aujourd'hui ?";
  sh.querySelectorAll(".co-z .co-g").forEach(g => { g.querySelectorAll(".co-p").forEach(e => e.remove()); g.insertAdjacentHTML("beforeend", coPoints([z])(g.dataset.vue)); });
  const l = sh.querySelector(".co-lv"), c = sh.querySelector(".co-cote"), neuf = l.hidden; l.hidden = false; if (c) { c.hidden = CO_SEUL.includes(z.zone); c.querySelectorAll("button").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.v === z.side))); }
  sh.querySelectorAll("#pz .chip").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.v === z.zone))); if (neuf && !calm()) l.animate([{opacity:0, transform:"translateY(8px)"}, {opacity:1, transform:"none"}], {duration:240, easing:"cubic-bezier(.2,.7,.2,1)"});
}
/* La page Douleurs : le corps d'abord, puis ce qui a été noté */
function renderDouleurs(){ const B = backTo("profil", "Profil");
  const A = activePains(), all = (DB.pains || []).slice().sort((a, b) => !!a.end - !!b.end || (a.start < b.start ? 1 : -1)), dit = p => p.end ? `Du ${fmtDate(p.start, {day:"numeric", month:"short"})} au ${fmtDate(p.end, {day:"numeric", month:"short"})}, guérie` : `Depuis ${painDays(p) > 1 ? `${painDays(p)} jours` : "aujourd'hui"}, ${painLevel(p)} sur 10`;
  ecris(B + H("Douleurs", A.length ? "Touche un point pour dire comment ça va, ou un autre endroit qui fait mal." : "Rien ne fait mal. Au moindre souci, touche l'endroit : Tako allège ce qui le charge.") + `<div class="su-k co-k co-pg">${coDeux(() => "", "co-n", coPoints(coMal()))}</div>
    ${A.filter(needsDoctor).map(p => `<div class="alert"><b>${esc(painN(p))} :</b> ${painLevel(p) >= 7 ? "douleur forte" : "ça dure"}. Montre-la à un médecin ou à un kiné avant de forcer dessus.</div>`).join("")}
    ${all.length ? `<section class="sec"><h2>${A.length ? "En cours et avant" : "Avant"}</h2><div class="list">${all.map(p => swipe(`<button class="li noic" data-act="pain-edit" data-k="${p.id}"><span><b>${esc(painN(p))}</b><span>${esc(dit(p))}</span></span><span class="chev">${I.chev}</span></button>`, "pain", p.id)).join("")}</div></section>` : ""}`);
}
/* Les touchers de ce fichier (app.js) */
function coClick(a, b, e){
  if (a === "co-m") { const m = coSous(e); state.coM = m && m !== state.coM ? m : null; if (m) hap("tap"); coPose(); return true; }
  if (a === "co-v") { state.coV = b.dataset.v; state.coM = null; render(); return true; }
  if (a === "co-z" || a === "co-n") { const z = coZone(e); if (!z) return true; if (a === "co-n") { painSheet(null); if (!sheetState.pain) return true; } Object.assign(sheetState.pain, {zone:z.k, side:z.side}); hap("tap"); coChoisi(); return true; }
  return false;
}

/* ce que font ses boutons */
agir({
  "pain-side pain-lv": (b, {a, v}) => { sheetState.pain[a.slice(5)] = a === "pain-lv" ? +v : v; setPressed(b); if (!sheetState.pain.id) coChoisi(); },
  "pain-zone": (b, {v}) => { Object.assign(sheetState.pain, {zone:v, side:"deux"}); coChoisi(); },
  "pain-new": () => painSheet(null),
  "pain-edit": (b, {k}) => painSheet((DB.pains || []).find(p => p.id === k)),
  "pain-save": () => { const z = sheetState.pain; if (!z.zone) { toast("Touche l'endroit qui fait mal."); return; } if (!z.lv) { toast("Indique l'intensité."); return; }
      let p = z.id ? DB.pains.find(x => x.id === z.id) : null;
      if (!p) { p = {id:uid("pain"), zone:z.zone, side:z.side, start:today(), end:null, lv:{}}; DB.pains.push(p); }
      p.lv[today()] = z.lv; p.end = null; state.draft = {}; persist(); closeSheet(); render(); toast(z.lv >= 6 ? "Noté. Les exercices qui chargent cette zone sont à remplacer aujourd'hui." : "Noté. Tako allège les exercices concernés."); },
  "pain-heal": () => { const p = DB.pains.find(x => x.id === sheetState.pain?.id); if (p) { p.end = today(); state.draft = {}; persist(); } closeSheet(); render(); toast("Guérie. Reprends progressivement."); }
});
famille("co-", (a, b, {e}) => coClick(a, b, e));
page("profil/corps", renderDouleurs);
