/* Tako · interface/affiches/heros.js
   Quelle affiche sur quelle page, à tour de rôle, et le héros de chaque cours.
   ============================== L'ANIMÉ (4.3, refait en 5.0) ==============================
   « Je suis plutôt dans le style animé japonais », « des animés qui existent », « que ça ait du rapport avec les pages », puis, devant la
   maquette : « C'est la DA que je veux ! Tu peux pas l'améliorer pour que ça fasse qu'un avec l'app ? » En 5.0, chaque page s'ouvre sur une
   affiche entière, séparée en plans (plans.js), et prend sa lumière : il a choisi les quarante-trois une par une, montées dans leur écran.

   4.4 : « fais juste en sorte que le theme hero soit par defaut et se mette sur tous les comptes de mes amis ». Les héros sont donc pour tout
   le monde, sans clé ni réglage. Ces images sont protégées : AUCUNE n'est en clair dans ce dépôt, qui est public. Le paquet en clair vit dans
   le dépôt privé des fiches (anime/, voir son LISEZMOI.md) ; ici, heros/ en est la copie chiffrée (outils/heros/chiffre.js) avec le code de la
   bibliothèque commune. L'app la lit d'elle-même, garde les images (réserve « tako-anime ») et marche ensuite sans réseau. L'affiche du moment
   arrive la première ; tant qu'elle n'est pas là, la page est la même, sans image.

   Tout ce qui décrit une image (ses plans, ses couleurs, qui c'est) est dans anime/pack.json, pas ici : changer une affiche ne demande pas de
   nouvelle version de l'app. Ce fichier sait laquelle va sur quelle page ; plans.js la pose ; cvImg (interface/cours.js) met les héros sur les cours.
   Rien n'est posé derrière un texte qu'on étudie : une fiche ou un plan ne prend que la couleur. */
"use strict";
/* ---------- Les couleurs ----------
   [lumière, haut de la page, bas, carte haut, carte bas, touche haut, touche bas]. La nuit, le bouton du jour est un blanc chauffé par
   la lumière du héros ; le jour, il est de sa couleur. Les fonds de lecture « Papier » et « Noir » passent devant (leur règle est plus précise). */
function aniPal([L, haut, bg, s1, s2, t1, t2], j){ const m = (a, k, b) => `color-mix(in srgb,${a} ${k}%,${b})`;
  return `--lum:${L};--haut:${haut};--bg:${bg};--s1:${s1};--s2:${t2};--s3:${t1};--surfo:linear-gradient(180deg,${s1},${s2});--surf:linear-gradient(180deg,${m(j ? s1 : L, j ? 74 : 11, "transparent")},${m(j ? s2 : L, j ? 62 : 5, "transparent")});--touche:linear-gradient(180deg,${m(j ? t1 : L, j ? 88 : 20, "transparent")},${m(j ? t2 : L, j ? 82 : 11, "transparent")});--pile:${s1};--or:${L};--or-t:${L};--sceau:${L};--mi:${m(haut, 54, bg)};--ocre-f:${m("#e3b567", j ? 26 : 9, s1)};`
    + (j ? `--ink:${m(L, 16, "#0c0a14")};--on:#ffffff;--ink2:${m(L, 20, "#46454f")};--ink3:${m(L, 16, "#5a5964")};--plein:linear-gradient(180deg,${m(L, 90, "#fff")},${m(L, 88, "#000")});--verre:${m(s1, 78, "transparent")};--fil:${m(L, 24, "rgba(16,20,42,.12)")};--soft:${m(L, 9, "transparent")};--fant:${m(L, 9, "transparent")};--et:${m(L, 26, "rgba(16,20,42,.12)")};--line:${m(L, 26, "rgba(16,20,42,.12)")};--line2:${m(L, 44, "rgba(16,20,42,.28)")};--cta-o:inset 0 1px 0 rgba(255,255,255,.3),0 16px 32px -14px ${m(L, 70, "transparent")};--rl:var(--ink);--rn:${L};--ro:${m(L, 52, "transparent")};--rb:rgba(255,255,255,.84);--e2:0 0 0 .5px ${m(L, 22, "transparent")},0 1px 2px rgba(16,20,42,.05),0 22px 40px -26px ${m(L, 60, "rgba(16,20,42,.4)")};--gl:.5`
      : `--ink:#f3efe6;--on:#0c1022;--fg:#f3efe6;--ink2:${m(L, 16, "#cbccd8")};--ink3:${m(L, 16, "#b6b8c8")};--plein:linear-gradient(180deg,#fff9f4,${m(L, 24, "#efe6dc")});--verre:${m(t2, 74, "transparent")};--fil:${m(L, 16, "rgba(243,239,230,.1)")};--et:${m(L, 22, "rgba(243,239,230,.17)")};--cta-o:inset 0 1px 0 #fff,0 18px 44px -14px ${m(L, 70, "transparent")};--rl:#fff;--rn:${L};--ro:rgba(255,255,255,.46);--rb:${m(bg, 62, "transparent")};--e2:inset 0 1px 0 ${m(L, 42, "transparent")},inset 0 0 0 .5px ${m(L, 20, "transparent")},0 18px 30px -22px rgba(0,0,0,.5);--gl:.62`);
}
/* Une règle par palette, écrite une fois ; une page ne change ensuite qu'un attribut */
function aniStyle(garde){ let st = document.getElementById("ani-st"); document.documentElement.classList.toggle("he-on", !!ANI.m); /* les cours ont leur héros */ if (!ANI.m) { st?.remove(); return; } if (!st) { st = document.createElement("style"); st.id = "ani-st"; document.head.append(st); }
  /* un nouveau paquet arrive : la page à l'écran garde les couleurs de son image jusqu'à ce qu'elle se redessine (aniTeinte). Sans ça, elle devenait bleue sous le doigt (4.6.1) */
  const vu = document.documentElement.dataset.ani, reste = garde && vu && st.textContent.split("\n").find(l => l.startsWith(`html[data-ani="${vu}"]`)); ANI.reste = !!reste;
  const R = (k, p, j) => `html[data-ani="${k}"],html[data-ani="${k}"] body,.mv-old[data-ani="${k}"]{${aniPal(p, j)}}`; st.textContent = Object.entries(ANI.m.plans).map(([k, c]) => R(`p-${k}-n`, c.pn, false) + "\n" + R(`p-${k}-j`, c.pj, true)).join("\n") + "\n" + Object.entries(ANI.m.heros).map(([k, h]) => R(`h-${k}-n`, h.p, false) + "\n" + R(`h-${k}-j`, h.q, true)).join("\n") + (reste ? "\n" + reste : ""); }

