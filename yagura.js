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
  if ((P().reprise && blockWeek() <= 2) || blockWeek() === 7 || blockWeek() === 8) return [];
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
function ygDecisions(){
  const st = ygState(), Y = YG(), off = Y.off[today()] || {}, list = [];
  if (!st.etat || st.etat === "tiens" || st.etat === "pousse") return list;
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
const ygOn = id => ygDecisions().some(d => d.id === id && d.on);
/* Effets sur les séances, aujourd'hui seulement */
/* Une séance non prévue aujourd'hui mais faite quand même suit le même réglage. */
function ygExtra(sid, type){ const st = ygState(), Y = YG(), s = S(sid); if (!s || !["allege", "recup"].includes(st.etat) || Y.lock[type] || (Y.off[today()] || {})[type + "-" + sid]) return null;
  if (type === "salle" && s.type === "salle") return {id:"salle-" + sid, type, sid, t:`${s.name} : ${st.etat === "recup" ? "moitié des séries, charges −10 %" : "une série de moins par exercice, charges gardées"}`, why:"Fatigue du jour élevée : moins de volume, même force.", on:true};
  if (type === "tapis" && ygHard(s)) return {id:"tapis-" + sid, type, sid, t:`${s.name} : ${st.etat === "recup" ? "flow ou technique, pas de rounds durs" : "technique et 2 rounds légers"}`, why:"Le sparring dur est le moment où la fatigue coûte le plus cher.", on:true};
  return null; }
function ygGym(sid){ if (wday() !== today()) return null; const D = ygDecisions(), d = D.find(z => z.sid === sid && z.type === "salle"); if (d ? !d.on : !ygExtra(sid, "salle")) return null; return ygState().etat === "recup" ? "recup" : "fatigue"; }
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
  Y.seen = {[today()]:sig}; ygLog(`${D.map(d => d.t).join(" · ")}. Pourquoi : ${ygState().sig.S.concat(ygState().sig.A).map(s => s.t).join(" ")}`); persist();
  const e = ygState().etat; setTimeout(() => toast(`Yagura ${e === "recup" ? "a lancé une récupération" : "a allégé ta journée"} : ${D.length} réglage${D.length > 1 ? "s" : ""}.`, "Voir", () => go("jour", "yagura")), 600);
}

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
  const x3 = plan > 0 ? clampG(60 * done / plan) : null, rep = P().reprise && blockWeek() <= 2;
  out.push({n:"Stimulus", x:x3, lo:45, hi:75, v:x3 == null ? "Semaine qui commence" : x3 < 45 ? "En dessous" : x3 > 75 ? "Au-dessus" : "Dans le plan", c:"var(--yg-tiens)", why:x3 == null ? "Le compte démarre après ta première séance de la semaine." : `${n0(done)} UA faites sur ${n0(plan)} prévues à ce jour${rep ? " · reprise : c'est voulu" : ""}`});
  const t = p.goal === "masse" ? num(p.rate) || .5 : p.goal === "seche" ? -(num(p.rate) || .5) : 0;
  const x4 = ws.d != null ? clampG(55 + (ws.d - t) * 60) : null;
  out.push({n:"Carburant", x:x4, lo:40, hi:70, v:x4 == null ? "Pesées à faire" : x4 < 40 ? "Un peu court" : x4 > 70 ? "Trop rapide" : "Bon", c:x4 != null && (x4 < 40 || x4 > 70) ? "var(--yg-allege)" : "var(--yg-pousse)", why:ws.d == null ? "Pèse-toi le matin : la tendance apparaît en 2 semaines." : `${ws.d >= 0 ? "+" : "−"}${f1(Math.abs(ws.d))} kg par semaine pour ${t >= 0 ? "+" : "−"}${f1(Math.abs(t))} visé`});
  const pl = activePains().map(painLevel), mx = pl.length ? Math.max(...pl) : 0;
  out.push({n:"Corps", x:clampG(mx * 10 + 2), lo:0, hi:20, v:!pl.length ? "Rien à signaler" : `${pl.length} douleur${pl.length > 1 ? "s" : ""}`, c:mx >= 3 ? "var(--yg-allege)" : "var(--yg-pousse)", why:!pl.length ? "Aucune douleur notée." : activePains().map(p => `${ZONES[p.zone]?.n || ""} ${painLevel(p)}/10`).join(" · ")});
  return out;
}
const pd2 = d => pd(d).getDay();

