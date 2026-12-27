/* ============================== LES ŒUVRES (4.1, 4.2) ==============================
   « Un peu plus d'âme quand même à l'app et d'artistique, là c'est juste des fonds unis avec écriture blanche. »
   Chaque page porte donc une vraie œuvre, japonaise, du Metropolitan Museum of Art (licence CC0, rien n'est dessiné ici).
   Une seule règle : l'or la nuit, l'encre le jour. Le fichier d'une scène est gris (oeuvres/<nom>.webp, où le gris dit la force du
   trait) ; on le teinte à l'écran selon le thème. D'une laque on a gardé la poudre d'or, d'une peinture l'encre : voir
   outils/oeuvres/fabrique.py.
     la scène   derrière la page, en plusieurs plans qui glissent à des vitesses différentes ; elle s'efface dès qu'on lit plus bas ;
     la lune    ta semaine. Elle se remplit à chaque séance, pleine quand tout est fait. Le jour, un soleil se lève de la même façon ;
     l'affiche  chaque cours a sa peinture, à l'encre noire sur sa couleur. (4.2 : elle remplace les gardes de sabre de la 4.1, « les pièces
                c'est moche ». Ne remettre ni objet rond, ni photo de métal.)
   Une œuvre dit toujours quelque chose : sur Le jour, elle annonce la séance (deux hommes au corps à corps pour le tapis, le tigre
   pour la salle…). Aucune n'est posée derrière un texte qu'on étudie. */
"use strict";

/* ---------- Les notices ---------- */
const OEUVRES = {
  baie:{n:"Baie au clair de lune", d:"boîte laquée à la poudre d'or, Japon, XIXᵉ siècle", id:45500},
  aube:{n:"Vol de corbeaux à l'aube", a:"Kawanabe Kyōsai", d:"encre sur soie, vers 1887", id:54611},
  soleil:{n:"Soleil levant", a:"Shibata Zeshin", d:"rouleau de soie, XIXᵉ siècle", id:57195},
  prise:{n:"Deux hommes au corps à corps", a:"Attribué à Hokusai", d:"encre sur papier, XVIIIᵉ–XIXᵉ siècle", id:57263},
  lutteurs:{n:"Deux lutteurs de sumo", a:"Utagawa Kuniteru", d:"encre sur papier, XIXᵉ siècle", id:45809},
  carpe:{n:"Carpe dans un tourbillon", a:"Kawanabe Kyōsai", d:"encre sur soie, vers 1887", id:54617},
  tigre:{n:"Tigre descendant d'un rocher", a:"Kawanabe Kyōsai", d:"encre sur papier, avant 1870", id:57229},
  origine:{n:"Nomi no Sukune et Taima no Kehaya, le premier combat de la légende", a:"Katsushika Hokusai", d:"dessin pour un livre, vers 1836", id:50915},
  tenaille:{n:"Shimamura Danjō, un ennemi sous chaque bras", a:"Katsushika Hokusai", d:"dessin pour un livre, vers 1836", id:50915},
  pierre:{n:"Fuwa Bansaku éprouve sa force sur un lion de pierre", a:"Katsushika Hokusai", d:"dessin pour un livre, vers 1836", id:50915},
  serpent:{n:"Wada Heita face au serpent géant", a:"Katsushika Hokusai", d:"dessin pour un livre, vers 1836", id:50915},
  tresors:{n:"Tawara Tōda reçoit les trésors du palais du Dragon", a:"Katsushika Hokusai", d:"dessin pour un livre, vers 1836", id:50915},
  rugit:{n:"Tigre rugissant", a:"École de Hokusai", d:"encre de Chine, XIXᵉ siècle", id:57300},
  oie:{n:"Oie sauvage en vol", a:"Watanabe Seitei", d:"encre sur soie, vers 1887", id:54674},
  chouette:{n:"Chouette sous la lune", a:"Soga Nichokuan", d:"encre sur papier, début du XVIIᵉ siècle", id:77198},
  aigle:{n:"Rapace sur une branche enneigée", a:"Kawanabe Kyōsai", d:"encre sur soie, vers 1887", id:54638},
  branche:{n:"Branche de prunier", a:"Kano Tan'yū", d:"encre sur papier, 1670", id:49099},
  grue:{n:"Grue dans les vagues, sous un pêcher", a:"Taki Katei", d:"encre sur soie, XIXᵉ siècle", id:57163},
  tortue:{n:"Tortue à longue queue", a:"Attribuée à Hokusai", d:"encre sur papier, XVIIIᵉ–XIXᵉ siècle", id:57252},
  fuji:{n:"Le mont Fuji", a:"Kawanabe Kyōsai", d:"encre sur soie, vers 1887", id:54610},
};
/* Les affiches des cours : la clé est le nom du fichier (oeuvres/a/). Elles sont données dans cet ordre */
const AFFICHES = {
  corbeau:{n:"Corbeau sur un rocher", a:"Kawanabe Kyōsai", d:"encre sur soie, vers 1887", id:54627},
  kintaro:{n:"Kintarō et la carpe géante", d:"estampe peinte à la main, XIXᵉ siècle", id:49102},
  faisan:{n:"Faisan et serpent", a:"École de Hokusai", d:"encre sur papier, XVIIIᵉ–XIXᵉ siècle", id:57278},
  grue:{n:"Grues", a:"Itō Jakuchū", d:"encre sur soie, 1795", id:53409},
  faucon:{n:"Faucon et sa proie", a:"Kano Tsunenobu", d:"encre et couleurs sur soie, XVIIᵉ–XVIIIᵉ siècle", id:45723},
  chat:{n:"Chat dans les roseaux", a:"Kawanabe Kyōsai", d:"encre sur soie, vers 1887", id:54626},
  neige:{n:"Corbeau en vol sous la neige", a:"Kawanabe Kyōsai", d:"encre sur soie, vers 1887", id:54640},
  herons:{n:"Aigrettes au bord de l'eau", a:"Sakai Hōitsu", d:"encre et couleurs sur soie, vers 1800", id:78135},
  lune:{n:"Corbeau et la lune", a:"Kawanabe Kyōsai", d:"encre sur soie, vers 1887", id:54631},
  automne:{n:"Oiseau sur une branche d'automne", a:"Watanabe Seitei", d:"encre et couleurs sur soie, vers 1887", id:54673},
  pins:{n:"Deux corbeaux sur un pin", a:"Kawanabe Kyōsai", d:"encre sur soie, vers 1887", id:54609},
  cerisier:{n:"Oiseau sur une branche en fleurs", a:"Watanabe Seitei", d:"encre et couleurs sur soie, vers 1887", id:54644},
  bambou:{n:"Corbeau sur un bambou", a:"Kawanabe Kyōsai", d:"encre sur soie, vers 1887", id:54618},
  saule:{n:"Corbeau et saule", a:"Kawanabe Kyōsai", d:"encre sur soie, 1887", id:54642},
};

