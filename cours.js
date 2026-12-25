/* ============================== AJOUTER UN COURS ==============================
   Gratuit, sans serveur : la vidéo reste sur le téléphone, les fiches arrivent en fichier JSON.
   1. Sur l'ordinateur, le kit outils/analyse-cours prépare la transcription et des planches d'images horodatées.
   2. Dans une conversation Claude, avec la consigne du kit, ces fichiers deviennent un fichier de fiches.
   3. Ici : import, validation fiche par fiche (les points incertains sont marqués et décidés un par un), publication.
   Un cours publié se partage aux partenaires en fichier (sans la vidéo) ; chez eux, il s'importe tel quel. */
const myCourses = () => P().courses || [];
/* Les cours ajoutés rejoignent ceux livrés avec l'app. Un cours livré que l'utilisateur a corrigé est remplacé par sa copie ;
   retirer la copie fait revenir l'original. Reconstruit seulement quand la liste change (elle est remplacée à chaque
   écriture) : les objets gardent leur identité entre deux appels. */
function vSync(){
  const C = P().courses || null, H = (P().vhide || []).join(","); if (vSync.ref === C && vSync.h === H && vSync.done) return; vSync.ref = C; vSync.h = H; vSync.done = true;
  const orig = vSync.orig ||= {}, gone = vSync.gone ||= {};
  /* 2.56.1 : un cours livré avec l'app peut être retiré (masqué) ; il revient si tu le rétablis */
  Object.keys(gone).forEach(id => { if (!VIDEOS.some(x => x.id === id)) VIDEOS.push(gone[id]); delete gone[id]; });
  for (let i = VIDEOS.length - 1; i >= 0; i--) if (VIDEOS[i].local) { const o = orig[VIDEOS[i].id]; if (o) VIDEOS[i] = o; else VIDEOS.splice(i, 1); }
  myCourses().forEach(c => { const i = VIDEOS.findIndex(v => v.id === c.id), x = {...c, local:true};
    if (i >= 0) { if (!VIDEOS[i].local) orig[c.id] = VIDEOS[i]; x.over = !!orig[c.id]; VIDEOS[i] = x; } else VIDEOS.push(x); });
  /* 2.59 : un cours livré avec l'app n'apparaît pas en double quand tu as ta propre version écoutée par Whisper de la même vidéo */
  const mine = myCourses().filter(c => c.rel?.ecoute === "whisper" && !c.side), same = (v, c) => c.id !== v.id && (v.bv && c.bv === v.bv || v.yt && c.yt === v.yt || c.src === "file" && v.dur && Math.abs((c.dur || 0) - v.dur) <= 3);
  const hide = new Set([...(P().vhide || []), ...VIDEOS.filter(v => !v.local && mine.some(c => same(v, c))).map(v => v.id)]); for (let i = VIDEOS.length - 1; i >= 0; i--) if (hide.has(VIDEOS[i].id)) { gone[VIDEOS[i].id] = VIDEOS[i].local ? orig[VIDEOS[i].id] || VIDEOS[i] : VIDEOS[i]; VIDEOS.splice(i, 1); }
  vSnap();
}
/* Cours livrés avec l'app : quand une mise à jour en change les fiches (meilleures fiches pour tout le monde), la progression
   de chacun suit le moment de la vidéo, comme quand on refait un cours. Une photo des fiches est gardée pour comparer. */
function vSnap(){
  const p = typeof P === "function" && P(); if (!p) return; const S = p.vsnap ||= {}; let ch = false;
  VIDEOS.forEach(v => { if (v.local) return; const now = v.ch.map(c => [c.n, c.t]), old = S[v.id];
    if (old && JSON.stringify(old) !== JSON.stringify(now)) ficheMigrate({id:v.id, ch:old.map(([n, t]) => ({n, t}))}, v);
    if (!old || JSON.stringify(old) !== JSON.stringify(now)) { S[v.id] = now; ch = true; } });
  if (ch) persist();
}
/* Écrit un cours (nouveau, corrigé, ou refait par Claude) en gardant la progression de l'utilisateur :
   notes, statuts, révisions et résultats « à tester » suivent le moment de la vidéo, même si la fiche change de nom. */
