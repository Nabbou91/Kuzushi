"use strict";
/* ============================== GEMINI ÉCRIT LES FICHES (4.12, seul depuis la 4.13) ==============================
   Les amis font écrire leurs fiches par Gemini, avec leur clé gratuite. « L'option ChatGPT qui copie-colle c'est nul, on garde que Gemini » : plus rien
   à copier. Et « Claude et Gemini au moins à 8,5 » : une IA légère survole un long texte, invente un sens, oublie des raisons. Alors Tako aide :
   1. il coupe le cours en passages, aux silences (iaCoupe), et chaque message contient tout ce qu'il faut (kit-ami/ du dépôt des fiches) ;
   2. il répare lui-même ce qu'une machine sait réparer : une citation à un mot près, une phrase oubliée dans « ids », un nom de position (iaRepare) ;
   3. il lance les vrais contrôles du dépôt (verifie.js, plan.js), puis demande un second regard avec ce qu'il a trouvé ;
   4. le cours entier passe devant un prof sévère (iaMsgProf), qui le note et le corrige ligne par ligne. Les fiches de Claude aussi, quand une clé
      Gemini est branchée : ça ne prend rien sur l'abonnement Claude.
   localStorage : « kuzushi.ia » = {m, k, ex} (la clé, les modèles épuisés aujourd'hui) ; « kuzushi.iaw » = le travail en cours.
   Ni l'un ni l'autre n'est dans une sauvegarde. */
const IAK = "kuzushi.ia", IAW = "kuzushi.iaw", IA = {D:null, K:null, et:0};
/* 4.14 : stockage plein, le travail continue en mémoire. Avant, il se perdait à chaque pas et la même demande repartait chez Google jusqu'à finir le gratuit du jour */
const IA_MEM = {}, iaLis = k => { try { return JSON.parse(IA_MEM[k] ?? localStorage.getItem(k) ?? "null"); } catch { return null; } }, iaEcris = (k, o) => { const t = o ? JSON.stringify(o) : null; delete IA_MEM[k]; try { t ? localStorage.setItem(k, t) : localStorage.removeItem(k); } catch { IA_MEM[k] = t; } return true; };
const iaCfg = () => iaLis(IAK) || {}, iaOn = () => !!iaCfg().k;

/* ---------- 1. Couper le cours ----------
   Autour de 110 phrases (7 à 9 minutes) : sur un texte plus long, une IA légère survole.
   La coupure tombe sur le plus long silence du coin : l'instructeur change d'idée là, rarement au milieu d'un geste. */
function iaCoupe(L, max = 110){
  const n = L.length, N = Math.max(1, Math.ceil(n / max - .15)), M = []; let a = 0;
  for (let k = 0; k < N - 1; k++) { const but = a + (n - a) / (N - k), v = Math.max(6, Math.round(max * .18)); let b = Math.round(but), top = -1;
    for (let i = Math.max(a + 5, Math.round(but) - v); i <= Math.min(n - 5, Math.round(but) + v); i++) { const g = Math.min(20, L[i].s - L[i - 1].s) - Math.abs(i - but) / v * 1.5; if (g > top) { top = g; b = i; } }
    M.push([a, b]); a = b; }
  M.push([a, n]); return M;
}

/* ---------- 2. Les messages ---------- */
const iaMm = t => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, "0")}`, iaPh = x => `${x.id} [${Math.round(x.s)}] ${x.dit}`;
const IA_BANAL = /^(?:(?:no-)?gi|(?:guard|top|bottom) player|guard pass(?:ing)?|passing position|head position|inside leg|chest to chest|guard retention|base|points|training partner|knees?|half guard|closed guard|open guard|bottom position|top position)$/i;
const IA_AV = 8; /* les phrases d'avant et d'après, pour comprendre */
const iaDem = (D, [a, b]) => ({...D, lignes:D.lignes.slice(Math.max(0, a - IA_AV), b + IA_AV), carnet:[]});
/* Le passage : son contexte, ses termes, ses phrases, et ce qui est déjà écrit */
function iaPassage(D, M, k, fait){
  const L = D.lignes, [a, b] = M[k], T = L.slice(a, b), dit = " " + gPlat(T.map(x => x.dit).join(" ")) + " ", dur = D.duree || L[L.length - 1].s;
  /* un mot courant et sa traduction (« hips », hanches) ne sert à rien : restent les noms de techniques et de prises */
  const lex = (Array.isArray(D.lexique) ? D.lexique : []).filter(x => x?.terme && !IA_BANAL.test(x.terme) && (!x.ecrire || /\s/.test(x.terme) || gPlat(x.ecrire).includes(gPlat(x.terme)))).filter(x => [x.terme, ...String(x.aussi || "").split(/[,;/]/)].some(w => { w = gPlat(w); return w.length > 2 && dit.includes(" " + w); })).slice(0, 26);
  const deja = (fait || []).flatMap(o => o.ch || []).map(f => { const g = r => (f.l || []).find(x => x.r === r)?.texte || ""; return `- « ${f.n} » : ${g("pos")}${g("vers") ? " → " + g("vers") : ""}`; });
  return `# LE COURS\n\nTitre : ${D.titre || "non précisé"}\nLangue de l'instructeur : ${gLangFr(D.langue) || D.langue || "à reconnaître"}\n` +
    (M.length > 1 ? `Passage ${k + 1} sur ${M.length} : de ${iaMm(T[0].s)} à ${iaMm(L[b]?.s ?? dur)}, sur ${iaMm(dur)}.\n` : `Le cours entier : ${iaMm(dur)}.\n`) +
    (deja.length ? `\n## Déjà écrit dans les passages d'avant\n\n${deja.join("\n")}\n\nReprends ces noms de positions, et nomme une de ces fiches par son titre exact quand l'instructeur y renvoie. S'il revient sur une technique déjà écrite, n'en fais pas une seconde fiche : redonne une fiche avec exactement le même titre et seulement les lignes nouvelles (raison, erreur, réaction, conseil).\n` : "") +
    (lex.length ? `\n## Les termes qu'on y entend\n\n${lex.map(x => `- ${x.ecrire && x.ecrire !== x.terme ? `${x.terme}, à écrire « ${x.ecrire} »` : x.terme}${x.sens ? " : " + String(x.sens).slice(0, 110) : ""}`).join("\n")}\n` : "") +
    (a ? `\n## Juste avant, pour comprendre (déjà traité)\n\n${L.slice(Math.max(0, a - IA_AV), a).map(iaPh).join("\n")}\n` : "") +
    `\n## LE PASSAGE À TRAITER\n\nIdentifiant, seconde dans la vidéo, mots de l'instructeur.\n\n${T.map(iaPh).join("\n")}\n` +
    (b < L.length ? `\n## Juste après, pour comprendre (un autre message s'en occupe)\n\n${L.slice(b, b + IA_AV).map(iaPh).join("\n")}\n` : "");
}
const iaCombien = n => { const lo = Math.max(1, Math.round(n / 24)), hi = Math.max(lo + 1, Math.round(n / 13)); return `${lo} à ${hi}`; };
const iaMsgEcrit = (K, D, M, k, fait) => `${K.ecrire.trim()}\n\n---\n\n${iaPassage(D, M, k, fait)}\n---\n\nTout est là. Lis d'abord le passage en entier, repère les techniques et où elles mènent, puis écris. Un passage de cette longueur donne en général ${iaCombien(M[k][1] - M[k][0])} fiches, de 8 à 14 lignes chacune. Traite-le du début à la fin : la dernière technique mérite autant de détail que la première. Fais la relecture du § 6, puis réponds par l'objet JSON seul, complet, sans rien écrire autour.`;
/* Le second regard */
const iaMsgRelit = (K, D, M, k, fait, o, C) => `${K.ecrire.trim()}\n\n---\n\n${iaPassage(D, M, k, fait)}\n---\n\n# LES FICHES À RELIRE\n\n${iaJoli(o)}\n\n---\n\n# LE SECOND REGARD\n\n${K.relire.trim()}\n${C ? `\n# CE QUE TAKO A TROUVÉ\n\n${C}\n` : ""}\nRéponds par l'objet JSON complet et corrigé, avec toutes les fiches de ce passage, dans le même format, sans rien écrire autour.`;
const iaMsgCorrige = (K, D, M, k, fait, o, C) => `${K.ecrire.trim()}\n\n---\n\n${iaPassage(D, M, k, fait)}\n---\n\n# TES FICHES\n\n${iaJoli(o)}\n\n---\n\n# CE QUE TAKO REFUSE\n\n${C}\n\nCorrige seulement ces lignes, sans rien ajouter que l'instructeur ne dise et sans toucher au reste. Réponds par l'objet JSON complet, sans rien écrire autour.`;
const iaJoli = o => { const {ch, termes, plus, ...t} = o; return `{${JSON.stringify(t).slice(1, -1)}${Object.keys(t).length ? "," : ""}"termes":${JSON.stringify(termes || [])},\n"ch":[${(ch || []).map(({l, ...f}) => `{${JSON.stringify(f).slice(1, -1)},"l":[\n${(l || []).map(x => JSON.stringify(x)).join(",\n")}]}`).join(",\n")}]}`; };

