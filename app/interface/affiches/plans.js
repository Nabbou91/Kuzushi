/* Tako · interface/affiches/plans.js
   Poser l'affiche dans la page et la faire vivre : le mot, la place, le mouvement, le passage d'une page à l'autre.
   ============================== L'AUTRE DIMENSION (5.0, moteur refait en 5.1) ==============================
   « Tu peux visuellement faire passer à une autre dimension ? Vraiment mieux », puis « il faut un ratio entre les couleurs, la place que prennent
   les fonds et la lisibilité des infos, sans être bombardé visuellement », et devant trois dosages : « Équilibre c'est parfait ». En 5.1 :
   « fait passer le moteur graphique visuel etc à un niveau encore bien mieux ».

   Chaque page s'ouvre sur une affiche en relief, avec un mot géant devant (ou derrière la tête). Sous le doigt, la caméra tourne autour du visage et
   la lumière suit ; les mèches traînent derrière, il respire. L'arrivée est forte et se calme en deux secondes ; quand on ne touche plus à rien,
   tout se pose, et le téléphone se repose. D'un onglet à l'autre, une affiche se dissout dans la suivante.

   La recette Équilibre, à ne pas forcer sans le lui demander : l'image sur la moitié haute (PL_AR), les infos dessous, sur la lumière floue et
   sombre de la scène (ambiance.js), sans boîte ; un mouvement retenu ; et l'image se dissout en haut comme en bas, jamais un bord net.

     le mot     un vrai titre de la page (.mot) : net, lu par VoiceOver, posé au bas de l'image par plCadre ; derrière une tête, la scène le dessine ;
     la toile   une seule pour toute l'app. Elle passe d'une page à l'autre ; celle qui s'en va emporte une photo (plFige, mouvements.js) ;
     le repli   les deux plans, en images, posés au même endroit : visibles tout de suite, avant la toile, ou à sa place si le téléphone la refuse.
   Le dessin lui-même : scene.js. Quelle affiche, sur quelle page : heros.js. Les images et leurs cartes : le paquet (kuzushi-fiches, anime/). */
"use strict";
/* la part de l'écran que prend l'image. 6.4, la grille : sur toutes les pages où l'on lit et où l'on touche, le mot finit à la même hauteur et a presque
   la même taille ; d'un onglet à l'autre rien ne saute, et ce qu'on vient chercher commence toujours au même endroit. Les moments qu'on regarde de
   loin (le chrono, la fin, le repos, la première ouverture) gardent leur grande image. */
const PL_G = .46, PL_AR = {jour:PL_G, repos:.56, seances:PL_G, chrono:.655, jeu:PL_G, ecole:PL_G, nutrition:PL_G, progres:PL_G, profil:PL_G, fin:.57, seance:PL_G, etat:PL_G, debut:.62};
const MOT_G = 78, MOT_2 = 62; /* la taille du mot : sur une ligne, sur deux */
/* cam : la caméra, et sa vitesse ; tr : ce qui traîne derrière elle ; inc : ce que le doigt demande ; elan : l'arrivée, de 1 à 0 ; amp : la vie, 0 au repos ; niv : le niveau de dessin */
const PLN = {cv:null, gl:null, ko:false, v:null, inc:{x:0, y:0, tx:0, ty:0, m:0}, cam:{x:0, y:0, vx:0, vy:0}, tr:{x:0, y:0, vx:0, vy:0}, arr:9, elan:0, amp:0, vif:0, raf:0, der:0, t:0, D:0, s:0, niv:0, n:0, lent:0, ref:0, fige:false, av:null};
const PL_ARR = 1.9; /* l'arrivée dure deux secondes */
/* Du plus beau au plus sobre : la qualité du dessin (scene.js), et les pixels par point */
const plNiv = () => { const d = +window.PLGL || clamp(devicePixelRatio || 1, 1, 3); /* PLGL : un essai, sans carte graphique, dessine à cette finesse-là */ return [[3, d], [2, Math.min(d, 2.5)], [2, Math.min(d, 2)], [1, Math.min(d, 1.6)]]; };
function plGl(){
  if (PLN.gl || PLN.ko) return PLN.gl; const cv = document.createElement("canvas"); cv.className = "pl-c"; let gl = null;
  /* pas de carte graphique (un vieil ordinateur, un essai) : les images de repli suffisent, une toile calculée par le processeur ramerait */
  try { gl = scOuvre(cv, !window.PLGL); } catch (e) { console.info("Scène :", e?.message || e); } if (!gl) { PLN.ko = true; return null; }
  cv.addEventListener("webglcontextlost", e => { e.preventDefault(); PLN.gl = SC.gl = null; PLN.av = null; cancelAnimationFrame(PLN.raf); PLN.raf = 0; if (PLN.v) { PLN.v.T = null; plGlOte(); } });
  cv.addEventListener("webglcontextrestored", () => { try { PLN.gl = scInit(cv.getContext("webgl2")); } catch { PLN.ko = true; return; } if (PLN.v) plToile(); });
  PLN.cv = cv; return PLN.gl = gl; }
