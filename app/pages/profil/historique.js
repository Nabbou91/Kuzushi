/* Tako · pages/profil/historique.js
   Ce qui a changé : un mois de changements, jour par jour, dits en clair. « Annuler » remet un seul d'entre eux comme avant, même dix jours plus
   tard, sans toucher à ce qui est venu après (donnees/historique.js). */
"use strict";
const CH = {L:null, n:40, reste:null}; /* la liste lue ; combien on en montre ; ce qui a rechangé depuis, et demande un « quand même » */
/* le mot d'un morceau : [ce que c'est, ce qui lui est arrivé] */
function chMot([adr, av, ap]){
  const P_ = adr.split("/"), [a, b] = P_, suite = P_.slice(1).join("/"), x = JSON.parse(ap || av || "null"), neuf = av == null, parti = ap == null, quand = d => /^\d{4}-\d\d-\d\d/.test(d) ? d === today() ? "aujourd'hui" : d === addDays(today(), -1) ? "hier" : `le ${fmtDate(d.slice(0, 10), {day:"numeric", month:"long"})}` : "";
  if (a === "logs") { const s = SL(x), n = l => Object.values(JSON.parse(l || "{}").sets || {}).flat().filter(z => z?.done).length, d = n(ap) - n(av), q = quand(x?.date || ""); return [s?.name || "Une séance", parti ? `effacée, ${q}` : neuf ? `notée, ${q}` : d ? `${Math.abs(d)} série${Math.abs(d) > 1 ? "s" : ""} ${d > 0 ? "notée" : "retirée"}${Math.abs(d) > 1 ? "s" : ""}, ${q}` : `corrigée, ${q}`]; }
  if (a === "sessions") return [x?.name || "Une séance", parti ? "supprimée" : neuf ? "ajoutée" : "modifiée"];
  if (a === "week" || a === "order") return ["Ta semaine type", "changée"]; if (a === "dec") return ["Une séance déplacée", quand(b)];
  if (a === "pains") return [`Douleur : ${painN(x).toLowerCase()}`, parti ? "supprimée" : x.end ? "guérie" : neuf ? "notée" : "mise à jour"]; if (a === "techs") return ["Mon jeu", x?.n || ""]; if (a === "checkins") return ["Ta nuit et ta forme", quand(b)]; if (a === "exNotes") return ["Note d'un exercice", parti ? "effacée" : "changée"];
  if (a !== "prof") return ["Réglages", ""]; const fiche = () => { const [v, ...r] = P_.slice(2).join("/").split("/"), c = VIDEOS.find(z => z.id === v); return c?.ch.find(z => slug(z.n) === r.join("/"))?.n || c?.n || "une fiche"; };
  if (b === "weights") return ["Pesée", `${parti ? "effacée" : `${f1(x)} kg`}, ${quand(P_[2])}`]; if (b === "vk") return ["Révision", fiche()]; if (b === "jeux" || b === "jeuId" || b === "jrev") return ["Mon jeu", ""]; if (b === "fo" || /^dech/.test(b)) return ["Décision de Tako à la salle", ""];
  return [({goal:"Ton objectif", rate:"Ton rythme", kcalAdj:"Tes calories", kcalManual:"Tes calories", protManual:"Tes protéines", activity:"Ta journée", blockStart:"Ton bloc", reprise:"Ton bloc", comp:"Ta compétition", compClass:"Ta compétition", age:"Ton âge", height:"Ta taille", startW:"Ton poids de départ", goalW:"Ton poids visé", belt:"Ta ceinture", matSkip:"Un cours pas compté", fkBg:"Le fond de lecture", fkSz:"La taille du texte", hx:"Ouvrir les hanches", hro:"Le héros d'un cours", myEx:"Tes exercices", mySt:"Tes étirements", musPrio:"Tes muscles prioritaires"})[b] || "Réglages", ""];
}
/* un changement en une ligne : ce que tu as fait si on le sait, sinon ce qui a bougé, sans se répéter */
function chLigne(h){
  const M = h.C.filter(x => !HI_BRUIT.test(x[0])).map(chMot), T = [...new Map(M.map(([t, s]) => [t, s])).entries()], k = T[0]?.[0] || "Réglages", n = M.filter(m => m[0] === k).length;
  const t = h.n ? h.n.replace(/\.$/, "") : T.length > 1 ? T.slice(0, 2).map(z => z[0]).join(", ") + (T.length > 2 ? ` et ${T.length - 2} autre${T.length > 3 ? "s" : ""}` : "") : k, s = h.n || T.length > 1 ? "" : n > 1 && k === "Révision" ? pl(n, "fiche") : T[0]?.[1] || ""; return [t, s];
}
function renderHistorique(){
  if (!CH.L) { hiNote(); hiListe().then(L => { CH.L = L; if (state.tab === "profil" && state.sub === "historique") render(); }); }
  const L = (CH.L || []).slice(0, CH.n), h = t => new Date(t).toLocaleTimeString("fr-FR", {hour:"2-digit", minute:"2-digit"}).replace(":", " h "), J = new Map(); L.forEach(z => { const d = ds(new Date(z.at)); (J.get(d) || J.set(d, []).get(d)).push(z); });
  return backTo("profil", "Sauvegardes", "donnees") + H("Ce qui a changé", L.length ? "Un mois de changements. Chacun se défait sans toucher aux autres." : CH.L ? "Rien n'a encore changé. Ce que tu noteras ou modifieras apparaîtra ici." : "")
    + [...J].map(([d, Z]) => `<section class="sec ch-j"><h2>${d === today() ? "Aujourd'hui" : d === addDays(today(), -1) ? "Hier" : decCap(fmtDate(d, {weekday:"long", day:"numeric", month:"long"}))}</h2><ul class="ch-l">${Z.map(z => { const [t, s] = chLigne(z); return `<li data-cle="ch${z.at}"><time>${h(z.at)}</time><p><b>${esc(t)}</b>${s ? `<small>${esc(s)}</small>` : ""}</p>${z.defait ? `<span class="small">Annulé</span>` : `<button class="tbtn" data-act="ch-non" data-k="${z.at}" aria-label="${CH.reste === z.at ? "Annuler quand même" : "Annuler"} : ${esc(t)}">${CH.reste === z.at ? "Annuler quand même" : "Annuler"}</button>`}</li>`; }).join("")}</ul></section>`).join("")
    + (CH.L && CH.L.length > CH.n ? `<button class="btn block sec" data-act="ch-plus">Voir plus loin</button>` : "");
}
/* ce que font ses boutons */
agir({
  "ch-non": (b, {k}) => { const h = CH.L?.find(z => String(z.at) === k); if (!h) return; const r = hiDefait(h, CH.reste === h.at); CH.reste = null; CH.L = HI.L; state.draft = {}; ygState.memo = null;
    if (!r.n && r.reste.length) { CH.reste = h.at; render(); return toast("Ça a encore changé depuis. Touche encore pour revenir quand même à l'avant."); } render(); toast(r.reste.length ? "Remis comme avant, sauf ce qui a encore changé depuis." : "Remis comme avant."); },
  "ch-plus": () => { CH.n += 60; render(); },
  "ch-open": () => { CH.L = null; CH.n = 40; CH.reste = null; go("profil", "historique"); }
});
page("profil/historique", renderHistorique);
bloc("sauvegardes/retrouver", () => `<div class="list" style="margin-bottom:10px"><button class="li noic" data-act="ch-open"><span><b>Ce qui a changé</b><span>Un mois de changements, à annuler un par un.</span></span><span class="chev">${I.chev}</span></button></div>`, 10);
/* Dans la recherche : « annuler », et le dernier changement tant qu'il est tout frais */
const chDefait = h => () => { const r = hiDefait(h); state.draft = {}; ygState.memo = null; render(); toast(r.n ? "Remis comme avant." : "Ça a encore changé depuis : regarde « Ce qui a changé »."); };
const chFrais = n => (HI.L || []).filter(h => h.n && !h.defait && !/^Annulé/.test(h.n)).slice(0, n);
offre("faire", ({brut}) => /^(annule|annuler|defaire|defais|undo|revenir)$/.test(brut) ? [...chFrais(3).map((h, i) => ({t:`Annuler : ${h.n.replace(/\.$/, "")}`, s:fmtDate(ds(new Date(h.at)), {weekday:"long", day:"numeric", month:"long"}), fort:1, fait:chDefait(h)})), {t:"Ce qui a changé", s:"Un mois de changements, à annuler un par un", fort:1, a:`data-act="ch-open"`}] : null, 5);
offre("maintenant", () => { const h = chFrais(1)[0]; return h && Date.now() - h.at < 6e5 && {t:"Annuler", s:h.n.replace(/\.$/, ""), fait:chDefait(h)}; }, 15);
