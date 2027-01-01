/* Tako · calculs/hanches.js
   Ouvrir les hanches : où tu en es, et ce que tes réponses changent. */
"use strict";
const HX_ID = "hanches", HX_REP = 20, HX_ECART = 6;
const HX = {
  1:{n:"Calmer", but:"Bouger sans jamais pincer, et réveiller les muscles qui tiennent la hanche.", it:["essuie-glaces","bascule-des-adducteurs","papillon-allonge","serrer-le-coussin","pont-fessier","jambe-levee-sur-le-cote"]},
  2:{n:"Ouvrir", but:"Gagner de l'ouverture en rendant les adducteurs forts quand ils sont longs.", it:["bascule-des-adducteurs","grenouille-inclinee","adducteurs-hanche-tendue","copenhague","pont-sur-une-jambe","jambe-levee-sur-le-cote"]},
  3:{n:"Tenir", but:"Une fois par semaine : sans entretien, le gain repart en un mois.", it:["bascule-des-adducteurs","grenouille-inclinee","adducteurs-hanche-tendue","copenhague"]}
};
/* En pause dans les autres routines tant que la hanche se calme : tenus longtemps, c'est là que ça coince */
const HX_PAUSE = ["grenouille","pigeon","papillon"];
const hxOn = () => !!S(HX_ID) && !!P().hx, hx = () => P().hx ||= {e:1, du:today(), f:{}, t:[]};
const hxPause = (x, id) => x.id !== HX_ID && hxOn() && hx().e === 1 && !hx().np && HX_PAUSE.includes(id);
const hxEt = L => L.length < 2 ? L[0] || "" : L.slice(0, -1).join(", ") + " et " + L[L.length - 1].toLowerCase();
const hxDur = e => phasesDur(mobPhases({id:HX_ID, items:HX[e].it}));

/* ---------- La mettre dans la semaine ----------
   Trois jours qui ne se suivent pas, d'abord ceux où l'on s'entraîne déjà : les muscles sont chauds. */
function hxJours(n = 3){
  const w = d => { const T = daySess(d).map(s => s.type); return (T.includes("combat") ? 3 : 0) + (T.includes("salle") ? 1 : 0); };
  if (n === 1) return [...ORDER].sort((a, b) => w(b) - w(a)).slice(0, 1);
  let top = null; for (let a = 0; a < 7; a++) for (let b = a + 2; b < 7; b++) for (let c = b + 2; c < 7; c++) { if (c - a > 5) continue; const J = [a, b, c].map(i => ORDER[i]), s = J.reduce((z, d) => z + w(d), 0); if (!top || s > top.s) top = {s, J}; }
  return top.J;
}
function hxPlace(n){ const J = hxJours(n); for (const d in DB.week) DB.week[d] = DB.week[d].filter(id => id !== HX_ID); J.forEach(d => { DB.week[d] = dayInsert(dayIds(d), HX_ID); }); }
function hxCreer(){
  if (S(HX_ID)) return S(HX_ID); const e = hx().e, s = addSession({id:HX_ID, type:"mobilite", name:"Ouvrir les hanches", items:[...HX[e].it], dur:hxDur(e)});
  hxPlace(e === 3 ? 1 : 3); persist(); return s;
}
/* Changer d'étape : la séance, sa durée et ses jours suivent. Rend de quoi revenir en arrière. */
function hxVa(e){
  const h = hx(), x = S(HX_ID), was = JSON.stringify({h, it:x?.items, dur:x?.dur, w:DB.week}), n0 = h.e; h.e = e; h.du = today();
  if (x) { x.items = [...HX[e].it]; x.dur = hxDur(e); if ((n0 === 3) !== (e === 3) && dowsOf(HX_ID).length) hxPlace(e === 3 ? 1 : 3); } persist();
  return () => { const o = JSON.parse(was), y = S(HX_ID); P().hx = o.h; if (y) { y.items = o.it; y.dur = o.dur; } DB.week = o.w; persist(); render(); };
}

/* ---------- Ce qui est décidé après une séance ----------
   Calmer → Ouvrir : trois séances de suite sans rien sentir, quatre au moins. Ouvrir → Tenir : huit semaines et seize séances.
   Deux pincements de suite font revenir en arrière. Un mois sans amélioration : quelqu'un doit regarder. */
