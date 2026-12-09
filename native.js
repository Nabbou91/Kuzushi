/* Kuzushi · ce que la vraie app iPhone ajoute (coque Capacitor). Rien ne s'active dans le navigateur ou l'app web :
   chaque fonction vérifie NATIVE et l'outil natif avant d'agir, et échoue en silence.
   - Vibrations à chaque série, fin de repos, séance finie
   - Barre d'état claire ou sombre selon la scène
   - Sauvegarde automatique chaque jour dans Fichiers → Sur mon iPhone → Kuzushi (10 dernières)
   - Export par la feuille de partage d'iOS
   - Rappel du bilan du matin (notifications locales, sautées les jours où le bilan est fait)
   - Santé / Apple Watch : sommeil de la nuit pour le bilan, pesée importée et enregistrée, VFC et pouls au repos pour Yagura */

/* ---------- Vibrations ---------- */
const HAP = {set:["impact", "MEDIUM"], done:["impact", "HEAVY"], bell:["notification", "WARNING"], finish:["notification", "SUCCESS"], soft:["impact", "LIGHT"], chime:["selection"]};
function hap(k){ const H = NATIVE && CP("Haptics"), h = HAP[k]; if (!H || !h) return; try { (h[0] === "impact" ? H.impact({style:h[1]}) : h[0] === "notification" ? H.notification({type:h[1]}) : H.selectionChanged()).catch(() => {}); } catch {} }
if (NATIVE) Object.keys(SFX).forEach(k => { const f = SFX[k]; SFX[k] = (...a) => { hap(k); return f(...a); }; });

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
    await F.writeFile({path:`Kuzushi/sauvegarde-${today()}.json`, data:backupJson(), directory:"DOCUMENTS", encoding:"utf8", recursive:true});
    const L = (await F.readdir({path:"Kuzushi", directory:"DOCUMENTS"})).files.map(f => f.name || f).filter(n => /^sauvegarde-\d{4}-\d{2}-\d{2}\.json$/.test(n)).sort();
    for (const n of L.slice(0, Math.max(0, L.length - 10))) await F.deleteFile({path:"Kuzushi/" + n, directory:"DOCUMENTS"}).catch(() => {});
    DB.meta.autoBackup = today(); DB.meta.lastBackup = Date.now(); persist(); return true;
  } catch { return false; }
}
/* Export manuel : feuille de partage d'iOS (Fichiers, AirDrop, Messages…) */
async function nExport(){
  const F = CP("Filesystem"), Sh = CP("Share"); if (!F || !Sh) return false;
  try { const r = await F.writeFile({path:`kuzushi-sauvegarde-${today()}.json`, data:backupJson(), directory:"CACHE", encoding:"utf8"});
    await Sh.share({title:"Sauvegarde Kuzushi", files:[r.uri]}); DB.meta.lastBackup = Date.now(); persist(); render(); return true; } catch { return true; }
}

/* ---------- Rappel du bilan du matin ---------- */
const REMIND_IDS = [101, 102, 103, 104, 105, 106, 107];
async function nRemind(){
  const L = NATIVE && CP("LocalNotifications"); if (!L) return;
  try { await L.cancel({notifications:REMIND_IDS.map(id => ({id}))}); } catch {}
  const t = P().remind; if (!t) return;
  const [h, m] = t.split(":").map(Number), out = [];
  for (let i = 0; i < 7; i++) { const d = addDays(today(), i), at = pd(d); at.setHours(h, m, 0, 0);
    if (at <= new Date() || (i === 0 && ckDone(checkin()))) continue;
    out.push({id:REMIND_IDS[i], title:"Bilan du matin", body:"15 secondes : sommeil, forme, stress. Yagura règle ta journée avec.", schedule:{at, allowWhileIdle:true}}); }
  if (out.length) L.schedule({notifications:out}).catch(() => {});
}

/* ---------- Santé et Apple Watch ---------- */
const HK = () => NATIVE && CP("Health");
const HKR = ["sleep", "weight", "restingHeartRate", "heartRateVariability"];
async function hkConnect(){
  const H = HK(); if (!H) return false;
  try { const a = await H.isAvailable(); if (a && a.available === false) { toast("Santé n'est pas disponible sur cet appareil."); return false; }
    await H.requestAuthorization({read:HKR, write:["weight"]}); DB.health = {...(DB.health || {}), on:true}; persist(); await hkSync(true); render(); toast("Santé connecté."); return true;
  } catch { toast("Santé n'a pas pu être connecté. Vérifie Réglages → Santé → Accès aux données → Kuzushi."); return false; }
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
    ${!hasH ? "" : `<div class="field"><label>Santé et Apple Watch</label>${H.on ? `<p class="small" style="margin:0 0 8px">Connecté. Kuzushi lit ton sommeil, ta pesée, ta VFC et ton pouls au repos, et enregistre tes pesées dans Santé.${last.sl ? ` Cette nuit : ${hh(last.sl)}.` : ""}</p><button class="btn sm sec" data-act="hk-sync">Mettre à jour maintenant</button>` : `<p class="small" style="margin:0 0 8px">Ta montre remplit ton bilan du matin (sommeil) et ta pesée, et aide Yagura à repérer la fatigue.</p><button class="btn sm" data-act="hk-connect">Connecter Santé</button>`}</div>`}
    <div class="field"><label>Rappel du bilan du matin</label>${seg("pf-remind", p.remind || "", [["","Non"],["07:30","7 h 30"],["08:30","8 h 30"],["09:30","9 h 30"]])}</div>
    ${!hasF ? "" : `<div class="field"><label>Sauvegarde automatique</label><p class="small" style="margin:0 0 8px">Chaque jour, dans Fichiers → Sur mon iPhone → Kuzushi (les 10 dernières).${DB.meta.autoBackup ? ` Dernière : ${esc(fmtDate(DB.meta.autoBackup, {weekday:"long", day:"numeric", month:"long"}))}.` : ""}</p><button class="btn sm sec" data-act="nbackup">Sauvegarder maintenant</button></div>`}
    ${hasH && hasF ? "" : `<p class="small" style="margin:0">Santé, vibrations et sauvegarde dans Fichiers arrivent avec la version 1.2 de l'app, à installer avec AltStore depuis ton PC.</p>`}
  </div></section>`;
}

/* ---------- Cycle de vie ---------- */
function nAfter(){ if (!NATIVE) return; nStatus(); }
function nWake(){ if (!NATIVE) return; nBackup(); nRemind(); hkSync(); }
if (NATIVE) {
  document.addEventListener("visibilitychange", () => { if (!document.hidden) nWake(); });
  setTimeout(nWake, 1500);
}
