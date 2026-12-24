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
  clearTimeout(gState.rt); if (gState.busy) return;
  if (!gJob()) return gQueueNext();
  if (gState.err && !GTRANS.has(gState.code)) return; /* une vraie erreur attend ta décision */
  gState.err = null; gRun();
}
const gWaitMs = ms => new Promise(ok => setTimeout(ok, ms));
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
    const t0 = Math.round(+f.t), t1 = TT.find(t => t > t0) ?? Infinity, tPrec = TT.filter(t => t < t0).pop() ?? -1;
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
    const first = det[0][1]; if (Number.isFinite(first) && first < g.t && first > tPrec) g.t = Math.max(0, first - 2);
    while (names.has(g.n)) g.n += " (suite)"; names.add(g.n);
    return {...g, det, ...(retire.length ? {retire} : {}), _fi:fi};
  }).filter(Boolean);
  if (!ch.length) return {err:"vide"};
  const holes = gHolesC(J, ch);
  const r = courseParse(JSON.stringify({kuzushi:"cours", n:String(fa.n || J.meta?.title || "Cours"), a:fa.a, dur:dur || undefined, lang:fa.lang, disc:fa.disc, d:fa.d, termes, ch:ch.map(({_fi, ...c}) => c)}));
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
  const par = J.byMain ? "main" : "claude";
  const rel = {tr:[J.tr.length, J.tr.length], x2:false, vu:[0, 0], det:n("det"), ret:n("retire"), open:0, by:par, ecoute:"whisper", ...(J.holes?.length ? {holes:J.holes} : {})};
  const c = {...J.draft, id, by:par, jid:J.req.cl.jid, raw:true, rel, src:J.lien ? "youtube" : "file", ...(J.yt ? {yt:J.yt, url:`https://www.youtube.com/watch?v=${J.yt}`} : J.bv ? {bv:J.bv, url:`https://www.bilibili.com/video/${J.bv}/`} : {}), lang:(J.draft.lang || "vidéo") + ", écoute Whisper" + (J.byMain ? ", fiches faites à la main" : ""),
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
function gAbort(){ gSave(null); gState.err = null; gState.code = null; gState.wait = null; clearTimeout(gState.rt); gQueueNext(); }
/* ---------- Ce que l'écran montre, en direct ---------- */
const gAgo = t => { const s = Math.max(0, Math.round((Date.now() - t) / 1000)); return s < 60 ? `${s} s` : `${Math.floor(s / 60)} min ${String(s % 60).padStart(2, "0")} s`; };
const gHour = t => new Date(t).toLocaleTimeString("fr-FR", {hour:"2-digit", minute:"2-digit"});
/* Les étapes à l'écran */
function gSteps(J){ const u = J.up, q = J.req?.cl, ko = J.clStop, pc = u?.size ? Math.floor(u.off / u.size * 100) : 0;
  if (J.ami) { const ok = q?.st === "ami" || !!J.draft, pcW = J.lien && q?.st === "run" && q.run === "queued";
    return [J.lien ? {n:u?.done ? "Lien YouTube envoyé" : "Envoi du lien YouTube", s:u?.done ? "done" : "run"} : {n:u?.done ? "Vidéo envoyée sur GitHub" : `Envoi de la vidéo sur GitHub · ${pc} %`, s:u?.done ? "done" : "run", since:u?.t0, up:u && !u.done ? u : null},
      {n:ok ? "Whisper a écouté le cours" : ko ? "L'écoute n'a pas pu se faire" : "Whisper écoute le cours", s:ok ? "done" : ko ? "err" : u?.done ? "run" : "todo", since:u?.done && q?.st === "run" ? q.at : null, why:ko ? J.clErr : null,
        note:q?.st === "run" ? (pcW ? "en attente du PC qui récupère la vidéo (allumé et connecté ?)" : q.run === "queued" ? "en file d'attente chez GitHub" : "sur GitHub, même app fermée") : null},
      {n:"Les fiches avec ton IA", s:ok ? "run" : "todo", note:ok ? "à toi : touche « Faire les fiches avec mon IA »" : null},
      {n:"Publication des fiches", s:"todo"}]; }
  const pcWait = J.lien && q?.st === "run" && q.run === "queued";
  return [J.lien ? {n:u?.done ? "Lien YouTube envoyé" : "Envoi du lien YouTube", s:u?.done ? "done" : "run"} : {n:u?.done ? "Vidéo envoyée sur GitHub" : `Envoi de la vidéo sur GitHub · ${pc} %`, s:u?.done ? "done" : "run", since:u?.t0, up:u && !u.done ? u : null},
    {n:J.byCl ? "Écoute par Whisper, fiches par Claude" : ko ? "Claude n'a pas pu faire les fiches" : "Whisper écoute, puis Claude fait les fiches", s:J.byCl ? "done" : ko ? "err" : u?.done ? "run" : "todo", since:u?.done && q?.st === "run" ? q.at : null, why:ko ? J.clErr : null,
      note:q?.st === "run" ? (pcWait ? "en attente du PC qui récupère la vidéo (allumé et connecté ?)" : q.run === "queued" ? "en file d'attente chez GitHub" : "sur GitHub, même app fermée") : null},
    {n:"Publication des fiches", s:"todo"}]; }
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
  catch { throw new GemErr("GitHub ne répond pas (connexion ?).", "ghnet"); }
  if (r.status === 404 && ok404) return null;
  if (r.status === 401) throw new GemErr("GitHub refuse la clé : elle est fausse ou expirée. Profil › Claude pour les fiches.", "ghkey");
  if (r.status === 403 || r.status === 404) throw new GemErr(`GitHub refuse l'accès au dépôt ${rp} : vérifie son nom, et les droits de la clé (Contents en lecture et écriture, Actions en lecture).`, "ghkey");
  if (!r.ok) { const m = (await r.json().catch(() => null))?.message; throw new GemErr(`GitHub a répondu ${r.status}${m ? " : " + String(m).slice(0, 160) : ""}.`, "ghnet"); }
  return blob ? r.blob() : raw ? r.text() : r.json().catch(() => null);
}
/* 2.103 : une demande d'ami : on attend que Whisper ait écrit les phrases dans la demande, puis c'est à l'IA de l'ami */
async function gAmiStep(){
  let J = gJob(); const q = J.req.cl, wait = window.GHPOLL || 15000;
  J.req.cl = {...q, polled:Date.now()}; gSave(J);
  let D = null; try { D = gJson(await ghApi(`contents/demandes/${q.jid}.json`, {raw:true, ok404:true, to:120000}) || ""); } catch (e) { if (e.code === "ghkey") throw e; return; }
  const r = D?.erreur ? null : await ghApi(`contents/resultats/${q.jid}.json`, {raw:true, ok404:true}).catch(() => null), err = D?.erreur || gJson(r || "")?.erreur;
  if (err) return gNoCl(gJob(), err);
  if (D?.lignes?.length) { J = gJob(); if (!J) return; J.req.cl = {...J.req.cl, st:"ami", ready:Date.now()}; gSave(J); return; }
  if (Date.now() - (q.runChk || q.at) > 4 * wait) {
    let runs = null; try { runs = await ghApi("actions/runs?per_page=20"); } catch (e) { if (e.code === "ghkey") throw e; }
    const mine = (runs?.workflow_runs || []).filter(r => (String(r.head_commit?.message || "").includes(q.jid) || String(r.display_title || "").includes(q.jid)) && !(Date.parse(r.created_at || "") < q.at - 120000));
    const run = mine.find(r => r.status === "completed" && !["success", "skipped", "neutral"].includes(r.conclusion)) || mine.find(r => r.status !== "completed") || mine[0];
    J = gJob(); if (!J) return; J.req.cl = {...J.req.cl, runChk:Date.now(), run:run ? run.status : "attente"}; gSave(J);
    if (run?.status === "completed" && run.conclusion !== "success" && Date.now() - Date.parse(run.updated_at || 0) > 60000) return gNoCl(J, `l'écoute sur GitHub a échoué (${run.conclusion})`);
  }
  if (Date.now() - q.at > (J.lien ? 26 * 60 : 360) * 60e3) return gNoCl(gJob(), J.lien ? "pas d'écoute en 26 h : le PC qui récupère les vidéos YouTube est-il allumé ?" : "pas d'écoute en 6 h");
}
function gNoCl(J, why){ J = {...gJob()}; J.clStop = 1; J.clErr = why; if (J.req.cl) J.req.cl = {...J.req.cl, st:"err", msg:why}; gSave(J); }
const gClTitle = J => (J.meta?.title || J.name || "cours").slice(0, 80);
async function gClaudeStep(){
  let J = gJob(); const q = J.req.cl, wait = window.GHPOLL || 15000;
  J.req.cl = {...q, polled:Date.now()}; gSave(J);
  let t = null; try { t = await ghApi(`contents/resultats/${q.jid}.json`, {raw:true, ok404:true}); } catch (e) { if (e.code === "ghkey") throw e; return; }
  if (t != null) { const o = gJson(t), c = o && !o.erreur && gFrom3(o);
    if (!c) return gNoCl(J, o?.erreur || "réponse de Claude illisible");
    J = gJob(); if (!J) return; J.fa = {0:c}; J.fb = {}; J.eN = 1; J.byCl = 1; J.req.cl = {...J.req.cl, st:"done", at:Date.now()}; gSave(J); return; }
  /* Pas encore là : l'action tourne-t-elle, a-t-elle échoué ? (toutes les 2 min) */
  if (Date.now() - (q.runChk || q.at) > 4 * wait) {
    let runs = null; try { runs = await ghApi("actions/runs?per_page=20"); } catch (e) { if (e.code === "ghkey") throw e; }
    const mine = (runs?.workflow_runs || []).filter(r => (String(r.head_commit?.message || "").includes(q.jid) || String(r.display_title || "").includes(q.jid)) && !(Date.parse(r.created_at || "") < q.at - 120000));
    /* 2.57 : deux actions par demande (Écoute et Fiches) : une seule en échec suffit à le dire */
    const run = mine.find(r => r.status === "completed" && !["success", "skipped", "neutral"].includes(r.conclusion)) || mine.find(r => r.status !== "completed") || mine[0];
    J = gJob(); if (!J) return; J.req.cl = {...J.req.cl, runChk:Date.now(), run:run ? run.status : "attente"}; gSave(J);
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
const gGhLast = J => !J.up?.done ? "Garde l'app ouverte pendant l'envoi : l'iPhone le met en pause en arrière-plan. S'il est coupé, il reprend où il s'était arrêté." : "Tu peux fermer l'app : tout continue sur GitHub.";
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
  await gGhDemande(J, jid, {lien:`https://www.youtube.com/watch?v=${J.yt}`});
  J = gJob(); J.up = {gh:1, lien:1, done:true}; J.req.cl = {st:"run", at:Date.now(), jid}; gSave(J);
}
function gLien(){
  const box = $("#g-fst"), say = (m, bad) => { if (box && box.isConnected) { box.hidden = false; box.textContent = m; box.classList.toggle("bad", !!bad); } else toast(m); };
  if (!clOn()) return say("Branche d'abord Claude (Profil › Claude pour les fiches), ou ouvre le lien d'invitation d'un ami.", true);
  const u = $("#g-url")?.value || "", yt = ytIdOf(u);
  if (!yt) return say("Ce n'est pas un lien de vidéo YouTube (youtube.com/watch?v=… ou youtu.be/…).", true);
  const wh = ytWhisper(yt); if (wh) return say(`Ce cours est déjà dans ton Dojo, écouté par Whisper : « ${wh.n} ».`, true);
  const old = VIDEOS.find(v => v.yt === yt && v.by === "lien");
  const e = gAdd({lien:1, yt, fid:old?.id || "yt-" + yt, name:"", at:Date.now(), lang:gLang(), gh:1}); if (e) say(e, true);
}
async function gGhDemande(J, jid, more){
  /* 2.103 : un ami (lien d'invitation) : GitHub fait seulement l'écoute Whisper, son IA à lui écrit les fiches sur son téléphone */
  const ami = !!clCfg().ami;
  const D = {kuzushi:"demande", v:3, id:jid, ...(ami ? {fiches:"ami"} : P().vue === false ? {} : {vue:true}), titre:J.name || "", source:J.yt ? `https://www.youtube.com/watch?v=${J.yt}` : J.bv ? `https://www.bilibili.com/video/${J.bv}/` : "fichier vidéo", langue:J.lang || gLang(), images:false, carnet:gErrs(), cours:J.reid || J.fid, ...more};
  if (!await ghApi(`contents/demandes/${jid}.json`, {ok404:true})) await ghApi(`contents/demandes/${jid}.json`, {method:"PUT", body:JSON.stringify({message:`demande ${jid} : ${gClTitle(J)}`, content:ghB64(JSON.stringify(D))}), to:120000});
  if (ami && gJob()) gSave({...gJob(), ami:1});
}
/* « Redemander à Claude » : l'écoute déjà faite (ou la vidéo déjà envoyée) resservent, sous un nouveau numéro de demande */
async function gGhAgain(){
  let J = gJob(); const q = J.req.cl, old = q.old && gJson(await ghApi(`contents/demandes/${q.old}.json`, {raw:true, ok404:true}) || "");
  if (old?.lignes) { const {id, ...rest} = old; await gGhDemande(J, q.jid, rest); }
  else if (old?.envoi && await ghApi(`git/ref/heads/${old.envoi}`, {ok404:true})) await gGhDemande(J, q.jid, {envoi:old.envoi, morceaux:old.morceaux, taille:old.taille});
  else { J = gJob(); J.up = null; J.req.cl = {st:"up", at:Date.now(), jid:q.jid}; gSave(J); return; } /* plus rien sur GitHub : la vidéo repart */
  J = gJob(); J.req.cl = {st:"run", at:Date.now(), jid:q.jid}; gSave(J);
}
async function gGh(){
  for (;;) {
    let J = gJob(); if (!J || gState.halt) return;
    if (!clOn()) throw new GemErr("Claude n'est pas branché sur ce téléphone (la clé GitHub manque, par exemple après une réinstallation). Branche-le dans Profil › Claude pour les fiches, puis touche « Réessayer ».", "clnone");
    if (J.clStop) throw new GemErr(`Claude n'a pas pu faire les fiches (${J.clErr || "raison inconnue"}).`, "clfail");
    if (!J.up?.done) { await (J.lien ? gGhLien() : gGhSend()); continue; }
    if (J.req.cl?.st === "send") { await gGhAgain(); continue; }
    if (J.ami && !J.byCl && !J.draft) { if (J.req.cl?.st === "ami") return; await gAmiStep(); J = gJob(); if (!J || gState.halt) return; if (J.req.cl?.st === "ami" || J.clStop) continue; gSay(""); await gWaitMs(3000); continue; }
    if (!J.byCl) { await gClaudeStep(); J = gJob(); if (!J || gState.halt) return; if (J.byCl || J.clStop) continue; gSay(""); await gWaitMs(3000); continue; }
    if (!J.tr) { /* les phrases entendues par Whisper, écrites dans la demande sur GitHub */
      const D = gJson(await ghApi(`contents/demandes/${J.req.cl.jid}.json`, {raw:true, to:120000}) || "");
      if (!gJob() || gState.halt) return;
      if (!D?.lignes?.length) { gNoCl(J, "les phrases de l'écoute sont introuvables sur GitHub"); continue; }
      const tr = D.lignes.filter(x => x?.id && Number.isFinite(+x.s) && String(x.dit || "").trim()).map(x => ({id:x.id, s:+x.s, dit:String(x.dit), fr:String(x.fr || ""), ens:true, st:"ok"}));
      gSave({...gJob(), tr, vu:Array.isArray(D.vu) ? D.vu : [], dur:D.duree || null, trN:{ok:tr.length, all:tr.length}}); continue; }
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
    const f3 = gFrom3(r), a = f3 && gAssemble({tr, ...(Array.isArray(d?.vu) && d.vu.length ? {vu:d.vu} : {}), dur:d?.duree || null, fa:{0:f3}, eN:1}); if (!a || a.err) return toast("Aucune de ces fiches n'a passé les contrôles de l'app.");
    const yt = /[?&]v=([\w-]{11})/.exec(d?.source || "")?.[1];
    const base = VIDEOS.find(v => v.jid === jid) || d?.refait && VIDEOS.find(v => v.jid === d.refait || (v.was || []).includes(d.refait)) || d?.cours && vidOf(d.cours) || VIDEOS.find(v => !v.side && (yt ? v.yt === yt : v.src === "file" && d?.duree && Math.abs((v.dur || 0) - d.duree) <= 3));
    const maj = !!base && (base.jid === jid || (base.was || []).includes(jid) || !!d?.refait); /* 2.119.1 : « Mettre à jour » remplace le cours par la version corrigée ; 2.132.1 : un cours refait exprès aussi, même avec moins de fiches (elles sont regroupées) */
    const side = !maj && !!base && (base.ch?.length || 0) >= a.course.ch.length * 1.3;
    const id = base && !side ? base.id : (base?.id || "gh") + "-" + jid.toLowerCase().replace(/[^a-z0-9]/g, "").slice(-8); if (!maj && vidOf(id)?.jid === jid) return go("ecole", "video:" + id);
    const n = k => a.course.ch.reduce((s, f) => s + (f[k]?.length || 0), 0);
    const c = {...a.course, id, by:"claude", jid, raw:!!tr.length, lang:(a.course.lang || "vidéo") + (d?.transcription === "whisper" ? ", écoute Whisper" : ", analyse Gemini"),
      rel:{tr:[tr.length, tr.length], x2:false, vu:[0, 0], det:n("det"), ret:n("retire"), open:0, by:"claude", ...(d?.transcription === "whisper" ? {ecoute:"whisper"} : {}), ...(a.holes?.length ? {holes:a.holes} : {})},
      ...(yt ? {src:"youtube", yt, url:`https://www.youtube.com/watch?v=${yt}`} : base && !side && base.src && base.src !== "file" ? {src:base.src, ...Object.fromEntries(["bv", "yt", "url", "p"].filter(k => base[k] != null).map(k => [k, base[k]]))} : {src:"file"}), /* 2.119.2 : un cours remplacé garde sa vidéo en ligne (Bilibili…) */ ...(side ? {n:`${a.course.n} (nouvelle analyse)`.slice(0, 120), side:base.id} : {}),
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
const clLink = () => { const c = clCfg(); return c.token ? `${location.origin}${location.pathname.replace(/index\.html$/, "")}#cle=${b64e(JSON.stringify({r:c.repo, t:c.token, a:1}))}` : ""; };
function clParse(txt){
  const m = CL_RE.exec(String(txt || "")); if (!m) return null;
  try { const o = JSON.parse(b64d(m[1])); return o && /^[\w.-]+\/[\w.-]+$/.test(o.r) && /^(github_pat_|gh[pousr]_)\w{20,}$/.test(o.t) ? {repo:o.r, token:o.t, ...(o.a ? {ami:true} : {}), ...(o.s ? {sync:true} : {})} : null; } catch { return null; }
}
async function clInvite(){
  const url = clLink(); if (!url) return;
  const text = "Pour que Whisper écoute tes cours dans Tako (ton IA à toi écrit les fiches, même gratuite) : ouvre ce lien sur ton iPhone. Si tu as Tako sur l'écran d'accueil, copie le lien et colle-le dans l'app (Profil › Claude pour les fiches). Garde-le pour toi : il contient ma clé GitHub.";
  try { if (navigator.share) { await navigator.share({title:"Tako : les fiches avec Whisper", text, url}); return; } } catch (e) { if (e?.name === "AbortError") return; }
  try { await navigator.clipboard.writeText(url); toast("Lien copié : envoie-le à ton ami, en privé."); } catch { toast("Copie impossible."); }
}
function clUse(c){
  clSet(c); clState.msg = ""; clState.list = null;
  const qui = c.ami ? "Whisper écoutera tes cours, et ton IA écrira les fiches" : "Whisper et Claude feront tes cours";
  if (!DB.meta.onboarded) return toast(`Fiches branchées : ${qui}.`);
  go("profil", "fiches-claude"); setTimeout(() => { clCfgSave(); }, 50);
  toast(`Fiches branchées : ${qui}. Ajoute une vidéo dans Dojo › Ajouter.`, null, null, 7000);
}
function clLinkUse(){
  const txt = $("#cl-link")?.value || "", fc = typeof bgPrivCode === "function" && bgPrivCode(txt); if (fc) return void bgPrivUnlock(fc);
  const c = clParse(txt); if (!c) return toast("Ce n'est pas un lien d'invitation pour les fiches (il contient « #cle= »).");
  if (c.sync) return void bkUse(c);
  clUse(c);
}
function clHash(){
  const c = clParse(location.hash); if (!c) return;
  const url = location.href; history.replaceState(null, "", location.pathname + location.search);
  /* 2.122.1 : le lien « Sauvegardes GitHub » branche la clé et ouvre la liste des sauvegardes */
  if (c.sync) return void bkUse(c);
  setTimeout(() => { clUse(c);
    if (typeof standalone === "function" && !standalone()) openSheet(`<h2>Fiches branchées</h2><p class="small">C'est fait ici, dans Safari. Si tu utilises Tako depuis l'écran d'accueil, c'est une autre app (ses données sont à part) :</p>
      <ol class="small racc"><li>Copie le lien ci-dessous.</li><li>Dans l'app : <b>Profil</b> › <b>Claude pour les fiches</b> › <b>Coller le lien</b>.</li></ol>
      <button class="btn block" data-act="cl-link-copy" data-k="${esc(url)}">Copier le lien</button>`); }, 500);
}
addEventListener("load", clHash);
async function clCfgSave(){
  const repo = ($("#cl-repo")?.value || "").trim().replace(/^https?:\/\/github\.com\//, "").replace(/\.git$|\/$/g, ""), token = ($("#cl-tok")?.value || "").trim();
  if (!/^[\w.-]+\/[\w.-]+$/.test(repo)) return toast("Le dépôt s'écrit compte/nom, par exemple Nabbou91/kuzushi-fiches.");
  if (!/^(github_pat_|gh[pousr]_)\w{20,}$/.test(token)) return toast("Cette clé ne ressemble pas à une clé GitHub : elle commence par github_pat_.");
  clSet({repo, token, ...(clCfg().ami ? {ami:true} : {})}); clState.msg = "Vérification…"; render();
  try { const R = await ghApi(""), kit = await ghApi("contents/CLAUDE.md", {ok404:true}), wf = await ghApi("contents/.github/workflows/fiches.yml", {ok404:true});
    clState.msg = !R?.private ? "Attention : ce dépôt est public. Rends-le privé (Settings › General › Danger Zone) : les transcriptions de cours ne doivent pas être publiques."
      : !kit || !wf ? "Clé et dépôt reconnus, mais le dépôt n'est pas encore équipé (CLAUDE.md et l'action Fiches)."
      : "Prêt : Claude fera tes prochaines fiches. Pense au secret CLAUDE_CODE_OAUTH_TOKEN dans le dépôt (l'app ne peut pas le voir), et au workflow Écoute (ecoute.yml)."; }
  catch (e) { clState.msg = e.message; }
  render();
}
function renderClaudeCfg(){
  const c = clCfg();
  view().innerHTML = backTo("profil", "Profil") + H("Claude pour les fiches", "Ton abonnement Claude écrit les fiches, sans API payante, grâce à un dépôt GitHub privé.") + `
    ${c.token ? "" : `<div class="card cl-inv"><b>Un ami t'a envoyé un lien ?</b><p class="small" style="margin:4px 0 8px">Colle-le ici : le dépôt et la clé se remplissent tout seuls.</p>
      <input class="input" id="cl-link" placeholder="https://…#cle=…" autocomplete="off" autocapitalize="off" spellcheck="false" style="font-size:16px">
      <button class="btn block" style="margin-top:8px" data-act="cl-link-use">Coller le lien</button></div>`}
    <div class="card"><div class="field"><label for="cl-repo">Dépôt privé</label><input class="input" id="cl-repo" value="${esc(c.repo || "")}" placeholder="ton-compte/kuzushi-fiches" autocomplete="off" autocapitalize="off" spellcheck="false"></div>
      <div class="field" style="margin-top:10px"><label for="cl-tok">Clé GitHub, limitée à ce dépôt</label><input class="input" id="cl-tok" value="${esc(c.token || "")}" placeholder="github_pat_…" autocomplete="off" autocapitalize="off" spellcheck="false"></div>
      ${c.token ? `<div class="field" style="margin-top:12px"><label>Qui écrit les fiches ?</label><div class="seg cl-who" role="group">
        <button data-act="cl-who" data-v="repo" aria-pressed="${!c.ami}">Le Claude du dépôt</button><button data-act="cl-who" data-v="ami" aria-pressed="${!!c.ami}">Mon IA</button></div>
        <p class="small" style="margin:6px 0 0">${c.ami ? "Whisper écoute sur GitHub, puis Tako te prépare tout le texte pour l'IA de ton téléphone (Claude gratuit, ChatGPT…) et contrôle sa réponse. L'abonnement Claude du dépôt n'est pas utilisé." : "Whisper écoute, puis le Claude du dépôt (l'abonnement de son propriétaire) écrit les fiches sur GitHub."}</p></div>
        ${c.ami ? "" : `<div class="field" style="margin-top:12px"><label>Claude regarde aussi les images ?</label><div class="seg cl-vue" role="group">
        <button data-act="cl-vue" data-v="1" aria-pressed="${P().vue !== false}">Oui</button><button data-act="cl-vue" data-v="0" aria-pressed="${P().vue === false}">Non</button></div>
        <p class="small" style="margin:6px 0 0">Quand l'instructeur montre sans dire (« je fais comme ça »), Claude regarde ce moment et précise l'étape. Les fiches arrivent un peu plus tard et chaque cours prend un peu plus de ton abonnement.</p></div>`}` : ""}
      <button class="btn block" style="margin-top:12px" data-act="cl-cfg-save">Enregistrer et vérifier</button>${c.token ? `<button class="btn block line" style="margin-top:8px" data-act="cl-cfg-del">Retirer</button>` : ""}
      ${clState.msg ? `<p class="small cl-st" style="margin:10px 0 0">${esc(clState.msg)}</p>` : ""}</div>
    <p class="small">La clé reste sur ce téléphone : jamais dans les sauvegardes ni les partages. Sans elle, l'app ne peut pas analyser de nouveaux cours.</p>
    ${c.token ? `<section class="sec"><h2>Tes amis</h2><p class="small">Envoie-leur ce lien en privé : un toucher, et leurs cours passent par ton GitHub (Whisper écoute, Claude écrit). Ils n'ont rien à recopier. Le lien contient ta clé : ne le publie pas. Pour couper l'accès, supprime la clé sur GitHub.</p>
      <button class="btn block sec" data-act="cl-invite">${I.share}Inviter un ami</button></section>` : ""}
    ${ghMinCard()}
    ${c.token ? `<section class="sec cl-gh"><h2>Fiches faites sur GitHub</h2><p class="small">Toutes les fiches que Claude a faites sur ton dépôt. Utile après une réinstallation, ou pour l'autre app du téléphone.</p>
      ${Array.isArray(clState.list) ? clState.list.length ? `<div class="list">${clState.list.map(x => `<div class="li"><span><b>${esc(x.t || "Cours sans titre")}</b><span>${[x.nf ? pl(x.nf, "fiche") : "", x.in ? "déjà dans l'app" : ""].filter(Boolean).join(" · ") || "fiches de Claude"}</span></span><button class="btn sm${x.in ? " sec" : ""}" data-act="cl-imp" data-v="${esc(x.id)}"${clState.imp ? " disabled" : ""}>${clState.imp === x.id ? "…" : x.in ? "Mettre à jour" : "Ajouter"}</button></div>`).join("")}</div>` : `<p class="small">Aucune fiche sur le dépôt.</p>` : clState.list ? `<p class="small">${esc(clState.list)}</p>` : ""}
      <button class="btn block sec" style="margin-top:8px" data-act="cl-list">${Array.isArray(clState.list) ? "Chercher à nouveau" : "Chercher sur GitHub"}</button></section>` : ""}`;
}
/* « 160 Mo sur 430 Mo · encore 3 min », calculé sur la vitesse réelle de cet envoi */
function upTxt(u){ const sent = u.off - (u.off0 || 0), secs = (Date.now() - u.t0) / 1000, rate = secs > 3 && sent > 0 ? sent / secs : 0, left = rate ? (u.size - u.off) / rate : null;
  const m = n => n < 1e7 ? f1(n / 1e6) + " Mo" : mb(n);
  return `${m(u.off)} sur ${m(u.size)}${left != null ? ` · encore ${left < 90 ? "1 min environ" : `${Math.round(left / 60)} min environ`}` : " · calcul de la vitesse…"}`; }
const gStatus = J => { const s = gSteps(J).find(x => x.s === "run"); return s ? s.n + "…" : "Préparation…"; };
function gPct(J){ const S = gSteps(J), w = x => x.s === "done" || x.s === "err" ? 1 : x.s === "run" ? .35 : 0; return S.reduce((a, x) => a + w(x), 0) / S.length; }
const gWaitTxt = () => { const w = gState.wait; if (!w) return ""; if (w.off && navigator.onLine === false) return "dès que le réseau revient"; const s = Math.max(0, Math.round((w.at - Date.now()) / 1000)); return s < 2 ? "maintenant" : s < 60 ? `dans ${s} s` : `dans ${Math.ceil(s / 60)} min`; };
/* Toutes les secondes, sans redessiner l'écran : temps écoulé, étape en cours */
function gTick(){
  if (state.tab !== "ecole" || state.sub !== "analyse") return;
  const J = gJob(), el = document.querySelector(".ga"); if (!J || !el) return;
  if (el.dataset.sig !== JSON.stringify([gSteps(J), !!gState.err, !!gState.wait])) return render();
  const W = el.querySelector(".ga-wait b"); if (W && gState.wait) W.textContent = gWaitTxt();
  el.querySelectorAll("[data-since]").forEach(x => { x.textContent = gAgo(+x.dataset.since); });
  const L = el.querySelector(".ga-last"); if (L) L.textContent = gGhLast(J);
  el.querySelector(".ga-bar i").style.transform = `scaleX(${gState.err ? 0 : gPct(J)})`;
}
setInterval(gTick, 1000);
function renderAnalyse(){
  const J = gJob(), B = backTo("ecole", "Dojo");
  if (!J) { view().innerHTML = B + H("Aucune analyse en cours", "Ajoute un cours : choisis la vidéo sur ton téléphone.") + `<button class="btn block" style="margin-top:8px" data-act="c-add">${I.add}Ajouter un cours</button>`; return; }
  if (!gState.busy && !gState.err && !gState.wait) setTimeout(gRun, 0);
  const S = gSteps(J), sig = JSON.stringify([S, !!gState.err, !!gState.wait]), ic = {done:I.check, err:I.close || "×", run:'<i class="ga-spin"></i>', todo:'<i class="ga-dot"></i>'};
  const code = gState.code || "", btn = (cls, act, txt, more = "") => `<button class="btn block${cls}" style="margin-top:8px" data-act="${act}"${more}>${txt}</button>`;
  view().innerHTML = B + H("Analyse du cours", esc(J.name || "Fichier vidéo")) + `
    <div class="card ga" data-sig="${esc(sig)}">
      <div class="ga-bar${S.some(x => x.s === "run") && !gState.err ? " live" : ""}"><i style="transform:scaleX(${gState.err ? 0 : gPct(J)})"></i></div>
      <ol class="ga-steps">${S.map(x => `<li class="${x.s}"><span class="ga-ic">${ic[x.s]}</span><span>${esc(x.n)}${x.up ? `<small>${upTxt(x.up)}</small><span class="ga-up"><i style="width:${(x.up.off / x.up.size * 100).toFixed(1)}%"></i></span>` : x.s === "run" && x.since ? `<small>${x.note ? esc(x.note) + " · " : ""}depuis <b data-since="${x.since}">${gAgo(x.since)}</b></small>` : x.s === "err" && x.why ? `<small>${esc(x.why)}</small>` : ""}</span></li>`).join("")}</ol>
      ${gState.wait && !gState.err ? `<p class="small ga-wait">${esc(gState.wait.msg)} Rien n'est perdu : l'analyse reprend toute seule <b>${gWaitTxt()}</b>.</p><button class="btn block sec" data-act="g-retry">Reprendre maintenant</button>` : ""}
      ${gState.err ? `<p class="ga-err">${esc(gState.err)}</p>${code === "clfail" ? btn("", "g-clretry", "Redemander à Claude") : btn("", "g-retry", "Réessayer")}${code === "clfail" && J.up?.done ? btn(" sec", "gm-prep", "Faire les fiches sur mon téléphone") : ""}${code === "clnone" ? btn(" sec", "go", "Brancher Claude", ' data-tab="profil" data-sub="fiches-claude"') : /^gh/.test(code) ? btn(" sec", "go", "Vérifier la clé GitHub", ' data-tab="profil" data-sub="fiches-claude"') : ""}`
        : `<p class="small ga-last">${gGhLast(J)}</p>`}
      <button class="linkbtn" style="margin-top:10px" data-act="g-abort">Abandonner l'analyse</button></div>
    ${gQueue().length ? `<section class="sec"><h2>À suivre</h2><div class="list ga-q">${gQueue().map((x, i) => `<div class="li"><span class="ic">${I.play}</span><span><b>${esc(gQLabel(x))}</b><span>${i === 0 ? "juste après" : `dans ${i + 1}`}</span></span><button class="linkbtn" data-act="g-q-del" data-v="${i}" aria-label="Retirer de la file">Retirer</button></div>`).join("")}</div></section>` : ""}
    ${J.ami && J.req?.cl?.st === "ami" && !J.draft ? `<section class="sec gm-main"><h2>À toi : les fiches avec ton IA</h2>
      <p class="small">Whisper a écouté tout le cours. Tako te prépare le texte complet (les mêmes consignes et les mêmes fichiers que le Claude de Tako, et chaque phrase entendue) : envoie-le à l'IA de ton téléphone (Claude gratuit, ChatGPT…), colle sa réponse, et Tako la contrôle comme sur GitHub avant de publier.</p>
      <button class="btn block" data-act="gm-prep">Faire les fiches avec mon IA</button></section>` : ""}
    ${J.up?.done && J.req?.cl?.jid && !J.draft && !J.byCl && !J.ami ? `<section class="sec gm-main"><h2>Faire les fiches sur le téléphone</h2>
      <p class="small">Claude reste le plus rapide quand il a du quota. Sinon, Tako prépare tout le texte du cours (règles, informations, vocabulaire du JJB gi et no-gi, notes visuelles, phrases de Whisper) : copie-le dans l'IA de ton téléphone (Claude, ChatGPT…), puis colle sa réponse ici. Tako contrôle chaque ligne et publie.</p>
      <button class="btn block sec" data-act="gm-prep">Préparer le texte pour l'IA</button></section>` : ""}
    <p class="small">La vidéo part sur ton dépôt GitHub privé. Là-bas, Whisper écoute tout le cours (une dizaine de minutes pour une heure), puis Claude écrit les fiches en citant ce que dit l'instructeur, et se relit (une IA de secours prend le relais si son quota est épuisé). L'app recontrôle chaque ligne : elle doit citer une phrase vraiment dite. Une fois la vidéo envoyée, tu peux fermer l'app : tout continue sur GitHub, et les fiches arrivent à la prochaine ouverture.</p>`;
}
/* ============================== LES FICHES Faites SUR LE TÉLÉPHONE ==============================
   Quand Claude n'a plus de quota (ou qu'on préfère une autre IA), Tako prépare ici tout le texte du cours : les règles,
   le vocabulaire du lexique entendu dans le cours (gi et no-gi) et les phrases de Whisper. On le colle dans l'IA de son
   téléphone (Claude, ChatGPT…), puis on colle sa réponse : l'app recontrôle chaque ligne (« la parole fait foi ») et publie. */
const GMAIN_REGLE = `Tu es un excellent professeur de grappling (JJB gi et no-gi, lutte) et tu écris les fiches de révision de l'app Tako.
Tu écris toutes les fiches en français (tutoiement, phrases courtes et claires), sauf les noms de techniques et de positions, qui restent en anglais.
Tu réponds UNIQUEMENT par un objet JSON valide : aucun commentaire, aucune balise Markdown, aucun texte avant ou après.

=== LA RÈGLE D'OR : LA PAROLE FAIT FOI ===
Chaque ligne de fiche reprend une ou plusieurs phrases du cours et cite leurs identifiants dans "ids" (exemple : "L12 L13").
Reformule clairement, à l'impératif pour un geste, en gardant les mots des phrases citées. N'ajoute RIEN : aucun détail,
aucune connaissance de JJB qui ne soit pas dans les phrases citées. Si une phrase est douteuse, ne l'utilise pas.
Chaque ligne porte aussi "cite" : les mots EXACTS de l'instructeur, recopiés depuis "dit", dans sa langue (au moins 3 mots,
sans rien changer), qui disent ce que dit ta ligne. C'est la preuve : Tako vérifie que "cite" est dans les phrases citées.

=== LES RÔLES ===
On écrit du point de vue de celui qui fait la technique. « je », « tu », « you », « on » = celui qui fait.
« il », « he », « him », « my partner », « the opponent » = le partenaire. Dessus/dessous, passeur/joueur de garde :
ne jamais inverser les rôles. Si on ne sait pas qui fait quoi, on n'écrit pas la ligne.

=== LES CÔTÉS ===
Gauche et droite exactement comme il les dit. Near/far = le côté du partenaire le plus proche ou le plus éloigné.
Inside/outside = entre ses bras ou ses jambes, ou à l'extérieur. Garde le possessif exact (« sa jambe droite » n'est pas
« ma jambe droite »). Ne corrige jamais un côté et ne le déduis pas de l'image.

=== CE QUI EST UN ENSEIGNEMENT ===
À garder : les gestes (mains, pieds, genoux, hanches, tête), leur ordre, leur direction, le timing, la pression ; les principes ;
les raisons (« parce que », « so that », « because ») ; les erreurs (« ne fais pas », « don't », « a common mistake ») ; les
réactions du partenaire (« s'il… », « if he… ») ; les suites (« de là », « then I can »).
À jeter : l'introduction, la publicité, les remerciements, les anecdotes, les hésitations et reprises, une démonstration ratée,
ce que fait le partenaire pour aider, les généralités (« c'est une super technique »).
Un « don't » n'est pas une étape : il va en "err" (ou "ctrl"), jamais en "etape" inversée.
Une question n'est pas une affirmation : seule la réponse est l'enseignement.

=== CHOISIR LA RUBRIQUE (r) ===
"etape" = un geste, dans l'ordre (au moins une par fiche). "idee" = le but, en une phrase (une seule par fiche).
"pos" = la position de départ, prise dans cette liste fermée : « Garde assise adverse », « Demi-garde », « Sa garde fermée », « Nord-sud », « Headquarters », « Toreando », « Jambes en l'air », « Stack », « Adversaire inversé », « Chevilles contrôlées », « Contrôle des tibias », « Back step », « Leg drag », « Adversaire sur le dos », « Debout », « Ta garde fermée », « Ta demi-garde », « Ta garde ouverte », « Garde ouverte adverse », « Mount », « Sous le mount », « Side control », « Sous le side control », « Knee on belly », « Son dos », « Il a ton dos », « Tortue adverse », « Ta tortue », « Sit out », « Front headlock », « Jambes emmêlées » (« Demi-garde », « Sa garde fermée », « Garde ouverte adverse » : tu es au-dessus, tu passes ; « Ta … » : tu es dessous) (une seule par fiche ; un détail court après une virgule est permis : « Adversaire sur le dos, la jambe tendue »).
"grip" = prises et contrôles (collar tie, underhook…).
"appui" = pieds, appuis, déplacements. "ctrl" = ce sur quoi il insiste (« le plus important », « always »).
"err" = une erreur à éviter. "react" = « S'il <ce qu'il fait> : <ce que tu fais> ». "next" = une vraie suite de cette fiche.
"instr" = un autre conseil. "pourquoi" = la raison qu'il donne, en entier (l'effet et sa cause).
"voir" = un geste montré sans être décrit : « Regarde comment… » (trois au plus par fiche, avec "ids" et "cite" de la phrase dite à ce moment). "test" = un point à tenter au sparring (une seule par fiche).
Une phrase qui contient un geste et sa raison peut donner deux lignes, chacune citant la même phrase.

=== LE PLAN : DES SITUATIONS ET DES OPTIONS, PAS L'ORDRE DE LA VIDÉO ===
Tako dessine un plan de cours à partir de tes fiches. Une fiche est une option qui part de sa situation de départ (« pos »).
- Écris « pos » avec un nom EXACT de la liste fermée ci-dessus (plus, si besoin, un détail court après une virgule).
Toutes les fiches qui commencent au même endroit ont exactement le même début de « pos ». Ne mets pas les détails du
déroulement dans « pos » : ils vont dans les lignes de la fiche.
- Plusieurs fiches avec le même « pos » sont des options parallèles (par exemple cinq sorties différentes du début du combat).
Elles ne s'enchaînent pas : ne mets pas l'une dans le « next » de l'autre, même si elles se suivent dans la vidéo.
- « next » sert seulement pour une vraie suite : ce que TU fais après cette fiche, ou une autre fiche qui continue la même séquence.
Si c'est une autre fiche, recopie son titre exact dans « next ». Si la technique suivante dans la vidéo est une autre option depuis
la même situation, elle a le même « pos », et pas de « next » entre elles.
- Chaque réaction différente de l'adversaire est une ligne « react » séparée. Si ta réponse est une autre fiche, recopie son titre
exact dans cette ligne « react ». N'utilise pas « next » pour une réaction de l'adversaire.
- Ne relie jamais deux fiches seulement parce qu'elles viennent l'une après l'autre dans la vidéo.
- 2.117 : chaque fiche d'action a une ligne {"r":"vers","texte":"<position>"} : la position où tu te retrouves à la fin de l'action, recopiée exactement de la liste fermée (exemple : "Adversaire sur le dos"), ou « Fin : <résultat> » (« Fin : soumission », « Fin : tu es sorti, face à lui », « Fin : passage, side control tenu »). Pas d'ids ni de cite : elle découle des étapes de la fiche. C'est elle qui dessine la flèche du plan. Une fiche "type":"base" n'en a pas, et « vers » n'est jamais la position de départ.
- Une fiche est une action ou une technique concrète que tu peux choisir. N'en fais pas une fiche ni une option pour une explication (« Pourquoi… », « Objectif… », « Principe… », « À retenir ») : mets cette explication dans « idee », « pourquoi » ou « instr » de l'action concernée.
- 2.99 : une ligne « react » cite la phrase où l'instructeur dit cette réaction ; si personne ne la dit, tu ne l'écris pas.
- 2.117 : écris pour quelqu'un qui ne voit pas la vidéo : jamais « ici », « comme ça », « ce truc », « et voilà », « finis là ». Nomme ce que l'instructeur montre (« la main sur sa hanche », « ton genou entre vous deux »). « Tu » est celui qui fait la technique, « il » l'adversaire. Une variante (« ça marche aussi de l'autre côté ») est une « etape » ou une « instr », jamais une « react ».
- 2.99 : une fiche qui enseigne les bases d'une position plutôt qu'une action (posture, distance, prises de base) reçoit "type":"base" : Tako la montre dans « Les bases de cette étape », pas comme une option.
- 2.99 : une même technique enseignée deux fois fait une seule fiche ; la variante (« s'il libère un pied ») va dans une ligne « etape » ou « react » de cette fiche.
- 2.99 : le titre d'une fiche dit l'action en quelques mots (« Knee cut sur la jambe du dessous »), jamais une phrase de situation (« Tu tiens sa tête… », « Quand il… », « S'il… », « Si… ») : la situation va dans « pos ». C'est le nom d'une case du plan : jamais une explication (« Pourquoi… », « Comment… », « Objectif… », « Trois raisons… ») ; écris ce que l'on fait (« Mettre l'adversaire sur le dos », pas « Pourquoi le mettre sur le dos »), même pour une fiche de base.
- 2.102 : Tako dessine le plan en flowchart : chaque position, ses options en dessous, et une flèche de chaque option vers la position de son « vers ». Chaque position doit donc être reliée : le « vers » d'une fiche d'une autre position y mène, ou l'instructeur la présente comme un nouveau point de départ, et la première fiche de cette position porte « Départ : <position> » dans « next ». Deux fiches qui commencent au même endroit ont exactement le même « pos ».
- 2.102 : une ligne « react » commence toujours par « S'il … ». Ce qui suit les deux-points est seulement ce que TU fais ; si l'adversaire fait deux choses (« il arrache ton bras puis attaque en kimura »), tout reste avant les deux-points. Une remarque (« ça marche aussi de l'autre côté ») va dans « ctrl » ou « instr », pas dans « react ».
- 2.118 : rien de hors sujet : pas d'anecdote, de publicité, d'abonnement, de compétition racontée ni de présentation de l'instructeur. Une fiche d'action a au moins deux lignes d'enseignement ; une même ligne n'est jamais recopiée dans deux fiches. Deux fiches ne se contredisent jamais (côté, prise, ordre) ; si l'instructeur montre deux versions, écris « variante : … ». Les étapes suivent l'ordre où on les fait, et la dernière mène au « vers ». Avant de répondre, suis ton plan comme un élève : depuis la première position, chaque « vers » mène à une position qui a ses options, et aucune position ne reste seule.

=== 2.131 : UNE FICHE QUI SERT VRAIMENT ===
- Une « etape » est un geste que TU fais : elle commence par un verbe à l'impératif, ou par sa condition (« S'il bloque, tourne… »). Un constat, un but ou une règle va dans "idee", "ctrl", "pourquoi" ou "instr".
- Chaque geste dit quoi (quelle main, quel pied, quel genou), où, et dans quelle direction, dès que l'instructeur le dit. S'il montre sans le dire, n'invente pas : écris une ligne "voir".
- Un geste de la séquence est une "etape", même si c'est une prise ou un pas. "grip" et "appui" : seulement ce qui reste vrai pendant toute l'action.
- L'instructeur refait souvent la technique deux ou trois fois : une seule suite d'étapes, dans l'ordre du geste. Un détail donné à la deuxième démonstration complète l'étape concernée et cite les deux phrases. Jamais deux lignes pour le même geste.
- « idee » dit ce que tu obtiens (« Dégager sa jambe pour passer en double under »), en 15 mots environ, jamais « c'est très important » ni le titre répété.
- « ctrl » : trois lignes au plus, les détails qui décident si ça marche. Tako les montre en haut de la fiche, sous « L'essentiel ». Le reste va dans "instr".
- « err » dit quoi faire à la place, quand l'instructeur le dit. « react » donne ta réponse dès qu'elle est dite, même plus loin dans le cours.
- « termes » : chaque terme a une définition courte et utile, jamais le même mot répété (« scoop grip » = « prise en cuillère sous la jambe »).
- 2.133 : une ligne "pourquoi" ou "err" qui parle d'un geste précis porte "sur" : le numéro de cette "etape" dans la fiche (1 = la première), par exemple {"r":"pourquoi","sur":2,"texte":"…","ids":"L14","cite":"…"}. Tako l'écrit juste sous cette étape. Pas de "sur" quand la raison vaut pour toute la technique.
- 2.133 : une fiche se lit en une minute (200 mots) et compte sept étapes au plus. Au-delà, retire ce qui est dit deux fois, ou coupe à la position stable où l'on peut s'arrêter : deux fiches reliées par "vers".
- 2.133 : ta réponse dans "react" apporte quelque chose de nouveau ; si elle répète une étape, écris l'étape avec sa condition (« S'il garde le genou serré, tords… ») et retire la réaction.

=== CE QUI EST VU À L'IMAGE (notes visuelles) ===
Quand des notes visuelles sont fournies plus bas, tu peux ajouter une ligne "vu" pour un détail utile montré à l'image : reprends
une de ces notes sans rien inventer, avec "ids":"" et "s" égal à sa seconde. N'écris aucune ligne "vu" si aucune note visuelle n'est fournie.

=== LES NOMS DE TECHNIQUES (gi et no-gi) ===
Les noms de techniques et de positions ne se traduisent pas : « headquarters », jamais « quartier général » ; « weave »,
jamais « tissage » ; « leg drag », « knee cut », « toreando », « smash pass », « body lock ». Ils s'écrivent comme dans le
vocabulaire du cours donné plus bas (colonne « écrire »). Un terme absent qui sonne comme un nom de technique reste en anglais.
Pour une action traduite, garde l'anglais entre parenthèses : « enjamber (step over) ».
Le gi permet les prises au col, aux manches et au revers ; le no-gi utilise underhooks, collar ties, poignets et le corps.
Garde cette différence quand l'instructeur la dit, sans jamais l'ajouter de toi-même.

=== UNE BONNE FICHE ===
Une fiche = une technique, une situation ou une idée enseignée d'un bloc. "t" = la seconde de début de la fiche.
Noms courts, tous différents. "chap" regroupe les fiches d'un même chapitre (pas une flèche du plan).
Le plan du cours ne suit pas l'ordre de la vidéo : il suit les situations de départ et les vraies suites.
Une fiche doit permettre de refaire la technique sans revoir la vidéo : reprends tous les détails dits, un par ligne, dans
l'ordre d'exécution. Ne résume pas, ne fusionne pas deux consignes.
Fais TOUT le cours, du début à la fin (en général 20 à 40 fiches pour une heure). Chaque passage de 5 minutes où l'instructeur
enseigne doit avoir au moins une fiche qui cite ses phrases.

=== LE FORMAT EXACT ===
{"n":"titre du cours","a":"instructeur","lang":"langue parlée","disc":"no-gi","d":"ce que le cours apprend, en une ou deux phrases",
 "termes":[{"terme":"knee cut","fr":"passage en coupe du genou"}],
 "ch":[{"t":125,"n":"nom de la fiche","chap":"chapitre","type":"base (seulement pour les bases d'une position ; sinon, pas de type)","l":[
   {"r":"idee","texte":"objectif, en une phrase","ids":"L12","cite":"mots exacts de L12"},
   {"r":"pos","texte":"position de départ","ids":"L12","cite":"mots exacts de L12"},
   {"r":"etape","texte":"une étape","ids":"L13 L14","cite":"mots exacts de L13 ou L14"},
   {"r":"grip","texte":"…","ids":"L15","cite":"mots exacts de L15"},
   {"r":"err","texte":"…","ids":"L20","cite":"mots exacts de L20"},
   {"r":"vers","texte":"Side control"},
   {"r":"vu","texte":"détail montré sans être dit","ids":"","s":131}]}]}
"l" ne contient que des lignes de fiche ; chaque ligne a "r", "texte", "ids" et "cite".
Exceptions : une ligne "vers" n'a ni "ids" ni "cite". Une ligne "vu" a "ids":"" et "s" (sa seconde), sans "cite" ; elle n'apparaît que si des notes visuelles sont fournies.
"termes" : seulement les termes que l'instructeur emploie vraiment dans ce cours.

=== EXEMPLE DE FORME (ne recopie pas ces phrases) ===
Phrase L12 [1:20] : "Grab the pants low, near the ankle."
Lignes possibles :
{"r":"idee","texte":"Tenir le pantalon bas, près de la cheville","ids":"L12","cite":"Grab the pants low"}
{"r":"etape","texte":"Saisis le pantalon en bas, près de la cheville","ids":"L12","cite":"near the ankle"}
Ici "idee" donne le but et "etape" le geste : deux lignes qui citent la même phrase, chacune avec un morceau exact de la phrase.

=== SI LE COURS EST LONG (RÉPONSE EN PLUSIEURS MORCEAUX) ===
Réponds par un seul objet JSON si tout le cours tient dans ta réponse. S'il est long (plus de 300 phrases) ou si tu risques d'être coupé,
fais-le en 2 à 4 morceaux : chaque morceau est un objet JSON valide, dans un message séparé (ou l'un après l'autre).
- Morceau 1 : {"partie":1,"total":N,"n":"titre du cours","a":"instructeur","lang":"langue","disc":"no-gi","d":"ce que le cours apprend","termes":[...],"ch":[...]}
- Morceaux suivants : {"partie":2,"total":N,"ch":[...]} (répète "termes" s'il y en a d'autres).
Chaque fiche n'apparaît qu'une fois, dans l'ordre du cours. Ne coupe jamais un objet JSON au milieu. Fais des lignes courtes et concises.
Si on te dit « suite », envoie le morceau suivant.

=== AVANT DE RÉPONDRE ===
Relis chaque ligne contre ses phrases citées : le sens, le côté, le rôle, la négation. Corrige ou retire.
Puis réponds par le JSON seul, en français.`;

let gMan = null;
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
function gMainPrompt(D, tr){
  const mm = t => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, "0")}`;
  const lex = (Array.isArray(D?.lexique) ? D.lexique : []).filter(x => x && x.terme).map(x =>
    `- ${x.terme}${x.ecrire && x.ecrire !== x.terme ? ` → écrire « ${x.ecrire} »` : ""}${x.sens ? ` : ${x.sens}` : ""}${x.rubrique ? ` (${x.rubrique})` : ""}${x.aussi ? ` [aussi : ${x.aussi}]` : ""}`);
  const lignes = tr.map(x => `${x.id} [${mm(x.s)}] ${x.dit}${x.fr ? `\n   (traduction) ${x.fr}` : ""}`).join("\n");
  const carnet = (Array.isArray(D?.carnet) ? D.carnet : []).map(x => `- ${x}`).join("\n");
  const dur = Number.isFinite(+D?.duree) && +D.duree > 0 ? Math.round(+D.duree) : null;
  const lf = gLangFr(D?.langue);
  const vu = (Array.isArray(D?.vu) ? D.vu : []).filter(x => x && Number.isFinite(+x.s) && String(x.texte || "").trim()).map(x =>
    `- [${mm(+x.s)} = ${Math.round(+x.s)} s] ${x.texte}`);
  return `# Fiches du cours « ${D?.titre || "cours"} »\n\n${GMAIN_REGLE}\n\n` +
    `=== INFORMATIONS SUR LE COURS ===\nTitre : ${D?.titre || "non précisé"}\nSource : ${D?.source || "fichier vidéo"}\n` +
    `Langue parlée : ${D?.langue ? (lf ? `${lf} (${D.langue})` : D.langue) : "non précisée"} → écris la langue en français dans "lang".\n` +
    `Durée de la vidéo : ${dur ? `${mm(dur)} (${dur} s)` : "non précisée"} → "t" et "s" sont des secondes entières${dur ? `, entre 0 et ${dur}` : ""} ; les temps des phrases et des notes sont en minutes:secondes.\n` +
    `Instructeur : non fourni ; n'invente aucun nom, écris "Instructeur non nommé" dans "a" s'il n'est pas nommé dans le cours.\n` +
    `Discipline : écris "no-gi" ou "gi" dans "disc" seulement si le cours le dit clairement ; sinon ne mets pas "disc".\n\n` +
    `=== LE VOCABULAIRE DE CE COURS (lexique du dépôt, gi et no-gi) ===\n${lex.length ? lex.join("\n") : "(aucun terme particulier relevé : garde les noms de techniques en anglais)"}\n\n` +
    (vu.length ? `=== NOTES VISUELLES (ce que montre l'image, à ne pas confondre avec ce qui est dit) ===\n${vu.join("\n")}\n\n` : "") +
    (carnet ? `=== ERREURS DÉJÀ SIGNALÉES (ne pas les refaire) ===\n${carnet}\n\n` : "") +
    `=== LE COURS, PHRASE PAR PHRASE (transcription Whisper) ===\n${lignes}\n\n` +
    `=== RÉPONDS MAINTENANT ===\nUn seul objet JSON (ou des morceaux numérotés si le cours est long), tout le cours, du début à la fin, en français.`;
}
/* ---------- 2.103 : l'IA du téléphone reçoit exactement ce que lit le Claude de GitHub ----------
   Les fichiers du dépôt (consignes, guide de lecture, carte des positions, relecture, contrôle) sont lus au moment de préparer
   le texte : ils restent toujours ceux du dépôt. La réponse passe ensuite le vrai verifie.js du dépôt, lancé dans un Worker
   (isolé de l'app : il ne voit que la demande et la réponse), puis les contrôles de l'app comme d'habitude. */
const GKIT = ["CLAUDE.md", "comprendre.md", "carte.md", "relecture.md", "verifie.js"];
let gKit = null;
async function gKitLoad(){
  if (gKit && Date.now() - gKit.at < 3600e3) return gKit;
  const L = await Promise.all(GKIT.map(f => ghApi(`contents/${f}`, {raw:true, ok404:true, to:60000}).catch(() => null)));
  const k = {at:Date.now()}; GKIT.forEach((f, i) => { k[f] = typeof L[i] === "string" ? L[i] : ""; });
  return gKit = k["CLAUDE.md"] ? k : null;
}
function gKitPrompt(D, tr, K){
  const id = D?.id || "cours", J1 = o => JSON.stringify(o);
  const info = {id, titre:D?.titre || "", source:D?.source || "", langue:D?.langue || "", duree:D?.duree ?? null, transcription:D?.transcription || "whisper"};
  const part = (f, t) => t ? `\n\n==================== ${f} ====================\n${t.trim()}` : "";
  return `# Fiches du cours « ${D?.titre || "cours"} »\n\n` +
`Tu vas faire exactement le travail du Claude qui écrit les fiches de l'app Tako sur GitHub, avec les mêmes fichiers. La seule différence : tu n'as ni dépôt ni outils. Donc :
- CLAUDE.md (tes consignes), comprendre.md, carte.md et relecture.md sont recopiés en entier plus bas. Lis-les tous, puis toute la demande, avant d'écrire.
- lexique.md complet est trop long à recopier : comme pour le Claude de GitHub, la demande contient les termes du lexique entendus dans ce cours (« lexique »). Suis leur colonne « ecrire ».
- La demande demandes/${id}.json est recopiée tout en bas : ses informations, son lexique, puis chaque phrase dite (« lignes »), une par ligne.
- Là où CLAUDE.md dit d'écrire resultats/${id}.json : écris ce JSON dans ta réponse, et rien d'autre (pas de texte autour).
- Là où il dit de lancer node verifie.js : Tako le lance lui-même sur ta réponse. Son code est recopié plus bas pour que tu saches exactement ce qu'il contrôle ; s'il trouve un problème, on te le renverra à corriger.
- Là où il parle de node phrases.js ou de parties/ : toutes les phrases du cours sont déjà recopiées en bas, lis-les toutes ; un long cours s'écrit en plusieurs morceaux, comme expliqué plus bas.
- Tu es aussi le relecteur : avant de répondre, fais toi-même sur ton JSON toute la relecture de relecture.md (sans outil : corrige dans ta réponse).
- Écris en français, sauf "cite" (les mots exacts de l'instructeur, dans sa langue) et les noms de techniques (voir le lexique).

SI LE COURS EST LONG (réponse en plusieurs morceaux) : réponds par un seul objet JSON si tout tient dans ta réponse. Sinon, en 2 à 4 morceaux, chacun un objet JSON valide :
- morceau 1 : {"partie":1,"total":N,"n":"…","a":"…","lang":"…","disc":"…","d":"…","termes":[…],"ch":[…]}
- morceaux suivants : {"partie":2,"total":N,"ch":[…]}
Chaque fiche n'apparaît qu'une fois, dans l'ordre du cours ; ne coupe jamais un objet JSON au milieu. Si on te dit « suite », envoie le morceau suivant.` +
    part("CLAUDE.md", K["CLAUDE.md"]) + part("comprendre.md", K["comprendre.md"]) + part("carte.md", K["carte.md"]) + part("relecture.md", K["relecture.md"]) +
    part("verifie.js (le contrôle que Tako lance sur ta réponse)", K["verifie.js"]) +
    `\n\n==================== LA DEMANDE demandes/${id}.json ====================\n` +
    `Informations : ${J1(info)}\n` +
    (Array.isArray(D?.carnet) && D.carnet.length ? `carnet (erreurs déjà relevées, ne les refais pas) :\n${D.carnet.map(x => "- " + (typeof x === "string" ? x : J1(x))).join("\n")}\n` : "") +
    `lexique (termes entendus dans ce cours) :\n${(Array.isArray(D?.lexique) ? D.lexique : []).map(J1).join("\n") || "(aucun)"}\n` +
    (Array.isArray(D?.vu) && D.vu.length ? `vu :\n${D.vu.map(J1).join("\n")}\n` : "") +
    `lignes (${tr.length} phrases) :\n${(Array.isArray(D?.lignes) ? D.lignes : []).map(x => J1(x)).join("\n")}\n\n` +
    `==================== RÉPONDS MAINTENANT ====================\nLe JSON de resultats/${id}.json (ou ses morceaux numérotés), tout le cours du début à la fin, après ta relecture.`;
}
/* Le vrai verifie.js du dépôt, dans un Worker : « require("fs") » lit la demande et la réponse, « process.exit » arrête le script. */
function gVerifie(src, D, R){
  return new Promise(res => {
    if (!src || typeof Worker === "undefined") return res(null);
    const code = `onmessage = e => { const {src, D, R} = e.data, out = []; let c = 0; class Stop { constructor(k){ this.k = k; } }
      const fs = {readFileSync: f => JSON.stringify(/demandes\\//.test(f) ? D : R)};
      const proc = {argv:["node", "verifie.js", "x"], exit:k => { throw new Stop(k); }};
      const con = {log:(...a) => out.push(a.join(" ")), error:(...a) => out.push(a.join(" ")), warn:() => {}};
      try { new Function("require", "process", "console", src)(m => m === "fs" ? fs : {}, proc, con); }
      catch (x) { if (x instanceof Stop) c = x.k; else { postMessage({err:String(x && x.message || x)}); return; } }
      postMessage({code:c, out:out.join("\\n")}); };`;
    let w; try { w = new Worker(URL.createObjectURL(new Blob([code], {type:"text/javascript"}))); } catch { return res(null); }
    const t = setTimeout(() => { w.terminate(); res(null); }, 20000);
    w.onmessage = e => { clearTimeout(t); w.terminate(); res(e.data && !e.data.err ? e.data : null); };
    w.onerror = () => { clearTimeout(t); w.terminate(); res(null); };
    w.postMessage({src, D, R});
  });
}
/* Les IA oublient parfois "ids" mais recopient "cite" : on retrouve la phrase exacte. */
function gMainIds(o, tr){
  const T = tr.map(x => ({id:x.id, d:gPlat(x.dit + " " + (x.fr || ""))}));
  const fill = it => {
    if (!it || typeof it !== "object") return;
    const ids = String(Array.isArray(it.ids) ? it.ids.join(" ") : it.ids || "").match(/L\d+/g);
    if (ids && ids.length) return;
    const c = gPlat(it.cite || ""); if (c.length < 8) return;
    const L = T.filter(x => x.d.includes(c)); if (L.length) it.ids = L.slice(0, 2).map(x => x.id).join(" ");
  };
  (Array.isArray(o?.ch) ? o.ch : []).forEach(f => {
    (Array.isArray(f?.l) ? f.l : []).forEach(fill); (Array.isArray(f?.det) ? f.det : []).forEach(fill);
    GLS.forEach(r => gArr(f?.[r]).forEach(fill)); GL1.forEach(r => { if (f?.[r]) fill(f[r]); });
  });
}
async function gMainPrep(){
  const J = gJob(), q = J?.req?.cl;
  if (!J || !q?.jid) return toast("La vidéo n'est pas encore partie sur GitHub.");
  if (!J.up?.done) return toast("Attends la fin de l'envoi de la vidéo.");
  if (!clOn()) return toast("Branche d'abord GitHub (Profil › Claude pour les fiches) : Tako y lit les phrases de Whisper.");
  let D = null;
  try { D = gJson(await ghApi(`contents/demandes/${q.jid}.json`, {raw:true, ok404:true, to:120000}) || ""); }
  catch (e) { return toast(e.message); }
  const tr = (D?.lignes || []).filter(x => x?.id && Number.isFinite(+x.s) && String(x.dit || "").trim())
    .map(x => ({id:x.id, s:+x.s, dit:String(x.dit), fr:String(x.fr || ""), ens:true, st:"ok"}));
  if (!tr.length) return toast("L'écoute Whisper n'a pas encore écrit les phrases du cours. Reviens dans quelques minutes.");
  const K = await gKitLoad().catch(() => null);
  gMan = {jid:q.jid, D, tr, kit:K};
  openSheet(`<h2>Faire les fiches avec ton IA</h2>
    <p class="small"><b>1.</b> Envoie ce texte à l'IA de ton téléphone (Claude, ChatGPT…). ${K ? "Il contient exactement ce que lit le Claude de Tako sur GitHub : ses consignes, le guide pour comprendre un cours, la carte des positions, la relecture, le contrôle, le vocabulaire du cours et chaque phrase entendue par Whisper." : "Il contient les règles, le vocabulaire du cours, les informations du cours, les notes visuelles s'il y en a et chaque phrase de l'instructeur."}</p>
    <p class="small">Le texte est long : Claude (même gratuit) le prend d'un coup. Si ChatGPT dit qu'il est trop long, envoie-le en fichier.</p>
    <textarea id="gm-prompt" readonly spellcheck="false" style="height:150px;font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:16px"></textarea>
    <button class="btn block" style="margin-top:8px" data-act="gm-copy">Copier le texte</button>
    <button class="btn block sec" style="margin-top:8px" data-act="gm-file">${I.share}Envoyer en fichier</button>
    <p class="small" style="margin-top:16px"><b>2.</b> Colle ici la réponse de l'IA (elle commence par « { »). Si elle est en plusieurs morceaux, colle-les ici (ou l'un après l'autre : Tako garde les morceaux reçus). Tako vérifie que chaque ligne cite le cours, puis publie.</p>
    <textarea id="gm-rep" placeholder="Colle la réponse de l'IA (ou son premier morceau)" spellcheck="false" style="height:120px;font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:16px"></textarea>
    <button class="btn block" style="margin-top:8px" data-act="gm-use">Vérifier ces fiches</button>
    <p class="small" id="gm-msg"></p><div id="gm-ver"></div>`);
  const t = $("#gm-prompt"); if (t) t.value = K ? gKitPrompt(D, tr, K) : gMainPrompt(D, tr);
}
function gmCopy(id = "gm-prompt"){
  const t = $("#" + id)?.value || "", bon = () => toast("Texte copié : colle-le dans l'IA de ton téléphone.");
  try { navigator.clipboard.writeText(t).then(bon, () => gmCopyMain(id)); } catch { gmCopyMain(id); }
}
/* 2.103 : le texte en fichier (.txt), pour une IA qui refuse un message trop long */
async function gmFile(){
  const t = $("#gm-prompt")?.value || ""; if (!t) return;
  const name = "fiches-tako-" + (gMan?.jid || "cours") + ".txt", f = new File([t], name, {type:"text/plain"});
  try { if (navigator.canShare?.({files:[f]})) { await navigator.share({files:[f], title:"Fiches Tako"}); return; } } catch (e) { if (e?.name === "AbortError") return; }
  const a = document.createElement("a"); a.href = URL.createObjectURL(f); a.download = name; document.body.appendChild(a); a.click(); a.remove();
  toast("Fichier enregistré : joins-le à ton IA, avec le message « Fais ce que dit ce fichier ».");
}
function gmCopyMain(id = "gm-prompt"){
  const a = $("#" + id); if (!a) return;
  a.focus(); a.select(); let ok = false; try { ok = document.execCommand("copy"); } catch {}
  toast(ok ? "Texte copié : colle-le dans l'IA de ton téléphone." : "Sélectionne tout le texte, puis copie-le à la main.");
}
async function gmUse(force){
  const msg = t => { const el = $("#gm-msg"); if (el) el.textContent = t; toast(t); };
  if (!gMan) return msg("Ferme cette feuille et touche de nouveau « Préparer le texte pour l'IA ».");
  const objs = gJsonAll($("#gm-rep")?.value || "");
  if (objs.some(o => o && o._err)) return msg("La réponse est coupée ou illisible (JSON incomplet). Copie toute la réponse de l'IA, ou demande-lui de la refaire en plusieurs morceaux comme indiqué dans le texte.");
  const withCh = objs.filter(o => o && Array.isArray(o.ch));
  if (!withCh.length) {
    const e = objs.find(o => o && o.erreur);
    return msg(e ? "L'IA a répondu par une erreur : " + e.erreur : "Je ne trouve pas de fiches (le champ « ch ») dans cette réponse. Copie toute la réponse de l'IA.");
  }
  const num = o => Math.max(0, Math.round(+((o.partie ?? o.morceau) || 0)));
  const parts = withCh.filter(o => num(o) > 0);
  let o;
  if (parts.length) {
    gMan.parts ||= {}; gMan.total ||= 0;
    const total = Math.max(gMan.total, ...withCh.map(p => +(p.total || 0) || 0));
    if (total) gMan.total = total;
    parts.forEach(p => { gMan.parts[num(p)] = p; });
    const got = Object.keys(gMan.parts).map(Number).sort((a, b) => a - b);
    const N = gMan.total || Math.max(...got);
    if (N > 1 && got.length < N) {
      const miss = []; for (let k = 1; k <= N; k++) if (!gMan.parts[k]) miss.push(k);
      return msg(`Morceau${got.length > 1 ? "x" : ""} ${got.join(", ")} reçu${got.length > 1 ? "s" : ""} sur ${N}. Copie-colle le morceau ${miss[0]} dans la case, puis touche de nouveau « Vérifier ces fiches ».`);
    }
    o = gMainFuse(got.map(k => gMan.parts[k]));
  } else {
    gMan.parts = {}; gMan.total = 0;
    o = gMainFuse(withCh);
  }
  if (o.erreur) return msg("L'IA a répondu par une erreur : " + o.erreur);
  gMainIds(o, gMan.tr);
  /* 2.103 : le même contrôle que sur GitHub ; s'il reste des problèmes, un message de correction à renvoyer à l'IA */
  const ver = $("#gm-ver"); if (ver) ver.innerHTML = "";
  if (gMan.kit?.["verifie.js"] && !force) {
    const el = $("#gm-msg"); if (el) el.textContent = "Tako lance le contrôle du dépôt (verifie.js) sur ces fiches…";
    const V = await gVerifie(gMan.kit["verifie.js"], gMan.D, JSON.parse(JSON.stringify(o)));
    if (V && V.code) {
      gMan.parts = {}; gMan.total = 0;
      const pb = String(V.out || "").split("\n").filter(x => /^- /.test(x)).map(x => x.slice(2)), n = pb.length || 1;
      const fix = `Tako a lancé verifie.js sur ta réponse. Il reste ${n > 1 ? n + " problèmes" : "un problème"} :\n${V.out}\n\nCorrige chacun d'eux en suivant CLAUDE.md, sans rien ajouter que l'instructeur ne dise, refais la relecture, puis renvoie le JSON complet du cours (tout le cours, pas seulement les fiches corrigées), en morceaux numérotés comme avant si besoin.`;
      if (el) el.textContent = "";
      if (ver) { ver.innerHTML = `<div class="card gm-pb"><b>${n > 1 ? n + " problèmes" : "Un problème"} à faire corriger par l'IA</b>
        <ul class="small">${(pb.length ? pb : [V.out]).slice(0, 12).map(x => `<li>${esc(x)}</li>`).join("")}${pb.length > 12 ? `<li>… et ${pb.length - 12} autres (dans le message)</li>` : ""}</ul>
        <textarea id="gm-fix" readonly hidden></textarea>
        <button class="btn block" data-act="gm-fixcopy">Copier le message de correction</button>
        <p class="small">Envoie-le dans la même conversation, puis remplace la réponse ci-dessus par la nouvelle et touche de nouveau « Vérifier ces fiches ».</p>
        <button class="linkbtn" data-act="gm-force">Publier quand même (Tako retirera les lignes qui ne citent pas le cours)</button></div>`;
        $("#gm-fix").value = fix; ver.scrollIntoView({block:"nearest"}); }
      const r = $("#gm-rep"); if (r) r.value = "";
      return;
    }
  }
  const c0 = gFrom3(o); if (!c0) return msg("Cette réponse n'a pas de fiches (le champ « ch »).");
  const a = gAssemble({tr:gMan.tr, dur:gMan.D?.duree || null, vu:Array.isArray(gMan.D?.vu) ? gMan.D.vu : [], fa:{0:c0}, eN:1});
  if (!a || a.err) return msg("Aucune fiche n'a passé les contrôles : chaque ligne doit citer des phrases du cours dans « ids » et recopier ses mots exacts dans « cite ». Redemande à l'IA en suivant le format du texte copié.");
  const lines = a.course.ch.reduce((s, f) => s + (f.det?.length || 0) + GLS.reduce((m, k) => m + (f[k]?.length || 0), 0) + GL1.reduce((m, k) => m + (f[k] ? 1 : 0), 0), 0);
  const ret = a.course.ch.reduce((s, f) => s + (f.retire?.length || 0), 0);
  gMan.course = a.course; gMan.holes = a.holes;
  closeSheet();
  openSheet(`<h2>Publier ces fiches ?</h2>
    <p class="small">${a.course.ch.length} fiche${a.course.ch.length > 1 ? "s" : ""}, ${lines} ligne${lines > 1 ? "s" : ""} vérifiée${lines > 1 ? "s" : ""}${ret ? `, ${ret} ligne${ret > 1 ? "s" : ""} retirée${ret > 1 ? "s" : ""} (elle${ret > 1 ? "s ne citaient" : " ne citait"} pas le cours)` : ""}.</p>
    <button class="btn block" style="margin-top:10px" data-act="gm-pub">Publier</button>`);
}
async function gmPub(){
  if (!gMan?.course) return;
  const J0 = gJob(); if (!J0) { closeSheet(); return toast("L'analyse a été abandonnée : ces fiches ne peuvent plus être publiées ici."); }
  gState.halt = true;
  const J = {...J0, tr:gMan.tr, dur:gMan.D?.duree || null, vu:Array.isArray(gMan.D?.vu) ? gMan.D.vu : [], draft:gMan.course, holes:gMan.holes, byMain:1};
  delete J.clStop; delete J.clErr;
  gSave(J); closeSheet(); await gPublish();
}
/* ============================== 2.100 : DES FICHES DEPUIS UN LIEN YOUTUBE, SANS GITHUB ==============================
   Pour les amis qui n'ont ni GitHub ni la vidéo en fichier : l'app Gemini (gratuite) sait regarder une vidéo YouTube.
   Tako lui donne le lien et les règles des fiches ; Gemini répond avec les phrases de l'instructeur (« lignes », mot pour mot,
   avec leur seconde) et les fiches qui les citent. Tako vérifie chaque ligne contre ces phrases (gMainIds → gFrom3 → gAssemble),
   comme pour Whisper, puis publie un cours lié à la vidéo YouTube (lecteur YouTube, rien n'est téléchargé).
   Limite dite à l'utilisateur : les phrases viennent de Gemini, pas d'une écoute Whisper. */
const ytIdOf = s => { const m = String(s || "").match(/(?:youtube\.com\/(?:watch\?(?:[^#]*&)?v=|shorts\/|live\/|embed\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/); return m ? m[1] : null; };
let gYt = null;
/* 2.100 : un cours de la même vidéo fait avec Whisper (fichier envoyé sur GitHub, ou importé) : Gemini ne le remplace jamais */
const ytWhisper = yt => VIDEOS.find(v => v.yt === yt && v.by !== "lien" && v.ch?.length);
function ytPrompt(url, titre){
  return `# Fiches d'un cours de grappling, depuis une vidéo YouTube\n\nLa vidéo : ${url}\n` +
    `Regarde cette vidéo YouTube en entier (tu peux t'aider de sa transcription).\n\n` +
    `=== D'ABORD : LES PHRASES DE L'INSTRUCTEUR (« lignes ») ===\n` +
    `Dans "lignes", recopie MOT POUR MOT, dans la langue où il parle, chaque phrase où l'instructeur enseigne (gestes, détails, raisons,\n` +
    `erreurs, réactions de l'adversaire, suites), dans l'ordre de la vidéo, avec la seconde où elle commence :\n` +
    `"lignes":[{"id":"L1","s":95,"dit":"Grab the pants low, near the ankle."},{"id":"L2","s":99,"dit":"..."}]\n` +
    `Les identifiants se suivent (L1, L2, L3…) sur tout le cours, même en plusieurs morceaux ; "s" est en secondes entières.\n` +
    `N'invente aucune phrase et ne la reformule pas. Si tu ne peux pas accéder à ce que dit la vidéo, réponds seulement\n` +
    `{"erreur":"je ne peux pas lire cette vidéo"}.\n` +
    `Les fiches citent ensuite ces lignes ("ids" et "cite") : dans les règles ci-dessous, « les phrases du cours » et « dit » sont tes lignes.\n\n` +
    `${GMAIN_REGLE}\n\n` +
    `=== INFORMATIONS SUR LE COURS ===\nTitre : ${titre || "reprends le titre de la vidéo, traduit en français s'il est dans une autre langue"}\n` +
    `Instructeur : écris son nom dans "a" s'il est dit dans la vidéo ou son titre, sinon "Instructeur non nommé".\n` +
    `Discipline : écris "no-gi" ou "gi" dans "disc" seulement si c'est clair ; sinon ne mets pas "disc".\n` +
    `Aucune note visuelle n'est fournie : n'écris pas de ligne "vu".\n\n` +
    `=== RÉPONDS MAINTENANT ===\nUn seul objet JSON {"n":…,"a":…,"lang":…,"d":…,"termes":[…],"lignes":[…],"ch":[…]}, tout le cours, en français.\n` +
    `S'il est long, des morceaux {"partie":1,"total":N,…,"lignes":[…],"ch":[…]} : chaque morceau porte ses propres lignes et les fiches qui les citent.`;
}
function ytSheet(){
  gYt = null;
  openSheet(`<h2>Des fiches depuis un lien YouTube</h2>
    <p class="small">Sans GitHub ni fichier : c'est <b>Gemini</b> (l'app gratuite de Google) qui regarde la vidéo, car c'est l'IA qui sait ouvrir un lien YouTube. Tako vérifie ensuite chaque ligne de fiche, et le cours se regarde avec le lecteur YouTube.</p>
    <div class="field" style="margin-top:10px"><label for="yt-url">1. Le lien de la vidéo</label><input class="input" id="yt-url" type="url" inputmode="url" autocomplete="off" placeholder="https://youtu.be/…" style="font-size:16px"></div>
    <div class="field"><label for="yt-titre">Titre (facultatif)</label><input class="input" id="yt-titre" type="text" autocomplete="off" placeholder="Gemini reprend celui de la vidéo" style="font-size:16px"></div>
    <p class="small" id="yt-ok" style="margin:4px 0 0"></p>
    <p class="small" style="margin-top:14px"><b>2.</b> Copie ce texte, ouvre Gemini et colle-le dans une nouvelle conversation.</p>
    <textarea id="gm-prompt" readonly spellcheck="false" placeholder="Colle d'abord le lien" style="height:110px;font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:16px"></textarea>
    <div class="grid2" style="margin-top:8px"><button class="btn" data-act="gm-copy" id="yt-copy" disabled>Copier le texte</button><a class="btn sec" href="https://gemini.google.com/app" target="_blank" rel="noopener">Ouvrir Gemini</a></div>
    <p class="small" style="margin-top:16px"><b>3.</b> Colle ici sa réponse (elle commence par « { »). En plusieurs morceaux ? Colle-les ici, ensemble ou l'un après l'autre.</p>
    <textarea id="yt-rep" placeholder="Colle la réponse de Gemini" spellcheck="false" style="height:110px;font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:16px"></textarea>
    <button class="btn block" style="margin-top:8px" data-act="yt-use">Vérifier ces fiches</button>
    <p class="small" id="yt-msg"></p>`);
  const upd = () => { const u = $("#yt-url")?.value || "", id = ytIdOf(u), ok = $("#yt-ok"), t = $("#gm-prompt"), b = $("#yt-copy");
    if (id) gYt = {...(gYt?.yt === id ? gYt : {parts:{}, total:0}), yt:id, url:`https://www.youtube.com/watch?v=${id}`};
    const wh = id && ytWhisper(id);
    if (ok) ok.textContent = wh ? `Ce cours existe déjà, fait avec l'écoute Whisper (« ${wh.n} ») : il est plus fiable, Gemini ne le remplacera pas.` : id ? (vidOf("yt-" + id) ? "Lien reconnu. Ce cours est déjà dans ton Dojo (fait par Gemini) : ses fiches seront remplacées." : "Lien reconnu.") : u.trim() ? "Ce n'est pas un lien de vidéo YouTube." : "";
    if (wh) { if (t) t.value = ""; if (b) b.disabled = true; gYt = null; return; }
    if (t) t.value = id ? ytPrompt(gYt.url, ($("#yt-titre")?.value || "").trim()) : "";
    if (b) b.disabled = !id; };
  $("#yt-url")?.addEventListener("input", upd); $("#yt-titre")?.addEventListener("input", upd);
}
function ytUse(){
  const msg = t => { const el = $("#yt-msg"); if (el) el.textContent = t; toast(t); };
  if (!gYt?.yt) return msg("Colle d'abord le lien de la vidéo YouTube (étape 1).");
  const objs = gJsonAll($("#yt-rep")?.value || "");
  if (objs.some(o => o && o._err)) return msg("La réponse est coupée ou illisible. Copie toute la réponse de Gemini, ou demande-lui de la refaire en plusieurs morceaux.");
  const e = objs.find(o => o && o.erreur && !Array.isArray(o.ch)); if (e) return msg("Gemini dit : « " + e.erreur + " ». Vérifie que la vidéo est publique, ou réessaie dans une nouvelle conversation.");
  const got = objs.filter(o => o && (Array.isArray(o.ch) || Array.isArray(o.lignes)));
  if (!got.length) return msg("Je ne trouve ni phrases (« lignes ») ni fiches (« ch ») dans cette réponse. Copie toute la réponse de Gemini.");
  const num = o => Math.max(0, Math.round(+((o.partie ?? o.morceau) || 0)));
  let list = got;
  if (got.some(o => num(o) > 0)) {
    got.forEach(o => { gYt.parts[num(o) || 1] = o; }); gYt.total = Math.max(gYt.total, ...got.map(o => +(o.total || 0) || 0));
    const have = Object.keys(gYt.parts).map(Number).sort((a, b) => a - b), N = gYt.total || Math.max(...have);
    if (N > 1 && have.length < N) { const miss = []; for (let k = 1; k <= N; k++) if (!gYt.parts[k]) miss.push(k);
      $("#yt-rep").value = ""; return msg(`Morceau${have.length > 1 ? "x" : ""} ${have.join(", ")} reçu${have.length > 1 ? "s" : ""} sur ${N}. Dis « suite » à Gemini, colle le morceau ${miss[0]} ici, puis touche de nouveau « Vérifier ces fiches ».`); }
    list = have.map(k => gYt.parts[k]);
  }
  const o = gMainFuse(list), seen = new Set();
  const tr = list.flatMap(x => Array.isArray(x.lignes) ? x.lignes : []).filter(x => x && /^L\d+$/.test(String(x.id || "").trim()) && Number.isFinite(+x.s) && String(x.dit || "").trim())
    .map(x => ({id:String(x.id).trim(), s:Math.max(0, Math.round(+x.s)), dit:String(x.dit).trim(), fr:"", ens:true, st:"ok"})).filter(x => !seen.has(x.id) && seen.add(x.id)).sort((a, b) => a.s - b.s);
  if (tr.length < 5) return msg("Gemini n'a pas recopié les phrases de l'instructeur (« lignes »). Sans elles, Tako ne peut rien vérifier : redemande-lui en recollant le texte de l'étape 2.");
  gMainIds(o, tr);
  const c0 = gFrom3(o); if (!c0) return msg("Cette réponse n'a pas de fiches (le champ « ch »).");
  const a = gAssemble({tr, dur:null, vu:[], fa:{0:c0}, eN:1});
  if (!a || a.err) return msg("Aucune fiche n'a passé les contrôles : chaque ligne doit citer les phrases (« ids ») et recopier leurs mots (« cite »). Redemande à Gemini en recollant le texte de l'étape 2.");
  const lines = a.course.ch.reduce((s, f) => s + (f.det?.length || 0) + GLS.reduce((m, k) => m + (f[k]?.length || 0), 0) + GL1.reduce((m, k) => m + (f[k] ? 1 : 0), 0), 0);
  const ret = a.course.ch.reduce((s, f) => s + (f.retire?.length || 0), 0);
  gYt.course = a.course; gYt.tr = tr; gYt.holes = a.holes;
  closeSheet();
  openSheet(`<h2>Publier ces fiches ?</h2>
    <p class="small">${pl(a.course.ch.length, "fiche")}, ${lines} ligne${lines > 1 ? "s" : ""} vérifiée${lines > 1 ? "s" : ""}${ret ? `, ${ret} retirée${ret > 1 ? "s" : ""} (elle${ret > 1 ? "s ne citaient" : " ne citait"} aucune phrase)` : ""}, à partir de ${pl(tr.length, "phrase")} de l'instructeur relevée${tr.length > 1 ? "s" : ""} par Gemini.</p>
    <p class="small">Tako a vérifié que chaque ligne reprend ces phrases. Il ne peut pas vérifier que Gemini les a bien entendues : en cas de doute, regarde le passage (chaque étape ouvre la vidéo au bon moment), et garde le doigt sur une ligne fausse pour la retirer.</p>
    <button class="btn block" style="margin-top:10px" data-act="yt-pub">Publier</button>`);
}
async function ytPub(){
  const Y = gYt; if (!Y?.course) return;
  if (ytWhisper(Y.yt)) { closeSheet(); return toast("Ce cours existe déjà, fait avec l'écoute Whisper : il est gardé, Gemini ne le remplace pas."); }
  const id = "yt-" + Y.yt, old = vidOf(id) || VIDEOS.find(v => v.yt === Y.yt && v.by === "lien"), n = k => Y.course.ch.reduce((s, f) => s + (f[k]?.length || 0), 0);
  const last = Math.max(0, ...Y.tr.map(x => x.s), ...Y.course.ch.map(f => +f.t || 0));
  const rel = {tr:[Y.tr.length, Y.tr.length], x2:false, vu:[0, 0], det:n("det"), ret:n("retire"), open:0, by:"lien", ecoute:"gemini", ...(Y.holes?.length ? {holes:Y.holes} : {})};
  const c = {...Y.course, id:old?.id || id, by:"lien", raw:true, rel, src:"youtube", yt:Y.yt, url:Y.url, dur:Y.course.dur || last + 60, lang:(Y.course.lang || "vidéo") + ", phrases et fiches par Gemini (lien YouTube)"};
  await VDB.put(c.id, {rap:{lignes:Y.tr.map(({id, ens, st, ...x}) => x), vu:[]}, at:today()}, "raw").catch(() => {});
  gErrsAdd(c.ch.flatMap(f => (f.retire || []).map(r => ({t:String(r[0]).slice(0, 160), r:r[2]}))));
  courseSave(c, old || undefined); gYt = null; closeSheet();
  if (typeof bibSweep === "function") try { bibSweep(); } catch {}
  go("ecole", "video:" + c.id);
  toast(`${c.ch.length} fiches prêtes : tu peux réviser.`, "Voir", () => go("ecole", "video:" + c.id), 7000);
}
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
  if (!b && v.yt) { const e = gAdd({lien:1, yt:v.yt, fid:id, reid:id, name:v.n, at:Date.now(), lang:gLang(), gh:1}); if (e) toast(e); return; }
  if (!b) return toast(v.yt ? "Ce cours vient de YouTube : télécharge la vidéo, puis ajoute-la comme fichier (YouTube bloque GitHub)." : "La vidéo de ce cours n'est plus sur le téléphone : choisis-la d'abord sur la page du cours.");
  const e = gAdd({fid:id, name:v.n, size:b.size, at:Date.now(), reid:id, gh:1}); if (e) toast(e);
}
/* Un fichier vidéo choisi : gardé ici (lecture hors ligne), envoyé sur GitHub pour l'analyse.
   Ce qui se passe s'affiche dans la fenêtre « Ajouter un cours ». */
async function gNewFile(file){
  const box = $("#g-fst"), say = (m, bad) => { if (box && box.isConnected) { box.hidden = false; box.textContent = m; box.classList.toggle("bad", !!bad); } else toast(m); };
  if (!clOn()) return say("Branche d'abord Claude (Profil › Claude pour les fiches) : c'est lui qui fait les fiches, sur ton GitHub.", true);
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
