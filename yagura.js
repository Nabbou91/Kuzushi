/* Kuzushi · Yagura (櫓), la tour de guet.
   Chaque matin, elle lit tout ce que tu as noté (bilan du matin, séances, douleurs, pesées), le compare à TA normale
   des 4 dernières semaines, juge ton état, règle la journée et te prévient. Tu peux annuler chaque réglage, ou
   verrouiller un curseur pour qu'elle n'y touche plus.
   Repères : le ressenti réagit plus vite que les capteurs (Saw 2016) ; deux signaux concordants avant d'alléger ;
   une nuit courte abîme surtout la technique (Craven 2022) ; en récupération, on baisse le volume avant l'intensité (Bell 2023). */

const YG = () => (DB.yagura ||= {off:{}, lock:{}, log:[], seen:{}, recup:null});
const SLEEP_DEF = 7.5;
const hh = h => { const H = Math.floor(h), m = Math.round((h - H) * 60); return m ? `${H} h ${String(m).padStart(2, "0")}` : `${H} h`; };
const sleepOf = c => c?.sleepH ?? (c?.sleep ? [null, 4.5, 5.5, 6.5, 7.5, 8.5][c.sleep] : null);
const ygAvg = a => a.reduce((x, y) => x + y, 0) / a.length;
const ETATS = {
  pousse:{n:"Pousse", k:"var(--yg-pousse)"},
  tiens:{n:"Tiens", k:"var(--yg-tiens)"},
  allege:{n:"Allège", k:"var(--yg-allege)"},
  recup:{n:"Récupère", k:"var(--yg-recup)"}
};

/* ---------- Ta normale : 28 jours avant aujourd'hui ---------- */
function ygNorms(){
  const r = [], sl = [];
  for (let i = 1; i <= 28; i++) { const c = checkin(addDays(today(), -i)), x = readiness(c), h = sleepOf(c); if (x != null) r.push(x); if (h != null) sl.push(h); }
  return {ready:r.length >= 5 ? ygAvg(r) : 3.5, sleep:sl.length >= 5 ? ygAvg(sl) : SLEEP_DEF, n:r.length, calib:r.length < 5};
}
function ygReady7(){ const v = []; for (let i = 0; i < 7; i++) { const x = readiness(checkin(addDays(today(), -i))); if (x != null) v.push(x); } return v.length >= 4 ? ygAvg(v) : null; }
/* Charge des 3 derniers jours (hier et avant) contre une période de 3 jours habituelle */
function ygLoad3(){
  const m = loadsByDay(), tot = d => d ? d.salle + d.combat + d.cardio : 0, ls = loadStats();
  let s3 = 0; for (let i = 1; i <= 3; i++) s3 += tot(m[addDays(today(), -i)]);
  const ref = ls.chronic && ls.days >= 21 ? ls.chronic / 7 * 3 : null;
  return {s3, ref, ratio:ref ? s3 / ref : null};
}
/* Performances en recul : sur les gros mouvements chargés, deux séances de suite en baisse */
function ygPerfDrop(){
  if ((reprise() && blockWeek() <= 2) || blockWeek() === 7 || blockWeek() === 8) return [];
  const out = [];
  allExercises().filter(ex => !noLoad(ex) && ex.t !== "carry").forEach(ex => {
    const L = allLogs().filter(l => l.sets?.[ex.k] && dayDiff(today(), l.date) <= 28 && l.date < today()).sort((a, b) => a.date < b.date ? -1 : 1).map(l => bestOf(l, ex)).filter(Boolean);
    if (L.length >= 3) { const [a, b, c] = L.slice(-3); if (c < b * .97 && b <= a) out.push(ex.n); }
  });
  return out;
}

/* ---------- Les signaux du jour et de fond ---------- */
function ygSignals(){
  const c = checkin(), N = ygNorms(), r = readiness(c), sh = sleepOf(c), S = [], A = [];
  if (sh != null && (sh < 6.5 || sh <= N.sleep - 1)) S.push({k:"sommeil", w:sh < 5.5 ? 2 : 1, t:`Sommeil : ${hh(sh)}, ta normale est ${hh(N.sleep)}.`});
  if (r != null && (r <= 2.34 || (!N.calib && r <= N.ready - .7))) S.push({k:"forme", w:r <= 2 ? 2 : 1, t:`Forme ce matin : ${f1(r)} sur 5${N.calib ? "" : `, ta normale est ${f1(N.ready)}`}.`});
  if (c?.stress && c.stress <= 2) S.push({k:"stress", w:1, t:`Stress ${c.stress === 1 ? "énorme" : "élevé"} : il s'ajoute à la fatigue de l'entraînement.`});
  const L = ygLoad3(); if (L.ratio != null && L.ratio > 1.4) S.push({k:"charge", w:1, t:`Charge des 3 derniers jours : ${Math.round((L.ratio - 1) * 100)} % au-dessus de ton habitude.`});
  const pn = activePains().map(p => ({p, l:painLevel(p)})).sort((a, b) => b.l - a.l)[0];
  if (pn && pn.l >= 3) S.push({k:"corps", w:pn.l >= 6 ? 2 : 1, t:`Douleur ${ZONES[pn.p.zone]?.n.toLowerCase() || ""} à ${pn.l}/10${pn.p.side && pn.p.side !== "deux" ? " (" + SIDES[pn.p.side] + ")" : ""}.`});
  const r7 = ygReady7(); if (r7 != null && !N.calib && r7 <= N.ready - .5) A.push({k:"fond", t:`Forme moyenne sur 7 jours : ${f1(r7)}, ta normale est ${f1(N.ready)}.`});
  const pd = ygPerfDrop(); if (pd.length >= 2) A.push({k:"perf", t:`Charges en recul deux séances de suite : ${pd.slice(0, 3).join(", ")}.`});
  /* Montre (app iPhone avec Santé) : VFC en baisse ET pouls au repos en hausse sur 7 jours */
  const hk = typeof hkTrend === "function" ? hkTrend() : null;
  if (hk && hk.hrv7 < hk.hrvN * .92 && hk.rhr7 > hk.rhrN + 2) A.push({k:"montre", t:`Ta montre aussi : VFC ${Math.round(hk.hrv7)} ms (normale ${Math.round(hk.hrvN)}), pouls au repos ${Math.round(hk.rhr7)} (normale ${Math.round(hk.rhrN)}).`});
  return {S, A, N, r, r7, sh, L, pn, c};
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
    else if (!pts && !nA && !sig.N.calib && sig.r >= sig.N.ready + .2 && !activePains().some(p => painLevel(p) >= 3)) etat = "pousse";
    else etat = "tiens";
    const off = YG().off[today()] || {};
    if (etat === "recup" && (YG().lock.recup || off.recup)) etat = "allege";
  }
  const v = {etat, sig, pts};
  ygState.memo = {at:ygStamp(), v}; return v;
}
/* Recalcul dès que quelque chose change (empreinte légère des données du jour) */
function ygStamp(){ const c = checkin() || {}, Y = YG(); return [today(), JSON.stringify(c), Object.keys(DB.logs).length, (DB.pains || []).length, JSON.stringify(Y.off[today()] || {}), JSON.stringify(Y.lock), JSON.stringify(Y.recup), JSON.stringify(DB.week), activePains().map(p => painLevel(p)).join()].join("|"); }

