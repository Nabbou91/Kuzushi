/* Kuzushi — carnet d'entraînement salle, tapis et cardio.
   Tout fonctionne hors ligne ; les données restent sur l'appareil (localStorage). */
"use strict";
(() => {
const VERSION = "1.1.0";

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
  minus: sv('<path d="M5 12h14"/>', 'stroke-width="2.2"'),
  chev: sv('<path d="M9 5l7 7-7 7"/>'),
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
const MARK = '<svg viewBox="190 190 644 644" aria-hidden="true"><path fill="#ec3f33" d="M811,415 L816,434 L821,452 L825,472 L828,491 L830,511 L831,531 L830,550 L827,570 L824,590 L818,609 L812,628 L804,646 L795,664 L785,681 L774,698 L762,714 L749,729 L735,743 L720,756 L705,769 L688,780 L671,791 L654,800 L636,808 L617,815 L598,821 L579,826 L559,830 L539,832 L520,833 L500,833 L480,831 L460,829 L440,825 L421,820 L402,814 L384,806 L366,798 L348,788 L332,777 L315,766 L300,753 L286,739 L272,725 L259,710 L248,693 L238,676 L228,658 L221,640 L214,622 L209,603 L205,584 L202,564 L201,545 L201,525 L202,506 L205,487 L208,468 L213,450 L219,432 L226,414 L234,397 L244,381 L254,366 L265,351 L276,336 L289,323 L302,311 L316,299 L330,288 L345,278 L360,269 L376,261 L392,254 L409,248 L426,243 L443,238 L460,235 L477,232 L494,231 L512,232 L529,234 L546,238 L563,243 L579,249 L594,257 L609,264 L623,273 L637,281 L651,289 L650,291 L636,282 L622,276 L606,272 L590,268 L574,267 L558,266 L543,266 L527,267 L512,268 L497,270 L482,272 L467,274 L453,278 L438,282 L424,288 L411,294 L398,302 L386,310 L374,319 L363,329 L353,340 L344,351 L335,362 L327,375 L320,387 L314,400 L309,413 L305,427 L302,440 L299,454 L298,467 L297,481 L297,494 L298,508 L299,521 L302,534 L305,547 L309,559 L313,572 L318,583 L324,595 L330,606 L337,617 L344,627 L352,637 L360,647 L369,656 L378,664 L388,672 L398,680 L408,687 L420,693 L431,698 L443,703 L454,707 L467,710 L479,712 L492,714 L504,715 L517,715 L529,714 L542,713 L554,711 L566,708 L578,704 L590,699 L602,694 L613,688 L624,682 L634,674 L644,666 L653,658 L662,649 L670,639 L678,629 L685,619 L691,608 L696,597 L701,585 L706,573 L709,561 L712,549 L714,536 L716,524 L718,511 L719,498 L718,485 L717,472 L715,460 L712,447 L710,440 L709,434 L709,427 L710,420 L712,414 L715,408 L718,402 L723,396 L728,392 L733,388 L739,384 L745,382 L752,380 L758,379 L765,379 L772,380 L778,382 L785,385 L791,388 L796,392 L801,397 L805,403 L808,409 Z"/></svg>';

/* ============================== PROGRAMME ============================== */
const SESS = {
 puissance:{name:"Puissance", ex:[
  {n:"Hang power clean",s:4,r:[3,3],rir:[3,4],t:"explo",step:2.5,bar:1,rest:150,start:60,cue:"Barre au-dessus des genoux. Hanches explosives : la barre frôle le haut des cuisses, puis seulement les bras tirent. Coudes vite devant. Si la barre ralentit, arrête l'exercice."},
  {n:"Squat high bar",s:4,r:[6,8],rir:[2,3],t:"hyp",step:5,bar:1,rest:180,start:110,cue:"Barre sur les trapèzes, buste droit, sous la parallèle. Gêne au bas du ventre : arrête la série une rep avant."},
  {n:"Tractions lestées",s:4,r:[6,8],rir:[1,2],t:"hyp",step:2.5,rest:150,load:"lest",hint:"8 à 10",cue:"Bras tendus en bas, sans élan, descente en 2 s. La charge est le lest ajouté : 0 = poids du corps."},
  {n:"Soulevé de terre roumain",s:3,r:[6,8],rir:[2,3],t:"hyp",step:5,bar:1,rest:150,hint:"8 à 10",cue:"Hanches en arrière, barre collée aux cuisses, dos plat, jusqu'à mi-tibia."},
  {n:"Développé couché haltères",s:4,r:[6,10],rir:[2,2],t:"hyp",step:2,rest:150,load:"hal",hint:"8 à 12",cue:"Charge par haltère. Omoplates serrées, pieds au sol, coudes à 45°."},
  {n:"Curl barre EZ",s:3,r:[8,12],rir:[1,2],t:"hyp",step:2.5,rest:90,hint:"9 à 14",cue:"Coudes fixes, sans balancer, descente en 2 s."}]},
 lutteur:{name:"Lutteur", ex:[
  {n:"Push press",s:4,r:[3,3],rir:[3,4],t:"explo",step:2.5,bar:1,rest:150,hint:"6 à 7",cue:"Barre sur l'avant des épaules. Petite flexion, jambes d'un coup, barre au-dessus de la tête, sans cambrer."},
  {n:"Zercher carry",s:3,r:[20,20],rir:[2,3],t:"carry",step:10,bar:1,rest:120,start:80,cue:"Barre dans le creux des coudes avec une serviette, coudes hauts, buste droit. Sans barre libre : sandbag de 30 kg sur 40 m."},
  {n:"Front squat",s:3,r:[6,8],rir:[2,3],t:"hyp",step:5,bar:1,rest:180,start:65,cue:"Barre sur l'avant des épaules, coudes hauts, buste droit, sous la parallèle."},
  {n:"Hip thrust",s:3,r:[8,10],rir:[1,2],t:"hyp",step:5,bar:1,rest:120,hint:"9 à 12",cue:"Menton rentré, tibias verticaux en haut, 1 s de pause sans cambrer."},
  {n:"Rowing Pendlay",s:3,r:[6,8],rir:[2,2],t:"hyp",step:2.5,bar:1,rest:120,start:60,cue:"Dos parallèle au sol, la barre repart du sol à chaque rep et touche le ventre. Si elle n'y arrive plus, c'est trop lourd."},
  {n:"Adducteurs",s:3,r:[12,15],rir:[1,2],t:"hyp",step:5,rest:90,hint:"13 à 16",cue:"Machine. Ouverture en 2 s en grande amplitude, puis serre fort."}]},
 volume:{name:"Volume", ex:[
  {n:"Power clean du sol",s:5,r:[2,2],rir:[3,3],t:"explo",step:2.5,bar:1,rest:150,hint:"5 à 6",cue:"Barre au milieu des pieds, dos plat. Décolle en poussant le sol, explose aux genoux, réception en quart de squat."},
  {n:"Pendulum squat",s:4,r:[8,10],rir:[1,2],t:"hyp",step:5,rest:150,hint:"9 à 11",cue:"Toute l'amplitude, descente en 2-3 s, côtes rentrées sans cambrer en bas. Machine prise : hack squat ou presse 4 × 10-12."},
  {n:"Fente bulgare",s:3,r:[8,10],rir:[1,2],t:"hyp",step:2,rest:90,load:"hal",hint:"9 à 11",cue:"Charge par haltère, reps par jambe. Genou arrière qui frôle le sol. Gêne au bas du ventre : presse 3 × 10-12."},
  {n:"Leg curl assis",s:4,r:[10,12],rir:[1,2],t:"hyp",step:5,rest:90,hint:"10 à 13",cue:"Bassin plaqué, descente en 2-3 s."},
  {n:"Rowing poulie assis",s:3,r:[8,12],rir:[1,2],t:"hyp",step:5,rest:120,hint:"9 à 13",cue:"Buste droit, poignée vers le bas du ventre, omoplates serrées 1 s."},
  {n:"Shrugs",s:4,r:[10,12],rir:[1,2],t:"hyp",step:2,rest:90,load:"hal",start:30,cue:"Haltères et sangles. Épaules droit vers les oreilles, léger recul en haut, 1 s de pause, descente en 3 s jusqu'à l'étirement."},
  {n:"Curl marteau",s:3,r:[10,12],rir:[1,2],t:"hyp",step:2,rest:90,load:"hal",hint:"10 à 13",cue:"Pouces vers le haut, coudes collés, sans balancer."}]}
};
const COL = {puissance:"var(--salle)",lutteur:"var(--salle)",volume:"var(--salle)",grappling:"var(--tapis)",jjb:"var(--jjb)",jjbflow:"var(--jjb)",cardio:"var(--cardio)",repos:"var(--ink3)",souple:"var(--souple)"};
const COLT = {puissance:"var(--salle-t)",lutteur:"var(--salle-t)",volume:"var(--salle-t)",grappling:"var(--tapis-t)",jjb:"var(--jjb-t)",jjbflow:"var(--jjb-t)",cardio:"var(--cardio-t)",repos:"var(--ink2)",souple:"var(--souple-t)"};
const MATN = {grappling:"Grappling", jjb:"JJB", jjbflow:"JJB en flow"};
const DAYN = ["Dimanche","Lundi","Mardi","Mercredi","Jeudi","Vendredi","Samedi"];
const ORDER = [1,2,3,4,5,6,0];
const DEFAULT_WEEK = {1:{gym:"puissance",mats:["grappling","jjbflow"]},2:{mats:["grappling"]},3:{gym:"lutteur",mats:["grappling","jjbflow"]},4:{mats:[]},5:{gym:"volume",mats:["grappling","jjbflow"]},6:{mats:["jjb"]},0:{mats:[],cardio:true}};
const TAGS = ["Lutte","Passage","Garde","Soumission","Défense","Dos"];
const STRETCH = {
 debut:{name:"Avant la salle", dur:"5 min", items:[
  {n:"Balancements de jambe",d:"10 dans chaque sens, par jambe",how:["Debout, une main sur un rack ou un mur.","Balance une jambe tendue d'avant en arrière, comme un pendule, un peu plus haut à chaque fois. 10 fois.","Face au mur, balance-la de gauche à droite devant toi. 10 fois.","Change de jambe."],feel:"l'arrière et l'intérieur de la cuisse qui s'allongent.",err:"lancer fort dès le premier balancement, ou cambrer le dos.",ph:[["Avant-arrière · jambe gauche",30],["Avant-arrière · jambe droite",30],["Gauche-droite · jambe gauche",30],["Gauche-droite · jambe droite",30]]},
  {n:"Cossack squat",d:"2 × 6 par côté, lentement",how:["Pieds très écartés, environ deux fois la largeur des épaules, pointes un peu vers l'extérieur.","Descends en t'asseyant sur une jambe. L'autre reste tendue, pointe du pied vers le plafond.","Garde le talon de la jambe pliée au sol, remonte et passe de l'autre côté."],feel:"l'intérieur de la cuisse tendue.",err:"le talon qui décolle ou le dos qui s'arrondit. Tiens-toi à un rack au début.",ph:[["Cossack squat · 6 par côté",50],["Cossack squat · encore 6 par côté",50]]},
  {n:"Rotations 90/90",d:"10 bascules",how:["Assis au sol, une jambe pliée à 90° devant toi, l'autre pliée à 90° sur le côté, derrière.","Sans bouger les pieds, fais basculer les deux genoux de l'autre côté : les positions s'inversent.","Mains au sol derrière toi au début, puis essaie sans les mains."],feel:"les hanches qui tournent dans les deux sens.",err:"te pencher en arrière et laisser tomber le buste.",ph:[["Rotations 90/90 · 10 bascules",45]]}]},
 fin:{name:"Le soir", dur:"12 min", items:[
  {n:"Grenouille",d:"2 × 60 s",how:["À quatre pattes, écarte les genoux le plus possible.","Tibias parallèles, pieds tournés vers l'extérieur, au même niveau que les genoux.","Descends sur les avant-bras et recule doucement les fesses vers l'arrière."],feel:"l'intérieur des cuisses (adducteurs).",err:"les pieds qui se rapprochent derrière toi, ou le dos creusé.",ph:[["Grenouille · série 1",60],["Grenouille · série 2",60]]},
  {n:"Écart assis, buste en avant",d:"2 × 60 s",how:["Assis, jambes tendues écartées au maximum, genoux et orteils vers le plafond.","Dos droit, penche-toi en avant depuis les hanches, mains au sol devant toi.","Si le dos s'arrondit, assieds-toi sur un coussin ou une plaque."],feel:"l'intérieur des cuisses et l'arrière des genoux.",err:"arrondir le dos pour descendre plus bas. Mieux vaut moins bas avec le dos droit.",ph:[["Écart assis · série 1",60],["Écart assis · série 2",60]]},
  {n:"Ischios, jambe sur un banc",d:"2 × 45 s par jambe",how:["Debout, pose un talon sur un banc à hauteur de genou, jambe tendue, orteils vers le haut.","Dos droit, penche le buste en avant depuis les hanches jusqu'à sentir l'arrière de la cuisse."],feel:"l'arrière de la cuisse posée.",err:"plier le genou ou arrondir le dos.",ph:[["Ischios · jambe gauche",45],["Ischios · jambe droite",45],["Ischios · jambe gauche",45],["Ischios · jambe droite",45]]},
  {n:"Couch stretch",d:"2 × 45 s par côté",how:["Dos à un mur ou à un banc, pose un genou au sol contre le mur, le tibia remonté le long du mur. Coussin sous le genou.","L'autre pied devant toi, comme une fente.","Serre les fesses et redresse le buste jusqu'à la verticale."],feel:"l'avant de la hanche et de la cuisse de la jambe arrière (psoas et quadriceps). C'est la clé du grand écart facial.",err:"cambrer le bas du dos. Serre les fessiers et rentre les côtes.",ph:[["Couch stretch · genou gauche au mur",45],["Couch stretch · genou droit au mur",45],["Couch stretch · genou gauche au mur",45],["Couch stretch · genou droit au mur",45]]},
  {n:"Pigeon",d:"45 s par côté",how:["À quatre pattes, ramène un genou devant toi, vers la main du même côté.","Le tibia passe en travers sous toi, pied vers l'autre hanche. Allonge l'autre jambe en arrière.","Hanches face au sol, descends le buste sur les avant-bras."],feel:"le fessier de la jambe avant.",err:"forcer si le genou tire : rapproche le pied de la hanche.",ph:[["Pigeon · jambe gauche devant",45],["Pigeon · jambe droite devant",45]]}]}
};
Object.values(SESS).forEach(S => S.ex.forEach(e => { e.k = slug(e.n); }));

/* ============================== OUTILS ============================== */
function slug(s){ return s.normalize("NFD").replace(/[̀-ͯ]/g,"").replace(/[^\w]+/g,"-").toLowerCase(); }
const $ = s => document.querySelector(s);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const ds = d => d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0");
const today = () => ds(new Date());
const pd = s => { const [y,m,d] = String(s).split("-").map(Number); return new Date(y, m-1, d); };
const addDays = (s, n) => { const d = pd(s); d.setDate(d.getDate()+n); return ds(d); };
const dayDiff = (a, b) => Math.round((pd(a) - pd(b)) / 864e5);
const fmtDate = (s, o = {weekday:"short",day:"numeric",month:"short"}) => pd(s).toLocaleDateString("fr-FR", o).replace(/\./g, "");
const fk = x => x == null || !isFinite(x) ? "–" : (Math.round(x*100)/100).toLocaleString("fr-FR", {maximumFractionDigits:2});
const f1 = x => x == null || !isFinite(x) ? "–" : (Math.round(x*10)/10).toLocaleString("fr-FR", {minimumFractionDigits:1, maximumFractionDigits:1});
const rnd = (x, step) => Math.max(0, Math.round(x/step)*step);
const num = v => { const x = parseFloat(String(v ?? "").replace(/[\s\u00A0\u202F]/g, "").replace(",", ".")); return isFinite(x) ? x : null; };
const fin = x => x == null || x === "" ? "" : String(x).replace(".", ",");
const lenOf = v => Math.max(1, String(v ?? "").length);
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const unitOf = ex => ex.load === "lest" ? "kg de lest" : ex.load === "hal" ? "kg / haltère" : "kg";
const unitShort = ex => ex.load === "lest" ? "lest" : ex.load === "hal" ? "kg/h" : "kg";
const repsLabel = ex => ex.t === "carry" ? "m" : "reps";
const rangeTxt = ex => ex.r[0] === ex.r[1] ? String(ex.r[0]) : ex.r[0]+"-"+ex.r[1];
const rirTxt = ex => ex.rir[0] === ex.rir[1] ? String(ex.rir[0]) : ex.rir[0]+"-"+ex.rir[1];
const mmss = s => { s = Math.max(0, Math.round(s)); return Math.floor(s/60) + ":" + String(s%60).padStart(2,"0"); };

/* ============================== STOCKAGE ============================== */
const KEY = "kuzushi.v1";
const PDEF = {name:"", age:null, height:null, startW:null, startD:null, goalW:null, kcal:3500, prot:145, hrmax:null, blockStart:"2026-11-09", reprise:false, coachNotes:"", week:null, weights:{}, comp:null};
let DB = load();
function load(){
  try { const s = localStorage.getItem(KEY); if (s) { const o = JSON.parse(s); if (o && typeof o === "object") return {v:1, logs:o.logs || {}, prof:{...PDEF, ...(o.prof || {})}, meta:o.meta || {}}; } } catch {}
  return {v:1, logs:{}, prof:{...PDEF}, meta:{}};
}
let saveT = null, saveFail = false;
function persist(){ clearTimeout(saveT); saveT = setTimeout(flush, 200); }
function flush(){ clearTimeout(saveT); try { localStorage.setItem(KEY, JSON.stringify(DB)); saveFail = false; } catch { if (!saveFail) toast("Enregistrement impossible : le stockage du téléphone est plein."); saveFail = true; } }
addEventListener("pagehide", flush);
document.addEventListener("visibilitychange", () => { if (document.hidden) flush(); else { tickTimer(); if (state.tab === "jour") render(); } });
try { navigator.storage?.persist?.(); } catch {}
const P = () => DB.prof;
const logId = (date, kind) => date + "_" + kind;
const getLog = (date, kind) => DB.logs[logId(date, kind)] || null;
function putLog(doc){ doc.savedAt = Date.now(); DB.logs[logId(doc.date, doc.kind)] = doc; persist(); }
const allLogs = () => Object.values(DB.logs);

/* ============================== SEMAINE ============================== */
const week = () => ({...DEFAULT_WEEK, ...(P().week || {})});
const dayCfg = dow => { const c = week()[dow] || {}; return {gym:c.gym || null, mats:c.mats || [], cardio:!!c.cardio}; };
const loadOf = dow => { const c = dayCfg(dow); return (c.gym ? 1 : 0) + c.mats.length + (c.cardio ? 1 : 0); };
const blockWeek = () => Math.floor(dayDiff(today(), P().blockStart || "2026-11-09") / 7) + 1;
const mondayOf = s => { const d = pd(s); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return ds(d); };
const inReprise = () => !!P().reprise && blockWeek() >= 1 && blockWeek() <= 6;
const hrmax = () => num(P().hrmax) || (num(P().age) ? 220 - num(P().age) : 190);
function nextGym(){ for (let i = 0; i < 7; i++) { const g = dayCfg((new Date().getDay() + i) % 7).gym; if (g) return g; } return "puissance"; }
const gymDay = k => ORDER.find(d => dayCfg(d).gym === k);
function planFor(dow){
  const c = dayCfg(dow), st = [], mats = c.mats.length > 0;
  if (c.cardio) st.push(["Matin ou début d'après-midi","4×4 norvégien · 35 min","Le minuteur te guide bloc par bloc. Lance « Vélo d'intérieur » sur la montre.","cardio"]);
  if (c.gym) {
    st.push([mats ? "Avant 15 h" : "Quand tu veux", "Salle · " + SESS[c.gym].name, mats ? "Repas 2-3 h avant. Finis au moins 3-4 h avant le tapis." : "Repas 2-3 h avant. Pas de tapis : tu peux viser le bas de la réserve.", c.gym]);
    st.push(["Après la salle", "Cou à l'élastique" + (mats ? " + collation" : ""), mats ? "Skyr 150 g, une banane, du miel : environ 300 kcal." : "2 × 15-20 dans chaque direction.", c.gym]);
  }
  c.mats.forEach((m, i) => {
    if (m === "grappling") st.push(["Soir","Grappling",(c.gym ? "Rounds normaux." : "Rounds durs autorisés.") + " Lance « Arts martiaux » sur la montre.","grappling"]);
    if (m === "jjb") st.push([i ? "Ensuite" : "Cours","JJB", c.gym && c.mats.includes("grappling") ? "Salle et grappling aujourd'hui : reste en flow." : "Sparring normal.","jjb"]);
    if (m === "jjbflow") st.push([i ? "Ensuite" : "Cours","JJB en flow","Technique et flow à 50 % au maximum, pas de sparring dur.","jjbflow"]);
  });
  if (!c.gym && !mats && !c.cardio) st.push(["Toute la journée","Repos complet","Une marche de 20-30 min si tu veux, rien d'intense. Les calories restent les mêmes.","repos"]);
  st.push(["Avant de dormir","Étirements · 12 min","Routine guidée, bouton ci-dessous.","souple"]);
  return st;
}
function weekWarnings(){
  const W = [], gyms = ORDER.map(d => [d, dayCfg(d).gym]).filter(x => x[1]);
  Object.keys(SESS).forEach(k => { const n = gyms.filter(g => g[1] === k).length; if (!n) W.push(`La séance ${SESS[k].name} n'est placée sur aucun jour.`); if (n > 1) W.push(`La séance ${SESS[k].name} est placée ${n} fois.`); });
  ORDER.forEach(d => { const n = (d + 1) % 7; if (dayCfg(d).gym && dayCfg(n).gym) W.push(`${DAYN[d]} et ${DAYN[n].toLowerCase()} : deux séances de salle d'affilée, les jambes n'auront pas récupéré.`); });
  if (!ORDER.some(d => loadOf(d) === 0)) W.push("Aucun jour de repos complet : garde-en au moins un.");
  ORDER.forEach(d => { const c = dayCfg(d); if (c.gym && c.mats.includes("grappling") && c.mats.includes("jjb")) W.push(`${DAYN[d]} : salle, grappling et JJB normal le même jour. Passe le JJB en flow.`); });
  const hard = ORDER.reduce((a, d) => a + dayCfg(d).mats.filter(m => m !== "jjbflow").length, 0);
  if (hard > 6) W.push(`${hard} séances de tapis intenses par semaine : beaucoup en prise de masse. Passes-en en flow.`);
  return W;
}

/* ============================== MOTEUR DE CHARGE ============================== */
const state = {tab:"jour", sub:null, sel:null, open:null, edit:null, draft:{}, matKind:null, progEx:null, scroll:{}};
function cur(){ const s = state.sel; let d = getLog(today(), s); if (!d) d = {kind:s, date:today(), sets:{}, forme:"normal"}; return d; }
const prevOf = s => allLogs().filter(d => d.kind === s && d.date < today()).sort((a, b) => a.date < b.date ? 1 : -1);
function modifiers(c){ const w = blockWeek(), deload = w === 7, tired = c?.forme === "fatigue"; return {deload, tired, f:(deload ? .9 : 1) * (tired ? .95 : 1)}; }
function setsToday(ex, c){ const m = modifiers(c); return m.deload ? Math.ceil(ex.s/2) : m.tired ? Math.max(2, ex.s - 1) : ex.s; }
const doneSets = (c, ex) => (c.sets[ex.k] || []).filter(x => x && x.done);
function lastSets(ex){ for (const d of prevOf(state.sel)) { const a = (d.sets?.[ex.k] || []).filter(x => x && x.done && num(x.kg) != null); if (a.length) return {date:d.date, sets:a}; } return null; }
/* Charge de référence d'avant la pause : dernière charge de travail notée avant le début du bloc, sinon la charge de départ. */
function refBeforeBlock(ex){
  const bs = P().blockStart || "2026-11-09";
  const d = allLogs().filter(x => x.kind === state.sel && x.date < bs).sort((a, b) => a.date < b.date ? 1 : -1).find(x => (x.sets?.[ex.k] || []).some(s => s && s.done && num(s.kg) != null));
  if (d) { const a = d.sets[ex.k].filter(s => s && s.done && num(s.kg) != null); return num(a[a.length-1].kg); }
  return ex.start ?? null;
}
function wasHard(ex, h){ if (!h) return false; const rs = h.sets.map(x => num(x.r) || 0), rirs = h.sets.map(x => x.rir).filter(x => x != null); return rs.some(r => r < ex.r[0]) || (rirs.length && Math.min(...rirs) < ex.rir[0] - 1); }
function suggest(ex, c){
  const out = suggestBase(ex, c);
  if (!inReprise()) return out;
  const w = blockWeek(), ref = refBeforeBlock(ex), h = lastSets(ex), inBlock = h && h.date >= P().blockStart, m = modifiers(c);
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
  if (!h) {
    if (ex.start != null) { kg = ex.start; why = "Charge de départ proposée. Si tu as progressé, ajuste avec + et −."; }
    else return {kg:null, reps, why:`Pas encore de charge notée : prends un poids que tu soulèves ${ex.hint || "8 à 10"} fois au maximum. Le conseil s'ajuste après la 1re série.`};
  } else {
    const last = num(h.sets[h.sets.length-1].kg), rs = h.sets.map(x => num(x.r) || 0);
    const rirs = h.sets.map(x => x.rir).filter(x => x != null), minR = rirs.length ? Math.min(...rirs) : null;
    const full = h.sets.length >= ex.s, lo = ex.rir[0], okR = minR == null || minR >= lo;
    const hard = rs.some(r => r < ex.r[0]) || (minR != null && minR < lo - 1);
    reps = Math.min(ex.r[1], Math.max(ex.r[0], (rs[0] || ex.r[0]) + (hard ? 0 : 1)));
    if (hard) { kg = rnd(last * .93, ex.step); why = "C'était trop dur la dernière fois : on redescend un peu."; reps = ex.r[1]; }
    else if (ex.t === "carry") { if (full && minR != null && minR >= 2) { kg = last + ex.step; why = `Les ${ex.s} allers avec de la marge : +${fk(ex.step)} kg.`; } else { kg = last; why = "Même charge : vise environ 10 m de marge à chaque aller."; } reps = ex.r[1]; }
    else if (ex.t === "explo") { reps = ex.r[1]; if (full && okR && minR != null) { kg = last + ex.step; why = `Toutes les séries rapides avec ${lo} reps en réserve : +${fk(ex.step)} kg.`; } else { kg = last; why = minR == null ? "Même charge : note ta réserve à chaque série pour progresser." : `Même charge : il faut ${lo} reps en réserve partout avant de monter.`; } }
    else if (full && rs.every(r => r >= ex.r[1]) && okR) { kg = last + ex.step; why = `Haut de la fourchette partout : +${fk(ex.step)} kg, repars à ${ex.r[0]} reps.`; reps = ex.r[0]; }
    else { kg = last; why = `Même charge : ajoute une rep là où tu n'es pas à ${ex.r[1]}.`; }
    why = `${fmtDate(h.date, {day:"numeric", month:"short"})} : ${h.sets.map(x => fk(num(x.kg)) + " × " + (x.r || "–")).join(", ")}${minR != null ? ` (réserve min. ${minR})` : ""}. ${why}`;
  }
  if (m.f !== 1 && kg != null) { const b = kg; kg = rnd(kg * m.f, ex.step); why += m.deload ? ` Semaine de décharge : ${fk(b)} → ${fk(kg)} kg.` : ` Mode fatigué : ${fk(b)} → ${fk(kg)} kg.`; }
  return {kg, reps, why};
}
function live(ex, c, sug){
  const arr = doneSets(c, ex), n = setsToday(ex, c);
  if (!arr.length) return sug.kg != null ? {t:`Série 1 : ${fk(sug.kg)} ${unitOf(ex)}, vise ${rangeTxt(ex)} ${repsLabel(ex)} avec ${rirTxt(ex)} en réserve.`} : {t:"Fais ta première série, puis touche la réserve qu'il te restait : je règle la suivante."};
  if (arr.length >= n) return {t:"Exercice terminé. Tes réserves règlent la charge de la prochaine séance.", done:1};
  const s = arr[arr.length-1], kg = num(s.kg), r = num(s.r) || 0;
  if (kg == null) return {t:"Note la charge pour avoir le conseil suivant."};
  if (s.rir == null) return {t:`Garde ${fk(kg)} ${unitOf(ex)}.`, kg};
  if (r < ex.r[0] || s.rir < ex.rir[0] - 1) { const k = rnd(kg * .93, ex.step); return {t:`Trop dur : passe à ${fk(k)} ${unitOf(ex)} pour la série ${arr.length + 1}.`, w:1, kg:k}; }
  if (ex.t === "explo" && s.rir < ex.rir[0]) return {t:`Garde ${fk(kg)} kg. Si la barre ralentit à la prochaine série, arrête l'exercice.`, w:1, kg};
  if (s.rir > ex.rir[1] + 1) return {t:`Trop facile : monte à ${fk(kg + ex.step)} ${unitOf(ex)} pour la série ${arr.length + 1}.`, kg:kg + ex.step};
  return {t:`Parfait : garde ${fk(kg)} ${unitOf(ex)} pour la série ${arr.length + 1}.`, kg};
}
const e1rm = s => { const kg = num(s.kg), r = num(s.r); if (kg == null || !r) return null; return kg * (1 + (r + (s.rir ?? 0)) / 30); };
const bestOf = (d, ex) => { const v = (d.sets?.[ex.k] || []).filter(x => x && x.done).map(x => ex.t === "carry" ? num(x.kg) : e1rm(x)).filter(Boolean); return v.length ? Math.max(...v) : 0; };

/* barre chargée : disques olympiques, épaisseurs à l'échelle */
const PL = [[25,"var(--red)",17,82],[20,"var(--blue)",15,82],[15,"var(--yellow)",13,82],[10,"var(--green)",11,82],[5,"var(--white)",9,56],[2.5,"var(--red)",7,44],[1.25,"var(--chrome)",6,36]];
function plateList(kg){ let side = (kg - 20) / 2; const out = []; if (side <= 0) return out; for (const p of PL) while (side >= p[0] - 1e-9) { out.push(p); side -= p[0]; } return out; }
function barbell(kg){
  const pl = plateList(kg), cy = 46; let x1 = 112, x2 = 248, parts = "";
  pl.forEach(([w, c, t, h]) => { x1 -= t + 1.5; parts += `<rect x="${x1}" y="${cy - h/2}" width="${t}" height="${h}" rx="2.5" fill="${c}"/><rect x="${x1}" y="${cy - h/2}" width="${t}" height="3" rx="1.5" fill="#fff" opacity=".18"/>`; x2 += 1.5; parts += `<rect x="${x2}" y="${cy - h/2}" width="${t}" height="${h}" rx="2.5" fill="${c}"/><rect x="${x2}" y="${cy - h/2}" width="${t}" height="3" rx="1.5" fill="#fff" opacity=".18"/>`; x2 += t; });
  const lab = pl.length ? "Par côté : " + pl.map(p => fk(p[0])).join(" + ") + " kg" : "Barre seule";
  return `<svg class="barbell" viewBox="0 0 360 92" role="img" aria-label="${esc(lab)}"><rect x="6" y="${cy-3}" width="348" height="6" rx="3" fill="var(--chrome)"/><rect x="${x1-7}" y="${cy-7}" width="7" height="14" rx="2" fill="var(--chrome)"/><rect x="${x2}" y="${cy-7}" width="7" height="14" rx="2" fill="var(--chrome)"/><rect x="112" y="${cy-11}" width="5" height="22" rx="1.5" fill="var(--chrome)"/><rect x="243" y="${cy-11}" width="5" height="22" rx="1.5" fill="var(--chrome)"/>${parts}</svg>
  <div class="plates">${pl.length ? `<span>Par côté</span>` + collapse(pl).map(([w, c, n]) => `<span><i class="dot" style="--k:${c}"></i>${n > 1 ? n + " × " : ""}${fk(w)}</span>`).join("") : "<span>Barre seule, 20 kg</span>"}</div>`;
}
function collapse(pl){ const out = []; pl.forEach(p => { const l = out[out.length-1]; if (l && l[0] === p[0]) l[2]++; else out.push([p[0], p[1], 1]); }); return out; }
const warm = kg => [[.5,5],[.7,3],[.85,2]].map(([p, r]) => `${r} × ${fk(rnd(kg*p, 2.5))}`);

/* ============================== APPLE WATCH ============================== */
function parseShortcut(txt){
  const pts = []; let kcal = null;
  String(txt || "").split(/\r?\n/).forEach(line => {
    const [a, b] = line.split(";").map(x => x && x.trim()); if (!a || b == null) return;
    if (/^kcal$/i.test(a)) { kcal = num(b); return; }
    const t = Date.parse(a.replace(" ", "T")), v = num(b);
    if (isFinite(t) && v && v > 30 && v < 240) pts.push([t, v]);
  });
  pts.sort((x, y) => x[0] - y[0]);
  if (pts.length < 5) return null;
  let i0 = pts.findIndex(p => p[1] >= 100), i1 = pts.length - 1 - [...pts].reverse().findIndex(p => p[1] >= 100);
  if (i0 < 0) { i0 = 0; i1 = pts.length - 1; }
  const S = pts.slice(i0, i1 + 1); if (S.length < 3) return null;
  const hm = hrmax(), z = [0,0,0,0,0]; let sum = 0, tw = 0, max = 0;
  for (let i = 0; i < S.length; i++) { const dt = i < S.length - 1 ? Math.min(60, (S[i+1][0] - S[i][0]) / 1000) : 5; const v = S[i][1]; sum += v*dt; tw += dt; max = Math.max(max, v); const p = v / hm; z[p < .6 ? 0 : p < .7 ? 1 : p < .8 ? 2 : p < .9 ? 3 : 4] += dt; }
  const step = Math.max(1, Math.ceil(S.length / 160)), t0 = S[0][0];
  const hhmm = t => new Date(t).toTimeString().slice(0, 5);
  return {src:"raccourci", start:hhmm(t0), end:hhmm(S[S.length-1][0]), min:Math.round((S[S.length-1][0] - t0) / 6e4), avg:Math.round(sum/tw), max, kcal:kcal != null ? Math.round(kcal) : null, zones:z.map(s => Math.round(s/60)), pts:S.filter((_, i) => i % step === 0).map(p => [Math.round((p[0] - t0)/1000), p[1]])};
}
function hrChart(w, W){
  if (!w.pts || w.pts.length < 3) return "";
  const H = 120, padL = 30, padB = 18, T = w.pts[w.pts.length-1][0] || 1, hm = hrmax(), lo = 60, hi = Math.max(hm, w.max || 0) + 4;
  const x = t => padL + t / T * (W - padL - 4), y = v => 4 + (1 - (v - lo) / (hi - lo)) * (H - padB - 8);
  const band = (a, b, c) => `<rect x="${padL}" y="${y(hm*b).toFixed(1)}" width="${W - padL - 4}" height="${(y(hm*a) - y(hm*b)).toFixed(1)}" fill="${c}" opacity=".16"/>`;
  const ticks = [100, 140, 180].filter(v => v < hi).map(v => `<text x="${padL - 6}" y="${y(v) + 4}" text-anchor="end">${v}</text><line x1="${padL}" x2="${W-4}" y1="${y(v)}" y2="${y(v)}" stroke="var(--line)" stroke-width="1"/>`).join("");
  return `<svg class="chart" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="Fréquence cardiaque pendant la séance">${ticks}${band(.8,.9,"var(--yellow)")}${band(.9,1.08,"var(--red)")}<polyline points="${w.pts.map(p => x(p[0]).toFixed(1) + "," + y(p[1]).toFixed(1)).join(" ")}" fill="none" stroke="var(--red-t)" stroke-width="2" stroke-linejoin="round"/><text x="${padL}" y="${H-2}">${esc(w.start || "0 min")}</text><text x="${W-4}" y="${H-2}" text-anchor="end">${esc(w.end || mmss(T))}</text></svg>
  <div class="legend"><span><i style="--k:var(--yellow)"></i>Zone 4 (80-90 %)</span><span><i style="--k:var(--red)"></i>Zone 5 (90 % et plus)</span></div>`;
}
function watchBlock(target, w){
  const W = chartW();
  const tiles = w ? [["Durée", w.min != null ? `${w.min}<small> min</small>` : null],["FC moy.", w.avg ? `${w.avg}<small> bpm</small>` : null],["FC max", w.max ? `${w.max}<small> bpm</small>` : null],["Calories", w.kcal != null ? `${w.kcal}<small> kcal</small>` : null]].filter(x => x[1]) : [];
  return `<div class="card"><div class="row" style="justify-content:space-between"><h3 class="h3">Apple Watch</h3>${w ? `<span class="small">${esc(w.start ? w.start + " → " + w.end : "")}</span>` : ""}</div>
  ${w ? `<div class="tiles" style="grid-template-columns:repeat(${Math.min(tiles.length, 4) > 3 ? 2 : tiles.length},minmax(0,1fr))">${tiles.map(([a, b]) => `<div class="tile"><span>${a}</span><b>${b}</b></div>`).join("")}</div>${hrChart(w, W)}${w.zones ? `<p class="small">Minutes par zone : Z1 ${w.zones[0]} · Z2 ${w.zones[1]} · Z3 ${w.zones[2]} · Z4 ${w.zones[3]} · Z5 ${w.zones[4]}</p>` : ""}`
    : `<p class="small">Après la séance : lance ton raccourci « Kuzushi » sur l'iPhone, puis touche ce bouton.</p>`}
  <div class="row mt"><button class="btn sm sec" data-act="watch" data-target="${target}">${I.watch}${w ? "Réimporter" : "Importer la séance"}</button></div></div>`;
}
async function importWatch(target){
  let txt = null;
  try { txt = await navigator.clipboard.readText(); } catch {}
  const w = txt ? parseShortcut(txt) : null;
  if (w) return storeWatch(target, w);
  openSheet(`<h2>Coller les données</h2><p class="small">Lance le raccourci « Kuzushi », reviens ici, appuie dans la zone puis « Coller ».</p><textarea id="wpaste" placeholder="Appuie ici, puis Coller"></textarea><div class="row mt"><button class="btn block" data-act="watch-go" data-target="${target}">Importer</button></div><p class="small" id="wmsg"></p>`);
}
function storeWatch(target, w){
  const [date, kind] = [target.slice(0, 10), target.slice(11)];
  const d = getLog(date, kind) || {kind, date, ...(SESS[kind] ? {sets:{}, forme:"normal"} : {})};
  d.watch = w; putLog(d); closeSheet(); toast("Données de la montre importées."); render();
}

/* ============================== POIDS ET BILAN ============================== */
function weights(){ return Object.entries(P().weights || {}).map(([d, v]) => [d, num(v)]).filter(x => x[1]).sort((a, b) => a[0] < b[0] ? -1 : 1); }
function avgWin(from, to){ const v = weights().filter(([d]) => { const x = dayDiff(today(), d); return x >= from && x <= to; }).map(x => x[1]); return v.length >= 3 ? v.reduce((a, b) => a + b, 0) / v.length : null; }
function weightStats(){
  const a1 = avgWin(0, 6), a0 = avgWin(7, 13), w = weights(), last = w.length ? w[w.length-1][1] : null;
  let msg = "Pèse-toi chaque matin à jeun, après les toilettes. La tendance apparaît après deux semaines.", d = null, tone = "";
  if (a1 != null && a0 != null) {
    d = a1 - a0; const v = (d >= 0 ? "+" : "−") + f1(Math.abs(d)).replace(/,0$/, ",0");
    if (d < .25) { msg = `${v} kg en une semaine : trop lent. Ajoute environ 200 kcal par jour.`; tone = "warn"; }
    else if (d > .75) { msg = `${v} kg en une semaine : trop rapide. Enlève environ 150 kcal par jour.`; tone = "warn"; }
    else msg = `${v} kg en une semaine : dans l'objectif de +0,5 kg. Ne change rien.`;
  }
  return {a1, a0, last, d, msg, tone};
}
function weightChart(W, days = 42){
  const w = weights().filter(([d]) => dayDiff(today(), d) <= days);
  if (w.length < 2) return `<p class="small" style="margin-top:12px">La courbe apparaît après deux pesées.</p>`;
  const H = 150, padL = 34, padB = 20, x0 = addDays(today(), -days);
  const vals = w.map(x => x[1]), goal = num(P().goalW);
  let mn = Math.min(...vals), mx = Math.max(...vals); const pad = Math.max(.3, (mx - mn) * .15); mn -= pad; mx += pad;
  const X = d => padL + clamp(dayDiff(d, x0) / days, 0, 1) * (W - padL - 6), Y = v => 6 + (1 - (v - mn) / (mx - mn)) * (H - padB - 12);
  const avg = w.map(([d]) => { const vs = w.filter(([e]) => { const k = dayDiff(d, e); return k >= 0 && k <= 6; }).map(x => x[1]); return [d, vs.reduce((a, b) => a + b, 0) / vs.length]; });
  const yt = [mn + pad, (mn + mx) / 2, mx - pad].map(v => `<text x="${padL - 6}" y="${Y(v) + 4}" text-anchor="end">${f1(v)}</text><line x1="${padL}" x2="${W - 6}" y1="${Y(v)}" y2="${Y(v)}" stroke="var(--line)"/>`).join("");
  return `<svg class="chart" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="Poids des ${days} derniers jours">${yt}
    ${w.map(([d, v]) => `<circle cx="${X(d).toFixed(1)}" cy="${Y(v).toFixed(1)}" r="2.6" fill="var(--ink3)"/>`).join("")}
    <polyline points="${avg.map(([d, v]) => X(d).toFixed(1) + "," + Y(v).toFixed(1)).join(" ")}" fill="none" stroke="var(--green)" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/>
    <text x="${padL}" y="${H - 3}">${esc(fmtDate(x0, {day:"numeric", month:"short"}))}</text><text x="${W - 6}" y="${H - 3}" text-anchor="end">aujourd'hui</text></svg>
    <div class="legend"><span><i style="--k:var(--ink3);height:6px;width:6px;border-radius:50%"></i>Pesées</span><span><i style="--k:var(--green)"></i>Moyenne sur 7 jours</span>${goal ? `<span>Objectif : ${f1(goal)} kg</span>` : ""}</div>`;
}
function weekReview(){
  const t = pd(today()), mon = ds(new Date(t.getFullYear(), t.getMonth(), t.getDate() - ((t.getDay() + 6) % 7)));
  const inWk = d => d.date >= mon && d.date <= today();
  const gymDone = allLogs().filter(d => SESS[d.kind] && inWk(d) && Object.values(d.sets || {}).some(a => (a || []).some(x => x && x.done)));
  const gymPlan = ORDER.filter(d => dayCfg(d).gym).length;
  const matDone = allLogs().filter(d => MATN[d.kind] && inWk(d));
  const matPlan = ORDER.reduce((a, d) => a + dayCfg(d).mats.length, 0);
  let up = 0, same = 0, down = 0;
  gymDone.forEach(d => SESS[d.kind].ex.forEach(ex => { const b = bestOf(d, ex); if (!b) return; const prev = allLogs().filter(p => p.kind === d.kind && p.date < d.date).sort((a, c) => a.date < c.date ? 1 : -1).find(p => bestOf(p, ex)); if (!prev) return; const pb = bestOf(prev, ex); if (b > pb * 1.01) up++; else if (b < pb * .97) down++; else same++; }));
  const rpe = matDone.map(d => num(d.rpe)).filter(Boolean), tired = gymDone.filter(d => d.forme === "fatigue").length, ws = weightStats(), tips = [];
  if (ws.d != null) tips.push(ws.msg);
  if (gymDone.length < gymPlan && new Date().getDay() === 0) tips.push(`${gymPlan - gymDone.length} séance(s) de salle manquée(s) : reprends normalement, sans rattraper.`);
  if (tired >= 2) tips.push("Deux séances en mode fatigué : passe un JJB de plus en flow la semaine prochaine et vise 8 h de sommeil.");
  if (down > up && down >= 2) tips.push("Plus d'exercices en baisse qu'en hausse : la récupération ne suit pas. Mange plus et allège le tapis.");
  if (rpe.length && rpe.reduce((a, b) => a + b, 0) / rpe.length > 8) tips.push("Tapis très intense en moyenne (RPE au-dessus de 8) : garde les JJB en flow.");
  if (!tips.length) tips.push("Rien à changer pour l'instant : continue comme ça.");
  const rp = rpe.length ? rpe.reduce((a, b) => a + b, 0) / rpe.length : null;
  return {mon, gymDone:gymDone.length, gymPlan, matDone:matDone.length, matPlan, up, same, down, rpe:rp, tips};
}

/* ============================== COACH (via Claude) ============================== */
function context(){
  const p = P(), ws = weightStats();
  const who = [p.name && `Prénom : ${p.name}`, p.age && `${p.age} ans`, p.height && `${p.height} cm`, ws.a1 != null ? `poids moyen sur 7 jours ${f1(ws.a1)} kg` : (ws.last ? `poids ${f1(ws.last)} kg` : ""), p.goalW && `objectif ${p.goalW} kg`].filter(Boolean).join(", ");
  const wk = ORDER.map(d => { const c = dayCfg(d); const x = [c.gym ? "salle " + SESS[c.gym].name : "", ...c.mats.map(m => MATN[m]), c.cardio ? "4×4 norvégien" : ""].filter(Boolean).join(" + "); return DAYN[d] + " : " + (x || "repos"); }).join(" ; ");
  const recent = allLogs().sort((a, b) => a.date < b.date ? 1 : -1).slice(0, 12).map(d => SESS[d.kind]
    ? `${d.date} salle ${SESS[d.kind].name} (forme ${d.forme || "normal"}) : ` + SESS[d.kind].ex.map(ex => { const a = (d.sets?.[ex.k] || []).filter(x => x && x.done); return a.length ? ex.n + " " + a.map(x => x.kg + "×" + x.r + (x.rir != null ? " R" + x.rir : "")).join(", ") : ""; }).filter(Boolean).join(" ; ")
    : `${d.date} ${MATN[d.kind] || "cardio 4×4"}${d.minutes ? " " + d.minutes + " min" : ""}${d.rpe ? ", RPE " + d.rpe : ""}${d.tags?.length ? ", thèmes " + d.tags.join("/") : ""}${d.notes ? ", notes : " + String(d.notes).slice(0, 240) : ""}${d.watch?.avg ? `, FC moy. ${d.watch.avg} max ${d.watch.max}` : ""}`).join("\n");
  let sess = "";
  if (state.tab === "salle" && state.sel) { const c = cur(); sess = `\nSéance ouverte : ${SESS[state.sel].name}\n` + SESS[state.sel].ex.map(ex => { const s = suggest(ex, c); return `- ${ex.n} : ${ex.s} × ${rangeTxt(ex)}, réserve visée ${rirTxt(ex)}, charge proposée ${s.kg ?? "à trouver"}`; }).join("\n"); }
  return `Contexte (exporté de mon app Kuzushi) :
Je fais du grappling no-gi et du JJB, avec 3 séances de salle full body par semaine (haltérophilie + hypertrophie) en prise de masse (+0,5 kg par semaine visé, ${p.kcal || 3500} kcal, ${p.prot || 145} g de protéines). ${who ? who + "." : ""}
${p.coachNotes ? "À savoir : " + p.coachNotes + "\n" : ""}Ma semaine : ${wk}.
Règles : double progression avec reps en réserve, jamais l'échec les jours de tapis, haltérophilie en vitesse. Semaine ${blockWeek()} du bloc (décharge en semaine 7).
${sess}
Dernières séances :
${recent || "aucune notée"}

Réponds en français, court et concret.`;
}
function openCoach(q = ""){
  openSheet(`<h2>Demander à Claude</h2><p class="small">Ta question part avec ton programme, ta semaine et tes dernières séances. Kuzushi la copie et ouvre Claude : tu n'as plus qu'à coller.</p>
  <textarea id="coachq" placeholder="Ex. : la machine est prise, je remplace par quoi ?">${esc(q)}</textarea>
  <a class="btn block" style="margin-top:12px" href="https://claude.ai/new" target="_blank" rel="noopener" data-act="coach-go">${I.copy}Copier et ouvrir Claude</a>
  <p class="small">Dans Claude, appuie longuement dans le champ de message puis « Coller ».</p>`);
}

/* ============================== RENDU ============================== */
const view = () => $("#view");
const chartW = () => Math.min(588, Math.max(260, document.documentElement.clientWidth - 64));
const dot = k => `<i class="dot" style="--k:${COL[k] || k}"></i>`;
/* --act : couleur de l'activité affichée (bandeaux, repères). Les actions gardent la couleur unique --c. */
const setAccent = k => { document.documentElement.style.setProperty("--act", COL[k] || k); document.documentElement.style.setProperty("--act-t", COLT[k] || COL[k] || k); };
function frTypo(root){
  const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT); let n;
  while ((n = w.nextNode())) { const p = n.parentNode && n.parentNode.nodeName; if (p === "SCRIPT" || p === "STYLE" || p === "TEXTAREA") continue;
    const v = n.nodeValue, r = v.replace(/ ([:;?!»])/g, " $1").replace(/« /g, "« ").replace(/(\d) (kg|kcal|min|s|reps|bpm|m|g|%|h|cm|W|j)(?=[\s.,;:)!?/]|$)/g, "$1 $2").replace(/(\d) × (\d)/g, "$1 × $2");
    if (r !== v) n.nodeValue = r; }
}
function render(){
  const t = state.tab, prev = state.scroll[t + (state.sub || "")];
  document.querySelectorAll(".tabbar button").forEach(b => b.setAttribute("aria-current", b.dataset.tab === t ? "page" : "false"));
  if (t === "jour") renderJour(); else if (t === "salle") renderSalle(); else if (t === "tapis") renderTapis(); else if (t === "progres") renderProgres(); else renderPlus();
  frTypo(view());
  return prev;
}
function go(tab, sub = null){ state.scroll[state.tab + (state.sub || "")] = scrollY; state.tab = tab; state.sub = sub; $("#toast")?.remove(); closeSheet(); render(); scrollTo(0, 0); }

