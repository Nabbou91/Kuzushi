/* fabrique.js : la silhouette de Tako (corps.js), à partir des tracés de react-native-body-highlighter (licence MIT, © 2022 ELABBASSI Hicham).
     npm pack react-native-body-highlighter@3.2.0 && tar xzf react-native-body-highlighter-3.2.0.tgz      (dans un dossier vide, ailleurs)
     node outils/corps/fabrique.js <ce dossier>/package      réécrit le bloc « SILHOUETTE » de app/interface/corps-traces.js
   Chaque muscle de Tako réunit un ou plusieurs tracés (GR) ; les points se rangent sur des nombres entiers (un point vaut un cinquième de pixel à l'écran).
   z : où sont les articulations, lues sur le dessin (le milieu du genou, de la cheville…), pour noter une douleur du doigt. */
const fs = require('fs'), vm = require('vm'), path = require('path'), D = path.resolve(process.argv[2] || '.') + '/dist/assets/', OUT = path.resolve(__dirname, '../../app/interface/corps-traces.js');
const lit = f => { const c = {exports:{}}; vm.runInNewContext(fs.readFileSync(D + f + '.js', 'utf8'), {exports:c.exports, module:c, Object}, {timeout:3000}); return Object.values(c.exports).find(Array.isArray); }; /* on n'en prend que des tableaux de tracés */
const GR = {chest:'pecs', biceps:'biceps', forearm:'biceps', triceps:'triceps', neck:'cou', trapezius:'cou', deltoids:'epaules', adductors:'adduct', quadriceps:'cuisses', 'upper-back':'dos', 'lower-back':'dos', gluteal:'fessiers', hamstring:'ischios', abs:'tronc', obliques:'tronc', calves:'mollets', tibialis:'mollets'}; /* tronc et mollets ne servent qu'aux vignettes des exercices */
/* un tracé, en absolu */
const NB = '[\\s,]*(-?(?:\\d+\\.\\d*|\\.\\d+|\\d+))', ARC = new RegExp(NB + NB + NB + '[\\s,]*([01])[\\s,]*([01])' + NB + NB, 'g'); /* dans un arc, les deux drapeaux se collent parfois au nombre suivant : « 0 01.5 » */
function absolu(d){ d = d.replace(/([aA])([^a-zA-Z]+)/g, (m, c, r) => c + r.replace(ARC, ' $1 $2 $3 $4 $5 $6 $7 ')); const T = d.match(/[a-zA-Z]|-?(?:\d+\.\d*|\.\d+|\d+)(?:e-?\d+)?/g), O = []; let i = 0, c = '', x = 0, y = 0, sx = 0, sy = 0, px = 0, py = 0, l = ''; const n = () => +T[i++];
  while (i < T.length) { if (/[a-zA-Z]/.test(T[i])) c = T[i++]; const r = c === c.toLowerCase(), C = c.toUpperCase(), X = () => n() + (r ? x : 0), Y = () => n() + (r ? y : 0);
    if (C === 'Z') { O.push(['Z']); x = sx; y = sy; l = 'Z'; continue; }
    if (C === 'M') { const a = X(), b = Y(); O.push(['M', a, b]); x = sx = a; y = sy = b; c = r ? 'l' : 'L'; }
    else if (C === 'L') { const a = X(), b = Y(); O.push(['L', a, b]); x = a; y = b; } else if (C === 'H') { x = X(); O.push(['L', x, y]); } else if (C === 'V') { y = Y(); O.push(['L', x, y]); }
    else if (C === 'C') { const p = [X(), Y(), X(), Y(), X(), Y()]; O.push(['C', ...p]); px = p[2]; py = p[3]; x = p[4]; y = p[5]; } else if (C === 'S') { const a = l === 'C' ? [2 * x - px, 2 * y - py] : [x, y], p = [X(), Y(), X(), Y()]; O.push(['C', ...a, ...p]); px = p[0]; py = p[1]; x = p[2]; y = p[3]; }
    else if (C === 'Q') { const p = [X(), Y(), X(), Y()]; O.push(['Q', ...p]); px = p[0]; py = p[1]; x = p[2]; y = p[3]; } else if (C === 'T') { const a = l === 'Q' ? [2 * x - px, 2 * y - py] : [x, y], p = [X(), Y()]; O.push(['Q', ...a, ...p]); [px, py] = a; [x, y] = p; }
    else if (C === 'A') { const a = [n(), n(), n(), n(), n()], p = [X(), Y()]; O.push(['L', ...p]); [x, y] = p; } else throw new Error('commande ' + c);
    l = C === 'S' ? 'C' : C === 'T' ? 'Q' : C; }
  return O; }
