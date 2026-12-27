/* ============================== L'ANIMÉ (4.3) ==============================
   « Je suis plutôt dans le style animé japonais », « des animés qui existent », « que ça ait du rapport avec les pages », puis, devant la
   maquette : « C'est la DA que je veux ! Tu peux pas l'améliorer pour que ça fasse qu'un avec l'app ? »
   Chaque page a donc son héros, et prend sa lumière : cartes, boutons, barre du bas, tout est dans ses couleurs. Et le héros touche
   l'interface : le cercle de la semaine entoure son poing, il s'assoit sur la carte de la semaine, il sort de celle du cours.

   4.4 : « fais juste en sorte que le theme hero soit par defaut et se mette sur tous les comptes de mes amis ». Les héros sont donc pour tout
   le monde, sans clé ni réglage. Ces images sont protégées : AUCUNE n'est en clair dans ce dépôt, qui est public. Le paquet en clair vit dans
   le dépôt privé des fiches (anime/, voir son LISEZMOI.md) ; ici, heros/ en est la copie chiffrée (outils/heros/chiffre.js) avec le code de la
   bibliothèque commune. L'app la lit d'elle-même, garde les images (réserve « tako-anime ») et marche ensuite sans réseau. Tant qu'elles ne
   sont pas là, Tako montre les œuvres du musée (oeuvres.js).

   Tout ce qui décrit une image (où elle se pose, où est le poing, ses couleurs, qui c'est) est dans anime/pack.json, pas ici : changer
   un héros ne demande pas de nouvelle version de l'app. Ce fichier sait seulement poser une scène.
     la scène    derrière la page, et dans la page : elle défile avec elle, sinon le cercle glisserait sur le poing ;
     le cercle   ta semaine : un segment par séance, il s'allume à mesure (rondSem, screens.js) ;
     le héros    d'un cours : découpé, il dépasse du haut de sa carte (cvImg, videos.js).
   Rien n'est posé derrière un texte qu'on étudie : une fiche ou un plan ne prend que la couleur. */
"use strict";
const ANK = "kuzushi.anime", ANC = "tako-anime";
/* m : le paquet ; u : l'adresse de chaque image une fois lue ; k : celles qu'on garde décodées ; el, fg : la scène, et ce qui passe devant ; f : une scène imposée (essais) */
const ANI = {m:null, at:0, u:{}, q:{}, k:{}, el:null, fg:null, cle:null, job:null, f:null};

/* ---------- Lire le paquet ----------
   Il vient d'Internet : on n'en garde que des nombres, des couleurs et de courts textes. */