/* ---------- Jour ---------- */
function renderJour(){
  const d = new Date(), dow = d.getDay(), c = dayCfg(dow), w = blockWeek(), st = weightStats(), p = P();
  const main = c.gym || c.mats[0] || (c.cardio ? "cardio" : "repos"); setAccent(main);
  const kcal = (num(p.kcal) || 3500) + (loadOf(dow) >= 3 ? 300 : 0);
  const pct = clamp(w / 12, 0, 1), R = 24, C = 2 * Math.PI * R;
  const block = P().reprise && w <= 2 ? `<div class="note"><b>Reprise après une pause.</b> Semaine 1 à 70 % de tes charges d'avant, semaine 2 à 85 %, puis retour progressif. Kuzushi calcule tout.</div>` : w === 7 ? `<div class="alert"><b>Semaine 7 : décharge.</b> Moitié des séries, charges −10 %. Kuzushi ajuste tout seul.</div>` : w === 8 ? `<div class="note"><b>Semaine 8 : bilan.</b> Poids et charges en hausse : continue jusqu'à la semaine 12. Sinon, demande à Claude.</div>` : w > 12 ? `<div class="note"><b>Bloc de 12 semaines terminé.</b> Change la date de début dans Profil pour lancer le suivant.</div>` : "";
  const install = !standalone() && !DB.meta.hideInstall ? `<div class="card" style="margin-bottom:14px;border:1.5px solid var(--line2);background:transparent"><div class="row" style="justify-content:space-between;align-items:flex-start;flex-wrap:nowrap"><div><b>Installe Kuzushi sur ton iPhone</b><p class="small" style="margin-top:4px">Dans Safari : bouton Partager, puis « Sur l'écran d'accueil ». L'app s'ouvrira en plein écran et marchera hors ligne.</p></div><button class="ibtn" data-act="hide-install" aria-label="Masquer">${I.close}</button></div></div>` : "";
  const chips = [c.gym ? [c.gym, "Salle " + SESS[c.gym].name] : null, ...c.mats.map(m => [m, MATN[m]]), c.cardio ? ["cardio", "4×4"] : null].filter(Boolean);
  const comp = compLine();
  view().innerHTML = `
  <header class="top"><div><div class="eyebrow">${esc(d.toLocaleDateString("fr-FR", {weekday:"long", day:"numeric", month:"long"}))}</div><h1>Aujourd'hui</h1></div>
    <div class="ring" title="Semaine ${w} du bloc"><svg viewBox="0 0 58 58"><circle cx="29" cy="29" r="${R}" fill="none" stroke="var(--s3)" stroke-width="5"/><circle cx="29" cy="29" r="${R}" fill="none" stroke="var(--c)" stroke-width="5" stroke-linecap="round" stroke-dasharray="${(C*pct).toFixed(1)} ${C.toFixed(1)}"/></svg><b>S${w}</b><small>sur 12</small></div></header>
  ${install}
  <div class="today"><div class="band"></div>
    <div class="chips">${chips.map(([k, l]) => `<span class="chip static">${dot(k)}${esc(l)}</span>`).join("") || `<span class="chip static">${dot("repos")}Repos</span>`}</div>
    <div class="kpis"><div class="kpi"><span>À manger</span><b>${kcal.toLocaleString("fr-FR")}<small> kcal</small></b></div><div class="kpi"><span>Protéines</span><b>${num(p.prot) || 145}<small> g</small></b></div></div>
    ${loadOf(dow) >= 3 ? `<p class="small">Trois séances aujourd'hui : 300 kcal de plus que d'habitude.</p>` : ""}
  </div>
  ${block}${comp}
  <div class="plan">${planFor(dow).map(([a, b, x, k]) => `<div class="step"><span class="node" style="--k:${COL[k]}"></span><div><span class="when">${esc(a)}</span><b>${esc(b)}</b><span class="d">${esc(x)}</span></div></div>`).join("")}</div>
  <div style="display:flex;flex-direction:column;gap:8px;margin-top:18px">
    ${c.gym ? `<button class="btn block" data-act="start" data-k="${c.gym}">${I.play}Commencer ${esc(SESS[c.gym].name)}</button>` : ""}
    ${c.cardio ? `<button class="btn block" data-act="run" data-k="4x4">${I.bike}Lancer le 4×4 guidé</button>` : ""}
    <div class="grid2">${c.mats.length ? `<button class="btn sm sec" data-act="gotapis" data-k="${c.mats[0]}">${I.tapis}Noter le tapis</button>` : ""}<button class="btn sm sec" data-act="run" data-k="fin">${I.stretch}Étirements</button>${c.mats.length ? "" : `<button class="btn sm sec" data-act="coach">${I.claude}Claude</button>`}</div>
  </div>
  ${c.cardio ? `<div class="sec">${watchBlock(today() + "_cardio", getLog(today(), "cardio")?.watch)}</div>` : ""}
  <section class="sec"><h2>Poids</h2>
    <div class="card">
      <div class="stepper" style="background:var(--bg)"><button data-act="w-step" data-d="-0.1" aria-label="Moins 100 g">${I.minus}</button><div class="val"><input id="wIn" inputmode="decimal" value="${esc(f1(num(p.weights?.[today()]) ?? st.last ?? num(p.startW) ?? 70))}" style="--len:4" aria-label="Poids ce matin en kg"><span class="u">kg</span></div><button data-act="w-step" data-d="0.1" aria-label="Plus 100 g">${I.add}</button></div>
      <button class="btn block sec" style="margin-top:8px" data-act="w-save">${p.weights?.[today()] != null ? "Mettre à jour la pesée" : "Noter la pesée du jour"}</button>
      <div class="tiles"><div class="tile"><span>Moy. 7 jours</span><b>${st.a1 != null ? f1(st.a1) : "–"}</b></div><div class="tile"><span>Sem. passée</span><b>${st.a0 != null ? f1(st.a0) : "–"}</b></div><div class="tile"><span>Objectif</span><b>${p.goalW ? f1(num(p.goalW)) : "–"}</b></div></div>
      ${weightChart(chartW())}
      <p class="small" style="${st.tone ? "color:var(--warn-ink)" : ""}">${esc(st.msg)}</p>
    </div></section>
  <section class="sec"><button class="btn block line" data-act="coach">${I.claude}Demander à Claude</button></section>`;
}
function compLine(){
  const c = P().comp; if (!c) return ""; const days = dayDiff(c, today()); if (days < 0) return "";
  const wk = Math.ceil(days / 7);
  const what = days <= 7 ? "Semaine de la compét : seulement la séance Puissance, moitié moins de séries, au moins 3 jours avant. Au tapis, technique seulement." : wk === 2 ? "Cardio : un bloc de 10 × 20 s à fond / 10 s au lieu du 4×4. Salle : une série de moins par exercice." : wk <= 6 ? "Cardio : remplace le 4×4 par 2 blocs de 10 × 20 s à fond / 10 s, 5 min faciles entre les blocs." : "Programme normal.";
  return `<div class="alert"><b>Compét dans ${days} jour${days > 1 ? "s" : ""}.</b> ${what}</div>`;
}

