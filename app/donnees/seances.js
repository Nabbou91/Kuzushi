/* Tako · donnees/seances.js
   Tes séances : leurs sortes, leurs exercices, en ajouter, en retirer, en construire une. */
"use strict";
/* exercices : unités et libellés */
const noLoad = ex => ex.load === "aucune";
const unitOf = ex => ex.load === "lest" ? "kg de lest" : ex.load === "hal" ? "kg / haltère" : "kg";
const unitShort = ex => ex.load === "lest" ? "lest" : ex.load === "hal" ? "kg/h" : "kg";
const repsLabel = ex => ex.t === "carry" || ex.u === "m" ? "m" : ex.u === "s" ? "s" : "reps";
const repStep = ex => ex.t === "carry" || ex.u === "m" || ex.u === "s" ? 5 : 1;
const rangeTxt = ex => ex.r[0] === ex.r[1] ? String(ex.r[0]) : ex.r[0]+"-"+ex.r[1];
const rirTxt = ex => ex.rir[0] === ex.rir[1] ? String(ex.rir[0]) : ex.rir[0]+"-"+ex.rir[1];
const hintOf = ex => ex.hint || `${ex.r[1] + ex.rir[0]} à ${ex.r[1] + ex.rir[1] + 1}`;
const catEx = id => CATALOG.EX.find(e => e.id === id);
function exFromCat(id, over = {}){
  const c = catEx(id);
  /* 2.115 : un exercice créé par l'utilisateur (P().myEx) se reprend comme un exercice du catalogue */
  if (!c) { const m = (P().myEx || []).find(e => e.k === id); return m ? {...m, r:[...m.r], rir:[...m.rir], bar:false, src:"libre", ...over} : null; }
  return {k:c.id, n:c.n, t:c.t, load:c.load, bar:!!c.bar, s:c.s, r:[...c.r], rir:[...c.rir], rest:c.rest, step:c.step, u:c.u || "", cue:c.cue, src:"cat", ...over};
}
const stretchOf = id => CATALOG.ST.find(s => s.id === id) || (P().mySt || []).find(s => s.id === id);
const S = id => DB.sessions[id] || null;
const sessions = (type) => DB.order.map(id => DB.sessions[id]).filter(s => s && (!type || s.type === type));
function addSession(s){ DB.sessions[s.id] = s; if (!DB.order.includes(s.id)) DB.order.push(s.id);
  /* créée depuis le « + » d'un jour de la semaine type : elle y est tout de suite */
  if (state.newD != null) { DB.week[state.newD] = dayInsert(dayIds(state.newD), s.id); state.newD = null; }
  persist(); return s; }
/* 4.14 : la séance d'une ligne du journal, même supprimée depuis, ou remplacée en refaisant la configuration : ses heures, son tapis et ses jours
   restent dans Progrès (avant, ils disparaissaient d'un coup). Son nom et son type sont gardés quand elle part (P().vieux) ; pour celles parties
   avant la 4.14, le type se lit dans leur identifiant, ou dans les séries notées. gone : elle ne s'ouvre plus. */
const SL_N = {salle:"Séance de salle", combat:"Cours de tapis", cardio:"Cardio"};
function SL(l){ const s = S(l.kind) || P().vieux?.[l.kind]; if (s) return s; const t = Object.values(l.sets || {}).some(a => a?.length) ? "salle" : /^(?:grappling|jjb|jjbflow)$/.test(l.kind) ? "combat" : /^(combat|cardio)(?:-|$)/.exec(l.kind)?.[1]; return t ? {id:l.kind, type:t, name:SL_N[t], ex:[], gone:1} : null; }
function sVieux(L){ const A = new Set(allLogs().map(l => l.kind)); L.forEach(s => { if (!s || s.type === "mobilite" || !A.has(s.id)) return; const {id, type, name, dur, disc, mode, proto} = s; (P().vieux ||= {})[id] = {id, type, name, dur, disc, mode, proto, gone:1, ...(s.ex ? {ex:s.ex.map(({k, n, g, t, load, u, r, rir}) => ({k, n, g, t, load, u, r, rir}))} : {})}; }); }
/* Suppression réversible : on garde de quoi tout remettre en place (ordre, jours de la semaine). */
function removeSession(id){ const snap = {s:DB.sessions[id], at:DB.order.indexOf(id), week:{}}; for (const d in DB.week) { const i = DB.week[d].indexOf(id); if (i >= 0) snap.week[d] = i; }
  sVieux([snap.s]); delete DB.sessions[id]; DB.order = DB.order.filter(x => x !== id); for (const d in DB.week) DB.week[d] = DB.week[d].filter(x => x !== id); persist(); return snap; }
