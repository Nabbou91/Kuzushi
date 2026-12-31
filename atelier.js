"use strict";
/* ============================== UNE VIDÉO → UN COURS ==============================
   2.58 : Gemini n'est plus utilisé. La vidéo du cours (un fichier sur le téléphone) part sur ton dépôt GitHub privé, en morceaux.
   Là-bas, Whisper écoute tout le cours (plusieurs machines en même temps), puis Claude écrit les fiches avec ton abonnement,
   en citant les phrases dites, se relit et passe le contrôle « verifie.js ». L'app récupère les fiches, les recontrôle
   (« la parole fait foi » : chaque ligne doit citer une phrase vraiment dite) et les publie.
   L'app n'a besoin d'être ouverte que pendant l'envoi de la vidéo : ensuite tout tourne sur GitHub, et les fiches arrivent
   à la prochaine ouverture. Un lien YouTube ne peut pas être analysé (YouTube bloque GitHub) : télécharge la vidéo. */
const GJOB = "kuzushi.gemjob"; /* nom gardé : une analyse en cours avant la 2.58 est reprise */
const gJob = () => { try { return JSON.parse(localStorage.getItem(GJOB) || "null"); } catch { return null; } };
const gSave = j => { try { j ? localStorage.setItem(GJOB, JSON.stringify(j)) : localStorage.removeItem(GJOB); } catch {} };
/* Fiches extraites : chaque ligne cite les phrases dites (identifiants « L12 ») d'où elle vient.
   Format volontairement plat (une liste de lignes par fiche, rubrique en étiquette, identifiants en simple texte) :
   le même format que celui que Claude écrit sur GitHub. */
const GRUB = ["etape", "vu", "idee", "pos", "ctrl", "grip", "appui", "err", "react", "next", "instr", "pourquoi", "test", "vers", "voir"];
/* 2.117 : l'arrivée d'une fiche (où mène l'action) : une position de la liste fermée, ou « Fin : … ». Pas de citation : c'est la structure du plan. */
const gVers = t => { t = String(t || "").trim().slice(0, 80); if (!t) return null; if (/^fin\s*:/i.test(t)) return "Fin : " + t.replace(/^fin\s*:\s*/i, "").trim(); const h = t.split(/[,;(:]/)[0]; return (typeof CRF_POS !== "undefined" && typeof jNorm === "function" && CRF_POS.find(b => jNorm(b) === jNorm(h))) || null; };
/* Lignes plates → fiches à rubriques (étapes et détails « det », listes, objectif…) */
/* Les noms de techniques mal traduits sont remis (headquarters, weave…), partout dans un cours */
const lexDeep = o => typeof lexFix !== "function" ? o : Array.isArray(o) ? o.map(lexDeep) : o && typeof o === "object" ? Object.fromEntries(Object.entries(o).map(([k, v]) => [k, /^(id|ids|yt|url|src|jid|s|t)$/.test(k) ? v : lexDeep(v)])) : lexFix(o);
function gFrom3(o){ if (!o || !Array.isArray(o.ch)) return null; o = lexDeep(o); const ids = x => String(Array.isArray(x) ? x.join(" ") : x || "").match(/L\d+/g) || [];
  const roles = typeof o.roles === "string" ? o.roles : o.roles && typeof o.roles === "object" ? [o.roles.attaquant && "attaquant : " + o.roles.attaquant, o.roles.partenaire && "partenaire : " + o.roles.partenaire].filter(Boolean).join(", ") : "";
  /* Tolère aussi des fiches à rubriques (det, grip…) */
  const it_ = x => typeof x === "string" ? {texte:x, ids:[]} : {texte:x?.texte, ids:ids(x?.ids)};
  return {...o, roles, ch:o.ch.map(f => { const g = {t:f.t, n:f.n, chap:f.chap, ...(f.type === "base" ? {type:"base"} : {}), det:gArr(f.det).map(d => ({...it_(d), source:d?.source === "vu" ? "vu" : "dit", ...(d?.source === "vu" ? {seconde:d.seconde ?? d.s} : {})}))};
    GLS.forEach(r => { if (Array.isArray(f[r])) g[r] = f[r].map(it_); }); GL1.forEach(r => { if (f[r]) g[r] = it_(f[r]); });
    /* 2.133 : une raison ou une erreur dit l'étape qu'elle explique ("sur": son numéro) : gardée comme une paire de textes, qui survit à une ligne retirée */
    { const L = gArr(f.l || f.lignes), E = L.filter(x => String(x?.r || "etape") === "etape"), S = L.filter(x => (x?.r === "pourquoi" || x?.r === "err") && E[+x.sur - 1]?.texte && x.texte).map(x => [String(x.texte), String(E[+x.sur - 1].texte)]); if (S.length) g.sur = S;
      /* 2.134 : un détail vu à l'image (regarde.md) : attaché à son étape, jamais une étape de plus */
      const V = L.filter(x => x?.r === "vu" && E[+x.sur - 1]?.texte && x.texte).map(x => ({texte:String(x.texte), seconde:x.s ?? x.seconde, etape:String(E[+x.sur - 1].texte)})); if (V.length) g.vus = V; }
    gArr(f.l || f.lignes).forEach(x => { const r = String(x?.r || "etape"), it = {texte:x?.texte, ids:ids(x?.ids), ...(x?.cite ? {cite:String(x.cite)} : {})};
      if (r === "vers") { if (!g.vers && x?.texte) g.vers = String(x.texte); return; }
      if (r === "voir") { (g.voir ||= []).push(it); return; } /* 2.131 : un geste montré sans être décrit : le moment à regarder */
      if (r === "vu" && x.sur != null) return; /* déjà dans g.vus */
      if (r === "vu") g.det.push({...it, source:"vu", seconde:x.s ?? x.seconde}); else if (r === "etape" || !GRUB.includes(r)) g.det.push({...it, source:"dit"});
      else if (["idee", "pos", "test"].includes(r)) { if (!g[r]) g[r] = it; } else (g[r] ||= []).push(it); });
    return g; })}; }
/* Carnet d'erreurs : ce que la vérification a retiré, renvoyé à Claude aux analyses suivantes (30 au plus, gardé sur ce téléphone) */
const GERR = "kuzushi.gemerr";
const gErrs = () => { try { return JSON.parse(localStorage.getItem(GERR) || "[]").slice(-15).map(e => `« ${e.t} » : ${e.r}`); } catch { return []; } };
function gErrsAdd(L){ if (!L.length) return; try { const A = JSON.parse(localStorage.getItem(GERR) || "[]"), seen = new Set(A.map(e => e.t));
  L.forEach(e => { if (!seen.has(e.t)) { A.push(e); seen.add(e.t); } }); localStorage.setItem(GERR, JSON.stringify(A.slice(-30))); } catch {} }
class GemErr extends Error { constructor(m, code){ super(m); this.code = code; } }
const gJson = t => { const x = String(t || "").replace(/^```(json)?\s*|\s*```\s*$/g, ""); try { return JSON.parse(x); } catch {}
  const a = x.indexOf("{"), b = x.lastIndexOf("}"); if (a < 0 || b <= a) return null; try { return JSON.parse(x.slice(a, b + 1)); } catch { return null; } };

/* Une requête qui ne répond pas finit par être abandonnée (sinon l'écran reste figé sans rien dire) */
async function tfetch(url, opt, ms){ const ac = new AbortController(), t = setTimeout(() => ac.abort(), ms); try { return await fetch(url, {...opt, signal:ac.signal}); } finally { clearTimeout(t); } }
/* ---------- Le travail : l'état à l'écran, les reprises ---------- */
const gState = {busy:false, msg:"", err:null, ready:{}, wait:null, rn:0};
/* 2.56.6 : coupure réseau, GitHub qui ne répond pas, app mise en arrière-plan : ce n'est pas un échec. L'analyse
   reprend toute seule (au retour du réseau, au retour dans l'app, ou après une attente de plus en plus longue), sans « Réessayer ».
   Après 8 reprises sans aucun progrès, l'erreur s'affiche comme avant. */
const GTRANS = new Set(["net", "ghnet", "slow"]);
const gDelay = n => Math.min(300e3, (window.GRETRY || 10e3) * 2 ** Math.max(0, n - 1));
function gResume(){
  clearTimeout(gState.rt); if (gState.busy) return void gState.wake?.(); /* déjà en route : elle regarde tout de suite chez GitHub */
  if (!gJob()) return gQueueNext();
  if (gState.err && !GTRANS.has(gState.code)) return; /* une vraie erreur attend ta décision */
  gState.err = null; gRun();
}
const gWaitMs = ms => new Promise(ok => setTimeout(ok, ms));
/* L'attente entre deux coups d'œil chez GitHub (15 s) : le retour dans l'app l'écourte. 2.144 : elle durait 3 s, donc cinq fois trop d'appels */
const gPause = ms => new Promise(ok => { gState.wake = ok; setTimeout(ok, ms || window.GHPOLL || 15000); });
function gSay(m){ gState.msg = m; gTick(); }
const gCitable = J => (J.tr || []).filter(x => x.st !== "no" && x.ens !== false);
/* ---------- Les fiches : extraites de ce qui est dit, contrôlées par le code ---------- */
const GWS = new Set("avec dans pour sous vers entre comme mais plus tres bien donc puis quand cette leur leurs elle elles ils nous vous sont etre avoir fait faire tout tous toute toutes votre notre aussi alors encore ainsi chaque".split(" "));
const gWords = t => String(t || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/\([^)]*\)/g, " ").split(/[^a-z0-9]+/).filter(w => w.length >= 4 && !GWS.has(w)).map(w => w.slice(0, 5));
/* Une ligne est valable si elle cite des phrases citables et en reprend au moins la moitié des mots */
const gPlat = t => String(t || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").normalize("NFC").replace(/[’']/g, "'").replace(/[^\p{L}\p{N}']+/gu, " ").trim();
/* même règle que verifie.js : « gauche » quand l'instructeur ne dit que « right » (ou l'inverse) */
const gGau = / (?:left|gauche|esquerd[ao]s?|izquierd[ao]s?|лев(?:ая|ую|ои|ыи|ое|ого|ым|ом)) |左/, gDro = / (?:right|droite?|direit[ao]s?|derech[ao]s?|прав(?:ая|ую|ои|ыи|ое|ого|ым|ом)) |右/;
const gCote = (t, dits) => { const l = String(t || "").toLowerCase().replace(/en ligne droite/g, ""), d = " " + gPlat(dits) + " ";
  return (/\bgauche\b/.test(l) && !gGau.test(d) && gDro.test(d)) || (/\bdroite\b|\b(bras|pied|genou|coude|c[oô]t[ée]|poignet|talon|crochet|underhook|overhook|grip) droit\b/.test(l) && !gDro.test(d) && gGau.test(d)); };