/* ---------- Salle ---------- */
function exState(ex, c){ const n = setsToday(ex, c), d = doneSets(c, ex).length; return {n, d, done:d >= n}; }
function currentEx(c){ const S = SESS[state.sel]; const i = S.ex.findIndex(ex => !exState(ex, c).done); return i; }
function draftFor(ex, c, sug, lv){
  const key = state.sel + ":" + ex.k; const arr = doneSets(c, ex);
  if (state.edit && state.edit.k === ex.k) { const s = (c.sets[ex.k] || [])[state.edit.i] || {}; return state.draft[key] ||= {kg:num(s.kg) ?? sug.kg ?? null, r:num(s.r) ?? sug.reps}; }
  if (!state.draft[key] || state.draft[key].n !== arr.length) {
    const last = arr[arr.length-1];
    state.draft[key] = {n:arr.length, kg:lv.kg ?? (last ? num(last.kg) : null) ?? sug.kg ?? null, r:last ? num(last.r) : sug.reps};
  }
  return state.draft[key];
}
function exCard(ex, i, c){
  const es = exState(ex, c), open = state.open === i, sug = suggest(ex, c), lv = live(ex, c, sug);
  const cls = es.done ? "done" : (currentEx(c) === i ? "on" : "");
  const arr = c.sets[ex.k] || [];
  const loadShown = arr.filter(x => x && x.done).length ? num(arr.filter(x => x && x.done).slice(-1)[0].kg) : sug.kg;
  const head = `<button class="exh" data-act="toggle" data-i="${i}" aria-expanded="${open}"><span class="badge">${es.done ? I.check : i + 1}</span><span><span class="nm">${esc(ex.n)}</span><span class="mt">${es.n} × ${rangeTxt(ex)} ${repsLabel(ex)} · réserve ${rirTxt(ex)}${ex.t === "explo" ? " · vite" : ""}</span></span><span><span class="ld">${loadShown != null ? fk(loadShown) : "?"}<small>${unitShort(ex)}</small></span><span class="pips">${Array.from({length:es.n}, (_, j) => `<i class="${j < es.d ? "f" : ""}"></i>`).join("")}</span></span></button>`;
  if (!open) return `<article class="ex ${cls}" id="ex${i}">${head}</article>`;
  const dft = draftFor(ex, c, sug, lv), editing = state.edit && state.edit.k === ex.k;
  const setsHtml = arr.map((s, j) => s && s.done ? `<button class="ds" data-act="edit-set" data-i="${i}" data-j="${j}" aria-label="Modifier la série ${j+1}"><span class="sn">S${j+1}</span><b>${fk(num(s.kg))} × ${esc(s.r)}<small style="font:600 12px var(--t);color:var(--ink3)"> ${ex.t === "carry" ? "m" : ""}</small></b><span class="r">${s.rir != null ? (ex.t === "carry" ? ["au bout","5 m de marge","10 m de marge","20 m+ de marge"][s.rir] : "réserve " + (s.rir >= 4 ? "4+" : s.rir)) : ""}</span></button>` : "").join("");
  const rirs = ex.t === "carry" ? [[0,"Au bout"],[1,"5 m"],[2,"10 m"],[3,"20 m+"]] : [[0,"0"],[1,"1"],[2,"2"],[3,"3"],[4,"4+"]];
  const tgt = v => v >= ex.rir[0] && v <= ex.rir[1];
  const showWarm = ex.bar && ex.t !== "carry" && sug.kg >= 40 && !doneSets(c, ex).length;
  const editor = (!es.done || editing) ? `<div class="editor">
      <div class="lab"><span>${editing ? `Modifier la série ${state.edit.i + 1}` : `Série <b>${doneSets(c, ex).length + 1}</b> sur ${es.n}`}</span>${editing ? `<button class="back" style="height:28px;font-size:14px" data-act="edit-cancel">Annuler</button>` : `<span>${rangeTxt(ex)} ${repsLabel(ex)} visées</span>`}</div>
      <div class="two">
        <div class="stepper"><button data-act="d-step" data-i="${i}" data-f="kg" data-d="-1" aria-label="Moins de charge">${I.minus}</button><div class="val"><input data-draft="kg" data-i="${i}" inputmode="decimal" value="${fin(dft.kg)}" style="--len:${lenOf(fin(dft.kg))}" placeholder="?" aria-label="Charge"><span class="u">${unitOf(ex)}</span></div><button data-act="d-step" data-i="${i}" data-f="kg" data-d="1" aria-label="Plus de charge">${I.add}</button></div>
        <div class="stepper"><button data-act="d-step" data-i="${i}" data-f="r" data-d="-1" aria-label="Moins de ${repsLabel(ex)}">${I.minus}</button><div class="val"><input data-draft="r" data-i="${i}" inputmode="numeric" value="${dft.r ?? ""}" style="--len:${lenOf(dft.r)}" aria-label="${repsLabel(ex)}"><span class="u">${repsLabel(ex)}</span></div><button data-act="d-step" data-i="${i}" data-f="r" data-d="1" aria-label="Plus de ${repsLabel(ex)}">${I.add}</button></div>
      </div>
      <div class="rir-q">${ex.t === "carry" ? "Quelle marge te restait-il à la fin ?" : "Combien de reps te restait-il ?"}</div>
      <div class="rirs${ex.t === "carry" ? " c4 text" : ""}">${rirs.map(([v, l]) => `<button class="${tgt(v) ? "tgt" : ""}" data-act="log" data-i="${i}" data-v="${v}" aria-label="${ex.t === "carry" ? l : l + " en réserve"}, valider la série">${l}${tgt(v) ? "<small>visé</small>" : "<small>&nbsp;</small>"}</button>`).join("")}</div>
      <p class="rir-hint">Touche la réponse : la série est enregistrée et le repos démarre.</p>
      ${editing ? `<button class="btn sm line block" style="margin-top:10px;color:var(--warn)" data-act="del-set" data-i="${i}">Supprimer cette série</button>` : ""}
    </div>` : "";
  return `<article class="ex ${cls}" id="ex${i}">${head}<div class="exb">
    <div class="load"><span class="k">${doneSets(c, ex).length ? "Prochaine série" : "Charge du jour"}</span><div class="big">${dft.kg != null ? fk(dft.kg) : "?"}<small>${unitOf(ex)}</small></div>
      ${ex.bar && dft.kg != null ? barbell(dft.kg) : ""}
      ${showWarm ? `<div class="warm">${warm(sug.kg).map(w => `<span>${w}</span>`).join("")}</div><p class="small" style="margin-top:6px">Échauffement avant la 1re série.</p>` : ""}
      <p class="why">${esc(sug.why)}</p></div>
    <details class="tech"><summary>${I.chev}Technique</summary><p>${esc(ex.cue)}</p></details>
    ${setsHtml ? `<div class="done-sets">${setsHtml}</div>` : ""}
    ${editor}
    <div class="live${lv.w ? " warn" : ""}">${lv.w ? I.warn : I.bolt}<span>${esc(lv.t)}</span></div>
  </div></article>`;
}
function renderSalle(){
  if (!state.sel) state.sel = nextGym();
  setAccent(state.sel);
  const S = SESS[state.sel], c = cur(), m = modifiers(c), gd = gymDay(state.sel), mats = gd != null && dayCfg(gd).mats.length > 0;
  if (state.open == null) { const ce = currentEx(c); state.open = ce < 0 ? null : ce; }
  const all = S.ex.map(ex => exState(ex, c)), tot = all.reduce((a, e) => a + e.n, 0), dn = all.reduce((a, e) => a + Math.min(e.d, e.n), 0);
  const finished = all.every(e => e.done);
  view().innerHTML = `
  <div class="seg" role="group" aria-label="Séance">${Object.entries(SESS).map(([k, v]) => `<button data-act="sess" data-k="${k}" aria-pressed="${k === state.sel}">${dot(k)}${v.name}</button>`).join("")}</div>
  <header class="top" style="padding-top:16px"><div><div class="eyebrow">${gd != null ? DAYN[gd] : "Séance"} · ${dn} série${dn > 1 ? "s" : ""} sur ${tot}</div><h1>${S.name}</h1></div><button class="ibtn" data-act="coach" aria-label="Demander à Claude">${I.claude}</button></header>
  <div class="progress" aria-hidden="true">${all.map(e => `<span><i style="width:${(Math.min(e.d, e.n) / e.n * 100).toFixed(0)}%"></i></span>`).join("")}</div>
  <div class="seg" style="margin-top:14px" role="group" aria-label="Forme du jour">${[["fatigue","Fatigué"],["normal","Normal"],["forme","En forme"]].map(([k, l]) => `<button data-act="forme" data-k="${k}" aria-pressed="${(c.forme || "normal") === k}">${l}</button>`).join("")}</div>
  ${P().reprise && blockWeek() <= 2 ? `<div class="note"><b>Reprise, semaine ${blockWeek()} :</b> ${blockWeek() === 1 ? "70 %" : "85 %"} de tes charges d'avant la pause. Garde ${blockWeek() === 1 ? "au moins 3" : "2-3"} reps en réserve.</div>` : ""}
  ${m.deload ? `<div class="alert"><b>Semaine de décharge.</b> Moitié des séries, charges −10 %.</div>` : m.tired ? `<div class="alert"><b>Mode fatigué :</b> une série de moins par exercice et −5 %. Deux mauvaises nuits de suite : fais seulement les trois premiers exercices.</div>` : ""}
  <p class="small" style="margin-top:12px">${mats ? "Tapis le soir même : jamais l'échec, et 2-3 reps en réserve sur le squat et le soulevé de terre." : "Pas de tapis ce jour-là : tu peux viser le bas de la réserve."}</p>
  <div class="exs">${S.ex.map((ex, i) => exCard(ex, i, c)).join("")}</div>
  ${finished ? finishCard(c) : `<div class="card flat" style="margin-top:14px"><b>Après la séance</b><p class="small">Cou à l'élastique, collation, puis étirements ce soir.</p></div>`}
  ${!finished && (c.watch) ? `<div class="sec">${watchBlock(today() + "_" + state.sel, c.watch)}</div>` : ""}
  <p class="small" style="margin-top:20px;text-align:center">Séance du ${esc(fmtDate(c.date, {weekday:"long", day:"numeric", month:"long"}))} · <button class="back" style="display:inline;height:auto;color:var(--ink3);font-size:13px;text-decoration:underline" data-act="clear-sess">Effacer</button></p>`;
}
function finishCard(c){
  const S = SESS[state.sel]; const times = []; let vol = 0, recs = 0;
  S.ex.forEach(ex => { doneSets(c, ex).forEach(s => { if (s.t) times.push(s.t); if (ex.t !== "carry") vol += (num(s.kg) || 0) * (num(s.r) || 0); }); const b = bestOf(c, ex); const prev = Math.max(0, ...prevOf(state.sel).map(d => bestOf(d, ex))); if (b && prev && b > prev * 1.005) recs++; });
  const dur = times.length > 1 ? Math.round((Math.max(...times) - Math.min(...times)) / 6e4) + 3 : null;
  return `<div class="finish"><h2 class="h2" style="margin:0">Séance terminée</h2><p class="sub">Bien joué. Voilà ce que tu as fait.</p>
    <div class="tiles"><div class="tile"><span>Durée</span><b>${dur ?? "–"}<small> min</small></b></div><div class="tile"><span>Tonnage</span><b>${(vol/1000).toLocaleString("fr-FR", {maximumFractionDigits:1})}<small> t</small></b></div><div class="tile"><span>Records</span><b>${recs}</b></div></div>
    <p class="small">Records : exercices où ton max estimé dépasse ta meilleure séance précédente.</p></div>
    <div class="sec">${watchBlock(today() + "_" + state.sel, c.watch)}</div>
    <div class="grid2" style="margin-top:10px"><button class="btn sm sec" data-act="run" data-k="fin">${I.stretch}Étirements</button><button class="btn sm sec" data-act="go" data-tab="plus" data-sub="cou">${I.neck}Cou</button></div>`;
}

/* ---------- Tapis ---------- */
function matDoc(kind){ return getLog(today(), kind) || {kind, date:today()}; }
function renderTapis(){
  const c = dayCfg(new Date().getDay());
  if (!state.matKind) state.matKind = c.mats[0] || "grappling";
  const k = state.matKind; setAccent(k === "grappling" ? "grappling" : "jjb");
  const d = matDoc(k), tags = d.tags || [];
  const journal = allLogs().filter(x => MATN[x.kind] && (x.notes || x.rpe || x.tags?.length)).sort((a, b) => a.date < b.date ? 1 : -1).slice(0, 20);
  view().innerHTML = `
  <div class="seg" role="group" aria-label="Type de séance">${Object.entries(MATN).map(([key, v]) => `<button data-act="mat" data-k="${key}" aria-pressed="${key === k}">${dot(key)}${v}</button>`).join("")}</div>
  <header class="top" style="padding-top:16px"><div><div class="eyebrow">${esc(fmtDate(today(), {weekday:"long", day:"numeric", month:"long"}))}</div><h1>${MATN[k]}</h1></div><button class="ibtn" data-act="coach" aria-label="Demander à Claude">${I.claude}</button></header>
  <p class="small" style="margin-top:-6px">${k === "jjbflow" ? "Technique et flow à 50 % au maximum. Tes rounds durs, c'est au grappling." : k === "grappling" ? "Ta séance principale : lutte, passages, rounds durs." : "Sparring normal le samedi ; en flow les jours de salle."}</p>
  <div class="card" style="margin-top:12px">
    <div style="display:flex;flex-direction:column;gap:12px">
      <div class="field"><label>Durée</label><div class="stepper sm"><button data-act="m-step" data-f="minutes" data-d="-5" aria-label="Moins 5 min">${I.minus}</button><div class="val"><input data-mf="minutes" inputmode="numeric" value="${esc(d.minutes ?? 90)}" style="--len:${lenOf(d.minutes ?? 90)}" aria-label="Durée en minutes"><span class="u">min</span></div><button data-act="m-step" data-f="minutes" data-d="5" aria-label="Plus 5 min">${I.add}</button></div></div>
      <div class="field"><label>Rounds de sparring</label><div class="stepper sm"><button data-act="m-step" data-f="rounds" data-d="-1" aria-label="Un round de moins">${I.minus}</button><div class="val"><input data-mf="rounds" inputmode="numeric" value="${esc(d.rounds ?? 5)}" style="--len:${lenOf(d.rounds ?? 5)}" aria-label="Nombre de rounds"><span class="u">rounds</span></div><button data-act="m-step" data-f="rounds" data-d="1" aria-label="Un round de plus">${I.add}</button></div></div>
    </div>
    <div class="field" style="margin-top:16px"><label>Intensité ressentie</label>
      <div class="scale">${[1,2,3,4,5,6,7,8,9,10].map(v => `<button data-act="rpe" data-v="${v}" aria-pressed="${num(d.rpe) === v}">${v}</button>`).join("")}</div>
      <div class="scale-ends"><span>1 · très facile</span><span>10 · à fond</span></div></div>
    <div class="field" style="margin-top:16px"><label>Thèmes travaillés</label><div class="chips">${TAGS.map(t => `<button class="chip" data-act="tag" data-v="${t}" aria-pressed="${tags.includes(t)}">${t}</button>`).join("")}</div></div>
    <div class="field" style="margin-top:16px"><label for="mnotes">Ce que tu as appris, ce qui a marché, ce qui a coincé</label><textarea id="mnotes" data-mf="notes" placeholder="Ex. : outside pass, contrôler le genou avant de passer. Front headlock : j'ai perdu le menton.">${esc(d.notes || "")}</textarea></div>
    ${getLog(today(), k) ? `<p class="small">Enregistré automatiquement.</p>` : `<button class="btn block" style="margin-top:12px" data-act="mat-save">Enregistrer la séance</button>`}
  </div>
  <div class="sec">${watchBlock(today() + "_" + k, d.watch)}</div>
  <section class="sec"><h2>Avant le prochain cours</h2>
    ${journal.length ? journal.map(j => `<div class="journal" style="--k:${COL[j.kind]}"><div><b>${esc(MATN[j.kind])}</b> <span class="m">· ${esc(fmtDate(j.date))}${j.rpe ? " · RPE " + esc(j.rpe) : ""}${j.tags?.length ? " · " + esc(j.tags.join(", ")) : ""}</span>${j.notes ? `<p>${esc(j.notes)}</p>` : ""}</div></div>`).join("") : `<p class="small">Tes notes de cours apparaîtront ici. Relis-les avant chaque séance : c'est comme ça que la technique s'ancre.</p>`}
  </section>`;
}
function saveMat(patch){ const d = {...matDoc(state.matKind), ...patch}; putLog(d); }

/* ---------- Progrès ---------- */
function renderProgres(){
  setAccent("grappling");
  const r = weekReview(), allEx = Object.entries(SESS).flatMap(([k, S]) => S.ex.map(e => ({...e, s0:k})));
  if (!state.progEx) state.progEx = allEx[1].k;
  const ex = allEx.find(e => e.k === state.progEx) || allEx[1];
  const hist = allLogs().filter(d => d.kind === ex.s0).sort((a, b) => a.date < b.date ? -1 : 1).map(d => { let best = null; (d.sets?.[ex.k] || []).filter(x => x && x.done).forEach(x => { const e = ex.t === "carry" ? num(x.kg) : e1rm(x); if (e && (!best || e > best.e)) best = {e, x}; }); return best ? {date:d.date, ...best} : null; }).filter(Boolean);
  const rec = hist.reduce((m, h) => h.e > (m?.e || 0) ? h : m, null), W = chartW(), st = weightStats(), p = P();
  view().innerHTML = `
  <header class="top"><div><div class="eyebrow">Depuis le ${esc(fmtDate(r.mon, {weekday:"long", day:"numeric", month:"long"}))}</div><h1>Progrès</h1></div><button class="ibtn" data-act="coach-bilan" aria-label="Bilan avec Claude">${I.claude}</button></header>
  <div class="card"><h3 class="h3">Ta semaine</h3>
    <div class="tiles"><div class="tile"><span>Salle</span><b>${r.gymDone}<small> / ${r.gymPlan}</small></b></div><div class="tile"><span>Tapis</span><b>${r.matDone}<small> / ${r.matPlan}</small></b></div><div class="tile"><span>RPE tapis</span><b>${r.rpe != null ? f1(r.rpe) : "–"}</b></div></div>
    <div class="tiles"><div class="tile"><span>En hausse</span><b style="color:var(--green-t)">${r.up}</b></div><div class="tile"><span>Stables</span><b>${r.same}</b></div><div class="tile"><span>En baisse</span><b style="color:var(--warn)">${r.down}</b></div></div>
    <p class="small">Exercices comparés à la séance précédente du même type, d'après ton max estimé.</p>
    <div class="hr"></div><b>À retenir</b><ol class="steps">${r.tips.map(t => `<li>${esc(t)}</li>`).join("")}</ol>
    <button class="btn sm sec block" data-act="coach-bilan">${I.claude}Bilan détaillé avec Claude</button></div>
  <section class="sec"><h2>Records</h2><div class="card">
    <select class="input" id="progSel" aria-label="Exercice">${Object.entries(SESS).map(([k, S]) => `<optgroup label="${S.name}">${S.ex.map(e => `<option value="${e.k}"${e.k === ex.k ? " selected" : ""}>${esc(e.n)}</option>`).join("")}</optgroup>`).join("")}</select>
    <div class="tiles"><div class="tile"><span>${ex.t === "carry" ? "Charge max" : "Max estimé"}</span><b>${rec ? fk(Math.round(rec.e * 2) / 2) : "–"}<small> kg</small></b></div><div class="tile"><span>Le</span><b style="font-size:22px">${rec ? esc(fmtDate(rec.date, {day:"numeric", month:"short"})) : "–"}</b></div><div class="tile"><span>Séances</span><b>${hist.length}</b></div></div>
    ${hist.length >= 2 ? lineSeries(hist.map(h => [h.date, h.e]), W, "var(--yellow)") : `<p class="small" style="margin-top:12px">La courbe apparaît après deux séances notées sur cet exercice.</p>`}
    ${hist.length ? `<div class="kv" style="margin-top:12px">${hist.slice(-6).reverse().map(h => `<div><span>${esc(fmtDate(h.date))}</span><b>${fk(num(h.x.kg))} kg × ${esc(h.x.r)}${h.x.rir != null ? " · réserve " + h.x.rir : ""}</b></div>`).join("")}</div>` : ""}
    <p class="small">Le max estimé, c'est ce que tu soulèverais une fois, calculé à partir de ta meilleure série (charge, reps et réserve). Il sert à suivre la tendance, pas à tester.</p></div></section>
  <section class="sec"><h2>Poids</h2><div class="card">
    <div class="tiles"><div class="tile"><span>Départ</span><b>${p.startW ? f1(num(p.startW)) : "–"}</b></div><div class="tile"><span>Moy. 7 jours</span><b>${st.a1 != null ? f1(st.a1) : "–"}</b></div><div class="tile"><span>Objectif</span><b>${p.goalW ? f1(num(p.goalW)) : "–"}</b></div></div>
    ${weightChart(W, 90)}<p class="small">${esc(st.msg)}</p></div></section>`;
}
function lineSeries(pts, W, color){
  const H = 150, padL = 36, padB = 20; const vals = pts.map(p => p[1]);
  let mn = Math.min(...vals), mx = Math.max(...vals); const pad = Math.max(1, (mx - mn) * .15); mn -= pad; mx += pad;
  const X = i => padL + i / (pts.length - 1) * (W - padL - 8), Y = v => 6 + (1 - (v - mn) / (mx - mn)) * (H - padB - 12);
  const yt = [mn + pad, (mn + mx) / 2, mx - pad].map(v => `<text x="${padL - 6}" y="${Y(v) + 4}" text-anchor="end">${Math.round(v)}</text><line x1="${padL}" x2="${W - 8}" y1="${Y(v)}" y2="${Y(v)}" stroke="var(--line)"/>`).join("");
  return `<svg class="chart" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="Évolution du max estimé">${yt}<polyline points="${pts.map((p, i) => X(i).toFixed(1) + "," + Y(p[1]).toFixed(1)).join(" ")}" fill="none" stroke="${color}" stroke-width="2.5" stroke-linejoin="round"/>${pts.map((p, i) => `<circle cx="${X(i).toFixed(1)}" cy="${Y(p[1]).toFixed(1)}" r="3.5" fill="var(--bg)" stroke="${color}" stroke-width="2"/>`).join("")}<text x="${padL}" y="${H - 3}">${esc(fmtDate(pts[0][0], {day:"numeric", month:"short"}))}</text><text x="${W - 8}" y="${H - 3}" text-anchor="end">${esc(fmtDate(pts[pts.length-1][0], {day:"numeric", month:"short"}))}</text></svg>`;
}

/* ---------- Plus ---------- */
const MENU = [
  ["semaine","Ma semaine","Quels jours pour la salle, le tapis, le cardio",I.week,"var(--blue)"],
  ["souplesse","Souplesse","Routines guidées et étirements expliqués",I.stretch,"var(--chrome)"],
  ["montre","Apple Watch","Le raccourci qui envoie tes données",I.watch,"var(--red)"],
  ["cou","Cou à l'élastique","Les 3 directions, la progression",I.neck,"var(--yellow)"],
  ["cardio","4×4 norvégien","Les allures et le minuteur guidé",I.bike,"var(--green)"],
  ["regles","Règles du programme","Réserve, progression, bloc, douleurs",I.rules,"var(--white)"],
  ["profil","Profil","Âge, poids, objectifs, compét",I.user,"var(--chrome)"],
  ["donnees","Sauvegarde","Exporter ou restaurer tes données",I.save,"var(--chrome)"],
  ["installer","Installer sur l'iPhone","Icône, plein écran, hors ligne",I.phone,"var(--chrome)"]
];
const backBtn = () => `<button class="back" data-act="go" data-tab="plus">${I.back}Plus</button>`;
function renderPlus(){
  setAccent("lutteur");
  const s = state.sub;
  if (!s) {
    view().innerHTML = `<header class="top"><div><div class="eyebrow">Kuzushi ${VERSION}</div><h1>Plus</h1></div><span style="width:44px;height:44px;display:block">${MARK}</span></header>
    <div class="list">${MENU.map(([k, t, d, ic, col]) => `<button class="li" data-act="go" data-tab="plus" data-sub="${k}"><span class="ic" style="--k:${col}">${ic}</span><span><b>${t}</b><span>${d}</span></span><span class="chev">${I.chev}</span></button>`).join("")}</div>
    <p class="small" style="text-align:center;margin-top:18px">Tes données restent sur ce téléphone. Pense à faire une sauvegarde de temps en temps.</p>`;
    return;
  }
  const H = (t, sub = "") => `${backBtn()}<header class="top" style="padding-top:2px"><div><h1>${t}</h1>${sub ? `<p class="sub">${sub}</p>` : ""}</div></header>`;
  if (s === "semaine") {
    const W = weekWarnings();
    const sum = c => { const x = [c.gym ? "salle" : "", c.mats.length ? c.mats.length + " tapis" : "", c.cardio ? "cardio" : ""].filter(Boolean).join(" + "); return x || "repos complet"; };
    view().innerHTML = H("Ma semaine", "Touche pour changer. Le jour, les calories et la séance proposée suivent.") + `<div class="card" style="padding-top:4px;padding-bottom:4px">${ORDER.map(d => { const c = dayCfg(d); return `<div class="wk"><div class="wkh"><b>${DAYN[d]}</b><span>${sum(c)}</span></div>
      <div class="g4" role="group" aria-label="Salle le ${DAYN[d].toLowerCase()}">${[["", "Aucune"], ...Object.entries(SESS).map(([k, v]) => [k, v.name])].map(([k, l]) => `<button class="pill" data-act="wk-gym" data-d="${d}" data-k="${k}" aria-pressed="${(c.gym || "") === k}" style="--k:${k ? COL[k] : "var(--chrome)"}">${l}</button>`).join("")}</div>
      <div class="g4" role="group" aria-label="Tapis et cardio le ${DAYN[d].toLowerCase()}">${[["grappling","Grappling"],["jjb","JJB"],["jjbflow","JJB flow"]].map(([k, v]) => `<button class="pill" data-act="wk-mat" data-d="${d}" data-k="${k}" aria-pressed="${c.mats.includes(k)}" style="--k:${COL[k]}">${v}</button>`).join("")}<button class="pill" data-act="wk-car" data-d="${d}" aria-pressed="${c.cardio}" style="--k:var(--chrome)">4×4</button></div></div>`; }).join("")}</div>
      ${W.map(w => `<div class="alert"><b>Attention :</b> ${esc(w)}</div>`).join("")}
      <button class="btn block line" style="margin-top:14px" data-act="wk-reset">Revenir à la semaine conseillée</button>`;
  }
  else if (s === "souplesse") {
    const card = x => `<div class="st"><h3 class="h3">${esc(x.n)}</h3><div class="dur">${esc(x.d)}</div><ol>${x.how.map(h => `<li>${esc(h)}</li>`).join("")}</ol><div class="feel">${I.ok}<span><b>Tu dois sentir</b> ${esc(x.feel)}</span></div><div class="err">${I.warn}<span><b>Erreur fréquente :</b> ${esc(x.err)}</span></div></div>`;
    view().innerHTML = H("Souplesse", "Grand écart et hanches libres, pour la garde et les passages. 4 à 5 fois par semaine, résultats en 4 à 8 semaines.") + `
      <div class="note"><b>La règle :</b> une tension qui tire, autour de 6 sur 10, jamais une douleur vive. Respire lentement par le ventre ; à chaque expiration, laisse-toi descendre un peu.</div>
      <section class="sec"><h2>Avant la salle · 5 min</h2><p class="small">Des mouvements, pas des positions tenues : les hanches chauffent sans que tu perdes de force pour les cleans et le squat.</p><button class="btn block" style="margin-top:10px" data-act="run" data-k="debut">${I.play}Routine guidée</button>${STRETCH.debut.items.map(card).join("")}</section>
      <section class="sec"><h2>Le soir · 12 min</h2><p class="small">Après le tapis ou avant de dormir, muscles chauds : c'est là que tu gagnes de l'amplitude.</p><button class="btn block" style="margin-top:10px" data-act="run" data-k="fin">${I.play}Routine guidée</button>
      <div class="note"><b>Pour aller plus vite :</b> dans la position, sans bouger, pousse 5 s avec le muscle étiré contre le sol (dans la grenouille, comme pour serrer les genoux). Relâche en soufflant et descends un peu plus. 2 à 3 fois par étirement.</div>${STRETCH.fin.items.map(card).join("")}</section>`;
  }
  else if (s === "montre") {
    view().innerHTML = H("Apple Watch", "Une app web ne peut pas lire Santé directement. Un raccourci iPhone le fait à sa place et copie ta séance.") + `
      <div class="card"><b>Pendant la séance</b><p class="small">Lance un entraînement sur la montre : « Musculation traditionnelle », « Arts martiaux » ou « Vélo d'intérieur ». La fréquence cardiaque est alors mesurée toutes les quelques secondes.</p></div>
      <section class="sec"><h2>Créer le raccourci (une fois)</h2><div class="card"><ol class="steps">
        <li>App <b>Raccourcis</b> → <b>+</b>. Nomme-le <b>Kuzushi</b>.</li>
        <li>Ajoute <b>Rechercher des échantillons de santé</b> : type <b>Fréquence cardiaque</b>, date de début <b>dans les dernières 3 heures</b>, tri par <b>Date de début</b>, du plus ancien au plus récent, sans limite.</li>
        <li>Ajoute <b>Répéter avec chacun</b>. Dedans : <b>Formater la date</b> (Élément répété → Date de début, format <b>ISO 8601</b>, avec l'heure), puis <b>Texte</b> : Date formatée, un point-virgule, Élément répété → Valeur.</li>
        <li>Après la boucle : <b>Combiner le texte</b> (Résultats répétés, séparateur Nouvelle ligne).</li>
        <li>Ajoute un second <b>Rechercher des échantillons de santé</b> : type <b>Énergie active</b>, dernières 3 heures. Puis <b>Calculer les statistiques</b> → <b>Somme</b>. Puis <b>Texte</b> : kcal;Statistiques.</li>
        <li>Ajoute <b>Texte</b> : KUZUSHI, retour à la ligne, le texte kcal, retour à la ligne, le texte combiné.</li>
        <li>Termine par <b>Copier dans le presse-papiers</b>. Ajoute le raccourci à l'écran d'accueil.</li></ol></div>
        <p class="small">Après la séance : lance le raccourci, ouvre Kuzushi, touche « Importer la séance ». La séance est repérée toute seule (les moments au-dessus de 100 bpm).</p></section>
      <section class="sec"><h2>Ta FC max</h2><div class="card"><div class="stepper"><button data-act="p-step" data-f="hrmax" data-d="-1" aria-label="Moins">${I.minus}</button><div class="val"><input data-pf="hrmax" inputmode="numeric" value="${hrmax()}" style="--len:3" aria-label="Fréquence cardiaque maximale"><span class="u">bpm</span></div><button data-act="p-step" data-f="hrmax" data-d="1" aria-label="Plus">${I.add}</button></div>
        <p class="small">Par défaut : 220 moins ton âge. Si la montre t'a déjà mesuré plus haut sur un 4×4, mets ce chiffre : les zones seront plus justes.</p></div></section>`;
  }
  else if (s === "cou") {
    view().innerHTML = H("Cou à l'élastique", "Après chaque séance de salle. 2 × 15-20 dans chaque direction, 2 à 3 reps en réserve. Tempo : 2 s aller, 1 s tenue, 2 s retour.") + `
      <div class="st"><h3 class="h3">Flexion</h3><p>Élastique accroché derrière toi à hauteur de tête, la bande sur le front. Rentre le menton vers la poitrine, puis reviens lentement.</p></div>
      <div class="st"><h3 class="h3">Extension</h3><p>Face à l'ancrage, la bande derrière la tête. Pousse la tête vers l'arrière, regard au plafond, puis reviens.</p></div>
      <div class="st"><h3 class="h3">Inclinaison</h3><p>De côté par rapport à l'ancrage, la bande sur le côté de la tête. Penche l'oreille vers l'épaule opposée. 15 à 20 par côté.</p></div>
      <div class="note"><b>Progression :</b> trop facile, recule de 20-30 cm, puis passe à l'élastique plus dur. L'élastique glisse : une serviette ou un bonnet entre la bande et la tête.</div>
      <div class="alert"><b>Stop</b> si douleur vive, mal de tête ou fourmillements dans les bras.</div>`;
  }
  else if (s === "cardio") {
    view().innerHTML = H("4×4 norvégien", "La méthode qui fait le plus monter la VO2max : ce qui te permet d'enchaîner les efforts dans un même round.") + `
      <div class="card"><div class="kv">${[["Échauffement","10 min ≈ 100 W"],["Bloc fort × 4","4 min · 175-185 bpm"],["Récupération active","3 min ≈ 100 W"],["Retour au calme","5 min"]].map(([a, b]) => `<div><span>${a}</span><b>${b}</b></div>`).join("")}</div>
      <p class="small">Bloc fort : tu peux dire 2-3 mots, pas une phrase. Mêmes watts du premier au dernier bloc. Les quatre blocs tiennent : +10 W la fois suivante.</p>
      <button class="btn block" style="margin-top:12px" data-act="run" data-k="4x4">${I.play}Lancer le 4×4 guidé</button></div>`;
  }
  else if (s === "regles") {
    view().innerHTML = H("Règles du programme") + `<div class="card"><ol class="steps">
      <li><b>Réserve :</b> les reps qu'il te reste en fin de série. Note-la à chaque série : c'est elle qui règle ta charge.</li>
      <li><b>Progression :</b> haut de la fourchette partout avec la bonne réserve, alors +2,5 kg en haut du corps, +5 kg en bas. Kuzushi le calcule.</li>
      <li><b>Vitesse :</b> monte chaque rep aussi vite que possible. Sur l'haltérophilie, arrête la série dès que la barre ralentit.</li>
      <li><b>Jamais l'échec</b> les jours où il y a du tapis le soir.</li>
      <li><b>Sangles :</b> dernière série des tirages, et shrugs.</li>
      <li><b>Douleur :</b> gêne à l'aine qui revient, arrête la série une rep avant. Une bosse, une douleur en toussant ou plus de 3-4 jours : médecin.</li></ol></div>
      <section class="sec"><h2>Le bloc</h2><div class="card"><div class="kv">${[["Semaines 1 à 6","Progression"],["Semaine 7","Décharge : moitié des séries, −10 %"],["Semaine 8","Bilan"],["Semaines 9 à 12","On continue si ça progresse"],["Cette semaine","Semaine " + blockWeek()]].map(([a, b]) => `<div><span>${a}</span><b>${b}</b></div>`).join("")}</div></div></section>`;
  }
  else if (s === "profil") {
    const p = P(), F = (k, l, u, im = "decimal", ph = "") => `<div class="field"><label for="pf-${k}">${l}</label><div style="position:relative"><input class="input" id="pf-${k}" data-pf="${k}" inputmode="${im}" value="${esc(typeof p[k] === "number" ? fin(p[k]) : (p[k] ?? ""))}" placeholder="${ph}">${u ? `<span style="position:absolute;right:14px;top:14px;font-size:14px;color:var(--ink3)">${u}</span>` : ""}</div></div>`;
    view().innerHTML = H("Profil", "Gardé seulement sur ce téléphone. Sert aux calories, aux zones cardiaques et au contexte envoyé à Claude.") + `
      <div class="card" style="display:flex;flex-direction:column;gap:14px">
        ${F("name", "Prénom", "", "text", "Optionnel")}
        <div class="grid2">${F("age", "Âge", "ans", "numeric")}${F("height", "Taille", "cm", "numeric")}</div>
        <div class="grid2">${F("startW", "Poids de départ", "kg")}${F("goalW", "Poids visé", "kg")}</div>
        <div class="grid2">${F("kcal", "Calories par jour", "kcal", "numeric")}${F("prot", "Protéines", "g", "numeric")}</div>
        <div class="field"><label for="pf-blockStart">Début du bloc (lundi de la semaine 1)</label><input class="input" type="date" id="pf-blockStart" data-pf="blockStart" value="${esc(p.blockStart || "")}"></div>
        <div class="field"><label for="pf-comp">Prochaine compét</label><input class="input" type="date" id="pf-comp" data-pf="comp" value="${esc(p.comp || "")}"></div>
        <div class="field"><label for="pf-coachNotes">À savoir pour Claude (alimentation, blessures…)</label><textarea id="pf-coachNotes" data-pf="coachNotes" placeholder="Ex. : genou fragile, pas de produits laitiers.">${esc(p.coachNotes || "")}</textarea></div>
      </div><p class="small">Chaque champ est enregistré dès que tu le quittes.</p>
      <section class="sec"><h2>Reprise après une pause</h2><div class="card">
        <p style="margin:0">${p.reprise ? `Reprise en cours depuis le ${esc(fmtDate(p.blockStart, {day:"numeric", month:"long"}))} : semaine ${blockWeek()} du bloc.` : "Tu as arrêté la salle quelques semaines ? Le bloc repart à la semaine 1 et les charges reprennent en douceur."}</p>
        <p class="small">Semaine 1 à 70 % de tes charges d'avant, semaine 2 à 85 %, puis retour par doubles paliers jusqu'à ton niveau.</p>
        <button class="btn block" style="margin-top:12px" data-act="restart-block">${p.reprise ? "Recommencer encore à la semaine 1" : "Reprendre à la semaine 1"}</button>
        ${p.reprise ? `<button class="btn block line" style="margin-top:8px" data-act="reprise-off">Arrêter le mode reprise</button>` : ""}
      </div></section>`;
  }
  else if (s === "donnees") {
    const n = Object.keys(DB.logs).length, last = DB.meta.lastBackup ? fmtDate(ds(new Date(DB.meta.lastBackup)), {day:"numeric", month:"long", year:"numeric"}) : "jamais";
    const size = (JSON.stringify(DB).length / 1024).toLocaleString("fr-FR", {maximumFractionDigits:0});
    view().innerHTML = H("Sauvegarde", "Tes séances sont enregistrées sur ce téléphone, même hors ligne. Une sauvegarde te protège si tu changes de téléphone ou supprimes l'app.") + `
      <div class="card"><div class="kv">${[["Séances enregistrées", n], ["Taille", size + " Ko"], ["Dernière sauvegarde", last], ["Stockage protégé", `<span id="persist">…</span>`]].map(([a, b]) => `<div><span>${a}</span><b>${b}</b></div>`).join("")}</div>
      <button class="btn block" style="margin-top:14px" data-act="export">${I.share}Sauvegarder mes données</button>
      <p class="small">Un fichier s'ouvre dans le menu de partage : choisis « Enregistrer dans Fichiers » (iCloud Drive).</p>
      <button class="btn block sec" style="margin-top:12px" data-act="import">${I.upload}Restaurer une sauvegarde</button>
      <input type="file" id="importIn" accept="application/json,.json" hidden></div>`;
    try { navigator.storage?.persisted?.().then(v => { const el = $("#persist"); if (el) el.textContent = v ? "oui" : "non (normal sur iPhone)"; }); } catch {}
  }
  else if (s === "installer") {
    view().innerHTML = H("Installer sur l'iPhone") + `<div class="card">${standalone() ? `<div class="row" style="flex-wrap:nowrap">${I.ok}<b>Kuzushi est installée : tu l'utilises en plein écran.</b></div>` : `<ol class="steps"><li>Ouvre cette page dans <b>Safari</b>.</li><li>Touche le bouton <b>Partager</b> (le carré avec la flèche).</li><li>Choisis <b>Sur l'écran d'accueil</b>, vérifie que « Ouvrir comme app web » est activé, puis <b>Ajouter</b>.</li><li>Ouvre Kuzushi depuis l'icône : plein écran, sans barre Safari, et ça marche hors ligne.</li></ol>`}</div>
      <p class="small">Les mises à jour arrivent toutes seules : quand une nouvelle version est prête, un message te propose de recharger.</p>
      <section class="sec"><h2>À propos</h2><div class="card"><p style="margin:0">Kuzushi ${VERSION}. Police Inter, sous licence SIL Open Font.</p><p class="small">Kuzushi (崩し) : en judo, l'art de déséquilibrer l'adversaire avant de le projeter.</p></div></section>`;
  }
}