/* La toile se retire : les images reprennent sa place */
function plGlOte(){ const V = PLN.v; if (!V) return; V.el.classList.remove("gl"); V.fg?.classList.remove("gl"); V.mot?.classList.remove("mot-gl"); V.host.classList.remove("passe"); }

/* ---------- L'instant ----------
   Où est la caméra, d'où vient la lumière, où en est l'arrivée. La lumière part de celle de l'image (un reflet, une lune, une fenêtre), passe par le
   doigt tant qu'il est là, et fait un tour à l'arrivée : c'est elle qui montre le relief. */
function plInstant(V){
  const {x, y, w, h} = V.g, C = V.C, E = PLN.elan, n = (a, b) => { const l = Math.hypot(a, b) || 1; return [a / l, b / l]; }, f = [x + w * C.v[0], y + h * C.v[1]], m = calm() ? 0 : Math.min(1, PLN.inc.m);
  const b = n((C.li[0] - C.v[0]) * w, (C.li[1] - C.v[1]) * h), d = PLN.dx === undefined ? b : n(PLN.dx - f[0], PLN.dy + PLN.s - f[1]); let lx = b[0] * .8 * (1 - m) + d[0] * 1.1 * m, ly = b[1] * .8 * (1 - m) + d[1] * 1.1 * m;
  if (E > 0) { const a = E * 2.5, c = Math.cos(a), s = Math.sin(a); [lx, ly] = [lx * c - ly * s, lx * s + ly * c]; }
  const A = V.av; return {D:PLN.D, t:PLN.t, elan:E, vie:PLN.amp, cx:PLN.cam.x - E * .55, cy:PLN.cam.y + E * .22, lx:PLN.cam.x - PLN.tr.x, ly:PLN.cam.y - PLN.tr.y, lum:[lx, ly, .62, Math.max(m * .85, E * .95)], air:(.5 + .4 * PLN.amp + E * .2) * (V.quoi === "fin" ? 1.35 : 1), ra:V.quoi === "fin" ? 1.5 : 1, s:PLN.s, doigt:[PLN.dx ?? -999, (PLN.dy ?? -999) + PLN.s], force:m, mot:plHaut(V) ? V.mo : null, av:A ? {t:A.t, S:A.S, dy:A.dy, k:A.k} : null}; }
/* Le mot est derrière la tête : sur un téléphone seulement ; sur un écran large, il est devant, à gauche */
const plHaut = V => V.C.h && !V.pc && !!V.mot;
/* Le bord du haut, qui se dissout dès qu'on défile */
const plBords = g => { const s = PLN.s; g.ma[0] = s > 0 ? s - 1 : -9; g.ma[1] = s > 0 ? Math.min(g.fh, 30 + s * 1.6) : .001; };
function plDessine(){
  const V = PLN.v, gl = SC.gl; if (!gl || !V?.g || gl.isContextLost()) return false; plBords(V.g);
  if (!V.T) { if (!V.av) return false; scCopie(V.av, V.g, PLN.D); return true; }
  if (plHaut(V)) plMot(V); scImage(V.C, V.T, V.g, plInstant(V)); return true; }

/* ---------- Le temps ----------
   La scène vit une dizaine de secondes après une arrivée ou un geste, puis se pose en douceur et la boucle s'arrête : rien ne tourne quand on lit. */