function courseSave(c, prev){
  if (prev) ficheMigrate(prev, c);
  const {valide, local, over, ...clean} = c; if (P().vhide?.includes(c.id)) P().vhide = P().vhide.filter(x => x !== c.id); /* un cours retiré qui revient (réimport) */
  P().courses = [...myCourses().filter(x => x.id !== c.id), {...clean, added:clean.added || today(), edited:prev ? today() : clean.edited}]; persist(); vSync();
}
/* Pour chaque ancienne fiche : la nouvelle qui couvre son début (sinon la plus proche) reçoit ses données, si elle n'en a pas. */
function ficheMigrate(a, b){
  const VK_ = P().vk ||= {}, at = t => { let j = 0; b.ch.forEach((c, i) => { if (c.t <= t + 1) j = i; }); return j; }, map = {};
  a.ch.forEach((c, i) => { const j = at(c.t); map[i] = j; const ko = a.id + "/" + slug(c.n), kn = b.id + "/" + slug(b.ch[j].n);
    if (ko !== kn && VK_[ko] && !VK_[kn]) { VK_[kn] = VK_[ko]; delete VK_[ko]; }
    /* 2.132.1 : deux anciennes fiches réunies en une : la note et le favori de la seconde suivent aussi */
    else if (ko !== kn && VK_[ko] && !b.ch.some(x => slug(x.n) === slug(c.n))) { const o = VK_[ko], x = VK_[kn], nt = String(o.note || "").trim();
      if (nt && !String(x.note || "").includes(nt)) x.note = [x.note, nt].filter(Boolean).join("\n\n"); if (o.fav) x.fav = true; delete VK_[ko]; }
    const sg = P().vseg?.[ko]; if (sg && ko !== kn) delete P().vseg[ko]; });
  Object.values(P().vres || {}).forEach(r => { if (r.v === a.id && map[r.c] != null) r.c = map[r.c]; });
  if (P().vtest?.v === a.id && map[P().vtest.c] != null) P().vtest.c = map[P().vtest.c];
  if (typeof capTried === "object") { delete capTried[b.id]; delete capRan[b.id]; }
}
/* Lecture d'un fichier de fiches : contrôle de forme, rien n'est deviné. Renvoie {course} ou {err}. */
/* Format « resultats » du dépôt kuzushi-fiches → cours Tako (mêmes rubriques, étapes datées). */
function resultatVersCours(o){
  const GLS = ["ctrl", "grip", "appui", "err", "react", "next", "instr", "pourquoi"], GL1 = ["idee", "pos", "test"];
  const ch = (Array.isArray(o.ch) ? o.ch : []).map(c => {
    const g = {t:c.t, n:c.n, ...(c.chap ? {chap:String(c.chap).slice(0, 60)} : {}), ...(c.type === "base" ? {type:"base"} : {})}, det = [];
    (Array.isArray(c.l) ? c.l : []).forEach(x => {
      const r = String(x?.r || "etape"), tx = String(x?.texte || "").trim(); if (!tx) return;
      if (r === "vers") { if (!g.vers) g.vers = tx; return; }
      if (r === "voir") { (g.voir ||= []).push([tx, Number.isFinite(+x.s) ? Math.round(+x.s) : (+c.t || 0)]); return; }
      if (r === "vu" && x.sur != null) return; /* 2.134 : attaché à son étape, plus bas */
      if (r === "vu") { if (Number.isFinite(+x.s)) det.push([tx, Math.round(+x.s), "vu"]); return; }
      if (r === "etape") { det.push([tx, Number.isFinite(+x.s) ? Math.round(+x.s) : (Number.isFinite(+c.t) ? Math.max(0, Math.round(+c.t)) : null)]); return; }
      if (GL1.includes(r)) { if (!g[r]) g[r] = tx; return; }
      if (GLS.includes(r)) (g[r] ||= []).push(tx);
    });
    { const L = Array.isArray(c.l) ? c.l : [], E = L.filter(x => String(x?.r || "etape") === "etape"), S = L.filter(x => (x?.r === "pourquoi" || x?.r === "err") && E[+x.sur - 1]?.texte && x.texte).map(x => [x.texte, E[+x.sur - 1].texte]); if (S.length) g.sur = S; /* 2.133 */
      const V = L.filter(x => x?.r === "vu" && Number.isFinite(+x.s) && E[+x.sur - 1]?.texte && x.texte).map(x => [x.texte, +x.s, E[+x.sur - 1].texte]); if (V.length) g.vus = V; }
    g.det = det.filter(d => d[1] != null); /* 2.131 : dans l'ordre du geste, pas de la vidéo */
    return g;
  }).filter(c => c.n && c.t != null && c.det.length);
  const termes = (Array.isArray(o.termes) ? o.termes : []).map(x => Array.isArray(x) ? [x[0], x[1]] : x?.terme ? [x.terme, x.fr || x.terme] : null).filter(x => x && x[0] && x[1]);
  return {kuzushi:"cours", v:1, valide:!!o.valide, ...o, n:o.n || o.titre, ...(termes.length ? {termes} : {}), ch};
}
function courseParse(txt){
  let o; try { o = JSON.parse(String(txt).replace(/^﻿/, "").replace(/^```(json)?\s*|\s*```\s*$/g, "")); } catch { return {err:"Ce n'est pas un fichier de fiches lisible (JSON invalide)."}; }
  /* Les fiches écrites ailleurs (dépôt kuzushi-fiches, IA locale, Ollama) arrivent au format resultats/<id>.json :
     {n,a,lang,disc,d,termes,ch:[{t,n,chap,l:[{r,texte,ids,cite}]}]}. On les range comme un cours Tako. */
  if (o && o.kuzushi !== "cours" && Array.isArray(o.ch) && o.ch.some(c => Array.isArray(c?.l))) o = resultatVersCours(o);
  if (o && o.kuzushi !== "cours") return {err:"Ce fichier n'est pas un cours Tako (il manque \"kuzushi\": \"cours\")."};
  const str = (x, n = 300) => typeof x === "string" ? x.trim().slice(0, n) : "", sec = x => Number.isFinite(+x) && +x >= 0 ? Math.round(+x) : null;
  const SRC = x => { x = String(x || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, ""); return x.startsWith("vu") ? "vu" : x.startsWith("ded") ? "deduit" : null; };
  const pairs = a => (Array.isArray(a) ? a : []).map(z => { const p = Array.isArray(z) ? [str(z[0]), sec(z[1]), SRC(z[2])] : z && typeof z === "object" ? [str(z.texte ?? z.text), sec(z.seconde ?? z.s), SRC(z.source ?? z.src)] : [str(z), null, null]; if (!p[2]) p.length = 2; return p; }).filter(z => z[0]);
  const list = a => (Array.isArray(a) ? a : []).map(z => str(z)).filter(Boolean).slice(0, 12);
  const n = str(o.n, 120); if (!n) return {err:"Le cours n'a pas de titre (champ \"n\")."};
  const ch = (Array.isArray(o.ch) ? o.ch : []).map(c => ({t:sec(c.t), n:str(c.n, 80), pos:str(c.pos, 120), idee:str(c.idee, 400),
    det:pairs(c.det).filter(z => z[1] != null), ctrl:list(c.ctrl), grip:list(c.grip), appui:list(c.appui), err:list(c.err), react:list(c.react), next:list(c.next), instr:list(c.instr), pourquoi:list(c.pourquoi), test:str(c.test, 200), voir:pairs(c.voir).filter(z => z[1] != null).slice(0, 3), doute:pairs(c.doute), chap:str(c.chap, 60), type:c.type === "base" ? "base" : "", vers:str(c.vers, 80), sur:(Array.isArray(c.sur) ? c.sur : []).filter(Array.isArray).map(z => [str(z[0]), str(z[1])]).filter(z => z[0] && z[1]).slice(0, 24),
    vus:(Array.isArray(c.vus) ? c.vus : []).filter(Array.isArray).map(z => [str(z[0]), sec(z[1]), str(z[2])]).filter(z => z[0] && z[1] != null && z[2]).slice(0, 12),
    retire:(Array.isArray(c.retire) ? c.retire : []).filter(Array.isArray).map(z => [str(z[0]), z[1] == null ? null : sec(z[1]), str(z[2], 160)]).filter(z => z[0]).slice(0, 40)}))
    .filter(c => c.n && c.t != null).sort((a, b) => a.t - b.t);
  if (!ch.length) return {err:"Aucune fiche valable : chaque fiche demande au moins un nom (\"n\") et une seconde de début (\"t\")."};
  const dup = ch.find((c, i) => ch.findIndex(d => d.n === c.n) !== i); if (dup) return {err:`Deux fiches portent le même nom : « ${dup.n} ».`};
  const dur = sec(o.dur) || ch[ch.length - 1].t + 60;
  ch.forEach(c => { dmerge(c); ["ctrl", "grip", "appui", "err", "react", "next", "instr", "pourquoi", "voir", "retire", "sur", "vus"].forEach(f => { if (!c[f]?.length) delete c[f]; }); ["test", "chap", "pos", "idee", "type", "vers"].forEach(f => { if (!c[f]) delete c[f]; }); });
  /* 3.1 : les vidéos d'une liste, dans l'ordre et bout à bout ; une seule qui cloche, et le cours n'en garde aucune (rien ne s'ouvrirait au bon endroit) */
  const vids = (Array.isArray(o.vids) ? o.vids : []).slice(0, 99).map(z => Array.isArray(z) && /^[\w-]{11}$/.test(z[0] || "") ? [z[0], sec(z[1]), sec(z[2]), str(z[3], 120)] : null), vok = vids.length > 1 && vids.every((z, i) => z && z[1] != null && z[2] > 0 && z[1] === (i ? vids[i - 1][1] + vids[i - 1][2] : 0));
  if (vok) o.yt = vids[0][0];
  const termes = (Array.isArray(o.termes) ? o.termes : []).map(z => Array.isArray(z) ? [str(z[0], 60), str(z[1], 120)] : z && typeof z === "object" ? [str(z.terme, 60), str(z.fr, 120)] : null).filter(z => z && z[0] && z[1]).slice(0, 60);
  return {course:{id:str(o.id, 60) ? slug(o.id) : slug(n + "-" + str(o.a, 40)), n, a:str(o.a, 80) || "Inconnu", dur, lang:str(o.lang, 60) || "transcription", d:str(o.d, 500), ...(str(o.disc, 30) ? {disc:str(o.disc, 30)} : {}), ...(termes.length ? {termes} : {}), ...(o.raw === true ? {raw:true} : {}), src:/^[\w-]{11}$/.test(o.yt || "") ? "youtube" : "file", ...(/^[\w-]{11}$/.test(o.yt || "") ? {yt:o.yt, url:`https://www.youtube.com/watch?v=${o.yt}`} : {}), ...(vok ? {vids, ...(o.liste?.id && /^[\w-]{12,60}$/.test(o.liste.id) ? {liste:{id:o.liste.id, ...(sec(o.liste.de) > 1 ? {de:sec(o.liste.de)} : {}), ...(sec(o.liste.a) ? {a:sec(o.liste.a)} : {})}, url:"https://www.youtube.com/playlist?list=" + o.liste.id} : {})} : {}), ...(/^BV\w{10}$/.test(o.bv || "") ? {bv:o.bv, src:"bilibili"} : {}), ch, valide:!!o.valide}};
}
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
/* Un lien YouTube suffit (2.101 : le PC de la maison récupère le son, Whisper écoute, Claude écrit) ; la vidéo en fichier part
   sur GitHub (2.58). Sans GitHub, le lien passe par Gemini (2.100), qui reste un secours avec.
   2.148 : un champ, un bouton ; ce qui sert rarement (fiches reçues, langue, secours) attend dans « Plus ». */