/* ============================== FEUILLES ET MESSAGES ============================== */
function openSheet(html){ closeSheet(); const s = document.createElement("div"); s.className = "scrim"; s.id = "scrim"; s.innerHTML = `<div class="sheet" role="dialog" aria-modal="true"><div class="grab"></div>${html}<button class="btn block sec" style="margin-top:12px" data-act="close-sheet">Fermer</button></div>`; document.body.appendChild(s); frTypo(s); }
function closeSheet(){ $("#scrim")?.remove(); }
let toastT = null;
function toast(msg, action, fn){
  $("#toast")?.remove(); clearTimeout(toastT);
  const t = document.createElement("div"); t.className = "toast"; t.id = "toast"; t.setAttribute("role", "status");
  t.innerHTML = `<span>${esc(msg)}</span>${action ? `<button>${esc(action)}</button>` : ""}`;
  if (action) t.querySelector("button").onclick = () => { fn(); t.remove(); };
  document.body.appendChild(t); toastT = setTimeout(() => t.remove(), action ? 5000 : 2600);
}

/* ============================== MINUTEUR DE REPOS ============================== */
const timer = {end:0, total:0, label:"", iv:null, done:false};
let AC = null, wake = null;
function audio(){ try { AC = AC || new (window.AudioContext || window.webkitAudioContext)(); AC.resume?.(); } catch {} }
function beep(n = 3, f = 880){ try { audio(); for (let j = 0; j < n; j++) { const o = AC.createOscillator(), g = AC.createGain(); o.type = "sine"; o.frequency.value = f; g.gain.setValueAtTime(0.0001, AC.currentTime + j*.22); g.gain.exponentialRampToValueAtTime(.22, AC.currentTime + j*.22 + .02); g.gain.exponentialRampToValueAtTime(0.0001, AC.currentTime + j*.22 + .16); o.connect(g); g.connect(AC.destination); o.start(AC.currentTime + j*.22); o.stop(AC.currentTime + j*.22 + .18); } } catch {} }
function keepAwake(){ try { if (!wake && navigator.wakeLock) navigator.wakeLock.request("screen").then(w => { wake = w; w.addEventListener?.("release", () => { wake = null; }); }).catch(() => {}); } catch {} }
function startRest(sec, label, next = false){
  audio(); keepAwake();
  $("#timer").style.setProperty("--tc", COL[state.sel] || "var(--c)");
  timer.end = Date.now() + sec*1000; timer.total = sec; timer.label = label; timer.next = next; timer.done = false;
  const el = $("#timer"); el.hidden = false; el.classList.remove("done");
  clearInterval(timer.iv); timer.iv = setInterval(tickTimer, 250); tickTimer();
}
function tickTimer(){
  const el = $("#timer"); if (!el || el.hidden) return;
  const left = (timer.end - Date.now()) / 1000, R = 21, C = 2 * Math.PI * R, pct = clamp(left / timer.total, 0, 1);
  el.querySelector(".tn").textContent = (left < 0 ? "+" : "") + mmss(Math.abs(left));
  el.querySelector(".tl").innerHTML = `<b>${left > 0 ? (timer.next ? "Exercice suivant" : "Repos") : "C'est reparti"}</b><span>${esc(timer.label)}</span>`;
  el.querySelector(".arc").setAttribute("stroke-dasharray", `${(C * pct).toFixed(1)} ${C.toFixed(1)}`);
  if (left <= 0 && !timer.done) { timer.done = true; el.classList.add("done"); beep(3); }
}
function stopRest(){ clearInterval(timer.iv); $("#timer").hidden = true; }

