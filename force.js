/* ============================== LA FORCE, MOUVEMENT PAR MOUVEMENT (4.8) ==============================
   L'utilisateur : « Les séances de musculation manque de précision, il faut que l'app sache vraiment quand augmenter ou baisser et
   faire des choix ». Avant, Tako ne lisait que la dernière séance : une mauvaise journée enlevait 7 %, une bonne ajoutait toujours le
   même palier, et trois semaines d'arrêt ne changeaient rien.

   Maintenant, chaque série notée (charge, reps, réserve) est une mesure de ta force, plus ou moins précise. Pour chaque mouvement :
     1. ta force (ce que tu soulèverais une fois), à combien près Tako la connaît, et sa pente (un filtre de Kalman, foFiltre) ;
     2. ce que te coûte une rep de plus, et ce que te coûte chaque série : vingt hypothèses, départagées par tes séries à toi ;
     3. parmi les charges qui existent vraiment (foPas), celle qui te met dans ta fourchette avec la réserve voulue (foPlan) ;
     4. dans la séance, chaque série corrige la suivante, et la forme du jour passe d'un exercice à l'autre (foForme).
   Une seule mauvaise séance ne fait donc plus baisser une charge ; plusieurs, si. Tout se recalcule depuis les séries notées : rien de
   nouveau n'est enregistré, et une série corrigée corrige tout ce qui suit.

   Les chiffres de départ viennent des études, puis tes séries prennent le dessus :
     - reps possibles à un pourcentage du max : 8,8 à 80 %, 14,1 à 70 %, 19 à 60 % au développé couché, 13 et 19 à la presse
       (Nuzzo 2023, 7 289 personnes) ; une charge légère se répète moins bien qu'une lourde (303 494 séries, Marzagao 2026) ;
     - la réserve ressentie se trompe d'une rep environ, et moins près de l'échec (Halperin 2022) ;
     - d'un jour à l'autre, le même max bouge de quelques pour cent sans que rien ait changé (Grgic 2020) ;
     - la force tient deux à trois semaines sans entraînement, puis baisse de plus en plus vite (McMaster 2013) ;
     - monter la charge ou monter les reps se valent pour le muscle, la charge a un léger avantage pour la force (Plotkin 2022).
   Le banc d'essai qui a réglé tout ça (des centaines d'athlètes simulés, l'ancien moteur contre le nouveau) : outils/force/banc.js. */
"use strict";

/* ---------- Un mouvement, en trois chiffres ----------
   [part du poids du corps soulevée avec la charge, kilos fixes (bras, jambe, chariot), coût d'une rep]
   Le coût d'une rep : en log, sur la charge totale (0,028 : une rep de plus vaut 2,8 % de charge). */
const FO_M = {
  "squat-high-bar":[.7, 0, .017], "front-squat":[.7, 0, .018], "squat-goblet":[.7, 0, .017], "pendulum-squat":[.5, 20, .017], "hack-squat":[.5, 20, .017], "presse-a-cuisses":[.3, 20, .0165],
  "fente-bulgare":[.42, 0, .018], "fentes-marchees":[.42, 0, .017], "step-up":[.45, 0, .017], "leg-extension":[0, 5, .024], "adducteurs":[0, 6, .023], "mollets-debout":[.9, 0, .015],
  "souleve-de-terre":[.3, 0, .027], "souleve-de-terre-roumain":[.35, 0, .022], "souleve-de-terre-trap-bar":[.4, 0, .024], "hip-thrust":[.3, 0, .02], "good-morning":[.4, 0, .022],
  "leg-curl-assis":[0, 5, .025], "leg-curl-allonge":[0, 5, .026], "extension-lombaire":[.45, 0, .018],
  "developpe-couche":[0, 4, .028], "developpe-couche-halteres":[0, 2, .029], "developpe-incline-halteres":[0, 2, .029], "developpe-militaire":[0, 4, .029], "developpe-epaules-halteres":[0, 2, .029], "landmine-press":[0, 6, .027], "dips-lestes":[.95, 0, .028],
  "tractions-lestees":[.97, 0, .03], "rowing-pendlay":[0, 3, .028], "rowing-barre":[0, 3, .027], "rowing-haltere":[0, 2, .026], "rowing-poulie-assis":[0, 2, .026], "rowing-poitrine-appuyee":[0, 2, .026], "tirage-vertical":[0, 2, .028], "face-pull":[0, 2, .026],
  "curl-barre-ez":[0, 3, .028], "curl-marteau":[0, 1.3, .028], "curl-halteres":[0, 1.3, .028], "curl-inverse":[0, 3, .027], "extension-triceps-poulie":[0, 2, .027], "barre-au-front":[0, 2.5, .028],
  "shrugs":[0, 2, .02], "elevations-laterales":[0, 1.7, .027], "oiseau":[0, 1.7, .027], "rotation-externe-poulie":[0, .8, .026], "pallof-press":[0, 2, .024], "crunch-a-la-poulie":[.3, 0, .02], "flexion-de-nuque-au-disque":[0, 5, .022],
  "hang-power-clean":[0, 0, .03], "power-clean-du-sol":[0, 0, .03], "hang-power-snatch":[0, 0, .03], "push-press":[0, 4, .029], "jump-squat-halteres":[.42, 0, .018], "trap-bar-jump":[.6, 0, .02], "kettlebell-swing":[.3, 0, .018], "lancer-de-medecine-ball":[0, 3, .03],
  "sandbag-a-l-epaule":[.3, 0, .024], "farmer-walk":[.25, 0, .035], "zercher-carry":[.4, 0, .035], "sandbag-carry":[.4, 0, .035], "pinch-grip-disques":[0, 0, .035]
};
/* Un exercice inconnu (créé à la main, ou par l'IA) : d'après son nom, puis sa famille */
const FO_NOM = [[/presse.*(cuisse|jambe)|leg.?press/, [.3, 20, .0165]], [/fente|bulgare|step|pistol/, [.42, 0, .018]], [/squat/, [.7, 0, .017]], [/souleve|deadlift|roumain|rdl/, [.35, 0, .024]], [/thrust|pont/, [.3, 0, .02]], [/mollet/, [.9, 0, .015]],
  [/leg|adduct|abduct|ischio|quadri/, [0, 5, .024]], [/traction|muscle.?up/, [.97, 0, .03]], [/dips/, [.95, 0, .028]], [/later|oiseau|frontal/, [0, 1.7, .027]], [/rotation/, [0, .8, .026]], [/curl/, [0, 2, .028]], [/shrug|haussement/, [0, 2, .02]], [/farmer|carry|porte/, [.3, 0, .035]]];
/* Le poids du corps à une date (tractions lestées, squat…) : la moyenne des pesées autour, sinon la plus proche */
function foPoids(d){
  const W = P().weights || {}, m = foPoids.m && foPoids.w === W && foPoids.n === DB.meta.maj ? foPoids.m : (foPoids.w = W, foPoids.n = DB.meta.maj, foPoids.m = {L:weights()}); if (m[d]) return m[d];
  const L = m.L; let s = 0, n = 0, near = null, g = 1e9; for (const [k, v] of L) { const e = Math.abs(dayDiff(k, d)); if (e <= 5) { s += v; n++; } if (e < g) { g = e; near = v; } }
  return m[d] = n ? s / n : near ?? num(P().startW) ?? 75;
}
/* Ce qu'il faut savoir du mouvement : b(d) = ce que le corps ajoute à la charge ce jour-là, l = coût d'une rep, u = l'unité (1 rep, 5 s, 10 m) */
function foMouv(ex){
  const nl = noLoad(ex), u = ex.t === "carry" || ex.u === "m" ? 10 : ex.u === "s" ? 5 : 1, m = FO_M[ex.k] || (FO_NOM.find(([re]) => re.test(ex.k)) || [0, ex.load === "lest" ? [.95, 0, .028] : ex.load === "hal" ? [0, 1.7, .028] : [0, 2, .027]])[1];
  return {nl, u, p:FO.pente[P().level] || FO.pente.inter, l:nl ? 1 : m[2], b:nl ? () => 0 : m[0] ? d => m[0] * foPoids(d) + m[1] : () => m[1], carry:ex.t === "carry"};
}

/* ---------- Une série, c'est une mesure ----------
   n : les reps qu'il aurait faites jusqu'à l'échec (faites + en réserve) ; s : à combien près ; min : « 4 ou plus » ne dit qu'un minimum.
   Une série notée après coup (z.q), ou sans réserve, ne dit presque rien : on suppose la réserve demandée, et on lui donne peu de poids. */
/* La réserve ressentie se trompe d'une rep environ : quand on dit « 0 », il en restait souvent une ; quand on dit « 3 », c'était souvent 3 */
const FO_Q = [.8, 1.6, 2.3, 3, 4.6], FO_S = [.9, .95, 1.1, 1.3, 1.8];
function foMesure(ex, M, z){
  const r = num(z.r), q = z.q ? null : num(z.rir); if (r == null || r <= 0 && q == null) return null; const R = r / M.u;
  if (M.carry) return q == null ? {n:R + 1, s:1.1} : q >= 3 ? {n:R + 2.4, s:.9, min:R + 2} : {n:R + [0, .5, 1][q], s:.4};
  if (q === 0 && num(z.r) < ex.r[0]) return {n:R + .4, s:.6}; /* sous la fourchette et rien en réserve : la rep suivante a raté, il n'y a plus de doute */
  const n = q == null ? R + (ex.rir[0] + ex.rir[1]) / 2 : R + FO_Q[Math.min(4, q)], s = (q == null ? 2.2 : FO_S[Math.min(4, q)]) * (1 + Math.max(0, n - 12) * .04);
  return q >= 4 ? {n, s, min:R + 4} : {n, s};
}
/* Ce que coûte une série à la suivante : plus on finit près de l'échec, plus elle pèse (1 = deux reps en réserve). Un repos plus court
   que prévu pèse aussi : on le mesure entre deux séries notées. */
const foCout = q => q == null ? 1 : [1.6, 1.3, 1, .75, .5][Math.min(4, Math.round(q))];
const foRepos = (a, b, rest) => { if (!a?.t || !b?.t || a.q || b.q) return 1; const s = (b.t - a.t) / 1000 - 40; return !(s >= 10 && s <= 1500) ? 1 : clamp(Math.pow(rest / Math.max(20, s), .5), .75, 1.7); };

