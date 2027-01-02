/* Tako · pages/profil/apropos.js
   À propos : la version, l'installation, ce qui est nouveau, envoyer Tako à un ami. */
"use strict";
const appLink = () => `${location.origin}${location.pathname.replace(/index\.html$/, "")}`;
async function appShare(){
  const text = "Installe Tako sur ton iPhone : ouvre ce lien dans Safari, touche Partager, puis « Sur l'écran d'accueil ». Les cours sont dans l'onglet Dojo.", url = appLink();
  try { if (navigator.share) { await navigator.share({title:"Tako", text, url}); return; } } catch (e) { if (e?.name === "AbortError") return; }
  try { await navigator.clipboard.writeText(text + "\n" + url); toast("Message copié : colle-le à ton ami."); } catch { toast("Copie impossible."); }
}

/* ============================== À PROPOS, QUOI DE NEUF (3.0) ==============================
   Les mises à jour se font toutes seules : sans cette page, on ne saurait jamais qu'une nouveauté existe. Seulement ce qui change
   quelque chose pour toi, chaque ligne mène à l'endroit. À une prochaine grande version : changer NEUF_V et la liste. */
const NEUF_V = "6.5";
const NEUF = () => [
  ["Ton PC, pareil que ton téléphone", "Branche-le une fois avec un lien. Ensuite, séances, poids, fiches et cours se suivent tout seuls, dans les deux sens.", 'data-act="go" data-tab="profil" data-sub="appareils"'],
  ["Chaque chose à sa place", "Le même ordre sur toutes les pages, des visages dégagés, ta semaine entière d'un coup d'œil, et tes exercices sans défiler.", 'data-act="tab" data-tab="seances"'],
  ["Des couleurs mates, et tes affiches", "Cinquante-trois dessins choisis en tournoi : Garō, Shanks, Musashi, Ryu, Goku… Plus rien ne brille ni ne crie, comme un livre d'illustrations.", 'data-act="go" data-tab="profil" data-sub="oeuvres"'],
  ["La vidéo, en grand", "En plein écran, glisse pour avancer, pince pour zoomer, et passe d'une étape à l'autre d'un toucher.", 'data-act="tab" data-tab="ecole"'],
  ["Un seul bouton pour tout", "La loupe ronde, en bas à droite. Écris ce que tu cherches, ou ce que tu veux faire : « 72,4 », « genou droit 4 », « 5 x 6 min », « demain jambes ».", 'data-act="ec-search"'],
  ["« Retour » te ramène d'où tu viens", "Toujours, et à la même hauteur. Et quand ton téléphone ferme Tako, il rouvre la page où tu étais.", 'data-act="tab" data-tab="ecole"'],
  ["Garde le doigt appuyé", "Sur un onglet, un cours ou une fiche : ses raccourcis s'ouvrent juste à côté.", 'data-act="tab" data-tab="ecole"'],
  ["Annuler, même des jours plus tard", "Plus de « Tu es sûr ? » à chaque geste : ce que tu changes se défait, une chose à la fois, pendant un mois.", 'data-act="ch-open"'],
  ["Ta séance te suit", "Tu la quittes pour revoir une fiche ? Une pastille, en bas, t'y ramène.", 'data-act="tab" data-tab="seances"'],
  ["Un lien, et le cours se fait", "Dans le Dojo, touche +, colle un lien YouTube ou choisis une vidéo. Tako l'écoute, écrit les fiches et te prévient. Pour un ami, un seul lien suffit : Profil, Inviter un ami.", 'data-act="c-add"'],
  ["Récupération, à la place de Yagura", "Ta fraîcheur sur 10, le jour où tu seras le plus frais, et ce qui change dans tes séances. Tout vient de ce que tu fais, rien à remplir.", 'data-act="go" data-tab="jour" data-sub="yagura"'],
  ["Ton corps, à toucher", "Touche un muscle pour savoir s'il est reposé, ou l'endroit qui te fait mal pour le noter. Et chaque exercice montre ce qu'il travaille.", 'data-act="go" data-tab="profil" data-sub="corps"'],
  ["Tes charges, vraiment calculées", "Tako estime ta force d'après toutes tes séries. Chaque charge dit pourquoi elle monte, tient ou baisse, et la fin d'une séance annonce la prochaine.", 'data-act="tab" data-tab="seances"']
];
function renderNeuf(){
  neufVu(); ecris(backTo("profil", "À propos", "installer") + H("Quoi de neuf") + `<div class="list pf-l">${NEUF().map(([t, d, a]) => `<button class="li noic" ${a}><span><b>${t}</b><span>${d}</span></span><span class="chev">${I.chev}</span></button>`).join("")}</div>`);
}
/* Ce qui a coincé : gardé sur l'appareil seulement (noyau/erreurs.js) ; « Copier » en fait un texte à envoyer à celui qui répare */
const PN_OU = {app:"dans l'app", attente:"en attendant une réponse", dessine:"après l'affichage d'une page", enregistre:"en enregistrant"};
const panneOu = ou => PN_OU[ou] || (/^page /.test(ou) ? `sur ${(z => TABS.find(t => t[0] === z)?.[1] || {progres:"Progrès", profil:"Profil"}[z] || z)(ou.slice(5).split("/")[0])}` : ou);
const pannesHtml = () => (L => !L.length ? "" : `<details class="cmore sec ap-k"><summary><b>Ce qui a coincé</b><small>${L.length > 1 ? `${L.length} petits problèmes notés` : "Un petit problème noté"} sur ${ICI()}</small></summary>
    <p class="small">Rien n'est envoyé. Si quelque chose ne marche pas, copie ce texte et envoie-le à celui qui s'occupe de Tako.</p>
    <ul class="ap-kl">${L.slice(0, 8).map(x => `<li><b>${esc(fmtDate(ds(new Date(x.at)), {day:"numeric", month:"long"}))}, ${esc(panneOu(x.ou))}</b><small>${esc(x.m.slice(0, 120))}${x.n > 1 ? `, ${x.n} fois` : ""}</small></li>`).join("")}</ul>
    <div class="grid2"><button class="btn sm" data-act="panne-copie">Copier</button><button class="btn sm sec" data-act="panne-efface">Effacer la liste</button></div></details>`)(pannes());
