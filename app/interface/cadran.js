/* Tako · interface/cadran.js
   Le cadran : un anneau, un segment par chose à faire ; et la plaque de chaque cours.
   ============================== LE CADRAN (4.0) ==============================
   La haute horlogerie d'art : un instrument exact, gravé à la main. La nuit, l'ivoire, une seule aiguille rouge.
     le cadran   des segments, un par chose à faire (les séances de ta semaine, les fiches d'un cours, les secondes d'un repos) :
                 l'ivoire dit ce qui est fait, le rouge où tu en es, l'or ce qui est complet ;
     la gravure  un guilloché au centre des cadrans et sur les plaques des cours : chaque cours a le sien, tracé à partir de ses
                 chapitres et de son nom, aucun n'est pareil ;
     le logo     Koro-sensei (4.5 ; avant, la pieuvre blanche) : icons/koro.webp pour l'ouverture, avatar.webp pour l'avatar. */
"use strict";
/* n segments sur un cercle de rayon r (dans un carré de 100), séparés d'un petit jour */
const cadPt = (a, r) => `${(50 + r * Math.sin(a)).toFixed(2)} ${(50 - r * Math.cos(a)).toFixed(2)}`;
function cadSegs(n, r){ const k = n + "|" + r, M = cadSegs.m ||= new Map(); if (M.has(k)) return M.get(k);
  const t = Math.PI * 2 / n, g = n < 2 ? 0 : Math.min(.075, t * .24), L = Array.from({length:n}, (_, i) => n < 2 ? `M${cadPt(0, r)}A${r} ${r} 0 1 1 ${cadPt(Math.PI * 1.9999, r)}` : `M${cadPt(i * t + g / 2, r)}A${r} ${r} 0 0 1 ${cadPt((i + 1) * t - g / 2, r)}`); M.set(k, L); return L; }
/* les soixante graduations, à l'intérieur des grands cadrans */
const CAD_MIN = Array.from({length:60}, (_, i) => `M${cadPt(i * Math.PI / 30, 43.6)}L${cadPt(i * Math.PI / 30, i % 5 ? 42.7 : 41.6)}`).join("");
/* anneau("sem", .4, {n:12}) : id, ce qu'il mesure (pour savoir s'il a avancé) ; p, l'avancée de 0 à 1.
   o.n : combien de segments (60 au plus) ; o.now : le suivant est l'aiguille ; o.vif : un grand cadran, qui s'allume segment par
   segment ; o.barre : le même, déroulé en réglette (le temps d'un round prend toute la place) ; o.w : l'épaisseur, en parts de cent ;
   o.cl : une classe. */
function anneau(id, p, o = {}){
  p = clamp(p || 0, 0, 1); const n = clamp(Math.round(o.n || 60), 1, 60), k = p > 0 ? Math.max(1, p >= 1 ? n : Math.min(n - 1, Math.round(p * n))) : 0, w = o.w || 2.1, S = o.barre ? Array.from({length:n}, (_, i) => `M${(i + .5) / n * 240} 0V10`) : cadSegs(n, 50 - w / 2 - .4), now = o.now && k < n;
  return `<i class="an${o.vif ? " vif" : ""}${p >= 1 && o.or !== false ? " or" : ""}${o.cl ? " " + o.cl : ""}" data-an="${esc(id)}" data-k="${k}" aria-hidden="true"><svg viewBox="0 0 ${o.barre ? "240 10" : "100 100"}" fill="none" ${o.barre ? `preserveAspectRatio="none" stroke-width="${(172 / n).toFixed(2)}"` : `stroke-width="${w}"`}>${o.vif ? (o.barre ? "" : `<path class="mn" d="${CAD_MIN}"/>`) + S.map((d, i) => `<path class="${i < k ? "lu" : i === k && now ? "ai" : "et"}" d="${d}"/>`).join("")
    : `<path class="et" d="${S.slice(k).join("") || "M0 0"}"/>${k ? `<path class="lu" d="${S.slice(0, k).join("")}"/>` : ""}`}</svg></i>`;
}
/* ---------- La gravure ----------
   Des cercles qui ondulent, chaque ligne un peu décalée de la précédente : le guilloché des cadrans de montre et des billets de banque.
   m : combien d'ondes ; ph : le décalage d'une ligne à l'autre ; x, y : le centre ; dr : l'écart des lignes ; a : la hauteur des ondes ;
   croit : elles grandissent en s'éloignant ; m2 : une seconde onde, plus petite. */
