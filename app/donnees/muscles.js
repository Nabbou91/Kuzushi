/* Tako · donnees/muscles.js
   Quels muscles chaque exercice fait travailler. */
"use strict";
/* ---------- Séries par muscle et par semaine ----------
   Séries « fractionnaires » : 1 pour le muscle qui travaille le plus, ½ ou ¼ pour ceux qui aident (Pelland 2024).
   Cibles hebdomadaires pour la prise de muscle : hautes sur les muscles que tu as mis en priorité (profil), d'entretien sur les autres.
   [clé, nom, cible prioritaire min et max, cible d'entretien min et max]. Pas de gainage : ni suivi ni priorité (2.44.1). */
const MUSC = [["cuisses","Quadriceps",10,16,4,8],["ischios","Ischio-jambiers",7,12,3,6],["fessiers","Fessiers",6,12,3,6],["dos","Dos",12,18,6,10],["epaules","Épaules",8,12,4,8],
  ["cou","Trapèzes et cou",4,10,2,6],["biceps","Biceps et avant-bras",6,10,3,6],["triceps","Triceps",6,10,3,6],["adduct","Adducteurs",6,10,3,6],["pecs","Pectoraux",8,14,3,6]];
const MUS_DEF = ["cuisses", "ischios", "fessiers", "dos", "epaules", "biceps"];
/* Anciennes clés (avant 2.47) : « arriere » couvrait ischios et fessiers, « bras » biceps et triceps */
const musNorm = L => [...new Set((L || MUS_DEF).flatMap(k => k === "arriere" ? ["ischios", "fessiers"] : k === "bras" ? ["biceps", "triceps"] : [k]))].filter(k => MUSC.some(m => m[0] === k));
const musPrio = () => musNorm(P().musPrio);
/* Séries « effectives » par muscle (2.47), comme dans les méta-analyses récentes (Pelland et coll.) : 1 pour le muscle visé,
   0,5 pour un muscle qui travaille nettement en second. Les exercices explosifs (2 à 5 reps loin de l'échec) servent la
   puissance, pas la prise de muscle : ils ne comptent pas. Le squat fait grossir fessiers et adducteurs, pas les ischios
   (Kubo 2019) ; les ischios viennent du leg curl et des charnières de hanche. Cibles : bornes basses dans la zone où chaque
   série rapporte encore bien (5 à 18 séries), bornes hautes réduites par les entraînements de tapis ; entretien vers un
   tiers à la moitié du volume de progression, 3 au moins. */
const MPAT = {explo:{}, jambes:{cuisses:1, fessiers:.5}, post:{ischios:1, fessiers:.5}, pousse:{pecs:1, triceps:.5, epaules:.5}, tire:{dos:1, biceps:.5},
  bras:{biceps:1}, epaules:{epaules:1}, tronc:{}, combat:{biceps:.5}, portes:{biceps:.5, cou:.5}};
/* Exercices qui ne suivent pas leur famille */
const MEX = {"kettlebell-swing":{fessiers:.5, ischios:.5},
  "squat-high-bar":{cuisses:1, fessiers:1, adduct:.5}, "front-squat":{cuisses:1, fessiers:.5, adduct:.5}, "squat-goblet":{cuisses:1, fessiers:.5, adduct:.5},
  "fente-bulgare":{cuisses:1, fessiers:1, adduct:.5}, "fentes-marchees":{cuisses:1, fessiers:1, adduct:.5}, "leg-extension":{cuisses:1}, "adducteurs":{adduct:1}, "mollets-debout":{},
  "souleve-de-terre":{ischios:.5, fessiers:1, dos:.5}, "souleve-de-terre-trap-bar":{cuisses:.5, fessiers:1, ischios:.5}, "hip-thrust":{fessiers:1}, "leg-curl-assis":{ischios:1}, "leg-curl-allonge":{ischios:1}, "nordic-curl":{ischios:1}, "extension-lombaire":{fessiers:.5, ischios:.5},
  "dips-lestes":{pecs:1, triceps:1}, "developpe-militaire":{epaules:1, triceps:.5}, "developpe-epaules-halteres":{epaules:1, triceps:.5}, "landmine-press":{epaules:1, pecs:.5, triceps:.5},
  "montee-de-corde":{dos:1, biceps:1}, "face-pull":{epaules:1, cou:.5}, "oiseau":{epaules:1}, "rotation-externe-poulie":{epaules:.5}, "shrugs":{cou:1},
  "extension-triceps-poulie":{triceps:1}, "barre-au-front":{triceps:1},
  "cou-a-l-elastique":{cou:1}, "flexion-de-nuque-au-disque":{cou:1}, "sandbag-carry":{cou:.5}, "sandbag-a-l-epaule":{}};
const exMus = ex => MEX[ex.k] || MPAT[catEx(ex.k)?.g || ex.g] || {};