function renderApropos(){
  const st = standalone(), px = v => Math.round(v);
  ecris(backTo("profil", "Profil") + H(st ? "À propos" : "Installer l'app") + (st ? `<img class="ap-g" src="icons/icon-192.png" alt="" width="192" height="192">` : `<div class="card ap-i">${AIDE_INST}</div>`) + `
    <section class="sec${st ? " pf-first" : ""}"><p class="ap-v">Tako ${VERSION}</p><p class="ap-d">Les mises à jour se font toutes seules, jamais pendant une séance ou une vidéo.</p>
      <div class="list pf-l"><button class="li noic" data-act="go" data-tab="profil" data-sub="neuf"><span><b>Quoi de neuf</b><span>Ce que la ${NEUF_V} change pour toi</span></span><span class="chev">${I.chev}</span></button><button class="li noic" data-act="go" data-tab="profil" data-sub="oeuvres"><span><b>Les personnages</b><span>Les affiches de chaque page, et leur animé</span></span><span class="chev">${I.chev}</span></button></div>
      <button class="btn block sec" style="margin-top:12px" data-act="upd-check">${UPD.w ? "Installer la nouvelle version" : "Chercher une mise à jour"}</button></section>
    ${pannesHtml()}
    <details class="fk-plus"${state.fkPlus === "installer" ? " open" : ""}><summary>Plus</summary><div class="fk-pl">
      <p class="small">Tako (蛸) : la pieuvre, huit bras pour tout contrôler. L'app s'appelait d'abord Kuzushi (崩し) : en judo, l'art de déséquilibrer l'adversaire avant de le projeter.</p>
      <p class="small">Son visage est celui de Koro-sensei, le professeur-pieuvre d'<i>Assassination Classroom</i>, de Yūsei Matsui.</p>
      <p class="small">Police Geist, sous licence SIL Open Font. Silhouette du corps d'Hicham Elabbassi, sous licence MIT. ${NATIVE ? "App iPhone (AltStore)" : "Version web"}. Écran : ${px(innerHeight)} / ${px(Math.max(screen.height, screen.width))} pt, écart ${getComputedStyle(document.documentElement).getPropertyValue("--vgap").trim() || "0px"}, fond ${px($("#aura")?.getBoundingClientRect().bottom || 0)}.</p></div></details>`);
}
function neufVu(){ if (DB.meta.neuf !== NEUF_V) { DB.meta.neuf = NEUF_V; persist(); } }
/* À qui se servait déjà de l'app (qui la configure ici ne le voit pas : finishOnb pose le repère), quand Le jour ou le Dojo est là et que rien d'autre ne parle.
   Une fois par ouverture au plus ; lu (touché, ou resté cinq secondes à l'écran), il ne revient plus. */
function neufDit(n = 0){
  let dit = null; try { dit = sessionStorage.getItem("kz-neuf"); } catch {}
  if (DB.meta.neuf === NEUF_V || !DB.meta.onboarded || dit) return;
  if (!["jour", "ecole"].includes(state.tab) || state.sub || coucheOuverte() || $("#scrim") || $("#toast") || document.hidden) { if (n < 20) setTimeout(() => neufDit(n + 1), 3000); return; }
  try { sessionStorage.setItem("kz-neuf", "1"); } catch {}
  toast(`Tako ${NEUF_V} : beaucoup de choses ont changé.`, "Voir", () => go("profil", "neuf"), 9000); const t = $("#toast"); setTimeout(() => { if (t.isConnected && !document.hidden) neufVu(); }, 5000);
}
/* ce que font ses boutons */
agir({
  "panne-copie": async () => { const t = [`Tako ${VERSION}, ${new Date().toLocaleString("fr-FR")}, écran ${innerWidth} × ${innerHeight}${standalone() ? ", app installée" : ""}`, navigator.userAgent, ...pannes().map(x => `${new Date(x.at).toLocaleString("fr-FR")} · ${x.v} · ${x.ou}${x.n > 1 ? ` · ${x.n} fois` : ""}\n${x.m}\n${x.p}`)].join("\n\n"); try { await navigator.clipboard.writeText(t); toast("Copié : colle-le dans ton message."); } catch { openSheet(`<h2>Ce qui a coincé</h2><textarea readonly class="aj-t">${esc(t)}</textarea>`); } },
  "panne-efface": () => { try { localStorage.removeItem(ERR_K); } catch {} render(); toast("Liste effacée."); },
  "app-share": () => appShare()
});
page("profil/installer", renderApropos);
page("profil/neuf", renderNeuf);
quand("configure", () => { DB.meta.neuf = NEUF_V; persist(); }, 10); /* qui vient d'arriver n'a rien de nouveau à apprendre */