function gCite(it, T){
  const L = (Array.isArray(it?.ids) ? it.ids : []).map(id => T[id]).filter(x => x && x.st !== "no" && x.ens); if (!L.length || !String(it.texte || "").trim()) return null;
  /* Les mots de la traduction et ceux du texte d'origine : un nom de technique gardé en anglais (« headquarters ») compte même si la traduction l'avait traduit */
  /* 2.57 : phrases transcrites par Whisper, sans traduction : Claude traduit lui-même et verifie.js a contrôlé les noms de techniques */
  /* 2.64 : la ligne porte aussi « cite », les mots exacts de l'instructeur : ils doivent être dans les phrases citées, et le côté (gauche/droite) doit être le sien */
  if (L.every(x => !String(x.fr || "").trim())) { const dits = L.map(x => x.dit).join(" ");
    if (it.cite && !gPlat(dits).includes(gPlat(it.cite))) return null;
    if (gCote(it.texte, dits)) return null;
    return {s:Math.min(...L.map(x => x.s)), na:false, ids:L.map(x => x.id)}; }
  const W = gWords(it.texte), S = new Set(L.flatMap(x => [...gWords(typeof lexFix === "function" ? lexFix(x.fr) : x.fr), ...gWords(x.dit)]));
  if (W.length && W.filter(w => S.has(w)).length / W.length < .5) return null;
  return {s:Math.min(...L.map(x => x.s)), na:L.some(x => x.st === "na"), ids:L.map(x => x.id)};
}
const GLS = ["ctrl", "grip", "appui", "err", "react", "next", "instr", "pourquoi"], GL1 = ["idee", "pos", "test"];
const gArr = x => Array.isArray(x) ? x : x ? [x] : [];
/* 3.1 : les vidéos d'une liste, telles que la demande les donne (lien.js) */
const gVids = D => Array.isArray(D?.videos) && D.videos.length > 1 ? {vids:D.videos.map(x => [String(x?.yt || ""), +x?.debut || 0, +x?.duree || 0, String(x?.titre || "")]), ...(D.liste?.id ? {liste:D.liste} : {})} : {};
/* Un seul passage : Claude fait les fiches de tout le cours d'un coup ; découpage en 5 min pour repérer les trous */
const TSLICE = 300, gEsl = () => [0, 1e9];
function gAssemble(J){
  /* Les passages extraits, mis bout à bout ; le cours (titre, instructeur…) vient du premier */
  const T = Object.fromEntries((J.tr || []).map(x => [x.id, x])), items = [], names = new Set();
  /* 2.56 : pour chaque passage, l'extraction qui a gardé le plus de ce qui est dit (la seconde remplace la première quand celle-ci
     a raté ou presque rien gardé ; avant, un passage raté laissait un trou de 20 min) */
  const score = o => gArr(o?.ch).reduce((n, f) => n + gArr(f.det).filter(d => d?.source !== "vu" && gCite(d, T)).length + GLS.reduce((m, fl) => m + gArr(f[fl]).filter(it => gCite(it, T)).length, 0), 0);
  const KK = [...new Set([...Object.keys(J.fa || {}), ...Object.keys(J.fb || {})])].map(Number).sort((a, b) => a - b);
  const SRC = Object.fromEntries(KK.map(k => { const A = J.fa?.[k], B = J.fb?.[k], sa = A ? score(A) : -1, sb = B ? score(B) : -1; return [k, sb > sa * 1.15 ? B : A || B]; }).filter(([, o]) => o));
  const K = Object.keys(SRC).map(Number).sort((a, b) => a - b); if (!K.length) return {err:"vide"};
  const fa = J.fa?.[Object.keys(J.fa || {}).map(Number).sort((a, b) => a - b)[0]] || SRC[K[0]], dur = J.dur || Math.max(0, ...(J.tr || []).map(x => x.s)) + 30; /* 2.56.4 : jamais la durée « estimée » par Gemini */
  const termes = [...new Map(KK.flatMap(k => [...gArr(J.fa?.[k]?.termes), ...gArr(J.fb?.[k]?.termes)]).filter(x => x?.terme).map(x => [String(x.terme).toLowerCase(), x])).values()].map(x => { return typeof lexSens === "function" ? {...x, fr:lexSens(x.terme, x.fr) || x.fr} : x; });
  let dropped = 0;
  const TT = [...new Set(K.flatMap(k => gArr(SRC[k].ch).map(f => Math.round(+f.t))).filter(Number.isFinite))].sort((a, b) => a - b);
  const ch = K.flatMap(k => gArr(SRC[k].ch).map(f => ({...f, _k:k}))).map((f, fi) => {
    const [ea, eb] = gEsl(J, f._k);
    /* 2.133 : une étape cite parfois une phrase dite bien plus tôt : elle ouvre la vidéo dans l'extrait de sa fiche dès qu'une des phrases citées y est */
    const t0 = Math.round(+f.t), pt = vPart(J, t0), t1 = Math.min(TT.find(t => t > t0) ?? Infinity, pt?.e ?? Infinity), tPrec = Math.max(TT.filter(t => t < t0).pop() ?? -1, (pt?.d ?? 0) - 1);
    const dedans = c => { const S = c.ids.map(id => T[id]?.s).filter(s => s >= t0 - 2 && s < t1); return S.length ? Math.min(...S) : c.s; };
    const det = [], retire = [], seen = new Set(), dup = t => { const k = gWords(t).join(" ") || t; if (seen.has(k)) return true; seen.add(k); return false; };
    gArr(f.det).forEach(d => { const tx = String(d?.texte || "").trim().slice(0, 300); if (!tx || dup(tx)) return;
      if (d.source === "vu") { const s = Number.isFinite(+d.seconde) ? Math.round(+d.seconde) : null;
        if (s == null) retire.push([tx, null, "seconde manquante"]);
        else if (Array.isArray(J.vu) && !J.vu.some(v => Number.isFinite(+v?.s) && Math.abs(+v.s - s) <= 5)) retire.push([tx, s, "aucune note visuelle à cette seconde"]);
        else if (s < Math.max(0, ea - 5) || s > Math.min(eb + 5, dur ? dur + 2 : 1e9)) retire.push([tx, s, "seconde hors de la vidéo"]);
        else { det.push([tx, s, "vu"]); items.push({fi, s, texte:tx}); } return; }
      const c = gCite(d, T); if (!c) { retire.push([tx, null, "ne reprend aucune phrase dite"]); return; }
      /* 2.56 : une ligne retenue par une seule des deux extractions reste (elle cite des phrases dites et en reprend les mots) :
         la jeter faisait perdre des consignes justes */
      det.push([tx, dedans(c)]); }); /* phrase « non recoupée » (pas de seconde écoute comparable) : gardée, la ligne Fiabilité le dit */
    const g = {t:Number.isFinite(+f.t) ? Math.max(0, Math.round(+f.t)) : 0, n:String(f.n || "").trim().slice(0, 80) || "Fiche", ...(f.chap ? {chap:String(f.chap).slice(0, 60)} : {}), ...(f.type === "base" ? {type:"base"} : {}), ...(gVers(f.vers) ? {vers:gVers(f.vers)} : {})};
    GLS.forEach(fl => { const A = gArr(f[fl]).filter(it => { const tx = String(it?.texte || "").trim(); if (!tx) return false; if (gCite(it, T)) return true; retire.push([tx.slice(0, 300), null, "ne reprend aucune phrase dite"]); return false; }).map(it => String(it.texte).trim());
      if (A.length) g[fl] = A; });
    GL1.forEach(fl => { const it = f[fl], tx = String(it?.texte || "").trim(); if (!tx) return; if (gCite(it, T) || (fl === "pos" && !/^fin/i.test(tx) && gVers(tx))) g[fl] = tx; /* 2.117 : un départ de la liste fermée est un repère du plan */ else retire.push([tx.slice(0, 300), null, "ne reprend aucune phrase dite"]); });
    const voir = gArr(f.voir).map(it => [String(it?.texte || "").trim().slice(0, 300), gCite(it, T)]).filter(z => z[0] && z[1]).map(([tx, c]) => [tx, c.s]).slice(0, 3); if (voir.length) g.voir = voir;
    if (gArr(f.sur).length) g.sur = f.sur;
    /* 2.134 : les détails vus à l'image : une note de la demande à cette seconde, jamais de côté (la vue peut être retournée), un par étape gardée, trois par fiche */
    { const V = [], ko = (tx, s, r) => retire.push([tx, s, r]); gArr(f.vus).forEach(x => { const tx = String(x?.texte || "").trim().slice(0, 300), s = Math.round(+x?.seconde), et = String(x?.etape || "").trim().slice(0, 300); if (!tx) return;
        if (!Number.isFinite(s) || s < 0 || Array.isArray(J.vu) && !J.vu.some(v => Number.isFinite(+v?.s) && Math.abs(+v.s - s) <= 5)) return ko(tx, null, "aucune note visuelle à cette seconde");
        if (/(?<![\wÀ-ÿ])(?:gauches?|droites?|(?:bras|pied|genou|coude|poignet|tibia|côté) droit)(?![\wÀ-ÿ])/i.test(tx)) return ko(tx, s, "gauche ou droite d'après une image");
        if (V.length < 3 && det.some(d => d[0] === et) && !V.some(z => z[2] === et)) V.push([tx, s, et]); });
      if (V.length) g.vus = V; }
    if (!det.length) { dropped++; return null; } /* rien d'enseigné qui tienne : la fiche ne sert à rien */
    /* 2.131 : les étapes restent dans l'ordre où on les fait (celui de l'auteur). Triées par seconde, un détail redonné à la deuxième démonstration passait après la fin du geste. */
    /* le début de l'extrait recule jusqu'à la première étape, sans jamais passer avant la fiche d'avant (2.133 : une étape qui citait le début du cours y envoyait toute la fiche) */
    const first = det[0][1]; if (Number.isFinite(first) && first < g.t && first > tPrec) g.t = Math.max(pt?.d ?? 0, first - 2);
    while (names.has(g.n)) g.n += " (suite)"; names.add(g.n);
    return {...g, det, ...(retire.length ? {retire} : {}), _fi:fi};
  }).filter(Boolean);
  if (!ch.length) return {err:"vide"};
  const holes = gHolesC(J, ch);
  const r = courseParse(JSON.stringify({kuzushi:"cours", n:String(fa.n || J.meta?.title || "Cours"), a:fa.a, dur:dur || undefined, lang:fa.lang, disc:fa.disc, d:fa.d, termes, ...(J.vids ? {vids:J.vids, liste:J.liste} : {}), ch:ch.map(({_fi, ...c}) => c)}));
  if (!r || r.err) return {err:r?.err || "réponse illisible"};
  return {course:{...r.course, dur:dur || r.course.dur}, holes};
}
/* 2.56 : les passages où l'instructeur enseigne (au moins 8 phrases en 5 min) mais où aucune fiche n'a rien gardé */
function gHolesC(J, ch){ const C = gCitable(J), dur = J.dur || Math.max(0, ...C.map(x => x.s)) + 1, at = ch.flatMap(f => [f.t, ...f.det.map(d => d[1])]).filter(Number.isFinite), H = [];
  for (let a = 0; a < dur; a += TSLICE) { const b = Math.min(dur, a + TSLICE); if (C.filter(x => x.s >= a && x.s < b).length >= 8 && !at.some(s => s >= a && s < b)) {
    const last = H[H.length - 1]; if (last && last[1] === a) last[1] = b; else H.push([a, b]); } }
  return H; }
