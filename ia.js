"use strict";
/* ============================== L'IA D'UN AMI ÉCRIT SES FICHES (4.12) ==============================
   « Mes amis vont soit utiliser GPT version free, soit Gemini via clé API dans l'app », et ses fiches doivent être aussi bonnes que celles
   de son Claude. Avant, l'ami recevait 35 000 jetons à coller d'un coup : ChatGPT gratuit n'en retient que 27 000, et une IA légère n'en
   tirait que cinq fiches vides. Ici Tako fait le gros du travail :
   1. il coupe le cours en passages, aux silences (iaCoupe), et chaque message contient tout ce qu'il faut (kit-ami/ du dépôt des fiches) ;
   2. il répare lui-même ce qu'une machine sait réparer : une citation à un mot près, une phrase oubliée dans « ids », un nom de position (iaRepare) ;
   3. il lance les vrais contrôles du dépôt (verifie.js, plan.js), puis demande un second regard avec ce qu'il a trouvé : c'est là que les fiches
      deviennent bonnes ;
   4. avec Gemini (clé de l'ami, gardée sur son appareil), il enchaîne tout seul. Avec ChatGPT, il guide : copier, coller, revenir.
   localStorage : « kuzushi.ia » = {m, k, ex} (le choix, la clé, les modèles épuisés aujourd'hui) ; « kuzushi.iaw » = le travail en cours.
   Ni l'un ni l'autre n'est dans une sauvegarde. */
const IAK = "kuzushi.ia", IAW = "kuzushi.iaw", IA = {D:null, K:null, lit:"", ver:null};
const iaLis = k => { try { return JSON.parse(localStorage.getItem(k) || "null"); } catch { return null; } }, iaEcris = (k, o) => { try { o ? localStorage.setItem(k, JSON.stringify(o)) : localStorage.removeItem(k); return true; } catch { return false; } };
const iaCfg = () => iaLis(IAK) || {}, iaMode = () => { const c = iaCfg(); return c.m === "gemini" && c.k ? "gemini" : c.m === "gpt" ? "gpt" : ""; };
const iaNom = () => iaMode() === "gemini" ? "Gemini" : iaMode() === "gpt" ? "ChatGPT" : "Ton IA";

