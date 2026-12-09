/* ============================== NUTRITION : TA JOURNÉE EN ASSIETTES ==============================
   Les calories et macros du jour traduites en repas concrets, halal, à partir de ce que Nassim mange vraiment.
   Le petit-déjeuner est fixe. Les autres repas ont des portions qui s'ajustent pour tomber sur la cible du jour.
   Valeurs pour 100 g (poids cru pour les féculents et la viande), ou pour une unité quand u est donné. */
const FOODS = {
  levain:{n:"pain au levain", kcal:250, p:8.5, g:49, l:1.5},
  yaourt:{n:"yaourt protéiné", u:"yaourt protéiné", us:"yaourts protéinés", kcal:80, p:15, g:4, l:.2},
  huile:{n:"huile d'olive", kcal:900, p:0, g:0, l:100},
  miel:{n:"miel", kcal:304, p:.3, g:82, l:0},
  jus:{n:"jus gingembre-mangue", u:"verre de jus gingembre-mangue", us:"verres de jus gingembre-mangue", kcal:100, p:.5, g:24, l:0},
  banane:{n:"banane", u:"banane", us:"bananes", kcal:108, p:1.3, g:25, l:.3},
  poulet:{n:"poulet", kcal:115, p:23.5, g:0, l:1.8, cru:1},
  dinde:{n:"escalope de dinde", kcal:110, p:24, g:0, l:1.5, cru:1},
  boeuf:{n:"bœuf haché 5 %", kcal:125, p:21, g:0, l:5, cru:1},
  thon:{n:"thon au naturel", kcal:116, p:26, g:0, l:1},
  pates:{n:"pâtes", kcal:355, p:12.5, g:71, l:1.5, cru:1},
  semoule:{n:"semoule", kcal:360, p:12, g:72, l:1.5, cru:1},
  riz:{n:"riz", kcal:350, p:7, g:78, l:.6, cru:1},
  pdt:{n:"pommes de terre, en frites à l'air fryer", buy:"pommes de terre", kcal:80, p:2, g:17, l:.1, cru:1},
  patate:{n:"patate douce, en frites à l'air fryer", buy:"patates douces", kcal:86, p:1.6, g:20, l:.1, cru:1},
  oeuf:{n:"œuf", u:"œuf", us:"œufs", kcal:85, p:7.5, g:.4, l:6},
  dattes:{n:"dattes", u:"datte", us:"dattes", kcal:22, p:.2, g:5.3, l:0},
  cacahuete:{n:"beurre de cacahuète", kcal:600, p:25, g:15, l:50},
  amandes:{n:"amandes", kcal:600, p:21, g:9, l:50},
  fromage:{n:"emmental râpé", kcal:380, p:28, g:0, l:30},
  lait:{n:"lait entier", kcal:65, p:3.3, g:4.8, l:3.6, ml:1}
};
/* Ce qui peut s'échanger, à apport équivalent (glucides pour les féculents, protéines pour la viande) */
const SWAPS = {feculent:["pates", "semoule", "riz", "pdt", "patate"], viande:["poulet", "dinde", "boeuf", "thon"], gras:["cacahuete", "amandes"]};
const groupOf = k => Object.keys(SWAPS).find(g => SWAPS[g].includes(k));
/* Le modèle de journée. lo/hi/st : portion min, max et pas (grammes ou unités). Les portions fixes n'ont pas de pas. */
const MEALS = [
  {id:"pdj", n:"Petit-déjeuner", h:"Toujours le même", it:[["levain", 100], ["yaourt", 1], ["huile", 20], ["miel", 8], ["jus", 1], ["banane", 1]]},
  {id:"dej", n:"Déjeuner", h:"Le repas avec viande", it:[["pates", 90, 60, 170, 10], ["poulet", 140], ["huile", 5, 5, 20, 5]]},
  /* Avant le cours : des glucides et un peu de protéines, pas de gras (il ralentit la digestion). Le gras va aux autres repas. */
  {id:"col", n:"Collation", h:"", it:[["dattes", 4, 0, 10, 1], ["banane", 0, 0, 1, 1], ["yaourt", 1, 1, 2, 1]]},
  {id:"din", n:"Dîner", h:"Sans viande : œufs", it:[["pdt", 250, 200, 450, 50], ["oeuf", 3, 3, 5, 1], ["fromage", 0, 0, 30, 15], ["thon", 0, 0, 112, 112], ["huile", 5, 5, 20, 5], ["amandes", 0, 0, 30, 15]]}
];
const NSHAKE = [["lait", 300], ["banane", 1], ["cacahuete", 30, 30, 50, 10], ["miel", 15]];
const fmac = (k, q) => { const f = FOODS[k], m = f.u ? q : q / 100; return {kcal:f.kcal * m, p:f.p * m, g:f.g * m, l:f.l * m}; };
const addM = (a, b) => ({kcal:a.kcal + b.kcal, p:a.p + b.p, g:a.g + b.g, l:a.l + b.l});
const Z = () => ({kcal:0, p:0, g:0, l:0});
/* Échange : même apport principal, arrondi au pas de l'aliment choisi */
function swapQty(from, to, q){
  if (from === to) return q; const g = groupOf(from), key = g === "viande" ? "p" : g === "gras" ? "kcal" : "g";
  const v = fmac(from, q)[key], per = fmac(to, FOODS[to].u ? 1 : 100)[key]; if (!per) return q;
  const raw = FOODS[to].u ? v / per : v / per * 100, st = to === "thon" ? 112 : to === "pdt" || to === "patate" ? 50 : 10;
  return Math.max(st, Math.round(raw / st) * st);
}
/* Construit la journée : portions minimales, puis protéines, puis lipides et glucides jusqu'à la cible */
/* Les grosses journées ne tiennent pas dans 4 repas sans trop de volume : on ajoute alors le shake du soir. */
const SHAKE_MEAL = {id:"shk", n:"Shake du soir", h:"Les grosses journées, après le cours ou avant de dormir", it:NSHAKE};
function mealPlan(dow){ const a = mealPlanWith(dow, false); return a.T.k >= 3300 || a.T.k - a.tot.kcal > 100 ? mealPlanWith(dow, true) : a; }
function mealPlanWith(dow, shake){
  const T = macros(dow), sw = P().swaps || {}, M = (shake ? [...MEALS, SHAKE_MEAL] : MEALS).map(m => ({...m, it:m.it.map(([k, q, lo, hi, st]) => {
    const s = sw[m.id + "." + k], to = s && groupOf(s) === groupOf(k) ? s : k, conv = x => x == null ? x : swapQty(k, to, x);
    const st2 = st && to !== k ? (to === "thon" ? 112 : to === "pdt" || to === "patate" ? 50 : st) : st;
    return {base:k, k:to, q:conv(q), lo:conv(lo), hi:conv(hi), st:st2};
  })}));
  const tot = () => M.reduce((a, m) => m.it.reduce((b, i) => addM(b, fmac(i.k, i.q)), a), Z());
  const lev = f => M.flatMap(m => m.it.filter(i => i.st && f(i)));
  const bump = L => { for (const i of L) if (i.q + i.st <= i.hi) { i.q += i.st; return true; } return false; };
  /* protéines : œufs, yaourt, fromage, thon, dans cet ordre */
  const P_ = ["oeuf", "yaourt", "fromage", "thon"];
  for (let n = 0; n < 12 && tot().p < T.pr - 15; n++) if (!bump(lev(i => P_.includes(i.k)).sort((a, b) => P_.indexOf(a.k) - P_.indexOf(b.k)))) break;
  /* puis lipides et glucides, à tour de rôle selon ce qui manque le plus, jusqu'aux calories */
  const F = lev(i => ["huile", "cacahuete", "amandes"].includes(i.k)), G = lev(i => ["feculent"].includes(groupOf(i.k)) || i.k === "dattes" || i.k === "banane");
  for (let n = 0; n < 80; n++) {
    const t = tot(); if (t.kcal >= T.k - 40) break;
    /* On fait monter la portion la moins remplie par rapport à son maximum : tout grossit un peu plutôt qu'un seul plat énorme.
       Le gras (huile, oléagineux) passe légèrement avant : moins de volume dans l'assiette pour les mêmes calories. */
    const fill = i => (i.q - i.lo) / (i.hi - i.lo || 1) + (F.includes(i) ? -.05 : 0);
    const i = [...F, ...G].filter(i => i.q + i.st <= i.hi).sort((a, b) => fill(a) - fill(b))[0]; if (!i) break; i.q += i.st;
  }
  const t = tot(), comb = typeof daySess === "function" && daySess(dow).some(s => s.type === "combat");
  M.find(m => m.id === "col").h = comb ? "Vers 17 h, 2 h avant le cours" : "Dans l'après-midi";
  return {T, M:M.map(m => ({...m, it:m.it.filter(i => i.q > 0), tot:m.it.reduce((a, i) => addM(a, fmac(i.k, i.q)), Z())})), tot:t, comb};
}
const de = n => /^[aeéèêiouyhœ]/i.test(n) ? "d'" + n : "de " + n;
const qtyTxt = (k, q) => { const f = FOODS[k]; return f.u ? `${q} ${q > 1 ? f.us : f.u}` : f.ml ? `${q} ml ${de(f.n)}` : `${q} g ${de(f.n)}${f.cru ? " (cru)" : ""}`; };
const qtyShort = (k, q) => { const f = FOODS[k]; return f.u ? `${q}` : `${q}${f.ml ? " ml" : " g"}`; };

