/* Tako · calculs/recuperation.js
   Récupération (longtemps appelée Yagura, d'où les noms en yg) : les signes de fatigue lus dans tes séances, et ce que la séance du jour devient. */
"use strict";
/* Tako · yagura.js : ta récupération, le calcul (櫓, la tour de guet : son nom jusqu'à la 4.9, et encore celui de l'adresse et des données).
   Il regarde tes séances (charge des derniers jours, réserves notées, charges en recul, jours sans repos), tes douleurs et, si tu le
   remplis, ton bilan du matin ; il compare à TA normale des 4 dernières semaines, dit où tu en es et règle la journée. La page est dans recup.js.
   Depuis la 2.145, le bilan du matin n'est plus obligatoire : deux semaines de séances notées suffisent. Tu peux annuler chaque
   réglage, ou couper un sujet pour que Tako n'y touche plus.
   Repères : le ressenti réagit plus vite que les capteurs (Saw 2016) ; deux signaux concordants avant d'alléger ;
   une nuit courte abîme surtout la technique (Craven 2022) ; en récupération, on baisse le volume avant l'intensité (Bell 2023). */

const YG = () => (DB.yagura ||= {off:{}, lock:{}, log:[], seen:{}, recup:null});
const SLEEP_DEF = 7.5;
const sleepOf = c => c?.sleepH ?? (c?.sleep ? [null, 4.5, 5.5, 6.5, 7.5, 8.5][c.sleep] : null);
const ygAvg = a => a.reduce((x, y) => x + y, 0) / a.length;
/* n : le nom court ; t : ce que ça veut dire pour aujourd'hui, en titre de page */
const ETATS = {
  pousse:{n:"Pousse", t:"Feu vert", k:"var(--yg-pousse)"},
  tiens:{n:"Tiens", t:"Suis ton plan", k:"var(--yg-tiens)"},
  allege:{n:"Allège", t:"Allège aujourd'hui", k:"var(--yg-allege)"},
  recup:{n:"Récupère", t:"Récupère", k:"var(--yg-recup)"}
};

/* ---------- Ta normale : 28 jours avant aujourd'hui ---------- */
function ygNorms(){
  const r = [], sl = [];
  for (let i = 1; i <= 28; i++) { const c = checkin(addDays(today(), -i)), x = readiness(c), h = sleepOf(c); if (x != null) r.push(x); if (h != null) sl.push(h); }
  return {ready:r.length >= 5 ? ygAvg(r) : 3.5, sleep:sl.length >= 5 ? ygAvg(sl) : SLEEP_DEF, n:r.length, calib:r.length < 5};
}
function ygReady7(){ const v = []; for (let i = 0; i < 7; i++) { const x = readiness(checkin(addDays(today(), -i))); if (x != null) v.push(x); } return v.length >= 4 ? ygAvg(v) : null; }
/* Charge des 3 derniers jours (hier et avant). Comparée à 3 jours ordinaires de ton mois ET aux mêmes jours des 4 dernières semaines :
   qui s'entraîne toujours du lundi au mercredi n'est pas « au-dessus de son habitude » chaque jeudi (2.145). */
function ygLoad3(){
  const m = loadsByDay(), tot = d => d ? d.salle + d.combat + d.cardio : 0, ls = loadStats(), s = k => [1, 2, 3].reduce((a, i) => a + tot(m[addDays(today(), -i - 7 * k)]), 0);
  const s3 = s(0), ref = ls.chronic && ls.days >= 21 ? Math.max(ls.chronic / 7 * 3, [1, 2, 3, 4].map(s).reduce((a, b) => a + b, 0) / 4) : null;
  return {s3, ref, ratio:ref ? s3 / ref : null};
}
/* Performances en recul : deux séances de suite nettement sous ce que Tako attendait de ta force (4.8, force.js) */
function ygPerfDrop(){ return reprise() && blockWeek() <= 2 ? [] : foEnsemble().L.filter(x => x.t.rec).map(x => x.ex.n); }
/* 2.145 : ce que tes séances disent toutes seules. Tes deux dernières séances de salle : les reps gardées en réserve, contre ce qui était
   prévu, et contre l'écart que tu fais d'habitude (certains poussent toujours un peu plus loin que la cible). */
