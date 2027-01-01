/* Tako · pages/profil/filet.js
   Les copies du filet, à l'écran : revenir à l'état d'un autre jour. */
"use strict";
async function flSheet(){
  let L = []; try { await FL.busy; const sig = flEtat().sig; L = (await FL.liste()).filter(z => z.sig !== sig); } catch {} /* pas la copie qui dit la même chose que maintenant */
  openSheet(`<h2>Revenir à un autre jour</h2><p class="small">Chaque jour où tu notes quelque chose, Tako garde une copie sur ${ICI()}.</p>
    ${L.length ? `<div class="list">${L.map(z => `<button class="li noic" data-act="fl-ask" data-v="${esc(z.k)}"><span><b>${esc(flQuand(z))}</b><span>${/^avant/.test(z.k) ? "Juste avant de tout remplacer · " : ""}${flPl(z.n, "séance")} notée${z.n > 1 ? "s" : ""}${z.c ? `, ${z.c} cours` : ""}</span></span><span class="chev">${I.chev}</span></button>`).join("")}</div>` : `<p>La première copie se fera quand tu quitteras l'app.</p>`}`);
}
async function flAsk(k){
  const z = (await FL.liste().catch(() => [])).find(x => x.k === k); if (!z) return; const n = allLogs().filter(l => (l.savedAt || 0) > z.at).length;
  openSheet(`<h2>Revenir à ${esc(flQuand(z).replace(/^[A-Z]/, x => x.toLowerCase()))} ?</h2><p>${n ? `${flPl(n, "séance")} notée${n > 1 ? "s" : ""} depuis ${n > 1 ? "partiront" : "partira"} de l'app.` : "Ce que tu as changé depuis partira de l'app."} L'état d'aujourd'hui reste gardé : tu pourras y revenir.</p>
    <button class="btn block" style="margin-top:14px" data-act="fl-go" data-v="${esc(k)}">Revenir à ${esc(flDit(k))}</button>`);
}
/* La carte de la première ouverture, quand la mémoire a été vidée */
const flPerdu = () => FL.perdu ? `<div class="card fl-p"><b>Tes données sont encore là</b><p>La mémoire du navigateur a été vidée, mais Tako avait gardé une copie : ${esc(flQuand(FL.perdu).replace(/^[A-Z]/, x => x.toLowerCase()))}, ${flPl(FL.perdu.n, "séance")} notée${FL.perdu.n > 1 ? "s" : ""}${FL.perdu.c ? `, ${FL.perdu.c} cours` : ""}.</p><button class="btn block cta" data-act="fl-go" data-v="${esc(FL.perdu.k)}" data-m="Tes données sont revenues.">Les retrouver</button></div>` : "";
function flClick(a, b){
  if (a === "fl-open") flSheet(); else if (a === "fl-ask") flAsk(b.dataset.v); else if (a === "fl-go") { closeSheet(); flRemet(b.dataset.v, b.dataset.m); } else return false;
  return true;
}
famille("fl-", flClick);
bloc("accueil", flPerdu);
bloc("sauvegardes/retrouver", () => `<div class="list" style="margin-bottom:10px"><button class="li noic" data-act="fl-open"><span><b>Revenir à un autre jour</b><span>Tako garde seul une copie des derniers jours, ici, contre une fausse manœuvre.</span></span><span class="chev">${I.chev}</span></button></div>`, 20);
