/* Tako · pages/chercher.js
   ============================== RECHERCHER (2.143) ==============================
   Un seul champ pour tout : une position, une fiche, un mot du tapis (avec son sens, sur place), un cours, une technique de ton jeu,
   un exercice (avec ta dernière fois), une séance, un réglage. Les noms français et anglais se valent (« demi-garde » trouve aussi
   « half guard »), une faute de frappe se rattrape, et ce qui porte exactement ce nom passe d'abord.
   Sur PC : « / » ou Ctrl + K, les flèches, Entrée. */
"use strict";
const SR = {q:"", ix:null, sel:-1, all:null, res:null};
const SRK = "kuzushi.srch"; /* les derniers résultats ouverts, sur ce téléphone seulement */
const SR_G = [["pos", "Positions", 4], ["mot", "Vocabulaire", 2], ["fiche", "Fiches", 6], ["cours", "Cours", 3], ["jeu", "Ton jeu", 4], ["ex", "Exercices", 4], ["sess", "Séances", 4], ["app", "Dans Tako", 4]];

/* ---------- Les mots ---------- */
const SR_VIDE = new Set("le la les l un une des du de d en sur a au aux et ou ton ta tes son sa ses il je tu se s que qu qui pour avec dans par c est".split(" "));
/* Les mots utiles de la question, au singulier : « les gardes fermées » cherche garde + fermee */
const srMots = q => { const W = q.split(" ").filter(Boolean), K = W.filter(w => !SR_VIDE.has(w)); return (K.length ? K : W).map(w => w.length > 3 ? w.replace(/([^s])[sx]$/, "$1") : w); };
const srA = (t, w) => (" " + t).includes(" " + w);
/* Les noms d'un terme du lexique : l'anglais, l'écriture française, ce qu'elle a entre parenthèses, et ses variantes de plusieurs mots
   (« dessous », « hook » tout seuls aident Whisper, pas une recherche) */
const SR_CTX = /^(dessous|dessus|debout|défense|avant|cale|uke|une prise|le bon moment|souvent une erreur|abandonner|la soumission|contrôle au sol|cours vidéo|opposition réelle|serrer les genoux|(faire )?passer le bras.*)$/i;
const srNu = t => String(t || "").replace(/\s*\([^)]*\)/g, "").trim();
const srNoms = e => [e[1], srNu(e[2]), ...[...String(e[2]).matchAll(/\(([^)]*)\)/g)].map(m => m[1]).filter(x => !SR_CTX.test(x)), ...String(e[4] || "").split(",").filter(x => / /.test(x.trim()) && !/faux ami/i.test(x))].map(norm).filter(Boolean);
/* Un terme par écriture : « HQ : abréviation de headquarters » n'est qu'un autre nom de headquarters */
let srLex = null;
function srLexique(){
  if (srLex) return srLex; const M = new Map(), RV = /^(?:voir|abréviation|synonyme|nom anglais|orthographe(?: fautive)?|(?:autre|même) (?:nom|orthographe|chose|passage))(?: (?:de la |de l'|du |des |de |que |d')| )/i, renvoi = d => RV.test(d);
  LEX.forEach((e, i) => { const t = srNu(e[2]) || e[1], k = norm(t), z = M.get(k); if (!z) { M.set(k, {g:"mot", id:"mot:" + i, t, s:e[3], en:e[1], N:srNoms(e)}); return; } z.N.push(...srNoms(e)); if (renvoi(z.s) && !renvoi(e[3])) { z.s = e[3]; z.en = e[1]; } });
  M.forEach((z, k) => { z.N = [k, ...new Set(z.N.filter(n => n !== k))]; });
  /* « voir knee shield » n'est qu'un autre nom de knee shield : il rejoint ses noms */
  [...M].forEach(([k, z]) => { if (!renvoi(z.s)) return; const n = norm(srNu(String(z.s).replace(RV, ""))), c = [...M.values()].find(x => x !== z && x.N.includes(n) && !renvoi(x.s)); if (c) { c.N.push(...z.N.filter(y => !c.N.includes(y))); M.delete(k); } }); return srLex = [...M.values()];
}
/* Les mots expliqués dans tes cours, quand le lexique ne les a pas (« scoop grip ») */
function srTermes(){
  const vu = new Set(srLexique().flatMap(z => z.N)), out = [];
  VIDEOS.forEach(v => (v.termes || []).forEach(([a, b]) => { const k = norm(srNu(a)), d = lexSens(a, b); if (!k || !d || vu.has(k)) return; vu.add(k); out.push({g:"mot", id:"mot:" + k, t:a, s:d, en:a, N:[k]}); })); return out;
}
/* L'autre nom de ce qu'on cherche : « demi-garde » et « half guard », les mots mal entendus (« darce » pour « d'arce »),
   et ce que disent les instructeurs brésiliens ou espagnols (« montada ») */