/* ---------- Le filtre ----------
   L : la force (log du max, charge et corps ; pour un exercice sans charge, les reps à l'échec). v : sa pente par jour.
   Tout ce qui est en « reps » se multiplie par le coût d'une rep (l), pour que le même réglage serve à un squat et à une planche. */
const FO = {
  jour:.95,            /* la forme d'un jour à l'autre, en reps */
  commun:.55,          /* la part qui touche tous les exercices de la séance */
  marche:.24,          /* ce que la force peut bouger en une semaine sans prévenir, en reps */
  pente:{debutant:[.6, .45], inter:[.15, .28], avance:[.07, .18]}, /* pente habituelle et son étendue, en reps par semaine, selon le niveau du profil */
  L:[.62, .8, 1, 1.25, 1.55], Lp:[.07, .2, .42, .22, .09],
  F:[0, .5, 1.1, 1.9], Fp:[.12, .36, .36, .16], /* reps perdues par série */
  app:.4,              /* à quel point les séries d'une même séance apprennent le coût d'une rep : elles se trompent souvent ensemble */
  haut:.66, bas:.34,   /* pour monter, être sûr aux deux tiers de rester dans la fourchette ; pour baisser, aux deux tiers d'en sortir */
  plus:1.1, moins:.75, /* dans la séance, l'écart en reps qui vaut la peine de changer les disques */
  oubli:14             /* jours sans perte de force */
};
/* La force perdue après n jours sans ce mouvement, en log : rien pendant deux semaines, puis environ 1 % par semaine, puis un peu plus.
   arret : aucune séance de salle entre les deux ; sinon, les autres exercices en gardent une bonne part. */
function foPerte(n, arret){ const a = Math.max(0, Math.min(n, 35) - FO.oubli), b = Math.max(0, n - 35); return Math.min(.25, (a * .0015 + b * .002) * (arret ? 1.3 : .6)); }
function foDepart(M, m0, sd = 5){ /* les vingt hypothèses, avant toute mesure */
  const H = []; FO.L.forEach((a, i) => { if (M.nl && a !== 1) return; FO.F.forEach((f, j) => { const l = M.l * a; H.push({p:M.nl ? FO.Fp[j] : FO.Lp[i] * FO.Fp[j], l, f, L:m0(l, f), v:M.p[0] * l / 7, a:(sd * l) ** 2, b:0, c:(M.p[1] * l / 7) ** 2}); }); }); return H;
}
/* Le temps passe : dt jours */
function foTemps(H, M, dt, arret){
  const k = Math.min(dt, 28), r = Math.exp(-dt / 80), w = foPerte(dt, arret), wn = M.nl ? w * 25 : w;
  H.forEach(h => { const l = h.l, v0 = M.p[0] * l / 7; h.L += h.v * k - wn; h.a += 2 * k * h.b + k * k * h.c + (FO.marche * l) ** 2 * dt / 7 + (wn * .6) ** 2; h.b = h.b * r + k * h.c * r; h.c = h.c * r * r + (1 - r * r) * (M.p[1] * l / 7) ** 2; h.v = v0 + (h.v - v0) * r; });
}
/* Les mesures d'une séance, pour une hypothèse : la force qu'elles montrent (z), leur précision (R), et à quel point elles se tiennent (ll) */
function foLit(h, M, S, b, L){
  let c = 0, sw = 0, sz = 0, inf = 0; const Y = []; S.forEach((x, i) => {
    const lw = M.nl ? 0 : Math.log(Math.max(.5, x.w + b)), k = M.nl ? 0 : 1; let {n, s} = x.m;
    if (x.m.min != null && L != null) { const n0 = (L - lw) / h.l + k - h.f * c, t = (x.m.min - n0) / s, q = foPhi(t); n = n0 + s * foPhi(t, 1) / Math.max(.02, 1 - q); inf += q; } else inf++; /* « 4 ou plus » : la moyenne de ce qui est possible, vu ce que Tako croit */
    const y = lw + h.l * (n - k + h.f * c), R = (h.l * s) ** 2; Y.push([y, R]); sw += 1 / R; sz += y / R; c += foCout(x.q) * (S[i + 1]?.g ?? 1); });
  const z = sz / sw; let ll = 0; Y.forEach(([y, R]) => { ll -= .5 * (y - z) ** 2 / R; });
  return {z, R:Math.max(1 / sw, .45 * Math.min(...Y.map(y => y[1]))), ll:ll * FO.app, c, inf:inf / S.length}; /* inf : ce que la séance apprend de neuf. Redire « 4 ou plus » à la même charge ne prouve pas qu'on progresse */
}
/* Une séance de plus. doux : jour de fatigue ou de décharge, elle compte moins. Un chiffre impossible (une faute de frappe) n'emporte rien. */
function foSeance(H, M, S, b, doux){
  const D0 = (FO.jour * (doux ? 1.7 : 1)) ** 2; let top = -1e9, sorti = 0;
  H.forEach(h => { const o = foLit(h, M, S, b, h.L); let R = o.R + D0 * h.l * h.l; const e = o.z - h.L; let s2 = h.a + R; const t = e * e / s2;
    if (t > 9) { R *= t / 9 * 2; h.a += .1 * e * e; s2 = h.a + R; sorti += h.p; }
    const K = h.a / s2, k2 = h.b / s2 * o.inf, a = h.a, bb = h.b; h.e = e; h.L += K * e; h.v += k2 * e; h.a = a * (1 - K); h.b = bb * (1 - K); h.c = Math.max(1e-12, h.c - k2 * bb);
    h.w = Math.log(h.p) + o.ll - .5 * Math.min(t, 9) - .5 * Math.log(s2 / (h.l * h.l)); if (h.w > top) top = h.w; }); /* tout se compte en reps, sinon les hypothèses où une rep ne coûte rien gagneraient toujours */
  let s = 0; H.forEach(h => { h.p = Math.max(Math.exp(h.w - top), 1e-4); s += h.p; }); H.forEach(h => { h.p /= s; }); return sorti > .5;
}
/* Moyenne et étendue d'une valeur sur toutes les hypothèses */
function foMoy(H, f){ let m = 0, v = 0; H.forEach(h => { const [x, s2] = f(h); h._x = x; m += h.p * x; v += h.p * s2; }); H.forEach(h => { v += h.p * (h._x - m) ** 2; }); return {m, s:Math.sqrt(v)}; }
/* H0 : [{j, S:[{w, q, m, g}], b, doux, arret}], de la plus vieille à la plus récente. Rend les hypothèses au jour J. */
function foFiltre(M, H0, J, arret){
  if (!H0.length) return null; const f = H0[0], H = foDepart(M, l => Math.max(...f.S.map(x => (M.nl ? 0 : Math.log(Math.max(.5, x.w + f.b))) + l * (x.m.n - (M.nl ? 0 : 1))))), T = [];
  let j = f.j; H0.forEach(s => { if (s.j > j) foTemps(H, M, s.j - j, s.arret); j = s.j; const x = foMoy(H, h => [h.L, h.a]), out = foSeance(H, M, s.S, s.b, s.doux), n = foMoy(H, h => [h.L, h.a]); T.push({j, av:x.m, L:n.m, s:n.s, n:foReps({H}, M, M.nl ? 0 : foTravail(s.S), s.b, 0).m, v:foMoy(H, h => [h.v, h.c]), e:foMoy(H, h => [h.e / h.l, 0]).m, out, doux:!!s.doux}); });
  if (J > j) foTemps(H, M, J - j, arret); return {H, T, n:H0.length, j, trou:J - j};
}
/* Les reps jusqu'à l'échec à la charge w, après c de fatigue. d : la forme du jour. */
const foReps = (F, M, w, b, c, d = 0) => foMoy(F.H, h => [(h.L + d - (M.nl ? 0 : Math.log(Math.max(.5, w + b)))) / h.l + (M.nl ? 0 : 1) - h.f * c, h.a / (h.l * h.l)]);

/* ---------- Les charges qui existent ----------
   Le palier écrit dans l'exercice, corrigé par ce que tu as vraiment soulevé : 36 et 41 kg sur une machine donnent 46, pas 45.
   À la barre, 2,5 kg existent toujours (un disque de 1,25 de chaque côté). */
function foPas(ex, U, last){
  const c = catEx(ex.k); let st = ex.step || 2.5; if (ex.bar && c && c.step === ex.step) st = Math.min(st, 2.5); if (last == null || !U.length) return {st, o:0};
  const o = last, ok = (s, L) => L.filter(k => { const r = Math.abs(k - o) / s; return Math.abs(r - Math.round(r)) < .02; }).length / L.length;
  if (ok(st, U) < .8 && U.length > 2) { const s = [5, 4, 2.5, 2, 1.25, 1, .5].find(s => s < st && ok(s, U) >= .85); if (s) st = s; }
  else if (!ex.bar && U.length > 3) { const s = [2, 3, 4].map(k => k * st).reverse().find(s => ok(s, U) === 1); if (s) st = s; }
  return {st, o};
}
const foPose = (g, x) => Math.max(0, Math.round((g.o + Math.round((x - g.o) / g.st) * g.st) * 100) / 100);
const foVers = (g, x, d) => Math.max(0, Math.round((g.o + (Math.floor((x - g.o) / g.st + 1e-6) + (d > 0 ? 1 : 0)) * g.st - (d < 0 && Math.abs((x - g.o) / g.st - Math.round((x - g.o) / g.st)) < 1e-6 ? g.st : 0)) * 100) / 100);

/* ---------- La décision ----------
   o = {w:la charge d'avant, g:les paliers, J:le nombre de séries, lo, hi, a, b:la réserve (basse, haute), B:ce que le corps ajoute, d:la forme du jour, sur:ce qui interdit de monter}
   Rend {kg, K:[charge par série], R:[reps par série], Q:[réserve par série], dec:"monte" | "tient" | "baisse", …} */
