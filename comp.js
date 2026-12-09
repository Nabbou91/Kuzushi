/* ============================== JOUR DE COMPÉTITION ==============================
   Un écran pour le jour J : le plan de jeu en 3 lignes, puis, entre les combats, un minuteur qui dit quoi faire
   minute par minute (respirer, boire, manger, rester chaud, se réveiller). Nassim récupère mal entre les combats :
   c'est le cœur de l'écran. Après la compét, un bilan en 3 questions qui peut devenir le thème du mois suivant. */
const JJ_STEPS = [
  [0, "Marche et souffle", "Ne t'assois pas tout de suite. Marche, mains sur la tête ou sur les hanches, et suis la respiration : expiration plus longue que l'inspiration."],
  [2, "Bois", "Quelques gorgées, 200 à 300 ml au total : eau avec une pincée de sel et un peu de sucre, ou boisson de l'effort. Pas une bouteille d'un coup."],
  [5, "Mange si tu as le temps", "Plus de 30 minutes avant le prochain combat : une banane, 3 ou 4 dattes, ou du pain avec du miel. Moins de 30 minutes : seulement quelques gorgées."],
  [8, "Reste au chaud", "Sweat sur le dos, bouge un peu. Relis ton plan de jeu. Regarde ton prochain adversaire si tu peux, sans t'épuiser à le faire."],
  [15, "Tiens-toi prêt", "10 minutes avant ton combat : mobilité des hanches et des épaules, 3 entrées de lutte, 3 sprints de 5 secondes sur place. Le cœur doit remonter avant d'entrer."]
];
const JJ_PH = ["Debout", "Au-dessus", "En dessous"];
const JJ_PLACE = ["Ex. : collar tie, poignet, snap down ou duck under", "Ex. : passer par l'extérieur, side control, puis le dos", "Ex. : cadrer tôt, single X, finir au-dessus"];
const jjState = () => { const s = P().jj; return s && s.date === today() ? s : null; };
function jjCard(){
  const c = compPlan(); if (!c || c.days !== 0) return "";
  return `<button class="card jj-in" data-act="go" data-tab="profil" data-sub="jourj"><span class="eyebrow">Jour de compét</span><b>Ouvre l'écran du jour J</b><small>Ton plan de jeu, et quoi faire entre chaque combat.</small>${I.chev}</button>`;
}
function renderJourJ(){
  const p = P(), pl = p.compGame || {}, s = jjState(), past = (p.compHist || []).find(h => h.date === today());
  const el = s?.last ? Math.floor((Date.now() - s.last) / 1000) : null;
  view().innerHTML = backTo("profil", "Profil") + `<header class="top" style="padding-top:2px"><div><div class="eyebrow">${esc(fmtDate(today(), {weekday:"long", day:"numeric", month:"long"}))}</div><h1>Jour J</h1></div></header>
    <section class="sec"><h2>Ton plan de jeu</h2><div class="card jj-plan">${JJ_PH.map((n, i) => `<div class="field"><label for="jjp-${i}">${n}</label><input class="input" id="jjp-${i}" data-jjp="${i}" value="${esc(pl[i] || "")}" maxlength="80" placeholder="${JJ_PLACE[i]}"></div>`).join("")}</div></section>
    <section class="sec"><h2>Avant le premier combat</h2><div class="card"><ol class="steps">
      <li><b>3 h avant :</b> un vrai repas que tu connais. Rien de nouveau aujourd'hui.</li>
      <li><b>Après la pesée :</b> bois par petites gorgées, mange quelque chose de simple.</li>
      <li><b>15 min avant :</b> échauffement complet, jusqu'à transpirer. Tu dois entrer sur le tapis déjà chaud.</li></ol></div></section>
    <section class="sec"><h2>Entre les combats</h2>
      ${s?.last ? `<div class="card jj-rec"><div class="jj-top"><span class="eyebrow">Après le combat ${s.n}</span><b class="jj-clock" id="jjClock">${jjFmt(el)}</b></div>
        <div class="jj-breath" aria-hidden="true"><i></i><span class="in">Inspire</span><span class="out">Expire, lentement</span></div>
        <ol class="jj-steps">${JJ_STEPS.map(([m, t, x], i) => `<li data-m="${m}" class="${el >= m * 60 ? (i < JJ_STEPS.length - 1 && el >= JJ_STEPS[i + 1][0] * 60 ? "done" : "on") : ""}"><span>${m ? m + " min" : "Tout de suite"}</span><b>${t}</b><p>${x}</p></li>`).join("")}</ol>
        <div class="seg" role="group" aria-label="Résultat du combat ${s.n}">${[["w", "Gagné"], ["l", "Perdu"]].map(([k, l]) => `<button data-act="jj-res" data-v="${k}" aria-pressed="${s.f?.[s.n - 1]?.r === k}">${l}</button>`).join("")}</div>
        <input class="input" style="margin-top:8px" data-jjf="${s.n - 1}" value="${esc(s.f?.[s.n - 1]?.how || "")}" maxlength="80" placeholder="En un mot : comment ? (ex. : soumis en guillotine, points sur un passage)">
      </div>` : ""}
      <button class="btn block" style="margin-top:10px" data-act="jj-fight">${s?.last ? `Combat ${s.n + 1} terminé` : "Premier combat terminé"}</button>
      <p class="small">Touche ce bouton dès que tu sors du tapis : le minuteur repart et te guide jusqu'au suivant.</p></section>
    ${s?.n ? `<section class="sec">${past ? `<div class="card"><b>Bilan enregistré.</b><p class="small">Il est dans Profil → Compétition.</p></div>` : `<button class="btn block line" data-act="jj-end">La compét est finie : faire le bilan</button>`}</section>` : ""}`;
  jjTick();
}
const jjFmt = s => s == null ? "" : `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
function jjTick(){
  clearInterval(jjTick.t); jjTick.t = setInterval(() => {
    const s = jjState(), c = document.getElementById("jjClock"); if (!c || !s?.last) { clearInterval(jjTick.t); return; }
    const el = Math.floor((Date.now() - s.last) / 1000); c.textContent = jjFmt(el);
    document.querySelectorAll(".jj-steps li").forEach((li, i, all) => { const m = +li.dataset.m * 60, nx = all[i + 1] ? +all[i + 1].dataset.m * 60 : Infinity; li.className = el >= nx ? "done" : el >= m ? "on" : ""; });
  }, 1000);
}
/* Bilan de compétition : 3 questions */
function compBilanSheet(){
  const s = jjState(), F = s?.f || [], w = F.filter(f => f?.r === "w").length, l = F.filter(f => f?.r === "l").length;
  sheetState.cb = {res:null};
  openSheet(`<h2>Bilan de la compét</h2><p class="small">${s?.n ? `${s.n} combat${s.n > 1 ? "s" : ""}${w + l ? ` : ${w} gagné${w > 1 ? "s" : ""}, ${l} perdu${l > 1 ? "s" : ""}` : ""}.` : ""} Trois questions, une phrase chacune.</p>
    <div style="display:flex;flex-direction:column;gap:12px;margin-top:12px">
      <div class="field"><label>Résultat</label>${seg("cb-res", "", [["or", "Or"], ["argent", "Argent"], ["bronze", "Bronze"], ["rien", "Sans médaille"]])}</div>
      <div class="field"><label for="cbq-w">Comment tu as gagné tes points ou tes combats</label><textarea id="cbq-w" placeholder="Ex. : snap down puis dos, deux fois">${esc(F.filter(f => f?.r === "w").map(f => f.how).filter(Boolean).join(" ; "))}</textarea></div>
      <div class="field"><label for="cbq-l">Comment tu as perdu, ou ce qui t'a mis en difficulté</label><textarea id="cbq-l" placeholder="Ex. : écrasé en demi-garde, j'ai cuit au 2e combat">${esc(F.filter(f => f?.r === "l").map(f => f.how).filter(Boolean).join(" ; "))}</textarea></div>
      <div class="field"><label for="cbq-t">La chose à travailler en premier</label><input class="input" id="cbq-t" maxlength="90" placeholder="Ex. : sortir de la demi-garde du dessous"></div>
    </div>
    <button class="btn block" style="margin-top:14px" data-act="cb-save">Enregistrer</button>`);
}
function compHistCard(){
  const H = (P().compHist || []).slice().sort((a, b) => a.date < b.date ? 1 : -1); if (!H.length) return "";
  const med = {or:"Or", argent:"Argent", bronze:"Bronze", rien:"Sans médaille"};
  return `<section class="sec"><h2>Tes compétitions</h2><div class="list">${H.map(h => `<div class="card ch"><div class="row" style="justify-content:space-between;flex-wrap:nowrap"><b>${esc(fmtDate(h.date, {day:"numeric", month:"long", year:"numeric"}))}</b><span class="small" style="margin:0">${esc(med[h.res] || "")}${h.fights ? ` · ${h.w || 0}–${h.l || 0}` : ""}</span></div>
    ${h.won ? `<p class="small"><b>Gagné :</b> ${esc(h.won)}</p>` : ""}${h.lost ? `<p class="small"><b>Difficile :</b> ${esc(h.lost)}</p>` : ""}${h.work ? `<p class="small"><b>À travailler :</b> ${esc(h.work)}</p>` : ""}</div>`).join("")}</div></section>`;
}