/* le même, en entiers et en écarts : rien ne dérive, chaque point reste à sa place */
function court(A, dx, dy){ let x = 0, y = 0, sx = 0, sy = 0, o = '', c = ''; const q = v => (v < 0 ? '' : ' ') + v;
  for (const [k, ...p] of A) { if (k === 'Z') { o += 'z'; x = sx; y = sy; c = 'z'; continue; } const P = p.map((v, i) => Math.round(v + (i % 2 ? dy : dx))), e = P.map((v, i) => v - (i % 2 ? y : x)), m = k.toLowerCase(); const s = e.map(q).join('').trimStart(); if (k === 'M') { o += 'M' + P.map(q).join('').trimStart(); c = ''; } else { o += (m === c ? (s[0] === '-' ? '' : ' ') : m) + s; c = m; } x = P[P.length - 2]; y = P[P.length - 1]; if (k === 'M') { sx = x; sy = y; } }
  return o; }
/* la boîte d'un tracé, d'après ses points d'arrivée */
const boite = L => { const X = [], Y = []; L.forEach(A => A.forEach(([k, ...p]) => { if (p.length) { X.push(p[p.length - 2]); Y.push(p[p.length - 1]); } })); return [Math.min(...X), Math.min(...Y), Math.max(...X), Math.max(...Y)]; };
const mil = b => [(b[0] + b[2]) / 2, (b[1] + b[3]) / 2];
function vue(f){
  const L = lit(f), S = {}; L.forEach(z => { const p = z.path || {}; S[z.slug] ||= {}; for (const c of ['common', 'left', 'right']) if (p[c]) (S[z.slug][c] ||= []).push(...p[c].map(absolu)); });
  const tout = Object.values(S).flatMap(s => Object.values(s).flat()), [x0, y0, x1, y1] = boite(tout), m = 10, dx = m - x0, dy = m - y0, G = {}; for (const [k, s] of Object.entries(S)) { const g = /^(head|hair)$/.test(k) ? 'tete' : GR[k] || 'reste'; (G[g] ||= []).push(...Object.values(s).flat()); }
  const o = {w:Math.round(x1 - x0 + 2 * m), h:Math.round(y1 - y0 + 2 * m), g:Object.fromEntries(Object.entries(G).map(([k, A]) => [k, A.map(a => court(a, dx, dy)).join('')]))};
  /* les articulations : [à gauche du dessin, à droite du dessin] ; au milieu, un seul point */
  const cote = (k, h) => { const A = Object.values(S[k] || {}).flat().map(a => [a, mil(boite([a]))]), cx = (x0 + x1) / 2, t = [A.filter(z => z[1][0] < cx), A.filter(z => z[1][0] >= cx)].map(Q => { const b = boite(Q.map(z => z[0])); return [(b[0] + b[2]) / 2, h == null ? (b[1] + b[3]) / 2 : b[1] + (b[3] - b[1]) * h]; }); return t; }, r = p => [Math.round(p[0] + dx), Math.round(p[1] + dy)], un = (k, h) => { const [a, b] = cote(k, h); return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; }, entre = (A, B, t = .5) => A.map((a, i) => [a[0] * (1 - t) + B[i][0] * t, a[1] * (1 - t) + B[i][1] * t]);
  const av = cote('forearm'), bras = cote('triceps'), Z = {cou:[un('neck')], epaule:cote('deltoids'), coude:entre(cote('triceps', 1), cote('forearm', 0)), main:cote('hands', .3)};
  if (S.knees) Object.assign(Z, {cotes:cote('obliques', .4), hanche:cote('adductors', .12), genou:cote('knees', .4), cheville:cote('ankles')}); else Object.assign(Z, {dos:[un('lower-back')], hanche:cote('gluteal', .3), genou:entre(cote('hamstring', 1), cote('calves', 0)), cheville:S.ankles ? cote('ankles', .6) : cote('feet', .1)});
  o.z = Object.fromEntries(Object.entries(Z).map(([k, P]) => [k, P.map(r)])); return o; }
const C = {h:{f:vue('bodyFront'), d:vue('bodyBack')}, f:{f:vue('bodyFemaleFront'), d:vue('bodyFemaleBack')}}, js = 'const CORPS = ' + JSON.stringify(C).replace(/"(\w+)":/g, '$1:') + ';', B = '/* SILHOUETTE : écrite par outils/corps/fabrique.js, ne pas la modifier à la main */\n', src = fs.existsSync(OUT) ? fs.readFileSync(OUT, 'utf8') : B, i = src.indexOf(B); if (i < 0) throw new Error('le bloc SILHOUETTE manque dans corps.js');
const j = src.indexOf('\n', i + B.length); fs.writeFileSync(OUT, src.slice(0, i + B.length) + js + (j < 0 ? '\n' : src.slice(j))); console.log((js.length / 1024).toFixed(1), 'Ko ;', ...Object.entries(C).flatMap(([s, v]) => Object.entries(v).map(([k, o]) => `${s}${k} ${o.w}×${o.h}`)));