const aniNb = (x, n) => Array.isArray(x) && x.length >= n && x.slice(0, n).every(v => Number.isFinite(v) && Math.abs(v) < 6000) ? x.slice(0, n) : null;
const aniCo = (x, n) => Array.isArray(x) && x.length >= n && x.slice(0, n).every(c => /^#[0-9a-f]{6}$/i.test(c)) ? x.slice(0, n) : null;
const aniTx = x => typeof x === "string" ? x.slice(0, 80) : "";
function aniLit(o){
  if (!o || typeof o !== "object" || !o.v) return null; const F = {}, C = {}, H = {}, nom = k => /^[a-z0-9]{1,24}$/.test(k);
  for (const [k, x] of Object.entries(o.files || {})) if (nom(k) && /^[a-f0-9]{6,40}$/.test(x?.[0]) && x[1] > 0 && x[1] < 4e6) F[k] = [x[0], x[1]];
  const qui = x => ({n:aniTx(x.n), s:aniTx(x.s), a:aniTx(x.a)});
  for (const [k, x] of Object.entries(o.scenes || {})) { const p = aniCo(x?.p, 7), i = aniNb(x?.i, 3); if (!nom(k) || !p || !F[x.f] && !F[x.g?.f]) continue;
    C[k] = {...qui(x), f:F[x.f] ? x.f : null, p, i, r:aniNb(x.r, 3), m:aniNb(x.m, 4) || [0, 60, 300, 430], b:aniNb(x.b, 2) || [0, 0], v:aniNb(x.v, 2) || [.7, .8], t:aniNb(x.t, 3), z:x.z > .1 && x.z < 6 ? +x.z : 1.4, o:aniNb(x.o, 2) || [50, 40], j:!!x.j,
      c:(Array.isArray(x.c) ? x.c : []).filter(z => aniCo(z, 1) && Number.isFinite(z[1])).slice(0, 6).map(z => [z[0], z[1]]), h:(Array.isArray(x.h) ? x.h : []).filter(z => aniNb(z, 4) && aniCo([z[4]], 1) && z[5] >= 0 && z[5] <= 1).slice(0, 4), g:x.g && F[x.g.f] && aniNb(x.g.i, 3) ? {f:x.g.f, i:aniNb(x.g.i, 3), o:+x.g.o || 0} : null}; }
  for (const [k, x] of Object.entries(o.heros || {})) { const c = aniCo(x?.c, 3), p = aniCo(x?.p, 7), q = aniCo(x?.q, 7); if (nom(k) && F[x.f] && c && p && q) H[k] = {...qui(x), f:x.f, c, p, q, k:aniNb(x.k, 3) || [88, 4, -10], d:aniNb(x.d, 3) || [46, 0, -12], h:aniNb(x.h, 3) || [60, 0, 4], b:aniNb(x.b, 2) || [0, 0]}; }
  const L = (x, j) => (Array.isArray(x) ? x : []).filter(k => C[k] && C[k].j === j), D = {}, P2 = {}, T = {};
  for (const [k, x] of Object.entries(o.jour || {})) D[k] = [L(x?.[0], false), L(x?.[1], true)];
  for (const [k, x] of Object.entries(o.pages || {})) P2[k] = [L([x?.[0]], false)[0] || null, L([x?.[1]], true)[0] || null];
  for (const [k, x] of Object.entries(o.tours || {})) T[k] = [L(x?.[0], false), L(x?.[1], true)];
  /* de quoi tenir debout : une scène au moins par thème pour chaque sorte de séance et pour chaque onglet, et un héros */
  if (["dur", "souple", "salle", "cardio", "mobilite", "repos", "comp"].some(k => !D[k]?.[0].length || !D[k]?.[1].length) || ["seances", "ecole", "jeu", "nutrition", "progres", "profil", "fin"].some(k => !P2[k]?.[0] || !P2[k]?.[1]) || !Object.keys(H).length) return null;
  return {v:String(o.v).slice(0, 24), files:F, scenes:C, heros:H, jour:D, pages:P2, tours:T};
}
/* Le paquet gardé sur l'appareil : lu tout de suite, pour que la première page ait déjà ses couleurs */
(function(){ try { const z = JSON.parse(localStorage.getItem(ANK) || "null"); if (z) { ANI.at = z.av === VERSION ? +z.at || 0 : 0; /* une nouvelle version de l'app va voir tout de suite */ ANI.iv = z.iv; ANI.m = aniLit(z.m); } } catch {} })();
const aniOn = () => !!ANI.m; /* il est là : les héros sont sur les cours, et plus aucune œuvre du musée ne se montre */
const aniVu = () => !!ANI.m && !state.onb && bgPrefs().id === "oeuvres"; /* et les pages le portent (« Uni » ou un fond choisi le remplacent) */

/* ---------- Les images ----------
   Une adresse locale par image, demandée à la réserve la première fois. Celles qui n'ont pas encore la leur attendent dans la page. */
const aniCleF = f => `anime/${f}-${ANI.m.files[f][0]}`;
function aniUrl(f){ if (ANI.u[f]) return ANI.u[f]; if (!ANI.m?.files[f]) return "";
  ANI.q[f] ||= (async () => { try { const r = await (await caches.open(ANC)).match(aniCleF(f)); if (!r) { ANI.trou = true; if (Date.now() - (ANI.tr || 0) > 6e4) { ANI.tr = Date.now(); setTimeout(aniSuite, 600); } return; } /* le téléphone a vidé la réserve : on la reprend, une fois par minute au plus */ ANI.u[f] = URL.createObjectURL(await r.blob()); document.querySelectorAll(`img[data-ai="${f}"]:not([src])`).forEach(i => { i.src = ANI.u[f]; }); } catch {} finally { delete ANI.q[f]; } })();
  return ""; }
const aniIm = (f, cl = "") => { const u = aniUrl(f); return `<img class="${cl}" data-ai="${esc(f)}"${u ? ` src="${u}"` : ""} alt="" decoding="${cl ? "sync" : "async"}" draggable="false">`; }; /* un héros de carte est réécrit à chaque dessin de la page : décodé tout de suite, il ne clignote pas */
/* Les onglets d'à côté, lus et décodés dès que l'app est tranquille : leur héros arrive avec la page, pas un instant après */
function aniAvance(){ if (!aniVu() || document.hidden) return; const n = aniT(), S = [aniJour(), ...["seances", "jeu", "ecole", "nutrition", "progres"].map(g => aniPg(g, n))].map(k => ANI.m.scenes[k]);
  for (const f of new Set([...S.flatMap(c => [c?.f, c?.g?.f]), ...VIDEOS.slice(0, 6).map(v => ANI.m.heros[P().hro?.[v.id]]?.f)])) if (f && !ANI.k[f]) { aniUrl(f); Promise.resolve(ANI.q[f]).then(() => { if (!ANI.u[f] || ANI.k[f]) return; const i = ANI.k[f] = new Image(); i.src = ANI.u[f]; i.decode?.().then(() => setTimeout(() => ambPetit(f), 30)).catch(() => {}); }); } }

/* ---------- Les couleurs ----------
   [lumière, haut de la page, bas, carte haut, carte bas, touche haut, touche bas]. La nuit, le bouton du jour est un blanc chauffé par
   la lumière du héros ; le jour, il est de sa couleur. Les fonds de lecture « Papier » et « Noir » passent devant (leur règle est plus précise). */
function aniPal([L, haut, bg, s1, s2, t1, t2], j){ const m = (a, k, b) => `color-mix(in srgb,${a} ${k}%,${b})`;
  return `--lum:${L};--haut:${haut};--bg:${bg};--s1:${s1};--s2:${t2};--s3:${t1};--surfo:linear-gradient(180deg,${s1},${s2});--surf:linear-gradient(180deg,${m(j ? s1 : L, j ? 74 : 11, "transparent")},${m(j ? s2 : L, j ? 62 : 5, "transparent")});--touche:linear-gradient(180deg,${m(j ? t1 : L, j ? 88 : 20, "transparent")},${m(j ? t2 : L, j ? 82 : 11, "transparent")});--pile:${s1};--or:${L};--or-t:${L};--sceau:${L};--mi:${m(haut, 54, bg)};--ocre-f:${m("#e3b567", j ? 26 : 15, s1)};`
    + (j ? `--ink:${m(L, 16, "#0c0a14")};--on:#ffffff;--ink2:${m(L, 20, "#46454f")};--ink3:${m(L, 16, "#5a5964")};--plein:linear-gradient(180deg,${m(L, 90, "#fff")},${m(L, 88, "#000")});--verre:${m(s1, 78, "transparent")};--fil:${m(L, 24, "rgba(16,20,42,.12)")};--soft:${m(L, 9, "transparent")};--fant:${m(L, 9, "transparent")};--et:${m(L, 26, "rgba(16,20,42,.12)")};--line:${m(L, 26, "rgba(16,20,42,.12)")};--line2:${m(L, 44, "rgba(16,20,42,.28)")};--cta-o:inset 0 1px 0 rgba(255,255,255,.3),0 16px 32px -14px ${m(L, 70, "transparent")};--rl:var(--ink);--rn:${L};--ro:${m(L, 52, "transparent")};--rb:rgba(255,255,255,.84);--e2:0 0 0 .5px ${m(L, 22, "transparent")},0 1px 2px rgba(16,20,42,.05),0 22px 40px -26px ${m(L, 60, "rgba(16,20,42,.4)")};--gl:.5`
      : `--ink2:${m(L, 16, "#cbccd8")};--ink3:${m(L, 16, "#b6b8c8")};--plein:linear-gradient(180deg,#fff9f4,${m(L, 24, "#efe6dc")});--verre:${m(t2, 74, "transparent")};--fil:${m(L, 16, "rgba(243,239,230,.1)")};--et:${m(L, 22, "rgba(243,239,230,.17)")};--cta-o:inset 0 1px 0 #fff,0 18px 44px -14px ${m(L, 70, "transparent")};--rl:#fff;--rn:${L};--ro:rgba(255,255,255,.46);--rb:${m(bg, 62, "transparent")};--e2:inset 0 1px 0 ${m(L, 42, "transparent")},inset 0 0 0 .5px ${m(L, 20, "transparent")},0 18px 30px -22px rgba(0,0,0,.5);--gl:.62`);
}
/* Une règle par palette, écrite une fois ; une page ne change ensuite qu'un attribut */
function aniStyle(garde){ let st = document.getElementById("ani-st"); document.documentElement.classList.toggle("he-on", !!ANI.m); /* les cours ont leur héros */ if (!ANI.m) { st?.remove(); return; } if (!st) { st = document.createElement("style"); st.id = "ani-st"; document.head.append(st); }
  /* un nouveau paquet arrive : la page à l'écran garde les couleurs de son image jusqu'à ce qu'elle se redessine (aniTeinte). Sans ça, elle devenait bleue sous le doigt (4.6.1) */
  const vu = document.documentElement.dataset.ani, reste = garde && vu && st.textContent.split("\n").find(l => l.startsWith(`html[data-ani="${vu}"]`)); ANI.reste = !!reste;
  const R = (k, p, j) => `html[data-ani="${k}"],html[data-ani="${k}"] body,.mv-old[data-ani="${k}"]{${aniPal(p, j)}}`; st.textContent = Object.entries(ANI.m.scenes).map(([k, c]) => R("s-" + k, c.p, c.j)).join("\n") + "\n" + Object.entries(ANI.m.heros).map(([k, h]) => R(`h-${k}-n`, h.p, false) + "\n" + R(`h-${k}-j`, h.q, true)).join("\n") + (reste ? "\n" + reste : ""); }

/* ---------- Quel héros, sur quelle page ---------- */
const aniT = () => themeNuit() ? 0 : 1;
const aniGenre = s => !s ? "repos" : s.type === "combat" ? (s.mode === "flow" || s.mode === "technique" ? "souple" : "dur") : s.type === "salle" || s.type === "cardio" ? s.type : "mobilite";
/* Plusieurs héros pour une même sorte de séance : ils se relaient, un par jour. S'ils sont sept, chaque lundi retrouverait toujours le même : le tour avance alors d'un cran de plus par semaine (4.7.1) */
const aniRelais = (L, d) => { const j = Math.round(pd(d) / 864e5); return L[(j + (L.length % 7 ? 0 : Math.floor(j / 7))) % L.length]; };
const aniTour = (g, d = today()) => aniRelais(ANI.m.jour[g][aniT()], d);
/* 4.5 : les autres pages aussi peuvent en avoir plusieurs (tours) ; pages garde le premier de chacune, celui que montrent les apps restées en 4.4 */
const aniPg = (g, n = aniT(), d = today()) => { const L = ANI.m.tours?.[g]?.[n]; return L?.length ? aniRelais(L, d) : ANI.m.pages[g]?.[n]; };
const aniJour = () => ANI.f || aniTour(compOn(today()) ? "comp" : aniGenre(sessOn(today()).find(z => !sessDone(z))));
/* Le cours dont parle cette page du Dojo : elle prend les couleurs de son héros */
function aniCours(s){ const m = /^(?:video|fiche|carte|edit):([^:]+)/.exec(s || ""); if (m) return m[1]; const C = state.cards; return s === "cartes" && C?.scope === "cours" ? C.id : s === "devine" && state.dv?.scope === "cours" ? state.dv.id : null; }
/* 4.9 : sur Récupération, le héros dit l'état avant les mots : le feu, l'eau calme, la pause, la lune. S'il est déjà sur Le jour, son remplaçant.
   Ta semaine a les siens. Un paquet d'avant la 4.9 ne les range pas encore : une image de repos, en attendant le nouveau. */
const aniEtat = (n = aniT()) => { const L = ygComp() ? ANI.m.jour.comp[n] : ANI.m.tours?.[ygState().etat || "apprend"]?.[n]; return ANI.f || (L?.length ? L.find(k => k !== aniJour()) || L[0] : aniTour("repos")); };
/* {s : la scène, ou : comment elle s'accroche, p : la palette} */
function aniPage(){
  const n = aniT(), t = state.tab, s = state.sub, g = k => aniPg(k, n), R = (k, ou, vu = true) => ({s:vu ? k : null, ou, p:"s-" + k});
  if (t === "jour") return s === "yagura" ? R(aniEtat(n), "jour") : s === "bilan" ? R(ANI.f || aniPg("semaine", n) || aniPg("fin", n), "jour") : R(aniJour(), "jour", !s && !state.reorder && !pastDay());
  if (t === "seances") { const x = S(s); return x ? R(ANI.f || aniTour(aniGenre(x)), "page", !state.mode && !pastDay()) : R(g("seances"), "carte", !s); }
  if (t === "progres") return R(g("progres"), "tete", !s);
  if (t === "jeu") return R(g("jeu"), "tete", !s && !state.crf && !state.jxEdit);
  if (t === "ecole") { const c = aniCours(s); return c && vidOf(c) ? {s:null, p:`h-${aniHero(c)}-${n ? "j" : "n"}`} : R(g("ecole"), "tete", !s); }
  if (t === "nutrition") return R(g("nutrition"), "carte", !s);
  if (t === "profil") return s === "comp" || s === "jourj" ? R(aniTour("comp"), "page") : R(g("profil"), "tete", !s && !pnPc()); /* sur PC, les réglages prennent toute la page */
  return null;
}
/* Avant d'écrire une page : ses couleurs d'abord, la barre d'état les lit */
function aniTeinte(){ if (ANI.reste) aniStyle(); const h = document.documentElement, X = state.onb && ANI.m ? aniOnb() : aniVu() ? aniPage() : null; ANI.x = X; ANI.vu = true; if (X && document.getElementById("fin")?.dataset.k) return; /* la fin d'une séance garde les siennes */ if (X?.p) { if (h.dataset.ani !== X.p) h.dataset.ani = X.p; } else if (h.dataset.ani) delete h.dataset.ani; }

/* ---------- Poser la scène ----------
   Un cadre de 390 de large, celui d'un iPhone, que chaque scène remplit avec ses propres mesures. Il s'accroche au bloc de la séance (Le
   jour), au bord d'une carte (« carte »), ou au coin en haut à droite. Il rétrécit d'un bloc sur un petit écran, grandit sur un PC. */
const ANI_CARTE = {seances:".sm-s>.rg-z", nutrition:".su-f>.su-k"};
function aniSync(){
  const p0 = ANI.x?.p; aniTeinte(); if (ANI.x?.p !== p0) themeColor(); /* une page peut se corriger en s'écrivant (une séance supprimée, un jour refermé) */
  const X = ANI.x, V = view(), k = X?.s, C = k && ANI.m.scenes[k], cle = C ? [render.k, k, X.ou].join("|") : null, la = ANI.el?.parentNode; document.body.classList.toggle("oe-on", !!C); if (aniOn()) oeZone(!!C);
  if (C && la === V && ANI.cle === cle) return aniCadre(); if (la && la === V) { ANI.el.remove(); ANI.fg?.remove(); }
  if (!C || !V) { ANI.cle = ANI.el = ANI.fg = null; return ambPose(); }
  /* la même page redessinée : la même scène se repose, sans clignoter. Si l'ancienne est partie avec la page d'avant (mouv.js), on en fait une autre */
  if (ANI.cle === cle && ANI.el && !la) { ANI.el.classList.remove("neuf"); ANI.fg?.classList.remove("neuf"); }
  else { const d = (cl, h) => { const e = document.createElement("div"); e.className = cl; e.dataset.k = k; e.setAttribute("aria-hidden", "true"); e.innerHTML = h; return e; };
    ANI.cle = cle; ANI.el = d("ani neuf", `${C.c.length ? `<i class="ani-c"></i>` : ""}${C.f ? aniIm(C.f) : ""}${C.h.map(() => `<i class="ani-h"></i>`).join("")}<i class="ani-v"></i>`); ANI.el.dataset.ou = X.ou; ANI.fg = C.g ? d("ani-f neuf", (C.g.o ? `<i></i>` : "") + aniIm(C.g.f)) : null; }
  V.append(ANI.el); if (ANI.fg) V.append(ANI.fg); aniCadre();
}
/* Les lignes du texte, là où elles sont écrites : [gauche, haut, droite, bas]. Des écarts, jamais des places : la page peut être en train de glisser */
function aniLignes(h){
  const b = h.getBoundingClientRect(), p = oePlace(h), g = document.createRange();
  return [...h.querySelectorAll(".hs-k,.rd-n")].flatMap(e => { g.selectNodeContents(e); return [...g.getClientRects()].filter(z => z.width > 4).map(z => [z.left - b.left + p.x, z.top - b.top + p.y + 4, z.right - b.left + p.x, z.bottom - b.top + p.y - 4]); });
}
function aniCadre(){
  const el = ANI.el, V = view(); if (!el?.isConnected || !V.contains(el)) return; const C = ANI.m.scenes[el.dataset.k]; if (!C) return; /* un nouveau paquet l'a retirée ; la page va se redessiner */ const ou = el.dataset.ou, W = scroller().clientWidth, pc = W >= 700, st = parseFloat(getComputedStyle(V).paddingTop) - 10 || 0, px = v => v.toFixed(1) + "px";
  const h = ou === "jour" && V.querySelector(".hero-s:has(>.rond),.hero-j"), ca = ou === "carte" && V.querySelector(ANI_CARTE[state.tab]), hd = V.querySelector(".pf-main header.top") || V.querySelector("header.top"); let u, x0, y0, fin = 1e9;
  if (h) { const p = oePlace(h), t = h.querySelector(".hs-head"), j = V.querySelector(".daybtn,.et-h>.back"), g = C.r && C.r[0] - C.r[2] / 2 < 140; u = clamp(h.offsetHeight / (h.closest(".et-p") ? 384 : 454), .72, pc ? 1.7 : W / 390); /* Récupération et Ta semaine n'ont pas de bouton sous le nom : leur bloc est plus court, l'image garde sa largeur */
    /* un cercle au-dessus du texte tient entre la date et le nom : il remonte, et se resserre si le nom prend trois lignes sur un petit écran */
    if (g && t && j) u = clamp((oePlace(t).y - oePlace(j).y - j.offsetHeight - 10) / C.r[2], .6, u);
    x0 = C.r && C.r[0] < 150 ? p.x - 16 * u : p.x + h.offsetWidth - 374 * u; /* le cadre s'accroche du côté du cercle */ y0 = p.y - 62 * u; const n = V.querySelector(".jr-prog"); if (g && t) y0 -= Math.max(0, y0 + (C.r[1] + C.r[2] / 2) * u - oePlace(t).y + 6); /* à côté du texte, il monte juste assez pour ne pas toucher un nom long */ else if (C.r) { const L = aniLignes(h), cx = x0 + C.r[0] * u, ry = C.r[2] / 2 * u + 7; for (let k = 0; k < 50 && L.some(([a, b, c, d]) => Math.hypot(Math.max(a - cx, 0, cx - c), Math.max(b - y0 - C.r[1] * u, 0, y0 + C.r[1] * u - d)) < ry); k++) y0 -= 4; } fin = oePlace(n).y + n.offsetHeight + 30; }
  else { u = pc ? ca ? clamp(oePlace(ca).y / 250, .7, 1.2) : 1.42 : ou === "tete" ? clamp(W / 390, .8, 1.25) : clamp(Math.min(W / 390, innerHeight / 844), .72, 1.2); const b = ca || hd; x0 = (pc && b ? oePlace(b).x + b.offsetWidth + 16 : W) - 390 * u; y0 = ca ? oePlace(ca).y : st; }
  const g = V.offsetLeft, [m0, m1, m2, m3] = C.m.map(v => y0 + v * u), bas = Math.min(m3, fin), mb = Math.min(m2, bas - 60), [ix, iy, iw] = ou === "page" ? C.t || [C.i[0] * .8 + 74, C.i[1] * .8 - 30, C.i[2] * .8] : C.i || [0, 0, 0], im = el.querySelector("img");
  const pg = ou === "page", h0 = pg ? Math.max(0, y0 + iy * u) : Math.max(0, m0), h1 = pg ? h0 + 60 : Math.max(m1, m0 + 40, 40), b1 = pg ? Math.min(st + 280 * u, y0 + (iy + iw * C.z) * u) : bas, b0 = pg ? b1 - 130 * u : mb;
  el.style.cssText = `left:${-g}px;width:${W}px;height:${px(b1)};--u:${u.toFixed(3)}px;--mk:linear-gradient(transparent ${px(h0)},#000 ${px(h1)},#000 ${px(b0)},transparent ${px(b1)})`;
  if (im) { const gl = x0 + ix * u, gr = W - gl - iw * u, [a, b] = pc ? C.b.map(v => Math.max(v, 13)) : [gl > 1 ? Math.max(C.b[0], pg ? 34 : 20) : C.b[0], gr > 1 ? Math.max(C.b[1], 20) : C.b[1]]; /* le bord d'une image ne se voit jamais */ im.style.cssText = `left:${px(x0 + ix * u)};top:${px(y0 + iy * u)};width:${px(iw * u)}` + (a || b ? `;--cm:linear-gradient(90deg,transparent,#000 ${a}%,#000 ${100 - b}%,transparent)` : ""); im.classList.toggle("bord", !!(a || b)); }
  const c = el.querySelector(".ani-c"); if (c) c.style.background = `linear-gradient(${C.c.map(([z, y]) => `${z} ${px(y0 + y * u)}`).join(",")})`;
  el.querySelectorAll(".ani-h").forEach((e, i) => { const [x, y, rx, ry, z, o] = C.h[i]; e.style.cssText = `left:${px(x0 + (x - rx) * u)};top:${px(y0 + (y - ry) * u)};width:${px(2 * rx * u)};height:${px(2 * ry * u)};background:radial-gradient(closest-side,${z},transparent);opacity:${o}`; });
  el.querySelector(".ani-v").style.cssText = `height:${px(Math.max(st + 110, (h ? y0 : st) + 130 * u))};opacity:${V.querySelector(".et-h") ? Math.max(.72, C.v[0]) : C.v[0]}`; V.style.setProperty("--vt", C.v[1]);
  if (ANI.fg) { const [fx, fy, fw] = C.g.i, i = ANI.fg.querySelector("img"), o = ANI.fg.querySelector("i"), l = x0 + fx * u - g; ANI.fg.style.cssText = `left:${px(l)};top:${px(y0 + fy * u)};width:${px(fw * u)}`; if (o) o.style.cssText = `opacity:${C.g.o}`; i.style.cssText = "width:100%"; }
  ambPose({x0:x0 + (W >= 1000 ? scroller().offsetLeft : 0), y0, u, t:im ? [ix, iy, iw] : null, W:document.documentElement.clientWidth, y1:b1}); if (im) ambVerre(b1);
  /* le cercle de la semaine, autour du poing */
  const r = h && h.querySelector(".rond"); if (r && C.r) { const [cx, cy, d] = C.r, p = oePlace(h); r.style.setProperty("--t", px(d * u)); r.style.left = px(x0 + (cx - d / 2) * u - p.x); r.style.top = px(y0 + (cy - d / 2) * u - p.y); r.style.right = "auto"; }
}
/* La fin d'une séance : le héros du jour en grand, et le cercle qui gagne un segment. Semaine complète : elle a les siens (fin). */
function aniFin(el, x, plein){
  const k = plein ? aniPg("fin") : ANI.f || aniTour(aniGenre(x)), C = ANI.m.scenes[k], h = el.querySelector(".fin-oe"); if (!C || !h) return; el.classList.add("fin-ani"); el.dataset.k = k; document.documentElement.dataset.ani = "s-" + k; themeColor();
  h.innerHTML = `<div class="ani neuf" data-k="${k}">${C.c.length ? `<i class="ani-c"></i>` : ""}${C.f ? aniIm(C.f) : ""}${C.h.map(() => `<i class="ani-h"></i>`).join("")}</div>`;
  const pose = () => { if (!el.isConnected) return; const W = el.clientWidth, H = el.clientHeight, pc = W >= 700, [cx, cy, d] = C.r || [195, 210, 170], px = v => v.toFixed(1) + "px", a = h.firstChild, im = a.querySelector("img"), [ix, iy, iw] = C.i, ti = el.querySelector("h2").offsetTop - 14, ho = parseFloat(getComputedStyle(el.querySelector(".fin-c")).paddingTop) - 12 || 12, v = Math.max(.72, Math.min(pc ? 1.6 : W / 390 * 1.08, H / 760)),
      u = im && !pc ? v * clamp((ti + 60) / ((iw * C.z + Math.min(0, iy)) * v), 1, clamp(Math.min(W - 40, ti - ho) / (d * v), 1, 1.25)) : v, mg = z => clamp(z * u, 2, 12), x0 = pc ? W / 2 - 195 * u : clamp((W - 390 * u) * .5, mg(cx - d / 2 - ix) - (cx - d / 2) * u, W - mg(ix + iw - cx - d / 2) - (cx + d / 2) * u), /* une image trop courte pour descendre jusqu'au titre grandit d'un quart au plus ; le cercle reste entier dans l'écran, sans découvrir un bord d'image */
      y0 = Math.max(Math.min(ho, ti - d * u) - (cy - d / 2) * u, Math.min(Math.min(H * .5, ti) - (cy + d / 2) * u, im ? -iy * u : 1e9)), /* le cercle va de sous la barre d'état au-dessus du titre, même sur trois lignes, et l'image touche le haut : pas de bande vide au-dessus d'elle (4.7.1) */
      gl = x0 + ix * u, gr = W - gl - iw * u, bas = Math.min(H * .74, y0 + (iy + iw * C.z) * u); /* et aucun bord d'image ne se voit */
    a.style.cssText = `left:0;width:100%;height:${px(H * .74)};--mk:linear-gradient(transparent ${px(Math.max(0, y0 + iy * u))},#000 ${px(Math.max(H * .09, y0 + (iy + 74) * u))},#000 ${px(Math.min(H * .5, bas - 130 * u))},transparent ${px(bas)})`; if (im) { const l = Math.max(C.b[0], pc ? 14 : gl > 1 ? 34 : 0), r = Math.max(C.b[1], pc ? 14 : gr > 1 ? 34 : 0); im.style.cssText = `left:${px(x0 + ix * u)};top:${px(y0 + iy * u)};width:${px(iw * u)}` + (l || r ? `;--cm:linear-gradient(90deg,transparent,#000 ${l}%,#000 ${100 - r}%,transparent)` : ""); im.classList.toggle("bord", !!(l || r)); }
    const c = a.querySelector(".ani-c"); if (c) c.style.background = `linear-gradient(${C.c.map(([z, y]) => `${z} ${px(y0 + y * u)}`).join(",")})`;
    a.querySelectorAll(".ani-h").forEach((e, i) => { const [x, y, rx, ry, z, o] = C.h[i]; e.style.cssText = `left:${px(x0 + (x - rx) * u)};top:${px(y0 + (y - ry) * u)};width:${px(2 * rx * u)};height:${px(2 * ry * u)};background:radial-gradient(closest-side,${z},transparent);opacity:${o}`; });
    ambFin(el, k, {x0, y0, u, t:im ? C.i : null, y1:im ? bas : H * .6}); const r = el.querySelector(".rond"); r.style.cssText = `--t:${px(d * u)};left:${px(x0 + (cx - d / 2) * u)};top:${px(y0 + (cy - d / 2) * u)}`; };
  pose(); aniFin.pose = pose;
}
/* La toute première ouverture (debut.js) : son héros, toujours de nuit sur la première page ; les suivantes prennent ses couleurs */
function aniOnb(){ const n = state.onb.step ? aniT() : 0, k = ANI.m.pages.debut?.[n] || ANI.m.jour.repos[n][0]; return {s:null, ou:"debut", p:"s-" + k, k}; }
function aniDebut(h){ const k = aniOnb().k, C = ANI.m.scenes[k]; if (!C.f || !C.i) return; h.innerHTML = `<div class="ani neuf" data-k="${k}">${aniIm(C.f)}</div>`;
  const pose = () => { const a = h.firstElementChild, im = a?.querySelector("img"), t = view()?.querySelector(".ob0-c>h1"); if (!im || !t) return; const W = h.clientWidth, H = h.clientHeight, pc = W >= 1000, st = parseFloat(getComputedStyle(t.parentNode).paddingTop) - 20 || 0, T = t.getBoundingClientRect().top - h.getBoundingClientRect().top, [ix, iy, iw] = C.i, px = v => v.toFixed(1) + "px";
    /* sur un téléphone, toute la largeur, au-dessus du nom ; sur un ordinateur, la moitié droite, en grand */
    const u = pc ? Math.min(W * .56 / iw, H * .86 / (iw * C.z)) : W / 390 * 1.04, l = pc ? W - iw * u - W * .03 : (W - 390 * u) / 2 + ix * u, ih = iw * C.z * u, y = pc ? (H - ih) * .42 : clamp((st + T - ih) / 2, st - 30, H * .12), b = pc ? H : Math.min(T + 70, y + ih), [g, d] = C.b.map(v => Math.max(v, pc ? 16 : 0));
    a.style.cssText = `left:0;width:100%;height:${px(b)};--mk:linear-gradient(transparent ${px(Math.max(0, y))},#000 ${px(y + 70 * u)},#000 ${px(Math.min(b, y + ih) - 120 * u)},transparent ${px(Math.min(b, y + ih))})`; im.style.cssText = `left:${px(l)};top:${px(y)};width:${px(iw * u)}` + (g || d ? `;--cm:linear-gradient(90deg,transparent,#000 ${g}%,#000 ${100 - d}%,transparent)` : ""); im.classList.toggle("bord", !!(g || d)); ambPose({x0:l - ix * u, y0:y - iy * u, u, t:[ix, iy, iw], W, y1:b}); };
  pose(); aniDebut.pose = pose; }
addEventListener("resize", () => { clearTimeout(ANI.rz); ANI.rz = setTimeout(() => { if (typeof state !== "undefined" && ANI.el) aniCadre(); if (document.getElementById("fin")) aniFin.pose?.(); if (typeof state !== "undefined" && state.onb) aniDebut.pose?.(); }, 120); });
document.fonts?.ready.then(() => { if (typeof state !== "undefined" && ANI.el) aniCadre(); });

/* ---------- Les héros des cours ----------
   Un par cours, pour toujours, sans doublon tant qu'il en reste. Un cours qu'on n'a pas encore (chez les amis) a le sien aussi, tiré de son
   nom, sans rien écrire. */
const aniHK = () => Object.keys(ANI.m.heros);
function aniHOf(id){ const M = P().hro ||= {}, K = aniHK(); if (ANI.m.heros[M[id]]) return M[id]; const n = K.map(k => Object.entries(M).filter(([c, x]) => x === k && c !== id && vidOf(c)).length); M[id] = K[n.indexOf(Math.min(...n))]; persist(); return M[id]; }
function aniHero(id){ const v = vidOf(id) || (typeof bibMine === "function" && bibMine(id)) || VIDEOS.find(x => P().bibOut?.[x.id]?.id === id), K = aniHK(); return v ? aniHOf(v.id) : K[([...String(id)].reduce((s, c) => s * 33 + c.charCodeAt(0) | 0, 7) >>> 0) % K.length]; }
/* sa couleur de fond, et sa lueur ; ou : k, la carte ; d, « Reprendre » ; h, le haut de la page du cours */
const aniHSt = k => { const [a, b, c] = ANI.m.heros[k].c; return `--cv:${a};--cv2:${b};--cv3:${c};--cve:#fbf6ec`; };
/* b : la marge que son ombre prend dans l'image, à gauche et à droite, puis en haut (l'ombre calculée par le navigateur se peignait mal dans Safari) */
const aniHIm = (k, ou) => { const h = ANI.m.heros[k], [w, x, y] = h[ou], [b, t] = h.b; return `<span class="cv-h" style="--w:${(w / (1 - 2 * b)).toFixed(2)};--x:${x};--y:${y};--bx:${(b * 100).toFixed(2)}%;--by:${(-t * 100).toFixed(2)}%">${aniIm(h.f, "cv-im")}</span>`; };

/* ---------- Les voir, en changer ----------
   Profil › À propos › Les personnages : chaque scène, qui c'est, de quel animé ; puis les héros, et le cours que chacun porte. */
const aniQui = x => `<b>${esc(x.n)}</b><small>${esc([x.s, x.a].filter(Boolean).join(", de "))}</small>`;
const aniHCase = (k, x, v) => `<button class="af-c" ${x}><span class="cvz he" style="${aniHSt(k)}">${aniHIm(k, "k")}</span><b>${esc(ANI.m.heros[k].n)}</b>${v ? `<small>${esc(cvNom(v))}</small>` : ""}</button>`;
function aniRender(){
  const porte = {}; VIDEOS.forEach(v => porte[aniHOf(v.id)] ||= v); const C = Object.entries(ANI.m.scenes), vus = new Set(), L = C.filter(([, c]) => !vus.has(c.n + c.s) && vus.add(c.n + c.s));
  view().innerHTML = backTo("profil", "À propos", "installer") + H("Les personnages", "Chaque page a son héros, et ses couleurs. Ils se relaient d'un jour à l'autre, et sur Le jour, ils suivent ta séance.") + `
    <div class="oe-l">${L.map(([, c]) => `<div class="oe-c"><span class="ani-t" style="--o:${c.o[0]}% ${c.o[1]}%;--k1:${c.c[1]?.[0] || c.p[1]};--k2:${c.p[2]}">${aniIm(c.f || c.g.f, c.f ? "" : "seul")}</span><span>${aniQui(c)}</span></div>`).join("")}</div>
    <section class="sec"><h2>Les héros des cours</h2><p class="small">Chaque cours a le sien. Pour en changer, touche-le sur la page du cours.</p><div class="af-l af-he">${aniHK().map(k => aniHCase(k, `data-act="aff-see" data-k="${k}"`, porte[k])).join("")}</div></section>
    <p class="small" style="margin-top:22px">Ces images appartiennent à leurs auteurs. Elles restent dans Tako, entre nous.</p>`;
}
function aniHSheet(k, cours){ const h = ANI.m.heros[k], v = cours && vidOf(cours); if (!h) return;
  openSheet(`<div class="af-v cvz he" style="${aniHSt(k)}">${aniHIm(k, "k")}</div><h2>${esc(h.n)}</h2><p class="small af-n">${esc([h.s, h.a].filter(Boolean).join(", de "))}.</p>${v ? `<button class="btn block sec" data-act="aff-pick" data-k="${esc(cours)}">En choisir un autre pour ce cours</button>` : ""}`); }
function aniHChoix(cours){ const a = aniHOf(cours); openSheet(`<h2>Le héros de ce cours</h2><div class="af-l af-he">${aniHK().map(k => aniHCase(k, `data-act="aff-set" data-k="${k}" data-v="${esc(cours)}" aria-pressed="${k === a}"`)).join("")}</div>`); }

/* ---------- Le prendre, le garder ----------
   Au premier lancement, tout de suite ; ensuite, un coup d'œil toutes les douze heures au plus, ou dès que l'app change de version. Une image déjà là n'est pas reprise ; rien ne
   change à l'écran tant que tout n'est pas arrivé, et l'app ne se redessine pas sous le doigt. Sans réseau, silence : on réessaie au retour. */
const aniPrend = async f => { const r = await tfetch(`heros/${f}.bin`, {cache:f === "pack" ? "no-cache" : "default"}, 90000); if (!r.ok) throw new Error(`${f} : ${r.status}`); return new Uint8Array(await r.arrayBuffer()); };
async function aniSuite(force){
  if (ANI.job || !window.caches || !window.crypto?.subtle || navigator.onLine === false) return ANI.job; if (!force && ANI.m && !ANI.trou && Date.now() - ANI.at < 432e5) return null;
  return ANI.job = (async () => {
    try {
      /* le début du fichier vient de ce qu'il contient : le même début, le même paquet, rien à déchiffrer */
      const u = await aniPrend("pack"), iv = bibB64(u.subarray(16, 28)); ANI.at = Date.now(); if (ANI.m && !ANI.trou && iv === ANI.iv) { aniGarde(); return false; }
      const K = await bibDerive(BIB_DEF.code, u.subarray(0, 16)), m = aniLit(JSON.parse(bibTD.decode(await bibDec(K, u.subarray(16))))); if (!m) return false;
      const c = await caches.open(ANC), F = Object.keys(m.files), cle = f => `anime/${f}-${m.files[f][0]}`, Q = []; for (const f of F) if (!await c.match(cle(f))) Q.push(f);
      if (!Q.length && ANI.m && JSON.stringify(m) === JSON.stringify(ANI.m)) { ANI.iv = iv; ANI.trou = false; aniGarde(); return false; }
      const un = async () => { for (let f; (f = Q.shift());) { const b = await bibDec(K, await aniPrend(m.files[f][0])); if (b.length !== m.files[f][1]) throw new Error("image incomplète : " + f); await c.put(cle(f), new Response(new Blob([b], {type:"image/webp"}))); } };
      await Promise.all([un(), un(), un(), un()]); const neuf = !ANI.m; for (const [f, z] of Object.entries(ANI.m?.files || {})) if (m.files[f]?.[0] !== z[0]) { URL.revokeObjectURL(ANI.u[f]); delete ANI.u[f]; delete ANI.k[f]; }
      ANI.m = m; ANI.iv = iv; ANI.trou = false; ANI.cle = null; aniGarde(); aniStyle(true); { const K = new Set(F.map(f => new URL(cle(f), location.href).href)); for (const r of await c.keys()) if (!K.has(r.url)) await c.delete(r); }
      caches.delete(OE_RESERVE); /* les œuvres du musée ne servent plus ici : 4 Mo rendus au téléphone */
      /* la première fois, tout le monde commence par lui ; le fond d'avant reste à un geste (Profil › Fond d'écran) */
      { const b = bgPrefs(); if (!b.ani) { bgSave({...b, id:"oeuvres", ani:1}); bgMount(); } }
      ANI.vu = false; aniPose(neuf); setTimeout(aniAvance, 900); return true;
    } catch (e) { console.info("Animé :", e?.message || e); return false; } finally { ANI.job = null; }
  })();
}
/* Ils se posent quand le doigt est libre : ni geste en cours, ni ligne ouverte, ni feuille, ni saisie. Si on change de page entre-temps, ils y sont déjà */
function aniPose(neuf){
  if (ANI.vu) { if (neuf) aniDit(0); return; }
  if (state.onb ? !state.onb.step : updSafe() && !RG.el && !document.querySelector(".sw.open") && performance.now() - (ANI.doigt ?? -1e4) > 700) { render(); return aniPose(neuf); }
  setTimeout(aniPose, 350, neuf);
}
/* sans jamais en chasser un autre : « Supprimé », avec son « Annuler », reste jusqu'au bout */
function aniDit(n){ if (state.onb || n > 30) return; if (document.getElementById("toast")) return setTimeout(aniDit, 800, n + 1); toast("Tes héros sont arrivés.", "Voir", () => go("profil", "oeuvres"), 7000); }
for (const e of ["touchstart", "touchmove", "touchend", "pointerdown"]) document.addEventListener(e, () => { ANI.doigt = performance.now(); }, {passive:true, capture:true});
function aniGarde(){ try { localStorage.setItem(ANK, JSON.stringify({at:ANI.at, av:VERSION, iv:ANI.iv, m:ANI.m})); } catch {} }
const aniDans = ms => setTimeout(aniSuite, window.ANIMS ?? ms); /* ANIMS : le délai qu'imposent les essais */
addEventListener("load", () => { aniDans(ANI.m ? 2500 : 400); setTimeout(aniAvance, 1500); }); document.addEventListener("visibilitychange", () => { if (!document.hidden) aniDans(1500); }); addEventListener("online", () => aniDans(1500));