/* ---------- Les scènes ----------
   Un plan : [fichier, x, y, largeur, vitesse, force, métal]. x, y et largeur dans un cadre de 390 de large, celui d'un iPhone, y depuis
   le bas de la barre d'état ; vitesse : 1 suit la page, 0 ne bouge pas. oeCadre pose ce cadre sur la page, à la bonne échelle. ciel : ce qu'il y a derrière sur Le jour (l'or des nuages, la brume rouge). */
const CIEL = {nuit:[["poudre", -92, 60, 560, .3, .85]], jour:[["brume", 0, -40, 390, .2, .42, "rouge"]]};
const SCENES = {
  baie:{nuit:[["baie-mer", -8, 62, 344, .55, 1], ["baie-pins", 64, 232, 390, .85, 1]], jour:[["vol", 22, 108, 146, .5, 1], ["aube", 128, 168, 440, .85, 1]]},
  prise:[["prise", -58, 84, 392, .85, 1]],
  lutteurs:[["lutteurs", -206, 92, 640, .85, 1]],
  origine:[["origine", -18, 84, 424, .85, 1]],
  tenaille:[["tenaille", -64, 84, 446, .85, 1]],
  carpe:[["carpe", -34, 30, 330, .8, 1]],
  serpent:[["serpent", -104, 88, 452, .85, 1]],
  pierre:[["pierre", -34, 84, 424, .85, 1]],
  tresors:[["tresors", 118, -30, 284, .8, 1]],
  tigre:[["tigre", -124, 66, 540, .85, 1]],
  oie:[["oie", -30, 44, 330, .55, 1]],
  chouette:[["chouette", 0, 96, 262, .85, 1]],
  aigle:[["aigle", 92, 14, 312, .8, 1]],
  branche:[["branche", 96, 30, 322, .8, 1]],
  dojo:[["tortue", 92, 22, 318, .8, 1]], /* l'affiche du cours en cours passe devant */
  profil:[["baie-mer", 92, -44, 360, .7, 1]],
  grue:[["grue", 0, -66, 400, .8, 1]],
  fuji:[["fuji", 96, -60, 330, .8, 1]],
  rugit:[["rugit", -12, 92, 372, .85, 1]],
};
/* Quelle scène, sur quelle page. Une page où l'on étudie (fiche, cartes, quiz, plan) n'en a pas. */
const OE_GENRE = {salle:["tigre", "pierre", "rugit"], cardio:["oie"], mobilite:["chouette"], souple:["carpe", "serpent"], dur:["prise", "lutteurs", "tenaille", "origine"]};
/* Plusieurs œuvres pour un même genre : elles se relaient, une par jour */
const oeGenre = (s, d = today()) => { if (!s) return "baie"; const L = OE_GENRE[s.type === "combat" ? (s.mode === "flow" || s.mode === "technique" ? "souple" : "dur") : s.type] || OE_GENRE.dur; return L[Math.round(pd(d) / 864e5) % L.length]; };
const oeAttend = () => { try { const id = JSON.parse(localStorage.getItem(BGK) || "{}").id; return !!BGP[id] && !BGS[id] && !!localStorage.getItem(BGPK); } catch { return false; } };
function oeNom(){
  if (aniOn()) return null; /* 4.3 : quand les héros sont là, ce sont eux (anime.js) */
  if (bgPrefs().id === "aucun" || state.onb) return null; /* « Uni » : aucune scène, nulle part */ const t = state.tab, s = state.sub;
  /* un fond choisi prend la place de l'œuvre sur Le jour, même un fond privé qui n'est pas encore déchiffré */
  if (t === "jour") return s ? s === "bilan" ? "jour:origine" : s === "yagura" ? "jour:" + ({pousse:"tigre", tiens:"carpe", recup:"baie"}[ygState().etat] || "chouette") : null : document.body.classList.contains("bg-on") || oeAttend() || state.reorder ? null : pastDay() ? "baie" : "jour:" + (compOn(today()) ? "rugit" : oeGenre(sessOn(today()).find(z => !sessDone(z))));
  if (t === "seances") return state.mode || s && pastDay() ? null : !s ? "aigle" : S(s) ? "seance:" + oeGenre(S(s)) : null;
  if (t === "jeu") return state.crf || state.jxEdit || s ? null : "branche"; /* un plan ouvert, même vide, se lit seul */
  if (t === "ecole") return !s ? "dojo" : s === "positions" ? "seance:lutteurs" : null;
  if (t === "nutrition") return s ? null : "grue";
  if (t === "progres") return s ? null : "fuji";
  if (t === "profil") return s === "comp" ? "seance:rugit" : !s ? "profil" : null;
  return null;
}

