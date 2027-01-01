/* Tako · pages/profil/competition.js
   Ta préparation : dans combien de jours, ce qu'on fait maintenant, la suite. */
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
  if (!c) { ecris(B + H("Compétition", "Donne la date : Tako règle ta préparation semaine après semaine, et ton affûtage tout seul.") + `<section class="sec pf-first">${compChamps()}</section>${compAFaire()}${compHistCard()}`); return; }
  const E = Object.keys(COMP_BORNES).filter(k => c.days >= COMP_BORNES[k][1]), chk = p.compCheck?.date === p.comp ? p.compCheck.items : {}, n = COMP_LIST.filter((t, i) => chk[i]).length, sac = state.cmore?.sac ?? c.days <= 14;
  const etape = k => { const [a, b] = COMP_BORNES[k], ici = k === c.phase, [t, L] = PHASES[k], q = ici ? `en ce moment, jusqu'au ${cpD(addDays(p.comp, -b))}` : cpDu(addDays(p.comp, -a), addDays(p.comp, -b));
    return `<li${ici ? ' class="on"' : ""}>${ici ? `<h3>${t}</h3><small>${q}</small>${cpRows(L)}` : `<details><summary><h3>${t}</h3><small>${q}</small></summary>${cpRows(L)}</details>`}</li>`; };
  const kilos = `Tu pèses ${f1(c.w)} kg en moyenne, il faut ${f1(c.target)} kg${c.gi ? " sans kimono (2 kg de kimono et 300 g de marge)" : " (300 g de marge)"}.`, sem = Math.max(1, Math.round(c.weeks)), vite = c.need > 0 && c.pct > 1, r = Math.min(.75, Math.max(.25, Math.round(c.rate * 4) / 4));
  ecris(B + `<header class="top" style="padding-top:2px"><div><p class="cp-k">Compétition, ${cpD(p.comp, {weekday:"long", day:"numeric", month:"long"})}</p><h1>${c.days > 1 ? `Dans ${c.days} jours` : c.days ? "Demain" : "C'est aujourd'hui"}</h1></div></header>
    ${c.days <= 7 ? `<button class="btn block cta" style="margin-top:16px" data-act="go" data-tab="profil" data-sub="jourj">${c.days ? "Préparer le jour J" : "Ouvrir le jour J"}</button>` : ""}
    <section class="sec"><h2 class="vh">Ta préparation</h2><ol class="cp-e">${E.map(etape).join("")}<li class="cp-j${c.days ? "" : " on"}"><h3>Jour J</h3><small>${cpD(p.comp, {weekday:"long", day:"numeric", month:"long"})}</small></li></ol>
      ${c.days && c.days <= 14 ? `<button class="hs-yg cp-yg" data-act="go" data-tab="jour" data-sub="yagura">Tako règle ton affûtage, séance par séance. <u>Voir</u></button>` : ""}</section>
    ${c.days || !c.lim ? `<section class="sec cp-w"><h2>Ton poids</h2>${!c.lim ? `<p>Donne la limite de ta catégorie, tout en bas : tu sauras combien perdre, et à quel rythme.</p>`
      : c.need <= 0 ? `<b class="cp-n ok">Tu es dans ta catégorie</b><p>${kilos} Garde ton alimentation.</p>`
      : `<b class="cp-n">${f1(c.need)} kg à perdre</b><p>${vite ? `Soit ${f1(c.rate)} kg par semaine : c'est trop, tu perdrais force et cardio. Change de catégorie, ou vise une compétition plus tard.` : `Soit ${f1(c.rate)} kg par semaine pendant ${sem} semaine${sem > 1 ? "s" : ""} : c'est jouable sans perdre en force.`} ${kilos}${c.gi ? " Au JJB, la pesée a lieu juste avant le combat : pas de coupe d'eau." : ""}</p>
        ${!vite && p.goal !== "seche" ? `<button class="btn sm sec" data-act="comp-nutri" data-v="${r}">Régler mes calories pour ça</button>` : ""}`}</section>` : ""}
    <details class="cmore sec" data-k="sac"${sac ? " open" : ""}><summary><b>Ton sac et tes papiers</b><small>${n ? `${n} sur ${COMP_LIST.length} prêt${n > 1 ? "s" : ""}` : "Rien de coché pour l'instant"}</small></summary>
      <div class="su-l cp-s">${COMP_LIST.map((t, i) => `<button data-act="comp-chk" data-v="${i}" aria-pressed="${!!chk[i]}"><i aria-hidden="true">${chk[i] ? I.check : ""}</i><span>${esc(t)}</span></button>`).join("")}</div></details>
    ${c.days > 7 ? `<button class="sm-l" style="margin-top:10px" data-act="go" data-tab="profil" data-sub="jourj"><span><b>Le jour J</b><small>Ton plan de jeu, et quoi faire entre deux combats.</small></span>${I.chev}</button>` : ""}
    ${compAFaire()}${compHistCard()}
    <details class="fk-plus"${state.fkPlus === "comp" ? " open" : ""}><summary>Date et catégorie</summary>${compChamps()}</details>`);
}
function compHistCard(){
  const L = (P().compHist || []).slice().sort((a, b) => a.date < b.date ? 1 : -1); if (!L.length) return "";
  const med = {or:"Médaille d'or", argent:"Médaille d'argent", bronze:"Médaille de bronze"}, bat = h => h.fights ? `${h.fights} combat${h.fights > 1 ? "s" : ""}${h.w ? `, ${h.w} gagné${h.w > 1 ? "s" : ""}` : ""}` : "";
  return `<section class="sec"><h2>Tes compétitions</h2>${L.map(h => `<div class="cp-h"><h3>${cpD(h.date, {day:"numeric", month:"long", year:"numeric"})}</h3><small>${[med[h.res], bat(h)].filter(Boolean).join(" · ")}</small>${cpRows([["Ça a marché", h.won], ["Difficile", h.lost], ["À travailler", h.work]].filter(z => z[1]).map(([k, t]) => [k, esc(t)]))}</div>`).join("")}</section>`;
}

/* ce que font ses boutons */
agir({
  "comp-chk": (b, {v}) => { const p = P(); if (!p.compCheck || p.compCheck.date !== p.comp) p.compCheck = {date:p.comp, items:{}}; p.compCheck.items[v] = !p.compCheck.items[v]; persist(); render(); },
  "comp-nutri": (b, {v}) => { P().goal = "seche"; P().rate = +v; P().kcalAdj = 0; persist(); render(); toast(`Nutrition réglée : sèche à ${f1(+v)} kg par semaine.`); }
});
page("profil/comp", renderComp, {affiche: () => aniR(aniPg("tapis"), "seance")});
