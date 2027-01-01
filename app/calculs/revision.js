/* Tako · calculs/revision.js
   La révision espacée : quelles fiches revoir aujourd'hui, et quand les revoir ensuite. */
"use strict";
/* ============================== RÉVISION DU JOUR ==============================
   Répétition espacée sur les fiches des vidéos. Une fiche entre en révision le lendemain du jour où on l'a étudiée.
   Chaque révision : une question tirée de la fiche (étapes, erreur, suite, objectif, points de contrôle), on répond de tête,
   on révèle, on note Difficile / Moyen / Facile. L'intervalle s'allonge (×1,5 ou ×2,5) ou revient à 1 jour.
   Les fiches « à retravailler » ne s'espacent pas au-delà de 3 jours. La série compte les semaines, pas les jours :
   un jour manqué ne casse rien. */
const REV_MAX = 8, IV_MAX = 90;
/* sr : {due, iv (jours), n (révisions), last, g (dernière note : 0 difficile, 1 moyen, 2 facile)} */
const srOf = k => vk(k).sr || null;
/* Une fiche entre en révision le lendemain du jour où on l'a travaillée (pas seulement ouverte) */
function srDue(k){ const x = vk(k), sr = x.sr; if (sr) return sr.due; if (vkStatus(k) === "apprendre") return null; const d = x.stAt || x.seen || today(); return d < today() ? d : addDays(d, 1); }
function revQueue(d = today()){
  return allFiches().map(z => ({...z, due:srDue(z.k)})).filter(z => z.due && z.due <= d)
    .sort((a, b) => (vkStatus(b.k) === "retravailler") - (vkStatus(a.k) === "retravailler") || (a.due < b.due ? -1 : a.due > b.due ? 1 : 0));
}
function revGrade(k, g){
  const x = vk(k), sr = x.sr || {iv:0, n:0}, first = !sr.n, tot = !first && !!sr.last && sr.due > today(), base = tot ? Math.min(sr.iv, Math.max(0, dayDiff(today(), sr.last))) : sr.iv;
  /* 4.14 : revue avant l'heure, l'intervalle ne grandit que du temps vraiment passé ; deux fois le même jour, il ne bouge pas. Avant, trois
     séries d'affilée (« Encore 5 minutes ») envoyaient une fiche à deux mois sans qu'on l'ait jamais retrouvée de mémoire après un délai. */
  let iv = g === 0 ? 1 : g === 1 ? (first ? 2 : Math.max(2, tot ? sr.iv : 0, Math.round(base * 1.5))) : (first ? 4 : Math.max(tot ? sr.iv : 4, Math.round(base * 2.5)));
  if (vkStatus(k) === "retravailler") iv = Math.min(iv, 3);
  iv = Math.min(iv, IV_MAX);
  const log = [...(x.rl || []), [today(), g]].slice(-40);
  const meme = g > 0 && !first && sr.last === today();
  vkSet(k, {sr:meme ? {...sr, n:sr.n + 1} : {due:addDays(today(), iv), iv, n:(sr.n || 0) + 1, last:today(), g}, rl:log});
  { if (g === 0) crfAutoMark(k, "rev"); else if (g === 2) crfAutoMark(k, "done"); }
  const days = (P().revDays ||= {}); days[today()] = (days[today()] || 0) + 1; persist();
}
/* Ce que la fiche dit de la mémorisation : fragile, en place, solide */
function memText(k){ const sr = srOf(k); if (!sr) return null; const lv = sr.iv >= 14 ? "Solide" : sr.iv >= 4 ? "En place" : "Fragile";
  return `${lv} · ${["difficile", "moyen", "facile"][sr.g]} la dernière fois · ${sr.n} révision${sr.n > 1 ? "s" : ""} · prochaine le ${fmtDate(sr.due, {day:"numeric", month:"short"})}`; }
