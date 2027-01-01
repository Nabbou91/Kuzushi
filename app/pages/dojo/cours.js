/* Tako · pages/dojo/cours.js
   La page d'un cours. */
"use strict";
/* 2.136, refait en 4.0 : la page d'un cours. Sa plaque prend tout le haut ; un seul gros bouton, puis les fiches par
   chapitre, une coche sur celles que tu maîtrises, l'aiguille rouge devant celle où tu en es. Sur PC, la plaque reste à gauche. */
function renderVideo(id){
  const v = vidOf(id); if (!v) { state.sub = null; return renderVideos(); }
  const keys = v.ch.map((c, i) => fkey(v, i)), favs = keys.filter(k => vk(k).fav).length, tr = keys.filter(k => vkStatus(k) === "retravailler").length, f = state.vf === "fav" && favs ? "fav" : state.vf === "tr" && tr ? "tr" : "";
  const L = v.ch.map((c, i) => ({c, i, k:keys[i], st:vkStatus(keys[i])})).filter(z => !f || (f === "fav" ? vk(z.k).fav : z.st === "retravailler"));
  const g = cvProg(v), nx = cvNext(v), dv = dvAny("cours", v.id), vu = g.seen || keys.some(k => vk(k).seen || vk(k).sr), need = !vInfo[v.id] && !v.yt;
  /* les fiches qui se suivent dans le même chapitre font un groupe */
  const G = []; L.forEach(z => { const n = z.c.chap || "", q = G[G.length - 1]; if (q && q.n === n) q.L.push(z); else G.push({n, L:[z]}); });
  const row = ({c, i, k, st}) => { const x = vk(k), sub = [st === "retravailler" ? `<em>à retravailler</em>` : "", x.note ? "note" : ""].filter(Boolean);
    const ici = nx?.i === i && nx.w === "Reprendre"; if (ici) sub.unshift("tu en es là");
    return swipe(`<button class="card vc vrow swc${ici ? " ici" : ""}" id="vc${i}" data-act="go" data-tab="ecole" data-sub="fiche:${v.id}:${i}" data-tenir="fiche:${v.id}:${i}"><span class="vc-n" aria-label="Fiche ${i + 1}, ${VST[st][0].toLowerCase()}">${i + 1}</span><span><b>${esc(c.n)}</b>${sub.length ? `<small>${sub.join(" · ")}</small>` : ""}</span>${x.fav ? `<i class="vc-fav">${I.heart}</i>` : ""}${st === "maitrise" ? tamp() : st === "cours" ? `<i class="vc-ok">${I.check}</i>` : ""}</button>`, "fiche", `${v.id}:${i}`).replace('class="sw"', ici ? 'class="sw sw-ici"' : 'class="sw"'); };
  ecris(`${backTo("ecole", "Dojo", "", "cv-back", `style="${pigSt(v.id)}"`)}<div class="cv-g"><div class="cv-a"><div class="cv-hero${aniOn() ? " he" : ""}" style="${pigSt(v.id)}"><button class="cv-ho" data-act="aff-see" data-k="${aniOn() ? aniHero(v.id) : ""}" data-v="${esc(v.id)}" aria-label="Le héros de ce cours. ${g.seen} fiche${g.seen > 1 ? "s" : ""} travaillée${g.seen > 1 ? "s" : ""} sur ${g.n}${g.m ? `, ${g.m} maîtrisée${g.m > 1 ? "s" : ""}` : ""}">${aniOn() ? aniHIm(aniHero(v.id), "h") : ""}</button>
    <header class="cv-t">${(N => `<b class="cv-nom" aria-hidden="true" style="--f:${cvTaille(N, 13.5, 62)}">${N.map(esc).join("<br>")}</b>`)(cvLignes(cvNom(v), 13.5, 62 / EM)) /* 4.1 : 62 % de la largeur, le nom laisse voir l'affiche */}<h1>${esc(v.n)}</h1><p class="cv-m">${g.seen ? `${g.seen} sur ${g.n} fiche${g.n > 1 ? "s" : ""}` : `${g.n} fiche${g.n > 1 ? "s" : ""}`} · ${Math.round(v.dur / 60)} min${v.disc ? " · " + esc(v.disc) : ""}</p>${anneau("cv:" + v.id, g.seen / g.n, {n:g.n, vif:1, now:1, barre:1})}</header></div>
    ${nx ? `<button class="btn block cta vprog-go" data-act="go" data-tab="ecole" data-sub="fiche:${v.id}:${nx.i}" aria-label="${nx.w}, fiche ${nx.i + 1} : ${esc(v.ch[nx.i].n)}">${nx.w} · fiche ${nx.i + 1}</button>` : ""}
    ${(B => B.length ? `<div class="cd-entries vprog-2" style="--n:${B.length}">${B.join("")}</div>` : "")([/* 4.10 : rien à réviser avant la première fiche */ vu ? `<button class="btn sec" data-act="rev-course" data-k="${v.id}">Réviser</button>` : "", vu ? `<button class="btn sec" data-act="cards" data-k="cours" data-v="${esc(v.id)}">En cartes</button>` : "", vu && dv ? `<button class="btn sec" data-act="dv" data-k="cours" data-v="${esc(v.id)}" aria-label="Devine la suite, en vidéo">En vidéo</button>` : "", v.ch.length > 1 ? `<button class="btn sec cr-go" data-act="crf-open" data-k="${esc(v.id)}" aria-label="Plan du cours">${vu ? "Plan" : "Voir le plan du cours"}</button>` : ""].filter(Boolean))}
    ${v.d && !g.seen ? `<p class="vc-desc" onclick="this.classList.toggle('open')">${esc(v.d)}</p>` : ""}
    ${need ? vLocalCard(v) : ""}
    ${v.rel?.holes?.length && !v.chk ? `<div class="alert v-holes"><b>Passage${v.rel.holes.length > 1 ? "s" : ""} sans fiche : ${v.rel.holes.map(([a, b]) => `${v.vids ? `vidéo ${vPart(v, a).k + 1}, ` : ""}${vMm(v, a)} à ${vMm(v, Math.min(b, vPart(v, a)?.e ?? b), a)}`).join(", ")}.</b> L'instructeur y enseigne, mais l'analyse n'en a rien gardé. ${v.src === "file" ? `<button class="linkbtn" data-act="g-redo" data-k="${v.id}">Refaire l'analyse</button>` : ""}</div>` : ""}
    ${v.rel?.by === "gemini" && !v.chk ? `<div class="note v-gem">Fiches faites par Gemini seul : moins complètes.${v.src === "file" ? ` <button class="linkbtn" data-act="g-redo" data-k="${v.id}">Refaire l'analyse avec Whisper et Claude</button>` : " Pour les refaire, télécharge la vidéo et ajoute-la comme fichier."}</div>` : ""}
    ${v.chk ? `<div class="note">Vérification automatique en cours : chaque détail est revu à l'aveugle, ce qui n'est pas confirmé sera retiré. Les exercices attendent la fin.${gJob()?.cid === v.id ? ` <button class="linkbtn" data-act="go" data-tab="ecole" data-sub="analyse">Voir où elle en est</button>` : ""}</div>` : ""}</div><div class="cv-b">
    ${favs || tr ? `<div class="chips cv-f"><button class="chip" data-act="vf" data-v="" aria-pressed="${!f}">Toutes</button>${favs ? `<button class="chip" data-act="vf" data-v="fav" aria-pressed="${f === "fav"}">Favoris · ${favs}</button>` : ""}${tr ? `<button class="chip" data-act="vf" data-v="tr" aria-pressed="${f === "tr"}">À retravailler · ${tr}</button>` : ""}</div>` : ""}
    ${G.map(q => { const ok = q.L.filter(z => z.st !== "apprendre").length; return `<section class="sec cv-ch"><div class="h2row"><h2>${esc(q.n || (G.length > 1 ? "Autres fiches" : "Les fiches"))}</h2><span class="cv-k">${ok ? `${ok} sur ${q.L.length}` : ""}</span></div><div class="vch">${q.L.map(row).join("")}</div></section>`; }).join("")}
    ${v.bib && bibNewer(v) ? `<div class="note">Une nouvelle version de ce cours est dans la bibliothèque. <button class="linkbtn" data-act="bib-take" data-k="${esc(v.bib.id)}">La prendre</button> (tes notes et révisions suivent).</div>` : ""}
    ${v.local && !v.bib && bibOn() && clOn() ? `<div class="list" style="margin-top:8px">${bibRow(v)}</div>` : ""}
    <details class="fk-plus vc-plus"${state.vcPlus === v.id ? " open" : ""}><summary>Plus</summary><div class="fk-pl">
    ${v.d && g.seen ? `<p class="vc-desc open">${esc(v.d)}</p>` : ""}
    ${need ? "" : vLocalCard(v)}
    <p class="small">${v.rel?.ecoute === "whisper" ? "Fiches écrites par Claude à partir de ce que dit l'instructeur (écoute Whisper)" : v.raw ? "Fiches tirées de ce que dit l'instructeur" : `Fiches écrites à partir des sous-titres (${esc(v.lang)})`}.</p>
    ${v.rel && !v.chk ? `<details class="v-about"${state.vAbout ? " open" : ""}><summary>À propos de l'analyse</summary><p class="small v-rel">${esc(relTxt(v.rel))}</p>${v.rel.diag ? relDiag(v.rel.diag) : ""}</details>` : ""}
    ${v.termes?.length ? `<details class="fs vc-termes"><summary>Termes techniques · ${v.termes.length}</summary><dl>${v.termes.map(([a, b]) => `<dt>${esc(a)}</dt><dd>${esc(b)}</dd>`).join("")}</dl></details>` : ""}
    ${v.ch.length > 1 ? `<button class="btn block line cr-all-go" style="margin-top:8px" data-act="go" data-tab="ecole" data-sub="carte:${esc(v.id)}">${I.tjeu}Réactions et suites, fiche par fiche</button>` : ""}
    ${v.src === "file" ? `<button class="btn block line" style="margin-top:8px" data-act="g-redo" data-k="${v.id}">Refaire l'analyse</button>` : ""}
    <button class="btn block line" style="margin-top:8px" data-act="go" data-tab="ecole" data-sub="edit:${v.id}:new${v.ch.length - 1}">${I.add}Ajouter une fiche</button>
    ${v.bib?.from ? `<p class="small">Pris dans la bibliothèque, partagé par ${esc(v.bib.from)}.</p>` : ""}
    <div class="grid2" style="margin-top:12px">${v.local ? `<button class="btn sm sec" data-act="c-share" data-k="${v.id}">${I.share}Partager les fiches</button>` : "<span></span>"}<button class="btn sm line" data-act="c-del-ask" data-k="${v.id}">${I.trash}Supprimer le cours</button></div>
    ${v.local ? `<p class="small">Le partage envoie les fiches, jamais la vidéo : chaque partenaire choisit son propre fichier vidéo.</p>` : ""}
    ${PC() ? "" : `<p class="small">Astuce : glisse une fiche vers la gauche pour la supprimer.</p>`}</div></details></div></div>`);
  vLocalCheck(v.id); capLoad(v);
}
function vLocalCard(v, mini, t){
  const inf = vInfo[v.id]; mini = mini && !inf && !v.yt; if (mini && v.bib && !vidUrl(v)) return ""; /* dit une fois, sur la page du cours */
  return `<div class="card vloc${mini ? " vloc-mini" : ""}">${inf ? `<div class="row" style="justify-content:space-between;flex-wrap:nowrap;gap:10px"><div><b>Vidéo sur ${ICI()}</b><small>${mb(inf.size)}${inf.saved ? "" : " · à rechoisir à la prochaine ouverture"}</small></div><button class="btn sm sec" data-act="v-at" data-k="${v.id}" data-v="0">${I.play}Lire</button></div>
      <button class="linkbtn" style="margin-top:8px" data-act="v-del" data-k="${v.id}">Retirer la vidéo de ${ICI()}</button>`
    : v.vids ? `<div class="vloc-yt"><div><b>${v.vids.length} vidéos YouTube</b><small>Chaque fiche ouvre la sienne, avec Internet.</small></div></div>`
    : v.yt ? `<div class="vloc-yt"><div><b>Vidéo YouTube</b><small>Les extraits se lisent ici avec Internet.</small></div><label class="btn sm sec">Hors ligne<input type="file" accept="video/*,.mp4,.mov,.m4v,.webm,.flv,.avi,.3gp,.mpg" data-vfile="${v.id}" hidden></label>${v.yt ? "</div>" : ""}`
    /* 4.10 : le cours d'un ami, sans sa vidéo : on ne réclame pas un fichier qu'il n'a pas */
    : v.bib && !vidUrl(v) ? `<div class="vloc-yt"><div><b>Sans vidéo</b><small>Elle est restée chez ${esc(v.bib.from || "ton ami")} : les fiches se lisent sans elle.</small></div><label class="btn sm sec">J'ai le fichier<input type="file" accept="video/*,.mp4,.mov,.m4v,.webm,.flv,.avi,.3gp,.mpg" data-vfile="${v.id}" hidden></label></div>`
    : mini && v.bib && vidUrl(v) ? `<div><b>${v.src === "bilibili" ? "Sur Bilibili" : "En ligne"}</b><small>Le passage commence à ${vMm(v, t || 0)}.</small></div><a class="btn sm sec" href="${esc(vidUrl(v, t || 0))}" target="_blank" rel="noopener">${I.play}Ouvrir</a>`
    : mini ? `<div><b>Vidéo absente ${PC() ? "de l'ordinateur" : "du téléphone"}</b><small>${PC() ? "Glisse le fichier ici, ou choisis-le une fois" : "Choisis-la une fois"} pour voir l'extrait ici.</small></div><label class="btn sm sec">${I.add}Choisir<input type="file" accept="video/*,.mp4,.mov,.m4v,.webm,.flv,.avi,.3gp,.mpg" data-vfile="${v.id}" hidden></label>`
    : vidUrl(v) ? `<div class="vloc-yt"><div><b>Vidéo ${v.src === "bilibili" ? "sur Bilibili" : "en ligne"}</b><small>${PC() ? "Glisse le fichier ici" : "Le fichier"} pour les extraits</small></div>
      <a class="btn sm sec" href="${esc(vidUrl(v))}" target="_blank" rel="noopener">${I.play}Ouvrir</a>
      <label class="btn sm line">Fichier<input type="file" accept="video/*,.mp4,.mov,.m4v,.webm,.flv,.avi,.3gp,.mpg" data-vfile="${v.id}" hidden></label></div>`
    : `<div class="vloc-yt"><div><b>Regarder dans l'app</b><small>${PC() ? "Glisse le fichier ici, ou choisis-le" : "Choisis le fichier une fois"}</small></div>
      <label class="btn sm">${I.add}Choisir<input type="file" accept="video/*,.mp4,.mov,.m4v,.webm,.flv,.avi,.3gp,.mpg" data-vfile="${v.id}" hidden></label></div>`}</div>`;
}
async function vSave(id, file){
  { const L = vidOf(id)?.vids; if (L) return toast(`Ce cours est fait de ${L.length} vidéos YouTube : un seul fichier ne peut pas les remplacer.`); }
  toast("Enregistrement de la vidéo…", null, null, 60000);
  vUrlOff(id);
  try { await VDB.put(id, file); vMem[id] = file; toast(`Vidéo enregistrée sur ${ICI()}.`); }
  catch { vMem[id] = file; file.temp = true; toast("Stockage plein : la vidéo marche jusqu'à la fermeture de l'app."); }
  await vLocalCheck(id); render();
}
/* Après lecture : un cours déjà validé (partagé par un partenaire) s'ajoute tel quel ; sinon, écran de validation. */
function courseOpen(txt){
  const r = courseParse(txt); if (r.err) return r.err;
  const c = r.course;
  if (c.valide) { coursePublish(c); return null; }
  state.cimp = {c, keep:c.ch.map(() => true)};
  closeSheet(); go("ecole", "import"); return null;
}

/* 2.124 (PC) : glisser le fichier d'une vidéo sur la page d'un cours ou d'une fiche l'enregistre pour ce cours */
document.addEventListener("dragover", ev => { if (CM.on) return ev.preventDefault(); if (state.tab === "ecole" && /^(video|fiche):/.test(state.sub || "") && [...(ev.dataTransfer?.items || [])].some(x => x.kind === "file")) { ev.preventDefault(); document.body.classList.add("dropping"); } });
document.addEventListener("dragleave", ev => { if (!ev.relatedTarget) document.body.classList.remove("dropping"); });
document.addEventListener("drop", ev => { document.body.classList.remove("dropping");
  const m = /^(?:video|fiche):([^:]+)/.exec(state.tab === "ecole" ? state.sub || "" : ""), f = ev.dataTransfer?.files?.[0]; if (CM.on) { ev.preventDefault(); return cmFile(f); } if (!m || !f) return; ev.preventDefault();
  if (!/^video\//.test(f.type) && !/\.(mp4|mov|m4v|webm|mkv|flv|avi|3gp|mpg)$/i.test(f.name)) { toast("Ce fichier n'est pas une vidéo."); return; }
  vSave(m[1], f); });

/* ce que font ses boutons */
agir({
  "rev-course": (b, {k}) => { state.qz = null; state.revScope = {scope:"cours", id:k}; go("ecole", "revision"); },
  "g-redo": (b, {k}) => openSheet(`<h2>Refaire l'analyse ?</h2><p class="small">La vidéo repart sur ton GitHub : Whisper la réécoute et Claude refait les fiches. Elles remplacent celles de ce cours, sauf s'il en a bien plus (la nouvelle version va alors à côté). Tes notes, statuts et révisions suivent. Les corrections faites à la main sur ce cours seront remplacées.</p><button class="btn block" style="margin-top:12px" data-act="g-redo-go" data-k="${esc(k)}">Refaire l'analyse</button>`),
  "g-redo-go": (b, {k}) => gRedo(k),
  "c-del-ask": (b, {k}) => { const cv = vidOf(k); if (!vInfo[k] && !cv?.over) return courseRemove(k); openSheet(`<h2>Supprimer ce cours ?</h2><p class="small">Ses fiches disparaissent de l'app. Tes notes, statuts et révisions sont gardés : ils reviennent si le cours revient. ${vInfo[k] ? `Sa vidéo, ${mb(vInfo[k].size)}, reste sur ${ICI()} si tu la gardes.` : ""}</p><button class="btn block dng" style="margin-top:12px" data-act="c-rm" data-k="${esc(k)}">${I.trash}Supprimer le cours${vInfo[k] ? ", garder la vidéo" : ""}</button>${vInfo[k] ? `<button class="btn block dng" style="margin-top:8px" data-act="c-rm" data-k="${esc(k)}" data-v="v">${I.trash}Supprimer le cours et sa vidéo</button>` : ""}${cv?.over ? `<button class="btn block line" style="margin-top:8px" data-act="c-del" data-k="${esc(k)}">Seulement revenir aux fiches d'origine</button>` : ""}`); },
  "c-del": (b, {k}) => { closeSheet(); courseDelete(k); },
  "c-rm": (b, {k, v}) => { closeSheet(); courseRemove(k, v === "v"); },
  "v-seules": () => vSeules().then(L => { const n = L.length; if (!n) return render(); openSheet(`<h2>Retirer ${n > 1 ? `ces ${n} vidéos` : "cette vidéo"} ?</h2><p class="small">${n > 1 ? "Leurs cours ne sont plus" : "Son cours n'est plus"} dans Tako : elle${n > 1 ? "s ne servent" : " ne sert"} plus à rien ici. Tu libères ${mb(L.reduce((a, z) => a + z.size, 0))}.</p><button class="btn block dng" style="margin-top:12px" data-act="v-seules-go">Retirer</button>`); }),
  "v-seules-go": () => { closeSheet(); vSeules().then(L => vSeulesOff(L.map(z => z.id))).then(() => { render(); toast("C'est retiré."); }); },
  vf: (b, {v}) => { state.vf = v || null; render(); },
  "v-del": (b, {k}) => { const ids = vSame(k); Promise.all(ids.map(x => VDB.del(x).catch(() => {}))).then(() => { ids.forEach(x => { delete vMem[x]; vInfo[x] = null; vUrlOff(x); }); render(); toast(ids.length > 1 ? "Vidéo retirée du téléphone (elle servait aussi à l'autre analyse de ce cours)." : "Vidéo retirée du téléphone."); }); }
});
champ("[data-vfile]", {fini: t => { const id = t.dataset.vfile, f = fichier(t); if (f) vSave(id, f); }});
page("ecole/video:", id => renderVideo(id.split(":")[0]), {nom: id => vidOf(id.split(":")[0])?.n});
/* venir d'une fiche à la page de son cours : la liste s'ouvre sur cette fiche, qui s'allume un instant */
quand("arrive", (de, ou) => {
  const m = /^ecole\/fiche:([^:]+):(\d+)$/.exec(de || ""), n = /^ecole\/video:(.+)$/.exec(ou || ""); if (!m || !n || m[1] !== n[1]) return;
  const r = document.getElementById("vc" + m[2]), s = scroller(); if (!r || !s) return;
  s.scrollTop = Math.max(0, r.getBoundingClientRect().top - s.getBoundingClientRect().top + s.scrollTop - s.clientHeight * .4);
  r.classList.add("vc-was"); setTimeout(() => r.classList.remove("vc-was"), 1600);
});