/* ---------- Teinter ----------
   L'or n'est pas une couleur : il va du bronze au blanc chaud, selon la force du trait et l'endroit où la lumière tombe. */
const OE = {im:{}, t:new Map(), px:0, cle:null, el:null, f:{}, raf:0, net:new Map()}, METAL = {};
const oeSombre = () => /dark/.test(getComputedStyle(document.body).colorScheme) || !getComputedStyle(document.body).colorScheme && themeNuit();
const oeFichier = f => OE.im[f] ||= new Promise((ok, ko) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => { delete OE.im[f]; ko(new Error("œuvre absente : " + f)); }; i.src = `oeuvres/${f}.webp`; });
function oeMetal(m){ if (METAL[m]) return METAL[m];
  const L = new Uint32Array(8192), C = {or:[[150, 108, 58], [214, 175, 116], [250, 230, 186]], encre:[[92, 98, 122], [34, 39, 64], [16, 20, 42]], rouge:[[228, 108, 80], [216, 66, 42], [206, 48, 28]]}[m];
  for (let b = 0; b < 32; b++) for (let t = 0; t < 256; t++) { const k = m === "or" ? t / 255 * .6 + (.5 + .5 * Math.cos(b / 16 * Math.PI)) * .4 : t / 255, P = C[k < .5 ? 0 : 1], Q = C[k < .5 ? 1 : 2], z = k < .5 ? k * 2 : k * 2 - 1, c = i => Math.round(P[i] + (Q[i] - P[i]) * z);
    L[b << 8 | t] = (t << 24 | c(2) << 16 | c(1) << 8 | c(0)) >>> 0; }
  return METAL[m] = L; }
/* La même œuvre, à la même taille et dans le même métal, n'est teintée qu'une fois ; on en garde 12 millions de points */
function oeTeinte(f, im, W, H, m){
  const cle = [f, W, m].join("|"), vu = OE.t.get(cle); if (vu) { OE.t.delete(cle); OE.t.set(cle, vu); return vu; }
  const T = () => { const c = document.createElement("canvas"); c.width = W; c.height = H; return c; }, a = T(), x = a.getContext("2d", {willReadFrequently:true}); x.imageSmoothingQuality = "high"; x.drawImage(im, 0, 0, W, H);
  const D = x.getImageData(0, 0, W, H), d = new Uint32Array(D.data.buffer), L = oeMetal(m), p = 40 / W; let i = 0;
  for (let v = 0; v < H; v++) for (let u = 0; u < W; u++, i++) { const t = d[i] & 255; d[i] = t < 6 ? 0 : L[((u + v * .6) * p & 31) << 8 | t]; }
  x.putImageData(D, 0, 0); const cv = T(); cv.getContext("2d").drawImage(a, 0, 0); a.width = 0;
  OE.t.set(cle, cv); OE.px += W * H; for (const [k, z] of OE.t) { if (OE.px < 12e6 || k === cle) break; if (z.isConnected) continue; OE.px -= z.width * z.height; OE.t.delete(k); } return cv;
}

/* ---------- Poser la scène ----------
   Elle vit derrière la page, dans #aura : un nouveau rendu ne la touche pas, un changement de page la remplace en fondu. */