function ygReserve(){
  const L = allLogs().filter(l => l.sets && l.date < today() && dayDiff(today(), l.date) <= 42 && SL(l)?.type === "salle").sort((a, b) => a.date < b.date ? 1 : -1);
  const sum = X => { let n = 0, r = 0, v = 0; X.forEach(l => (SL(l).ex || []).forEach(ex => { if (ex.t !== "carry" && ex.rir) doneSets(l, ex).forEach(x => { if (x.rir != null) { n++; r += x.rir; v += ex.rir[0]; } }); })); return {n, r:r / n, v:v / n, e:(r - v) / n}; };
  const now = L.filter(l => dayDiff(today(), l.date) <= 9).slice(0, 2), R = sum(now); if (R.n < 8) return null;
  const H = sum(L.slice(now.length)); return {...R, d:R.e - (H.n >= 30 ? H.e : 0)};
}
/* Les jours d'affilée avec une séance, jusqu'à hier */
function ygSuite(){ const M = new Set(allLogs().filter(l => logMin(l)).map(l => l.date)); let n = 0; while (n < 40 && M.has(addDays(today(), -n - 1))) n++; return n; }
/* Assez de séances notées pour juger sans bilan du matin */
const YG_JOURS = 14, ygSait = () => loadStats().days >= YG_JOURS;
/* Une douleur notée il y a plus d'une semaine n'apprend plus rien sur aujourd'hui (les exercices, eux, restent adaptés tant qu'elle n'est pas guérie) */
const ygPains = () => activePains().filter(p => dayDiff(today(), Object.keys(p.lv || {}).sort().pop() || p.start) <= 7);

/* ---------- Les signaux du jour et de fond ----------
   t : la phrase entière (journal, réglages) ; c : la même chose en deux mots, pour la phrase en tête de page. */
function ygSignals(){
  const c = checkin(), N = ygNorms(), r = readiness(c), sh = sleepOf(c), S = [], A = [];
  if (sh != null && (sh < 6.5 || sh <= N.sleep - 1)) S.push({k:"sommeil", w:sh < 5.5 ? 2 : 1, c:`nuit de ${hh(sh)}`, t:`Sommeil : ${hh(sh)}, ta normale est ${hh(N.sleep)}.`});
  if (r != null && (r <= 2.34 || (!N.calib && r <= N.ready - .7))) S.push({k:"forme", w:r <= 2 ? 2 : 1, c:"forme basse", t:`Forme ce matin : ${f1(r)} sur 5${N.calib ? "" : `, ta normale est ${f1(N.ready)}`}.`});
  if (c?.stress && c.stress <= 2) S.push({k:"stress", w:1, c:"stress élevé", t:`Stress ${c.stress === 1 ? "énorme" : "élevé"} : il s'ajoute à la fatigue de l'entraînement.`});
  const L = ygLoad3(); if (L.ratio != null && L.ratio > 1.4) S.push({k:"charge", w:1, c:"trois jours plus durs que d'habitude", t:`Charge des 3 derniers jours : ${Math.round((L.ratio - 1) * 100)} % au-dessus de ton habitude.`});
  const R = ygReserve(); if (R && R.d <= -.7) S.push({k:"serie", w:1, c:"séries plus dures que d'habitude", t:`Tes deux dernières séances de salle : ${f1(R.r)} rep${R.r >= 2 ? "s" : ""} en réserve, moins que d'habitude.`});
  const suite = ygSuite(); if (suite >= 7 && ORDER.some(isRest)) S.push({k:"repos", w:1, c:`${suite} jours sans repos`, t:`${suite} jours d'affilée avec une séance.`});
  const pn = ygPains().map(p => ({p, l:painLevel(p)})).sort((a, b) => b.l - a.l)[0], zn = pn && ZONES[pn.p.zone]?.n.toLowerCase();
  if (pn && pn.l >= 3) S.push({k:"corps", w:pn.l >= 6 ? 2 : 1, c:`douleur à ${pn.l}/10 (${zn})`, t:`Douleur à ${pn.l}/10 : ${painN(pn.p).toLowerCase()}.`});
  const r7 = ygReady7(); if (r7 != null && !N.calib && r7 <= N.ready - .5) A.push({k:"fond", c:"forme en baisse depuis une semaine", t:`Forme moyenne sur 7 jours : ${f1(r7)}, ta normale est ${f1(N.ready)}.`});
  const pd = ygPerfDrop(); if (pd.length >= 2) A.push({k:"perf", c:"charges en recul", t:`Charges en recul deux séances de suite : ${pd.slice(0, 3).join(", ")}.`});
  /* Montre (app iPhone avec Santé) : VFC en baisse ET pouls au repos en hausse sur 7 jours */
  const hk = typeof hkTrend === "function" ? hkTrend() : null;
  if (hk && hk.hrv7 < hk.hrvN * .92 && hk.rhr7 > hk.rhrN + 2) A.push({k:"montre", c:"montre qui le confirme", t:`Ta montre aussi : VFC ${Math.round(hk.hrv7)} ms (normale ${Math.round(hk.hrvN)}), pouls au repos ${Math.round(hk.rhr7)} (normale ${Math.round(hk.rhrN)}).`});
  return {S, A, N, r, r7, sh, L, R, suite, pd, pn, c};
}

