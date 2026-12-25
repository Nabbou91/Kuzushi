/* Kuzushi · cœur : données, moteur de charge, nutrition, IA.
   Tout fonctionne hors ligne ; les données restent sur l'appareil (localStorage). */
"use strict";
const VERSION = "2.146.0";
/* 2.124 : grand écran avec souris (PC) : mise en page et mots adaptés (« cet ordinateur », clic droit…) */
const PC = () => typeof matchMedia === "function" && matchMedia("(min-width:1000px) and (pointer:fine)").matches;
/* 2.125 : une phrase d'explication ne s'affiche qu'aux trois premières ouvertures de l'app (le reste du temps, l'écran reste nu) */
function hintOnce(k){ try { const ss = "kz-h-" + k, was = sessionStorage.getItem(ss); if (was != null) return was === "1";
  const n = +(localStorage.getItem("kuzushi.hint." + k) || 0), on = n < 3; if (on) localStorage.setItem("kuzushi.hint." + k, String(n + 1)); sessionStorage.setItem(ss, on ? "1" : "0"); return on; } catch { return true; } }
const ICI = () => PC() ? "cet ordinateur" : "ce téléphone";

/* ============================== ICÔNES ============================== */
const sv = (d, extra = "") => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" ${extra}>${d}</svg>`;
const I = {
  jour: sv('<rect x="3.5" y="5" width="17" height="15.5" rx="3.2"/><path d="M3.5 10h17M8 3v4M16 3v4"/><circle cx="12" cy="15.2" r="1.7" fill="currentColor" stroke="none"/>'),
  salle: sv('<path d="M2 12h20"/><rect x="5" y="6.5" width="3.2" height="11" rx="1.2"/><rect x="15.8" y="6.5" width="3.2" height="11" rx="1.2"/><rect x="2.6" y="9" width="2" height="6" rx=".8"/><rect x="19.4" y="9" width="2" height="6" rx=".8"/>'),
  tapis: sv('<rect x="3" y="3.5" width="18" height="17" rx="3.2"/><circle cx="12" cy="12" r="5.2"/><path d="M12 9.6v4.8M9.6 12h4.8"/>'),
  progres: sv('<path d="M4 4v16h16"/><path d="M7.5 15l3.5-4 3 2.6 4.5-5.6"/><path d="M15 8h3.5v3.5"/>'),
  plus: sv('<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2.2"/><circle cx="9" cy="17" r="2.2"/>'),
  check: sv('<path d="M5 12.5l4.5 4.5L19 7.5"/>', 'stroke-width="2.4"'),
  add: sv('<path d="M12 5v14M5 12h14"/>', 'stroke-width="2.2"'),
  ecole: sv('<path d="M3 5.5c3-1.2 6-1 9 1 3-2 6-2.2 9-1V19c-3-1-6-.8-9 1-3-1.8-6-2-9-1z"/><path d="M12 6.5V20"/>'),
  minus: sv('<path d="M5 12h14"/>', 'stroke-width="2.2"'),
  chev: sv('<path d="M9 5l7 7-7 7"/>'),
  eye: sv('<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>'),
  back: sv('<path d="M15 5l-7 7 7 7"/>', 'stroke-width="2.2"'),
  close: sv('<path d="M6 6l12 12M18 6L6 18"/>', 'stroke-width="2.2"'),
  play: sv('<path d="M8 5.5v13l10.5-6.5z" fill="currentColor"/>'),
  pause: sv('<path d="M8 5.5v13M16 5.5v13" stroke-width="3"/>'),
  skip: sv('<path d="M6 5.5l9 6.5-9 6.5z" fill="currentColor"/><path d="M18 5.5v13" stroke-width="2.4"/>'),
  bolt: sv('<path d="M13 2.5L5 13.5h6l-1 8 8-11h-6z"/>'),
  watch: sv('<rect x="6" y="6" width="12" height="12" rx="3.5"/><path d="M9 6l.6-3h4.8l.6 3M9 18l.6 3h4.8l.6-3M12 9.5V12l1.8 1.2"/>'),
  copy: sv('<rect x="8.5" y="8.5" width="11" height="11" rx="2.4"/><path d="M15.5 8.5V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v7.5a2 2 0 0 0 2 2h2.5"/>'),
  share: sv('<path d="M12 3.5v11M8 7.5l4-4 4 4"/><path d="M6 11v7.5a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2V11"/>'),
  download: sv('<path d="M12 4v11M8 11l4 4 4-4"/><path d="M5 19.5h14"/>'),
  upload: sv('<path d="M12 15.5v-11M8 8.5l4-4 4 4"/><path d="M5 19.5h14"/>'),
  info: sv('<circle cx="12" cy="12" r="8.5"/><path d="M12 11v5.5M12 7.6v.4"/>'),
  heart: sv('<path d="M12 19.5s-7.5-4.6-7.5-10A4.2 4.2 0 0 1 12 7a4.2 4.2 0 0 1 7.5 2.5c0 5.4-7.5 10-7.5 10z"/>'),
  stretch: sv('<circle cx="12" cy="4.6" r="1.9"/><path d="M4 9.5l8 1.5 8-1.5M12 11v4.5M12 15.5l-5 5M12 15.5l5 5"/>'),
  neck: sv('<circle cx="12" cy="7" r="3.5"/><path d="M10 10.5v3M14 10.5v3M5.5 20c.8-3.8 3.4-6 6.5-6s5.7 2.2 6.5 6"/><path d="M3.5 7h3M17.5 7h3"/>'),
  bike: sv('<circle cx="6" cy="16" r="3.5"/><circle cx="18" cy="16" r="3.5"/><path d="M6 16l4-7h5l3 7M10 9l3 7h-3M14 5.5h3"/>'),
  rules: sv('<path d="M7 4h10a2 2 0 0 1 2 2v13.5a.5.5 0 0 1-.8.4L15 18H7a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z"/><path d="M9 9h6M9 12.5h4"/>'),
  user: sv('<circle cx="12" cy="8.5" r="3.8"/><path d="M4.5 20c1.2-3.9 4-6 7.5-6s6.3 2.1 7.5 6"/>'),
  save: sv('<path d="M6 4h9.5L20 8.5V18a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z"/><path d="M8 4v4.5h7V4M8 20v-6h8v6"/>'),
  phone: sv('<rect x="6.5" y="2.5" width="11" height="19" rx="2.8"/><path d="M10.5 18.5h3"/>'),
  week: sv('<path d="M4 6h16M4 12h16M4 18h16"/><circle cx="8" cy="6" r="1.4" fill="currentColor"/><circle cx="15" cy="12" r="1.4" fill="currentColor"/><circle cx="10" cy="18" r="1.4" fill="currentColor"/>'),
  claude: sv('<path d="M12 3.5l1.8 6.7 6.7 1.8-6.7 1.8L12 20.5l-1.8-6.7L3.5 12l6.7-1.8z"/>'),
  flame: sv('<path d="M12 21c-3.6 0-6-2.5-6-5.8 0-3.5 2.6-5.2 3.4-8.7 2.3 1.4 3.2 3.4 3.2 5 1-.6 1.6-1.6 1.8-2.8 2 1.6 3.6 3.9 3.6 6.5C18 18.5 15.6 21 12 21z"/>'),
  ok: sv('<circle cx="12" cy="12" r="9"/><path d="M8 12.3l2.7 2.7L16 9.7"/>'),
  warn: sv('<path d="M12 3.5l9 16H3z"/><path d="M12 10v4.5M12 17v.3"/>')
};
const LOGO = '<img class="logo" src="icons/logo-256.png" alt="">'; /* 2.51 : le logo Tako (pieuvre à l'encre) */
const MARK = '<svg viewBox="190 190 644 644" aria-hidden="true"><path fill="#ec3f33" d="M811,415 L816,434 L821,452 L825,472 L828,491 L830,511 L831,531 L830,550 L827,570 L824,590 L818,609 L812,628 L804,646 L795,664 L785,681 L774,698 L762,714 L749,729 L735,743 L720,756 L705,769 L688,780 L671,791 L654,800 L636,808 L617,815 L598,821 L579,826 L559,830 L539,832 L520,833 L500,833 L480,831 L460,829 L440,825 L421,820 L402,814 L384,806 L366,798 L348,788 L332,777 L315,766 L300,753 L286,739 L272,725 L259,710 L248,693 L238,676 L228,658 L221,640 L214,622 L209,603 L205,584 L202,564 L201,545 L201,525 L202,506 L205,487 L208,468 L213,450 L219,432 L226,414 L234,397 L244,381 L254,366 L265,351 L276,336 L289,323 L302,311 L316,299 L330,288 L345,278 L360,269 L376,261 L392,254 L409,248 L426,243 L443,238 L460,235 L477,232 L494,231 L512,232 L529,234 L546,238 L563,243 L579,249 L594,257 L609,264 L623,273 L637,281 L651,289 L650,291 L636,282 L622,276 L606,272 L590,268 L574,267 L558,266 L543,266 L527,267 L512,268 L497,270 L482,272 L467,274 L453,278 L438,282 L424,288 L411,294 L398,302 L386,310 L374,319 L363,329 L353,340 L344,351 L335,362 L327,375 L320,387 L314,400 L309,413 L305,427 L302,440 L299,454 L298,467 L297,481 L297,494 L298,508 L299,521 L302,534 L305,547 L309,559 L313,572 L318,583 L324,595 L330,606 L337,617 L344,627 L352,637 L360,647 L369,656 L378,664 L388,672 L398,680 L408,687 L420,693 L431,698 L443,703 L454,707 L467,710 L479,712 L492,714 L504,715 L517,715 L529,714 L542,713 L554,711 L566,708 L578,704 L590,699 L602,694 L613,688 L624,682 L634,674 L644,666 L653,658 L662,649 L670,639 L678,629 L685,619 L691,608 L696,597 L701,585 L706,573 L709,561 L712,549 L714,536 L716,524 L718,511 L719,498 L718,485 L717,472 L715,460 L712,447 L710,440 L709,434 L709,427 L710,420 L712,414 L715,408 L718,402 L723,396 L728,392 L733,388 L739,384 L745,382 L752,380 L758,379 L765,379 L772,380 L778,382 L785,385 L791,388 L796,392 L801,397 L805,403 L808,409 Z"/></svg>';