const foPhi = (x, dens) => { const t = 1 / (1 + .2316419 * Math.abs(x)), d = .3989423 * Math.exp(-x * x / 2); if (dens) return d; const p = d * t * (.3193815 + t * (-.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274)))); return x > 0 ? 1 - p : p; };
function foPlan(F, M, o){
  const {J, lo, hi, a, b, g} = o, span = hi - lo, q = j => span < 1 ? a : J < 2 ? (a + b) / 2 : b - (b - a) * j / (J - 1), jour = Math.sqrt(FO.jour ** 2 + .15), C = [0]; for (let j = 1; j < J; j++) C.push(C[j - 1] + foCout(q(j - 1)));
  const V = (w, j) => { const x = foReps(F, M, w, o.B, C[j], o.d || 0); return {m:x.m - q(j), s:Math.hypot(x.s, jour)}; }, P0 = (w, j, r) => { const x = V(w, j); return foPhi((x.m - r) / x.s); };
  if (M.nl) { const R = C.map((_, j) => V(0, j).m); const N = []; R.forEach((r, j) => { r = span < 1 ? lo : clamp(Math.round(r + .1), Math.max(1, Math.min(lo, Math.round(r + .5))), Math.round(hi * 1.5)); N.push(j ? Math.min(r, N[j - 1]) : r); }); return {kg:null, K:C.map(() => null), R:N, Q:C.map((_, j) => q(j)), dec:"tient", r1:R[0], rJ:R[J - 1], s:V(0, 0).s}; }
  const w = o.w, up = foVers(g, w, 1), x1 = V(w, 0), xJ = V(w, J - 1), tient = z => P0(z, 0, lo - .5) >= FO.haut && V(z, J - 1).m >= lo - .9;
  let kg = w, dec = "tient", loin = null;
  /* en haut de la fourchette dès la première série, ou facile jusqu'à la dernière ; une fourchette d'un seul chiffre (3 reps explosives) se juge
     à la réserve, et ne monte que d'un palier à la fois : la technique doit suivre */
  const haut = span < 1 || x1.m >= hi - .35 || xJ.m >= hi - 1;
  /* déjà au-dessus de la fourchette : on monte dès que la charge suivante a une chance sur deux d'y rester */
  if (haut && !o.sur) {
    if (tient(up) || x1.m >= hi + .75 && V(up, 0).m >= lo - .1 && V(up, J - 1).m >= lo - 1.5) { dec = "monte"; kg = up; const fort = x1.m > hi + 2.5 || F.n < 3, max = Math.max(up, o.zero ? (w + o.B) * (fort ? 1.1 : 1.06) - o.B : w * (fort ? 1.1 : 1.075)); /* un bond par séance, jamais plus de 10 % */ if (x1.m > hi + .9 && span >= 1) for (let z = foVers(g, up, 1), k = 0; z <= max + 1e-6 && k < 12; z = foVers(g, z, 1), k++) { if (V(z, 0).m >= Math.max(lo + .4, hi - span / 2 - .3) && tient(z)) kg = z; else break; } }
    else loin = {up, r:V(up, 0).m}; /* le palier suivant est trop loin : on monte les reps en attendant */
  }
  /* Une seule séance ratée ne fait pas baisser une charge qu'on tenait : il en faut une deuxième pour y croire */
  const Z = F.T && F.T[F.n - 1], seul = !!Z && F.n > 3 && Z.e < -1.2 && F.T[F.n - 2].e > -.9 && x1.m + (Z.av - Z.L) / M.l >= lo - .1;
  if (!seul && (P0(w, 0, lo - .5) < FO.bas || x1.m < lo + .1 && xJ.m < lo - 1.6)) { const min = (w + o.B) * (x1.m < lo - 2.5 ? .68 : .87) - o.B; let z = foVers(g, w, -1); for (let k = 0; k < 40 && z > min && !(V(z, 0).m >= lo + Math.min(1, span * .3) && V(z, J - 1).m >= lo - .9); k++) { const n = foVers(g, z, -1); if (n >= z || n <= 0) break; z = n; } if (z < w && (z > 0 || o.zero)) { kg = z; dec = "baisse"; } }
  const cap = loin && span ? hi + 8 : hi, K = [], R = []; C.forEach((_, j) => { let k = K[j - 1] ?? kg, r = V(k, j).m;
    if (j && r < lo - (span ? 1.1 : .9)) { let z = foVers(g, k, -1); for (let i = 0; i < 8 && V(z, j).m < lo - .2; i++) z = foVers(g, z, -1); if (z + o.B > (k + o.B) * .82 && (z > 0 || o.zero)) { k = z; r = V(k, j).m; } }
    K.push(k); r = clamp(Math.round(r + .1), span < 1 ? lo : Math.max(1, lo - 1), cap); R.push(j && k === K[j - 1] ? Math.min(r, R[j - 1]) : r); }); /* jamais plus de reps qu'à la série d'avant, à la même charge */
  return {kg, K, R, Q:C.map((_, j) => q(j)), dec, loin, seul, w, r1:x1.m, rJ:xJ.m, s:x1.s};
}
/* ---------- Pendant la séance ----------
   Les séries d'aujourd'hui corrigent ce que Tako croyait, et règlent la suivante. S : les séries déjà faites (mesures). */
function foSuite(F, M, S, o){
  const H = F.H.map(h => ({...h, a:h.a + (FO.jour * h.l) ** 2})); let top = -1e9;
  H.forEach(h => { const x = foLit(h, M, S, o.B, h.L + (o.d || 0)), e = x.z - h.L - (o.d || 0), s2 = h.a + x.R; const K = h.a / s2; h.L += (o.d || 0) + K * e; h.a *= 1 - K; h.C = x.c; h.w = Math.log(h.p) + x.ll - .5 * Math.min(16, e * e / s2) - .5 * Math.log(s2 / (h.l * h.l)); top = Math.max(top, h.w); });
  let s = 0; H.forEach(h => { h.p = Math.exp(h.w - top); s += h.p; }); H.forEach(h => { h.p /= s; });
  const j = S.length, {J, lo, hi, a, b, g} = o, span = hi - lo, q = span < 1 ? a : J < 2 ? (a + b) / 2 : b - (b - a) * Math.min(j, J - 1) / (J - 1), c = H[0].C, N = w => foReps({H}, M, w, o.B, c).m - q, w = S[j - 1].w;
  if (M.nl) return {kg:null, r:span < 1 ? lo : Math.max(1, Math.round(N(0) + .1)), n:N(0)};
  let kg = w, n = N(w); const cap = (w + o.B) * (F.n < 2 ? 1.2 : 1.08) - o.B;
  if (n > hi + FO.plus) { let z = foVers(g, w, 1); while (z <= cap + 1e-6 && N(z) >= Math.max(lo + .3, hi - span / 2 - .2)) { kg = z; z = foVers(g, z, 1); } }
  else if (n < lo - FO.moins) { let z = foVers(g, w, -1); for (let k = 0; k < 40 && z + o.B > (w + o.B) * .75 && z > 0 && N(z) < lo + Math.min(.5, span * .2); k++) z = foVers(g, z, -1); if (z > 0 || o.zero) kg = z; }
  const m = N(kg); return {kg, r:clamp(Math.round(m + .1), span < 1 ? lo : Math.max(1, lo - 1), hi + (kg === w && n > hi ? 6 : 0)), n:m, avant:w};
}

/* ============================== DANS L'APP ============================== */
const foS = n => n > 1 ? "s" : "", foCap = t => t.charAt(0).toUpperCase() + t.slice(1);
const FOJ = {}, foDay = d => FOJ[d] ??= Date.UTC(+d.slice(0, 4), d.slice(5, 7) - 1, +d.slice(8, 10)) / 864e5;
const foJ7 = d => addDays(d, 1);
/* Un même affichage redemande vingt fois la même chose : on la garde le temps d'un seul geste, et on l'oublie à la moindre série notée (putLog) */
const FOC = {on:false, m:{}}, foOubli = () => { FOC.m = {}; };
function foGarde(k, f){ if (typeof queueMicrotask !== "function") return f(); if (!FOC.on) { FOC.on = true; FOC.m = {}; queueMicrotask(() => { FOC.on = false; FOC.m = {}; }); } return k in FOC.m ? FOC.m[k] : (FOC.m[k] = f()); }
/* Les séances notées, rangées par exercice, de la plus vieille à la plus récente */
const foParEx = () => foGarde("ex", () => { const M = {}; allLogs().forEach(l => { if (l.sets) for (const k in l.sets) if (l.sets[k]?.length) (M[k] ||= []).push(l); }); for (const k in M) M[k].sort((a, b) => a.date < b.date ? -1 : 1); return M; });
/* Une séance faite en décharge, en récupération ou en affûtage le dit : ses charges ne sont pas ta vraie force */
function foMarque(c){ const m = modifiers(c); c.mod = m.deload || m.taper ? 1 : 0; }
/* Avant la 4.8 rien ne le disait : la décharge était toujours la semaine 7 */
function foMou(d){ if (d.forme === "fatigue" || d.mod) return true; if (d.mod != null) return false; const k = block0(), m = foMou.k === k ? foMou.m : (foMou.k = k, foMou.m = {}); return m[d.date] ??= blockWeek(d.date) === 7; }
/* Les séances notées d'un mouvement avant une date, de la plus vieille à la plus récente (les trente dernières suffisent) */
function foHist(ex, M, to){
  const L = (foParEx()[ex.k] || []).filter(d => d.date < to).slice(-30), out = []; let salle = null;
  L.forEach(d => {
    const Z = d.sets[ex.k].filter(z => z && z.done && (M.nl || num(z.kg) != null)), S = foSets(ex, M, Z); if (!S.length) return;
    const j = foDay(d.date), p = out[out.length - 1]; let arret = 0; if (p && j - p.j > FO.oubli) { salle ||= foSalle(); arret = salle.some(x => x > p.j && x < j) ? 0 : 1; }
    out.push({j, d:d.date, kind:d.kind, S, b:M.b(d.date), arret, doux:foMou(d)}); });
  return out;
}
const foSets = (ex, M, Z) => Z.map((z, j) => ({w:M.nl ? 0 : num(z.kg), r:num(z.r), q:z.q ? null : num(z.rir), m:foMesure(ex, M, z), g:j ? foRepos(Z[j - 1], z, ex.rest) : 1})).filter(x => x.m);
/* Les jours où il y a eu de la salle */
const foSalle = () => foGarde("salle", () => [...new Set(allLogs().filter(l => l.sets && Object.values(l.sets).some(a => (a || []).some(z => z && z.done))).map(l => foDay(l.date)))].sort((a, b) => a - b));
/* Ce que Tako sait d'un mouvement à une date. Gardé en mémoire tant que ses séries n'ont pas changé. */
const foEtat = (ex, to) => foGarde(`${ex.k}|${to}|${ex.r}|${ex.rir}|${ex.rest}`, () => foEtat1(ex, to));
function foEtat1(ex, to){
  const M = foMouv(ex), H = foHist(ex, M, to), j = foDay(to); let sig = 0; H.forEach(h => { sig = (sig * 31 + h.j + (h.doux ? .5 : 0)) % 1e12; h.S.forEach(x => { sig = (sig * 7 + x.w * 40 + x.m.n * 10 + x.g + (x.q ?? 9)) % 1e12; }); });
  const k = ex.k + "|" + to, m = foEtat1.m ||= new Map(), s = [sig, H.length, P().level, M.b(to)].join(), was = m.get(k); if (was && was.s === s) return was.v;
  const last = H[H.length - 1], trou = last ? j - last.j : null, arret = last && trou > FO.oubli && !foSalle().some(x => x > last.j && x < j) ? 1 : 0;
  const v = {M, H, F:foFiltre(M, H, j, arret), trou, arret}; if (m.size > 600) m.clear(); m.set(k, {s, v}); return v;
}
/* La charge de travail d'une séance : celle qui revient le plus (à égalité, la plus lourde) */
function foTravail(S){ const N = {}; S.forEach(x => { N[x.w] = (N[x.w] || 0) + 1; }); return +Object.keys(N).sort((a, b) => N[b] - N[a] || b - a)[0]; }
/* Les séances qui disent ta vraie charge : pas une décharge, ni un jour de fatigue */
const foVrais = H => { const L = H.filter(h => !h.doux); return L.length ? L : H; };
/* Les charges de l'exercice, pour − et + : le palier que tu utilises vraiment */
function foPalier(ex){ const M = foMouv(ex); if (M.nl) return {st:ex.step || 2.5, o:0}; const H = foHist(ex, M, foJ7(today())).slice(-20), V = foVrais(H); return foPas(ex, [...new Set(H.flatMap(h => h.S.map(x => x.w)))], V.length ? foTravail(V[V.length - 1].S) : null); }