const gravure = o => `<i class="gv" data-gv="${[o.m, o.ph.toFixed(3), o.x ?? .5, o.y ?? .5, o.dr || 3, o.a || 2.6, o.croit ? 1 : 0, o.m2 || 0].join(",")}" aria-hidden="true"></i>`;
const CAD = {vu:{}, gv:new Map(), px:0, file:[]};
/* seul : ne poser que ce qui est déjà tracé ; rend vrai quand c'est fait */
function gvPose(e, seul){
  const W = e.offsetWidth, H = e.offsetHeight; if (!W || !H) return true; const st = getComputedStyle(e), col = st.getPropertyValue("--gv").trim(), omb = st.getPropertyValue("--gvo").trim(), cle = [e.dataset.gv, W, H, col].join("|"); let cv = CAD.gv.get(cle);
  if (cv && !cv.isConnected) { e.replaceChildren(cv); return true; } if (seul && !cv) return false;
  const d = W < 200 ? 2 : clamp(devicePixelRatio || 1, 2, 3), n = document.createElement("canvas"); n.width = W * d; n.height = H * d; const c = n.getContext("2d"); e.replaceChildren(n);
  if (cv) { c.drawImage(cv, 0, 0); return true; } /* le même est déjà à l'écran */
  const [m, ph, x, y, dr, a, croit, m2] = e.dataset.gv.split(",").map(Number), X = x * W, Y = y * H, far = Math.max(...[[0, 0], [W, 0], [0, H], [W, H]].map(([u, v]) => Math.hypot(u - X, v - Y))), N = Math.ceil(Math.min(far, W === H && x === .5 ? W / 2 : far) / dr) + 1;
  c.scale(d, d); c.translate(X, Y); c.lineWidth = .5; c.lineJoin = "round";
  for (let k = 0; k < N; k++) { const r0 = dr * (k + 1), A = a * (croit ? k / N : Math.min(1, k / 6)), pas = Math.min(300, Math.max(40, Math.round(r0 * .9), m * 7)), P = new Path2D();
    for (let i = 0; i <= pas; i++) { const t = i / pas * Math.PI * 2, r = r0 + A * Math.sin(m * t + k * ph) + (m2 ? A * .5 * Math.sin(m2 * t - k * ph * .7) : 0); P.lineTo(Math.cos(t) * r, Math.sin(t) * r); }
    if (omb && W > 90) { c.save(); c.translate(0, .5); c.strokeStyle = omb; c.stroke(P); c.restore(); } c.strokeStyle = col; c.stroke(P); }
  /* Safari compte la mémoire des dessins : on en garde 14 millions de points, les plus anciens s'en vont */
  CAD.gv.set(cle, n); CAD.px += n.width * n.height; for (const [k, z] of CAD.gv) { if (CAD.px < 14e6 || k === cle) break; CAD.px -= z.width * z.height; CAD.gv.delete(k); } return true;
}
/* Après un rendu. Un grand cadran s'allume, segment par segment ; déjà vu, seulement ce qui a avancé. Une gravure déjà
   tracée se repose tout de suite ; les autres attendent que la page soit affichée, puis viennent quelques-unes par image. */