/* ---------- La boucle : envoi, attente de GitHub, contrôle, publication ---------- */
async function gRun(){
  if (gState.busy || !gJob()) return; gState.busy = true; gState.halt = false; gState.err = null; gState.code = null; gState.wait = null; clearTimeout(gState.rt);
  try { const J = gJob(); J.req ||= {}; J.t0 ||= Date.now(); gSave(J); await gGh(); }
  catch (e) {
    if (GTRANS.has(e.code) && gState.rn < 8) { gState.rn++; const ms = gDelay(gState.rn); gState.wait = {msg:e.message, at:Date.now() + ms, off:navigator.onLine === false}; gState.code = e.code; gState.rt = setTimeout(gResume, ms); }
    else if (e.code === "iaquota") { gState.wait = {msg:e.message, at:Date.now() + e.ms}; gState.code = e.code; gState.rt = setTimeout(gResume, Math.min(e.ms, 2e9)); } /* 4.12 : le Gemini gratuit du jour est fini, ou Google est débordé */
    else { gState.err = e.message || "Erreur inattendue."; gState.code = e.code; gState.wait = null; } }
  finally { gState.busy = false; gTick(); }
}
/* Publication : les fiches recontrôlées deviennent le cours. « Refaire l'analyse » ne remplace jamais un cours qui a au moins
   30 % de fiches en plus : la nouvelle version va à côté (« nouvelle analyse ») et partage sa vidéo (P().valias). */
async function gPublish(){
  /* 2.100 : un cours fait par Gemini depuis le lien YouTube de cette vidéo laisse sa place à l'écoute Whisper (progression reprise) */
  const lien = !gJob()?.reid && gJob()?.yt ? VIDEOS.find(v => v.yt === gJob().yt && v.by === "lien") : null;
  const J = gJob(), old = J.reid && vidOf(J.reid), side = !!old && (old.ch?.length || 0) >= J.draft.ch.length * 1.3;
  let id = J.reid || J.fid || J.draft.id;
  if (side) { id = J.reid + "-r" + Date.now().toString(36).slice(-5); (P().valias ||= {})[id] = J.reid; persist(); }
  const n = k => J.draft.ch.reduce((s, f) => s + (f[k]?.length || 0), 0);
  const par = J.byMain ? "main" : J.byIa ? "ia" : "claude";
  const rel = {tr:[J.tr.length, J.tr.length], x2:false, vu:[0, 0], det:n("det"), ret:n("retire"), open:0, by:par, ...(J.byIa ? {ia:J.byIa} : {}), ...(J.prof ? {prof:J.prof.n} : {}), ecoute:"whisper", ...(J.holes?.length ? {holes:J.holes} : {})};
  const c = {...J.draft, id, by:par, jid:J.req.cl.jid, raw:true, rel, src:J.lien ? "youtube" : "file", ...(J.draft.vids ? {} : J.yt ? {yt:J.yt, url:`https://www.youtube.com/watch?v=${J.yt}`} : J.bv ? {bv:J.bv, url:`https://www.bilibili.com/video/${J.bv}/`} : {}), lang:(J.draft.lang || "vidéo") + ", écoute Whisper" + (J.byMain ? ", fiches faites à la main" : J.byIa ? `, fiches de ${J.byIa}` : ""),
    ...(side ? {n:`${J.draft.n || old.n} (nouvelle analyse)`.slice(0, 120), side:J.reid} : old ? {was:[...(old.was || []), old.jid].filter(Boolean)} : {})};
  await VDB.put(c.id, {rap:{lignes:J.tr.map(({id, ens, st, ...x}) => x), vu:Array.isArray(J.vu) ? J.vu : []}, at:today()}, "raw").catch(() => {});
  gErrsAdd(c.ch.flatMap(f => (f.retire || []).map(r => ({t:String(r[0]).slice(0, 160), r:r[2]}))));
  gSave(null); courseSave(c, side ? undefined : old || lien || VIDEOS.find(v => v.id === c.id));
  if (lien && lien.id !== c.id) { P().courses = myCourses().filter(x => x.id !== lien.id); persist(); vSync(); }
  ghIllus(c).finally(() => typeof bibSweep === "function" && bibSweep());
  if (state.tab === "ecole" && state.sub === "analyse") go("ecole", "video:" + c.id);
  toast(side ? `La nouvelle analyse a ${c.ch.length} fiches, le cours actuel en a ${old.ch.length} : il est gardé tel quel, et la nouvelle version est publiée à côté.` : `${c.ch.length} fiches prêtes : tu peux réviser.`, "Voir", () => go("ecole", "video:" + c.id), side ? 10000 : 7000);
  gQueueNext();
}
function gAbort(){ gSave(null); gState.err = null; gState.code = null; gState.wait = null; clearTimeout(gState.rt); gState.wake?.(); gQueueNext(); }
/* ============================== CLAUDE FAIT LES FICHES (ton abonnement, via GitHub) ==============================
   L'app dépose ce que dit l'instructeur dans un dépôt GitHub privé (demandes/<id>.json). Une action GitHub y lance Claude Code
   avec l'abonnement Claude (jeton « claude setup-token » gardé dans les secrets du dépôt) : il écrit les fiches en citant les
   phrases dites, se relit, passe le contrôle « verifie.js », et dépose resultats/<id>.json, que l'app récupère et recontrôle.
   Aucune API payante. La clé GitHub (limitée à ce dépôt) reste sur ce téléphone, hors des sauvegardes et des partages.
   Si Claude n'y arrive pas, l'analyse s'arrête et le dit : « Redemander à Claude » reprend sans renvoyer la vidéo. */
const CLK = "kuzushi.ghclaude";
const clCfg = () => { try { return JSON.parse(localStorage.getItem(CLK) || "null") || {}; } catch { return {}; } };
const clSet = c => { try { c ? localStorage.setItem(CLK, JSON.stringify(c)) : localStorage.removeItem(CLK); } catch {} };
const clOn = () => { const c = clCfg(); return !!(c.repo && c.token); };
const ghB64 = t => { const b = new TextEncoder().encode(t); let r = ""; for (let i = 0; i < b.length; i += 0x8000) r += String.fromCharCode.apply(null, b.subarray(i, i + 0x8000)); return btoa(r); };
async function ghApi(path, {raw = false, blob = false, ok404 = false, to = 30000, repo = null, ...opt} = {}){
  const c = clCfg(), rp = repo || c.repo; let r;
  try { r = await tfetch(`https://api.github.com/repos/${rp}${path ? "/" + path : ""}`, {...opt, cache:"no-store", headers:{Authorization:`Bearer ${c.token}`, Accept:raw ? "application/vnd.github.raw+json" : "application/vnd.github+json", "X-GitHub-Api-Version":"2022-11-28", ...(opt.body ? {"Content-Type":"application/json"} : {})}}, to); }
  catch { throw Object.assign(new GemErr("GitHub ne répond pas (connexion ?).", "ghnet"), {off:true}); }
  if (r.status === 404 && ok404) return null;
  if (r.status === 401) throw new GemErr("GitHub refuse la clé : elle est fausse ou expirée. Profil › Claude pour les fiches.", "ghkey");
  if (r.status === 403 || r.status === 404) throw new GemErr(`GitHub refuse l'accès au dépôt ${rp} : vérifie son nom, et les droits de la clé (Contents en lecture et écriture, Actions en lecture).`, "ghkey");
  if (!r.ok) { const m = (await r.json().catch(() => null))?.message; throw new GemErr(`GitHub a répondu ${r.status}${m ? " : " + String(m).slice(0, 160) : ""}.`, "ghnet"); }
  return blob ? r.blob() : raw ? r.text() : r.json().catch(() => null);
}
/* 2.103 : une demande d'ami : on attend que Whisper ait écrit les phrases dans la demande, puis c'est à l'IA de l'ami */
async function gAmiStep(){
  let J = gJob(); const q = J.req.cl, wait = window.GHPOLL || 15000;
  let D = null; try { D = gJson(await ghApi(`contents/demandes/${q.jid}.json`, {raw:true, ok404:true, to:120000}) || ""); } catch (e) { if (e.code === "ghkey") throw e; return; }
  const r = D?.erreur ? null : await ghApi(`contents/resultats/${q.jid}.json`, {raw:true, ok404:true}).catch(() => null), err = D?.erreur || gJson(r || "")?.erreur;
  if (err) return gNoCl(gJob(), err);
  if (D?.lignes?.length) { J = gJob(); if (!J) return; J.req.cl = {...J.req.cl, st:"ami", ready:Date.now()}; gSave(J); return; }
  if (Date.now() - (q.runChk || q.at) > (q.runChk ? 4 : 1.5) * wait) {
    let runs = null; try { runs = await ghApi("actions/runs?per_page=20"); } catch (e) { if (e.code === "ghkey") throw e; }
    const mine = (runs?.workflow_runs || []).filter(r => (String(r.head_commit?.message || "").includes(q.jid) || String(r.display_title || "").includes(q.jid)) && !(Date.parse(r.created_at || "") < q.at - 120000));
    const run = mine.find(r => r.status === "completed" && !["success", "skipped", "neutral"].includes(r.conclusion)) || mine.find(r => r.status !== "completed") || mine[0];
    const vif = await gVifVoir(mine); J = gJob(); if (!J) return; J.req.cl = {...J.req.cl, runChk:Date.now(), run:run ? run.status : "attente", vif}; gSave(J);
    if (run?.status === "completed" && run.conclusion !== "success" && Date.now() - Date.parse(run.updated_at || 0) > 60000) return gNoCl(J, `l'écoute sur GitHub a échoué (${run.conclusion})`);
  }
  if (Date.now() - q.at > (J.lien ? 26 * 60 : 360) * 60e3) return gNoCl(gJob(), J.lien ? "pas d'écoute en 26 h : le PC qui récupère les vidéos YouTube est-il allumé ?" : "pas d'écoute en 6 h");
}
function gNoCl(J, why){
  /* 4.12 : son Claude est au bout de son quota, et Gemini est branché sur cet appareil : il prend le relais, sans rien demander */
  if (/quota/i.test(why || "") && !gJob()?.ami && iaOn()) { iaRelais(); return toast("Ton Claude est au bout de son quota : Gemini prend le relais.", null, null, 6000); }
  J = {...gJob()}; J.clStop = 1; J.clErr = why; if (J.req.cl) J.req.cl = {...J.req.cl, st:"err", msg:why}; gSave(J); }