function srAutres(q){
  const out = new Set(); srLexique().forEach(z => { if (z.N.includes(q)) z.N.forEach(n => out.add(n)); }); LEX_OUIE.forEach(([a, b]) => { if (norm(a) === q) out.add(norm(b)); });
  LEX_LANG.forEach(([t, L]) => { if (L.split(",").some(x => norm(x) === q)) { out.add(norm(t)); srLexique().find(z => z.N.includes(norm(t)))?.N.forEach(n => out.add(n)); } });
  out.delete(q); return [...out].slice(0, 6);
}

/* ---------- Ce qu'on peut trouver ---------- */
const SR_CLE = {moi:"prenom age taille poids sexe ceinture heures tapis profil", entrainement:"niveau materiel horaire cours bloc 12 semaines reprise pause debutant muscle prioritaire compter", comp:"competition tournoi date affutage categorie",
  corps:"douleur blessure mal genou epaule dos coude hanche cou", app:"son voix vibration coup doigt ouverture demarrage carte accueil verrouille veille", fond:"fond ecran image arriere plan oeuvre", rappels:"notification rappel alerte raccourci",
  donnees:"sauvegarde exporter importer restaurer icloud fichier changer telephone", guide:"aide guide ami expliquer", regles:"reserve progression bloc explication rir", "fiches-claude":"claude cle github jeton token ia analyse",
  montre:"apple watch montre frequence cardiaque sommeil", pc:"github ordinateur pc appareil synchroniser clavier", installer:"version mise a jour installer propos"};
