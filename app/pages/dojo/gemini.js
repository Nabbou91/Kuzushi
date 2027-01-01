/* Tako · pages/dojo/gemini.js
   Mettre sa clé Gemini, pas à pas, et demander à Gemini de finir un cours. */
"use strict";
/* ---------- 7. Ce qu'on en voit ---------- */
/* Où en est l'écriture. Une part de 0 à 1 pour la barre : le prof compte pour un quart */
function iaOu(){ const W = iaLis(IAW), J = gJob(); if (!W || !J || W.jid !== J.req?.cl?.jid) return {p:0, n:0, k:0, ph:""}; if (W.prof) return {n:1, k:1, ph:"prof", p:W.prof.fin ? 1 : W.prof.par ? .2 + .3 * W.prof.tour : .7 + .1 * W.prof.tour};
  const n = W.m.length, f = W.ph === "ecrit" ? 0 : W.ph === "relit" ? .5 : .85; return {n, k:Math.min(n, W.k + 1), ph:W.ph, p:.75 * (W.k + f) / n}; }
const iaNote = () => { if (!iaOn()) return "il manque sa clé, juste en dessous"; const o = iaOu(); return !o.n ? "il commence" : o.ph === "prof" ? "il note le cours entier et le corrige" : `${o.n > 1 ? `partie ${o.k} sur ${o.n}, ` : ""}${o.ph === "ecrit" ? "il écrit" : "il se relit"}`; };

/* ---------- 8. Mettre sa clé, accompagné (4.13) ----------
   Une chose à la fois, avec les mots des boutons de Google. Un compte neuf y trouve souvent une clé déjà faite ; une clé neuve répond parfois
   « refusée » le temps d'être activée : on réessaie. À la fin, une vraie question à Gemini : une clé juste peut ne pas avoir le gratuit. */
const IA_URL_CLE = "https://aistudio.google.com/apikey";
const IA_AIDE = [["Google me refuse la page", "Prends un compte Google personnel (une adresse Gmail), pas celui du travail ou de l'école. Google demande aussi d'avoir 18 ans."],
  ["La page est en anglais", "« Get API key » mène aux clés, « Create API key » en crée une, et l'icône avec deux carrés la copie."],
  ["Il me demande un projet", "Prends celui qu'il propose, ou « Create project » avec le nom que tu veux. Ça ne change rien."],
  ["Il me demande une carte bancaire", "Tu n'en as pas besoin. Ferme cette fenêtre : le gratuit marche sans payer. N'active pas « Billing »."],
  ["Je ne retrouve pas ma clé", "Reviens à la page de Google : elle est dans la liste des clés. Touche-la, puis copie-la. Au pire, crées-en une autre."]];
