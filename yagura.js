/* Tako · yagura.js : ta récupération, le calcul (櫓, la tour de guet : son nom jusqu'à la 4.9, et encore celui de l'adresse et des données).
   Il regarde tes séances (charge des derniers jours, réserves notées, charges en recul, jours sans repos), tes douleurs et, si tu le
   remplis, ton bilan du matin ; il compare à TA normale des 4 dernières semaines, dit où tu en es et règle la journée. La page est dans recup.js.
   Depuis la 2.145, le bilan du matin n'est plus obligatoire : deux semaines de séances notées suffisent. Tu peux annuler chaque
   réglage, ou couper un sujet pour que Tako n'y touche plus.
   Repères : le ressenti réagit plus vite que les capteurs (Saw 2016) ; deux signaux concordants avant d'alléger ;
   une nuit courte abîme surtout la technique (Craven 2022) ; en récupération, on baisse le volume avant l'intensité (Bell 2023). */

const YG = () => (DB.yagura ||= {off:{}, lock:{}, log:[], seen:{}, recup:null});
const SLEEP_DEF = 7.5;
const hh = h => { const H = Math.floor(h), m = Math.round((h - H) * 60); return m ? `${H} h ${String(m).padStart(2, "0")}` : `${H} h`; };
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
/* Prévenir une fois par jour, et à chaque changement des réglages */
function ygNotify(){
  if (state.tab !== "jour" || state.sub || wday() !== today()) return;
  ygTick();
  const D = ygDecisions().filter(d => d.on), Y = YG(), sig = D.map(d => d.id).join(",");
  if (!D.length || Y.seen[today()] === sig) return;
  Y.seen = {[today()]:sig}; const why = ygState().sig.S.concat(ygState().sig.A).map(s => s.t).join(" "); ygLog(`${D.map(d => d.t).join(" · ")}.${why ? " Pourquoi : " + why : ""}`); persist();
  const e = ygState().etat, cm = ygComp(); setTimeout(() => toast(`Tako ${cm ? (cm.days ? "règle ton affûtage" : "te souhaite une bonne compétition") : e === "recup" ? "a lancé une récupération" : "a allégé ta journée"}${cm && !cm.days ? "." : ` : ${D.length} réglage${D.length > 1 ? "s" : ""}.`}`, "Voir", () => go("jour", "yagura")), 600);
}

/* ---------- Séries par muscle et par semaine ----------
   Séries « fractionnaires » : 1 pour le muscle qui travaille le plus, ½ ou ¼ pour ceux qui aident (Pelland 2024).
   Cibles hebdomadaires pour la prise de muscle : hautes sur les muscles que tu as mis en priorité (profil), d'entretien sur les autres.
   [clé, nom, cible prioritaire min et max, cible d'entretien min et max]. Pas de gainage : ni suivi ni priorité (2.44.1). */
const MUSC = [["cuisses","Quadriceps",10,16,4,8],["ischios","Ischio-jambiers",7,12,3,6],["fessiers","Fessiers",6,12,3,6],["dos","Dos",12,18,6,10],["epaules","Épaules",8,12,4,8],
  ["cou","Trapèzes et cou",4,10,2,6],["biceps","Biceps et avant-bras",6,10,3,6],["triceps","Triceps",6,10,3,6],["adduct","Adducteurs",6,10,3,6],["pecs","Pectoraux",8,14,3,6]];
const MUS_DEF = ["cuisses", "ischios", "fessiers", "dos", "epaules", "biceps"];
/* Anciennes clés (avant 2.47) : « arriere » couvrait ischios et fessiers, « bras » biceps et triceps */
const musNorm = L => [...new Set((L || MUS_DEF).flatMap(k => k === "arriere" ? ["ischios", "fessiers"] : k === "bras" ? ["biceps", "triceps"] : [k]))].filter(k => MUSC.some(m => m[0] === k));
const musPrio = () => musNorm(P().musPrio);
/* Séries « effectives » par muscle (2.47), comme dans les méta-analyses récentes (Pelland et coll.) : 1 pour le muscle visé,
   0,5 pour un muscle qui travaille nettement en second. Les exercices explosifs (2 à 5 reps loin de l'échec) servent la
   puissance, pas la prise de muscle : ils ne comptent pas. Le squat fait grossir fessiers et adducteurs, pas les ischios
   (Kubo 2019) ; les ischios viennent du leg curl et des charnières de hanche. Cibles : bornes basses dans la zone où chaque
   série rapporte encore bien (5 à 18 séries), bornes hautes réduites par les entraînements de tapis ; entretien vers un
   tiers à la moitié du volume de progression, 3 au moins. */