/* ---------- La première fois ----------
   Le max habituel de chaque mouvement pour quelqu'un de 75 kg qui s'entraîne depuis un ou deux ans. Un exercice jamais fait se règle
   d'après tes autres mouvements (les plus proches d'abord), sinon d'après ton poids, ton sexe et ton niveau. Toujours un peu dessous :
   ta première série fait le reste. */
const FO_R = {"squat-high-bar":120, "front-squat":100, "squat-goblet":45, "pendulum-squat":130, "hack-squat":140, "presse-a-cuisses":230, "fente-bulgare":34, "fentes-marchees":34, "step-up":32, "leg-extension":95, "adducteurs":90, "mollets-debout":120,
  "souleve-de-terre":150, "souleve-de-terre-roumain":125, "souleve-de-terre-trap-bar":160, "hip-thrust":150, "good-morning":75, "leg-curl-assis":75, "leg-curl-allonge":60, "extension-lombaire":35,
  "developpe-couche":90, "developpe-couche-halteres":36, "developpe-incline-halteres":32, "developpe-militaire":58, "developpe-epaules-halteres":26, "landmine-press":42, "dips-lestes":35, "tractions-lestees":25, "rowing-pendlay":80, "rowing-barre":88, "rowing-haltere":42, "rowing-poulie-assis":85, "rowing-poitrine-appuyee":75, "tirage-vertical":80, "face-pull":38,
  "curl-barre-ez":42, "curl-marteau":20, "curl-halteres":18, "curl-inverse":34, "extension-triceps-poulie":42, "barre-au-front":40, "shrugs":48, "elevations-laterales":14, "oiseau":13, "rotation-externe-poulie":9, "pallof-press":28, "crunch-a-la-poulie":60, "flexion-de-nuque-au-disque":18,
  "hang-power-clean":75, "power-clean-du-sol":80, "hang-power-snatch":55, "push-press":75, "jump-squat-halteres":18, "trap-bar-jump":60, "kettlebell-swing":36, "lancer-de-medecine-ball":9, "sandbag-a-l-epaule":60, "farmer-walk":44, "zercher-carry":100, "sandbag-carry":70, "pinch-grip-disques":20};
function foEchelle(ex, to){ /* ta force, comparée à cette table : [échelle, combien de mouvements la disent] */
  const p = P(), g = catEx(ex.k)?.g, bas = ["jambes", "post", "portes"].includes(g), base = Math.log(Math.pow(foPoids(to) / 75, .67) * ({debutant:.62, avance:1.3}[p.level] || 1) * (p.sex === "f" ? bas ? .7 : .55 : 1)); let s = base * .5, w = .5, n = 0;
  const vu = new Set(); allLogs().forEach(l => { if (l.sets && l.date < to) Object.keys(l.sets).forEach(k => vu.add(k)); });
  vu.forEach(k => { if (k === ex.k || !FO_R[k]) return; const e = exFromCat(k); if (!e) return; const E = foEtat(e, to); if (!E.F || E.trou > 120) return; const m = foMax(E, to); if (!(m > 0)) return; const pr = catEx(k)?.g === g ? 1 : .25; s += pr * clamp(Math.log(m / FO_R[k]), -1.4, 1.1); w += pr; n++; });
  return [Math.exp(s / w), n];
}
function foPremier(ex, M, to){
  const b = M.b(to), mid = (ex.r[0] + ex.r[1]) / 2 / M.u; if (M.nl) return {F:{H:foDepart(M, () => mid + 2, 4), T:[], n:0}, kg:null};
  if (!FO_R[ex.k] && ex.start == null) return null; const [e, n] = FO_R[ex.k] ? foEchelle(ex, to) : [1, 0], q = M.carry ? 1 : (ex.rir[0] + ex.rir[1]) / 2, l1 = l => ex.start != null ? Math.log(ex.start + b) + l * (mid + q - 1) : Math.log(Math.max(1, FO_R[ex.k] * e) + b);
  const st = foPas(ex, [], null).st, but = Math.exp(l1(M.l) - M.l * (mid + q)) - b, kg = ex.start ?? Math.max(ex.bar ? 20 : ex.load === "lest" ? 0 : st, Math.floor(but * (n ? .94 : .88) / st) * st);
  return {F:{H:foDepart(M, l1, ex.start != null ? 4 : 6), T:[], n:0}, kg, n};
}

/* ---------- Le max estimé ----------
   Ce que tu soulèverais une fois. On part des reps que tu ferais à ta charge du moment, ramenées à une seule avec le coût habituel d'une
   rep : le coût appris de tes séries sert aux petites distances, pas à celle-là. Sans charge : tes reps à l'échec. */
const foUn = (M, w, b, n) => M.nl ? n * M.u : Math.max(0, (w + b) * Math.exp(M.l * (n - 1)) - b);
function foMax(E, to){ if (!E.F) return null; const w = E.M.nl ? 0 : foTravail(E.H[E.H.length - 1].S), b = E.M.b(to); return foUn(E.M, w, b, foReps(E.F, E.M, w, b, 0).m); }
/* Le même calcul pour une seule série : c'est lui qui fait les records */
function foSerie(ex, z, d){ const M = foSerie.k === ex.k && foSerie.p === P().level ? foSerie.M : (foSerie.k = ex.k, foSerie.p = P().level, foSerie.M = foMouv(ex)), kg = num(z.kg), r = num(z.r); if (kg == null || !r) return null; const q = z.q ? null : z.rir; return foUn(M, kg, M.b(d || today()), r / M.u + (q == null ? 0 : Math.min(4, q))); }
/* La tendance : la pente (v, en reps par semaine), à quel point elle est sûre (p), ce que tu as gagné en six semaines (d6, en reps), et le max
   après chaque séance. La pente a de la mémoire, les six semaines disent si ça s'est arrêté : il faut les deux (outils/force, tests/force.test.js). */
function foTend(ex){
  const E = foEtat(ex, foJ7(today())), F = E.F; if (!F || F.n < 3) return null; const M = E.M, v = foMoy(F.H, h => [h.v * 7 / h.l, h.c * 49 / (h.l * h.l)]), T = F.T.map((t, i) => ({d:E.H[i].d, y:foUn(M, M.nl ? 0 : foTravail(E.H[i].S), E.H[i].b, t.n), e:t.e}));
  const x = T[T.length - 1], N = F.T.filter(t => !t.doux), rec = N.length > 3 && N[N.length - 1].e + N[N.length - 2].e < -2.2, /* une décharge est légère exprès : elle ne dit pas un recul */
    s = foMoy(F.H, h => [h.L, h.a]).s, z = F.T[F.n - 1], ref = F.T.slice().reverse().find(t => z.j - t.j >= 35) || F.T[0]; return {E, v:v.m, p:foPhi(v.m / v.s), d6:(z.L - ref.L) / M.l, T, max:x.y, pres:M.nl ? s * M.u : s * (x.y + M.b(today())), rec};
}
/* Ce que tu peux soulever pour n reps, en gardant q en réserve */
function foPour(ex, E, n, q, to){ const g = foPalier(ex), kg = Math.exp(foMoy(E.F.H, h => [h.L - h.l * (n + q - 1), 0]).m) - E.M.b(to); return Math.max(0, foVers(g, kg + g.st * .3, 0)); }

/* ---------- La forme du jour ----------
   Ce que les exercices déjà faits aujourd'hui disent de la journée, en reps (−2 : deux reps de moins que d'habitude, partout). */