/* ---------- Quelle affiche, sur quelle page ---------- */
const aniT = () => themeNuit() ? 0 : 1;
const aniGenre = s => !s ? "repos" : s.type === "combat" ? "tapis" : s.type === "salle" ? "salle" : s.type === "cardio" ? "chrono" : "repos";
/* Plusieurs pour une même page : elles se relaient, une par jour. S'il y en a sept, chaque lundi retrouverait toujours la même : le tour avance alors d'un cran de plus par semaine (4.7.1) */
const aniRelais = (L, d) => { const j = Math.round(pd(d) / 864e5); return L[(j + (L.length % 7 ? 0 : Math.floor(j / 7))) % L.length]; };
const aniPg = (g, d = today()) => ANI.f || aniRelais(ANI.m.tours[g], d);
const aniJour = () => aniPg(compOn(today()) ? "tapis" : aniGenre(sessOn(today()).find(z => !sessDone(z))));
/* Le cours dont parle cette page du Dojo : elle prend les couleurs de son héros */
function aniCours(s){ const m = /^(?:video|fiche|carte|edit):([^:]+)/.exec(s || ""); if (m) return m[1]; const C = state.cards; return s === "cartes" && C?.scope === "cours" ? C.id : s === "devine" && state.dv?.scope === "cours" ? state.dv.id : null; }
/* 4.9 : sur Récupération, l'affiche dit l'état avant les mots : prêt à soulever, prêt pour le tapis, ou le repos. Jamais celle qui est déjà sur Le jour */
const aniEtat = () => { const L = ANI.m.tours[ygComp() ? "tapis" : {pousse:"salle", tiens:"tapis"}[ygState().etat] || "repos"], j = aniJour(), k = aniRelais(L, today()); return ANI.f || (k !== j ? k : L[(L.indexOf(k) + 1) % L.length]); };
/* {s : l'affiche (rien là où l'on étudie : seulement ses couleurs), p : la palette, q : la part de l'écran (PL_AR), mot : le titre à poser dessus} */
/* aniR : cette affiche ; aniG : celle du jour, dans ce groupe. vu : l'image est là (sinon, seulement ses couleurs) ; mot : le titre qu'elle porte */
const aniR = (k, q, vu = true, mot = ".mot") => ({s:vu ? k : null, q, mot, p:`p-${k}-${aniT() ? "j" : "n"}`}), aniG = (g, vu, mot) => aniR(aniPg(g), g, vu, mot);
/* L'affiche de la page ouverte : elle la choisit elle-même en se branchant (page("jour/bilan", …, {affiche})) ; sinon, celle de son onglet */
function aniPage(){ const f = PAGE?.affiche || PAGES.get(state.tab)?.affiche; return f?.(state.sub) || null; }
/* Avant d'écrire une page : ses couleurs d'abord, la barre d'état les lit */
function aniTeinte(){ if (ANI.reste) aniStyle(); const h = document.documentElement, X = state.onb && ANI.m ? aniOnb() : aniVu() ? aniPage() : null; ANI.x = X; ANI.vu = true; if (X && document.getElementById("fin")?.dataset.k) return; /* la fin d'une séance garde les siennes */ if (X?.p) { if (h.dataset.ani !== X.p) h.dataset.ani = X.p; } else if (h.dataset.ani) delete h.dataset.ani; }
/* Après l'avoir écrite : l'affiche se pose, ou suit la page redessinée */
function aniSync(){
  const p0 = ANI.x?.p; aniTeinte(); if (ANI.x?.p !== p0) themeColor(); /* une page peut se corriger en s'écrivant (une séance supprimée, un jour refermé) */
  const X = ANI.x, V = view(), on = !!(X?.s && ANI.m.plans[X.s] && V), mot = V?.querySelector(X?.mot || ".mot"); if (!V) return; V.classList.toggle("sc", on); document.body.classList.toggle("sc-on", on);
  if (document.getElementById("fin")?.dataset.k) return; if (!on) { if (PLN.v?.sc) plOte(); motSeul(mot); return ambPose(); }
  plMonte(V, X.s, {mot, sc:scroller(), quoi:X.q, doux:PLN.v?.k === X.s}); }