function anAfter(root = view(), neuf = true){ if (!root) return;
  root.querySelectorAll(".an.vif[data-an]").forEach(e => { const id = e.dataset.an, k = +e.dataset.k, de = e.dataset.de != null ? +e.dataset.de : CAD.vu[id] ?? 0; CAD.vu[id] = k; if (!neuf || calm() || de >= k) return;
    [...e.querySelectorAll(".lu")].slice(de).forEach((s, i, L) => s.animate([{opacity:.12}, {opacity:1}], {duration:360, delay:(e.dataset.de != null ? 520 : 90) + i * Math.min(60, 620 / L.length), easing:"cubic-bezier(.2,.7,.2,1)", fill:"backwards"})); });
  const G = [...root.querySelectorAll(".gv")].filter(e => !e.firstChild && !gvPose(e, true)); CAD.file = CAD.file.filter(e => e.isConnected && !e.firstChild && !G.includes(e)).concat(G); if (!CAD.file.length) return;
  const suite = () => { const t = performance.now(); let e; while ((e = CAD.file.shift())) { if (e.isConnected && !e.firstChild) { gvPose(e); if (!calm()) e.animate([{opacity:0}, {opacity:1}], 260); } if (performance.now() - t > 6) break; } if (CAD.file.length) CAD.raf = requestAnimationFrame(suite); };
  cancelAnimationFrame(CAD.raf); clearTimeout(CAD.t); CAD.raf = requestAnimationFrame(() => { CAD.t = setTimeout(suite, 0); });
}
/* Ce que la page montre vraiment, clair ou sombre : un fond d'écran choisi peut l'imposer */
const oeSombre = () => /dark/.test(getComputedStyle(document.body).colorScheme) || !getComputedStyle(document.body).colorScheme && themeNuit();
/* Où est un bloc dans la page. Pas getBoundingClientRect : la page glisse encore quand elle vient d'arriver, et la mesure serait fausse */
const oePlace = e => { let x = 0, y = 0; for (; e && e.id !== "scroller"; e = e.offsetParent) { x += e.offsetLeft; y += e.offsetTop; } return {x, y}; };
/* Clair ou sombre, ou une fenêtre qui change de taille : les gravures se retracent */
function themeVu(){ aniTeinte(); document.querySelectorAll(".gv").forEach(e => e.replaceChildren()); anAfter(document.body, false); crvAll(); aniSync(); themeColor(); nStatus(); }
matchMedia("(prefers-color-scheme: dark)").addEventListener?.("change", () => setTimeout(themeVu, 70));
/* 4.2 : « Comment je remets le mode sombre ? » Profil › Thème. Gardé sur cet appareil, hors des sauvegardes (index.html le pose au lancement) */
function themeSet(t){ try { t ? localStorage.setItem("kuzushi.theme", t) : localStorage.removeItem("kuzushi.theme"); } catch {} themePose(); render(); themeVu(); }
addEventListener("resize", () => { clearTimeout(CAD.rz); CAD.rz = setTimeout(() => { document.querySelectorAll(".gv").forEach(e => { const c = e.firstChild; if (c && Math.abs(c.width / c.height - e.offsetWidth / e.offsetHeight) > .02) e.replaceChildren(); }); anAfter(document.body, false); }, 180); });
/* Un compte à rebours : les segments s'éteignent un à un, le temps au milieu. left et tot en secondes ; el : l'écran qui le montre.
   Le rouge vient dans les dernières secondes. */
function cdTour(el, left, tot, fin = 10){
  const R = el?.querySelector(".cdr"); if (!R) return; const S = R.querySelectorAll(".an path:not(.mn)"), n = S.length, k = tot > 0 && left > 0 ? Math.max(1, Math.ceil(left / tot * n - .001)) : 0, b = left <= fin && tot > fin * 1.5;
  R.classList.toggle("bientot", b); if (R._k === k && R._n === S[0]) return; R._k = k; R._n = S[0]; S.forEach((s, i) => { const c = i < k ? "lu" : "et"; if (s.getAttribute("class") !== c) s.setAttribute("class", c); });
}

/* ---------- Les plaques ----------
   Un cours, une teinte profonde pour toujours, sa gravure, le nom de l'instructeur, et un petit cadran à l'avancée du cours. */
const PIG = ["#7c2a22", "#15504f", "#6f4d18", "#2e3a86", "#3b3f52", "#5a2440", "#3d4c21"];
const pigOf = id => { const M = P().pig ||= {}; if (M[id] == null) { const n = PIG.map((_, i) => Object.entries(M).filter(([k, v]) => v === i && (k === id || vidOf(k))).length); M[id] = n.indexOf(Math.min(...n)); persist(); } return PIG[M[id] % PIG.length]; };
/* Un cours qu'on n'a pas encore (chez les amis) a lui aussi sa teinte, tirée de son nom, sans rien écrire ; le même cours dans la
   Bibliothèque et au Dojo a la même */
