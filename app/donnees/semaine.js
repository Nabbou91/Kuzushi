/* Tako · donnees/semaine.js
   Quelle séance quel jour : la semaine type (DB.week), et ce qui change une seule fois (DB.dec). Tout ce qui est daté passe par idsOn et sessOn. */
"use strict";
/* Place d'une séance dans sa journée : avant (échauffement, préparation), au milieu (salle, tapis, cardio), après (souplesse, récup). */
function sessWhen(s){
  if (!s || s.type !== "mobilite") return 1;
  const R = CATALOG.ROUTINES, it = (s.items || []).join(), is = k => R[k] && R[k].items.join() === it;
  if (["debut", "tapis", "prev_cou", "prev_epaule", "prev_genou", "prev_main"].some(is) || /échauff|avant|activation|prépa/i.test(s.name)) return 0;
  return 2;
}
const sortDay = (ids, sess = DB.sessions) => ids.map((id, i) => [id, i]).sort((a, b) => sessWhen(sess[a[0]]) - sessWhen(sess[b[0]]) || a[1] - b[1]).map(x => x[0]);
/* Ajout d'une séance à un jour : à la bonne place, sans déranger l'ordre déjà choisi. */
function dayInsert(arr, id){ const w = sessWhen(S(id)); let i = arr.findIndex(x => sessWhen(S(x)) > w); if (i < 0) i = arr.length; arr.splice(i, 0, id); return arr; }

/* ============================== SEMAINE ============================== */
const dayIds = dow => (DB.week[dow] || []).filter(id => DB.sessions[id]);
const daySess = dow => dayIds(dow).map(S);
/* 2.146 : deux semaines à ne pas confondre. La semaine type (DB.week, par jour de la semaine) dit ce qui revient ; idsOn(date) dit ce qui
   est prévu à une date précise : la semaine type, plus ce qui a été changé pour ce jour-là seulement.
   DB.dec["AAAA-MM-JJ"] = {out:[séances parties ailleurs], in:[séances venues d'ailleurs], o:[l'ordre], au:{séance:jour d'où Tako l'a ramenée}}. */
const dowOn = dow => addDays(mondayOf(today()), (dow + 6) % 7);
function idsOn(d){
  let L = dayIds(pd(d).getDay()); const z = DB.dec?.[d]; if (compOn(d)) L = L.filter(id => S(id).type === "mobilite"); /* un jour de compétition, le reste s'efface tout seul */
  if (!z) return L;
  let R = L.filter(id => !z.out?.includes(id)); (z.in || []).forEach(id => { if (DB.sessions[id] && !R.includes(id)) dayInsert(R, id); });
  if (z.o) { const rest = R.filter(id => !z.o.includes(id)); R = z.o.filter(id => R.includes(id)); rest.forEach(id => dayInsert(R, id)); }
  return R;
}
const sessOn = d => idsOn(d).map(S);
const isRestOn = d => !sessOn(d).some(s => s.type !== "mobilite");
function decPut(d, z){
  const M = DB.dec ||= {}, old = addDays(today(), -60); Object.keys(z).forEach(k => { if (!(Array.isArray(z[k]) ? z[k] : Object.keys(z[k] || {})).length) delete z[k]; });
  if (Object.keys(z).length) M[d] = z; else delete M[d]; Object.keys(M).forEach(k => { if (k < old) delete M[k]; });
}
/* L'ordre d'une journée précise ; s'il est le même que d'habitude, il ne reste rien d'écrit */
function decSet(d, L){ const z = {...(DB.dec?.[d] || {})}; delete z.o; decPut(d, z); if (idsOn(d).join() !== L.join()) decPut(d, {...z, o:[...L]}); }
/* Décaler une séance d'une date à une autre, cette fois seulement (vers rien : elle saute). Rend de quoi annuler. */
function decMove(id, from, to, ids){
  const was = JSON.stringify(DB.dec || {}), sans = L => (L || []).filter(x => x !== id), z = d => JSON.parse(JSON.stringify(DB.dec?.[d] || {})), type = d => dayIds(pd(d).getDay()).includes(id);
  if (from) { const a = z(from); a.in = sans(a.in); a.o = sans(a.o); if (a.au) delete a.au[id]; if (type(from)) a.out = [...sans(a.out), id]; decPut(from, a); }
  if (to) { const a = z(to); a.out = sans(a.out); if (!type(to)) a.in = [...sans(a.in), id]; decPut(to, a); if (ids) decSet(to, rgPut(idsOn(to), id, ids)); }
  persist(); return () => { DB.dec = JSON.parse(was); persist(); };
}
/* Ranger id dans la liste complète d'un jour, d'après la liste affichée (ids) : ce qui n'est pas affiché garde sa place */
function rgPut(full, id, ids){
  const L = full.filter(x => x !== id), i = ids.indexOf(id), up = ids.slice(0, Math.max(0, i)).reverse().find(x => L.includes(x)), dn = ids.slice(i + 1).find(x => L.includes(x));
  if (up == null && dn == null) return dayInsert(L, id); L.splice(up != null ? L.indexOf(up) + 1 : L.indexOf(dn), 0, id); return L;
}
const hard = s => s.type === "combat" && !softCombat(s);
const isRest = dow => !daySess(dow).some(s => s.type !== "mobilite");
const dowsOf = id => ORDER.filter(d => dayIds(d).includes(id));
function weekWarnings(sansListe){
  const W = [];
  ORDER.forEach(d => { const n = (d + 1) % 7; if (daySess(d).some(s => s.type === "salle") && daySess(n).some(s => s.type === "salle")) W.push(`${DAYN[d]} et ${DAYN[n].toLowerCase()} : deux jours de salle d'affilée. Si les deux séances travaillent les jambes, elles n'auront pas récupéré.`); });
  if (!ORDER.some(isRest)) W.push("Aucun jour de repos complet : garde-en au moins un.");
  ORDER.forEach(d => { const x = daySess(d); if (x.some(s => s.type === "salle") && x.filter(hard).length >= 2) W.push(`${DAYN[d]} : salle et deux séances de tapis intenses. Passe l'une des deux en flow ou en technique.`); });
  const h = ORDER.reduce((a, d) => a + daySess(d).filter(hard).length, 0);
  if (h > 6) W.push(`${h} séances de tapis intenses par semaine : c'est beaucoup${P().goal === "masse" ? " en prise de masse" : ""}. Passes-en en flow.`);
  if (!sansListe) sessions("salle").forEach(s => { if (!dowsOf(s.id).length) W.push(`La séance de salle « ${s.name} » n'est placée sur aucun jour.`); });
  return W;
}
/* Lipides à 35 % (27 % avant la 2.22) : à calories égales, beaucoup moins de volume dans l'assiette.
   Les glucides restent largement au-dessus de 5 g par kg, ce qu'il faut pour le tapis. */
/* Horaires des cours (réglés à la configuration, modifiables dans le profil). La collation tombe 2 h avant. */
const CLS_START = [["18:00","18 h"],["18:30","18 h 30"],["19:00","19 h"],["19:30","19 h 30"],["20:00","20 h"]];
const CLS_END = [["20:30","20 h 30"],["21:00","21 h"],["21:30","21 h 30"],["22:00","22 h"],["22:30","22 h 30"]];
const clsStart = () => P().classStart || "19:00", clsEnd = () => P().nClassEnd || "21:30";
const colAt = () => hmShift(clsStart(), -120);
const compOn = d => !!d && P().comp === d; /* ce jour-là, il y a compétition */