function restoreSession(snap){ if (!snap?.s) return; if (P().vieux) delete P().vieux[snap.s.id]; DB.sessions[snap.s.id] = snap.s; DB.order.splice(Math.max(0, Math.min(snap.at, DB.order.length)), 0, snap.s.id); for (const d in snap.week) DB.week[d].splice(Math.min(snap.week[d], DB.week[d].length), 0, snap.s.id); persist(); }

/* ============================== TYPES DE SÉANCE ============================== */
const TYPES = {
  salle:{n:"Salle", ic:"salle", col:"var(--salle)", colt:"var(--salle-t)"},
  combat:{n:"Tapis", ic:"tapis", col:"var(--tapis)", colt:"var(--tapis-t)"},
  cardio:{n:"Cardio", ic:"bike", col:"var(--cardio)", colt:"var(--cardio-t)"},
  mobilite:{n:"Mobilité", ic:"stretch", col:"var(--souple)", colt:"var(--souple-t)"}
};
const softCombat = s => s.type === "combat" && (s.mode === "flow" || s.mode === "technique");
/* 2.116 : couleur et icône choisies pour une séance (s.col, s.ic) ; sinon celles de son type */
const SCOL = {salle:"var(--p-bleu)", tapis:"var(--p-mousse)", jjb:"var(--p-teal)", cardio:"var(--p-cuivre)", souple:"var(--p-prune)", gris:"var(--ink3)", blue:"var(--p-azur)", yellow:"var(--ocre)", verm:"var(--rouge)"};
const SICO = ["salle", "tapis", "bike", "stretch", "bolt", "flame", "heart", "neck", "watch", "octo"];
const colOf = s => !s ? "var(--ink3)" : SCOL[s.col] || (softCombat(s) ? "var(--jjb)" : TYPES[s.type].col);
const discOf = s => CATALOG.DISC.find(d => d.id === s.disc) || CATALOG.DISC[CATALOG.DISC.length - 1];

/* ============================== NUTRITION ============================== */
const PAL = {assis:1.35, debout:1.5, physique:1.7};
const ACTN = {assis:"Assis la plupart du temps", debout:"Debout, je bouge pas mal", physique:"Travail physique"};
function ssGroups(L){ const out = {}; let letter = 0, i = 0; while (i < L.length) { if (L[i].ss && L[i + 1]?.ss === L[i].ss) { const g = []; let j = i; while (j < L.length && L[j].ss === L[i].ss) g.push(j++); const lt = String.fromCharCode(65 + letter++); g.forEach((k, n) => { out[k] = {lt, n:n + 1, g}; }); i = j; } else i++; } return out; }
function fixSS(x){ x.ex.forEach((e, i) => { if (e.ss && x.ex[i - 1]?.ss !== e.ss && x.ex[i + 1]?.ss !== e.ss) e.ss = null; }); }
const tokens = s => String(s || "").split(/[,;\n/]+| et /).map(t => slugify(t.trim())).filter(t => t.length >= 3);
function alternatives(ex, x){
  const p = P(), have = new Set(x.ex.map(e => e.k)), avoid = tokens(p.dislikes), ids = [];
  const slots = Object.values(CATALOG.SLOT).filter(sl => Object.values(sl).some(a => a.includes(ex.k)));
  [p.equip, "complete", "basique", "maison"].forEach(q => slots.forEach(sl => (sl[q] || []).forEach(id => ids.push(id))));
  const c = catEx(ex.k); if (c) CATALOG.EX.filter(e => e.g === c.g).forEach(e => ids.push(e.id)); else CATALOG.EX.filter(e => e.t === ex.t && e.load === ex.load).forEach(e => ids.push(e.id));
  return [...new Set(ids)].filter(id => id !== ex.k && !have.has(id) && !avoid.some(t => id.includes(t)) && !painFor({k:id})).slice(0, 4).map(catEx);
}