function srPages(){
  const A = [["Thème clair ou sombre", "theme sombre clair noir blanc nuit jour mode dark couleur apparence", `data-act="tab" data-tab="profil"`, () => ({clair:"Clair", sombre:"Sombre"})[themeLu()] || "Comme ton téléphone"], ["Progrès", "courbe record charge mouvement calendrier statistique heures suivi", `data-act="go" data-tab="progres"`, () => suResume()], ["Ta semaine type", "ma semaine programme planning jours emploi temps ordre", `data-act="go" data-tab="seances" data-sub="semaine"`, () => "Ce qui revient, jour par jour"],
    ["Chrono de rounds", "minuteur timer round sparring repos", `data-act="rnd-open"`, () => rndTxt(rndSet())], ["Ton poids et tes calories", "peser pesee balance calorie kcal proteine manger objectif seche masse forme", `data-act="tab" data-tab="nutrition"`, () => `${f1(curW())} kg`],
    ["Récupération", "yagura fatigue fraicheur frais sommeil tour forme repos alleger lever pied muscle serie corps silhouette courbature", `data-act="go" data-tab="jour" data-sub="yagura"`, () => ygLigne()], ["Ta semaine", "bilan resume semaine dimanche reglage", `data-act="go" data-tab="jour" data-sub="bilan"`, () => "Ce que tu as fait, et la suite"], ["Mes exercices", "creer exercice etirement perso", `data-act="go-perso"`, () => "Ceux que tu as créés toi-même"],
    ["Nouvelle séance", "creer ajouter seance", `data-act="new-sess"`, () => "Salle, tapis, cardio ou étirements"], ["Bibliothèque", "cours amis partager prendre", `data-act="go" data-tab="ecole" data-sub="biblio"`, () => "Les cours de tes amis"], ["Ajouter un cours", "video youtube lien importer analyse fiches invitation coller", `data-act="c-add"`, () => "Un lien YouTube ou ta vidéo, Tako fait le reste"], ["Inviter un ami", "partager envoyer application cle lien", `data-act="aj-invite"`, () => "Lui envoyer Tako"]];
  if (!S(HX_ID)) A.push(["Ouvrir les hanches", "hanche mobilite souplesse adducteur fesse grand ecart papillon grenouille etirement test routine", `data-act="routine" data-k="hanche"`, () => "Un test, puis une routine qui se règle seule"]);
  if (revStudied().length) A.push(["Réviser tes fiches", "revision question quiz carte", `data-act="rev-day"`, () => { const n = revQueue().length; return n ? pl(n, "fiche") + " à revoir" : "Rien à revoir aujourd'hui"; }]);
  if (atOn()) A.push(["Par position", "position atlas plan cours", `data-act="go" data-tab="ecole" data-sub="positions"`, () => pl(pnTous().st.length, "position")]);
  return [...A.map(([t, m, a, s]) => ({g:"app", id:"app:" + t, t, s, a, N:[norm(t)], B:norm(t) + " " + m})), ...MENU.map(([k, t, , s]) => { const n = t || "À propos et mises à jour"; return {g:"app", id:"app:" + k, t:n, s, a:`data-act="go" data-tab="profil" data-sub="${k}"`, N:[norm(n)], B:norm(n) + " " + (SR_CLE[k] || "")}; })];
}
/* « 82,5 kg × 8, 8, 7, il y a 3 jours » : ta dernière fois, sans ouvrir la page */
const srFois = d => { const n = dayDiff(today(), d); return !n ? "aujourd'hui" : n === 1 ? "hier" : `il y a ${suAgo(d)}`; };
function srEx(e, dans){ const l = lastSets(e); return l ? `${suSets(e, l.sets)}, ${srFois(l.date)}` : dans || "Pas dans ton programme"; }
const srC = new WeakMap(); /* le texte d'une fiche, préparé une fois */
function srTexte(c){
  let x = srC.get(c); if (x) return x; const s = a => (a || []).map(d => Array.isArray(d) ? d[0] : d);
  x = [...s(c.steps || c.det), ...["err", "react", "next", "grip", "ctrl", "appui", "instr", "pourquoi", "voir", "vus"].flatMap(r => s(c[r])), c.idee, c.test].filter(t => typeof t === "string" && t).map(t => [norm(t), t]); srC.set(c, x); return x;
}
function srIndex(){
  const O = [...srLexique(), ...srTermes()], M = VIDEOS.length ? pnTous() : null, ou = new Map();
  if (M) { M.rows.forEach(z => { if (z.r === z.top) z.r.fis?.forEach(f => ou.set(f.join(":"), z.s.n)); }); M.st.forEach(s => s.notes.forEach(n => ou.set(n.v + ":" + n.i, s.n))); }
  if (M) M.st.forEach(s => O.push({g:"pos", id:s.id, t:s.n, s:atCompte(s), a:`data-act="go" data-tab="ecole" data-sub="${esc(atSub(s.id))}"`, N:[norm(s.n)]}));
  allFiches().forEach(({v, c, i, k}) => { const qui = vAuthor(v), note = vk(k).note, L = srTexte(c); O.push({g:"fiche", id:`fiche:${v.id}:${i}`, t:c.n, s:[ou.get(v.id + ":" + i), qui || v.n].filter(Boolean).join(" · "), a:`data-act="go" data-tab="ecole" data-sub="fiche:${esc(v.id)}:${i}"`, N:[norm(c.n)], B:norm(`${c.n} ${v.n} ${qui} ${c.pos || ""}`), L:note ? [[norm(note), "Ta note : " + note], ...L] : L}); });
  VIDEOS.forEach(v => O.push({g:"cours", id:"cours:" + v.id, t:v.n, s:[vAuthor(v), pl(v.ch.length, "fiche")].filter(Boolean).join(" · "), a:`data-act="go" data-tab="ecole" data-sub="video:${esc(v.id)}"`, N:[norm(v.n)], B:norm(`${v.n} ${v.a || ""}`)}));
  { const mine = new Set(Object.values(P().bibOut || {}).map(x => x.id)); if (bibOn()) (bibState.list || []).forEach(e => { if (!mine.has(e.id) && !bibMine(e.id) && !vidOf(e.id)) O.push({g:"cours", id:"bib:" + e.id, t:e.n, s:`Dans la Bibliothèque · ${pl(e.nf || 0, "fiche")}`, a:`data-act="bib-see" data-k="${esc(e.id)}"`, N:[norm(e.n)], B:norm(`${e.n} ${e.a || ""} ${e.by || ""}`), d:1}); }); }
  Object.entries(jGames()).forEach(([id, g]) => (g.e || []).forEach(e => { if (e.w !== "moi") return; const t = e.t ? techOf(e.t) : null, n = t?.n || e.n, s = (g.s || []).find(x => x.id === e.a); if (n) O.push({g:"jeu", id:"jeu:" + e.id, t:n, s:[s && !s.x ? "Depuis " + jLow(s.n) : "", mjNom(g.n)].filter(Boolean).join(" · "), a:`data-act="sr-jeu" data-k="${esc(id)}" data-v="${esc(e.id)}"`, N:[norm(n)], B:norm(`${n} ${s?.n || ""} ${t?.note || ""}`)}); }));
  (DB.techs || []).forEach(t => { if (!jPlaced(t.id) && !t.src && !t.srcR) O.push({g:"jeu", id:"tech:" + t.id, t:t.n, s:t.pos || "Tes techniques", a:`data-act="tech-edit" data-k="${esc(t.id)}"`, N:[norm(t.n)], B:norm(`${t.n} ${t.pos || ""} ${t.note || ""}`), tech:t.id}); });
  { const vu = new Set(), add = (e, dans, d) => { if (!e || vu.has(e.k)) return; vu.add(e.k); O.push({g:"ex", id:"ex:" + e.k, t:e.n, s:() => srEx(e, dans), a:`data-act="go" data-tab="progres" data-sub="m:${esc(e.k)}"`, N:[norm(e.n)], B:norm(`${e.n} ${e.sn || ""} ${CATALOG.GROUPS?.[e.g] || ""}`), d}); };
    allExercises().forEach(e => add(e, "Dans " + e.sn, 0)); (P().myEx || []).forEach(e => add(exFromCat(e.id || e.k), "Créé par toi", 0)); CATALOG.EX.forEach(e => add(exFromCat(e.id), "", 1)); }
  Object.values(DB.order || []).map(S).filter(Boolean).forEach(x => { const J = daily(x.id) ? "chaque jour" : dowsOf(x.id).map(d => DAYN[d].toLowerCase()).join(", "); O.push({g:"sess", id:"sess:" + x.id, t:x.name, s:[TYPES[x.type].n, J || "hors semaine"].join(" · "), a:`data-act="open" data-k="${esc(x.id)}"`, N:[norm(x.name)], B:norm(`${x.name} ${TYPES[x.type].n} ${J} ${(x.ex || []).map(e => e.n).join(" ")}`)}); });
  return [...O, ...srPages()];
}