function foForme(c, sauf){
  let sw = 1 / FO.commun ** 2, s = 0, n = 0; Object.keys(c.sets || {}).forEach(k => { if (k === sauf) return; const ex = foTrouve(k, c); if (!ex || ex.t === "carry") return; const S = foAuj(ex, c); if (!S.length) return; const E = foEtat(ex, c.date); if (!E.F || E.F.n < 3) return;
    const h = E.F.H.reduce((a, b) => b.p > a.p ? b : a), x = foLit(h, E.M, S, E.M.b(c.date), h.L), v = (h.a + x.R) / (h.l * h.l) + FO.jour ** 2 - FO.commun ** 2; s += clamp((x.z - h.L) / h.l, -6, 6) / v; sw += 1 / v; n++; });
  return {d:s / sw, n};
}
const foTrouve = (k, c) => { for (const x of Object.values(DB.sessions)) { const e = x.type === "salle" && x.ex.find(e => e.k === k); if (e) return e; } return Object.values(c.swap || {}).find(e => e.k === k) || exFromCat(k); };
/* Les séries déjà faites aujourd'hui pour cet exercice, en mesures */
const foAuj = (ex, c) => { const M = foMouv(ex); return foSets(ex, M, doneSets(c, ex).filter(z => M.nl || num(z.kg) != null)); };

/* ---------- La charge d'aujourd'hui, et pourquoi ---------- */
function foRegle(ex, c, E){
  const {M, H} = E, m = modifiers(c), J = Math.max(1, setsToday(ex, c)), u = M.u, plus = m.tired ? 1 : 0, V = foVrais(H), last = V[V.length - 1], w = last && !M.nl ? foTravail(last.S) : null, U = [...new Set(H.slice(-20).flatMap(h => h.S.map(x => x.w)))];
  const [a, b] = M.carry ? [1, 1.6] : [ex.rir[0] + plus, ex.rir[1] + plus]; return {J, lo:ex.r[0] / u, hi:ex.r[1] / u, a, b, w, g:foPas(ex, U, w), B:M.b(c.date || wday()), m, last, zero:ex.load === "lest", sur:!!(m.tired || m.deload || m.taper || painFor(ex))};
}
function foCharge(ex, c){
  const to = c.date || wday(), E = foEtat(ex, to), {M, H} = E, u = repsLabel(ex), hl = H[H.length - 1], h = hl ? {date:hl.d, sets:(getLog(hl.d, hl.kind)?.sets[ex.k] || []).filter(z => z && z.done)} : null, z1 = x => Math.round(x * M.u), k = n => `${fk(n)} kg`, ser = n => `${n} série${foS(n)}`;
  if (!E.F) { const f = foPremier(ex, M, to), n = f?.n, mid = ex.t === "explo" ? ex.r[1] : z1((ex.r[0] + ex.r[1]) / 2 / M.u), vide = {R:[], K:[], Q:[], dec:"depart"};
    if (M.nl) return {...vide, kg:null, reps:ex.r[0], why:`Première fois : vise ${rangeTxt(ex)} ${u}, ${ex.u === "s" ? "sans aller au bout" : `en gardant ${rirTxt(ex)} en réserve`}.`};
    if (!f || f.kg == null) return {...vide, kg:null, reps:mid, why:ex.t === "carry" ? `Première fois : prends un poids que tu portes sur ${ex.r[1]} m en gardant de la marge. La première série règle la suite.` : `Première fois : prends un poids que tu soulèves ${hintOf(ex)} fois au maximum. La première série règle la suite.`};
    return {...vide, kg:f.kg, reps:mid, why:ex.start != null ? "Ta charge de départ. La première série règle la suite." : `Première fois : une charge prudente, d'après ${n ? "tes autres mouvements" : "ton poids et ton niveau"}. La première série règle la suite.`}; }
  const o = foRegle(ex, c, E), f = c.sets ? foForme(c, ex.k) : {d:0, n:0}, A = foAjOn(ex.k); o.d = (f.d + (c.forme === "forme" ? .4 : 0)) * M.l; const p = foPlan(E.F, M, o), out = {reps:z1(p.R[0]), R:p.R.map(z1), K:p.K, Q:p.Q, last:h, dec:p.dec, d:0, plan:p, forme:f, q:M.carry ? ex.rir : o.m.tired ? [Math.min(4, ex.rir[0] + 1), Math.min(4, ex.rir[1] + 1)] : ex.rir};
  const neuf = A && (A.fini || A.d) > hl.d ? A : null, jour = Math.abs(f.d) >= .7 && f.n > 1 && !o.m.deload ? f.d < 0 ? " Tu es un peu en dessous aujourd'hui, j'en tiens compte." : " Tu es au-dessus de d'habitude aujourd'hui, j'en tiens compte." : "";
  if (M.nl) { const top = ex.t !== "explo" && p.r1 * M.u >= ex.r[1] && p.rJ * M.u >= ex.r[1] - repStep(ex);
    return {...out, kg:null, haut:top ? 1 : 0, why:o.m.deload ? `Décharge : ${ser(o.J)}, sans forcer.` : neuf ? neuf.y : E.trou >= 21 ? `${foCap(foTemps2(E.trou))} sans ce mouvement : on reprend doucement.` : top ? `Tu dépasses ${ex.r[1]} ${u} : ${foDurN(ex) ? `passe à ${foDurN(ex).n.toLowerCase()}` : "ajoute du lest ou ralentis la descente"}.` : `${ex.t === "explo" ? "Le plus haut et le plus vite possible" : `Tu es à ${z1(foReps(E.F, M, 0, 0, 0).m)} ${u} au maximum environ`}.${jour}`}; }
  let kg = p.kg, dec = p.dec, why; const W = o.w, moy = Math.max(ex.r[0], Math.min(ex.r[1], Math.round((ex.r[0] + ex.r[1]) / 2))), ref = inReprise() && blockWeek(to) <= 2 ? foAvantBloc(ex, H, to) : null, plat = () => { out.K = p.K.map(() => kg); out.R = p.R.map(() => moy); out.reps = moy; out.q = M.carry ? [3, 3] : [Math.max(3, ex.rir[0]), 4]; }, sup = foVers(o.g, W, 1);
  if (o.m.deload) { kg = foPose(o.g, W * .9); dec = "decharge"; plat(); why = `Décharge : ${ser(o.J)} à ${k(kg)} au lieu de ${k(W)}, loin de l'échec.`; }
  else if (ref != null) { const s1 = blockWeek(to) === 1, t = foPose(o.g, ref * (s1 ? .7 : .85)); kg = s1 ? Math.min(t, W) : Math.max(t, Math.min(kg, ref)); dec = "reprise"; plat(); why = `Reprise, semaine ${s1 ? 1 : 2} : ${s1 ? 70 : 85} % de ta charge d'avant la pause (${k(ref)}). Garde ${s1 ? "au moins 3 reps en réserve et soigne la technique" : "2 ou 3 reps en réserve"}.`; }
  else if (E.trou >= 21) { kg = Math.min(kg, foPose(o.g, W * (1 - Math.min(.2, .02 + (E.trou - 14) * .0018 * (E.arret ? 1.3 : .8))))); dec = kg < W ? "pause" : "tient"; plat(); why = `${foCap(foTemps2(E.trou))} sans ce mouvement : ${kg < W ? `${k(kg)} au lieu de ${k(W)}. Ça revient vite` : "même charge, sans forcer"}.`; }
  else if (neuf) why = neuf.y + (kg !== W ? ` ${k(kg)} au lieu de ${k(W)}.` : "");
  else if (dec === "monte") why = `+${k(kg - W)} : ${foPreuve(ex, M, o, p, k(W))}.`;
  else if (dec === "baisse") why = `−${k(W - kg)} : ${ex.t === "explo" ? `à ${k(W)}, tu ne gardes plus ${ex.rir[0]} reps en réserve` : E.F.n < 3 || p.r1 > o.lo - .5 ? `à ${k(W)}, tes dernières séries passent sous ${ex.r[0]} ${u}` : `à ${k(W)}, tu ne tiens plus ${ex.r[0]} ${u}`}. Tu remonteras vite.`;
  else if (p.seul) why = "Même charge : la dernière fois était un jour sans, et une seule séance ne suffit pas pour baisser.";
  else if (o.m.tired) why = `Jour de fatigue : même charge, ${ser(o.J)}, une rep de plus en réserve.`;
  else if (o.m.taper) why = `Affûtage : même charge, ${ser(o.J)}.`;
  else if (painFor(ex)) why = "Même charge tant que la douleur est là.";
  else if (p.loin && ex.r[0] !== ex.r[1]) why = `Même charge : à ${k(p.loin.up)}, tu passerais sous ${ex.r[0]} ${u}. Monte d'abord à ${Math.max(foBesoin(E.F, M, o, p.loin.up), out.reps)}.`;
  else if (ex.t === "explo") why = `Même charge : ${ex.rir[1] >= 4 ? "4 reps ou plus" : `${ex.rir[1] + (ex.rir[0] === ex.rir[1] ? 1 : 0)} reps`} en réserve à chaque série, et tu passes à ${k(sup)}.`;
  else if (ex.t === "carry") why = `Même charge : 10 m de marge à chaque aller, et tu passes à ${k(sup)}.`;
  else why = `Même charge : à ${ex.r[1]} ${u} avec ${ex.rir[1]} en réserve, tu passes à ${k(sup)}.`;
  return {...out, kg, dec, d:Math.round((kg - W) * 100) / 100, avant:W, why:why + (dec === "decharge" || dec === "pause" || dec === "reprise" ? "" : jour)};
}
/* « 4 semaines », « 3 mois » */
const foTemps2 = n => n < 14 ? `${n} jours` : n < 60 ? `${Math.round(n / 7)} semaines` : `${Math.round(n / 30.4)} mois`;
/* La preuve d'une montée : la réserve de la dernière séance quand elle la montre, sinon ce que toutes tes séries disent */
function foPreuve(ex, M, o, p, w){
  const S = o.last.S, Q = S.map(s => s.q).filter(q => q != null), q = Q.length ? [Math.min(...Q), Math.max(...Q)] : null, moy = Q.reduce((a, b) => a + b, 0) / Q.length, r = v => `${v} rep${foS(v)}`;
  if (ex.t === "carry") return "tu avais de la marge à chaque aller la dernière fois";
  if (q && q[0] >= Math.max(1, ex.rir[0]) && moy >= (ex.rir[0] + ex.rir[1]) / 2 && S.every(s => s.r >= ex.r[0]) && S.length > 1) return `il te restait ${q[0] >= 4 ? "4 reps ou plus" : q[0] === q[1] ? r(q[0]) : q[1] >= 4 ? `au moins ${r(q[0])}` : `${q[0]} à ${r(q[1])}`} en réserve la dernière fois`;
  return p.r1 >= o.hi - .5 ? `à ${w}, tu es à ${Math.round(p.r1 * M.u)} ${repsLabel(ex)} avec ${ex.rir[1]} en réserve` : `à ${w}, tu finis encore à ${Math.round(p.rJ * M.u)} ${repsLabel(ex)} avec ${ex.rir[0]} en réserve`;
}
/* Combien de reps faut-il à la charge d'aujourd'hui pour que le palier suivant tienne dans la fourchette ? */
function foBesoin(F, M, o, up){ const l = F.H.reduce((a, h) => a + h.p * h.l, 0); return Math.max(Math.round(o.hi) + 1, Math.ceil(o.lo + (Math.log(up + o.B) - Math.log(o.w + o.B)) / l - .15)) * M.u; }
/* Sans charge et tout en haut : la version plus dure du même mouvement */
const FO_DUR = {"tractions":"tractions-lestees", "pompes":"developpe-couche-halteres", "rowing-inverse":"tractions", "releves-de-jambes-suspendu":"crunch-a-la-poulie", "gainage":"roue-abdominale", "cou-a-l-elastique":"flexion-de-nuque-au-disque", "suspension-a-la-barre":"suspension-a-la-serviette"};
const foDurN = ex => FO_DUR[ex.k] && P().equip !== "maison" ? catEx(FO_DUR[ex.k]) || null : null; /* à la maison, il n'y a peut-être ni lest ni haltères */
/* La charge juste avant ce bloc (mode reprise) */
function foAvantBloc(ex, H, to){ const bs = blockStart(to), L = H.filter(h => h.d < bs && !h.doux); return L.length ? foTravail(L[L.length - 1].S) : ex.start ?? null; }