/* ---------- 3. Lire sa réponse, et la réparer ---------- */
/* Une réponse coupée n'est pas perdue : toutes les fiches entières sont gardées */
function iaLit(t){
  t = String(t || "").replace(/^\uFEFF/, ""); const A = gJsonAll(t).filter(o => !o._err), o = A.find(x => x.erreur && !x.ch) || (A.some(x => Array.isArray(x.ch)) ? gMainFuse(A.filter(x => Array.isArray(x.ch))) : null); if (o) return o;
  const i = t.search(/"ch"\s*:\s*\[/); if (i < 0) { const F = A.filter(x => x.n && Array.isArray(x.l)); return F.length ? {ch:F} : null; }
  const ch = gJsonAll(t.slice(t.indexOf("[", i) + 1)).filter(x => !x._err && Array.isArray(x.l)); if (!ch.length) return null;
  const tete = k => new RegExp(`"${k}"\\s*:\\s*("(?:[^"\\\\]|\\\\.)*")`).exec(t.slice(0, i))?.[1], h = {}; ["n", "a", "lang", "disc", "d"].forEach(k => { try { const v = tete(k); if (v) h[k] = JSON.parse(v); } catch {} });
  const tm = /"termes"\s*:\s*\[/.exec(t.slice(0, i)); return {...h, termes:tm ? gJsonAll(t.slice(tm.index + tm[0].length, i)).filter(x => x.terme) : [], ch, coupe:1};
}
const IA_R = {objectif:"idee", but:"idee", position:"pos", depart:"pos", geste:"etape", essentiel:"ctrl", controle:"ctrl", raison:"pourquoi", erreur:"err", eviter:"err", reaction:"react", conseil:"instr", variante:"instr", prise:"grip", suite:"next", enchainement:"next", arrivee:"vers", regarder:"voir"};
const iaTete = t => String(t || "").split(/[,;(:]/)[0].trim();
/* La plus longue suite de mots de « cite » vraiment dite dans ces phrases */
function iaSuite(cite, X){
  const c = gPlat(cite).split(" ").filter(Boolean); let best = null;
  X.forEach(x => { const d = " " + gPlat(x.dit) + " "; for (let i = 0; i < c.length; i++) for (let j = c.length; j - i > (best?.n || 2); j--) if (d.includes(" " + c.slice(i, j).join(" ") + " ")) { best = {n:j - i, t:c.slice(i, j).join(" "), id:x.id}; break; } });
  return best && (best.n >= 4 || best.n >= c.length * .6) ? best : null;
}
function iaRepare(o, D, m, fait, vu0){
  const L = D.lignes, T = Object.fromEntries(L.map((x, i) => [x.id, {...x, i}])), P = L.slice(Math.max(0, m[0] - IA_AV), m[1] + IA_AV), dans = P.map(x => ({id:x.id, d:gPlat(x.dit)})), vues = new Set(P.map(x => x.id)); /* il ne peut citer que ce qu'il a lu */
  const avant = new Map((fait || []).flatMap(q => q.ch || []).map(f => [gPlat(f.n), f])), plus = [], ch = [];
  gArr(o.ch).forEach(f => { if (!f || typeof f !== "object") return; const vu = new Set(), un = {}; let l = [];
    gArr(f.l || f.lignes).forEach(x => { if (!x || typeof x !== "object") return; let r = String(x.r || "etape").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, ""); r = IA_R[r] || r; const texte = String(x.texte ?? x.text ?? "").replace(/\s+/g, " ").trim(); if (texte && r === "vu" && vu0) l.push({...x}); if (!texte || r === "vu") return;
      if (["idee", "pos", "test", "vers"].includes(r)) { if (un[r]) return; un[r] = 1; } const cle = gPlat(texte); if (r !== "pos" && r !== "vers") { if (vu.has(cle)) return; vu.add(cle); }
      if (r === "vers") { const v = gVers(texte) || crSitLegacyParts(texte)?.base; l.push({r, texte:v || texte}); return; }
      /* « L12-L14 », « L12, L13 », « 12 » : des phrases du cours, ou rien */
      let ids = String(Array.isArray(x.ids) ? x.ids.join(" ") : x.ids || "").replace(/L?(\d+)\s*(?:-|–|à)\s*L?(\d+)/g, (_, a, b) => +b > +a && b - a < 7 ? Array.from({length:b - a + 1}, (_, i) => "L" + (+a + i)).join(" ") : `L${a} L${b}`).match(/L?\d+/g) || [];
      ids = [...new Set(ids.map(y => y[0] === "L" ? y : "L" + y).filter(y => vues.has(y)))]; let cite = String(x.cite || "").trim(); const c = gPlat(cite);
      if (c.length > 5 && !gPlat(ids.map(y => T[y].dit).join(" ")).includes(c)) { const z = dans.find(y => y.d.includes(c)); if (z) ids.push(z.id); else { const s = iaSuite(cite, ids.map(y => T[y])) || iaSuite(cite, P); if (s) { cite = s.t; if (!ids.includes(s.id)) ids.push(s.id); } } }
      let t = texte; if (r === "pos") { const b = gVers(t), h = iaTete(t); if (b && !/^Fin/.test(b)) t = b + t.slice(h.length); else { const q = crSitLegacyParts(t); if (q?.base) t = q.label || q.base; } }
      const y = {r, ...(x.sur != null && Number.isFinite(+x.sur) && (r === "pourquoi" || r === "err") ? {sur:Math.round(+x.sur)} : {}), texte:t, ids:ids.sort((a, b) => T[a].i - T[b].i).join(" "), cite}; l.push(y); });
    const n = String(f.n || "").replace(/\s+/g, " ").trim(), E = l.filter(x => x.r === "etape"); if (!n || !l.length) return;
    /* déjà écrite dans un passage d'avant : seules ses lignes nouvelles comptent */
    if (avant.has(gPlat(n))) { const g = avant.get(gPlat(n)), su = new Set((g.l || []).map(x => gPlat(x.texte))); plus.push({n:g.n, l:l.filter(x => ["pourquoi", "err", "react", "instr", "voir"].includes(x.r) && !su.has(gPlat(x.texte))).map(({sur, ...x}) => x)}); return; }
    if (!E.length) { ch.push({n, l, expl:1}); return; } /* une explication, pas une action : ses lignes rejoindront la technique qu'elles éclairent */
    l.forEach(x => { if (x.sur != null && !(x.sur >= 1 && x.sur <= E.length)) delete x.sur; });
    { const p = l.find(x => x.r === "pos"); if (p && (!p.ids || !p.cite)) { p.ids = E[0].ids; p.cite = E[0].cite; } }
    let nc = 0; l.forEach(x => { if (x.r === "ctrl" && ++nc > 3) x.r = "instr"; }); let nv = 0; l = l.filter(x => x.r !== "voir" || ++nv <= 3);
    const S = E.flatMap(x => x.ids.split(" ").map(y => T[y]?.s)).filter(Number.isFinite), t = Math.round(+f.t), t0 = S.length ? Math.floor(Math.min(...S)) : T[P[0].id].s, bon = Number.isFinite(t) && t >= Math.floor(P[0].s) - 5 && t <= P[P.length - 1].s + 5;
    const base = f.type === "base"; if (base) l = l.filter(x => x.r !== "vers");
    ch.push({t:bon ? Math.max(0, t) : Math.max(0, Math.floor(t0)), n, ...(f.chap ? {chap:String(f.chap)} : {}), ...(base ? {type:"base"} : {}), l}); });
  /* Les explications (4.13) : perdues avant, avec les trois raisons qui portaient tout un cours. Elles vont à la fiche qui part de là, sinon à celle qui y mène, sinon à la suivante */
  { const ps = f => gPlat(iaTete(f.l.find(x => x.r === "pos")?.texte)), ar = f => gPlat(iaTete(f.l.find(x => x.r === "vers")?.texte)); for (let i = 0; i < ch.length; i++) { const e = ch[i]; if (!e.expl) continue; ch.splice(i--, 1); const A = ch.filter(f => !f.expl), b = ps(e), c = A.find(f => ar(f) === b && b) || A.find(f => ps(f) === b && b) || ch.slice(i + 1).find(f => !f.expl) || A[A.length - 1]; if (!c) continue;
    const vu = new Set(c.l.map(x => gPlat(x.texte))), fin = c.l.findIndex(x => x.r === "vers"), N = e.l.filter(x => !["idee", "pos", "vers", "test"].includes(x.r) && !vu.has(gPlat(x.texte))).map(({sur, ...x}) => ({...x, r:x.r === "ctrl" ? "instr" : x.r})); c.l.splice(fin < 0 ? c.l.length : fin, 0, ...N); } }
  /* « Départ : X » ne sert qu'à une position où rien ne mène : jamais à la première, ni à une position déjà atteinte */
  const tout = [...(fait || []).flatMap(q => q.ch || []), ...ch], vers = new Set(tout.map(f => gPlat((f.l || []).find(x => x.r === "vers")?.texte))), un = gPlat(iaTete((tout[0]?.l || []).find(x => x.r === "pos")?.texte));
  ch.forEach(f => { f.l = f.l.filter(x => { const d = x.r === "next" && /^d[ée]part\s*:\s*(.+)/i.exec(x.texte); return !d || (gPlat(iaTete(d[1])) !== un && !vers.has(gPlat(iaTete(d[1])))); }); });
  const tm = gArr(o.termes).map(x => typeof x === "string" ? {terme:x, fr:""} : {terme:String(x?.terme || "").trim(), fr:String(x?.fr || x?.def || "").trim()}).filter(x => x.terme && x.fr && gPlat(x.fr) !== gPlat(x.terme));
  const q = {}; ["n", "a", "lang", "disc", "d"].forEach(k => { if (typeof o[k] === "string" && o[k].trim()) q[k] = o[k].trim(); }); if (q.n) q.n = iaCourt(q.n, 70); if (q.disc && !/^(no-)?gi$/i.test(q.disc)) delete q.disc;
  return {...q, termes:tm, ch, ...(plus.some(x => x.l.length) ? {plus:plus.filter(x => x.l.length)} : {})};
}
const iaCourt = (t, n) => t.length <= n ? t : t.slice(0, n + 1).replace(/[\s,;:(–-]+\S*$/, "").slice(0, n);
/* Ce que verifie.js refuse et que Tako sait régler : une technique nommée deux phrases plus haut, un terme sans définition */
function iaRepareVer(o, out, D){
  const L = D.lignes, LX = gArr(D.lexique); let n = 0;
  /* un « à regarder » qui tombe sur une étape n'apporte rien : l'étape ouvre déjà la vidéo là */
  String(out || "").split("\n").forEach(p => { const m = /^- Fiche (\d+) .*?ligne "voir" « ([\s\S]*?) » : une étape ouvre/.exec(p), f = m && o.ch[m[1] - 1]; if (f) { const i = f.l.findIndex(x => x.r === "voir" && x.texte.startsWith(m[2].slice(0, 60))); if (i >= 0) { f.l.splice(i, 1); n++; } } });
  String(out || "").split("\n").forEach(p => { const m = /^- Fiche (\d+) .*?technique absente des phrases citées \(([^)]+)\)/.exec(p); if (!m) return; const f = o.ch[m[1] - 1], w = m[2].split(",").map(x => x.trim().toLowerCase()).filter(Boolean); if (!f) return;
    f.l.forEach(x => { if (x.r === "vers" || !x.ids) return; const tx = (x.r === "pos" ? x.texte.replace(/^[^,;(:]*/, "") : x.texte).toLowerCase(), I = x.ids.split(" ").map(y => L.findIndex(z => z.id === y)).filter(i => i >= 0); if (!I.length) return;
      w.forEach(t => { if (!tx.includes(t)) return; const e = LX.find(y => String(y.ecrire || y.terme).toLowerCase() === t || String(y.terme).toLowerCase() === t), N = [t, ...String(e?.aussi || "").split(/[,;/]/)].map(gPlat).filter(y => y.length > 2), dit = i => { const d = gPlat(L[i].dit); return N.some(y => d.includes(y)); };
        if (I.some(dit)) return; const j = L.map((_, i) => i).filter(i => dit(i) && Math.abs(i - I[0]) <= 40).sort((a, b) => Math.abs(a - I[0]) - Math.abs(b - I[0]))[0]; if (j != null) { x.ids = [...I, j].sort((a, b) => a - b).map(i => L[i].id).join(" "); n++; } }); }); });
  return n;
}

/* ---------- 4. Les contrôles du dépôt, et ce qu'on en dit ---------- */
/* Rend {o, pb, dit} : les fiches réparées, le nombre de lignes refusées, et le texte à donner au relecteur */
async function iaControle(K, D, m, o, fait, vu0){
  const d = iaDem(D, m); o = iaRepare(o, D, m, fait, vu0); if (!o.ch.length) return {o, pb:9, dit:"Aucune fiche."};
  let V = await gVerifie(K.verifie, d, o); if (V?.code && iaRepareVer(o, V.out, D)) V = await gVerifie(K.verifie, d, o);
  /* « n'est reliée à rien » se juge sur tout le cours, pas sur un passage */
  const pb = String(V?.out || "").split("\n").filter(x => V?.code && /^- /.test(x) && !/n'est reliée à rien/.test(x)).map(x => x.slice(2).replace(/\(voir lexique\.md\)/g, ""));
  const W = await gVerifie(K.plan, d, o, K.verifie), pl = String(W?.out || ""), av = (/À vérifier \(\d+\) :\n([\s\S]*)$/.exec(pl)?.[1] || "").split("\n").filter(x => /^- /.test(x) && !/n'est atteinte par aucune/.test(x)).map(x => x.slice(2));
  const dedans = new Set(D.lignes.slice(m[0], m[1]).map(x => x.id)), nr = (/Phrases non reprises[^\n]*\n([\s\S]*?)(?:\n\nÀ vérifier|$)/.exec(pl)?.[1] || "").split("\n").filter(x => dedans.has(/^- (L\d+)/.exec(x)?.[1]));
  const maigre = o.ch.filter(f => f.type !== "base" && f.l.filter(x => !["pos", "vers", "idee"].includes(x.r)).length < 4).map(f => `- « ${f.n} » n'a que ${f.l.filter(x => x.r === "etape").length} étape${f.l.filter(x => x.r === "etape").length > 1 ? "s" : ""} et presque pas de raisons. Que dit-il d'autre sur ce geste : quelle main, où, pourquoi, quand, l'erreur ? Si c'est une étape d'une autre technique, range-la dedans.`);
  const dit = [pb.length ? `Lignes refusées, à corriger :\n${pb.slice(0, 24).map(x => "- " + x).join("\n")}` : "", maigre.length ? `Fiches trop maigres :\n${maigre.join("\n")}` : "", av.length ? `À trancher en relisant les phrases :\n${av.slice(0, 14).map(x => "- " + x).join("\n")}` : "",
    nr.length ? `Phrases du passage que rien ne cite. Si l'une dit quelle main, où, quand ou pourquoi, son détail manque à une fiche ; ignore les autres :\n${nr.slice(0, 40).join("\n")}` : ""].filter(Boolean).join("\n\n");
  return {o, pb:pb.length, ko:pb, dit};
}
const iaLignes = o => gArr(o?.ch).reduce((s, f) => s + gArr(f.l).length, 0);
/* La relecture ne remplace l'original que si elle ne l'appauvrit pas */
const iaMieux = (av, ap) => ap.o.ch.length && iaLignes(ap.o) >= iaLignes(av.o) * .8 && ap.pb <= av.pb + 2;
/* Tous les passages, en un seul cours : les compléments rejoignent leur fiche */
function iaFond(P){
  const o = gMainFuse(P.map(({plus, coupe, ...x}) => ({...x, ch:x.ch.map(f => ({...f, l:[...f.l]}))}))); P.flatMap(x => x.plus || []).forEach(z => { const f = o.ch.find(f => gPlat(f.n) === gPlat(z.n)); if (f) f.l.push(...z.l); });
  o.ch.forEach(f => { f.n = iaCourt(f.n, 60); }); return o;
}

/* ---------- 4 bis. Le prof sévère (4.13) ----------
   « On fait en sorte que Claude et Gemini soient tous deux au moins à 8,5. » Écrire et relire passage par passage laisse des trous que seul le cours
   entier montre : une raison sous le mauvais geste, une attaque émiettée, « la hanche » sans dire de qui. Une dernière lecture note le tout, et
   rend des corrections ligne par ligne (kit-ami/prof.md). Tako les pose lui-même : ce qui était juste ne peut pas se perdre en route. */
const IA_NOM = {idee:"but", pos:"départ", etape:"ÉTAPE", ctrl:"essentiel", pourquoi:"raison", err:"erreur à éviter", react:"réaction", instr:"conseil", grip:"prise", appui:"appui", voir:"à regarder", next:"suite", test:"exercice", vers:"arrivée", vu:"vu à l'image"};
const iaEtapes = f => f.l.map((x, i) => x.r === "etape" ? i : -1).filter(i => i >= 0);
/* Un long cours se juge par tranches de 45 minutes environ : ses phrases, et les fiches qui les citent le plus */
function iaTranches(D, o){
  const M = iaCoupe(D.lignes, 420); if (M.length < 2) return [{m:M[0], F:o.ch.map((_, i) => i)}]; const I = Object.fromEntries(D.lignes.map((x, i) => [x.id, i])), T = M.map(m => ({m, F:[]}));
  o.ch.forEach((f, k) => { const n = M.map(([a, b]) => f.l.flatMap(x => String(x.ids || "").match(/L\d+/g) || []).filter(y => I[y] >= a && I[y] < b).length); T[n.indexOf(Math.max(...n))].F.push(k); }); return T;
}
function iaMsgProf(K, D, o, t, trouve, tour){
  const L = D.lignes.slice(Math.max(0, t.m[0] - IA_AV), t.m[1] + IA_AV), F = new Set(t.F), g = (f, r) => f.l.find(x => x.r === r)?.texte || "";
  const autres = o.ch.map((f, k) => F.has(k) ? "" : `- fiche ${k + 1}, « ${f.n} » : ${g(f, "pos")}${g(f, "vers") ? " → " + g(f, "vers") : ""}`).filter(Boolean);
  const fiches = t.F.map(k => { const f = o.ch[k], E = iaEtapes(f); let e = 0; return `## Fiche ${k + 1} : ${f.n}${f.type === "base" ? " (base d'une position)" : ""}\n${f.l.map((x, i) => `${i + 1}. [${IA_NOM[x.r] || x.r}${x.r === "etape" ? " " + ++e : x.sur && E[x.sur - 1] != null ? `, sous la ligne ${E[x.sur - 1] + 1}` : ""}] ${x.texte}${x.ids ? `  (${x.ids})` : ""}`).join("\n")}`; });
  return `${K.prof.trim()}\n\n---\n\n# CE QUE DIT L'INSTRUCTEUR\n\nCours : ${D.titre || o.n || ""}. Transcription automatique : des mots sont mal entendus.\n\n${L.map(iaPh).join("\n")}\n\n---\n\n# LES FICHES\n\n${fiches.join("\n\n")}\n${autres.length ? `\n## Les autres fiches du cours (elles ne sont pas à juger ici)\n\n${autres.join("\n")}\n` : ""}${trouve ? `\n---\n\n# CE QU'UN PROGRAMME A REMARQUÉ\n\n${trouve}\n` : ""}\n---\n\n${tour > 2 ? K.derniere.trim() + "\n\n" : tour > 1 ? "Un premier professeur a déjà corrigé ces fiches. Vérifie aussi ce qu'il a pu abîmer : une ligne qui en contredit une autre, une raison perdue, un geste devenu faux. " : ""}Lis tout, puis réponds par l'objet JSON seul.`;
}
/* Pose les corrections. « sur » (le rang d'une étape) devient un lien vers l'étape pendant qu'on déplace, puis se recompte */
function iaPose(o, R, t){
  const op = gArr(R?.op).filter(x => x && typeof x === "object"), F = new Set(t.F), n = {ok:0, non:0}; if (!op.length) return {o, n};
  const ch = o.ch.map(f => { const l = f.l.map(x => ({...x})), E = l.filter(x => x.r === "etape"); l.forEach(x => { if (x.sur) x._e = E[x.sur - 1]; }); return {...f, l, _l:[...l]}; }), mort = new Set(), neuf = [];
  const bon = k => Number.isInteger(k) && F.has(k - 1) ? ch[k - 1] : null, lig = x => ({ids:x.ids, cite:x.cite});
  op.forEach(x => {
    if (Array.isArray(x.fiches)) { const P = gArr(x.par).filter(f => f?.n && Array.isArray(f.l) && f.l.some(y => String(y?.r) === "etape")), A = x.fiches.map(bon); if (!P.length || A.some(f => !f) || A.some(f => mort.has(f))) return n.non++;
      /* réécrire ne doit pas appauvrir : moins de la moitié des lignes d'avant, on garde l'original (réunir quatre fiches en une enlève beaucoup de redites) */
      if (P.reduce((s, f) => s + f.l.length, 0) < A.reduce((s, f) => s + f.l.length, 0) * (A.length > 1 ? .28 : .5)) return n.non++; A.forEach(f => mort.add(f)); const N = P.map(f => ({...f, t:Number.isFinite(+f.t) ? +f.t : A[0]?.t, l:f.l.map(y => ({...y}))})); N.forEach(f => { const E = f.l.filter(y => y.r === "etape"); f.l.forEach(y => { if (y.sur) y._e = E[y.sur - 1]; }); }); neuf.push({av:A[0], N}); n.ok++; return; }
    const f = bon(x.f); if (!f || mort.has(f)) return n.non++; const L = f._l;
    if (x.n || x.pos || x.vers) { if (x.n) f.n = String(x.n); ["pos", "vers"].forEach(r => { if (!x[r]) return; const y = f.l.find(z => z.r === r); if (y) y.texte = String(x[r]); else { const e = f.l.find(z => z.r === "etape") || {}; f.l.push({r, texte:String(x[r]), ...(r === "pos" ? lig(e) : {})}); } }); n.ok++; return; }
    const e = L[x.sous - 1], sous = e?.r === "etape" ? e : null;
    if (Number.isInteger(x.l)) { const y = L[x.l - 1]; if (!y) return n.non++; if (x.retire) { const i = f.l.indexOf(y); if (i >= 0) f.l.splice(i, 1); f.l.forEach(z => { if (z._e === y) delete z._e; }); n.ok++; return; }
      if (!x.texte && !x.r && !x.sous) return n.non++; if (x.texte) y.texte = String(x.texte); if (x.ids) y.ids = x.ids; if (x.cite) y.cite = x.cite; if (x.r) y.r = String(x.r); if (sous) y._e = sous; n.ok++; return; }
    if (x.r && x.texte) { const av = L[(x.apres ?? L.length) - 1], z = {r:String(x.r), texte:String(x.texte), ids:x.ids, cite:x.cite, ...(sous ? {_e:sous} : {})}; let i = av ? f.l.indexOf(av) : -1; if (i < 0) i = x.apres === 0 ? -1 : f.l.length - 1; while (av && f.l[i + 1]?._n === av) i++; z._n = av; f.l.splice(i + 1, 0, z); n.ok++; return; }
    n.non++; });
  const out = []; ch.forEach(f => { neuf.filter(x => x.av === f).forEach(x => out.push(...x.N)); if (!mort.has(f)) out.push(f); }); neuf.filter(x => !x.av).flatMap(x => x.N).forEach(f => { const t = +f.t, i = Number.isFinite(t) ? out.findIndex(g => g.t > t) : -1; out.splice(i < 0 ? out.length : i, 0, f); }); /* une fiche ajoutée prend sa place dans le cours */
  return {n, o:{...o, ch:out.map(({_l, ...f}) => { const E = f.l.filter(x => x.r === "etape"); return {...f, l:f.l.map(({_e, _n, sur, ...x}) => { const k = E.indexOf(_e); return {...x, ...(k >= 0 && x.r !== "etape" ? {sur:k + 1} : {})}; })}; })}};
}
/* Les corrections posées repassent tous les contrôles. Une ligne neuve refusée s'en va ; un cours abîmé, on garde celui d'avant */
async function iaCorrige(K, D, o, R, t){
  const m = [0, D.lignes.length]; let P = iaPose(o, R, t); if (!P.n.ok) return {o, n:P.n}; const pese = X => iaControle(K, D, m, {...X.o, termes:[...gArr(X.o.termes), ...gArr(R.termes)]}, [], true), av = await iaControle(K, D, m, o, [], true); let C = await pese(P);
  /* il a trop enlevé à une fiche, que les contrôles refusent maintenant : elle garde ses lignes */
  if (C.pb > av.pb) { const ko = new Set((C.ko || []).map(x => gPlat(/« ([^»]+) »/.exec(x)?.[1])).filter(Boolean)), mal = new Set(o.ch.map((f, i) => ko.has(gPlat(f.n)) ? i + 1 : 0)), P2 = iaPose(o, {...R, op:gArr(R.op).filter(x => !(x?.retire && mal.has(x.f)))}, t), C2 = await pese(P2); if (C2.pb < C.pb) { P = P2; C = C2; } }
  if (!C.o.ch.length || iaLignes(C.o) < iaLignes(av.o) * .6) return {o:av.o, n:{ok:0, non:P.n.ok}}; return {o:C.o, n:P.n, pb:C.pb, dit:C.dit};
}

/* ---------- 5. Le travail en cours ----------
   W = {jid, m:[[a, b]…] les passages, k : lequel, ph : "ecrit", "relit" ou "corrige", p : [les passages finis], c, dit, pb : ce qui vient d'être écrit,
   et ce que les contrôles en disent, run : la demande partie chez Google, n : les essais ratés} */
const IA_KIT = {ecrire:"kit-ami/court.md", relire:"kit-ami/relire.md", prof:"kit-ami/prof.md", derniere:"kit-ami/derniere.md", verifie:"verifie.js", plan:"plan.js", modeles:"kit-ami/modeles.json"};
async function iaPrends(jid){
  if (!IA.K || Date.now() - IA.K.at > 3600e3) { const N = Object.keys(IA_KIT), T = await Promise.all(N.map(k => ghApi(`contents/${IA_KIT[k]}`, {raw:true, ok404:true, to:60000}))), K = {at:Date.now()}; N.forEach((k, i) => K[k] = typeof T[i] === "string" ? T[i] : "");
    if (!K.ecrire || !K.relire || !K.prof || !K.derniere || !K.verifie || !K.plan) throw new GemErr("GitHub ne donne pas le guide des fiches pour l'instant.", "ghnet"); IA.K = K; }
  if (IA.D?.jid !== jid) { const D = gJson(await ghApi(`contents/demandes/${jid}.json`, {raw:true, to:120000}) || ""); if (!D?.lignes?.length) throw new GemErr("GitHub ne donne pas les phrases du cours pour l'instant.", "ghnet");
    D.lignes = D.lignes.filter(x => x?.id && Number.isFinite(+x.s) && String(x.dit || "").trim()).map(x => ({...x, s:+x.s, dit:String(x.dit)})); IA.D = {...D, jid}; }
  let W = iaLis(IAW); if (!W || W.jid !== jid || !W.prof && W.m?.[W.m.length - 1]?.[1] !== IA.D.lignes.length) W = {jid, m:iaCoupe(IA.D.lignes), k:0, ph:"ecrit", p:[], n:0}; return {D:IA.D, K:IA.K, W};
}
const iaGarde = W => iaEcris(IAW, W), iaMsg = (K, D, W) => W.ph === "ecrit" ? iaMsgEcrit(K, D, W.m, W.k, W.p) : W.ph === "relit" ? iaMsgRelit(K, D, W.m, W.k, W.p, W.c, W.dit) : iaMsgCorrige(K, D, W.m, W.k, W.p, W.c, W.dit);
const iaSuivant = (W, o) => { W.p[W.k] = o; W.k++; W.ph = "ecrit"; W.n = 0; delete W.c; delete W.dit; delete W.pb; };
/* Une réponse de Google arrive. Rend "" si elle sert, sinon ce qui cloche */
async function iaRecoit(W, D, K, texte){
  const o = iaLit(texte), m = W.m[W.k]; if (!o) return "illisible";
  if (!o.ch?.length) { if (o.erreur && W.m.length === 1) return "rien:" + o.erreur; if (W.ph !== "ecrit") { iaSuivant(W, W.c); return ""; } if (o.erreur) { iaSuivant(W, {ch:[], termes:[]}); return ""; } return "illisible"; }
  const C = await iaControle(K, D, m, o, W.p), garde = x => { W.c = x.o; W.dit = x.dit; W.pb = x.pb; W.n = 0; };
  if (W.ph === "ecrit") { if (!C.o.ch.length && !C.o.plus) return "illisible"; garde(C); W.ph = "relit"; return ""; }
  const bon = iaMieux({o:W.c, pb:W.pb}, C) && (W.ph === "relit" || C.pb < W.pb); if (bon) garde(C);
  if (W.ph === "relit" && bon && C.pb) { W.ph = "corrige"; W.dit = C.ko.slice(0, 30).map(x => "- " + x).join("\n"); return ""; }
  iaSuivant(W, W.c); return "";
}
/* Le cours fini part dans le circuit habituel (gAssemble, puis la publication). « prof » : ce que la dernière lecture a corrigé */
async function iaFini(W, D, K){
  const J = gJob(), X = W.prof, claude = X?.par === "claude"; let o = X?.o || iaFond(W.p); if (!J) return; if (!o.ch.length) { iaEcris(IAW, null); return gNoCl(J, "Gemini n'a tiré aucune fiche de ce cours"); }
  const V = await gVerifie(K.verifie, {...D, carnet:[]}, o); if (V?.code) iaRepareVer(o, V.out, D); const c = gFrom3(o); if (!c || !gJob()) return;
  const Z = {...gJob(), fa:{0:c}, fb:{}, eN:1, byCl:1, ...(claude ? {} : {byIa:"Gemini"}), ...(X?.fait ? {prof:{n:X.fait, note:X.note}} : {})}; delete Z.clStop; delete Z.clErr; Z.req.cl = {...Z.req.cl, st:"done", at:Date.now()}; gSave(Z); iaEcris(IAW, null); IA.D = null;
}
/* Les fiches de Claude sont arrivées et Gemini est branché : il les note et les corrige avant la publication */
function iaProfClaude(o){ const J = gJob(); if (!J || !iaOn()) return false; const jid = J.req.cl.jid; iaGarde({jid, m:[], k:0, p:[], prof:{o, i:0, tour:1, fait:0, par:"claude"}}); J.req = {...J.req, cl:{...J.req.cl, st:"prof"}}; gSave(J); return true; }
/* Deux passages, comme mesuré : le second voit ce que le premier a laissé ou abîmé. Un seul quand il n'y avait presque rien à corriger */
const iaTours = X => X.par === "claude" ? 2 : 3; /* ce que Gemini a écrit lui-même a droit à une dernière lecture : refaire chaque geste */
async function iaProfPas(W, D, K, texte){
  const X = W.prof, T = iaTranches(D, X.o), t = T[X.i]; if (texte != null) { let R = gJsonAll(texte).find(x => Array.isArray(x.op)); if (!R) return "illisible"; const P = await iaCorrige(K, D, X.o, R, t); X.o = P.o; X.fait += P.n.ok; X.lot = (X.lot || 0) + P.n.ok; if (Number.isFinite(+R.note)) X.note ??= +R.note; X.i++; }
  while (X.i < T.length && !iaTranches(D, X.o)[X.i].F.length) X.i++;
  if (X.i >= T.length) { if (X.tour >= iaTours(X) || X.lot < 5) X.fin = 1; else { X.tour++; X.i = 0; X.lot = 0; } } return "";
}
async function iaProfMsg(W, D, K){ const X = W.prof, C = await iaControle(K, D, [0, D.lignes.length], X.o, [], true); X.o = C.o; return iaMsgProf(K, D, X.o, iaTranches(D, X.o)[X.i], C.dit, X.tour); }

/* ---------- 6. Gemini, tout seul ----------
   La demande tourne chez Google (« background ») : l'app peut passer derrière, elle retrouve la réponse en revenant. La clé ne quitte pas l'appareil,
   sauf vers Google ; la réponse est effacée chez eux dès qu'elle est lue. Gratuit : une vingtaine de demandes par jour et par modèle. */
const IA_URL = "https://generativelanguage.googleapis.com/v1beta/", IA_MOD = ["gemini-4-hydrogen", "gemini-3.8-flash", "gemini-3.7-flash", "gemini-3.6-flash", "gemini-3.5-flash", "gemini-3-flash-preview", "gemini-3.5-flash-lite", "gemini-3.1-flash-lite", "gemini-flash-latest"];
async function iaFetch(ou, opt = {}, cle = iaCfg().k){
  let r; try { r = await tfetch(IA_URL + ou, {...opt, headers:{"x-goog-api-key":cle, ...(opt.body ? {"Content-Type":"application/json"} : {})}}, 60000); } catch { throw new GemErr("Pas de connexion avec Google.", "net"); }
  const j = await r.json().catch(() => null); if (r.ok) return j; const z = JSON.stringify(j || ""), m = String((Array.isArray(j) ? j[0] : j)?.error?.message || "");
  if (/location is not supported/i.test(m)) throw new GemErr("Google ne propose pas Gemini là où tu es.", "iakey");
  if (r.status === 429) throw Object.assign(new GemErr("Google demande d'attendre un peu.", /PerDay|per day|limit"?: ?"?0\b/i.test(z) ? "iajour" : "iamin"), {s:Math.min(70, +(/"retryDelay": ?"(\d+)/.exec(z)?.[1] || 35))});
  if (/API[_ ]KEY|ACCESS_TOKEN_TYPE/i.test(z) || r.status === 401 || r.status === 403 || /free tier is not available/i.test(m)) throw Object.assign(new GemErr("Google refuse ta clé Gemini.", "iakey"), {brut:m});
  if (r.status === 404) throw new GemErr(m, "iamod"); if (r.status === 400) throw new GemErr(m || "demande refusée", /thinking|generation_config/i.test(m) ? "iapense" : /response_format|mime|schema/i.test(m) ? "iaforme" : "iamod");
  throw new GemErr("Google ne répond pas pour l'instant.", "iapanne");
}
/* Minuit en Californie : les demandes gratuites repartent de zéro (9 h à Paris) */
function iaDemain(){ const n = Date.now(), [h, m] = new Intl.DateTimeFormat("en-GB", {timeZone:"America/Los_Angeles", hour:"2-digit", minute:"2-digit", hourCycle:"h23"}).format(n).split(":").map(Number); return n + (1440 - h * 60 - m + 3) * 6e4; }
function iaModeles(autre){ const C = iaCfg(), sus = gJson(IA.K?.modeles || ""), L = Array.isArray(sus) && sus.length ? sus : IA_MOD, now = Date.now(); const R = L.filter(x => typeof x === "string" && !((C.ex || {})[x] > now)); return autre && R.length > 1 ? [R[1], R[0], ...R.slice(2)] : R; }
const iaEpuise = (mod, t) => { const C = iaCfg(), ex = Object.fromEntries(Object.entries(C.ex || {}).filter(([, z]) => z > Date.now())); iaEcris(IAK, {...C, ex:{...ex, [mod]:t}}); };
async function iaLance(texte, autre){
  for (const model of iaModeles(autre)) { let pense = true, forme = true, att = 0;
    for (;;) { try { const j = await iaFetch("interactions", {method:"POST", body:JSON.stringify({model, input:texte, background:true, store:true, ...(pense ? {generation_config:{thinking_level:"high"}} : {}), ...(forme ? {response_format:{type:"text", mime_type:"application/json"}} : {})})}); if (!j?.id) throw new GemErr("", "iamod"); return {id:j.id, mod:model, at:Date.now()}; }
      catch (e) { if (e.code === "iapense" && pense) { pense = false; continue; } if (e.code === "iaforme" && forme) { forme = false; continue; } if (e.code === "iamin" && att++ < 2) { await gPause(window.GHPOLL || e.s * 1000); continue; }
        if (e.code === "iakey" || e.code === "net") throw e; iaEpuise(model, e.code === "iajour" ? iaDemain() : Date.now() + (e.code === "iamod" ? 864e5 : 9e5)); break; } } }
  const ex = Object.values(iaCfg().ex || {}).filter(t => t > Date.now()), t = ex.length ? Math.min(...ex) : Date.now() + 9e5;
  throw Object.assign(new GemErr(t - Date.now() > 36e5 ? "Tu as utilisé tout le Gemini gratuit d'aujourd'hui." : "Google est débordé pour l'instant.", "iaquota"), {ms:t - Date.now() + 5000});
}
const iaTexteDe = j => typeof j?.output_text === "string" && j.output_text || [...(j?.steps || []).filter(s => s.type === "model_output").flatMap(s => s.content || []), ...(j?.outputs || [])].filter(c => c && (c.type === "text" || !c.type)).map(c => c.text || "").join("");
/* Un pas : envoyer la demande suivante, ou lire celle qui est partie. gGh rappelle tant que le cours n'est pas fini */
async function iaAvance(){
  const J = gJob(), {D, K, W} = await iaPrends(J.req.cl.jid); if (!gJob() || gState.halt) return;
  /* tous les passages écrits : le prof. S'il ne peut pas venir (gratuit fini, clé retirée), le cours sort quand même */
  if (W.k >= W.m.length && !W.prof) { const o = iaFond(W.p); W.prof = {o, i:0, tour:1, fait:0, ...(o.ch.length ? {} : {fin:1})}; iaGarde(W); }
  if (W.prof?.fin) return iaFini(W, D, K);
  if (!W.run) { try { W.run = await iaLance(W.prof ? await iaProfMsg(W, D, K) : iaMsg(K, D, W), W.prof?.tour === 2); /* le deuxième passage, avec d'autres yeux : le modèle suivant */ } catch (e) { if (W.prof && /^ia(quota|key)$/.test(e.code)) { W.prof.fin = 1; iaGarde(W); return; } throw e; } iaGarde(W); gTick(); return gPause(window.GHPOLL || 12000); }
  let j; try { j = await iaFetch("interactions/" + W.run.id); } catch (e) { if (e.code !== "iamod" && !(e.code === "iapanne" && Date.now() - W.run.at > 12e5)) { if (W.prof && e.code === "iakey") { W.prof.fin = 1; delete W.run; iaGarde(W); return; } throw e.code === "iapanne" || e.code === "iamin" ? new GemErr("Google ne répond pas pour l'instant.", "slow") : e; } j = {status:"failed"}; }
  if (/^(in_progress|queued|requires_continuation)$/.test(j?.status || "") && Date.now() - W.run.at < 12e5) return gPause(window.GHPOLL || 5000);
  const t = iaTexteDe(j), mod = W.run.mod; iaFetch("interactions/" + W.run.id, {method:"DELETE"}).catch(() => {}); delete W.run;
  const pb = !t ? "vide" : W.prof ? await iaProfPas(W, D, K, t) : await iaRecoit(W, D, K, t); if (!gJob() || gState.halt) return;
  if (pb.startsWith("rien:")) { iaEcris(IAW, null); return gNoCl(gJob(), pb.slice(5)); }
  if (!pb && W.prof) W.n = 0;
  /* une réponse vide ou illisible : on redemande, puis un autre modèle ; une relecture ratée laisse la version d'avant, déjà contrôlée */
  if (pb) { W.n = (W.n || 0) + 1; if (W.prof) { if (W.n > 2) W.prof.fin = 1; } else if (W.ph !== "ecrit" && W.n > 1) iaSuivant(W, W.c); else if (W.n > 1) iaEpuise(mod, Date.now() + 36e5); if (W.n > 6) { iaEcris(IAW, null); return gNoCl(gJob(), "Gemini n'a pas réussi à écrire ces fiches"); } }
  iaGarde(W); gTick();
}
/* Une seule question, sans analyse en cours (remettre un plan au propre) */
async function iaUne(texte){ const x = await iaLance(texte), t0 = Date.now(); for (;;) { await new Promise(r => setTimeout(r, window.GHPOLL || 4000)); const j = await iaFetch("interactions/" + x.id); if (!/^(in_progress|queued)$/.test(j?.status || "")) { iaFetch("interactions/" + x.id, {method:"DELETE"}).catch(() => {}); return iaTexteDe(j); } if (Date.now() - t0 > 6e5) throw new GemErr("Gemini met trop de temps à répondre. Réessaie plus tard.", "slow"); } }

/* ---------- 7. Ce qu'on en voit ---------- */
/* Où en est l'écriture. Une part de 0 à 1 pour la barre : le prof compte pour un quart */
function iaOu(){ const W = iaLis(IAW), J = gJob(); if (!W || !J || W.jid !== J.req?.cl?.jid) return {p:0, n:0, k:0, ph:""}; if (W.prof) return {n:1, k:1, ph:"prof", p:W.prof.fin ? 1 : W.prof.par ? .2 + .3 * W.prof.tour : .7 + .1 * W.prof.tour};
  const n = W.m.length, f = W.ph === "ecrit" ? 0 : W.ph === "relit" ? .5 : .85; return {n, k:Math.min(n, W.k + 1), ph:W.ph, p:.75 * (W.k + f) / n}; }
const iaNote = () => { if (!iaOn()) return "il manque sa clé, juste en dessous"; const o = iaOu(); return !o.n ? "il commence" : o.ph === "prof" ? "il note le cours entier et le corrige" : `${o.n > 1 ? `partie ${o.k} sur ${o.n}, ` : ""}${o.ph === "ecrit" ? "il écrit" : "il se relit"}`; };

/* ---------- 8. Mettre sa clé, accompagné (4.13) ----------
   Une chose à la fois, avec les mots des boutons de Google. Un compte neuf y trouve souvent une clé déjà faite ; une clé neuve répond parfois
   « refusée » le temps d'être activée : on réessaie. À la fin, une vraie question à Gemini : une clé juste peut ne pas avoir le gratuit. */
const IA_URL_CLE = "https://aistudio.google.com/apikey";
const IA_AIDE = [["Google me refuse la page", "Prends un compte Google personnel (une adresse Gmail), pas celui du travail ou de l'école. Google demande aussi d'avoir 18 ans."],
  ["La page est en anglais", "« Get API key » mène aux clés, « Create API key » en crée une, et l'icône avec deux carrés la copie."],
  ["Il me demande un projet", "Prends celui qu'il propose, ou « Create project » avec le nom que tu veux. Ça ne change rien."],
  ["Il me demande une carte bancaire", "Tu n'en as pas besoin. Ferme cette fenêtre : le gratuit marche sans payer. N'active pas « Billing »."],
  ["Je ne retrouve pas ma clé", "Reviens à la page de Google : elle est dans la liste des clés. Touche-la, puis copie-la. Au pire, crées-en une autre."]];
function iaGuide(et){
  IA.et = et ?? IA.et ?? 0; const e = IA.et, W = iaOn() && !IA.chg;
  const pied = `<details class="fk-plus ia-aide"><summary>Je suis bloqué</summary><div class="ca">${IA_AIDE.map(([t, d]) => `<h3>${t}</h3><p class="small">${d}</p>`).join("")}</div></details>`, pas = `<p class="ia-pas" aria-label="Étape ${e} sur 3">${[1, 2, 3].map(i => `<i${i <= e ? ' class="on"' : ""}></i>`).join("")}</p>`;
  if (W && !e) return openSheet(`<h2>Gemini est branché</h2><p class="aj-p">${clOn() && !clCfg().ami ? "Il relit et corrige les fiches de ton Claude, et il les écrit quand ton Claude est au bout de son quota." : "Il écrit tes fiches, puis les note et les corrige."}</p><div class="aj"><button class="btn block sec" data-act="ia-chg">Changer la clé</button><button class="btn block line" data-act="ia-off">Retirer la clé de ${ICI()}</button></div>`);
  if (!e) return openSheet(`<h2>Branche Gemini</h2><p class="aj-p">${clOn() && !clCfg().ami ? "Il relit et corrige les fiches de ton Claude, sans toucher à ton quota, et prend le relais quand il est au bout." : "C'est l'IA de Google. Elle écrit tes fiches avec les consignes de Tako."} Il te faut sa clé : gratuite, sans carte bancaire, à mettre une seule fois.</p><div class="aj">
    <button class="btn block cta" data-act="ia-et" data-v="1">Commencer</button><p class="small">Trois étapes, deux minutes. La clé reste sur ${ICI()}, jamais dans tes sauvegardes.</p></div>`);
  if (e === 1) return openSheet(`${pas}<h2>Ouvre la page de Google</h2><p class="aj-p">Connecte-toi avec ton <b>compte Google personnel</b>. Si Google te montre ses conditions, coche et accepte.</p><div class="aj">
    <a class="btn block cta" id="ia-lien" data-act="ia-lien" href="${IA_URL_CLE}" target="_blank" rel="noopener">Ouvrir la page des clés</a><button class="btn block sec" data-act="ia-et" data-v="2">J'y suis déjà</button>${pied}</div>`);
  if (e === 2) return openSheet(`${pas}<h2>Copie ta clé</h2><p class="aj-p">Sur la page de Google, tu vois une liste de clés.</p>
    <div class="ia-vue" aria-hidden="true"><small>Clés API</small><span><b>AIza…x7Qk</b><i>${I.copy || "⧉"}</i></span><em>Créer une clé API</em></div>
    <ol class="ca-steps"><li><b>Une clé est déjà là ?</b><span>Souvent, Google en a fait une. Touche-la, puis l'icône pour copier</span></li><li><b>Aucune clé ?</b><span>Touche « Créer une clé API » (Create API key), puis copie-la</span></li></ol><div class="aj">
    <button class="btn block cta" data-act="ia-et" data-v="3">Je l'ai copiée</button><a class="btn block sec" href="${IA_URL_CLE}" target="_blank" rel="noopener">Rouvrir la page des clés</a>${pied}</div>`);
  openSheet(`${pas}<h2>Colle-la ici</h2><p class="aj-p">C'est la dernière étape. Tako vérifie tout de suite qu'elle marche.</p><div class="aj">
    <button class="btn block cta" data-act="ia-coller">Coller ma clé</button>
    <input class="input" id="ia-k" type="text" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" aria-label="Clé Gemini" placeholder="Ou colle-la dans ce champ">
    <p class="small g-fst" id="g-fst" role="status" hidden></p><button class="btn block sec" data-act="ia-et" data-v="2">Revenir à l'étape d'avant</button>${pied}</div>`);
  $("#ia-k").addEventListener("input", () => { if (iaCleDe($("#ia-k").value)) iaBranche(); });
}
const iaCleDe = t => /(?:AIza[\w-]{30,}|AQ\.[\w.-]{20,})/.exec(String(t || ""))?.[0] || "";
async function iaColler(){
  const i = $("#ia-k"); if (!i) return; let t = null; try { t = await navigator.clipboard.readText(); } catch {} if (t == null) { i.focus(); return ajSay("Garde le doigt dans le champ, puis touche « Coller »."); }
  if (!t.trim()) return ajSay("Rien n'est copié pour l'instant. Reviens à la page de Google et touche l'icône pour copier, à côté de ta clé.", true); i.value = t.trim(); iaBranche();
}
/* Une vraie petite question, au premier modèle qui répond. Rend "" si tout va bien */
async function iaEssaie(k){
  for (let n = 0; ; n++) { try { await iaFetch("models?pageSize=1", {}, k); break; } catch (e) { if (e.code !== "iakey") return e.message; if (n >= 3) return "refus"; ajSay("Google active ta clé…"); await new Promise(r => setTimeout(r, window.GHPOLL || 4000)); } }
  let gratuit = 0; for (const model of IA_MOD.slice(0, 5)) { try { await iaFetch("interactions", {method:"POST", body:JSON.stringify({model, input:"Réponds seulement : ok", store:false})}, k); return ""; } catch (e) { if (e.code === "iajour") { gratuit++; continue; } if (e.code === "iakey") return /free tier|billing/i.test(e.brut || "") ? "gratuit" : "refus"; if (e.code === "net") return e.message; if (e.code === "iamin") return ""; } }
  return gratuit ? "gratuit" : "";
}
async function iaBranche(){
  if (IA.occupe) return; const v = String($("#ia-k")?.value || "").trim(), k = iaCleDe(v) || (/^[\w.-]{30,}$/.test(v) ? v : "");
  if (!k) return ajSay(v ? "Ce que tu as copié n'est pas une clé. Elle commence par « AIza » ou « AQ. », sans espace." : "Copie d'abord ta clé sur la page de Google.", true);
  IA.occupe = 1; ajSay("Tako vérifie ta clé…"); const pb = await iaEssaie(k).catch(e => e.message || "refus"); IA.occupe = 0; if (!$("#ia-k")) return;
  if (pb) return ajSay(pb === "refus" ? "Google refuse cette clé. Copie-la en entier avec l'icône, ou crées-en une autre." : pb === "gratuit" ? "La clé est bonne, mais ce compte Google n'a plus de demandes gratuites, ou n'y a pas droit. Réessaie demain, ou avec un autre compte Google personnel." : pb, true);
  iaEcris(IAK, {m:"gemini", k}); hap("done"); IA.et = 0; IA.chg = 0; iaPret();
}
/* La clé est là : une analyse qui l'attendait repart, sinon on propose la suite */
function iaPret(){
  { const c = clCfg(); if (c.inv && !c.ami) clSet({...c, ami:true}); } const J = gJob();
  if (J && (J.ami || gState.err || gState.wait)) { closeSheet(); gState.err = null; gState.wait = null; gState.code = null; gRun(); render(); return toast("Gemini est branché. C'est reparti."); }
  render(); openSheet(`<h2>Gemini est branché</h2><p class="aj-p">${clOn() && !clCfg().ami ? "Il relira les fiches de ton Claude, et prendra le relais quand il est au bout." : clOn() ? "Donne une vidéo à Tako : il l'écoute, Gemini écrit les fiches." : "C'est fait, tu n'auras plus à y revenir."}</p><div class="aj">${clOn() ? `<button class="btn block cta" data-act="c-add">Ajouter un cours</button>` : ""}</div>`);
}
/* 4.12 : le propriétaire aussi. Trois analyses ont échoué le 28 décembre 2026 sur la limite de la semaine de son abonnement Claude :
   l'écoute était faite, il ne manquait que les fiches. « Finir avec Gemini » les fait écrire ici, avec le même guide */
function iaRelais(){ const J = {...gJob(), ami:1}; delete J.clStop; delete J.clErr; J.req = {...J.req, cl:{...J.req.cl, st:"ami", ready:Date.now()}}; gSave(J); }
async function iaPrend(){
  const J = gJob(), q = J?.req?.cl; if (!J?.up?.done || !q?.jid) return toast("Attends la fin de l'envoi de la vidéo."); let D = null, r = q.jid;
  /* l'analyse redemandée garde l'écoute de la première sous son ancien numéro */
  try { for (r of [q.jid, q.old].filter(Boolean)) { D = gJson(await ghApi(`contents/demandes/${r}.json`, {raw:true, ok404:true, to:120000}) || ""); if (D?.lignes?.length) break; } } catch (e) { return toast(e.message); }
  if (!D?.lignes?.length) return toast("Tako n'a pas encore fini d'écouter le cours. Réessaie dans quelques minutes."); if (r !== q.jid) gSave({...gJob(), req:{...J.req, cl:{...q, jid:r}}});
  iaRelais(); gState.err = null; gState.code = null; gState.wait = null; gState.wake?.(); if (!iaOn()) { render(); return iaGuide(0); } gRun(); render();
}
/* La section de la page d'attente, quand c'est à Gemini */
const iaSection = () => iaOn() ? `<p class="ga-p">Gemini écrit les fiches, les relit, puis note le cours entier et le corrige. Compte quelques minutes. Si tu quittes Tako, il reprend quand tu reviens.</p>`
  : `<section class="sec gm-main"><h2>Il manque la clé Gemini</h2><p class="ga-p">C'est Gemini qui écrit tes fiches. Sa clé est gratuite, et Tako t'accompagne : deux minutes, une seule fois.</p><button class="btn block cta" data-act="ia-guide">Brancher Gemini</button></section>`;
/* Dans le Profil */
const iaLigne = relais => `<div class="list"${relais ? ' style="margin-top:12px"' : ""}><button class="li noic" data-act="ia-guide"><span><b>${relais ? "Gemini, en renfort" : "Qui écrit tes fiches"}</b><span>${relais ? iaOn() ? "Il relit les fiches et prend le relais" : "Relire les fiches, sans toucher à ton quota" : !clCfg().ami ? `Le Claude ${esc(ajDe())}` : iaOn() ? "Gemini, avec ta clé" : "Gemini : il manque ta clé"}</span></span>${I.chev}</button></div>`;
function iaClick(a, b){
  if (a === "ia-guide") { IA.chg = 0; iaGuide(0); } else if (a === "ia-et") iaGuide(+b.dataset.v); else if (a === "ia-chg") { IA.chg = 1; iaGuide(1); } else if (a === "ia-coller") iaColler();
  else if (a === "ia-lien") setTimeout(() => { if (document.querySelector("#ia-lien")) iaGuide(2); }, 700); /* il revient de chez Google : l'étape d'après l'attend */
  else if (a === "ia-off") { iaEcris(IAK, null); closeSheet(); render(); toast(`La clé n'est plus sur ${ICI()}.`); } else return false;
  return true;
}