/* ---------- Chercher ---------- */
/* 0 le nom exact, 1 son début, 2 chaque mot dans le nom, 3 au milieu d'un mot, 4 ailleurs (cours, position), 5 une ligne du texte */
function srNote(z, q, W){
  let s = 9; z.N.forEach((n, i) => { const r = n === q ? 0 : n.startsWith(q) ? 1 : W.every(w => srA(n, w)) ? 2 : W.every(w => w.length > 3 && n.includes(w)) ? 3 : 9; s = Math.min(s, r + (i ? .3 : 0)); });
  if (s < 4) return [s, ""]; if (z.B == null) return null;
  const R = W.filter(w => !srA(z.B, w)); if (!R.length) return [4, ""]; const l = (z.L || []).find(([x]) => R.every(w => srA(x, w))); return l ? [5, l[1]] : null;
}
function srPasse(q0){
  const Q = [[q0, 0], ...srAutres(q0).map(q => [q, .6])].map(([q, p]) => ({q, p, W:srMots(q)})), out = new Map();
  Q.forEach(({q, p, W}) => { if (!W.length) return; SR.ix.forEach(z => { if (p && z.g === "mot" && !z.N.includes(q)) return; const r = srNote(z, q, W); if (!r) return; const s = r[0] + p + (z.d ? .2 : 0), o = out.get(z); if (!o || s < o.s) out.set(z, {z, s, li:r[1], W}); }); });
  const R = SR_G.map(([g]) => ({g, L:[...out.values()].filter(o => o.z.g === g).sort((a, b) => a.s - b.s)})).filter(x => x.L.length); let n = 0;
  R.forEach(x => { n += x.L.length; }); return {R:R.sort((a, b) => Math.floor(a.L[0].s) - Math.floor(b.L[0].s)), n};
}
/* Deux mots à une lettre près (deux pour un mot long) */
function srEcart(a, b, max){
  if (Math.abs(a.length - b.length) > max) return 9; let p = Array.from({length:b.length + 1}, (_, i) => i);
  for (let i = 1; i <= a.length; i++) { const c = [i]; let m = i; for (let j = 1; j <= b.length; j++) { c[j] = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); m = Math.min(m, c[j]); } if (m > max) return 9; p = c; }
  return p[b.length];
}
function srCorrige(q){
  const V = new Set(); SR.ix.forEach(z => z.N.forEach(n => n.split(" ").forEach(w => { if (w.length > 3) V.add(w); }))); let ok = false;
  const W = q.split(" ").map(w => { if (w.length < 4 || SR_VIDE.has(w)) return w; let b = null, bd = 9; for (const x of V) { if (x.startsWith(w)) return w; const m = w.length > 6 ? 2 : 1, d = Math.min(srEcart(w, x, m), x.length > w.length ? srEcart(w, x.slice(0, w.length), m) + .5 : 9); if (d < bd) { bd = d; b = x; } } if (bd > 2) return w; ok = true; return b; });
  return ok ? W.join(" ") : null;
}
/* Tout ce qui répond à la question, par groupe ; le groupe où se trouve la meilleure réponse vient d'abord */
function srCherche(txt){
  SR.ix ||= srIndex(); const q = norm(txt); if (q.length < 2) return {R:[], n:0, q}; let r = srPasse(q);
  if (!r.n) { const c = srCorrige(q); if (c) { r = srPasse(c); r.fix = r.n ? c : null; } }
  /* rien avec tous les mots : le plus long d'entre eux qui donne quelque chose */
  if (!r.n) for (const w of srMots(q).sort((a, b) => b.length - a.length)) { if (w.length < 3 || w === q) continue; r = srPasse(w); if (r.n) { r.fix = w; break; } }
  return {...r, q};
}

