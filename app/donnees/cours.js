/* Tako · donnees/cours.js
   Tes cours vidéo et leurs fiches : les lire, les ranger, les mettre à niveau, savoir où tu en es de chacune. */
"use strict";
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
/* 2.59 : un cours sans image (Bilibili, fichier sans capture) reçoit une couverture : un dégradé dont la teinte vient de son nom, et le nom de l'instructeur (2.136) */
/* 2.121 : le nom de l'instructeur seul : sans « (analyse vidéo) », et rien quand il est inconnu */
function vAuthor(v){ const a = String(v?.a || "").replace(/\s*\((?:analyse|vid[ée]o|transcription|whisper|youtube)[^)]*\)\s*/gi, " ").trim();
  return /^(?:inconnu|instructeur(?: non nomm[ée]| inconnu)?|non nomm[ée]|anonyme|\?|-)?$/i.test(a) ? "" : a; }/* ============================== ÉTUDE D'UNE FICHE ==============================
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
function vkStatus(k){ const x = vk(k); if (VST[x.st]) return x.st; if (x.know === 2 && x.prac === 2) return "maitrise"; return x.know || x.prac ? "cours" : "apprendre"; }
function vkSetStatus(k, st){ const x = vk(k), h = [...(x.h || []), [today(), st]].slice(-30); vkSet(k, {st, h, ...(x.stAt ? {} : {stAt:today()})}); annonce("fiche-statut", k, st); }
/* la fin d'une étape : le début de la première étape qui commence après elle dans la vidéo, sinon la fin de l'extrait */
const stepEnd = (S, n, fe) => { const t = +S[n][1], A = S.map(z => +z[1]).filter(x => Number.isFinite(x) && x > t); return A.length ? Math.min(...A) : fe; };
const allFiches = () => (typeof vSync === "function" && vSync(), VIDEOS).flatMap(v => v.ch.map((c, i) => ({v, c, i, k:fkey(v, i)})));/* ============================== AJOUTER UN COURS ==============================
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
  annonce("cours-remplace", b.id);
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
/* 2.56.1 : retirer un cours (le tien, ou un cours livré avec l'app) ou une fiche, de partout, avec « Annuler » */
function courseRemove(id, video){ const v = vidOf(id); if (!v) return;
  const before = {c:JSON.stringify(myCourses()), h:[...(P().vhide || [])]}, builtIn = !v.local || v.over;
  P().courses = myCourses().filter(c => c.id !== id); if (builtIn) P().vhide = [...new Set([...(P().vhide || []), id])];
  persist(); vSync(); if (state.tab === "ecole" && String(state.sub || "").includes(id)) go("ecole", null); else render();
  /* la vidéo ne part qu'une fois le délai d'« Annuler » passé, et jamais si une autre analyse s'en sert */
  let garde = !video; if (video) setTimeout(() => { if (!garde && !vidOf(id)) vSeules().then(L => L.some(z => z.id === id) && vSeulesOff([id])); }, 8000);
  toast(`« ${v.n} » retiré${video ? ", avec sa vidéo" : ""}.`, "Annuler", () => { garde = true; P().courses = JSON.parse(before.c); P().vhide = before.h; persist(); vSync(); render(); }, 7000); }
function ficheRemove(id, i){ const v = vidOf(id); if (!v || !v.ch[i]) return; if (v.ch.length < 2) return courseRemove(id);
  const before = JSON.stringify(myCourses()), n = v.ch[i].n, {local, over, ...base} = v;
  courseSave({...base, ch:v.ch.filter((c, j) => j !== i)}, null);
  if (String(state.sub || "").startsWith(`fiche:${id}:`)) go("ecole", "video:" + id); else render();
  toast(`Fiche « ${n} » supprimée.`, "Annuler", () => { P().courses = JSON.parse(before); persist(); vSync(); render(); }, 7000); }
function courseUnhide(){ P().vhide = []; persist(); vSync(); render(); toast("Cours rétablis."); }
function courseDelete(id){ const over = vidOf(id)?.over; P().courses = myCourses().filter(c => c.id !== id); persist(); vSync();
  if (over) { go("ecole", "video:" + id); toast("Fiches d'origine rétablies."); } else { go("ecole", null); toast("Cours retiré. Tes notes et statuts sont gardés s'il revient."); } }
/* Un cours pris : celui de la bibliothèque est-il plus récent ? */
const bibMine = bid => VIDEOS.find(v => v.bib?.id === bid);