/* ============================== ROUTINES GUIDÉES ============================== */
function phases(kind){
  if (kind === "4x4") { const p = [{l:"Échauffement", s:600, i:"Vélo ou assault bike à environ 100 W, facile. Monte doucement le rythme sur les deux dernières minutes.", k:"var(--cardio)"}];
    for (let b = 1; b <= 4; b++) { p.push({l:`Bloc fort ${b} sur 4`, s:240, i:"175-185 bpm. Tu peux dire 2-3 mots, pas une phrase. Mêmes watts que le bloc 1 ; si tu ne tiens pas, baisse de 10 W la prochaine fois.", k:"var(--red)"}); if (b < 4) p.push({l:"Récupération active", s:180, i:"Continue de pédaler à environ 100 W. Ne t'arrête pas.", k:"var(--green)"}); }
    p.push({l:"Retour au calme", s:300, i:"Très facile. Ensuite, étirements.", k:"var(--cardio)"}); return p; }
  return STRETCH[kind].items.flatMap(x => x.ph.map(([l, s]) => ({l, s, i:x.how.join(" ") + " Tu dois sentir " + x.feel, k:"var(--souple)"})));
}
let run = null;
const remain = () => run.hold ? run.left : Math.max(0, run.end - Date.now());
function startRunner(kind){
  audio(); keepAwake(); stopRunner();
  run = {p:phases(kind), k:0, hold:false, left:0, end:0}; run.end = Date.now() + run.p[0].s * 1000;
  const el = document.createElement("div"); el.className = "runner"; el.id = "runner"; document.body.appendChild(el);
  run.iv = setInterval(drawRunner, 250); drawRunner(true);
}
function drawRunner(full){
  if (!run) return;
  if (!run.hold && run.end - Date.now() <= 0) { if (run.k < run.p.length - 1) { run.k++; run.end = Date.now() + run.p[run.k].s * 1000; beep(2, 660); full = true; } else { beep(4); stopRunner(); toast("Routine terminée."); return; } }
  const ph = run.p[run.k], l = Math.ceil(remain() / 1000), el = $("#runner"), R = 46, C = 2 * Math.PI * R;
  if (full) {
    el.style.setProperty("--k", ph.k);
    el.innerHTML = `<div class="rtop"><span class="small">${run.k + 1} sur ${run.p.length}</span><button class="ibtn" data-act="run-close" aria-label="Fermer">${I.close}</button></div>
      <div class="rbar">${run.p.map((_, j) => `<i class="${j < run.k ? "f" : j === run.k ? "c" : ""}"${j === run.k ? ' id="rcur"' : ""}></i>`).join("")}</div>
      <h2>${esc(ph.l)}</h2>
      <div class="rclock"><svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="${R}" fill="none" stroke="var(--s3)" stroke-width="5"/><circle id="rarc" cx="50" cy="50" r="${R}" fill="none" stroke="${ph.k}" stroke-width="5" stroke-linecap="round"/></svg><b id="rclock"></b></div>
      <div class="info">${esc(ph.i)}</div>
      <div class="nx">${run.k < run.p.length - 1 ? "Ensuite : " + esc(run.p[run.k + 1].l) : "Dernière étape"}</div>
      <div class="ctl"><button class="btn sec" data-act="run-pause">${run.hold ? I.play + "Reprendre" : I.pause + "Pause"}</button><button class="btn sec" data-act="run-next">${I.skip}Suivant</button><button class="btn sec" data-act="run-close">Fermer</button></div>`;
    frTypo(el);
  }
  $("#rclock").textContent = mmss(l);
  $("#rarc").setAttribute("stroke-dasharray", `${(C * (remain() / 1000 / ph.s)).toFixed(1)} ${C.toFixed(1)}`);
  const cr = $("#rcur"); if (cr) cr.style.setProperty("--p", ((1 - remain() / 1000 / ph.s) * 100).toFixed(1) + "%");
}
function stopRunner(){ if (run) clearInterval(run.iv); run = null; $("#runner")?.remove(); }