const oeHote = () => { const a = document.getElementById("aura"); if (!a) return null; let h = document.getElementById("oe"); if (!h) { h = document.createElement("div"); h.id = "oe"; a.append(h); } return h; };
/* Sur Le jour, l'œuvre a presque la moitié de l'écran ; sur la page d'une séance, elle est plus petite, plus haut, à droite du titre */
const oePlans = (nom, nuit) => { const [ou, n = ou] = nom.split(":"), S = SCENES[n], L = Array.isArray(S) ? S : S[nuit ? "nuit" : "jour"]; return ou === "jour" ? [...CIEL[nuit ? "nuit" : "jour"], ...L] : ou === "seance" ? L.map(([f, x, y, l, v, o, m]) => [f, x * .82 + 70, y * .82 - 68, l * .82, v, o, m]) : L; };
function oeSync(){
  aniSync(); if (aniOn() && !OE.cle) return; /* 4.3 */
  const h = oeHote(); if (!h) return; const nom = oeNom(), nuit = oeSombre(); if (!aniOn()) oeZone(!!nom); const cle = nom && [nom, nuit ? "nuit" : "jour", innerWidth].join("|");
  if (cle === OE.cle) { oeCadre(OE.el); oeBas(); return; } const premier = !OE.cle; OE.cle = cle; OE.el = null;
  h.querySelectorAll(".oe-s:not(.part)").forEach(e => { e.classList.add("part"); setTimeout(() => e.remove(), calm() ? 0 : 300); }); document.body.classList.toggle("oe-on", !!nom || !!ANI.el); if (!nom) return;
  const el = document.createElement("div"); el.className = "oe-s"; el.dataset.o = nom; h.append(el); OE.el = el; oeCadre(el); oeBas(); oeScroll();
  setTimeout(() => { if (OE.cle === cle) oePose(el, oePlans(nom, nuit), nuit, () => OE.cle === cle).then(ok => { if (!ok) return; oeScroll(); void el.offsetWidth; el.classList.add("la"); if (nom.startsWith("jour:")) oeReflet(el.lastElementChild?.firstChild, 420); }); }, premier ? 0 : 60);
}
/* La place que la scène prend en haut est dite sur la page elle-même (z0 : Le jour, z1 : un onglet, z2 : une page dessous) : celle qui s'en va
   garde la sienne jusqu'au bout. Sur le corps du document, elle changeait de hauteur d'un coup avant de s'effacer (4.3). */
function oeZone(on){ const v = view(), t = state.tab, s = !!state.sub; if (!v) return; const pf = t === "profil", pr = t === "progres"; v.classList.toggle("ze", on); v.classList.toggle("z0", on && t === "jour" && !s); v.classList.toggle("z1", on && !s && t !== "jour" && !pf && !pr); v.classList.toggle("z2", on && (s && !pr || pf)); }
/* Pose les plans dans el, un par image pour ne pas figer la page ; faux si on a changé de page entre-temps, ou hors ligne avant de
   les avoir vus une fois (la page reste unie) */
