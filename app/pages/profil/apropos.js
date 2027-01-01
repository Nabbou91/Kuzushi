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
const NEUF_V = "5.0";
const NEUF = () => [
  ["Un lien, et le cours se fait", "Dans le Dojo, touche +, colle un lien YouTube ou choisis une vidéo. Tako l'écoute, écrit les fiches et te prévient. Pour un ami, un seul lien suffit : Profil, Inviter un ami.", 'data-act="c-add"'],
  ["Récupération, à la place de Yagura", "Ta fraîcheur sur 10, le jour où tu seras le plus frais, et ce qui change dans tes séances. Tout vient de ce que tu fais, rien à remplir.", 'data-act="go" data-tab="jour" data-sub="yagura"'],
  ["Ton corps, à toucher", "Touche un muscle pour savoir s'il est reposé, ou l'endroit qui te fait mal pour le noter. Et chaque exercice montre ce qu'il travaille.", 'data-act="go" data-tab="profil" data-sub="corps"'],
  ["Ta semaine, d'un coup d'œil", "Ce que tu as fait, jour par jour, et ce qui reste. Le dimanche soir, ce qui peut changer.", 'data-act="go" data-tab="jour" data-sub="bilan"'],
  ["Tes charges, vraiment calculées", "Tako estime ta force d'après toutes tes séries. Chaque charge dit pourquoi elle monte, tient ou baisse, et la fin d'une séance annonce la prochaine.", 'data-act="tab" data-tab="seances"'],
  ["Il décide aussi sur plusieurs semaines", "Un mouvement qui bloque change une chose pendant quatre semaines, puis revient. La décharge vient plus tôt si tout recule, plus tard si tout monte. Tu peux toujours annuler.", 'data-act="go" data-tab="progres"'],
  ["Une affiche par page", "Elle annonce ta séance, change d'un jour à l'autre, et la page prend sa lumière. Fais glisser ton doigt dessus : elle a de la profondeur.", 'data-act="go" data-tab="profil" data-sub="oeuvres"'],
  ["Clair ou sombre, au choix", "En haut du Profil : Clair, Sombre, ou Auto pour suivre ton téléphone.", 'data-act="tab" data-tab="profil"'],
  ["Chaque cours a son héros", "Il sort de la carte, et donne ses couleurs au cours. Touche-le sur la page du cours pour en changer.", 'data-act="tab" data-tab="ecole"'],
  ["Ton fond d'écran, si tu préfères", `Le moine, la pagode ou ta photo se mettent toujours sur Le jour, à la place de l'affiche.`, 'data-act="go" data-tab="profil" data-sub="fond"']
];
function renderNeuf(){
  neufVu(); ecris(backTo("profil", "À propos", "installer") + H("Quoi de neuf") + `<div class="list pf-l">${NEUF().map(([t, d, a]) => `<button class="li noic" ${a}><span><b>${t}</b><span>${d}</span></span><span class="chev">${I.chev}</span></button>`).join("")}</div>`);
}
function renderApropos(){
  const st = standalone(), px = v => Math.round(v);
  ecris(backTo("profil", "Profil") + H(st ? "À propos" : "Installer l'app") + (st ? `<img class="ap-g" src="icons/icon-192.png" alt="" width="192" height="192">` : `<div class="card ap-i">${AIDE_INST}</div>`) + `
    <section class="sec${st ? " pf-first" : ""}"><p class="ap-v">Tako ${VERSION}</p><p class="ap-d">Les mises à jour se font toutes seules, jamais pendant une séance ou une vidéo.</p>
      <div class="list pf-l"><button class="li noic" data-act="go" data-tab="profil" data-sub="neuf"><span><b>Quoi de neuf</b><span>Ce que la ${NEUF_V} change pour toi</span></span><span class="chev">${I.chev}</span></button><button class="li noic" data-act="go" data-tab="profil" data-sub="oeuvres"><span><b>Les personnages</b><span>Les affiches de chaque page, et leur animé</span></span><span class="chev">${I.chev}</span></button></div>
      <button class="btn block sec" style="margin-top:12px" data-act="upd-check">${UPD.w ? "Installer la nouvelle version" : "Chercher une mise à jour"}</button></section>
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
  "app-share": () => appShare()
});
page("profil/installer", renderApropos);
page("profil/neuf", renderNeuf);
quand("configure", () => { DB.meta.neuf = NEUF_V; persist(); }, 10); /* qui vient d'arriver n'a rien de nouveau à apprendre */
