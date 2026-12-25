/* Kuzushi · ce que la vraie app iPhone ajoute (coque Capacitor). Rien ne s'active dans le navigateur ou l'app web :
   chaque fonction vérifie NATIVE et l'outil natif avant d'agir, et échoue en silence.
   - Vibrations à chaque série, fin de repos, séance finie (depuis la 2.140, l'app web aussi)
   - Barre d'état claire ou sombre selon la scène
   - Sauvegarde automatique chaque jour dans Fichiers → Sur mon iPhone → Tako (10 dernières)
   - Export par la feuille de partage d'iOS
   - Rappel du bilan du matin (notifications locales, sautées les jours où le bilan est fait)
   - Santé / Apple Watch : sommeil de la nuit pour le bilan, pesée importée et enregistrée, VFC et pouls au repos pour Yagura */

/* ---------- Le petit coup sous le doigt ---------- */
const HAP = {set:["impact", "MEDIUM"], done:["impact", "HEAVY"], bell:["notification", "WARNING"], finish:["notification", "SUCCESS"], soft:["impact", "LIGHT"], chime:["selection"], tap:["selection"], tick:["selection"], warn:["impact", "HEAVY"]};
/* 2.140 : dans l'app web aussi. Android sait vibrer ; l'iPhone (iOS 18 et plus récent) n'offre qu'un détour : basculer un
   interrupteur caché donne le petit coup du système. Sans effet ailleurs, et jamais bloquant.
   Les durées sont en millisecondes, une sur deux est une pause. */
const HAPW = {set:[16], done:[16, 90, 16], bell:[40, 90, 40], finish:[20, 90, 20, 90, 45], soft:[10], chime:[8], tap:[8], tick:[8], warn:[30, 60, 30]};
const hapCan = () => NATIVE || matchMedia("(pointer:coarse)").matches && (!!navigator.vibrate || "switch" in HTMLInputElement.prototype);
function hapIos(){
  try { const l = document.createElement("label"), i = document.createElement("input"); l.style.display = "none"; l.setAttribute("aria-hidden", "true"); i.type = "checkbox"; i.setAttribute("switch", "");
    ["click", "input", "change"].forEach(t => l.addEventListener(t, e => e.stopPropagation())); l.append(i); document.head.append(l); l.click(); l.remove(); } catch {}
}
function hap(k){
  if (P().vib === false) return;
  if (NATIVE) { const H = CP("Haptics"), h = HAP[k]; if (!H || !h) return; try { (h[0] === "impact" ? H.impact({style:h[1]}) : h[0] === "notification" ? H.notification({type:h[1]}) : H.selectionChanged()).catch(() => {}); } catch {} return; }
  const w = HAPW[k]; if (!w || !hapCan() || navigator.userActivation && !navigator.userActivation.hasBeenActive) return;
  if (navigator.vibrate) { try { navigator.vibrate(w); } catch {} return; }
  let t = 0; w.forEach((ms, i) => { if (i % 2 === 0) { if (t) setTimeout(hapIos, t); else hapIos(); } t += ms; });
}
Object.keys(SFX).forEach(k => { const f = SFX[k]; SFX[k] = (...a) => { hap(k); return f(...a); }; });

/* ---------- Barre d'état ---------- */
function nStatus(){
  const S_ = NATIVE && CP("StatusBar"); if (!S_) return;
  const b = document.body, dark = document.body.dataset.yg === "1" || b.classList.contains("bg-dark") || (!b.classList.contains("bg-light") && matchMedia("(prefers-color-scheme: dark)").matches);
  if (nStatus.dark === dark) return; nStatus.dark = dark; S_.setStyle({style:dark ? "DARK" : "LIGHT"}).catch(() => {});
}