const pigHash = id => PIG[([...String(id)].reduce((s, c) => s * 31 + c.charCodeAt(0) | 0, 5) >>> 0) % PIG.length];
const pigDe = id => { if (aniOn()) return ANI.m.heros[aniHero(id)].c[0]; const v = vidOf(id) || (bibMine(id)) || VIDEOS.find(x => P().bibOut?.[x.id]?.id === id); return v ? pigOf(v.id) : pigHash(id); };
const pigSt = id => aniOn() ? aniHSt(aniHero(id)) : `--cv:${pigDe(id)};--cve:#f5f1e8`; /* 4.3 : la couleur vient du héros (heros.js) */
/* Le nom qui fait la plaque : l'instructeur, sinon le début du titre */
const cvNom = v => { const a = vAuthor(v) || v.a || ""; return (a && !/non nomm/i.test(a) ? a : String(v.n || "").split(/[:(,]/)[0]).trim(); };
/* ---------- Des mots à la bonne taille ----------
   EM : la largeur moyenne d'une lettre des titres, en parts de sa taille.
   En une, deux ou trois lignes, coupées aux espaces : la coupe qui donne les plus grosses lettres (max : la taille à ne pas dépasser ;
   k : la largeur disponible divisée par EM), et à taille égale celle qui prend le moins de lignes. */
const EM = .545;
function cvLignes(t, max = 16, k = 84 / EM){ const M = t.split(/\s+/).filter(Boolean); let best = null;
  const va = (i, L) => { if (i === M.length) { const f = Math.min(max, k / Math.max(...L.map(x => x.length))); if (!best || f > best.f + .01 || f > best.f - .01 && L.length < best.L.length) best = {f, L}; return; }
    if (L.length < 3) va(i + 1, [...L, M[i]]); if (L.length) va(i + 1, [...L.slice(0, -1), L[L.length - 1] + " " + M[i]]); };
  va(0, []); return best ? best.L : [t]; }
/* la taille du nom, en part de la largeur de la plaque (cqw) : le mot le plus long tient toujours */
const cvTaille = (L, max = 16, l = 84) => Math.min(max, l / (Math.max(...L.map(x => x.length)) * EM)).toFixed(1);
/* La plus grande taille où un titre tient dans W × H (à 390 px de large) */
function grand(t, W, H, max, min = 22){
  const M = t.split(/\s+/), lg = Math.max(...M.map(x => x.length));
  for (let f = max; f > min; f--) { const c = W / (EM * f); if (lg > c) continue; let L = 1, n = 0;
    for (const w of M) if (n && n + 1 + w.length > c) { L++; n = w.length; } else n += (n ? 1 : 0) + w.length;
    if (L * f * 1.1 <= H) return `font-size:min(${f}px,${(f / 3.9).toFixed(1)}vw)`; }
  return `font-size:${min}px`;
}

/* ce que font ses boutons */
agir({
  theme: (b, {v}) => themeSet(v)
});
quand("dessine", () => anAfter(), 12);
/* Dans la recherche : « sombre », « mode clair », « thème auto » */
offre("faire", ({brut}) => { const m = /^(?:(?:mode|theme)\s+)?(sombre|nuit|noir|dark|clair|blanc|light|auto|automatique)$/.exec(brut), t = m && (/^(sombre|nuit|noir|dark)$/.test(m[1]) ? "sombre" : /^auto/.test(m[1]) ? "" : "clair"); return m && t !== (themeLu() || "") && {t:t ? `Passer en ${t}` : "Suivre le thème du téléphone", s:"Toute l'app, tout de suite", fort:1, fait:() => themeSet(t)}; }, 60);
offre("trouver", () => ({t:"Thème clair ou sombre", mots:"theme sombre clair noir blanc nuit jour mode dark couleur apparence", a:`data-act="tab" data-tab="profil"`, s:() => ({clair:"Clair", sombre:"Sombre"})[themeLu()] || "Comme ton téléphone"}));
