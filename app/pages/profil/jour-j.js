/* Tako · pages/profil/jour-j.js
   Le jour J d'une compétition : ton plan de jeu, et quoi faire entre deux combats.
   ============================== LA COMPÉTITION ==============================
   Deux écrans (refaits en 2.147). La préparation, dans l'ordre du temps : dans combien de jours, ce qu'on fait en ce moment, la suite, le
   poids, le sac. Et le jour J : ton plan de jeu en trois lignes, puis, entre les combats, un minuteur qui dit quoi faire minute par minute
   (respirer, boire, manger, rester chaud, se réveiller) : la récupération entre les combats est ce qui coûte le plus. */
"use strict";
/* ---------- Le jour J ---------- */
const JJ_STEPS = [
  [0, "Marche et souffle", "Ne t'assois pas tout de suite. Marche, mains sur les hanches, et expire plus longtemps que tu n'inspires."],
  [2, "Bois", "Quelques gorgées, 200 à 300 ml en tout : de l'eau avec une pincée de sel et un peu de sucre. Pas une bouteille d'un coup."],
  [5, "Mange si tu as le temps", "Plus de 30 min avant le prochain combat : une banane, 3 ou 4 dattes, ou du pain avec du miel. Moins de 30 min : seulement quelques gorgées."],
  [8, "Reste au chaud", "Sweat sur le dos, bouge un peu, relis ton plan de jeu."],
  [15, "Tiens-toi prêt", "10 min avant ton combat : hanches et épaules, 3 entrées de lutte, 3 sprints de 5 secondes sur place. Le cœur doit remonter avant d'entrer."]
];
const JJ_PH = ["Debout", "Au-dessus", "En dessous"];
const JJ_PLACE = ["Collar tie, poignet, snap down", "Passage extérieur, side control", "Cadrer tôt, single X, finir au-dessus"];
const jjState = () => { const s = P().jj; return s && s.date === today() ? s : null; };
const jjFmt = s => s == null ? "" : `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
const jjAt = el => JJ_STEPS.reduce((a, z, i) => el >= z[0] * 60 ? i : a, 0);
const jjNow = el => { const i = jjAt(el), [, t, x] = JJ_STEPS[i], nx = JJ_STEPS[i + 1]; return `<b>${t}</b><p>${x}</p>${i ? "" : `<div class="jj-breath" aria-hidden="true"><i></i><span class="in">Inspire</span><span class="out">Expire, lentement</span></div>`}${nx ? `<small>Dans ${Math.ceil(nx[0] - el / 60)} min : ${nx[1].charAt(0).toLowerCase() + nx[1].slice(1)}</small>` : ""}`; };
function renderJourJ(){
  const p = P(), pl = p.compGame || {}, s = jjState(), jour = !!s?.n || compPlan()?.days === 0, past = (p.compHist || []).some(h => h.date === today()), ecrit = JJ_PH.map((n, i) => [n, String(pl[i] || "").trim()]).filter(z => z[1]), lire = jour && ecrit.length && !state.jjEd, el = s?.last ? Math.floor((Date.now() - s.last) / 1000) : null, f = s?.f?.[s.n - 1] || {};
  const plan = `<section class="sec"><div class="h2row"><h2>Ton plan de jeu</h2>${jour && ecrit.length ? `<button class="tbtn" data-act="jj-ed">${lire ? "Modifier" : "Terminé"}</button>` : ""}</div>${lire
    ? `<div class="jj-pl">${ecrit.map(([n, t]) => `<div><span>${n}</span><b>${esc(t)}</b></div>`).join("")}</div>`
    : `<div class="card pf-card">${JJ_PH.map((n, i) => `<div class="field"><label for="jjp-${i}">${n}</label><input class="input" id="jjp-${i}" data-jjp="${i}" value="${esc(pl[i] || "")}" maxlength="80" placeholder="${JJ_PLACE[i]}"></div>`).join("")}</div>`}</section>`;
  const go = jour && !past ? `<button class="btn block cta" style="margin-top:16px" data-act="jj-fight">${s?.last ? `Combat ${s.n + 1} terminé` : "Premier combat terminé"}</button>${s?.last ? "" : `<p class="small">Touche-le en sortant du tapis : Tako te guide jusqu'au suivant.</p>`}` : "";
  ecris(backTo("profil", "Compétition", "comp") + `<header class="top" style="padding-top:2px"><div><h1>Jour J</h1>${jour ? "" : `<p class="sub">Écris ton plan maintenant. Le matin de la compétition, cet écran s'ouvre depuis Le jour.</p>`}</div></header>
    ${s?.last && !past ? `<section class="sec jj-r"><h2>Après le combat ${s.n}</h2><b class="jj-clock" id="jjClock">${jjFmt(el)}</b><div id="jjNow" data-i="${jjAt(el)}">${jjNow(el)}</div>
      <div class="seg" role="group" aria-label="Résultat du combat ${s.n}">${[["w", "Gagné"], ["l", "Perdu"]].map(([k, l]) => `<button data-act="jj-res" data-v="${k}" aria-pressed="${f.r === k}">${l}</button>`).join("")}</div>
      <input class="input" style="margin-top:8px" data-jjf="${s.n - 1}" value="${esc(f.how || "")}" maxlength="80" aria-label="Comment ?" placeholder="Comment ? (si tu veux)">${go}</section>${plan}`
      : `${plan}${go}<section class="sec"><h2>Avant le premier combat</h2>${cpRows([["3 h avant", "Un vrai repas que tu connais. Rien de nouveau aujourd'hui."], ["Après la pesée", "Bois par petites gorgées, mange quelque chose de simple."], ["15 min avant", "Échauffement complet, jusqu'à transpirer : entre sur le tapis déjà chaud."]])}</section>`}
    ${jour ? "" : `<section class="sec"><h2>Entre deux combats</h2><p class="su-n">Ce jour-là, un minuteur te le dira au bon moment.</p>${cpRows(JJ_STEPS.map(([m, t]) => [m ? `${m} min` : "Tout de suite", t]))}</section>`}
    ${past ? `<p class="su-n" style="margin-top:20px">Bilan enregistré. Il est dans Profil › Compétition.</p>` : s?.n ? `<button class="btn block line" style="margin-top:22px" data-act="jj-end">La compétition est finie</button>` : ""}`);
  jjTick();
}
function jjTick(){
  clearInterval(jjTick.t); jjTick.t = setInterval(() => {
    const s = jjState(), c = document.getElementById("jjClock"), z = document.getElementById("jjNow"); if (!c || !s?.last) { clearInterval(jjTick.t); return; }
    const el = Math.floor((Date.now() - s.last) / 1000), i = jjAt(el); c.textContent = jjFmt(el);
    if (z && +z.dataset.i !== i) { z.dataset.i = i; z.innerHTML = jjNow(el); frTypo(z); hap("done"); } else { const t = z?.querySelector("small"), nx = JJ_STEPS[i + 1]; if (t && nx) { const m = `Dans ${Math.ceil(nx[0] - el / 60)} min`; if (!t.textContent.replace(/\u00a0/g, " ").startsWith(m)) { z.innerHTML = jjNow(el); frTypo(z); } } }
  }, 1000);
}
/* Le bilan : trois questions, une seule fois, si on veut */
function compBilanSheet(){
  const s = P().jj, F = s?.f || [], w = F.filter(f => f?.r === "w").length, l = F.filter(f => f?.r === "l").length, dit = r => esc(F.filter(f => f?.r === r).map(f => f.how).filter(Boolean).join(" ; "));
  sheetState.cb = {res:null};
  openSheet(`<h2>Bilan de la compétition</h2><p class="small">${s?.n ? `${s.n} combat${s.n > 1 ? "s" : ""}${w + l ? ` : ${w} gagné${w > 1 ? "s" : ""}, ${l} perdu${l > 1 ? "s" : ""}` : ""}. ` : ""}Une phrase suffit, et rien n'est obligatoire.</p>
    <div style="display:flex;flex-direction:column;gap:12px;margin-top:12px">
      <div class="field"><label>Résultat</label>${seg("cb-res", "", [["or", "Or"], ["argent", "Argent"], ["bronze", "Bronze"], ["rien", "Aucune"]])}</div>
      <div class="field"><label for="cbq-w">Ce qui a marché</label><textarea id="cbq-w" placeholder="Ex. : snap down puis dos, deux fois">${dit("w")}</textarea></div>
      <div class="field"><label for="cbq-l">Ce qui t'a mis en difficulté</label><textarea id="cbq-l" placeholder="Ex. : écrasé en demi-garde, cuit au 2e combat">${dit("l")}</textarea></div>
      <div class="field"><label for="cbq-t">À travailler en premier</label><input class="input" id="cbq-t" maxlength="90" placeholder="Ex. : sortir de la demi-garde du dessous"></div>
    </div>
    <button class="btn block" style="margin-top:14px" data-act="jj-save">Enregistrer</button>`);
}
function compBilanGarde(){
  const s = P().jj, F = s?.f || [], g = id => (document.getElementById(id)?.value || "").trim();
  (P().compHist ||= []).push({date:s?.date || today(), res:sheetState.cb?.res, won:g("cbq-w"), lost:g("cbq-l"), work:g("cbq-t"), fights:s?.n || 0, w:F.filter(f => f?.r === "w").length, l:F.filter(f => f?.r === "l").length});
  persist(); closeSheet(); render(); toast("Bilan enregistré.");
}

/* ce que font ses boutons */
agir({
  "jj-fight": () => { const s = jjState() || {date:today(), n:0, f:[]}; s.n++; s.last = Date.now(); P().jj = s; persist(); render(); hap("set"); },
  "jj-res": (b, {v}) => { const s = jjState(); if (!s) return; s.f[s.n - 1] = {...(s.f[s.n - 1] || {}), r:v}; persist(); setPressed(b); },
  "jj-end": () => compBilanSheet(),
  "cb-res": (b, {v}) => { sheetState.cb.res = v; setPressed(b); },
  /* 2.147 : s'appelait cb-save, comme l'enregistrement d'une séance de tapis, qui ne marchait plus */
  "jj-save": () => compBilanGarde(),
  "jj-ed": () => { state.jjEd = !state.jjEd; render(); }
});
champ("[data-jjp]", {frappe: t => { (P().compGame ||= {})[t.dataset.jjp] = t.value; persist(); }});
champ("[data-jjf]", {frappe: t => { const s = jjState(), i = +t.dataset.jjf; if (s) { s.f[i] = {...(s.f[i] || {}), how:t.value}; persist(); } }});
page("profil/jourj", renderJourJ, {seul:1, affiche: () => aniR(aniPg("tapis"), "seance", false)}); /* l'écran du jour J se lit seul */
