/* ============================== NUTRITION : TA JOURNÉE EN ASSIETTES ==============================
   Les calories et macros du jour traduites en repas concrets, halal. Chacun part d'un modèle neutre et le modifie
   (ajouter, retirer, remplacer un aliment, fixer une portion) : les portions « auto » s'ajustent pour tomber sur la cible du jour.
   Valeurs pour 100 g (poids cru pour les féculents et la viande), ou pour une unité quand u est donné.
   r : portion de départ, minimum, maximum et pas, utilisés quand l'aliment est ajouté à un repas. */
const FOODS = {
  flocons:{n:"flocons d'avoine", kcal:370, p:13, g:60, l:7, r:[60, 40, 120, 10]},
  levain:{n:"pain au levain", kcal:250, p:8.5, g:49, l:1.5, r:[100, 50, 200, 25]},
  painc:{n:"pain complet", kcal:240, p:9, g:44, l:2.5, r:[80, 40, 200, 20]},
  pates:{n:"pâtes", kcal:355, p:12.5, g:71, l:1.5, cru:1, r:[90, 60, 170, 10]},
  semoule:{n:"semoule", kcal:360, p:12, g:72, l:1.5, cru:1, r:[90, 60, 170, 10]},
  riz:{n:"riz", kcal:350, p:7, g:78, l:.6, cru:1, r:[90, 60, 170, 10]},
  lentilles:{n:"lentilles", kcal:330, p:24, g:50, l:1.5, cru:1, r:[70, 50, 140, 10]},
  pdt:{n:"pommes de terre", buy:"pommes de terre", kcal:80, p:2, g:17, l:.1, cru:1, r:[250, 200, 500, 50]},
  patate:{n:"patate douce", buy:"patates douces", kcal:86, p:1.6, g:20, l:.1, cru:1, r:[250, 200, 500, 50]},
  poulet:{n:"poulet", kcal:115, p:23.5, g:0, l:1.8, cru:1, r:[140, 100, 220, 20]},
  dinde:{n:"escalope de dinde", kcal:110, p:24, g:0, l:1.5, cru:1, r:[140, 100, 220, 20]},
  boeuf:{n:"bœuf haché 5 %", kcal:125, p:21, g:0, l:5, cru:1, r:[125, 100, 250, 25]},
  saumon:{n:"saumon", kcal:200, p:20, g:0, l:13, cru:1, r:[120, 100, 200, 20]},
  thon:{n:"thon au naturel", kcal:116, p:26, g:0, l:1, r:[112, 0, 224, 112]},
  oeuf:{n:"œuf", u:"œuf", us:"œufs", kcal:85, p:7.5, g:.4, l:6, r:[3, 2, 6, 1]},
  yaourt:{n:"yaourt protéiné", u:"yaourt protéiné", us:"yaourts protéinés", kcal:80, p:15, g:4, l:.2, r:[1, 1, 2, 1]},
  fblanc:{n:"fromage blanc 0 %", kcal:50, p:8, g:4, l:.2, r:[200, 100, 400, 50]},
  fromage:{n:"emmental râpé", kcal:380, p:28, g:0, l:30, r:[20, 0, 40, 10]},
  lait:{n:"lait entier", kcal:65, p:3.3, g:4.8, l:3.6, ml:1, r:[250, 0, 500, 50]},
  banane:{n:"banane", u:"banane", us:"bananes", kcal:108, p:1.3, g:25, l:.3, r:[1, 0, 2, 1]},
  pomme:{n:"pomme", u:"pomme", us:"pommes", kcal:80, p:.4, g:19, l:.3, r:[1, 0, 2, 1]},
  dattes:{n:"dattes", u:"datte", us:"dattes", kcal:22, p:.2, g:5.3, l:0, r:[4, 0, 10, 1]},
  miel:{n:"miel", kcal:304, p:.3, g:82, l:0, r:[10, 0, 30, 5]},
  jus:{n:"jus de fruits", u:"verre de jus de fruits", us:"verres de jus de fruits", kcal:100, p:.5, g:24, l:0, r:[1, 0, 2, 1]},
  huile:{n:"huile d'olive", kcal:900, p:0, g:0, l:100, r:[10, 5, 25, 5]},
  cacahuete:{n:"beurre de cacahuète", kcal:600, p:25, g:15, l:50, r:[15, 0, 45, 15]},
  amandes:{n:"amandes", kcal:600, p:21, g:9, l:50, r:[20, 0, 45, 15]},
  quinoa:{n:"quinoa", kcal:360, p:14, g:60, l:6, cru:1, r:[80, 50, 150, 10]},
  boulgour:{n:"boulgour", kcal:350, p:12, g:70, l:1.5, cru:1, r:[80, 50, 160, 10]},
  muesli:{n:"muesli", kcal:370, p:10, g:62, l:7, r:[60, 30, 120, 10]},
  paindemie:{n:"pain de mie complet", kcal:250, p:9, g:43, l:4, r:[60, 30, 150, 30]},
  wrap:{n:"wrap", u:"wrap", us:"wraps", kcal:180, p:5, g:30, l:4.5, r:[1, 0, 3, 1]},
  galette:{n:"galette de riz", u:"galette de riz", us:"galettes de riz", kcal:35, p:.7, g:7.3, l:.3, r:[3, 0, 8, 1]},
  poischiches:{n:"pois chiches (conserve)", kcal:120, p:7, g:15, l:2.5, r:[150, 100, 300, 50]},
  haricots:{n:"haricots rouges (conserve)", kcal:100, p:7, g:13, l:.5, r:[150, 100, 300, 50]},
  boeuf15:{n:"bœuf haché 15 %", kcal:210, p:18, g:0, l:15, cru:1, r:[125, 100, 250, 25]},
  blancdinde:{n:"blanc de dinde en tranches", kcal:110, p:20, g:1, l:3, r:[60, 0, 160, 20]},
  cabillaud:{n:"cabillaud", kcal:80, p:18, g:0, l:.7, cru:1, r:[150, 100, 250, 25]},
  crevettes:{n:"crevettes", kcal:90, p:20, g:0, l:1, r:[120, 80, 250, 20]},
  sardines:{n:"sardines à l'huile (égouttées)", kcal:210, p:24, g:0, l:13, r:[90, 0, 180, 90]},
  tofu:{n:"tofu", kcal:120, p:13, g:2, l:7, r:[150, 100, 250, 25]},
  whey:{n:"protéine en poudre", kcal:380, p:78, g:8, l:6, r:[30, 0, 60, 30]},
  skyr:{n:"skyr", kcal:60, p:11, g:4, l:.2, r:[150, 100, 450, 50]},
  laitdemi:{n:"lait demi-écrémé", kcal:46, p:3.3, g:4.8, l:1.6, ml:1, r:[250, 0, 500, 50]},
  mozza:{n:"mozzarella", kcal:250, p:18, g:1, l:19, r:[60, 0, 125, 25]},
  comte:{n:"comté", kcal:410, p:27, g:0, l:34, r:[30, 0, 60, 10]},
  orange:{n:"orange", u:"orange", us:"oranges", kcal:60, p:1.2, g:12, l:.2, r:[1, 0, 2, 1]},
  kiwi:{n:"kiwi", u:"kiwi", us:"kiwis", kcal:45, p:.8, g:9, l:.4, r:[2, 0, 3, 1]},
  compote:{n:"compote", u:"compote", us:"compotes", kcal:60, p:.3, g:14, l:.1, r:[1, 0, 2, 1]},
  raisins:{n:"raisins secs", kcal:300, p:3, g:70, l:.5, r:[30, 0, 60, 10]},
  confiture:{n:"confiture", kcal:250, p:.4, g:60, l:0, r:[20, 0, 40, 10]},
  noix:{n:"noix", kcal:680, p:15, g:7, l:65, r:[20, 0, 45, 15]},
  cajou:{n:"noix de cajou", kcal:590, p:18, g:27, l:46, r:[20, 0, 45, 15]},
  avocat:{n:"avocat", kcal:200, p:2, g:2, l:20, r:[70, 0, 140, 35]},
  beurre:{n:"beurre", kcal:740, p:.7, g:.7, l:82, r:[10, 0, 20, 5]},
  chocolat:{n:"chocolat noir", kcal:570, p:8, g:34, l:42, r:[20, 0, 40, 10]}
};
/* Ce qui peut s'échanger, à apport équivalent (glucides pour les féculents et les fruits, protéines pour la viande et les laitages) */
const SWAPS = {feculent:["flocons", "muesli", "levain", "painc", "paindemie", "wrap", "galette", "pates", "semoule", "riz", "quinoa", "boulgour", "lentilles", "poischiches", "haricots", "pdt", "patate"],
  viande:["poulet", "dinde", "blancdinde", "boeuf", "boeuf15", "saumon", "cabillaud", "crevettes", "thon", "sardines", "oeuf", "tofu"],
  laitage:["yaourt", "skyr", "fblanc", "lait", "laitdemi", "mozza", "comte", "fromage", "whey"], fruit:["banane", "pomme", "orange", "kiwi", "compote", "dattes", "raisins", "jus", "miel", "confiture"],
  gras:["huile", "beurre", "cacahuete", "amandes", "noix", "cajou", "avocat", "chocolat"], autre:[]};
