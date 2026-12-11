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
  const hide = new Set(P().vhide || []); for (let i = VIDEOS.length - 1; i >= 0; i--) if (hide.has(VIDEOS[i].id)) { gone[VIDEOS[i].id] = VIDEOS[i].local ? orig[VIDEOS[i].id] || VIDEOS[i] : VIDEOS[i]; VIDEOS.splice(i, 1); }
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
    const sg = P().vseg?.[ko]; if (sg && ko !== kn) delete P().vseg[ko]; });
  Object.values(P().vres || {}).forEach(r => { if (r.v === a.id && map[r.c] != null) r.c = map[r.c]; });
  if (P().vtest?.v === a.id && map[P().vtest.c] != null) P().vtest.c = map[P().vtest.c];
  if (typeof capTried === "object") { delete capTried[b.id]; delete capRan[b.id]; }
}
/* Lecture d'un fichier de fiches : contrôle de forme, rien n'est deviné. Renvoie {course} ou {err}. */
function courseParse(txt){
  let o; try { o = JSON.parse(String(txt).replace(/^﻿/, "").replace(/^```(json)?\s*|\s*```\s*$/g, "")); } catch { return {err:"Ce n'est pas un fichier de fiches lisible (JSON invalide)."}; }
  if (o && o.kuzushi !== "cours") return {err:"Ce fichier n'est pas un cours Kuzushi (il manque \"kuzushi\": \"cours\")."};
  const str = (x, n = 300) => typeof x === "string" ? x.trim().slice(0, n) : "", sec = x => Number.isFinite(+x) && +x >= 0 ? Math.round(+x) : null;
  const SRC = x => { x = String(x || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, ""); return x.startsWith("vu") ? "vu" : x.startsWith("ded") ? "deduit" : null; };
  const pairs = a => (Array.isArray(a) ? a : []).map(z => { const p = Array.isArray(z) ? [str(z[0]), sec(z[1]), SRC(z[2])] : z && typeof z === "object" ? [str(z.texte ?? z.text), sec(z.seconde ?? z.s), SRC(z.source ?? z.src)] : [str(z), null, null]; if (!p[2]) p.length = 2; return p; }).filter(z => z[0]);
  const list = a => (Array.isArray(a) ? a : []).map(z => str(z)).filter(Boolean).slice(0, 12);
  const n = str(o.n, 120); if (!n) return {err:"Le cours n'a pas de titre (champ \"n\")."};
  const ch = (Array.isArray(o.ch) ? o.ch : []).map(c => ({t:sec(c.t), n:str(c.n, 80), pos:str(c.pos, 120), idee:str(c.idee, 400),
    det:pairs(c.det).filter(z => z[1] != null), ctrl:list(c.ctrl), grip:list(c.grip), appui:list(c.appui), err:list(c.err), react:list(c.react), next:list(c.next), instr:list(c.instr), pourquoi:list(c.pourquoi), test:str(c.test, 200), doute:pairs(c.doute), chap:str(c.chap, 60),
    retire:(Array.isArray(c.retire) ? c.retire : []).filter(Array.isArray).map(z => [str(z[0]), z[1] == null ? null : sec(z[1]), str(z[2], 160)]).filter(z => z[0]).slice(0, 40)}))
    .filter(c => c.n && c.t != null).sort((a, b) => a.t - b.t);
  if (!ch.length) return {err:"Aucune fiche valable : chaque fiche demande au moins un nom (\"n\") et une seconde de début (\"t\")."};
  const dup = ch.find((c, i) => ch.findIndex(d => d.n === c.n) !== i); if (dup) return {err:`Deux fiches portent le même nom : « ${dup.n} ».`};
  const dur = sec(o.dur) || ch[ch.length - 1].t + 60;
  ch.forEach(c => { dmerge(c); ["ctrl", "grip", "appui", "err", "react", "next", "instr", "pourquoi", "retire"].forEach(f => { if (!c[f]?.length) delete c[f]; }); ["test", "chap", "pos", "idee"].forEach(f => { if (!c[f]) delete c[f]; }); });
  const termes = (Array.isArray(o.termes) ? o.termes : []).map(z => Array.isArray(z) ? [str(z[0], 60), str(z[1], 120)] : z && typeof z === "object" ? [str(z.terme, 60), str(z.fr, 120)] : null).filter(z => z && z[0] && z[1]).slice(0, 60);
  return {course:{id:str(o.id, 60) ? slug(o.id) : slug(n + "-" + str(o.a, 40)), n, a:str(o.a, 80) || "Inconnu", dur, lang:str(o.lang, 60) || "transcription", d:str(o.d, 500), ...(str(o.disc, 30) ? {disc:str(o.disc, 30)} : {}), ...(termes.length ? {termes} : {}), ...(o.raw === true ? {raw:true} : {}), src:/^[\w-]{11}$/.test(o.yt || "") ? "youtube" : "file", ...(/^[\w-]{11}$/.test(o.yt || "") ? {yt:o.yt, url:`https://www.youtube.com/watch?v=${o.yt}`} : {}), ...(/^BV\w{10}$/.test(o.bv || "") ? {bv:o.bv, src:"bilibili"} : {}), ch, valide:!!o.valide}};
}
function courseAddSheet(){
  const ok = typeof gemKey === "function" && gemKey(), cl = typeof clOn === "function" && clOn();
  /* 2.57 : avec Claude branché, une vidéo en fichier part sur GitHub (Whisper écoute, Claude écrit) : c'est le meilleur chemin, il passe en premier */
  const lang = cl || typeof TRP === "function" && TRP() ? `<div class="field" style="margin-top:8px"><label for="g-lang">Langue de l'instructeur</label><select class="input" id="g-lang" data-glang="1">${[["en-US", "Anglais"], ["fr-FR", "Français"], ["pt-BR", "Portugais"], ["es-ES", "Espagnol"], ["zh-CN", "Chinois"], ["ja-JP", "Japonais"], ["ru-RU", "Russe"]].map(([v, l]) => `<option value="${v}"${gLang() === v ? " selected" : ""}>${l}</option>`).join("")}</select></div>` : "";
  const file = `<h3 class="ca-or"${cl ? ' style="margin-top:6px"' : ""}>${cl ? "Vidéo du cours" : "Vidéo Bilibili ou fichier"}</h3>
    <p class="small">${cl ? "Choisis le fichier vidéo : il reste sur ton téléphone (lecture hors ligne) et part sur ton GitHub, de préférence en wifi. Là-bas, Whisper écoute tout le cours et Claude écrit les fiches. Une fois l'envoi fini, tu peux fermer l'app." : "Télécharge la vidéo, puis choisis-la : elle reste sur ton téléphone (lecture hors ligne) et part chez Google pour l'analyse, de préférence en wifi."}</p>
    ${lang}<label class="btn block${cl ? "" : " sec"}" style="margin-top:8px">${I.upload}Choisir le fichier vidéo<input type="file" accept="video/*,.mp4,.mov,.m4v,.webm,.flv,.avi,.3gp,.mpg" data-gfile="1" hidden></label>
    <p class="small g-fst" id="g-fst" role="status" hidden></p>`;
  const yt = `${cl ? `<h3 class="ca-or">Lien YouTube</h3>` : ""}<div class="field" style="margin-top:10px"><label for="g-url">Lien d'une vidéo YouTube</label><div class="ga-url"><input class="input" id="g-url" inputmode="url" placeholder="https://youtu.be/…" autocomplete="off" autocapitalize="off"><button class="btn sm sec" data-act="g-paste">Coller</button></div></div>
    <p class="small" id="g-err" style="color:var(--warn-ink);margin:6px 0 0"></p>
    <button class="btn block${cl ? " sec" : ""}" style="margin-top:8px" data-act="g-new">Analyser et créer les fiches</button>
    <p class="small" style="margin-top:6px">${cl ? "YouTube bloque GitHub : pour un lien, c'est Gemini qui écoute, et il se trompe plus souvent. Si tu peux, télécharge la vidéo et choisis le fichier" : "Gemini écoute la vidéo, puis écrit les fiches"}${ok ? "" : ` (il faut une fois ta <button class="linkbtn" data-act="go" data-tab="profil" data-sub="gemini">clé Gemini</button>)`}.</p>`;
  openSheet(`<h2>Ajouter un cours</h2>
    ${cl ? file + yt : yt + `<div class="note g-nocl-note"><b>Claude n'est pas branché sur ce téléphone.</b> Avec lui, une vidéo en fichier est écoutée par Whisper et les fiches sont bien plus complètes : <button class="linkbtn" data-act="go" data-tab="profil" data-sub="fiches-claude">brancher Claude</button> (ta clé GitHub).</div>` + file}
    <h3 class="ca-or">Fiches partagées par un pote</h3>
    <label class="btn block line" style="margin-top:8px">${I.upload}Importer un fichier de fiches<input type="file" accept="application/json,.json,.txt" data-cfile="1" hidden></label>`);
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
  view().innerHTML = backTo("ecole", "École") + H("Valider le cours", `${esc(c.n)} · ${esc(c.a)} · ${c.ch.length} fiches proposées. Rien n'est enregistré avant « Publier ».`) + `
    ${exists ? `<div class="note">Un cours du même nom existe déjà : publier le remplace. Tes statuts, notes et révisions restent, fiche par fiche, tant que le nom de la fiche ne change pas.</div>` : ""}
    <div class="card"><div class="field"><label for="c-n">Titre</label><input class="input" id="c-n" value="${esc(c.n)}" maxlength="120"></div></div>
    <div class="vch">${c.ch.map((f, i) => `<article class="card ci${S_.keep[i] ? "" : " off"}"><div class="ci-h"><span class="vc-n">${i + 1}</span><span><b>${esc(f.n)}</b><small>${esc(f.pos || "")} · ${mmss(f.t)}</small></span>
        <button class="chip" data-act="ci-keep" data-v="${i}" aria-pressed="${S_.keep[i]}">${S_.keep[i] ? "Gardée" : "Écartée"}</button></div>
      ${S_.keep[i] ? `${f.idee ? `<p class="ci-i">${esc(f.idee)}</p>` : ""}<ul class="ci-d">${f.det.map(([t, s]) => `<li><i>${mmss(s)}</i>${esc(t)}</li>`).join("")}</ul>` : ""}</article>`).join("")}</div>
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