async function oePose(el, plans, nuit, vivant = () => el.isConnected){
  try { const P = await Promise.all(plans.map(async p => [p, await oeFichier(p[0])])), dens = clamp(devicePixelRatio || 1, 1, 2.6), u = oeU(el);
    for (const [[f, x, y, l, v, o, m], im] of P) { if (!vivant()) { el.remove(); return false; } const r = im.naturalHeight / im.naturalWidth, W = Math.min(im.naturalWidth, Math.round(l * u * dens)), cv = oeCopie(oeTeinte(f, im, W, Math.round(W * r), m || (nuit ? "or" : "encre")));
      const p = document.createElement("div"); p.className = "oe-p"; p.dataset.v = v; p.dataset.f = f; p.style.cssText = `left:calc(var(--u)*${x});top:calc(var(--y0,var(--safe-t)) + var(--u)*${y});width:calc(var(--u)*${l});aspect-ratio:${im.naturalWidth}/${im.naturalHeight};--o:${o};--e:${Math.round(26 * (v - .4))}px`; p.append(cv); el.append(p); await new Promise(r => setTimeout(r, 0)); }
    if (!vivant()) { el.remove(); return false; } return true;
  } catch { return false; }
}
/* La même œuvre peut être posée à deux endroits : une copie si la première est déjà à l'écran */
const oeCopie = cv => { if (!cv.isConnected) return cv; const c = document.createElement("canvas"); c.width = cv.width; c.height = cv.height; c.getContext("2d").drawImage(OE.net.get(cv) || cv, 0, 0); return c; };
const oeU = h => { const s = getComputedStyle(h).getPropertyValue("--u").trim(); if (/px$/.test(s) && !/calc|\(/.test(s)) return parseFloat(s); const t = document.createElement("i"); t.style.cssText = "position:absolute;width:calc(var(--u)*100)"; h.append(t); const w = t.offsetWidth / 100; t.remove(); return w || 1; };
/* Où est un bloc dans la page. Pas getBoundingClientRect : la page glisse encore quand elle vient d'arriver, et la mesure serait fausse */
const oePlace = e => { let x = 0, y = 0; for (; e && e.id !== "scroller"; e = e.offsetParent) { x += e.offsetLeft; y += e.offsetTop; } return {x, y}; };
/* Le cadre : sur Le jour, il s'accroche au bloc de la séance (la lune et l'œuvre se répondent), sinon au coin en haut à droite. Un écran
   bas ou étroit réduit tout d'un bloc, un PC l'agrandit. */
function oeCadre(el){ if (!el) return; const V = view(), w = innerWidth, h = V?.querySelector(".hero-s:has(>.rond),.hero-j"); let u, x, y = "";
  if (el.dataset.o.startsWith("jour:") && h?.offsetWidth) { const p = oePlace(h); u = w >= 700 ? (h.querySelector(".rond")?.offsetWidth || 236) / 156 : clamp(h.offsetHeight / 454, .72, w / 390); x = p.x + h.offsetWidth - 374 * u; y = p.y - 62 * u + "px"; }
  else { const b = V?.querySelector("header.top"); u = w >= 700 ? 1.42 : clamp(Math.min(w / 390, innerHeight / 844), .72, 1.2); x = (w >= 700 && b?.offsetWidth ? oePlace(b).x + b.offsetWidth + 16 : w) - 390 * u; }
  el.style.setProperty("--u", u.toFixed(3) + "px"); el.style.setProperty("--x0", Math.round(x) + "px"); if (y) el.style.setProperty("--y0", y); el.classList.toggle("large", w >= 700); el.classList.toggle("etroit", w < 700 && x > 3); }
/* Où la scène s'arrête : juste avant ce qui suit le bouton du jour ; ailleurs, sous l'en-tête */
function oeBas(){ const el = OE.el; if (!el) return; const n = view()?.querySelector(".jr-prog"), b = el.dataset.o.startsWith("jour:") && n ? Math.round(oePlace(n).y + n.offsetHeight + 26) : el.dataset.o === "dojo" ? 420 : 0; el.style.setProperty("--bas", b ? b + "px" : ""); }
/* En défilant, la scène reste un peu en arrière, chaque plan à sa vitesse, et s'efface : plus bas, on lit */
function oeScroll(){ OE.raf = 0; const el = OE.el, sc = $("#scroller"); if (!el || !sc) return; const y = clamp(sc.scrollTop, -90, 900), f = state.tab === "jour" ? 300 : 170, o = y <= 6 ? 1 : Math.max(0, 1 - (y - 6) / f);
  el.style.opacity = el.classList.contains("la") || !o ? o.toFixed(3) : ""; el.style.visibility = o ? "" : "hidden"; if (!o) return; const c = calm() ? 1 : 0; el.style.transform = `translate3d(0,${(-y * .85).toFixed(1)}px,0)`;
  for (const p of el.children) p.style.translate = c ? "" : `0 ${(y * (.85 - p.dataset.v)).toFixed(1)}px`; }
document.fonts?.ready.then(() => { oeCadre(OE.el); oeBas(); }); /* au premier lancement, la police arrive après la page et change la hauteur des titres */
addEventListener("DOMContentLoaded", () => $("#scroller")?.addEventListener("scroll", () => { if (OE.el && !OE.raf) OE.raf = requestAnimationFrame(oeScroll); }, {passive:true}));
addEventListener("resize", () => { clearTimeout(OE.rz); OE.rz = setTimeout(() => { if (typeof state !== "undefined" && !state.onb) oeSync(); luneTout(); }, 160); });
/* Un reflet passe une fois sur l'or, et seulement sur l'or */
function oeReflet(cv, delai = 0){
  if (!cv?.isConnected || !cv.getContext || calm() || !oeSombre() || OE.net.has(cv)) return; const W = cv.width, H = cv.height, c = cv.getContext("2d"), k = document.createElement("canvas"); k.width = W; k.height = H; k.getContext("2d").drawImage(cv, 0, 0); OE.net.set(cv, k); /* l'œuvre sans reflet, pour qui la copierait pendant ce temps */ const t0 = performance.now() + delai, D = 1500, L = W * .5;
  const fin = () => { c.globalCompositeOperation = "source-over"; c.clearRect(0, 0, W, H); c.drawImage(k, 0, 0); OE.net.delete(cv); k.width = 0; };
  (function pas(){ const t = (performance.now() - t0) / D; if (t >= 1 || !cv.isConnected) return fin(); if (t > 0) { const e = t < .5 ? 2 * t * t : 1 - (2 - 2 * t) ** 2 / 2, x = -L * 2 + e * (W + H * .5 + L * 3); c.globalCompositeOperation = "source-over"; c.clearRect(0, 0, W, H); c.drawImage(k, 0, 0); c.globalCompositeOperation = "source-atop";
      const g = c.createLinearGradient(x, 0, x + L, L * .45); g.addColorStop(0, "rgba(255,248,226,0)"); g.addColorStop(.5, "rgba(255,248,226,.62)"); g.addColorStop(1, "rgba(255,248,226,0)"); c.fillStyle = g; c.fillRect(0, 0, W, H); } requestAnimationFrame(pas); })();
}

/* La grande scène : la laque entière (ou l'aube), derrière la fin d'une séance. poudre : la semaine est complète, l'or se pose grain à grain */
const GRANDE = {nuit:[["poudre", -92, 78, 560, 0, .9], ["baie-mer", -46, 214, 392, 0, 1], ["baie-pins", 58, 262, 420, 0, 1]], jour:[["brume", -20, -10, 430, 0, .5, "rouge"], ["vol", 24, 196, 176, 0, 1], ["aube", 96, 236, 500, 0, 1]]};
function oeGrande(el){ if (!el || bgPrefs().id === "aucun" || aniOn()) return; const nuit = oeSombre(); oePose(el, GRANDE[nuit ? "nuit" : "jour"], nuit).then(ok => { if (!ok) return; void el.offsetWidth; el.classList.add("la"); oeReflet(el.lastElementChild?.firstChild, 700); }); }

/* ---------- La lune et le soleil ----------
   La lune est celle de la boîte laquée : on lui rend ses phases, comme sur une montre. p, la part de la semaine déjà faite, est
   la part éclairée du disque. Le jour, le soleil de Zeshin sort de la brume de la même façon, par le haut. */
/* la hauteur du disque qu'il faut découvrir pour en voir la part p */
function soleilH(p){ let a = 0, b = 1; for (let i = 0; i < 24; i++) { const h = (a + b) / 2, c = 1 - 2 * h; if ((Math.acos(c) - c * Math.sqrt(1 - c * c)) / Math.PI < p) a = h; else b = h; } return (a + b) / 2; }
function lunePeint(cv, base, p, nuit){
  const N = cv.width, c = cv.getContext("2d"), D = c.createImageData(N, N), d = D.data, s = base.data, R = N / 2 * .975, ca = 2 * p - 1, sa = 2 * Math.sqrt(Math.max(0, p * (1 - p))), tx = Math.cos(.36), ty = Math.sin(.36), lim = p <= 0 ? -1 : .012 + soleilH(p) * .976;
  for (let y = 0, i = 0; y < N; y++) for (let x = 0; x < N; x++, i += 4) { const A = s[i + 3]; if (!A) continue; const X = (x + .5 - N / 2) / R, Y = (y + .5 - N / 2) / R, q = X * X + Y * Y; let v;
    if (nuit) { const Z = Math.sqrt(Math.max(0, 1 - q)); v = p >= 1 ? 1 : clamp(((X * tx + Y * ty) * sa + Z * ca + .03) / .3, 0, 1); const e = .07 + .93 * v + (q > .86 ? (q - .86) * .5 * (1 - v) : 0); d[i] = s[i] * e + 12 * (1 - v); d[i + 1] = s[i + 1] * e + 14 * (1 - v); d[i + 2] = s[i + 2] * e + 30 * (1 - v); d[i + 3] = A * (.82 + .18 * v); }
    else { v = p >= 1 ? 1 : clamp((lim - (y + .5) / N + (A / 255 - .86) * .55) / .07 + .5, 0, 1); d[i] = s[i]; d[i + 1] = s[i + 1]; d[i + 2] = s[i + 2]; d[i + 3] = A * (.1 + .9 * v); } }
  c.putImageData(D, 0, 0);
}
async function luneBase(N, nuit){ const k = N + (nuit ? "n" : "j"); if (OE.lb?.k === k) return OE.lb.d; const f = nuit ? "lune" : "soleil", im = await oeFichier(f), t = oeTeinte(f, im, N, N, nuit ? "or" : "rouge"), a = document.createElement("canvas"); a.width = a.height = N; const x = a.getContext("2d", {willReadFrequently:true}); x.drawImage(t, 0, 0); OE.lb = {k, d:x.getImageData(0, 0, N, N)}; return OE.lb.d; }
/* La lune que la page vient d'écrire : elle part de ce qu'on a vu la dernière fois et va jusqu'où en est la semaine */
async function lune(cv){
  const W = cv.clientWidth; if (!W) return; const p = clamp(+cv.dataset.p || 0, 0, 1), id = cv.dataset.id || "sem", nuit = oeSombre(), N = Math.round(W * clamp(devicePixelRatio || 1, 1, 3)), de = cv.dataset.de != null ? +cv.dataset.de : OE.f[id] ?? p; let base; try { base = await luneBase(N, nuit); } catch { return; }
  if (!cv.isConnected) return; cv.width = cv.height = N; OE.f[id] = p; if (calm() || Math.abs(de - p) < .004) return lunePeint(cv, base, p, nuit);
  const t0 = performance.now() + (cv.dataset.de != null ? 520 : 120); lunePeint(cv, base, de, nuit); (function pas(){ if (!cv.isConnected) return; const t = clamp((performance.now() - t0) / 1100, 0, 1), e = 1 - (1 - t) ** 3; if (t > 0) lunePeint(cv, base, de + (p - de) * e, nuit); if (t < 1) requestAnimationFrame(pas); })();
}
function luneTout(root = document.body){ root.querySelectorAll("canvas.rd-l").forEach(lune); }
const luneHtml = (p, o = {}) => `<canvas class="rd-l" data-p="${p.toFixed(4)}"${o.id ? ` data-id="${esc(o.id)}"` : ""}${o.de != null ? ` data-de="${o.de.toFixed(4)}"` : ""} aria-hidden="true"></canvas>`;

/* ---------- Les affiches ----------
   Une par cours, pour toujours, sans doublon tant qu'il en reste. Un cours qu'on n'a pas encore (chez les amis) a la sienne aussi, tirée
   de son nom, sans rien écrire. */
const AFF_K = Object.keys(AFFICHES), affHash = id => AFF_K[([...String(id)].reduce((s, c) => s * 33 + c.charCodeAt(0) | 0, 7) >>> 0) % AFF_K.length];
function affOf(id){ const M = P().aff ||= {}; if (AFFICHES[M[id]]) return M[id]; const n = AFF_K.map(k => Object.entries(M).filter(([c, x]) => x === k && c !== id && vidOf(c)).length); M[id] = AFF_K[n.indexOf(Math.min(...n))]; persist(); return M[id]; }
const affDe = id => { const v = vidOf(id) || (typeof bibMine === "function" && bibMine(id)) || VIDEOS.find(x => P().bibOut?.[x.id]?.id === id); return v ? affOf(v.id) : affHash(id); };
const affImg = k => `<img class="cv-im" src="oeuvres/a/${k}.webp" alt="" width="720" height="960" decoding="async" draggable="false">`;

/* ---------- Les voir de près ----------
   Profil › À propos › Les œuvres : chaque tableau en grand, avec sa notice, puis les affiches et le cours qui les porte. */
const MET = id => `https://www.metmuseum.org/art/collection/search/${id}`;
const oeMaj = t => t.charAt(0).toUpperCase() + t.slice(1), oeNotice = o => `<b>${esc(o.n)}</b><small>${esc(o.a ? `${o.a}, ${o.d}` : oeMaj(o.d))}</small>`;
/* Une vignette : la scène teintée, recadrée sur ce qu'elle a de plus beau */
const OE_CADRE = {baie:[["baie-mer", -.05, .02, .74], ["baie-pins", .34, .1, .72]], aube:[["vol", .06, .14, .3], ["aube", .3, .06, .78]], soleil:null, prise:[["prise", .09, .04, .82]], origine:[["origine", .06, .02, .88]], lutteurs:[["lutteurs", -.06, .04, 1.12]], tenaille:[["tenaille", .1, .0, .8]], carpe:[["carpe", .1, -.36, .84]], serpent:[["serpent", .1, .02, .8]], tigre:[["tigre", -.06, .06, 1.1]], pierre:[["pierre", .1, .02, .8]], rugit:[["rugit", .14, .02, .76]], oie:[["oie", .16, .02, .7]], chouette:[["chouette", .3, -.08, .44]], aigle:[["aigle", .2, -.08, .66]], branche:[["branche", .02, .1, .96]], grue:[["grue", .03, -.06, .94]], fuji:[["fuji", .18, -.36, .7]], tresors:[["tresors", .22, -.02, .58]], tortue:[["tortue", .06, .04, .88]]};
async function oeVignette(cv){
  const k = cv.dataset.oe, W = cv.width = Math.round(cv.clientWidth * clamp(devicePixelRatio || 1, 1, 2)), H = cv.height = Math.round(cv.clientHeight * W / cv.clientWidth), c = cv.getContext("2d"), nuit = oeSombre();
  try { if (k === "soleil") { const s = Math.round(H * .74), b = await oeFichier("brume"), i = await oeFichier("soleil"); if (!cv.isConnected) return; c.globalAlpha = .5; c.drawImage(oeTeinte("brume", b, 600, 600, "rouge"), 0, -H * .3, W, W * .9); c.globalAlpha = 1; c.drawImage(oeTeinte("soleil", i, 380, 380, "rouge"), (W - s) / 2, (H - s) / 2, s, s); return; }
    const haut = H > W; /* la vignette du fond d'écran est debout */
    for (const [f, x, y, l] of haut && k === "baie" ? [["baie-mer", -.08, .3, .9], ["baie-pins", .12, .42, 1.06]] : OE_CADRE[k] || []) { const im = await oeFichier(f); if (!cv.isConnected) return; const w = Math.round(W * l), h = Math.round(w * im.naturalHeight / im.naturalWidth); c.drawImage(oeTeinte(f, im, Math.min(w, im.naturalWidth), Math.round(Math.min(w, im.naturalWidth) * h / w), nuit ? "or" : "encre"), W * x, H * y, w, h); }
    if (k === "baie") { const l = await oeFichier("lune"), s = Math.round(haut ? W * .42 : H * .4); c.drawImage(oeTeinte("lune", l, 340, 340, nuit ? "or" : "encre"), W * .48, H * (haut ? .1 : .08), s, s); } } catch {}
}
/* une par une, celles qu'on voit d'abord */
function oeVignettes(root = view()){ const L = [...root.querySelectorAll("canvas[data-oe]")]; if (!L.length) return; const io = new IntersectionObserver(E => E.forEach(e => { if (e.isIntersecting) { io.unobserve(e.target); oeVignette(e.target); } }), {root:null, rootMargin:"300px"}); L.forEach(e => io.observe(e)); }
const affCase = (k, id, x) => `<button class="af-c" ${x}><span class="cvz" style="${id ? pigSt(id) : `--cv:${PIG[AFF_K.indexOf(k) % PIG.length]};--cve:#f5f1e8`}">${affImg(k)}</span><b>${esc(AFFICHES[k].n)}</b>`;
function renderOeuvres(){
  if (aniOn()) return aniRender();
  const porte = {}; VIDEOS.forEach(v => porte[affOf(v.id)] ||= v);
  view().innerHTML = backTo("profil", "À propos", "installer") + H("Les œuvres", "De vraies peintures et laques du Japon. Le Metropolitan Museum of Art, à New York, les offre à tous. La nuit, Tako les montre en or ; le jour, à l'encre.") + `
    <div class="oe-l">${Object.entries(OEUVRES).map(([k, o]) => `<a class="oe-c" href="${MET(o.id)}" target="_blank" rel="noopener"><canvas data-oe="${k}"></canvas><span>${oeNotice(o)}</span></a>`).join("")}</div>
    <section class="sec"><h2>Les affiches des cours</h2><p class="small">Chaque cours a la sienne. Pour en changer, touche-la sur la page du cours.</p>
    <div class="af-l">${AFF_K.map(k => `${affCase(k, porte[k]?.id, `data-act="aff-see" data-k="${k}"`)}${porte[k] ? `<small>${esc(cvNom(porte[k]))}</small>` : ""}</button>`).join("")}</div></section>`;
  requestAnimationFrame(() => oeVignettes());
}
/* Une affiche de près ; depuis un cours, on peut en choisir une autre */
function affSheet(k, cours){
  const o = AFFICHES[k], v = cours && vidOf(cours); if (!o) return;
  openSheet(`<div class="af-v cvz" style="${v ? pigSt(v.id) : `--cv:${PIG[AFF_K.indexOf(k) % PIG.length]};--cve:#f5f1e8`}">${affImg(k)}</div><h2>${esc(o.n)}</h2><p class="small af-n">${esc(o.a ? `${o.a}, ${o.d}` : oeMaj(o.d))}. The Metropolitan Museum of Art, New York.</p>
    ${v ? `<button class="btn block sec" data-act="aff-pick" data-k="${esc(cours)}">En choisir une autre pour ce cours</button>` : ""}<a class="btn block line" href="${MET(o.id)}" target="_blank" rel="noopener">La voir au musée</a>`);
}
function affChoix(cours){ const a = affOf(cours); openSheet(`<h2>L'affiche de ce cours</h2><div class="af-l">${AFF_K.map(k => `${affCase(k, cours, `data-act="aff-set" data-k="${k}" data-v="${esc(cours)}" aria-pressed="${k === a}"`)}</button>`).join("")}</div>`); }
function oeClick(a, b){
  if (a === "aff-see") { (aniOn() ? aniHSheet : affSheet)(b.dataset.k, b.dataset.v); return true; }
  if (a === "aff-pick") { (aniOn() ? aniHChoix : affChoix)(b.dataset.k); return true; }
  if (a === "aff-set") { (aniOn() ? P().hro ||= {} : P().aff ||= {})[b.dataset.v] = b.dataset.k; persist(); closeSheet(); render(); return true; }
  return false;
}

/* ---------- Hors ligne ----------
   Une fois l'app ouverte et tranquille, toutes les œuvres (environ 4 Mo) sont gardées sur l'appareil, une par une. Le service worker lit la même
   réserve (OCACHE dans sw.js : le même nom, à changer ensemble). */
const OE_RESERVE = "tako-oeuvres-2", oeToutes = () => [...new Set([CIEL, SCENES, GRANDE].flatMap(x => Object.values(x)).flatMap(s => Array.isArray(s) ? s : Object.values(s).flat()).map(x => x[0]).concat("lune", "soleil", AFF_K.map(k => "a/" + k)))];
async function oeReserve(){
  try { if (!window.caches || navigator.onLine === false || navigator.connection?.saveData || aniOn() || ANI.job || bgPrefs().id === "aucun") return 0; /* 4.4 : seulement là où les héros ne sont pas venus */ const c = await caches.open(OE_RESERVE); let n = 0;
    for (const f of oeToutes()) { const u = `oeuvres/${f}.webp`; if (await c.match(u)) continue; if (document.hidden) break; const r = await fetch(u, {priority:"low"}); if (r.ok) { await c.put(u, r); n++; } } return n; } catch { return 0; }
}
addEventListener("load", () => setTimeout(oeReserve, window.OEMS || 9000));