/* ---------- Les curseurs ---------- */
function ygCursors(){
  const st = ygState(), Y = YG(), dow = new Date().getDay(), D = ygDecisions(), w = blockWeek(), p = P(), on = t => D.some(d => d.type === t && d.on);
  const tag = (t, auto) => Y.lock[t] ? "Toi" : auto ? "Auto" : "Plan";
  const ch = p.reprise && w === 1 ? "70 %" : p.reprise && w === 2 ? "85 %" : w === 7 ? "−10 %" : "100 %";
  const dl = addDays(blockStart(), 42);
  return [
    {k:"salle", n:"Charges et séries", s:"Salle", v:on("salle") ? (st.etat === "recup" ? "½ séries, −10 %" : "−1 série") : ch, o:tag("salle", on("salle"))},
    {k:"tapis", n:"Mode du tapis", s:"Cours du jour", v:on("tapis") ? (st.etat === "recup" ? "Flow" : "Technique") : "Selon le plan", o:tag("tapis", on("tapis"))},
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
const ygIcon = t => ({salle:I.salle, tapis:I.tapis, cardio:I.cardio || I.heart || I.salle, sommeil:sv('<path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/>'), recup:sv('<path d="M4 12a8 8 0 1 0 3-6.2"/><path d="M4 4v4h4"/>')})[t] || I.ok;
const ygPill = e => e ? `<span class="yg-pill" style="--k:${ETATS[e].k}">${ETATS[e].n}</span>` : "";
function ygLead(st){
  const n = st.sig.S.length + st.sig.A.length;
  return !st.etat ? "Fais ton bilan du matin : je règle ta journée avec."
    : st.etat === "tiens" ? (n ? "Un signal isolé, pas assez pour changer ton plan. Suis-le tel quel." : "Rien à régler : suis ton plan tel quel.")
    : st.etat === "pousse" ? "Tout est au vert, au-dessus de ta normale. Vise le haut de tes fourchettes et donne plus au tapis."
    : st.etat === "allege" ? `${n > 1 ? "Plusieurs signaux" : "Un signal"} de fatigue aujourd'hui. Je garde tes charges et j'allège le reste.`
    : "Plusieurs signaux au rouge, et ça dure. Récupération lancée : moins de volume, sans arrêter.";
}
function ygCard(){
  const st = ygState(), D = ygDecisions().filter(d => d.on), sig = st.sig.S.concat(st.sig.A);
  return `<section class="card yg-card">
    <div class="yg-top"><button class="yg-thumb" data-act="go" data-tab="jour" data-sub="yagura" aria-label="Ouvrir Yagura"><canvas class="yg-tc"></canvas></button>
      <div class="yg-hd"><div class="yg-lab"><span>Yagura <i lang="ja">櫓</i></span>${ygPill(st.etat)}</div><p>${esc(ygLead(st))}</p></div></div>
    ${D.length ? `<ol class="yg-list">${D.slice(0, 3).map(d => `<li><span class="yg-ic" data-t="${d.type}">${ygIcon(d.type)}</span><span>${esc(d.t)}</span></li>`).join("")}</ol>` : ""}
    ${state.ygWhy && sig.length ? `<div class="yg-why">${sig.map(s => `<span>${esc(s.t)}</span>`).join("")}</div>` : ""}
    <div class="yg-foot">${sig.length ? `<button class="linkbtn" data-act="yg-why">${state.ygWhy ? "Masquer" : "Pourquoi ?"}</button>` : "<span></span>"}<button class="linkbtn yg-open" data-act="go" data-tab="jour" data-sub="yagura">Ouvrir la tour${I.chev}</button></div>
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
      <section><div class="yg-h2row"><h2>Les cinq jauges</h2><span class="yg-leg"><i></i>ta normale</span></div>
        <div class="yg-panel">${G.map(g => `<div class="yg-g"><div class="yg-gh"><span>${g.n}</span><b style="color:${g.c}">${esc(g.v)}</b></div><div class="yg-bar"><i style="left:${g.lo}%;width:${g.hi - g.lo}%"></i>${g.x != null ? `<b style="left:${g.x}%;background:${g.c}"></b>` : ""}</div><span class="yg-gw">${esc(g.why)}</span></div>`).join("")}</div>
        ${N.calib ? `<p class="yg-note">Yagura apprend ta normale : encore ${Math.max(1, 5 - N.n)} bilan${5 - N.n > 1 ? "s" : ""} du matin, et elle comparera tes chiffres aux tiens plutôt qu'à une moyenne.</p>` : ""}
      </section>
      <section><h2>Les curseurs</h2>
        <div class="yg-panel">${K.map(k => `<button class="yg-k" ${k.fixed ? `data-act="tab" data-tab="nutrition"` : `data-act="yg-lock" data-v="${k.k}"`}><span><b>${esc(k.n)}</b><small>${esc(k.s)}</small></span><strong>${esc(k.v)}</strong><em data-o="${k.o}">${k.o}</em></button>`).join("")}</div>
        <p class="yg-note">Touche un curseur pour le verrouiller : Yagura n'y touchera plus. Touche-le encore pour le lui rendre.</p>
      </section>
      <section><h2>Cohabitation</h2>
        ${C.map(c => `<div class="yg-conf"><p>${I.warn}<span>${esc(c.t)}</span></p>${c.act ? `<button class="yg-btn solid" data-act="${c.act}"${c.k ? ` data-k="${c.k}"` : ""}${c.tab ? ` data-tab="${c.tab}" data-sub="${c.sub}"` : ""}>${esc(c.l)}</button>` : ""}</div>`).join("")}
        <ul class="yg-ok">${ok.map(t => `<li>${I.check}<span>${esc(t)}</span></li>`).join("")}</ul>
      </section>
      <section><h2>Journal de la tour</h2>
        ${Y.log.length ? `<ol class="yg-log">${Y.log.slice(0, 14).map(l => `<li><span>${esc(fmtDate(l.d, {weekday:"short", day:"numeric", month:"short"}))} · ${esc(l.at)}</span><p>${esc(l.t)}</p></li>`).join("")}</ol>` : `<p class="yg-note">Chaque réglage de Yagura s'écrira ici, avec sa raison.</p>`}
      </section>
    </div></div>`;
}

/* La tour, en vignette (image fixe) et en tête de son écran (animée). */
function ygShot(){
  if (ygShot.c) return ygShot.c;
  const W = 390, H = 844, d = 2, cv = document.createElement("canvas"); cv.width = W * d; cv.height = H * d;
  const s = stage(cv, W, H); s.d = d; s.ctx.setTransform(d, 0, 0, d, 0, 0); const sc = SCENES.yagura; sc.init(s); sc.draw(s, 8, .05); sc.draw(s, 8.05, .05);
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
  else { const d = Math.min(2, devicePixelRatio || 1); ph.width = W * d; ph.height = H * d; const s = stage(ph, W, H); s.d = d; s.ctx.setTransform(d, 0, 0, d, 0, 0); SCENES.yagura.init(s); Object.assign(R, {cv:ph, s, W, H, t:6}); }
  if (typeof BGX !== "undefined") BGX.hold = true;
  if (R.alive) return; R.alive = true; let last = 0;
  const loop = now => { if (!document.contains(R.cv)) { R.alive = false; if (typeof BGX !== "undefined") BGX.hold = false; return; } requestAnimationFrame(loop);
    if (document.hidden || now - last < 32) return; const dt = last ? Math.min(.08, (now - last) / 1000) : .03; last = now; R.t += dt;
    if (calmBg()) { if (!R.still) { SCENES.yagura.draw(R.s, 12, 0); R.still = true; } return; } SCENES.yagura.draw(R.s, R.t, dt); };
  requestAnimationFrame(loop);
}
function ygAfter(){ document.body.dataset.yg = state.tab === "jour" && state.sub === "yagura" ? "1" : ""; ygThumbs(); ygHero(); ygNotify(); }
