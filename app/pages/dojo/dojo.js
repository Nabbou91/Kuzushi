/* Tako · pages/dojo/dojo.js
   Le Dojo : reprendre, réviser, tes cours, ceux de tes amis. */
"use strict";
/* Détails de l'analyse, tranche par tranche : de quoi comprendre un résultat étrange (une capture suffit) */
function relDiag(d){ const T = Object.entries(d.t || {}).sort((a, b) => a[0] - b[0]), E = d.e || []; if (!T.length && !E.length) return "";
  const pc = x => x == null ? "–" : x + " %";
  const D = d.dur || [], dl = D.some(Boolean) ? `<li>Durée retenue ${D[0] ? mmss(D[0]) : "–"} · lue par le téléphone ${D[1] ? mmss(D[1]) : "–"} · lue par Google ${D[2] ? mmss(D[2]) : "–"}</li>` : "";
  return `<details class="v-diag"><summary>Détails de l'analyse</summary><ul class="fs-l">${dl}${T.map(([k, x]) => `<li>Écoute ${mmss(k * (x.u != null ? 300 : 600))} : ${x.a} phrases (autre écoute ${x.b}${x.x ? `, troisième ${x.x}` : ""})${x.u != null ? ` · ${x.u} en tout` : ""} · ${x.ok} confirmées, ${x.no} démenties${x.guard ? " · comparaison écartée" : ""} · caractères chinois ${x.cjk.map(pc).join(" / ")}</li>`).join("")}
    ${E.map(([a, fa, fb, ma, mb, msg]) => `<li>Fiches dès ${mmss(a)} : ${fa === "done" ? "faites" : fa || "–"}${ma ? ` (essai ${ma + 1})` : ""}, seconde extraction ${fb === "done" ? "faite" : fb || "–"}${mb ? ` (essai ${mb + 1})` : ""}${msg && (fa !== "done" || fb !== "done") ? ` · ${esc(msg)}` : ""}</li>`).join("")}</ul></details>`; }
/* La fiche à ouvrir : la dernière ouverte (2.126), sinon la première encore à apprendre */
function cvNext(v){ const K = v.ch.map((c, i) => fkey(v, i)), lastD = K.map(k => vk(k).seen || "").reduce((a, b) => b > a ? b : a, ""), lv = P().vlast?.[v.id];
  const l = Number.isInteger(lv) && lv < K.length ? lv : lastD ? K.map((k, i) => vk(k).seen === lastD ? i : -1).filter(i => i >= 0).pop() : -1, i = l >= 0 ? l : K.findIndex(k => vkStatus(k) === "apprendre");
  return i < 0 ? null : {i, w:l >= 0 ? "Reprendre" : cvProg(v).seen ? "Continuer" : "Commencer"}; }
