/* Tako · donnees/carnet.js
   Ce que tu as fait : les séances notées, jour par jour (DB.logs). Une séance notée survit à la séance elle-même : lire SL(l), jamais S(l.kind). */
"use strict";
const logId = (date, kind) => date + "_" + kind;
const getLog = (date, kind) => DB.logs[logId(date, kind)] || null;
function putLog(doc){ annonce("carnet"); doc.savedAt = Date.now(); DB.logs[logId(doc.date, doc.kind)] = doc; persist(); }
const allLogs = () => Object.values(DB.logs);
const cs = () => S(state.sel);
/* Journée en cours de saisie : aujourd'hui, ou un jour passé choisi depuis l'écran du jour (séance oubliée). Jamais dans le futur. */
const wday = () => state.day && state.day < today() ? state.day : today();
const pastDay = () => wday() !== today();
/* Historique d'un exercice : toutes séances confondues, pour qu'on puisse le déplacer d'une séance à l'autre. */
const exLogs = (ex, to = wday()) => allLogs().filter(d => d.sets && d.sets[ex.k] && d.date < to).sort((a, b) => a.date < b.date ? 1 : -1);
/* 4.10 : moins de trois séances notées : on ne lui montre pas encore ce qui n'a rien à dire (cercles vides, semaine du bloc, outils) */
const debute = () => { let n = 0; for (const k in DB.logs) if (DB.logs[k]?.done && ++n > 2) return false; return true; };
const doneSets = (c, ex) => ((c.sets || {})[ex.k] || []).filter(x => x && x.done);
function lastSets(ex){ for (const d of exLogs(ex)) { const a = d.sets[ex.k].filter(x => x && x.done && (noLoad(ex) ? num(x.r) != null : num(x.kg) != null)); if (a.length) return {date:d.date, sets:a}; } return null; }

/* ============================== CHARGE D'ENTRAÎNEMENT (sRPE de Foster) ==============================
   Charge d'une séance = durée (min) × intensité ressentie (1-10), en unités arbitraires (UA).
   Ratio aigu/chronique = charge des 7 derniers jours / moyenne hebdomadaire des 28 derniers jours.
   Repères usuels : 0,8 à 1,3 stable ; au-delà de 1,5, hausse brutale associée à plus de blessures. C'est un indicateur, pas un diagnostic. */
const RPE_DEF = s => s.type === "salle" ? 6 : s.type === "combat" ? ({normal:7, sparring:8, technique:4, flow:4, open:6})[s.mode] || 7 : s.type === "cardio" ? ({"4x4":8, z2:4, rounds:8, frac:8, libre:6})[s.proto] || 6 : 2;
/* 2.140 : l'effort d'une séance de salle se déduit des réserves notées série par série (2 à 3 reps en réserve = 6 sur 10).
   Rien à remplir après coup ; une note donnée à la main passe toujours devant. */
const gymRpe = l => { const v = Object.values(l.sets || {}).flat().filter(x => x && x.done && x.rir != null && !x.q).map(x => x.rir); return v.length > 3 ? clamp(Math.round((8.3 - v.reduce((a, b) => a + b, 0) / v.length) * 10) / 10, 4, 9) : null; };
/* Les minutes d'une séance : notées, données par la montre, ou mesurées entre la première et la dernière série */
function logMin(l){
  const s = SL(l); if (!s || s.type === "mobilite") return 0;
  if (s.type === "salle") {
    const t = []; let any = false;
    Object.values(l.sets || {}).forEach(a => (a || []).forEach(x => { if (x && x.done) { any = true; if (x.t) t.push(x.t); } }));
    if (!any) return 0;
    return num(l.minutes) ?? l.watch?.min ?? (t.length > 1 ? Math.round((Math.max(...t) - Math.min(...t)) / 6e4) + 10 : null) ?? num(s.dur) ?? 60;
  }
  if (!(l.done || l.rpe || l.minutes || l.watch || l.notes || l.tags?.length)) return 0;
  return num(l.minutes) ?? l.watch?.min ?? num(s.dur) ?? 60;
}
function logLoad(l){ const m = logMin(l); if (!m) return 0; const s = SL(l); return m * (num(l.rpe) || (s.type === "salle" ? gymRpe(l) : null) || RPE_DEF(s)); }
function loadsByDay(){ const m = {}; allLogs().forEach(l => { const v = logLoad(l); if (!v) return; const t = SL(l).type; (m[l.date] ||= {salle:0, combat:0, cardio:0})[t] += v; }); return m; }
const checkin = (d = today()) => (DB.checkins || {})[d] || null;

/* ============================== TECHNIQUES ============================== */
function lastNotes(x, n = 3){ return allLogs().filter(l => { const s = SL(l); return s && s.type === "combat" && (s.id === x.id || s.disc === x.disc) && l.date < wday() && (l.notes || l.techs?.length); }).sort((a, b) => a.date < b.date ? 1 : -1).slice(0, n); }
const matLogs = (from, to) => allLogs().filter(l => { const s = SL(l); return s && s.type === "combat" && (!from || l.date >= from) && (!to || l.date <= to) && (l.done || l.rpe || l.minutes || l.notes || l.tags?.length || l.techs?.length); });
const matMin = (from, to) => matLogs(from, to).reduce((a, l) => a + (num(l.minutes) ?? num(SL(l).dur) ?? 90), 0);
