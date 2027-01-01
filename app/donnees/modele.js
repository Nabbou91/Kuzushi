/* Tako · donnees/modele.js
   Tout ce que Tako garde : DB, sa lecture au lancement, son enregistrement (persist, flush) et la mise à niveau des anciennes données. */
"use strict";
/* ============================== STOCKAGE ============================== */
const KEY = "kuzushi.v1";
const PDEF = {name:"", sex:"h", age:null, height:null, startW:null, startD:null, goalW:null, goal:"masse", rate:0.5, activity:"assis",
  kcalManual:null, protManual:null, kcalAdj:0, hrmax:null, blockStart:null, reprise:false, coachNotes:"", weights:{}, comp:null,
  level:"inter", equip:"complete", ai:"claude", likes:"", dislikes:"", belt:"blanche", beltDate:null, matBefore:0, compClass:null, compGi:true, compCheck:null};
const emptyWeek = () => ({0:[],1:[],2:[],3:[],4:[],5:[],6:[]});
function fresh(){ return {v:2, prof:{...PDEF, blockStart:mondayOf(today())}, sessions:{}, order:[], week:emptyWeek(), dec:{}, logs:{}, checkins:{}, pains:[], techs:[], goals:[], tests:[], yagura:{off:{}, lock:{}, log:[], seen:{}, recup:null}, meta:{created:today(), gen2612:true}}; }
function normalize(o){
  if (!o || typeof o !== "object") return fresh();
  if (Array.isArray(o.prof?.compHist)) o.prof.compHist = o.prof.compHist.filter(h => h && (h.res || h.won || h.lost || h.work || h.fights)); /* de la 2.107 à la 2.146, « Créer la séance » de tapis écrivait ici un bilan vide */
  if (o.v === 2 && o.sessions) return {v:2, prof:{...PDEF, ...(o.prof || {})}, sessions:o.sessions, order:(o.order || Object.keys(o.sessions)).filter(id => o.sessions[id]), week:{...emptyWeek(), ...(o.week || {})}, logs:o.logs || {}, checkins:o.checkins || {}, pains:Array.isArray(o.pains) ? o.pains : [], techs:Array.isArray(o.techs) ? o.techs : [], goals:Array.isArray(o.goals) ? o.goals : [], tests:Array.isArray(o.tests) ? o.tests : [], yagura:{off:{}, lock:{}, log:[], seen:{}, recup:null, ...(o.yagura || {})}, exNotes:o.exNotes && typeof o.exNotes === "object" && !Array.isArray(o.exNotes) ? o.exNotes : {}, dec:o.dec && typeof o.dec === "object" && !Array.isArray(o.dec) ? o.dec : {}, ...(o.health && typeof o.health === "object" ? {health:o.health} : {}), meta:o.meta || {}}; /* health : Santé, dans l'app iPhone (native.js) */
  if (o.logs && o.prof) return migrate1(o);
  return fresh();
}
/* Version 1 : le programme était écrit en dur (Puissance, Lutteur, Volume, grappling, JJB, 4×4). On le recrée à l'identique. */
function migrate1(o){
  const p = o.prof || {}, db = fresh();
  const add = s => { db.sessions[s.id] = s; db.order.push(s.id); };
  const cou = () => exFromCat("cou-a-l-elastique");
  const E = (id, over) => exFromCat(id, over);
  add({id:"puissance", type:"salle", name:"Puissance", dur:70, ex:[E("hang-power-clean",{start:60}), E("squat-high-bar",{start:110, cue:catEx("squat-high-bar").cue + " Gêne au bas du ventre : arrête la série une rep avant."}), E("tractions-lestees",{hint:"8 à 10"}), E("souleve-de-terre-roumain",{hint:"8 à 10"}), E("developpe-couche-halteres",{hint:"8 à 12"}), E("curl-barre-ez",{hint:"9 à 14"}), cou()]});
  add({id:"lutteur", type:"salle", name:"Lutteur", dur:70, ex:[E("push-press",{hint:"6 à 7"}), E("zercher-carry",{start:80, cue:catEx("zercher-carry").cue + " Sans barre libre : sandbag de 30 kg sur 40 m."}), E("front-squat",{start:65}), E("hip-thrust",{hint:"9 à 12"}), E("rowing-pendlay",{start:60}), E("adducteurs",{hint:"13 à 16"}), cou()]});
  add({id:"volume", type:"salle", name:"Volume", dur:70, ex:[E("power-clean-du-sol",{hint:"5 à 6"}), E("pendulum-squat",{hint:"9 à 11", cue:catEx("pendulum-squat").cue + " Machine prise : hack squat ou presse 4 × 10-12."}), E("fente-bulgare",{hint:"9 à 11", cue:catEx("fente-bulgare").cue + " Gêne au bas du ventre : presse 3 × 10-12."}), E("leg-curl-assis",{hint:"10 à 13", s:3}), E("rowing-poulie-assis",{hint:"9 à 13"}), E("shrugs",{start:30, s:3}), E("curl-marteau",{hint:"10 à 13"}), cou()]});
  add({id:"grappling", type:"combat", name:"Grappling", disc:"nogi", mode:"normal", dur:90});
  add({id:"jjb", type:"combat", name:"JJB", disc:"jjb", mode:"normal", dur:90});
  add({id:"jjbflow", type:"combat", name:"JJB en flow", disc:"jjb", mode:"flow", dur:60});
  add({id:"cardio", type:"cardio", name:"4×4 norvégien", proto:"4x4", machine:"Vélo", dur:38});
  add({id:"souplesse", type:"mobilite", name:"Souplesse du soir", items:[...CATALOG.ROUTINES.fin.items], dur:12});
  add({id:"echauffement", type:"mobilite", name:"Échauffement mobilité", items:[...CATALOG.ROUTINES.debut.items], dur:5});
  const W1 = {1:{gym:"puissance",mats:["grappling","jjbflow"]},2:{mats:["grappling"]},3:{gym:"lutteur",mats:["grappling","jjbflow"]},4:{mats:[]},5:{gym:"volume",mats:["grappling","jjbflow"]},6:{mats:["jjb"]},0:{mats:[],cardio:true}, ...(p.week || {})};
  for (let d = 0; d < 7; d++) { const c = W1[d] || {}; db.week[d] = [c.gym, ...(c.mats || []), c.cardio ? "cardio" : null, "souplesse"].filter(Boolean); }
  const kcal = num(p.kcal);
  db.prof = {...PDEF, name:p.name || "", age:p.age ?? null, height:p.height ?? null, startW:p.startW ?? null, startD:p.startD ?? null, goalW:p.goalW ?? null,
    goal:"masse", rate:0.5, kcalManual:kcal && kcal !== 3500 ? kcal : null, protManual:num(p.prot) && num(p.prot) !== 145 ? num(p.prot) : null,
    hrmax:p.hrmax ?? null, blockStart:p.blockStart || "2026-11-09", reprise:!!p.reprise, coachNotes:p.coachNotes || "", weights:p.weights || {}, comp:p.comp || null, ...(Array.isArray(p.courses) ? {courses:p.courses} : {})};
  db.logs = o.logs || {};
  Object.values(db.logs).forEach(l => { if (l.kind === "cardio" && !l.date) l.date = today(); });
  db.meta = {...(o.meta || {}), onboarded:true, migratedFrom:1, created:p.startD || "2026-11-09"};
  return db;
}
/* Plus de « à vérifier » (déc. 2026) : un point incertain rejoint les étapes à sa seconde, ou les détails de l'instructeur s'il n'a pas de seconde. */
function dmerge(f){ if (!f || !Array.isArray(f.doute)) return f; const D = f.doute.filter(z => Array.isArray(z) && z[0]);
  const T = D.filter(z => Number.isFinite(z[1])), N = D.filter(z => !Number.isFinite(z[1])).map(z => z[0]);
  if (T.length) f.det = [...(f.det || []), ...T].sort((a, b) => a[1] - b[1]); if (N.length) f.instr = [...(f.instr || []), ...N]; delete f.doute; return f; }
