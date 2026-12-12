/* ============================== MES VIDÉOS ==============================
   Fiches écrites à partir des sous-titres des vidéos de grappling choisies. Chaque fiche est un résumé en français,
   avec un lien qui ouvre la vidéo à la seconde où le geste est montré. t = seconde de début dans la vidéo. */
const VIDEOS = [
  {id:"olivarez-outside", n:"Art of Outside Passing", a:"Dorian Olivarez", src:"bilibili", bv:"BV17GyWztEkx", dur:4007, lang:"sous-titres chinois",
   d:"Passer la garde par l'extérieur, sans entrer dans les jambes : mettre l'adversaire sur le dos, passer sa jambe du bas, battre ses cadres, et le jeu en headquarters contre ceux qui veulent se relever.",
   ch:[
    {t:0, n:"Posture et distance", pos:"Debout face à un assis",
     idee:"Tu approches comme un lutteur, et la distance dépend de ce qu'il veut faire.",
     det:[["Position de lutte : pieds décalés, sous toi, pour entrer, sortir et prendre l'angle facilement", 12], ["Mains devant toi : elles bloquent son chemin s'il veut se relever ou réduire la distance", 25], ["Tête basse : tête haute et mains basses, au premier contact tu ne peux plus reculer les hanches", 35], ["Il veut se relever : rapproche-toi et contrôle les chevilles", 59], ["Il aime la garde : reste loin et tourne autour, sans donner de contact", 66]],
     err:["Tête haute, mains basses", "Passer pendant qu'il est assis : assis, il te suit facilement"],
     test:"Mains devant, tête basse, pieds décalés avant le premier contact"},
    {t:125, n:"Le mettre sur le dos", pos:"Debout face à un assis",
     idee:"Sur le dos, il ne peut plus te suivre ni gagner de distance : c'est la première chose à obtenir.",
     det:[["Une cheville et pousse l'épaule, pas les deux chevilles : il se cale sur ses mains et ne tombe pas", 138], ["Tourne du côté de la jambe que tu tiens : il ne peut pas l'accrocher à ta jambe", 168], ["Variante : poignet et cheville, pouces vers le bas, et tu tournes. S'il garde la position, va chercher le dos ; s'il tombe sur le dos, passe", 204], ["Pas de poignet : cheville et nuque, tête basse, et tu tournes", 297]],
     err:["Pousser tout droit : il te fait de la garde dans tes jambes", "Tourner vers sa jambe libre"],
     test:"Une cheville et l'épaule, et tourne du côté de la jambe tenue"},
    {t:330, n:"S'il se penche en avant", pos:"Debout face à un assis penché",
     idee:"Tête en avant, il est dur à renverser : menace la guillotine, sa réaction t'ouvre le passage.",
     det:[["Nuque, puis front headlock serré, tête tenue comme un ballon de rugby", 330], ["Il se rejette en arrière pour sortir la tête : il est sur le dos, passe par l'extérieur", 361], ["Il pousse pour sortir : son coude décolle, glisse ton bras dessous (underhook)", 361], ["Le genou du côté de l'underhook traverse son corps (knee cut), poitrine contre poitrine", 393]],
     err:["Vouloir le pousser en arrière alors que son poids est devant"],
     test:"Contre un assis penché : nuque, front headlock, et attends sa réaction"},
    {t:458, n:"Passer sa jambe du bas", pos:"Il est sur le dos",
     idee:"Sa jambe du bas est ce qui t'accroche. Deux outils pour la dépasser : le pas croisé et le knee cut.",
     det:[["Une prise sur ta jambe ? Baisse les hanches et casse-la tout de suite", 489], ["Pas croisé : prends l'angle, enjambe avec ta jambe intérieure la jambe la plus proche de son centre, puis pivote", 489], ["Pas croisé avec la jambe extérieure : il te faut un pas de plus, trop lent", 522], ["Knee cut : glisse ton tibia sur son genou, pose le genou, pivote dessus", 583], ["Ou marche sur sa cheville une fois l'angle pris : sa jambe est tendue et près du sol", 616]],
     err:["Rester pile en face et pousser", "Laisser une prise sur ta jambe"],
     test:"Prends l'angle et passe sa jambe du bas en pas croisé"},
    {t:713, n:"S'il te suit : le leg drag", pos:"Il pivote pour rester face à toi",
     idee:"S'il te suit, utilise ton pas croisé pour le retourner, puis tire sa jambe en travers.",
     det:[["Pas croisé, puis retourne-le complètement de l'autre côté", 746], ["Sa jambe en travers de ton ventre, la jambe du bas plaquée", 779], ["Ton pied derrière ses fesses : ton poids sur sa jambe du bas", 814], ["Son genou sous ton aisselle, ta tête collée à son ventre, main au trapèze", 847], ["S'il se met de face : hanche puis genou, et passe en toréando", 886]],
     err:["Tête haute pendant le passage : un adversaire souple remet la jambe", "Le laisser face à toi : le leg drag ne passe plus"],
     test:"Leg drag : genou sous l'aisselle, tête collée à son ventre"},
    {t:917, n:"Le stack pass", pos:"Il lève les jambes",
     idee:"Ses jambes en l'air sont une prise offerte : chevilles, pousse vers sa tête, et écrase.",
     det:[["Attrape les chevilles pendant qu'elles sont en l'air et pousse vers l'avant", 917], ["Ton genou derrière son dos : il ne peut plus reposer le dos au sol", 948], ["Mains jointes autour de lui, ta poitrine contre le bas de son dos", 1047], ["Ta tête dans l'espace entre ses côtes et sa cuisse, puis descends", 982], ["S'il roule pour sortir : le d'arce est là", 1079]],
     err:["Passer le bras sans écraser", "Poitrine contre ses fesses au lieu du bas du dos"],
     test:"Quand il lève les jambes : chevilles, genou dans son dos, tête dans l'espace"},
    {t:1140, n:"Du toréando au nord-sud", pos:"Toréando bloqué par son genou",
     idee:"Si son genou t'empêche d'aller vers les hanches, va vers la tête.",
     det:[["Plante ton coude dans l'espace entre sa hanche et sa jambe : sa jambe du bas ne suit plus", 1171], ["Nuque inversée ou arrière du bras, et tourne vers la tête", 1204], ["Sans la prise, il pivote et s'échappe pendant que tu tournes", 1236], ["En nord-sud, hanches basses : sinon il inverse et passe sous toi", 1236]],
     err:["Hanches hautes en nord-sud"],
     test:"Toréando bloqué : coude dans l'espace hanche-jambe, tourne vers la tête"},
    {t:1307, n:"Le passage à deux mains", pos:"Il est sur le dos",
     idee:"Sans toréando : une main empêche sa jambe du haut de te suivre, l'autre tient le haut du corps.",
     det:[["Prends l'angle, dépasse sa jambe du bas (pas croisé ou jambe collée à ses fesses)", 1307], ["Main de sa jambe du haut plantée entre sa hanche et sa jambe", 1340], ["L'autre main : nuque inversée ou triceps", 1407], ["Tête sur sa poitrine pendant que tu tournes", 1374]],
     err:["Tourner tête haute : sa jambe du haut revient (garde, lasso)"],
     test:"Main plantée hanche-jambe et tête sur sa poitrine en tournant"},
    {t:1439, n:"Battre ses cadres en nord-sud", pos:"Nord-sud, il pousse",
     idee:"Gagne l'intérieur avec tes coudes, nage pour enlever ses bras, puis poitrine contre poitrine.",
     det:[["Coudes à l'intérieur de ses jambes : il ne peut plus remettre le pied ni se tourner", 1503], ["Tu peux rester là et le fatiguer : chaque effort lui coûte", 1536], ["Nage avec un ou deux bras pour enlever ses cadres, puis colle la poitrine", 1568], ["Cadre serré sur tes hanches : tourne les hanches, ça plie son poignet, et descends", 1633], ["T-back : genoux de chaque côté de sa tête, serre-les, il ne peut plus pousser", 1695]],
     err:["Rester à l'extérieur de ses jambes"],
     test:"En nord-sud : coudes à l'intérieur, puis nage pour passer les bras"},
    {t:1820, n:"Contre l'inversion", pos:"Il inverse en gardant ses jambes devant",
     idee:"Bloque sa jambe avec ton genou, tiens les hanches, change de genou : il reste coincé à l'envers.",
     det:[["Bloque d'abord sa jambe au creux du genou avec ton genou", 1852], ["Prends les hanches, puis change de genou : il ne peut pas se remettre", 1887], ["Sa jambe en travers de tes hanches, enlace le haut du genou, puis passe le bras sous la hanche", 1921], ["Ou tourne vers son dos en le tenant sur l'épaule (stack) : tête dans l'espace cuisse-hanche", 2086]],
     err:["Aller directement au contrôle sans bloquer la jambe d'abord"],
     test:"Il inverse : genou sur sa jambe, hanches, change de genou"},
    {t:2277, n:"Reverse body lock", pos:"Il inverse",
     idee:"Écrase ses deux jambes, poids sur ses talons, et pousse en diagonale avec la tête.",
     det:[["Tiens les deux chevilles, tes genoux sur l'extérieur de ses jambes, poids sur ses talons", 2277], ["Main libre sous son bras, derrière l'aisselle : elle choisit la direction", 2310], ["Tête en diagonale dans son ventre ; la main de la cheville passe à l'intérieur de sa jambe", 2373], ["Coude écarté : sinon il glisse la jambe pour un triangle ou un armbar", 2436], ["Il cède : recule le pied, sors, et serre le body lock", 2403], ["Simple et efficace : jette ses jambes de côté et plonge poitrine contre poitrine", 2662]],
     err:["Poids qui quitte ses talons : il pivote et te refait face", "Coude collé, bras à l'extérieur de sa jambe"],
     test:"Il inverse : jette ses jambes et plonge poitrine contre poitrine"},
    {t:2758, n:"Headquarters", pos:"Contre quelqu'un qui veut se relever",
     idee:"S'il veut se relever, oublie l'extérieur : entre en headquarters et pèse sur lui.",
     det:[["Contrôle la jambe, avance, mets ton poids sur lui", 2791], ["Poids vers ses pieds, pas trop en avant : sinon il te pousse de côté et attaque tes jambes", 2917], ["Assis sur sa jambe du bas, centré", 2948], ["Il attrape ta cheville : ça ouvre l'underhook. Main au sol, coupe, genou par-dessus son bras", 2822], ["Poing contre ta tête, l'autre main devant son visage, mains jointes, fais-le regarder ailleurs, dégage la jambe", 2854]],
     err:["Poids trop en avant en headquarters"],
     test:"Contre un qui veut se relever : headquarters, poids vers ses pieds"},
    {t:3013, n:"Smash pass", pos:"Headquarters",
     idee:"Serre ses jambes ensemble, poids dessus, et monte son corps comme une échelle.",
     det:[["Change l'angle pour peser sur un côté et rapprocher ses jambes", 3044], ["Ta jambe repart derrière son genou", 3044], ["L'échelle : genou remplace la main, puis hanche, puis épaule, chaque fois sans laisser d'espace", 3074], ["Bras collé : tu l'enlaces avec ; bras écarté : underhook", 3108], ["Bon contre quelqu'un qui veut se relever", 3142]],
     err:["Laisser de l'espace entre deux prises"],
     test:"Smash pass : ses genoux ensemble, puis monte genou, hanche, épaule"},
    {t:3239, n:"Hip switch et la logique du headquarters", pos:"Headquarters",
     idee:"Ses genoux te disent quoi faire : serrés, hip switch ; ouverts, knee cut ; raides, leg pin.",
     det:[["Il serre ta jambe pour bloquer le knee cut : c'est le moment du hip switch", 3239], ["Main au sol, tibia contre l'extérieur de sa jambe, ouvre les hanches et tourne", 3272], ["Dégage la jambe, plaque ses jambes, tourne vers la tête", 3302], ["S'il pivote face à toi, tu as déjà passé la jambe du bas : toréando ou nord-sud", 3332], ["Jambes ouvertes contre le hip switch : reviens au knee cut", 3457]],
     err:["Forcer le même passage alors que ses genoux ont changé"],
     test:"En headquarters : il serre ta jambe, fais le hip switch"},
    {t:3397, n:"Leg pin", pos:"Headquarters, jambes raides",
     idee:"Quand ses jambes ne bougent pas, c'est toi qui tournes autour.",
     det:[["Main libre devant sa jambe, poids sur son ventre ; l'autre main plaque sa jambe au sol", 3487], ["Pouce vers sa tête sur son genou : il ne peut pas arracher ta main", 3582], ["Tourne, ton genou passe derrière sa jambe, recule et ouvre les hanches", 3520], ["Change de genou et coince son genou sous ton aisselle", 3615], ["S'il se tourne vers toi : hanche, genou, et toréando ou nord-sud", 3677]],
     err:["Pouce vers ses pieds : il repousse ta main facilement"],
     test:"Leg pin : pouce vers sa tête, poids sur son ventre"},
    {t:3776, n:"Weave pass", pos:"Headquarters ou demi-garde",
     idee:"Le bras passe sous sa jambe du haut, tu pèses, puis tu lui prends le bras pour qu'il ne sauve pas sa tête.",
     det:[["Bras sous son mollet, derrière le genou, jusqu'au devant de la cuisse", 3807], ["Ta jambe extérieure par-dessus, poids sur sa jambe, et repousse-la", 3839], ["Prends son poignet, puis le pli du coude, colle son coude à ton genou", 3871], ["Nuque inversée, tête sur sa poitrine, tout ton poids sur son épaule", 3965], ["Ne lâche jamais le poids en tournant : il te soulève et attaque tes jambes", 3901]],
     err:["Tourner vers la tête sans tenir le bras : il esquive avec la tête"],
     test:"Weave : bras sous sa jambe, puis son coude collé à ton genou"}
   ]}
];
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
  return `Fiabilité : ${r.ecoute === "whisper" ? `cours écouté en entier par Whisper (${r.tr?.[1] || 0} phrases)` : pc ? `${pc} % des phrases confirmées par deux écoutes indépendantes` : "écoute non recoupée"} · ${r.by === "claude" ? "fiches écrites et relues par Claude, chaque ligne contrôlée" : r.x2 ? "fiches tirées deux fois par Gemini, la plus complète gardée" : "fiches tirées une fois par Gemini"}${r.clErr ? ` (Claude n'a pas pu : ${r.clErr})` : ""}${r.vu?.[1] ? ` · ${r.vu[0]} détail${r.vu[0] > 1 ? "s" : ""} visuel${r.vu[0] > 1 ? "s" : ""} confirmé${r.vu[0] > 1 ? "s" : ""} deux fois sur ${r.vu[1]}` : ""}${r.ret ? ` · ${r.ret} ligne${r.ret > 1 ? "s" : ""} retirée${r.ret > 1 ? "s" : ""}` : ""}${r.open ? ` · ${r.open} non confirmée${r.open > 1 ? "s" : ""}` : ""}.`; }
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
  const thumb = v => { const cap = v.ch.map((c, i) => capUrl[fkey(v, i)]).find(Boolean), src = cap || (v.yt ? `https://i.ytimg.com/vi/${esc(v.yt)}/mqdefault.jpg` : ""); return I.play + (src ? `<img src="${src}" alt="" onerror="this.remove()">` : ""); };
  const prog = v => { const ks = v.ch.map((c, i) => fkey(v, i)), seen = ks.filter(k => vkStatus(k) !== "apprendre").length, m = ks.filter(k => vkStatus(k) === "maitrise").length; return {seen, m, n:ks.length}; };
  view().innerHTML = `<header class="top"><div><div class="eyebrow">Instructionnels</div><h1>École</h1></div><button class="ibtn" data-act="ec-search" aria-label="Rechercher dans tes fiches et tes notes">${I.search}</button></header>
    ${typeof revCard === "function" ? revCard() : ""}
    ${typeof gJob === "function" && gJob() ? `<button class="card ga-mini" data-act="go" data-tab="ecole" data-sub="analyse"><span class="eyebrow">${gJob().published ? "Vérification en cours" : "Analyse en cours"}</span><b>${esc(gJob().draft?.n || "Nouveau cours")}</b><small>${gJob().published ? "Les fiches sont déjà là. Touche pour suivre" : "Touche pour suivre"}${gQueue().length ? ` · ${gQueue().length} autre${gQueue().length > 1 ? "s" : ""} en attente` : ""}</small></button>` : ""}
    ${last ? `<button class="card ec-last" data-act="go" data-tab="ecole" data-sub="fiche:${last.v.id}:${last.i}"><span class="ec-th">${capUrl[last.k] ? `<img src="${capUrl[last.k]}" alt="">` : I.play}</span><span><span class="eyebrow">Reprendre</span><b>${esc(last.c.n)}</b><small>${esc(last.v.n)} · fiche ${last.i + 1} sur ${last.v.ch.length}</small></span>${I.chev}</button>` : ""}
    ${VT() ? vtCard(today()) || `<div class="card vt"><span class="eyebrow">À tester au prochain cours</span><p class="vt-t">${esc(vidOf(VT().v)?.ch[VT().c]?.test || "")}</p></div>` : ""}
    <section class="sec"><div class="h2row"><h2>Mes cours</h2><button class="btn sm sec" data-act="c-add">${I.add}Ajouter</button></div>
    <div class="ec-list">${VIDEOS.map(v => { const g = prog(v); return swipe(`<button class="card ec-c swc" data-act="go" data-tab="ecole" data-sub="video:${v.id}"><span class="ec-th">${thumb(v)}</span><span class="ec-b"><b>${esc(v.n)}</b><small>${esc(v.a)} · ${Math.round(v.dur / 60)} min · ${g.n} fiches${v.disc ? " · " + esc(v.disc) : ""}</small>
      <span class="ec-p"><i style="--p:${g.n ? g.seen / g.n : 0}"></i></span><small>${g.seen ? `${g.seen} étudiée${g.seen > 1 ? "s" : ""}${g.m ? ` · ${g.m} maîtrisée${g.m > 1 ? "s" : ""}` : ""}` : "Pas encore commencé"}</small></span></button>`, "course", v.id); }).join("")}</div>${(P().vhide || []).length ? `<p class="small" style="margin-top:8px">${P().vhide.length} cours retiré${P().vhide.length > 1 ? "s" : ""} · <button class="linkbtn" data-act="c-unhide">Rétablir</button></p>` : ""}</section>
    ${VIDEOS.some(v => v.local) ? "" : `<p class="small" style="margin-top:10px">Ajoute un cours en choisissant sa vidéo sur ton téléphone : Whisper l'écoute et Claude en tire les fiches, sur ton GitHub.</p>`}
    ${A.length >= 4 ? `<button class="card qz-card" data-act="qz-open"><span class="ec-th">${I.check}</span><span><span class="eyebrow">S'entraîner</span><b>Devine la suite, que fais-tu, l'ordre</b><small>Trois exercices sur tes fiches, quand tu veux</small></span>${I.chev}</button>` : ""}
    ${typeof vkQuick === "function" ? vkQuick() : ""}
    <section class="sec"><div class="list"><button class="li" data-act="go" data-tab="ecole" data-sub="techniques"><span class="ic" style="--k:var(--tapis)">${I.rules}</span><span><b>Mes techniques</b><span>Ce que tu apprends au cours, rangé par position</span></span><span class="chev">${I.chev}</span></button></div></section>`;
  VIDEOS.forEach(v => { if (!capTried[v.id]) capLoad(v); });
}
/* Recherche : noms, positions, détails, erreurs et réactions des fiches, ta note sur chaque fiche, et « Mes techniques » */
function ecSearch(q){
  const n = norm(q); if (n.length < 2) return [];
  const words = n.split(" ").filter(Boolean), hit = t => { const x = norm(t); return words.every(w => x.includes(w)); }, out = [];
  allFiches().forEach(z => { const c = z.c, note = vk(z.k).note || "";
    const where = hit(c.n) ? "" : c.pos && hit(c.pos) ? c.pos : [...(c.det || []).map(d => d[0]), ...(c.err || []), ...(c.react || []), ...(c.next || []), ...(c.grip || []), ...(c.pourquoi || [])].find(hit) || (note && hit(note) ? "Ta note : " + note : null);
    if (where != null) out.push({t:c.n, s:where || `${z.v.n} · ${c.pos || ""}`, sub:`fiche:${z.v.id}:${z.i}`, top:where === "" ? 0 : 1}); });
  (DB.techs || []).forEach(t => { if (hit(t.n) || t.note && hit(t.note) || t.pos && hit(t.pos)) out.push({t:t.n, s:"Mes techniques" + (t.pos ? " · " + t.pos : ""), tech:t.id, top:hit(t.n) ? 0 : 1}); });
  return out.sort((a, b) => a.top - b.top).slice(0, 30);
}
function ecSearchSheet(){
  openSheet(`<h2>Rechercher</h2><div class="field" style="margin-top:8px"><input id="ec-q" class="input" type="search" placeholder="Ex. : leg drag, genou, nord-sud" autocomplete="off" enterkeyhint="search"></div><div id="ec-r" class="list" style="margin-top:12px"></div>`);
  const inp = document.getElementById("ec-q"), box = document.getElementById("ec-r");
  const draw = () => { const R = ecSearch(inp.value); box.innerHTML = inp.value.trim().length < 2 ? `<p class="small">Cherche dans les noms, les positions, les détails, les erreurs, tes notes et tes techniques.</p>` : R.length ? R.map(r => r.tech ? `<button class="li noic" data-act="tech-edit" data-k="${r.tech}"><span><b>${esc(r.t)}</b><span>${esc(r.s)}</span></span><span class="chev">${I.chev}</span></button>` : `<button class="li noic" data-act="go" data-tab="ecole" data-sub="${r.sub}"><span><b>${esc(r.t)}</b><span>${esc(r.s.length > 110 ? r.s.slice(0, 108) + "…" : r.s)}</span></span><span class="chev">${I.chev}</span></button>`).join("") : `<p class="small">Rien trouvé pour « ${esc(inp.value.trim())} ».</p>`; };
  inp.addEventListener("input", draw); draw(); setTimeout(() => inp.focus(), 60);
}
function renderVideo(id){
  const v = vidOf(id); if (!v) { state.sub = null; return renderVideos(); }
  const T = VT(), keys = v.ch.map((c, i) => fkey(v, i)), favs = keys.filter(k => vk(k).fav).length, f = state.vf === "fav" && favs ? "fav" : state.vf === "tr" ? "tr" : "";
  const L = v.ch.map((c, i) => ({c, i, k:keys[i]})).filter(z => !f || (f === "fav" ? vk(z.k).fav : vkStatus(z.k) === "retravailler"));
  const n = st => keys.filter(k => vkStatus(k) === st).length;
  view().innerHTML = backTo("ecole", "École") + `<header class="top" style="padding-top:2px"><div><div class="eyebrow">${esc(v.a)} · ${Math.round(v.dur / 60)} min${v.disc ? " · " + esc(v.disc) : ""}</div><h1>${esc(v.n)}</h1></div></header>
    <p class="small" style="margin-top:-6px">${esc(v.d)}</p>
    ${vLocalCard(v)}
    ${v.rel?.holes?.length && !v.chk ? `<div class="alert v-holes"><b>Passage${v.rel.holes.length > 1 ? "s" : ""} sans fiche : ${v.rel.holes.map(([a, b]) => `${mmss(a)} à ${mmss(b)}`).join(", ")}.</b> L'instructeur y enseigne, mais l'analyse n'en a rien gardé. ${v.src === "file" ? `<button class="linkbtn" data-act="g-redo" data-k="${v.id}">Refaire l'analyse</button>` : ""}</div>` : ""}
    ${v.rel?.by === "gemini" && !v.chk ? `<div class="note v-gem">Fiches faites par Gemini seul : moins complètes.${v.src === "file" ? ` <button class="linkbtn" data-act="g-redo" data-k="${v.id}">Refaire l'analyse avec Whisper et Claude</button>` : " Pour les refaire, télécharge la vidéo et ajoute-la comme fichier."}</div>` : ""}
    ${v.chk ? `<div class="note">Vérification automatique en cours : chaque détail est revu à l'aveugle, ce qui n'est pas confirmé sera retiré. Les exercices attendent la fin.${gJob()?.cid === v.id ? ` <button class="linkbtn" data-act="go" data-tab="ecole" data-sub="analyse">Voir où elle en est</button>` : ""}</div>` : ""}
    ${(() => { const tot = keys.length, done = tot - n("apprendre"), nx = v.ch.findIndex((c, i) => vkStatus(keys[i]) === "apprendre");
      return `<div class="card vprog"><div class="vprog-h"><b>${done} sur ${tot}</b><span>fiche${tot > 1 ? "s" : ""} travaillée${done > 1 ? "s" : ""}${n("maitrise") ? ` · ${n("maitrise")} maîtrisée${n("maitrise") > 1 ? "s" : ""}` : ""}</span></div><span class="ec-p"><i style="--p:${tot ? done / tot : 0}"></i></span>
        <p class="vk-sum">${Object.entries(VST).map(([sk, [l, col]]) => `<span style="--k:${col}"><b>${n(sk)}</b> ${l.toLowerCase()}</span>`).join("")}</p>
        ${nx >= 0 ? `<button class="btn block vprog-go" data-act="go" data-tab="ecole" data-sub="fiche:${v.id}:${nx}">${I.play}${done ? "Continuer" : "Commencer"} : ${esc(v.ch[nx].n)}</button>` : ""}</div>`; })()}
    ${favs || n("retravailler") ? `<div class="chips" style="margin-top:10px"><button class="chip" data-act="vf" data-v="" aria-pressed="${!f}">Toutes</button>${favs ? `<button class="chip" data-act="vf" data-v="fav" aria-pressed="${f === "fav"}">Favoris · ${favs}</button>` : ""}${n("retravailler") ? `<button class="chip" data-act="vf" data-v="tr" aria-pressed="${f === "tr"}">À retravailler · ${n("retravailler")}</button>` : ""}</div>` : ""}
    <div class="vch">${L.map(({c, i, k}, j) => { const x = vk(k), st = vkStatus(k), isT = T && T.v === v.id && T.c === i, cap = capUrl[k], chap = c.chap && c.chap !== L[j - 1]?.c.chap ? `<h3 class="vc-chap">${esc(c.chap)}</h3>` : "";
      return chap + swipe(`<button class="card vc vrow swc" id="vc${i}" data-act="go" data-tab="ecole" data-sub="fiche:${v.id}:${i}">${cap ? `<img class="vc-img" src="${cap}" alt="">` : `<span class="vc-n">${i + 1}</span>`}<span><b>${esc(c.n)}</b><small>${c.pos ? esc(c.pos) + " · " : ""}${mmss(c.t)}${isT ? " · à tester" : ""}</small><em style="--k:${VST[st][1]}">${VST[st][0]}${x.note ? " · note" : ""}</em></span>${x.fav ? `<i class="vc-fav">${I.heart}</i>` : ""}${I.chev}</button>`, "fiche", `${v.id}:${i}`); }).join("")}</div>
    <p class="small">${v.rel?.ecoute === "whisper" ? "Fiches écrites par Claude à partir de ce que dit l'instructeur (écoute Whisper)" : v.raw ? "Fiches tirées de ce que dit l'instructeur" : `Fiches écrites à partir des sous-titres (${esc(v.lang)})`}. Touche une fiche pour l'étudier avec son extrait en boucle.</p>
    ${v.rel && !v.chk ? `<details class="v-about"${state.vAbout ? " open" : ""}><summary>À propos de l'analyse</summary><p class="small v-rel">${esc(relTxt(v.rel))}</p>${v.rel.diag ? relDiag(v.rel.diag) : ""}</details>` : ""}
    ${v.termes?.length ? `<details class="fs vc-termes"><summary>Termes techniques · ${v.termes.length}</summary><dl>${v.termes.map(([a, b]) => `<dt>${esc(a)}</dt><dd>${esc(b)}</dd>`).join("")}</dl></details>` : ""}
    <button class="btn block" style="margin-top:12px" data-act="qz-open" data-k="${v.id}">${I.check}S'entraîner sur ce cours</button>
    ${v.src === "file" ? `<button class="btn block line" style="margin-top:8px" data-act="g-redo" data-k="${v.id}">Refaire l'analyse</button>` : ""}
    <button class="btn block line" style="margin-top:8px" data-act="go" data-tab="ecole" data-sub="edit:${v.id}:new${v.ch.length - 1}">${I.add}Ajouter une fiche</button>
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
  del(id, st){ return this.run("readwrite", s => s.delete(id), st); }
};
const vMem = {}, vInfo = {};
/* 2.56.6 : une nouvelle analyse publiée à côté de son cours (P().valias : nouvel id → cours d'origine) lit la vidéo du cours d'origine */
const vAlias = id => P().valias?.[id] || null;
const vSame = id => { const r = vAlias(id) || id; return [r, ...Object.keys(P().valias || {}).filter(x => P().valias[x] === r)]; };
async function vBlob(id){ if (vMem[id]) return vMem[id]; try { const a = vAlias(id), b = await VDB.get(id) || (a ? await VDB.get(a) : null); if (b) vMem[id] = b; return b || null; } catch { return null; } }
async function vLocalCheck(id){ const b = await vBlob(id), had = vInfo[id]; vInfo[id] = b ? {size:b.size, saved:!vMem[id]?.temp} : null;
  if (JSON.stringify(had) !== JSON.stringify(vInfo[id]) && (state.sub || "").includes(":" + id)) render(); }
const mb = n => n >= 1e9 ? f1(n / 1e9) + " Go" : Math.round(n / 1e6) + " Mo";
function vLocalCard(v, mini){
  const inf = vInfo[v.id]; mini = mini && !inf && !v.yt;
  return `<div class="card vloc${mini ? " vloc-mini" : ""}">${inf ? `<div class="row" style="justify-content:space-between;flex-wrap:nowrap;gap:10px"><div><b>Vidéo sur ce téléphone</b><small>${mb(inf.size)}${inf.saved ? "" : " · à rechoisir à la prochaine ouverture"}</small></div><button class="btn sm sec" data-act="v-at" data-k="${v.id}" data-v="0">${I.play}Lire</button></div>
      <button class="linkbtn" style="margin-top:8px" data-act="v-del" data-k="${v.id}">Retirer la vidéo du téléphone</button>`
    : v.yt ? `<b>Lecture depuis YouTube</b><small>Les extraits se lisent dans l'app, avec une connexion. Pour regarder hors ligne : si le fichier de cette vidéo est sur ton téléphone, choisis-le ici, il prendra le relais.</small>
      <label class="btn sm sec block" style="margin-top:10px">${I.add}Choisir le fichier vidéo<input type="file" accept="video/*,.mp4,.mov,.m4v,.webm,.flv,.avi,.3gp,.mpg" data-vfile="${v.id}" hidden></label>`
    : mini ? `<div><b>Vidéo absente du téléphone</b><small>Choisis-la une fois pour voir l'extrait ici.</small></div><label class="btn sm sec">${I.add}Choisir<input type="file" accept="video/*,.mp4,.mov,.m4v,.webm,.flv,.avi,.3gp,.mpg" data-vfile="${v.id}" hidden></label>`
    : `<b>Regarder dans l'app</b><small>Mets le fichier de la vidéo dans Fichiers (depuis ton ordinateur, ou par AirDrop depuis un partenaire qui l'a déjà), puis choisis-le ici une fois. Il reste sur ce téléphone.</small>
      <label class="btn sm block" style="margin-top:10px">${I.add}Choisir le fichier vidéo<input type="file" accept="video/*,.mp4,.mov,.m4v,.webm,.flv,.avi,.3gp,.mpg" data-vfile="${v.id}" hidden></label>`}</div>`;
}
async function vSave(id, file){
  toast("Enregistrement de la vidéo…", null, null, 60000);
  try { await VDB.put(id, file); vMem[id] = file; toast("Vidéo enregistrée sur ce téléphone."); }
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