const plReveil = (ms = 11000) => { PLN.vif = Math.max(PLN.vif, performance.now() + ms); if (!PLN.raf && PLN.v && !document.hidden) { PLN.der = 0; PLN.raf = requestAnimationFrame(plTic); } };
const plCache = () => { const V = PLN.v; return !V?.el.isConnected || !V.g || V.sc && V.sc.scrollTop > V.g.S || V.sc && document.body.matches(".run-on") || V.sc && document.getElementById("fin") || document.getElementById("scrim"); };
/* un ressort amorti : il rejoint son but sans rebondir */
const plRes = (o, but, k, dt) => { for (const a of ["x", "y"]) { const v = "v" + a, e = but[a] - o[a]; o[v] += (e * k * k - o[v] * 2 * k) * dt; o[a] += o[v] * dt; } };
function plTic(now){
  PLN.raf = 0; if (plCache() || document.hidden) { PLN.der = 0; return; } const V = PLN.v, vrai = PLN.der ? (now - PLN.der) / 1000 : .016, dt = Math.min(.05, vrai), lg = Math.min(.5, vrai), inc = PLN.inc, calme = calm(), actif = now < PLN.vif && !calme;
  PLN.der = now; PLN.t += dt * (.2 + .8 * PLN.amp); PLN.arr += lg; PLN.elan = calme ? 0 : Math.max(0, 1 - PLN.arr / PL_ARR) ** 2.6; PLN.amp += ((actif ? 1 : 0) - PLN.amp) * (1 - Math.exp(-lg * (actif ? 4 : 1.1))); if (calme) PLN.amp = 0;
  inc.m = Math.max(0, inc.m - dt * .45); const k = Math.min(1, inc.m * 2), idle = (a, b) => a * PLN.amp * (1 - k) + b * k, but = {x:idle(Math.sin(PLN.t * .40) * .42, inc.tx), y:idle(Math.sin(PLN.t * .29 + 1) * .34, inc.ty)};
  for (let i = 0; i < 2; i++) { plRes(PLN.cam, but, 5.2, dt / 2); plRes(PLN.tr, PLN.cam, 3.4, dt / 2); } if (calme) for (const o of [PLN.cam, PLN.tr]) o.x = o.y = o.vx = o.vy = 0; inc.x = PLN.cam.x; inc.y = PLN.cam.y;
  if (V.av) { if (V.T) V.av.k += lg / .8; if (V.av.k >= 1) { V.av = null; plPasse(V); } }
  const gl = V.el.classList.contains("gl") && plDessine(); if (!gl) plRepli(); plMotGlisse(V);
  if (gl && V.T) plMesure(vrai);
  if (actif || V.av || PLN.amp > .004 || PLN.elan > .002 || Math.abs(PLN.cam.vx) + Math.abs(PLN.cam.vy) > .004) PLN.raf = requestAnimationFrame(plTic); else PLN.der = 0; }
/* Un téléphone qui peine descend d'un niveau, jusqu'aux images seules. S'il est bridé (l'économie d'énergie limite à trente images par seconde), descendre n'y change rien : on remonte, et on n'y touche plus */
function plMesure(dt){
  if (dt > .25 || dt < .004) return; PLN.lent = PLN.n++ ? PLN.lent * .93 + dt * .07 : dt; if (PLN.n < 30 || PLN.fige && PLN.lent < .05) return; const L = plNiv();
  if (PLN.ref && PLN.lent > PLN.ref * .88 && PLN.ref < .038) { PLN.niv = Math.max(0, PLN.niv - 1); PLN.fige = true; } else if (PLN.lent > .0235) { PLN.ref = PLN.lent; PLN.niv++; } else { PLN.ref = 0; return; }
  PLN.n = 0; if (PLN.niv >= L.length) { PLN.ko = true; plGlOte(); return; } [SC.q, PLN.D] = L[PLN.niv]; }
/* le mot glisse avec la profondeur, devant la scène ; une tête en image de repli aussi */
function plMotGlisse(V){ const c = PLN.cam; if (V.mot) V.mot.style.transform = V.mot.classList.contains("mot-gl") ? "" : `translate3d(${(c.x * 7).toFixed(2)}px,${(c.y * 5).toFixed(2)}px,0)`; if (V.fg) V.fg.style.transform = `translate3d(${(c.x * 4.8).toFixed(2)}px,${(c.y * 3.5 + PLN.s * .02).toFixed(2)}px,0) scale(${(1 + PLN.elan * .066).toFixed(4)})`; }
/* Sans la toile, les deux images glissent l'une devant l'autre : la profondeur reste, sans le relief */
function plRepli(){ const V = PLN.v, i = PLN.cam; if (!V) return; for (const [e, d, s] of [[V.a, V.b || V.fg ? -.55 : 0, .07], [V.b, .32, .02]]) if (e) e.style.transform = `translate3d(${(i.x * d * 15).toFixed(2)}px,${(i.y * d * 11 + PLN.s * s).toFixed(2)}px,0) scale(${(1 + PLN.elan * .05 * (1 + d)).toFixed(4)})`; }