const gClTitle = J => (J.meta?.title || J.name || "cours").slice(0, 80);
async function gClaudeStep(){
  let J = gJob(); const q = J.req.cl, wait = window.GHPOLL || 15000;
  let t = null; try { t = await ghApi(`contents/resultats/${q.jid}.json`, {raw:true, ok404:true}); } catch (e) { if (e.code === "ghkey") throw e; return; }
  if (t != null) { const o = gJson(t), c = o && !o.erreur && gFrom3(o);
    if (!c) return gNoCl(J, o?.erreur || "réponse de Claude illisible");
    if (iaProfClaude(o)) return;
    J = gJob(); if (!J) return; J.fa = {0:c}; J.fb = {}; J.eN = 1; J.byCl = 1; J.req.cl = {...J.req.cl, st:"done", at:Date.now()}; gSave(J); return; }
  /* Pas encore là : quelle étape tourne, y a-t-il un échec ? (une fois par minute) */
  if (Date.now() - (q.runChk || q.at) > (q.runChk ? 4 : 1.5) * wait) {
    let runs = null; try { runs = await ghApi("actions/runs?per_page=20"); } catch (e) { if (e.code === "ghkey") throw e; }
    const mine = (runs?.workflow_runs || []).filter(r => (String(r.head_commit?.message || "").includes(q.jid) || String(r.display_title || "").includes(q.jid)) && !(Date.parse(r.created_at || "") < q.at - 120000));
    /* 2.57 : deux actions par demande (Écoute et Fiches) : une seule en échec suffit à le dire */
    const run = mine.find(r => r.status === "completed" && !["success", "skipped", "neutral"].includes(r.conclusion)) || mine.find(r => r.status !== "completed") || mine[0];
    const vif = await gVifVoir(mine); J = gJob(); if (!J) return; J.req.cl = {...J.req.cl, runChk:Date.now(), run:run ? run.status : "attente", vif}; gSave(J);
    if (run?.status === "completed" && run.conclusion !== "success" && Date.now() - Date.parse(run.updated_at || 0) > 60000) return gNoCl(J, `l'action GitHub a échoué (${run.conclusion})`);
  }
  if (Date.now() - q.at > (J.lien ? 26 * 60 : 360) * 60e3) return gNoCl(gJob(), J.lien ? "pas de réponse en 26 h : le PC qui récupère les vidéos YouTube est-il allumé ?" : "pas de réponse de Claude en 6 h");
}
/* ---------- 2.57 : une vidéo en fichier, tout sur GitHub (Whisper écoute, Claude fait les fiches) ----------
   La vidéo part en morceaux dans le dépôt privé (branche envoi/<id>), puis une demande sans phrases. Sur GitHub, le workflow Écoute
   transcrit le son avec Whisper sur plusieurs machines en même temps (~10 min pour une heure), écrit les phrases dans la demande,
   et Claude fait les fiches. L'app n'a besoin d'être ouverte que pendant l'envoi : ensuite tout tourne sur GitHub, et l'app
   récupère les fiches quand on la rouvre. */
const GHPART = () => window.GHPART || 12 * 1024 * 1024;
async function gGhSend(){
  let J = gJob(); const blob = await vBlob(J.fid); if (!blob) throw new GemErr("Le fichier vidéo n'est plus sur ce téléphone. Recommence l'ajout du cours.", "fail");
  const P_ = GHPART(), n = Math.ceil(blob.size / P_), jid = J.req.cl?.jid || "k" + Date.now().toString(36);
  let u = J.up?.gh && J.up.size === blob.size && Date.now() - J.up.at0 < 2 * 86400e3 ? J.up : {gh:1, size:blob.size, at0:Date.now(), off:0, sha:[]};
  u = {...u, t0:Date.now(), off0:u.off}; J.req.cl = {st:"up", at:J.req.cl?.at || Date.now(), jid}; gSave({...J, up:u});
  for (let i = u.sha.length; i < n; i++) {
    const content = await b64of(blob.slice(i * P_, Math.min(blob.size, (i + 1) * P_)));
    let r; for (let k = 0; ; k++) { try { r = await ghApi("git/blobs", {method:"POST", body:JSON.stringify({content, encoding:"base64"}), to:300000}); break; }
      catch (e) { if (e.code === "ghkey") throw e; if (k >= 2) throw new GemErr("L'envoi à GitHub n'avance plus (connexion trop faible ou coupée). Il reprendra où il s'est arrêté.", "ghnet"); await gWaitMs(3000 * (k + 1)); } }
    if (!r?.sha) throw new GemErr("GitHub n'a pas confirmé un morceau de la vidéo : il sera renvoyé.", "ghnet");
    const U = gJob().up; gSave({...gJob(), up:{...U, sha:[...U.sha, r.sha], off:Math.min(blob.size, (i + 1) * P_), last:Date.now()}}); gSay("");
  }
  u = gJob().up; const ref = `envoi/${jid}`;
  if (!await ghApi(`git/ref/heads/${ref}`, {ok404:true})) {
    const tree = await ghApi("git/trees", {method:"POST", body:JSON.stringify({tree:u.sha.map((sha, i) => ({path:`video.${String(i).padStart(3, "0")}`, mode:"100644", type:"blob", sha}))})});
    const cm = await ghApi("git/commits", {method:"POST", body:JSON.stringify({message:`envoi ${jid}`, tree:tree.sha, parents:[]})});
    await ghApi("git/refs", {method:"POST", body:JSON.stringify({ref:`refs/heads/${ref}`, sha:cm.sha})}); }
  await gGhDemande(gJob(), jid, {envoi:ref, morceaux:u.sha.length, taille:blob.size});
  J = gJob(); J.up = {...J.up, done:true}; J.req.cl = {st:"run", at:Date.now(), jid}; gSave(J);
}
/* 2.101 : un lien YouTube, sans fichier. YouTube bloque les machines de GitHub : c'est le PC de la maison (runner « tako »,
   workflow lien.yml du dépôt de fiches) qui récupère le son, puis Whisper et Claude font la suite comme pour un fichier envoyé.
   L'app dépose seulement la demande, avec "lien" et sans "envoi" : rien à envoyer depuis le téléphone. */
