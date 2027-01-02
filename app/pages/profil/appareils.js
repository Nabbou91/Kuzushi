/* Tako · pages/profil/appareils.js
   Ton téléphone et ton PC : les brancher une fois, puis voir qu'ils se suivent. */
"use strict";
const apQuand = t => { const m = Math.round((Date.now() - t) / 6e4); return m < 2 ? "à l'instant" : m < 60 ? `il y a ${m} min` : bkWhen(t).replace(/^[AH]/, x => x.toLowerCase()); };
const apAutre = () => PC() ? "ton téléphone" : "ton PC";
/* en une ligne, pour le menu du Profil */
function apEtat(){ if (!SY.c) return `Les mêmes données partout`; const A = Object.values(SY.c.app || {}); return SY.c.neuf ? "Branchement en cours" : A.length ? `Pareil que ton ${ygEt([...new Set(A.map(a => a[0]))])}` : `En attente de ${apAutre()}`; }
function renderAppareils(){
  const tete = backTo("profil", "Profil") + H("Tes appareils", "Ce que tu fais sur l'un se retrouve sur l'autre, tout seul."), A = Object.values(SY.c?.app || {}).sort((a, b) => b[1] - a[1]);
  const etapes = `<ol class="steps"><li>Envoie-toi le lien : un mail, une note, WhatsApp.</li><li>Ouvre-le sur ${apAutre()}${PC() ? "" : ", dans Chrome ou Edge"}. Tout arrive en quelques secondes.</li></ol>`;
  if (!bkOk()) return ecris(tete + (ajInv() ? `<p>Ça marche avec ton propre compte, pas avec l'invitation d'un ami.</p>` : PC() ? `<p>Sur ton téléphone, ouvre <b>Profil › Tes appareils</b> et copie le lien. Colle-le ici, ou ouvre-le dans ce navigateur.</p><button class="btn block cta" style="margin-top:18px" data-act="ap-colle">Coller le lien</button>`
    : `<p>Il faut d'abord la clé GitHub de tes fiches.</p><button class="btn block cta" style="margin-top:18px" data-act="go" data-tab="profil" data-sub="fiches-claude">Mettre la clé</button>`));
  if (!SY.c) return ecris(tete + `<p>Séances, poids, fiches, cours, Mon jeu : tout se suit, sans bouton à toucher. Il suffit de brancher ${apAutre()} une fois.</p>${etapes}
    <button class="btn block cta" style="margin-top:18px" data-act="ap-lien">Copier le lien</button><p class="small" style="margin-top:12px">Il porte ta clé : garde-le pour toi. Tes données voyagent chiffrées, même un ami invité ne peut pas les lire.</p>`);
  const dit = SY.att ? `Tako est plus récent sur ton ${esc(SY.att)}. Mets-le à jour ici, et la suite arrivera.` : SY.err ? `${esc(SY.err)} Tako réessaie tout seul.` : SY.c.neuf ? `Je cherche ce que tu as sur ton autre appareil. Ouvre Tako dessus si rien ne vient.` : "";
  ecris(tete + `<div class="list ap-l"><div class="li noic"><span><b>${ICI().charAt(0).toUpperCase() + ICI().slice(1)}</b><span>${SY.c.neuf ? "Branchement en cours" : SY.c.reste || SY.envoi ? "Envoie ce qui vient de changer" : "À jour"}</span></span></div>${A.map(([n, t]) => `<div class="li noic"><span><b>${esc(n)}</b><span>Dernier changement reçu ${esc(apQuand(t))}</span></span></div>`).join("")}</div>
    ${dit ? `<p class="small" role="status" style="margin-top:12px">${dit}</p>` : ""}${A.length || SY.c.neuf ? "" : `<section class="sec"><h2>Brancher ${apAutre()}</h2>${etapes}<button class="btn block cta" style="margin-top:14px" data-act="ap-lien">Copier le lien</button></section>`}
    <p class="small" style="margin-top:16px">Les vidéos gardées sur un appareil ne voyagent pas. Ce qui arrive d'un autre appareil se voit, et s'annule, dans <button class="linkbtn" data-act="go" data-tab="profil" data-sub="historique">Ce qui a changé</button>.</p>
    <details class="fk-plus"><summary>Plus</summary><div class="fk-pl">${A.length ? `<button class="btn block sec" data-act="ap-lien">Copier le lien pour un autre appareil</button>` : ""}<button class="btn block sec" data-act="ap-fin">Ne plus suivre sur cet appareil</button></div></details>`);
}
agir({
  "ap-lien": () => { syCommence(); bkLinkCopy(); render(); },
  "ap-colle": async () => { let t = ""; try { t = await navigator.clipboard.readText(); } catch {} const c = clParse(t); if (!c?.sync) return toast("Le lien n'est pas dans le presse-papiers. Copie-le, ou ouvre-le ici.", null, null, 6000); bkUse(c); },
  "ap-fin": () => openSheet(`<h2>Ne plus suivre ici ?</h2><p class="small">Tes données restent sur ${ICI()}, et sur tes autres appareils. Elles ne se suivront plus.</p><button class="btn block" data-act="ap-fin-oui">Ne plus suivre</button>`),
  "ap-fin-oui": () => { syArrete(); closeSheet(); render(); toast("Cet appareil ne suit plus les autres."); }
});
page("profil/appareils", renderAppareils);
quand("synchro", () => { if (state.tab === "profil" && (state.sub === "appareils" || !state.sub)) renderLibre(); });
quand("synchro-branche", () => toast("Je récupère ce que tu as sur ton autre appareil…", null, null, 60000));
quand("synchro-recue", n => { if (!n) return; Object.assign(state, {onb:null, draft:{}, tab:"jour", sub:null, mode:null, day:null, open:null, edit:null}); document.body.classList.remove("onb-on"); closeSheet(); render(); toast(`C'est branché : tout ce que tu as sur ton ${n} est ici, et se suivra tout seul.`, null, null, 9000); });