/* ---------- L'état du jour ---------- */
function ygRecupOn(d = today()){ const R = YG().recup; return !!R && d >= R.from && d <= R.to && !YG().lock.recup; }
function ygState(){
  if (ygState.memo && ygState.memo.at === ygStamp()) return ygState.memo.v;
  const sig = ygSignals(), pts = sig.S.reduce((a, s) => a + s.w, 0), nA = sig.A.length;
  let etat = null;
  if (ckDone(sig.c)) {
    if (ygRecupOn()) etat = "recup";
    else if (nA >= 2 || (nA >= 1 && pts >= 3)) etat = "recup";
    else if (pts >= 2 || (pts >= 1 && nA >= 1)) etat = "allege";
    else if (!pts && !nA && !sig.N.calib && sig.r >= sig.N.ready + .2 && !ygPains().some(p => painLevel(p) >= 3)) etat = "pousse";
    else etat = "tiens";
    const off = YG().off[today()] || {};
    if (etat === "recup" && (YG().lock.recup || off.recup)) etat = "allege";
  }
  /* 2.145 : sans bilan du matin, les séances parlent quand même. Plus prudent des deux côtés : deux signes différents pour alléger, jamais
     « feu vert », et une récupération de 5 jours ne démarre pas toute seule (mais une récupération lancée continue). */
  else if (ygRecupOn()) etat = "recup";
  else if (ygSait()) etat = sig.S.length + nA >= 2 ? "allege" : "tiens";
  const v = {etat, sig, pts};
  ygState.memo = {at:ygStamp(), v}; return v;
}
/* Recalcul dès que quelque chose change (empreinte légère des données du jour) */
function ygStamp(){ const c = checkin() || {}, Y = YG(); return [today(), JSON.stringify(c), Object.keys(DB.logs).length, (DB.pains || []).length, JSON.stringify(Y.off[today()] || {}), JSON.stringify(Y.lock), JSON.stringify(Y.recup), JSON.stringify(DB.week), JSON.stringify(DB.dec || 0), activePains().map(p => painLevel(p)).join(), DB.meta.maj || 0 /* 4.14 : une séance d'hier corrigée change aussi l'état du jour */].join("|"); }

const ygHard = s => s.type === "combat" && ["normal", "sparring", "open"].includes(s.mode || "normal");
const ygIntense = s => s.type === "cardio" && ["4x4", "frac", "rounds"].includes(s.proto);
function ygSleepTarget(st){ const N = st.sig.N, short = st.sig.S.some(s => s.k === "sommeil"); return Math.max(8, Math.round((N.sleep + (short ? .5 : 0)) * 2) / 2); }