/* Une rangée d'affiches : elle défile de côté sur le téléphone, elle passe à la ligne sur PC */
const cvCard = v => { const g = cvProg(v); return `<button class="cv-c" data-act="go" data-tab="ecole" data-sub="video:${v.id}" data-tenir="cours:${v.id}" aria-label="${esc(`${v.n}, ${cvNom(v)}, ${g.seen} fiche${g.seen > 1 ? "s" : ""} sur ${g.n}`)}"><span class="cv-i" data-cov="${esc(v.id)}">${cvImg(v)}</span><b>${esc(v.n)}</b><small>${g.seen ? `${g.seen} sur ${g.n}` : `${g.n} fiche${g.n > 1 ? "s" : ""}`}</small></button>`; };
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
function renderVideos(){
  vSync();
  setAccent("var(--tapis)");
  const last = VIDEOS.flatMap(v => v.ch.map((c, i) => ({v, i, s:vk(fkey(v, i)).seen || ""}))).filter(z => z.s).sort((a, b) => a.s < b.s ? 1 : a.s > b.s ? -1 : (P().vlast?.[b.v.id] === b.i) - (P().vlast?.[a.v.id] === a.i))[0];
  /* l'affiche : le cours en cours, sinon la première fiche à apprendre */
  const pv = last?.v || VIDEOS.find(v => v.ch.length), nx = pv ? (last && P().vlast?.[pv.id] == null ? {i:last.i, w:"Reprendre"} : cvNext(pv)) : null, g = pv && cvProg(pv);
  const due = revQueue().length, Z = state.qz, going = Z?.rev && Z.day === today() && (Z.scope || "tout") === "tout" && Z.at > 0 && Z.at < (Z.items?.length || 0), dv = dvAny("tout");
  const three = pv ? [revStudied().length ? `<button class="btn sec" data-act="${going ? "rev-resume" : !due && (P().revDays || {})[today()] ? "rev-again" : "rev-day"}">${going ? "Reprendre" : "Réviser"}${due && !going ? `<em>${Math.min(REV_MAX, due)}</em>` : ""}</button>` : "", `<button class="btn sec" data-act="cards" data-k="tout">En cartes</button>`, dv ? `<button class="btn sec" data-act="dv" data-k="tout" aria-label="Devine la suite, en vidéo">En vidéo</button>` : ""].filter(Boolean) : [];
  ecris(`<header class="top"><div><h1 class="${nx ? "vh" : "mot"}">Dojo</h1></div><button class="ibtn" data-act="c-add" aria-label="Ajouter un cours">${I.add}</button></header>
    ${gMiniCard()}${ajCartes()}
    ${/* 4.10 : aucun cours encore : la première chose à faire est en haut, devant l'image */ VIDEOS.length || gJob() || (P().attend || []).length ? "" : `<section class="card cv-1"><h2>Fais ton premier cours</h2><p>Un lien YouTube, ou une vidéo de ${ICI().replace("ce ", "ton ")} : Tako l'écoute et en fait un cours.</p><button class="btn block cta" data-act="c-add">Ajouter un cours</button></section>`}
    ${nx ? `<button class="dj-p" data-act="go" data-tab="ecole" data-sub="fiche:${pv.id}:${nx.i}" aria-label="${esc(`${nx.w} : ${pv.ch[nx.i].n}, ${cvNom(pv)}, fiche ${nx.i + 1} sur ${g.n}`)}">${motHtml(djNom(pv))}<span class="dj-t">${esc(pv.ch[nx.i].n)}</span><small>Fiche ${nx.i + 1} sur ${g.n}</small><i class="dj-a" style="--p:${(g.seen / g.n * 100).toFixed(1)}%"></i><span class="btn block cta">${nx.w}</span></button>` : ""}
    ${three.length ? `<div class="cd-entries" style="--n:${three.length}">${three.join("")}</div>` : ""}
    ${drHomeCard()}
    ${VIDEOS.length ? `<section class="sec"><div class="h2row cv-h2"><h2>Mes cours</h2></div>
    ${(L => `<div class="cv-row" data-car="cours:${esc(L[0].v.id)}">${L.map(z => cvCard(z.v)).join("")}</div>`)(VIDEOS.map(v => ({v, s:v.ch.reduce((a, c, i) => { const s = vk(fkey(v, i)).seen || ""; return s > a ? s : a; }, "")})).sort((a, b) => a.s < b.s ? 1 : a.s > b.s ? -1 : 0))}${blocs("dojo")}</section>` : ""}
    ${(P().vhide || []).length ? `<p class="small" style="margin-top:8px">${P().vhide.length} cours retiré${P().vhide.length > 1 ? "s" : ""} · <button class="linkbtn" data-act="c-unhide">Rétablir</button></p>` : ""}
    <section class="sec" id="ec-amis">${cvAmis()}</section>
    ${vkQuick()}`);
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

/* ============================== TECHNIQUES ============================== */
/* L'onglet École : accueil, cours, fiche, révision, import, analyse, techniques */

/* ce que font ses boutons */
agir({
  "rev-day": () => { state.revScope = null; if (!(state.qz?.rev && state.qz.day === today() && (state.qz.scope || "tout") === "tout")) state.qz = null; go("ecole", "revision"); },
  "rev-resume": () => go("ecole", "revision"),
  "c-unhide": () => courseUnhide(),
  "rev-again": () => { state.revScope = null; state.qz = null; go("ecole", "revision"); }
});
quand("dessine", cvSync, 32);
/* une page qui parle d'un cours porte les couleurs de son héros, sans affiche */
page("ecole", renderVideos, {affiche: s => { const c = aniCours(s); return c && vidOf(c) ? {s:null, p:`h-${aniHero(c)}-${aniT() ? "j" : "n"}`} : aniG("ecole", !s); }});
/* les anciens chemins : Séances › Mes vidéos, Aujourd'hui › révision (le Dojo a son onglet depuis la 2.37), et « video:<cours>:<fiche> » */
quand("route", () => {
  if (state.tab === "seances" && /^(videos$|video:|fiche:|import$|analyse$)/.test(state.sub || "") || state.tab === "jour" && state.sub === "revision") state.tab = "ecole";
  if (state.tab !== "ecole") return; if (state.sub === "videos") state.sub = null;
  const m = /^video:([^:]+):(\d+)$/.exec(state.sub || ""); if (m) state.sub = `fiche:${m[1]}:${m[2]}`;
}, 10);
quand("bibliotheque", cvAmisFill, 20);
/* le doigt gardé sur l'onglet, un cours ou une fiche */
tenir("onglet:ecole", () => { const n = Math.min(REV_MAX, revQueue().length), A = derniereFiche(); return [n && {t:`Réviser ${pl(n, "fiche")}`, a:`data-act="rev-day"`}, A && {t:"Reprendre", s:A.v.ch[A.i].n, a:`data-act="go" data-tab="ecole" data-sub="fiche:${esc(A.v.id)}:${A.i}"`}, atOn() && {t:"Par position", a:`data-act="go" data-tab="ecole" data-sub="positions"`}, {t:"Ajouter un cours", a:`data-act="c-add"`}]; });
tenir("cours:", id => { const v = vidOf(id); if (!v) return; const i = P().vlast?.[id], c = v.ch[i]; return [c && {t:"Reprendre", s:c.n, a:`data-act="go" data-tab="ecole" data-sub="fiche:${esc(id)}:${i}"`}, {t:"Réviser en cartes", a:`data-act="cards" data-k="cours" data-v="${esc(id)}"`}, v.ch.length > 1 && {t:"Son plan", a:`data-act="crf-open" data-k="${esc(id)}"`}]; });
tenir("fiche:", r => { const [id, i] = r.split(":"), v = vidOf(id), c = v?.ch[+i]; if (!c) return; const k = fkey(v, +i), st = vkStatus(k); return [{t:"Driller", a:`data-act="dg-fiche" data-k="${esc(id)}" data-v="${i}"`}, ...Object.entries(VST).filter(([s]) => s !== st).slice(0, 2).map(([s, [l]]) => ({t:`Passer en « ${l} »`, a:`data-act="fk-st" data-k="${esc(k)}" data-v="${s}"`})), {t:vk(k).fav ? "Retirer des favoris" : "Mettre en favori", a:`data-act="fk-fav" data-k="${esc(k)}"`}]; });