const ygHard = s => s.type === "combat" && ["normal", "sparring", "open"].includes(s.mode || "normal");
const ygIntense = s => s.type === "cardio" && ["4x4", "frac", "rounds"].includes(s.proto);
function ygSleepTarget(st){ const N = st.sig.N, short = st.sig.S.some(s => s.k === "sommeil"); return Math.max(8, Math.round((N.sleep + (short ? .5 : 0)) * 2) / 2); }

/* ---------- Les décisions du jour (appliquées sauf si annulées ou verrouillées) ---------- */
function ygDecisionsBase(){
  const st = ygState(), Y = YG(), off = Y.off[today()] || {}, list = [];
  if (st.etat === "pousse") { daySess(new Date().getDay()).filter(s => s.type === "salle").forEach(s => { const pk = ygPlusPick(s.id); if (pk) list.push({id:"plus-" + s.id, type:"plus", sid:s.id, exk:pk.ex.k, t:`${s.name} : une série de plus sur ${pk.ex.n}`, why:`${pk.m.n} : ${String(pk.m.plan).replace(".", ",")} séries prévues cette semaine, sous ta cible de ${pk.m.lo} à ${pk.m.hi}. Tout est au vert : on en profite.`}); }); }
  if (!st.etat || st.etat === "tiens" || st.etat === "pousse") return list.map(d => ({...d, off:!!off[d.id], locked:!!(Y.lock[d.type] || Y.lock.salle)})).map(d => ({...d, on:!d.off && !d.locked}));
  const dow = new Date().getDay(), x = daySess(dow), why = st.sig.S.concat(st.sig.A).map(s => s.t);
  const rec = st.etat === "recup", until = Y.recup?.to;
  x.filter(s => s.type === "salle").forEach(s => list.push(rec
    ? {id:"salle-" + s.id, type:"salle", sid:s.id, t:`${s.name} : moitié des séries, charges −10 %`, why:"Plusieurs signaux au rouge : on récupère en baissant le volume, sans arrêter."}
    : {id:"salle-" + s.id, type:"salle", sid:s.id, t:`${s.name} : une série de moins par exercice, charges gardées`, why:"Fatigue du jour élevée : tu gardes ta force, tu fais moins de volume. Garde 3 reps en réserve."}));
  x.filter(ygHard).forEach(s => list.push({id:"tapis-" + s.id, type:"tapis", sid:s.id, t:`${s.name} : ${rec ? "flow ou technique, pas de rounds durs" : "technique et 2 rounds légers"}`, why:st.sig.S.some(z => z.k === "sommeil") ? "Après une nuit courte, c'est la technique qui souffre le plus, et le sparring dur est le moment le plus risqué." : "Le sparring dur est le moment où la fatigue coûte le plus cher."}));
  x.filter(ygIntense).forEach(s => list.push({id:"cardio-" + s.id, type:"cardio", sid:s.id, t:`${s.name} : 30 min en zone 2 à la place`, why:"Un effort fractionné intense creuserait la fatigue. La zone 2 entretient ton cardio sans coût."}));
  list.push({id:"sommeil", type:"sommeil", t:`Cette nuit : vise ${hh(ygSleepTarget(st))} de sommeil`, why:"Le sommeil est ce qui récupère le plus. Une deuxième nuit courte passerait la journée de demain en mode allégé."});
  if (rec && until) list.unshift({id:"recup", type:"recup", t:`Récupération jusqu'au ${fmtDate(until, {weekday:"long", day:"numeric"})}`, why:why.join(" ")});
  return list.map(d => ({...d, off:!!off[d.id], locked:!!Y.lock[d.type], why:d.why || why.join(" ")})).map(d => ({...d, on:!d.off && !d.locked}));
}
/* Compétition : affûtage automatique sur les 14 derniers jours. Volume coupé, intensité gardée, fréquence gardée
   (Bosquet 2007 : −40 à −60 % de volume sur 8 à 14 jours). Ces réglages passent avant ceux de la forme du jour. */