/* ---------- Les décisions du jour (appliquées sauf si annulées ou verrouillées) ---------- */
function ygDecisionsBase(){
  const st = ygState(), Y = YG(), off = Y.off[today()] || {}, list = [];
  if (st.etat === "pousse") { sessOn(today()).filter(s => s.type === "salle").forEach(s => { const pk = ygPlusPick(s.id); if (pk) list.push({id:"plus-" + s.id, type:"plus", sid:s.id, exk:pk.ex.k, t:`${s.name} : une série de plus sur ${pk.ex.n}`, why:`${pk.m.n} : ${String(pk.m.plan).replace(".", ",")} séries prévues cette semaine, sous ta cible de ${pk.m.lo} à ${pk.m.hi}. Tout est au vert : on en profite.`}); }); }
  if (!st.etat || st.etat === "tiens" || st.etat === "pousse") return list.map(d => ({...d, off:!!off[d.id], locked:!!(Y.lock[d.type] || Y.lock.salle)})).map(d => ({...d, on:!d.off && !d.locked}));
  const x = sessOn(today()), why = st.sig.S.concat(st.sig.A).map(s => s.t);
  const rec = st.etat === "recup", until = Y.recup?.to;
  x.filter(s => s.type === "salle").forEach(s => list.push(rec
    ? {id:"salle-" + s.id, type:"salle", sid:s.id, t:`${s.name} : moitié des séries, charges −10 %`, why:"Plusieurs signes de fatigue à la fois : on récupère en baissant le volume, sans arrêter."}
    : {id:"salle-" + s.id, type:"salle", sid:s.id, t:`${s.name} : une série de moins par exercice, charges gardées`, why:"Fatigue du jour élevée : tu gardes ta force, tu fais moins de volume. Garde 3 reps en réserve."}));
  x.filter(ygHard).forEach(s => list.push({id:"tapis-" + s.id, type:"tapis", sid:s.id, t:`${s.name} : ${rec ? "flow ou technique, pas de rounds durs" : "technique et 2 rounds légers"}`, why:st.sig.S.some(z => z.k === "sommeil") ? "Après une nuit courte, c'est la technique qui souffre le plus, et le sparring dur est le moment le plus risqué." : "Le sparring dur est le moment où la fatigue coûte le plus cher."}));
  x.filter(ygIntense).forEach(s => list.push({id:"cardio-" + s.id, type:"cardio", sid:s.id, t:`${s.name} : 30 min en zone 2 à la place`, why:"Un effort fractionné intense creuserait la fatigue. La zone 2 entretient ton cardio sans coût."}));
  list.push({id:"sommeil", type:"sommeil", t:`Cette nuit : vise ${hh(ygSleepTarget(st))} de sommeil`, why:`C'est ce qui récupère le plus.${st.sig.S.some(z => z.k === "sommeil") ? " Une deuxième nuit courte allégerait aussi la journée de demain." : ""}`});
  if (rec && until) list.unshift({id:"recup", type:"recup", t:`Récupération jusqu'au ${fmtDate(until, {weekday:"long", day:"numeric"})}`, why:why.join(" ")});
  return list.map(d => ({...d, off:!!off[d.id], locked:!!Y.lock[d.type], why:d.why || why.join(" ")})).map(d => ({...d, on:!d.off && !d.locked}));
}
/* Compétition : affûtage automatique sur les 14 derniers jours. Volume coupé, intensité gardée, fréquence gardée
   (Bosquet 2007 : −40 à −60 % de volume sur 8 à 14 jours). Ces réglages passent avant ceux de la forme du jour. */
