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
/* 2.136 : l'image d'un cours (affiche, couverture). Dessous, une couverture dessinée : jamais de case vide, même hors ligne */
const cvSrc = v => v.yt ? `https://i.ytimg.com/vi/${encodeURIComponent(v.yt)}/hqdefault.jpg` : vThumb(v);
function cvImg(v, big){ const s = cvSrc(v), yt = v.yt && /^https/.test(s);
  return vCover(v) + (s ? `<img${/hqdefault/.test(s) ? ` class="cv-hq"` : ""} src="${s}" alt=""${yt ? ` crossorigin="anonymous"` : ""} onerror="this.remove()">` : "") + (big && yt ? `<img class="cv-max" src="https://i.ytimg.com/vi/${encodeURIComponent(v.yt)}/maxresdefault.jpg" alt="" crossorigin="anonymous" onload="this.naturalWidth > 200 ? this.classList.add('on') : this.remove()" onerror="this.remove()">` : ""); }
const cvProg = v => { const ks = v.ch.map((c, i) => fkey(v, i)); return {n:ks.length, seen:ks.filter(k => vkStatus(k) !== "apprendre").length, m:ks.filter(k => vkStatus(k) === "maitrise").length}; };
/* La fiche à ouvrir : la dernière ouverte (2.126), sinon la première encore à apprendre */
function cvNext(v){ const K = v.ch.map((c, i) => fkey(v, i)), lastD = K.map(k => vk(k).seen || "").reduce((a, b) => b > a ? b : a, ""), lv = P().vlast?.[v.id];
  const l = Number.isInteger(lv) && lv < K.length ? lv : lastD ? K.map((k, i) => vk(k).seen === lastD ? i : -1).filter(i => i >= 0).pop() : -1, i = l >= 0 ? l : K.findIndex(k => vkStatus(k) === "apprendre");
  return i < 0 ? null : {i, w:l >= 0 ? "Reprendre" : cvProg(v).seen ? "Continuer" : "Commencer"}; }