async function gGhLien(){
  let J = gJob(); const jid = J.req.cl?.jid || "k" + Date.now().toString(36);
  await gGhDemande(J, jid, J.liste ? {lien:plUrl(J.liste.id), liste:J.liste} : {lien:`https://www.youtube.com/watch?v=${J.yt}`});
  J = gJob(); J.up = {gh:1, lien:1, done:true}; J.req.cl = {st:"run", at:Date.now(), jid}; gSave(J);
}
/* 3.1 : une liste YouTube, entière ou de telle vidéo à telle autre, devient un seul cours. Un « mix » que YouTube fabrique (RD…) n'en est pas une. */
const plIdOf = s => { const m = /youtu(?:be\.com|\.be)\/.*[?&]list=([\w-]{12,60})/.exec(String(s || "")); return m && !/^(?:RD|LL|WL)/.test(m[1]) ? m[1] : null; };
const plUrl = id => "https://www.youtube.com/playlist?list=" + id;
/* Sous le lien collé : ce qu'on prend. Rien à choisir quand le lien n'est pas celui d'une liste. */
function gPlVoir(){
  const box = $("#g-pl"), u = $("#g-url")?.value || "", id = plIdOf(u), yt = ytIdOf(u); if (!box) return; if (box.dataset.k === (id || "")) return; box.dataset.k = id || ""; box.hidden = !id; if (!id) { box.innerHTML = ""; return; }
  const n = (i, l, p) => `<div class="field"><label for="g-pl-${i}">${l}</label><input class="input" id="g-pl-${i}" inputmode="numeric" maxlength="3" autocomplete="off" placeholder="${p}"></div>`;
  box.innerHTML = `${yt ? seg("g-pl-m", "tout", [["tout", "Toute la liste"], ["une", "Cette vidéo"]]) : ""}<div class="grid2 g-pl-n">${n("de", "De la vidéo", "1")}${n("a", "à la vidéo", "la dernière")}</div>`;
}
const gPlMode = v => { const b = $("#g-pl"); if (!b) return; b.dataset.m = v; b.querySelectorAll('[data-act="g-pl-m"]').forEach(x => x.setAttribute("aria-pressed", String(x.dataset.v === v))); b.querySelector(".g-pl-n").hidden = v === "une"; };
function gLien(){
  const box = $("#g-fst"), say = (m, bad) => { if (box && box.isConnected) { box.hidden = false; box.textContent = m; box.classList.toggle("bad", !!bad); } else toast(m); };
  const L = ajAvant($("#g-url")?.value || ""); if (!L) return; /* 4.10 : une invitation, des fiches, un cours qui existe déjà, ou pas de clé : réglé dans ajout.js */
  const {yt, pl} = L, vu = AJ.vu[yt || "pl:" + pl]?.n || "";
  if (pl && !(yt && $("#g-pl")?.dataset.m === "une")) {
    const nb = i => { const x = ($("#g-pl-" + i)?.value || "").trim(); return !x ? null : /^[1-9]\d{0,2}$/.test(x) ? +x : NaN; }, de = nb("de") ?? 1, a = nb("a");
    if (Number.isNaN(de) || Number.isNaN(a) || a != null && a < de) return say("Écris deux numéros de vidéo, du plus petit au plus grand (par exemple de 2 à 11), ou laisse vide pour toute la liste.", true);
    const liste = {id:pl, ...(de > 1 ? {de} : {}), ...(a ? {a} : {})}, e = gAdd({lien:1, liste, fid:"yl-" + pl.toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 24) + (de > 1 || a ? `-${de}-${a || "fin"}` : ""), name:(!yt && vu || "Liste YouTube") + (de > 1 || a ? `, ${a ? `vidéos ${de} à ${a}` : `à partir de la vidéo ${de}`}` : ""), at:Date.now(), lang:gLang(), gh:1}); if (e) say(e, true); return;
  }
  const old = VIDEOS.find(v => v.yt === yt && v.by === "lien");
  const e = gAdd({lien:1, yt, fid:old?.id || "yt-" + yt, name:vu, at:Date.now(), lang:gLang(), gh:1}); if (e) say(e, true);
}
async function gGhDemande(J, jid, more){
  /* 2.103 : un ami (lien d'invitation) : GitHub fait seulement l'écoute Whisper, son IA à lui écrit les fiches sur son téléphone */
  const ami = !!clCfg().ami;
  const D = {kuzushi:"demande", v:3, id:jid, ...(ami ? {fiches:"ami"} : P().vue === false || ajInv() ? {} : {vue:true}) /* 4.10 : les images prennent beaucoup d'abonnement : pas pour les cours des amis */, ...(avId() ? {avis:avId()} : {}), titre:J.liste && !J.reid ? "" : J.name || "", source:J.liste ? plUrl(J.liste.id) : J.yt ? `https://www.youtube.com/watch?v=${J.yt}` : J.bv ? `https://www.bilibili.com/video/${J.bv}/` : "fichier vidéo", langue:J.lang || gLang(), images:false, carnet:gErrs(), cours:J.reid || J.fid, ...more};
  if (!await ghApi(`contents/demandes/${jid}.json`, {ok404:true})) await ghApi(`contents/demandes/${jid}.json`, {method:"PUT", body:JSON.stringify({message:`demande ${jid} : ${gClTitle(J)}`, content:ghB64(JSON.stringify(D))}), to:120000});
  if (ami && gJob()) gSave({...gJob(), ami:1});
}
/* « Redemander à Claude » : l'écoute déjà faite (ou la vidéo déjà envoyée) resservent, sous un nouveau numéro de demande */
async function gGhAgain(){
  let J = gJob(); const q = J.req.cl, old = q.old && gJson(await ghApi(`contents/demandes/${q.old}.json`, {raw:true, ok404:true}) || "");
  if (old?.lignes) { const {id, avis, ...rest} = old; await gGhDemande(J, q.jid, rest); }
  else if (old?.envoi && await ghApi(`git/ref/heads/${old.envoi}`, {ok404:true})) await gGhDemande(J, q.jid, {envoi:old.envoi, morceaux:old.morceaux, taille:old.taille});
  else { J = gJob(); J.up = null; J.req.cl = {st:"up", at:Date.now(), jid:q.jid}; gSave(J); return; } /* plus rien sur GitHub : la vidéo repart */
  J = gJob(); J.req.cl = {st:"run", at:Date.now(), jid:q.jid, ...(old?.lignes ? {lu:1} : {})}; gSave(J); /* lu : l'écoute est déjà faite, Claude commence tout de suite */
}
async function gGh(){
  for (;;) {
    let J = gJob(); if (!J || gState.halt) return;
    if (!clOn()) throw new GemErr("Il manque ton invitation, ou ta clé GitHub, par exemple après une réinstallation. Rien n'est perdu.", "clnone");
    if (J.clStop) throw new GemErr(`${J.ami ? "Les fiches n'ont pas pu se faire" : "Claude n'a pas pu faire les fiches"} (${J.clErr || "raison inconnue"}).`, "clfail");
    if (!J.up?.done) { await (J.lien ? gGhLien() : gGhSend()); continue; }
    if (J.req.cl?.st === "send") { await gGhAgain(); continue; }
    if (J.ami && !J.byCl && !J.draft) { /* 4.12 : l'écoute est faite, Gemini écrit (ia.js) */
      if (J.req.cl?.st === "ami") { if (!iaOn()) return; await iaAvance(); continue; } await gAmiStep(); J = gJob(); if (!J || gState.halt) return; if (J.req.cl?.st === "ami" || J.clStop) continue; gSay(""); await gPause(); continue; }
    if (!J.byCl && J.req.cl?.st === "prof") { await iaAvance(); continue; } /* 4.13 : Gemini note et corrige les fiches de Claude */
    if (!J.byCl) { await gClaudeStep(); J = gJob(); if (!J || gState.halt) return; if (J.byCl || J.clStop || J.req.cl?.st === "prof") continue; gSay(""); await gPause(); continue; }
    if (!J.tr) { /* les phrases entendues par Whisper, écrites dans la demande sur GitHub */
      const D = gJson(await ghApi(`contents/demandes/${J.req.cl.jid}.json`, {raw:true, to:120000}) || "");
      if (!gJob() || gState.halt) return;
      if (!D?.lignes?.length) { gNoCl(J, "les phrases de l'écoute sont introuvables sur GitHub"); continue; }
      const tr = D.lignes.filter(x => x?.id && Number.isFinite(+x.s) && String(x.dit || "").trim()).map(x => ({id:x.id, s:+x.s, dit:String(x.dit), fr:String(x.fr || ""), ens:true, st:"ok"}));
      gSave({...gJob(), tr, vu:Array.isArray(D.vu) ? D.vu : [], dur:D.duree || null, ...gVids(D), trN:{ok:tr.length, all:tr.length}}); continue; }
    if (!J.draft) { const d = gAssemble(J); if (d.err) { gNoCl(J, d.err === "vide" ? "aucune de ses lignes n'a passé les contrôles" : "réponse illisible"); continue; }
      const {fa, fb, ...rest} = J; gSave({...rest, draft:d.course, holes:d.holes}); continue; }
    return gPublish();
  }
}
const clState = {msg:""};
/* 2.57 : les fiches faites sur GitHub, à récupérer dans l'app (app réinstallée, autre app du téléphone, essai fait à la main).
   Un cours déjà sur le téléphone pour la même vidéo est remplacé (notes, statuts et révisions suivent), sauf s'il a au moins 30 % de
   fiches en plus : les nouvelles fiches sont alors publiées à côté et partagent sa vidéo (même règle que « Refaire l'analyse »). */
async function clList(){
  clState.list = "Recherche sur GitHub…"; render();
  try { const R = await ghApi("contents/resultats", {ok404:true}) || [], C = await ghApi("commits?path=demandes&per_page=100", {ok404:true}) || [], T = {};
    C.forEach(c => { const m = /^demande ([\w-]+) : (.*)$/.exec(String(c.commit?.message || "").split("\n")[0]); if (m && !T[m[1]]) T[m[1]] = m[2]; });
    const have = new Set(VIDEOS.flatMap(v => [v.jid, ...(v.was || [])]).filter(Boolean));
    clState.list = (Array.isArray(R) ? R : []).map(f => String(f.name || "")).filter(n => /\.json$/.test(n) && !/^test/.test(n)).map(n => n.slice(0, -5)).reverse().map(id => ({id, t:T[id] || "", in:have.has(id)}));
    /* 2.119.1 : le titre et le nombre de fiches viennent du résultat lui-même (avant : le code du travail, « kre12274 », quand le message de dépôt était trop ancien) */
    clState.ld = 1; render();
    await Promise.all(clState.list.slice(0, 40).map(async x => { try { const o = gJson(await ghApi(`contents/resultats/${x.id}.json`, {raw:true, ok404:true, to:60000}) || "");
      if (o?.erreur) Object.assign(x, {err:1}); else if (o) Object.assign(x, {t:String(o.n || o.titre || x.t || "").slice(0, 120), nf:Array.isArray(o.ch) ? o.ch.length : 0, re:o.refait}); } catch {} }));
    /* 2.133.1 : l'ancienne version d'un cours refait ne se propose plus : un toucher l'aurait remise à la place de la nouvelle */
    const vieux = new Set(clState.list.map(x => x.re).filter(Boolean)); clState.list = clState.list.filter(x => !x.err && !vieux.has(x.id)); }
  catch (e) { clState.list = e.message; }
  clState.ld = 0; render();
}
async function clImport(jid){
  if (clState.imp) return; clState.imp = jid; render();
  try {
    const [d, r] = (await Promise.all([ghApi(`contents/demandes/${jid}.json`, {raw:true, ok404:true, to:120000}), ghApi(`contents/resultats/${jid}.json`, {raw:true, ok404:true, to:120000})])).map(t => gJson(t || ""));
    if (!r || r.erreur) return toast(r?.erreur ? "Claude n'a pas fait ces fiches : " + r.erreur : "Ces fiches sont illisibles.");
    const tr = (d?.lignes || []).filter(x => x?.id && Number.isFinite(+x.s)).map(x => ({id:x.id, s:+x.s, dit:String(x.dit || ""), fr:String(x.fr || ""), ens:true, st:"ok"}));
    const f3 = gFrom3(r), a = f3 && gAssemble({tr, ...gVids(d), ...(Array.isArray(d?.vu) && d.vu.length ? {vu:d.vu} : {}), dur:d?.duree || null, fa:{0:f3}, eN:1}); if (!a || a.err) return toast("Aucune de ces fiches n'a passé les contrôles de l'app.");
    const yt = a.course.vids ? null : /[?&]v=([\w-]{11})/.exec(d?.source || "")?.[1], pl = a.course.vids && JSON.stringify(a.course.vids.map(z => z[0]));
    const base = VIDEOS.find(v => v.jid === jid) || d?.refait && VIDEOS.find(v => v.jid === d.refait || (v.was || []).includes(d.refait)) || d?.cours && vidOf(d.cours) || VIDEOS.find(v => !v.side && (pl ? !!v.vids && JSON.stringify(v.vids.map(z => z[0])) === pl : yt ? v.yt === yt && !v.vids : v.src === "file" && d?.duree && Math.abs((v.dur || 0) - d.duree) <= 3));
    const maj = !!base && (base.jid === jid || (base.was || []).includes(jid) || !!d?.refait); /* 2.119.1 : « Mettre à jour » remplace le cours par la version corrigée ; 2.132.1 : un cours refait exprès aussi, même avec moins de fiches (elles sont regroupées) */
    const side = !maj && !!base && (base.ch?.length || 0) >= a.course.ch.length * 1.3;
    const id = base && !side ? base.id : (base?.id || "gh") + "-" + jid.toLowerCase().replace(/[^a-z0-9]/g, "").slice(-8); if (!maj && vidOf(id)?.jid === jid) return go("ecole", "video:" + id);
    const n = k => a.course.ch.reduce((s, f) => s + (f[k]?.length || 0), 0);
    const c = {...a.course, id, by:"claude", jid, raw:!!tr.length, lang:(a.course.lang || "vidéo") + (d?.transcription === "whisper" ? ", écoute Whisper" : ", analyse Gemini"),
      rel:{tr:[tr.length, tr.length], x2:false, vu:[0, 0], det:n("det"), ret:n("retire"), open:0, by:"claude", ...(d?.transcription === "whisper" ? {ecoute:"whisper"} : {}), ...(a.holes?.length ? {holes:a.holes} : {})},
      ...(a.course.vids ? {src:"youtube"} : yt ? {src:"youtube", yt, url:`https://www.youtube.com/watch?v=${yt}`} : base && !side && base.src && base.src !== "file" ? {src:base.src, ...Object.fromEntries(["bv", "yt", "url", "p"].filter(k => base[k] != null).map(k => [k, base[k]]))} : {src:"file"}), /* 2.119.2 : un cours remplacé garde sa vidéo en ligne (Bilibili…) */ ...(side ? {n:`${a.course.n} (nouvelle analyse)`.slice(0, 120), side:base.id} : {}),
      ...(base && !side ? {was:[...new Set([...(base.was || []), base.jid])].filter(x => x && x !== jid), ...(base.added ? {added:base.added} : {})} : {})};
    if (side && !yt) { (P().valias ||= {})[id] = base.id; persist(); }
    if (tr.length) await VDB.put(id, {rap:{lignes:tr.map(({id, ens, ...x}) => x), vu:[]}, at:today()}, "raw").catch(() => {});
    courseSave(c, base && !side ? base : undefined); ghIllus(c).finally(() => typeof bibSweep === "function" && bibSweep()); if (Array.isArray(clState.list)) clState.list = clState.list.map(x => x.id === jid ? {...x, in:true} : x);
    toast(side ? `${c.ch.length} fiches ajoutées à côté de « ${base.n} », qui en a plus, avec sa vidéo.` : base ? `« ${base.n} » est remplacé par ces ${c.ch.length} fiches ; tes notes et révisions suivent.` : `${c.ch.length} fiches ajoutées.`, "Voir", () => go("ecole", "video:" + id), 9000);
  } catch (e) { toast(e.message); }
  finally { clState.imp = null; render(); }
}
/* 2.65 : les images des fiches, choisies par Claude sur GitHub parmi trois images du cours (resultats/<jid>/images.json).
   Elles remplacent l'image que l'app tire elle-même de la vidéo. Retenté à l'ouverture du cours si le réseau manquait. */