/* ---------- L'écran ---------- */
/* Dans une ligne trouvée, les mots cherchés ressortent ; une ligne longue est coupée autour d'eux */
function srLigne(t, W){
  const T = [...String(t).matchAll(/[\p{L}\p{N}]+/gu)].filter(m => { const n = norm(m[0]); return W.some(w => n.startsWith(w)); }).map(m => [m.index, m.index + m[0].length]); let a = 0, z = t.length;
  if (t.length > 80 && T.length) { a = T[T.length - 1][1] < 76 ? 0 : Math.max(0, T[0][0] - 28); if (a) a = t.indexOf(" ", a) + 1; z = Math.min(t.length, a + 90); }
  let out = "", p = a; T.forEach(([x, y]) => { if (x < p || y > z) return; out += esc(t.slice(p, x)) + `<b>${esc(t.slice(x, y))}</b>`; p = y; }); return (a ? "…" : "") + out + esc(t.slice(p, z)) + (z < t.length ? "…" : "");
}
function srRang(o){
  const z = o.z, s = typeof z.s === "function" ? z.s() : z.s;
  if (z.g === "mot") return `<div class="sr-m"><b>${esc(jCap(z.t))}</b>${norm(z.en) !== norm(z.t) ? ` <i>${esc(z.en)}</i>` : ""}<p>${esc(jCap(s))}</p></div>`;
  return `<button class="sr-b" ${z.a} data-id="${esc(z.id)}"><span><b>${esc(z.t)}</b><small>${o.li ? srLigne(o.li, o.W) : esc(s)}</small></span>${I.chev}</button>`;
}
function srDraw(){
  const box = $("#ec-r"), inp = $("#ec-q"), x = $(".sr-c"); if (!box || !inp) return; SR.q = inp.value; if (x) x.hidden = !SR.q; SR.sel = -1; const r = SR.res = srCherche(SR.q); let h = "";
  if (r.q.length < 2) { const M = new Map(SR.ix.map(z => [z.id, z])), L = srVus().map(id => M.get(id)).filter(Boolean); h = L.length ? `<section class="sr-g"><h3>Récemment</h3>${L.map(z => srRang({z})).join("")}</section>` : `<p class="sr-0">Une position, une technique, un mot entendu en cours, un exercice, une séance, un réglage.</p>`; }
  else if (!r.n) h = `<p class="sr-0">Rien trouvé pour « ${esc(SR.q.trim())} ».</p>`;
  else h = (r.fix ? `<p class="sr-0 sr-f">Résultats pour « ${esc(r.fix)} »</p>` : "") + r.R.map(({g, L}) => { const [, t, m] = SR_G.find(x => x[0] === g), n = SR.all === g ? 60 : r.R.length === 1 ? Math.max(m, 12) : m, reste = L.length - n;
    return `<section class="sr-g"><h3>${t}</h3>${L.slice(0, n).map(srRang).join("")}${reste > 0 && SR.all !== g ? `<button class="sr-t" data-act="sr-all" data-k="${g}">Voir les ${L.length}</button>` : ""}</section>`; }).join("");
  box.innerHTML = h; frTypo(box); const n = $("#sr-n"); if (n) n.textContent = r.q.length < 2 ? "" : r.n ? pl(r.n, "résultat") : "Aucun résultat";
}
function srVus(){ try { const L = JSON.parse(localStorage.getItem(SRK) || "[]"); return Array.isArray(L) ? L : []; } catch { return []; } }
/* Ouvert par un toucher : le champ prend la main tout de suite, sinon l'iPhone garde son clavier fermé */
function srOpen(){
  if (state.onb || run || $("#ec-q")) return; SR.ix = null; SR.all = null;
  openSheet(`<div class="sr-h"><label class="sr-i">${I.search}<input id="ec-q" type="search" value="${esc(SR.q)}" placeholder="Rechercher" aria-label="Rechercher dans Tako" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="go"><button class="sr-c" data-act="sr-cls" aria-label="Effacer" hidden>${I.close}</button></label><button class="sr-x" data-act="close-sheet">Fermer</button></div><p class="vh" role="status" id="sr-n"></p><div class="sr-r" id="ec-r"></div>`, false);
  const inp = $("#ec-q"), box = $("#ec-r"), sh = inp.closest(".sheet"); sh.classList.add("sr"); sh.setAttribute("aria-label", "Rechercher"); if (!PC()) ambCopie(sh); inp.focus({preventScroll:true}); try { inp.setSelectionRange(0, 999); } catch {}
  inp.addEventListener("input", () => { SR.all = null; srDraw(); box.scrollTop = 0; });
  inp.addEventListener("keydown", ev => { const B = [...box.querySelectorAll(".sr-b")];
    if (ev.key === "Escape") { ev.preventDefault(); ev.stopPropagation(); closeSheet(); }
    else if ((ev.key === "ArrowDown" || ev.key === "ArrowUp") && B.length) { ev.preventDefault(); SR.sel = (SR.sel + (ev.key === "ArrowDown" ? 1 : B.length + (SR.sel < 0 ? 1 : 0) - 1)) % B.length; B.forEach((b, i) => b.classList.toggle("on", i === SR.sel)); B[SR.sel].scrollIntoView({block:"nearest"}); }
    else if (ev.key === "Enter") { ev.preventDefault(); const b = B[Math.max(0, SR.sel)]; if (b && SR.res?.n) b.click(); else if (b && SR.sel >= 0) b.click(); else inp.blur(); } });
  /* faire défiler les résultats range le clavier, comme dans les apps d'Apple */
  box.addEventListener("touchmove", () => { if (document.activeElement === inp) inp.blur(); }, {passive:true});
  box.addEventListener("click", ev => { const b = ev.target.closest(".sr-b"); if (!b) return; const L = [b.dataset.id, ...srVus().filter(x => x !== b.dataset.id)].slice(0, 6); try { localStorage.setItem(SRK, JSON.stringify(L)); } catch {} }, true);
  srDraw();
}
function srClick(a, k, v){
  if (a === "sr-all") { SR.all = k; srDraw(); return true; }
  if (a === "sr-cls") { const e = $("#ec-q"); e.value = ""; e.focus(); srDraw(); return true; }
  if (a === "sr-jeu") { if (!jGames()[k]) return true; P().jeuId = k; const M = pnJeu(k), z = M.rows.get("e:" + v); state.pnTo = z ? {st:z.s.id, o:z.top.id} : null; state.tab = state.tab === "jeu" ? "jeu" : state.tab; closeSheet(); state.crf = null; state.jxEdit = true; go("jeu"); return true; }
  return false;
}
document.addEventListener("keydown", ev => {
  const champ = /^(INPUT|TEXTAREA|SELECT)$/.test(ev.target?.tagName) || ev.target?.isContentEditable, k = (ev.ctrlKey || ev.metaKey) && !ev.altKey && !ev.shiftKey && /^k$/i.test(ev.key), s = ev.key === "/" && !ev.ctrlKey && !ev.metaKey && !ev.altKey && !champ;
  if (!k && !s || $("#scrim") || $("#fin") || run || state.onb) return; ev.preventDefault(); srOpen();
});

/* ce que font ses boutons */
agir({
  "ec-search": () => srOpen()
});
famille("sr-", (a, b, {k, v}) => srClick(a, k, v));