function iaGuide(et){
  IA.et = et ?? IA.et ?? 0; const e = IA.et, W = iaOn() && !IA.chg;
  const pied = `<details class="fk-plus ia-aide"><summary>Je suis bloqué</summary><div class="ca">${IA_AIDE.map(([t, d]) => `<h3>${t}</h3><p class="small">${d}</p>`).join("")}</div></details>`, pas = `<p class="ia-pas" aria-label="Étape ${e} sur 3">${[1, 2, 3].map(i => `<i${i <= e ? ' class="on"' : ""}></i>`).join("")}</p>`;
  if (W && !e) return openSheet(`<h2>Gemini est branché</h2><p class="aj-p">${clOn() && !clCfg().ami ? "Il relit et corrige les fiches de ton Claude, et il les écrit quand ton Claude est au bout de son quota." : "Il écrit tes fiches, puis les note et les corrige."}</p><div class="aj"><button class="btn block sec" data-act="ia-chg">Changer la clé</button><button class="btn block line" data-act="ia-off">Retirer la clé de ${ICI()}</button></div>`);
  if (!e) return openSheet(`<h2>Branche Gemini</h2><p class="aj-p">${clOn() && !clCfg().ami ? "Il relit et corrige les fiches de ton Claude, sans toucher à ton quota, et prend le relais quand il est au bout." : "C'est l'IA de Google. Elle écrit tes fiches avec les consignes de Tako."} Il te faut sa clé : gratuite, sans carte bancaire, à mettre une seule fois.</p><div class="aj">
    <button class="btn block cta" data-act="ia-et" data-v="1">Commencer</button><p class="small">Trois étapes, deux minutes. La clé reste sur ${ICI()}, jamais dans tes sauvegardes.</p></div>`);
  if (e === 1) return openSheet(`${pas}<h2>Ouvre la page de Google</h2><p class="aj-p">Connecte-toi avec ton <b>compte Google personnel</b>. Si Google te montre ses conditions, coche et accepte.</p><div class="aj">
    <a class="btn block cta" id="ia-lien" data-act="ia-lien" href="${IA_URL_CLE}" target="_blank" rel="noopener">Ouvrir la page des clés</a><button class="btn block sec" data-act="ia-et" data-v="2">J'y suis déjà</button>${pied}</div>`);
  if (e === 2) return openSheet(`${pas}<h2>Copie ta clé</h2><p class="aj-p">Sur la page de Google, tu vois une liste de clés.</p>
    <div class="ia-vue" aria-hidden="true"><small>Clés API</small><span><b>AIza…x7Qk</b><i>${I.copy || "⧉"}</i></span><em>Créer une clé API</em></div>
    <ol class="ca-steps"><li><b>Une clé est déjà là ?</b><span>Souvent, Google en a fait une. Touche-la, puis l'icône pour copier</span></li><li><b>Aucune clé ?</b><span>Touche « Créer une clé API » (Create API key), puis copie-la</span></li></ol><div class="aj">
    <button class="btn block cta" data-act="ia-et" data-v="3">Je l'ai copiée</button><a class="btn block sec" href="${IA_URL_CLE}" target="_blank" rel="noopener">Rouvrir la page des clés</a>${pied}</div>`);
  openSheet(`${pas}<h2>Colle-la ici</h2><p class="aj-p">C'est la dernière étape. Tako vérifie tout de suite qu'elle marche.</p><div class="aj">
    <button class="btn block cta" data-act="ia-coller">Coller ma clé</button>
    <input class="input" id="ia-k" type="text" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" aria-label="Clé Gemini" placeholder="Ou colle-la dans ce champ">
    <p class="small g-fst" id="g-fst" role="status" hidden></p><button class="btn block sec" data-act="ia-et" data-v="2">Revenir à l'étape d'avant</button>${pied}</div>`);
  $("#ia-k").addEventListener("input", () => { if (iaCleDe($("#ia-k").value)) iaBranche(); });
}
const iaCleDe = t => /(?:AIza[\w-]{30,}|AQ\.[\w.-]{20,})/.exec(String(t || ""))?.[0] || "";
async function iaColler(){
  const i = $("#ia-k"); if (!i) return; let t = null; try { t = await navigator.clipboard.readText(); } catch {} if (t == null) { i.focus(); return feuilleDit("Garde le doigt dans le champ, puis touche « Coller »."); }
  if (!t.trim()) return feuilleDit("Rien n'est copié pour l'instant. Reviens à la page de Google et touche l'icône pour copier, à côté de ta clé.", true); i.value = t.trim(); iaBranche();
}
/* Une vraie petite question, au premier modèle qui répond. Rend "" si tout va bien */
async function iaEssaie(k){
  for (let n = 0; ; n++) { try { await iaFetch("models?pageSize=1", {}, k); break; } catch (e) { if (e.code !== "iakey") return e.message; if (n >= 3) return "refus"; feuilleDit("Google active ta clé…"); await new Promise(r => setTimeout(r, window.GHPOLL || 4000)); } }
  let gratuit = 0; for (const model of IA_MOD.slice(0, 5)) { try { await iaFetch("interactions", {method:"POST", body:JSON.stringify({model, input:"Réponds seulement : ok", store:false})}, k); return ""; } catch (e) { if (e.code === "iajour") { gratuit++; continue; } if (e.code === "iakey") return /free tier|billing/i.test(e.brut || "") ? "gratuit" : "refus"; if (e.code === "net") return e.message; if (e.code === "iamin") return ""; } }
  return gratuit ? "gratuit" : "";
}
async function iaBranche(){
  if (IA.occupe) return; const v = String($("#ia-k")?.value || "").trim(), k = iaCleDe(v) || (/^[\w.-]{30,}$/.test(v) ? v : "");
  if (!k) return feuilleDit(v ? "Ce que tu as copié n'est pas une clé. Elle commence par « AIza » ou « AQ. », sans espace." : "Copie d'abord ta clé sur la page de Google.", true);
  IA.occupe = 1; feuilleDit("Tako vérifie ta clé…"); const pb = await iaEssaie(k).catch(e => e.message || "refus"); IA.occupe = 0; if (!$("#ia-k")) return;
  if (pb) return feuilleDit(pb === "refus" ? "Google refuse cette clé. Copie-la en entier avec l'icône, ou crées-en une autre." : pb === "gratuit" ? "La clé est bonne, mais ce compte Google n'a plus de demandes gratuites, ou n'y a pas droit. Réessaie demain, ou avec un autre compte Google personnel." : pb, true);
  iaEcris(IAK, {m:"gemini", k}); hap("done"); IA.et = 0; IA.chg = 0; iaPret();
}
/* La clé est là : une analyse qui l'attendait repart, sinon on propose la suite */
function iaPret(){
  { const c = clCfg(); if (c.inv && !c.ami) clSet({...c, ami:true}); } const J = gJob();
  if (J && (J.ami || gState.err || gState.wait)) { closeSheet(); gState.err = null; gState.wait = null; gState.code = null; gRun(); render(); return toast("Gemini est branché. C'est reparti."); }
  render(); openSheet(`<h2>Gemini est branché</h2><p class="aj-p">${clOn() && !clCfg().ami ? "Il relira les fiches de ton Claude, et prendra le relais quand il est au bout." : clOn() ? "Donne une vidéo à Tako : il l'écoute, Gemini écrit les fiches." : "C'est fait, tu n'auras plus à y revenir."}</p><div class="aj">${clOn() ? `<button class="btn block cta" data-act="c-add">Ajouter un cours</button>` : ""}</div>`);
}
async function iaPrend(){
  const J = gJob(), q = J?.req?.cl; if (!J?.up?.done || !q?.jid) return toast("Attends la fin de l'envoi de la vidéo."); let D = null, r = q.jid;
  /* l'analyse redemandée garde l'écoute de la première sous son ancien numéro */
  try { for (r of [q.jid, q.old].filter(Boolean)) { D = gJson(await ghApi(`contents/demandes/${r}.json`, {raw:true, ok404:true, to:120000}) || ""); if (D?.lignes?.length) break; } } catch (e) { return toast(e.message); }
  if (!D?.lignes?.length) return toast("Tako n'a pas encore fini d'écouter le cours. Réessaie dans quelques minutes."); if (r !== q.jid) gSave({...gJob(), req:{...J.req, cl:{...q, jid:r}}});
  iaRelais(); gState.err = null; gState.code = null; gState.wait = null; gState.wake?.(); if (!iaOn()) { render(); return iaGuide(0); } gRun(); render();
}
/* La section de la page d'attente, quand c'est à Gemini */
const iaSection = () => iaOn() ? `<p class="ga-p">Gemini écrit les fiches, les relit, puis note le cours entier et le corrige. Compte quelques minutes. Si tu quittes Tako, il reprend quand tu reviens.</p>`
  : `<section class="sec gm-main"><h2>Il manque la clé Gemini</h2><p class="ga-p">C'est Gemini qui écrit tes fiches. Sa clé est gratuite, et Tako t'accompagne : deux minutes, une seule fois.</p><button class="btn block cta" data-act="ia-guide">Brancher Gemini</button></section>`;