/* Sans affiche (« Uni », un fond choisi, un jour passé, ou les images pas encore là) : le mot reste grand, sans la place de l'image */
function motSeul(mot){ if (!mot) return; const pc = view().clientWidth >= 700; motPose(mot, Math.min(view().clientWidth - 32, pc ? 620 : 420), pc ? 96 : 72, pc ? 64 : 46, pc ? 76 : 56); mot.style.marginTop = mot.style.marginBottom = ""; }
/* La fin d'une séance : une affiche rien que pour elle */
function aniFin(el){ const k = aniPg("fin"); if (!ANI.m.plans[k]) return; el.classList.add("sc"); el.dataset.k = k; document.documentElement.dataset.ani = `p-${k}-n`; themeColor(); plMonte(el.querySelector(".fin-oe"), k, {mot:el.querySelector(".mot"), sc:null, quoi:"fin", fin:el}); }
/* La toute première ouverture (debut.js) : toujours de nuit sur la première page ; les suivantes prennent ses couleurs */
function aniOnb(){ const k = aniPg("seances"); return {s:null, k, p:`p-${k}-${state.onb.step ? aniT() ? "j" : "n" : "n"}`}; }

/* ---------- Les héros des cours ----------
   Un par cours, pour toujours, sans doublon tant qu'il en reste. Un cours qu'on n'a pas encore (chez les amis) a le sien aussi, tiré de son
   nom, sans rien écrire. */
const aniHK = () => Object.keys(ANI.m.heros);
function aniHOf(id){ const M = P().hro ||= {}, K = aniHK(); if (ANI.m.heros[M[id]]) return M[id]; const n = K.map(k => Object.entries(M).filter(([c, x]) => x === k && c !== id && vidOf(c)).length); M[id] = K[n.indexOf(Math.min(...n))]; persist(); return M[id]; }
function aniHero(id){ const v = vidOf(id) || (bibMine(id)) || VIDEOS.find(x => P().bibOut?.[x.id]?.id === id), K = aniHK(); return v ? aniHOf(v.id) : K[([...String(id)].reduce((s, c) => s * 33 + c.charCodeAt(0) | 0, 7) >>> 0) % K.length]; }
/* sa couleur de fond, et sa lueur ; ou : k, la carte ; d, « Reprendre » ; h, le haut de la page du cours */
const aniHSt = k => { const [a, b, c] = ANI.m.heros[k].c; return `--cv:${a};--cv2:${b};--cv3:${c};--cve:#fbf6ec`; };
/* b : la marge que son ombre prend dans l'image, à gauche et à droite, puis en haut (l'ombre calculée par le navigateur se peignait mal dans Safari) */
const aniHIm = (k, ou) => { const h = ANI.m.heros[k], [w, x, y] = h[ou], [b, t] = h.b; return `<span class="cv-h" style="--w:${(w / (1 - 2 * b)).toFixed(2)};--x:${x};--y:${y};--bx:${(b * 100).toFixed(2)}%;--by:${(-t * 100).toFixed(2)}%">${aniIm(h.f, "cv-im")}</span>`; };
quand("dessine", aniSync, 90); /* en dernier : l'affiche se pose une fois que la page a sa forme */
