/* ============================== MES VIDÉOS ==============================
   Aucun cours livré avec l'app depuis 2.80 : tous les cours (dont « Art of Outside Passing »)
   sont dans la Bibliothèque et chacun prend ceux qu'il veut. Chaque fiche ouvre la vidéo à la seconde
   où le geste est montré. t = seconde de début dans la vidéo. */
const VIDEOS = [];
const vidOf = id => { if (typeof vSync === "function") vSync(); return VIDEOS.find(v => v.id === id); };
const vidUrl = (v, t) => v.yt ? `https://www.youtube.com/watch?v=${v.yt}${t ? `&t=${Math.max(0, Math.floor(t) - 2)}s` : ""}` : v.src === "bilibili" ? `https://www.bilibili.com/video/${v.bv}/${t ? `?t=${Math.max(0, t - 2)}` : ""}` : v.url;
/* À tester au prochain cours : un point choisi dans une fiche, et réussi / tenté / pas eu l'occasion après le cours */
const VT = () => P().vtest || null;
const vtRes = () => P().vres || {};
function vtStats(vid, ci){ const R = Object.values(vtRes()).filter(r => r.v === vid && r.c === ci); return {ok:R.filter(r => r.r === "ok").length, tr:R.filter(r => r.r === "try").length, no:R.filter(r => r.r === "no").length}; }
function goalFor(d = today()){
  const T = VT(); if (!T || !daySess(pd(d).getDay()).some(s => s.type === "combat")) return null;
  const r = vtRes()[d], v = vidOf(r?.v || T.v), c = v?.ch[r ? r.c : T.c]; if (!c) return null;
  return {t:c.test, r:r?.r || null, v:v.id, c:r ? r.c : T.c};
}
function goalResult(d, r){ const g = goalFor(d); if (!g || !["ok", "try", "no"].includes(r)) return; (P().vres ||= {})[d] = {v:g.v, c:g.c, r}; persist(); }
function vtCard(d = wday()){
  const g = goalFor(d); if (!g) return "";
  const v = vidOf(g.v), c = v.ch[g.c];
  return `<div class="card vt"><div class="vt-h"><span class="eyebrow">${d === today() ? "À tester ce soir" : "À tester au cours"}</span><button class="linkbtn" data-act="go" data-tab="ecole" data-sub="fiche:${v.id}:${g.c}">${esc(c.n)}</button></div>
    <p class="vt-t">${esc(c.test)}</p>
    <div class="seg vt-r" role="group" aria-label="Résultat">${[["ok", "Réussi"], ["try", "Tenté"], ["no", "Pas eu l'occasion"]].map(([k, l]) => `<button data-act="vt-res" data-d="${d}" data-v="${k}" aria-pressed="${g.r === k}">${l}</button>`).join("")}</div></div>`;
}
/* ============================== ÉCOLE : l'accueil de l'onglet ============================== */
/* « Fiabilité : … » — ce qui a été confirmé par l'analyse automatique du cours */
function relTxt(r){ const pc = r.tr?.[1] ? Math.round(r.tr[0] / r.tr[1] * 100) : null;
  return `Fiabilité : ${r.ecoute === "whisper" ? `cours écouté en entier par Whisper (${r.tr?.[1] || 0} phrases)` : pc ? `${pc} % des phrases confirmées par deux écoutes indépendantes` : "écoute non recoupée"} · ${r.by === "main" ? "fiches écrites avec une IA sur ton téléphone, chaque ligne contrôlée" : r.by === "claude" ? "fiches écrites et relues par Claude, chaque ligne contrôlée" : r.x2 ? "fiches tirées deux fois par Gemini, la plus complète gardée" : "fiches tirées une fois par Gemini"}${r.clErr ? ` (Claude n'a pas pu : ${r.clErr})` : ""}${r.vu?.[1] ? ` · ${r.vu[0]} détail${r.vu[0] > 1 ? "s" : ""} visuel${r.vu[0] > 1 ? "s" : ""} confirmé${r.vu[0] > 1 ? "s" : ""} deux fois sur ${r.vu[1]}` : ""}${r.ret ? ` · ${r.ret} ligne${r.ret > 1 ? "s" : ""} retirée${r.ret > 1 ? "s" : ""}` : ""}${r.open ? ` · ${r.open} non confirmée${r.open > 1 ? "s" : ""}` : ""}.`; }
/* Détails de l'analyse, tranche par tranche : de quoi comprendre un résultat étrange (une capture suffit) */
function relDiag(d){ const T = Object.entries(d.t || {}).sort((a, b) => a[0] - b[0]), E = d.e || []; if (!T.length && !E.length) return "";
  const pc = x => x == null ? "–" : x + " %";
  const D = d.dur || [], dl = D.some(Boolean) ? `<li>Durée retenue ${D[0] ? mmss(D[0]) : "–"} · lue par le téléphone ${D[1] ? mmss(D[1]) : "–"} · lue par Google ${D[2] ? mmss(D[2]) : "–"}</li>` : "";
  return `<details class="v-diag"><summary>Détails de l'analyse</summary><ul class="fs-l">${dl}${T.map(([k, x]) => `<li>Écoute ${mmss(k * (x.u != null ? 300 : 600))} : ${x.a} phrases (autre écoute ${x.b}${x.x ? `, troisième ${x.x}` : ""})${x.u != null ? ` · ${x.u} en tout` : ""} · ${x.ok} confirmées, ${x.no} démenties${x.guard ? " · comparaison écartée" : ""} · caractères chinois ${x.cjk.map(pc).join(" / ")}</li>`).join("")}
    ${E.map(([a, fa, fb, ma, mb, msg]) => `<li>Fiches dès ${mmss(a)} : ${fa === "done" ? "faites" : fa || "–"}${ma ? ` (essai ${ma + 1})` : ""}, seconde extraction ${fb === "done" ? "faite" : fb || "–"}${mb ? ` (essai ${mb + 1})` : ""}${msg && (fa !== "done" || fb !== "done") ? ` · ${esc(msg)}` : ""}</li>`).join("")}</ul></details>`; }
function renderVideos(){
  if (typeof vSync === "function") vSync();
  setAccent("var(--tapis)");
  const A = VIDEOS.flatMap(v => v.ch.map((c, i) => ({v, c, i, k:fkey(v, i)}))), last = A.filter(z => vk(z.k).seen).sort((a, b) => vk(a.k).seen < vk(b.k).seen ? 1 : -1)[0];
  const thumb = v => { const src = vThumb(v); return vCover(v) + I.play + (src ? `<img src="${src}" alt="" loading="lazy" onerror="this.remove()">` : ""); }; /* 2.121 : la couverture reste dessous, jamais de case vide */
  const prog = v => { const ks = v.ch.map((c, i) => fkey(v, i)), seen = ks.filter(k => vkStatus(k) !== "apprendre").length, m = ks.filter(k => vkStatus(k) === "maitrise").length; return {seen, m, n:ks.length}; };
  view().innerHTML = `<header class="top"><div><div class="eyebrow">Instructionnels</div><h1>Dojo</h1></div><button class="ibtn" data-act="ec-search" aria-label="Rechercher dans tes fiches et tes notes">${I.search}</button></header>
    <section class="sec ec-bib" style="margin-top:0"><div class="list"><button class="li" data-act="go" data-tab="ecole" data-sub="biblio"><span class="ic" style="--k:var(--tapis)">${I.share}</span><span><b>Bibliothèque</b><span>${bibOn() ? "Les cours partagés par tes amis : prends ceux que tu veux" : "Rejoins ou crée une bibliothèque de cours entre amis"}</span></span><span class="chev">${I.chev}</span></button></div></section>
    ${typeof drHomeCard === "function" ? drHomeCard() : ""}
    ${typeof revCard === "function" ? revCard() : ""}
    ${typeof cardsStart === "function" && VIDEOS.some(v => v.ch?.length) ? `<section class="sec cd-entry"><div class="list"><button class="li" data-act="cards" data-k="tout"><span class="ic" style="--k:var(--salle)">${I.fiche}</span><span><b>Réviser en cartes</b><span>Tes ${VIDEOS.reduce((n, v) => n + (v.ch?.length || 0), 0)} fiches : la question, puis la réponse, autant que tu veux</span></span><span class="chev">${I.chev}</span></button></div></section>` : ""}
    ${typeof gJob === "function" && gJob() ? `<button class="card ga-mini" data-act="go" data-tab="ecole" data-sub="analyse"><span class="eyebrow">${gJob().published ? "Vérification en cours" : "Analyse en cours"}</span><b>${esc(gJob().draft?.n || "Nouveau cours")}</b><small>${gJob().published ? "Les fiches sont déjà là. Touche pour suivre" : "Touche pour suivre"}${gQueue().length ? ` · ${gQueue().length} autre${gQueue().length > 1 ? "s" : ""} en attente` : ""}</small></button>` : ""}
    ${last ? `<button class="card ec-last" data-act="go" data-tab="ecole" data-sub="fiche:${last.v.id}:${last.i}"><span class="ec-th">${vThumb(last.v) ? `<img src="${vThumb(last.v)}" alt="" onerror="this.remove()">` : I.play}</span><span><span class="eyebrow">Reprendre</span><b>${esc(last.c.n)}</b><small>${esc(last.v.n)} · fiche ${last.i + 1} sur ${last.v.ch.length}</small></span>${I.chev}</button>` : ""}
    <section class="sec"><div class="h2row"><h2>Mes cours</h2><button class="btn sm sec" data-act="c-add">${I.add}Ajouter</button></div>
    <div class="ec-list">${VIDEOS.map(v => { const g = prog(v); return swipe(`<button class="card ec-c swc" data-act="go" data-tab="ecole" data-sub="video:${v.id}"><span class="ec-th">${thumb(v)}</span><span class="ec-b"><b>${esc(v.n)}</b><small>${vAuthor(v) ? esc(vAuthor(v)) + " · " : ""}${Math.round(v.dur / 60)} min · ${g.n} fiches${v.disc ? " · " + esc(v.disc) : ""}${vInfo[v.id] ? " · vidéo sur le téléphone" : v.yt ? " · vidéo en ligne" : ""}</small>
      <span class="ec-p"><i style="--p:${g.n ? g.seen / g.n : 0}"></i></span><small>${g.seen ? `${g.seen} étudiée${g.seen > 1 ? "s" : ""}${g.m ? ` · ${g.m} maîtrisée${g.m > 1 ? "s" : ""}` : ""}` : "Pas encore commencé"}</small></span></button>`, "course", v.id); }).join("")}</div>${(P().vhide || []).length ? `<p class="small" style="margin-top:8px">${P().vhide.length} cours retiré${P().vhide.length > 1 ? "s" : ""} · <button class="linkbtn" data-act="c-unhide">Rétablir</button></p>` : ""}</section>
    ${VIDEOS.length ? "" : `<p class="small" style="margin-top:10px">Aucun cours pour l'instant : ouvre la <b>Bibliothèque</b> ci-dessous et prends ceux que tu veux.</p>`}
    ${typeof vkQuick === "function" ? vkQuick() : ""}`;
  VIDEOS.forEach(v => { if (!capTried[v.id]) capLoad(v); if (!(v.id in vInfo)) vLocalCheck(v.id); });
}
/* Recherche : tout le texte des fiches (nom, position, étapes, détails, erreurs, réactions, pourquoi, à tester), ta note sur chaque fiche, et « Mes techniques » */
function ecSearch(q, cid){
  const n = norm(q); if (n.length < 2) return [];
  const words = n.split(" ").filter(Boolean), hit = t => { const x = norm(t); return words.every(w => x.includes(w)); }, out = [];
  allFiches().forEach(z => { if (cid && z.v.id !== cid) return; const c = z.c, note = vk(z.k).note || "";
    const fields = [...(c.steps || c.det || []).map(d => d[0]), ...(c.err || []), ...(c.react || []), ...(c.next || []), ...(c.grip || []), ...(c.ctrl || []), ...(c.appui || []), ...(c.instr || []), ...(c.pourquoi || []), c.idee, c.test].filter(Boolean);
    const where = hit(c.n) ? "" : c.pos && hit(c.pos) ? c.pos : fields.find(hit) || (note && hit(note) ? "Ta note : " + note : null);
    if (where != null) out.push({t:c.n, s:where || `${z.v.n} · ${c.pos || ""}`, sub:`fiche:${z.v.id}:${z.i}`, top:where === "" ? 0 : 1}); });
  if (!cid) (DB.techs || []).forEach(t => { if (hit(t.n) || t.note && hit(t.note) || t.pos && hit(t.pos)) out.push({t:t.n, s:"Mes techniques", tech:t.id, top:hit(t.n) ? 0 : 1}); });
  return out.sort((a, b) => a.top - b.top).slice(0, 30);
}
function ecSearchSheet(){
  const cur = state.ecCourse && vidOf(state.ecCourse) ? state.ecCourse : ""; state.ecCourse = cur || null;
  openSheet(`<h2>Rechercher</h2><div class="field" style="margin-top:8px"><input id="ec-q" class="input" type="search" value="${esc(state.ecQ || "")}" placeholder="Ex. : leg drag, genou, nord-sud" autocomplete="off" enterkeyhint="search"></div>
    ${VIDEOS.length > 1 ? `<div class="chips" style="margin-top:8px"><button class="chip" data-act="ec-course" data-v="" aria-pressed="${!cur}">Tous les cours</button>${VIDEOS.map(v => `<button class="chip" data-act="ec-course" data-v="${esc(v.id)}" aria-pressed="${cur === v.id}">${esc(v.n.length > 22 ? v.n.slice(0, 20) + "…" : v.n)}</button>`).join("")}</div>` : ""}
    <div id="ec-r" class="list" style="margin-top:12px"></div>`);
  const inp = document.getElementById("ec-q"), box = document.getElementById("ec-r");
  const draw = () => { state.ecQ = inp.value; const R = ecSearch(inp.value, state.ecCourse); box.innerHTML = inp.value.trim().length < 2 ? `<p class="small">Cherche dans tout le texte des fiches : noms, positions, étapes, erreurs, réactions, tes notes et tes techniques.</p>` : R.length ? R.map(r => r.tech ? `<button class="li noic" data-act="tech-edit" data-k="${r.tech}"><span><b>${esc(r.t)}</b><span>${esc(r.s)}</span></span><span class="chev">${I.chev}</span></button>` : `<button class="li noic" data-act="go" data-tab="ecole" data-sub="${r.sub}"><span><b>${esc(r.t)}</b><span>${esc(r.s.length > 110 ? r.s.slice(0, 108) + "…" : r.s)}</span></span><span class="chev">${I.chev}</span></button>`).join("") : `<p class="small">Rien trouvé pour « ${esc(inp.value.trim())} »${state.ecCourse && vidOf(state.ecCourse) ? " dans ce cours" : ""}.</p>`; };
  inp.addEventListener("input", draw); draw(); if (!state.ecFocus) setTimeout(() => inp.focus(), 60); state.ecFocus = false;
}
function renderVideo(id){
  const v = vidOf(id); if (!v) { state.sub = null; return renderVideos(); }
  const T = VT(), keys = v.ch.map((c, i) => fkey(v, i)), favs = keys.filter(k => vk(k).fav).length, f = state.vf === "fav" && favs ? "fav" : state.vf === "tr" ? "tr" : "";
  const L = v.ch.map((c, i) => ({c, i, k:keys[i]})).filter(z => !f || (f === "fav" ? vk(z.k).fav : vkStatus(z.k) === "retravailler"));
  const n = st => keys.filter(k => vkStatus(k) === st).length;
  view().innerHTML = backTo("ecole", "Dojo") + `<header class="top" style="padding-top:2px"><div><div class="eyebrow">${vAuthor(v) ? esc(vAuthor(v)) + " · " : ""}${Math.round(v.dur / 60)} min${v.disc ? " · " + esc(v.disc) : ""}</div><h1>${esc(v.n)}</h1></div></header>
    ${(() => { const cap = vThumb(v); /* 2.108 : l'image du cours une seule fois, en haut, au lieu de la répéter sur chaque fiche */
      return cap ? `<div class="vc-cover"><img src="${cap}" alt="" onerror="this.parentNode.remove()"><p>${esc(v.d)}</p></div>` : `<p class="small" style="margin-top:-6px">${esc(v.d)}</p>`; })()}
    ${typeof renderCarte === "function" && v.ch.length > 1 ? `<button class="btn block sec cr-go" data-act="go" data-tab="ecole" data-sub="carte:${esc(v.id)}">${I.tjeu}Carte du cours : tout relié</button>` : ""}
    ${vLocalCard(v)}
    ${v.rel?.holes?.length && !v.chk ? `<div class="alert v-holes"><b>Passage${v.rel.holes.length > 1 ? "s" : ""} sans fiche : ${v.rel.holes.map(([a, b]) => `${mmss(a)} à ${mmss(b)}`).join(", ")}.</b> L'instructeur y enseigne, mais l'analyse n'en a rien gardé. ${v.src === "file" ? `<button class="linkbtn" data-act="g-redo" data-k="${v.id}">Refaire l'analyse</button>` : ""}</div>` : ""}
    ${v.rel?.by === "gemini" && !v.chk ? `<div class="note v-gem">Fiches faites par Gemini seul : moins complètes.${v.src === "file" ? ` <button class="linkbtn" data-act="g-redo" data-k="${v.id}">Refaire l'analyse avec Whisper et Claude</button>` : " Pour les refaire, télécharge la vidéo et ajoute-la comme fichier."}</div>` : ""}
    ${v.chk ? `<div class="note">Vérification automatique en cours : chaque détail est revu à l'aveugle, ce qui n'est pas confirmé sera retiré. Les exercices attendent la fin.${gJob()?.cid === v.id ? ` <button class="linkbtn" data-act="go" data-tab="ecole" data-sub="analyse">Voir où elle en est</button>` : ""}</div>` : ""}
    ${(() => { const tot = keys.length, done = tot - n("apprendre"), nx = v.ch.findIndex((c, i) => vkStatus(keys[i]) === "apprendre");
      return `<div class="card vprog"><div class="vprog-h"><b>${done} sur ${tot}</b><span>fiche${tot > 1 ? "s" : ""} travaillée${tot > 1 ? "s" : ""}${n("maitrise") ? ` · ${n("maitrise")} maîtrisée${n("maitrise") > 1 ? "s" : ""}` : ""}</span></div><span class="ec-p"><i style="--p:${tot ? done / tot : 0}"></i></span>
        <p class="vk-sum">${Object.entries(VST).map(([sk, [l, col]]) => `<span style="--k:${col}"><b>${n(sk)}</b> ${l.toLowerCase()}</span>`).join("")}</p>
        ${nx >= 0 ? `<button class="btn block vprog-go" data-act="go" data-tab="ecole" data-sub="fiche:${v.id}:${nx}">${I.play}<span class="vprog-t"><b>${done ? "Continuer" : "Commencer"} · fiche ${nx + 1}</b><small>${esc(v.ch[nx].n)}</small></span></button>` : ""}
        <div class="vprog-2"><button class="btn ${nx >= 0 ? "sec" : ""}" data-act="rev-course" data-k="${v.id}">Réviser</button><button class="btn sec" data-act="cards" data-k="cours" data-v="${esc(v.id)}">En cartes</button></div></div>`; })()}
    ${(() => { const G = []; v.ch.forEach((c, i) => { const p = c.pos || "Sans position"; const g = G.find(x => x.p === p); if (g) g.is.push(i); else G.push({p, is:[i]}); });
      return G.length > 1 ? `<details class="fs vc-pos-sum"><summary>Les fiches par position · ${G.length}</summary><div class="list">${G.map(g => `<button class="li" data-act="go" data-tab="ecole" data-sub="fiche:${v.id}:${g.is[0]}"><span class="ic" style="--k:var(--tapis)">${I.play}</span><span><b>${esc(g.p)}</b><span>${g.is.length} fiche${g.is.length > 1 ? "s" : ""} · dès ${mmss(v.ch[g.is[0]].t)}</span></span><span class="chev">${I.chev}</span></button>`).join("")}</div></details>` : ""; })()}
    ${favs || n("retravailler") ? `<div class="chips" style="margin-top:10px"><button class="chip" data-act="vf" data-v="" aria-pressed="${!f}">Toutes</button>${favs ? `<button class="chip" data-act="vf" data-v="fav" aria-pressed="${f === "fav"}">Favoris · ${favs}</button>` : ""}${n("retravailler") ? `<button class="chip" data-act="vf" data-v="tr" aria-pressed="${f === "tr"}">À retravailler · ${n("retravailler")}</button>` : ""}</div>` : ""}
    <div class="vch">${L.map(({c, i, k}, j) => { const x = vk(k), st = vkStatus(k), isT = T && T.v === v.id && T.c === i, chap = c.chap && c.chap !== L[j - 1]?.c.chap ? `<h3 class="vc-chap">${esc(c.chap)}</h3>` : "";
      return chap + swipe(`<button class="card vc vrow swc" id="vc${i}" data-act="go" data-tab="ecole" data-sub="fiche:${v.id}:${i}"><span class="vc-n" style="--k:${VST[st][1]}">${i + 1}</span><span><b>${esc(c.n)}</b><small>${c.pos ? esc(c.pos) + " · " : ""}${mmss(c.t)}${isT ? " · à tester" : ""}</small><em style="--k:${VST[st][1]}">${VST[st][0]}${x.note ? " · note" : ""}</em></span>${x.fav ? `<i class="vc-fav">${I.heart}</i>` : ""}${I.chev}</button>`, "fiche", `${v.id}:${i}`); }).join("")}</div>
    <p class="small">${v.rel?.ecoute === "whisper" ? "Fiches écrites par Claude à partir de ce que dit l'instructeur (écoute Whisper)" : v.raw ? "Fiches tirées de ce que dit l'instructeur" : `Fiches écrites à partir des sous-titres (${esc(v.lang)})`}. Touche une fiche pour l'étudier avec son extrait en boucle.</p>
    ${v.rel && !v.chk ? `<details class="v-about"${state.vAbout ? " open" : ""}><summary>À propos de l'analyse</summary><p class="small v-rel">${esc(relTxt(v.rel))}</p>${v.rel.diag ? relDiag(v.rel.diag) : ""}</details>` : ""}
    ${v.termes?.length ? `<details class="fs vc-termes"><summary>Termes techniques · ${v.termes.length}</summary><dl>${v.termes.map(([a, b]) => `<dt>${esc(a)}</dt><dd>${esc(b)}</dd>`).join("")}</dl></details>` : ""}
    ${v.src === "file" ? `<button class="btn block line" style="margin-top:8px" data-act="g-redo" data-k="${v.id}">Refaire l'analyse</button>` : ""}
    <button class="btn block line" style="margin-top:8px" data-act="go" data-tab="ecole" data-sub="edit:${v.id}:new${v.ch.length - 1}">${I.add}Ajouter une fiche</button>
    ${v.bib && bibNewer(v) ? `<div class="note">Une nouvelle version de ce cours est dans la bibliothèque. <button class="linkbtn" data-act="bib-take" data-k="${esc(v.bib.id)}">La prendre</button> (tes notes et révisions suivent).</div>` : ""}
    ${v.local && !v.bib && bibOn() && clOn() ? `<div class="list" style="margin-top:8px">${bibRow(v)}</div>` : ""}
    ${v.bib?.from ? `<p class="small">Pris dans la bibliothèque, partagé par ${esc(v.bib.from)}.</p>` : ""}
    <div class="grid2" style="margin-top:12px">${v.local ? `<button class="btn sm sec" data-act="c-share" data-k="${v.id}">${I.share}Partager les fiches</button>` : "<span></span>"}<button class="btn sm line" data-act="c-del-ask" data-k="${v.id}">${I.trash}Supprimer le cours</button></div>
    ${v.local ? `<p class="small">Le partage envoie les fiches, jamais la vidéo : chaque partenaire choisit son propre fichier vidéo.</p>` : ""}
    <p class="small">Astuce : glisse une fiche vers la gauche pour la supprimer.</p>`;
  vLocalCheck(v.id); capLoad(v);
}

/* ---------- La vidéo sur le téléphone ----------
   On choisit une fois le fichier (depuis Fichiers) : il est gardé dans le stockage de l'app (IndexedDB), sur ce
   téléphone seulement, jamais sur GitHub. Toucher un détail lance la vidéo dans l'app, à la bonne seconde. */
const VDB = {
  /* v : les fichiers vidéo · cap : l'image de chaque fiche (2.33) · raw : le rapport brut de Gemini, la source d'un cours (2.37) */
  open(){ return this.p ||= new Promise((ok, ko) => { try { const r = indexedDB.open("kuzushi-videos", 3); r.onupgradeneeded = () => { const db = r.result; ["v", "cap", "raw"].forEach(n => { if (!db.objectStoreNames.contains(n)) db.createObjectStore(n); }); }; r.onsuccess = () => ok(r.result); r.onerror = () => ko(r.error); } catch (e) { ko(e); } }); },
  async run(mode, f, st = "v"){ const db = await this.open(); return new Promise((ok, ko) => { const tx = db.transaction(st, mode), q = f(tx.objectStore(st)); tx.oncomplete = () => ok(q?.result); tx.onerror = () => ko(tx.error); tx.onabort = () => ko(tx.error); }); },
  get(id, st){ return this.run("readonly", s => s.get(id), st); },
  put(id, blob, st){ return this.run("readwrite", s => s.put(blob, id), st); },
  del(id, st){ return this.run("readwrite", s => s.delete(id), st); },
  keys(st){ return this.run("readonly", s => s.getAllKeys(), st); }
};
const vMem = {}, vInfo = {};
/* 2.56.6 : une nouvelle analyse publiée à côté de son cours (P().valias : nouvel id → cours d'origine) lit la vidéo du cours d'origine */
const vAlias = id => P().valias?.[id] || null;
const vSame = id => { const r = vAlias(id) || id; return [r, ...Object.keys(P().valias || {}).filter(x => P().valias[x] === r)]; };
async function vBlob(id){ if (vMem[id]) return vMem[id]; try { const a = vAlias(id), b = await VDB.get(id) || (a ? await VDB.get(a) : null); if (b) vMem[id] = b; return b || null; } catch { return null; } }
async function vLocalCheck(id){ const b = await vBlob(id), had = vInfo[id]; vInfo[id] = b ? {size:b.size, saved:!vMem[id]?.temp} : null;
  if (JSON.stringify(had) !== JSON.stringify(vInfo[id]) && (state.sub || "").includes(":" + id)) render(); }
const mb = n => n >= 1e9 ? f1(n / 1e9) + " Go" : n >= 1e6 ? Math.round(n / 1e6) + " Mo" : Math.max(1, Math.round(n / 1e3)) + " Ko";
function vLocalCard(v, mini){
  const inf = vInfo[v.id]; mini = mini && !inf && !v.yt;
  return `<div class="card vloc${mini ? " vloc-mini" : ""}">${inf ? `<div class="row" style="justify-content:space-between;flex-wrap:nowrap;gap:10px"><div><b>Vidéo sur ${ICI()}</b><small>${mb(inf.size)}${inf.saved ? "" : " · à rechoisir à la prochaine ouverture"}</small></div><button class="btn sm sec" data-act="v-at" data-k="${v.id}" data-v="0">${I.play}Lire</button></div>
      <button class="linkbtn" style="margin-top:8px" data-act="v-del" data-k="${v.id}">Retirer la vidéo de ${ICI()}</button>`
    : v.yt ? `<div class="vloc-yt"><div><b>Vidéo YouTube</b><small>Les extraits se lisent ici avec Internet.</small></div><label class="btn sm sec">Hors ligne<input type="file" accept="video/*,.mp4,.mov,.m4v,.webm,.flv,.avi,.3gp,.mpg" data-vfile="${v.id}" hidden></label>${v.yt ? "</div>" : ""}`
    : mini ? `<div><b>Vidéo absente ${PC() ? "de l'ordinateur" : "du téléphone"}</b><small>${PC() ? "Glisse le fichier ici, ou choisis-le une fois" : "Choisis-la une fois"} pour voir l'extrait ici.</small></div><label class="btn sm sec">${I.add}Choisir<input type="file" accept="video/*,.mp4,.mov,.m4v,.webm,.flv,.avi,.3gp,.mpg" data-vfile="${v.id}" hidden></label>`
    : vidUrl(v) ? `<b>Vidéo ${v.src === "bilibili" ? "sur Bilibili" : "en ligne"}</b><small>Regarde la vidéo en ligne. Pour les extraits dans l'app, ${PC() ? "glisse le fichier de la vidéo sur cette page, ou choisis-le." : "choisis le fichier de la vidéo s'il est sur ton téléphone."}</small>
      <a class="btn sm sec block" style="margin-top:10px" href="${esc(vidUrl(v))}" target="_blank" rel="noopener">${I.play}Ouvrir la vidéo</a>
      <label class="btn sm line block" style="margin-top:8px">${I.add}Choisir le fichier vidéo<input type="file" accept="video/*,.mp4,.mov,.m4v,.webm,.flv,.avi,.3gp,.mpg" data-vfile="${v.id}" hidden></label>`
    : `<b>Regarder dans l'app</b><small>${PC() ? "Glisse le fichier de la vidéo sur cette page, ou choisis-le une fois. Il reste sur cet ordinateur." : "Mets le fichier de la vidéo dans Fichiers (depuis ton ordinateur, ou par AirDrop depuis un partenaire qui l'a déjà), puis choisis-le ici une fois. Il reste sur ce téléphone."}</small>
      <label class="btn sm block" style="margin-top:10px">${I.add}Choisir le fichier vidéo<input type="file" accept="video/*,.mp4,.mov,.m4v,.webm,.flv,.avi,.3gp,.mpg" data-vfile="${v.id}" hidden></label>`}</div>`;
}
async function vSave(id, file){
  toast("Enregistrement de la vidéo…", null, null, 60000);
  try { await VDB.put(id, file); vMem[id] = file; toast(`Vidéo enregistrée sur ${ICI()}.`); }
  catch { vMem[id] = file; file.temp = true; toast("Stockage plein : la vidéo marche jusqu'à la fermeture de l'app."); }
  await vLocalCheck(id); render();
}
async function vAt(id, t){
  const v = vidOf(id), b = await vBlob(id);
  if (!b) { openSheet(`<h2>Avance à ${mmss(t)}</h2><p class="small">Le passage commence à ${mmss(t)} dans la vidéo. Pour la lancer directement au bon moment, choisis une fois le fichier vidéo en haut de cette page.</p>
    ${vidUrl(v, t) ? `<a class="btn block sec" style="margin-top:12px" href="${vidUrl(v, t)}" target="_blank" rel="noopener">Ouvrir sur Bilibili</a>` : ""}`); return; }
  vPlayer(v, b, t);
}
function vPlayer(v, blob, t){
  document.getElementById("vplay")?.remove();
  const url = (vPlayer.urls ||= {})[v.id] ||= URL.createObjectURL(blob), ch = v.ch.filter(c => c.t <= t).pop();
  const el = document.createElement("div"); el.id = "vplay"; el.className = "vplay";
  el.innerHTML = `<div class="vp-top"><span>${esc(ch ? ch.n : v.n)}</span><button class="vp-x" data-act="vp-close" aria-label="Fermer">${I.close || "×"}</button></div>
    <video src="${url}" controls playsinline preload="auto"></video>
    <div class="vp-bar"><button data-act="vp-skip" data-v="-10">−10 s</button><button data-act="vp-skip" data-v="-3">−3 s</button><button data-act="vp-rate">Vitesse 1×</button><button data-act="vp-skip" data-v="10">+10 s</button></div>`;
  document.body.appendChild(el);
  const vd = el.querySelector("video"), go_ = () => { try { vd.currentTime = Math.max(0, t - 2); } catch {} vd.play().catch(() => {}); };
  if (vd.readyState >= 1) go_(); else vd.addEventListener("loadedmetadata", go_, {once:true});
  vd.addEventListener("error", () => toast("Cette vidéo ne se lit pas sur l'iPhone : exporte-la en MP4 (H.264)."), {once:true});
}
/* 2.59 : un cours sans image (Bilibili, fichier sans capture) reçoit une couverture : un dégradé dont la teinte vient de son nom, et ses initiales */
function vCover(v){ let h = 0; for (const ch of v.n || v.id) h = (h * 31 + ch.charCodeAt(0)) % 360;
  const ini = (v.n || "").split(/\s+/).filter(w => w.length > 2 && !/^(of|the|and|des|les|une|pour)$/i.test(w)).slice(0, 2).map(w => w[0].toUpperCase()).join("");
  return `<span class="ec-gen" style="--h:${h}" aria-hidden="true"><b>${esc(ini)}</b></span>`; }

/* 2.121 : le nom de l'instructeur seul : sans « (analyse vidéo) », et rien quand il est inconnu */
function vAuthor(v){ const a = String(v?.a || "").replace(/\s*\((?:analyse|vid[ée]o|transcription|whisper|youtube)[^)]*\)\s*/gi, " ").trim();
  return /^(?:inconnu|instructeur(?: non nomm[ée]| inconnu)?|non nomm[ée]|anonyme|\?|-)?$/i.test(a) ? "" : a; }
