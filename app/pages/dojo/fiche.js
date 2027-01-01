/* Tako · pages/dojo/fiche.js
   Une fiche : les étapes, les réactions, les mots. */
"use strict";
/* ---------- Écran ---------- */
/* 2.132 : la taille du texte des fiches et des cartes, au choix (Plus : Taille du texte) */
/* « pousse-le » ne se coupe pas en fin de ligne */
const fkTx = t => esc(t).replace(/([a-zà-ÿ]+)-(le|la|les|lui|leur|toi|moi|en|y)(?![a-zà-ÿ])/gi, '<span class="nb">$1-$2</span>');
const fkZoom = () => { const z = [1, 1.12, 1.25][P().fkSz || 0] || 1; return z > 1 ? ` style="zoom:${z}"` : ""; };
/* 2.133 : pour chaque étape, les raisons et les erreurs qui s'y rattachent. La paire se retrouve par ses textes : une ligne corrigée
   ou retirée ne déplace pas les autres, et ce qui n'a plus d'étape revient dans sa section. */
function fkSur(c){
  const S = (c.steps || c.det || []).map(z => z[0]), par = {}, pris = new Set();
  (c.sur || []).forEach(([tx, et]) => { const n = S.findIndex(z => z.slice(0, 300) === et.slice(0, 300)); if (n < 0) return;
    for (const r of ["pourquoi", "err"]) { const m = (c[r] || []).findIndex((z, k) => z.slice(0, 300) === tx.slice(0, 300) && !pris.has(r + ":" + k)); if (m >= 0) { pris.add(r + ":" + m); (par[n] ||= []).push([r, m, c[r][m]]); return; } } });
  (c.vus || []).forEach(([tx, s, et], m) => { const n = S.findIndex(z => z.slice(0, 300) === et.slice(0, 300)); if (n >= 0) (par[n] ||= []).push(["vus", m, tx]); });
  /* le geste vu à l'image d'abord (il précise l'étape), puis la raison, puis l'erreur */
  const rg = {vus:0, pourquoi:1, err:2}; Object.values(par).forEach(A => A.sort((a, b) => rg[a[0]] - rg[b[0]]));
  return {par, pris};
}
/* 2.133 : lire des heures. Le fond de lecture (Plus) vaut pour les fiches, les cartes et les exercices ; ailleurs l'app garde le sien. */
const fkLit = () => state.tab === "ecole" && /^(?:fiche:|cartes$|devine$|revision$|quiz$)/.test(state.sub || "");
function fkFond(){
  const h = document.documentElement, b = fkLit() ? P().fkBg || 0 : 0;
  h.classList.toggle("rd-papier", b === 1); h.classList.toggle("rd-noir", b === 2);
  /* La barre d'état prend la couleur du fond de lecture */
  const haut = document.querySelector('meta[name="theme-color"]')?.content, col = b ? b === 1 ? "#f7f2e6" : "#000000" : null, on = fkFond.on;
  if (col) { if (!on) fkFond.haut = haut; setTop(fkFond.on = col); }
  /* en sortant, la couleur se recalcule : la page suivante a posé la sienne pendant que le fond de lecture était encore là */
  else if (on) { fkFond.on = null; if (!document.body.classList.contains("bg-on")) themeColor(); else { if (fkFond.haut) setTop(fkFond.haut); if (typeof bgTop === "function") bgTop(); } }
  if (typeof bgVidPlay === "function") bgVidPlay();
}
function renderFiche(id, i){
  const v = vidOf(id); i = +i; if (!v || !v.ch[i]) { state.sub = null; return renderVideos(); }
  if (vk(fkey(v, i)).seen !== today()) vkSet(fkey(v, i), {seen:today()});
  { const L = (P().vlast ||= {}); if (L[v.id] !== i) { L[v.id] = i; persist(); } }
  const c = v.ch[i], k = fkey(v, i), x = vk(k), st = vkStatus(k), [s, e] = vsBounds(v, i), has = !!vInfo[v.id] || !!v.yt;
  const cap = vThumb(v, c.t);
  const sec = (t, body, cls = "", id = "") => body ? `<section class="fs${cls}"${id ? ` id="${id}"` : ""}><h2>${t}</h2>${body}</section>` : "";
  /* 2.99 : chaque ligne porte sa rubrique et son rang (data-fx) : un appui long dessus la signale fausse */
  const li = (a, r) => a?.length ? `<ul class="fs-l">${a.map((z, n) => `<li${r ? ` data-fx="${r}:${n}"` : ""}>${esc(typeof crTx === "function" ? crTx(z) : z)}</li>`).join("")}</ul>` : "";
  const KN = [[0, "Non"], [1, "À peu près"], [2, "Oui"]], PR = [[0, "Pas encore"], [1, "Parfois"], [2, "Souvent"]];
  const lab = (A, n) => (A.find(z => z[0] === (n || 0)) || A[0])[1];
  /* 2.133 : la raison et l'erreur se lisent sous le geste qu'elles expliquent (c.sur, écrit par l'auteur, relu) ; le reste garde sa section */
  const sous = fkSur(c), libre = r => { const A = (c[r] || []).map((z, n) => [z, n]).filter(([, n]) => !sous.pris.has(r + ":" + n)); return A; };
  const liN = (A, r) => A.length ? `<ul class="fs-l">${A.map(([z, n]) => `<li data-fx="${r}:${n}">${esc(typeof crTx === "function" ? crTx(z) : z)}</li>`).join("")}</ul>` : "";
  const cache = state.fkHide === state.sub;
  const steps = c.steps || c.det || [], mt = typeof memText === "function" ? memText(k) : null;
  /* Les repères (prises, appuis, détails de l'instructeur) : le secondaire, réuni sous un même trait */
  const rep = [sec("Prises et contrôles", li(c.grip, "grip"), "", "fk-grip"),
    sec("Appuis et déplacements", li(c.appui, "appui"), "", "fk-appui"), sec("Détails de l'instructeur", li(c.instr, "instr"), "", "fk-instr")].filter(Boolean).join("");
  /* Navigation interne : les parties de la fiche, dans l'ordre où on les lit (une seule à la fois se lit à l'écran) */
  const hist = !!(x.h?.length || x.rl?.length);
  const tabs = [["fk-obj", "Objectif"], (c.steps || c.det) && ["fk-steps", "Étapes"], c.err?.length && ["fk-err", "Erreurs"],
    c.react?.length && ["fk-react", "Réactions"], c.next?.length && ["fk-next", "Enchaînements"], ["fk-me", "Où tu en es"],
    ["fk-note", "Ma note"]].filter(Boolean);
  /* Maîtrise : les trois valeurs se lisent repliées, le réglage s'ouvre d'un toucher sur la même ligne */
  const lvl = `<span class="fk-lvl"><span><b>Connaissance</b><small>${lab(KN, x.know)}</small></span><span><b>Mémorisation</b><small>${mt ? esc(mt.split(" · ")[0]) : "Pas encore"}</small></span><span><b>Pratique</b><small>${lab(PR, x.prac)}</small></span></span>`;
  /* Révision : ce que cette fiche attend, et un toucher pour la revoir */
  const rq = typeof revQueue === "function" ? revQueue().length : 0, rd = typeof srDue === "function" ? srDue(k) : null;
  const rev = rq ? `${rq} fiche${rq > 1 ? "s" : ""} à réviser aujourd'hui` : rd ? `Prochaine révision : ${fmtDate(rd, {day:"numeric", month:"short"})}` : "Révision du jour";
  /* 2.90 : une fiche ouverte depuis le plan y revient d'un cran (au lieu du cours ou de l'accueil). */
  const fromPlan = !!state.crfFrom && (state.crfFrom === v.id || state.crfFrom === state.crf) && (state.crf ? state.crf === v.id : !!state.jxEdit); /* 2.137 : aussi depuis ton jeu */
  const atN = state.atFrom && pnTous().st.find(z => "pos:" + crSitKey(z.k) === state.atFrom)?.n; /* 2.143 : ouverte depuis une position, la fiche y revient */
  /* 2.99 : le fil du combat : d'où part cette fiche, et où elle t'amène ; chaque étape ouvre le plan à cet endroit */
  const W = typeof crfWhere === "function" ? crfWhere(v, i) : null;
  const pchip = (b, nx) => `<button class="fk-pstep${nx ? " nx" : ""}" ${atN && pnTous().by.has("p:" + b) ? `data-act="at-go" data-k="p:${esc(b)}"` : `data-act="crf-at" data-v="${esc(v.id)}" data-k="${esc(b)}"${nx || W.note ? "" : ` data-i="${i}"`}`}>${esc(b)}</button>`;
  const pathHtml = W ? `<nav class="fk-path" aria-label="Place dans le combat"><span class="fk-pk${W.note ? " b" : ""}">${W.note ? "Les bases de" : "Depuis"}</span>${pchip(W.from)}${!W.note && W.to.length ? `<span class="fk-psep">→</span><span class="fk-pk">mène à</span>${W.to.map(b => pchip(b, 1)).join("")}` : ""}</nav>` : "";
  /* 2.99 : les réactions en cartes : « S'il … » (lui, orange) puis « Tu … » (toi, vert), et la fiche de ta réponse quand le cours la nomme */
  const rxHtml = (c.react || []).length ? `<div class="fk-rxs">${c.react.map((tx0, rn) => { const tx = typeof crTx === "function" ? crTx(tx0) : tx0, z = typeof crSplit === "function" ? crSplit(tx) : {}, j = typeof crRef === "function" ? crRef(v, i, tx, true) : -1;
    const go = j >= 0 ? `<button class="fk-rx-go" data-act="go" data-tab="ecole" data-sub="fiche:${v.id}:${j}">${I.chev}<span>Fiche : ${esc(v.ch[j].n)}</span></button>` : "";
    return z.lui ? `<div class="fk-rx" data-fx="react:${rn}"><p class="fk-rx-l"><b>S'il</b> ${esc(z.lui)}</p>${z.moi ? `<p class="fk-rx-m"><b>Toi :</b> ${esc(z.moi)}</p>` : ""}${go}</div>` : `<div class="fk-rx raw" data-fx="react:${rn}"><p>${esc(tx)}</p>${go}</div>`; }).join("")}</div>` : "";
  /* 2.124.1 : fiche réduite à l'essentiel : retour, titre, contenu, statut ; tout le reste dans « Plus » */
  const backB = atN ? `<button class="back fk-back" data-act="at-fback" data-pk="ecole/${esc(state.atFrom)}" aria-label="Revenir : ${esc(atN)}">${I.back}<span class="fk-bl">${esc(atN)}</span></button>` : fromPlan ? `<button class="back fk-back" data-act="crf-go-back" data-pk="jeu/${state.crf ? "plan:" + esc(state.crf) : "mien"}" aria-label="${state.crf ? "Retour au plan" : "Retour à ton jeu"}">${I.back}<span class="fk-bl">${state.crf ? "Retour au plan" : "Ton jeu"}</span></button>`
    : `<button class="back fk-back" data-act="go" data-tab="ecole" data-sub="video:${v.id}" aria-label="Revenir : ${esc(v.n)}">${I.back}<span class="fk-bl">${esc(v.n.length > 26 ? v.n.slice(0, 24) + "…" : v.n)}</span></button>`;
  const noteOn = !!x.note, noteH = `<textarea class="fk-note" data-vnote="${esc(k)}" placeholder="Ce que tu as compris, ce qui coince, ce que ton coach a dit.">${esc(x.note || "")}</textarea>`;
  ecris(`
    <header class="fk-h2">${backB}${pathHtml}
      <button class="fav" data-act="fk-fav" data-k="${esc(k)}" aria-pressed="${!!x.fav}" aria-label="${x.fav ? "Retirer des favoris" : "Ajouter aux favoris"}">${I.heart}</button><h1>${esc(c.n).replace(/ ([:;?!»])/g, "&nbsp;$1")}</h1></header>
    ${has ? "" : vLocalCard(v, true, c.t)}
    ${v.chk ? `<div class="note fk-chk">Vérification automatique en cours : des détails peuvent encore être retirés. Les exercices attendent la fin.</div>` : ""}
    <div class="fk-card"${fkZoom()}>${sec("Objectif", c.idee ? `<p class="fs-p">${esc(c.idee)}</p>` : "", " fs-obj", "fk-obj")}
    ${sec("L'essentiel", li(c.ctrl, "ctrl"), " fs-ess", "fk-ctrl")}
    ${W ? "" : sec("Position de départ", c.pos ? `<p class="fs-p">${esc(c.pos)}</p>` : "", "", "fk-pos")}
    ${c.steps || c.det ? `<section class="fs fs-steps" id="fk-steps"><h2>Étapes</h2>${steps.length > 1 ? `<button class="fk-hide" data-act="fk-hide" aria-pressed="${cache}">${cache ? "Tout montrer" : "Cacher"}</button>` : ""}
      ${steps.length && fkHint(k) ? `<p class="small fk-fxhint">Une ligne fausse ? ${PC() ? "Clic droit dessus" : "Garde le doigt dessus"}.</p>` : ""}
      <ul class="vc-d fk-stepl${cache ? " cache" : ""}">${steps.map(([tx, t, src], n) => `<li data-t="${t}" data-fx="${c.steps ? "steps" : "det"}:${n}"><button data-act="fk-at" data-k="${esc(v.id)}" data-v="${t}"><span class="fk-num">${n + 1}</span><span>${fkTx(tx)}${src ? ` <em class="src${src === "deduit" ? " warn" : ""}">${src === "vu" ? "vu à l'image" : "déduit, pas dit"}</em>` : ""}</span><i>${I.play}${vMm(v, t)}</i></button>${Number.isFinite(+t) && (has || vInfo[v.id]) ? `<button class="fk-sloop" data-act="fk-sloop" data-v="${n}" aria-label="Boucler l'étape ${n + 1}" aria-pressed="false">${I_LOOP}</button>` : ""}${sous.par[n] ? `<div class="fk-sur">${sous.par[n].map(([r, m, z]) => `<p class="${r === "err" ? "ko" : r === "vus" ? "vu" : ""}" data-fx="${r}:${m}"><b>${r === "err" ? "À éviter" : r === "vus" ? "À l'image" : "Pourquoi"}</b> ${esc(z)}</p>`).join("")}</div>` : ""}</li>`).join("")}</ul></section>` : ""}
    ${sec("À regarder dans la vidéo", c.voir?.length ? `<ul class="vc-d fk-voir">${c.voir.map(([tx, t], n) => `<li data-fx="voir:${n}"><button data-act="fk-at" data-k="${esc(v.id)}" data-v="${t}"><span>${esc(tx)}</span><i>${I.play}${vMm(v, t)}</i></button></li>`).join("")}</ul>` : "", "", "fk-voir")}
    ${sec("Pourquoi ça marche", liN(libre("pourquoi"), "pourquoi"), " fs-why", "fk-why")}
    ${rep ? `<div class="fk-sec2">${rep}</div>` : ""}
    ${sec("À éviter", libre("err").length ? `<div class="vc-e">${libre("err").map(([z, n]) => `<p data-fx="err:${n}">${esc(z)}</p>`).join("")}</div>` : "", " fs-err", "fk-err")}
    ${sec("Réactions de l'adversaire", rxHtml, " fs-react", "fk-react")}
    ${sec("Enchaînements", li(c.next, "next"), " fs-next", "fk-next")}
    ${fkMots(v, c)}</div>
    ${c.test ? `<section class="fs vc-tst" id="fk-test"><h2>À tenter en sparring</h2><p>${esc(c.test)}</p></section>` : ""}
    <div class="fk-st fk-st2" id="fk-me"><div class="chips">${Object.entries(VST).map(([sk, [l]]) => `<button class="chip" data-act="fk-st" data-k="${esc(k)}" data-v="${sk}" aria-pressed="${st === sk}">${l}</button>`).join("")}</div></div>
    ${noteOn ? `<section class="fs fk-notes" id="fk-note"><h2>Ma note</h2>${noteH}</section>` : ""}
    <details class="fk-plus"${state.fkPlus === state.sub ? " open" : ""}><summary>Plus</summary>
      <div class="fk-pl">
      ${steps.length ? `<button class="btn sm sec" data-act="dg-fiche" data-k="${esc(v.id)}" data-v="${i}">Driller cette technique</button>` : ""}
      ${has ? `<button class="btn sm sec" data-act="cm-open" data-k="${esc(v.id)}" data-v="${i}">Te comparer en vidéo</button>` : ""}
      <button class="btn sm sec fk-quiz" data-act="qz-fiche" data-k="${esc(v.id)}" data-v="${i}">Vérifie-toi : 3 questions</button>
      ${rq || rd ? `<button class="fk-rev" data-act="rev-day"><span>${rev}</span>${I.chev}</button>` : ""}
      ${blocs("fiche/plus", v, i)}
      ${noteOn ? "" : `<details class="fk-notes" id="fk-note"><summary>${I.pencil}Ajouter une note</summary>${noteH}</details>`}
      <details class="fk-more"${state.fkMore ? " open" : ""}><summary>${lvl}</summary>
      <div class="fk-dim"><span><b>Connaissance</b><small>Tu sais l'expliquer${typeof qzLine === "function" ? esc(qzLine(k)) : ""}</small></span>${seg("fk-know", x.know || 0, KN, `data-k="${esc(k)}"`)}</div>
      <div class="fk-dim"><span><b>Mémorisation</b><small>Retrouver les étapes sans la fiche</small></span><p class="small" style="margin:0">${mt ? esc(mt) : "Pas encore révisée. Elle arrive dans la révision du jour, demain."}</p></div>
      <div class="fk-dim"><span><b>Pratique</b><small>Tu la places en sparring</small></span>${seg("fk-prac", x.prac || 0, PR, `data-k="${esc(k)}"`)}</div></details>
      ${fkHist(x)}
      ${c.retire?.length ? `<details class="fs fk-ret"><summary>Retiré par la vérification (${c.retire.length})</summary><ul class="fs-l">${c.retire.map(([tx, t, r]) => `<li><s>${esc(tx)}</s>${r ? ` <small>${esc(r)}</small>` : ""}${t != null ? ` <button class="linkbtn" data-act="fk-at" data-k="${v.id}" data-v="${t}">${vMm(v, t)}</button>` : ""}</li>`).join("")}</ul></details>` : ""}
      <div class="fk-dim fk-szr"><span><b>Taille du texte</b></span>${seg("fk-sz", P().fkSz || 0, [[0, "Normale"], [1, "Grande"], [2, "Très grande"]])}</div>
      <div class="fk-dim fk-szr"><span><b>Fond de lecture</b></span>${seg("fk-bg", P().fkBg || 0, [[0, "Normal"], [1, "Papier"], [2, "Noir"]])}</div>
      <div class="grid2 fk-tools"><button class="btn sm sec" data-act="go" data-tab="ecole" data-sub="edit:${v.id}:${i}">${I.pencil}Corriger</button>${v.raw ? `<button class="btn sm sec" data-act="fk-src" data-k="${v.id}" data-v="${i}">${I.info}Voir la source</button>` : `<button class="btn sm sec" data-act="go" data-tab="ecole" data-sub="edit:${v.id}:new${i}">${I.add}Fiche après</button>`}</div>
    <button class="linkbtn fk-rm" data-act="fk-rm-ask" data-k="${v.id}" data-v="${i}">Supprimer cette fiche</button>${v.raw ? `<button class="linkbtn fk-rm" style="color:var(--c-t,var(--c));text-decoration:none" data-act="go" data-tab="ecole" data-sub="edit:${v.id}:new${i}">${I.add}Ajouter une fiche après</button>` : ""}
    
      <p class="small fk-by">${v.rel?.by === "lien" ? "Fiche écrite par Gemini à partir du lien YouTube, chaque ligne contrôlée par Tako contre les phrases relevées par Gemini (pas d'écoute Whisper)" : v.rel?.by === "ia" ? `Fiche écrite par ${esc(v.rel.ia || "une IA")} à partir de ce que dit l'instructeur, chaque ligne contrôlée par Tako` : v.rel?.by === "main" ? "Fiche écrite sur ton téléphone avec une IA, chaque ligne contrôlée par Tako (écoute Whisper)" : v.rel?.ecoute === "whisper" ? "Fiche écrite par Claude à partir de ce que dit l'instructeur (écoute Whisper)" : v.by === "claude" ? "Fiche rédigée par Claude à partir de la source de Gemini" : v.raw ? "Fiche écrite par Gemini à partir de la vidéo" : `Fiche écrite à partir des sous-titres (${esc(v.lang)})`}${v.edited ? ", corrigée à la main" : ""}.</p></div></details>
    <nav class="fk-flip" aria-label="Changer de fiche">${i > 0 ? `<button data-act="go" data-tab="ecole" data-sub="fiche:${v.id}:${i - 1}" aria-label="Fiche précédente : ${esc(v.ch[i - 1].n)}">${I.back}</button>` : `<button disabled aria-label="Pas de fiche avant">${I.back}</button>`}<span>${i + 1} sur ${v.ch.length}</span>${i < v.ch.length - 1 ? `<button data-act="go" data-tab="ecole" data-sub="fiche:${v.id}:${i + 1}" aria-label="Fiche suivante : ${esc(v.ch[i + 1].n)}">${I.chev}</button>` : `<button disabled aria-label="Pas de fiche après">${I.chev}</button>`}</nav>`);
  vLocalCheck(v.id); capLoad(v); fkSpy();
}

/* 2.131 : les mots techniques de cette fiche, pris dans les termes du cours, avec leur sens (lexSens), repliés en bas.
   Un terme sans vraie définition n'est pas montré. */
function fkMotsOf(v, c){
  if (typeof lexSens === "undefined") return [];
  let T = lexNorm([c.n, c.idee, c.pos, ...[c.steps || c.det, c.voir, c.vus].flatMap(a => (a || []).map(z => z[0])), ...["ctrl", "grip", "appui", "err", "react", "next", "instr", "pourquoi"].flatMap(r => c[r] || [])].filter(Boolean).join(" . "));
  const E = (v.termes || []).map(([a, b]) => { const L = lexOf(a), ec = L ? L[2] : b, bare = String(ec).replace(/\s*\([^)]*\)/g, ""); return {n:L ? bare || a : a, d:lexSens(a, b), k:[...new Set([a, ...(L || /\(/.test(b) ? [bare] : [])].map(lexNorm))].filter(x => x.trim().length > 2)}; }).filter(e => e.d);
  /* le terme le plus long d'abord : « reverse collar tie » ne fait pas venir aussi « collar tie » */
  const out = []; E.flatMap(e => e.k.map(k => ({k, e}))).sort((a, b) => b.k.length - a.k.length).forEach(({k, e}) => { const i = T.indexOf(k); if (i < 0) return;
    if (!out.some(z => lexNorm(z.e.n) === lexNorm(e.n) || z.e.d === e.d)) out.push({i, e}); T = T.split(k).join(" " + "#".repeat(Math.max(1, k.length - 2)) + " "); });
  return out.sort((a, b) => a.i - b.i).slice(0, 12).map(z => z.e);
}
function fkMots(v, c){ const M = fkMotsOf(v, c);
  return M.length ? `<details class="vc-termes fk-mots"><summary>Les mots de cette fiche · ${M.length}</summary><dl>${M.map(m => `<dt>${esc(m.n)}</dt><dd>${esc(m.d)}</dd>`).join("")}</dl></details>` : ""; }

/* 2.123.5 : l'astuce « ligne fausse » ne s'affiche qu'aux trois premières fiches ouvertes */
let fkHintK = null, fkHintOn = true;
function fkHint(k){ if (k === fkHintK) return fkHintOn; fkHintK = k; try { const n = +(localStorage.getItem("kuzushi.fxhint") || 0); fkHintOn = n < 3; if (fkHintOn) localStorage.setItem("kuzushi.fxhint", String(n + 1)); } catch {} return fkHintOn; }

/* ---------- Navigation dans la fiche (2.76) ----------
   Une barre collante sous le lecteur : le retour au cours, les parties de la fiche à portée de pouce, et la partie
   qu'on lit en ce moment qui se souligne pendant qu'on défile. Une seule barre d'étapes, liée au lecteur :
   « précédent / suivante » amène au temps de l'étape, et la liste se met à jour avec la vidéo. */
const FK = {nav:null, secs:[], cur:null, scroll:null, steps:[], lis:[], step:-1, holdT:null};
function fkStick(){
  /* la barre se colle exactement là où commence le texte : sous le lecteur, sous la barre d'état, ou au bord en paysage */
  const s = document.getElementById("view");
  return s ? parseFloat(getComputedStyle(s).paddingTop) || 0 : 0;
}
function fkSpyNow(){
  const nav = FK.nav; if (!nav || !nav.isConnected) return;
  const stick = fkStick(), r = nav.getBoundingClientRect();
  document.body.classList.toggle("fk-stuck", r.top <= stick + 1);
  if (!FK.secs.length) return;
  const line = stick + r.height + 24; let act = null;
  for (const s of FK.secs) if (s.el.getBoundingClientRect().top <= line) act = s;
  /* en bas de fiche, c'est la dernière partie qui se lit */
  const sc = FK.scroll;
  if (sc && sc.scrollTop + sc.clientHeight >= sc.scrollHeight - 4) act = FK.secs[FK.secs.length - 1];
  act ||= FK.secs[0]; if (act === FK.cur) return;
  if (FK.cur) FK.cur.b.setAttribute("aria-current", "false");
  FK.cur = act; act.b.setAttribute("aria-current", "true");
  /* la puce active reste visible dans la barre (qui défile horizontalement) */
  const strip = act.b.parentElement, sr = strip.getBoundingClientRect(), br = act.b.getBoundingClientRect();
  if (br.left < sr.left + 4 || br.right > sr.right - 4) strip.scrollLeft += br.left - sr.left - 12;
}
/* Appelé à chaque rendu : la fiche a changé de partie, on repart à zéro */
function fkSpy(){
  if (FK.scroll) FK.scroll.removeEventListener("scroll", fkSpyNow);
  Object.assign(FK, {nav:null, secs:[], cur:null, scroll:null, steps:[], lis:[], step:-1, holdT:null});
  document.body.classList.remove("fk-stuck");
  if (!document.querySelector(".fk-card")) return;
  const nav = document.getElementById("fkenav"); FK.nav = nav;
  if (nav) FK.secs = [...nav.querySelectorAll(".fk-tab")].map(b => ({b, el:document.getElementById(b.dataset.v)})).filter(s => s.el);
  const lis = [...document.querySelectorAll("#fk-steps .fk-stepl > li")];
  FK.lis = lis; FK.steps = lis.map(li => +li.dataset.t);
  FK.scroll = document.getElementById("scroller");
  FK.scroll?.addEventListener("scroll", fkSpyNow, {passive:true});
  /* Glisser la fiche vers la gauche ou la droite passe à la suivante ou à la précédente */
  const card = document.querySelector(".fk-card");
  if (card) { let x0 = 0, y0 = 0, on = false;
    card.addEventListener("touchstart", ev => { if (ev.touches.length !== 1) { on = false; return; } x0 = ev.touches[0].clientX; y0 = ev.touches[0].clientY; on = true; }, {passive:true});
    card.addEventListener("touchend", ev => { if (!on) return; on = false; const t = ev.changedTouches[0], dx = t.clientX - x0, dy = t.clientY - y0, r = vsRoute();
      if (!r?.v || x0 < 24 || Math.abs(dx) < 70 || Math.abs(dx) < Math.abs(dy) * 1.8 || (FK.sw && Date.now() - FK.sw < 500)) return;
      const j = r.i + (dx < 0 ? 1 : -1); if (j >= 0 && j < r.v.ch.length) { FK.sw = Date.now(); go("ecole", `fiche:${r.v.id}:${j}`); } }, {passive:true}); }
  fkSpyNow(); fkStepPaint();
}
function fkStepPaint(){
  FK.lis.forEach((li, i) => li.classList.toggle("on", i === FK.step));
  const cp = document.querySelector("#vstudy .vs-capt"); if (cp) { const r = vsRoute(), st = r?.v ? drSteps(r.v.ch[r.i])[FK.step] : null; const tx = st ? `${FK.step + 1}. ${st[0]}` : ""; if (cp.textContent !== tx) cp.textContent = tx; cp.classList.toggle("on", !!tx);
    /* 2.129 : comme les chapitres de YouTube, l'étape en cours s'écrit à côté du temps */
    const ch = document.querySelector("#vstudy .vs-ch"), cx = tx ? " · " + tx : ""; if (ch && ch.textContent !== cx) ch.textContent = cx; }
  const bar = document.getElementById("fk-stepbar"); if (!bar || !FK.steps.length) return;
  const N = FK.steps.length, cur = FK.step < 0 ? 0 : Math.min(FK.step, N - 1), now = bar.querySelector(".fk-stepnow");
  if (now) now.textContent = `Étape ${cur + 1} sur ${N} · ${vMm(vsRoute()?.v, FK.steps[cur])}`;
  bar.querySelector('[data-v="-1"]')?.classList.toggle("off", cur <= 0);
  bar.querySelector('[data-v="1"]')?.classList.toggle("off", cur >= N - 1);
  FK.lis.forEach((li, i) => li.classList.toggle("on", i === FK.step));
}
/* Une étape choisie (barre ou liste) reste la bonne tant que la vidéo n'en a pas quitté le voisinage */
function fkStepPick(n){
  if (!FK.steps.length) return;
  FK.step = clamp(n, 0, FK.steps.length - 1); FK.holdT = Math.max(0, FK.steps[FK.step] - 2); fkStepPaint();
}
function fkStepSync(t){
  if (!FK.steps.length) return;
  if (VS.sl != null) { if (FK.step !== VS.sl) { FK.step = VS.sl; fkStepPaint(); } return; }
  if (FK.holdT != null && Math.abs(t - FK.holdT) < 1.5) return;
  FK.holdT = null;
  /* 2.131 : les étapes suivent le geste, pas toujours la vidéo : la bonne est la dernière commencée à cette seconde */
  let idx = -1; for (let i = 0; i < FK.steps.length; i++) if (FK.steps[i] <= t + .25 && (idx < 0 || FK.steps[i] >= FK.steps[idx])) idx = i;
  if (idx !== FK.step) { FK.step = idx; fkStepPaint(); }
}
/* ---------- 2.99 : « C'est faux » ----------
   Un appui long sur une ligne de fiche (ou un clic droit) propose de la retirer : elle part dans « Retiré » de la fiche
   (on la revoit, on annule), et dans le carnet d'erreurs (kuzushi.gemerr) envoyé avec la prochaine analyse, pour que
   Claude ou l'IA du téléphone ne la refasse pas. */
const FX_R = {etape:"étape", det:"étape", steps:"étape", ctrl:"point de contrôle", grip:"prise", appui:"appui", instr:"conseil", err:"erreur à éviter", react:"réaction", next:"enchaînement", pourquoi:"raison", voir:"passage à regarder", vus:"détail vu à l'image"};
let fxT = null;
function fxLine(v, i, fx){
  const [r, n] = String(fx || "").split(":"), c = v?.ch?.[i], a = c?.[r], z = Array.isArray(a) ? a[+n] : null; if (z == null) return null;
  return {r, n:+n, tx:String(Array.isArray(z) ? z[0] : typeof z === "object" ? z.texte || "" : z)};
}
function fxAsk(fx){
  const m = String(state.sub || "").match(/^fiche:(.+):(\d+)$/); if (!m) return;
  const v = vidOf(m[1]), L = fxLine(v, +m[2], fx); if (!L) return;
  if (navigator.vibrate) try { navigator.vibrate(12); } catch {}
  openSheet(`<h2>Cette ligne est fausse ?</h2><p class="fx-q">${esc(L.tx)}</p>
    <p class="small">Tako la retire de la fiche (tu la retrouves sous « Retiré », et tu peux annuler). Elle rejoint le carnet d'erreurs envoyé avec ta prochaine analyse, pour que l'IA ne la refasse pas.</p>
    <button class="btn block" style="margin-top:12px" data-act="fx-go" data-k="${esc(fx)}">Oui, c'est faux : retire-la</button>`);
}
function fxGo(fx){
  const m = String(state.sub || "").match(/^fiche:(.+):(\d+)$/); if (!m) return;
  const v = vidOf(m[1]), i = +m[2], L = fxLine(v, i, fx); if (!L) return; closeSheet();
  const {local, over, ...base} = v, old = {...base, ch:v.ch}, ch = JSON.parse(JSON.stringify(v.ch)), c = ch[i];
  c[L.r].splice(L.n, 1); if (!c[L.r].length) delete c[L.r];
  (c.retire ||= []).push([L.tx.slice(0, 300), null, "signalé faux"]);
  courseSave({...base, ch}, null);
  if (typeof gErrsAdd === "function") gErrsAdd([{t:L.tx.slice(0, 200), r:`signalé faux par l'utilisateur (${FX_R[L.r] || L.r}, fiche « ${String(c.n).slice(0, 60)} »)`}]);
  render(); toast("Ligne retirée, et notée pour la prochaine analyse.", "Annuler", () => { courseSave(old, null); render(); }, 8000);
}
/* l'appui long : 550 ms sans bouger ; un défilement l'annule. Le clic qui suit (sur une étape, qui avance la vidéo) est avalé. */
let fxEat = 0;
document.addEventListener("touchstart", e => {
  const el = e.target.closest?.("#view [data-fx]"); clearTimeout(fxT); if (!el) return;
  const y = e.touches[0].clientY; fxT = setTimeout(() => { fxT = null; fxEat = Date.now(); fxAsk(el.dataset.fx); }, 550);
  const mv = ev => { if (Math.abs(ev.touches[0].clientY - y) > 8) { clearTimeout(fxT); off(); } }, off = () => { document.removeEventListener("touchmove", mv); document.removeEventListener("touchend", off); clearTimeout(fxT); };
  document.addEventListener("touchmove", mv, {passive:true}); document.addEventListener("touchend", off, {once:true});
}, {passive:true});
document.addEventListener("contextmenu", e => { const el = e.target.closest?.("#view [data-fx]"); if (!el) return; e.preventDefault(); fxAsk(el.dataset.fx); });
document.addEventListener("click", e => { if (Date.now() - fxEat < 700) { e.preventDefault(); e.stopPropagation(); fxEat = 0; } }, true);

/* Les étapes d'une fiche */
const drSteps = c => c ? (c.steps || c.det || []) : [];
/* 2.126 : boucler une seule étape (de son début au début de la suivante), puis revenir à toute la fiche */
function fkStepLoop(n){
  const r = vsRoute(); if (!r?.v || !VS.vd || VS.vid !== r.v.id) return;
  const S = drSteps(r.v.ch[r.i]), [fs, fe] = vsBounds(r.v, r.i);
  if (VS.sl === n) { Object.assign(VS, {s:fs, e:fe, sl:null}); vsUi(); vsTicks(); return; }
  const s = Math.max(0, +S[n][1] - 1), e = Math.max(s + 2, stepEnd(S, n, fe));
  Object.assign(VS, {s, e, sl:n, loop:true, full:false}); fkStepPick(n); vsSeek(s, true); vsUi(); vsTicks();
}
/* Toucher un détail : lecture à partir de là (2 s avant), sans quitter la fiche. Sans fichier : la seconde où avancer. */
function fkAt(id, t){ if (VS.vd && VS.vid === id) { if (t < VS.s || t > VS.e) VS.full = true; vsSeek(Math.max(0, t - 2), true); vsUi(); } else vAt(id, t); }

/* ---------- Image de la fiche ----------
   Prise sur le téléphone, depuis la vidéo de l'utilisateur, au moment qu'il choisit. Gardée sur ce téléphone seulement. */
const capTried = {};
/* 2.68.1 : une seule image par cours, la miniature de la vidéo (YouTube), ou à défaut la première image gardée sur le
   téléphone. Plus d'image par fiche : on regarde la vidéo, et c'est autant de travail en moins (GitHub et téléphone). */
function vThumb(v, t){ if (!v) return ""; if (v.yt) return `https://i.ytimg.com/vi/${encodeURIComponent(vYt(v, t))}/mqdefault.jpg`; return v.ch.map((c, i) => capUrl[fkey(v, i)]).find(Boolean) || ""; }
async function capLoad(v){
  if (capTried[v.id]) return capAutoRun(v); capTried[v.id] = true; let n = 0;
  for (let i = 0; i < v.ch.length; i++) { const k = fkey(v, i); try { const b = await VDB.get(k, "cap"); if (b) { capUrl[k] = URL.createObjectURL(b); n++; } } catch {} }
  if (n && (state.sub || "").includes(v.id)) render();
  capAutoRun(v);
}
/* Une image par fiche, tirée automatiquement de la vidéo du téléphone : au premier détail de la fiche (le geste montré),
   sinon 3 s après son début. Lecteur caché et muet : iOS ne décode une image qu'après un premier « play ».
   Une image noire ou unie (vidéo pas encore décodée) est refusée et retentée à la prochaine ouverture. */
const capBusy = {}, capRan = {};
function capBlank(cv){ const g = document.createElement("canvas"); g.width = 16; g.height = 9; const x = g.getContext("2d"); x.drawImage(cv, 0, 0, 16, 9);
  const d = x.getImageData(0, 0, 16, 9).data, L = []; for (let i = 0; i < d.length; i += 4) L.push(.3 * d[i] + .59 * d[i + 1] + .11 * d[i + 2]);
  const m = L.reduce((a, b) => a + b, 0) / L.length, sd = Math.sqrt(L.reduce((a, b) => a + (b - m) ** 2, 0) / L.length); return sd < 6; }
function capDraw(vd){ const w = Math.min(640, vd.videoWidth), h = Math.round(w * vd.videoHeight / vd.videoWidth), cv = document.createElement("canvas"); cv.width = w; cv.height = h;
  cv.getContext("2d").drawImage(vd, 0, 0, w, h); return capBlank(cv) ? null : new Promise(ok => cv.toBlob(ok, "image/jpeg", .82)); }
async function capAutoRun(v){
  /* une seule image, pour le cours sans miniature YouTube */
  if (capBusy[v.id] || capRan[v.id] || v.yt || vThumb(v)) return; const todo = [0];
  const blob = await vBlob(v.id); if (!blob) return; capBusy[v.id] = capRan[v.id] = true;
  const vd = document.createElement("video"); vd.muted = true; vd.playsInline = true; vd.setAttribute("playsinline", ""); vd.setAttribute("muted", ""); vd.preload = "auto";
  vd.style.cssText = "position:fixed;left:0;top:0;width:2px;height:2px;opacity:.01;pointer-events:none;z-index:-1";
  vd.src = (vPlayer.urls ||= {})[v.id] ||= URL.createObjectURL(blob); document.body.appendChild(vd); let n = 0;
  try {
    if (vd.readyState < 1) await once(vd, "loadedmetadata");
    try { await vd.play(); } catch {} vd.pause();
    for (const i of todo) {
      const c = v.ch[i], t = Math.min((vd.duration || v.dur) - .5, c.det?.[0]?.[1] ?? c.t + 3);
      vd.currentTime = Math.max(0, t); await once(vd, "seeked", 6000);
      await new Promise(ok => vd.requestVideoFrameCallback ? (vd.requestVideoFrameCallback(() => ok()), setTimeout(ok, 400)) : setTimeout(ok, 250));
      const b = await capDraw(vd); if (!b) continue;
      const k = fkey(v, i); if (capUrl[k]) continue; /* l image choisie par Claude est arrivée entre-temps */ await VDB.put(k, b, "cap"); capUrl[k] = URL.createObjectURL(b); n++;
    }
  } catch {}
  vd.remove(); capBusy[v.id] = false;
  if (n && (state.sub || "").includes(v.id) && !document.getElementById("scrim")) render();
}

/* Historique de la fiche : changements de statut et révisions, du plus récent au plus ancien */
function fkHist(x){
  const G = ["difficile", "moyen", "facile"], L = [...(x.h || []).map(([d, st]) => [d, `Statut : ${VST[st]?.[0].toLowerCase() || st}`]), ...(x.rl || []).map(([d, g]) => [d, `Révision : ${G[g]}`]), ...(x.dr ? [[x.dr, "Drillée sur le tapis"]] : [])].sort((a, b) => a[0] < b[0] ? 1 : -1);
  if (!L.length) return "";
  return `<details class="fs fk-hist" id="fk-hist"><summary>Historique · ${L.length}</summary><ul>${L.slice(0, 20).map(([d, t]) => `<li><span>${esc(fmtDate(d, {day:"numeric", month:"short"}))}</span>${esc(t)}</li>`).join("")}</ul></details>`;
}
/* Dans l'École : les favoris de tous les cours (2.114 : « À retravailler » et « Étudiées récemment » retirés, trop de place) */
function vkQuick(){
  if (typeof vSync === "function") vSync();
  const fav = VIDEOS.flatMap(v => v.ch.map((c, i) => ({v, c, i, k:fkey(v, i)}))).filter(z => vk(z.k).fav);
  const row = ({v, c, i, k}) => { const st = vkStatus(k); return `<button class="li" data-act="go" data-tab="ecole" data-sub="fiche:${v.id}:${i}"><span class="ic" style="--k:${VST[st][1]}">${I.play}</span><span><b>${esc(c.n)}</b><span>${esc(v.n)} · ${VST[st][0]}</span></span><span class="chev">${I.chev}</span></button>`; };
  return fav.length ? `<section class="sec"><h2>Favoris</h2><div class="list">${fav.map(row).join("")}</div></section>` : "";
}

/* Le rapport brut d'un cours (ce que dit l'instructeur, ce que montrent les images), gardé sur ce téléphone */
const rawOf = async id => { try { return await VDB.get(id, "raw"); } catch { return null; } };
/* La source d'une fiche : ce qui est dit (texte d'origine et français) et ce qui se voit, pendant son passage */
async function srcSheet(id, i){
  const v = vidOf(id), raw = await rawOf(id); if (!v || !raw?.rap) return toast("Pas de source pour ce cours.");
  const a = v.ch[i].t, b = Math.min(v.ch[i + 1]?.t ?? v.dur, vPart(v, a)?.e ?? Infinity), L = [...raw.rap.lignes.filter(x => x.s >= a - 1 && x.s < b).map(x => [x.s, `<b>${esc(x.fr || x.dit)}</b>${x.st === "no" ? ` <em class="src warn">entendu autrement à la réécoute</em>` : x.st === "na" ? ` <em class="src">non recoupé</em>` : ""}${x.fr && x.fr !== x.dit ? `<small>${esc(x.dit)}</small>` : ""}`]),
    ...raw.rap.vu.filter(x => x.s >= a - 1 && x.s < b).map(x => [x.s, `<em class="src">vu</em> ${esc(x.texte)}`])].sort((p, q) => p[0] - q[0]);
  openSheet(`<h2>La source</h2><p class="small">${esc(v.ch[i].n)} · ${vMm(v, a)} à ${vMm(v, b, a)}. Ce que dit l'instructeur, mot à mot, et ce que montrent les images.</p>
    <ul class="src-l">${L.map(([s_, h]) => `<li><button class="linkbtn" data-act="fk-at" data-k="${esc(id)}" data-v="${s_}">${vMm(v, s_)}</button><span>${h}</span></li>`).join("") || "<li>Rien dans la source pour ce passage.</li>"}</ul>`);
}

/* ce que font ses boutons */
agir({
  "fk-at": (b, {k, v}) => { const li = b.closest("#fk-steps li"); if (li?.closest(".cache") && !li.classList.contains("vu")) { li.classList.add("vu"); return; } /* 2.133 : étape cachée : le premier toucher la montre */ if (li) fkStepPick([...li.parentElement.children].indexOf(li)); fkAt(k, +v); },
  "fk-sloop": (b, {v}) => fkStepLoop(+v),
  "fx-go": (b, {k}) => fxGo(k),
  "fk-src": (b, {k, v}) => srcSheet(k, +v),
  "fk-rm-ask": (b, {k, v}) => { const fv = vidOf(k); openSheet(`<h2>Supprimer cette fiche ?</h2><p class="small">${fv?.ch.length < 2 ? "C'est la dernière fiche du cours : le cours entier sera retiré. " : ""}Ses notes et révisions restent gardées : elles reviennent si la fiche revient.</p><button class="btn block dng" style="margin-top:12px" data-act="fk-rm" data-k="${esc(k)}" data-v="${esc(v)}">${I.trash}Supprimer</button>`); },
  "fk-rm": (b, {k, v}) => { closeSheet(); ficheRemove(k, +v); },
  "fk-sz": (b, {v}) => { P().fkSz = +v; persist(); render(); },
  "fk-bg": (b, {v}) => { P().fkBg = +v; persist(); render(); },
  "fk-hide": () => { state.fkHide = state.fkHide === state.sub ? null : state.sub; render(); },
  "fk-fav": (b, {k}) => { const x = vk(k); vkSet(k, {fav:!x.fav}); render(); toast(x.fav ? "Retirée des favoris." : "Ajoutée aux favoris."); },
  "fk-st": (b, {k, v}) => { vkSetStatus(k, v); render(); },
  "fk-know": (b, {k, v}) => { vkSet(k, {know:+v}); if (typeof crfAutoMark === "function" && vkStatus(k) === "maitrise") crfAutoMark(k, "done"); render(); },
  "fk-prac": (b, {k, v}) => { vkSet(k, {prac:+v}); if (typeof crfAutoMark === "function" && vkStatus(k) === "maitrise") crfAutoMark(k, "done"); render(); }
});
champ("[data-vnote]", {fini: t => { vkSet(t.dataset.vnote, {note:t.value.slice(0, 2000)}); }});
quand("dessine", fkFond, 36);
quand("dessine", fkSpy, 70); /* la barre de la fiche se recolle et se resynchronise sur le nouvel écran */
page("ecole/fiche:", r => renderFiche(...r.split(":")));
quand("cours-remplace", id => { delete capTried[id]; delete capRan[id]; });