Object.assign(I, {
  seances: sv('<rect x="4" y="3.5" width="16" height="17" rx="3"/><path d="M8 8.5h8M8 12h8M8 15.5h5"/>'),
  nutrition: sv('<path d="M7 3v7a2.5 2.5 0 0 0 5 0V3M9.5 3v18"/><path d="M17 21V3c-2 1.2-3 3.6-3 6.5V13h3"/>'),
  /* 2.50 : icônes de la barre d'onglets et la pieuvre du profil */
  tjour: sv('<path d="M2.5 16.5h19"/><path d="M6.2 16.5a5.8 5.8 0 0 1 11.6 0"/><path d="M12 6.2V3.8M5.4 9.4 3.7 7.7M18.6 9.4l1.7-1.7M7.5 20h9"/>'),
  tseances: sv('<circle cx="12" cy="15" r="5.6"/><path d="M7.3 12.1C6.3 9.4 7 4.6 12 4.6s5.7 4.8 4.7 7.5"/><path d="M9.5 10.2c-.3-1.6.3-3.3 2.5-3.3s2.8 1.7 2.5 3.3"/>'),
  tecole: sv('<path d="M2.5 9.2c3.4 0 6.8-1.6 9.5-5.2 2.7 3.6 6.1 5.2 9.5 5.2"/><path d="M5.2 9.6V20M18.8 9.6V20M3.2 20h17.6M4.6 13.2h14.8M10 20v-4.2h4V20"/>'),
  tjeu: sv('<circle cx="12" cy="4.6" r="2.2"/><circle cx="5.4" cy="18.6" r="2.2"/><circle cx="18.6" cy="18.6" r="2.2"/><circle cx="12" cy="12.2" r="2.2"/><path d="M12 6.8v3.2M10.4 13.8l-3.6 3.2M13.6 13.8l3.6 3.2"/>'),
  tcorps: sv('<rect x="3.8" y="3.8" width="16.4" height="16.4" rx="4.4"/><path d="M8 10a5.6 5.6 0 0 1 8 0"/><path d="M12 12.2l1.7-2.6"/>'),
  octo: sv('<path d="M7.2 13.2C6.4 8.4 8.6 4.6 12 4.6s5.6 3.8 4.8 8.6"/><path d="M7.2 13.2c-.4 2.2-1.8 3.4-3.4 3.4M9.6 13.8c.2 2.8-.8 4.8-2.6 5.8M12 14.2v5.6M14.4 13.8c-.2 2.8.8 4.8 2.6 5.8M16.8 13.2c.4 2.2 1.8 3.4 3.4 3.4"/><circle cx="10.3" cy="10.2" r=".9" fill="currentColor" stroke="none"/><circle cx="13.7" cy="10.2" r=".9" fill="currentColor" stroke="none"/>'),
  profil: sv('<circle cx="12" cy="8.5" r="3.8"/><path d="M4.5 20.5c1.2-3.6 4-5.5 7.5-5.5s6.3 1.9 7.5 5.5"/>'),
  pencil: sv('<path d="M14.5 5.5l4 4L8 20H4v-4z"/><path d="M12.5 7.5l4 4"/>'),
  trash: sv('<path d="M4.5 7h15M9.5 7V4.5h5V7M6.5 7l1 13h9l1-13"/>'),
  up: sv('<path d="M12 19V5M6 11l6-6 6 6"/>'),
  down: sv('<path d="M12 5v14M6 13l6 6 6-6"/>'),
  grip: sv('<path d="M5 7.5h14M5 12h14M5 16.5h14"/>', 'stroke-width="1.7"'),
  search: sv('<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/>'),
  image: sv('<rect x="3.5" y="4.5" width="17" height="15" rx="3"/><circle cx="9" cy="10" r="1.8"/><path d="M4 17l5-4.5 4 3.5 3-2.5 4 3.5"/>'),
  swap: sv('<path d="M4 8h14l-3.5-3.5M20 16H6l3.5 3.5"/>'),
  bell: sv('<path d="M6.5 16.5V11a5.5 5.5 0 0 1 11 0v5.5l1.6 2H4.9z"/><path d="M10 20.5a2.1 2.1 0 0 0 4 0"/>'),
  fiche: sv('<path d="M14 3.5H7.5A1.5 1.5 0 0 0 6 5v14a1.5 1.5 0 0 0 1.5 1.5h9A1.5 1.5 0 0 0 18 19V7.5z"/><path d="M14 3.5v4h4M9 12h6M9 15.5h4"/>'),
  cart: sv('<path d="M3.5 4.5h2.2l2 10a1.5 1.5 0 0 0 1.5 1.2h7.7a1.5 1.5 0 0 0 1.4-1.1l1.7-6.4H6.4"/><circle cx="9.6" cy="19.6" r="1.3"/><circle cx="16.6" cy="19.6" r="1.3"/>')
});

/* ============================== OUTILS ============================== */
const slug = slugify;
const $ = s => document.querySelector(s);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const ds = d => d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0");
const today = () => ds(new Date());
const pd = s => { const [y,m,d] = String(s).split("-").map(Number); return new Date(y, m-1, d); };
const addDays = (s, n) => { const d = pd(s); d.setDate(d.getDate()+n); return ds(d); };
const dayDiff = (a, b) => Math.round((pd(a) - pd(b)) / 864e5);
const mondayOf = s => { const d = pd(s); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return ds(d); };
const fmtDate = (s, o = {weekday:"short",day:"numeric",month:"short"}) => pd(s).toLocaleDateString("fr-FR", o).replace(/\./g, "");
const fk = x => x == null || !isFinite(x) ? "–" : (Math.round(x*100)/100).toLocaleString("fr-FR", {maximumFractionDigits:2});
const f1 = x => x == null || !isFinite(x) ? "–" : (Math.round(x*10)/10).toLocaleString("fr-FR", {minimumFractionDigits:1, maximumFractionDigits:1});
const n0 = x => Math.round(x).toLocaleString("fr-FR");
const rnd = (x, step) => Math.max(0, Math.round(x/step)*step);
const num = v => { const x = parseFloat(String(v ?? "").replace(/[\s  ]/g, "").replace(",", ".")); return isFinite(x) ? x : null; };
const fin = x => x == null || x === "" ? "" : String(x).replace(".", ",");
const lenOf = v => Math.max(1, String(v ?? "").length);
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const uid = p => p + "-" + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
const DAYN = ["Dimanche","Lundi","Mardi","Mercredi","Jeudi","Vendredi","Samedi"];
const ORDER = [1,2,3,4,5,6,0];
const mmss = s => { s = Math.max(0, Math.round(s)); return Math.floor(s/60) + ":" + String(s%60).padStart(2,"0"); };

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

/* ============================== STOCKAGE ============================== */
const KEY = "kuzushi.v1";
const PDEF = {name:"", sex:"h", age:null, height:null, startW:null, startD:null, goalW:null, goal:"masse", rate:0.5, activity:"assis",
  kcalManual:null, protManual:null, kcalAdj:0, hrmax:null, blockStart:null, reprise:false, coachNotes:"", weights:{}, comp:null,
  level:"inter", equip:"complete", ai:"claude", likes:"", dislikes:"", belt:"blanche", beltDate:null, matBefore:0, compClass:null, compGi:true, compCheck:null};