/* ============================== ACTIONS ============================== */
const standalone = () => window.navigator.standalone === true || matchMedia("(display-mode: standalone)").matches;
function exByIndex(i){ return SESS[state.sel].ex[+i]; }
function logSet(i, v){
  const ex = exByIndex(i), c = cur(), key = state.sel + ":" + ex.k, d = state.draft[key] || {};
  const kg = num(d.kg), r = num(d.r);
  if (kg == null || r == null) { toast("Indique la charge et les reps."); return; }
  const arr = c.sets[ex.k] = c.sets[ex.k] || [];
  let idx;
  if (state.edit && state.edit.k === ex.k) { idx = state.edit.i; arr[idx] = {...arr[idx], kg, r, rir:+v, done:true}; state.edit = null; delete state.draft[key]; putLog(c); render(); toast(`Série ${idx + 1} modifiée.`); return; }
  idx = arr.filter(x => x && x.done).length;
  const before = JSON.stringify(arr);
  arr.splice(idx, arr.length - idx, {kg, r, rir:+v, done:true, t:Date.now()});
  putLog(c);
  const es = exState(ex, c), S = SESS[state.sel];
  const allDone = S.ex.every(e => exState(e, c).done);
  if (es.done) { const nx = S.ex.findIndex(e => !exState(e, c).done); state.open = nx < 0 ? null : nx; }
  render();
  if (!allDone) startRest(ex.rest, es.done ? (S.ex[state.open]?.n || "") : ex.n, es.done); else { stopRest(); beep(2, 990); }
  if (es.done && state.open != null) setTimeout(() => document.getElementById("ex" + state.open)?.scrollIntoView({behavior:"smooth", block:"start"}), 60);
  toast(`Série ${idx + 1} : ${fk(kg)} × ${r}, réserve ${v >= 4 && ex.t !== "carry" ? "4+" : v}.`, "Annuler", () => { const c2 = cur(); c2.sets[ex.k] = JSON.parse(before); putLog(c2); if (exState(ex, c2).done === false) state.open = +i; stopRest(); render(); });
}
function exportData(){
  const name = `kuzushi-sauvegarde-${today()}.json`, blob = new Blob([JSON.stringify({app:"kuzushi", v:1, at:new Date().toISOString(), ...DB}, null, 1)], {type:"application/json"});
  const done = () => { DB.meta.lastBackup = Date.now(); persist(); render(); };
  try {
    const file = new File([blob], name, {type:"application/json"});
    if (navigator.canShare && navigator.canShare({files:[file]})) { navigator.share({files:[file], title:"Sauvegarde Kuzushi"}).then(done).catch(() => {}); return; }
  } catch {}
  const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000); done();
}
function importData(file){
  const fr = new FileReader();
  fr.onload = () => { try { const o = JSON.parse(fr.result); if (!o || !o.logs || !o.prof) throw 0;
      openSheet(`<h2>Restaurer cette sauvegarde ?</h2><p class="small">${Object.keys(o.logs).length} séances, du ${esc(o.at ? new Date(o.at).toLocaleDateString("fr-FR") : "?")}. Tes données actuelles seront remplacées.</p><button class="btn block" style="margin-top:12px" data-act="import-go">Remplacer mes données</button>`);
      pendingImport = o; } catch { toast("Ce fichier n'est pas une sauvegarde Kuzushi."); } };
  fr.readAsText(file);
}
let pendingImport = null;
function onClick(e){
  if (e.target.id === "scrim" && DB.meta.onboarded) { closeSheet(); return; }
  const b = e.target.closest("[data-act]"); if (!b) return;
  const a = b.dataset.act, k = b.dataset.k;
  switch (a) {
    case "tab": go(b.dataset.tab); break;
    case "go": go(b.dataset.tab, b.dataset.sub || null); break;
    case "start": state.sel = k; state.open = null; state.edit = null; go("salle"); keepAwake(); break;
    case "sess": state.sel = k; state.open = null; state.edit = null; render(); break;
    case "toggle": { const i = +b.dataset.i; state.open = state.open === i ? -1 : i; state.edit = null; render(); if (state.open === i) document.getElementById("ex" + i)?.scrollIntoView({block:"nearest", behavior:"smooth"}); break; }
    case "forme": { const c = cur(); c.forme = k; putLog(c); state.draft = {}; render(); break; }
    case "d-step": { const ex = exByIndex(b.dataset.i), key = state.sel + ":" + ex.k, d = state.draft[key]; if (!d) break; const f = b.dataset.f, dir = +b.dataset.d;
      if (f === "kg" && d.kg == null) d.kg = ex.load === "lest" ? 0 : ex.load === "hal" ? 10 : 20; /* départ : barre vide, haltères de 10 kg, poids du corps */
      else d[f] = Math.max(0, Math.round(((num(d[f]) || 0) + dir * (f === "kg" ? ex.step : (ex.t === "carry" ? 5 : 1))) * 100) / 100); const inp = document.querySelector(`input[data-draft="${f}"][data-i="${b.dataset.i}"]`); if (inp) { inp.value = f === "kg" ? fin(d[f]) : d[f]; inp.style.setProperty("--len", lenOf(inp.value)); } if (f === "kg") { const art = document.getElementById("ex" + b.dataset.i); if (ex.bar && !art?.querySelector(".barbell")) { render(); break; } const big = art?.querySelector(".load .big"); if (big) big.firstChild.nodeValue = fk(d.kg); const bb = art?.querySelector(".barbell"); if (bb && ex.bar) { const wrap = document.createElement("div"); wrap.innerHTML = barbell(d.kg); bb.nextElementSibling?.remove(); bb.replaceWith(...wrap.childNodes); } } break; }
    case "log": logSet(b.dataset.i, +b.dataset.v); break;
    case "edit-set": { const ex = exByIndex(b.dataset.i); state.edit = {k:ex.k, i:+b.dataset.j}; delete state.draft[state.sel + ":" + ex.k]; render(); break; }
    case "edit-cancel": { const ex = SESS[state.sel].ex.find(e => e.k === state.edit?.k); state.edit = null; if (ex) delete state.draft[state.sel + ":" + ex.k]; render(); break; }
    case "del-set": { const ex = exByIndex(b.dataset.i), c = cur(); const arr = c.sets[ex.k] || []; arr.splice(state.edit.i, 1); state.edit = null; delete state.draft[state.sel + ":" + ex.k]; putLog(c); render(); toast("Série supprimée."); break; }
    case "clear-sess": openSheet(`<h2>Effacer la séance du jour ?</h2><p class="small">Toutes les séries de ${esc(SESS[state.sel].name)} notées aujourd'hui seront supprimées.</p><button class="btn block" style="margin-top:12px;background:var(--warn)" data-act="clear-go">Effacer</button>`); break;
    case "clear-go": delete DB.logs[logId(today(), state.sel)]; persist(); state.draft = {}; state.open = null; closeSheet(); stopRest(); render(); toast("Séance effacée."); break;
    case "run": startRunner(k); break;
    case "run-close": stopRunner(); break;
    case "run-next": if (run) { run.hold = false; run.end = Date.now(); drawRunner(); } break;
    case "run-pause": if (run) { if (run.hold) { run.end = Date.now() + run.left; run.hold = false; } else { run.left = remain(); run.hold = true; } drawRunner(true); } break;
    case "rest-add": timer.end = Math.max(timer.end, Date.now()) + 30000; timer.total += 30; timer.done = false; $("#timer").classList.remove("done"); tickTimer(); break;
    case "rest-stop": stopRest(); break;
    case "gotapis": state.matKind = k; go("tapis"); break;
    case "mat": state.matKind = k; render(); break;
    case "rpe": saveMat({rpe:+b.dataset.v}); render(); break;
    case "tag": { const tg = new Set(matDoc(state.matKind).tags || []); tg.has(b.dataset.v) ? tg.delete(b.dataset.v) : tg.add(b.dataset.v); saveMat({tags:[...tg]}); render(); break; }
    case "mat-save": { const d = matDoc(state.matKind); saveMat({minutes:num(document.querySelector('input[data-mf="minutes"]')?.value) ?? d.minutes ?? 90, rounds:num(document.querySelector('input[data-mf="rounds"]')?.value) ?? d.rounds ?? 5}); render(); toast("Séance enregistrée."); break; }
    case "m-step": { const f = b.dataset.f, d = matDoc(state.matKind), v = Math.max(0, (num(d[f]) ?? (f === "minutes" ? 90 : 5)) + +b.dataset.d); saveMat({[f]:v}); const inp = document.querySelector(`input[data-mf="${f}"]`); if (inp) { inp.value = v; inp.style.setProperty("--len", lenOf(v)); } break; }
    case "watch": importWatch(b.dataset.target); break;
    case "watch-go": { const w = parseShortcut($("#wpaste")?.value); if (!w) { $("#wmsg").textContent = "Je ne reconnais pas ces données. Relance le raccourci juste après ta séance, puis colle à nouveau."; break; } storeWatch(b.dataset.target, w); break; }
    case "coach": openCoach(); break;
    case "coach-bilan": { const r = weekReview(); openCoach(`Fais le bilan de ma semaine en 6-8 lignes et donne-moi 2-3 ajustements concrets pour la semaine prochaine. Données : salle ${r.gymDone}/${r.gymPlan}, tapis ${r.matDone}/${r.matPlan}, RPE moyen ${r.rpe != null ? f1(r.rpe) : "inconnu"}, exercices en hausse ${r.up}, stables ${r.same}, en baisse ${r.down}. ${weightStats().msg}`); break; }
    case "coach-go": { const q = ($("#coachq")?.value || "").trim(); const text = context() + "\n\nMa question : " + q; try { navigator.clipboard.writeText(text).then(() => toast("Copié. Colle-le dans Claude.")).catch(() => toast("Copie impossible : sélectionne le texte à la main.")); } catch {} setTimeout(closeSheet, 300); break; }
    case "close-sheet": closeSheet(); break;
    case "w-step": { const inp = $("#wIn"); const v = Math.round(((num(inp.value) || 70) + +b.dataset.d) * 10) / 10; inp.value = f1(v); break; }
    case "w-save": { const v = num($("#wIn").value); if (!v || v < 30 || v > 250) { toast("Poids invalide."); break; } P().weights = {...(P().weights || {}), [today()]: Math.round(v * 10) / 10}; if (!P().startW) { P().startW = v; P().startD = today(); } persist(); render(); toast(`Pesée notée : ${f1(v)} kg.`); break; }
    case "wk-gym": { const d = b.dataset.d; P().week = {...(P().week || {}), [d]: {...dayCfg(+d), gym:k || null}}; persist(); render(); break; }
    case "wk-mat": { const d = b.dataset.d, c = dayCfg(+d), m = new Set(c.mats); m.has(k) ? m.delete(k) : m.add(k); if (k === "jjb" && m.has("jjb")) m.delete("jjbflow"); if (k === "jjbflow" && m.has("jjbflow")) m.delete("jjb"); P().week = {...(P().week || {}), [d]: {...c, mats:["grappling","jjb","jjbflow"].filter(z => m.has(z))}}; persist(); render(); break; }
    case "wk-car": { const d = b.dataset.d, c = dayCfg(+d); P().week = {...(P().week || {}), [d]: {...c, cardio:!c.cardio}}; persist(); render(); break; }
    case "wk-reset": P().week = null; persist(); render(); toast("Semaine conseillée rétablie."); break;
    case "p-step": { const f = b.dataset.f, v = (num(P()[f]) || (f === "hrmax" ? hrmax() : 0)) + +b.dataset.d; P()[f] = v; persist(); const inp = document.querySelector(`input[data-pf="${f}"]`); if (inp) inp.value = v; break; }
    case "export": exportData(); break;
    case "import": $("#importIn")?.click(); break;
    case "import-go": if (pendingImport) { DB = {v:1, logs:pendingImport.logs, prof:{...PDEF, ...pendingImport.prof}, meta:{...(pendingImport.meta || {}), lastBackup:Date.now()}}; flush(); pendingImport = null; closeSheet(); state.draft = {}; render(); toast("Sauvegarde restaurée."); } break;
    case "hide-install": DB.meta.hideInstall = true; persist(); render(); break;
    case "restart-block": P().blockStart = mondayOf(today()); P().reprise = true; state.draft = {}; persist(); render(); toast("Bloc relancé : semaine 1, reprise à 70 %."); break;
    case "reprise-off": P().reprise = false; state.draft = {}; persist(); render(); toast("Mode reprise arrêté."); break;
    case "onb-go": { DB.meta.onboarded = true; persist(); closeSheet(); render(); break; }
  }
}
function onChange(e){
  const t = e.target;
  if (t.id === "progSel") { state.progEx = t.value; render(); return; }
  if (t.id === "importIn") { const f = t.files?.[0]; t.value = ""; if (f) importData(f); return; }
  if (t.dataset.draft) { const ex = exByIndex(t.dataset.i), key = state.sel + ":" + ex.k, d = state.draft[key]; if (d) { d[t.dataset.draft] = num(t.value); if (t.dataset.draft === "kg") render(); } return; }
  if (t.dataset.mf) { const f = t.dataset.mf; saveMat({[f]: f === "notes" ? t.value : num(t.value)}); return; }
  if (t.dataset.pf) {
    const f = t.dataset.pf, raw = t.value.trim();
    P()[f] = ["name","blockStart","comp","coachNotes"].includes(f) ? (raw || (f === "blockStart" ? "2026-11-09" : null)) : num(raw);
    if (f === "startW" && num(raw)) { if (!P().startD) P().startD = today(); if (!Object.keys(P().weights || {}).length) P().weights = {[today()]: num(raw)}; }
    persist(); if (!t.closest("#scrim")) toast("Profil enregistré."); return;
  }
}