/* ============================== PROGRAMME HORS LIGNE ============================== */
function genSalle(n, equip = "complete", level = "inter", avoid = []){
  const T = CATALOG.TEMPLATES[clamp(n, 1, 4)] || [], used = new Set();
  return T.map(t => {
    const ex = t.slots.map(slot => { const [sl, ns, nr] = slot.split(":"), opts = ((CATALOG.SLOT[sl] || {})[equip] || []).filter(o => !avoid.some(t => o.includes(t))); const id = sl === "neck" ? opts[0] : opts.find(o => !used.has(o)); if (!id) return null; if (sl !== "neck") used.add(id); return exFromCat(id, {...(ns ? {s:+ns} : {}), ...(nr ? {r:nr.split("-").map(Number)} : {})}); }).filter(Boolean)
      .map(e => level === "debutant" ? {...e, s:Math.max(2, e.s - (e.s >= 4 ? 1 : 0)), rir:[Math.min(4, e.rir[0] + 1), Math.min(5, e.rir[1] + 1)], t:e.t} : e);
    if (level === "debutant") ex.forEach((e, i) => { if (e.t === "explo" && /clean|snatch/.test(e.k)) ex[i] = exFromCat(equip === "maison" ? "jump-squat-halteres" : "kettlebell-swing"); });
    return {id:uid("salle"), type:"salle", name:t.name, dur:60 + (ex.length > 6 ? 10 : 0), ex};
  });
}
function cleanEx(o){
  if (!o || typeof o !== "object") return null;
  const n = String(o.n || o.nom || "").trim().slice(0, 60); if (!n) return null;
  const base = catEx(slugify(n)) || {};
  const pair = (a, lo, hi, d) => Array.isArray(a) && a.length >= 2 && num(a[0]) != null && num(a[1]) != null ? [clamp(Math.round(num(a[0])), lo, hi), clamp(Math.round(num(a[1])), lo, hi)].sort((x, y) => x - y) : d;
  return {k:slugify(n), n, t:["hyp","explo","carry"].includes(o.t) ? o.t : (base.t || "hyp"), load:["kg","hal","lest","aucune"].includes(o.load) ? o.load : (base.load || "kg"),
    bar:typeof o.bar === "boolean" ? o.bar : !!base.bar, s:clamp(Math.round(num(o.s) || base.s || 3), 1, 8), r:pair(o.r, 1, 200, base.r || [8,12]), rir:pair(o.rir, 0, 5, base.rir || [1,2]),
    rest:clamp(Math.round(num(o.rest) || base.rest || 90), 15, 600), step:clamp(num(o.step) || base.step || 2.5, .5, 25), u:["s","m"].includes(o.u) ? o.u : (base.u || ""),
    cue:String(o.cue || base.cue || "").slice(0, 700), tips:(Array.isArray(o.tips) ? o.tips : []).map(x => String(x).slice(0, 300)).filter(Boolean).slice(0, 6), src:"ia"};
}

/* ============================== TAPIS : CEINTURE ET HEURES ============================== */
const BELTS = {blanche:["Blanche","#f4f4f4"], bleue:["Bleue","#2f6fd1"], violette:["Violette","#7b44b8"], marron:["Marron","#7a4a2a"], noire:["Noire","#161616"]};

/* ---------- Ton catalogue : exercices et étirements ---------- */
const myEx = () => (P().myEx ||= []);
const mySt = () => (P().mySt ||= []);
function myExKeep(e){ const L = myEx(), i = L.findIndex(z => z.k === e.k), keep = {k:e.k, n:e.n, t:e.t, load:e.load, s:e.s, r:[...e.r], rir:[...e.rir], rest:e.rest, step:e.step, u:e.u || "", cue:e.cue || ""}; if (i >= 0) L[i] = keep; else L.push(keep); }

/* Cardio et mobilité : guide.js (2.141) */

/* Progrès, le calendrier, le bilan du mois et Forme : suivi.js (2.142) */

function allExercises(){ const m = new Map(); sessions("salle").forEach(s => s.ex.forEach(e => { if (!m.has(e.k)) m.set(e.k, {...e, sn:s.name}); })); return [...m.values()]; }