const illBusy = {};
/* 2.68.1 : plus d'images de fiches (la miniature de la vidéo suffit) : on ne demande ni ne récupère plus rien */
async function ghIllus(v){
  return;
  if (!v?.jid || illBusy[v.id] || (P().ill || {})[v.id] || !clCfg().token) return; illBusy[v.id] = true; let n = 0;
  try {
    const M = gJson(await ghApi(`contents/resultats/${v.jid}/images.json`, {raw:true, ok404:true}) || "");
    if (M?.ch) for (const [k, x] of Object.entries(M.ch)) {
      const i = x.n ? v.ch.findIndex(f => f.n === x.n) : +k; if (!(i >= 0) || !v.ch[i] || !/^\d+\.jpg$/.test(x.f || "")) continue;
      const b = await ghApi(`contents/resultats/${v.jid}/${x.f}`, {blob:true, ok404:true, to:60000}); if (!b?.size) continue;
      const fk = fkey(v, i); await VDB.put(fk, b.type ? b : b.slice(0, b.size, "image/jpeg"), "cap");
      if (capUrl[fk]) URL.revokeObjectURL(capUrl[fk]); capUrl[fk] = URL.createObjectURL(await VDB.get(fk, "cap")); n++;
    }
    (P().ill ||= {})[v.id] = 1; persist();
    if (n && (state.sub || "").includes(v.id) && !document.getElementById("scrim")) render();
  } catch {}
  illBusy[v.id] = false;
}
/* 2.66 : les minutes GitHub du mois sur le dépôt d'analyse. GitHub facture chaque machine à la minute supérieure : on
   additionne, run par run, la durée de chaque machine (API Actions, lecture). Un run fini ne change plus : gardé sur ce téléphone. */
const GH_FREE = 2000, ghMin = {at:0, busy:false, v:null, err:null};
async function ghMinutes(force){
  if (ghMin.busy || (!force && Date.now() - ghMin.at < 600000)) return; ghMin.busy = true; ghMin.err = null;
  try {
    const now = new Date(), mo = `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, "0")}`, K = "kuzushi.ghmin";
    let C; try { C = JSON.parse(localStorage.getItem(K) || "{}"); } catch { C = {}; } if (C.mo !== mo) C = {mo, r:{}};
    const runs = []; for (let pg = 1; pg <= 5; pg++) { const R = await ghApi(`actions/runs?per_page=100&page=${pg}&created=%3E%3D${mo}-01`); const w = R?.workflow_runs || []; runs.push(...w); if (w.length < 100) break; }
    let tot = 0, run = false;
    for (const r of runs) {
      if (C.r[r.id] != null) { tot += C.r[r.id]; continue; }
      const J = await ghApi(`actions/runs/${r.id}/jobs?per_page=100&filter=all`), m = (J?.jobs || []).reduce((s, j) => s + (j.started_at && j.completed_at ? Math.max(1, Math.ceil((Date.parse(j.completed_at) - Date.parse(j.started_at)) / 60000)) : 0), 0);
      tot += m; if (r.status === "completed") C.r[r.id] = m; else run = true;
    }
    try { localStorage.setItem(K, JSON.stringify(C)); } catch {}
    ghMin.v = {tot, run, n:runs.length}; ghMin.at = Date.now();
  } catch (e) { ghMin.err = e.message || "Minutes illisibles."; }
  ghMin.busy = false; if (state.tab === "profil" && state.sub === "fiches-claude") render();
}
function ghMinCard(){
  if (!clCfg().token) return ""; if (!ghMin.v && !ghMin.err) ghMinutes();
  const v = ghMin.v, per = 73, left = v ? Math.max(0, GH_FREE - v.tot) : 0, pc = v ? Math.min(1, v.tot / GH_FREE) : 0;
  return `<div class="card ghmin"><div class="h2row"><b>Minutes GitHub ce mois-ci</b><button class="linkbtn" data-act="ghmin"${ghMin.busy ? " disabled" : ""}>${ghMin.busy ? "…" : "Actualiser"}</button></div>
    ${ghMin.err ? `<p class="small">${esc(ghMin.err)}</p>` : !v ? `<p class="small">Calcul…</p>` : `<p class="ghmin-n"><b>${v.tot}</b> sur ${GH_FREE} minutes${v.run ? " (une analyse tourne)" : ""}</p>
    <span class="ec-p"><i style="--p:${pc}"></i></span>
    <p class="small" style="margin:6px 0 0">${left ? `Encore environ <b>${Math.floor(left / per)} cours</b> d'une heure ce mois-ci (${per} min chacun).` : "Les minutes gratuites du mois sont épuisées : les analyses attendent le mois prochain, ou GitHub les facture si tu as mis un moyen de paiement."} Compté sur ce dépôt, depuis le 1er du mois ; GitHub recompte à sa date de facturation.</p>`}</div>`;
}
/* ---------- 2.100.2 : inviter un ami avec ta clé ----------
   Un lien privé …/#cle=<dépôt et clé, en base64> remplit tout chez l'ami : rien à recopier. La partie après « # » n'est jamais
   envoyée à un serveur et n'est écrite dans aucun fichier du site public ; elle est effacée de la barre d'adresse dès la lecture.
   Sur iPhone, un lien s'ouvre dans Safari (données à part de l'app de l'écran d'accueil) : dans l'app, on colle le lien. */
const CL_RE = /#cle=([\w-]{20,})/;
/* 4.10 : ia : c'est l'IA de l'ami qui écrit ses fiches (a:1) ; sinon le Claude du dépôt, et il n'a rien à faire. n : le prénom de celui qui invite */
const clLink = ia => { const c = clCfg(), n = String(P()?.name || "").trim().slice(0, 30); return c.token ? `${location.origin}${location.pathname.replace(/index\.html$/, "")}#cle=${b64e(JSON.stringify({r:c.repo, t:c.token, ...(n ? {n} : {}), ...(ia ? {a:1} : {})}))}` : ""; };
function clParse(txt){
  const m = CL_RE.exec(String(txt || "")); if (!m) return null;
  try { const o = JSON.parse(b64d(m[1])); return o && /^[\w.-]+\/[\w.-]+$/.test(o.r) && /^(github_pat_|gh[pousr]_)\w{20,}$/.test(o.t) ? {repo:o.r, token:o.t, ...(o.a ? {ami:true} : {}), ...(o.s ? {sync:true} : typeof o.n === "string" && o.n.trim() ? {de:o.n.trim().slice(0, 30)} : {})} : null; } catch { return null; }
}
const clUse = c => ajAccepte(c); /* 4.10 : la suite est dans ajout.js */
function clLinkUse(){
  const txt = $("#cl-link")?.value || "", fc = typeof bgPrivCode === "function" && bgPrivCode(txt); if (fc) return void bgPrivUnlock(fc);
  const c = clParse(txt); if (!c) return toast("Ce n'est pas un lien d'invitation pour les fiches (il contient « #cle= »).");
  if (c.sync) return void bkUse(c);
  clUse(c);
}
/* 4.11 : ouverte par son icône, l'app reçoit l'invitation que l'icône porte (index.html), à chaque lancement : elle ne sert que s'il n'y a pas
   encore de clé, et sans rien dire. Dans Safari, l'adresse garde l'invitation : c'est elle que l'icône prendra. */