const FGROUPS = [["feculent", "Féculents"], ["viande", "Viande, poisson, œufs"], ["laitage", "Laitages"], ["fruit", "Fruits et sucré"], ["gras", "Gras"], ["autre", "Autres"]];
/* Les aliments créés par chacun (P().foods) rejoignent le catalogue et le groupe choisi. */
function syncFoods(){ const mine = P().foods || {}; for (const k in FOODS) if (FOODS[k].mine && !mine[k]) delete FOODS[k]; Object.assign(FOODS, mine); }
const swapList = g => [...(SWAPS[g] || []), ...Object.keys(P().foods || {}).filter(k => P().foods[k].grp === g)];
const groupOf = k => FOODS[k]?.mine ? FOODS[k].grp : Object.keys(SWAPS).find(g => SWAPS[g].includes(k));
const fStep = k => FOODS[k].r?.[3] || 10;
/* Le modèle neutre. [aliment, portion de départ, min, max, pas] : sans pas, la portion est fixe. */
const MEALS = [
  {id:"pdj", n:"Petit-déjeuner", h:"", it:[["flocons", 60, 40, 120, 10], ["lait", 250], ["banane", 1], ["cacahuete", 15, 15, 30, 15]]},
  {id:"dej", n:"Déjeuner", h:"", it:[["riz", 90, 60, 170, 10], ["poulet", 140, 140, 200, 20], ["huile", 5, 5, 20, 5]]},
  /* Avant le cours : des glucides et un peu de protéines, pas de gras (il ralentit la digestion). Le gras va aux autres repas. */
  {id:"col", n:"Collation", h:"", it:[["dattes", 4, 0, 10, 1], ["banane", 0, 0, 1, 1], ["yaourt", 1, 1, 2, 1]]},
  {id:"din", n:"Dîner", h:"", it:[["pdt", 250, 200, 450, 50], ["oeuf", 3, 3, 5, 1], ["fromage", 0, 0, 30, 10], ["huile", 5, 5, 20, 5], ["amandes", 0, 0, 30, 15]]}
];
const mealItems = id => (P().meals || {})[id] || MEALS.find(m => m.id === id).it;
const NSHAKE = [["lait", 300], ["banane", 1], ["cacahuete", 30, 30, 50, 10], ["miel", 15]];
const fmac = (k, q) => { const f = FOODS[k], m = f.u ? q : q / 100; return {kcal:f.kcal * m, p:f.p * m, g:f.g * m, l:f.l * m}; };
const addM = (a, b) => ({kcal:a.kcal + b.kcal, p:a.p + b.p, g:a.g + b.g, l:a.l + b.l});
const Z = () => ({kcal:0, p:0, g:0, l:0});
/* Ce qu'apporte surtout un aliment : protéines, gras ou glucides (sert à savoir quelle portion monter) */
const fRole = k => { const f = FOODS[k]; return f.p * 4 / f.kcal >= .28 ? "p" : f.l * 9 / f.kcal >= .6 ? "l" : "g"; };
/* Échange : même apport principal, arrondi au pas de l'aliment choisi */
function swapQty(from, to, q){
  if (from === to) return q; const key = fRole(from) === "p" ? "p" : fRole(from) === "l" ? "kcal" : "g";
  const v = fmac(from, q)[key], per = fmac(to, FOODS[to].u ? 1 : 100)[key]; if (!per) return q;
  const raw = FOODS[to].u ? v / per : v / per * 100, st = fStep(to);
  return Math.max(st, Math.round(raw / st) * st);
}
/* Construit la journée : portions de départ, puis protéines, puis lipides et glucides jusqu'à la cible */
/* Les grosses journées ne tiennent pas dans 4 repas sans trop de volume : on ajoute alors le shake du soir. */
const SHAKE_MEAL = {id:"shk", n:"Shake du soir", h:"Les grosses journées, après le cours ou avant de dormir", it:NSHAKE};
function mealPlan(dow){ const a = mealPlanWith(dow, false); return a.T.k >= 3300 || a.T.k - a.tot.kcal > 100 ? mealPlanWith(dow, true) : a; }
function mealPlanWith(dow, shake){
  syncFoods();
  const T = macros(dow), sw = P().swaps || {}, base = MEALS.map(m => ({...m, it:mealItems(m.id)}));
  const M = (shake ? [...base, SHAKE_MEAL] : base).map(m => ({...m, it:m.it.filter(([k]) => FOODS[k]).map(([k, q, lo, hi, st]) => {
    const s = sw[m.id + "." + k], to = s && FOODS[s] && groupOf(s) === groupOf(k) ? s : k, conv = x => x == null ? x : x === 0 ? 0 : swapQty(k, to, x);
    return {base:k, k:to, q:conv(q), lo:conv(lo), hi:conv(hi), st:st && to !== k ? fStep(to) : st};
  })}));
  const tot = () => M.reduce((a, m) => m.it.reduce((b, i) => addM(b, fmac(i.k, i.q)), a), Z());
  const lev = f => M.flatMap(m => m.it.filter(i => i.st && f(i)));
  const fill = i => (i.q - i.lo) / (i.hi - i.lo || 1);
  /* protéines : la portion la moins remplie d'abord */
  const Pr = lev(i => fRole(i.k) === "p");
  for (let n = 0; n < 24 && tot().p < T.pr - 15; n++) { const i = Pr.filter(i => i.q + i.st <= i.hi && fmac(i.k, i.st).kcal <= T.k - tot().kcal + 80).sort((a, b) => fill(a) - fill(b))[0]; if (!i) break; i.q += i.st; }
  /* puis lipides et glucides, à tour de rôle selon ce qui manque le plus, jusqu'aux calories */
  const F = lev(i => fRole(i.k) === "l"), G = lev(i => fRole(i.k) === "g");
  for (let n = 0; n < 120; n++) {
    const t = tot(); if (t.kcal >= T.k - 40) break;
    /* On fait monter la portion la moins remplie par rapport à son maximum : tout grossit un peu plutôt qu'un seul plat énorme.
       Le gras (huile, oléagineux) passe légèrement avant : moins de volume dans l'assiette pour les mêmes calories. */
    const f2 = i => fill(i) + (F.includes(i) ? -.05 : 0);
    /* une portion qui ferait dépasser la cible de plus de 80 kcal n'est pas montée (une pièce entière, un plat) */
    const i = [...F, ...G].filter(i => i.q + i.st <= i.hi && fmac(i.k, i.st).kcal <= T.k - t.kcal + 80).sort((a, b) => f2(a) - f2(b))[0]; if (!i) break; i.q += i.st;
  }
  const t = tot(), comb = typeof daySess === "function" && daySess(dow).some(s => s.type === "combat");
  const col = M.find(m => m.id === "col"); if (col) col.h = comb ? `Vers ${hmTxt(colAt())}, 2 h avant le cours` : "Dans l'après-midi";
  return {T, M:M.map(m => ({...m, it:m.it.filter(i => i.q > 0), tot:m.it.reduce((a, i) => addM(a, fmac(i.k, i.q)), Z())})), tot:t, comb};
}
/* ---------- Créer ses aliments ----------
   Quatre nombres, ceux de l'étiquette (colonne « pour 100 g »), ou pour une pièce / une portion (un plat maison, une barre…). */