/* ---------- Pendant la séance : la série suivante ---------- */
function foLive(ex, c, sug){
  const Z = doneSets(c, ex), n = setsToday(ex, c), u = repsLabel(ex), M = foMouv(ex), un = unitOf(ex), k = Z.length + 1; if (!Z.length) return null; const to = c.date || wday();
  if (Z.length >= n) return {t:"Exercice terminé.", done:1}; const s = Z[Z.length - 1], w = num(s.kg); if (!M.nl && w == null) return {t:"Note la charge pour avoir le conseil suivant."};
  const E = foEtat(ex, to), pr = E.F ? null : foPremier(ex, M, to), S = foAuj(ex, c), F = E.F || pr?.F || foFiltre(M, [{j:foDay(to), S:S.slice(0, 1), b:M.b(to)}], foDay(to), 0); if (!S.length || !F) return {t:M.nl ? `Même objectif pour la série ${k}.` : `Garde ${fk(w)} ${un}.`, kg:w};
  const o = foRegle(ex, c, E); if (o.w == null) { o.w = w; o.g = foPas(ex, [], null); o.g.o = w; } o.J = n; o.d = foForme(c, ex.k).d * M.l;
  /* t : la phrase entière ; y : seulement ce qui change et pourquoi (l'écran montre déjà la charge et les reps en grand) ; p : le repos en plus */
  const x = foSuite(F, M, S, o), last = S[S.length - 1], calme = o.m.deload || inReprise() && blockWeek(to) <= 2, r = calme ? sug.reps ?? x.r * M.u : Math.max(1, x.r) * M.u, p = foPause(ex, c) - ex.rest, dur = p >= 25 ? `${p >= 55 ? "Une minute" : `${p} secondes`} de repos en plus : cette série t'a coûté.` : "", dit = (t, y, z) => ({t:[t, dur].filter(Boolean).join(" "), y, p:dur, r, ...z});
  if (M.nl) return dit(`Série ${k} : vise ${r} ${u}.`, "", {w:last.q === 0 && num(s.r) < ex.r[0] ? 1 : 0});
  /* explosif : ce n'est pas le nombre de reps qui manque, c'est la vitesse, donc la réserve */
  const trop = ex.t === "explo" ? `à ${fk(w)}, tu ne gardes plus ${ex.rir[0]} reps en réserve` : `à ${fk(w)}, tu tomberais sous ${ex.r[0]} ${u}`;
  if (x.kg < w) return dit(`Passe à ${fk(x.kg)} ${un}, vise ${r} : ${trop}.`, `−${fk(w - x.kg)} kg : ${trop}.`, {kg:x.kg, w:1});
  if (x.kg > w && !calme) return dit(`Monte à ${fk(x.kg)} ${un}, vise ${r} : tu avais de la marge.`, `+${fk(x.kg - w)} kg : tu avais de la marge.`, {kg:x.kg});
  if (ex.t === "explo" && last.q != null && last.q < ex.rir[0]) return dit(`Garde ${fk(w)} ${un}. Si la barre ralentit encore, arrête l'exercice.`, "Si la barre ralentit encore, arrête l'exercice.", {kg:w, w:1});
  return dit(`Garde ${fk(w)} ${un}, vise ${r} ${u}.`, "", {kg:w});
}
/* Le repos avant la série suivante : un peu plus long quand la série a coûté plus que prévu, un peu plus court quand elle était facile */
function foPause(ex, c){
  const Z = doneSets(c, ex), z = Z[Z.length - 1]; if (!z || z.rir == null || z.q || ex.t === "carry" || ex.t === "explo") return ex.rest;
  const e = z.rir - (ex.rir[0] + ex.rir[1]) / 2 - (num(z.r) < ex.r[0] ? 1 : 0), k = e <= -1.5 ? 1.35 : e <= -.6 ? 1.15 : e >= 2 ? .8 : 1; return Math.round(ex.rest * k / 15) * 15;
}
/* Depuis combien de jours ce mouvement n'a pas été fait (null : jamais). Après trois semaines, la première séance a une série de moins :
   les courbatures d'un retour se paient au tapis. */
function foTrou(ex, to){
  const L = foParEx()[ex.k] || []; for (let i = L.length - 1; i >= 0; i--) if (L[i].date < to && doneSets(L[i], ex).length) return foDay(to) - foDay(L[i].date); return null;
}

/* ---------- Combien de temps ça prend ----------
   Les séries d'aujourd'hui (une décharge en a moitié moins) avec leurs repos, à ton rythme à toi : celui de tes dernières séances, mesuré entre la
   première et la dernière série. Sans mesure, la durée écrite dans la séance, à proportion des séries. */
const foTheo = (L, n) => { const SS = ssGroups(L); return L.reduce((a, ex, i) => { const g = SS[i]?.g; return a + n(ex) * ((g && i !== g[g.length - 1] ? 15 : ex.rest) + 45); }, 0); };
const foRythme = x => foGarde("rythme|" + x.id, () => {
  const R = allLogs().filter(l => l.kind === x.id && l.sets && l.date < today()).sort((a, b) => a.date < b.date ? 1 : -1).slice(0, 5).map(l => { const t = Object.values(l.sets).flatMap(a => (a || []).filter(z => z?.done && z.t).map(z => z.t)), m = t.length > 5 ? (Math.max(...t) - Math.min(...t)) / 1000 + 45 : 0, th = foTheo(exsToday(x, l), ex => doneSets(l, ex).length); return m > 600 && m < 10800 && th > 600 ? m / th : null; }).filter(Boolean).sort((a, b) => a - b);
  return R.length > 1 ? clamp(R[R.length >> 1], .6, 2) : null;
});
function foDuree(x, c = {kind:x.id, date:today(), sets:{}, forme:"normal"}){
  const L = exsToday(x, c), th = foTheo(L, ex => setsToday(ex, c)), r = foRythme(x), plein = foTheo(x.ex, ex => ex.s); if (!r && !num(x.dur)) return null;
  return Math.max(5, Math.round((r ? th * r / 60 + 10 : num(x.dur) * th / (plein || th || 1)) / 5) * 5); /* + 10 : l'échauffement et la première série */
}

/* ---------- Toute la séance, avant et après ---------- */
/* « 3 charges montent », « 1 baisse » : ce que Tako a changé pour aujourd'hui */
function foResume(x, c){
  const L = exsToday(x, c).filter(ex => !doneSets(c, ex).length).map(ex => ({ex, g:suggest(ex, c)})), up = L.filter(z => z.g.dec === "monte" || z.g.d > 0), dn = L.filter(z => z.g.dec === "baisse"); if (modifiers(c).deload) return "";
  return up.length && dn.length ? `${up.length} charge${foS(up.length)} monte${up.length > 1 ? "nt" : ""}, ${dn.length} baisse${dn.length > 1 ? "nt" : ""}` : up.length ? `${up.length} charge${foS(up.length)} monte${up.length > 1 ? "nt" : ""}` : dn.length ? `${dn.length} charge${foS(dn.length)} baisse${dn.length > 1 ? "nt" : ""}` : "";
}
/* Le prochain jour où cette séance est prévue, sinon dans une semaine */
function foProch(id, d){ for (let i = 1; i <= 14; i++) { const z = addDays(d, i); if (idsOn(z).includes(id)) return z; } return addDays(d, 7); }
/* Ce que la séance d'aujourd'hui change pour la prochaine : [{n, dec, de, a, r}] */
function foApres(x, c){
  const d = foProch(x.id, c.date), k = {kind:x.id, date:d, sets:{}, forme:"normal"}; return {d, dech:decharge(d), L:exsToday(x, {...c, express:false}).filter(ex => doneSets(c, ex).length).map(ex => { const g = suggest(ex, k); return {ex, n:ex.n, dec:g.dec, de:g.avant, a:g.kg, d:g.d || 0, r:g.reps, why:g.why, loin:g.plan?.loin && ex.r[0] !== ex.r[1] ? 1 : 0, haut:g.haut}; })};
}

