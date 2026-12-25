/* Deux petits cours inventés qui partagent des positions (atlas, recherche, drill). Le premier se joue avec clip-test.webm (60 s). */
module.exports = [
  {id:"cours-a", n:"Passer avec le genou", a:"Ana Essai", src:"file", dur:60, lang:"fr", d:"Cours inventé pour les tests.", termes:[["scoop grip", "la main en cuillère sous sa cuisse"]], ch:[
    {t:0, n:"Rester lourd", type:"base", pos:"Headquarters", idee:"Garder ton poids sur lui.", det:[["Garde ton poids sur sa cuisse.", 2]]},
    {t:6, n:"Knee cut", pos:"Headquarters", idee:"Couper sa garde avec le genou.", det:[["Prends l'underhook du côté de ton genou.", 7], ["Coupe sa cuisse avec ton genou.", 11], ["Colle ta poitrine à la sienne.", 15]],
      ctrl:["Ta tête reste plus haute que la sienne."], err:["N'ouvre pas ton coude."], sur:[["N'ouvre pas ton coude.", "Prends l'underhook du côté de ton genou."]], react:["S'il bloque ta hanche : passe au leg drag."], vers:"Side control"},
    {t:20, n:"Leg drag", pos:"Headquarters", idee:"Tirer sa jambe en travers.", det:[["Tire sa jambe en travers de ton ventre.", 22], ["Avance ta hanche derrière son genou.", 27]], vers:"Leg drag"},
    {t:32, n:"Passer dans son dos", pos:"Leg drag", idee:"Finir le passage.", det:[["Marche vers son dos en gardant sa jambe.", 34], ["Pose ta poitrine sur ses hanches.", 38]], vers:"Fin : passage"},
    {t:44, n:"Monter en mount", pos:"Side control", idee:"Prendre la mount.", det:[["Glisse ton genou sur son ventre.", 46], ["Pose ton pied de l'autre côté.", 50]], vers:"Mount"}]},
  {id:"cours-b", n:"Headquarters en deux gestes", a:"Bruno Essai", src:"file", dur:40, lang:"fr", d:"Autre cours inventé.", ch:[
    {t:0, n:"Smash pass", pos:"Headquarters", idee:"L'écraser.", det:[["Pousse ses genoux du même côté.", 3], ["Descends ta hanche sur ses cuisses.", 7]], vers:"Side control"},
    {t:12, n:"Leg drag depuis headquarters", pos:"Headquarters", idee:"Tirer sa jambe.", det:[["Attrape sa cheville à deux mains.", 14], ["Fais-la passer devant toi.", 18]], vers:"Leg drag"},
    {t:24, n:"Libérer la cheville", pos:"Demi-garde", idee:"Sortir de la demi-garde.", det:[["Tourne ta hanche vers lui.", 26], ["Tire ton talon vers ta fesse.", 30]], vers:"Side control"}]}];