const NEW_U = [["g", "Pour 100 g"], ["ml", "Pour 100 ml"], ["px", "Par pièce"]];
function foodForm(id, k){
  syncFoods(); const f = k && FOODS[k]?.mine ? FOODS[k] : null, F = sheetState.nf ||= {u:f ? (f.px ? "px" : f.ml ? "ml" : "g") : "g", grp:f?.grp || "autre"};
  const inp = (n, l, v, a = 'inputmode="decimal"', u = "") => field("nf-" + n, l, v ?? "", a, u);
  openSheet(`<h2>${f ? "Modifier l'aliment" : "Nouvel aliment"}</h2><p class="small">Recopie l'étiquette. Il restera dans ta liste pour tous tes repas.</p>
    <div style="display:flex;flex-direction:column;gap:12px;margin-top:12px">
      ${inp("n", "Nom", f?.n, 'maxlength="40" placeholder="Ex. : skyr à la vanille, couscous maison"')}
      <div class="field"><label>Valeurs</label>${seg("nf-u", F.u, NEW_U)}</div>
      <div class="grid2">${inp("kcal", "Calories", f?.kcal, 'inputmode="decimal"', "kcal")}${inp("p", "Protéines", f?.p, 'inputmode="decimal"', "g")}</div>
      <div class="grid2">${inp("g", "Glucides", f?.g, 'inputmode="decimal"', "g")}${inp("l", "Lipides", f?.l, 'inputmode="decimal"', "g")}</div>
      <div class="field"><label>Famille</label><div class="chips">${FGROUPS.map(([g, n]) => `<button class="chip" data-act="nf-grp" data-v="${g}" aria-pressed="${F.grp === g}">${esc(n)}</button>`).join("")}</div>
        <p class="small" style="margin-top:4px">Sert à proposer des échanges avec les aliments de la même famille.</p></div>
      <p class="small" id="nf-err" style="margin:0;color:var(--warn-ink)"></p>
      <button class="btn block" data-act="nf-save" data-v="${id}" data-k="${k || ""}">${f ? "Enregistrer" : "Créer et ajouter au repas"}</button>
      ${f ? `<button class="btn block line" data-act="nf-del" data-k="${k}">Supprimer cet aliment de partout</button>` : ""}</div>`);
}
/* Lit le formulaire. Renvoie un message d'erreur, ou rien si c'est enregistré. */
function foodSave(id, k){
  const v = n => document.getElementById("nf-" + n)?.value.trim() ?? "", x = n => num(v(n).replace(",", ".")), F = sheetState.nf || {u:"g", grp:"autre"};
  const n = v("n"), kcal = x("kcal"), p = x("p") ?? 0, g = x("g") ?? 0, l = x("l") ?? 0;
  if (!n) return "Donne-lui un nom.";
  if (!(kcal > 0)) return "Indique les calories.";
  if ([p, g, l].some(z => z < 0) || (F.u !== "px" && p + g + l > 100)) return "Les valeurs ne collent pas : plus de 100 g de nutriments pour 100 g.";
  const est = p * 4 + g * 4 + l * 9; if (est && Math.abs(est - kcal) / kcal > .35) return `Les calories (${kcal}) et les macros (environ ${Math.round(est)} kcal) ne collent pas : vérifie l'étiquette.`;
  const key = k || "m" + Date.now().toString(36), r = F.u === "px" ? [1, 0, 4, 1] : F.u === "ml" ? [200, 0, 600, 50] : [100, 0, 400, 10];
  const food = {n, kcal, p, g, l, grp:F.grp, mine:1, r, ...(F.u === "px" ? {u:n, us:n, px:1} : F.u === "ml" ? {ml:1} : {})};
  const pr = P(); pr.foods = {...(pr.foods || {}), [key]:food}; syncFoods();
  if (!k && id) mealAdd(id, key);
  return null;
}
function foodDelete(k){ const p = P(); if (p.foods) delete p.foods[k]; Object.keys(p.meals || {}).forEach(id => { p.meals[id] = p.meals[id].filter(x => x[0] !== k); });
  Object.keys(p.swaps || {}).forEach(s => { if (p.swaps[s] === k || s.endsWith("." + k)) delete p.swaps[s]; }); syncFoods(); }