function clHash(){
  const c = clParse(location.hash); if (!c) return;
  const url = location.href, ote = () => history.replaceState(null, "", location.pathname + location.search);
  /* 2.122.1 : le lien « Sauvegardes GitHub » branche la clé et ouvre la liste des sauvegardes */
  if (c.sync) { ote(); return void bkUse(c); }
  if (obSafari()) return ajSafari(c, url);
  ote(); if (/iP(hone|ad|od)/.test(navigator.userAgent) && standalone()) return ajIcone(c);
  setTimeout(() => ajAccepte(c), 500);
}
addEventListener("load", clHash);
/* L'invitation touchée alors que Tako est déjà ouvert dans un onglet : la page repart, pour que l'icône la prenne aussi */
addEventListener("hashchange", () => { if (CL_RE.test(location.hash)) location.reload(); });
async function clCfgSave(){
  const repo = ($("#cl-repo")?.value || "").trim().replace(/^https?:\/\/github\.com\//, "").replace(/\.git$|\/$/g, ""), token = ($("#cl-tok")?.value || "").trim();
  if (!/^[\w.-]+\/[\w.-]+$/.test(repo)) return toast("Le dépôt s'écrit compte/nom, par exemple Nabbou91/kuzushi-fiches.");
  if (!/^(github_pat_|gh[pousr]_)\w{20,}$/.test(token)) return toast("Cette clé ne ressemble pas à une clé GitHub : elle commence par github_pat_.");
  clSet({repo, token, ...(clCfg().ami ? {ami:true} : {}), ...(clCfg().inv && clCfg().token === token ? {inv:true} : {})}); clState.msg = "Vérification…"; render();
  try { const R = await ghApi(""), kit = await ghApi("contents/CLAUDE.md", {ok404:true}), wf = await ghApi("contents/.github/workflows/fiches.yml", {ok404:true});
    clState.msg = !R?.private ? "Attention : ce dépôt est public. Rends-le privé (Settings › General › Danger Zone) : les transcriptions de cours ne doivent pas être publiques."
      : !kit || !wf ? "Clé et dépôt reconnus, mais le dépôt n'est pas encore équipé (CLAUDE.md et l'action Fiches)."
      : "Prêt : Claude fera tes prochaines fiches. Pense au secret CLAUDE_CODE_OAUTH_TOKEN dans le dépôt (l'app ne peut pas le voir), et au workflow Écoute (ecoute.yml).";
    if (gJob() && gState.err && /^(clnone|ghkey)$/.test(gState.code)) ajReprend(); /* 4.10 : l'analyse arrêtée faute de clé repart */ }
  catch (e) { clState.msg = e.message; }
  render();
}
function renderClaudeCfg(){
  const c = clCfg();
  /* 4.10 : la clé d'un ami ne s'affiche pas, et il n'y a rien à régler */
  if (c.inv && c.token) { view().innerHTML = backTo("profil", "Profil") + H("Ton invitation", `Tes vidéos deviennent des cours avec le compte ${esc(c.de ? ajD(c.de) : "de ton ami")}.`) + `<div class="card"><p class="small" style="margin:0">${c.ami ? "Tako écoute la vidéo, ton IA écrit les fiches, et Tako contrôle chaque ligne." : "Tu n'as rien à régler : ajoute un cours dans le Dojo, tout se fait seul."}</p>
      <button class="btn block" style="margin-top:12px" data-act="c-add">Ajouter un cours</button><button class="btn block line" style="margin-top:8px" data-act="cl-cfg-del">Rendre l'invitation</button></div>
    <section class="sec">${iaLigne()}</section>
    <p class="small">Tes cours restent dans ton Tako si tu la rends.</p>`; return; }
  view().innerHTML = backTo("profil", "Profil") + H("Claude pour les fiches", "Ton abonnement Claude écrit les fiches, sans API payante, grâce à un dépôt GitHub privé.") + `
    ${c.token ? "" : `<div class="card cl-inv"><b>Un ami t'a envoyé un lien ?</b><p class="small" style="margin:4px 0 8px">Colle-le ici, une seule fois : tes vidéos deviendront des cours toutes seules.</p>
      <input class="input" id="cl-link" placeholder="https://…#cle=…" autocomplete="off" autocapitalize="off" spellcheck="false" style="font-size:16px">
      <button class="btn block" style="margin-top:8px" data-act="cl-link-use">Coller le lien</button></div>`}
    <div class="card"><div class="field"><label for="cl-repo">Dépôt privé</label><input class="input" id="cl-repo" value="${esc(c.repo || "")}" placeholder="ton-compte/kuzushi-fiches" autocomplete="off" autocapitalize="off" spellcheck="false"></div>
      <div class="field" style="margin-top:10px"><label for="cl-tok">Clé GitHub, limitée à ce dépôt</label><input class="input" id="cl-tok" value="${esc(c.token || "")}" placeholder="github_pat_…" autocomplete="off" autocapitalize="off" spellcheck="false"></div>
      ${c.token ? `<div class="field" style="margin-top:12px"><label>Qui écrit les fiches ?</label><div class="seg cl-who" role="group">
        <button data-act="cl-who" data-v="repo" aria-pressed="${!c.ami}">Le Claude du dépôt</button><button data-act="cl-who" data-v="ami" aria-pressed="${!!c.ami}">Mon IA</button></div>
        <p class="small" style="margin:6px 0 0">${c.ami ? "Whisper écoute sur GitHub, puis Gemini écrit les fiches avec les consignes de Tako, qui contrôle chaque ligne. L'abonnement Claude du dépôt n'est pas utilisé." : "Whisper écoute, puis le Claude du dépôt (l'abonnement de son propriétaire) écrit les fiches sur GitHub."}</p>${iaLigne(!c.ami)}</div>
        ${c.ami ? "" : `<div class="field" style="margin-top:12px"><label>Claude regarde aussi les images ?</label><div class="seg cl-vue" role="group">
        <button data-act="cl-vue" data-v="1" aria-pressed="${P().vue !== false}">Oui</button><button data-act="cl-vue" data-v="0" aria-pressed="${P().vue === false}">Non</button></div>
        <p class="small" style="margin:6px 0 0">Quand l'instructeur montre sans dire (« je fais comme ça »), Claude regarde ce moment et précise l'étape. Les fiches arrivent un peu plus tard et chaque cours prend un peu plus de ton abonnement.</p></div>`}` : ""}
      <button class="btn block${c.token ? "" : " sec"}" style="margin-top:12px" data-act="cl-cfg-save">Enregistrer et vérifier</button>${c.token ? `<button class="btn block line" style="margin-top:8px" data-act="cl-cfg-del">Retirer</button>` : ""}
      ${clState.msg ? `<p class="small cl-st" style="margin:10px 0 0">${esc(clState.msg)}</p>` : ""}</div>
    <p class="small">La clé reste sur ce téléphone : jamais dans les sauvegardes ni les partages. Sans elle, l'app ne peut pas analyser de nouveaux cours.</p>
    ${c.token ? `<section class="sec"><h2>Tes amis</h2><p class="small">Ils collent un lien ou choisissent une vidéo dans leur Tako, et leur cours se fait tout seul, avec ton compte. L'invitation contient ta clé : pour couper l'accès, supprime la clé sur GitHub.</p>
      <button class="btn block sec" data-act="aj-invite">${I.share}Inviter un ami</button></section>` : ""}
    ${ghMinCard()}
    ${c.token ? `<section class="sec cl-gh"><h2>Fiches faites sur GitHub</h2><p class="small">Toutes les fiches que Claude a faites sur ton dépôt. Utile après une réinstallation, ou pour l'autre app du téléphone.</p>
      ${Array.isArray(clState.list) ? clState.list.length ? `<div class="list">${clState.list.map(x => `<div class="li"><span><b>${esc(x.t || "Cours sans titre")}</b><span>${[x.nf ? pl(x.nf, "fiche") : "", x.in ? "déjà dans l'app" : ""].filter(Boolean).join(" · ") || "fiches de Claude"}</span></span><button class="btn sm${x.in ? " sec" : ""}" data-act="cl-imp" data-v="${esc(x.id)}"${clState.imp ? " disabled" : ""}>${clState.imp === x.id ? "…" : x.in ? "Mettre à jour" : "Ajouter"}</button></div>`).join("")}</div>` : `<p class="small">Aucune fiche sur le dépôt.</p>` : clState.list ? `<p class="small">${esc(clState.list)}</p>` : ""}
      <button class="btn block sec" style="margin-top:8px" data-act="cl-list">${Array.isArray(clState.list) ? "Chercher à nouveau" : "Chercher sur GitHub"}</button></section>` : ""}`;
}
const gLangFr = c => { const l = String(c || "").toLowerCase().slice(0, 2), M = {fr:"français", en:"anglais", es:"espagnol", pt:"portugais", it:"italien", de:"allemand", ja:"japonais", ko:"coréen", zh:"chinois", ru:"russe", ar:"arabe", nl:"néerlandais", pl:"polonais", tr:"turc"}; return M[l] || ""; };
/* Toutes les réponses JSON collées, séparées ou non par du texte ou des balises Markdown (une ou plusieurs parties). */
const gJsonAll = t => {
  const s = String(t || ""), out = [], Q = '"', B = String.fromCharCode(92);
  let i = 0;
  while (i < s.length) {
    const a = s.indexOf("{", i); if (a < 0) break;
    let d = 0, q = false, esc = false, b = -1;
    for (let k = a; k < s.length; k++) {
      const c = s[k];
      if (q) { if (esc) esc = false; else if (c === B) esc = true; else if (c === Q) q = false; }
      else if (c === Q) q = true; else if (c === "{") d++; else if (c === "}") { d--; if (d === 0) { b = k; break; } }
    }
    if (b < 0) { out.push({_err:"coupe"}); break; }
    let o = null; try { o = JSON.parse(s.slice(a, b + 1)); } catch {}
    out.push(o && typeof o === "object" ? o : {_err:"illisible"});
    i = b + 1;
  }
  return out;
};
/* Réunit les morceaux d'une même réponse (en-tête du premier, fiches et termes de tous, sans doublon de terme). */
function gMainFuse(list){
  const L = list.filter(o => o && typeof o === "object"); if (!L.length) return {};
  if (L.length === 1) return L[0];
  const o = {};
  ["n", "a", "lang", "disc", "d"].forEach(k => { const z = L.find(x => x[k] != null && x[k] !== ""); if (z) o[k] = z[k]; });
  const tm = new Map();
  L.forEach(x => (Array.isArray(x.termes) ? x.termes : []).forEach(t => {
    const k = String(t?.terme ?? (Array.isArray(t) ? t[0] : t) ?? "").toLowerCase();
    if (k && !tm.has(k)) tm.set(k, t); }));
  if (tm.size) o.termes = [...tm.values()];
  o.ch = L.flatMap(x => Array.isArray(x.ch) ? x.ch : []);
  return o;
}
/* Le vrai verifie.js du dépôt, dans un Worker : « require("fs") » lit la demande et la réponse, « process.exit » arrête le script. */
function gVerifie(src, D, R, ver){
  return new Promise(res => {
    if (!src || typeof Worker === "undefined") return res(null);
    const code = `onmessage = e => { const {src, D, R, ver} = e.data, out = []; let c = 0; class Stop { constructor(k){ this.k = k; } }
      const fs = {readFileSync: f => /verifie/.test(f) ? ver : JSON.stringify(/demandes\\//.test(f) ? D : R)}; /* 4.12 : plan.js lit la liste des positions dans verifie.js */
      const proc = {argv:["node", "verifie.js", "x"], exit:k => { throw new Stop(k); }};
      const con = {log:(...a) => out.push(a.join(" ")), error:(...a) => out.push(a.join(" ")), warn:() => {}};
      try { new Function("require", "process", "console", "__dirname", src)(m => m === "fs" ? fs : {}, proc, con, "."); }
      catch (x) { if (x instanceof Stop) c = x.k; else { postMessage({err:String(x && x.message || x)}); return; } }
      postMessage({code:c, out:out.join("\\n")}); };`;
    let w; try { w = new Worker(URL.createObjectURL(new Blob([code], {type:"text/javascript"}))); } catch { return res(null); }
    const t = setTimeout(() => { w.terminate(); res(null); }, 20000);
    w.onmessage = e => { clearTimeout(t); w.terminate(); res(e.data && !e.data.err ? e.data : null); };
    w.onerror = () => { clearTimeout(t); w.terminate(); res(null); };
    w.postMessage({src, D, R, ver});
  });
}
const ytIdOf = s => { const m = String(s || "").match(/(?:youtube\.com\/(?:watch\?(?:[^#]*&)?v=|shorts\/|live\/|embed\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/); return m ? m[1] : null; };
/* un cours de la même vidéo déjà fait par l'écoute Whisper */
const ytWhisper = yt => VIDEOS.find(v => v.yt === yt && !v.vids && v.by !== "lien" && v.ch?.length);
/* ---------- File d'attente ----------
   Plusieurs vidéos à analyser : elles passent l'une après l'autre, toutes seules. Une vidéo choisie est gardée tout de suite
   sur le téléphone (lecture hors ligne) ; elle part sur GitHub à son tour. */
const GQK = "kuzushi.gemq";
const gQueue = () => { try { return JSON.parse(localStorage.getItem(GQK) || "[]"); } catch { return []; } };
const gQSet = q => { try { q.length ? localStorage.setItem(GQK, JSON.stringify(q)) : localStorage.removeItem(GQK); } catch {} };
const gSame = (a, b) => !!a && !!b && (a.reid && a.reid === b.reid || a.yt && a.yt === b.yt && !a.reid && !b.reid || a.fid && a.fid === b.fid || a.fid && b.fid && !a.reid && !b.reid && a.size === b.size && a.name === b.name);
/* Lance l'analyse tout de suite si rien ne tourne, sinon la met dans la file. Renvoie un message, ou rien. */
function gAdd(job){
  const J = gJob();
  if (gSame(J, job) || gQueue().some(x => gSame(x, job))) return "Cette vidéo est déjà en cours d'analyse ou dans la file.";
  closeSheet();
  if (!J) { gSave(job); go("ecole", "analyse"); gRun(); return null; }
  const q = [...gQueue(), job]; gQSet(q); render();
  toast(`Ajoutée à la file : ${q.length === 1 ? "elle passera juste après l'analyse en cours" : `${q.length} vidéos attendent leur tour`}.`, "Voir", () => go("ecole", "analyse"), 6000);
  return null;
}
/* L'analyse en cours est finie (ou abandonnée) : la suivante part toute seule */
function gQueueNext(){ if (gJob()) return; const q = gQueue(), n = q.shift(); gQSet(q); if (!n) return; gSave({...n, at:Date.now()}); setTimeout(() => { if (state.tab === "ecole" && !state.sub) render(); gRun(); }, 400); }
const gQLabel = x => x.reid ? (vidOf(x.reid)?.n || "Cours à refaire") : x.name || "Fichier vidéo";
/* Refaire l'analyse d'un cours (vidéo en fichier sur le téléphone) : même cours, progression gardée */
async function gRedo(id){
  const v = vidOf(id); if (!v) return;
  if (!clOn()) return toast("Branche d'abord Claude : Profil › Claude pour les fiches.");
  const b = await vBlob(id);
  if (v.vids) { if (!v.liste) return toast("Ce cours est fait de plusieurs vidéos, sans la liste d'origine : ajoute-la de nouveau avec son lien."); const e = gAdd({lien:1, liste:v.liste, fid:id, reid:id, name:v.n, at:Date.now(), lang:gLang(), gh:1}); if (e) toast(e); return; }
  if (!b && v.yt) { const e = gAdd({lien:1, yt:v.yt, fid:id, reid:id, name:v.n, at:Date.now(), lang:gLang(), gh:1}); if (e) toast(e); return; }
  if (!b) return toast(v.yt ? "Ce cours vient de YouTube : télécharge la vidéo, puis ajoute-la comme fichier (YouTube bloque GitHub)." : "La vidéo de ce cours n'est plus sur le téléphone : choisis-la d'abord sur la page du cours.");
  const e = gAdd({fid:id, name:v.n, size:b.size, at:Date.now(), reid:id, gh:1}); if (e) toast(e);
}
/* Un fichier vidéo choisi : gardé ici (lecture hors ligne), envoyé sur GitHub pour l'analyse.
   Ce qui se passe s'affiche dans la fenêtre « Ajouter un cours ». */
async function gNewFile(file){
  const box = $("#g-fst"), say = (m, bad) => { if (box && box.isConnected) { box.hidden = false; box.textContent = m; box.classList.toggle("bad", !!bad); } else toast(m); };
  if (!clOn() && file.size) return ajSansFichier(file);
  if (!file.size) return say("Ce fichier est vide : le téléphone ne l'a pas transmis. Réessaie depuis l'app Fichiers.", true);
  if (file.size > 2e9) return say(`Fichier trop lourd (${mb(file.size)}, 2 Go au plus). Exporte-le en 720p.`, true);
  const fid = "c" + Date.now().toString(36);
  vMem[fid] = file; say(`${file.name} (${mb(file.size)}) : c'est parti.`);
  VDB.put(fid, file).then(() => { if (vMem[fid] === file) delete file.temp; vLocalCheck(fid); },
    () => { file.temp = true; toast("Pas assez de place pour garder la vidéo sur le téléphone : garde l'app ouverte jusqu'à la fin de l'envoi.", null, null, 8000); vLocalCheck(fid); });
  file.temp = true; /* jusqu'à ce qu'elle soit enregistrée */
  /* 2.65 : une vidéo téléchargée par le raccourci « Pour Tako » (yt-dlp) s'appelle « Titre [identifiant].mp4 » : le titre devient
     le nom du cours, et l'identifiant YouTube ou Bilibili garde le lien vers la vidéo d'origine. */
  const base = file.name.replace(/\.[^.]+$/, ""), lk = /\s*\[(?:(BV\w{10})(?:_p\d+)?|([\w-]{11}))\]\s*$/.exec(base), lid = lk?.[1] || lk?.[2], bv = /^BV/.test(lid || "") ? lid : null, yt = lid && !bv ? lid : null;
  const e = gAdd({fid, name:(lk ? base.slice(0, lk.index) : base).trim() || base, size:file.size, at:Date.now(), lang:gLang(), gh:1, ...(yt ? {yt} : bv ? {bv} : {})}); if (e) say(e, true);
}
const GLANG = "kuzushi.lang", gLang = () => { try { return localStorage.getItem(GLANG) || "en-US"; } catch { return "en-US"; } };
const b64of = blob => new Promise((ok, ko) => { const r = new FileReader(); r.onload = () => ok(String(r.result).split(",")[1] || ""); r.onerror = () => ko(r.error); r.readAsDataURL(blob); });
/* 2.58 : Gemini n'est plus utilisé. Une analyse commencée avant (Gemini) : un fichier repart par GitHub (la vidéo est sur le
   téléphone), un lien YouTube est arrêté (le cours n'existe pas encore, rien n'est perdu). Les cours restés « vérification en
   cours » sont libérés. La clé Gemini et les réglages de quota sont effacés. */
function gMigrate(){
  let yt = 0; const fix = j => !j || j.gh ? j : j.fid && !j.yt ? {fid:j.fid, name:j.name || "Fichier vidéo", size:j.size, at:j.at || Date.now(), ...(j.reid ? {reid:j.reid} : {}), lang:j.lang || gLang(), gh:1} : (yt++, null);
  const J = gJob(); if (J && !J.gh) gSave(J.published ? null : fix(J));
  const q = gQueue(); if (q.some(x => !x.gh)) gQSet(q.map(fix).filter(Boolean));
  let ch = false; (P().courses || []).forEach(c => { if (c.chk) { delete c.chk; ch = true; } }); if (ch) { P().courses = [...P().courses]; persist(); vSync(); }
  ["kuzushi.gemini", "kuzushi.gemex", "kuzushi.gemseul"].forEach(k => { try { localStorage.removeItem(k); } catch {} });
  if (yt) setTimeout(() => toast(`${yt > 1 ? `${yt} analyses de liens YouTube arrêtées` : "L'analyse d'un lien YouTube est arrêtée"} : Gemini n'est plus utilisé et YouTube bloque GitHub. Télécharge la vidéo, puis ajoute-la comme fichier.`, null, null, 12000), 1200);
}
/* À la réouverture de l'app : une analyse coupée reprend toute seule. */
addEventListener("load", () => setTimeout(() => { try { gMigrate(); } catch {} if (gJob()) gRun(); else gQueueNext(); }, 1500));
/* Le réseau revient, ou tu reviens dans l'app : une analyse coupée repart sans attendre */
addEventListener("online", () => setTimeout(gResume, 800));
document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") setTimeout(gResume, 800); });
