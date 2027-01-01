/* Tako · pages/dojo/import.js
   Recevoir un cours tout fait, le valider, le publier. */
"use strict";
/* 2.65 : le raccourci « Pour Tako » télécharge la vidéo d'un lien sur le téléphone (a-Shell + yt-dlp, outils/tako.py) */
/* a-Shell ne connaît pas « && » : deux commandes, l'une après l'autre */
const RACC_INSTALL = ["pip install yt-dlp", "curl -fL -o ~/Documents/tako.py https://nabbou91.github.io/Kuzushi/outils/tako.py"];
function raccSheet(){
  openSheet(`<h2>Le raccourci « Pour Tako »</h2>
    <p class="small">Il télécharge la vidéo d'un lien sur ton téléphone, en 360 à 480p : assez net pour Whisper et les images des fiches, et 3 à 4 fois plus léger à envoyer. Le titre et le lien suivent la vidéo jusque dans Tako.</p>
    <h3 class="ca-or">Une seule fois (5 min)</h3>
    <ol class="small racc">
      <li>Installe l'app gratuite <b>a-Shell</b> depuis l'App Store.</li>
      <li>Ouvre-la et tape ces deux commandes, <b>l'une après l'autre</b> : colle la première, valide, attends qu'elle finisse (une minute), puis la seconde.${RACC_INSTALL.map((c, i) => `<code class="racc-c">${esc(c)}</code><button class="btn sm line" data-act="racc-copy" data-v="${i}">Copier la ${i ? "seconde" : "première"}</button>`).join("")}</li>
      <li>Dans l'app <b>Raccourcis</b>, crée un raccourci nommé <b>Pour Tako</b> :
        <ul><li>dans ses réglages (ⓘ), active <b>Afficher dans la feuille de partage</b>, pour les URL et le texte ;</li>
        <li>ajoute l'action a-Shell <b>Execute Command</b> et écris <code>python3 ~/Documents/tako.py ""</code>, puis insère la variable <b>Entrée du raccourci</b> <b>entre les deux guillemets</b> (sans eux, les liens qui contiennent « &amp; » sont coupés). Le tout sur <b>une seule ligne</b> : un retour à la ligne avant le lien l'empêche d'arriver ;</li>
        <li>laisse cette action ouvrir a-Shell (elle a besoin de l'app au premier plan).</li></ul></li>
    </ol>
    <h3 class="ca-or">À chaque cours</h3>
    <ol class="small racc">
      <li>Sur la vidéo (YouTube, Bilibili, un site…) : <b>Partager › Pour Tako</b>.</li>
      <li>Garde l'écran allumé pendant le téléchargement (1 à 3 min en wifi pour une heure) : iOS met a-Shell en pause si tu changes d'app.</li>
      <li>Ouvre Tako › Ajouter un cours › Choisir le fichier vidéo › <b>a-Shell › Tako</b>.</li>
    </ol>
    <p class="small">Si un téléchargement échoue, le raccourci met yt-dlp à jour tout seul : relance-le. Les vidéos privées ou réservées aux membres ne se téléchargent pas.</p>`);
}
function renderImport(){
  const S_ = state.cimp; if (!S_) { state.sub = null; return renderVideos(); }
  const c = S_.c, nk = S_.keep.filter(Boolean).length, exists = VIDEOS.some(v => v.id === c.id);
  ecris(backTo("ecole", "Dojo") + H("Valider le cours", `${esc(c.n)} · ${esc(c.a)} · ${c.ch.length} fiches proposées. Rien n'est enregistré avant « Publier ».`) + `
    ${exists ? `<div class="note">Un cours du même nom existe déjà : publier le remplace. Tes statuts, notes et révisions restent, fiche par fiche, tant que le nom de la fiche ne change pas.</div>` : ""}
    <div class="card"><div class="field"><label for="c-n">Titre</label><input class="input" id="c-n" value="${esc(c.n)}" maxlength="120"></div></div>
    <div class="vch">${c.ch.map((f, i) => `<article class="card ci${S_.keep[i] ? "" : " off"}"><div class="ci-h"><span class="vc-n">${i + 1}</span><span><b>${esc(f.n)}</b><small>${esc(f.pos || "")} · ${vMm(c, f.t)}</small></span>
        <button class="chip" data-act="ci-keep" data-v="${i}" aria-pressed="${S_.keep[i]}">${S_.keep[i] ? "Gardée" : "Écartée"}</button></div>
      ${S_.keep[i] ? `${f.idee ? `<p class="ci-i">${esc(f.idee)}</p>` : ""}<ul class="ci-d">${f.det.map(([t, s]) => `<li><i>${vMm(c, s)}</i>${esc(t)}</li>`).join("")}</ul>` : ""}</article>`).join("")}</div>
    <button class="btn block" data-act="c-pub" ${nk ? "" : "disabled"}>Publier ${nk} fiche${nk > 1 ? "s" : ""}</button>
    <button class="btn block line" style="margin-top:8px" data-act="c-cancel">Abandonner</button>`);
}
/* Publication : les fiches gardées */
function courseFromImport(){
  const S_ = state.cimp, c = S_.c, n = ($("#c-n")?.value || c.n).trim().slice(0, 120) || c.n;
  return {...c, n, ch:c.ch.filter((f, i) => S_.keep[i])};
}
function coursePublish(c){
  vSync(); const prev = VIDEOS.find(v => v.id === c.id); courseSave(c, prev); state.cimp = null;
  go("ecole", "video:" + c.id); toast(`${c.ch.length} fiche${c.ch.length > 1 ? "s" : ""} publiée${c.ch.length > 1 ? "s" : ""}.${c.yt || vInfo[c.id] ? "" : ` Choisis la vidéo sur ${ICI()} pour les extraits.`}`);
}
/* Partage aux partenaires : les fiches seules, déjà validées. La vidéo ne part jamais avec. */
async function courseShare(id){
  const v = vidOf(id); if (!v) return; const {local, added, over, edited, raw, chk, ...c} = v, name = `kuzushi-cours-${v.id}.json`;
  if (c.rel) { const {diag, ...r} = c.rel; c.rel = r; }
  const txt = JSON.stringify({kuzushi:"cours", v:1, valide:true, ...c}, null, 1), blob = new Blob([txt], {type:"application/json"});
  /* App iPhone : feuille de partage d'iOS (Messages, WhatsApp, AirDrop…) */
  const F = typeof NATIVE !== "undefined" && NATIVE && CP("Filesystem"), Sh = F && CP("Share");
  if (Sh) { try { const r = await F.writeFile({path:name, data:txt, directory:"CACHE", encoding:"utf8"}); await Sh.share({title:v.n, files:[r.uri]}); return; } catch {} }
  try { const file = new File([blob], name, {type:"application/json"}); if (navigator.canShare && navigator.canShare({files:[file]})) { navigator.share({files:[file], title:v.n}).catch(() => {}); return; } } catch {}
  const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
}

/* Demander à iOS de garder le stockage de l'app (vidéos, images) au lieu de pouvoir l'effacer quand la place manque. */
addEventListener("load", () => { try { navigator.storage?.persist?.().catch(() => {}); } catch {} });

/* ce que font ses boutons */
agir({
  racc: () => raccSheet(),
  "racc-copy": (b, {v}) => { try { navigator.clipboard.writeText(RACC_INSTALL[+v || 0]).then(() => toast("Commande copiée : colle-la dans a-Shell.")).catch(() => toast("Copie impossible : recopie la commande.")); } catch { toast("Copie impossible : recopie la commande."); } },
  "ci-keep": (b, {v}) => { const i = +v; state.cimp.keep[i] = !state.cimp.keep[i]; render(); },
  "c-pub": () => coursePublish(courseFromImport()),
  "c-cancel": () => { state.cimp = null; go("ecole", null); },
  "c-share": (b, {k}) => courseShare(k)
});
page("ecole/import", renderImport);
