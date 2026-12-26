// 4.3 : les héros sur toutes les tailles d'écran : le cercle reste autour du point fort, le personnage touche la carte, aucun bord d'image ne se
// voit, rien ne déborde, tout se lit. Le vrai paquet : ANIME=../kuzushi-fiches/anime npm test -- anime
const { ouvrir } = require('./anime-monde');
(async () => {
  const {fail, monde, place, finLongue, L0, touche, lis, bilan, OUT} = await ouvrir();
  await Promise.all([[375, 667], [320, 568], [430, 932], [1440, 900]].map(async ([W, H]) => { const M = await monde({W, H, nom:W + ' px'}); await M.pret(); await M.vu(); await place(M, W + ' px', L0); await touche(M, W + ' px'); await finLongue(M, W + ' px', L0); await M.J(() => go('jour')); for (const k of W < 400 ? L0 : []) { await M.J(k => { ANI.f = k; go('jour'); render(); }, k); await M.vu(); await lis(M, `${W} px, Le jour, ${k}`, '.daybtn b,.daybtn small,.hs-head .hs-k,.hs-head .rd-n', 4); } await M.J(() => { ANI.f = null; }); for (const t of ['seances', 'jeu', 'ecole', 'nutrition', 'progres']) { await M.J(t => go(t), t); await M.vu(); await lis(M, `${W} px, ${t}`, 'header.top h1,.su-hd,.sm-n small,.sm-n .tbtn', 1); if (await M.J(() => document.documentElement.scrollWidth > innerWidth)) fail(`${W} px, ${t} déborde`); } await M.p.screenshot({path:`${OUT}-${W}.png`}); await M.fin(); }));
  await bilan('anime-ecrans');
})();