/* ---------- Le mot ----------
   Il prend toute la largeur : une ligne s'il y reste assez grand, sinon deux, aucun mot coupé. */
const plMes = document.createElement("canvas").getContext("2d");
const motL = t => { plMes.font = `600 100px ${getComputedStyle(document.body).getPropertyValue("--h") || "sans-serif"}`; return plMes.measureText(t).width / 100 - .052 * Math.max(0, t.length - 1); };
function motCoupe(t, W, max = 112, min = 62, max2 = 82){
  const M = t.split(/[ \u00a0]+/), f1 = W / motL(t); if (M.length < 2 || f1 >= min) return {L:[t], f:Math.min(max, f1)}; let b = null;
  for (let i = 1; i < M.length; i++) { const L = [M.slice(0, i).join(" "), M.slice(i).join(" ")], f = Math.min(max2, ...L.map(x => W / motL(x))); if (!b || f > b.f + .5) b = {L, f}; }
  if (b.f < 40 && M.length > 2) for (let i = 1; i < M.length - 1; i++) for (let j = i + 1; j < M.length; j++) { const L = [M.slice(0, i), M.slice(i, j), M.slice(j)].map(x => x.join(" ")), f = Math.min(60, ...L.map(x => W / motL(x))); if (f > b.f + 6) b = {L, f}; }
  return b; }
/* le mot tel que la page l'a écrit (sans ses lignes) fait foi : une page redessinée le réécrit, peut-être avec un autre */
function motPose(e, W, max, min, max2){ if (!e.firstElementChild) { e.dataset.m = e.textContent.trim(); delete e.dataset.l; } const t = e.dataset.m, {L, f} = motCoupe(t, W, max, min, max2), h = L.map(x => `<span>${esc(x)}</span>`).join(" "); if (e.dataset.l !== h) { e.innerHTML = h; e.dataset.l = h; } e.style.fontSize = f.toFixed(1) + "px"; return L.length; }
/* « Tout le corps · puissance » : le mot est « Puissance », le reste se lit dessous */
function motDe(n){ const cap = x => x.charAt(0).toUpperCase() + x.slice(1), L = String(n || "").split(" · "); if (L.length < 2) return [cap(L[0]), ""]; const [a, ...r] = L, b = r.join(" · "); return a.length <= 10 || b.length > 13 ? [cap(a), cap(b)] : [cap(b), cap(a)]; }
/* En tête d'une séance : le mot, et le reste du nom devant la ligne qui suit */
const motSeance = x => motHtml(motDe(x.name)[0], "h1", motDe(x.name)[1] ? ` aria-label="${esc(x.name)}"` : ""), motReste = x => (r => r ? `<b>${esc(r)}</b> ` : "")(motDe(x.name)[1]);
const motHtml = (t, tag = "b", at = "") => `<${tag} class="mot"${at} data-m="${esc(t)}">${esc(t)}</${tag}>`;

/* Derrière une tête, le mot est dessiné par la scène, lettre pour lettre à la place du vrai (qui reste là, transparent, pour VoiceOver) */
function plMot(V){
  const m = V.mot, D = PLN.D, c0 = getComputedStyle(m), fs = parseFloat(c0.fontSize), cle = [m.dataset.l, fs, D, m.offsetWidth].join("|"); if (V.mo?.cle === cle && V.mo.gl === SC.gl) return;
  const S = [...m.querySelectorAll("span")]; if (!S.length || !m.offsetWidth) return; const pa = fs * .34, W = Math.max(...S.map(e => motL(e.textContent) * fs)) + pa * 2, H = m.offsetHeight + pa * 2, c = document.createElement("canvas"); c.width = Math.ceil(W * D); c.height = Math.ceil(H * D); const x = c.getContext("2d"); x.scale(D, D); x.font = `600 ${fs}px ${c0.fontFamily}`; x.fillStyle = getComputedStyle(document.documentElement).getPropertyValue("--iv") || "#f7f2e9"; x.shadowColor = "rgba(4,4,10,.42)"; x.shadowBlur = 22 * D; x.shadowOffsetY = 2 * D;
  for (const e of S) { const t = e.textContent, z = x.measureText("Hg"), as = z.fontBoundingBoxAscent ?? fs * .95, de = z.fontBoundingBoxDescent ?? fs * .25, by = e.offsetTop - m.offsetTop * (e.offsetParent === m ? 0 : 1) + (e.offsetHeight - as - de) / 2 + as; for (let i = 0; i < t.length; i++) x.fillText(t[i], pa + (e.offsetLeft - (e.offsetParent === m ? 0 : m.offsetLeft)) + x.measureText(t.slice(0, i + 1)).width - x.measureText(t[i]).width - .052 * fs * i, pa + by); }
  const g = V.g; V.mo = {t:scMot(c), cle, gl:SC.gl, x:g.mx - pa, y:g.my - pa, w:c.width / D, h:c.height / D}; }

