/* ============================== LA COMPÉTITION ==============================
   Deux écrans (refaits en 2.147). La préparation, dans l'ordre du temps : dans combien de jours, ce qu'on fait en ce moment, la suite, le
   poids, le sac. Et le jour J : ton plan de jeu en trois lignes, puis, entre les combats, un minuteur qui dit quoi faire minute par minute
   (respirer, boire, manger, rester chaud, se réveiller) : la récupération entre les combats est ce qui coûte le plus. */
"use strict";
const COMP_BORNES = {loin:[999, 57], prepa:[56, 22], affutage:[21, 8], semaine:[7, 1]}; /* de … à … jours avant (compPlan, core.js) */
const cpD = (d, o = {day:"numeric", month:"long"}) => esc(fmtDate(d, o));
const cpDu = (a, b) => a === b ? `le ${cpD(a)}` : `du ${a.slice(0, 7) === b.slice(0, 7) ? cpD(a, {day:"numeric"}).replace(/^1$/, "1er") : cpD(a)} au ${cpD(b)}`;
const cpRows = L => `<dl class="cp-d">${L.map(([k, t]) => `<div><dt>${k}</dt><dd>${t}</dd></div>`).join("")}</dl>`;
function compChamps(){
  const p = P();
  return `<div class="card pf-card">${field("pf-comp", "Date", p.comp >= today() ? p.comp : "", `type="date" data-pf="comp"`)}
    <div class="grid2">${field("pf-compClass", "Limite de ta catégorie", p.compClass ?? "", `data-pf="compClass" inputmode="decimal" placeholder="Ex. : 76"`, "kg")}<div class="field"><label>Pesée</label>${seg("pf-compGi", p.compGi ? 1 : 0, [[1,"Kimono"],[0,"Sans"]])}</div></div></div>`;
}
/* Une compétition passée sans bilan : la ligne qui le propose, sans jamais relancer ailleurs */
const compAFaire = () => { const s = P().jj; return s?.n && s.date < today() && !(P().compHist || []).some(h => h.date === s.date) ? `<button class="sm-l" style="margin-top:14px" data-act="jj-end"><span><b>Bilan du ${cpD(s.date)}</b><small>Trois questions, si tu veux garder une trace.</small></span>${I.chev}</button>` : ""; };
function renderComp(){
  const p = P(), c = compPlan(), B = backTo("profil", "Profil");
  if (!c) { view().innerHTML = B + H("Compétition", "Donne la date : Tako règle ta préparation semaine après semaine, et ton affûtage tout seul.") + `<section class="sec pf-first">${compChamps()}</section>${compAFaire()}${compHistCard()}`; return; }
  const E = Object.keys(COMP_BORNES).filter(k => c.days >= COMP_BORNES[k][1]), chk = p.compCheck?.date === p.comp ? p.compCheck.items : {}, n = COMP_LIST.filter((t, i) => chk[i]).length, sac = state.cmore?.sac ?? c.days <= 14;
  const etape = k => { const [a, b] = COMP_BORNES[k], ici = k === c.phase, [t, L] = PHASES[k], q = ici ? `en ce moment, jusqu'au ${cpD(addDays(p.comp, -b))}` : cpDu(addDays(p.comp, -a), addDays(p.comp, -b));
    return `<li${ici ? ' class="on"' : ""}>${ici ? `<h3>${t}</h3><small>${q}</small>${cpRows(L)}` : `<details><summary><h3>${t}</h3><small>${q}</small></summary>${cpRows(L)}</details>`}</li>`; };
  const kilos = `Tu pèses ${f1(c.w)} kg en moyenne, il faut ${f1(c.target)} kg${c.gi ? " sans kimono (2 kg de kimono et 300 g de marge)" : " (300 g de marge)"}.`, sem = Math.max(1, Math.round(c.weeks)), vite = c.need > 0 && c.pct > 1, r = Math.min(.75, Math.max(.25, Math.round(c.rate * 4) / 4));
  view().innerHTML = B + `<header class="top" style="padding-top:2px"><div><p class="cp-k">Compétition, ${cpD(p.comp, {weekday:"long", day:"numeric", month:"long"})}</p><h1>${c.days > 1 ? `Dans ${c.days} jours` : c.days ? "Demain" : "C'est aujourd'hui"}</h1></div></header>
    ${c.days <= 7 ? `<button class="btn block cta" style="margin-top:16px" data-act="go" data-tab="profil" data-sub="jourj">${c.days ? "Préparer le jour J" : "Ouvrir le jour J"}</button>` : ""}
    <section class="sec"><h2 class="vh">Ta préparation</h2><ol class="cp-e">${E.map(etape).join("")}<li class="cp-j${c.days ? "" : " on"}"><h3>Jour J</h3><small>${cpD(p.comp, {weekday:"long", day:"numeric", month:"long"})}</small></li></ol>
      ${c.days && c.days <= 14 ? `<button class="hs-yg cp-yg" data-act="go" data-tab="jour" data-sub="yagura">Yagura règle ton affûtage, séance par séance. <u>Voir</u></button>` : ""}</section>
    ${c.days || !c.lim ? `<section class="sec cp-w"><h2>Ton poids</h2>${!c.lim ? `<p>Donne la limite de ta catégorie, tout en bas : tu sauras combien perdre, et à quel rythme.</p>`
      : c.need <= 0 ? `<b class="cp-n ok">Tu es dans ta catégorie</b><p>${kilos} Garde ton alimentation.</p>`
      : `<b class="cp-n">${f1(c.need)} kg à perdre</b><p>${vite ? `Soit ${f1(c.rate)} kg par semaine : c'est trop, tu perdrais force et cardio. Change de catégorie, ou vise une compétition plus tard.` : `Soit ${f1(c.rate)} kg par semaine pendant ${sem} semaine${sem > 1 ? "s" : ""} : c'est jouable sans perdre en force.`} ${kilos}${c.gi ? " Au JJB, la pesée a lieu juste avant le combat : pas de coupe d'eau." : ""}</p>
        ${!vite && p.goal !== "seche" ? `<button class="btn sm sec" data-act="comp-nutri" data-v="${r}">Régler mes calories pour ça</button>` : ""}`}</section>` : ""}
    <details class="cmore sec" data-k="sac"${sac ? " open" : ""}><summary><b>Ton sac et tes papiers</b><small>${n ? `${n} sur ${COMP_LIST.length} prêt${n > 1 ? "s" : ""}` : "Rien de coché pour l'instant"}</small></summary>
      <div class="su-l cp-s">${COMP_LIST.map((t, i) => `<button data-act="comp-chk" data-v="${i}" aria-pressed="${!!chk[i]}"><i aria-hidden="true">${chk[i] ? I.check : ""}</i><span>${esc(t)}</span></button>`).join("")}</div></details>
    ${c.days > 7 ? `<button class="sm-l" style="margin-top:10px" data-act="go" data-tab="profil" data-sub="jourj"><span><b>Le jour J</b><small>Ton plan de jeu, et quoi faire entre deux combats.</small></span>${I.chev}</button>` : ""}
    ${compAFaire()}${compHistCard()}
    <details class="fk-plus"${state.fkPlus === "comp" ? " open" : ""}><summary>Date et catégorie</summary>${compChamps()}</details>`;
}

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
  view().innerHTML = backTo("profil", "Compétition", "comp") + `<header class="top" style="padding-top:2px"><div><h1>Jour J</h1>${jour ? "" : `<p class="sub">Écris ton plan maintenant. Le matin de la compétition, cet écran s'ouvre depuis Le jour.</p>`}</div></header>
    ${s?.last && !past ? `<section class="sec jj-r"><h2>Après le combat ${s.n}</h2><b class="jj-clock" id="jjClock">${jjFmt(el)}</b><div id="jjNow" data-i="${jjAt(el)}">${jjNow(el)}</div>
      <div class="seg" role="group" aria-label="Résultat du combat ${s.n}">${[["w", "Gagné"], ["l", "Perdu"]].map(([k, l]) => `<button data-act="jj-res" data-v="${k}" aria-pressed="${f.r === k}">${l}</button>`).join("")}</div>
      <input class="input" style="margin-top:8px" data-jjf="${s.n - 1}" value="${esc(f.how || "")}" maxlength="80" aria-label="Comment ?" placeholder="Comment ? (si tu veux)">${go}</section>${plan}`
      : `${plan}${go}<section class="sec"><h2>Avant le premier combat</h2>${cpRows([["3 h avant", "Un vrai repas que tu connais. Rien de nouveau aujourd'hui."], ["Après la pesée", "Bois par petites gorgées, mange quelque chose de simple."], ["15 min avant", "Échauffement complet, jusqu'à transpirer : entre sur le tapis déjà chaud."]])}</section>`}
    ${jour ? "" : `<section class="sec"><h2>Entre deux combats</h2><p class="su-n">Ce jour-là, un minuteur te le dira au bon moment.</p>${cpRows(JJ_STEPS.map(([m, t]) => [m ? `${m} min` : "Tout de suite", t]))}</section>`}
    ${past ? `<p class="su-n" style="margin-top:20px">Bilan enregistré. Il est dans Profil › Compétition.</p>` : s?.n ? `<button class="btn block line" style="margin-top:22px" data-act="jj-end">La compétition est finie</button>` : ""}`;
  jjTick();
}
function jjTick(){
  clearInterval(jjTick.t); jjTick.t = setInterval(() => {
    const s = jjState(), c = document.getElementById("jjClock"), z = document.getElementById("jjNow"); if (!c || !s?.last) { clearInterval(jjTick.t); return; }
    const el = Math.floor((Date.now() - s.last) / 1000), i = jjAt(el); c.textContent = jjFmt(el);
    if (z && +z.dataset.i !== i) { z.dataset.i = i; z.innerHTML = jjNow(el); frTypo(z); if (typeof hap === "function") hap("done"); } else { const t = z?.querySelector("small"), nx = JJ_STEPS[i + 1]; if (t && nx) { const m = `Dans ${Math.ceil(nx[0] - el / 60)} min`; if (!t.textContent.replace(/\u00a0/g, " ").startsWith(m)) { z.innerHTML = jjNow(el); frTypo(z); } } }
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
function compHistCard(){
  const L = (P().compHist || []).slice().sort((a, b) => a.date < b.date ? 1 : -1); if (!L.length) return "";
  const med = {or:"Médaille d'or", argent:"Médaille d'argent", bronze:"Médaille de bronze"}, bat = h => h.fights ? `${h.fights} combat${h.fights > 1 ? "s" : ""}${h.w ? `, ${h.w} gagné${h.w > 1 ? "s" : ""}` : ""}` : "";
  return `<section class="sec"><h2>Tes compétitions</h2>${L.map(h => `<div class="cp-h"><h3>${cpD(h.date, {day:"numeric", month:"long", year:"numeric"})}</h3><small>${[med[h.res], bat(h)].filter(Boolean).join(" · ")}</small>${cpRows([["Ça a marché", h.won], ["Difficile", h.lost], ["À travailler", h.work]].filter(z => z[1]).map(([k, t]) => [k, esc(t)]))}</div>`).join("")}</section>`;
}
/* Le matin même, la compétition prend la place de la séance du jour (Le jour) */
const compHero = () => `<div class="hero-s"><div class="hs-head"><span class="hs-k">Ta compétition</span><span class="hs-n" style="${bigT("Jour J", 58)}">Jour J</span><span class="hs-x">Ton plan de jeu, l'échauffement, et quoi faire entre deux combats.</span></div><button class="btn block cta hs-go" data-act="go" data-tab="profil" data-sub="jourj">Ouvrir</button></div>`;
