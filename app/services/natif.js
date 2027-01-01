/* Tako · services/natif.js
   Ce que seule l'app native sait faire : rappels, Santé, orientation. */
"use strict";
/* Fin du repos en vraie notification iOS : elle sonne écran verrouillé, et la musique continue. */
function nAsk(){ const L = CP("LocalNotifications"); if (!L || nAsk.done) return; nAsk.done = true; L.checkPermissions().then(p => p.display === "granted" ? null : L.requestPermissions()).catch(() => {}); }
function nCancel(){ CP("LocalNotifications")?.cancel({notifications:[{id:7}]}).catch(() => {}); }
function nRest(sec, {next, label}){ const L = CP("LocalNotifications"); if (!L) return; nAsk();
  const body = next ? `Exercice suivant : ${label}` : `C'est reparti${label ? " : " + label : ""}.`;
  L.cancel({notifications:[{id:7}]}).catch(() => {}).then(() => L.schedule({notifications:[{id:7, title:"Fin du repos", body, schedule:{at:new Date(Date.now() + Math.max(1, sec) * 1000), allowWhileIdle:true}}]})).catch(() => {}); }

/* ---------- Barre d'état ---------- */
function nStatus(){
  const S_ = NATIVE && CP("StatusBar"); if (!S_) return;
  const b = document.body, dark = b.classList.contains("bg-dark") || (!b.classList.contains("bg-light") && themeNuit());
  if (nStatus.dark === dark) return; nStatus.dark = dark; S_.setStyle({style:dark ? "DARK" : "LIGHT"}).catch(() => {});
}

/* ---------- Rappel du bilan du matin ---------- */
const REMIND_IDS = [101, 102, 103, 104, 105, 106, 107];
async function nRemindAM(){
  const L = NATIVE && CP("LocalNotifications"); if (!L) return;
  try { await L.cancel({notifications:REMIND_IDS.map(id => ({id}))}); } catch {}
  const t = P().remind; if (!t) return;
  const [h, m] = t.split(":").map(Number), out = [];
  for (let i = 0; i < 7; i++) { const d = addDays(today(), i), at = pd(d); at.setHours(h, m, 0, 0);
    if (at <= new Date() || (i === 0 && ckDone(checkin()))) continue;
    out.push({id:REMIND_IDS[i], title:"Bilan du matin", body:"Sommeil et forme : 2 taps. Tako règle ta journée avec.", schedule:{at, allowWhileIdle:true}, extra:{go:"jour"}}); }
  if (out.length) L.schedule({notifications:out}).catch(() => {});
}
/* Tous les rappels sont replanifiés ensemble : au réveil de l'app, après le bilan du matin, après un réglage. */
async function nRemind(){ await nRemindAM(); await nPlan(); }

/* ---------- Notifications au bon moment, avec des boutons ----------
   Collation 2 h avant le cours, « Cours fait ? » après le cours, bilan du dimanche.
   Un bouton enregistre sans ouvrir l'app : iOS garde la réponse et Tako l'écrit au prochain réveil. */