/* Dans le Profil */
const iaLigne = relais => `<div class="list"${relais ? ' style="margin-top:12px"' : ""}><button class="li noic" data-act="ia-guide"><span><b>${relais ? "Gemini, en renfort" : "Qui écrit tes fiches"}</b><span>${relais ? iaOn() ? "Il relit les fiches et prend le relais" : "Relire les fiches, sans toucher à ton quota" : !clCfg().ami ? `Le Claude ${esc(ajDe())}` : iaOn() ? "Gemini, avec ta clé" : "Gemini : il manque ta clé"}</span></span>${I.chev}</button></div>`;
function iaClick(a, b){
  if (a === "ia-guide") { IA.chg = 0; iaGuide(0); } else if (a === "ia-et") iaGuide(+b.dataset.v); else if (a === "ia-chg") { IA.chg = 1; iaGuide(1); } else if (a === "ia-coller") iaColler();
  else if (a === "ia-lien") setTimeout(() => { if (document.querySelector("#ia-lien")) iaGuide(2); }, 700); /* il revient de chez Google : l'étape d'après l'attend */
  else if (a === "ia-off") { iaEcris(IAK, null); closeSheet(); render(); toast(`La clé n'est plus sur ${ICI()}.`); } else return false;
  return true;
}
famille("ia-", iaClick);
quand("cle-gemini", () => { iaGuide(0); });