/* ============================== DÉMARRAGE ============================== */
function shell(){
  document.body.insertAdjacentHTML("afterbegin", `<main id="view" class="screen"></main>
  <nav class="tabbar" aria-label="Navigation">${[["jour","Jour"],["salle","Salle"],["tapis","Tapis"],["progres","Progrès"],["plus","Plus"]].map(([k, l]) => `<button data-act="tab" data-tab="${k}">${I[k]}<span>${l}</span></button>`).join("")}</nav>
  <div class="timer" id="timer" hidden role="timer"><div class="tr"><svg viewBox="0 0 50 50"><circle cx="25" cy="25" r="21" fill="none" stroke="rgba(255,255,255,.12)" stroke-width="4"/><circle class="arc" cx="25" cy="25" r="21" fill="none" stroke="var(--tc,var(--c))" stroke-width="4" stroke-linecap="round"/></svg></div><span class="tn num">0:00</span><span class="tl"></span><button class="ibtn" data-act="rest-add" aria-label="Ajouter 30 secondes"><b style="font:800 15px var(--d)">+30</b></button><button class="ibtn" data-act="rest-stop" aria-label="Arrêter le repos">${I.close}</button></div>`);
  document.addEventListener("click", onClick);
  document.addEventListener("change", onChange);
  document.addEventListener("input", e => { const t = e.target; if (t.closest && t.closest(".stepper")) t.style.setProperty("--len", lenOf(t.value)); });
  document.addEventListener("touchstart", audio, {once:true, passive:true});
}
function onboarding(){
  if (DB.meta.onboarded) return;
  openSheet(`<h2>Bienvenue dans Kuzushi</h2><p class="small">Ton carnet de salle, de tapis et de cardio. Tout reste sur ce téléphone et marche hors ligne.</p>
    <div style="display:flex;flex-direction:column;gap:12px;margin-top:14px">
      <div class="grid2"><div class="field"><label for="ob-age">Âge</label><input class="input" id="ob-age" data-pf="age" inputmode="numeric" placeholder="ans"></div><div class="field"><label for="ob-h">Taille</label><input class="input" id="ob-h" data-pf="height" inputmode="numeric" placeholder="cm"></div></div>
      <div class="grid2"><div class="field"><label for="ob-w">Poids actuel</label><input class="input" id="ob-w" data-pf="startW" inputmode="decimal" placeholder="kg"></div><div class="field"><label for="ob-g">Poids visé</label><input class="input" id="ob-g" data-pf="goalW" inputmode="decimal" placeholder="kg"></div></div>
    </div><p class="small">Tu pourras tout changer plus tard dans Plus → Profil.</p>
    <button class="btn block" style="margin-top:12px" data-act="onb-go">C'est parti</button>`);
  $("#scrim .sheet > .btn.sec")?.remove();
}
function registerSW(){
  if (!("serviceWorker" in navigator)) return;
  navigator.serviceWorker.register("sw.js").then(reg => {
    const prompt = w => toast("Nouvelle version de Kuzushi prête.", "Recharger", () => w.postMessage("skip"));
    if (reg.waiting && navigator.serviceWorker.controller) prompt(reg.waiting);
    reg.addEventListener("updatefound", () => { const w = reg.installing; w?.addEventListener("statechange", () => { if (w.state === "installed" && navigator.serviceWorker.controller) prompt(w); }); });
    setInterval(() => reg.update().catch(() => {}), 60 * 60 * 1000);
  }).catch(() => {});
  let reloaded = false;
  navigator.serviceWorker.addEventListener("controllerchange", () => { if (!reloaded) { reloaded = true; location.reload(); } });
}
shell();
const ce = getLog(today(), dayCfg(new Date().getDay()).gym || "");
state.tab = ce && Object.values(ce.sets || {}).some(a => (a || []).some(x => x && x.done)) ? (state.sel = ce.kind, "salle") : "jour";
render();
onboarding();
registerSW();
})();
