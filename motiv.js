/* ============================== RÉGULARITÉ ==============================
   Semaines tenues d'affilée, sur les 12 dernières semaines. (Jalons et principe du jour retirés en 2.20 : du bruit à la longue.) */
function logCounts(l){ const s = S(l.kind); if (!s) return null; if (s.type === "salle") return Object.values(l.sets || {}).some(a => (a || []).some(x => x && x.done)) ? "salle" : null; return l.done || l.rpe || l.minutes || l.watch ? s.type : null; }
const planWeek = () => ORDER.reduce((a, d) => a + daySess(d).filter(s => s.type === "salle" || s.type === "combat").length, 0);
/* Une semaine est « tenue » quand au moins 3 séances sur 4 prévues (salle et tapis) sont faites. */
function weekHeld(mon){ const end = addDays(mon, 6), plan = planWeek(); if (!plan) return null;
  const done = allLogs().filter(l => l.date >= mon && l.date <= end).map(logCounts).filter(t => t === "salle" || t === "combat").length;
  return {done, plan, ok:done / plan >= .75}; }
function weekStreak(){
  const first = allLogs().map(l => l.date).sort()[0]; if (!first) return {n:0, cur:null, marks:[]};
  const mon0 = mondayOf(today()), cur = weekHeld(mon0); let n = 0, m = addDays(mon0, -7);
  while (m >= mondayOf(first) && weekHeld(m)?.ok) { n++; m = addDays(m, -7); }
  const marks = Array.from({length:12}, (_, i) => { const w = addDays(mon0, -7 * (11 - i)); return w < mondayOf(first) ? "x" : i === 11 ? (cur?.ok ? "y" : "c") : weekHeld(w)?.ok ? "y" : "n"; });
  return {n:n + (cur?.ok ? 1 : 0), cur, marks};
}
function streakCard(){
  const S_ = weekStreak(); if (!S_.marks.length || S_.marks.every(m => m === "x")) return "";
  const c = S_.cur, left = c && !c.ok ? Math.max(0, Math.ceil(c.plan * .75) - c.done) : 0;
  return `<div class="card streak"><div class="streak-h"><div><span class="eyebrow">Semaines tenues</span><b>${S_.n}<small> d'affilée</small></b></div>
    <div class="streak-m" aria-hidden="true">${S_.marks.map(m => `<i class="m-${m}"></i>`).join("")}</div></div>
    <p class="small">${c?.ok ? "Cette semaine est déjà tenue." : c ? `Encore ${left} séance${left > 1 ? "s" : ""} pour tenir cette semaine (${c.done} sur ${c.plan} prévues).` : ""} Une semaine tenue : 3 séances sur 4 prévues, salle et tapis.</p></div>`;
}

/* ============================== TITRES ET VITRINE (2.53) ==============================
   Des trophées gagnés avec ce que tu fais vraiment (rien n'est inventé : tout vient de tes séances, de l'École, du Corps).
   Le nombre de trophées donne un rang japonais. Rien ne se perd : un trophée gagné reste gagné. */
