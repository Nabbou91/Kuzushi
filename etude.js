/* ============================== ÉTUDE D'UNE FICHE ==============================
   Une fiche à la fois : l'extrait de la vidéo en haut (début et fin de la séquence, en boucle), l'explication dessous,
   la fiche précédente et la suivante à portée de pouce. Rien n'est découpé : on lit la vidéo d'origine entre deux secondes.
   Ce que l'utilisateur ajoute (statut, note, favori, image) est rangé par fiche, à part des fiches elles-mêmes :
   une mise à jour des fiches ne touche jamais à ses données. */

/* Clé stable d'une fiche : la vidéo + le nom de la fiche (pas sa position, qui peut changer si on en ajoute). */
const fkey = (v, i) => v.id + "/" + slug(v.ch[i].n);
const VK = () => (P().vk ||= {});
const vk = k => VK()[k] || {};
const vkSet = (k, patch) => { const x = VK()[k] = {...vk(k), ...patch}; persist(); return x; };
/* Statut : choisi par l'utilisateur, sinon déduit de ce qu'il a déclaré. L'IA ne décide jamais de la maîtrise pratique. */
const VST = {apprendre:["À apprendre", "var(--ink3)"], cours:["En cours", "var(--cardio)"], retravailler:["À retravailler", "var(--warn)"], maitrise:["Maîtrisé", "var(--tapis)"]};
/* 2.49 : ouvrir une fiche ne la rend pas « en cours » ; il faut la travailler (statut choisi, connaissance, pratique, exercice réussi) */
function vkStatus(k){ const x = vk(k); if (x.st) return x.st; if (x.know === 2 && x.prac === 2) return "maitrise"; return x.know || x.prac ? "cours" : "apprendre"; }
function vkSetStatus(k, st){ const x = vk(k), h = [...(x.h || []), [today(), st]].slice(-30); vkSet(k, {st, h, ...(x.stAt ? {} : {stAt:today()})}); if (typeof crfAutoMark === "function" && (st === "maitrise" || st === "retravailler")) crfAutoMark(k, st === "maitrise" ? "done" : "rev"); }
/* Extrait : du début de la fiche au début de la suivante, sauf réglage à la main */
function vsBounds(v, i){ const c = v.ch[i], o = (P().vseg || {})[fkey(v, i)], e = v.ch[i + 1]?.t ?? v.dur; return [o?.[0] ?? c.t, o?.[1] ?? e]; }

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
  const h = document.documentElement, b = fkLit() ? P().fkBg || 0 : 0, was = h.classList.contains("rd-papier") || h.classList.contains("rd-noir");
  h.classList.toggle("rd-papier", b === 1); h.classList.toggle("rd-noir", b === 2);
  const haut = document.querySelector('meta[name="theme-color"]')?.content;
  if (b) { if (!was) fkFond.haut = haut; setTop(b === 1 ? "#efe7d8" : "#000000"); }
  else if (was) { if (fkFond.haut) setTop(fkFond.haut); if (document.body.classList.contains("bg-on") && typeof bgTop === "function") bgTop(); }
  if (typeof bgVidPlay === "function") bgVidPlay();
}
function renderFiche(id, i){
  const v = vidOf(id); i = +i; if (!v || !v.ch[i]) { state.sub = null; return renderVideos(); }
  if (vk(fkey(v, i)).seen !== today()) vkSet(fkey(v, i), {seen:today()});
  { const L = (P().vlast ||= {}); if (L[v.id] !== i) { L[v.id] = i; persist(); } }
  const c = v.ch[i], k = fkey(v, i), x = vk(k), st = vkStatus(k), [s, e] = vsBounds(v, i), has = !!vInfo[v.id] || !!v.yt, T = VT(), isT = T && T.v === v.id && T.c === i;
  const pr = vtStats(v.id, i), cap = vThumb(v);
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
  /* 2.99 : le fil du combat : d'où part cette fiche, et où elle t'amène ; chaque étape ouvre le plan à cet endroit */
  const W = typeof crfWhere === "function" ? crfWhere(v, i) : null;
  const pchip = (b, nx) => `<button class="fk-pstep${nx ? " nx" : ""}" data-act="crf-at" data-v="${esc(v.id)}" data-k="${esc(b)}"${nx || W.note ? "" : ` data-i="${i}"`}>${esc(b)}</button>`;
  const pathHtml = W ? `<nav class="fk-path" aria-label="Place dans le combat"><span class="fk-pk">${W.note ? "Les bases de" : "Depuis"}</span>${pchip(W.from)}${!W.note && W.to.length ? `<span class="fk-psep">→</span><span class="fk-pk">mène à</span>${W.to.map(b => pchip(b, 1)).join("")}` : ""}</nav>` : "";
  /* 2.99 : les réactions en cartes : « S'il … » (lui, orange) puis « Tu … » (toi, vert), et la fiche de ta réponse quand le cours la nomme */
  const rxHtml = (c.react || []).length ? `<div class="fk-rxs">${c.react.map((tx0, rn) => { const tx = typeof crTx === "function" ? crTx(tx0) : tx0, z = typeof crSplit === "function" ? crSplit(tx) : {}, j = typeof crRef === "function" ? crRef(v, i, tx, true) : -1;
    const go = j >= 0 ? `<button class="fk-rx-go" data-act="go" data-tab="ecole" data-sub="fiche:${v.id}:${j}">${I.chev}<span>Fiche : ${esc(v.ch[j].n)}</span></button>` : "";
    return z.lui ? `<div class="fk-rx" data-fx="react:${rn}"><p class="fk-rx-l"><b>S'il</b> ${esc(z.lui)}</p>${z.moi ? `<p class="fk-rx-m"><b>Toi :</b> ${esc(z.moi)}</p>` : ""}${go}</div>` : `<div class="fk-rx raw" data-fx="react:${rn}"><p>${esc(tx)}</p>${go}</div>`; }).join("")}</div>` : "";
  /* 2.124.1 : fiche réduite à l'essentiel : retour, titre, contenu, statut ; tout le reste dans « Plus » */
  const backB = fromPlan ? `<button class="back fk-back" data-act="crf-go-back" data-pk="jeu/${state.crf ? "plan:" + esc(state.crf) : "mien"}" aria-label="${state.crf ? "Retour au plan" : "Retour à ton jeu"}">${I.back}<span class="fk-bl">${state.crf ? "Retour au plan" : "Ton jeu"}</span></button>`
    : `<button class="back fk-back" data-act="go" data-tab="ecole" data-sub="video:${v.id}" aria-label="Revenir : ${esc(v.n)}">${I.back}<span class="fk-bl">${esc(v.n.length > 26 ? v.n.slice(0, 24) + "…" : v.n)}</span></button>`;
  const noteOn = !!x.note, noteH = `<textarea class="fk-note" data-vnote="${esc(k)}" placeholder="Ce que tu as compris, ce qui coince, ce que ton coach a dit.">${esc(x.note || "")}</textarea>`;
  view().innerHTML = `
    <header class="fk-h2">${backB}<h1>${esc(c.n).replace(/ ([:;?!»])/g, "&nbsp;$1")}</h1>
      <button class="fav" data-act="fk-fav" data-k="${esc(k)}" aria-pressed="${!!x.fav}" aria-label="${x.fav ? "Retirer des favoris" : "Ajouter aux favoris"}">${I.heart}</button></header>
    ${pathHtml}
    ${has ? "" : vLocalCard(v, true)}
    ${v.chk ? `<div class="note fk-chk">Vérification automatique en cours : des détails peuvent encore être retirés. Les exercices attendent la fin.</div>` : ""}
    <div class="fk-card"${fkZoom()}>${sec("Objectif", c.idee ? `<p class="fs-p">${esc(c.idee)}</p>` : "", " fs-obj", "fk-obj")}
    ${sec("L'essentiel", li(c.ctrl, "ctrl"), " fs-ess", "fk-ctrl")}
    ${W ? "" : sec("Position de départ", c.pos ? `<p class="fs-p">${esc(c.pos)}</p>` : "", "", "fk-pos")}
    ${c.steps || c.det ? `<section class="fs fs-steps" id="fk-steps"><h2>${c.steps ? "Étapes" : "Étapes et détails"}</h2>${steps.length > 1 ? `<button class="fk-hide" data-act="fk-hide" aria-pressed="${cache}">${cache ? "Tout montrer" : "Cacher"}</button>` : ""}
      ${steps.length && fkHint(k) ? `<p class="small fk-fxhint">Une ligne fausse ? ${PC() ? "Clic droit dessus" : "Garde le doigt dessus"}.</p>` : ""}
      <ul class="vc-d fk-stepl${cache ? " cache" : ""}">${steps.map(([tx, t, src], n) => `<li data-t="${t}" data-fx="${c.steps ? "steps" : "det"}:${n}"><button data-act="fk-at" data-k="${esc(v.id)}" data-v="${t}"><span class="fk-num">${n + 1}</span><span>${fkTx(tx)}${src ? ` <em class="src${src === "deduit" ? " warn" : ""}">${src === "vu" ? "vu à l'image" : "déduit, pas dit"}</em>` : ""}</span><i>${I.play}${mmss(t)}</i></button>${Number.isFinite(+t) && (has || vInfo[v.id]) ? `<button class="fk-sloop" data-act="fk-sloop" data-v="${n}" aria-label="Boucler l'étape ${n + 1}" aria-pressed="false">${I_LOOP}</button>` : ""}${sous.par[n] ? `<div class="fk-sur">${sous.par[n].map(([r, m, z]) => `<p class="${r === "err" ? "ko" : r === "vus" ? "vu" : ""}" data-fx="${r}:${m}"><b>${r === "err" ? "À éviter" : r === "vus" ? "À l'image" : "Pourquoi"}</b> ${esc(z)}</p>`).join("")}</div>` : ""}</li>`).join("")}</ul></section>` : ""}
    ${sec("À regarder dans la vidéo", c.voir?.length ? `<ul class="vc-d fk-voir">${c.voir.map(([tx, t], n) => `<li data-fx="voir:${n}"><button data-act="fk-at" data-k="${esc(v.id)}" data-v="${t}"><span>${esc(tx)}</span><i>${I.play}${mmss(t)}</i></button></li>`).join("")}</ul>` : "", "", "fk-voir")}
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
      ${steps.length > 1 ? `<button class="btn sm sec" data-act="fk-drill" data-k="${esc(v.id)}" data-v="${i}">Drill : une étape à la fois</button>` : ""}
      <button class="btn sm sec fk-quiz" data-act="qz-fiche" data-k="${esc(v.id)}" data-v="${i}">Vérifie-toi : 3 questions</button>
      ${rq || rd ? `<button class="fk-rev" data-act="rev-day"><span>${rev}</span>${I.chev}</button>` : ""}
      ${typeof pgFicheTech === "function" ? pgFicheTech(v, i) : ""}
      ${noteOn ? "" : `<details class="fk-notes" id="fk-note"><summary>${I.pencil}Ajouter une note</summary>${noteH}</details>`}
      <details class="fk-more"${state.fkMore ? " open" : ""}><summary>${lvl}</summary>
      <div class="fk-dim"><span><b>Connaissance</b><small>Tu sais l'expliquer${typeof qzLine === "function" ? esc(qzLine(k)) : ""}</small></span>${seg("fk-know", x.know || 0, KN, `data-k="${esc(k)}"`)}</div>
      <div class="fk-dim"><span><b>Mémorisation</b><small>Retrouver les étapes sans la fiche</small></span><p class="small" style="margin:0">${mt ? esc(mt) : "Pas encore révisée. Elle arrive dans la révision du jour, demain."}</p></div>
      <div class="fk-dim"><span><b>Pratique</b><small>Tu la places en sparring${pr.ok + pr.tr ? ` · réussi ${pr.ok} fois sur ${pr.ok + pr.tr}` : ""}</small></span>${seg("fk-prac", x.prac || 0, PR, `data-k="${esc(k)}"`)}</div></details>
      ${fkHist(x)}
      ${c.retire?.length ? `<details class="fs fk-ret"><summary>Retiré par la vérification (${c.retire.length})</summary><ul class="fs-l">${c.retire.map(([tx, t, r]) => `<li><s>${esc(tx)}</s>${r ? ` <small>${esc(r)}</small>` : ""}${t != null ? ` <button class="linkbtn" data-act="fk-at" data-k="${v.id}" data-v="${t}">${mmss(t)}</button>` : ""}</li>`).join("")}</ul></details>` : ""}
      <div class="fk-dim fk-szr"><span><b>Taille du texte</b></span>${seg("fk-sz", P().fkSz || 0, [[0, "Normale"], [1, "Grande"], [2, "Très grande"]])}</div>
      <div class="fk-dim fk-szr"><span><b>Fond de lecture</b></span>${seg("fk-bg", P().fkBg || 0, [[0, "Normal"], [1, "Papier"], [2, "Noir"]])}</div>
      <div class="grid2 fk-tools"><button class="btn sm sec" data-act="go" data-tab="ecole" data-sub="edit:${v.id}:${i}">${I.pencil}Corriger</button>${v.raw ? `<button class="btn sm sec" data-act="fk-src" data-k="${v.id}" data-v="${i}">${I.info}Voir la source</button>` : `<button class="btn sm sec" data-act="go" data-tab="ecole" data-sub="edit:${v.id}:new${i}">${I.add}Fiche après</button>`}</div>
    <button class="linkbtn fk-rm" data-act="fk-rm-ask" data-k="${v.id}" data-v="${i}">Supprimer cette fiche</button>${v.raw ? `<button class="linkbtn fk-rm" style="color:var(--c-t,var(--c));text-decoration:none" data-act="go" data-tab="ecole" data-sub="edit:${v.id}:new${i}">${I.add}Ajouter une fiche après</button>` : ""}
    
      <p class="small fk-by">${v.rel?.by === "lien" ? "Fiche écrite par Gemini à partir du lien YouTube, chaque ligne contrôlée par Tako contre les phrases relevées par Gemini (pas d'écoute Whisper)" : v.rel?.by === "main" ? "Fiche écrite sur ton téléphone avec une IA, chaque ligne contrôlée par Tako (écoute Whisper)" : v.rel?.ecoute === "whisper" ? "Fiche écrite par Claude à partir de ce que dit l'instructeur (écoute Whisper)" : v.by === "claude" ? "Fiche rédigée par Claude à partir de la source de Gemini" : v.raw ? "Fiche écrite par Gemini à partir de la vidéo" : `Fiche écrite à partir des sous-titres (${esc(v.lang)})`}${v.edited ? ", corrigée à la main" : ""}.</p></div></details>
    <nav class="fk-flip" aria-label="Changer de fiche">${i > 0 ? `<button data-act="go" data-tab="ecole" data-sub="fiche:${v.id}:${i - 1}" aria-label="Fiche précédente : ${esc(v.ch[i - 1].n)}">${I.back}</button>` : `<button disabled aria-label="Pas de fiche avant">${I.back}</button>`}<span>${i + 1} / ${v.ch.length}</span>${i < v.ch.length - 1 ? `<button data-act="go" data-tab="ecole" data-sub="fiche:${v.id}:${i + 1}" aria-label="Fiche suivante : ${esc(v.ch[i + 1].n)}">${I.chev}</button>` : `<button disabled aria-label="Pas de fiche après">${I.chev}</button>`}</nav>`;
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
  if (now) now.textContent = `Étape ${cur + 1} sur ${N} · ${mmss(FK.steps[cur])}`;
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
function fkStep(d){
  const bar = document.getElementById("fk-stepbar"); if (!bar || !FK.steps.length) return;
  const cur = FK.step < 0 ? 0 : FK.step, n = clamp(cur + d, 0, FK.steps.length - 1);
  fkStepPick(n); fkAt(bar.dataset.vid, FK.steps[n]);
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

/* ---------- 2.99 : le drill ----------
   Une étape par écran, en gros, pour la répéter sur le tapis : glisse (ou touche) pour passer à la suivante,
   et « Revoir ce passage en boucle » rejoue seulement ce moment de la vidéo. */
const DR = {v:null, i:0, n:0};
const drSteps = c => c ? (c.steps || c.det || []) : [];
/* la fin d'une étape : le début de la première étape qui commence après elle dans la vidéo, sinon la fin de l'extrait */
const stepEnd = (S, n, fe) => { const t = +S[n][1], A = S.map(z => +z[1]).filter(x => Number.isFinite(x) && x > t); return A.length ? Math.min(...A) : fe; };
function fkDrill(vid, i, n = 0){
  const v = vidOf(vid), c = v?.ch?.[i], S = drSteps(c); if (!S.length) return;
  n = clamp(n, 0, S.length - 1); Object.assign(DR, {v:vid, i, n});
  const [tx, t] = S[n], has = !!vInfo[v.id] || !!v.yt, last = n >= S.length - 1;
  openSheet(`<div class="fk-drill" id="fk-drill"><p class="eyebrow">${esc(c.n)}</p>
    <div class="fk-dn">Étape ${n + 1}<small> sur ${S.length}</small></div>
    <p class="fk-dt">${esc(tx)}</p>
    <div class="fk-dots" aria-hidden="true">${S.map((_, k) => `<span${k === n ? ' class="on"' : ""}></span>`).join("")}</div>
    ${has && Number.isFinite(+t) ? `<button class="btn sec block fk-dloop" data-act="fk-dloop">Revoir ce passage en boucle</button>` : ""}
    <div class="grid2 fk-dnav"><button class="btn sec" data-act="fk-dgo" data-v="-1"${n ? "" : " disabled"}>${I.back}Précédente</button><button class="btn" data-act="fk-dgo" data-v="1">${last ? "Terminé" : `Suivante${I.chev}`}</button></div>
    <p class="small fk-dhint">Glisse vers la gauche ou la droite pour changer d'étape.</p></div>`);
  const el = document.getElementById("fk-drill"); let x0 = null, y0 = 0;
  el?.addEventListener("touchstart", e => { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; }, {passive:true});
  el?.addEventListener("touchend", e => { if (x0 == null) return; const dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0; x0 = null;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) fkDrillGo(dx < 0 ? 1 : -1); }, {passive:true});
}
function fkDrillGo(d){
  const v = vidOf(DR.v), S = drSteps(v?.ch?.[DR.i]); if (!S.length) return;
  if (d > 0 && DR.n >= S.length - 1) { fkDrillEnd(); closeSheet(); toast("Drill terminé : refais-le en entier, sans regarder."); return; }
  fkDrill(DR.v, DR.i, DR.n + d);
}
/* la boucle de l'étape : du début de cette étape au début de la suivante (ou la fin de la fiche) */
function fkDrillLoop(){
  const v = vidOf(DR.v), S = drSteps(v?.ch?.[DR.i]), st = S[DR.n]; if (!st || !Number.isFinite(+st[1])) return;
  const [, fe] = vsBounds(v, DR.i), s = Math.max(0, +st[1] - 1), e = Math.max(s + 2, stepEnd(S, DR.n, fe));
  if (VS.vd && VS.vid === v.id) { Object.assign(VS, {s, e, loop:true, full:false, key:null}); vsSeek(s, true); vsUi(); try { VS.vd.play?.(); } catch {} }
  else vAt(v.id, s);
  toast("Ce passage tourne en boucle.");
}
/* au bout du drill, le lecteur reprend toute la fiche */
function fkDrillEnd(){
  const v = vidOf(DR.v); if (!v || !(VS.vd && VS.vid === v.id)) return;
  const [s, e] = vsBounds(v, DR.i); Object.assign(VS, {s, e, key:fkey(v, DR.i)}); vsUi();
}
/* Aller à une partie de la fiche : la barre reste collée au-dessus de ce qu'on va lire */
function fkGo(id){
  const el = document.getElementById(id); if (!el) return;
  if (el.tagName === "DETAILS" && !el.open) el.open = true;
  const sc = document.getElementById("scroller"), nav = document.getElementById("fkenav"); if (!sc) return;
  const y = el.getBoundingClientRect().top - sc.getBoundingClientRect().top + sc.scrollTop - fkStick() - 16; /* 2.123.1 : la bande ne colle plus, rien à retrancher pour elle */
  sc.scrollTo({top:Math.max(0, y), behavior:matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth"});
  setTimeout(fkSpyNow, 340);
}

/* ---------- Lecteur de l'extrait ----------
   Posé hors de la page (qui est redessinée à chaque action) : la lecture ne s'interrompt pas quand on change un statut. */
const I_REPLAY = sv('<path d="M4 12a8 8 0 1 0 2.4-5.7"/><path d="M4 4v4.5h4.5"/>');
const I_MIR = sv('<path d="M12 3v18" stroke-dasharray="2 2.5"/><path d="M9 7 4 17h5zM15 7l5 10h-5z"/>');
const I_PIP = sv('<rect x="3" y="5" width="18" height="14" rx="2"/><rect x="12" y="11" width="7" height="6" rx="1" fill="currentColor" stroke="none"/>');
const I_FPREV = sv('<path d="M15 6l-6 6 6 6"/>'), I_FNEXT = sv('<path d="M9 6l6 6-6 6"/>');
const I_FS = sv('<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>'), I_FSX = sv('<path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5"/>');
const I_LOOP = sv('<path d="M17 2l3 3-3 3"/><path d="M4 11V9a4 4 0 0 1 4-4h12M7 22l-3-3 3-3"/><path d="M20 13v2a4 4 0 0 1-4 4H4"/>');
const I_ALL = sv('<rect x="3" y="6" width="18" height="12" rx="2"/><path d="M3 14h18"/>'), I_ADJ = sv('<path d="M6 4v16M18 4v16M6 12h12"/>');
const I_RW = sv('<path d="M11 6l-6 6 6 6M19 6l-6 6 6 6"/>'), I_FW = sv('<path d="M13 6l6 6-6 6M5 6l6 6-6 6"/>');
const VS = {kind:null, vd:null, vid:null, key:null, s:0, e:0, loop:true, full:false, loops:0, land:false, mir:false};
/* Petite fenêtre (image dans l'image) : seulement pour une vidéo du téléphone ; YouTube l'interdit dans un lecteur intégré */
const vsPipOk = vd => !!vd && vd.tagName === "VIDEO" && (typeof vd.webkitSupportsPresentationMode === "function" ? vd.webkitSupportsPresentationMode("picture-in-picture") : !!document.pictureInPictureEnabled);
/* 2.135 : « Devine la suite » (devine.js) se sert du même lecteur : dv est le moment en cours */
const vsRoute = () => { if (state.sub === "devine") { const z = dvNow(); return z ? {v:vidOf(z.vid), i:z.i, dv:z} : null; }
  const m = state.tab === "ecole" && /^fiche:([^:]+):(\d+)$/.exec(state.sub || ""); return m ? {v:vidOf(m[1]), i:+m[2]} : null; };
function vsClose(){ vsNextHide(); vsMetaOff(); const el = document.getElementById("vstudy"); if (el) { el.querySelector("video")?.pause(); el.remove(); } VS.vd = null; VS.key = null; VS.dv = false; VS.land = false; VS.forceP = false; document.body.classList.remove("studying", "vs-solo", "vs-wide", "vs-mini"); VS.big = false;
  /* la hauteur du lecteur ne doit pas rester écrite : la barre de la fiche et le retour flottant s'y appuieraient pour rien */
  document.documentElement.style.removeProperty("--vs-h"); if (typeof nOrient === "function") nOrient(); }
async function vStudySync(){
  const r = vsRoute(); if (!r || !r.v) return vsClose();
  /* 2.136 : la place de la vidéo est réservée tout de suite (sa hauteur de la dernière fois) : le texte ne saute plus quand le lecteur arrive */
  if ((vInfo[r.v.id] || r.v.yt) && !document.getElementById("vstudy")) { document.body.classList.add("studying"); document.documentElement.style.setProperty("--vs-h", (vsPad.h?.[innerWidth] || Math.round(innerWidth * 9 / 16) + 62) + "px"); }
  const blob = await vBlob(r.v.id), r2 = vsRoute(); if (!r2 || r2.v !== r.v || r2.i !== r.i) return;
  /* Le fichier sur le téléphone passe en premier (hors ligne, images) ; sinon, un cours YouTube se lit dans le lecteur officiel. */
  const kind = blob ? "file" : r.v.yt ? "yt" : null;
  if (!kind) return vsClose();
  let el = document.getElementById("vstudy");
  if (!el || VS.vid !== r.v.id || VS.kind !== kind) {
    vsClose(); el = document.createElement("div"); el.id = "vstudy"; el.className = "vstudy" + (kind === "yt" ? " is-yt" : "");
    const media = kind === "file" ? `<video src="${(vPlayer.urls ||= {})[r.v.id] ||= URL.createObjectURL(blob)}" playsinline preload="auto"></video>` : `<div class="vs-yt"><div id="vs-ytp"></div></div>`;
    /* 2.49 : façon YouTube. Les commandes sont sur la vidéo (un toucher les montre ou les cache), le bouton plein écran
       met en paysage, et les réglages de l'extrait sont dessous (ou sur la vidéo en paysage). */
    /* 2.129 : le mode ambiance (YouTube) : derrière l'image, ses couleurs très floues remplissent les bandes noires */
    const amb = kind === "file" ? `<canvas class="vs-amb" width="32" height="18" aria-hidden="true"></canvas>` : `<div class="vs-amb" aria-hidden="true" style="background-image:url(https://i.ytimg.com/vi/${encodeURIComponent(r.v.yt)}/mqdefault.jpg)"></div>`;
    el.innerHTML = `<div class="vs-media">${amb}${media}<div class="vs-tap" aria-hidden="true"><span class="vs-bub l">${I_RW}<b>5 s</b></span><span class="vs-bub r">${I_FW}<b>5 s</b></span></div><span class="vs-wait" aria-hidden="true"></span><p class="vs-capt" aria-live="polite"></p><span class="vs-swp" aria-hidden="true"></span>
        <div class="vs-ov"><div class="vs-top"><span class="vs-seg"></span><button class="vs-o vs-big" data-act="vs-big" aria-label="Agrandir la vidéo">${I_FS}<span>Agrandir</span></button><button class="vs-o vs-side" data-act="vs-side" aria-pressed="true" aria-label="Afficher ou masquer la fiche à côté de la vidéo">${I.fiche}<span>Fiche</span></button></div>
          <div class="vs-mid"><button class="vs-o vs-fr p" data-act="vs-fr" data-v="-1" aria-label="Image précédente">${I_FPREV}</button><button class="vs-o vs-rs" data-act="vs-restart" aria-label="Recommencer l'extrait">${I_REPLAY}</button><button class="vs-o vs-pp" data-act="vs-play" aria-label="Lecture">${I.play}</button><span class="vs-o vs-ghost" aria-hidden="true"></span><button class="vs-o vs-fr n" data-act="vs-fr" data-v="1" aria-label="Image suivante">${I_FNEXT}</button></div>
          <div class="vs-bot"><span class="vs-tm"><span class="vs-t">0:00</span><span class="vs-dur"></span><span class="vs-ch"></span></span><button class="vs-o vs-rot" data-act="vs-rot" aria-label="Plein écran">${I_FS}</button></div></div>
        <div class="vs-scrub" role="slider" tabindex="0" aria-label="Position dans la vidéo"><div class="vs-track"><i class="vs-fill"></i><span class="vs-kw"><b class="vs-knob"></b></span><span class="vs-tip" aria-hidden="true"></span></div></div><span class="vs-slow" aria-hidden="true">Ralenti 0,5×</span></div>
      <div class="vs-acts"><button data-act="vs-loop" aria-pressed="true">${I_LOOP}<span>Boucle</span></button><button data-act="vs-rate" aria-label="Vitesse"><b class="vs-rt">1×</b><span>Vitesse</span></button><button data-act="vs-full" aria-pressed="false">${I_ALL}<span>Entière</span></button><button data-act="vs-mir" aria-pressed="false" aria-label="Miroir : inverser gauche et droite">${I_MIR}<span>Miroir</span></button>${kind === "file" ? `<button class="vs-pip" data-act="vs-pip" aria-label="Petite fenêtre">${I_PIP}<span>Fenêtre</span></button>` : ""}<button data-act="vs-adj">${I_ADJ}<span>Ajuster</span></button></div>`;
    document.body.appendChild(el); VS.vid = r.v.id; VS.kind = kind;
    /* 2.127 : le lecteur arrive en fondu, et l'image n'apparaît qu'une fois prête (plus d'écran noir qui clignote) */
    if (!calm()) { el.classList.add("vs-in"); setTimeout(() => el.classList.remove("vs-in"), 500); }
    vsScrubBind(el.querySelector(".vs-scrub")); vsTapBind(el.querySelector(".vs-tap")); vsSwipeBind(el);
    if (kind === "file") { VS.vd = el.querySelector("video"); { const vd0 = VS.vd, rd = () => { el.classList.add("ready"); vsAmb(); }; vd0.addEventListener("seeked", vsAmb); if (vd0.readyState >= 2) rd(); else { vd0.addEventListener("loadeddata", rd, {once:true}); setTimeout(rd, 1500); } }
      VS.vd.addEventListener("error", () => toast("Cette vidéo ne se lit pas sur l'iPhone : exporte-la en MP4 (H.264)."), {once:true}); }
    else { VS.vd = ytPlayer(el.querySelector("#vs-ytp"), r.v.yt); el.classList.add("amb"); }
    try { const sr = +localStorage.getItem("kuzushi.vsrate"); if ([1, .5, .75, 1.25, 1.5, 2].includes(sr)) VS.vd.playbackRate = sr; } catch {}
    VS.vd.addEventListener("play", vsUi); VS.vd.addEventListener("pause", vsUi); VS.vd.addEventListener("play", vsNextHide); VS.vd.addEventListener("play", dvPlay);
    /* 2.128 : une image qui se fait attendre (chargement, recherche lente) l'annonce par un anneau, au lieu d'une image figée sans explication */
    { const vd0 = VS.vd, w = () => { clearTimeout(vsWait.t); vsWait.t = setTimeout(() => { if (!VS.drag && VS.vd === vd0) el.classList.add("wait"); }, 400); };
      vd0.addEventListener("waiting", w); vd0.addEventListener("seeking", () => { if (!VS.drag) w(); });
      ["playing", "seeked", "canplay", "pause"].forEach(e => vd0.addEventListener(e, vsWait)); }
    vsFrBind(el);
    /* Le son sort même iPhone en mode silencieux (lecture vidéo) : réglage du navigateur quand il existe ; l'app iPhone le fait en natif */
    try { if (navigator.audioSession) navigator.audioSession.type = "playback"; } catch {}
    /* App iPhone trop ancienne : pas de son en mode silencieux ni de paysage, on le dit une fois */
    if (typeof nShellOld === "function" && nShellOld() && !vStudySync.warned) { vStudySync.warned = true; setTimeout(() => toast("Son en mode silencieux : il faut la nouvelle version de l'app iPhone. Le bouton « Paysage » marche déjà.", "Comment", nUpdateSheet, 9000), 600); }
    if (!vsPipOk(VS.vd)) el.querySelector(".vs-pip")?.remove();
    el.classList.toggle("mir", VS.mir);
    requestAnimationFrame(vsTick);
  }
  document.body.classList.add("studying"); document.body.classList.toggle("vs-solo", vsSolo());
  if (typeof nOrient === "function") nOrient();
  const dv = r.dv && dvNow(), k = dv ? dvKey() : fkey(r.v, r.i);
  /* rien ne doit donner la réponse avant l'heure : ni le nom de l'étape, ni ses repères */
  VS.dv = !!dv; if (dv) { VS.full = false; el.querySelectorAll(".vs-capt,.vs-ch").forEach(x => { x.textContent = ""; }); } dvPeint();
  if (VS.key !== k) { const [s, e] = dv ? dvSeg(dv) : vsBounds(r.v, r.i); vsNextHide(); Object.assign(VS, {key:k, s, e, loops:0, sl:null, arm:false}); vsSeek(s, true); vsMeta(r.v, r.i); }
  vsUi(); vsTicks(); vsMiniBind(); vsMiniSync(); vsPad();
}
/* ---------- Lecteur YouTube ----------
   Le lecteur officiel (rien n'est téléchargé), habillé avec les commandes de Tako : même boucle, mêmes boutons.
   Il imite la petite partie de <video> dont le lecteur a besoin (currentTime, paused, play, pause, vitesse, événements). */
let ytApi = null;
function ytLoad(){ return ytApi ||= new Promise(ok => { if (window.YT?.Player) return ok(window.YT);
  const prev = window.onYouTubeIframeAPIReady; window.onYouTubeIframeAPIReady = () => { prev?.(); ok(window.YT); };
  const sc = document.createElement("script"); sc.src = "https://www.youtube.com/iframe_api"; sc.onerror = () => { ytApi = null; toast("YouTube ne répond pas : vérifie la connexion."); }; document.head.appendChild(sc); }); }
function ytPlayer(host, id){
  const L = {}, emit = ev => (L[ev] || []).forEach(f => f()), box = host.parentElement; let p = null, ready = false, want = null, t0 = 0, rate = 1;
  const w = {
    readyState:0, videoWidth:0,
    get currentTime(){ return ready ? p.getCurrentTime() || 0 : t0; },
    set currentTime(t){ t0 = t; if (ready) p.seekTo(t, true); },
    get paused(){ if (!ready) return want !== "play"; const st = p.getPlayerState(); return st !== 1 && st !== 3; },
    play(){ want = "play"; if (ready) p.playVideo(); return Promise.resolve(); },
    pause(){ want = "pause"; if (ready) p.pauseVideo(); },
    get playbackRate(){ return rate; }, set playbackRate(r){ rate = r; if (ready) p.setPlaybackRate(r); },
    get duration(){ return ready ? p.getDuration() : 0; },
    get isConnected(){ return !!box?.isConnected; },
    addEventListener(ev, f, o){ if (ev === "loadedmetadata" && ready) return f(); (L[ev] ||= []).push(o?.once ? function g(){ L[ev] = L[ev].filter(x => x !== g); f(); } : f); }
  };
  ytLoad().then(YT => { if (!box?.isConnected) return;
    p = new YT.Player(host, {videoId:id, width:"100%", height:"100%", playerVars:{playsinline:1, controls:0, rel:0, modestbranding:1, disablekb:1, iv_load_policy:3, start:Math.floor(t0)},
      events:{onReady(){ ready = true; w.readyState = 4; if (t0) p.seekTo(t0, true); if (rate !== 1) p.setPlaybackRate(rate); if (want === "play") p.playVideo(); emit("loadedmetadata"); },
        onStateChange(e){ if (e.data === 1) { emit("play"); emit("playing"); } else if (e.data === 2 || e.data === 0) emit("pause"); else if (e.data === 3) emit("waiting"); },
        onError(){ toast("Cette vidéo YouTube ne se lit pas ici (retirée, privée ou bloquée en intégration)."); }}}); });
  return w;
}

/* La page démarre sous le lecteur, quelle que soit sa hauteur (largeur de l'écran, barre d'état) */
function vsPad(){ const el = document.getElementById("vstudy"); if (!el || document.body.classList.contains("vs-mini")) return;
  /* mesurée sans animation : en plein rétrécissement ou agrandissement, la hauteur lue serait fausse */
  el.classList.add("vs-now"); const h = el.offsetHeight; if (!document.body.classList.contains("vs-wide")) (vsPad.h ||= {})[innerWidth] = h; document.documentElement.style.setProperty("--vs-h", h + "px"); el.classList.remove("vs-now"); }
/* 2.121 : lire une fiche longtemps. Quand on descend dans le texte, la vidéo se réduit (sans la rangée de réglages) et laisse
   la place à la lecture ; elle reprend sa taille en remontant en haut, ou d'un toucher sur « Agrandir ». */
function vsMiniSync(){
  const sc = document.getElementById("scroller"), b = document.body; if (!sc) return;
  const was = b.classList.contains("vs-mini"), on = b.classList.contains("studying") && !vsWide() && !VS.big && (sc.scrollTop > 140 || was && sc.scrollTop > 90);
  if (sc.scrollTop < 40) VS.big = false;
  if (was !== on) { b.classList.toggle("vs-mini", on); clearTimeout(vsMiniSync.t); vsMiniSync.t = setTimeout(vsAmb, 340); }
}
function vsMiniBind(){ const sc = document.getElementById("scroller"); if (!sc || vsMiniBind.done) return; vsMiniBind.done = 1;
  sc.addEventListener("scroll", () => { if (vsMiniBind.f) return; vsMiniBind.f = requestAnimationFrame(() => { vsMiniBind.f = 0; vsMiniSync(); }); }, {passive:true}); }
addEventListener("resize", vsPad);
function vsSeek(t, play){
  const vd = VS.vd; if (!vd) return;
  const go_ = () => { vd._pend = null; try { vd.currentTime = Math.max(0, t); } catch {} if (play) vd.play().catch(() => {}); vsUi(); };
  if (vd.readyState >= 1) go_(); else vd.addEventListener("loadedmetadata", go_, {once:true});
}
function vsToggle(){ const vd = VS.vd; if (!vd) return; if (vd.paused) { if (!VS.full && (vd.currentTime >= VS.e - .06 || vd.currentTime < VS.s - .3)) vd.currentTime = VS.s; vd.play().catch(() => {}); } else vd.pause(); }
/* 2.128 : une seule recherche d'image à la fois. Pendant qu'une image se cherche, la position suivante attend et seule la
   dernière part : le lecteur ne s'engorge plus quand on glisse sur la barre ou qu'on avance image par image. */
function vsSeekTo(t){
  const vd = VS.vd; if (!vd) return;
  if (VS.kind !== "file") { try { vd.currentTime = t; } catch {} return; }
  if (!vd._sk) { vd._sk = 1; vd.addEventListener("seeked", () => { const x = vd._pend; if (x == null) return; vd._pend = null; try { vd.currentTime = x; } catch {} }); }
  if (vd.seeking) { vd._pend = t; return; }
  vd._pend = null; try { vd.currentTime = t; } catch {}
}
/* la position à montrer : celle du doigt, sinon celle qui se cherche, sinon celle de la vidéo */
const vsNow = () => VS.drag ? VS.dragT : VS.vd?._pend ?? VS.vd?.currentTime ?? 0;
function vsWait(){ clearTimeout(vsWait.t); document.getElementById("vstudy")?.classList.remove("wait"); }
/* 2.129 : le mode ambiance de YouTube. Les bandes noires autour de l'image (vidéo réduite, plein écran, vidéo filmée en hauteur)
   prennent ses couleurs, très floues : une vignette de 32 × 18 points, redessinée 4 fois par seconde en lecture, et seulement s'il y a des bandes. */
function vsAmb(){
  const el = document.getElementById("vstudy"), cv = el?.querySelector("canvas.vs-amb"), vd = VS.vd; if (!cv || !vd || vd.readyState < 2 || !vd.videoWidth) return;
  const W = vd.clientWidth, H = vd.clientHeight, bars = !!(W && H) && Math.abs(W / H - vd.videoWidth / vd.videoHeight) > .03;
  el.classList.toggle("amb", bars); if (!bars) return;
  try { cv.getContext("2d").drawImage(vd, 0, 0, 32, 18); } catch {}
}
/* 2.129 : comme l'enchaînement automatique de YouTube. Boucle coupée, la fin de l'extrait propose la fiche suivante et
   y passe au bout de 5 s (Annuler la garde). On regarde ainsi tout un cours, fiche après fiche, sans toucher le téléphone. */
function vsNextOffer(){
  const r = vsRoute(), el = document.getElementById("vstudy"), j = r ? r.i + 1 : -1;
  if (!r?.v || !el || VS.full || VS.sl != null || j >= r.v.ch.length || VS.nxNo === VS.key || el.querySelector(".vs-next")) return;
  const d = document.createElement("div"); d.className = "vs-next";
  d.innerHTML = `<button class="vs-nx-go" data-act="vs-next-go" aria-label="Fiche suivante maintenant"><svg class="vs-nx-r" viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="21"/></svg>${I.play}</button>
    <div class="vs-nx-t"><small>Fiche suivante</small><b>${esc(r.v.ch[j].n)}</b><button class="vs-nx-no" data-act="vs-next-no">Annuler</button></div>`;
  el.querySelector(".vs-media").appendChild(d); VS.nx = {id:r.v.id, j};
  clearTimeout(vsNextOffer.t); vsNextOffer.t = setTimeout(vsNextGo, 5000);
}
function vsNextGo(){ const n = VS.nx; vsNextHide(); const r = vsRoute(); if (n && r?.v?.id === n.id && r.i === n.j - 1) go("ecole", `fiche:${n.id}:${n.j}`); }
function vsNextHide(){ clearTimeout(vsNextOffer.t); VS.nx = null; document.querySelector("#vstudy .vs-next")?.remove(); }
/* 2.129 : l'écran verrouillé, le centre de contrôle, les AirPods et les touches multimédia du clavier : le titre de la fiche
   et du cours, lecture et pause, 5 s en arrière ou en avant, fiche précédente ou suivante */
const VS_MS = ["play", "pause", "seekbackward", "seekforward", "previoustrack", "nexttrack", "seekto"];
function vsMeta(v, i){
  const ms = navigator.mediaSession; if (!ms) return;
  try { if (window.MediaMetadata) { const art = vThumb(v); ms.metadata = new MediaMetadata({title:v.ch[i].n, artist:v.a || "Tako", album:v.n, ...(art ? {artwork:[{src:art, sizes:"320x180", type:"image/jpeg"}]} : {})}); } } catch {}
  if (vsMeta.on) return; vsMeta.on = true;
  const fiche = d => { if (VS.dv) { if (d > 0) dvAct("dv-go"); return; } const r = vsRoute(), j = r ? r.i + d : -1; if (r?.v && j >= 0 && j < r.v.ch.length) go("ecole", `fiche:${r.v.id}:${j}`); };
  const H = {play:() => VS.vd?.play().catch(() => {}), pause:() => VS.vd?.pause(), seekbackward:() => vsJump(-5, -1), seekforward:() => vsJump(5, 1),
    previoustrack:() => fiche(-1), nexttrack:() => fiche(1), seekto:d => { if (VS.vd && Number.isFinite(d?.seekTime)) vsSeekTo(d.seekTime); }};
  VS_MS.forEach(a => { try { ms.setActionHandler(a, H[a]); } catch {} });
}
function vsMetaOff(){ const ms = navigator.mediaSession; if (!ms || !vsMeta.on) return; vsMeta.on = false; VS_MS.forEach(a => { try { ms.setActionHandler(a, null); } catch {} }); try { ms.metadata = null; } catch {} }
/* La fin de l'extrait est surveillée à chaque image affichée : timeupdate ne passe que 4 fois par seconde, la boucle déborderait.
   2.128 : à l'arrêt, rien ne se redessine tant que rien ne bouge (des heures d'étude sans chauffer le téléphone). */
function vsTick(){
  const vd = VS.vd; if (!vd || !vd.isConnected) return;
  /* YouTube donne encore l'ancienne position juste après une recherche : la coupe attend d'avoir vu l'élan */
  if (VS.dv && !VS.arm && !vd.paused && vd.currentTime >= VS.s - 1.5 && vd.currentTime < VS.e - .3) VS.arm = true;
  if (!VS.drag && !vd.paused && !VS.full && vd.currentTime >= VS.e - .04 && (!VS.dv || VS.arm)) { if (VS.dv && state.dv?.ph !== "a") dvCut(); /* YouTube met un instant à s'arrêter : à la coupe, on ne relance rien */ else if (VS.loop || VS.dv) { vd.currentTime = VS.s; VS.loops++; vsDip(); } else { vd.pause(); vd.currentTime = VS.e - .05; vsNextOffer(); } }
  if (VS.kind === "file" && !vd.paused) { const now = performance.now(); if (now - (VS.ambAt || 0) > 250) { VS.ambAt = now; vsAmb(); } }
  const t = vsNow(); if (!vd.paused || VS.drag || t !== VS.lastT) { VS.lastT = t; vsDraw(); }
  requestAnimationFrame(vsTick);
}
function vsDip(){ const el = document.getElementById("vstudy"); if (!el || calm()) return; el.classList.remove("dip"); void el.offsetWidth; el.classList.add("dip"); clearTimeout(vsDip.t); vsDip.t = setTimeout(() => el.classList.remove("dip"), 400); }
/* La barre : l'extrait (ou la vidéo entière en mode « Entière »), avec un curseur qu'on fait glisser au doigt */
const vsRange = () => VS.full ? [0, VS.vd?.duration || VS.e] : [VS.s, VS.e];
function vsDraw(){
  const el = document.getElementById("vstudy"), vd = VS.vd; if (!el || !vd) return;
  const [a, b] = vsRange(), t = vsNow(), f = clamp((t - a) / Math.max(.1, b - a), 0, 1);
  if (el._f !== f) { el._f = f; el.style.setProperty("--f", f); }
  const tx = mmss(Math.floor(t)); if (el._t !== tx) { el._t = tx; el.querySelector(".vs-t").textContent = tx; el.querySelector(".vs-scrub")?.setAttribute("aria-valuetext", tx); }
  fkStepSync(t);
  if (VS.drag) vsTipDraw(el, t, f);
}
/* 2.128 : la bulle au-dessus du doigt. Le temps (au dixième en mode précis), l'étape où l'on tombe, et elle reste dans l'écran. */
const VS_FIN = {.5:"½", .25:"¼", .1:"⅒"};
function vsTipDraw(el, t, f){
  const tp = el.querySelector(".vs-tip"); if (!tp) return;
  const r = vsRoute(), S = r?.v && !r.dv ? drSteps(r.v.ch[r.i]) : [], st = FK.step >= 0 ? S[FK.step] : null, fine = VS.fine || 1;
  const tm = fine < 1 ? `${mmss(Math.floor(t))},${Math.floor(t * 10) % 10}` : mmss(Math.floor(t));
  const sub = fine < 1 ? `Précis ×${VS_FIN[fine]}` : VS.tipHint && performance.now() - VS.dragAt < 1800 ? "Monte le doigt : plus précis" : st ? `${FK.step + 1}. ${st[0]}` : "";
  const h = `<b>${tm}</b>${sub ? `<small>${esc(sub)}</small>` : ""}`;
  if (tp._h !== h) { tp._h = h; tp.innerHTML = h; tp._w = tp.offsetWidth; }
  const W = VS.trW || 0, w = tp._w || 0; if (!W) return;
  tp.style.left = clamp(f * W, w / 2 + 4, Math.max(w / 2 + 4, W - w / 2 - 4)) + "px";
}
/* 2.128 : glisser sur la barre. Le doigt pose le curseur où il est ; en montant le doigt au-dessus de la barre, le curseur
   avance deux, quatre puis dix fois moins vite (comme sur l'iPhone) pour tomber sur l'image exacte. Près d'un repère
   d'étape, le curseur s'y pose de lui-même. */
function vsScrubBind(sc){
  if (!sc) return; let was = false, last = 0, ax = 0, a0 = 0, y0 = 0, tks = [];
  const pos = ev => { const r = sc.getBoundingClientRect(), [a, b] = vsRange(); return a + clamp((ev.clientX - r.left) / Math.max(1, r.width), 0, 1) * (b - a); };
  const snap = t => { const [a, b] = vsRange(), px = 9 / Math.max(1, VS.trW) * (b - a); let sn = -1, best = px;
    if (VS.fine === 1) tks.forEach(([n, s]) => { const d = Math.abs(t - s); if (d < best) { best = d; sn = n; } });
    if (sn !== VS.snap) { VS.snap = sn; sc.querySelectorAll(".vs-tk").forEach(x => x.classList.toggle("on", +x.dataset.n === sn)); if (sn >= 0 && navigator.vibrate) try { navigator.vibrate(6); } catch {} }
    return sn >= 0 ? tks.find(z => z[0] === sn)[1] : t; };
  const at = ev => { const [a, b] = vsRange(), up = Math.max(0, y0 - ev.clientY), fine = up < 60 ? 1 : up < 120 ? .5 : up < 180 ? .25 : .1;
    if (fine !== VS.fine) { VS.fine = fine; ax = ev.clientX; a0 = VS.dragT; }
    return snap(clamp(a0 + (ev.clientX - ax) / Math.max(1, VS.trW) * (b - a) * fine, a, b)); };
  /* une vidéo du téléphone suit le doigt image par image ; YouTube, lui, ne supporte qu'une recherche tous les 90 ms */
  const seek = fin => { if (VS.kind === "file") return vsSeekTo(VS.dragT); const now = performance.now(); if (fin || now - last > 90) { last = now; try { VS.vd.currentTime = VS.dragT; } catch {} } };
  sc.addEventListener("pointerdown", ev => { if (!VS.vd) return; ev.preventDefault(); try { sc.setPointerCapture(ev.pointerId); } catch {}
    const r = vsRoute(), [a, b] = vsRange(); tks = (r?.v && !r.dv ? drSteps(r.v.ch[r.i]) : []).map(([, t], n) => [n, +t]).filter(([, t]) => Number.isFinite(t) && t > a + .3 && t < b);
    Object.assign(VS, {drag:true, fine:1, snap:-1, dragAt:performance.now(), trW:sc.querySelector(".vs-track")?.offsetWidth || sc.offsetWidth, tipHint:typeof hintOnce === "function" && hintOnce("vsfin")});
    vsNextHide(); sc.classList.add("on"); was = !VS.vd.paused; VS.vd.pause(); y0 = ev.clientY; ax = ev.clientX; VS.dragT = a0 = snap(pos(ev)); last = 0; seek(true); vsDraw(); });
  sc.addEventListener("pointermove", ev => { if (!VS.drag) return; VS.dragT = at(ev); seek(); vsDraw(); });
  const up = () => { if (!VS.drag) return; seek(true); VS.drag = false; VS.fine = 1; VS.snap = -1; sc.classList.remove("on"); sc.querySelectorAll(".vs-tk.on").forEach(x => x.classList.remove("on"));
    if (was) VS.vd.play().catch(() => {}); vsUi(); };
  sc.addEventListener("pointerup", up); sc.addEventListener("pointercancel", up);
  sc.addEventListener("keydown", ev => { if (!VS.vd || !["ArrowLeft", "ArrowRight"].includes(ev.key)) return; ev.preventDefault(); ev.stopPropagation(); vsJump(ev.key === "ArrowLeft" ? -5 : 5, ev.key === "ArrowLeft" ? -1 : 1); });
}
/* En paysage : la vidéo seule, ou la fiche à côté */
/* 2.130 : le plein écran montre la vidéo seule, comme YouTube. « Fiche » l'affiche à côté, le temps de ce plein écran. */
const vsSolo = () => !VS.side;
/* Sur la vidéo (comme YouTube) : un toucher montre ou cache les commandes ; deux touchers à gauche ou à droite = 5 s en arrière ou en avant */
function vsTapBind(tp){
  if (!tp) return; let last = 0, side = 0, tm = null, hold = null, hx = 0, hy = 0, run = null;
  /* 2.127 : garder le doigt sur la vidéo la passe au ralenti (0,5×) tant qu'on appuie ; elle reprend sa vitesse en lâchant */
  const holdEnd = () => { clearTimeout(hold); hold = null; if (!VS.hold) return; const h = VS.hold; VS.hold = null; try { VS.vd.playbackRate = h.r; } catch {} document.getElementById("vstudy")?.classList.remove("slow"); vsUi(); return true; };
  tp.addEventListener("pointerdown", ev => { if (!VS.vd || ev.pointerType === "mouse") return; hx = ev.clientX; hy = ev.clientY; clearTimeout(hold);
    hold = setTimeout(() => { hold = null; if (VS.swiped || !VS.vd) return; VS.hold = {r:VS.vd.playbackRate}; try { VS.vd.playbackRate = .5; } catch {} if (VS.vd.paused) VS.vd.play().catch(() => {}); document.getElementById("vstudy")?.classList.add("slow"); }, 420); });
  tp.addEventListener("pointermove", ev => { if (hold && Math.hypot(ev.clientX - hx, ev.clientY - hy) > 10) { clearTimeout(hold); hold = null; } });
  tp.addEventListener("pointercancel", holdEnd); tp.addEventListener("contextmenu", ev => ev.preventDefault());
  /* 2.128 : les commandes apparaissent dès le premier toucher (avant, elles attendaient 0,3 s de voir si un deuxième venait).
     Après un double toucher, chaque toucher du même côté ajoute 5 s, comme sur YouTube : 10 s, 15 s… */
  tp.addEventListener("pointerup", ev => { if (holdEnd()) { last = 0; return; } if (!VS.vd || ev.pointerType === "mouse" && ev.button) return; vsMotionAsk();
    if (VS.swiped) { VS.swiped = false; return; }
    if (VS.dv && state.dv?.ph === "cut") { last = 0; dvReplay(); return; }
    const r = tp.getBoundingClientRect(), sd = (ev.clientX - r.left) < r.width / 2 ? -1 : 1, now = performance.now();
    if (run && now - run.at < 700) { if (sd !== run.sd) run = {sd, n:0}; run.n++; run.at = now; clearTimeout(tm); tm = null; last = 0; vsJump(sd * 5, sd, run.n); vsShowUi(); return; }
    if (now - last < 300 && sd === side) { clearTimeout(tm); tm = null; last = 0; run = {sd, n:1, at:now}; vsJump(sd * 5, sd, 1); vsShowUi(); return; }
    run = null; last = now; side = sd; clearTimeout(tm);
    /* les boutons qui viennent d'apparaître ne prennent pas le deuxième toucher d'un double toucher */
    const el = document.getElementById("vstudy"); if (!el?.classList.contains("ui")) { vsShowUi(); el?.classList.add("ui-new"); clearTimeout(vsTapBind.t); vsTapBind.t = setTimeout(() => el?.classList.remove("ui-new"), 320); return; }
    tm = setTimeout(() => { tm = null; if (!VS.vd.paused) vsHideUi(); else vsShowUi(); }, 300); });
}
/* 2.65 : comme YouTube, glisser la vidéo vers le bas la quitte (retour à la liste du cours) ; en plein écran, ça sort du plein écran.
   La vidéo suit le doigt ; lâchée trop tôt, elle reprend sa place. */
function vsSwipeBind(el){
  const md = el.querySelector(".vs-media"); if (!md) return; let y0 = 0, x0 = 0, t0 = 0, dy = 0, on = false, off = false, hz = 0, upd = 0;
  md.addEventListener("touchstart", ev => { const t = ev.touches[0]; off = ev.touches.length > 1 || !!ev.target.closest(".vs-scrub,.vstudy.ui .vs-o,.vs-next");
    y0 = t.clientY; x0 = t.clientX; t0 = performance.now(); dy = 0; on = false; hz = 0; upd = 0; }, {passive:true});
  /* 2.128 : glisser de côté, la vidéo suit le doigt (freinée au bout du cours), puis part et la suivante arrive du bon côté */
  const nb = dx => { const r = vsRoute(), j = r?.v ? r.i + (dx < 0 ? 1 : -1) : -1; return r?.v && j >= 0 && j < r.v.ch.length ? {r, j} : null; };
  const follow = dx => { const ok = nb(dx), x = ok ? dx * .5 : dx * .14, sw = el.querySelector(".vs-swp");
    md.style.transform = `translate3d(${x}px,0,0)`; md.style.opacity = String(Math.max(.5, 1 - Math.abs(x) / 420));
    if (sw) { sw.textContent = !ok ? (dx < 0 ? "Dernière fiche du cours" : "Première fiche du cours") : dx < 0 ? "Fiche suivante ›" : "‹ Fiche précédente"; sw.classList.toggle("on", Math.abs(dx) > 70); } };
  md.addEventListener("touchmove", ev => { if (off) return; const t = ev.touches[0], d = t.clientY - y0, dx = t.clientX - x0;
    if (hz) { hz = dx; ev.preventDefault(); follow(dx); return; }
    /* 2.129 : glisser vers le haut met en plein écran, comme sur YouTube ; la vidéo monte un peu sous le doigt */
    if (upd) { upd = Math.min(-1, d); ev.preventDefault(); el.style.transform = `translateY(${Math.max(-26, upd * .25)}px)`; return; }
    if (!on) { if (d > 12 && d > Math.abs(dx) * 1.4) { on = true; VS.swiped = true; el.style.transition = "none"; }
      else { if (!VS.dv && Math.abs(dx) > 12 && Math.abs(dx) > Math.abs(d) * 1.4 && !document.body.classList.contains("vs-wide")) { hz = dx; VS.swiped = true; md.style.transition = "none"; ev.preventDefault(); follow(dx); return; }
        if (d < -12 && -d > Math.abs(dx) * 1.4 && !document.body.classList.contains("vs-wide")) { upd = d; VS.swiped = true; el.style.transition = "none"; ev.preventDefault(); return; }
        if (Math.abs(dx) > 12 || d < -12) off = true; return; } }
    ev.preventDefault(); dy = Math.max(0, d - 12);
    el.style.transform = `translateY(${dy}px) scale(${Math.max(.82, 1 - dy / 1600)})`; el.style.opacity = Math.max(.35, 1 - dy / 600); }, {passive:false});
  const back = ms => { md.style.transition = `transform ${ms}ms cubic-bezier(.2,.8,.2,1),opacity ${ms}ms`; md.style.transform = ""; md.style.opacity = ""; setTimeout(() => { md.style.transition = ""; }, ms + 20); };
  const end = () => { if (upd) { const u = upd; upd = 0; el.style.transition = "transform .2s ease-out"; el.style.transform = ""; setTimeout(() => { el.style.transition = ""; VS.swiped = false; }, 220);
      if (u < -60) vsAct("vs-rot"); return; }
    if (hz) { const d = hz, sw = el.querySelector(".vs-swp"), ok = Math.abs(d) > 70 && nb(d); hz = 0; sw?.classList.remove("on"); setTimeout(() => { VS.swiped = false; }, 400);
      if (!ok || calm()) { back(220); if (ok) go("ecole", `fiche:${ok.r.v.id}:${ok.j}`); return; }
      const s = d < 0 ? -1 : 1; md.style.transition = "transform .14s ease-in,opacity .14s ease-in"; md.style.transform = `translate3d(${s * 40}%,0,0)`; md.style.opacity = "0";
      setTimeout(() => { go("ecole", `fiche:${ok.r.v.id}:${ok.j}`); md.style.transition = "none"; md.style.transform = `translate3d(${-s * 30}%,0,0)`; void md.offsetWidth; back(260); }, 140);
      return; }
    if (!on) return; on = false; const fast = dy / Math.max(1, performance.now() - t0) > .55;
    if (dy > 110 || fast && dy > 40) {
      if (document.body.classList.contains("vs-wide")) { el.style.cssText = ""; vsAct("vs-rot"); return; }
      el.style.transition = "transform .18s ease-in,opacity .18s ease-in"; el.style.transform = `translateY(${innerHeight * .6}px) scale(.8)`; el.style.opacity = "0";
      setTimeout(() => { const b = document.querySelector("#view .back"); if (b) b.click(); else vsClose(); }, 170);
    } else { el.style.transition = "transform .2s ease-out,opacity .2s ease-out"; el.style.transform = ""; el.style.opacity = "";
      setTimeout(() => { el.style.transition = ""; }, 220); }
    setTimeout(() => { VS.swiped = false; }, 400); };
  md.addEventListener("touchend", end); md.addEventListener("touchcancel", end);
}
/* Les commandes restent visibles à l'arrêt ; en lecture, elles se cachent 3 s après le dernier geste */
function vsShowUi(){ const el = document.getElementById("vstudy"); if (!el) return; el.classList.add("ui"); clearTimeout(vsShowUi.t);
  vsShowUi.t = setTimeout(() => { if (VS.vd && !VS.vd.paused && !VS.drag) vsHideUi(); }, 3000); }
function vsHideUi(){ document.getElementById("vstudy")?.classList.remove("ui"); }
function vsJump(d, sd, n = 1){
  const vd = VS.vd; if (!vd) return; const [a, b] = vsRange();
  vsSeekTo(clamp((vd._pend ?? vd.currentTime) + d, a, Math.max(a, b - .05)));
  const el = document.getElementById("vstudy"), bub = el?.querySelector(`.vs-bub.${sd < 0 ? "l" : "r"}`);
  if (bub) { const tx = bub.querySelector("b"); if (tx) tx.textContent = `${Math.abs(d) * n} s`; bub.classList.remove("on"); void bub.offsetWidth; bub.classList.add("on"); }
  vsDraw();
}
/* Image par image : un toucher avance (ou recule) d'une image ; le doigt gardé dessus les fait défiler, lentement */
function vsFrame(d){ const vd = VS.vd; if (!vd) return; vd.pause(); const [x, y] = vsRange(); vsSeekTo(clamp((vd._pend ?? vd.currentTime) + d / 30, x, y)); vsDraw(); }
function vsFrBind(el){
  el.querySelectorAll(".vs-fr").forEach(bt => { let t1 = null, t2 = null;
    const stop = () => { if (t2) VS.frEat = Date.now(); clearTimeout(t1); clearInterval(t2); t1 = t2 = null; };
    bt.addEventListener("pointerdown", () => { stop(); t1 = setTimeout(() => { VS.frEat = Infinity; vsFrame(+bt.dataset.v); t2 = setInterval(() => vsFrame(+bt.dataset.v), 90); }, 380); });
    ["pointerup", "pointercancel", "pointerleave"].forEach(e => bt.addEventListener(e, stop));
    bt.addEventListener("contextmenu", ev => ev.preventDefault()); });
}
/* Grand format : téléphone tenu en paysage, ou paysage dessiné par l'app */
function vsWide(){ const b = document.body, w = b.classList.contains("studying") && (b.classList.contains("vs-fake") || matchMedia("(orientation:landscape) and (max-height:560px)").matches);
  if (!w && VS.side) { VS.side = false; b.classList.add("vs-solo"); } b.classList.toggle("vs-wide", w); return w; }
addEventListener("resize", () => { vsWide(); vsUi(); });
/* Pencher le téléphone : le capteur de mouvement passe en paysage (même rotation verrouillée), et revient en portrait.
   iOS demande l'autorisation une fois, au premier toucher sur le lecteur. Sans autorisation, le bouton plein écran suffit. */
const VSM = {on:false, sign:0, st:"p", since:0};
function vsMotionAsk(){
  const D = window.DeviceMotionEvent; if (!D || VSM.asked) return; VSM.asked = true;
  let st = ""; try { st = localStorage.getItem("kuzushi.motion") || ""; } catch {}
  if (st === "non") return;
  if (typeof D.requestPermission === "function" && st !== "oui") D.requestPermission().then(r => { try { localStorage.setItem("kuzushi.motion", r === "granted" ? "oui" : "non"); } catch {} if (r === "granted") vsMotionOn(); }).catch(() => {});
  else vsMotionOn();
}
function vsMotionOn(){ if (VSM.on) return; VSM.on = true; addEventListener("devicemotion", vsMotion); }
function vsMotion(e){
  const g = e.accelerationIncludingGravity; if (!g || g.x == null || !document.body.classList.contains("studying")) return;
  const x = g.x, y = g.y, now = performance.now();
  /* Le signe dépend du système : on l'apprend quand le téléphone est tenu droit en portrait */
  if (Math.abs(y) > 7.5 && Math.abs(x) < 3) VSM.sign = Math.sign(y);
  if (!VSM.sign) return;
  const want = Math.abs(x) > 7 && Math.abs(y) < 4 ? (x * VSM.sign > 0 ? "l1" : "l2") : Math.abs(y) > 7 && Math.abs(x) < 4 ? "p" : VSM.st;
  if (want !== VSM.st) { VSM.st = want; VSM.since = now; return; }
  if (now - VSM.since < 450 || VSM.done === want) return; VSM.done = want;
  const portraitNow = innerWidth < innerHeight && !document.body.classList.contains("vs-fake");
  if (want !== "p") { if (!VS.land && portraitNow || VS.land && VS.landDir !== (want === "l1" ? 1 : -1)) { VS.land = true; VS.landBy = "tilt"; VS.landDir = want === "l1" ? 1 : -1; if (typeof nOrient === "function") nOrient(); vsUi(); } VSM.sawLand = true; }
  else { if (VS.land && (VS.landBy === "tilt" || VSM.sawLand)) { VS.land = false; VSM.sawLand = false; if (typeof nOrient === "function") nOrient(); vsUi(); } if (VS.forceP) { VS.forceP = false; if (typeof nOrient === "function") nOrient(); } }
}
function vsUi(){
  const el = document.getElementById("vstudy"), vd = VS.vd; if (!el || !vd) return;
  el.classList.toggle("paused", !!vd.paused); el.classList.toggle("mir", VS.mir); if (vd.paused) { el.classList.add("ui"); clearTimeout(vsShowUi.t); }
  const wide = vsWide(), fs = el.querySelector(".vs-rot"); if (fs) { fs.innerHTML = VS.land || wide ? I_FSX : I_FS; fs.setAttribute("aria-label", VS.land || wide ? "Quitter le plein écran" : "Plein écran"); fs.dataset.on = VS.land ? "1" : ""; }
  el.querySelector('[data-act="vs-mir"]')?.setAttribute("aria-pressed", VS.mir);
  const pp = el.querySelector(".vs-pp"); pp.innerHTML = vd.paused ? I.play : I.pause; pp.setAttribute("aria-label", vd.paused ? "Lecture" : "Pause");
  el.querySelector('[data-act="vs-loop"]').setAttribute("aria-pressed", VS.loop);
  el.querySelector('[data-act="vs-full"]').setAttribute("aria-pressed", VS.full);
  el.querySelector('[data-act="vs-side"]')?.setAttribute("aria-pressed", !vsSolo());
  el.querySelector('.vs-rt').textContent = String(vd.playbackRate).replace(".", ",") + "×";
  { const sg = VS.dv ? "Devine la suite" : VS.full ? "Vidéo entière" : VS.sl != null ? `Étape ${VS.sl + 1} en boucle` : `Extrait ${mmss(VS.s)} à ${mmss(VS.e)}`, rt = wide ? vsRoute() : null;
    /* 2.129 : en plein écran, la fiche n'est plus sous les yeux : son nom s'affiche en haut, comme le titre sur YouTube */
    el.querySelector(".vs-seg").textContent = rt?.v ? `${rt.v.ch[rt.i].n} · ${sg}` : sg; }
  document.querySelectorAll(".fk-stepl > li").forEach((li, n) => { const on = VS.sl === n; li.classList.toggle("loop", on); li.querySelector(".fk-sloop")?.setAttribute("aria-pressed", on); });
  const [ra, rb] = vsRange(); el.querySelector(".vs-dur").textContent = " / " + mmss(Math.floor(rb));
  vsDraw(); vsAmb();
}
function vsAct(a, v){
  const vd = VS.vd; if (!vd) return false; if (a.startsWith("vs-")) vsShowUi();
  if (a === "vs-big") { VS.big = true; document.body.classList.remove("vs-mini"); return true; }
  if (a === "vs-next-go") { vsNextGo(); return true; }
  if (a === "vs-next-no") { VS.nxNo = VS.key; vsNextHide(); return true; }
  if (a === "vs-play") vsToggle();
  else if (a === "vs-restart") vsSeek(VS.full ? 0 : VS.s, true);
  else if (a === "vs-loop") { VS.loop = !VS.loop; vsNextHide(); }
  else if (a === "vs-full") { VS.full = !VS.full; setTimeout(vsTicks); if (!VS.full && (vd.currentTime < VS.s || vd.currentTime > VS.e)) vsSeek(VS.s, !vd.paused); }
  else if (a === "vs-rate") { const R = [1, .75, .5, 1.25, 1.5, 2], i = R.indexOf(vd.playbackRate); vd.playbackRate = R[(i + 1) % R.length]; try { localStorage.setItem("kuzushi.vsrate", String(vd.playbackRate)); } catch {} }
  else if (a === "vs-cap") capTake();
  else if (a === "vs-mir") VS.mir = !VS.mir;
  else if (a === "vs-fr") { if (Date.now() - (VS.frEat || 0) < 400) return true; vsFrame(+v || 1); }
  else if (a === "vs-pip") { try { if (typeof vd.webkitSetPresentationMode === "function") vd.webkitSetPresentationMode(vd.webkitPresentationMode === "picture-in-picture" ? "inline" : "picture-in-picture"); else if (document.pictureInPictureElement) document.exitPictureInPicture(); else vd.requestPictureInPicture().catch(() => toast("La petite fenêtre n'est pas possible ici.")); } catch { toast("La petite fenêtre n'est pas possible ici."); } }
  else if (a === "vs-rot") { const B_ = document.body, wide = B_.classList.contains("vs-wide"); vsMotionAsk(); VSM.sawLand = false;
    /* Plein écran = paysage. Le quitter alors que le téléphone est tenu en paysage (app 1.3) remet le portrait jusqu'à ce qu'on le redresse, comme YouTube */
    if (VS.land || wide) { VS.land = false; VS.forceP = wide && !B_.classList.contains("vs-fake") && B_.classList.contains("can-rotate"); if (document.fullscreenElement) document.exitFullscreen?.().catch(() => {}); VS.fsPc = false; }
    else { VS.land = true; VS.landBy = "btn"; VS.landDir ||= 1; VS.forceP = false;
      /* 2.129 : sur PC, le plein écran prend tout l'écran (comme la touche F de YouTube), pas seulement la fenêtre */
      if (typeof PC === "function" && PC() && document.fullscreenEnabled && !document.fullscreenElement) { VS.fsPc = true; document.documentElement.requestFullscreen?.().catch(() => { VS.fsPc = false; }); } }
    if (typeof nOrient === "function") nOrient(); }
  else if (a === "vs-side") { VS.side = !VS.side; document.body.classList.toggle("vs-solo", vsSolo()); }
  else return false;
  vsUi(); return true;
}
document.addEventListener("fullscreenchange", () => { if (document.fullscreenElement || !VS.fsPc) return; VS.fsPc = false; if (VS.land) { VS.land = false; if (typeof nOrient === "function") nOrient(); vsUi(); } });
/* 2.126 : les étapes de la fiche marquées sur la barre de lecture */
function vsTicks(){
  const el = document.getElementById("vstudy"), tr = el?.querySelector(".vs-track"), r = vsRoute(); if (!tr) return;
  tr.querySelectorAll(".vs-tk").forEach(x => x.remove()); if (!r?.v || r.dv || VS.sl != null) return;
  const [a, b] = vsRange(), S = drSteps(r.v.ch[r.i]);
  S.forEach(([, t], n) => { t = +t; if (!Number.isFinite(t) || t <= a + .3 || t >= b) return; const i = document.createElement("i"); i.className = "vs-tk"; i.dataset.n = n; i.style.left = ((t - a) / Math.max(.1, b - a) * 100) + "%"; tr.appendChild(i); });
}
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
const capUrl = {}, capTried = {};
/* 2.68.1 : une seule image par cours, la miniature de la vidéo (YouTube), ou à défaut la première image gardée sur le
   téléphone. Plus d'image par fiche : on regarde la vidéo, et c'est autant de travail en moins (GitHub et téléphone). */
function vThumb(v){ if (!v) return ""; if (v.yt) return `https://i.ytimg.com/vi/${encodeURIComponent(v.yt)}/mqdefault.jpg`; return v.ch.map((c, i) => capUrl[fkey(v, i)]).find(Boolean) || ""; }
async function capLoad(v){
  if (typeof ghIllus === "function") ghIllus(v);
  if (capTried[v.id]) return capAutoRun(v); capTried[v.id] = true; let n = 0;
  for (let i = 0; i < v.ch.length; i++) { const k = fkey(v, i); try { const b = await VDB.get(k, "cap"); if (b) { capUrl[k] = URL.createObjectURL(b); n++; } } catch {} }
  if (n && (state.sub || "").includes(v.id)) render();
  capAutoRun(v);
}
/* Une image par fiche, tirée automatiquement de la vidéo du téléphone : au premier détail de la fiche (le geste montré),
   sinon 3 s après son début. Lecteur caché et muet : iOS ne décode une image qu'après un premier « play ».
   Une image noire ou unie (vidéo pas encore décodée) est refusée et retentée à la prochaine ouverture. */
const capBusy = {}, capRan = {};
const once = (el, ev, ms = 5000) => new Promise(ok => { const t = setTimeout(() => ok(false), ms); el.addEventListener(ev, () => { clearTimeout(t); ok(true); }, {once:true}); });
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
async function capTake(){
  const vd = VS.vd, k = VS.key; if (!vd || !k || !vd.videoWidth) return toast("Lance l'extrait d'abord.");
  try { const b = await capDraw(vd); if (!b) return toast("Image vide : laisse la vidéo avancer une seconde, puis réessaie.");
    await VDB.put(k, b, "cap"); if (capUrl[k]) URL.revokeObjectURL(capUrl[k]); capUrl[k] = URL.createObjectURL(b); render(); toast("Image gardée : elle illustre la fiche dans la liste et en révision."); }
  catch { toast("Impossible de prendre l'image ici."); }
}

/* ---------- Réglage de l'extrait ---------- */
function segSheet(){
  const r = vsRoute(); if (!r) return; const [s, e] = vsBounds(r.v, r.i), k = fkey(r.v, r.i), mod = !!(P().vseg || {})[k];
  const row = (n, l, t) => `<div class="fk-dim"><span><b>${l}</b><small>${mmss(t)}</small></span><div class="seg">${[-5, -1, 1, 5].map(d => `<button data-act="seg-adj" data-v="${n}" data-d="${d}">${d > 0 ? "+" : "−"}${Math.abs(d)} s</button>`).join("")}</div></div>`;
  openSheet(`<h2>Ajuster l'extrait</h2><p class="small">La boucle va de ${mmss(s)} à ${mmss(e)}. Règle-la au plus près du geste.</p>${row(0, "Début", s)}${row(1, "Fin", e)}
    ${mod ? `<button class="btn block line" style="margin-top:12px" data-act="seg-reset">Revenir aux temps de la fiche</button>` : ""}`);
}
function segAdj(n, d){
  const r = vsRoute(); if (!r) return; const k = fkey(r.v, r.i), b = vsBounds(r.v, r.i);
  b[n] = clamp(b[n] + d, 0, r.v.dur); if (b[1] - b[0] < 2) return toast("L'extrait doit durer au moins 2 s.");
  (P().vseg ||= {})[k] = b; persist(); Object.assign(VS, {s:b[0], e:b[1]}); if (VS.vd && !VS.full) vsSeek(n ? Math.max(b[0], b[1] - 3) : b[0], true); segSheet(); vsUi();
}

/* Dans « Mes techniques » : les fiches des vidéos déjà travaillées, avec leur statut, à un tap de leur extrait. */
function vkWorked(){
  if (typeof vSync === "function") vSync();
  const L = VIDEOS.flatMap(v => v.ch.map((c, i) => ({v, c, i, k:fkey(v, i)}))).filter(z => vkStatus(z.k) !== "apprendre" || vk(z.k).fav);
  if (!L.length) return "";
  return `<section class="sec"><h2>Fiches des vidéos</h2><div class="list">${L.map(({v, c, i, k}) => { const st = vkStatus(k);
    return `<button class="li" data-act="go" data-tab="ecole" data-sub="fiche:${v.id}:${i}"><span class="ic" style="--k:${VST[st][1]}">${I.play}</span><span><b>${esc(c.n)}</b><span>${VST[st][0]} · ${esc(v.n)}</span></span><span class="chev">${I.chev}</span></button>`; }).join("")}</div></section>`;
}

/* Historique de la fiche : changements de statut et révisions, du plus récent au plus ancien */
function fkHist(x){
  const G = ["difficile", "moyen", "facile"], L = [...(x.h || []).map(([d, st]) => [d, `Statut : ${VST[st]?.[0].toLowerCase() || st}`]), ...(x.rl || []).map(([d, g]) => [d, `Révision : ${G[g]}`])].sort((a, b) => a[0] < b[0] ? 1 : -1);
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
  const a = v.ch[i].t, b = v.ch[i + 1]?.t ?? v.dur, L = [...raw.rap.lignes.filter(x => x.s >= a - 1 && x.s < b).map(x => [x.s, `<b>${esc(x.fr || x.dit)}</b>${x.st === "no" ? ` <em class="src warn">entendu autrement à la réécoute</em>` : x.st === "na" ? ` <em class="src">non recoupé</em>` : ""}${x.fr && x.fr !== x.dit ? `<small>${esc(x.dit)}</small>` : ""}`]),
    ...raw.rap.vu.filter(x => x.s >= a - 1 && x.s < b).map(x => [x.s, `<em class="src">vu</em> ${esc(x.texte)}`])].sort((p, q) => p[0] - q[0]);
  openSheet(`<h2>La source</h2><p class="small">${esc(v.ch[i].n)} · ${mmss(a)} à ${mmss(b)}. Ce que dit l'instructeur, mot à mot, et ce que montrent les images.</p>
    <ul class="src-l">${L.map(([s_, h]) => `<li><button class="linkbtn" data-act="fk-at" data-k="${esc(id)}" data-v="${s_}">${mmss(s_)}</button><span>${h}</span></li>`).join("") || "<li>Rien dans la source pour ce passage.</li>"}</ul>`);
}
