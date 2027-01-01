/* Tako · pages/seances/hanches.js
   Ouvrir les hanches : un test, puis trois étapes qui avancent toutes seules.
   ============================== OUVRIR LES HANCHES (4.14) ==============================
   Une routine qui se règle toute seule : on commence par ne plus rien pincer, puis on renforce en longueur, puis on entretient.
   Le test dit par où commencer : le téléphone, posé sur la cuisse, mesure l'ouverture ; quelques questions disent où ça gêne.
   Après chaque séance, une seule question ; le reste est décidé ici, dit en une phrase, et s'annule d'un toucher.

   D'où viennent les choix (lus à la source) :
   — L'ouverture coince souvent en haut et derrière, même sur une hanche normale : danseurs en grand écart, IRM (Duthon 2013, PMID 23332372).
     L'inclinaison du bassin déplace cette butée (Patel 2020, PMID 31599764). Que sortir les fesses soulage une ouverture en grenouille,
     ce sont les professeurs de souplesse qui le disent, pas une étude : d'où le test, qui le vérifie sur soi.
   — Pas d'étirement forcé en bout de course sur une hanche qui coince (Wall 2016, PMC5036255) ; trois mois d'exercices au moins (Kemp 2020, PMID 31732651).
   — Souplesse : rien de plus à gagner au-delà de 4 min par séance et 10 min par semaine, et tirer plus fort ne change rien (Ingram 2025, PMID 39614059).
   — Le Copenhague : huit semaines, l'ouverture gagne 7 %, et tout repart en quatre semaines d'arrêt (PMC9180184) : d'où l'entretien.
   — Deux positions, parce qu'une seule ne suffit pas : hanche pliée pour l'arrière du grand adducteur (Ogawa 2020, PMID 32019680),
     hanche tendue pour le long adducteur (Kato 2023, J-STAGE jjcsm 31-3, 467).
   — Mal sur le côté en moins de 30 s sur une jambe : le tendon du fessier (Grimaldi 2017, PMID 27633027). Un genou nettement plus haut
     que l'autre : la forme de l'os (Trindade 2019, PMID 29959447 : 4 cm, soit environ 6°).
   Le repère de 20° est calculé : 13 à 15 cm sous le genou chez des sportifs (PMID 28185809, 32957033) pour une cuisse de 42 cm.

   P().hx = {e:étape 1 à 3, du:son premier jour, f:{date:0 rien, 1 un peu, 2 ça a pincé}, t:[tests], np:1 si les étirements en pause sont remis} */