/* Un grand titre qui tient toujours : plus il est long, plus il est petit, et aucun mot n'est coupé */
function bigT(t, max){ const n = t.length, w = Math.max(...t.split(/[\s-]+/).map(x => x.length)), f = Math.round(Math.min(max * (n <= 16 ? 1 : n <= 28 ? .88 : n <= 44 ? .74 : .6), 350 / (.5 * w))); return `font-size:min(${f}px,${(f / 3.9).toFixed(1)}vw)`; }
/* Une rangée d'affiches : elle défile de côté sur le téléphone, elle passe à la ligne sur PC */
const cvCard = v => { const g = cvProg(v), a = vAuthor(v); return `<button class="cv-c" data-act="go" data-tab="ecole" data-sub="video:${v.id}"><span class="cv-i" data-cov="${esc(v.id)}">${cvImg(v)}${g.seen ? `<span class="cv-p"><i style="--p:${g.seen / g.n}"></i></span>` : ""}</span><b>${esc(v.n)}</b><small>${a ? esc(a) + " · " : ""}${g.n} fiche${g.n > 1 ? "s" : ""}</small></button>`; };
/* Les cours des amis pas encore pris ; sans rien de nouveau, la ligne Bibliothèque */
function cvAmis(){
  const mine = new Set(Object.values(P().bibOut || {}).map(x => x.id)), L = bibOn() ? (bibState.list || []).filter(e => !mine.has(e.id) && !bibMine(e.id) && !vidOf(e.id)) : [];
  return L.length ? `<div class="h2row"><h2>Chez tes amis</h2><button class="tbtn" data-act="go" data-tab="ecole" data-sub="biblio">Tout voir</button></div>
    <div class="cv-row" data-car="amis">${L.slice(0, 12).map(e => `<button class="cv-c" data-act="bib-see" data-k="${esc(e.id)}"><span class="cv-i">${cvImg({id:e.id, n:e.n, a:e.a, yt:e.yt, ch:[]})}</span><b>${esc(e.n)}</b><small>${e.a ? esc(vAuthor(e) || e.by || "") + " · " : ""}${e.nf} fiche${e.nf > 1 ? "s" : ""}</small></button>`).join("")}</div>`
    : `<div class="list"><button class="li" data-act="go" data-tab="ecole" data-sub="biblio"><span class="ic" style="--k:var(--tapis)">${I.share}</span><span><b>Bibliothèque</b><span>${bibOn() ? "Les cours de tes amis" : "Partage tes cours entre amis"}</span></span><span class="chev">${I.chev}</span></button></div>`;
}
/* La liste arrive d'Internet : elle se pose à sa place sans redessiner la page */
function cvAmisFill(){ const el = document.getElementById("ec-amis"); if (el && state.tab === "ecole" && !state.sub) { el.innerHTML = cvAmis(); frTypo(el); } }
function renderVideos(){
  if (typeof vSync === "function") vSync();
  setAccent("var(--tapis)");
  const last = VIDEOS.flatMap(v => v.ch.map((c, i) => ({v, i, s:vk(fkey(v, i)).seen || ""}))).filter(z => z.s).sort((a, b) => a.s < b.s ? 1 : a.s > b.s ? -1 : (P().vlast?.[b.v.id] === b.i) - (P().vlast?.[a.v.id] === a.i))[0];
  /* l'affiche : le cours en cours, sinon la première fiche à apprendre */
  const pv = last?.v || VIDEOS.find(v => v.ch.length), nx = pv ? (last && P().vlast?.[pv.id] == null ? {i:last.i, w:"Reprendre"} : cvNext(pv)) : null, g = pv && cvProg(pv);
  const due = revQueue().length, Z = state.qz, going = Z?.rev && Z.day === today() && (Z.scope || "tout") === "tout" && Z.at > 0 && Z.at < (Z.items?.length || 0), dv = dvAny("tout");
  const three = pv ? [revStudied().length ? `<button class="btn sec" data-act="${going ? "rev-resume" : !due && (P().revDays || {})[today()] ? "rev-again" : "rev-day"}">${going ? "Reprendre" : "Réviser"}${due && !going ? `<em>${Math.min(REV_MAX, due)}</em>` : ""}</button>` : "", `<button class="btn sec" data-act="cards" data-k="tout">En cartes</button>`, dv ? `<button class="btn sec" data-act="dv" data-k="tout" aria-label="Devine la suite, en vidéo">En vidéo</button>` : ""].filter(Boolean) : [];
  view().innerHTML = `<header class="top"><div><h1>Dojo</h1></div><button class="ibtn" data-act="ec-search" aria-label="Rechercher dans tes fiches et tes notes">${I.search}</button></header>
    ${typeof gJob === "function" && gJob() ? `<button class="card ga-mini" data-act="go" data-tab="ecole" data-sub="analyse"><span class="eyebrow">${gJob().published ? "Vérification en cours" : "Analyse en cours"}</span><b>${esc(gJob().draft?.n || "Nouveau cours")}</b><small>${gJob().published ? "Les fiches sont déjà là. Touche pour suivre" : "Touche pour suivre"}${gQueue().length ? ` · ${gQueue().length} autre${gQueue().length > 1 ? "s" : ""} en attente` : ""}</small></button>` : ""}
    ${nx ? `<button class="cv-post" data-act="go" data-tab="ecole" data-sub="fiche:${pv.id}:${nx.i}"><span class="cv-pi">${cvImg(pv, true)}</span><span class="cv-px"><small>${nx.w} · fiche ${nx.i + 1} sur ${g.n}</small><b style="${bigT(pv.ch[nx.i].n, 28)}">${esc(pv.ch[nx.i].n)}</b><span class="cv-p"><i style="--p:${g.seen / g.n}"></i></span></span><span class="cv-go" aria-hidden="true">${I.play}</span></button>` : ""}
    ${three.length ? `<div class="cd-entries" style="--n:${three.length}">${three.join("")}</div>` : ""}
    ${typeof drHomeCard === "function" ? drHomeCard() : ""}
    <section class="sec"><div class="h2row"><h2>Mes cours</h2>${VIDEOS.length ? `<button class="tbtn" data-act="c-add">Ajouter</button>` : ""}</div>
    ${VIDEOS.length ? `${(L => `<div class="cv-row" data-car="cours:${esc(L[0].v.id)}">${L.map(z => cvCard(z.v)).join("")}</div>`)(VIDEOS.map(v => ({v, s:v.ch.reduce((a, c, i) => { const s = vk(fkey(v, i)).seen || ""; return s > a ? s : a; }, "")})).sort((a, b) => a.s < b.s ? 1 : a.s > b.s ? -1 : 0))}` : `<div class="card"><p class="small" style="margin:0 0 12px">Aucun cours pour l'instant. Ajoute une vidéo, ou prends un cours dans la Bibliothèque.</p><button class="btn block" data-act="c-add">${I.add}Ajouter un cours</button></div>`}
    ${(P().vhide || []).length ? `<p class="small" style="margin-top:8px">${P().vhide.length} cours retiré${P().vhide.length > 1 ? "s" : ""} · <button class="linkbtn" data-act="c-unhide">Rétablir</button></p>` : ""}</section>
    <section class="sec" id="ec-amis">${cvAmis()}</section>
    ${typeof vkQuick === "function" ? vkQuick() : ""}`;
  VIDEOS.forEach(v => { if (!capTried[v.id]) capLoad(v); if (!(v.id in vInfo)) vLocalCheck(v.id); });
  if (bibOn() && !bibState.list && !bibState.err && navigator.onLine !== false) setTimeout(() => bibLoad(), 0);
}
/* ---------- La couleur d'un cours ----------
   La page d'un cours prend la teinte de son image : la couleur vive la plus présente, assombrie (ou éclaircie en clair). Gardée à part, sur ce téléphone. */
const CVC = "kuzushi.cvc";
let cvHues = null; try { cvHues = JSON.parse(localStorage.getItem(CVC) || "{}"); } catch {} cvHues ||= {};
function cvHue(v){ const c = cvHues[v.id]; if (c) return c; let h = 0; for (const ch of v.n || v.id) h = (h * 31 + ch.charCodeAt(0)) % 360; return [h, 45]; }
function cvPick(im){
  const c = document.createElement("canvas"); c.width = 32; c.height = 18; const x = c.getContext("2d", {willReadFrequently:true}); x.drawImage(im, 0, 0, 32, 18);
  const d = x.getImageData(0, 0, 32, 18).data, B = Array.from({length:24}, () => [0, 0, 0, 0]);
  for (let i = 0; i < d.length; i += 4) { const r = d[i] / 255, g = d[i + 1] / 255, b = d[i + 2] / 255, M = Math.max(r, g, b), m = Math.min(r, g, b), k = M - m; if (k < .08 || M < .12) continue;
    const h = (M === r ? ((g - b) / k + 6) % 6 : M === g ? (b - r) / k + 2 : (r - g) / k + 4) * 60, s = k / (1 - Math.abs(M + m - 1) || 1), sk = h > 10 && h < 45 && s < .65 ? .3 : 1, w = k * sk, q = B[Math.floor(h / 15) % 24]; /* la peau compte moins : elle est sur toutes les images */
    q[0] += w; q[1] += Math.cos(h * Math.PI / 180) * w; q[2] += Math.sin(h * Math.PI / 180) * w; q[3] += Math.min(1, s) * w; }
  const q = B.sort((a, b) => b[0] - a[0])[0]; if (q[0] < 1.2) return [228, 22]; /* une image en noir et blanc : un bleu nuit discret */
  return [Math.round((Math.atan2(q[2], q[1]) * 180 / Math.PI + 360) % 360), Math.round(clamp(q[3] / q[0] * 100, 30, 64))];
}
function cvSync(){
  const m = state.tab === "ecole" && /^video:([^:]+)/.exec(state.sub || ""), plan = state.tab === "jeu" && !state.sub, v = m ? vidOf(m[1]) : plan && state.crf ? vidOf(state.crf) : null, mine = plan && !v && !!state.jxEdit, el = document.getElementById("cvbg");
  /* 2.137 : le plan d'un cours s'ouvre dans la même pièce que le cours ; ton jeu a la sienne */
  document.body.classList.toggle("cv-on", !!v || mine); view()?.classList.toggle("cv-v", !!m && !!v); view()?.classList.toggle("pn-v", mine || (plan && !!v));
  if (mine) { document.body.style.setProperty("--ch", 262); document.body.style.setProperty("--cs", "38%"); return; } if (!v || !el) return;
  const put = () => { const [h, s] = cvHue(v); document.body.style.setProperty("--ch", h); document.body.style.setProperty("--cs", s + "%"); }; put();
  if (cvHues[v.id]) return; const src = cvSrc(v); if (!src) return;
  const im = new Image(); if (/^https/.test(src)) im.crossOrigin = "anonymous";
  im.onload = () => { try { cvHues[v.id] = cvPick(im); localStorage.setItem(CVC, JSON.stringify(cvHues)); if (state.sub === "video:" + v.id || (state.tab === "jeu" && state.crf === v.id)) put(); } catch {} }; im.src = src;
}
/* Recherche : tout le texte des fiches (nom, position, étapes, détails, erreurs, réactions, pourquoi, à tester), ta note sur chaque fiche, et « Mes techniques » */
function ecSearch(q, cid){
  const n = norm(q); if (n.length < 2) return [];
  const words = n.split(" ").filter(Boolean), hit = t => { const x = norm(t); return words.every(w => x.includes(w)); }, out = [];
  allFiches().forEach(z => { if (cid && z.v.id !== cid) return; const c = z.c, note = vk(z.k).note || "";
    const fields = [...(c.steps || c.det || []).map(d => d[0]), ...(c.err || []), ...(c.react || []), ...(c.next || []), ...(c.grip || []), ...(c.ctrl || []), ...(c.appui || []), ...(c.instr || []), ...(c.pourquoi || []), ...(c.voir || []).map(z => z[0]), ...(c.vus || []).map(z => z[0]), c.idee, c.test].filter(Boolean);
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
/* 2.136 : la page d'un cours. Son image prend tout le haut, la page prend sa couleur ; un seul gros bouton, puis les fiches par chapitre. */
function renderVideo(id){
  const v = vidOf(id); if (!v) { state.sub = null; return renderVideos(); }
  const T = VT(), keys = v.ch.map((c, i) => fkey(v, i)), favs = keys.filter(k => vk(k).fav).length, tr = keys.filter(k => vkStatus(k) === "retravailler").length, f = state.vf === "fav" && favs ? "fav" : state.vf === "tr" && tr ? "tr" : "";
  const L = v.ch.map((c, i) => ({c, i, k:keys[i], st:vkStatus(keys[i])})).filter(z => !f || (f === "fav" ? vk(z.k).fav : z.st === "retravailler"));
  const g = cvProg(v), nx = cvNext(v), dv = dvAny("cours", v.id), need = !vInfo[v.id] && !v.yt;
  /* les fiches qui se suivent dans le même chapitre font un groupe */
  const G = []; L.forEach(z => { const n = z.c.chap || "", q = G[G.length - 1]; if (q && q.n === n) q.L.push(z); else G.push({n, L:[z]}); });
  const row = ({c, i, k, st}) => { const x = vk(k), isT = T && T.v === v.id && T.c === i, sub = [st === "retravailler" ? `<em>À retravailler</em>` : "", isT ? "à tester" : "", x.note ? "note" : ""].filter(Boolean).join(" · ");
    return swipe(`<button class="card vc vrow swc" id="vc${i}" data-act="go" data-tab="ecole" data-sub="fiche:${v.id}:${i}"><span class="vc-n" aria-label="Fiche ${i + 1}, ${VST[st][0].toLowerCase()}">${i + 1}</span><span><b>${esc(c.n)}</b>${sub ? `<small>${sub}</small>` : ""}</span>${x.fav ? `<i class="vc-fav">${I.heart}</i>` : ""}${st === "cours" || st === "maitrise" ? `<i class="vc-ok${st === "maitrise" ? " m" : ""}">${I.check}</i>` : ""}</button>`, "fiche", `${v.id}:${i}`); };
  view().innerHTML = `<button class="back cv-back" data-act="go" data-tab="ecole">${I.back}<span>Dojo</span></button><div class="cv-hero" aria-hidden="true">${cvImg(v, true)}</div>
    <header class="cv-t"><h1 style="${bigT(v.n, 42)}">${esc(v.n)}</h1><p class="cv-m">${vAuthor(v) ? esc(vAuthor(v)) + " · " : ""}${Math.round(v.dur / 60)} min · ${g.n} fiche${g.n > 1 ? "s" : ""}${v.disc ? " · " + esc(v.disc) : ""}</p></header>
    ${nx ? `<button class="btn block cta vprog-go" data-act="go" data-tab="ecole" data-sub="fiche:${v.id}:${nx.i}" aria-label="${nx.w}, fiche ${nx.i + 1} : ${esc(v.ch[nx.i].n)}">${I.play}${nx.w} · fiche ${nx.i + 1}</button>` : ""}
    <div class="vprog-2${dv ? " tri" : ""}"><button class="btn sec" data-act="rev-course" data-k="${v.id}">Réviser</button><button class="btn sec" data-act="cards" data-k="cours" data-v="${esc(v.id)}">En cartes</button>${dv ? `<button class="btn sec" data-act="dv" data-k="cours" data-v="${esc(v.id)}" aria-label="Devine la suite, en vidéo">En vidéo</button>` : ""}</div>
    ${g.n > 1 ? `<div class="cv-seg" role="img" aria-label="${g.seen} fiche${g.seen > 1 ? "s" : ""} travaillée${g.seen > 1 ? "s" : ""} sur ${g.n}${g.m ? `, ${g.m} maîtrisée${g.m > 1 ? "s" : ""}` : ""}">${g.n > 70 ? `<span class="cv-p"><i style="--p:${g.seen / g.n}"></i></span>` : v.ch.reduce((A, c, i) => { if (!i || (c.chap || "") !== (v.ch[i - 1].chap || "")) A.push([]); A[A.length - 1].push(i); return A; }, []).map(A => `<span style="flex:${A.length}">${A.map(i => `<i class="${vkStatus(keys[i]) !== "apprendre" ? "f" : ""}"></i>`).join("")}</span>`).join("")}</div>` : ""}
    ${v.d ? `<p class="vc-desc" onclick="this.classList.toggle('open')">${esc(v.d)}</p>` : ""}
    ${v.ch.length > 1 ? `<button class="btn block sec cr-go" data-act="crf-open" data-k="${esc(v.id)}">${I.tjeu}Plan du cours</button>` : ""}
    ${need ? vLocalCard(v) : ""}
    ${v.rel?.holes?.length && !v.chk ? `<div class="alert v-holes"><b>Passage${v.rel.holes.length > 1 ? "s" : ""} sans fiche : ${v.rel.holes.map(([a, b]) => `${mmss(a)} à ${mmss(b)}`).join(", ")}.</b> L'instructeur y enseigne, mais l'analyse n'en a rien gardé. ${v.src === "file" ? `<button class="linkbtn" data-act="g-redo" data-k="${v.id}">Refaire l'analyse</button>` : ""}</div>` : ""}
    ${v.rel?.by === "gemini" && !v.chk ? `<div class="note v-gem">Fiches faites par Gemini seul : moins complètes.${v.src === "file" ? ` <button class="linkbtn" data-act="g-redo" data-k="${v.id}">Refaire l'analyse avec Whisper et Claude</button>` : " Pour les refaire, télécharge la vidéo et ajoute-la comme fichier."}</div>` : ""}
    ${v.chk ? `<div class="note">Vérification automatique en cours : chaque détail est revu à l'aveugle, ce qui n'est pas confirmé sera retiré. Les exercices attendent la fin.${gJob()?.cid === v.id ? ` <button class="linkbtn" data-act="go" data-tab="ecole" data-sub="analyse">Voir où elle en est</button>` : ""}</div>` : ""}
    ${favs || tr ? `<div class="chips cv-f"><button class="chip" data-act="vf" data-v="" aria-pressed="${!f}">Toutes</button>${favs ? `<button class="chip" data-act="vf" data-v="fav" aria-pressed="${f === "fav"}">Favoris · ${favs}</button>` : ""}${tr ? `<button class="chip" data-act="vf" data-v="tr" aria-pressed="${f === "tr"}">À retravailler · ${tr}</button>` : ""}</div>` : ""}
    ${G.map(q => { const ok = q.L.filter(z => z.st !== "apprendre").length; return `<section class="sec cv-ch"><div class="h2row"><h2>${esc(q.n || (G.length > 1 ? "Autres fiches" : "Les fiches"))}</h2><span class="cv-k">${ok ? `${ok} sur ${q.L.length}` : ""}</span></div><div class="vch">${q.L.map(row).join("")}</div></section>`; }).join("")}
    ${v.bib && bibNewer(v) ? `<div class="note">Une nouvelle version de ce cours est dans la bibliothèque. <button class="linkbtn" data-act="bib-take" data-k="${esc(v.bib.id)}">La prendre</button> (tes notes et révisions suivent).</div>` : ""}
    ${v.local && !v.bib && bibOn() && clOn() ? `<div class="list" style="margin-top:8px">${bibRow(v)}</div>` : ""}
    <details class="fk-plus vc-plus"${state.vcPlus === v.id ? " open" : ""}><summary>Plus</summary><div class="fk-pl">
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
    <p class="small">Astuce : glisse une fiche vers la gauche pour la supprimer.</p></div></details>`;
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
    : vidUrl(v) ? `<div class="vloc-yt"><div><b>Vidéo ${v.src === "bilibili" ? "sur Bilibili" : "en ligne"}</b><small>${PC() ? "Glisse le fichier ici" : "Le fichier"} pour les extraits</small></div>
      <a class="btn sm sec" href="${esc(vidUrl(v))}" target="_blank" rel="noopener">${I.play}Ouvrir</a>
      <label class="btn sm line">Fichier<input type="file" accept="video/*,.mp4,.mov,.m4v,.webm,.flv,.avi,.3gp,.mpg" data-vfile="${v.id}" hidden></label></div>`
    : `<div class="vloc-yt"><div><b>Regarder dans l'app</b><small>${PC() ? "Glisse le fichier ici, ou choisis-le" : "Choisis le fichier une fois"}</small></div>
      <label class="btn sm">${I.add}Choisir<input type="file" accept="video/*,.mp4,.mov,.m4v,.webm,.flv,.avi,.3gp,.mpg" data-vfile="${v.id}" hidden></label></div>`}</div>`;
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
/* 2.59 : un cours sans image (Bilibili, fichier sans capture) reçoit une couverture : un dégradé dont la teinte vient de son nom, et le nom de l'instructeur (2.136) */
function vCover(v){ let h = 0; for (const ch of v.n || v.id) h = (h * 31 + ch.charCodeAt(0)) % 360;
  return `<span class="ec-gen" style="--h:${h}" aria-hidden="true"><b>${esc(vAuthor(v) || String(v.n || "").split(/\s+/).slice(0, 3).join(" ").replace(/\s+(de|du|des|la|le|les|à|en|of|the|from)$/i, ""))}</b></span>`; }

/* 2.121 : le nom de l'instructeur seul : sans « (analyse vidéo) », et rien quand il est inconnu */
function vAuthor(v){ const a = String(v?.a || "").replace(/\s*\((?:analyse|vid[ée]o|transcription|whisper|youtube)[^)]*\)\s*/gi, " ").trim();
  return /^(?:inconnu|instructeur(?: non nomm[ée]| inconnu)?|non nomm[ée]|anonyme|\?|-)?$/i.test(a) ? "" : a; }