/* ---------- 1. Couper le cours ----------
   Autour de 110 phrases (7 à 9 minutes) : le message et la réponse tiennent dans la mémoire de ChatGPT gratuit, et une IA légère ne survole pas.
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
/* Le second regard. « suite » : dans la même discussion (ChatGPT), le passage et les règles y sont déjà */
const iaMsgRelit = (K, D, M, k, fait, o, C, suite) => `${suite ? "" : `${K.ecrire.trim()}\n\n---\n\n${iaPassage(D, M, k, fait)}\n---\n\n# LES FICHES À RELIRE\n\n${iaJoli(o)}\n\n---\n\n`}# LE SECOND REGARD\n\n${K.relire.trim()}\n${C ? `\n# CE QUE TAKO A TROUVÉ\n\n${C}\n` : ""}\nRéponds par l'objet JSON complet et corrigé, avec toutes les fiches de ce passage, dans le même format, sans rien écrire autour.`;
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
function iaRepare(o, D, m, fait){
  const L = D.lignes, T = Object.fromEntries(L.map((x, i) => [x.id, {...x, i}])), P = L.slice(Math.max(0, m[0] - IA_AV), m[1] + IA_AV), dans = P.map(x => ({id:x.id, d:gPlat(x.dit)})), vues = new Set(P.map(x => x.id)); /* il ne peut citer que ce qu'il a lu */
  const avant = new Map((fait || []).flatMap(q => q.ch || []).map(f => [gPlat(f.n), f])), plus = [], ch = [];
  gArr(o.ch).forEach(f => { if (!f || typeof f !== "object") return; const vu = new Set(), un = {}; let l = [];
    gArr(f.l || f.lignes).forEach(x => { if (!x || typeof x !== "object") return; let r = String(x.r || "etape").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, ""); r = IA_R[r] || r; const texte = String(x.texte ?? x.text ?? "").replace(/\s+/g, " ").trim(); if (!texte || r === "vu") return;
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
    if (!E.length) { const i = l.findIndex(x => x.r === "instr" || x.r === "ctrl" || x.r === "grip"); if (i < 0) return; l[i].r = "etape"; E.push(l[i]); }
    l.forEach(x => { if (x.sur != null && !(x.sur >= 1 && x.sur <= E.length)) delete x.sur; });
    { const p = l.find(x => x.r === "pos"); if (p && (!p.ids || !p.cite)) { p.ids = E[0].ids; p.cite = E[0].cite; } }
    let nc = 0; l.forEach(x => { if (x.r === "ctrl" && ++nc > 3) x.r = "instr"; }); let nv = 0; l = l.filter(x => x.r !== "voir" || ++nv <= 3);
    const S = E.flatMap(x => x.ids.split(" ").map(y => T[y]?.s)).filter(Number.isFinite), t = Math.round(+f.t), t0 = S.length ? Math.floor(Math.min(...S)) : T[P[0].id].s, bon = Number.isFinite(t) && t >= Math.floor(P[0].s) - 5 && t <= P[P.length - 1].s + 5;
    const base = f.type === "base"; if (base) l = l.filter(x => x.r !== "vers");
    ch.push({t:bon ? Math.max(0, t) : Math.max(0, Math.floor(t0)), n, ...(f.chap ? {chap:String(f.chap)} : {}), ...(base ? {type:"base"} : {}), l}); });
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
async function iaControle(K, D, m, o, fait){
  const d = iaDem(D, m); o = iaRepare(o, D, m, fait); if (!o.ch.length) return {o, pb:9, dit:"Aucune fiche."};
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

/* ---------- 5. Le travail en cours ----------
   W = {jid, m:[[a, b]…] les passages, k : lequel, ph : "ecrit", "relit" ou "corrige", p : [les passages finis], c, dit, pb : ce qui vient d'être écrit,
   et ce que les contrôles en disent, run : la demande partie chez Google, n : les essais ratés} */
const IA_KIT = {ecrire:"kit-ami/court.md", relire:"kit-ami/relire.md", verifie:"verifie.js", plan:"plan.js", modeles:"kit-ami/modeles.json"};
async function iaPrends(jid){
  if (!IA.K || Date.now() - IA.K.at > 3600e3) { const N = Object.keys(IA_KIT), T = await Promise.all(N.map(k => ghApi(`contents/${IA_KIT[k]}`, {raw:true, ok404:true, to:60000}))), K = {at:Date.now()}; N.forEach((k, i) => K[k] = typeof T[i] === "string" ? T[i] : "");
    if (!K.ecrire || !K.relire || !K.verifie || !K.plan) throw new GemErr("GitHub ne donne pas le guide des fiches pour l'instant.", "ghnet"); IA.K = K; }
  if (IA.D?.jid !== jid) { const D = gJson(await ghApi(`contents/demandes/${jid}.json`, {raw:true, to:120000}) || ""); if (!D?.lignes?.length) throw new GemErr("GitHub ne donne pas les phrases du cours pour l'instant.", "ghnet");
    D.lignes = D.lignes.filter(x => x?.id && Number.isFinite(+x.s) && String(x.dit || "").trim()).map(x => ({...x, s:+x.s, dit:String(x.dit)})); IA.D = {...D, jid}; }
  let W = iaLis(IAW); if (!W || W.jid !== jid || W.m?.[W.m.length - 1]?.[1] !== IA.D.lignes.length) W = {jid, m:iaCoupe(IA.D.lignes), k:0, ph:"ecrit", p:[], n:0}; return {D:IA.D, K:IA.K, W};
}
const iaGarde = W => iaEcris(IAW, W), iaMsg = (K, D, W, suite) => W.ph === "ecrit" ? iaMsgEcrit(K, D, W.m, W.k, W.p) : W.ph === "relit" ? iaMsgRelit(K, D, W.m, W.k, W.p, W.c, W.dit, suite) : iaMsgCorrige(K, D, W.m, W.k, W.p, W.c, W.dit);
const iaSuivant = (W, o) => { W.p[W.k] = o; W.k++; W.ph = "ecrit"; W.n = 0; delete W.c; delete W.dit; delete W.pb; };
/* Une réponse arrive (de Google, ou du presse-papier). Rend "" si elle sert, sinon ce qui cloche */
async function iaRecoit(W, D, K, texte, main){
  const o = iaLit(texte), m = W.m[W.k]; if (!o) return "illisible";
  if (!o.ch?.length) { if (o.erreur && W.m.length === 1) return "rien:" + o.erreur; if (W.ph !== "ecrit") { iaSuivant(W, W.c); return ""; } if (o.erreur) { iaSuivant(W, {ch:[], termes:[]}); return ""; } return "illisible"; }
  const C = await iaControle(K, D, m, o, W.p), garde = x => { W.c = x.o; W.dit = x.dit; W.pb = x.pb; W.n = 0; };
  if (W.ph === "ecrit") { if (!C.o.ch.length && !C.o.plus) return "illisible"; garde(C); W.ph = "relit"; return ""; }
  const bon = iaMieux({o:W.c, pb:W.pb}, C) && (W.ph === "relit" || C.pb < W.pb); if (bon) garde(C);
  if (W.ph === "relit" && bon && C.pb && !main) { W.ph = "corrige"; W.dit = C.ko.slice(0, 30).map(x => "- " + x).join("\n"); return ""; }
  iaSuivant(W, W.c); return "";
}
/* Tous les passages sont là : le cours part dans le circuit habituel (gAssemble, puis la publication) */
async function iaFini(W, D, K){
  const o = iaFond(W.p), J = gJob(); if (!J) return; const par = iaNom(); if (!o.ch.length) { iaEcris(IAW, null); return gNoCl(J, `${par} n'a tiré aucune fiche de ce cours`); }
  const V = await gVerifie(K.verifie, {...D, carnet:[]}, o); if (V?.code) iaRepareVer(o, V.out, D);
  const c = gFrom3(o); if (!c || !gJob()) return; const Z = {...gJob(), fa:{0:c}, fb:{}, eN:1, byCl:1, byIa:par}; delete Z.clStop; delete Z.clErr; Z.req.cl = {...Z.req.cl, st:"done", at:Date.now()}; gSave(Z); iaEcris(IAW, null); IA.D = null;
}

/* ---------- 6. Gemini, tout seul ----------
   La demande tourne chez Google (« background ») : l'app peut passer derrière, elle retrouve la réponse en revenant. La clé ne quitte pas l'appareil,
   sauf vers Google ; la réponse est effacée chez eux dès qu'elle est lue. Gratuit : une vingtaine de demandes par jour et par modèle. */
const IA_URL = "https://generativelanguage.googleapis.com/v1beta/", IA_MOD = ["gemini-4-hydrogen", "gemini-3.8-flash", "gemini-3.7-flash", "gemini-3.6-flash", "gemini-3.5-flash", "gemini-3-flash-preview", "gemini-3.5-flash-lite", "gemini-3.1-flash-lite", "gemini-flash-latest"];
async function iaFetch(ou, opt = {}, cle = iaCfg().k){
  let r; try { r = await tfetch(IA_URL + ou, {...opt, headers:{"x-goog-api-key":cle, ...(opt.body ? {"Content-Type":"application/json"} : {})}}, 60000); } catch { throw new GemErr("Pas de connexion avec Google.", "net"); }
  const j = await r.json().catch(() => null); if (r.ok) return j; const z = JSON.stringify(j || ""), m = String((Array.isArray(j) ? j[0] : j)?.error?.message || "");
  if (/location is not supported/i.test(m)) throw new GemErr("Google ne propose pas Gemini là où tu es.", "iakey");
  if (r.status === 429) throw Object.assign(new GemErr("Google demande d'attendre un peu.", /PerDay|per day|limit"?: ?"?0\b/i.test(z) ? "iajour" : "iamin"), {s:Math.min(70, +(/"retryDelay": ?"(\d+)/.exec(z)?.[1] || 35))});
  if (/API[_ ]KEY|ACCESS_TOKEN_TYPE/i.test(z) || r.status === 401 || r.status === 403) throw new GemErr("Google refuse ta clé Gemini.", "iakey");
  if (r.status === 404) throw new GemErr(m, "iamod"); if (r.status === 400) throw new GemErr(m || "demande refusée", /thinking|generation_config/i.test(m) ? "iapense" : /response_format|mime|schema/i.test(m) ? "iaforme" : "iamod");
  throw new GemErr("Google ne répond pas pour l'instant.", "iapanne");
}
/* Minuit en Californie : les demandes gratuites repartent de zéro (9 h à Paris) */
function iaDemain(){ const n = Date.now(), [h, m] = new Intl.DateTimeFormat("en-GB", {timeZone:"America/Los_Angeles", hour:"2-digit", minute:"2-digit", hourCycle:"h23"}).format(n).split(":").map(Number); return n + (1440 - h * 60 - m + 3) * 6e4; }
function iaModeles(){ const C = iaCfg(), sus = gJson(IA.K?.modeles || ""), L = Array.isArray(sus) && sus.length ? sus : IA_MOD, now = Date.now(); return L.filter(x => typeof x === "string" && !((C.ex || {})[x] > now)); }
const iaEpuise = (mod, t) => { const C = iaCfg(), ex = Object.fromEntries(Object.entries(C.ex || {}).filter(([, z]) => z > Date.now())); iaEcris(IAK, {...C, ex:{...ex, [mod]:t}}); };
async function iaLance(texte){
  for (const model of iaModeles()) { let pense = true, forme = true, att = 0;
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
  if (W.k >= W.m.length) return iaFini(W, D, K);
  if (!W.run) { W.run = await iaLance(iaMsg(K, D, W)); iaGarde(W); gTick(); return gPause(window.GHPOLL || 12000); }
  let j; try { j = await iaFetch("interactions/" + W.run.id); } catch (e) { if (e.code !== "iamod" && !(e.code === "iapanne" && Date.now() - W.run.at > 12e5)) throw e.code === "iapanne" || e.code === "iamin" ? new GemErr("Google ne répond pas pour l'instant.", "slow") : e; j = {status:"failed"}; }
  if (/^(in_progress|queued|requires_continuation)$/.test(j?.status || "") && Date.now() - W.run.at < 12e5) return gPause(window.GHPOLL || 5000);
  const t = iaTexteDe(j), mod = W.run.mod; iaFetch("interactions/" + W.run.id, {method:"DELETE"}).catch(() => {}); delete W.run;
  const pb = t ? await iaRecoit(W, D, K, t) : "vide"; if (!gJob() || gState.halt) return;
  if (pb.startsWith("rien:")) { iaEcris(IAW, null); return gNoCl(gJob(), pb.slice(5)); }
  /* une réponse vide ou illisible : on redemande, puis un autre modèle ; une relecture ratée laisse la première version, déjà contrôlée */
  if (pb) { W.n = (W.n || 0) + 1; if (W.ph !== "ecrit" && W.n > 1) iaSuivant(W, W.c); else if (W.n > 1) iaEpuise(mod, Date.now() + 36e5); if (W.n > 6) { iaEcris(IAW, null); return gNoCl(gJob(), "Gemini n'a pas réussi à écrire ces fiches"); } }
  iaGarde(W); gTick();
}

/* ---------- 7. Ce qu'on en voit ---------- */
/* Où en est l'écriture : passage, et ce qu'il y fait. Une part de 0 à 1 pour la barre */
function iaOu(){ const W = iaLis(IAW), J = gJob(); if (!W || !J || W.jid !== J.req?.cl?.jid) return {p:0, n:0, k:0, ph:""}; const n = W.m.length, f = W.ph === "ecrit" ? 0 : W.ph === "relit" ? .5 : .85; return {n, k:Math.min(n, W.k + 1), ph:W.ph, p:Math.min(1, (W.k + f) / n), W}; }
const iaNote = () => { const o = iaOu(), g = iaMode() === "gemini"; if (!g) return iaMode() ? "à toi, juste en dessous" : "choisis-la, juste en dessous"; return !o.n ? "il commence" : `${o.n > 1 ? `partie ${o.k} sur ${o.n}, ` : ""}${o.ph === "ecrit" ? "il écrit" : "il se relit"}`; };
const IA_CLE = "https://aistudio.google.com/apikey", IA_GPT = "https://chatgpt.com/";
/* Le choix, une fois : ses fiches s'écrivent avec Gemini (tout seul) ou avec ChatGPT (en copiant) */
function iaChoix(fait){
  const m = iaMode(); openSheet(`<h2>${fait || "Qui écrit tes fiches ?"}</h2><p class="aj-p">${fait ? "Une dernière chose : qui écrit tes fiches ? " : ""}Tako écoute la vidéo, puis une IA écrit les fiches avec ses consignes. Tako contrôle chaque ligne.</p><div class="aj ia-ch">
    <button class="ia-c" data-act="ia-gem" aria-pressed="${m === "gemini"}"><b>Gemini</b><span>Tout seul. Tu colles une clé gratuite, une fois.</span><em>Conseillé</em></button>
    <button class="ia-c" data-act="ia-gpt" aria-pressed="${m === "gpt"}"><b>ChatGPT</b><span>Sans clé. Tu copies ses messages et tu recolles ses réponses, environ quatre fois pour un quart d'heure de cours.</span></button></div>`);
}
function iaCleSheet(){
  openSheet(`<h2>Ta clé Gemini</h2><p class="aj-p">Elle est gratuite, et il suffit de la coller une fois. Il te faut un compte Google.</p>
    <ol class="ca-steps"><li><b>Ouvre la page des clés de Google</b><span>Connecte-toi, puis accepte les conditions</span></li><li><b>Touche « Créer une clé API »</b><span>ou « Create API key », puis copie-la</span></li><li><b>Reviens ici et touche Coller</b></li></ol><div class="aj">
    <a class="btn block cta" id="ia-lien" href="${IA_CLE}" target="_blank" rel="noopener">Ouvrir la page de Google</a>
    <div class="aj-f"><input class="input" id="ia-k" type="text" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" aria-label="Clé Gemini" placeholder="Ta clé"><button class="btn sm sec" data-act="ia-coller">Coller</button></div>
    <button class="btn block sec" data-act="ia-cle">Brancher Gemini</button>
    <p class="small g-fst" id="g-fst" role="status" hidden></p><p class="small">La clé reste sur ${ICI()} : ${ajInv() ? "ni dans tes sauvegardes, ni chez ton ami" : "jamais dans tes sauvegardes"}. Le Gemini gratuit suffit pour plusieurs cours par jour.</p></div>`);
}
async function iaColler(){ const i = $("#ia-k"); if (!i) return; let t = null; try { t = await navigator.clipboard.readText(); } catch {} if (t == null) { i.focus(); return ajSay("Garde le doigt dans le champ, puis touche « Coller »."); } if (!t.trim()) return ajSay("Rien n'est copié pour l'instant. Copie d'abord ta clé sur la page de Google.", true); i.value = t.trim(); iaBranche(); }
async function iaBranche(){
  const v = String($("#ia-k")?.value || "").trim(), k = /(?:AIza[\w-]{30,}|AQ\.[\w.-]{20,})/.exec(v)?.[0] || (/^[\w.-]{30,}$/.test(v) ? v : ""); if (!k) return ajSay(v ? "Ce n'est pas une clé Gemini. Elle commence par « AIza » ou « AQ. »." : "Colle d'abord ta clé.", true);
  ajSay("Un instant…"); try { await iaFetch("models?pageSize=1", {}, k); } catch (e) { return ajSay(e.code === "iakey" ? "Google refuse cette clé. Copie-la en entier, ou crée-en une autre." : e.message, true); }
  iaEcris(IAK, {m:"gemini", k}); hap("done"); iaPret();
}
/* 4.12 : le propriétaire aussi. Trois analyses ont échoué le 28 décembre 2026 sur la limite de la semaine de son abonnement Claude :
   l'écoute était faite, il ne manquait que les fiches. « Finir avec Gemini ou ChatGPT » les fait écrire ici, avec le même guide */
function iaRelais(){ const J = {...gJob(), ami:1}; delete J.clStop; delete J.clErr; J.req = {...J.req, cl:{...J.req.cl, st:"ami", ready:Date.now()}}; gSave(J); }
async function iaPrend(){
  const J = gJob(), q = J?.req?.cl; if (!J?.up?.done || !q?.jid) return toast("Attends la fin de l'envoi de la vidéo."); let D = null, r = q.jid;
  /* l'analyse redemandée garde l'écoute de la première sous son ancien numéro */
  try { for (r of [q.jid, q.old].filter(Boolean)) { D = gJson(await ghApi(`contents/demandes/${r}.json`, {raw:true, ok404:true, to:120000}) || ""); if (D?.lignes?.length) break; } } catch (e) { return toast(e.message); }
  if (!D?.lignes?.length) return toast("Tako n'a pas encore fini d'écouter le cours. Réessaie dans quelques minutes."); if (r !== q.jid) gSave({...gJob(), req:{...J.req, cl:{...q, jid:r}}});
  iaRelais(); gState.err = null; gState.code = null; gState.wait = null; gState.wake?.(); if (!iaMode()) { render(); return iaChoix(); } gRun(); render();
}
/* Le choix est fait : une analyse qui l'attendait repart, sinon on le dit */
function iaPret(){ closeSheet(); { const c = clCfg(); if (c.inv && !c.ami) clSet({...c, ami:true}); } if (gJob()?.ami) { gState.err = null; gState.wait = null; gRun(); } render(); toast(clOn() && !clCfg().ami && !gJob()?.ami ? iaMode() === "gemini" ? "Gemini est branché : il prendra le relais quand ton Claude est au bout." : "C'est noté : tu pourras finir avec ChatGPT." : iaMode() === "gemini" ? "Gemini est branché : tes fiches s'écriront toutes seules." : "C'est noté : tes fiches se feront avec ChatGPT."); }

/* ChatGPT : un message à la fois. « Copier », puis « Ouvrir ChatGPT », puis « Coller sa réponse » : le bouton plein est toujours le prochain à toucher */
async function iaGptPrends(){ if (IA.lit) return; IA.lit = "x"; try { const J = gJob(), {D, K, W} = await iaPrends(J.req.cl.jid); delete W.run; iaGarde(W); IA.txt = iaMsg(K, D, W, true); IA.err = ""; } catch (e) { IA.err = e.message; IA.txt = ""; } IA.lit = ""; if (state.sub === "analyse") render(); }
function iaGptHtml(){
  const o = iaOu(), n = o.n * 2, i = o.n ? (o.k - 1) * 2 + (o.ph === "ecrit" ? 1 : 2) : 1, relit = o.ph === "relit", et = IA.et || 0; if (!IA.txt && !IA.err) setTimeout(iaGptPrends, 0);
  if (IA.err) return `<section class="sec gm-main"><p class="ga-err">${esc(ajDit(IA.err, "ghnet"))}</p><button class="btn block cta" data-act="ia-re">Réessayer</button></section>`;
  const b = (k, cls, act, t) => `<button class="btn block${cls}" data-act="${act}"${IA.txt ? "" : " disabled"}>${t}</button>`;
  return `<section class="sec gm-main ia-g"><h2>${o.n ? `Message ${i} sur ${n}` : "Un instant…"}</h2>
    <p class="ga-p">${relit ? "Reste dans la même discussion : il relit ses fiches avec ce que Tako a trouvé." : i > 1 ? "Ouvre une nouvelle discussion dans ChatGPT, et colle ce message. Attends la fin de sa réponse, puis copie-la." : "Colle ce message dans ChatGPT, attends la fin de sa réponse, puis copie-la avec le bouton sous le texte."}</p>
    ${b(0, et === 0 ? " cta" : " sec", "ia-copie", et ? "Copier encore" : "Copier le message")}
    <a class="btn block${et === 1 ? " cta" : " sec"}" data-act="ia-ouvre" href="${IA_GPT}" target="_blank" rel="noopener">Ouvrir ChatGPT</a>
    ${b(2, et === 2 ? " cta" : " sec", "ia-rep", "Coller sa réponse")}
    <p class="small g-fst" id="ia-m" role="status"${IA.dit ? "" : " hidden"}>${esc(IA.dit || "")}</p>
    ${relit ? `<button class="linkbtn" data-act="ia-passe">Passer la relecture</button>` : n > 6 && i === 1 ? `<p class="small">C'est un long cours. Gemini le ferait tout seul.</p><button class="linkbtn" data-act="ia-gem">Passer à Gemini</button>` : ""}</section>`;
}
const iaDit = (t, bad) => { IA.dit = t || ""; const e = $("#ia-m"); if (e) { e.hidden = !t; e.textContent = t || ""; e.classList.toggle("bad", !!bad); frTypo(e); } else if (t) toast(t); };
async function iaCopie(){ if (!IA.txt) return; try { await navigator.clipboard.writeText(IA.txt); } catch { return iaMain(IA.txt); } IA.et = 1; IA.dit = "Copié. Colle-le dans ChatGPT."; hap("tap"); render(); }
/* Le presse-papier refusé : le texte se copie ou se colle à la main */
function iaMain(t){ openSheet(t ? `<h2>Copie ce message</h2><textarea readonly class="aj-t">${esc(t)}</textarea>` : `<h2>Colle sa réponse</h2><textarea class="aj-t" id="ia-t" placeholder="Garde le doigt ici, puis Coller"></textarea><button class="btn block cta" style="margin-top:10px" data-act="ia-main">Continuer</button>`); }
async function iaReponse(t){
  if (t == null) { try { t = await navigator.clipboard.readText(); } catch { return iaMain(); } } if (!t.trim()) return iaDit("Rien n'est copié pour l'instant. Copie la réponse de ChatGPT, avec le bouton sous son texte.", true);
  if (gPlat(t).slice(0, 200) === gPlat(IA.txt).slice(0, 200)) return iaDit("C'est encore le message de Tako. Copie la réponse de ChatGPT, avec le bouton sous son texte.", true);
  iaDit("Tako contrôle ces fiches…"); let R; try { R = await iaPrends(gJob().req.cl.jid); } catch (e) { return iaDit(ajDit(e.message, e.code), true); }
  const pb = await iaRecoit(R.W, R.D, R.K, t, true); if (!gJob()) return;
  if (pb === "illisible") return iaDit("Cette réponse n'est pas complète. Attends que ChatGPT ait fini d'écrire, puis copie-la en entier.", true);
  if (pb.startsWith("rien:")) { iaEcris(IAW, null); gNoCl(gJob(), pb.slice(5)); return gRun(); }
  iaGarde(R.W); iaPlusLoin(R);
}
async function iaPlusLoin(R){ IA.et = 0; IA.txt = ""; IA.dit = ""; hap("done"); if (R.W.k >= R.W.m.length) { await iaFini(R.W, R.D, R.K); gRun(); } render(); toTop(); }
async function iaPasse(){ const R = await iaPrends(gJob().req.cl.jid); if (!R.W.c) return; iaSuivant(R.W, R.W.c); iaGarde(R.W); iaPlusLoin(R); }
/* La section de la page d'attente, quand c'est à son IA */
const iaSection = () => iaMode() === "gemini" ? `<p class="ga-p">Gemini écrit les fiches, puis se relit. Compte quelques minutes. Si tu quittes Tako, il reprend quand tu reviens.</p>` : iaMode() === "gpt" ? iaGptHtml()
  : `<section class="sec gm-main"><h2>Choisis ton IA</h2><p class="ga-p">C'est elle qui écrit tes fiches, avec les consignes de Tako. À faire une seule fois.</p><button class="btn block cta" data-act="ia-choix">Choisir mon IA</button></section>`;
/* Pendant l'écoute, et dans le Profil : qui écrira */
const iaLigne = relais => `<div class="list"${relais ? ' style="margin-top:12px"' : ""}><button class="li noic" data-act="ia-choix"><span><b>${relais ? "Quand ton Claude est au bout" : "Qui écrit tes fiches"}</b><span>${relais ? iaMode() === "gemini" ? "Gemini prend le relais tout seul" : iaMode() === "gpt" ? "Tu peux finir avec ChatGPT" : "Rien de prévu : choisis Gemini ou ChatGPT" : !clCfg().ami ? `Le Claude ${esc(ajDe())}` : iaMode() === "gemini" ? "Gemini, tout seul" : iaMode() === "gpt" ? "ChatGPT, en copiant" : "À choisir : Gemini ou ChatGPT"}</span></span>${I.chev}</button></div>`;
function iaClick(a){
  if (a === "ia-choix") iaChoix(); else if (a === "ia-gem") iaCfg().k && iaMode() !== "gemini" ? (iaEcris(IAK, {...iaCfg(), m:"gemini"}), iaPret()) : iaCleSheet(); else if (a === "ia-gpt") { iaEcris(IAK, {...iaCfg(), m:"gpt"}); iaPret(); }
  else if (a === "ia-clesheet") iaCleSheet(); else if (a === "ia-coller") iaColler(); else if (a === "ia-cle") iaBranche(); else if (a === "ia-copie") iaCopie(); else if (a === "ia-ouvre") { if (IA.et === 1) setTimeout(() => { IA.et = 2; IA.dit = ""; if (state.sub === "analyse") render(); }, 600); }
  else if (a === "ia-rep") iaReponse(); else if (a === "ia-main") { const t = $("#ia-t")?.value || ""; closeSheet(); iaReponse(t); } else if (a === "ia-passe") iaPasse(); else if (a === "ia-re") { IA.err = ""; IA.txt = ""; render(); } else return false;
  return true;
}