const hxFaites = () => { const h = hx(); return Object.keys(h.f).filter(d => d >= h.du && getLog(d, HX_ID)?.done).sort().map(d => h.f[d]); };
const hxSuite = () => { const F = hxFaites(); let n = 0; while (n < F.length && !F[F.length - 1 - n]) n++; return n; };
const hxVoir = () => hx().e === 1 && hxFaites().length >= 9 && dayDiff(today(), hx().du) >= 28 && hxSuite() < 3;
function hxDit(v){
  const h = hx(), F = hxFaites(), n = F.length, pince2 = n > 1 && F[n - 1] === 2 && F[n - 2] === 2;
  if (h.e === 1 && n >= 4 && hxSuite() >= 3) return {t:"Trois séances sans rien sentir : tu passes à « Ouvrir ».", un:hxVa(2)};
  if (h.e > 1 && pince2) return {t:`Ça a pincé deux fois de suite : retour à « ${HX[h.e - 1].n} », le temps que ça se calme.`, un:hxVa(h.e - 1)};
  if (h.e === 2 && n >= 16 && dayDiff(today(), h.du) >= 56 && !F.slice(-3).includes(2)) return {t:"Huit semaines faites : tu passes à « Tenir », une fois par semaine.", un:hxVa(3)};
  if (hxVoir()) return {t:"Un mois, et ça gêne toujours : montre ta hanche à un kiné du sport ou à un médecin."};
  if (v === 2) return {t:"La prochaine fois, arrête-toi juste avant l'endroit qui pince. Moins loin compte autant."};
  if (h.e === 1) { const r = Math.max(4 - n, 3 - hxSuite()); return {t:r > 0 ? `Encore ${r} séance${r > 1 ? "s" : ""} sans rien sentir, et tu passes à « Ouvrir ».` : ""}; }
  return {t:v ? "Une gêne légère qui part dans la journée est permise. Encore là demain : va moins loin." : "Rien ne pince : garde cette amplitude."};
}

/* ---------- La page de la séance ---------- */
const hxDern = () => hx().t[hx().t.length - 1] || null, hxStop = () => { const z = P().hx && hxDern(); return !!z && !z.ok && !!hxLit(z).stop; };
/* Ce que disent les réponses, dans l'ordre de ce qui compte le plus. stop : quelqu'un doit regarder avant de commencer. */
function hxLit(r){
  const c = {g:" gauche", d:" droite"}[r.cote] || "", ec = r.g != null && r.d != null ? r.g - r.d : 0, plus = Math.abs(ec) >= HX_ECART ? `Ton genou ${ec > 0 ? "gauche" : "droit"} reste ${Math.abs(ec)}° plus haut que l'autre. Un écart pareil peut venir de la forme de l'os : une radio du bassin, prescrite par ton médecin, le dit.` : "";
  if (r.alerte) return {k:"alerte", stop:1, n:"Vois d'abord un médecin", t:"Un des signes que tu as reconnus demande un examen avant tout exercice. Décris-lui exactement ce signe et la position qui fait mal."};
  if (r.nerf) return {k:"nerf", stop:1, n:"Le nerf est peut-être irrité", t:"Un mal qui descend dans la jambe ou qui fourmille quand tu la tends fait penser au nerf sciatique, dans la fesse ou dans le dos. Montre-le avant de travailler l'ouverture."};
  if (r.jam) return {k:"tendon", n:"Plutôt le tendon du fessier", plus, t:`Avoir mal sur le côté de la hanche${c} en moins de 30 secondes sur une jambe est son signe le plus sûr. Il se soigne en le renforçant peu à peu, pas en l'étirant : évite le pigeon et les jambes croisées.`};
  if (r.ou === "aine") return {k:"joint", n:"Plutôt l'articulation", plus, t:"Un pincement devant, à l'aine, vient souvent du bord de l'articulation. La routine reste utile si rien ne pince pendant. Demande quand même un avis : une radio du bassin montre la forme de l'os."};
  if (r.ou === "dos") return {k:"dos", n:"Ça vient peut-être du dos", plus, t:"Ouvrir la hanche tire aussi sur l'arrière du bassin. Commence par « Calmer ». Si le bas du dos gêne encore dans trois semaines, un kiné saura dire lequel des deux est en cause."};
  if (r.ou === "cote") return r.ut ? {k:"butee", n:"Ta cuisse bute contre le bassin", plus, t:`En t'ouvrant, l'os du côté de la cuisse${c} se rapproche du bassin et coince ce qu'il y a entre les deux. Sortir les fesses lui a laissé de la place. Ce n'est donc pas là qu'il faut tirer plus fort : on ouvre autrement.`}
    : {k:"profond", n:"Ça coince en profondeur", plus, t:`Le bassin n'y change rien : le bord de l'articulation, ou les muscles profonds de la fesse${c}. Commence par « Calmer », et fais examiner ta hanche par un kiné du sport : ce test ne peut pas trancher.`};
  if (r.ou === "tire") return {k:"muscle", n:"Ce sont les adducteurs", plus, t:"Rien ne coince : c'est le muscle qui freine. C'est le cas le plus simple, tu commences directement par « Ouvrir »."};
  return {k:"libre", n:"Rien ne coince", plus, t:"Tu peux commencer directement par « Ouvrir », pour gagner en force dans les positions ouvertes."};
}