const emptyWeek = () => ({0:[],1:[],2:[],3:[],4:[],5:[],6:[]});
function fresh(){ return {v:2, prof:{...PDEF, blockStart:mondayOf(today())}, sessions:{}, order:[], week:emptyWeek(), dec:{}, logs:{}, checkins:{}, pains:[], techs:[], goals:[], tests:[], yagura:{off:{}, lock:{}, log:[], seen:{}, recup:null}, meta:{created:today(), gen2612:true}}; }
function normalize(o){
  if (!o || typeof o !== "object") return fresh();
  if (o.v === 2 && o.sessions) return {v:2, prof:{...PDEF, ...(o.prof || {})}, sessions:o.sessions, order:(o.order || Object.keys(o.sessions)).filter(id => o.sessions[id]), week:{...emptyWeek(), ...(o.week || {})}, logs:o.logs || {}, checkins:o.checkins || {}, pains:Array.isArray(o.pains) ? o.pains : [], techs:Array.isArray(o.techs) ? o.techs : [], goals:Array.isArray(o.goals) ? o.goals : [], tests:Array.isArray(o.tests) ? o.tests : [], yagura:{off:{}, lock:{}, log:[], seen:{}, recup:null, ...(o.yagura || {})}, exNotes:o.exNotes && typeof o.exNotes === "object" && !Array.isArray(o.exNotes) ? o.exNotes : {}, dec:o.dec && typeof o.dec === "object" && !Array.isArray(o.dec) ? o.dec : {}, meta:o.meta || {}};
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
function load(){ let o = null; try { o = JSON.parse(localStorage.getItem(KEY) || "null"); } catch {} return upgrade(normalize(o)); }
let DB = load();
let saveT = null, saveFail = false;
function persist(){ clearTimeout(saveT); saveT = setTimeout(flush, 200); }
/* 2.64 : les cours (P().courses, 40 à 80 Ko chacun) ne tiennent pas longtemps dans localStorage (environ 5 Mo pour tout) :
   ils vivent dans IndexedDB (base « kuzushi-cours »). En mémoire rien ne change, P().courses reste un tableau.
   Prudence : ils ne quittent localStorage qu'une fois la copie IndexedDB confirmée ; si IndexedDB ne marche pas, ils y restent. */
const CDB = {
  open(){ return this.p ||= new Promise((ok, ko) => { try { const r = indexedDB.open("kuzushi-cours", 1); r.onupgradeneeded = () => r.result.createObjectStore("c"); r.onsuccess = () => ok(r.result); r.onerror = () => ko(r.error); } catch (e) { ko(e); } }); },
  async get(){ const db = await this.open(); return new Promise((ok, ko) => { const q = db.transaction("c").objectStore("c").get("courses"); q.onsuccess = () => ok(q.result); q.onerror = () => ko(q.error); }); },
  async put(v){ const db = await this.open(); return new Promise((ok, ko) => { const tx = db.transaction("c", "readwrite"); tx.objectStore("c").put(v, "courses"); tx.oncomplete = () => ok(); tx.onerror = () => ko(tx.error); tx.onabort = () => ko(tx.error); }); }
};
const CS = {ready:false, saved:null, busy:false, off:false};
function flush(){ clearTimeout(saveT);
  const c = DB.prof.courses, js = CS.ready && !CS.off && Array.isArray(c) ? JSON.stringify(c) : null, inIdb = js !== null && js === CS.saved;
  try { localStorage.setItem(KEY, inIdb ? JSON.stringify({...DB, prof:{...DB.prof, courses:undefined}}) : JSON.stringify(DB)); saveFail = false; } catch { if (!saveFail) toast("Enregistrement impossible : le stockage du téléphone est plein."); saveFail = true; }
  if (js !== null && !inIdb && !CS.busy) { CS.busy = true; CDB.put(JSON.parse(js)).then(() => { CS.saved = js; CS.busy = false; flush(); }).catch(() => { CS.busy = false; CS.off = true; }); }
}
/* Au démarrage : on reprend les cours rangés dans IndexedDB (ceux encore dans localStorage, plus récents, l'emportent) */
(function coursesLoad(){ const boot = Array.isArray(DB.prof.courses);
  const done = () => { CS.ready = true; if (Array.isArray(DB.prof.courses)) persist(); };
  try { CDB.get().then(v => {
    if (Array.isArray(v)) { CS.saved = JSON.stringify(v);
      if (!boot) { const mem = DB.prof.courses || []; DB.prof.courses = [...v.filter(x => !mem.some(m => m.id === x.id)), ...mem];
        setTimeout(() => { try { if (typeof vSync === "function") vSync(); if (typeof render === "function" && document.getElementById("view")) render(); } catch {} }, 0); } }
    done(); }).catch(() => { CS.off = true; done(); }); } catch { CS.off = true; done(); }
})();
try { navigator.storage?.persist?.(); } catch {}
const P = () => DB.prof;
const S = id => DB.sessions[id] || null;
const sessions = (type) => DB.order.map(id => DB.sessions[id]).filter(s => s && (!type || s.type === type));
const logId = (date, kind) => date + "_" + kind;
const getLog = (date, kind) => DB.logs[logId(date, kind)] || null;
function putLog(doc){ doc.savedAt = Date.now(); DB.logs[logId(doc.date, doc.kind)] = doc; persist(); }
const allLogs = () => Object.values(DB.logs);
function addSession(s){ DB.sessions[s.id] = s; if (!DB.order.includes(s.id)) DB.order.push(s.id);
  /* créée depuis le « + » d'un jour de la semaine type : elle y est tout de suite */
  if (state.newD != null) { DB.week[state.newD] = dayInsert(dayIds(state.newD), s.id); state.newD = null; }
  persist(); return s; }
/* Suppression réversible : on garde de quoi tout remettre en place (ordre, jours de la semaine). */
function removeSession(id){ const snap = {s:DB.sessions[id], at:DB.order.indexOf(id), week:{}}; for (const d in DB.week) { const i = DB.week[d].indexOf(id); if (i >= 0) snap.week[d] = i; }
  delete DB.sessions[id]; DB.order = DB.order.filter(x => x !== id); for (const d in DB.week) DB.week[d] = DB.week[d].filter(x => x !== id); persist(); return snap; }
function restoreSession(snap){ if (!snap?.s) return; DB.sessions[snap.s.id] = snap.s; DB.order.splice(Math.max(0, Math.min(snap.at, DB.order.length)), 0, snap.s.id); for (const d in snap.week) DB.week[d].splice(Math.min(snap.week[d], DB.week[d].length), 0, snap.s.id); persist(); }

/* ============================== TYPES DE SÉANCE ============================== */
const TYPES = {
  salle:{n:"Salle", ic:"salle", col:"var(--salle)", colt:"var(--salle-t)"},
  combat:{n:"Tapis", ic:"tapis", col:"var(--tapis)", colt:"var(--tapis-t)"},
  cardio:{n:"Cardio", ic:"bike", col:"var(--cardio)", colt:"var(--cardio-t)"},
  mobilite:{n:"Mobilité", ic:"stretch", col:"var(--souple)", colt:"var(--souple-t)"}
};
const softCombat = s => s.type === "combat" && (s.mode === "flow" || s.mode === "technique");
/* 2.116 : couleur et icône choisies pour une séance (s.col, s.ic) ; sinon celles de son type */
const SCOL = {salle:"var(--salle)", tapis:"var(--tapis)", jjb:"var(--jjb)", cardio:"var(--cardio)", souple:"var(--souple)", gris:"var(--ink3)", blue:"var(--blue)", yellow:"var(--yellow)", verm:"var(--verm)"};
const SICO = ["salle", "tapis", "bike", "stretch", "bolt", "flame", "heart", "neck", "watch", "octo"];
const colOf = s => !s ? "var(--ink3)" : SCOL[s.col] || (softCombat(s) ? "var(--jjb)" : TYPES[s.type].col);
const discOf = s => CATALOG.DISC.find(d => d.id === s.disc) || CATALOG.DISC[CATALOG.DISC.length - 1];
function subOf(s){
  if (s.type === "salle") return `${s.ex.length} exercice${s.ex.length > 1 ? "s" : ""}${s.dur ? " · " + s.dur + " min" : ""}`;
  if (s.type === "combat") return `${discOf(s).n} · ${(CATALOG.MODES[s.mode] || CATALOG.MODES.normal).n.toLowerCase()}${s.dur ? " · " + s.dur + " min" : ""}`;
  if (s.type === "cardio") return `${(CATALOG.CARDIO[s.proto] || CATALOG.CARDIO.libre).n}${s.machine ? " · " + s.machine.toLowerCase() : ""} · ${s.dur} min`;
  return `${(s.items || []).length} étirements · ${s.dur || 10} min`;
}

/* ============================== SEMAINE ============================== */
const dayIds = dow => (DB.week[dow] || []).filter(id => DB.sessions[id]);
const daySess = dow => dayIds(dow).map(S);
/* 2.146 : deux semaines à ne pas confondre. La semaine type (DB.week, par jour de la semaine) dit ce qui revient ; idsOn(date) dit ce qui
   est prévu à une date précise : la semaine type, plus ce qui a été changé pour ce jour-là seulement.
   DB.dec["AAAA-MM-JJ"] = {out:[séances parties ailleurs], in:[séances venues d'ailleurs], o:[l'ordre], au:{séance:jour d'où Tako l'a ramenée}}. */
const dowOn = dow => addDays(mondayOf(today()), (dow + 6) % 7);
function idsOn(d){
  const L = dayIds(pd(d).getDay()), z = DB.dec?.[d]; if (!z) return L;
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
/* 2.58.1 : le bloc de 12 semaines repart tout seul (semaine 1, puis la décharge en semaine 7, et ainsi de suite), même si on
   oublie de le relancer : sinon, plus aucune décharge après la semaine 12. Le mode reprise ne vaut que pour le premier bloc. */
const block0 = () => P().blockStart || mondayOf(DB.meta.created || today());
const blockN = (d = wday()) => Math.max(0, Math.floor(dayDiff(d, block0()) / 84));
const blockStart = (d = wday()) => addDays(block0(), 84 * blockN(d));
const blockWeek = (d = wday()) => Math.floor(dayDiff(d, blockStart(d)) / 7) + 1;
const reprise = () => !!P().reprise && blockN() === 0;
const inReprise = () => reprise() && blockWeek() >= 1 && blockWeek() <= 6;
const hrmax = () => num(P().hrmax) || (num(P().age) ? 220 - num(P().age) : 190);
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

/* ============================== NUTRITION ============================== */
const PAL = {assis:1.35, debout:1.5, physique:1.7};
const ACTN = {assis:"Assis la plupart du temps", debout:"Debout, je bouge pas mal", physique:"Travail physique"};
const GOALS = {masse:"Prise de masse", seche:"Sèche", maintien:"Maintien", perf:"Performance"};
/* MET moyens sur toute la séance, pauses comprises (Compendium 2024 : musculation 3,5 à 6 ; un cours de tapis mêle échauffement, technique et rounds). */
function sessMet(s){ if (s.type === "salle") return 4; if (s.type === "combat") return (CATALOG.MODES[s.mode] || CATALOG.MODES.normal).met; if (s.type === "cardio") return ({"4x4":8, z2:6, rounds:9, frac:9, libre:7})[s.proto] || 7; return 2.3; }
const sessKcal = (s, kg) => Math.max(0, sessMet(s) - 1) * kg * (num(s.dur) || 60) / 60;
function curW(){ const w = weights(); const a = avgWin(0, 6); return a ?? (w.length ? w[w.length-1][1] : null) ?? num(P().startW) ?? 75; }
function bmr(){ const p = P(), w = curW(), h = num(p.height) || (p.sex === "f" ? 165 : 177), a = num(p.age) || 28; return 10*w + 6.25*h - 5*a + (p.sex === "f" ? -161 : 5); }
const dayEx = dow => sessOn(dowOn(dow)).reduce((a, s) => a + sessKcal(s, curW()), 0);
const weekAvgEx = () => ORDER.reduce((a, d) => a + dayEx(d), 0) / 7;
function goalDelta(){ const p = P(), r = num(p.rate) || .5; return p.goal === "masse" ? r * 1100 : p.goal === "seche" ? -r * 1100 : p.goal === "perf" ? 150 : 0; }
/* Besoin du jour : métabolisme de base × activité quotidienne + séances (moitié du jour, moitié de la moyenne de la semaine, pour lisser) + objectif. */
function kcalParts(dow){
  const p = P(), base = bmr() * (PAL[p.activity] || 1.35), de = dayEx(dow), wa = weekAvgEx();
  return {base, sport:.5 * de + .5 * wa, day:de, goal:goalDelta(), adj:num(p.kcalAdj) || 0};
}
function kcalFor(dow){
  const p = P(), k = kcalParts(dow);
  if (num(p.kcalManual)) return Math.round((num(p.kcalManual) + .5 * (k.day - weekAvgEx())) / 50) * 50;
  /* plancher de sécurité : jamais sous le métabolisme de base + 10 % */
  return Math.round(Math.max(bmr() * 1.1, k.base + k.sport + k.goal + k.adj) / 50) * 50;
}
function protFor(){ const p = P(); if (num(p.protManual)) return num(p.protManual); return Math.round(curW() * ({masse:2, seche:2.2, maintien:1.8, perf:1.8}[p.goal] || 2) / 5) * 5; }
/* Lipides à 35 % (27 % avant la 2.22) : à calories égales, beaucoup moins de volume dans l'assiette.
   Les glucides restent largement au-dessus de 5 g par kg, ce qu'il faut pour le tapis. */
/* Horaires des cours (réglés à la configuration, modifiables dans le profil). La collation tombe 2 h avant. */
const CLS_START = [["18:00","18 h"],["18:30","18 h 30"],["19:00","19 h"],["19:30","19 h 30"],["20:00","20 h"]];
const CLS_END = [["20:30","20 h 30"],["21:00","21 h"],["21:30","21 h 30"],["22:00","22 h"],["22:30","22 h 30"]];
const clsStart = () => P().classStart || "19:00", clsEnd = () => P().nClassEnd || "21:30";
const hmShift = (hm, min) => { const [h, m] = hm.split(":").map(Number), t = ((h * 60 + m + min) % 1440 + 1440) % 1440; return String(Math.floor(t / 60)).padStart(2, "0") + ":" + String(t % 60).padStart(2, "0"); };
const hmTxt = hm => { const [h, m] = hm.split(":").map(Number); return m ? `${h} h ${String(m).padStart(2, "0")}` : `${h} h`; };
const colAt = () => hmShift(clsStart(), -120);
function macros(dow){ const k = kcalFor(dow), pr = protFor(), fat = Math.round(Math.max(curW() * .8, k * .35 / 9) / 5) * 5; return {k, pr, fat, carb:Math.max(0, Math.round((k - pr*4 - fat*9) / 4 / 5) * 5)}; }

/* ============================== POIDS ============================== */
function weights(){ return Object.entries(P().weights || {}).map(([d, v]) => [d, num(v)]).filter(x => x[1]).sort((a, b) => a[0] < b[0] ? -1 : 1); }
function avgWin(from, to){ const v = weights().filter(([d]) => { const x = dayDiff(today(), d); return x >= from && x <= to; }).map(x => x[1]); return v.length >= 3 ? v.reduce((a, b) => a + b, 0) / v.length : null; }
function weightStats(){
  const p = P(), a1 = avgWin(0, 6), a0 = avgWin(7, 13), w = weights(), last = w.length ? w[w.length-1][1] : null;
  const r = num(p.rate) || .5, t = p.goal === "masse" ? r : p.goal === "seche" ? -r : 0, tol = p.goal === "masse" || p.goal === "seche" ? Math.max(.15, r * .5) : .3;
  let msg = "Pèse-toi chaque matin à jeun, après les toilettes. La tendance apparaît après deux semaines.", d = null, tone = "", adj = 0;
  if (a1 != null && a0 != null) {
    d = a1 - a0; const v = (d >= 0 ? "+" : "−") + f1(Math.abs(d)), obj = t ? `l'objectif de ${t > 0 ? "+" : "−"}${f1(Math.abs(t))} kg` : "le maintien";
    if (d < t - tol) { adj = 150; msg = `${v} kg en une semaine : en dessous de ${obj}. Ajoute environ 150 kcal par jour.`; tone = "warn"; }
    else if (d > t + tol) { adj = -150; msg = `${v} kg en une semaine : au-dessus de ${obj}. Enlève environ 150 kcal par jour.`; tone = "warn"; }
    else msg = `${v} kg en une semaine : dans ${obj}. Ne change rien.`;
  }
  return {a1, a0, last, d, msg, tone, adj};
}

/* ============================== MOTEUR DE CHARGE ============================== */
const state = {tab:"jour", sub:null, sel:null, open:null, edit:null, draft:{}, mode:null, scroll:{}, pick:null, onb:null, day:null};
const cs = () => S(state.sel);
/* Journée en cours de saisie : aujourd'hui, ou un jour passé choisi depuis l'écran du jour (séance oubliée). Jamais dans le futur. */
const wday = () => state.day && state.day < today() ? state.day : today();
const pastDay = () => wday() !== today();
function cur(){ const s = state.sel; return getLog(wday(), s) || {kind:s, date:wday(), sets:{}, forme:ygGym(s) === "fatigue" || (wday() === today() && !ygState().etat && lowReady()) ? "fatigue" : "normal"}; }
/* Historique d'un exercice : toutes séances confondues, pour qu'on puisse le déplacer d'une séance à l'autre. */
let exTo = null;
const exLogs = ex => allLogs().filter(d => d.sets && d.sets[ex.k] && d.date < (exTo || wday())).sort((a, b) => a.date < b.date ? 1 : -1);
/* Mode fatigué : une série de moins, charges gardées (on baisse le volume avant l'intensité). Récupération Yagura = décharge. */
function modifiers(c){ const w = blockWeek(c?.date || wday()), yg = !!c && c.date === today() ? ygGym(c.kind) : null, recup = yg === "recup", taper = yg === "taper", deload = w === 7 || recup, tired = c?.forme === "fatigue"; return {deload, recup, taper, tired, f:deload ? .9 : 1}; }
function setsToday(ex, c){ const m = modifiers(c); return m.deload || m.taper ? Math.ceil(ex.s/2) : m.tired ? Math.max(2, ex.s - 1) : ex.s + (c && c.date === today() && typeof ygPlus === "function" && ygPlus(c.kind) === ex.k ? 1 : 0); }
/* Exercices du jour : remplacements « juste aujourd'hui » et mode express appliqués. */
function exsToday(x, c){ let L = x.ex.map(e => c?.swap?.[e.k] ? {...c.swap[e.k], ss:e.ss, from:e.k} : e); if (c?.express) L = L.slice(0, 3).map(e => ({...e, s:Math.min(e.s, 3), rest:Math.min(e.rest, 120), ss:null})); return L; }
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
const doneSets = (c, ex) => ((c.sets || {})[ex.k] || []).filter(x => x && x.done);
function lastSets(ex){ for (const d of exLogs(ex)) { const a = d.sets[ex.k].filter(x => x && x.done && (noLoad(ex) ? num(x.r) != null : num(x.kg) != null)); if (a.length) return {date:d.date, sets:a}; } return null; }
function refBeforeBlock(ex){
  const bs = blockStart(), d = exLogs(ex).filter(x => x.date < bs).find(x => x.sets[ex.k].some(s => s && s.done && num(s.kg) != null));
  if (d) { const a = d.sets[ex.k].filter(s => s && s.done && num(s.kg) != null); return num(a[a.length-1].kg); }
  return ex.start ?? null;
}
function wasHard(ex, h){ if (!h) return false; const rs = h.sets.map(x => num(x.r) || 0), rirs = h.sets.map(x => x.rir).filter(x => x != null); return rs.some(r => r < ex.r[0]) || (rirs.length && Math.min(...rirs) < ex.rir[0] - 1); }
function suggest(ex, c){ return painAdjust(ex, suggestReprise(ex, c)); }
/* 2.142 : la charge proposée un jour à venir, en comptant ce qui a été fait aujourd'hui */
function suggestAt(ex, c){ exTo = c.date; try { return suggest(ex, c); } finally { exTo = null; } }
function suggestReprise(ex, c){
  const out = suggestBase(ex, c);
  if (!inReprise() || noLoad(ex)) return out;
  const w = blockWeek(), ref = refBeforeBlock(ex), h = lastSets(ex), inBlock = h && h.date >= blockStart(), m = modifiers(c);
  if (ref == null) return w <= 2 && !inBlock ? {...out, why:out.why + " Reprise : prends nettement plus léger qu'avant ta pause."} : out;
  let kg = out.kg, why = out.why;
  if (w === 1 && !inBlock) { kg = rnd(ref * .70, ex.step); why = `Reprise, semaine 1 : 70 % de ta charge d'avant la pause (${fk(ref)} kg). Garde au moins 3 reps en réserve et soigne la technique.`; }
  else if (w === 2) { if (!(inBlock && wasHard(ex, h))) { const t = rnd(ref * .85, ex.step); if (kg == null || kg < t) { kg = t; why = `Reprise, semaine 2 : 85 % de ta charge d'avant la pause (${fk(ref)} kg). Garde 2-3 reps en réserve.`; } } }
  else if (w >= 3 && inBlock && !wasHard(ex, h) && kg != null && kg < ref) { const fast = Math.min(rnd(ref, ex.step), num(h.sets[h.sets.length-1].kg) + 2 * ex.step); if (fast > kg) { kg = fast; why += ` Retour progressif vers ta charge d'avant la pause (${fk(ref)} kg) : double palier.`; } }
  if (kg !== out.kg && m.f !== 1) kg = rnd(kg * m.f, ex.step);
  return {...out, kg, why};
}
function suggestBase(ex, c){
  const h = lastSets(ex), m = modifiers(c); let kg = null, why = "", reps = ex.r[1];
  const u = repsLabel(ex);
  if (noLoad(ex)) {
    if (!h) return {kg:null, reps:ex.r[0], why:`Première fois : vise ${rangeTxt(ex)} ${u} en gardant ${rirTxt(ex)} en réserve.`};
    const rs = h.sets.map(x => num(x.r) || 0), rirs = h.sets.map(x => x.rir).filter(x => x != null), minR = rirs.length ? Math.min(...rirs) : null;
    const full = h.sets.length >= ex.s, top = full && rs.every(r => r >= ex.r[1]) && (minR == null || minR >= ex.rir[0]);
    reps = clamp((rs[0] || ex.r[0]) + repStep(ex), ex.r[0], ex.r[1]);
    why = (top ? "Haut de la fourchette partout : ajoute du lest ou passe à une variante plus dure." : `Vise ${reps} ${u} à la première série.`);
    if (m.deload) why += " Semaine de décharge : moitié des séries.";
    return {kg:null, reps, why, last:h};
  }
  if (!h) {
    if (ex.start != null) { kg = ex.start; why = "Charge de départ proposée. Si tu as progressé, ajuste avec + et −."; }
    else return {kg:null, reps, why:ex.t === "carry" ? `Pas encore de charge notée : prends un poids que tu portes sur ${ex.r[1]} m en gardant de la marge. Le conseil s'ajuste après la 1re série.` : `Pas encore de charge notée : prends un poids que tu soulèves ${hintOf(ex)} fois au maximum. Le conseil s'ajuste après la 1re série.`};
  } else {
    const last = num(h.sets[h.sets.length-1].kg), rs = h.sets.map(x => num(x.r) || 0);
    const rirs = h.sets.map(x => x.rir).filter(x => x != null), minR = rirs.length ? Math.min(...rirs) : null;
    const full = h.sets.length >= ex.s, lo = ex.rir[0], okR = minR == null || minR >= lo;
    const hard = rs.some(r => r < ex.r[0]) || (minR != null && minR < lo - 1);
    reps = Math.min(ex.r[1], Math.max(ex.r[0], (rs[0] || ex.r[0]) + (hard ? 0 : 1)));
    if (hard) { kg = rnd(last * .93, ex.step); why = "C'était trop dur la dernière fois : on redescend un peu."; reps = ex.r[1]; }
    else if (ex.t === "carry") { if (full && minR != null && minR >= 2) { kg = last + ex.step; why = `Les ${ex.s} allers avec de la marge : +${fk(ex.step)} kg.`; } else { kg = last; why = "Même charge : vise environ 10 m de marge à chaque aller."; } reps = ex.r[1]; }
    else if (ex.t === "explo") { reps = ex.r[1]; if (full && okR && minR != null) { kg = last + ex.step; why = `Toutes les séries rapides avec ${lo} reps en réserve : +${fk(ex.step)} kg.`; } else { kg = last; why = minR == null ? "Même charge : note ta réserve à chaque série pour progresser." : `Même charge : il faut ${lo} reps en réserve partout avant de monter.`; } }
    else if (full && rs.every(r => r >= ex.r[1]) && okR) { kg = last + ex.step; why = `Haut de la fourchette partout : +${fk(ex.step)} kg, repars à ${ex.r[0]} ${u}.`; reps = ex.r[0]; }
    else { kg = last; why = `Même charge : ajoute une rep là où tu n'es pas à ${ex.r[1]}.`; }
  }
  if (m.f !== 1 && kg != null) { const b = kg; kg = rnd(kg * m.f, ex.step); why += m.deload ? ` Semaine de décharge : ${fk(b)} → ${fk(kg)} kg.` : ` Mode fatigué : ${fk(b)} → ${fk(kg)} kg.`; }
  return {kg, reps, why:why.trim(), last:h};
}
function live(ex, c, sug){
  const arr = doneSets(c, ex), n = setsToday(ex, c), u = repsLabel(ex);
  if (!arr.length) return noLoad(ex) ? {t:`Série 1 : vise ${sug.reps ?? rangeTxt(ex)} ${u} avec ${rirTxt(ex)} en réserve.`} : sug.kg != null ? {t:`Série 1 : ${fk(sug.kg)} ${unitOf(ex)}, vise ${rangeTxt(ex)} ${u} avec ${rirTxt(ex)} en réserve.`} : {t:"Fais ta première série, puis touche la réserve qu'il te restait : je règle la suivante."};
  if (arr.length >= n) return {t:"Exercice terminé. Tes réserves règlent la prochaine séance.", done:1};
  const s = arr[arr.length-1], kg = num(s.kg), r = num(s.r) || 0;
  if (noLoad(ex)) {
    if (s.rir == null) return {t:`Même objectif pour la série ${arr.length + 1}.`};
    if (r < ex.r[0] || s.rir < ex.rir[0] - 1) return {t:`Trop dur : vise ${Math.max(1, r - repStep(ex))} ${u} et prends 30 s de repos en plus.`, w:1};
    if (s.rir > ex.rir[1] + 1) return {t:`Trop facile : vise ${r + 2 * repStep(ex)} ${u} pour la série ${arr.length + 1}, ou ralentis la descente.`};
    return {t:`Parfait : même objectif pour la série ${arr.length + 1}.`};
  }
  if (kg == null) return {t:"Note la charge pour avoir le conseil suivant."};
  if (s.rir == null) return {t:`Garde ${fk(kg)} ${unitOf(ex)}.`, kg};
  if (r < ex.r[0] || s.rir < ex.rir[0] - 1) { const k = rnd(kg * .93, ex.step); return {t:`Trop dur : passe à ${fk(k)} ${unitOf(ex)} pour la série ${arr.length + 1}.`, w:1, kg:k}; }
  if (ex.t === "explo" && s.rir < ex.rir[0]) return {t:`Garde ${fk(kg)} kg. Si la barre ralentit à la prochaine série, arrête l'exercice.`, w:1, kg};
  if (s.rir > ex.rir[1] + 1) return {t:`Trop facile : monte à ${fk(kg + ex.step)} ${unitOf(ex)} pour la série ${arr.length + 1}.`, kg:kg + ex.step};
  return {t:`Parfait : garde ${fk(kg)} ${unitOf(ex)} pour la série ${arr.length + 1}.`, kg};
}
const e1rm = s => { const kg = num(s.kg), r = num(s.r); if (kg == null || !r) return null; return kg * (1 + (r + (s.rir ?? 0)) / 30); };
/* 2.142 : avec du lest, c'est tout le corps qu'on soulève : le max estimé se calcule sur ton poids plus le lest, puis on enlève ton poids
   (avant, 10 kg de lest pour 5 tractions donnaient 12 kg ; c'est plutôt 25). Le poids est gardé en mémoire tant que les pesées ne changent pas. */
const lestW = () => { const w = P().weights; if (lestW.w !== w || lestW.d !== today()) { lestW.w = w; lestW.d = today(); lestW.v = curW(); } return lestW.v; };
const e1lest = x => { const kg = num(x.kg), r = num(x.r); if (kg == null || !r) return null; const w = lestW(); return Math.max(0, (w + kg) * (1 + (r + (x.rir ?? 0)) / 30) - w); };
const scoreOf = (ex, x) => noLoad(ex) ? num(x.r) : ex.t === "carry" ? num(x.kg) : ex.load === "lest" ? e1lest(x) : e1rm(x);
const bestOf = (d, ex) => { const v = ((d.sets || {})[ex.k] || []).filter(x => x && x.done).map(x => scoreOf(ex, x)).filter(Boolean); return v.length ? Math.max(...v) : 0; };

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

/* ============================== IA (Claude ou ChatGPT, sur le compte de l'utilisateur) ============================== */
const AI = {
  claude:{n:"Claude", url:q => "https://claude.ai/new?q=" + encodeURIComponent(q), base:"https://claude.ai/new"},
  chatgpt:{n:"ChatGPT", url:q => "https://chatgpt.com/?q=" + encodeURIComponent(q), base:"https://chatgpt.com/"}
};
const aiName = () => (AI[P().ai] || AI.claude).n;
function aiSend(prompt){
  const a = AI[P().ai] || AI.claude;
  try { navigator.clipboard?.writeText(prompt).catch(() => {}); } catch {}
  window.open(prompt.length < 5500 ? a.url(prompt) : a.base, "_blank", "noopener");
}
const EX_JSON = `{"n":"Nom de l'exercice","t":"hyp","load":"kg","bar":false,"s":3,"r":[8,12],"rir":[1,2],"rest":90,"step":2.5,"u":"","cue":"Consignes d'exécution en 2-3 phrases.","tips":["Conseil 1","Conseil 2","Conseil 3"]}`;
const EX_RULES = `Règles du JSON : "t" vaut "explo" (exercice de vitesse, peu de reps), "hyp" (force et muscle) ou "carry" (porté, reps en mètres) ; "load" vaut "kg" (barre, machine, kettlebell), "hal" (kg par haltère), "lest" (kg ajoutés au poids du corps) ou "aucune" (poids du corps ou élastique) ; "bar" vaut true si c'est une barre olympique de 20 kg ; "s" = séries ; "r" = fourchette de reps ; "rir" = reps gardées en réserve en fin de série ; "rest" = repos en secondes ; "step" = palier de charge en kg ; "u" vaut "s" si les reps sont des secondes, sinon "". Textes en français, tutoiement.`;
function profileText(){
  const p = P(), ws = weightStats(), w = ws.a1 ?? ws.last ?? num(p.startW);
  const who = [p.name && `prénom ${p.name}`, p.sex === "f" ? "femme" : "homme", p.age && `${p.age} ans`, p.height && `${p.height} cm`, w && `${f1(w)} kg`, `objectif : ${GOALS[p.goal].toLowerCase()}${p.goal === "masse" || p.goal === "seche" ? ` (${f1(num(p.rate) || .5)} kg par semaine)` : ""}`, p.goalW && `poids visé ${p.goalW} kg`, `niveau ${({debutant:"débutant", inter:"intermédiaire", avance:"avancé"})[p.level] || "intermédiaire"} en musculation`, `matériel : ${({complete:"salle complète", basique:"salle basique (haltères, banc, barre de traction)", maison:"à la maison (haltères, élastiques, barre de traction)"})[p.equip] || "salle complète"}`].filter(Boolean).join(", ");
  const wk = ORDER.map(d => DAYN[d] + " : " + (daySess(d).filter(s => s.type !== "mobilite").map(s => s.type === "salle" ? "salle " + s.name : s.type === "combat" ? discOf(s).n + " (" + (CATALOG.MODES[s.mode] || CATALOG.MODES.normal).n.toLowerCase() + ")" : s.name).join(" + ") || "repos")).join(" ; ");
  return `Je pratique le JJB et/ou le grappling no-gi, et la musculation. Moi : ${who}.\n${p.coachNotes ? "À savoir : " + p.coachNotes + "\n" : ""}${activePains().length ? "Douleurs en cours : " + activePains().map(x => `${ZONES[x.zone].n.toLowerCase()}${x.side && x.side !== "deux" ? " " + x.side : ""} ${painLevel(x)}/10 depuis le ${fmtDate(x.start, {day:"numeric", month:"long"})}`).join(", ") + "\n" : ""}${(DB.techs || []).filter(t => t.status !== "sparring").length ? "Techniques que je travaille : " + DB.techs.filter(t => t.status !== "sparring").slice(0, 8).map(t => `${t.n} (${t.pos.toLowerCase()})`).join(", ") + "\n" : ""}${p.likes ? "Exercices que je veux garder : " + p.likes + "\n" : ""}${p.dislikes ? "Exercices à éviter : " + p.dislikes + "\n" : ""}Ma semaine : ${wk}.`;
}
function promptExercise(name, sessName){
  return `${profileText()}\n\nJe veux ajouter l'exercice « ${name} » à ma séance de salle${sessName ? " « " + sessName + " »" : ""}.\n1. Explique-moi comment bien l'exécuter (placement, mouvement, erreurs fréquentes, ce que je dois sentir).\n2. Dis-moi ce qu'il apporte pour le JJB et le grappling.\n3. Propose les séries, reps, réserve et repos adaptés à mon objectif.\n\nTermine ta réponse par ce bloc JSON rempli, entre trois accents graves, pour que je le colle dans mon app Tako :\n\`\`\`json\n{"kuzushi":"exercice",${EX_JSON.slice(1)}\n\`\`\`\n${EX_RULES}`;
}
function promptProgram(n){
  const own = sessions("salle").flatMap(s => s.ex.map(e => e.n));
  return `${profileText()}\n\nConstruis-moi ${n} séance${n > 1 ? "s" : ""} de salle par semaine, pensée${n > 1 ? "s" : ""} pour un pratiquant de JJB et de grappling : explosivité, force, chaîne postérieure, tirage, cou et grip, sans me fatiguer pour le tapis. ${own.length ? "Mes exercices actuels : " + own.join(", ") + ". Garde ceux qui sont pertinents." : ""}\nExplique en quelques lignes la logique du programme et comment placer les séances par rapport au combat.\n\nTermine ta réponse par ce bloc JSON rempli, entre trois accents graves, pour que je le colle dans mon app Tako :\n\`\`\`json\n{"kuzushi":"programme","seances":[{"name":"Nom de la séance","ex":[${EX_JSON}]}]}\n\`\`\`\n${EX_RULES} 4 à 7 exercices par séance, l'exercice explosif en premier.`;
}
function promptSession(s){
  return `${profileText()}\n\nVoici ma séance de salle « ${s.name} » :\n${s.ex.map(e => `- ${e.n} : ${e.s} × ${rangeTxt(e)} ${repsLabel(e)}, réserve ${rirTxt(e)}, repos ${e.rest} s`).join("\n")}\n\nAnalyse-la pour le JJB, le grappling et mon objectif. Corrige ce qui ne va pas (ordre, volume, exercices manquants ou inutiles), en gardant au maximum mes choix. Explique tes changements.\n\nTermine ta réponse par la séance corrigée dans ce bloc JSON, entre trois accents graves, pour que je le colle dans mon app Tako :\n\`\`\`json\n{"kuzushi":"seance","name":"${s.name.replace(/"/g, "")}","ex":[${EX_JSON}]}\n\`\`\`\n${EX_RULES}`;
}
function promptCoach(q, extra = ""){
  const recent = allLogs().sort((a, b) => a.date < b.date ? 1 : -1).slice(0, 12).map(d => { const s = S(d.kind); if (!s) return "";
    if (s.type === "salle") return `${d.date} salle ${s.name} (forme ${d.forme || "normal"}) : ` + exsToday(s, d).map(ex => { const a = doneSets(d, ex); return a.length ? ex.n + " " + a.map(x => (noLoad(ex) ? "" : x.kg + "×") + x.r + (x.rir != null ? " R" + x.rir : "")).join(", ") : ""; }).filter(Boolean).join(" ; ");
    return `${d.date} ${s.name}${d.minutes ? " " + d.minutes + " min" : ""}${d.rpe ? ", RPE " + d.rpe : ""}${d.tags?.length ? ", thèmes " + d.tags.join("/") : ""}${d.notes ? ", notes : " + String(d.notes).slice(0, 240) : ""}${d.watch?.avg ? `, FC moy. ${d.watch.avg} max ${d.watch.max}` : ""}`; }).filter(Boolean).join("\n");
  const ls = loadStats(), rd = readiness(checkin());
  return `${profileText()}\n${rd != null ? `Forme ce matin : ${f1(rd)}/5 (sommeil ${sleepOf(checkin()) != null ? hh(sleepOf(checkin())) : "?"}, ${ckText(checkin())}).\n` : ""}${ygText()}Charge d'entraînement (sRPE) : ${n0(ls.acute)} UA sur 7 jours, moyenne ${n0(ls.chronic)} UA par semaine sur 4 semaines${ls.ratio != null ? `, ratio ${f1(ls.ratio)}` : ""}.\nNutrition : environ ${n0(kcalFor(new Date().getDay()))} kcal et ${protFor()} g de protéines par jour. Semaine ${blockWeek()} de mon bloc de 12 semaines (décharge en semaine 7). Ma salle suit une double progression avec reps en réserve.\n${extra}\nDernières séances :\n${recent || "aucune notée"}\n\nMa question : ${q}\n\nRéponds en français, court et concret.`;
}
/* Réponse collée : on prend le premier bloc JSON qui contient "kuzushi". */
function parseAI(txt){
  const s = String(txt || ""), c = []; let m; const re = /```(?:json)?\s*([\s\S]*?)```/g;
  while ((m = re.exec(s))) c.push(m[1]);
  const i = s.indexOf("{"), j = s.lastIndexOf("}"); if (i >= 0 && j > i) c.push(s.slice(i, j + 1));
  for (const x of c) { try { const o = JSON.parse(x.replace(/[“”]/g, '"')); if (o && typeof o === "object" && (o.kuzushi || o.n || o.seances || o.ex)) return o; } catch {} }
  return null;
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
  const s = S(l.kind); if (!s || s.type === "mobilite") return 0;
  if (s.type === "salle") {
    const t = []; let any = false;
    Object.values(l.sets || {}).forEach(a => (a || []).forEach(x => { if (x && x.done) { any = true; if (x.t) t.push(x.t); } }));
    if (!any) return 0;
    return num(l.minutes) ?? l.watch?.min ?? (t.length > 1 ? Math.round((Math.max(...t) - Math.min(...t)) / 6e4) + 10 : null) ?? num(s.dur) ?? 60;
  }
  if (!(l.done || l.rpe || l.minutes || l.watch || l.notes || l.tags?.length)) return 0;
  return num(l.minutes) ?? l.watch?.min ?? num(s.dur) ?? 60;
}
function logLoad(l){ const m = logMin(l); if (!m) return 0; const s = S(l.kind); return m * (num(l.rpe) || (s.type === "salle" ? gymRpe(l) : null) || RPE_DEF(s)); }
function loadsByDay(){ const m = {}; allLogs().forEach(l => { const v = logLoad(l); if (!v) return; const t = S(l.kind).type; (m[l.date] ||= {salle:0, combat:0, cardio:0})[t] += v; }); return m; }
function loadStats(){
  const m = loadsByDay(), tot = d => d ? d.salle + d.combat + d.cardio : 0;
  const sum = (a, b) => { let x = 0; for (let i = a; i <= b; i++) x += tot(m[addDays(today(), -i)]); return x; };
  const acute = sum(0, 6), chronic = sum(0, 27) / 4, first = Object.keys(m).sort()[0], days = first ? dayDiff(today(), first) + 1 : 0;
  const ratio = chronic > 0 && days >= 21 ? acute / chronic : null;
  const weeks = [5,4,3,2,1,0].map(w => { const mon = addDays(mondayOf(today()), -7 * w), o = {mon, salle:0, combat:0, cardio:0}; for (let i = 0; i < 7; i++) { const d = m[addDays(mon, i)]; if (d) { o.salle += d.salle; o.combat += d.combat; o.cardio += d.cardio; } } return o; });
  let zone = "calibrage", msg = `Encore ${Math.max(1, 21 - days)} jour${21 - days > 1 ? "s" : ""} de séances notées pour comparer ta semaine à ton mois.`;
  if (ratio != null) {
    const pc = Math.round((ratio - 1) * 100);
    if (ratio > 1.5) { zone = "trop"; msg = `Charge des 7 derniers jours ${pc} % au-dessus de ta moyenne du mois : c'est dans ces hausses brutales que les blessures arrivent. Allège les 3 prochains jours : tapis en flow, salle en mode fatigué.`; }
    else if (ratio > 1.3) { zone = "haute"; msg = `Charge en hausse de ${pc} % sur ta moyenne du mois. Garde un tapis en flow cette semaine ou passe la salle en mode fatigué.`; }
    else if (ratio < .8) { zone = "basse"; msg = "Semaine plus légère que ton habitude : parfait si c'est voulu (décharge, compét, repos). Sinon, reprends progressivement."; }
    else { zone = "ok"; msg = "Charge stable par rapport à ton mois : ton corps suit. Continue."; }
  }
  return {acute, chronic, ratio, days, weeks, zone, msg};
}

/* ============================== BILAN DU MATIN ============================== */
/* Sommeil en heures (puces), puis trois notes sur 5 où 5 est toujours le mieux. Les anciens bilans notaient le sommeil sur 5. */
const SLEEPS = [5, 5.5, 6, 6.5, 7, 7.5, 8, 8.5, 9];
const sleepScore = c => c?.sleepH != null ? (c.sleepH < 5.25 ? 1 : c.sleepH < 6.25 ? 2 : c.sleepH < 7.25 ? 3 : c.sleepH < 7.75 ? 4 : 5) : c?.sleep || null;
const checkin = (d = today()) => (DB.checkins || {})[d] || null;
/* Bilan du matin : sommeil (heures) + forme ressentie de 1 à 5. Avant la 2.20 : fraîcheur, énergie, stress (encore lus). */
const FORME = ["À plat", "Fatigué", "Moyen", "Bien", "Au top"];
const ckDone = c => !!c && sleepScore(c) != null && (!!c.forme || (!!c.fresh && !!c.energy && (!!c.stress || c.sleepH == null)));
const readiness = c => { if (!ckDone(c)) return null; if (c.forme) return (sleepScore(c) + 2 * c.forme) / 3; const v = [sleepScore(c), c.fresh, c.energy, c.stress].filter(Boolean); return v.reduce((a, b) => a + b, 0) / v.length; };
const ckText = c => c.forme ? `forme ${c.forme} sur 5 (${FORME[c.forme - 1].toLowerCase()})` : `fraîcheur ${c.fresh}, énergie ${c.energy}${c.stress ? `, stress ${c.stress} sur 5 où 5 = aucun` : ""}`;
const lowReady = () => { const r = readiness(checkin()); return r != null && r <= 2.34; };
function readyAvg(days = 7){ const v = []; for (let i = 0; i < days; i++) { const r = readiness(checkin(addDays(today(), -i))); if (r != null) v.push(r); } return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null; }

/* ============================== DOULEURS ============================== */
const ZONES = {
  cou:{n:"Cou", x:100, y:58, p:["cou-","nuque","shrug","zercher","front-squat"]},
  epaule:{n:"Épaule", x:62, y:72, p:["developpe","dips","push-press","snatch","pompes","elevations","barre-au-front","traction","montee-de-corde","oiseau"]},
  coude:{n:"Coude", x:53, y:120, p:["curl","barre-au-front","extension-triceps","dips","traction","montee-de-corde"]},
  main:{n:"Poignet et doigts", x:53, y:164, p:["clean","snatch","front-squat","farmer","suspension","pinch","corde","zercher","rowing","souleve","curl"]},
  cotes:{n:"Côtes", x:118, y:108, p:["roue","crunch","pallof","releves","zercher","sandbag","developpe-couche","dips"]},
  dos:{n:"Bas du dos", x:100, y:142, p:["souleve","good-morning","pendlay","rowing-barre","squat-high-bar","clean","snatch","swing","extension-lombaire","sandbag","zercher"]},
  hanche:{n:"Hanche et aine", x:86, y:166, p:["adducteur","fente","squat","sandbag-a-l-epaule","step-up"]},
  genou:{n:"Genou", x:84, y:224, p:["squat","fente","presse","leg-extension","box-jump","jump","step-up","nordic","leg-curl"]},
  cheville:{n:"Cheville", x:84, y:280, p:["box-jump","jump","fentes-marchees","mollets","farmer"]}
};
const SIDES = {gauche:"gauche", droite:"droite", deux:"des deux côtés"};
/* « Genou droit », « Épaule gauche », « Côtes, à droite » */
const painN = x => { const n = ZONES[x.zone]?.n || "", s = x.side; return !s || s === "deux" ? n : /^(epaule|coude|genou|cheville)$/.test(x.zone) ? `${n} ${s === "droite" && /^(coude|genou)$/.test(x.zone) ? "droit" : s}` : `${n}, à ${s}`; };
const activePains = () => (DB.pains || []).filter(x => !x.end);
const painLevel = x => { const e = Object.entries(x.lv || {}).sort((a, b) => a[0] < b[0] ? -1 : 1); return e.length ? e[e.length - 1][1] : 0; };
const painDays = x => dayDiff(today(), x.start) + 1;
const needsDoctor = x => { const l = painLevel(x), d = painDays(x); return l >= 7 || (d >= 4 && l >= 4) || (d >= 14 && l >= 2); };
function painFor(ex){ let best = null; activePains().forEach(x => { const z = ZONES[x.zone]; if (z && z.p.some(t => ex.k.includes(t))) { const l = painLevel(x); if (l >= 3 && (!best || l > best.level)) best = {level:l, zone:z.n, pain:x}; } }); return best; }
function painAdjust(ex, out){
  const pn = painFor(ex); if (!pn) return out;
  const hard = pn.level >= 6, why = ` Douleur ${pn.zone.toLowerCase()} (${pn.level}/10) : `;
  if (noLoad(ex)) return {...out, reps:out.reps != null ? Math.max(ex.r[0], out.reps - repStep(ex)) : out.reps, why:out.why + why + (hard ? "remplace l'exercice ou saute-le." : "moins de reps et une de plus en réserve.")};
  if (out.kg == null) return {...out, why:out.why + why + (hard ? "remplace l'exercice ou saute-le." : "prends plus léger que d'habitude.")};
  const kg = rnd(out.kg * (hard ? .8 : .9), ex.step);
  return {...out, kg, why:out.why + why + (hard ? `charge −20 % (${fk(kg)} kg). Mieux : remplace l'exercice.` : `charge −10 % (${fk(kg)} kg), une rep de plus en réserve. Arrête si la douleur monte.`)};
}

/* ============================== TECHNIQUES ET OBJECTIF DU MOIS ============================== */
const monthOf = (d = today()) => d.slice(0, 7);
const goalNow = () => (DB.goals || []).find(g => g.month === monthOf()) || null;
const goalHits = g => Object.values(g?.hits || {}).reduce((a, b) => a + b, 0);
const toReview = () => (DB.techs || []).filter(t => t.review || t.status === "drill" || (typeof pgRusty === "function" && t.status === "sparring" && pgRusty(t))).sort((a, b) => (b.review ? 1 : 0) - (a.review ? 1 : 0) || (a.updated < b.updated ? 1 : -1));
function lastNotes(x, n = 3){ return allLogs().filter(l => { const s = S(l.kind); return s && s.type === "combat" && (s.id === x.id || s.disc === x.disc) && l.date < wday() && (l.notes || l.techs?.length); }).sort((a, b) => a.date < b.date ? 1 : -1).slice(0, n); }
const techOf = id => (DB.techs || []).find(t => t.id === id);
const safeUrl = u => /^https:\/\/[^\s"'<>]+$/.test(String(u || "").trim()) ? String(u).trim() : "";
function promptTech(t){
  return `${profileText()}\n\nJe travaille la technique « ${t.n} » (${t.pos.toLowerCase()}, ${t.disc === "nogi" ? "no-gi" : t.disc === "jjb" ? "JJB en kimono" : "kimono et no-gi"}). Où j'en suis : ${CATALOG.STAT[t.status].toLowerCase()}.${t.note ? " Mes notes : " + t.note : ""}\nExplique-moi :\n1. Les détails clés de l'exécution, étape par étape.\n2. Les 3 erreurs les plus fréquentes et comment les corriger.\n3. Les réactions de l'adversaire et les enchaînements qui en découlent.\n4. Un drill progressif pour la passer en sparring, sur 2 à 3 semaines.\nRéponds en français, concret, comme un coach au bord du tapis.`;
}

/* ============================== TAPIS : CEINTURE ET HEURES ============================== */
const BELTS = {blanche:["Blanche","#f4f4f4"], bleue:["Bleue","#2f6fd1"], violette:["Violette","#7b44b8"], marron:["Marron","#7a4a2a"], noire:["Noire","#161616"]};
const matLogs = (from, to) => allLogs().filter(l => { const s = S(l.kind); return s && s.type === "combat" && (!from || l.date >= from) && (!to || l.date <= to) && (l.done || l.rpe || l.minutes || l.notes || l.tags?.length || l.techs?.length); });
const matMin = (from, to) => matLogs(from, to).reduce((a, l) => a + (num(l.minutes) ?? num(S(l.kind).dur) ?? 90), 0);

/* ============================== COMPÉTITION ============================== */
function compPlan(){
  const p = P(); if (!p.comp) return null; const days = dayDiff(p.comp, today()); if (days < 0) return null;
  const w = curW(), lim = num(p.compClass), gi = p.compGi ? 2 : 0, target = lim ? lim - gi - .3 : null, need = target != null ? w - target : null;
  const weeks = days / 7, rate = need > 0 ? need / Math.max(weeks, .3) : 0, pct = rate / w * 100;
  const phase = days <= 7 ? "semaine" : days <= 21 ? "affutage" : days <= 56 ? "prepa" : "loin";
  return {days, weeks, w, lim, gi, target, need, rate, pct, phase};
}
const PHASES = {
  loin:["Construction", "Programme normal : force, cardio, technique. Fais un essai de pesée en kimono un matin pour savoir où tu en es."],
  prepa:["Préparation", "Cardio : rounds de grappling à la durée de tes combats à la place du 4×4. Tapis : rounds durs et situations de compét (départ debout, mené au score). Salle : on garde la force, pas de nouvel exercice."],
  affutage:["Affûtage", "Volume −30 à −40 %, intensité gardée. Salle : 2 séances au plus, une série de moins par exercice, dernière séance lourde 5 jours avant. Tapis : rounds courts et intenses."],
  semaine:["Semaine de la compét", "Technique, drills et quelques rounds courts. Une seule séance de salle légère, au moins 3 jours avant. Sommeil en priorité, pas de nouvel aliment, pas de régime de dernière minute."]
};
const COMP_LIST = ["Inscription validée et horaire de ta catégorie","Pièce d'identité et licence","Kimono propre et réglementaire, ceinture","Rashguard et short (no-gi)","Ongles des mains et des pieds coupés","Protège-dents","Gourde, banane, riz ou pain pour la journée","Élastique pour les cheveux, strap","Une tenue chaude entre les combats","Échauffement prêt : 15 min avant le premier combat"];

/* ============================== ROUTINES, PARTAGE, BILAN DU MOIS ============================== */
const ZONE_ROUTINE = {cou:"prev_cou", epaule:"prev_epaule", coude:"prev_epaule", main:"prev_main", genou:"prev_genou", cheville:"prev_genou", hanche:"garde", dos:"recup", cotes:"recup"};
function routineSession(key){
  const R = CATALOG.ROUTINES[key]; if (!R) return null;
  const id = "r-" + key; if (S(id)) return S(id);
  const same = sessions("mobilite").find(s => (s.items || []).join() === R.items.join()); if (same) return same;
  return addSession({id, type:"mobilite", name:R.name, items:[...R.items], dur:R.dur});
}
/* Partage d'une séance ou du programme par lien : le contenu tient dans l'adresse, rien ne passe par un serveur. */
const b64e = str => btoa(String.fromCharCode(...new TextEncoder().encode(str))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const b64d = s => new TextDecoder().decode(Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), c => c.charCodeAt(0)));
const packEx = e => { const o = {n:e.n, t:e.t, load:e.load, s:e.s, r:e.r, rir:e.rir, rest:e.rest, step:e.step}; if (e.bar) o.bar = true; if (e.u) o.u = e.u; if (e.ss) o.ss = e.ss; if (!catEx(e.k) && e.cue) o.cue = e.cue.slice(0, 240); return o; };
function shareUrl(list){ const data = {kuzushi:"partage", seances:list.map(s => ({name:s.name, ex:s.ex.map(packEx)}))}; return location.origin + location.pathname + "#k=" + b64e(JSON.stringify(data)); }
function readShare(){ const m = /#k=([\w-]+)/.exec(location.hash); if (!m) return null; try { const o = JSON.parse(b64d(m[1])); return o && Array.isArray(o.seances) ? o : null; } catch { return null; } }
function monthReport(off = 0){
  const t = new Date(), a = new Date(t.getFullYear(), t.getMonth() + off, 1), z = new Date(t.getFullYear(), t.getMonth() + off + 1, 0), A = ds(a), Z = ds(z) > today() ? today() : ds(z);
  const L = allLogs().filter(l => l.date >= A && l.date <= Z && logMin(l) > 0), of = k => L.filter(l => S(l.kind)?.type === k), hr = k => of(k).reduce((x, l) => x + logMin(l), 0) / 60;
  const ws = weights().filter(([d]) => d >= A && d <= Z), wa = ws.length ? ws[0][1] : null, wz = ws.length ? ws[ws.length - 1][1] : null, gain = [];
  allExercises().forEach(ex => { const B = allLogs().filter(l => l.sets?.[ex.k] && l.date <= Z), top = f => Math.max(0, ...B.filter(f).map(l => bestOf(l, ex)));
    const m = top(l => l.date >= A), b = top(l => l.date < A); if (m && b && m > b * 1.01) { const d = suDelta(ex, m - b); if (d) gain.push({n:ex.n, t:d, p:m / b}); } });
  gain.sort((x, y) => y.p - x.p);
  const pains = (DB.pains || []).filter(p => p.start <= Z && (!p.end || p.end >= A)).map(p => ZONES[p.zone].n.toLowerCase());
  return {label:a.toLocaleDateString("fr-FR", {month:"long", year:"numeric"}), salle:of("salle").length, tapis:of("combat").length, cardio:of("cardio").length, matH:hr("combat"), gymH:hr("salle"), carH:hr("cardio"), wa, wz, gain, pains};
}
const reportText = r => [`Bilan de ${r.label} (Tako)`, r.tapis ? `Tapis : ${r.tapis} cours, ${n0(r.matH)} h` : "", r.salle ? `Salle : ${r.salle} séance${r.salle > 1 ? "s" : ""}, ${n0(r.gymH)} h` : "", r.cardio ? `Cardio : ${r.cardio} séance${r.cardio > 1 ? "s" : ""}, ${n0(r.carH)} h` : "",
  r.wa != null ? `Poids : ${f1(r.wa)} → ${f1(r.wz)} kg` : "", r.gain.length ? `Ça a monté : ${r.gain.slice(0, 8).map(g => `${g.n} ${g.t}`).join(", ")}` : "", r.pains.length ? `Douleurs : ${r.pains.join(", ")}` : ""].filter(Boolean).join("\n");