const MPAT = {explo:{}, jambes:{cuisses:1, fessiers:.5}, post:{ischios:1, fessiers:.5}, pousse:{pecs:1, triceps:.5, epaules:.5}, tire:{dos:1, biceps:.5},
  bras:{biceps:1}, epaules:{epaules:1}, tronc:{}, combat:{biceps:.5}, portes:{biceps:.5, cou:.5}};
/* Exercices qui ne suivent pas leur famille */
const MEX = {"kettlebell-swing":{fessiers:.5, ischios:.5},
  "squat-high-bar":{cuisses:1, fessiers:1, adduct:.5}, "front-squat":{cuisses:1, fessiers:.5, adduct:.5}, "squat-goblet":{cuisses:1, fessiers:.5, adduct:.5},
  "fente-bulgare":{cuisses:1, fessiers:1, adduct:.5}, "fentes-marchees":{cuisses:1, fessiers:1, adduct:.5}, "leg-extension":{cuisses:1}, "adducteurs":{adduct:1}, "mollets-debout":{},
  "souleve-de-terre":{ischios:.5, fessiers:1, dos:.5}, "souleve-de-terre-trap-bar":{cuisses:.5, fessiers:1, ischios:.5}, "hip-thrust":{fessiers:1}, "leg-curl-assis":{ischios:1}, "leg-curl-allonge":{ischios:1}, "nordic-curl":{ischios:1}, "extension-lombaire":{fessiers:.5, ischios:.5},
  "dips-lestes":{pecs:1, triceps:1}, "developpe-militaire":{epaules:1, triceps:.5}, "developpe-epaules-halteres":{epaules:1, triceps:.5}, "landmine-press":{epaules:1, pecs:.5, triceps:.5},
  "montee-de-corde":{dos:1, biceps:1}, "face-pull":{epaules:1, cou:.5}, "oiseau":{epaules:1}, "rotation-externe-poulie":{epaules:.5}, "shrugs":{cou:1},
  "extension-triceps-poulie":{triceps:1}, "barre-au-front":{triceps:1},
  "cou-a-l-elastique":{cou:1}, "flexion-de-nuque-au-disque":{cou:1}, "sandbag-carry":{cou:.5}, "sandbag-a-l-epaule":{}};
const exMus = ex => MEX[ex.k] || MPAT[catEx(ex.k)?.g || ex.g] || {};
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
/* ---------- Programme rééquilibré (2.45) ----------
   Trois séances de salle dont les séries par muscle sortent des cibles (ou de plus de 6 exercices) : Yagura propose le
   programme à trois séances du catalogue, posé sur les mêmes jours. La séance la plus tôt dans la semaine devient « Volume »,
   la suivante « Lutteur » (haut du corps, léger), la dernière « Force » (la plus lourde, avant le repos). Charges et
   historique suivent l'exercice ; l'ancien programme est gardé pour revenir en arrière. */
/* 2.107 : un nom de séance qui dit ce qu'on y fait. « Puissance », « Lutteur », « Volume » ou « Force » (les noms des
   premiers programmes) décrivaient le rôle de la séance dans la semaine, pas son contenu. Le nom dit maintenant la zone
   travaillée (jambes, haut du corps, tout le corps, d'après les séries par muscle) puis le rôle : « Jambes · force ». */