/* Les questions qu'une fiche permet, sans rien inventer : seulement ce qu'elle contient */
const maj = t => { const s = String(t || "").trim(); return s ? s[0].toUpperCase() + s.slice(1) : s; };
function revAsks(z){
  const {v, c, i} = z, A = [];
  if (c.det?.length) A.push({st:1, q:c.det.length > 1 ? `Retrouve les ${c.det.length} étapes de « ${c.n} », dans l'ordre.` : `Comment fais-tu « ${c.n} » ?`, a:c.det.length > 1 ? `<ol class="cd-ol">${c.det.map(([t]) => `<li>${esc(t)}</li>`).join("")}</ol>` : `<p class="fs-p">${esc(c.det[0][0])}</p>`});
  if (c.err?.length) A.push({q:`Quelles erreurs faut-il éviter dans « ${c.n} » ?`, a:`<div class="vc-e">${c.err.map(e => `<p>${esc(e)}</p>`).join("")}</div>`});
  /* 2.132 : ce qu'il faut savoir répondre en roulant : sa réaction, ta réponse ; et où l'action te mène */
  (c.react || []).forEach(t => { const r = crSplit(crTx(t)); if (r.lui && r.moi) A.push({q:`« ${c.n} » : s'il ${r.lui}, que fais-tu ?`, a:`<p class="fs-p">${esc(maj(r.moi))}</p>`}); });
  if (c.vers) A.push({q:`Où te mène « ${c.n} » ?`, a:`<p class="fs-p">${esc(maj(String(c.vers).replace(/^\s*fin\s*:\s*/i, "")))}</p>`});
  else if (!A.length && v.ch[i + 1]) A.push({q:`Après « ${c.n} », quelle est la suite dans le cours ?`, a:`<p class="fs-p">${esc(v.ch[i + 1].n)}</p><p class="small">${esc(v.ch[i + 1].idee || "")}</p>`});
  if (c.idee) A.push({q:`Explique en une phrase à quoi sert « ${c.n} » ${c.pos ? `(${c.pos.toLowerCase()})` : ""}.`, a:`<p class="fs-p">${esc(c.idee)}</p>`});
  if (c.ctrl?.length) A.push({q:`Qu'est-ce qui décide si « ${c.n} » marche ?`, a:`<ul class="fs-l">${c.ctrl.map(x => `<li>${esc(x)}</li>`).join("")}</ul>`});
  if (c.pourquoi?.length) A.push({q:`Pourquoi « ${c.n} » marche-t-il ? Retrouve les raisons données.`, a:`<ul class="fs-l">${c.pourquoi.map(x => `<li>${esc(x)}</li>`).join("")}</ul>`});
  if (c.test) A.push({q:`Dans « ${c.n} », que dois-tu chercher à placer en sparring ?`, a:`<p class="fs-p">${esc(c.test)}</p>`});
  return A;
}
/* 2.133 : une carte note toute la fiche, alors sa question compte. Au hasard, une fiche sur deux devenait « Solide » sans qu'on ait jamais
   demandé ses étapes. Une révision sur deux les demande ; entre deux, les autres questions passent chacune leur tour. */
function revAskNext(z){ const A = revAsks(z), n = vk(z.k).sr?.n || 0, E = A.filter(q => q.st), R = A.filter(q => !q.st); return E.length && (n % 2 === 0 || !R.length) ? E[0] : R[(n >> 1) % R.length]; }
/* Semaines d'affilée avec au moins un jour de révision (la semaine en cours compte dès qu'elle a commencé) */
function revWeeks(){ const D = P().revDays || {}; let n = 0, m = mondayOf(today());
  const has = mon => Object.keys(D).some(d => d >= mon && d <= addDays(mon, 6));
  if (!has(m)) m = addDays(m, -7); while (has(m)) { n++; m = addDays(m, -7); } return n; }
/* ---------- Carte de la révision du jour ----------
   2.52 : toujours là dès qu'une fiche est travaillée. Les fiches dues d'abord ; s'il en manque, des fiches déjà
   étudiées complètent jusqu'à 5 exercices, la plus anciennement revue d'abord. Jamais une fiche pas encore travaillée. */
const REV_MIN = 5;
const revStudied = () => allFiches().filter(z => vkStatus(z.k) !== "apprendre");
function revPlan(scope, id){
  const inC = z => scope === "cours" && id ? z.v.id === id : true;
  const Q = revQueue().filter(inC).slice(0, REV_MAX); if (Q.length >= REV_MIN) return Q;
  const inQ = new Set(Q.map(z => z.k)), last = z => vk(z.k).sr?.last || vk(z.k).seen || "";
  return Q.concat(revStudied().filter(z => inC(z) && !inQ.has(z.k)).sort((a, b) => last(a) < last(b) ? -1 : last(a) > last(b) ? 1 : 0).slice(0, REV_MIN - Q.length));
}
const revScopeWanted = () => state.revScope?.scope === "cours" && state.revScope.id ? {scope:"cours", id:state.revScope.id} : {scope:"tout", id:null};
function revNextNew(){ return allFiches().find(z => vkStatus(z.k) === "apprendre") || null; }
/* la dernière fiche ouverte : {v, c, i, k} */
const derniereFiche = () => allFiches().filter(z => vk(z.k).seen).sort((a, b) => vk(a.k).seen < vk(b.k).seen ? 1 : vk(a.k).seen > vk(b.k).seen ? -1 : (P().vlast?.[b.v.id] === b.i) - (P().vlast?.[a.v.id] === a.i))[0];