/* ============================== LES CHOIX SUR PLUSIEURS SEMAINES ==============================
   Deux décisions que Tako prend seul, une fois par jour au plus (foTick), toujours dites et toujours annulables :
     - la décharge : en semaine 7 du bloc, plus tôt si la moitié des mouvements recule, plus tard si presque tout monte ou si tu viens de couper ;
     - un mouvement vraiment bloqué : un seul changement à la fois, quatre semaines, puis retour. D'abord d'autres reps (la charge change,
       la fatigue non), puis une série de plus, puis une autre variante, que Tako propose sans l'imposer (la machine n'existe peut-être pas).
   P().dech = {<début du bloc>: semaine}, P().dechY = {b, w, t} (la raison) ; P().fo = {<exercice>: {t, d, f, n, y, was, sid}}, P().foH = {<exercice>: [[t, d]…]}. */
const foAjOn = k => P().fo?.[k] || null, foAjs = () => Object.entries(P().fo || {}).filter(([, a]) => !a.fini);
/* Tous les mouvements du programme, vus d'un coup : combien montent, combien baissent */
function foEnsemble(){
  const vu = new Set(), o = {n:0, up:0, down:0, L:[]}; sessions("salle").forEach(s => s.ex.forEach(ex => { if (vu.has(ex.k) || ex.t === "carry" || noLoad(ex)) return; vu.add(ex.k); const t = foTend(ex); if (!t || t.E.trou > 21 || t.T.length < 4) return;
    const k = t.p < .4 || t.rec ? "down" : t.p > .7 ? "up" : ""; o.n++; if (k) o[k]++; o.L.push({ex, k, t}); })); return o;
}
/* La plus longue coupure de salle dans les quatre semaines avant une date, en jours */
function foCoupure(d){ const j = foDay(d), L = foSalle().filter(x => x < j && x >= j - 28); if (!L.length) return foSalle().some(x => x < j) ? 28 : 0; let m = j - L[L.length - 1]; for (let i = 1; i < L.length; i++) m = Math.max(m, L[i] - L[i - 1]); return m; }
/* On décide pour une semaine entière : le samedi et le dimanche pour la suivante, le lundi et le mardi pour celle qui commence */
function foDecharge(){
  if (reprise()) return false; const p = P(), t = today(), dow = (pd(t).getDay() + 6) % 7, lun = dow >= 5 ? addDays(mondayOf(t), 7) : dow <= 1 ? mondayOf(t) : null; if (!lun || p.dechVu === lun) return false;
  const b = blockStart(lun), w = blockWeek(lun), D = p.dech || {}, k = D[b] ?? 7; if (w < 4 || w > 9 || k < w) return false;
  const z = foEnsemble(), c = foCoupure(lun); let v = k, y = "", tot = 0;
  if (w < k && z.n >= 4 && z.down >= Math.max(3, z.n / 2)) { v = w; y = `${z.down} mouvements sur ${z.n} reculent : la décharge vient plus tôt que prévu.`; tot = 1; }
  else if (w === k && w < 9 && c >= 10) { v = Math.min(10, w + 3); y = `Tu viens de couper ${c} jours : la décharge attend la semaine ${v}.`; }
  else if (w === k && w === 7 && z.n >= 4 && z.up >= z.n * .6 && z.down <= 1 && !activePains().length) { v = 9; y = `${z.up} mouvements sur ${z.n} montent : la décharge attend la semaine 9.`; }
  if (v === k) return false; p.dechVu = lun; p.dech = {...D, [b]:v}; /* dechVu : une fois décidé (par Tako ou par toi), on n'y revient pas de la semaine */
  p.dechY = {b, w:v, t:y, at:t, tot}; if (typeof ygLog === "function") ygLog(y); return true;
}
/* Ce que Tako dit de la décharge, sur Aujourd'hui et sur la séance (null : rien à dire) */
function foDechDit(d = today()){ const y = P().dechY; return y && y.b === blockStart(d) ? y : null; }

/* D'autres reps : un gros mouvement passe plus lourd (s'il était déjà lourd, plus léger) ; un petit muscle change simplement de zone */
const FO_GROS = ["jambes", "post", "pousse", "tire"], FO_PETIT = ["leg-extension", "adducteurs", "mollets-debout", "leg-curl-assis", "leg-curl-allonge", "extension-lombaire", "face-pull"];
function foReps4(ex){
  const [a, b] = ex.r, gros = FO_GROS.includes(catEx(ex.k)?.g) && !FO_PETIT.includes(ex.k); if (!gros) return a >= 12 ? [8, 12] : a >= 10 ? [15, 20] : [12, 15];
  return a >= 10 ? [6, 8] : a >= 6 ? [a - 2, a] : [8, 10];
}
/* Le muscle visé a-t-il encore de la place pour une série de plus cette semaine ? */
function foPlace(ex){ if (ex.s >= 5 || typeof musWeek !== "function") return false; const m = Object.entries(exMus(ex)).filter(([, v]) => v >= 1).map(([k]) => k), W = musWeek().filter(x => m.includes(x.k)); return W.length > 0 && W.every(x => x.plan + 1 <= x.hi); }
/* Le prochain changement pour un mouvement bloqué : ce qui n'a pas encore été essayé ces six derniers mois */
function foSuivant(ex, s){
  const h = (P().foH?.[ex.k] || []).filter(x => dayDiff(today(), x[1]) < 180).map(x => x[0]); if (!h.includes("reps")) return {t:"reps", r:foReps4(ex)}; if (!h.includes("serie") && foPlace(ex)) return {t:"serie"};
  const alt = alternatives(ex, s)[0]; return alt ? {t:"variante", k:alt.id, n:alt.n} : {t:"reps", r:foReps4(ex)};
}
const foChaque = (k, f) => sessions("salle").forEach(s => s.ex.forEach((e, i) => { if (e.k === k) f(e, s, i); }));
/* Appliquer un changement pour quatre semaines (cinq pour une variante) */
function foPose4(ex, s, q, why){
  const p = P(), k = ex.k, d = today(), f = addDays(d, q.t === "variante" ? 34 : 27), E = foEtat(ex, foJ7(d)), was = {r:[...ex.r], rir:[...ex.rir], s:ex.s, kg:noLoad(ex) || !E.H.length ? null : foTravail(foVrais(E.H).slice(-1)[0].S)}, a = {t:q.t, d, f, n:ex.n, was, w:why || "", av:{}, ap:{}}, av = `${was.r[0]}-${was.r[1]}`, note = (o, e, z) => { o[z.id] = {r:[...e.r], s:e.s}; }; /* av, ap : chaque séance où il se trouve, avant et après */
  if (q.t !== "variante") foChaque(k, (e, z) => note(a.av, e, z));
  if (q.t === "reps") { foChaque(k, e => { e.r = [...q.r]; }); a.c = `${q.r.join("-")} reps au lieu de ${av}`; a.y = `${foCap(why || "Bloqué")} : quatre semaines à ${q.r.join("-")} reps, ${q.r[0] < was.r[0] ? "plus lourd" : "plus léger"}, puis retour à ${av}.`; }
  else if (q.t === "serie") { foChaque(k, e => { e.s = Math.min(6, e.s + 1); }); a.c = `${Math.min(6, was.s + 1)} séries au lieu de ${was.s}`; a.y = `${foCap(why || "Bloqué")} : une série de plus pendant quatre semaines.`; }
  else { const n = exFromCat(q.k); if (!n) return null; a.par = q.k; a.i = {}; foChaque(k, (e, z, i) => { if (z.ex.some(x => x.k === q.k)) return; a.i[z.id] = JSON.parse(JSON.stringify(e)); z.ex[i] = {...n, s:e.s, rest:Math.max(n.rest, 60), ss:e.ss}; }); a.c = `${n.n} à la place`; a.y = `À la place de ${ex.n.toLowerCase()} jusqu'au ${fmtDate(f, {day:"numeric", month:"long"})}.`; }
  if (q.t !== "variante") foChaque(k, (e, z) => note(a.ap, e, z));
  (p.fo ||= {})[k] = a; const h = (p.foH ||= {})[k] ||= []; h.push([q.t, d]); p.foH[k] = h.slice(-4); p.foAt = d; state.draft = {}; if (typeof ygLog === "function") ygLog(`${ex.n} : ${a.c}. ${foCap(why || "")}${why ? "." : ""}`); return a;
}
/* Revenir à ce qu'il y avait avant. Une valeur changée à la main entre-temps reste. annule : le changement n'a servi à rien, on l'oublie */
function foRetour(k, annule){
  const p = P(), a = p.fo?.[k]; if (!a) return null;
  if (a.t !== "variante") foChaque(k, (e, z) => { const x = a.av?.[z.id], y = a.ap?.[z.id]; if (x && y && e.r.join() === y.r.join() && e.s === y.s) { e.r = [...x.r]; e.s = x.s; } });
  else sessions("salle").forEach(s => { const o = a.i?.[s.id], i = s.ex.findIndex(e => e.k === a.par); if (o && i >= 0 && !s.ex.some(e => e.k === k)) s.ex[i] = o; });
  state.draft = {}; const av = `${a.was.r[0]}-${a.was.r[1]}`; if (annule) { delete p.fo[k]; p.foH[k] = (p.foH[k] || []).slice(0, -1).concat([["non", today()]]); return a; }
  p.fo[k] = {n:a.n, t:a.t, d:a.d, fini:today(), y:a.t === "reps" ? `Fin des quatre semaines : retour à ${av} reps.` : a.t === "serie" ? `Fin des quatre semaines : retour à ${a.was.s} séries.` : "Fin des cinq semaines : tu retrouves ton exercice."}; if (typeof ygLog === "function") ygLog(`${a.n} : ${p.fo[k].y.replace(/^F/, "f")}`); return a;
}
/* Une fois par jour, et à la fin d'une séance : la décharge, les changements arrivés au bout, puis au plus un nouveau changement par semaine */
function foTick(force){ try { return foTick1(force); } catch (e) { console.warn("foTick", e); return null; } } /* une décision ratée n'empêche jamais l'app de s'ouvrir */
function foTick1(force){
  const p = P(), t = today(); if (!DB.meta.onboarded || !force && foTick.vu === t || typeof suAll !== "function") return null; foTick.vu = t; let out = null, chg = false; /* rien n'est écrit un jour où rien ne change : la copie de sécurité et la sauvegarde n'auraient plus de sens */
  for (const [k, a] of Object.entries(p.fo || {})) if (a.fini) { if (dayDiff(t, a.fini) > 21) { delete p.fo[k]; chg = true; } } else if (t > a.f) { foRetour(k); chg = true; }
  const dc = foDecharge(); if (!reprise() && !decharge(t) && !(p.foAt && dayDiff(t, p.foAt) < 14) && foAjs().length < 2) {
    const L = suAll().L.filter(x => x.st === "stuck" && x.W.length >= 7 && x.q && (x.since >= 6 && x.q.v < .04 || x.since >= 7 && x.q.d6 < .15) && x.ex.t !== "explo" && x.ex.t !== "carry" && !noLoad(x.ex) && !foAjs().some(([k, a]) => k === x.ex.k || a.par === x.ex.k) && !(p.foH?.[x.ex.k] || []).some(h => dayDiff(t, h[1]) < 56)).sort((a, b) => b.since - a.since);
    for (const x of L) { if (suWhy(x)?.k !== "plateau") continue; const s = sessions("salle").find(z => z.ex.some(e => e.k === x.ex.k)); if (!s) continue; const q = foSuivant(x.ex, s); if (q.t === "variante") continue; out = foPose4(x.ex, s, q, `${x.since} séances sans record`); break; } }
  if (out || dc || chg) persist(); return out || (dc ? {t:"dech"} : null);
}

