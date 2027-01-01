/* ============================== L'ANIMÉ (4.3, refait en 5.0) ==============================
   « Je suis plutôt dans le style animé japonais », « des animés qui existent », « que ça ait du rapport avec les pages », puis, devant la
   maquette : « C'est la DA que je veux ! Tu peux pas l'améliorer pour que ça fasse qu'un avec l'app ? » En 5.0, chaque page s'ouvre sur une
   affiche entière, séparée en plans (plans.js), et prend sa lumière : il a choisi les quarante-trois une par une, montées dans leur écran.

   4.4 : « fais juste en sorte que le theme hero soit par defaut et se mette sur tous les comptes de mes amis ». Les héros sont donc pour tout
   le monde, sans clé ni réglage. Ces images sont protégées : AUCUNE n'est en clair dans ce dépôt, qui est public. Le paquet en clair vit dans
   le dépôt privé des fiches (anime/, voir son LISEZMOI.md) ; ici, heros/ en est la copie chiffrée (outils/heros/chiffre.js) avec le code de la
   bibliothèque commune. L'app la lit d'elle-même, garde les images (réserve « tako-anime ») et marche ensuite sans réseau. L'affiche du moment
   arrive la première ; tant qu'elle n'est pas là, la page est la même, sans image.

   Tout ce qui décrit une image (ses plans, ses couleurs, qui c'est) est dans anime/pack.json, pas ici : changer une affiche ne demande pas de
   nouvelle version de l'app. Ce fichier sait laquelle va sur quelle page ; plans.js la pose ; cvImg (videos.js) met les héros sur les cours.
   Rien n'est posé derrière un texte qu'on étudie : une fiche ou un plan ne prend que la couleur. */
"use strict";
const ANK = "kuzushi.anime", ANC = "tako-anime";
/* m : le paquet ; u : l'adresse de chaque image une fois lue ; k : celles qu'on garde décodées ; x : ce que porte la page ; f : une affiche imposée (essais) */
const ANI = {m:null, at:0, u:{}, q:{}, k:{}, job:null, f:null, x:null};

/* ---------- Lire le paquet ----------
   Il vient d'Internet : on n'en garde que des nombres, des couleurs et de courts textes. */