/* ---------- Sauvegarde automatique dans Fichiers ---------- */
const backupJson = () => JSON.stringify({app:"kuzushi", at:new Date().toISOString(), ...DB}, null, 1);
async function nBackup(force){
  const F = NATIVE && CP("Filesystem"); if (!F) return false;
  if (!force && DB.meta.autoBackup === today()) return true;
  try {
    await F.writeFile({path:`Tako/sauvegarde-${today()}.json`, data:backupJson(), directory:"DOCUMENTS", encoding:"utf8", recursive:true});
    const L = (await F.readdir({path:"Tako", directory:"DOCUMENTS"})).files.map(f => f.name || f).filter(n => /^sauvegarde-\d{4}-\d{2}-\d{2}\.json$/.test(n)).sort();
    for (const n of L.slice(0, Math.max(0, L.length - 10))) await F.deleteFile({path:"Tako/" + n, directory:"DOCUMENTS"}).catch(() => {});
    DB.meta.autoBackup = today(); DB.meta.lastBackup = Date.now(); persist(); return true;
  } catch { return false; }
}
/* Export manuel : feuille de partage d'iOS (Fichiers, AirDrop, Messages…) */
async function nExport(){
  const F = CP("Filesystem"), Sh = CP("Share"); if (!F || !Sh) return false;
  try { const r = await F.writeFile({path:`kuzushi-sauvegarde-${today()}.json`, data:backupJson(), directory:"CACHE", encoding:"utf8"});
    await Sh.share({title:"Sauvegarde Tako", files:[r.uri]}); DB.meta.lastBackup = Date.now(); persist(); render(); return true; } catch { return true; }
}

/* Un gros fichier (sauvegarde complète) : écrit par morceaux de 3 Mo, pour ne jamais tout charger en mémoire */
async function nExportBlob(blob, name){
  const F = CP("Filesystem"), Sh = CP("Share"); if (!F || !Sh) return false;
  const b64 = b => new Promise((ok, ko) => { const r = new FileReader(); r.onload = () => ok(String(r.result).split(",")[1] || ""); r.onerror = ko; r.readAsDataURL(b); });
  try { await F.writeFile({path:name, data:"", directory:"CACHE"}); const N = 3 * 1024 * 1024;
    for (let i = 0; i < blob.size; i += N) await F.appendFile({path:name, data:await b64(blob.slice(i, i + N)), directory:"CACHE"});
    const {uri} = await F.getUri({path:name, directory:"CACHE"}); try { await Sh.share({title:"Sauvegarde complète Tako", files:[uri]}); } catch {} return true; } catch { return false; }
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
    out.push({id:REMIND_IDS[i], title:"Bilan du matin", body:"Sommeil et forme : 2 taps. Yagura règle ta journée avec.", schedule:{at, allowWhileIdle:true}, extra:{go:"jour"}}); }
  if (out.length) L.schedule({notifications:out}).catch(() => {});
}
/* Tous les rappels sont replanifiés ensemble : au réveil de l'app, après le bilan du matin, après un réglage. */
async function nRemind(){ await nRemindAM(); await nPlan(); }

/* ---------- Notifications au bon moment, avec des boutons ----------
   Collation 2 h avant le cours, « Cours fait ? » après le cours, « Mangé comme prévu ? » le soir, bilan du dimanche.
   Un bouton enregistre sans ouvrir l'app : iOS garde la réponse et Tako l'écrit au prochain réveil. */