function ygComp(){ const c = typeof compPlan === "function" ? compPlan() : null; return c && c.days <= 14 ? c : null; }
const compMode = J => J <= 7 ? "taper" : "fatigue";
function ygCompDecisions(){
  const c = ygComp(); if (!c) return [];
  const J = c.days, x = sessOn(today()), out = [], dj = J === 1 ? "demain" : `dans ${J} jours`;
  if (J === 0) return [{id:"comp-j", type:"comp", t:"Jour de compét : 15 min d'échauffement avant ton premier combat", why:"Un vrai repas 3 h avant, puis du simple entre les combats (banane, pain, riz). Bois par petites gorgées. Le travail est fait."}];
  x.filter(s => s.type === "salle").forEach(s => out.push(J <= 2
    ? {id:"comp-salle-" + s.id, type:"salle", sid:s.id, mode:"taper", t:`${s.name} : repos, la compét est ${dj}`, why:"Les deux derniers jours, la force ne se gagne plus, elle se perd en fatigue. Si tu y vas quand même : moitié des séries, charges gardées."}
    : J <= 7 ? {id:"comp-salle-" + s.id, type:"salle", sid:s.id, mode:"taper", t:`${s.name} : moitié des séries, charges gardées`, why:`Compét ${dj}. On garde les charges pour rester vif, on coupe le volume pour que la fatigue parte. C'est ce qui marche le mieux dans les études sur l'affûtage.`}
    : {id:"comp-salle-" + s.id, type:"salle", sid:s.id, mode:"fatigue", t:`${s.name} : une série de moins par exercice, charges gardées`, why:`Affûtage, compét ${dj} : le volume baisse, l'intensité reste.`}));
  if (J <= 7) {
    x.filter(ygHard).forEach(s => out.push({id:"comp-tapis-" + s.id, type:"tapis", sid:s.id, t:`${s.name} : ${J <= 2 ? "technique légère et drills, pas de rounds" : "situations de compét et 3 rounds courts"}`, why:J <= 2 ? "Arriver frais et sans bobo : c'est tout ce qui compte maintenant." : "Des rounds courts et intenses gardent le rythme sans accumuler de fatigue ni risquer une blessure."}));
    x.filter(ygIntense).forEach(s => out.push({id:"comp-cardio-" + s.id, type:"cardio", sid:s.id, t:`${s.name} : ${J <= 2 ? "repos ou 15 min de marche" : "20 min en zone 2 à la place"}`, why:"Ton cardio est construit. La dernière semaine, on l'entretient sans le fatiguer."}));
  }
  return out;
}
function ygDecisions(){
  const base = ygDecisionsBase(), C = ygCompDecisions(); if (!C.length) return base;
  const Y = YG(), off = Y.off[today()] || {}, rec = ygState().etat === "recup";
  /* la récupération l'emporte sur l'affûtage léger (−1 série) ; l'affûtage de la dernière semaine l'emporte sur tout */
  const cc = C.filter(c => !(c.mode === "fatigue" && rec && base.some(d => d.sid === c.sid && d.type === c.type)));
  const keep = base.filter(d => d.type !== "plus" && !cc.some(c => c.sid && c.sid === d.sid && c.type === d.type));
  return cc.map(d => ({...d, off:!!off[d.id], locked:!!Y.lock[d.type]})).map(d => ({...d, on:!d.off && !d.locked})).concat(keep);
}
const ygGymDec = sid => ygDecisions().find(z => z.sid === sid && z.type === "salle");
/* Effets sur les séances, aujourd'hui seulement */
/* Une séance non prévue aujourd'hui mais faite quand même suit le même réglage. */
function ygExtra(sid, type){ const st = ygState(), Y = YG(), s = S(sid); if (!s || !["allege", "recup"].includes(st.etat) || Y.lock[type] || (Y.off[today()] || {})[type + "-" + sid]) return null;
  if (type === "salle" && s.type === "salle") return {id:"salle-" + sid, type, sid, t:`${s.name} : ${st.etat === "recup" ? "moitié des séries, charges −10 %" : "une série de moins par exercice, charges gardées"}`, why:"Fatigue du jour élevée : moins de volume, même force.", on:true};
  if (type === "tapis" && ygHard(s)) return {id:"tapis-" + sid, type, sid, t:`${s.name} : ${st.etat === "recup" ? "flow ou technique, pas de rounds durs" : "technique et 2 rounds légers"}`, why:"Le sparring dur est le moment où la fatigue coûte le plus cher.", on:true};
  return null; }
function ygGym(sid){
  if (wday() !== today()) return null; const d = ygGymDec(sid), Y = YG(), off = Y.off[today()] || {}, gym = S(sid)?.type === "salle";
  if (d) return d.on ? d.mode || (ygState().etat === "recup" ? "recup" : "fatigue") : null;
  const c = ygComp(); if (c && c.days > 0 && gym && !Y.lock.salle && !off["comp-salle-" + sid]) return compMode(c.days);
  if (ygExtra(sid, "salle")) return ygState().etat === "recup" ? "recup" : "fatigue";
  return ygLightOn() && gym && !Y.lock.salle && !off["salle-" + sid] ? "fatigue" : null;
}
const ygGymId = sid => ygGymDec(sid)?.id || (ygComp() ? "comp-salle-" + sid : "salle-" + sid);
function ygMat(sid){ if (wday() !== today()) return null; const d = ygDecisions().find(z => z.sid === sid && z.type === "tapis"); return d ? (d.on ? d : null) : ygExtra(sid, "tapis"); }
function ygCardio(sid){ if (wday() !== today()) return null; return ygDecisions().find(z => z.sid === sid && z.type === "cardio" && z.on) || null; }