/* ---------- Modifier ses repas ---------- */
function mealsEdit(id){ const p = P(); p.meals ||= {}; if (!p.meals[id]) p.meals[id] = mealItems(id).map(x => [...x]); return p.meals[id]; }
/* Une pièce ou un plat entier est ajouté en portion fixe : on n'en mange pas « 2,3 ». Le reste s'ajuste. */
function mealAdd(id, k){ const L = mealsEdit(id); if (L.some(x => x[0] === k)) return; const [d, , hi, st] = FOODS[k].r; L.push(FOODS[k].px ? [k, 1] : [k, d, d, Math.max(d, hi), st]); }
function mealDel(id, k){ const L = mealsEdit(id), j = L.findIndex(x => x[0] === k); if (j >= 0) L.splice(j, 1); if (P().swaps) delete P().swaps[id + "." + k]; }
/* Fixe : une portion qui ne bouge plus. Auto : elle part de là et monte jusqu'au maximum de l'aliment si la journée en a besoin. */
function mealMode(id, k, fixed){ const L = mealsEdit(id), x = L.find(x => x[0] === k); if (!x) return; const [, , hi, st] = FOODS[k].r, q = Math.max(x[1], fixed ? st : 0) || st;
  L[L.indexOf(x)] = fixed ? [k, q] : [k, q, q, Math.max(q, hi), st]; }