/* Ajouts de versions : une seule fois par appareil. */
function upgrade(db){
  if (!db.meta.tapisWarm && db.meta.onboarded) { const id = "avant-tapis"; if (!db.sessions[id]) { db.sessions[id] = {id, type:"mobilite", name:"Avant le tapis", items:[...CATALOG.ROUTINES.tapis.items], dur:7}; db.order.push(id); } db.meta.tapisWarm = true; }
  /* Une fois : les échauffements passent avant la séance, la souplesse et la récup après. Ensuite, l'ordre choisi est gardé. */
  /* Déc. 2026 : le cou passe en supersérie avec le dernier petit exercice ; Volume passe de 28 à 24 séries. Une seule fois. */
  if (!db.meta.prog2612) { Object.values(db.sessions || {}).forEach(x => { if (x.type !== "salle" || !Array.isArray(x.ex) || x.ex.length < 3) return;
      const n = x.ex.length, a = x.ex[n - 2], c = x.ex[n - 1];
      if (c && /^cou-/.test(c.k) && a && !a.ss && !c.ss && !(x.ex[n - 3]?.ss)) { a.ss = c.ss = "cou-" + x.id; }
      if (x.id === "volume") x.ex.forEach(e => { if ((e.k === "shrugs" || e.k === "leg-curl-assis") && e.s === 4) e.s = 3; }); });
    db.meta.prog2612 = true; }
  /* Déc. 2026, l'app devient partageable : les réglages qui étaient écrits pour un seul utilisateur (ses repas, ses muscles prioritaires)
     passent dans son profil, une fois, pour qu'il ne perde rien. Les nouveaux profils partent du modèle neutre. */
  if (!db.meta.gen2612) { const p = db.prof || {};
    if (db.meta.onboarded) {
      if (!p.meals) p.meals = {pdj:[["levain", 100], ["yaourt", 1], ["huile", 20], ["miel", 8], ["jus", 1], ["banane", 1]], dej:[["pates", 90, 60, 170, 10], ["poulet", 140], ["huile", 5, 5, 20, 5]],
        col:[["dattes", 4, 0, 10, 1], ["banane", 0, 0, 1, 1], ["yaourt", 1, 1, 2, 1]], din:[["pdt", 250, 200, 450, 50], ["oeuf", 3, 3, 5, 1], ["fromage", 0, 0, 30, 15], ["thon", 0, 0, 112, 112], ["huile", 5, 5, 20, 5], ["amandes", 0, 0, 30, 15]]};
      if (!p.musPrio) p.musPrio = ["cuisses", "ischios", "fessiers", "dos", "epaules", "cou", "biceps", "triceps"];
    }
    db.meta.gen2612 = true; }
  /* 2.47.2 : repos refaits sur une règle (lourd et explosif 3 min, composé 2 min, isolation 1 min 30) ; un repos laissé à l'ancienne valeur du catalogue suit la nouvelle, un repos réglé à la main reste */
  if (!db.meta.repos2612) { const OLD = {"hang-power-clean":150, "power-clean-du-sol":150, "hang-power-snatch":150, "push-press":150, "kettlebell-swing":90, "box-jump":90, "lancer-de-medecine-ball":90, "squat-goblet":90, "pendulum-squat":150, "hack-squat":150, "fente-bulgare":90, "fentes-marchees":90, "step-up":90, "leg-extension":75, "mollets-debout":60, "souleve-de-terre-roumain":150, "extension-lombaire":75, "developpe-couche":150, "developpe-couche-halteres":150, "developpe-militaire":150, "landmine-press":90, "pompes":75, "tractions-lestees":150, "rowing-pendlay":120, "rowing-haltere":90, "tirage-vertical":90, "rowing-inverse":90, "curl-inverse":75, "extension-triceps-poulie":75};
    Object.values(db.sessions || {}).forEach(x => (x.ex || []).forEach(e => { if (OLD[e.k] != null && e.rest === OLD[e.k]) { const c = catEx(e.k); if (c) e.rest = c.rest; } })); db.meta.repos2612 = true; }
  /* 2.47.3 : explosifs à 2 min, petits muscles à 1 min 30, cou à 1 min (même principe : seuls les repos jamais réglés à la main bougent) */
  /* 2.49 : noms de techniques mal traduits dans les cours déjà analysés (« quartier général » → headquarters…) ; termes expliqués par le lexique */
  if (!db.meta.lex2612 && typeof lexFix === "function") { const deep = o => Array.isArray(o) ? o.map(deep) : o && typeof o === "object" ? Object.fromEntries(Object.entries(o).map(([k, v]) => [k, /^(id|ids|yt|url|src|jid|s|t|added|edited)$/.test(k) ? v : deep(v)])) : lexFix(o);
    if (Array.isArray(db.prof?.courses)) db.prof.courses = db.prof.courses.map(c => { const x = deep(c); if (Array.isArray(x.termes)) x.termes = x.termes.map(m => { const L = lexOf(m.terme); return L ? {...m, fr:L[3]} : m; }); return x; });
    db.meta.lex2612 = true; }
  if (!db.meta.repos2612b) { const OLD = {"hang-power-clean":[150, 180], "power-clean-du-sol":[150, 180], "hang-power-snatch":[150, 180], "push-press":[150, 180], "face-pull":[60], "elevations-laterales":[60], "oiseau":[60], "rotation-externe-poulie":[60], "cou-a-l-elastique":[45]};
    Object.values(db.sessions || {}).forEach(x => (x.ex || []).forEach(e => { if (OLD[e.k]?.includes(e.rest)) { const c = catEx(e.k); if (c) e.rest = c.rest; } })); db.meta.repos2612b = true; }
  /* 2.47.1 : consigne du landmine press précisée (poussée stricte) dans les séances qui gardent l'ancienne */
  if (!db.meta.landmine2612) { Object.values(db.sessions || {}).forEach(x => (x.ex || []).forEach(e => { if (e.k === "landmine-press" && /^Un bras, barre calée/.test(e.cue || "")) e.cue = catEx("landmine-press").cue; })); db.meta.landmine2612 = true; }
  if (!db.meta.doute2612) { (db.prof?.courses || []).forEach(c => (c.ch || []).forEach(dmerge)); db.meta.doute2612 = true; }
  if (!db.meta.dayOrder) { for (const d in db.week) db.week[d] = sortDay(db.week[d] || [], db.sessions); db.meta.dayOrder = true; }
  return db;
}
function load(){ let o = null; try { o = JSON.parse(localStorage.getItem(KEY) || "null"); } catch {} return upgrade(normalize(o)); }
let saveT = null, saveFail = false;
function persist(){ clearTimeout(saveT); saveT = setTimeout(flush, 200); }
const CDB = {
  open(){ return idbOuvre(this, "kuzushi-cours", 1, db => db.createObjectStore("c")); },
  get(){ return idbFait(this, db => new Promise((ok, ko) => { const q = db.transaction("c").objectStore("c").get("courses"); q.onsuccess = () => ok(q.result); q.onerror = () => ko(q.error); })); },
  put(v){ return idbFait(this, db => new Promise((ok, ko) => { const tx = db.transaction("c", "readwrite"); tx.objectStore("c").put(v, "courses"); tx.oncomplete = () => ok(); tx.onerror = () => ko(tx.error); tx.onabort = () => ko(tx.error); })); }
};
const CS = {ready:false, saved:null, busy:false, off:false};
function flush(){ clearTimeout(saveT);
  const c = DB.prof.courses, js = CS.ready && !CS.off && Array.isArray(c) ? JSON.stringify(c) : null, inIdb = js !== null && js === CS.saved;
  DB.meta.maj = Date.now();
  const sans = () => JSON.stringify({...DB, prof:{...DB.prof, courses:undefined}});
  /* 4.14 : avec beaucoup de cours, la copie complète ne tient plus dans localStorage. Les cours partent dans IndexedDB juste après :
     on écrit le reste tout de suite, et on ne parle de stockage plein que si l'un des deux échoue vraiment. */
  try { localStorage.setItem(KEY, inIdb ? sans() : JSON.stringify(DB)); saveFail = false; } catch { let ok = false; if (js !== null && !inIdb) try { localStorage.setItem(KEY, sans()); ok = true; } catch {} if (!ok) { if (!saveFail) toast("Enregistrement impossible : le stockage du téléphone est plein."); saveFail = true; } }
  if (js !== null && !inIdb && !CS.busy) { CS.busy = true; CDB.put(JSON.parse(js)).then(() => { CS.saved = js; CS.busy = false; flush(); }).catch(() => { CS.busy = false; CS.off = true; flush(); }); }
}
const P = () => DB.prof;

/* ============================== MOTEUR DE CHARGE ============================== */
const state = {tab:"jour", sub:null, sel:null, open:null, edit:null, draft:{}, mode:null, scroll:{}, pick:null, onb:null, day:null};