/* Récupération : démarre toute seule quand l'état l'exige, pour 5 jours. */
function ygTick(){
  const Y = YG(), st = ygState();
  if (st.etat === "recup" && !ygRecupOn() && !Y.lock.recup && !(Y.off[today()] || {}).recup) { Y.recup = {from:today(), to:addDays(today(), 4)}; ygLog(`Récupération lancée pour 5 jours. ${st.sig.S.concat(st.sig.A).map(s => s.t).join(" ")}`); ygState.memo = null; persist(); }
}
function ygLog(txt){ const Y = YG(), d = new Date(); Y.log.unshift({d:today(), at:`${d.getHours()} h ${String(d.getMinutes()).padStart(2, "0")}`, t:txt}); Y.log = Y.log.slice(0, 60); }
function musWeek(mon = mondayOf(today())){
  const end = addDays(mon, 6), plan = {}, done = {}, add = (o, m, v) => o[m] = (o[m] || 0) + v;
  ORDER.forEach(d => daySess(d).filter(s => s.type === "salle").forEach(s => s.ex.forEach(ex => Object.entries(exMus(ex)).forEach(([m, w]) => add(plan, m, w * ex.s)))));
  allLogs().filter(l => l.date >= mon && l.date <= end && l.sets).forEach(l => { const x = SL(l); Object.keys(l.sets).forEach(k => { const ex = x?.ex?.find(e => e.k === k) || l.swap && Object.values(l.swap).find(e => e.k === k) || {k, g:catEx(k)?.g}; const n = doneSets(l, {k}).length; if (n) Object.entries(exMus(ex)).forEach(([m, w]) => add(done, m, w * n)); }); });
  const r1 = v => Math.round((v || 0) * 2) / 2;
  const pr = musPrio();
  return MUSC.map(([k, n, lP, hP, lS, hS]) => { const prio = pr.includes(k); return {k, n, lo:prio ? lP : lS, hi:prio ? hP : hS, prio, plan:r1(plan[k]), done:r1(done[k])}; });
}
/* Feu vert : une série de plus sur l'exercice qui sert le plus le muscle prioritaire le plus en dessous de sa cible. */
function ygPlusPick(sid){
  const s = S(sid); if (!s || s.type !== "salle") return null;
  const under = musWeek().filter(m => m.prio && m.plan < m.lo).sort((a, b) => a.plan / a.lo - b.plan / b.lo);
  for (const m of under) { const ex = s.ex.find(e => (exMus(e)[m.k] || 0) >= 1 && !noLoad(e)) || s.ex.find(e => (exMus(e)[m.k] || 0) >= 1); if (ex) return {ex, m}; }
  return null;
}
function ygPlus(sid){ if (wday() !== today()) return null; const d = ygDecisions().find(z => z.type === "plus" && z.sid === sid && z.on); return d ? d.exk : null; }

/* ---------- Ce qui se percute dans les trois jours qui viennent ----------
   Une séance de salle prévue avec des exercices sur une zone qui fait mal : une ligne par séance, pas une par exercice. */
function ygConflicts(){
  const C = [], vu = new Set();
  for (let i = 0; i < 3; i++) { const dow = pd(addDays(today(), i)).getDay(), lab = i === 0 ? "Aujourd'hui" : i === 1 ? "Demain" : DAYN[dow];
    sessOn(addDays(today(), i)).filter(s => s.type === "salle" && !vu.has(s.id) && !(i === 0 && sessDone(s))).forEach(s => {
      const L = s.ex.map(ex => ({n:ex.n, p:painFor(ex)})).filter(z => z.p); if (!L.length) return; vu.add(s.id);
      const Z = [...new Map(L.map(z => [z.p.pain.id, z.p])).values()], fort = L.filter(z => z.p.level >= 6), nom = A => ygEt(A.map(z => z.n)), ou = Z.map(z => `${z.zone.toLowerCase()} ${z.level}/10`).join(", ");
      C.push({n:`${lab}, ${s.name}`, t:`${Z.length > 1 ? "Douleurs" : "Douleur"} : ${ou}. ${fort.length ? `Remplace ${nom(fort)}, ou saute ${fort.length > 1 ? "-les" : "-le"}.`.replace("saute -", "saute-") : `Tako allège ${nom(L)}.`}`, k:s.id}); }); }
  return C;
}
const ygLightOn = (d = today()) => { const L = YG().light; return !!L && d >= L.from && d <= L.to; };
/* Pour Récupération : VFC et pouls au repos sur 7 jours, comparés aux 4 semaines d'avant */
function hkTrend(){
  const D = DB.health?.d; if (!D) return null;
  const pick = (k, a, b) => { const v = []; for (let i = a; i < b; i++) { const x = D[addDays(today(), -i)]?.[k]; if (x) v.push(x); } return v.length ? v.reduce((p, q) => p + q, 0) / v.length : null; };
  const n = Object.keys(D).length, r = {hrv7:pick("hrv", 0, 7), hrvN:pick("hrv", 7, 35), rhr7:pick("rhr", 0, 7), rhrN:pick("rhr", 7, 35)};
  return n >= 14 && r.hrv7 && r.hrvN && r.rhr7 && r.rhrN ? r : null;
}
