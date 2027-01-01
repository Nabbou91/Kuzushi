/* Tako · donnees/douleurs.js
   Tes douleurs : les zones, ce qui est en cours, et ce qu'elles changent à une séance. */
"use strict";
/* ============================== DOULEURS ============================== */
const ZONES = {
  cou:{n:"Cou", x:100, y:58, p:["cou-","nuque","shrug","zercher","front-squat"]},
  epaule:{n:"Épaule", x:62, y:72, p:["developpe","dips","push-press","snatch","pompes","elevations","barre-au-front","traction","tirage-vertical","landmine","montee-de-corde","oiseau"]},
  coude:{n:"Coude", x:53, y:120, p:["curl","barre-au-front","extension-triceps","dips","traction","montee-de-corde"]},
  main:{n:"Poignet et doigts", x:53, y:164, p:["clean","snatch","front-squat","farmer","suspension","pinch","corde","zercher","rowing","souleve","curl"]},
  cotes:{n:"Côtes", x:118, y:108, p:["roue","crunch","pallof","releves","zercher","sandbag","developpe-couche","dips"]},
  dos:{n:"Bas du dos", x:100, y:142, p:["souleve","good-morning","pendlay","rowing-barre","squat-high-bar","clean","snatch","swing","extension-lombaire","sandbag","zercher"]},
  hanche:{n:"Hanche et aine", x:86, y:166, p:["adducteur","fente","squat","sandbag-a-l-epaule","step-up"]},
  genou:{n:"Genou", x:84, y:224, p:["squat","fente","presse","leg-extension","box-jump","jump","step-up","nordic","leg-curl"]},
  cheville:{n:"Cheville", x:84, y:280, p:["box-jump","jump","fentes-marchees","mollets","farmer"]}
};
/* « Genou droit », « Épaule gauche », « Côtes, à droite » */
const painN = x => { const n = ZONES[x.zone]?.n || "", s = x.side; return !s || s === "deux" ? n : /^(epaule|coude|genou|cheville)$/.test(x.zone) ? `${n} ${s === "droite" && /^(coude|genou)$/.test(x.zone) ? "droit" : s}` : `${n}, à ${s}`; };
const activePains = () => (DB.pains || []).filter(x => !x.end);
const painLevel = x => { const e = Object.entries(x.lv || {}).sort((a, b) => a[0] < b[0] ? -1 : 1); return e.length ? e[e.length - 1][1] : 0; };
const painDays = x => dayDiff(today(), x.start) + 1;
const needsDoctor = x => { const l = painLevel(x), d = painDays(x); return l >= 7 || (d >= 4 && l >= 4) || (d >= 14 && l >= 2); };
/* « curl » pour le coude et le poignet, c'est celui des bras : ni leg curl, ni nordic */
const painSur = (k, t) => k.includes(t) && !(t === "curl" && /leg-curl|nordic|ischio/.test(k));
function painFor(ex){ let best = null; activePains().forEach(x => { const z = ZONES[x.zone]; if (z && z.p.some(t => painSur(ex.k, t))) { const l = painLevel(x); if (l >= 3 && (!best || l > best.level)) best = {level:l, zone:z.n, pain:x}; } }); return best; }
/* ============================== ROUTINES, PARTAGE, BILAN DU MOIS ============================== */
const ZONE_ROUTINE = {cou:"prev_cou", epaule:"prev_epaule", coude:"prev_epaule", main:"prev_main", genou:"prev_genou", cheville:"prev_genou", hanche:"hanche", dos:"recup", cotes:"recup"};
/* Noter une douleur : z = {id, si elle existe déjà ; zone, side, lv de 1 à 10} */
function douleur(z){
  return geste(z.lv >= 6 ? "Noté. Les exercices qui chargent cette zone sont à remplacer aujourd'hui." : "Noté. Tako allège les exercices concernés.", () => {
    let p = DB.pains.find(x => z.id ? x.id === z.id : !x.end && x.zone === z.zone && x.side === z.side); if (!p) { p = {id:uid("pain"), zone:z.zone, side:z.side, start:today(), end:null, lv:{}}; DB.pains.push(p); }
    p.lv[today()] = z.lv; p.end = null; state.draft = {}; });
}