function courseAddSheet(){
  const cl = typeof clOn === "function" && clOn(), fst = `<p class="small g-fst" id="g-fst" role="status" hidden></p>`;
  const recu = `<label class="btn block sec">${I.upload}Importer un fichier de fiches<input type="file" accept="application/json,.json,.txt" data-cfile="1" hidden></label><button class="btn block sec" data-act="c-paste">Coller les fiches d'une IA</button>`;
  openSheet(`<h2>Ajouter un cours</h2><div class="ca">` + (cl ? `
    <input class="input" id="g-url" type="url" inputmode="url" autocomplete="off" aria-label="Lien YouTube du cours" placeholder="Colle un lien YouTube"><div id="g-pl" hidden></div>
    <button class="btn block cta" data-act="g-lien">Faire les fiches</button>${fst}
    <p class="small">Whisper écoute tout le cours, puis ${clCfg().ami ? "ton IA" : "Claude"} écrit les fiches. Tu peux fermer l'app.</p>
    <label class="btn block sec">${I.upload}Choisir une vidéo<input type="file" accept="video/*,.mp4,.mov,.m4v,.webm,.flv,.avi,.3gp,.mpg" data-gfile="1" hidden></label>
    <p class="small">Elle reste sur ${ICI()} et part sur ton GitHub, de préférence en wifi.</p>
    <details class="fk-plus"><summary>Plus</summary><div class="ca">
      <h3>Des fiches toutes faites</h3>${recu}
      <div class="field"><label for="g-lang">Langue de l'instructeur</label><select class="input" id="g-lang" data-glang="1">${[["en-US", "Anglais"], ["fr-FR", "Français"], ["pt-BR", "Portugais"], ["es-ES", "Espagnol"], ["zh-CN", "Chinois"], ["ja-JP", "Japonais"], ["ru-RU", "Russe"]].map(([v, l]) => `<option value="${v}"${gLang() === v ? " selected" : ""}>${l}</option>`).join("")}</select></div>
      <h3>Un lien Bilibili</h3><p class="small">Télécharge d'abord la vidéo sur ton téléphone, avec <button class="linkbtn" data-act="racc">le raccourci « Pour Tako »</button>, puis choisis-la ici.</p>
      <h3>Le PC est éteint pour longtemps</h3><p class="small">Gemini peut faire les fiches d'un lien YouTube, mais il entend moins bien que Whisper.</p><button class="btn block sec" data-act="yt-add">Passer par Gemini</button></div></details>`
  : `<button class="btn block cta" data-act="yt-add">Un lien YouTube</button>
    <p class="small">Gemini regarde la vidéo et écrit les fiches, Tako les vérifie. Gratuit, sans compte à créer.</p>${recu}${fst}
    <p class="small">Ta propre vidéo ? Il faut <button class="linkbtn" data-act="go" data-tab="profil" data-sub="fiches-claude">brancher Claude</button> sur ${ICI()}.</p>`) + `</div>`);
}
/* Une réponse d'IA collée (ou un fichier de fiches) : même contrôle qu'un fichier importé, puis validation avant publication. */
function coursePasteSheet(){
  openSheet(`<h2>Coller les fiches d'une IA</h2>
    <p class="small">Colle ici la réponse de l'IA (un JSON qui commence par « { ») ou un fichier de fiches Tako. Tako reconnaît les deux formats, puis te montre les fiches avant de publier.</p>
    <textarea id="c-paste" placeholder="Colle la réponse ici" spellcheck="false" style="height:160px;font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:16px"></textarea>
    <button class="btn block" style="margin-top:10px" data-act="c-paste-go">Vérifier ces fiches</button>
    <p class="small" id="c-paste-msg"></p>`);
}
function coursePasteGo(){
  const err = courseOpen($("#c-paste")?.value || ""), el = $("#c-paste-msg"); if (err && el) el.textContent = err;
}
/* Après lecture : un cours déjà validé (partagé par un partenaire) s'ajoute tel quel ; sinon, écran de validation. */
function courseOpen(txt){
  const r = courseParse(txt); if (r.err) return r.err;
  const c = r.course;
  if (c.valide) { coursePublish(c); return null; }
  state.cimp = {c, keep:c.ch.map(() => true)};
  closeSheet(); go("ecole", "import"); return null;
}
function renderImport(){
  const S_ = state.cimp; if (!S_) { state.sub = null; return renderVideos(); }
  const c = S_.c, nk = S_.keep.filter(Boolean).length, exists = VIDEOS.some(v => v.id === c.id);
  view().innerHTML = backTo("ecole", "Dojo") + H("Valider le cours", `${esc(c.n)} · ${esc(c.a)} · ${c.ch.length} fiches proposées. Rien n'est enregistré avant « Publier ».`) + `
    ${exists ? `<div class="note">Un cours du même nom existe déjà : publier le remplace. Tes statuts, notes et révisions restent, fiche par fiche, tant que le nom de la fiche ne change pas.</div>` : ""}
    <div class="card"><div class="field"><label for="c-n">Titre</label><input class="input" id="c-n" value="${esc(c.n)}" maxlength="120"></div></div>
    <div class="vch">${c.ch.map((f, i) => `<article class="card ci${S_.keep[i] ? "" : " off"}"><div class="ci-h"><span class="vc-n">${i + 1}</span><span><b>${esc(f.n)}</b><small>${esc(f.pos || "")} · ${vMm(c, f.t)}</small></span>
        <button class="chip" data-act="ci-keep" data-v="${i}" aria-pressed="${S_.keep[i]}">${S_.keep[i] ? "Gardée" : "Écartée"}</button></div>
      ${S_.keep[i] ? `${f.idee ? `<p class="ci-i">${esc(f.idee)}</p>` : ""}<ul class="ci-d">${f.det.map(([t, s]) => `<li><i>${vMm(c, s)}</i>${esc(t)}</li>`).join("")}</ul>` : ""}</article>`).join("")}</div>
    <button class="btn block" data-act="c-pub" ${nk ? "" : "disabled"}>Publier ${nk} fiche${nk > 1 ? "s" : ""}</button>
    <button class="btn block line" style="margin-top:8px" data-act="c-cancel">Abandonner</button>`;
}
/* Publication : les fiches gardées */
function courseFromImport(){
  const S_ = state.cimp, c = S_.c, n = ($("#c-n")?.value || c.n).trim().slice(0, 120) || c.n;
  return {...c, n, ch:c.ch.filter((f, i) => S_.keep[i])};
}
function coursePublish(c){
  vSync(); const prev = VIDEOS.find(v => v.id === c.id); courseSave(c, prev); state.cimp = null;
  go("ecole", "video:" + c.id); toast(`${c.ch.length} fiche${c.ch.length > 1 ? "s" : ""} publiée${c.ch.length > 1 ? "s" : ""}. Choisis la vidéo sur ce téléphone pour les extraits.`);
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
/* 2.56.1 : retirer un cours (le tien, ou un cours livré avec l'app) ou une fiche, de partout, avec « Annuler » */
function courseRemove(id){ const v = vidOf(id); if (!v) return;
  const before = {c:JSON.stringify(myCourses()), h:[...(P().vhide || [])]}, builtIn = !v.local || v.over;
  P().courses = myCourses().filter(c => c.id !== id); if (builtIn) P().vhide = [...new Set([...(P().vhide || []), id])];
  persist(); vSync(); if (state.tab === "ecole" && String(state.sub || "").includes(id)) go("ecole", null); else render();
  toast(`« ${v.n} » retiré.`, "Annuler", () => { P().courses = JSON.parse(before.c); P().vhide = before.h; persist(); vSync(); render(); }, 7000); }
function ficheRemove(id, i){ const v = vidOf(id); if (!v || !v.ch[i]) return; if (v.ch.length < 2) return courseRemove(id);
  const before = JSON.stringify(myCourses()), n = v.ch[i].n, {local, over, ...base} = v;
  courseSave({...base, ch:v.ch.filter((c, j) => j !== i)}, null);
  if (String(state.sub || "").startsWith(`fiche:${id}:`)) go("ecole", "video:" + id); else render();
  toast(`Fiche « ${n} » supprimée.`, "Annuler", () => { P().courses = JSON.parse(before); persist(); vSync(); render(); }, 7000); }
function courseUnhide(){ P().vhide = []; persist(); vSync(); render(); toast("Cours rétablis."); }
function courseDelete(id){ const over = vidOf(id)?.over; P().courses = myCourses().filter(c => c.id !== id); persist(); vSync();
  if (over) { go("ecole", "video:" + id); toast("Fiches d'origine rétablies."); } else { go("ecole", null); toast("Cours retiré. Tes notes et statuts sont gardés s'il revient."); } }

/* Demander à iOS de garder le stockage de l'app (vidéos, images) au lieu de pouvoir l'effacer quand la place manque. */
addEventListener("load", () => { try { navigator.storage?.persist?.().catch(() => {}); } catch {} });