const TROPHS = [
  ["premier", "Premier pas", "Une première séance notée", "力", s => s.sess >= 1],
  ["dix", "Dix séances", "10 séances notées", "力", s => s.sess >= 10],
  ["cinquante", "Cinquante", "50 séances notées", "力", s => s.sess >= 50],
  ["sem4", "Un mois tenu", "4 semaines tenues (3 séances sur 4 prévues)", "週", s => s.weeks >= 4],
  ["sem12", "Bloc complet", "12 semaines tenues", "週", s => s.weeks >= 12],
  ["tapis20", "20 h de tapis", "20 heures sur le tapis", "畳", s => s.matH >= 20],
  ["tapis100", "100 h de tapis", "100 heures sur le tapis", "畳", s => s.matH >= 100],
  ["spar", "Testé au combat", "3 objectifs de sparring réussis", "畳", s => s.spar >= 3],
  ["fiche1", "Première fiche", "Une fiche travaillée à l'École", "書", s => s.fiches >= 1],
  ["fiche10", "Dix fiches", "10 fiches travaillées", "書", s => s.fiches >= 10],
  ["maitre", "Trois maîtrisées", "3 fiches maîtrisées", "書", s => s.maitr >= 3],
  ["rev7", "Mémoire", "7 jours de révision", "書", s => s.revD >= 7],
  ["bilan", "À l'écoute", "14 bilans du matin", "体", s => s.ck >= 14],
  ["pesee", "Régulier", "20 pesées notées", "体", s => s.pes >= 20]
];
const RANKS = [[0, "Shoshinsha", "débutant"], [2, "Deshi", "élève"], [5, "Senpai", "ancien"], [8, "Tatsujin", "expert"], [12, "Meijin", "maître"]];
function trophStats(){
  const L = allLogs(), first = L.map(l => l.date).sort()[0];
  let weeks = 0; if (first) for (let m = mondayOf(first); m <= mondayOf(today()); m = addDays(m, 7)) if (weekHeld(m)?.ok) weeks++;
  const F = typeof allFiches === "function" ? allFiches() : [], st = k => vkStatus(k);
  return {sess:L.filter(logCounts).length, weeks, matH:(typeof matMin === "function" ? matMin() / 60 : 0) + (num(P().matBefore) || 0),
    fiches:F.filter(z => st(z.k) !== "apprendre").length, maitr:F.filter(z => st(z.k) === "maitrise").length,
    revD:Object.keys(P().revDays || {}).length, spar:Object.values(P().vres || {}).filter(r => r?.r === "ok").length,
    ck:Object.values(DB.checkins || {}).filter(c => typeof ckDone === "function" && ckDone(c)).length, pes:Object.keys(P().weights || {}).length};
}
const trophGot = () => (P().troph ||= {});
const rankOf = n => RANKS.filter(r => n >= r[0]).pop();
const rankNext = n => RANKS.find(r => r[0] > n) || null;
/* Vérifie les trophées (au plus une fois toutes les 4 s) ; un nouveau trophée : un message et une gerbe d'étincelles */
function trophCheck(force){
  if (!force && Date.now() - (trophCheck.t || 0) < 4000) return; trophCheck.t = Date.now();
  const s = trophStats(), G = trophGot(), fresh = TROPHS.filter(t => t[4](s) && !G[t[0]]);
  if (!fresh.length) return;
  const before = Object.keys(G).length; fresh.forEach(t => { G[t[0]] = today(); }); persist();
  if (!P().trophInit) { P().trophInit = true; persist(); if (fresh.length > 1) { toast(`Ta vitrine est ouverte : ${fresh.length} trophées déjà gagnés.`, "Voir", () => { state.profBack = TAB_OF(state.tab); go("profil"); }, 6000); return; } }
  const r0 = rankOf(before), r1 = rankOf(Object.keys(G).length);
  toast(r1 !== r0 ? `Nouveau rang : ${r1[1]} (${r1[2]}). Trophée « ${fresh[0][1]} ».` : `Trophée gagné : « ${fresh[0][1]} ».`, "Voir", () => { state.profBack = TAB_OF(state.tab); go("profil"); }, 6000);
  if (typeof SFX !== "undefined" && SFX.chime) SFX.chime();
}
function vitrineCard(){
  const s = trophStats(), G = trophGot(), n = TROPHS.filter(t => G[t[0]]).length, r = rankOf(n), nx = rankNext(n), p = P();
  const sorted = [...TROPHS].sort((a, b) => (!!G[b[0]]) - (!!G[a[0]]));
  return `<section class="card pv"><div class="pv-top"><span class="pv-av">${LOGO}</span><div class="pv-id"><span class="pv-jp">${r[1]}</span><b class="pv-name">${esc(p.name || "Ton profil")}</b><span class="pv-rank">${r[2].charAt(0).toUpperCase() + r[2].slice(1)} · ${n} trophée${n > 1 ? "s" : ""} sur ${TROPHS.length}</span></div></div>
    ${nx ? `<div class="pv-next"><span class="ec-p"><i style="--p:${Math.min(1, (n - r[0]) / (nx[0] - r[0]))}"></i></span><small>Encore ${nx[0] - n} trophée${nx[0] - n > 1 ? "s" : ""} pour devenir ${nx[1]} (${nx[2]})</small></div>` : `<p class="small">Tous les rangs sont atteints.</p>`}
    <div class="pv-grid">${sorted.map(t => `<button class="pv-t${G[t[0]] ? " on" : ""}" data-act="troph" data-k="${t[0]}" aria-label="${esc(t[1])} : ${esc(t[2])}${G[t[0]] ? ", gagné" : ", à gagner"}"><i lang="ja">${t[3]}</i><span>${esc(t[1])}</span></button>`).join("")}</div></section>`;
}