/* ---------- La poser ----------
   Dans la page, pour défiler avec elle. host : où elle vit ; mot : le titre ; quoi : la clé de PL_AR ; sc : ce qui défile (rien pour un écran fixe). */
function plMonte(host, k, o){
  const C = ANI.m.plans[k], V0 = PLN.v;
  /* la même page, redessinée (un bouton touché, une donnée arrivée) : la même affiche y revient sans s'éteindre, et un passage en cours continue */
  if (V0 && V0.k === k && V0.C === C /* un paquet neuf vient d'arriver : on la repose */ && V0.host === host && (host.contains(V0.el) || !V0.el.isConnected)) {
    if (!host.contains(V0.el)) { V0.el.classList.add("suit"); host.append(V0.el); if (V0.fg) host.append(V0.fg); } if (V0.mot !== o.mot) V0.mot?.classList.remove("mot-gl"); Object.assign(V0, o);
    if (V0.el.classList.contains("gl")) { if (!V0.av) plPasse(V0); else if (plHaut(V0)) V0.mot.classList.add("mot-gl"); } plCadre(); return plReveil(1500); }
  plOte(!!V0 && V0.host !== host && V0.host.contains(V0.el)); const reste = [...host.children].filter(e => e.matches(".pl,.pl-f")); reste.forEach(e => e.remove()); o.mot?.classList.remove("mot-gl"); /* la photo laissée sous une fin de séance */
  const el = document.createElement("div"); el.className = reste.length ? "pl suit" : "pl"; el.dataset.k = k; el.setAttribute("aria-hidden", "true");
  el.innerHTML = `<div class="pl-i"${C.f.a ? "" : ` style="background:radial-gradient(70% 46% at 52% 34%,${C.o},${C.pn[1]})"`}>${C.f.a ? aniIm(C.f.a, "pl-a") : ""}${C.nu ? `<i style="background:rgb(${C.nu.map(v => Math.round(v * 255)).join(",")})"></i>` : ""}${C.f.b && !C.h ? aniIm(C.f.b, "pl-b") : ""}<i class="pl-o"></i></div><i class="pl-v"></i>`;
  let fg = null; if (C.h && C.f.b) { fg = document.createElement("div"); fg.className = "pl-f"; fg.setAttribute("aria-hidden", "true"); fg.innerHTML = aniIm(C.f.b, "pl-b"); }
  host.append(el); if (fg) host.append(fg); const V = PLN.v = {el, fg, k, C, host, a:el.querySelector(".pl-a"), b:el.querySelector(".pl-b"), T:null, av:null, ...o}, doux = calm() || o.doux; PLN.arr = doux ? 9 : 0; PLN.elan = doux ? 0 : 1; PLN.s = 0;
  /* d'un onglet à l'autre, la toile est déjà là : elle montre encore l'affiche d'avant, qui se dissoudra dans la nouvelle */
  const A = PLN.av; PLN.av = null; if (A && SC.gl && !PLN.ko && o.sc && !calm() && NAV.last === "tab" && performance.now() - A.at < 500) { V.av = {t:A.t, S:A.S, dy:A.dy, k:0}; PLN.arr = -.12; PLN.elan = 0; }
  plCadre(); if (V.av) { el.querySelector(".pl-i").after(PLN.cv); el.classList.add("gl", "suit"); host.classList.add("passe"); if (plHaut(V)) { fg?.classList.add("gl"); V.mot.classList.add("mot-gl"); } plDessine(); setTimeout(() => { if (PLN.v === V && V.av && !V.T) { V.av = null; plGlOte(); } }, 1400); }
  plReveil(13000); plToile(); }