const NIDS = {col:111, mat:121, eat:131, bil:141, rev:151}; /* eat : retirée en 2.147, le numéro reste pour annuler celles déjà posées */
const NDEF = {nRev:"", nCol:1, nMat:1, nBil:1, nClassEnd:"21:30"};
const nOpt = k => P()[k] ?? NDEF[k];
const atOf = (d, hm, plus = 0) => { const [h, m] = String(hm).split(":").map(Number), x = pd(d); x.setHours(h, m + plus, 0, 0); return x; };
async function nTypes(){
  const L = NATIVE && CP("LocalNotifications"); if (!L || nTypes.done) return; nTypes.done = true;
  const note = {id:"note", title:"Ajouter une note", input:true, inputButtonTitle:"Enregistrer", inputPlaceholder:"Ce qui a marché, ce qui a coincé"};
  try {
    await L.registerActionTypes({types:[
      {id:"kz-mat", actions:[{id:"habit", title:"Comme d'hab"}, {id:"skip", title:"Pas allé", destructive:true}, note]}
    ]});
    await L.addListener("localNotificationActionPerformed", a => { try { nAction(a); } catch (e) { console.warn(e); } });
  } catch {}
}
/* Le cours est noté « comme d'habitude » : durée prévue, rounds et intensité de tes dernières séances de ce cours. */
function matHabit(date, sids){
  sids.forEach(sid => { const s = S(sid); if (!s || getLog(date, sid)) return;
    const prev = allLogs().filter(l => l.kind === sid && l.rpe).sort((a, b) => a.date < b.date ? 1 : -1).slice(0, 5), med = a => a.length ? a.slice().sort((x, y) => x - y)[Math.floor(a.length / 2)] : null;
    putLog({kind:sid, date, minutes:med(prev.map(l => num(l.minutes)).filter(Boolean)) ?? s.dur ?? 90, rounds:med(prev.map(l => num(l.rounds)).filter(x => x != null)) ?? (s.mode === "technique" ? 2 : 4), rpe:med(prev.map(l => num(l.rpe))) ?? 7, auto:true}); });
}
function nAction(a){
  const x = a.notification?.extra || {}, id = a.actionId;
  if (id === "tap") { if (x.go) { state.day = null; go(x.go, x.sub || null); } return; }
  if (x.kind === "mat") {
    const sids = (x.sids || []).filter(S);
    if (id === "skip") { (P().matSkip ||= {})[x.date] = true; persist(); render(); return; }
    matHabit(x.date, sids);
    if (id === "note" && a.inputValue) { const l = getLog(x.date, sids[0]); if (l) { l.notes = (l.notes ? l.notes + "\n" : "") + a.inputValue.trim(); putLog(l); } }
    render();
  }
}
async function nPlan(){
  const L = NATIVE && CP("LocalNotifications"); if (!L) return; await nTypes();
  const ids = []; Object.values(NIDS).forEach(b => { for (let i = 0; i < 7; i++) ids.push(b + i); });
  try { await L.cancel({notifications:ids.map(id => ({id}))}); } catch {}
  const now = new Date(), out = [], add = (n, at) => { if (at > now) out.push({...n, schedule:{at, allowWhileIdle:true}}); };
  for (let i = 0; i < 7; i++) {
    const d = addDays(today(), i), dow = pd(d).getDay(), mat = sessOn(d).filter(s => s.type === "combat");
    if (mat.length && nOpt("nCol")) add({id:NIDS.col + i, title:"Collation, 2 h avant le cours", body:"Une banane, 4 dattes et un yaourt, ou du pain et du miel.", extra:{go:"nutrition"}}, atOf(d, colAt()));
    if (mat.length && nOpt("nMat") && !mat.every(s => getLog(d, s.id))) add({id:NIDS.mat + i, title:`${mat.map(s => s.name).join(" + ")} : cours fait ?`, body:"« Comme d'hab » note le cours sans ouvrir l'app. Appuie longuement pour les choix.", actionTypeId:"kz-mat", extra:{kind:"mat", date:d, sids:mat.map(s => s.id), go:"seances", sub:mat[0].id}}, atOf(d, nOpt("nClassEnd"), 15));
    if (nOpt("nRev") && typeof revQueue === "function") { const n = Math.min(REV_MAX, revQueue(d).length);
      if (n) add({id:NIDS.rev + i, title:"Révision du jour", body:`${n} fiche${n > 1 ? "s" : ""} à revoir, environ ${Math.max(2, Math.round(n * .8))} min.`, extra:{go:"ecole", sub:"revision"}}, atOf(d, nOpt("nRev"))); }
    if (dow === 0 && nOpt("nBil") && !YG().bilans?.[mondayOf(d)]?.seen) add({id:NIDS.bil, title:"Le bilan de ta semaine est prêt", body:"Ce qui a marché, ce qui coince, et les réglages proposés pour la semaine prochaine.", extra:{go:"jour", sub:"bilan"}}, atOf(d, "17:00"));
  }
  if (out.length) L.schedule({notifications:out}).catch(() => {});
}

