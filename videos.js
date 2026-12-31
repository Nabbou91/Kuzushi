/* ============================== MES VIDÉOS ==============================
   Aucun cours livré avec l'app depuis 2.80 : tous les cours (dont « Art of Outside Passing »)
   sont dans la Bibliothèque et chacun prend ceux qu'il veut. Chaque fiche ouvre la vidéo à la seconde
   où le geste est montré. t = seconde de début dans la vidéo. */
const VIDEOS = [];
const vidOf = id => { if (typeof vSync === "function") vSync(); return VIDEOS.find(v => v.id === id); };
/* 3.1 : un cours fait de plusieurs vidéos YouTube (une liste). Ses secondes courent sur toutes, bout à bout, sans repartir à zéro :
   v.vids = [[vidéo YouTube, seconde de début, durée, titre]…]. Partout ailleurs, une seconde reste une seconde du cours ; ce qui se
   lit à l'écran est le temps dans la vidéo où elle tombe. vPart : cette vidéo (k son rang, d à e ses secondes) ; vIn : le temps dedans. */
function vPart(v, t = 0){ const L = v?.vids; if (!L?.length) return null; let k = 0; for (let i = 1; i < L.length && t >= L[i][1]; i++) k = i; return {k, yt:L[k][0], d:L[k][1], e:L[k][1] + L[k][2], n:L[k][3] || ""}; }
const vIn = (v, t, ref = t) => t - (vPart(v, ref)?.d || 0);
const vMm = (v, t, ref) => mmss(vIn(v, t, ref));
const vYt = (v, t) => vPart(v, t)?.yt || v.yt;
const vidUrl = (v, t) => v.yt ? `https://www.youtube.com/watch?v=${vYt(v, t)}${t ? `&t=${Math.max(0, Math.floor(vIn(v, t)) - 2)}s` : ""}` : v.src === "bilibili" ? `https://www.bilibili.com/video/${v.bv}/${t ? `?t=${Math.max(0, t - 2)}` : ""}` : v.url;
/* ============================== ÉCOLE : l'accueil de l'onglet ============================== */
/* « Fiabilité : … » — ce qui a été confirmé par l'analyse automatique du cours */
function relTxt(r){ const pc = r.tr?.[1] ? Math.round(r.tr[0] / r.tr[1] * 100) : null;
  return `Fiabilité : ${r.ecoute === "whisper" ? `cours écouté en entier par Whisper (${r.tr?.[1] || 0} phrases)` : pc ? `${pc} % des phrases confirmées par deux écoutes indépendantes` : "écoute non recoupée"} · ${r.by === "ia" ? `fiches écrites et relues par ${r.ia || "une IA"} avec les consignes de Tako, chaque ligne contrôlée` : r.prof ? `fiches écrites par Claude, puis corrigées par Gemini (${r.prof} correction${r.prof > 1 ? "s" : ""}), chaque ligne contrôlée` : r.by === "main" ? "fiches écrites avec une IA sur ton téléphone, chaque ligne contrôlée" : r.by === "claude" ? "fiches écrites et relues par Claude, chaque ligne contrôlée" : r.x2 ? "fiches tirées deux fois par Gemini, la plus complète gardée" : "fiches tirées une fois par Gemini"}${r.clErr ? ` (Claude n'a pas pu : ${r.clErr})` : ""}${r.vu?.[1] ? ` · ${r.vu[0]} détail${r.vu[0] > 1 ? "s" : ""} visuel${r.vu[0] > 1 ? "s" : ""} confirmé${r.vu[0] > 1 ? "s" : ""} deux fois sur ${r.vu[1]}` : ""}${r.ret ? ` · ${r.ret} ligne${r.ret > 1 ? "s" : ""} retirée${r.ret > 1 ? "s" : ""}` : ""}${r.open ? ` · ${r.open} non confirmée${r.open > 1 ? "s" : ""}` : ""}.`; }
/* Détails de l'analyse, tranche par tranche : de quoi comprendre un résultat étrange (une capture suffit) */
function relDiag(d){ const T = Object.entries(d.t || {}).sort((a, b) => a[0] - b[0]), E = d.e || []; if (!T.length && !E.length) return "";
  const pc = x => x == null ? "–" : x + " %";
  const D = d.dur || [], dl = D.some(Boolean) ? `<li>Durée retenue ${D[0] ? mmss(D[0]) : "–"} · lue par le téléphone ${D[1] ? mmss(D[1]) : "–"} · lue par Google ${D[2] ? mmss(D[2]) : "–"}</li>` : "";
  return `<details class="v-diag"><summary>Détails de l'analyse</summary><ul class="fs-l">${dl}${T.map(([k, x]) => `<li>Écoute ${mmss(k * (x.u != null ? 300 : 600))} : ${x.a} phrases (autre écoute ${x.b}${x.x ? `, troisième ${x.x}` : ""})${x.u != null ? ` · ${x.u} en tout` : ""} · ${x.ok} confirmées, ${x.no} démenties${x.guard ? " · comparaison écartée" : ""} · caractères chinois ${x.cjk.map(pc).join(" / ")}</li>`).join("")}
    ${E.map(([a, fa, fb, ma, mb, msg]) => `<li>Fiches dès ${mmss(a)} : ${fa === "done" ? "faites" : fa || "–"}${ma ? ` (essai ${ma + 1})` : ""}, seconde extraction ${fb === "done" ? "faite" : fb || "–"}${mb ? ` (essai ${mb + 1})` : ""}${msg && (fa !== "done" || fb !== "done") ? ` · ${esc(msg)}` : ""}</li>`).join("")}</ul></details>`; }
/* 4.0 : un cours a une plaque (cadran.js : sa teinte, le nom de l'instructeur) au lieu d'une vignette. Elle remplit sa case, quelle que
   soit sa forme. 4.2 : dessus, sa peinture (oeuvres.js) en encre noire, qui la remplit comme une affiche, et un trait pour son avancée. */
function cvImg(v, p){
  const g = v.ch?.length ? cvProg(v) : null, L = cvLignes(cvNom(v)); if (p == null) p = g ? g.seen / g.n : 0;
  const H = aniOn() && aniHero(v.id); /* 4.3 : son héros, qui dépasse du haut de la carte */
  return `<span class="cvz${H ? " he" : ""}" style="${pigSt(v.id)}" aria-hidden="true">${H ? aniHIm(H, "k") : ""}${p ? `<i class="cv-av${p >= 1 ? " or" : ""}" style="--p:${(p * 100).toFixed(1)}%"></i>` : ""}<b style="--f:${cvTaille(L)}">${L.map(esc).join("<br>")}</b></span>`;
}
const cvProg = v => { const ks = v.ch.map((c, i) => fkey(v, i)); return {n:ks.length, seen:ks.filter(k => vkStatus(k) !== "apprendre").length, m:ks.filter(k => vkStatus(k) === "maitrise").length}; };
/* La fiche à ouvrir : la dernière ouverte (2.126), sinon la première encore à apprendre */
function cvNext(v){ const K = v.ch.map((c, i) => fkey(v, i)), lastD = K.map(k => vk(k).seen || "").reduce((a, b) => b > a ? b : a, ""), lv = P().vlast?.[v.id];
  const l = Number.isInteger(lv) && lv < K.length ? lv : lastD ? K.map((k, i) => vk(k).seen === lastD ? i : -1).filter(i => i >= 0).pop() : -1, i = l >= 0 ? l : K.findIndex(k => vkStatus(k) === "apprendre");
  return i < 0 ? null : {i, w:l >= 0 ? "Reprendre" : cvProg(v).seen ? "Continuer" : "Commencer"}; }
/* Un grand titre qui tient toujours : plus il est long, plus il est petit, et aucun mot n'est coupé */
function bigT(t, max){ const n = t.length, w = Math.max(...t.split(/[\s-]+/).map(x => x.length)), f = Math.round(Math.min(max * (n <= 16 ? 1 : n <= 28 ? .88 : n <= 44 ? .74 : .6), 350 / (.5 * w))); return `font-size:min(${f}px,${(f / 3.9).toFixed(1)}vw)`; }
/* « Tout le corps · puissance » : sur une ligne, le point sépare les deux ; quand le nom passe à la ligne, il s'efface au lieu de pendre au bout */
const nomT = n => { const L = String(n).split(" · "); return L.length < 2 ? esc(n) : L.map((x, i) => `<span class="nt">${i ? "<i> · </i>" : ""}${esc(x)}</span>`).join(""); };
/* Une rangée d'affiches : elle défile de côté sur le téléphone, elle passe à la ligne sur PC */
const cvCard = v => { const g = cvProg(v); return `<button class="cv-c" data-act="go" data-tab="ecole" data-sub="video:${v.id}" aria-label="${esc(`${v.n}, ${cvNom(v)}, ${g.seen} fiche${g.seen > 1 ? "s" : ""} sur ${g.n}`)}"><span class="cv-i" data-cov="${esc(v.id)}">${cvImg(v)}</span><b>${esc(v.n)}</b><small>${g.seen ? `${g.seen} sur ${g.n}` : `${g.n} fiche${g.n > 1 ? "s" : ""}`}</small></button>`; };
/* Les cours des amis pas encore pris ; sans rien de nouveau, la ligne Bibliothèque.
   2.148 : sans aucun cours à soi, ce sont eux qu'on montre en grand : choisir le premier est la seule chose à faire ici. */
const amiCard = e => { const a = vAuthor(e) || e.by; return `<button class="cv-c" data-act="bib-see" data-k="${esc(e.id)}"><span class="cv-i">${cvImg({id:e.id, n:e.n, a:e.a, nf:e.nf, ch:[]})}</span><b>${esc(e.n)}</b><small>${e.nf} fiche${e.nf > 1 ? "s" : ""}${a && a !== cvNom(e) ? ` · ${esc(a)}` : ""}</small></button>`; };
function cvAmis(){
  const mine = new Set(Object.values(P().bibOut || {}).map(x => x.id)), L = bibOn() ? bibVus().filter(e => !mine.has(e.id) && !bibMine(e.id) && !vidOf(e.id)) : [];
  if (!VIDEOS.length && L.length) return `<h2>${gJob() || (P().attend || []).length ? "En attendant, prends un cours déjà fait" : "Ou prends un cours déjà fait"}</h2><div class="bib-l">${L.map(amiCard).join("")}</div>`;
  return L.length ? `<div class="h2row cv-h2"><h2>Chez tes amis</h2><button class="tbtn" data-act="go" data-tab="ecole" data-sub="biblio">Tout voir</button></div>
    <div class="cv-row" data-car="amis">${L.slice(0, 12).map(amiCard).join("")}</div>`
    : `<div class="list"><button class="li" data-act="go" data-tab="ecole" data-sub="biblio"><span class="ic" style="--k:var(--tapis)">${I.share}</span><span><b>Bibliothèque</b><span>${bibOn() ? "Les cours de tes amis" : "Partage tes cours entre amis"}</span></span><span class="chev">${I.chev}</span></button></div>`;
}
/* La liste arrive d'Internet : elle se pose à sa place sans redessiner la page */
function cvAmisFill(){ const el = document.getElementById("ec-amis"); if (el && state.tab === "ecole" && !state.sub) { el.innerHTML = cvAmis(); frTypo(el); anAfter(el); } }
/* Le mot du Dojo : le nom de famille du maître ; un cours sans nom de maître garde « Dojo » */
function djNom(v){ const a = vAuthor(v), n = a.split(/\s+/).pop() || ""; return n.length > 1 && n.length <= 14 ? n : a && a.length <= 26 ? a : "Dojo"; }
function renderVideos(){
  if (typeof vSync === "function") vSync();
  setAccent("var(--tapis)");
  const last = VIDEOS.flatMap(v => v.ch.map((c, i) => ({v, i, s:vk(fkey(v, i)).seen || ""}))).filter(z => z.s).sort((a, b) => a.s < b.s ? 1 : a.s > b.s ? -1 : (P().vlast?.[b.v.id] === b.i) - (P().vlast?.[a.v.id] === a.i))[0];
  /* l'affiche : le cours en cours, sinon la première fiche à apprendre */
  const pv = last?.v || VIDEOS.find(v => v.ch.length), nx = pv ? (last && P().vlast?.[pv.id] == null ? {i:last.i, w:"Reprendre"} : cvNext(pv)) : null, g = pv && cvProg(pv);
  const due = revQueue().length, Z = state.qz, going = Z?.rev && Z.day === today() && (Z.scope || "tout") === "tout" && Z.at > 0 && Z.at < (Z.items?.length || 0), dv = dvAny("tout");
  const three = pv ? [revStudied().length ? `<button class="btn sec" data-act="${going ? "rev-resume" : !due && (P().revDays || {})[today()] ? "rev-again" : "rev-day"}">${going ? "Reprendre" : "Réviser"}${due && !going ? `<em>${Math.min(REV_MAX, due)}</em>` : ""}</button>` : "", `<button class="btn sec" data-act="cards" data-k="tout">En cartes</button>`, dv ? `<button class="btn sec" data-act="dv" data-k="tout" aria-label="Devine la suite, en vidéo">En vidéo</button>` : ""].filter(Boolean) : [];
  view().innerHTML = `<header class="top"><div><h1 class="${nx ? "vh" : "mot"}">Dojo</h1></div><button class="ibtn" data-act="c-add" aria-label="Ajouter un cours">${I.add}</button></header>
    ${gMiniCard()}${ajCartes()}
    ${/* 4.10 : aucun cours encore : la première chose à faire est en haut, devant l'image */ VIDEOS.length || gJob() || (P().attend || []).length ? "" : `<section class="card cv-1"><h2>Fais ton premier cours</h2><p>Un lien YouTube, ou une vidéo de ${ICI().replace("ce ", "ton ")} : Tako l'écoute et en fait un cours.</p><button class="btn block cta" data-act="c-add">Ajouter un cours</button></section>`}
    ${nx ? `<button class="dj-p" data-act="go" data-tab="ecole" data-sub="fiche:${pv.id}:${nx.i}" aria-label="${esc(`${nx.w} : ${pv.ch[nx.i].n}, ${cvNom(pv)}, fiche ${nx.i + 1} sur ${g.n}`)}">${motHtml(djNom(pv))}<span class="dj-t">${esc(pv.ch[nx.i].n)}</span><small>Fiche ${nx.i + 1} sur ${g.n}</small><i class="dj-a" style="--p:${(g.seen / g.n * 100).toFixed(1)}%"></i><span class="btn block cta">${nx.w}</span></button>` : ""}
    ${three.length ? `<div class="cd-entries" style="--n:${three.length}">${three.join("")}</div>` : ""}
    ${typeof drHomeCard === "function" ? drHomeCard() : ""}
    ${VIDEOS.length ? `<section class="sec"><div class="h2row cv-h2"><h2>Mes cours</h2></div>
    ${(L => `<div class="cv-row" data-car="cours:${esc(L[0].v.id)}">${L.map(z => cvCard(z.v)).join("")}</div>`)(VIDEOS.map(v => ({v, s:v.ch.reduce((a, c, i) => { const s = vk(fkey(v, i)).seen || ""; return s > a ? s : a; }, "")})).sort((a, b) => a.s < b.s ? 1 : a.s > b.s ? -1 : 0))}${atOn() ? `<div class="list at-row">${atRow()}</div>` : ""}</section>` : ""}
    ${(P().vhide || []).length ? `<p class="small" style="margin-top:8px">${P().vhide.length} cours retiré${P().vhide.length > 1 ? "s" : ""} · <button class="linkbtn" data-act="c-unhide">Rétablir</button></p>` : ""}
    <section class="sec" id="ec-amis">${cvAmis()}</section>
    ${typeof vkQuick === "function" ? vkQuick() : ""}`;
  VIDEOS.forEach(v => { if (!capTried[v.id]) capLoad(v); if (!(v.id in vInfo)) vLocalCheck(v.id); });
  if (bibOn() && !bibState.list && !bibState.err && navigator.onLine !== false) setTimeout(() => bibLoad(), 0);
}
/* ---------- Ce que la page demande au reste de l'écran ----------
   cv-v : la page d'un cours, sa couverture en haut (la barre d'état prend sa couleur) ; pn-v : un plan. */
function cvSync(){
  const m = state.tab === "ecole" && /^video:([^:]+)/.exec(state.sub || ""), plan = state.tab === "jeu" && !state.sub, v = m ? vidOf(m[1]) : plan && state.crf ? vidOf(state.crf) : null, mine = plan ? !v && !!state.jxEdit : state.tab === "ecole" && /^pos(?:itions$|:)/.test(state.sub || "");
  view()?.classList.toggle("cv-v", !!m && !!v); view()?.classList.toggle("pn-v", mine || (plan && !!v)); document.body.classList.toggle("cv-on", !!m && !!v); document.body.classList.toggle("pn-on", mine || (plan && !!v));
  if (m && v && !PC()) themeColor(pigDe(v.id));
}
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
    return swipe(`<button class="card vc vrow swc${ici ? " ici" : ""}" id="vc${i}" data-act="go" data-tab="ecole" data-sub="fiche:${v.id}:${i}"><span class="vc-n" aria-label="Fiche ${i + 1}, ${VST[st][0].toLowerCase()}">${i + 1}</span><span><b>${esc(c.n)}</b>${sub.length ? `<small>${sub.join(" · ")}</small>` : ""}</span>${x.fav ? `<i class="vc-fav">${I.heart}</i>` : ""}${st === "maitrise" ? tamp() : st === "cours" ? `<i class="vc-ok">${I.check}</i>` : ""}</button>`, "fiche", `${v.id}:${i}`).replace('class="sw"', ici ? 'class="sw sw-ici"' : 'class="sw"'); };
  view().innerHTML = `<button class="back cv-back" data-act="go" data-tab="ecole" style="${pigSt(v.id)}">${I.back}<span>Dojo</span></button><div class="cv-g"><div class="cv-a"><div class="cv-hero${aniOn() ? " he" : ""}" style="${pigSt(v.id)}"><button class="cv-ho" data-act="aff-see" data-k="${aniOn() ? aniHero(v.id) : ""}" data-v="${esc(v.id)}" aria-label="Le héros de ce cours. ${g.seen} fiche${g.seen > 1 ? "s" : ""} travaillée${g.seen > 1 ? "s" : ""} sur ${g.n}${g.m ? `, ${g.m} maîtrisée${g.m > 1 ? "s" : ""}` : ""}">${aniOn() ? aniHIm(aniHero(v.id), "h") : ""}</button>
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
    ${PC() ? "" : `<p class="small">Astuce : glisse une fiche vers la gauche pour la supprimer.</p>`}</div></details></div></div>`;
  vLocalCheck(v.id); capLoad(v);
}

/* ---------- La vidéo sur le téléphone ----------
   On choisit une fois le fichier (depuis Fichiers) : il est gardé dans le stockage de l'app (IndexedDB), sur ce
   téléphone seulement, jamais sur GitHub. Toucher un détail lance la vidéo dans l'app, à la bonne seconde. */
const VDB = {
  /* v : les fichiers vidéo · cap : l'image de chaque fiche (2.33) · raw : le rapport brut de Gemini, la source d'un cours (2.37) */
  open(){ return idbOuvre(this, "kuzushi-videos", 3, db => ["v", "cap", "raw"].forEach(n => { if (!db.objectStoreNames.contains(n)) db.createObjectStore(n); })); },
  run(mode, f, st = "v"){ return idbFait(this, db => new Promise((ok, ko) => { const tx = db.transaction(st, mode), q = f(tx.objectStore(st)); tx.oncomplete = () => ok(q?.result); tx.onerror = () => ko(tx.error); tx.onabort = () => ko(tx.error); })); },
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
async function vAt(id, t){
  const v = vidOf(id), b = await vBlob(id);
  if (!b) { const p = vPart(v, t); openSheet(`<h2>Avance à ${vMm(v, t)}</h2><p class="small">Le passage commence à ${vMm(v, t)} dans ${p?.n ? `« ${esc(p.n)} »` : "la vidéo"}.${p ? "" : " Pour la lancer directement au bon moment, choisis une fois le fichier vidéo en haut de cette page."}</p>
    ${vidUrl(v, t) ? `<a class="btn block sec" style="margin-top:12px" href="${esc(vidUrl(v, t))}" target="_blank" rel="noopener">Ouvrir sur ${v.yt ? "YouTube" : v.src === "bilibili" ? "Bilibili" : "le site"}</a>` : ""}`); return; }
  vPlayer(v, b, t);
}
/* un autre fichier choisi pour ce cours : le lecteur ne rouvre pas l'ancien */
function vUrlOff(id){ const U = vPlayer.urls || {}; if (VS.vid === id && VS.kind === "file") { vsClose(); VS.vid = null; } if (U[id]) { URL.revokeObjectURL(U[id]); delete U[id]; } }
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
/* 2.59 : un cours sans image (Bilibili, fichier sans capture) reçoit une couverture : un dégradé dont la teinte vient de son nom, et le nom de l'instructeur (2.136) */
/* 2.121 : le nom de l'instructeur seul : sans « (analyse vidéo) », et rien quand il est inconnu */
function vAuthor(v){ const a = String(v?.a || "").replace(/\s*\((?:analyse|vid[ée]o|transcription|whisper|youtube)[^)]*\)\s*/gi, " ").trim();
  return /^(?:inconnu|instructeur(?: non nomm[ée]| inconnu)?|non nomm[ée]|anonyme|\?|-)?$/i.test(a) ? "" : a; }