/* La toile est à l'image : les images de repli se cachent, le mot passe dans la scène s'il est derrière une tête */
function plPasse(V){ V.host.classList.remove("passe"); V.fg?.classList.add("gl"); V.mot?.classList.toggle("mot-gl", !!plHaut(V)); }
/* garde : la page reste un instant à l'écran (une fin de séance la recouvre, ou s'efface) : elle garde une photo de son affiche, et son mot ne bouge pas */
function plOte(garde){ const V = PLN.v; if (garde && V) { plFige(V.host); PLN.av = null; } PLN.v = null; cancelAnimationFrame(PLN.raf); PLN.raf = 0; if (!V) return; V.host.classList.remove("passe"); if (garde) return; if (V.host.contains(V.el)) V.el.remove(); if (V.fg && V.host.contains(V.fg)) V.fg.remove(); if (V.mot && V.host.contains(V.mot)) { /* un mot parti avec sa page garde sa place : elle sauterait vers le haut en s'effaçant */ V.mot.classList.remove("mot-gl"); V.mot.style.transform = V.mot.style.marginTop = V.mot.style.marginBottom = ""; } }
/* La toile prend le relais des images une fois la page arrivée : charger une affiche dans la carte graphique prend quelques centièmes de seconde */
async function plToile(){
  const V = PLN.v, F = V?.C.f; if (!V || PLN.ko || !F.d) return; const L = ["a", "b", "d"].filter(z => F[z]); try { if (!(await Promise.all(L.map(z => ambIm(F[z])))).every(Boolean)) return; } catch { return; }
  if (!V.av) await new Promise(r => setTimeout(r, calm() ? 0 : 240)); const la = () => PLN.v === V && V.el.isConnected; if (!la() || !plGl()) return; if (!PLN.D) [SC.q, PLN.D] = plNiv()[0];
  try { for (let i = 0; i < 160 && !scPrets(V.C, plHaut(V)); i++) { await new Promise(r => setTimeout(r, 25)); if (!la() || !SC.gl) return; }
    const im = {}; for (const z of L) im[z] = ANI.k[F[z]]; const T = scCharge(V.k, V.C, im); if (!la()) return; V.T = T; if (!V.av) V.el.querySelector(".pl-i").after(PLN.cv); if (!plDessine()) return; } catch (e) { console.info("Scène :", String(e?.message || e).slice(0, 300)); PLN.ko = true; plGlOte(); return; }
  if (V.av) { PLN.arr = -.06; plReveil(); return; } void PLN.cv.offsetWidth; V.el.classList.add("gl"); plPasse(V); PLN.arr = Math.min(PLN.arr, .35); plReveil(); }
