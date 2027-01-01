/* Tako · pages/profil/rappels.js
   Les notifications, à régler. */
"use strict";
/* Sur la page d'une analyse : le bouton, ou la phrase qui dit où on en est */
function avCard(){
  const e = avEtat(); if (!e) return "";
  return e === "off" ? `<button class="btn block cta" data-act="av-on"${AV.busy ? " disabled" : ""}>${I.bell}${AV.busy ? "Un instant…" : "Me prévenir quand c'est prêt"}</button>${AV.err ? `<p class="ga-err">${esc(AV.err)}</p>` : ""}`
    : e === "on" ? `<p class="ga-av">${I.bell}<span>Une notification te préviendra sur ${ICI()} quand les fiches seront prêtes.</span></p>`
    : `<p class="ga-p">${e === "app" ? "Ouvert depuis l'écran d'accueil, Tako peut te prévenir quand c'est prêt." : AV_NON()}</p>`;
}
/* Dans Profil › Rappels */
function avReglage(){
  const e = avEtat(); if (!e) return "";
  return `<div class="list" style="margin-top:12px"><button class="li noic" data-act="${e === "on" ? "av-off" : "av-on"}"${e === "app" || e === "non" || AV.busy ? " disabled" : ""} aria-pressed="${e === "on"}"><span><b>Un cours est prêt</b><span>${e === "app" ? "Ouvre Tako depuis l'écran d'accueil pour l'allumer." : e === "non" ? AV_NON() : AV.busy ? "Un instant…" : AV.err ? esc(AV.err) : "Une notification dès que ses fiches sont faites, ou si l'analyse s'arrête."}</span></span><span class="tgl${e === "on" ? " on" : ""}" aria-hidden="true"></span></button></div>`;
}
function avClick(a){ if (a === "av-on") avOn(); else if (a === "av-off") avOff(); else return false; return true; }
function nNotifCard(){
  const p = P(), on = k => nOpt(k) ? "1" : "0", yn = [["1", "Oui"], ["0", "Non"]];
  return `<div class="card nset">
    <div class="field"><label>Bilan du matin</label>${seg("pf-remind", p.remind || "", [["","Non"],["07:30","7 h 30"],["08:30","8 h 30"],["09:30","9 h 30"]])}</div>
    <div class="field"><label>Collation à ${hmTxt(colAt())}, les jours de cours</label>${seg("pf-nCol", on("nCol"), yn)}</div>
    <div class="field"><label>« Cours fait ? » après le cours</label>${seg("pf-nMat", on("nMat"), yn)}
      <p class="small" style="margin:6px 0 4px">Fin de tes cours : la notification arrive 15 minutes après.</p>${seg("pf-nClassEnd", nOpt("nClassEnd"), CLS_END)}</div>
    <div class="field"><label>Révision du jour (fiches des vidéos)</label>${seg("pf-nRev", nOpt("nRev"), [["","Non"],["12:30","12 h 30"],["18:30","18 h 30"],["21:30","21 h 30"]])}</div>
    <div class="field"><label>Bilan du dimanche à 17 h</label>${seg("pf-nBil", on("nBil"), yn)}</div>
    <p class="small" style="margin:0">Pour répondre sans ouvrir l'app, appuie longuement sur la notification : les boutons apparaissent.</p></div>`;
}
famille("av-", a => avClick(a));
function renderRappels(){
  if (NATIVE) return backTo("profil", "Profil") + H("Rappels", "Peu de notifications, au bon moment. Chacune se coupe ici.") + nNotifCard();
  return backTo("profil", "Profil") + H("Rappels", "Rien ne sonne tant que tu ne l'as pas allumé.") + avReglage() + `
    <section class="sec"><h2>À heure fixe</h2><p class="small" style="margin:0 0 10px">Pour la pesée ou les étirements, l'app <b>Raccourcis</b> de l'iPhone sonne à l'heure que tu veux.</p>
    <div class="card"><ol class="steps">
      <li>Ouvre <b>Raccourcis</b>, onglet <b>Automatisation</b>, touche <b>+</b>, puis <b>Heure de la journée</b>.</li>
      <li>Choisis l'heure et les jours, puis <b>Exécuter immédiatement</b>.</li>
      <li>Ajoute l'action <b>Afficher la notification</b> et écris ton texte : « Pesée », « Étirements, 12 min »…</li></ol></div></section>`;
}
page("profil/rappels", renderRappels);
bloc("analyse", avCard); /* pendant qu'un cours se fait : « Me prévenir quand c'est prêt » */