function mealQty(id, k, d){ const L = mealsEdit(id), x = L.find(x => x[0] === k); if (!x) return; const st = fStep(k), q = Math.max(st, x[1] + d * st);
  x[1] = q; if (x.length > 2) { x[2] = q; x[3] = Math.max(q, x[3]); } }
function mealItemSheet(key){
  syncFoods();
  const [id, k] = key.split("."), x = mealItems(id).find(x => x[0] === k); if (!x) return closeSheet();
  const f = FOODS[k], fixed = x.length <= 2, m = MEALS.find(m => m.id === id), u = f.u ? "" : f.ml ? " ml" : " g";
  openSheet(`<h2>${esc(f.n[0].toUpperCase() + f.n.slice(1))}</h2><p class="small">${esc(m.n)}</p>
    <div class="field" style="margin-top:12px"><label>Portion</label>${seg("n-it-mode", fixed ? "f" : "a", [["a","Auto"],["f","Fixe"]], `data-k="${key}"`)}
      <p class="small" style="margin-top:6px">${fixed ? "Toujours la même quantité, quelle que soit la journée." : `Part de la quantité ci-dessous et monte jusqu'à ${f.r[2]}${u} si la journée demande plus.`}</p></div>
    <div class="stepper" style="margin-top:6px"><button class="btn sec" data-act="n-it-q" data-v="${key}" data-d="-1" aria-label="Moins">−</button><b>${esc(f.u ? qtyTxt(k, x[1]) : x[1] + u)}</b><button class="btn sec" data-act="n-it-q" data-v="${key}" data-d="1" aria-label="Plus">+</button></div>
    <button class="btn block line" style="margin-top:16px" data-act="n-it-del" data-v="${key}">Retirer de ce repas</button>
    ${f.mine ? `<button class="btn block sec" style="margin-top:8px" data-act="n-new" data-v="${id}" data-k="${k}">Modifier les valeurs de cet aliment</button>` : ""}`);
}
function mealAddSheet(id){
  syncFoods();
  const m = MEALS.find(m => m.id === id), has = new Set(mealItems(id).map(x => x[0]));
  openSheet(`<h2>Ajouter au ${esc(m.n.toLowerCase())}</h2><p class="small">La portion s'ajuste toute seule à ta journée. Tu pourras la fixer ensuite.</p>
    <button class="btn block line" style="margin-top:12px" data-act="n-new" data-v="${id}">${I.add}Créer un aliment</button>
    ${FGROUPS.map(([g, n]) => { const L = swapList(g).filter(k => FOODS[k] && !has.has(k)); return L.length ? `<div class="eyebrow" style="margin:14px 0 6px">${n}</div><div class="chips">${L.map(k => `<button class="chip${FOODS[k].mine ? " mine" : ""}" data-act="n-add-go" data-v="${id}" data-k="${k}">${esc(FOODS[k].n)}</button>`).join("")}</div>` : ""; }).join("")}`);
}
const de = n => /^[aeéèêiouyhœ]/i.test(n) ? "d'" + n : "de " + n;
const qtyTxt = (k, q) => { const f = FOODS[k]; return f.px ? `${q} × ${f.n}` : f.u ? `${q} ${q > 1 ? f.us : f.u}` : f.ml ? `${q} ml ${de(f.n)}` : `${q} g ${de(f.n)}${f.cru ? " (cru)" : ""}`; };
const qtyShort = (k, q) => { const f = FOODS[k]; return f.px ? `${q} ×` : f.u ? `${q}` : `${q}${f.ml ? " ml" : " g"}`; };

function mealsCard(){
  const now = new Date().getDay(), dow = state.ndow ?? now, D = mealPlan(dow), r = x => Math.round(x), ed = !!state.mEdit;
  const ok = Math.abs(D.tot.kcal - D.T.k) <= 120;
  return `<section class="sec"><div class="h2row"><h2>Ta journée en assiettes</h2>${ed ? `<button class="btn sm" data-act="n-edit">Terminé</button>` : `<span class="h2acts"><button class="ibtn" data-act="n-courses" aria-label="Liste de courses">${I.cart}</button><button class="ibtn" data-act="n-edit" aria-label="Modifier les repas">${I.pencil}</button></span>`}</div>
    <div class="ndays" role="group" aria-label="Jour">${ORDER.map(d => `<button data-act="n-dow" data-v="${d}" aria-pressed="${d === dow}"${d === now ? ' class="td"' : ""}>${DAYN[d].slice(0, 3)}</button>`).join("")}</div>
    <div class="card meals">${D.M.filter(m => ed || m.it.length).map(m => `<div class="meal"><div class="meal-h"><div><b>${m.n}</b>${m.h ? `<small>${esc(m.h)}</small>` : ""}</div><span>${n0(m.tot.kcal)} kcal · ${r(m.tot.p)} g prot.</span></div>
      <ul>${m.it.map(i => { const nm = esc(FOODS[i.k].u ? (i.q > 1 ? FOODS[i.k].us : FOODS[i.k].u) : FOODS[i.k].n) + (FOODS[i.k].cru ? '<small> cru</small>' : "");
        if (ed && m.id !== "shk") return `<li><button class="meal-ed" data-act="n-it" data-v="${m.id}.${i.base}"><span class="q">${esc(qtyShort(i.k, i.q))}</span><span class="f">${nm}</span><small class="md">${i.st ? "auto" : "fixe"}</small>${I.chev}</button></li>`;
        return groupOf(i.k) ? `<li><button class="meal-sw" data-act="n-swap" data-v="${m.id}.${i.base}" aria-label="Changer ${esc(FOODS[i.k].n)}"><span class="q">${esc(qtyShort(i.k, i.q))}</span><span class="f">${nm}</span><i class="msw">${I.swap}</i></button></li>` : `<li><span class="q">${esc(qtyShort(i.k, i.q))}</span><span class="f">${nm}</span></li>`; }).join("")}</ul>
      ${ed && m.id !== "shk" ? `<button class="linkbtn meal-add" data-act="n-add" data-v="${m.id}">${I.add} Ajouter un aliment</button>` : ""}
      ${m.id === "col" && D.comb && !ed && !D.M.some(z => z.id === "shk") ? `<p class="small nshake">Pas faim ? Garde au moins les fruits : ce sont les glucides qui comptent avant le cours. Pas de gras ici, il reste sur l'estomac en sparring.</p>` : ""}</div>`).join("")}
      <div class="meal-t"><span>Total</span><b>${n0(D.tot.kcal)} kcal</b><span>${r(D.tot.p)} g prot. · ${r(D.tot.g)} g gluc. · ${r(D.tot.l)} g lip.</span></div>
      ${ok ? "" : `<p class="small" style="margin:8px 0 0;color:var(--warn-ink)">Écart de ${n0(D.tot.kcal - D.T.k)} kcal avec ta cible : les portions sont au maximum. Ajoute le shake ou un fruit sec.</p>`}
      <p class="small" style="margin:8px 0 0">${ed ? `Touche un aliment pour fixer sa portion ou le retirer. Les portions « auto » se répartissent ce qu'il faut pour tomber sur ta cible.${P().meals ? ` <button class="linkbtn" data-act="n-reset">Revenir au modèle de départ</button>` : ""}` : "Légumes à volonté en plus, ils ne comptent presque pas. Touche un aliment pour le changer, les portions se recalculent ; le crayon, en haut, pour composer tes propres repas."}</p>
    </div></section>`;
}
function foodSwapSheet(key){
  const [mid, base] = key.split("."), cur = (P().swaps || {})[key] || base, g = groupOf(base), b0 = FOODS[base].u ? 1 : 100;
  openSheet(`<h2>Remplacer</h2><p class="small">Même apport, la portion est recalculée.</p><div class="list" style="margin-top:12px">${swapList(g).map(k => `<button class="li" data-act="n-swap-go" data-v="${key}" data-k="${k}"><span class="ic" style="--k:${k === cur ? "var(--cardio)" : "var(--s3)"}">${k === cur ? I.check : I.swap}</span><span><b>${esc(FOODS[k].n[0].toUpperCase() + FOODS[k].n.slice(1))}</b><span>${esc(qtyTxt(k, swapQty(base, k, b0)))} pour ${esc(qtyTxt(base, b0).replace(" (cru)", ""))}</span></span><span></span></button>`).join("")}</div>`);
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
      <div class="grid3" style="margin-top:12px">${MEAS.map(([k, n, h]) => field("m-" + k, n, last && dayDiff(today(), last[0]) < 28 ? fin(last[1][k]) : "", `data-meas="${k}" inputmode="decimal" placeholder="${last ? fin(last[1][k]) : "–"}"`, "cm")).join("")}</div>
      <p class="small">${MEAS.map(([, n, h]) => `${n} : ${h}`).join(" · ")}.</p>
      <button class="btn block sm" style="margin-top:12px" data-act="n-meas-save">Enregistrer</button>`
    : `<div class="tiles">${MEAS.map(([k, n]) => { const v = num(last[1][k]), p = prev ? num(prev[1][k]) : null, dv = v != null && p != null ? v - p : null; return `<div class="tile"><span>${n}</span><b>${v != null ? f1(v) : "–"}<small> cm</small></b>${dv != null ? `<small class="dlt">${dv >= 0 ? "+" : "−"}${f1(Math.abs(dv))}</small>` : ""}</div>`; }).join("")}</div>
      <p class="small">Le ${esc(fmtDate(last[0], {day:"numeric", month:"long"}))}${prev ? `, comparé au ${esc(fmtDate(prev[0], {day:"numeric", month:"long"}))}` : ""}.${measDue() ? " C'est le moment de les reprendre." : ""}</p>`}
  </div></section>`;
}