/* La photo que la page emporte en partant ; et, pour la suivante, ce que la toile montrait */
function plFige(p){ const V = PLN.v, c = p?.querySelector(".pl-c"); if (!c) return; try { const ici = V?.el.contains(c) && !!V.T; if (ici && plDessine()) { const a = scPhoto(); PLN.av = V.sc ? {t:a.t, S:V.g.S, dy:PLN.s, at:performance.now()} : null; plDessine(); } const n = document.createElement("canvas"), k = Math.min(1, 1.6 / (PLN.D || 1)); n.width = Math.round(c.width * k); n.height = Math.round(c.height * k); n.className = "pl-c"; n.getContext("2d").drawImage(c, 0, 0, n.width, n.height); c.replaceWith(n); if (PLN.av) PLN.av.at = performance.now(); } catch { c.remove(); p.querySelector(".pl")?.classList.remove("gl"); } }
/* Où tout se met. Des écarts, jamais des places : la page peut être en train de glisser (oePlace) */
const plH = () => { const s = scroller(); return s === document.scrollingElement ? innerHeight : s.clientHeight || innerHeight; };
function plCadre(){
  const V = PLN.v; if (!V?.el.isConnected) return; const {el, C, host, mot, sc} = V, W = sc ? sc.clientWidth : host.clientWidth, H = V.H = sc ? plH() : host.clientHeight, pc = V.pc = W >= 700, px = v => v.toFixed(1) + "px"; if (!W || !H) return; let ar = PL_AR[V.quoi] || .53; if (pc) ar = Math.min(ar, .62);
  /* le mot d'abord : sa taille, puis sa place, au bas de l'image. Ce qui le précède (la date, une fenêtre ouverte) peut la repousser, jamais la recouvrir */
  const nuit = !sc || oeSombre(), sous = nuit ? 0 : 46; /* le jour, ce qui suit attend que l'image soit finie : du texte foncé dessus ne se lirait pas */
  let bas = ar * H - (sous && !pc ? 34 : 0), mt = null, my = 0, mx = 0, mr = 9999; if (mot) { mot.style.transform = ""; motPose(mot, Math.min(W - 32, sc ? 1e3 : mot.parentNode.clientWidth - 6, pc ? 760 : 520), V.max || (pc ? 148 : sc && PL_AR[V.quoi] === PL_G ? MOT_G : 112), V.min || (pc ? 88 : 56), pc ? 116 : sc && PL_AR[V.quoi] === PL_G ? MOT_2 : 82); mot.style.marginTop = "0px"; const y = sc ? oePlace(mot).y : mot.getBoundingClientRect().top - host.getBoundingClientRect().top + host.scrollTop, h = mot.offsetHeight, haut = C.h && !pc, m = haut ? Math.max(0, (V.fin ? 24 : 58) - y) : Math.max(V.air ?? 96, bas + 8 - h - y); mot.style.marginTop = px(m); /* un mot derrière la tête : il est en haut, et sa place en bas reste vide */ mot.style.marginBottom = haut ? px(Math.max(0, bas + 8 - y - m - h) + sous) : sous ? px(sous) : ""; bas = Math.max(bas, y + m + h - 8); mt = [y + m, y + m + h, haut ? bas - 70 : bas]; my = y + m; mx = sc ? oePlace(mot).x : mot.getBoundingClientRect().left - host.getBoundingClientRect().left; mr = mx + Math.max(0, ...[...mot.querySelectorAll("span")].map(e => e.offsetLeft + e.offsetWidth - (e.offsetParent === mot ? 0 : mot.offsetLeft))); }
  const S = Math.round(bas + (nuit ? 92 : 78)), r = C.r, g = sc ? host.offsetLeft : 0; let w, x, y, fe = 0;
  if (!pc) { w = Math.max(W + 24, (S + 10) / r); x = (W - w) / 2; y = -8; /* le mot ne tombe jamais sur un visage : l'image monte ce qu'il faut */ if (mot && sc && !C.h) y -= clamp(C.fy * w * r - 8 + W * .18 - my, 0, Math.max(0, w * r - S - 8)); } else { w = clamp(W * .66, Math.min(W + 24, S / r), Math.max(1040, S / r)); x = W - w + 12; y = -clamp(C.fy * w * r - S * .38, 8, Math.max(8, w * r - S)); fe = x > 1 ? .34 : 0; }
  const h = w * r; V.g = {fh:nuit ? 150 : 84, pcx:pc && sc ? scroller().offsetLeft : 0, W, S, x, y, w, h, m0:nuit ? bas - 26 : bas + 2, m1:nuit ? S : bas + 50, bas, fe, mx, my, mr:mr > mx ? mr : 9999, mt:mt || [-999, -999, bas]}; V.g.ma = [-9, .001, V.g.m0, V.g.m1 - V.g.m0]; const ht = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--safe-t")) || 0; V.g.hz = V.quoi === "jour" ? [W * .30, 30 + ht, 285, 92] : /^(progres|profil|etat|seance)$/.test(V.quoi) ? [70, 30 + ht, 210, 78] : null; if (el.classList.contains("gl") && V.T && !V.av) mot?.classList.toggle("mot-gl", !!plHaut(V)); V.mo = null;
  el.style.cssText = `left:${-g}px;width:${W}px;height:${S}px;--b:${px(bas)};--m0:${px(V.g.m0)}`; el.classList.toggle("large", !!fe); if (fe && !nuit) el.style.setProperty("--fd", C.pn[1]); if (sc) host.style.setProperty("--sc-b", px(bas)); V.fg?.classList.toggle("large", pc); const im = `left:${px(x)};top:${px(y)};width:${px(w)};height:${px(h)}`; for (const e of [V.a, V.b]) if (e) { const t = e.style.transform; e.style.cssText = im + (t ? `;transform:${t}` : ""); }
  el.style.setProperty("--vd", C.pn[2]);
  if (V.fg) { V.fg.style.cssText = `left:${-g}px;width:${W}px;height:${S}px;--b:${px(bas)};--m0:${px(V.g.m0)};--vd:${C.pn[2]}`; V.fg.querySelector("img").style.cssText = im; }
  if (sc) ambVerre(bas); if (el.classList.contains("gl")) plDessine(); const G = {x0:x + (sc && W < document.documentElement.clientWidth ? scroller().offsetLeft : 0), y0:y, w, h, W:sc ? document.documentElement.clientWidth : W, y1:bas + 30}; sc ? ambPose(G) : ambFin(host, V.k, G); }