const aniNb = (x, n) => Array.isArray(x) && x.length >= n && x.slice(0, n).every(v => Number.isFinite(v) && Math.abs(v) < 6000) ? x.slice(0, n) : null;
const aniCo = (x, n) => Array.isArray(x) && x.length >= n && x.slice(0, n).every(c => /^#[0-9a-f]{6}$/i.test(c)) ? x.slice(0, n) : null;
const aniTx = x => typeof x === "string" ? x.slice(0, 80) : "";
/* À quoi sert chaque tour : les jours de tapis, de salle, de repos ; entre deux séries ; les cinq onglets ; la fin d'une séance */
const ANI_T = ["tapis", "salle", "repos", "chrono", "seances", "jeu", "ecole", "nutrition", "progres", "profil", "fin"];
function aniLit(o){
  if (!o || typeof o !== "object" || !o.v || !o.plans) return null; const F = {}, C = {}, H = {}, T = {}, nom = k => /^[a-z0-9]{1,24}$/.test(k), nb = (v, a, b) => Number.isFinite(v) && v >= a && v <= b;
  for (const [k, x] of Object.entries(o.files || {})) if (nom(k) && /^[a-f0-9]{6,40}$/.test(x?.[0]) && x[1] > 0 && x[1] < 4e6) F[k] = [x[0], x[1]];
  const qui = x => ({n:aniTx(x.n), s:aniTx(x.s), a:aniTx(x.a)});
  /* une affiche : a, son fond ; b, le personnage détaché ; d, ses cartes (profondeur, orientation, souplesse, éclat : scene.js). l : sa lumière, o : son ombre ;
     v : le visage et sa profondeur, li : d'où vient la lumière, ra : ses rayons, br : la brume, ve : le vent, air : ce qui vole */
  for (const [k, x] of Object.entries(o.plans)) { const pn = aniCo(x?.pn, 7), pj = aniCo(x?.pj, 7), c = aniCo([x?.l, x?.o], 2), f = {}; for (const z of ["a", "b", "d"]) if (F[x?.f?.[z]]) f[z] = x.f[z]; if (!nom(k) || !pn || !pj || !c || !f.a && !f.b || !nb(x.r, .9, 2.4)) continue; const fy = nb(x.fy, 0, 1) ? x.fy : .3, un = (v, d, M = 2) => nb(v, 0, M) ? v : d;
    C[k] = {...qui(x), f, r:x.r, l:c[0], o:c[1], pn, pj, fy, v:aniNb(x.v, 3) || [.5, fy, .6], li:aniNb(x.li, 2) || [.5, .05], ra:un(x.ra, .4), br:un(x.br, .4), ve:un(x.ve, 1), fl:un(x.fl, 1), air:(Array.isArray(x.air) ? x.air.slice(0, 3) : []).map(z => { const c = SC_AIR[z?.[0]] && aniCo(z.slice(1, 4), 3); return c && [z[0], ...c, un(z[4], 1, 3)]; }).filter(Boolean), nu:Array.isArray(x.nu) && x.nu.length === 3 && x.nu.every(v => nb(v, 0, 1.2)) ? x.nu : null, h:!!x.h && !!f.b}; }
  for (const [k, x] of Object.entries(o.heros || {})) { const c = aniCo(x?.c, 3), p = aniCo(x?.p, 7), q = aniCo(x?.q, 7); if (nom(k) && F[x.f] && c && p && q) H[k] = {...qui(x), f:x.f, c, p, q, k:aniNb(x.k, 3) || [88, 4, -10], d:aniNb(x.d, 3) || [46, 0, -12], h:aniNb(x.h, 3) || [60, 0, 4], b:aniNb(x.b, 2) || [0, 0]}; }
  for (const k of ANI_T) { T[k] = (Array.isArray(o.tours?.[k]) ? o.tours[k] : []).filter(z => C[z]); if (!T[k].length) return null; } /* de quoi tenir debout : une affiche au moins partout, et un héros */
  const sert = new Set([...Object.values(C).flatMap(c => Object.values(c.f)), ...Object.values(H).map(h => h.f)]); for (const f of Object.keys(F)) if (!sert.has(f)) delete F[f]; /* une image qui ne sert plus à cette version n'est pas prise */
  return Object.keys(H).length ? {v:String(o.v).slice(0, 24), files:F, plans:C, heros:H, tours:T} : null;
}
/* Le paquet gardé sur l'appareil : lu tout de suite, pour que la première page ait déjà ses couleurs */
(function(){ try { const z = JSON.parse(localStorage.getItem(ANK) || "null"); if (z) { ANI.at = z.av === VERSION ? +z.at || 0 : 0; /* une nouvelle version de l'app va voir tout de suite */ ANI.m = aniLit(z.m); if (ANI.m) { ANI.iv = z.iv; ANI.trou = !!z.reste; } else ANI.at = 0; } } catch {} })();
const aniOn = () => !!ANI.m; /* il est là : les héros sont sur les cours */
const aniVu = () => !!ANI.m && bgPrefs().id === "oeuvres"; /* et les pages le portent (« Uni » ou un fond choisi le remplacent) */

/* ---------- Les images ----------
   Une adresse locale par image, demandée à la réserve la première fois. Celles qui n'ont pas encore la leur attendent dans la page. */
const aniCleF = f => `anime/${f}-${ANI.m.files[f][0]}`;
function aniUrl(f){ if (ANI.u[f]) return ANI.u[f]; if (!ANI.m?.files[f]) return "";
  ANI.q[f] ||= (async () => { try { const c = await caches.open(ANC); let r = await c.match(aniCleF(f)); if (!r) { ANI.trou = true; await aniTire(f); r = await c.match(aniCleF(f)); if (!r) return; } /* pas encore arrivée, ou le téléphone a vidé la réserve : celle-ci passe devant les autres */ ANI.u[f] = URL.createObjectURL(await r.blob()); document.querySelectorAll(`img[data-ai="${f}"]:not([src])`).forEach(i => { i.src = ANI.u[f]; }); } catch {} finally { delete ANI.q[f]; } })();
  return ""; }
const aniIm = (f, cl = "") => { const u = aniUrl(f); return `<img class="${cl}" data-ai="${esc(f)}"${u ? ` src="${u}"` : ""} alt="" decoding="${cl ? "sync" : "async"}" draggable="false">`; }; /* un héros de carte est réécrit à chaque dessin de la page : décodé tout de suite, il ne clignote pas */
/* Les onglets d'à côté, lus et décodés dès que l'app est tranquille : leur affiche arrive avec la page, pas un instant après */
function aniAvance(){ if (!aniVu() || document.hidden) return; const S = [aniJour(), ...["seances", "jeu", "ecole", "nutrition", "progres"].map(g => aniPg(g))].map(k => ANI.m.plans[k]);
  for (const f of new Set([...S.flatMap(c => Object.values(c?.f || {})), ...VIDEOS.slice(0, 6).map(v => ANI.m.heros[P().hro?.[v.id]]?.f)])) if (f && !ANI.k[f]) ambIm(f).then(ok => ok && setTimeout(() => ambPetit(f), 30)); }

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
function aniPage(){
  const n = aniT() ? "j" : "n", t = state.tab, s = state.sub, R = (k, q, vu = true, mot = ".mot") => ({s:vu ? k : null, q, mot, p:`p-${k}-${n}`}), g = (k, vu, mot) => R(aniPg(k), k, vu, mot);
  if (t === "jour") return s === "yagura" ? R(aniEtat(), "etat") : s === "bilan" ? R(aniPg("fin"), "etat") : R(aniJour(), "jour", !s && !state.reorder && !pastDay());
  if (t === "seances") { const x = S(s); return !x ? g("seances", !s) : state.mode === "direct" ? R(aniPg("chrono"), "chrono", diRest()) : R(aniPg(aniGenre(x)), "seance", !state.mode && !pastDay()); }
  if (t === "progres" || t === "jeu" || t === "nutrition") return g(t, t === "jeu" ? !s && !state.crf && !state.jxEdit : !s);
  if (t === "ecole") { const c = aniCours(s); return c && vidOf(c) ? {s:null, p:`h-${aniHero(c)}-${n}`} : g("ecole", !s); }
  if (t === "profil") return s === "comp" || s === "jourj" ? R(aniPg("tapis"), "seance", s === "comp") : g("profil", !s && !pnPc()); /* sur PC, les réglages prennent toute la page */
  return null;
}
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
  if (!aniOn()) { aniSuite(true); view().innerHTML = backTo("profil", "À propos", "installer") + H("Les personnages", "Ils arrivent dès que tu as du réseau."); return; }
  const porte = {}; VIDEOS.forEach(v => porte[aniHOf(v.id)] ||= v); const C = ANI.m.plans, Q = {tapis:"Les jours de tapis", salle:"Les jours de salle", repos:"Les jours de repos", chrono:"Entre deux séries", seances:"Séances", jeu:"Mon jeu", ecole:"Dojo", nutrition:"Forme", progres:"Progrès", profil:"Profil", fin:"La fin d'une séance"};
  view().innerHTML = backTo("profil", "À propos", "installer") + H("Les personnages", "Chaque page a ses affiches. Elles se relaient d'un jour à l'autre, et sur Le jour, elles suivent ta séance.") + `
    ${ANI_T.map(t => `<section class="sec"><h2>${Q[t]}</h2><div class="ps-l" data-car="ps-${t}">${ANI.m.tours[t].map(k => { const c = C[k]; return `<figure><span class="ps-i" style="background:radial-gradient(70% 46% at 52% 34%,${c.o},${c.pn[1]})">${c.f.a ? aniIm(c.f.a) : ""}${c.f.b ? aniIm(c.f.b) : ""}</span><figcaption>${aniQui(c)}</figcaption></figure>`; }).join("")}</div></section>`).join("")}
    <section class="sec"><h2>Les héros des cours</h2><p class="small">Chaque cours a le sien. Pour en changer, touche-le sur la page du cours.</p><div class="af-l af-he">${aniHK().map(k => aniHCase(k, `data-act="aff-see" data-k="${k}"`, porte[k])).join("")}</div></section>
    <p class="small" style="margin-top:22px">Ces images appartiennent à leurs auteurs. Elles restent dans Tako, entre nous.</p>`;
}
function aniHSheet(k, cours){ const h = ANI.m.heros[k], v = cours && vidOf(cours); if (!h) return;
  openSheet(`<div class="af-v cvz he" style="${aniHSt(k)}">${aniHIm(k, "k")}</div><h2>${esc(h.n)}</h2><p class="small af-n">${esc([h.s, h.a].filter(Boolean).join(", de "))}.</p>${v ? `<button class="btn block sec" data-act="aff-pick" data-k="${esc(cours)}">En choisir un autre pour ce cours</button>` : ""}`); }