"use strict";
/* La question de fin de séance, dans la page « c'est fait » (mouvements.js) */
const hxQ = x => x.id === HX_ID ? `<div class="hx-q" role="group" aria-label="Ta hanche pendant la séance"><p>Et ta hanche, pendant la séance ?</p><div>${[["Rien senti", 0], ["Un peu", 1], ["Ça a pincé", 2]].map(([l, v]) => `<button data-act="hx-f" data-v="${v}">${l}</button>`).join("")}</div></div>` : "";
const HX_YT = v => `<div class="hx-yt"><iframe src="https://www.youtube-nocookie.com/embed/${v}?playsinline=1&rel=0&autoplay=1&mute=1&loop=1&playlist=${v}" title="Le geste en vidéo" allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen></iframe></div>`;
const hxGeste = x => x.yt ? `<button class="btn sm hx-v" data-act="hx-yt" data-v="${x.yt}">${I.play}Voir le geste</button>` : "";
function hxMesures(){
  const T = hx().t.filter(t => t.g != null && t.d != null), z = T[T.length - 1], a = T[0]; if (!z) return "";
  const c = (n, k) => { const dl = T.length > 1 ? a[k] - z[k] : 0; return `<div><b>${z[k]}°</b><span>Genou ${n}</span>${Math.abs(dl) >= 2 ? `<em class="${dl > 0 ? "ok" : ""}">${dl > 0 ? `${dl}° de gagné${dl > 1 ? "s" : ""}` : `${-dl}° de perdu${dl < -1 ? "s" : ""}`}</em>` : ""}</div>`; };
  return `<div class="hx-m">${c("gauche", "g")}${c("droit", "d")}</div><p class="small">Au-dessus du sol, en papillon sur le dos. Plus c'est bas, plus tu es ouvert ; un sportif souple est autour de ${HX_REP}°.</p>`;
}
function renderHanche(x){
  if (state.mode === "test") return hxTest();
  const h = hx(), E = HX[h.e], items = x.items.map(stretchOf).filter(Boolean), ph = mobPhases(x), d = getLog(wday(), x.id), done = !!d?.done, z = hxDern(), L = z && hxLit(z), stop = hxStop(), J = dowsOf(x.id), vieux = z && !pastDay() && dayDiff(today(), z.at) >= 21;
  const go = (cl, t) => `<button class="btn block ${cl} sl-go" data-act="run" data-k="${x.id}">${I.play}${t}</button>`, test = (cl, t) => `<button class="btn block ${cl} sl-go" data-act="hx-test">${t}</button>`;
  ecris(`${sessBack()}${pastBanner()}
  <header class="top"><div>${motSeance(x)}<p class="sub">${motReste(x)}${esc(E.n)} · ${phasesDur(ph)} min${J.length ? ` · ${J.length > 1 ? `${J.length} fois` : "une fois"} par semaine` : ""}</p></div><div class="sl-b">${decBtn(x)}</div></header>
  ${done ? doneLine(x, d) : ""}
  ${pastDay() ? "" : !z ? test("cta", "Faire le test, 3 minutes") + go("sec", "Commencer sans le test") : stop ? "" : go(done ? "sec" : "cta", done ? "Refaire" : "Commencer")}
  ${hxVoir() ? `<div class="alert"><b>Un mois, et ça gêne toujours.</b> Montre ta hanche à un kiné du sport ou à un médecin.</div>` : ""}
  ${z ? `<section class="sec hx-l"><h2>Ce que dit ton test</h2><h3>${esc(L.n)}</h3><p>${esc(L.t)}</p>${L.plus ? `<p>${esc(L.plus)}</p>` : ""}${stop ? `<button class="btn block" data-act="hx-ok">On m'a donné le feu vert</button>` : ""}${hxMesures()}<button class="btn sm" data-act="hx-test">${vieux ? "Trois semaines ont passé : refaire le test" : "Refaire le test"}</button><p class="small">Une piste, pas un diagnostic : seul un examen peut dire d'où ça vient.</p></section>` : `<p class="small sl-tip">Le test dit ce qui te limite et par où commencer. Il se fait au sol, avec une chaise pas loin.</p>`}
  <section class="sec"><h2>Le chemin</h2><ol class="hx-e">${[1, 2, 3].map(k => `<li class="${k === h.e ? "ici" : k < h.e ? "ok" : ""}"><b>${HX[k].n}</b><span>${esc(HX[k].but)}</span>${k === h.e ? `<em>${esc(hxOu())}</em>` : ""}</li>`).join("")}</ol></section>
  <section class="sec"><h2>Les exercices</h2><p class="small">Ça doit tirer à l'intérieur de la cuisse, jamais pincer sur le côté ou derrière. Si ça pince : moins loin, et les fesses plus sorties.</p><div class="st-l">${items.map(stCard).join("")}</div></section>
  <details class="fk-plus"><summary>Au tapis et dans la journée</summary><ul class="hx-u"><li><b>Continue à t'entraîner.</b> Une gêne jusqu'à 3 sur 10, partie le lendemain, est permise. Plus, ou encore là le matin : tu en as trop fait.</li><li><b>Garde papillon, rubber guard, grenouille.</b> Ouvre moins, sans que personne n'appuie sur tes genoux.</li><li><b>Avant le cours, bouge ; n'étire pas longtemps.</b> Les positions tenues se gardent pour après.</li><li><b>Assis, ne croise pas les jambes.</b> La nuit, sur le côté, un coussin entre les genoux.</li></ul></details>
  <details class="fk-plus"><summary>Quand montrer ta hanche</summary><ul class="hx-u">${HX_ALERTE.map(a => `<li>${esc(a)}</li>`).join("")}<li>Aucun mieux après six semaines de routine</li></ul></details>
  <details class="fk-plus"><summary>Pourquoi ces exercices</summary><ul class="hx-u">${HX_SRC.map(([t, u]) => `<li>${esc(t)} <a href="${u}" target="_blank" rel="noopener">L'étude</a></li>`).join("")}</ul></details>
  <button class="btn block line hx-del" style="color:var(--rouge)" data-act="del" data-v="sess" data-k="${HX_ID}">${I.trash}Supprimer la routine</button>`);
}
function hxOu(){
  const h = hx(), n = hxFaites().length, s = hxSuite();
  if (h.e === 1) { const r = Math.max(4 - n, 3 - s); return r > 0 ? `Encore ${r} séance${r > 1 ? "s" : ""} sans rien sentir` : "La prochaine séance décide"; }
  if (h.e === 2) { const w = Math.ceil(Math.max(0, 56 - dayDiff(today(), h.du)) / 7), r = Math.max(0, 16 - n); return w || r ? `Encore ${Math.max(w, Math.ceil(r / 3))} semaine${Math.max(w, Math.ceil(r / 3)) > 1 ? "s" : ""}` : "La prochaine séance décide"; }
  return "Tu y es : garde cette séance";
}
const HX_ALERTE = ["Le mal a commencé après un choc ou une chute, ou te fait boiter", "Il te réveille la nuit sans que tu bouges, ou s'accompagne de fièvre", "La jambe est engourdie, faible, ou fourmille vers le pied", "Le matin, plus de 30 minutes de raideur, qui part en bougeant et pas en te reposant"];
const HX_PM = "https://pubmed.ncbi.nlm.nih.gov/";
const HX_SRC = [
  ["Chez des danseurs en grand écart, la hanche coince en haut et derrière, même quand sa forme est normale.", HX_PM + "23332372/"],
  ["Rendre les adducteurs forts quand ils sont longs ouvre la hanche : 7 % en huit semaines de Copenhague, perdus en quatre semaines d'arrêt.", HX_PM + "35682148/"],
  ["Tirer plus fort ou plus longtemps ne sert à rien : dix minutes par semaine et par muscle suffisent, et les plus raides gagnent le plus.", HX_PM + "39614059/"],
  ["Les adducteurs ne s'étirent pas tous dans la même position : il en faut une hanche pliée, une hanche tendue.", HX_PM + "32019680/"],
  ["Sans opération, un peu plus d'une personne sur deux qui a mal à la hanche s'en dit satisfaite.", HX_PM + "36892224/"]
];

/* ---------- Le test ----------
   state.hxt = {k, r} ; r = {g, d, ou, cote, ut, jam, nerf, at}. Une question par écran, sans rien à écrire. */
const HX_OU = [["tire", "Ça tire à l'intérieur de la cuisse"], ["cote", "Ça pince sur le côté ou derrière la fesse"], ["aine", "Ça pince devant, à l'aine"], ["dos", "Ça gêne dans le bas du dos"], ["rien", "Rien ne gêne"]];
const HX_ETAPES = r => ["avant", "g", "d", "ou", ...(["cote", "aine", "dos"].includes(r.ou) ? ["quel"] : []), ...(r.ou === "cote" ? ["bassin", "jambe"] : []), ...(["cote", "dos"].includes(r.ou) ? ["nerf"] : [])];
function hxOpen(){ state.hxt = {k:"avant", r:{at:today()}}; state.mode = "test"; render(); toTop(); }
function hxNext(){ const T = state.hxt, E = HX_ETAPES(T.r), i = E.indexOf(T.k) + 1; hxLache(); if (i >= E.length) return hxFini(); T.k = E[i]; render(); toTop(); }
function hxTest(){
  const T = state.hxt; if (!T) { state.mode = null; return renderHanche(S(HX_ID)); }
  const r = T.r, E = HX_ETAPES(r), i = E.indexOf(T.k), cote = r.cote === "g" ? "gauche" : r.cote === "d" ? "droite" : "", C = (act, L) => `<div class="hx-c">${L.map(([v, l]) => `<button class="btn block sec" data-act="${act}" data-v="${v}">${l}</button>`).join("")}</div>`;
  const mes = (n, g) => [`Ouvre, côté ${n}`, `<ol class="hx-o">${g ? `<li>Allongé sur le dos, plantes des pieds l'une contre l'autre, laisse les genoux s'ouvrir. Ne pousse pas.</li>` : ""}<li>Pose le téléphone à plat sur l'intérieur de la cuisse ${n}, dans le sens de la jambe, écran vers toi.</li><li>Lâche-le et ne bouge plus deux secondes.</li></ol><div class="hx-a" id="hx-a" role="status" hidden><b>0°</b><span>au-dessus du sol</span></div><button class="btn block cta" data-act="hx-mes" data-v="${g ? "g" : "d"}">Mesurer</button><button class="btn block sec" data-act="hx-sans">Passer la mesure</button>`];
  const [t, h] = {
    avant:() => ["Un de ces signes ?", `<ul class="hx-u">${HX_ALERTE.map(a => `<li>${esc(a)}</li>`).join("")}</ul>${C("hx-r", [["alerte", "Oui, au moins un"], ["non", "Non, aucun"]])}`],
    g:() => mes("gauche", true), d:() => mes("droite", false),
    ou:() => ["Ouvert comme ça, où ça gêne ?", C("hx-ou", HX_OU)],
    quel:() => ["De quel côté ?", C("hx-cote", [["g", "À gauche"], ["d", "À droite"], ["2", "Des deux"]])],
    bassin:() => ["Et si tu sors les fesses ?", `<ol class="hx-o"><li>À quatre pattes, écarte les genoux jusqu'à sentir que ça pince. Dos rond.</li><li>Sans bouger les genoux, creuse un peu et sors les fesses vers l'arrière.</li></ol>${C("hx-ut", [["1", "Ça pince moins"], ["0", "Pareil, ou pire"]])}`],
    jambe:() => ["Trente secondes sur une jambe", `<p>Debout sur la jambe ${cote || "qui gêne le plus"}, un doigt sur le mur, sans sauter.</p><div class="hx-a" id="hx-j" role="timer"><b>30</b><span>secondes</span></div><button class="btn block cta" data-act="hx-go">Lancer les 30 secondes</button>${C("hx-jam", [["1", "Ça fait mal sur le côté de la hanche"], ["0", "Non"]])}`],
    nerf:() => ["Assis, la jambe tendue", `<ol class="hx-o"><li>Assis sur une chaise, dos rond, menton rentré.</li><li>Tends la jambe ${cote ? cote : "qui gêne"} devant toi, orteils vers toi.</li></ol>${C("hx-nerf", [["1", "Ça descend dans la jambe, ou ça fourmille"], ["0", "Non, ou juste l'arrière de la cuisse qui tire"]])}`]
  }[T.k]();
  ecris(`<button class="back" data-act="hx-ret">${I.back}${i ? "Question d'avant" : "Ouvrir les hanches"}</button><div class="hx-t"><div class="ia-pas" aria-hidden="true">${E.map((_, j) => `<i class="${j <= i ? "on" : ""}"></i>`).join("")}</div><h1>${esc(t)}</h1>${h}</div>`);
}
function hxFini(){
  const r = state.hxt.r, h = hx(), L = hxLit(r), neuf = !h.t.length; h.t.push(r); if (h.t.length > 40) h.t.splice(1, 1); state.hxt = null; state.mode = null; hap("coche");
  /* le premier test dit par où commencer ; les suivants mesurent, et ne font que ramener en arrière si ça s'est remis à pincer */
  if (neuf && h.e === 1 && ["muscle", "libre"].includes(L.k)) hxVa(2); else if (!neuf && h.e > 1 && ["butee", "profond", "tendon", "joint"].includes(L.k)) { const un = hxVa(1); toast("Ça pince à nouveau : retour à « Calmer ».", "Annuler", un); }
  persist(); render(); toTop();
}

/* ---------- Le téléphone comme niveau ----------
   Posé le long de la cuisse, l'angle de son grand côté avec le sol est celui de la cuisse. iOS demande la permission, dans le toucher. */
const HXM = {f:null, t:0};
function hxLache(){ if (HXM.f) removeEventListener("devicemotion", HXM.f); clearTimeout(HXM.t); clearInterval(HXM.j); HXM.f = null; }
const hxAngle = a => { const n = Math.hypot(a.x, a.y, a.z); return n > 7 && n < 13 ? Math.asin(Math.min(1, Math.abs(a.y) / n)) * 180 / Math.PI : null; };
async function hxMesure(c, b){
  const D = window.DeviceMotionEvent, non = () => { hxLache(); toast("Ce téléphone ne donne pas son inclinaison. Passe la mesure, le reste du test suffit."); if (b?.isConnected) { b.disabled = false; b.textContent = "Mesurer"; } };
  if (!D) return non(); audio();
  try { if (typeof D.requestPermission === "function" && await D.requestPermission() === "denied") return non(); } catch { return non(); }
  hxLache(); if (state.hxt?.k !== c) return; if (b) { b.disabled = true; b.textContent = "Ne bouge plus…"; } $("#hx-a").hidden = false; keepAwake(); const T = [], t0 = Date.now(); let vu = false;
  HXM.f = e => {
    const a = e.accelerationIncludingGravity, v = a && a.x != null ? hxAngle(a) : null, el = $("#hx-a b"); if (!el || state.hxt?.k !== c) return hxLache(); if (v == null) return; vu = true;
    const n = Date.now(); T.push([n, v]); while (T[0][0] < n - 1600) T.shift(); el.textContent = `${Math.round(v)}°`;
    /* le temps de le poser, puis une seconde et demie sans bouger */
    if (n - t0 < 2500 || n - T[0][0] < 1400) return; const V = T.map(z => z[1]).sort((x, y) => x - y); if (V[V.length - 1] - V[0] > 2) return;
    state.hxt.r[c] = Math.round(V[V.length >> 1]); SFX.chime(); hap("coche"); hxLache(); hxNext();
  };
  addEventListener("devicemotion", HXM.f); HXM.t = setTimeout(() => { if (!vu) non(); }, 1800);
}
function hxTrente(b){ let n = 30; audio(); clearInterval(HXM.j); b.hidden = true; keepAwake(); HXM.j = setInterval(() => { const e = $("#hx-j b"); if (!e) return hxLache(); e.textContent = --n; if (n <= 0) { clearInterval(HXM.j); SFX.done(); hap("coche"); } }, 1000); }

/* ---------- Les touchers ---------- */
function hxClick(a, b){
  const v = b.dataset.v, T = state.hxt, r = T?.r;
  if (a === "hx-test") hxOpen();
  else if (a === "hx-yt") { b.insertAdjacentHTML("afterend", HX_YT(v)); b.remove(); }
  else if (a === "hx-ok") { const z = hxDern(); if (z) z.ok = 1; persist(); render(); }
  else if (a === "hx-np") { hx().np = hx().np ? 0 : 1; persist(); render(); }
  else if (a === "hx-f") {
    const h = hx(); h.f[wday()] = +v; const R = hxDit(+v), q = b.closest(".hx-q"); persist(); render(); hap("tap");
    if (q) { q.innerHTML = `<p role="status">${esc(R.t || "C'est noté.")}</p>${R.un ? `<button class="linkbtn" data-act="hx-un">Rester à l'étape d'avant</button>` : ""}`; frTypo(q); hxClick.un = R.un; }
  }
  else if (a === "hx-un") { hxClick.un?.(); hxClick.un = null; const q = b.closest(".hx-q"); if (q) q.innerHTML = `<p role="status">Tu restes à « ${HX[hx().e].n} ».</p>`; }
  else if (!T) return /^hx-/.test(a);
  else if (a === "hx-ret") { hxLache(); const E = HX_ETAPES(r), i = E.indexOf(T.k); if (i > 0) T.k = E[i - 1]; else { state.hxt = null; state.mode = null; } render(); toTop(); }
  else if (a === "hx-r") { if (v === "alerte") { r.alerte = 1; hxFini(); } else hxNext(); }
  else if (a === "hx-mes") hxMesure(v, b);
  else if (a === "hx-sans") { hxLache(); delete r.g; delete r.d; T.k = "d"; hxNext(); }
  else if (a === "hx-go") hxTrente(b);
  else if (a === "hx-ou") { ["cote", "ut", "jam", "nerf"].forEach(k => delete r[k]); r.ou = v; hxNext(); }
  else if (a === "hx-cote") { r.cote = v; hxNext(); }
  else if (a === "hx-ut" || a === "hx-jam" || a === "hx-nerf") { r[a.slice(3)] = +v; hxNext(); }
  else return false;
  return true;
}
famille("hx-", hxClick);
sorte("#" + HX_ID, renderHanche);
bloc("fin-seance", hxQ);
/* un signe à montrer d'abord : la page le dit, la séance ne se lance pas */
quand("avant-guide", (id, x0) => { if (id !== HX_ID || x0 || !hxStop()) return; openSession(id); return true; });
offre("trouver", () => !S(HX_ID) && {t:"Ouvrir les hanches", mots:"hanche mobilite souplesse adducteur fesse grand ecart papillon grenouille etirement test routine", a:`data-act="routine" data-k="hanche"`, s:() => "Un test, puis une routine qui se règle seule"});