/* ---------- Le doigt ---------- */
for (const e of ["pointermove", "touchmove"]) addEventListener(e, z => { const V = PLN.v; if (!V || calm()) return; const p = z.touches?.[0] || z, i = PLN.inc; i.tx = clamp((p.clientX / innerWidth - .5) * -2, -1, 1); i.ty = clamp((p.clientY / innerHeight - .5) * -2, -1, 1); i.m = 1.5; PLG.tient = false; PLN.dx = p.clientX - (V.g?.pcx || 0); PLN.dy = p.clientY; plReveil(); }, {passive:true});
ecoute(window, "pointerdown", () => { if (PLN.v && !calm()) plReveil(); }, {passive:true});
/* Le téléphone qu'on penche : en option (Profil › Fond d'écran), parce que l'iPhone redemande sa permission à chaque ouverture. Le repos suit la main,
   lentement : tenir le téléphone autrement ne décale pas la scène pour toujours ; et un tremblement ne réveille rien. */
const PLG = {on:false, b:0, g:0, n:0, x:0, y:0};
const plPeutPencher = () => typeof DeviceOrientationEvent !== "undefined" && navigator.maxTouchPoints > 0;
function plPenche(e){
  if (e.beta === null || e.gamma === null || !P().gyro || !PLN.v || calm()) return; const a = screen.orientation?.angle ?? window.orientation ?? 0, [b, g] = a === 90 ? [-e.gamma, e.beta] : a === 270 || a === -90 ? [e.gamma, -e.beta] : [e.beta, e.gamma];
  if (!PLG.n++ || Math.abs(b - PLG.b) > 60 || Math.abs(g - PLG.g) > 60) { PLG.b = b; PLG.g = g; } PLG.b += (b - PLG.b) * .008; PLG.g += (g - PLG.g) * .008;
  const x = clamp((PLG.g - g) / 15, -1, 1), y = clamp((PLG.b - b) / 15, -1, 1), i = PLN.inc; if (i.m > .25 && !PLG.tient) return; /* le doigt d'abord */
  PLG.tient = true; i.tx = x; i.ty = y; if (Math.hypot(x - PLG.x, y - PLG.y) < .05) { if (PLN.raf) i.m = Math.max(i.m, .55); return; } PLG.x = x; PLG.y = y; i.m = .55; PLN.dx = undefined; plReveil(4000); }
async function plGyro(){ if (PLG.on || !plPeutPencher()) return PLG.on; const D = DeviceOrientationEvent; try { if (typeof D.requestPermission === "function" && await D.requestPermission() !== "granted") return false; } catch { return false; } PLG.on = true; addEventListener("deviceorientation", plPenche); return true; }
ecoute(window, "load", () => { if (!P().gyro || !plPeutPencher()) return; if (typeof DeviceOrientationEvent.requestPermission !== "function") plGyro(); else document.addEventListener("click", () => plGyro(), {once:true, capture:true}); /* l'iPhone n'accepte la question que pendant un toucher */ });
ecoute(window, "DOMContentLoaded", () => $("#scroller")?.addEventListener("scroll", () => { const V = PLN.v; if (!V?.sc || !V.g) return; const b = V.sc.scrollTop, y = clamp(b, 0, V.g.S); if (b < 0 || V.tire) { V.tire = b < 0; for (const e of [V.el, V.fg]) if (e) e.style.transform = b < 0 ? `translateY(${b}px) scale(${(1 - b / V.g.S).toFixed(4)})` : ""; } if (y === PLN.s) return; PLN.s = y; for (const e of [V.el, V.fg]) if (e) { e.style.setProperty("--pls", y + "px"); e.style.setProperty("--plh", (y ? Math.min(V.g.fh, 30 + y * 1.6) : 0) + "px"); } if (V.el.classList.contains("gl")) plDessine(); plReveil(2500); }, {passive:true}));
ecoute(document, "visibilitychange", () => { if (!document.hidden && PLN.v) plReveil(5000); });
ecoute(window, "resize", () => { clearTimeout(PLN.rz); PLN.rz = setTimeout(plCadre, 120); }); quand("pret", () => document.fonts?.ready.then(() => { plCadre(); }));
