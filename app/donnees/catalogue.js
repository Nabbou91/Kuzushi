/* Tako · donnees/catalogue.js
   Les exercices, les méthodes de cardio, les étirements et les routines que Tako connaît d'office. */
"use strict";
/* Kuzushi · catalogue intégré (fonctionne hors ligne).
   Exercices : t = explo (vitesse) | hyp (force et muscle) | carry (porté, en mètres)
               load = kg (barre, machine, kettlebell) | hal (kg par haltère) | lest (kg ajoutés au poids du corps) | aucune
               u = unité des reps si ce ne sont pas des reps (s = secondes, m = mètres)
               r = fourchette de reps, rir = reps gardées en réserve, rest = repos en secondes, step = palier de charge */
const CATALOG = (() => {
const G = {explo:"Explosif", jambes:"Jambes", post:"Chaîne postérieure", pousse:"Poussée", tire:"Tirage", bras:"Bras", epaules:"Épaules et trapèzes", tronc:"Gainage", combat:"Cou et grip", portes:"Portés"};
/* Repos (2.47.3), d'après les études : le repos sert à refaire les reps visées à la série suivante.
   Lourd (8 reps ou moins à la barre) 3 min (Schoenfeld 2016, Grgic 2018) ; polyarticulaire de 8 à 12 reps 2 min ;
   isolation 1 min 30 (au-delà d'1 min, petit gain ; au-delà d'1 min 30, plus de différence nette : Singer 2024) ;
   explosif à 2-3 reps 2 min (peu de reps par série, la vitesse revient vite : Jukic et Tufano 2022) ; cou 1 min.
   À un bras ou une jambe, le repos se compte après les deux côtés. C'est un minimum : si les reps ne reviennent pas, prends plus. */
const X = (g, n, o) => ({g, n, t:"hyp", load:"kg", step:2.5, s:3, r:[8,12], rir:[1,2], rest:90, ...o});
const EX = [
 X("explo","Hang power clean",{t:"explo",bar:1,s:4,r:[3,3],rir:[3,4],rest:120,eq:"barre",cue:"Barre au-dessus des genoux. Hanches explosives : la barre frôle le haut des cuisses, puis seulement les bras tirent. Coudes vite devant. Si la barre ralentit, arrête l'exercice."}),
 X("explo","Power clean du sol",{t:"explo",bar:1,s:5,r:[2,2],rir:[3,3],rest:120,eq:"barre",cue:"Barre au milieu des pieds, dos plat. Décolle en poussant le sol, explose aux genoux, réception en quart de squat."}),
 X("explo","Hang power snatch",{t:"explo",bar:1,s:4,r:[3,3],rir:[3,4],rest:120,eq:"barre",cue:"Prise large, barre au-dessus des genoux. Extension complète des hanches, la barre monte près du corps, réception bras tendus en quart de squat."}),
 X("explo","Push press",{t:"explo",bar:1,s:4,r:[3,3],rir:[3,4],rest:120,eq:"barre",cue:"Barre sur l'avant des épaules. Petite flexion, jambes d'un coup, barre au-dessus de la tête, sans cambrer."}),
 X("explo","Jump squat haltères",{t:"explo",load:"hal",step:2,s:4,r:[4,4],rir:[3,4],rest:120,eq:"halteres",cue:"Haltères légers le long du corps. Descente rapide en quart de squat, saut le plus haut possible, réception souple et silencieuse."}),
 X("explo","Trap bar jump",{t:"explo",step:5,s:4,r:[4,4],rir:[3,4],rest:120,eq:"barre",cue:"Charge légère (20 à 30 % du soulevé de terre). Saute le plus haut possible, réception amortie, reset entre chaque rep."}),
 X("explo","Kettlebell swing",{t:"explo",step:4,s:4,r:[10,10],rir:[3,4],rest:120,eq:"kettlebell",cue:"Charnière de hanche, pas un squat. Les fessiers propulsent la cloche à hauteur de poitrine, les bras ne lèvent rien."}),
 X("explo","Box jump",{t:"explo",load:"aucune",s:4,r:[4,4],rir:[3,4],rest:120,eq:"pdc",cue:"Saute sur la box, réception pieds à plat en position athlétique. Redescends en marchant, pas en sautant."}),
 X("explo","Lancer de médecine-ball",{t:"explo",step:1,s:4,r:[5,5],rir:[3,4],rest:120,eq:"autre",cue:"Contre un mur ou au sol. Tout le corps pousse : jambes, hanches, puis bras. Chaque lancer à fond."}),
 X("jambes","Squat high bar",{bar:1,step:5,s:4,r:[6,8],rir:[2,3],rest:180,eq:"barre",cue:"Barre sur les trapèzes, buste droit, sous la parallèle. Genoux dans l'axe des pieds."}),
 X("jambes","Front squat",{bar:1,step:5,s:3,r:[6,8],rir:[2,3],rest:180,eq:"barre",cue:"Barre sur l'avant des épaules, coudes hauts, buste droit, sous la parallèle."}),
 X("jambes","Squat goblet",{step:2,r:[8,12],rest:120,eq:"halteres",cue:"Un haltère ou une kettlebell contre la poitrine. Coudes entre les genoux en bas, buste droit."}),
 X("jambes","Pendulum squat",{step:5,s:4,r:[8,10],rir:[1,2],rest:120,eq:"machine",cue:"Toute l'amplitude, descente en 2-3 s, côtes rentrées sans cambrer en bas."}),
 X("jambes","Hack squat",{step:5,s:3,r:[8,10],rest:120,eq:"machine",cue:"Pieds au milieu de la plateforme, descente contrôlée jusqu'en bas, sans décoller le bas du dos."}),
 X("jambes","Presse à cuisses",{step:10,s:3,r:[10,12],rest:120,eq:"machine",cue:"Bas du dos collé au dossier, descends tant que le bassin ne se décolle pas, ne verrouille pas les genoux en haut."}),
 X("jambes","Fente bulgare",{load:"hal",step:2,r:[8,10],rest:120,eq:"halteres",cue:"Charge par haltère, reps par jambe. Genou arrière qui frôle le sol, buste légèrement penché."}),
 X("jambes","Fentes marchées",{load:"hal",step:2,r:[10,12],rest:120,eq:"halteres",cue:"Grands pas, genou arrière qui frôle le sol. Reps par jambe."}),
 X("jambes","Step-up",{load:"hal",step:2,r:[8,10],rest:120,eq:"halteres",cue:"Box à hauteur de genou. Pousse uniquement avec la jambe posée, sans t'aider de celle du bas."}),
 X("jambes","Leg extension",{step:5,r:[10,15],rest:90,eq:"machine",cue:"1 s de contraction en haut, descente en 2-3 s."}),
 X("jambes","Adducteurs",{step:5,r:[12,15],rest:90,eq:"machine",cue:"Ouverture en 2 s en grande amplitude, puis serre fort. Essentiel pour la garde."}),
 X("jambes","Mollets debout",{step:5,r:[10,15],rest:90,eq:"machine",cue:"Grande amplitude : étirement complet en bas, 1 s en haut."}),
 X("post","Soulevé de terre",{bar:1,step:5,s:3,r:[4,6],rir:[2,3],rest:180,eq:"barre",cue:"Barre au milieu des pieds, dos plat, épaules au-dessus de la barre. Pousse le sol, la barre reste collée aux jambes."}),
 X("post","Soulevé de terre roumain",{bar:1,step:5,s:3,r:[6,8],rir:[2,3],rest:180,eq:"barre",cue:"Hanches en arrière, barre collée aux cuisses, dos plat, jusqu'à mi-tibia."}),
 X("post","Soulevé de terre trap bar",{step:5,s:3,r:[5,6],rir:[2,3],rest:180,eq:"barre",cue:"Au centre de la barre hexagonale, hanches un peu plus basses qu'au soulevé classique, pousse le sol."}),
 X("post","Hip thrust",{bar:1,step:5,r:[8,10],rest:120,eq:"barre",cue:"Menton rentré, tibias verticaux en haut, 1 s de pause sans cambrer."}),
 X("post","Good morning",{bar:1,step:2.5,r:[8,10],rir:[2,3],rest:120,eq:"barre",cue:"Barre sur les trapèzes, genoux légèrement fléchis, hanches en arrière, dos plat. Charge modérée."}),
 X("post","Leg curl assis",{step:5,s:4,r:[10,12],rest:90,eq:"machine",cue:"Bassin plaqué, descente en 2-3 s."}),
 X("post","Leg curl allongé",{step:5,r:[10,12],rest:90,eq:"machine",cue:"Hanches collées au banc, pas d'élan, descente lente."}),
 X("post","Nordic curl",{load:"aucune",r:[4,8],rir:[1,2],rest:120,eq:"pdc",cue:"Chevilles bloquées, corps droit des genoux à la tête. Descends le plus lentement possible, aide-toi des mains pour remonter."}),
 X("post","Extension lombaire",{step:5,r:[10,15],rest:90,eq:"machine",cue:"Banc à 45°. Dos plat, la hanche fait le mouvement, pas d'hyperextension en haut."}),
 X("pousse","Développé couché",{bar:1,step:2.5,s:4,r:[5,8],rir:[2,3],rest:180,eq:"barre",cue:"Omoplates serrées, pieds au sol, barre au bas des pecs, coudes à 45°."}),
 X("pousse","Développé couché haltères",{load:"hal",step:2,s:4,r:[6,10],rir:[2,2],rest:120,eq:"halteres",cue:"Charge par haltère. Omoplates serrées, pieds au sol, coudes à 45°."}),
 X("pousse","Développé incliné haltères",{load:"hal",step:2,r:[8,10],rest:120,eq:"halteres",cue:"Banc à 30°. Descente contrôlée jusqu'à l'étirement, coudes sous les poignets."}),
 X("pousse","Développé militaire",{bar:1,step:2.5,r:[5,8],rir:[2,3],rest:180,eq:"barre",cue:"Debout, fessiers serrés, barre devant le visage puis au-dessus de la tête, sans cambrer."}),
 X("pousse","Développé épaules haltères",{load:"hal",step:2,r:[8,10],rest:120,eq:"halteres",cue:"Assis ou debout, poignets au-dessus des coudes, sans cambrer."}),
 X("pousse","Landmine press",{step:2.5,r:[8,10],rest:120,eq:"barre",cue:"Un bras, reps par bras, barre calée dans un coin. Poussée stricte : debout pieds décalés ou un genou au sol, sans élan des jambes ni rotation du buste, c'est l'épaule qui travaille. Descente en 2 s jusqu'à l'épaule. Doux pour les épaules."}),
 X("pousse","Dips lestés",{load:"lest",step:2.5,r:[6,10],rest:120,eq:"pdc",cue:"Buste un peu penché, descends jusqu'à l'épaule au niveau du coude. La charge est le lest ajouté : 0 = poids du corps."}),
 X("pousse","Pompes",{load:"aucune",r:[10,20],rest:90,eq:"pdc",cue:"Corps gainé de la tête aux talons, poitrine qui frôle le sol, coudes à 45°."}),
 X("tire","Tractions lestées",{load:"lest",s:4,r:[6,8],rest:180,eq:"pdc",cue:"Bras tendus en bas, sans élan, descente en 2 s. La charge est le lest ajouté : 0 = poids du corps."}),
 X("tire","Tractions",{load:"aucune",s:4,r:[5,10],rest:120,eq:"pdc",cue:"Bras tendus en bas, menton au-dessus de la barre, sans élan."}),
 X("tire","Rowing Pendlay",{bar:1,r:[6,8],rir:[2,2],rest:180,eq:"barre",cue:"Dos parallèle au sol, la barre repart du sol à chaque rep et touche le ventre. Si elle n'y arrive plus, c'est trop lourd."}),
 X("tire","Rowing barre",{bar:1,r:[8,10],rest:120,eq:"barre",cue:"Buste penché à 45°, dos plat, barre vers le nombril, omoplates serrées."}),
 X("tire","Rowing haltère",{load:"hal",step:2,r:[8,12],rest:120,eq:"halteres",cue:"Une main et un genou sur le banc. Tire le coude vers la hanche, sans tourner le buste."}),
 X("tire","Rowing poulie assis",{step:5,r:[8,12],rest:120,eq:"poulie",cue:"Buste droit, poignée vers le bas du ventre, omoplates serrées 1 s."}),
 X("tire","Rowing poitrine appuyée",{step:2.5,r:[8,12],rest:120,eq:"machine",cue:"Poitrine collée au support (machine, T-bar ou haltères sur banc incliné) : le bas du dos ne travaille pas, il garde ses forces pour le tapis. Coudes vers les hanches, omoplates serrées 1 s en haut."}),
 X("tire","Tirage vertical",{step:5,r:[8,12],rest:120,eq:"poulie",cue:"Poitrine sortie, tire la barre vers le haut des pecs avec les coudes, sans balancer."}),
 X("tire","Rowing inversé",{load:"aucune",r:[8,15],rest:120,eq:"pdc",cue:"Sous une barre basse, corps droit, poitrine vers la barre. Plus les pieds sont loin, plus c'est dur."}),
 X("tire","Montée de corde",{load:"aucune",s:4,r:[1,3],rir:[1,2],rest:120,eq:"autre",cue:"Bras seulement ou avec les jambes. Excellent pour le grip des sports de préhension."}),
 X("tire","Face pull",{step:2.5,r:[12,15],rest:90,eq:"poulie",cue:"Corde à hauteur du visage, tire vers les yeux en écartant les mains, coudes hauts. Protège les épaules."}),
 X("bras","Curl barre EZ",{r:[8,12],rest:90,eq:"barre",cue:"Coudes fixes, sans balancer, descente en 2 s."}),
 X("bras","Curl marteau",{load:"hal",step:2,r:[10,12],rest:90,eq:"halteres",cue:"Pouces vers le haut, coudes collés, sans balancer."}),
 X("bras","Curl haltères",{load:"hal",step:2,r:[8,12],rest:90,eq:"halteres",cue:"Supination en montant, coudes fixes, descente lente."}),
 X("bras","Curl inversé",{r:[10,15],rest:90,eq:"barre",cue:"Prise en pronation. Renforce les avant-bras et les coudes."}),
 X("bras","Extension triceps poulie",{step:2.5,r:[10,15],rest:90,eq:"poulie",cue:"Coudes collés au corps, extension complète, retour lent."}),
 X("bras","Barre au front",{r:[8,12],rest:90,eq:"barre",cue:"Allongé, barre EZ vers le front, coudes fixes et pointés vers le plafond."}),
 X("epaules","Shrugs",{load:"hal",step:2,s:4,r:[10,12],rest:90,eq:"halteres",cue:"Haltères et sangles. Épaules droit vers les oreilles, léger recul en haut, 1 s de pause, descente en 3 s jusqu'à l'étirement."}),
 X("epaules","Élévations latérales",{load:"hal",step:1,r:[12,15],rest:90,eq:"halteres",cue:"Coudes légèrement fléchis, monte jusqu'à hauteur d'épaule, sans élan."}),
 X("epaules","Oiseau",{load:"hal",step:1,r:[12,15],rest:90,eq:"halteres",cue:"Buste penché, bras qui s'ouvrent sur les côtés, omoplates serrées en haut."}),
 X("epaules","Rotation externe poulie",{step:1,r:[12,15],rir:[2,3],rest:90,eq:"poulie",cue:"Coude collé au corps à 90°, tourne l'avant-bras vers l'extérieur. Léger, pour la santé de l'épaule."}),
 X("tronc","Gainage",{load:"aucune",u:"s",r:[30,60],rest:60,eq:"pdc",cue:"Sur les avant-bras, corps droit, fessiers et abdos serrés. Arrête dès que le bassin descend."}),
 X("tronc","Roue abdominale",{load:"aucune",r:[6,12],rest:75,eq:"autre",cue:"À genoux, roule vers l'avant sans creuser le dos, reviens en contractant les abdos."}),
 X("tronc","Relevés de jambes suspendu",{load:"aucune",r:[8,12],rest:75,eq:"pdc",cue:"Suspendu à la barre, monte les genoux ou les pieds en enroulant le bassin, sans balancer."}),
 X("tronc","Pallof press",{step:2.5,r:[10,12],rest:60,eq:"poulie",cue:"De profil à la poulie, pousse les mains devant toi sans laisser le buste tourner. Reps par côté."}),
 X("tronc","Crunch à la poulie",{step:5,r:[10,15],rest:60,eq:"poulie",cue:"À genoux, enroule le dos en rapprochant les coudes des cuisses. Les hanches ne bougent pas."}),
 X("combat","Cou à l'élastique",{load:"aucune",s:2,r:[15,20],rir:[2,3],rest:60,eq:"elastique",cue:"Dans chaque direction : flexion (bande sur le front), extension (bande derrière la tête), inclinaison à gauche et à droite. 2 s aller, 1 s tenue, 2 s retour. Stop si douleur vive, mal de tête ou fourmillements."}),
 X("combat","Flexion de nuque au disque",{step:1.25,s:2,r:[15,20],rir:[2,3],rest:60,eq:"autre",cue:"Allongé sur un banc, tête dans le vide, disque sur le front avec une serviette. Mouvements lents et complets."}),
 X("combat","Suspension à la barre",{load:"aucune",u:"s",s:3,r:[30,60],rir:[1,2],rest:90,eq:"pdc",cue:"Bras tendus, épaules engagées. Pour le grip : serre fort tout le long."}),
 X("combat","Suspension à la serviette",{load:"aucune",u:"s",s:3,r:[20,40],rir:[1,2],rest:90,eq:"autre",cue:"Deux serviettes ou un kimono sur la barre. Le grip du JJB et du judo."}),
 X("combat","Pinch grip disques",{step:2.5,u:"s",s:3,r:[20,30],rir:[1,2],rest:90,eq:"autre",cue:"Deux disques lisses face contre face, tenus entre les doigts et le pouce."}),
 X("portes","Farmer walk",{t:"carry",load:"hal",step:4,s:3,r:[30,40],rir:[2,3],rest:120,eq:"halteres",cue:"Haltères ou poignées lourdes, épaules basses, petits pas rapides, buste droit."}),
 X("portes","Zercher carry",{t:"carry",bar:1,step:10,s:3,r:[20,20],rir:[2,3],rest:120,eq:"barre",cue:"Barre dans le creux des coudes avec une serviette, coudes hauts, buste droit."}),
 X("portes","Sandbag carry",{t:"carry",step:5,s:3,r:[30,40],rir:[2,3],rest:120,eq:"autre",cue:"Sac contre la poitrine (bear hug), buste droit. Le plus proche d'un adversaire à porter."}),
 X("portes","Sandbag à l'épaule",{t:"explo",step:5,s:4,r:[3,5],rir:[2,3],rest:120,eq:"autre",cue:"Sac au sol, ramasse-le contre toi, extension de hanche explosive et dépose-le sur une épaule. Alterne les côtés."})
];
EX.forEach(e => { e.id = slugify(e.n); });

const ST = [
 {n:"Balancements de jambe",d:"10 dans chaque sens, par jambe",how:["Debout, une main sur un rack ou un mur.","Balance une jambe tendue d'avant en arrière, comme un pendule, un peu plus haut à chaque fois. 10 fois.","Face au mur, balance-la de gauche à droite devant toi. 10 fois.","Change de jambe."],feel:"l'arrière et l'intérieur de la cuisse qui s'allongent.",err:"lancer fort dès le premier balancement, ou cambrer le dos.",ph:[["Avant-arrière · jambe gauche",30],["Avant-arrière · jambe droite",30],["Gauche-droite · jambe gauche",30],["Gauche-droite · jambe droite",30]]},
 {n:"Cossack squat",d:"2 × 6 par côté, lentement",how:["Pieds très écartés, environ deux fois la largeur des épaules, pointes un peu vers l'extérieur.","Descends en t'asseyant sur une jambe. L'autre reste tendue, pointe du pied vers le plafond.","Garde le talon de la jambe pliée au sol, remonte et passe de l'autre côté."],feel:"l'intérieur de la cuisse tendue.",err:"le talon qui décolle ou le dos qui s'arrondit. Tiens-toi à un rack au début.",ph:[["Cossack squat · 6 par côté",50],["Cossack squat · encore 6 par côté",50]]},
 {n:"Rotations 90/90",d:"10 bascules",how:["Assis au sol, une jambe pliée à 90° devant toi, l'autre pliée à 90° sur le côté, derrière.","Sans bouger les pieds, fais basculer les deux genoux de l'autre côté : les positions s'inversent.","Mains au sol derrière toi au début, puis essaie sans les mains."],feel:"les hanches qui tournent dans les deux sens.",err:"te pencher en arrière et laisser tomber le buste.",ph:[["Rotations 90/90 · 10 bascules",45]]},
 {n:"Ouverture thoracique",d:"8 par côté",how:["À quatre pattes, une main derrière la tête.","Fais tourner le buste pour pointer le coude vers le plafond, en suivant du regard.","Reviens coude vers le coude opposé. Les hanches ne bougent pas."],feel:"le haut du dos qui tourne.",err:"tourner depuis les hanches au lieu du haut du dos.",ph:[["Ouverture thoracique · côté gauche",30],["Ouverture thoracique · côté droit",30]]},
 {n:"Grenouille",d:"2 × 60 s",how:["À quatre pattes, écarte les genoux le plus possible.","Tibias parallèles, pieds tournés vers l'extérieur, au même niveau que les genoux.","Descends sur les avant-bras et recule doucement les fesses vers l'arrière."],feel:"l'intérieur des cuisses (adducteurs).",err:"les pieds qui se rapprochent derrière toi, ou le dos creusé.",ph:[["Grenouille · série 1",60],["Grenouille · série 2",60]]},
 {n:"Écart assis, buste en avant",d:"2 × 60 s",how:["Assis, jambes tendues écartées au maximum, genoux et orteils vers le plafond.","Dos droit, penche-toi en avant depuis les hanches, mains au sol devant toi.","Si le dos s'arrondit, assieds-toi sur un coussin ou une plaque."],feel:"l'intérieur des cuisses et l'arrière des genoux.",err:"arrondir le dos pour descendre plus bas. Mieux vaut moins bas avec le dos droit.",ph:[["Écart assis · série 1",60],["Écart assis · série 2",60]]},
 {n:"Ischios, jambe sur un banc",d:"2 × 45 s par jambe",how:["Debout, pose un talon sur un banc à hauteur de genou, jambe tendue, orteils vers le haut.","Dos droit, penche le buste en avant depuis les hanches jusqu'à sentir l'arrière de la cuisse."],feel:"l'arrière de la cuisse posée.",err:"plier le genou ou arrondir le dos.",ph:[["Ischios · jambe gauche",45],["Ischios · jambe droite",45],["Ischios · jambe gauche",45],["Ischios · jambe droite",45]]},
 {n:"Couch stretch",d:"2 × 45 s par côté",how:["Dos à un mur ou à un banc, pose un genou au sol contre le mur, le tibia remonté le long du mur. Coussin sous le genou.","L'autre pied devant toi, comme une fente.","Serre les fesses et redresse le buste jusqu'à la verticale."],feel:"l'avant de la hanche et de la cuisse de la jambe arrière (psoas et quadriceps). C'est la clé du grand écart facial.",err:"cambrer le bas du dos. Serre les fessiers et rentre les côtes.",ph:[["Couch stretch · genou gauche au mur",45],["Couch stretch · genou droit au mur",45],["Couch stretch · genou gauche au mur",45],["Couch stretch · genou droit au mur",45]]},
 {n:"Pigeon",d:"45 s par côté",how:["À quatre pattes, ramène un genou devant toi, vers la main du même côté.","Le tibia passe en travers sous toi, pied vers l'autre hanche. Allonge l'autre jambe en arrière.","Hanches face au sol, descends le buste sur les avant-bras."],feel:"le fessier de la jambe avant.",err:"forcer si le genou tire : rapproche le pied de la hanche.",ph:[["Pigeon · jambe gauche devant",45],["Pigeon · jambe droite devant",45]]},
 {n:"Papillon",d:"2 × 45 s",how:["Assis, plantes des pieds l'une contre l'autre, talons proches du bassin.","Dos droit, laisse les genoux descendre vers le sol, mains sur les chevilles.","Penche-toi en avant depuis les hanches pour aller plus loin."],feel:"l'intérieur des cuisses, près de l'aine.",err:"appuyer fort sur les genoux avec les mains.",ph:[["Papillon · série 1",45],["Papillon · série 2",45]]},
 {n:"Fente basse",d:"45 s par côté",how:["Un genou au sol, l'autre pied devant, genou au-dessus de la cheville.","Avance doucement le bassin vers l'avant, buste droit, fessier de la jambe arrière serré."],feel:"l'avant de la hanche de la jambe arrière.",err:"cambrer le bas du dos au lieu d'avancer le bassin.",ph:[["Fente basse · genou gauche au sol",45],["Fente basse · genou droit au sol",45]]},
 {n:"Mobilité du cou",d:"5 dans chaque direction",how:["Debout ou à genoux, dos droit.","Menton vers la poitrine puis regard au plafond, lentement.","Oreille vers chaque épaule, puis regarde par-dessus chaque épaule.","Petits mouvements d'abord, l'amplitude vient toute seule."],feel:"le cou qui se délie, sans pincement.",err:"faire de grands cercles rapides : reste lent et contrôlé.",ph:[["Cou · flexion et extension",30],["Cou · inclinaisons et rotations",30]]},
 {n:"Cercles d'épaules",d:"10 dans chaque sens",how:["Bras tendus sur les côtés.","Petits cercles vers l'avant qui grandissent, puis vers l'arrière.","Termine par 10 grands moulinets bras tendus."],feel:"les épaules qui chauffent.",err:"hausser les épaules vers les oreilles.",ph:[["Cercles d'épaules",40]]},
 {n:"Shrimps",d:"2 longueurs de tapis",how:["Sur le dos, pieds au sol.","Pousse sur un pied pour sortir les hanches sur le côté en te mettant sur l'épaule.","Mains devant, comme pour repousser un adversaire. Alterne les côtés en avançant."],feel:"les hanches qui s'échappent, le gainage qui travaille.",err:"rester à plat sur le dos : passe vraiment sur l'épaule.",ph:[["Shrimps · aller",40],["Shrimps · retour",40]]},
 {n:"Ponts",d:"10 de chaque côté",how:["Sur le dos, pieds près des fesses.","Monte les hanches haut et roule sur une épaule, regard vers le tapis.","Redescends et passe de l'autre côté."],feel:"le haut du dos et les hanches qui s'activent.",err:"pousser sur la tête : c'est l'épaule qui touche le tapis.",ph:[["Ponts · alternés",45]]},
 {n:"Sprawls",d:"8 à 10",how:["Debout, en garde.","Lance les jambes en arrière, hanches lourdes au sol, buste relevé.","Ramène les pieds et remonte en garde aussitôt."],feel:"le cardio qui monte et les hanches qui descendent vite.",err:"tomber à plat ventre sans relever le buste.",ph:[["Sprawls",40]]},
 {n:"Relevé technique",d:"5 de chaque côté",how:["Assis, une main au sol derrière toi, un pied au sol.","Monte les hanches et ramène la jambe tendue derrière toi, sous ton corps.","Retrouve ta garde debout, l'autre main devant pour te protéger."],feel:"un relevé fluide, sans perdre l'équilibre.",err:"se relever de face, sans main au sol ni protection.",ph:[["Relevé technique · côté gauche",30],["Relevé technique · côté droit",30]]},
 {n:"Isométries du cou",d:"2 × 10 s dans chaque direction",how:["Assis, dos droit, une main contre le front.","Pousse la tête contre ta main sans bouger : 10 s à 50 % de ta force.","Même chose main derrière la tête, puis sur chaque côté."],feel:"les muscles du cou qui travaillent sans mouvement.",err:"pousser à fond d'un coup : monte progressivement.",ph:[["Cou · vers l'avant",20],["Cou · vers l'arrière",20],["Cou · à gauche",20],["Cou · à droite",20]]},
 {n:"Menton rentré",d:"10 × 3 s",how:["Debout dos au mur ou allongé.","Rentre le menton comme pour faire un double menton, sans baisser la tête.","Tiens 3 s, relâche."],feel:"l'avant du cou et la nuque qui s'allonge.",err:"baisser la tête au lieu de la reculer.",ph:[["Menton rentré · 10 × 3 s",40]]},
 {n:"Rotation externe à l'élastique",d:"2 × 15 par bras",how:["Élastique léger à hauteur de coude, coude collé au corps à 90°.","Tourne l'avant-bras vers l'extérieur, reviens lentement."],feel:"l'arrière de l'épaule qui chauffe.",err:"décoller le coude du corps.",ph:[["Rotation externe · bras gauche",45],["Rotation externe · bras droit",45]]},
 {n:"Y-T-W au sol",d:"8 de chaque",how:["Allongé sur le ventre, front sur une serviette.","Lève les bras en Y, puis en T, puis en W, pouces vers le plafond, 2 s en haut.","Omoplates serrées et basses."],feel:"le haut du dos entre les omoplates.",err:"lever avec le bas du dos.",ph:[["Y-T-W",60]]},
 {n:"Pompes scapulaires",d:"12",how:["En planche, bras tendus.","Sans plier les coudes, laisse la poitrine descendre entre les épaules, puis pousse le sol pour arrondir le haut du dos."],feel:"les omoplates qui glissent.",err:"plier les coudes.",ph:[["Pompes scapulaires",40]]},
 {n:"Spanish squat isométrique",d:"3 × 30 s",how:["Un gros élastique accroché derrière les genoux, ancré devant toi.","Recule pour tendre l'élastique, descends en squat tibias verticaux, buste droit.","Tiens la position."],feel:"les quadriceps qui brûlent, le genou soulagé.",err:"laisser les genoux partir en avant.",ph:[["Spanish squat · 1",30],["Spanish squat · 2",30],["Spanish squat · 3",30]]},
 {n:"Relevés de pointes de pieds",d:"20",how:["Dos au mur, talons à 30 cm du mur.","Lève les pointes de pieds le plus haut possible, redescends lentement."],feel:"l'avant des tibias.",err:"décoller les fesses du mur.",ph:[["Relevés de pointes",45]]},
 {n:"Descente sur une marche",d:"8 par jambe, lentement",how:["Debout sur une marche, sur une jambe.","Descends l'autre talon vers le sol en 3 s, genou dans l'axe du pied.","Remonte sans pousser avec le pied du bas."],feel:"le contrôle du genou et de la hanche.",err:"le genou qui rentre vers l'intérieur.",ph:[["Descente · jambe gauche",45],["Descente · jambe droite",45]]},
 {n:"Extensions des doigts à l'élastique",d:"25",how:["Un élastique autour des doigts tendus.","Ouvre la main le plus possible contre l'élastique, referme lentement."],feel:"le dessus de l'avant-bras. L'équilibre des grips du JJB.",err:"aller trop vite.",ph:[["Extensions des doigts",45]]},
 {n:"Poignets fléchis et tendus",d:"15 de chaque",how:["À genoux, mains au sol, doigts vers toi puis vers l'avant.","Bascule doucement le poids vers l'arrière puis l'avant.","Termine dos des mains au sol."],feel:"l'avant-bras et le poignet qui s'étirent.",err:"forcer sur une douleur au poignet.",ph:[["Poignets · paumes au sol",30],["Poignets · dos des mains",30]]},
 {n:"Étirement du cou",d:"30 s par côté",how:["Assis, une main sous la cuisse du même côté pour garder l'épaule basse.","Penche doucement l'oreille opposée vers l'épaule, sans forcer avec l'autre main."],feel:"le côté du cou et le haut du trapèze.",err:"tirer sur la tête avec la main.",ph:[["Cou · côté gauche",30],["Cou · côté droit",30]]},
 /* 4.14 : la routine des hanches (hanches.js). yt : le geste montré par un kiné ou un préparateur, à toucher pour le voir. */
 {n:"Essuie-glaces",d:"10 bascules, lentement",yt:"MJhduenoSI8",how:["Assis, mains au sol derrière toi, pieds plus écartés que le bassin.","Laisse tomber les deux genoux d'un côté, puis de l'autre, sans décoller les pieds.","Va seulement jusqu'où ça glisse, sans forcer."],feel:"les hanches qui tournent, sans pincement.",err:"rapprocher les pieds : ça bute plus vite.",ph:[["Essuie-glaces",45]]},
 {n:"Bascule des adducteurs",d:"8 à 10 par côté",yt:"yF8o6I6aSZg",how:["À quatre pattes, une jambe tendue sur le côté, pied à plat.","Dos plat, fesses sorties, recule lentement le bassin.","Dès que ça tire, reviens. 8 à 10 fois."],feel:"l'intérieur de la cuisse tendue.",err:"arrondir le bas du dos pour reculer plus loin.",ph:[["Bascule · jambe gauche",45],["Bascule · jambe droite",45]]},
 {n:"Papillon allongé",d:"5 fois : pousse, relâche",how:["Sur le dos, plantes des pieds ensemble, un coussin sous chaque genou.","Mains entre les genoux : essaie de les refermer contre tes mains, 5 s.","Relâche 15 s en soufflant. Les genoux descendent seuls."],feel:"l'intérieur des cuisses qui travaille, puis qui lâche.",err:"enlever les coussins trop tôt : la hanche se retient au lieu de lâcher.",ph:[["Papillon allongé",100]]},
 {n:"Serrer le coussin",d:"5 fois 10 s",yt:"ouuk6Ju_f9U",how:["Sur le dos, genoux pliés, pieds au sol, un coussin épais entre les genoux.","Serre 10 secondes, à la moitié de ta force.","Relâche 5 secondes et recommence."],feel:"l'intérieur des cuisses, sans douleur à l'aine.",err:"serrer à fond dès la première fois.",ph:[["Serrer le coussin",75]]},
 {n:"Pont fessier",d:"2 × 10, lentement",how:["Sur le dos, genoux pliés, pieds à plat, écartés comme le bassin.","Serre les fesses et monte jusqu'à aligner genoux, hanches et épaules.","Tiens 2 secondes en haut, redescends en 3."],feel:"les fesses, pas le bas du dos.",err:"cambrer pour monter plus haut.",ph:[["Pont fessier · série 1",45],["Pont fessier · série 2",45]]},
 {n:"Jambe levée sur le côté",d:"10 par jambe, lentement",yt:"g9FtnmsIYgI",how:["Sur le côté, jambe du dessous pliée, l'autre tendue, un peu en arrière.","Monte-la à hauteur de hanche, orteils vers l'avant. Tiens 2 s.","Redescends en 3 s, sans passer devant l'autre."],feel:"le haut de la fesse, sur le côté.",err:"laisser le bassin rouler en arrière.",ph:[["Jambe gauche en haut",45],["Jambe droite en haut",45]]},
 {n:"Grenouille inclinée",d:"2 × 60 s, pousser-relâcher",yt:"iM3EDuJlpDw",how:["À genoux, avant-bras au sol, genoux écartés jusqu'où rien ne pince.","Sors les fesses, dos plat : la cuisse a besoin de cette place.","Pousse les genoux dans le sol 5 s, relâche 15 s en reculant un peu."],feel:"l'intérieur des cuisses, jamais le côté de la hanche.",err:"rentrer les fesses pour descendre : la cuisse bute contre le bassin.",ph:[["Grenouille inclinée · série 1",60],["Grenouille inclinée · série 2",60]]},
 {n:"Adducteurs, hanche tendue",d:"60 s par côté",yt:"qCr4sRCW2jU",how:["À genoux, buste droit. Pose un pied loin sur le côté, jambe tendue.","Serre les fesses, bassin de face : la hanche reste droite.","Laisse le pied glisser vers l'extérieur jusqu'à ce que ça tire, et souffle."],feel:"l'intérieur de la cuisse, près de l'aine.",err:"te pencher en avant : ce n'est plus le même muscle.",ph:[["Hanche tendue · jambe gauche",60],["Hanche tendue · jambe droite",60]]},
 {n:"Copenhague",d:"2 × 6 à 8 par côté",yt:"bU8aazv5voo",how:["Sur le côté, avant-bras au sol, genou du dessus sur une chaise stable.","Décolle le bassin jusqu'à aligner épaules, hanches et genou.","Descends en 3 s, remonte. Trop dur ? Aide-toi du genou du bas."],feel:"l'intérieur de la cuisse posée sur la chaise.",err:"laisser le bassin partir en arrière.",ph:[["Copenhague · genou gauche",40],["Copenhague · genou droit",40],["Copenhague · genou gauche",40],["Copenhague · genou droit",40]]},
 {n:"Pont sur une jambe",d:"8 par jambe",yt:"AVAXhy6pl7o",how:["Sur le dos, un pied à plat, l'autre jambe tendue à hauteur de cuisse.","Pousse dans le talon et monte, bassin bien à plat.","Tiens 2 secondes, redescends en 3."],feel:"la fesse de la jambe au sol.",err:"laisser un côté du bassin tomber.",ph:[["Pont · pied gauche au sol",45],["Pont · pied droit au sol",45]]}
];
ST.forEach(s => { s.id = slugify(s.n); });
const ROUTINES = {
 debut:{name:"Échauffement mobilité", dur:5, items:["balancements-de-jambe","cossack-squat","rotations-90-90"], why:"Des mouvements, pas des positions tenues : les hanches chauffent sans que tu perdes de force."},
 fin:{name:"Souplesse du soir", dur:12, items:["grenouille","ecart-assis-buste-en-avant","ischios-jambe-sur-un-banc","couch-stretch","pigeon"], why:"Muscles chauds, après l'entraînement ou avant de dormir : c'est là qu'on gagne de l'amplitude."},
 garde:{name:"Hanches pour la garde", dur:8, items:["rotations-90-90","papillon","pigeon","fente-basse"], why:"Pour les gardes ouvertes, les inversions et les jambes qui reviennent vite."},
 hanche:{name:"Ouvrir les hanches", dur:9, items:["essuie-glaces","bascule-des-adducteurs","papillon-allonge","serrer-le-coussin","pont-fessier","jambe-levee-sur-le-cote"], why:"Un test dit ce qui te limite, puis la routine se règle toute seule."},
 tapis:{name:"Avant le tapis", dur:7, items:["mobilite-du-cou","cercles-d-epaules","rotations-90-90","shrimps","ponts","sprawls","releve-technique"], why:"Cou, épaules et hanches prêts avant le premier round. Les blessures de début de cours viennent souvent d'un corps froid."},
 prev_cou:{name:"Prévention cou", dur:6, items:["isometries-du-cou","menton-rentre","mobilite-du-cou","etirement-du-cou"], why:"Le cou encaisse les guillotines, le front headlock et les écrasements."},
 prev_epaule:{name:"Prévention épaules", dur:6, items:["cercles-d-epaules","rotation-externe-a-l-elastique","y-t-w-au-sol","pompes-scapulaires"], why:"Les kimuras, les cadres et les chutes : des épaules solides tiennent."},
 prev_genou:{name:"Prévention genoux", dur:7, items:["spanish-squat-isometrique","releves-de-pointes-de-pieds","descente-sur-une-marche","couch-stretch"], why:"Les gardes, les passages et les leg locks tirent sur les genoux."},
 prev_main:{name:"Prévention doigts et poignets", dur:3, items:["extensions-des-doigts-a-l-elastique","poignets-flechis-et-tendus"], why:"Les grips du kimono abîment les doigts : on équilibre."},
 recup:{name:"Récupération", dur:6, items:["ouverture-thoracique","fente-basse","etirement-du-cou"], why:"Les jours de repos ou après un entraînement dur."}
};

const DISC = [
 {id:"jjb", n:"JJB (kimono)", tags:["Garde","Passage","Soumission","Défense","Dos","Projections","Grips"]},
 {id:"nogi", n:"Grappling no-gi", tags:["Lutte","Passage","Garde","Soumission","Leg locks","Défense","Dos"]}
];
const MODES = {
 normal:{n:"Cours normal", met:5, d:"Échauffement, technique, puis 4 à 5 rounds."},
 sparring:{n:"Sparring dur", met:8.5, d:"Rounds intenses, comme en compétition."},
 technique:{n:"Technique", met:4, d:"Drills et répétitions, peu de rounds."},
 flow:{n:"Flow", met:4.5, d:"Rounds à 50 % au maximum, sans forcer. Idéal les jours de salle."},
 open:{n:"Open mat", met:6.5, d:"Rounds libres, à ton rythme."}
};

const CARDIO = {
 "4x4":{n:"4×4 norvégien", d:"La méthode qui fait le plus monter la VO2max : enchaîner les efforts dans un même round.", dur:38},
 z2:{n:"Endurance zone 2", d:"Effort facile et long, à 60-70 % de ta FC max : tu peux parler en phrases. Construit le fond.", dur:40},
 rounds:{n:"Rounds de grappling", d:"Calqué sur tes rounds au tapis : 5 à 6 min intenses, 1 min de récupération. Assault bike, rameur, corde ou sac.", dur:40},
 frac:{n:"Fractionné court", d:"Efforts courts à fond et récupérations courtes. Puissance et récupération entre les explosions.", dur:25},
 libre:{n:"Cardio libre", d:"Course, vélo, natation, corde : tu notes la durée et la montre fait le reste.", dur:30},
 perso:{n:"Sur mesure", d:"Tes propres blocs : échauffement, efforts en temps ou en distance, récupérations. La séance guidée les suit.", dur:30}
};
const MACHINES = ["Vélo","Assault bike","Rameur","Course","Marche","Corde à sauter","SkiErg","Elliptique","Natation","Sac de frappe","Autre"];

/* Gabarits de programme hors ligne, pensés pour le JJB et le grappling :
   explosif d'abord, chaîne postérieure, tirage, cou et grip. Chaque emplacement liste des choix par matériel. */
const SLOT = {
 explo:   {complete:["hang-power-clean","power-clean-du-sol","push-press","trap-bar-jump"], basique:["kettlebell-swing","jump-squat-halteres"], maison:["jump-squat-halteres","box-jump"]},
 squat:   {complete:["squat-high-bar","front-squat"], basique:["squat-goblet","fente-bulgare"], maison:["squat-goblet","fente-bulgare"]},
 squat2:  {complete:["pendulum-squat","presse-a-cuisses","hack-squat"], basique:["fente-bulgare","step-up"], maison:["fente-bulgare","step-up"]},
 hinge:   {complete:["souleve-de-terre-roumain","souleve-de-terre","hip-thrust"], basique:["souleve-de-terre-roumain","kettlebell-swing"], maison:["souleve-de-terre-roumain","nordic-curl"]},
 hinge2:  {complete:["leg-curl-assis","hip-thrust","nordic-curl"], basique:["nordic-curl","hip-thrust"], maison:["nordic-curl"]},
 vpull:   {complete:["tractions-lestees","tirage-vertical"], basique:["tractions","tirage-vertical"], maison:["tractions","rowing-inverse"]},
 hpull:   {complete:["rowing-pendlay","rowing-poulie-assis","rowing-haltere"], basique:["rowing-haltere"], maison:["rowing-haltere","rowing-inverse"]},
 hpush:   {complete:["developpe-couche-halteres","developpe-couche"], basique:["developpe-couche-halteres","pompes"], maison:["pompes","developpe-couche-halteres"]},
 vpush:   {complete:["developpe-militaire","landmine-press"], basique:["developpe-epaules-halteres"], maison:["developpe-epaules-halteres"]},
 carry:   {complete:["farmer-walk","zercher-carry","sandbag-carry"], basique:["farmer-walk"], maison:["farmer-walk"]},
 adduct:  {complete:["adducteurs"], basique:["fente-bulgare"], maison:[]},
 traps:   {complete:["shrugs"], basique:["shrugs"], maison:["shrugs"]},
 arms:    {complete:["curl-barre-ez","curl-marteau"], basique:["curl-marteau","curl-halteres"], maison:["curl-marteau"]},
 core:    {complete:["roue-abdominale","pallof-press","releves-de-jambes-suspendu"], basique:["roue-abdominale","gainage"], maison:["gainage"]},
 grip:    {complete:["suspension-a-la-serviette","pinch-grip-disques"], basique:["suspension-a-la-barre"], maison:["suspension-a-la-barre"]},
 neck:    {complete:["cou-a-l-elastique"], basique:["cou-a-l-elastique"], maison:["cou-a-l-elastique"]},
 /* (2.45) emplacements du programme à trois séances */
 explo2:  {complete:["push-press","kettlebell-swing"], basique:["kettlebell-swing","jump-squat-halteres"], maison:["box-jump","jump-squat-halteres"]},
 explo3:  {complete:["power-clean-du-sol","hang-power-clean"], basique:["kettlebell-swing","jump-squat-halteres"], maison:["jump-squat-halteres","box-jump"]},
 lunge:   {complete:["fente-bulgare","step-up"], basique:["fente-bulgare","step-up"], maison:["fente-bulgare","step-up"]},
 vpull2:  {complete:["tirage-vertical","tractions"], basique:["tirage-vertical","tractions"], maison:["tractions","rowing-inverse"]},
 hpull2:  {complete:["rowing-poitrine-appuyee","rowing-poulie-assis","rowing-haltere"], basique:["rowing-haltere"], maison:["rowing-haltere","rowing-inverse"]},
 tri:     {complete:["extension-triceps-poulie","barre-au-front"], basique:["extension-triceps-poulie"], maison:["pompes"]},
 press:   {complete:["presse-a-cuisses","hack-squat","pendulum-squat"], basique:["fente-bulgare","step-up"], maison:["fente-bulgare","step-up"]},
 vpush2:  {complete:["landmine-press","developpe-epaules-halteres"], basique:["landmine-press","developpe-epaules-halteres"], maison:["pompes"]},
 rear:    {complete:["face-pull","oiseau"], basique:["oiseau"], maison:["oiseau"]},
 arms2:   {complete:["curl-marteau","curl-barre-ez"], basique:["curl-marteau","curl-halteres"], maison:["curl-marteau"]}
};
const TEMPLATES = {
 1:[{name:"Full body", slots:["explo","squat","vpull","hinge","hpush","carry","neck"]}],
 2:[{name:"Force", slots:["explo","squat","vpull","hpush","hinge2","neck"]},
    {name:"Athlète", slots:["explo","hinge","hpull","vpush","adduct","carry","neck"]}],
 /* (2.45) Trois séances autour de quatre entraînements de tapis : séries par muscle dans les cibles (muscles.js), 5 ou 6 exercices.
    Dans l'ordre de la semaine : volume en machines, puis haut du corps léger (souvent un jour de tapis), puis la séance lourde avant le repos.
    « emplacement:n » fixe le nombre de séries, « emplacement:n:a-b » aussi les répétitions.
    (2.47) Audit complet, séries effectives (explosifs non comptés) : chaque muscle dans sa cible, presse profonde plutôt qu'un
    pendulum à amplitude réduite, landmine press pour les épaules, une seule séance de puissance. */
 3:[{name:"Volume", slots:["press:4:8-12","lunge:3","hinge2:4","hpull2:4","neck"]},
    {name:"Lutteur", slots:["vpush2:4","vpull2:4","hpush:3:8-10","rear:3","arms2:3","adduct:3"]},
    {name:"Force", slots:["explo3:3","squat:3:5-6","hinge:3","vpull:4","tri:3","neck"]}],
 4:[{name:"Bas · force", slots:["explo","squat","hinge2","adduct","core","neck"]},
    {name:"Haut · force", slots:["vpull","hpush","hpull","vpush","grip"]},
    {name:"Bas · puissance", slots:["explo","hinge","squat2","carry","neck"]},
    {name:"Haut · volume", slots:["vpull","hpull","hpush","traps","arms","core"]}]
};

const POS = ["Debout","Garde fermée","Demi-garde","Garde ouverte","Passage","Montée","Côté","Dos","Leg locks","Sorties et défense"];
const STAT = {decouverte:"Découverte", drill:"En drill", sparring:"Réussie en sparring"};
return {GROUPS:G, EX, ST, ROUTINES, POS, STAT, DISC, MODES, CARDIO, MACHINES, SLOT, TEMPLATES};
})();