function aniHChoix(cours){ const a = aniHOf(cours); openSheet(`<h2>Le héros de ce cours</h2><div class="af-l af-he">${aniHK().map(k => aniHCase(k, `data-act="aff-set" data-k="${k}" data-v="${esc(cours)}" aria-pressed="${k === a}"`)).join("")}</div>`); }

function aniClick(a, b){
  if (a === "aff-see") aniOn() && aniHSheet(b.dataset.k, b.dataset.v); else if (a === "aff-pick") aniOn() && aniHChoix(b.dataset.k); else if (a === "aff-set") { (P().hro ||= {})[b.dataset.v] = b.dataset.k; persist(); closeSheet(); render(); } else return false;
  return true; }

/* ---------- Le prendre, le garder ----------
   Au premier lancement, tout de suite ; ensuite, un coup d'œil toutes les douze heures au plus, ou dès que l'app change de version. Une image déjà
   là n'est pas reprise. 5.0 : l'affiche de la page ouverte arrive la première (un demi-mégaoctet), et l'app la montre ; les autres suivent derrière,
   et celle dont une page a besoin passe devant. Coupé en route, on reprend où on en était. Sans réseau, silence. */
const aniPrend = async f => { const r = await tfetch(`heros/${f}.bin`, {cache:f === "pack" ? "no-cache" : "default"}, 90000); if (!r.ok) throw new Error(`${f} : ${r.status}`); return new Uint8Array(await r.arrayBuffer()); };
const aniCle = async sel => { const z = bibB64(sel); if (ANI.ck?.z !== z) ANI.ck = {z, k:await bibDerive(BIB_DEF.code, sel)}; return ANI.ck.k; };
/* Une image, une seule fois même si on la demande deux fois */
function aniTire(f, m = ANI.m){ const z = m?.files[f]; if (!z) return Promise.resolve(false); return (ANI.tir ||= {})[z[0]] ||= (async () => { try { const c = await caches.open(ANC), cle = `anime/${f}-${z[0]}`; if (await c.match(cle)) return true; if (navigator.onLine === false) return false;
  if (!ANI.sel) ANI.sel = (await aniPrend("pack")).slice(0, 16); const b = await bibDec(await aniCle(ANI.sel), await aniPrend(z[0])); if (b.length !== z[1]) throw new Error("image incomplète : " + f); await c.put(cle, new Response(new Blob([b], {type:"image/webp"}))); return true; } catch (e) { console.info("Animé :", e?.message || e); return false; } finally { delete ANI.tir[z[0]]; } })(); }