function mealsCard(){
  const now = new Date().getDay(), dow = state.ndow ?? now, D = mealPlan(dow), r = x => Math.round(x);
  const ok = Math.abs(D.tot.kcal - D.T.k) <= 120;
  return `<section class="sec"><div class="h2row"><h2>Ta journée en assiettes</h2><button class="linkbtn" data-act="n-courses">Courses</button></div>
    <div class="ndays" role="group" aria-label="Jour">${ORDER.map(d => `<button data-act="n-dow" data-v="${d}" aria-pressed="${d === dow}"${d === now ? ' class="td"' : ""}>${DAYN[d].slice(0, 3)}</button>`).join("")}</div>
    <div class="card meals">${D.M.map(m => `<div class="meal"><div class="meal-h"><div><b>${m.n}</b>${m.h ? `<small>${esc(m.h)}</small>` : ""}</div><span>${n0(m.tot.kcal)} kcal · ${r(m.tot.p)} g prot.</span></div>
      <ul>${m.it.map(i => { const g = groupOf(i.k), canSw = m.id !== "pdj" && g; return `<li><span class="q">${esc(qtyShort(i.k, i.q))}</span><span class="f">${esc(FOODS[i.k].u ? (i.q > 1 ? FOODS[i.k].us : FOODS[i.k].u) : FOODS[i.k].n)}${FOODS[i.k].cru ? '<small> cru</small>' : ""}</span>${canSw ? `<button class="sw" data-act="n-swap" data-v="${m.id}.${i.base}" aria-label="Changer ${esc(FOODS[i.k].n)}">${I.swap}</button>` : ""}</li>`; }).join("")}</ul>
      ${m.id === "col" && !D.M.some(z => z.id === "shk") ? `<p class="small nshake">Pas faim ? Garde au moins les dattes et la banane : ce sont elles qui comptent avant le cours. Pas de gras ici, il reste sur l'estomac en sparring.</p>` : ""}</div>`).join("")}
      <div class="meal-t"><span>Total</span><b>${n0(D.tot.kcal)} kcal</b><span>${r(D.tot.p)} g prot. · ${r(D.tot.g)} g gluc. · ${r(D.tot.l)} g lip.</span></div>
      ${ok ? "" : `<p class="small" style="margin:8px 0 0;color:var(--warn-ink)">Écart de ${n0(D.tot.kcal - D.T.k)} kcal avec ta cible : les portions sont au maximum. Ajoute le shake ou un fruit sec.</p>`}
      <p class="small" style="margin:8px 0 0">Légumes à volonté en plus, ils ne comptent presque pas. Touche ⇄ pour changer un aliment, les portions se recalculent.</p>
    </div></section>`;
}
function foodSwapSheet(key){
  const [mid, base] = key.split("."), cur = (P().swaps || {})[key] || base, g = groupOf(base);
  openSheet(`<h2>Remplacer</h2><p class="small">Même apport, la portion est recalculée.</p><div class="list" style="margin-top:12px">${SWAPS[g].map(k => `<button class="li" data-act="n-swap-go" data-v="${key}" data-k="${k}"><span class="ic" style="--k:${k === cur ? "var(--cardio)" : "var(--s3)"}">${k === cur ? I.check : I.swap}</span><span><b>${esc(FOODS[k].n[0].toUpperCase() + FOODS[k].n.slice(1))}</b><span>${esc(qtyTxt(k, swapQty(base, k, 100)))} pour 100 g de ${esc(FOODS[base].n)}</span></span><span></span></button>`).join("")}</div>`);
}
/* Liste de courses : la semaine entière, en unités d'achat */
function coursesText(){
  const S_ = {}; ORDER.forEach(d => mealPlan(d).M.forEach(m => m.it.forEach(i => { S_[i.k] = (S_[i.k] || 0) + i.q; })));
  const out = Object.entries(S_).sort((a, b) => FOODS[a[0]].n.localeCompare(FOODS[b[0]].n)).map(([k, q]) => { const f = FOODS[k];
    if (k === "oeuf") return `${Math.ceil(q / 6) * 6} œufs`;
    if (k === "jus") return `${Math.ceil(q * .2 * 10) / 10} L ${de(f.n)}`.replace(".", ",");
    if (k === "huile") return `${Math.ceil(q / .92 / 50) * 50} ml d'huile d'olive`;
    if (k === "thon") return `${Math.round(q / 112)} boîte${q > 112 ? "s" : ""} de thon au naturel`;
    if (k === "dattes") return `${Math.ceil(q * 8 / 50) * 50} g de dattes (environ ${q})`;
    if (f.u) return `${q} ${q > 1 ? f.us : f.u}`;
    if (f.ml) { const ml = Math.ceil(q / 250) * 250; return `${ml >= 1000 ? (ml / 1000 + " L").replace(".", ",") : ml + " ml"} ${de(f.n)}`; }
    const g = Math.ceil(q / 50) * 50; return `${g >= 1000 ? (Math.round(g / 100) / 10 + " kg").replace(".", ",") : g + " g"} ${de(f.buy || f.n)}`; });
  return out;
}
function coursesSheet(){
  const L = coursesText();
  sheetState.courses = "Courses de la semaine (Kuzushi)\n" + L.map(x => "- " + x).join("\n");
  openSheet(`<h2>Courses de la semaine</h2><p class="small">Calculé sur tes 7 journées en assiettes, avec tes échanges. Légumes en plus.</p>
    <ul class="courses">${L.map((x, j) => `<li><label><input type="checkbox"> <span>${esc(x)}</span></label></li>`).join("")}</ul>
    <button class="btn block" data-act="n-courses-copy">Copier la liste</button>`);
}
/* Le soir : « j'ai mangé comme prévu ? » en un tap. Sert à lire la courbe de poids. */
const eatLog = () => P().eat || {};
function eatCard(force){
  const h = new Date().getHours(), d = today(), v = eatLog()[d];
  if (!force && (h < 19 || v != null)) return "";
  return `<div class="card eat"><div class="row" style="justify-content:space-between;flex-wrap:nowrap"><b>Tu as mangé comme prévu aujourd'hui ?</b></div>
    <div class="seg" style="margin-top:10px" role="group">${[[-1, "Moins"], [0, "Comme prévu"], [1, "Plus"]].map(([k, l]) => `<button data-act="n-eat" data-v="${k}" aria-pressed="${v === k}">${l}</button>`).join("")}</div></div>`;
}
function eatWeek(){ const E = eatLog(), d = Array.from({length:7}, (_, i) => E[addDays(today(), -i)]).filter(v => v != null); return {n:d.length, less:d.filter(v => v < 0).length, more:d.filter(v => v > 0).length}; }
/* Mensurations : une fois par mois, pour savoir si les kilos pris sont du muscle */
const MEAS = [["bras", "Bras", "contracté, au plus gros"], ["cuisse", "Cuisse", "à mi-hauteur, debout"], ["taille", "Taille", "au nombril, ventre relâché"]];
function measList(){ return Object.entries(P().meas || {}).sort((a, b) => a[0] < b[0] ? -1 : 1); }
function measDue(){ const L = measList(); return !L.length || dayDiff(today(), L[L.length - 1][0]) >= 28; }
function measCard(){
  const L = measList(), last = L[L.length - 1], prev = L[L.length - 2], ed = state.measEdit || !L.length;
  return `<section class="sec"><div class="h2row"><h2>Mensurations</h2>${last && !ed ? `<button class="linkbtn" data-act="n-meas-edit">${measDue() ? "Prendre ce mois-ci" : "Modifier"}</button>` : ""}</div><div class="card">
    ${ed ? `<p class="small" style="margin-top:0">Une fois par mois, le matin, avec un mètre de couturière. Avec le poids, ça dit si tu prends du muscle (bras et cuisses montent) ou surtout du gras (la taille monte vite).</p>
      <div class="grid3">${MEAS.map(([k, n, h]) => field("m-" + k, n, last && dayDiff(today(), last[0]) < 28 ? fin(last[1][k]) : "", `data-meas="${k}" inputmode="decimal" placeholder="${last ? fin(last[1][k]) : "cm"}"`, "cm")).join("")}</div>
      <p class="small">${MEAS.map(([, n, h]) => `${n} : ${h}`).join(" · ")}.</p>
      <button class="btn block sm" data-act="n-meas-save">Enregistrer</button>`
    : `<div class="tiles">${MEAS.map(([k, n]) => { const v = num(last[1][k]), p = prev ? num(prev[1][k]) : null, dv = v != null && p != null ? v - p : null; return `<div class="tile"><span>${n}</span><b>${v != null ? f1(v) : "–"}<small> cm</small></b>${dv != null ? `<small class="dlt">${dv >= 0 ? "+" : "−"}${f1(Math.abs(dv))}</small>` : ""}</div>`; }).join("")}</div>
      <p class="small">Le ${esc(fmtDate(last[0], {day:"numeric", month:"long"}))}${prev ? `, comparé au ${esc(fmtDate(prev[0], {day:"numeric", month:"long"}))}` : ""}.${measDue() ? " C'est le moment de les reprendre." : ""}</p>`}
  </div></section>`;
}