const SROLE = {"Puissance":"puissance", "Lutteur":"léger", "Volume":"volume", "Force":"force", "Full body":"", "Athlète":"athlète"};
/* « Lutteur » : dans le programme rééquilibré, le haut du corps léger ; dans le tout premier programme, une séance de force pour la lutte */
function sAutoName(ex, role, light){
  const m = {}; (ex || []).forEach(e => Object.entries(exMus(e)).forEach(([k, w]) => m[k] = (m[k] || 0) + w * (num(e.s) || 3)));
  const lo = ["cuisses", "ischios", "fessiers", "adduct"].reduce((a, k) => a + (m[k] || 0), 0), up = ["dos", "epaules", "biceps", "triceps", "pecs"].reduce((a, k) => a + (m[k] || 0), 0);
  const r = lo + up ? lo / (lo + up) : .5, zone = r >= .62 ? "Jambes" : r <= .38 ? "Haut du corps" : "Tout le corps", q = role === "Lutteur" && P().prog245 !== "on" && !light ? "lutte" : SROLE[role] ?? String(role || "").toLowerCase();
  return q ? `${zone} · ${q}` : zone;
}
function sessRename(){
  let n = 0; const L = sessions("salle");
  L.forEach(s => { if (s.role || s.nameSet || !(s.name in SROLE) || !Array.isArray(s.ex)) return; s.role = s.name; s.name = sAutoName(s.ex, s.role); n++; });
  /* deux séances au même nom : on les distingue par leur jour */
  const seen = {}; L.forEach(s => { if (!s.role || s.nameSet) return; const k = s.name; if (seen[k]) { const d = dowsOf(s.id)[0]; s.name = k + (d != null ? " · " + DAYN[d].toLowerCase() : " B"); } seen[k] = 1; });
  return n;
}
function progDay(s){ const d = dowsOf(s.id); return d.length ? Math.min(...d.map(x => ORDER.indexOf(x))) : 9; }
function progPlan(){
  const p = P(), L = sessions("salle").slice().sort((a, b) => progDay(a) - progDay(b) || DB.order.indexOf(a.id) - DB.order.indexOf(b.id));
  if (L.length !== 3) return null;
  const N = genSalle(3, p.equip || "complete", p.level || "inter", tokens(p.dislikes));
  return L.map((s, i) => { const old = Object.fromEntries(s.ex.map(e => [e.k, e]));
    return {s, role:N[i].name, name:sAutoName(N[i].ex, N[i].name, true), ex:N[i].ex.map(e => old[e.k] ? {...old[e.k], s:e.s, r:[...e.r], rir:[...e.rir], ss:null} : e)}; });
}
/* Séries par muscle avec un plan donné, sans rien enregistrer */
function progMus(plan){ const keep = plan.map(x => [x.s.ex, x.s.name]); plan.forEach(x => { x.s.ex = x.ex; }); try { return musWeek(); } finally { plan.forEach((x, i) => { x.s.ex = keep[i][0]; }); } }
/* Version du programme proposé : quand elle change, qui avait appliqué l'ancienne se voit proposer la nouvelle. */
const PROG_V = 3;
function progOffer(){
  const p = P(); if (p.prog245 === "no" || (p.prog245 && p.progV === PROG_V) || (p.equip && p.equip !== "complete")) return null;
  const L = sessions("salle"); if (L.length !== 3) return null;
  const off = musWeek().filter(m => m.plan < m.lo || m.plan > m.hi), upd = p.prog245 === "on";
  if (!upd && !off.length && L.every(s => s.ex.length <= 6)) return null;
  const plan = progPlan(); if (!plan || plan.every(x => x.ex.map(e => e.k).join() === x.s.ex.map(e => e.k).join())) return null;
  return {off, plan, upd};
}
function progCard(){ const o = progOffer(); if (!o) return "";
  return `<button class="sm-l" data-act="prog-see"><span><b>${o.upd ? "Programme revu" : "Un programme mieux réparti"}</b><small>${o.upd ? "Chaque muscle dans sa cible, presse profonde, landmine press" : o.off.length ? `${o.off.length} muscle${o.off.length > 1 ? "s ont" : " a"} trop ou trop peu de séries aujourd'hui` : "Tes séances sont trop longues"}</small></span>${I.chev}</button>`; }
function progSheet(){
  const o = progOffer(); if (!o) return;
  /* 4.9 : deux corps au lieu d'un tableau : où ton programme manque sa cible aujourd'hui, et après */
  const A = musWeek(), B = progMus(o.plan), fr = v => String(v).replace(".", ","), hors = L => L.filter(m => m.plan < m.lo || m.plan > m.hi), cl = L => k => { const m = L.find(z => z.k === k); return !m ? "" : m.plan < m.lo ? "v0" : m.plan > m.hi ? "v3" : "v2"; };
  const fig = (L, t) => { const n = hors(L).length; return `<figure><div>${coSvg("f", cl(L))}${coSvg("d", cl(L))}</div><figcaption><b>${t}</b><span>${n ? `${n} muscle${suPl(n)} hors cible` : "Tout dans la cible"}</span></figcaption></figure>`; };
  openSheet(`<h2>Programme rééquilibré</h2>
    <p class="small">Pensé autour de tes cours : la séance lourde juste avant le repos, le haut du corps léger le jour où tu luttes aussi. Mêmes jours, six exercices au plus, et tes charges suivent l'exercice.</p>
    <div class="co-av co-k">${fig(A, "Aujourd'hui")}${fig(B, "Après")}</div>
    <p class="co-c co-k">${[["v2", "Dans la cible"], ...(A.concat(B).some(m => m.plan < m.lo) ? [["v0", "Trop peu"]] : []), ...(A.concat(B).some(m => m.plan > m.hi) ? [["v3", "Trop"]] : [])].map(([c, n]) => `<span><i class="${c}"></i>${n}</span>`).join("")}</p>
    <div class="pr-l">${o.plan.map(x => `<details><summary><b>${esc(suCap(dowsOf(x.s.id).map(d => DAYN[d].toLowerCase()).join(", ")) || "Non placée")} : ${esc(x.name)}</b><small>${esc(x.ex.map(e => e.n).join(", "))}</small></summary>${x.ex.map(e => `<p>${coMini(e)}<span>${esc(e.n)}</span><b>${e.s} × ${esc(rangeTxt(e))}${e.u === "s" ? " s" : ""}</b></p>`).join("")}</details>`).join("")}
      <details><summary><b>Séries par muscle</b><small>Aujourd'hui, puis après</small></summary>${A.map((m, i) => `<p><span>${esc(m.n)}</span><b>${fr(m.plan)} → ${fr(B[i].plan)}</b></p>`).join("")}</details></div>
    <button class="btn block cta" style="margin-top:16px" data-act="prog-apply">Appliquer le programme</button>
    <button class="linkbtn" style="display:block;margin:14px auto 0" data-act="prog-no">Ne plus proposer</button>`);
}
function progApply(){
  const o = progOffer(); if (!o) return; const p = P();
  p.progBak = {at:today(), s:o.plan.map(x => ({id:x.s.id, name:x.s.name, dur:x.s.dur, ex:JSON.parse(JSON.stringify(x.s.ex))}))};
  o.plan.forEach(x => { if (!x.s.nameSet) x.s.name = x.name; x.s.role = x.role; x.s.ex = x.ex; x.s.dur = 60; });
  p.prog245 = "on"; p.progV = PROG_V; persist(); closeSheet(); render();
  toast("Programme appliqué.", "Annuler", progUndo, 9000);
}
function progUndo(){ const p = P(), b = p.progBak; if (!b) return;
  b.s.forEach(o => { const s = S(o.id); if (s) Object.assign(s, {name:o.name, dur:o.dur, ex:o.ex}); });
  delete p.progBak; p.prog245 = "undone"; p.progV = PROG_V; persist(); render(); toast("Ancien programme remis.");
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

/* ---------- Pour l'IA ---------- */

/* ============================== INTERFACE ==============================
   2.145 : la page répond dans l'ordre à trois questions : je fais quoi aujourd'hui, qu'est-ce que ça change, d'où ça vient. */
const ygEt = L => L.length > 1 ? L.slice(0, -1).join(", ") + " et " + L[L.length - 1] : L[0] || "";
/* « Puissance : une série de moins » → ["Puissance", "Une série de moins"] */
const ygNet = d => { const [a, ...b] = d.t.split(" : "); return [a, suCap(b.join(" : "))]; };
const ygOff = () => isRestOn(today());
const ygQuandComp = c => c.days > 1 ? `Compét dans ${c.days} jours` : c.days ? "Compét demain" : "Jour de compét";
function ygTitre(st){
  const c = ygComp(); if (c) return ygQuandComp(c);
  return !st.etat ? "Tako apprend" : st.etat === "recup" ? ETATS.recup.t : ygOff() ? st.etat === "allege" ? "Repose-toi" : "Jour de repos" : ETATS[st.etat].t;
}
function ygLead(st){
  const c = ygComp(), L = st.sig.S.concat(st.sig.A), why = suCap(ygEt(L.slice(0, 3).map(s => s.c))), off = ygOff();
  if (c) return c.days ? `Moins de volume, même intensité, pour arriver frais.${st.etat === "allege" || st.etat === "recup" ? ` ${why} : Tako en tient compte aussi.` : ""}` : "Le travail est fait : échauffe-toi, mange tôt, et fais-toi confiance.";
  if (!st.etat) { const n = loadStats().days, r = YG_JOURS - n; return n ? `Encore ${r} jour${suPl(r)}, et Tako saura te dire quand lever le pied. Tu n'as rien à remplir : tes séances suffisent.` : "Après deux semaines de séances notées, Tako te dira quand lever le pied. Rien d'autre à remplir."; }
  return st.etat === "pousse" ? off ? "Tu es au-dessus de ta normale : ta prochaine séance peut être plus dure." : "Tu es au-dessus de ta normale : vise le haut de tes fourchettes, et donne plus au tapis."
    : st.etat === "allege" ? off ? `${why} : profite vraiment de ce jour de repos.` : `${why} : garde tes charges, fais moins de volume.`
    : st.etat === "recup" ? `${L.length ? `${why}, et ça dure : moins` : "Moins"} de volume pendant quelques jours, sans arrêter.`
    : L.length ? `${why} : un signe isolé, pas de quoi changer ton plan.` : ckDone(st.sig.c) ? "Aucun signe de fatigue, ni dans tes séances ni ce matin." : "Aucun signe de fatigue dans tes séances.";
}
/* L'état en une ligne, pour Séances */
function ygLigne(){
  const st = ygState(), c = ygComp(); return c ? c.days ? `Affûtage : ${ygQuandComp(c).toLowerCase()}` : "Jour de compét"
    : {pousse:"En forme : feu vert", tiens:"Fatigue normale : suis ton plan", allege:"Fatigue élevée : allège aujourd'hui", recup:"Récupération en cours"}[st.etat] || "Tako lira ta fatigue après deux semaines de séances";
}
const ygMin = d => allLogs().reduce((a, l) => a + (l.date === d ? logMin(l) : 0), 0);
/* D'où ça vient : ce que Tako a regardé, en mots, à côté de ton habitude ; ce qui pèse aujourd'hui passe en premier */
function ygFaits(st){
  const g = st.sig, N = g.N, F = [], dit = new Set(g.S.concat(g.A).map(s => s.k)), add = (k, n, v, s = "") => F.push({k, n, v, s, ko:dit.has(k)});
  if (g.sh != null) add("sommeil", "Sommeil", hh(g.sh), N.n >= 5 ? `${hh(Math.round(N.sleep * 4) / 4)} d'habitude` : "");
  if (g.r != null) add("forme", "Forme ce matin", `${f1(g.r)} sur 5`, N.calib ? "" : `${f1(N.ready)} d'habitude`);
  if (dit.has("stress")) add("stress", "Stress", g.c.stress === 1 ? "Énorme" : "Élevé");
  if (dit.has("fond")) add("fond", "Forme sur 7 jours", `${f1(g.r7)} sur 5`, `${f1(N.ready)} d'habitude`);
  if (loadStats().days) { const q = g.L.ratio, m = [1, 2, 3].reduce((a, i) => a + ygMin(addDays(today(), -i)), 0), t = m ? `${suH(m)} d'entraînement` : "Aucune séance";
    add("charge", "3 derniers jours", q == null ? t : q > 1.4 ? "Plus durs" : q > 1.15 ? "Un peu plus durs" : q < .75 ? "Plus légers" : "Comme d'habitude", q == null ? "" : t.toLowerCase());
    add("repos", "Dernier repos", !g.suite ? "Hier" : g.suite > 5 ? `Il y a ${g.suite + 1} jours` : suCap(fmtDate(addDays(today(), -g.suite - 1), {weekday:"long"})), g.suite > 1 ? `${g.suite} jours d'affilée` : ""); }
  if (g.R) add("serie", "Séries à la salle", g.R.d <= -.7 ? "Plus dures" : g.R.d >= .9 ? "Plus faciles" : "Comme d'habitude", `${f1(g.R.r)} rep${g.R.r >= 2 ? "s" : ""} en réserve`);
  if (allLogs().some(l => l.sets)) add("perf", "Charges", g.pd.length ? `${g.pd.length} en recul` : "Aucune en recul", g.pd.slice(0, 3).join(", "));
  const pn = activePains(); add("corps", "Douleurs", pn.length ? pn.map(p => `${painN(p)} ${painLevel(p)}/10`).join(" ; ") : "Aucune notée");
  if (dit.has("montre")) add("montre", "Ta montre", "Le confirme", g.A.find(s => s.k === "montre").t.replace(/^[^:]*: |\.$/g, ""));
  return F.sort((a, b) => b.ko - a.ko);
}
const ygRows = F => `<div class="yg-fs">${F.map(f => `<div${f.ko ? ` class="ko"` : ""}><span>${esc(f.n)}</span><b>${esc(f.v)}${f.s ? `<small>${esc(f.s)}</small>` : ""}</b></div>`).join("")}</div>`;
/* La forme du matin sur six semaines, pour ceux qui la notent */
function ygForme(N){
  const L = []; for (let i = 41; i >= 0; i--) { const d = addDays(today(), -i), c = checkin(d), r = readiness(c); if (r != null) L.push({d, r, h:sleepOf(c)}); }
  if (L.length < 8) return ""; const d0 = L[0].d; L.forEach(z => { z.m = ygAvg(L.filter(y => { const k = dayDiff(z.d, y.d); return k >= 0 && k < 7; }).map(y => y.r)); });
  return `<section class="sec"><h2>Ta forme du matin</h2><div class="su-k">${crv("forme", {h:150, label:"Forme du matin, moyenne sur 7 jours", big:[f1(L[L.length - 1].m), "sur 5"], sub:"ta moyenne sur 7 jours", pad:.3, d0, goal:N.calib ? null : {y:Math.round(N.ready * 10) / 10, t:"ta normale"}, raw:L.map(z => ({x:dayDiff(z.d, d0), y:z.r})),
    pts:L.map(z => ({x:dayDiff(z.d, d0), y:z.m, big:[f1(z.m), "sur 5"], sub:`${fmtDate(z.d, {weekday:"long", day:"numeric", month:"long"})} : ${f1(z.r)} ce matin-là${z.h ? `, ${hh(z.h)} de sommeil` : ""}`}))})}</div></section>`;
}
/* Ce que Tako a le droit de régler : un interrupteur par sujet (avant : « Auto », « Plan » et « Toi ») */
const YG_DROITS = [["salle","La salle","Moins de séries quand tu fatigues, une de plus quand tout va bien"],["tapis","Le tapis","Technique au lieu de rounds durs les jours de fatigue"],["cardio","Le cardio","Zone 2 à la place d'un fractionné"],["recup","La récupération","Cinq jours plus légers quand la fatigue dure"],["sommeil","Le sommeil","Le nombre d'heures à viser la nuit suivante"]];
function ygPlusBas(){
  const Y = YG(), tg = (act, v, t, s, on, cl = "") => `<button class="li noic ${cl}" data-act="${act}" data-v="${v}" aria-pressed="${on}"><span><b>${t}</b><span>${s}</span></span><span class="tgl${on ? " on" : ""}" aria-hidden="true"></span></button>`;
  return `<details class="fk-plus yg-plus"${state.fkPlus === "yagura" ? " open" : ""}><summary>Plus</summary>
    <h3 class="su-h3">Ce que Tako peut régler</h3><div class="list">${YG_DROITS.map(([k, n, s]) => tg("yg-lock", k, n, s, !Y.lock[k], "yg-k")).join("")}</div>
    <h3 class="su-h3">Sur Le jour</h3><div class="list">${tg("jour-card", "yagura", "Ta récupération", "Ton état du jour, sous ta séance", !jh("yagura"))}${tg("jour-card", "checkin", "Le bilan du matin", "Sommeil et forme en deux touches", !jh("checkin"))}</div>
    <h3 class="su-h3">Son journal</h3>${Y.log.length ? `<ol class="yg-log">${Y.log.slice(0, 10).map(l => `<li><span>${esc(suCap(fmtDate(l.d, {weekday:"long", day:"numeric", month:"long"})))}, ${esc(l.at)}</span><p>${esc(l.t)}</p></li>`).join("")}</ol>` : `<p class="small">Chaque réglage s'écrira ici, avec sa raison.</p>`}</details>`;
}
function ygAfter(){ etAfter(); ygNotify(); }

/* ============================== LE BILAN DE LA SEMAINE ==============================
   Du dimanche 16 h au lundi 14 h, « Le jour » propose le résumé de la semaine et les réglages de la suivante. Chaque proposition s'accepte ou se
   refuse ; ce qui est accepté s'applique au programme et s'écrit dans le journal. Depuis la 2.145 : en heures et par noms, rien à remplir. */
const bilanMon = () => { const d = new Date(), dow = d.getDay(); return dow === 0 ? mondayOf(today()) : dow === 1 ? mondayOf(addDays(today(), -1)) : mondayOf(today()); };
const bilanTime = () => { const d = new Date(), dow = d.getDay(), h = d.getHours(); return (dow === 0 && h >= 16) || (dow === 1 && h < 14); };
function bilanWeek(mon = bilanMon()){
  decAuto();
  const days = Array.from({length:7}, (_, i) => addDays(mon, i)), sun = days[6], avg = a => a.length ? a.reduce((x, y) => x + y, 0) / a.length : null;
  const plan = {salle:[0, 0], combat:[0, 0], cardio:[0, 0]}, min = {salle:0, combat:0, cardio:0}, miss = {salle:[], combat:[], cardio:[]};
  days.forEach(d => { if (d > today()) return; sessOn(d).forEach(s => { const ok = sessDone(s, d); if (!plan[s.type] || !ok && d === today()) return; /* une séance de ce soir n'est pas manquée */ plan[s.type][1]++; if (ok) plan[s.type][0]++; else miss[s.type].push(`${s.name}, ${DAYN[pd(d).getDay()].toLowerCase()}`); }); });
  allLogs().forEach(l => { if (l.date >= mon && l.date <= sun) { const s = SL(l); if (min[s?.type] != null) min[s.type] += logMin(l); } });
  const wm = k => allLogs().reduce((a, l) => a + (l.date >= addDays(mon, -7 * k) && l.date <= addDays(sun, -7 * k) ? logMin(l) : 0), 0), prev = [1, 2, 3].map(wm).filter(v => v > 0);
  const rd = days.map(d => readiness(checkin(d))).filter(v => v != null), sl = days.map(d => sleepOf(checkin(d))).filter(v => v != null);
  /* Les records de la semaine, avec la série qui les a faits */
  const rec = [], seen = new Set(), wk = allLogs().filter(l => l.date >= mon && l.date <= sun && l.sets);
  wk.forEach(l => { const x = SL(l); Object.keys(l.sets).forEach(k => { if (seen.has(k)) return; seen.add(k); const ex = x?.ex?.find(e => e.k === k) || exFromCat(k); if (!ex) return;
    const top = suHist(ex, wk.filter(z => z.sets[k])).sort((a, b) => b.e - a.e)[0], before = Math.max(0, ...allLogs().filter(z => z.date < mon && z.sets?.[k]).map(z => bestOf(z, ex)));
    if (top && before && top.e > before * 1.005) rec.push({n:ex.n, v:suBest(ex, {...top.x, rir:null}), p:top.e / before}); }); });
  return {mon, sun, fin:today() >= sun, plan, min, miss, tot:min.salle + min.combat + min.cardio, usual:avg(prev), ready:avg(rd), sleep:avg(sl), N:ygNorms(), rec:rec.sort((a, b) => b.p - a.p), drop:ygPerfDrop(), ws:weightStats(), mus:musWeek(mon), pains:activePains().map(p => [ZONES[p.zone]?.n || "", `${painLevel(p)}/10`])};
}
/* Les propositions pour la semaine suivante */
function bilanProps(B = bilanWeek()){
  const P_ = [], Y = YG(), done = (Y.bilans || {})[B.mon]?.acc || {};
  const attended = B.plan.salle[1] ? B.plan.salle[0] / B.plan.salle[1] : 1;
  /* Trop de séances de salle manquées : les muscles sous la cible viennent de là, pas du programme. On ne touche à rien. */
  if (B.plan.salle[1] && attended < .67) P_.push({id:"assid", t:"Même programme, et toutes les séances", why:`${B.plan.salle[0]} séance${suPl(B.plan.salle[0])} de salle sur ${B.plan.salle[1]} prévue${suPl(B.plan.salle[1])}. Avant d'ajouter des séries, fais celles qui sont prévues.`, act:{type:"none"}});
  B.mus.filter(m => m.prio && m.done < m.lo && m.plan < m.lo && attended >= .67).slice(0, 2).forEach(m => {
    let best = null; ORDER.forEach(d => daySess(d).filter(s => s.type === "salle").forEach(s => s.ex.forEach(e => { const w = exMus(e)[m.k] || 0; if (w >= 1 && (!best || e.s < best.e.s)) best = {s, e}; })));
    if (best) P_.push({id:"mus-" + m.k, t:`Une série de plus sur ${best.e.n}`, why:`${m.n} : ${String(m.done).replace(".", ",")} séries faites, sous ta cible de ${m.lo} à ${m.hi}. Dans « ${best.s.name} ».`, act:{type:"sets", sid:best.s.id, k:best.e.k, d:1}}); });
  /* Une semaine plus légère : parce que tu l'as noté le matin, ou parce que tes séances le montrent (2.145) */
  const ls = loadStats(), bas = B.ready != null && !B.N.calib && B.ready <= B.N.ready - .5;
  if ((bas || B.drop.length >= 2 || ls.ratio > 1.4) && !decharge(addDays(B.mon, 7))) P_.push({id:"light", t:"Une semaine plus légère à la salle", why:`${bas ? `Forme moyenne ${f1(B.ready)} sur 5, sous ta normale (${f1(B.N.ready)}).` : B.drop.length >= 2 ? `En recul deux séances de suite : ${B.drop.slice(0, 3).join(", ")}.` : "Tu t'es entraîné bien plus que d'habitude ces 7 derniers jours."} Une série de moins partout, mêmes charges.`, act:{type:"light"}});
  if (B.ws.adj && (DB.meta.adjWeek !== mondayOf(today()) || done.kcal != null)) P_.push({id:"kcal", t:`${B.ws.adj > 0 ? "+" : "−"}${Math.abs(B.ws.adj)} kcal par jour`, why:B.ws.msg, act:{type:"kcal", v:B.ws.adj}});
  if (B.sleep != null && B.sleep < 7) P_.push({id:"sleep", t:"Vise 8 h de sommeil chaque nuit", why:`${hh(Math.round(B.sleep * 4) / 4)} en moyenne cette semaine. C'est ce qui récupère le plus, avant tout réglage d'entraînement.`, act:{type:"none"}});
  return P_.map(p => ({...p, st:done[p.id]}));
}
function bilanApply(p){
  const Y = YG(), a = p.act;
  if (a.type === "sets") { const s = S(a.sid), e = s?.ex.find(x => x.k === a.k); if (e) e.s = clamp(e.s + a.d, 1, 8); }
  if (a.type === "light") Y.light = {from:addDays(bilanMon(), 7), to:addDays(bilanMon(), 13)};
  if (a.type === "kcal") { P().kcalAdj = (num(P().kcalAdj) || 0) + a.v; DB.meta.adjWeek = mondayOf(today()); }
}
const ygLightOn = (d = today()) => { const L = YG().light; return !!L && d >= L.from && d <= L.to; };
/* La ligne du dimanche soir. Elle a sa propre case dans « Choisir les cartes » (2.145) : avant, elle suivait la carte Yagura, masquée par défaut. */
function bilanCard(){
  if (!bilanTime() || wday() !== today() || YG().bilans?.[bilanMon()]?.seen) return "";
  const B = bilanWeek(), n = B.rec.length, q = bilanProps(B).filter(p => p.act.type !== "none" && p.st == null).length; if (!B.tot && !q) return "";
  const T = [B.tot ? `${suH(B.tot)} d'entraînement` : "", n ? `${n} record${suPl(n)}` : "", q ? `${q} réglage${suPl(q)} à valider` : ""].filter(Boolean).join(", ");
  return `<button class="sm-l yg-bil" data-act="go" data-tab="jour" data-sub="bilan"><span><b>Ta semaine</b><small>${esc(T)}</small></span>${I.chev}</button>`;
}