/* Ce que la page ouverte montre, puis ce que montreront les autres aujourd'hui */
function aniOrdre(m){ const a = ANI.m; ANI.m = m; try { const p = k => Object.values(m.plans[k]?.f || {}), x = state.onb ? aniOnb().k : aniPage()?.s || aniJour(); return [p(x), [...new Set(["seances", "jeu", "ecole", "nutrition", "progres", "chrono", "profil", "fin"].flatMap(g => p(aniPg(g))).concat(Object.keys(m.files)))]]; } catch { return [[], Object.keys(m.files)]; } finally { ANI.m = a; } }
async function aniSuite(force){
  if (ANI.job || !window.caches || !window.crypto?.subtle || navigator.onLine === false) return ANI.job; if (!force && ANI.m && !ANI.trou && Date.now() - ANI.at < 432e5) return null;
  return ANI.job = (async () => {
    try {
      /* le début du fichier vient de ce qu'il contient : le même début, le même paquet, rien à déchiffrer */
      const u = await aniPrend("pack"), iv = bibB64(u.subarray(16, 28)); ANI.at = Date.now(); ANI.sel = u.slice(0, 16); const meme = ANI.m && iv === ANI.iv; if (meme && !ANI.trou) { aniGarde(); return false; }
      const m = meme ? ANI.m : aniLit(JSON.parse(bibTD.decode(await bibDec(await aniCle(ANI.sel), u.subarray(16))))); if (!m) return false; const [ici, Q] = aniOrdre(m), neuf = !ANI.m;
      if (!meme) { if (!(await Promise.all(ici.map(f => aniTire(f, m)))).every(Boolean)) return false;
        for (const [f, z] of Object.entries(ANI.m?.files || {})) if (m.files[f]?.[0] !== z[0]) { URL.revokeObjectURL(ANI.u[f]); delete ANI.u[f]; delete ANI.k[f]; }
        ANI.m = m; ANI.iv = iv; ANI.trou = true; aniGarde(); aniStyle(true); caches.delete("tako-oeuvres-2"); /* les œuvres du musée, d'avant la 5.0 */
        /* la première fois, tout le monde commence par eux ; le fond d'avant reste à un geste (Profil › Fond d'écran) */
        { const b = bgPrefs(); if (!b.ani) { bgSave({...b, id:"oeuvres", ani:1}); bgMount(); } }
        ANI.vu = false; aniPose(neuf); }
      let ko = 0; const un = async () => { for (let f; (f = Q.shift());) if (!await aniTire(f, m)) { ko++; if (navigator.onLine === false || ko > 4) return; } }; await Promise.all([un(), un(), un(), un()]); if (ANI.m !== m) return true;
      ANI.trou = ko > 0 || Q.length > 0; aniGarde(); if (!ANI.trou) { const c = await caches.open(ANC), K = new Set(Object.keys(m.files).map(f => new URL(aniCleF(f), location.href).href)); for (const r of await c.keys()) if (!K.has(r.url)) await c.delete(r); }
      setTimeout(aniAvance, 900); return !meme;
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
function aniGarde(){ try { localStorage.setItem(ANK, JSON.stringify({at:ANI.at, av:VERSION, iv:ANI.iv, m:ANI.m, ...(ANI.trou ? {reste:1} : {})})); } catch {} }
const aniDans = ms => setTimeout(aniSuite, window.ANIMS ?? ms); /* ANIMS : le délai qu'imposent les essais */
addEventListener("load", () => { aniDans(ANI.m ? 2500 : 400); setTimeout(aniAvance, 1500); }); document.addEventListener("visibilitychange", () => { if (!document.hidden) aniDans(1500); }); addEventListener("online", () => aniDans(1500));