/* ---------- Ce qui se lit et se touche ---------- */
/* Où en est un changement : « 4-6 reps au lieu de 6-8, semaine 2 sur 4 » */
function foAjDit(a){ const n = a.t === "variante" ? 5 : 4; return `${a.c}, semaine ${clamp(Math.floor(dayDiff(today(), a.d) / 7) + 1, 1, n)} sur ${n}`; }
/* Sous le nom d'un exercice, pendant qu'un changement court */
function foAjHtml(k){ const a = foAjOn(k); return a && !a.fini ? `<p class="fo-aj"><span>${esc(foCap(foAjDit(a)))}.</span> <button class="linkbtn" data-act="fo-no" data-k="${esc(k)}">Annuler</button></p>` : ""; }
/* Sur la page d'un mouvement : le changement en cours, sinon la raison du blocage et ce que Tako propose */
function foBloqHtml(ex, t, where){
  const k = ex.k, a = foAjOn(k), p = Object.entries(P().fo || {}).find(([, x]) => x.par === k && !x.fini), sec = h => `<section class="jw-c su-w"><div class="h2row"><h2>Pour débloquer</h2></div>${h}</section>`, bt = (act, l, at = "") => `<button class="btn sm sec" data-act="${act}" data-k="${esc(k)}"${at}>${l}</button>`;
  if (a && !a.fini) return sec(`<p>${a.w ? `${esc(foCap(a.w))} : ${esc(foAjDit(a))}` : esc(foCap(foAjDit(a)))}. Ensuite, Tako remet comme avant.</p>${bt("fo-no", "Remettre comme avant")}`);
  if (p) return `<section class="jw-c su-w"><div class="h2row"><h2>À la place de ${esc(p[1].n.toLowerCase())}</h2></div><p>${esc(foCap(foAjDit(p[1])))}.</p><button class="btn sm sec" data-act="fo-no" data-k="${esc(p[0])}">Reprendre ${esc(p[1].n.toLowerCase())}</button></section>`;
  if (t.st !== "stuck" && t.st !== "down") return ""; const W = suWhy(t); if (W.k !== "plateau" || !where.length) return sec(`<p>${esc(W.t)}</p>`);
  const q = foSuivant(ex, where[0]), av = `${ex.r[0]}-${ex.r[1]}`; if (q.t === "variante") return sec(`<p>${esc(W.t)} Change de variante pendant cinq semaines, puis reviens : ${esc(q.n.toLowerCase())}, par exemple.</p><div class="fo-b">${bt("fo-go", `Passer à ${esc(q.n.toLowerCase())}`)}${bt("su-swap", "En choisir une autre")}</div>`);
  return sec(`<p>${esc(W.t)} ${q.t === "reps" ? `Quatre semaines à ${q.r.join("-")} reps au lieu de ${av}, puis retour.` : "Une série de plus pendant quatre semaines, puis retour."} Tako le fera de lui-même, un mouvement à la fois.</p>${bt("fo-go", "Commencer maintenant")}`);
}
/* Ce que tu peux soulever aujourd'hui, pour plusieurs nombres de reps */
function foTable(ex){
  if (noLoad(ex) || ex.t === "carry" || ex.u === "s") return ""; const to = today(), E = foEtat(ex, foJ7(to)); if (!E.F || E.F.n < 3 || E.trou > 60) return ""; const R = ex.t === "explo" ? [1, 2, 3, 5] : ex.r[0] >= 10 ? [8, 10, 12, 15] : [3, 5, 8, 12], L = R.map(n => [n, foPour(ex, E, n, 2, to)]); if (L[3][1] <= 0 && ex.load !== "lest") return "";
  return `<section class="jw-c fo-t"><div class="h2row"><h2>Ce que tu peux soulever</h2></div><div>${L.map(([n, kg]) => `<p><b>${ex.load === "lest" ? "+" : ""}${fk(kg)}<small> kg</small></b><span>${n} rep${foS(n)}</span></p>`).join("")}</div><p class="small">En gardant 2 reps en réserve${ex.load === "hal" ? ", par haltère" : ex.load === "lest" ? ", en plus de ton poids" : ""}.</p></section>`;
}
/* À la fin d'une séance : ce qui change la prochaine fois. Ce qui ne change pas tient en une ligne */
function foApresHtml(x, c, neuf){
  const A = foApres(x, c), L = A.L.filter(z => z.d), R = A.L.filter(z => !z.d && z.loin), n = A.L.length - L.length, quand = DAYN[pd(A.d).getDay()].toLowerCase(); if (!A.L.length) return "";
  if (A.dech) return `<section class="fc-p"><h3>La prochaine fois, ${quand}</h3><p>Semaine de décharge : moitié des séries, charges −10 %. Tu arrives frais, et tout repart la semaine d'après.</p></section>`;
  return `<section class="fc-p"><h3>La prochaine fois, ${quand}</h3>${L.length ? `<div class="fc-n">${L.map(z => `<div><span>${esc(z.n)}</span><b>${fk(z.de)} → ${fk(z.a)} kg</b></div>`).join("")}</div>` : ""}
    <p>${L.length ? n ? `${n > 1 ? `Les ${n} autres gardent leur charge` : "L'autre garde sa charge"}${R.length ? " : tu montes d'abord en reps" : ""}.` : "" : `Mêmes charges partout${R.length ? " : tu montes d'abord en reps" : ", le temps de confirmer"}.`}</p>
    ${neuf ? `<p class="fo-aj"><b>${esc(neuf.n)}</b> : ${esc(neuf.y.replace(/^[^:]+ : /, ""))} <button class="linkbtn" data-act="fo-no" data-k="${esc(neuf.k || "")}">Annuler</button></p>` : ""}</section>`;
}
/* La même chose en une phrase, sur l'écran de fin */
function foApresDit(x, c){
  const A = foApres(x, c), U = A.L.filter(z => z.d > 0).sort((a, b) => b.d / (b.de || 1) - a.d / (a.de || 1)); if (A.dech) return "La prochaine fois, c'est la décharge : moitié des séries."; if (!U.length) return "";
  const n = U.slice(0, 2).map(z => `${z.n.toLowerCase()} à ${fk(z.a)} kg`), r = U.length - n.length; return `La prochaine fois, tu montes : ${r ? `${n.join(", ")} et ${r} autre${foS(r)}` : ygEt(n)}.`;
}
/* Tout ce que Tako a changé au programme cette semaine (« Ta semaine ») */
function foSemaine(mon){
  const fin = addDays(mon, 6), L = Object.entries(P().fo || {}).filter(([, a]) => !a.fini && a.d <= fin && a.f >= mon).map(([k, a]) => ({n:a.n, v:foCap(foAjDit(a)), k})), y = P().dechY; if (y && y.at >= mon && y.at <= addDays(fin, 1)) L.unshift({n:"Décharge", v:y.t}); return L;
}
function foClick(b){
  const {k, v} = b.dataset, a = b.dataset.act;
  if (a === "fo-no") { if (!foRetour(k, true)) return true; persist(); if ($("#scrim")) closeSheet(true); render(); toast("Remis comme avant."); }
  else if (a === "fo-go") { const s = sessions("salle").find(z => z.ex.some(e => e.k === k)), ex = s?.ex.find(e => e.k === k); if (!ex) return true; const q = foSuivant(ex, s), n = foPose4({...ex}, s, q, ""); if (!n) return true; persist(); render(); toast(`${foCap(n.c)}.`, "Annuler", () => { foRetour(k, true); persist(); render(); }); }
  else if (a === "fo-dech") { const p = P(), d = blockStart(today()), was = [p.dech, p.dechY]; p.dech = {...(p.dech || {}), [d]:+v}; p.dechY = null; p.dechVu = mondayOf(today()); state.draft = {}; persist(); render(); toast(+v === blockWeek(today()) ? "Décharge cette semaine." : `La décharge attend la semaine ${v}.`, "Annuler", () => { [p.dech, p.dechY] = was; state.draft = {}; persist(); render(); }); }
  else if (a === "fo-dur") { const s = S(v) || sessions("salle").find(z => z.ex.some(e => e.k === k)), i = s ? s.ex.findIndex(e => e.k === k) : -1, n = i >= 0 && foDurN(s.ex[i]); if (!n) return true; const old = s.ex[i]; s.ex[i] = {...exFromCat(n.id), ss:old.ss}; state.draft = {}; persist(); render(); toast(`${old.n} remplacé par ${n.n.toLowerCase()}.`, "Annuler", () => { const j = s.ex.findIndex(e => e.k === n.id); if (j >= 0) s.ex[j] = old; state.draft = {}; persist(); render(); }); }
  else return false;
  return true;
}