const NIDS = {col:111, mat:121, eat:131, bil:141, rev:151};
const NDEF = {nRev:"", nCol:1, nMat:1, nEat:1, nBil:1, nClassEnd:"21:30", nEatAt:"22:30"};
const nOpt = k => P()[k] ?? NDEF[k];
const atOf = (d, hm, plus = 0) => { const [h, m] = String(hm).split(":").map(Number), x = pd(d); x.setHours(h, m + plus, 0, 0); return x; };
async function nTypes(){
  const L = NATIVE && CP("LocalNotifications"); if (!L || nTypes.done) return; nTypes.done = true;
  const note = {id:"note", title:"Ajouter une note", input:true, inputButtonTitle:"Enregistrer", inputPlaceholder:"Ce qui a marché, ce qui a coincé"};
  try {
    await L.registerActionTypes({types:[
      {id:"kz-mat", actions:[{id:"habit", title:"Comme d'hab"}, {id:"skip", title:"Pas allé", destructive:true}, note]},
      {id:"kz-goal", actions:[{id:"g-ok", title:"Objectif réussi"}, {id:"g-try", title:"Tenté, pas réussi"}, {id:"g-no", title:"Pas eu l'occasion"}, {id:"skip", title:"Pas allé", destructive:true}, note]},
      {id:"kz-eat", actions:[{id:"less", title:"Moins"}, {id:"ok", title:"Comme prévu"}, {id:"more", title:"Plus"}]}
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
  if (x.kind === "eat") { const v = {less:-1, ok:0, more:1}[id]; if (v != null) { (P().eat ||= {})[x.date] = v; persist(); render(); } return; }
  if (x.kind === "mat") {
    const sids = (x.sids || []).filter(S);
    if (id === "skip") { (P().matSkip ||= {})[x.date] = true; persist(); render(); return; }
    matHabit(x.date, sids);
    if (id === "note" && a.inputValue) { const l = getLog(x.date, sids[0]); if (l) { l.notes = (l.notes ? l.notes + "\n" : "") + a.inputValue.trim(); putLog(l); } }
    if (id.startsWith("g-") && typeof goalResult === "function") goalResult(x.date, id.slice(2));
    render();
  }
}
async function nPlan(){
  const L = NATIVE && CP("LocalNotifications"); if (!L) return; await nTypes();
  const ids = []; Object.values(NIDS).forEach(b => { for (let i = 0; i < 7; i++) ids.push(b + i); });
  try { await L.cancel({notifications:ids.map(id => ({id}))}); } catch {}
  const now = new Date(), out = [], add = (n, at) => { if (at > now) out.push({...n, schedule:{at, allowWhileIdle:true}}); };
  for (let i = 0; i < 7; i++) {
    const d = addDays(today(), i), dow = pd(d).getDay(), mat = daySess(dow).filter(s => s.type === "combat");
    if (mat.length && nOpt("nCol") && typeof mealPlan === "function") { const col = mealPlan(dow).M.find(m => m.id === "col"), g = typeof goalFor === "function" ? goalFor(d) : null;
      add({id:NIDS.col + i, title:"Collation, 2 h avant le cours", body:col.it.map(z => qtyTxt(z.k, z.q).replace(" (cru)", "")).join(", ") + "." + (g ? ` Ce soir, ton objectif : ${g.t}.` : ""), extra:{go:"nutrition"}}, atOf(d, colAt())); }
    if (mat.length && nOpt("nMat") && !mat.every(s => getLog(d, s.id))) { const g = typeof goalFor === "function" ? goalFor(d) : null;
      add({id:NIDS.mat + i, title:`${mat.map(s => s.name).join(" + ")} : cours fait ?`, body:g ? `Ton objectif : ${g.t}. Réussi, tenté, ou pas eu l'occasion ?` : "« Comme d'hab » note le cours sans ouvrir l'app. Appuie longuement pour les choix.", actionTypeId:g ? "kz-goal" : "kz-mat", extra:{kind:"mat", date:d, sids:mat.map(s => s.id), go:"seances", sub:mat[0].id}}, atOf(d, nOpt("nClassEnd"), 15)); }
    if (nOpt("nEat") && (P().eat || {})[d] == null) add({id:NIDS.eat + i, title:"Repas du jour", body:"Tu as mangé comme prévu ? Appuie longuement pour répondre.", actionTypeId:"kz-eat", extra:{kind:"eat", date:d, go:"nutrition"}}, atOf(d, nOpt("nEatAt")));
    if (nOpt("nRev") && typeof revQueue === "function") { const n = Math.min(REV_MAX, revQueue(d).length);
      if (n) add({id:NIDS.rev + i, title:"Révision du jour", body:`${n} fiche${n > 1 ? "s" : ""} à revoir, environ ${Math.max(2, Math.round(n * .8))} min.`, extra:{go:"ecole", sub:"revision"}}, atOf(d, nOpt("nRev"))); }
    if (dow === 0 && nOpt("nBil") && !YG().bilans?.[mondayOf(d)]?.seen) add({id:NIDS.bil, title:"Le bilan de ta semaine est prêt", body:"Ce qui a marché, ce qui coince, et les réglages proposés pour la semaine prochaine.", extra:{go:"jour", sub:"bilan"}}, atOf(d, "17:00"));
  }
  if (out.length) L.schedule({notifications:out}).catch(() => {});
}
function nNotifCard(){
  const p = P(), on = k => nOpt(k) ? "1" : "0", yn = [["1", "Oui"], ["0", "Non"]];
  return `<div class="card nset">
    <div class="field"><label>Bilan du matin</label>${seg("pf-remind", p.remind || "", [["","Non"],["07:30","7 h 30"],["08:30","8 h 30"],["09:30","9 h 30"]])}</div>
    <div class="field"><label>Collation à ${hmTxt(colAt())}, les jours de cours</label>${seg("pf-nCol", on("nCol"), yn)}</div>
    <div class="field"><label>« Cours fait ? » après le cours</label>${seg("pf-nMat", on("nMat"), yn)}
      <p class="small" style="margin:6px 0 4px">Fin de tes cours : la notification arrive 15 minutes après.</p>${seg("pf-nClassEnd", nOpt("nClassEnd"), CLS_END)}</div>
    <div class="field"><label>« Mangé comme prévu ? » le soir</label>${seg("pf-nEat", on("nEat"), yn)}${nOpt("nEat") ? `<div style="margin-top:6px">${seg("pf-nEatAt", nOpt("nEatAt"), [["21:00","21 h"],["21:45","21 h 45"],["22:30","22 h 30"]])}</div>` : ""}</div>
    <div class="field"><label>Révision du jour (fiches des vidéos)</label>${seg("pf-nRev", nOpt("nRev"), [["","Non"],["12:30","12 h 30"],["18:30","18 h 30"],["21:30","21 h 30"]])}</div>
    <div class="field"><label>Bilan du dimanche à 17 h</label>${seg("pf-nBil", on("nBil"), yn)}</div>
    <p class="small" style="margin:0">Pour répondre sans ouvrir l'app, appuie longuement sur la notification : les boutons apparaissent.</p></div>`;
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
/* Pour Yagura : VFC et pouls au repos sur 7 jours, comparés aux 4 semaines d'avant */
function hkTrend(){
  const D = DB.health?.d; if (!D) return null;
  const pick = (k, a, b) => { const v = []; for (let i = a; i < b; i++) { const x = D[addDays(today(), -i)]?.[k]; if (x) v.push(x); } return v.length ? v.reduce((p, q) => p + q, 0) / v.length : null; };
  const n = Object.keys(D).length, r = {hrv7:pick("hrv", 0, 7), hrvN:pick("hrv", 7, 35), rhr7:pick("rhr", 0, 7), rhrN:pick("rhr", 7, 35)};
  return n >= 14 && r.hrv7 && r.hrvN && r.rhr7 && r.rhrN ? r : null;
}

/* ---------- Réglages de l'app iPhone (Profil) ---------- */
function nProfileCard(){
  if (!NATIVE) return "";
  const p = P(), H = DB.health || {}, last = H.d?.[today()] || {}, hasH = !!CP("Health"), hasF = !!CP("Filesystem");
  return `<section class="sec"><h2>App iPhone</h2><div class="card">
    ${nShellOld() ? `<div class="note" style="margin:0 0 12px"><b>Mise à jour à faire.</b> Le son des vidéos en mode silencieux demande la version 1.3 de l'app. En attendant, le bouton « Paysage » d'une fiche fait pivoter l'écran d'étude.<button class="btn sm block" style="margin-top:10px" data-act="n-update">Comment faire</button></div>` : `<p class="small" style="margin:0 0 10px">Son en mode silencieux et paysage : prêts.</p>`}
    ${!hasH ? "" : `<div class="field"><label>Santé et Apple Watch</label>${H.on ? `<p class="small" style="margin:0 0 8px">Connecté. Tako lit ton sommeil, ta pesée, ta VFC et ton pouls au repos, et enregistre tes pesées dans Santé.${last.sl ? ` Cette nuit : ${hh(last.sl)}.` : ""}</p><button class="btn sm sec" data-act="hk-sync">Mettre à jour maintenant</button>` : `<p class="small" style="margin:0 0 8px">Ta montre remplit ton bilan du matin (sommeil) et ta pesée, et aide Yagura à repérer la fatigue.</p><button class="btn sm" data-act="hk-connect">Connecter Santé</button>`}</div>`}
    <div class="field"><label>Notifications</label><button class="btn sm sec block" data-act="go" data-tab="profil" data-sub="rappels">Régler les rappels</button></div>
    ${!hasF ? "" : `<div class="field"><label>Sauvegarde automatique</label><p class="small" style="margin:0 0 8px">Chaque jour, dans Fichiers → Sur mon iPhone → Tako (les 10 dernières).${DB.meta.autoBackup ? ` Dernière : ${esc(fmtDate(DB.meta.autoBackup, {weekday:"long", day:"numeric", month:"long"}))}.` : ""}</p><button class="btn sm sec" data-act="nbackup">Sauvegarder maintenant</button></div>`}
    ${hasH && hasF ? "" : `<p class="small" style="margin:0">Santé, vibrations et sauvegarde dans Fichiers arrivent avec la version 1.2 de l'app, à installer avec AltStore depuis ton PC.</p>`}
  </div></section>`;
}

/* ---------- Orientation ----------
   Portrait partout, sauf sur la page d'une fiche avec sa vidéo : tourner l'iPhone y met la vidéo et la fiche côte à côte,
   et le bouton « Paysage » y force le paysage même si la rotation est verrouillée (comme le plein écran de YouTube).
   Il faut l'app 1.3 (plugin d'orientation) ; sans elle, l'app le dit et explique comment la mettre à jour. */
function nOrient(){
  const O = NATIVE && CP("ScreenOrientation"), b = document.body; b.classList.toggle("can-rotate", !!O);
  /* Sans le plugin (app iPhone plus ancienne, ou Safari) : paysage dessiné par l'app. L'écran d'étude pivote d'un quart de tour,
     on tourne le téléphone vers la gauche. Rien ne change si l'iPhone est déjà tenu en paysage. */
  if (!O) { const st = b.classList.contains("studying"); b.classList.add("can-fake"); b.classList.toggle("vs-fake", st && typeof VS === "object" && !!VS.land); b.classList.toggle("rot-l", b.classList.contains("vs-fake") && VS.landDir < 0); b.classList.toggle("vs-land", b.classList.contains("vs-fake")); if (typeof vsWide === "function") vsWide(); return; }
  const st = b.classList.contains("studying"), want = st && typeof VS === "object" && VS.land ? "landscape" : st && VS.forceP ? "portrait" : st ? "any" : "portrait";
  b.classList.toggle("vs-land", want === "landscape");
  if (typeof vsWide === "function") setTimeout(vsWide, 350);
  if (nOrient.cur === want) return; nOrient.cur = want;
  (want === "any" ? O.unlock() : O.lock({orientation:want})).catch(() => { nOrient.cur = null; });
}
/* ---------- Mise à jour de l'app iPhone ----------
   Le son des vidéos en mode silencieux et le paysage viennent avec l'app 1.3. Une app plus ancienne (sans le plugin
   d'orientation) le voit et le dit, avec la marche à suivre. */
const IPA_URL = "https://github.com/Nabbou91/Kuzushi/releases/tag/ios";
const nShellOld = () => NATIVE && !CP("ScreenOrientation");
function nUpdateSheet(){
  openSheet(`<h2>Mettre à jour l'app iPhone</h2><p class="small">Le son des vidéos en mode silencieux et la vraie rotation de l'iPhone viennent avec la version 1.3 de l'app. C'est une mise à jour : tes données restent.</p>
    <ol class="ca-steps"><li><b>Télécharge Tako.ipa</b><span>Sur l'iPhone, ouvre la page ci-dessous et touche « Tako.ipa » (ou « Tako-sans-sante.ipa » si c'est celui que tu avais installé).</span></li>
      <li><b>Installe-le avec AltStore</b><span>Fichiers › Téléchargements : touche le fichier, puis Partager › AltStore. Avec AltStore « classique », garde ton ordinateur allumé avec AltServer, sur le même wifi. (Depuis l'ordinateur : AltServer › Sideload .ipa.)</span></li>
      <li><b>Rouvre Tako</b><span>Profil › App iPhone indique alors « Son en mode silencieux et paysage : prêts ».</span></li></ol>
    <a class="btn block" style="margin-top:12px" href="${IPA_URL}" target="_blank" rel="noopener">Ouvrir la page de téléchargement</a>`);
}

/* ---------- Cycle de vie ---------- */
function nAfter(){ if (!NATIVE) return; nStatus(); nOrient(); }
function nWake(){ if (!NATIVE) return; nBackup(); nRemind(); hkSync(); }
if (NATIVE) {
  nOrient(); /* portrait dès le lancement, avant même le premier écran */
  document.addEventListener("visibilitychange", () => { if (!document.hidden) nWake(); });
  setTimeout(nWake, 1500);
}