/* ---------- Santé et Apple Watch ---------- */
const HK = () => NATIVE && CP("Health");
const HKR = ["sleep", "weight", "restingHeartRate", "heartRateVariability"];
async function hkConnect(){
  const H = HK(); if (!H) return false;
  try { const a = await H.isAvailable(); if (a && a.available === false) { toast("Santé n'est pas disponible sur cet appareil."); return false; }
    await H.requestAuthorization({read:HKR, write:["weight"]}); DB.health = {...(DB.health || {}), on:true}; persist(); await hkSync(true); render(); toast("Santé connecté."); return true;
  } catch { toast("Santé n'a pas pu être connecté. Vérifie Réglages → Santé → Accès aux données → Tako. Si Tako n'y est pas, c'est l'app « sans Santé » qui est installée : installe Tako.ipa par-dessus."); return false; }
}
const hkRead = (dataType, days) => HK().readSamples({dataType, startDate:new Date(Date.now() - days * 864e5).toISOString(), endDate:new Date().toISOString(), limit:2000}).then(r => r.samples || []).catch(() => []);
const dayOf = iso => { const d = new Date(iso); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
async function hkSync(force){
  const H = HK(); if (!H || !DB.health?.on) return;
  if (!force && Date.now() - (DB.health.at || 0) < 30 * 6e4) return;
  const Hd = DB.health, D = (Hd.d ||= {}), put = (d, k, v) => { (D[d] ||= {})[k] = v; };
  const [sl, w, rhr, hrv] = await Promise.all([hkRead("sleep", 3), hkRead("weight", 30), hkRead("restingHeartRate", 35), hkRead("heartRateVariability", 35)]);
  /* Sommeil : minutes endormies (hors « au lit » et éveils) entre 18 h la veille et 14 h, rattachées au jour du réveil */
  const asleep = s => !/inbed|in_bed|awake/i.test(String(s.sleepState || s.state || ""));
  const byWake = {}; sl.filter(asleep).forEach(s => { const e = new Date(s.endDate), d = dayOf(e.getHours() < 14 ? e : new Date(e.getTime() + 864e5)); byWake[d] = (byWake[d] || 0) + (num(s.value) || (new Date(s.endDate) - new Date(s.startDate)) / 6e4); });
  Object.entries(byWake).forEach(([d, min]) => { if (min > 60) put(d, "sl", Math.round(min / 6) / 10); });
  w.forEach(s => put(dayOf(s.startDate), "w", Math.round(num(s.value) * 10) / 10));
  const avgBy = (arr, k) => { const g = {}; arr.forEach(s => { const d = dayOf(s.startDate); (g[d] ||= []).push(num(s.value)); }); Object.entries(g).forEach(([d, v]) => put(d, k, Math.round(v.reduce((a, b) => a + b, 0) / v.length))); };
  avgBy(rhr, "rhr"); avgBy(hrv, "hrv");
  Hd.at = Date.now();
  /* Report dans l'app : sommeil de la nuit dans le bilan, pesée du jour */
  const t = today(), td = D[t] || {};
  if (td.sl && !(checkin() || {}).sleepH) { const c = DB.checkins[t] = {...(DB.checkins[t] || {})}; c.sleepH = clamp(Math.round(td.sl * 2) / 2, 5, 9); c.sleepSrc = "montre"; c.sleepReal = td.sl; }
  if (td.w && P().weights?.[t] == null) { P().weights = {...(P().weights || {}), [t]:td.w}; Hd.wImp = t; toast(`Pesée importée de Santé : ${f1(td.w)} kg.`); }
  ygState.memo = null; persist(); if (state.tab === "jour" || state.tab === "progres") render();
}
function hkSaveWeight(w){ const H = HK(); if (!H || !DB.health?.on) return; H.saveSample({dataType:"weight", value:w}).catch(() => {}); }
/* ---------- Mise à jour de l'app iPhone ----------
   Le son des vidéos en mode silencieux et le paysage viennent avec l'app 1.3. Une app plus ancienne (sans le plugin
   d'orientation) le voit et le dit, avec la marche à suivre. */
const IPA_URL = "https://github.com/Nabbou91/Kuzushi/releases/tag/ios";
const nShellOld = () => NATIVE && !CP("ScreenOrientation");

/* ---------- Cycle de vie ---------- */
function nAfter(){ if (NATIVE) nStatus(); }
function nWake(){ if (!NATIVE) return; nBackup(); nRemind(); hkSync(); }
quand("dessine", nAfter, 50);