function ygComp(){ const c = typeof compPlan === "function" ? compPlan() : null; return c && c.days <= 14 ? c : null; }
const compMode = J => J <= 7 ? "taper" : "fatigue";
function ygCompDecisions(){
  const c = ygComp(); if (!c) return [];
  const J = c.days, x = daySess(new Date().getDay()), out = [], dj = J === 1 ? "demain" : `dans ${J} jours`;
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
  const e = ygState().etat, cm = ygComp(); setTimeout(() => toast(`Yagura ${cm ? (cm.days ? "règle ton affûtage" : "te souhaite une bonne compét") : e === "recup" ? "a lancé une récupération" : "a allégé ta journée"} : ${D.length} réglage${D.length > 1 ? "s" : ""}.`, "Voir", () => go("jour", "yagura")), 600);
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
function musPrioField(){ const on = musPrio();
  return `<div class="field"><label>Muscles prioritaires</label><div class="chips">${MUSC.map(([k, n]) => `<button class="chip" data-act="mus-prio" data-v="${k}" aria-pressed="${on.includes(k)}">${esc(n)}</button>`).join("")}</div>
    <p class="small" style="margin-top:4px">Plus de séries visées sur ceux-là, un volume d'entretien sur les autres. Yagura s'en sert pour proposer une série de plus.</p></div>`; }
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
  allLogs().filter(l => l.date >= mon && l.date <= end && l.sets).forEach(l => { const x = S(l.kind); Object.keys(l.sets).forEach(k => { const ex = x?.ex.find(e => e.k === k) || l.swap && Object.values(l.swap).find(e => e.k === k) || {k, g:catEx(k)?.g}; const n = doneSets(l, {k}).length; if (n) Object.entries(exMus(ex)).forEach(([m, w]) => add(done, m, w * n)); }); });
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
  return `<button class="card ec-last" data-act="prog-see"><span class="ec-th">${I.salle}</span><span><span class="eyebrow">Yagura</span><b>${o.upd ? "Programme revu après audit" : "Programme rééquilibré pour le grappling"}</b><small>${o.upd ? "Audit complet : chaque muscle dans sa cible, presse profonde, landmine press" : o.off.length ? `${o.off.length} muscle${o.off.length > 1 ? "s" : ""} hors de sa cible aujourd'hui` : "Séances trop longues"} · 3 séances de 5 ou 6 exercices</small></span>${I.chev}</button>`; }
function progSheet(){
  const o = progOffer(); if (!o) return;
  const A = musWeek(), B = progMus(o.plan), fr = v => String(v).replace(".", ","), tag = m => m.plan < m.lo ? "sous" : m.plan > m.hi ? "au-dessus" : "ok";
  openSheet(`<h2>Programme rééquilibré</h2>
    <p class="small">Pensé pour 3 séances de salle autour de tes entraînements de tapis : la séance lourde juste avant le repos, le haut du corps léger le jour où tu luttes aussi. Chaque muscle tombe dans sa cible, sans séance qui dépasse 6 exercices. Mêmes jours qu'aujourd'hui ; tes charges suivent l'exercice.</p>
    ${o.plan.map(x => `<div class="card" style="margin-top:10px"><b>${esc(dowsOf(x.s.id).map(d => DAYN[d]).join(", ") || "Non placée")} · ${esc(x.name)}</b>${x.s.name !== x.name ? `<span class="small" style="display:block">remplace « ${esc(x.s.name)} »</span>` : ""}
      <ul class="fs-l" style="margin-top:8px">${x.ex.map(e => `<li>${esc(e.n)} · ${e.s} × ${esc(rangeTxt(e))}${e.u === "s" ? " s" : ""}</li>`).join("")}</ul></div>`).join("")}
    <div class="card" style="margin-top:10px"><b>Séries par semaine</b><div class="kv" style="margin-top:8px">${A.map((m, i) => `<div><span>${esc(m.n)}</span><b>${fr(m.plan)} → ${fr(B[i].plan)} <small style="font-weight:500;color:${tag(B[i]) === "ok" ? "var(--green-t)" : "var(--warn)"}">${tag(B[i]) === "ok" ? "dans la cible" : tag(B[i])}</small></b></div>`).join("")}</div></div>
    <button class="btn block" style="margin-top:14px" data-act="prog-apply">Appliquer le programme</button>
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

/* ---------- Les cinq jauges ---------- */
function ygGauges(){
  const st = ygState(), g = st.sig, N = g.N, ws = weightStats(), p = P(), clampG = x => clamp(Math.round(x), 3, 97);
  const lab = (x, a) => x < a[0] ? a[1] : x < a[2] ? a[3] : x < a[4] ? a[5] : a[6];
  const out = [];
  if (g.r != null) { const x = clampG(45 + (N.ready - g.r) * 15 + Math.max(0, N.sleep - (g.sh ?? N.sleep)) * 8 + (g.L.ratio > 1 ? (g.L.ratio - 1) * 30 : 0) + (g.c?.stress ? (3 - g.c.stress) * 6 : 0));
    out.push({n:"Fatigue du jour", x, lo:30, hi:55, v:lab(x, [30, "Faible", 58, "Normale", 82, "Élevée", "Très élevée"]), c:x >= 58 ? "var(--yg-allege)" : "var(--yg-pousse)", why:[g.sh != null ? `Sommeil ${hh(g.sh)}` : null, `forme ${f1(g.r)} sur 5`, N.calib ? "ta normale se calcule encore" : `normale ${f1(N.ready)}`].filter(Boolean).join(" · ")}); }
  else out.push({n:"Fatigue du jour", x:null, lo:30, hi:55, v:"Bilan à faire", c:"var(--yg-mute)", why:"Fais ton bilan du matin : 15 secondes."});
  const pd = ygPerfDrop().length, x2 = g.r7 != null ? clampG(45 + (N.ready - g.r7) * 40 + pd * 10) : null;
  out.push({n:"Fatigue accumulée", x:x2, lo:30, hi:60, v:x2 == null ? "Pas assez de bilans" : lab(x2, [30, "Faible", 62, "Normale", 78, "Élevée", "Trop haute"]), c:x2 >= 62 ? "var(--yg-allege)" : "var(--yg-pousse)", why:x2 == null ? "Il faut 4 bilans sur 7 jours." : `Forme moyenne 7 jours : ${f1(g.r7)}${pd ? ` · ${pd} charge${pd > 1 ? "s" : ""} en recul` : " · aucune charge en recul"}`});
  const mon = mondayOf(today()), m = loadsByDay(), tot = d => d ? d.salle + d.combat + d.cardio : 0; let done = 0, plan = 0;
  for (let i = 0; i <= dayDiff(today(), mon); i++) { const d = addDays(mon, i); done += tot(m[d]); if (d < today()) plan += daySess(pd2(d)).reduce((a, s) => a + (num(s.dur) || 60) * RPE_DEF(s), 0); }
  const x3 = plan > 0 ? clampG(60 * done / plan) : null, rep = reprise() && blockWeek() <= 2;
  out.push({n:"Travail de la semaine", x:x3, lo:45, hi:75, v:x3 == null ? "Semaine qui commence" : x3 < 45 ? "En dessous" : x3 > 75 ? "Au-dessus" : "Dans le plan", c:"var(--yg-tiens)", why:x3 == null ? "Le compte démarre après ta première séance de la semaine." : `Charge faite : ${n0(done)} sur ${n0(plan)} prévue à ce jour${rep ? " · reprise : c'est voulu" : ""}`});
  const t = p.goal === "masse" ? num(p.rate) || .5 : p.goal === "seche" ? -(num(p.rate) || .5) : 0;
  const x4 = ws.d != null ? clampG(55 + (ws.d - t) * 60) : null;
  out.push({n:"Poids", x:x4, lo:40, hi:70, v:x4 == null ? "Pesées à faire" : x4 < 40 ? "Un peu court" : x4 > 70 ? "Trop rapide" : "Bon", c:x4 != null && (x4 < 40 || x4 > 70) ? "var(--yg-allege)" : "var(--yg-pousse)", why:ws.d == null ? "Pèse-toi le matin : la tendance apparaît en 2 semaines." : `${ws.d >= 0 ? "+" : "−"}${f1(Math.abs(ws.d))} kg par semaine pour ${t >= 0 ? "+" : "−"}${f1(Math.abs(t))} visé`});
  const pl = activePains().map(painLevel), mx = pl.length ? Math.max(...pl) : 0;
  out.push({n:"Corps", x:clampG(mx * 10 + 2), lo:0, hi:20, v:!pl.length ? "Rien à signaler" : `${pl.length} douleur${pl.length > 1 ? "s" : ""}`, c:mx >= 3 ? "var(--yg-allege)" : "var(--yg-pousse)", why:!pl.length ? "Aucune douleur notée." : activePains().map(p => `${ZONES[p.zone]?.n || ""} ${painLevel(p)}/10`).join(" · ")});
  return out;
}
const pd2 = d => pd(d).getDay();

/* ---------- Les curseurs ---------- */
function ygCursors(){
  const st = ygState(), Y = YG(), dow = new Date().getDay(), D = ygDecisions(), w = blockWeek(), p = P(), on = t => D.some(d => d.type === t && d.on), cp = t => D.find(d => d.type === t && d.on && d.id.startsWith("comp-"));
  const tag = (t, auto) => Y.lock[t] ? "Toi" : auto ? "Auto" : "Plan";
  const ch = reprise() && w === 1 ? "70 %" : reprise() && w === 2 ? "85 %" : w === 7 ? "−10 %" : "100 %";
  const dl = addDays(blockStart(), 42);
  return [
    {k:"salle", n:"Charges et séries", s:"Salle", v:cp("salle") ? (cp("salle").mode === "taper" ? "½ séries" : "−1 série") : on("salle") ? (st.etat === "recup" ? "½ séries, −10 %" : "−1 série") : on("plus") ? "+1 série" : ch, o:tag("salle", on("salle") || on("plus"))},
    {k:"tapis", n:"Mode du tapis", s:"Cours du jour", v:cp("tapis") ? "Rounds courts" : on("tapis") ? (st.etat === "recup" ? "Flow" : "Technique") : "Selon le plan", o:tag("tapis", on("tapis"))},
    {k:"cardio", n:"Cardio", s:"Fractionné", v:on("cardio") ? "Zone 2" : "Selon le plan", o:tag("cardio", on("cardio"))},
    {k:"sommeil", n:"Sommeil visé", s:"Cette nuit", v:st.etat ? hh(ygSleepTarget(st)) : hh(8), o:tag("sommeil", on("sommeil"))},
    {k:"kcal", n:"Calories", s:"Aujourd'hui", v:n0(kcalFor(dow)) + " kcal", o:num(p.kcalManual) ? "Toi" : "Auto", fixed:true},
    {k:"recup", n:"Récupération", s:ygRecupOn() ? "Déclenchée par Yagura" : "Décharge du bloc", v:ygRecupOn() ? "Jusqu'au " + fmtDate(Y.recup.to, {day:"numeric", month:"short"}) : (dl >= today() ? fmtDate(dl, {day:"numeric", month:"short"}) : "Faite"), o:tag("recup", ygRecupOn())}
  ];
}

/* ---------- Cohabitation : ce qui se percute dans ta semaine ---------- */
function ygConflicts(){
  const C = [], ok = [], seen = new Set();
  for (let i = 0; i < 3; i++) { const d = addDays(today(), i), dow = pd(d).getDay(), lab = i === 0 ? "Aujourd'hui" : i === 1 ? "Demain" : DAYN[dow];
    daySess(dow).filter(s => s.type === "salle").forEach(s => s.ex.forEach(ex => { const pn = painFor(ex); if (pn && !seen.has(ex.k)) { seen.add(ex.k); C.push({t:`${lab} : « ${ex.n} » (${s.name}) charge ta zone ${pn.zone.toLowerCase()}, encore à ${pn.level}/10.`, act:"open", k:s.id, l:"Voir la séance"}); } })); }
  if (ygRecupOn()) { const hardSoon = [0, 1, 2, 3, 4].some(i => { const d = addDays(today(), i); return d <= YG().recup.to && daySess(pd(d).getDay()).some(ygHard); }); if (hardSoon) C.push({t:`Récupération jusqu'au ${fmtDate(YG().recup.to, {weekday:"long", day:"numeric"})} : tes cours durs de la période passent en technique ou en flow.`}); }
  weekWarnings().forEach(w => C.push({t:w, act:"go", tab:"seances", sub:"semaine", l:"Ma semaine"}));
  const m = loadsByDay(); if ([0, 1, 2, 3, 4, 5, 6].every(i => m[addDays(today(), -i - 1)])) C.push({t:"7 jours d'affilée avec une séance : prends un vrai jour de repos."});
  const rest = ORDER.filter(isRest); if (rest.length) ok.push(`Un vrai jour de repos dans ta semaine : ${rest.map(d => DAYN[d].toLowerCase()).join(", ")}.`);
  if (!ORDER.some(d => { const n = (d + 1) % 7; return daySess(d).filter(hard).length && daySess(n).filter(hard).length && daySess(d).some(s => s.type === "salle") && daySess(n).some(s => s.type === "salle"); })) ok.push("Pas deux journées salle et tapis dur d'affilée.");
  ok.push("Calories ajustées à chaque journée selon tes séances.");
  return {C, ok};
}

/* ---------- Pour l'IA ---------- */
function ygText(){
  const st = ygState(); if (!st.etat) return "";
  const D = ygDecisions().filter(d => d.on);
  return `Yagura (surveillance de la charge) : état ${ETATS[st.etat].n}. ${st.sig.S.concat(st.sig.A).map(s => s.t).join(" ")}${D.length ? ` Réglages appliqués : ${D.map(d => d.t).join(" ; ")}.` : ""}\n`;
}

/* ============================== INTERFACE ============================== */
const ygIcon = t => ({comp:I.flame || I.ok, plus:I.salle, salle:I.salle, tapis:I.tapis, cardio:I.cardio || I.heart || I.salle, sommeil:sv('<path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/>'), recup:sv('<path d="M4 12a8 8 0 1 0 3-6.2"/><path d="M4 4v4h4"/>')})[t] || I.ok;
const ygPill = e => e ? `<span class="yg-pill" style="--k:${ETATS[e].k}">${ETATS[e].n}</span>` : "";
function ygLead(st){
  const c = ygComp();
  if (c) return c.days === 0 ? "Jour de compét. Le travail est fait : échauffe-toi, mange tôt, et fais-toi confiance." : `Compét ${c.days === 1 ? "demain" : `dans ${c.days} jours`} : affûtage. Moins de volume, même intensité, pour arriver frais.${st.etat === "allege" || st.etat === "recup" ? " Ta forme du jour est basse aussi : j'en tiens compte." : ""}`;
  const n = st.sig.S.length + st.sig.A.length;
  return !st.etat ? "Fais ton bilan du matin : je règle ta journée avec."
    : st.etat === "tiens" ? (n ? "Un signal isolé, pas assez pour changer ton plan. Suis-le tel quel." : "Rien à régler : suis ton plan tel quel.")
    : st.etat === "pousse" ? "Tout est au vert, au-dessus de ta normale. Vise le haut de tes fourchettes et donne plus au tapis."
    : st.etat === "allege" ? `${n > 1 ? "Plusieurs signaux" : "Un signal"} de fatigue aujourd'hui. Je garde tes charges et j'allège le reste.`
    : "Plusieurs signaux au rouge, et ça dure. Récupération lancée : moins de volume, sans arrêter.";
}
function ygCard(){
  const bil = bilanCard();
  const st = ygState(), D = ygDecisions().filter(d => d.on), sig = st.sig.S.concat(st.sig.A);
  /* 2.51 : une ligne compacte (la tour, ce qu'elle dit, une flèche), toute la carte ouvre la tour */
  return bil + `<section class="card yg-card">
    <button class="yg-top" data-act="go" data-tab="jour" data-sub="yagura" aria-label="Ouvrir la tour Yagura"><span class="yg-thumb"><canvas class="yg-tc"></canvas></span>
      <span class="yg-hd"><span class="yg-lab"><span>Yagura <i lang="ja">櫓</i></span>${ygPill(st.etat)}</span><span class="yg-lead">${esc(ygLead(st))}</span></span><span class="yg-chev">${I.chev}</span></button>
    ${D.length ? `<ol class="yg-list">${D.slice(0, 3).map(d => `<li><span class="yg-ic" data-t="${d.type}">${ygIcon(d.type)}</span><span>${esc(d.t)}</span></li>`).join("")}</ol>` : ""}
    ${state.ygWhy && sig.length ? `<div class="yg-why">${sig.map(s => `<span>${esc(s.t)}</span>`).join("")}</div>` : ""}
    ${sig.length ? `<button class="tbtn yg-whyb" data-act="yg-why">${state.ygWhy ? "Masquer" : "Pourquoi ?"}</button>` : ""}
  </section>`;
}
function renderYagura(){
  const st = ygState(), D = ygDecisions(), G = ygGauges(), K = ygCursors(), {C, ok} = ygConflicts(), Y = YG(), N = st.sig.N;
  view().innerHTML = `<div class="yg-page">
    <div class="yg-hero"><canvas id="ygHero" aria-hidden="true"></canvas>
      <button class="back yg-back" data-act="go" data-tab="jour">${I.back}Aujourd'hui</button>
      <div class="yg-title"><span class="yg-seal" aria-hidden="true">櫓</span><div><h1>Yagura</h1><p>La tour de guet de ta semaine</p></div>${ygPill(st.etat)}</div></div>
    <div class="yg-body">
      <p class="yg-lead">${esc(ygLead(st))}</p>
      ${!st.etat ? `<button class="btn block" data-act="go" data-tab="jour">Faire mon bilan du matin</button>` : ""}
      <section><h2>Ce que j'ai réglé aujourd'hui</h2>
        ${D.length ? D.map(d => `<div class="yg-dec${d.on ? "" : " off"}"><div class="yg-dh"><b>${esc(d.t)}</b>${d.locked ? `<span class="yg-tag">Verrouillé</span>` : `<button class="yg-btn" data-act="yg-off" data-v="${d.id}">${d.off ? "Rétablir" : "Annuler"}</button>`}</div><p>${esc(d.why)}</p></div>`).join("")
          : `<div class="yg-dec"><p>${st.etat ? (st.etat === "pousse" ? "Rien à alléger. Feu vert pour pousser." : "Rien à changer aujourd'hui.") : "Rien tant que ton bilan du matin n'est pas fait."}</p></div>`}
      </section>
      <section><div class="yg-h2row"><h2>Comment tu vas</h2><span class="yg-leg"><i></i>ta normale</span></div>
        <div class="yg-panel">${G.map(g => `<div class="yg-g"><div class="yg-gh"><span>${g.n}</span><b style="color:${g.c}">${esc(g.v)}</b></div><div class="yg-bar"><i style="left:${g.lo}%;width:${g.hi - g.lo}%"></i>${g.x != null ? `<b style="left:${g.x}%;background:${g.c}"></b>` : ""}</div><span class="yg-gw">${esc(g.why)}</span></div>`).join("")}</div>
        ${N.calib ? `<p class="yg-note">Yagura apprend ta normale : encore ${Math.max(1, 5 - N.n)} bilan${5 - N.n > 1 ? "s" : ""} du matin, et elle comparera tes chiffres aux tiens plutôt qu'à une moyenne.</p>` : ""}
      </section>
      <section><h2>Tes muscles cette semaine</h2>
        <div class="yg-panel yg-bodyp">${ygBody(musWeek())}<p class="yg-bl"><span><i class="z0"></i>pas encore</span><span><i class="z1"></i>en cours</span><span><i class="z2"></i>cible atteinte</span></p></div>
        ${progOffer() ? `<button class="yg-btn solid" data-act="prog-see">Voir le programme rééquilibré</button>` : P().progBak && dayDiff(today(), P().progBak.at) <= 30 ? `<p class="yg-note">Programme rééquilibré le ${esc(fmtDate(P().progBak.at, {day:"numeric", month:"long"}))}. <button class="linkbtn" data-act="prog-undo">Revenir à l'ancien</button></p>` : ""}
        <details class="yg-more"><summary>${I.chev}Le détail, muscle par muscle</summary><div class="yg-h2row" style="margin-top:10px"><span></span><span class="yg-leg"><i class="yg-legt"></i>ta cible</span></div>
        <div class="yg-panel">${musWeek().map(m => { const top = Math.max(m.hi * 1.3, m.plan, m.done, 1), pc = v => Math.min(100, v / top * 100), st = m.plan < m.lo ? ["Sous la cible", "var(--yg-allege)"] : m.plan > m.hi ? ["Au-dessus", "var(--yg-tiens)"] : ["Dans la cible", "var(--yg-pousse)"];
          return `<div class="yg-g"><div class="yg-gh"><span>${esc(m.n)}${m.prio ? "" : ` <small class="yg-sec">entretien</small>`}</span><b style="color:${st[1]}">${st[0]}</b></div><div class="yg-bar yg-mb"><i style="left:${pc(m.lo)}%;width:${pc(m.hi) - pc(m.lo)}%"></i><u style="width:${pc(m.plan)}%"></u><b style="left:${pc(m.done)}%;background:${st[1]}"></b></div><span class="yg-gw">${String(m.done).replace(".", ",")} faites sur ${String(m.plan).replace(".", ",")} prévues cette semaine · cible ${m.lo} à ${m.hi}</span></div>`; }).join("")}</div>
        <p class="yg-note">Une série compte pour 1 sur le muscle qui travaille le plus, ½ sur ceux qui aident ; les exercices explosifs ne comptent pas. La barre claire montre ce qui est prévu, le point ce qui est fait. Quand tout est au vert, Yagura ajoute une série là où un muscle prioritaire est sous sa cible. <button class="linkbtn" data-act="go" data-tab="profil" data-sub="moi">Choisir mes priorités</button></p>
        </details>
      </section>
      <section><h2>Cohabitation</h2>
        ${C.map(c => `<div class="yg-conf"><p>${I.warn}<span>${esc(c.t)}</span></p>${c.act ? `<button class="yg-btn solid" data-act="${c.act}"${c.k ? ` data-k="${c.k}"` : ""}${c.tab ? ` data-tab="${c.tab}" data-sub="${c.sub}"` : ""}>${esc(c.l)}</button>` : ""}</div>`).join("")}
        <ul class="yg-ok">${ok.map(t => `<li>${I.check}<span>${esc(t)}</span></li>`).join("")}</ul>
      </section>
      <button class="yg-btn solid" style="align-self:stretch" data-act="go" data-tab="jour" data-sub="bilan">Bilan de la semaine</button>
      <details class="yg-more yg-sec2"><summary>${I.chev}Ce que Yagura règle, et le verrouiller</summary>
        <div class="yg-panel">${K.map(k => `<button class="yg-k" ${k.fixed ? `data-act="tab" data-tab="nutrition"` : `data-act="yg-lock" data-v="${k.k}"`}><span><b>${esc(k.n)}</b><small>${esc(k.s)}</small></span><strong>${esc(k.v)}</strong><em data-o="${k.o}">${k.o}</em></button>`).join("")}</div>
        <p class="yg-note">Touche un curseur pour le verrouiller : Yagura n'y touchera plus. Touche-le encore pour le lui rendre.</p>
      </details>
      <details class="yg-more yg-sec2"><summary>${I.chev}Journal de la tour</summary>
        ${Y.log.length ? `<ol class="yg-log">${Y.log.slice(0, 14).map(l => `<li><span>${esc(fmtDate(l.d, {weekday:"short", day:"numeric", month:"short"}))} · ${esc(l.at)}</span><p>${esc(l.t)}</p></li>`).join("")}</ol>` : `<p class="yg-note">Chaque réglage de Yagura s'écrira ici, avec sa raison.</p>`}
      </details>
    </div></div>`;
}

/* Silhouette face et dos : chaque zone prend la couleur de son muscle (fait cette semaine / cible) */
const YG_BODY = {
  base:[
    // tête, cou, mains, bas des jambes, tronc (commun aux deux vues)
    '<ellipse cx="60" cy="17" rx="11.5" ry="14"/>',
    '<path d="M52 30h16l1 10H51z"/>',
    '<path d="M47 76h26l1 34q-14 8-28 0z"/>',
    '<path d="M44 110q16 9 32 0l3 18q-19 8-38 0z"/>',
    '<ellipse cx="17" cy="150" rx="5" ry="7"/><ellipse cx="103" cy="150" rx="5" ry="7"/>',
    '<path d="M41 206q6 3 13 0l-1 44q-5 4-11 0z"/><path d="M66 206q7 3 13 0l-2 44q-5 4-11 0z"/>',
    '<path d="M42 251h11l1 6H39zM67 251h11l2 6H66z"/>'
  ],
  front:{
    cou:['<path d="M51 34q9 6 18 0l4 8H47z"/>'],
    epaules:['<path d="M47 42q-12 0-18 8q-3 6-1 13l11-4q2-10 8-17z"/>','<path d="M73 42q12 0 18 8q3 6 1 13l-11-4q-2-10-8-17z"/>'],
    pecs:['<path d="M59 44H48q-7 7-9 16q2 12 9 14q7 2 11-2z"/>','<path d="M61 44h11q7 7 9 16q-2 12-9 14q-7 2-11-2z"/>'],
    biceps:['<path d="M28 65l11-4q1 14-3 26l-10 2q-1-12 2-24z"/>','<path d="M92 65l-11-4q-1 14 3 26l10 2q1-12-2-24z"/>','<path d="M26 91l10-2q0 22-11 52l-7-2q1-26 8-48z"/>','<path d="M94 91l-10-2q0 22 11 52l7-2q-1-26-8-48z"/>'],
    cuisses:['<path d="M42 129q8 4 15 4q-1 6-3 12q-1 14 0 27q0 18-1 33h-12q-5-30 1-76z"/>','<path d="M78 129q-8 4-15 4q1 6 3 12q1 14 0 27q0 18 1 33h12q5-30-1-76z"/>'],
    adduct:['<path d="M57 133q3 1 3 1v38q-2.5-1-6-1q-1-13 0-26q2-6 3-12z"/>','<path d="M63 133q-3 1-3 1v38q2.5-1 6-1q1-13 0-26q-2-6-3-12z"/>']
  },
  back:{
    cou:['<path d="M52 33h16l10 10q-6 8-18 22q-12-14-18-22z"/>'],
    epaules:['<path d="M42 43q-9 1-13 7q-3 6-1 13l11-4q0-9 3-16z"/>','<path d="M78 43q9 1 13 7q3 6 1 13l-11-4q0-9-3-16z"/>'],
    dos:['<path d="M42 45q8 9 18 22v12H48q-6-14-8-20q0-8 2-14z"/>','<path d="M78 45q-8 9-18 22v12h12q6-14 8-20q0-8-2-14z"/>'],
    triceps:['<path d="M28 65l11-4q1 14-3 26l-10 2q-1-12 2-24z"/>','<path d="M92 65l-11-4q-1 14 3 26l10 2q1-12-2-24z"/>'],
    fessiers:['<path d="M59 113q-9 0-16 3l-1 12q2 8 9 9q6 0 8-5z"/>','<path d="M61 113q9 0 16 3l1 12q-2 8-9 9q-6 0-8-5z"/>'],
    ischios:['<path d="M42 132q4 6 10 6q5 0 7-3q0 40-5 70h-12q-5-35 0-73z"/>','<path d="M78 132q-4 6-10 6q-5 0-7-3q0 40 5 70h12q5-35 0-73z"/>']
  },
  backBase:['<path d="M26 91l10-2q0 22-11 52l-7-2q1-26 8-48z"/><path d="M94 91l-10-2q0 22 11 52l7-2q-1-26-8-48z"/>','<path d="M48 79h24l2 31q-14 7-28 0z"/>']
};
function ygBodyFill(m){
  if (!m || m.done <= 0) return {f:"var(--yg-bodyz)", o:1};
  if (m.done >= m.lo) return {f:"var(--yg-pousse)", o:1};
  return {f:"var(--yg-tiens)", o:+(.35 + .65 * m.done / m.lo).toFixed(2)};
}
function ygBody(mus){
  const M = Object.fromEntries(mus.map(m => [m.k, m])), base = YG_BODY.base.join("");
  const zones = side => Object.entries(YG_BODY[side]).map(([k, ps]) => { const c = ygBodyFill(M[k]); return `<g fill="${c.f}" fill-opacity="${c.o}" data-m="${k}">${ps.join("")}</g>`; }).join("");
  const fig = (side, x) => `<g transform="translate(${x} 0)"><g class="yg-bb">${base}${side === "back" ? YG_BODY.backBase.join("") : ""}</g><g class="yg-bz">${zones(side)}</g></g>`;
  return `<svg class="yg-fig" viewBox="0 0 260 274" role="img" aria-label="Muscles travaillés cette semaine, de face et de dos">${fig("front", 8)}${fig("back", 132)}<text x="68" y="272" text-anchor="middle">Face</text><text x="192" y="272" text-anchor="middle">Dos</text></svg>`;
}

/* La tour, en vignette (image fixe) et en tête de son écran (animée). */
function ygShot(){
  if (ygShot.c) return ygShot.c;
  const W = 390, H = 844, d = 2, cv = document.createElement("canvas"); cv.width = W * d; cv.height = H * d;
  const s = stage(cv, W, H); s.d = d; s.ctx.setTransform(d, 0, 0, d, 0, 0); const sc = TOUR; sc.init(s); sc.draw(s, 8, .05); sc.draw(s, 8.05, .05);
  return (ygShot.c = {cv, geo:sc.geo(W, H)});
}
function ygThumbs(){
  const L = [...document.querySelectorAll("canvas.yg-tc:not([data-p])")]; if (!L.length) return;
  setTimeout(() => L.forEach(cv => { if (!document.contains(cv)) return; const sh = ygShot(), {k, gx, wy} = sh.geo, d = 2, tw = cv.clientWidth || 76, th = cv.clientHeight || 88, ch = 425 * k, cw = ch * tw / th;
    cv.width = tw * d; cv.height = th * d; cv.getContext("2d").drawImage(sh.cv, (gx - cw / 2) * d, (wy - 405 * k) * d, cw * d, ch * d, 0, 0, tw * d, th * d); cv.dataset.p = 1; }), 30);
}
function ygHero(){
  const ph = $("#ygHero"), R = ygHero;
  if (!ph) { if (typeof BGX !== "undefined") BGX.hold = false; return; }
  const box = ph.parentElement, W = box.clientWidth, H = box.clientHeight;
  if (R.cv && R.W === W && R.H === H) { ph.replaceWith(R.cv); }
  else { const d = Math.min(2, devicePixelRatio || 1); ph.width = W * d; ph.height = H * d; const s = stage(ph, W, H); s.d = d; s.ctx.setTransform(d, 0, 0, d, 0, 0); TOUR.init(s); Object.assign(R, {cv:ph, s, W, H, t:6}); }
  if (typeof BGX !== "undefined") BGX.hold = true;
  if (R.alive) return; R.alive = true; let last = 0;
  const loop = now => { if (!document.contains(R.cv)) { R.alive = false; if (typeof BGX !== "undefined") BGX.hold = false; return; } requestAnimationFrame(loop);
    if (document.hidden || now - last < 32) return; const dt = last ? Math.min(.08, (now - last) / 1000) : .03; last = now; R.t += dt;
    if (calmBg()) { if (!R.still) { TOUR.draw(R.s, 12, 0); R.still = true; } return; } TOUR.draw(R.s, R.t, dt); };
  requestAnimationFrame(loop);
}
function ygAfter(){ document.body.dataset.yg = state.tab === "jour" && state.sub === "yagura" ? "1" : ""; ygThumbs(); ygHero(); ygNotify(); }

/* ============================== BILAN DU DIMANCHE ==============================
   Chaque dimanche à partir de 16 h (et jusqu'au lundi midi), Yagura résume la semaine et propose les réglages de la suivante.
   Chaque proposition s'accepte ou se refuse ; ce qui est accepté s'applique au programme et s'écrit dans le journal. */
const bilanMon = () => { const d = new Date(), dow = d.getDay(); return dow === 0 ? mondayOf(today()) : dow === 1 ? mondayOf(addDays(today(), -1)) : mondayOf(today()); };
const bilanTime = () => { const d = new Date(), dow = d.getDay(), h = d.getHours(); return (dow === 0 && h >= 16) || (dow === 1 && h < 14); };
function bilanWeek(mon = bilanMon()){
  const days = Array.from({length:7}, (_, i) => addDays(mon, i)), sun = days[6], m = loadsByDay(), tot = d => d ? d.salle + d.combat + d.cardio : 0;
  const plan = {salle:[0, 0], combat:[0, 0], cardio:[0, 0]};
  days.forEach(d => { if (d > today()) return; daySess(pd(d).getDay()).forEach(s => { if (!plan[s.type]) return; plan[s.type][1]++; if (sessDone(s, d)) plan[s.type][0]++; }); });
  const load = days.reduce((a, d) => a + tot(m[d]), 0), prev = [1, 2, 3].map(k => Array.from({length:7}, (_, i) => tot(m[addDays(mon, i - 7 * k)])).reduce((a, b) => a + b, 0)).filter(v => v > 0);
  const prevAvg = prev.length ? prev.reduce((a, b) => a + b, 0) / prev.length : null;
  const rd = days.map(d => readiness(checkin(d))).filter(v => v != null), sl = days.map(d => sleepOf(checkin(d))).filter(v => v != null);
  const avg = a => a.length ? a.reduce((x, y) => x + y, 0) / a.length : null;
  /* Records de la semaine et charges en recul */
  const rec = [], seen = new Set(), wk = allLogs().filter(l => l.date >= mon && l.date <= sun && l.sets);
  wk.forEach(l => { const x = S(l.kind); Object.keys(l.sets).forEach(k => { if (seen.has(k)) return; const ex = x?.ex.find(e => e.k === k) || {k, ...(catEx(k) || {})}; if (!ex.n || noLoad(ex)) return; seen.add(k);
    const now = Math.max(...wk.map(z => bestOf(z, ex))), before = Math.max(0, ...allLogs().filter(z => z.date < mon && z.sets?.[k]).map(z => bestOf(z, ex)));
    if (before && now > before * 1.005) rec.push(ex.n); }); });
  const N = ygNorms(), ws = weightStats(), mus = musWeek(mon);
  return {mon, sun, plan, load, prevAvg, ready:avg(rd), sleep:avg(sl), N, rec, drop:ygPerfDrop(), ws, mus, pains:activePains().map(p => `${ZONES[p.zone]?.n || ""} ${painLevel(p)}/10`)};
}
/* Les propositions pour la semaine suivante */
function bilanProps(B = bilanWeek()){
  const P_ = [], Y = YG(), done = (Y.bilans || {})[B.mon]?.acc || {};
  const attended = B.plan.salle[1] ? B.plan.salle[0] / B.plan.salle[1] : 1;
  /* Trop de séances de salle manquées : les muscles sous la cible viennent de là, pas du programme. On ne touche à rien. */
  if (B.plan.salle[1] && attended < .67) P_.push({id:"assid", t:"Même programme, et toutes les séances", why:`${B.plan.salle[0]} séance${B.plan.salle[0] > 1 ? "s" : ""} de salle sur ${B.plan.salle[1]} prévue${B.plan.salle[1] > 1 ? "s" : ""}. Les muscles sous la cible le sont surtout à cause des séances manquées : avant d'ajouter des séries, fais celles qui sont prévues.`, act:{type:"none"}});
  B.mus.filter(m => m.prio && m.done < m.lo && m.plan < m.lo && attended >= .67).slice(0, 2).forEach(m => {
    let best = null; ORDER.forEach(d => daySess(d).filter(s => s.type === "salle").forEach(s => s.ex.forEach(e => { const w = exMus(e)[m.k] || 0; if (w >= 1 && (!best || e.s < best.e.s)) best = {s, e}; })));
    if (best) P_.push({id:"mus-" + m.k, t:`+1 série sur ${best.e.n} (${best.s.name})`, why:`${m.n} : ${String(m.done).replace(".", ",")} séries faites, sous ta cible de ${m.lo} à ${m.hi}.`, act:{type:"sets", sid:best.s.id, k:best.e.k, d:1}}); });
  if (B.ready != null && !B.N.calib && B.ready <= B.N.ready - .5 && blockWeek(addDays(B.mon, 7)) !== 7) P_.push({id:"light", t:"Semaine prochaine plus légère : une série de moins partout à la salle", why:`Forme moyenne ${f1(B.ready)} sur 5, sous ta normale (${f1(B.N.ready)}). Tu gardes tes charges.`, act:{type:"light"}});
  const ew = typeof eatWeek === "function" ? eatWeek() : {less:0, n:0};
  if (B.ws.adj && ew.less >= 3) P_.push({id:"plan", t:"Tiens ta journée en assiettes cette semaine", why:`Tu as mangé moins que prévu ${ew.less} jours sur ${ew.n}. Avant d'ajouter des calories, mange ce qui est prévu une semaine entière. La collation de 17 h et le shake aident.`, act:{type:"none"}});
  else if (B.ws.adj && (DB.meta.adjWeek !== mondayOf(today()) || done.kcal != null)) P_.push({id:"kcal", t:`${B.ws.adj > 0 ? "+" : "−"}${Math.abs(B.ws.adj)} kcal par jour`, why:B.ws.msg, act:{type:"kcal", v:B.ws.adj}});
  if (B.sleep != null && B.sleep < 7) P_.push({id:"sleep", t:"Vise 8 h de sommeil chaque nuit", why:`${hh(B.sleep)} en moyenne cette semaine. C'est ce qui récupère le plus, avant tout réglage d'entraînement.`, act:{type:"none"}});
  return P_.map(p => ({...p, st:done[p.id]}));
}
function bilanApply(p){
  const Y = YG(), a = p.act;
  if (a.type === "sets") { const s = S(a.sid), e = s?.ex.find(x => x.k === a.k); if (e) e.s = clamp(e.s + a.d, 1, 8); }
  if (a.type === "light") Y.light = {from:addDays(bilanMon(), 7), to:addDays(bilanMon(), 13)};
  if (a.type === "kcal") { P().kcalAdj = (num(P().kcalAdj) || 0) + a.v; DB.meta.adjWeek = mondayOf(today()); }
}
const ygLightOn = (d = today()) => { const L = YG().light; return !!L && d >= L.from && d <= L.to; };
function bilanCard(){
  if (!bilanTime() || wday() !== today()) return "";
  const B = YG().bilans?.[bilanMon()]; if (B?.seen) return "";
  return `<button class="card yg-bil" data-act="go" data-tab="jour" data-sub="bilan"><span class="yg-seal sm" aria-hidden="true">櫓</span><span><b>Le bilan de ta semaine est prêt</b><small>Ce qui a marché, ce qui coince, et les réglages proposés pour la semaine prochaine.</small></span>${I.chev}</button>`;
}
function renderBilan(){
  const B = bilanWeek(), Pp = bilanProps(B), Y = YG(); (Y.bilans ||= {})[B.mon] = {...(Y.bilans[B.mon] || {}), seen:true}; persist();
  const pct = (a, b) => b ? `${a}/${b}` : "–", dl = B.prevAvg ? Math.round((B.load / B.prevAvg - 1) * 100) : null;
  const line = (k, v, s) => `<div class="yg-kv"><span>${k}</span><b>${v}</b>${s ? `<small>${s}</small>` : ""}</div>`;
  view().innerHTML = `<div class="yg-page yg-pb"><div class="yg-body">
    <button class="back yg-back2" data-act="go" data-tab="jour">${I.back}Aujourd'hui</button>
    <div class="yg-title2"><span class="yg-seal" aria-hidden="true">櫓</span><div><h1>Bilan de la semaine</h1><p>${esc(fmtDate(B.mon, {day:"numeric", month:"long"}))} au ${esc(fmtDate(B.sun, {day:"numeric", month:"long"}))}</p></div></div>
    <section><h2>Ce que tu as fait</h2><div class="yg-panel">
      ${line("Salle", pct(...B.plan.salle), "séances faites sur prévues")}${line("Tapis", pct(...B.plan.combat))}${line("Cardio", pct(...B.plan.cardio))}
      ${line("Charge", n0(B.load) + " UA", dl == null ? "première semaine de comparaison" : `${dl >= 0 ? "+" : "−"}${Math.abs(dl)} % par rapport aux 3 semaines d'avant`)}
    </div></section>
    <section><h2>Comment tu as tenu</h2><div class="yg-panel">
      ${line("Forme moyenne", B.ready != null ? f1(B.ready) + " sur 5" : "–", B.N.calib ? "ta normale se calcule encore" : `ta normale : ${f1(B.N.ready)}`)}
      ${line("Sommeil moyen", B.sleep != null ? hh(B.sleep) : "–")}
      ${line("Poids", B.ws.d == null ? "–" : Math.abs(B.ws.d) < .05 ? "stable" : `${B.ws.d >= 0 ? "+" : "−"}${f1(Math.abs(B.ws.d))} kg`, B.ws.d != null ? "sur la semaine, en moyenne" : "pèse-toi le matin")}
      ${line("Douleurs", B.pains.length ? esc(B.pains.join(" · ")) : "aucune")}
      ${typeof eatWeek === "function" && eatWeek().n ? line("Repas", `${eatWeek().n - eatWeek().less - eatWeek().more} jours comme prévu`, `${eatWeek().less} en dessous · ${eatWeek().more} au-dessus`) : ""}
      ${typeof measDue === "function" && measDue() ? line("Mensurations", "à prendre", "une fois par mois, dans Corps") : ""}
    </div></section>
    <section><h2>Tes progrès</h2><div class="yg-panel">
      ${line("Records", B.rec.length ? esc(B.rec.slice(0, 4).join(", ")) : "aucun cette semaine")}
      ${B.drop.length ? line("En recul", esc(B.drop.slice(0, 3).join(", ")), "deux séances de suite") : ""}
      ${line("Muscles sous la cible", esc(B.mus.filter(m => m.prio && m.done < m.lo).map(m => m.n).join(", ") || "aucun"))}
    </div></section>
    <section><h2>Pour la semaine prochaine</h2>
      ${Pp.length ? Pp.map(p => `<div class="yg-dec${p.st === false ? " off" : ""}"><div class="yg-dh"><b>${esc(p.t)}</b>${p.id === "assid" ? "" : p.st == null ? `<span class="yg-two"><button class="yg-btn" data-act="bil-no" data-v="${p.id}">Non</button><button class="yg-btn solid sm" data-act="bil-ok" data-v="${p.id}">Oui</button></span>` : `<span class="yg-tag">${p.st ? "Appliqué" : "Refusé"}</span>`}</div><p>${esc(p.why)}</p></div>`).join("")
        : `<div class="yg-dec"><p>Rien à régler pour la semaine prochaine. Continue.</p></div>`}
    </section>
    <p class="yg-note" style="text-align:center">Tes réponses s'écrivent dans le journal de la tour.</p>
  </div></div>`;
}
