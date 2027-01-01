/* Tako · pages/dojo/driller.js
   Driller à deux : une technique à la fois, toi puis ton partenaire, sans toucher l'écran.
   ============================== DRILLER À DEUX (2.143) ==============================
   Sur le tapis, le téléphone posé à côté : une technique à la fois, toi puis ton partenaire, sans toucher l'écran. En haut, l'extrait
   du cours tourne en boucle, sans le son ; dessous, en gros, l'étape que montre l'image et l'erreur à éviter à ce moment-là. Tako dit
   quand changer de rôle et quelle technique vient ; la voix, si on la veut, lit chaque étape une fois au début de chaque tour.
   Le déroulé (étapes, pause, retour après une fermeture par iOS) est celui des séances guidées : seance-guidee.js, sorte "drill", run.x = {T, m, duo}.
   T : les techniques {v, i : la fiche, ou rien pour une technique de ton jeu sans cours, n : son nom, d : la position d'où elle part} ;
   m : les minutes par personne, 0 = sans limite, « Fait » passe à la suite ; duo : 1 chacun son tour, 0 toi seul.
   Rien à remplir : une fiche drillée note sa date (vk(clé).dr) et passe d'« À apprendre » à « En cours ». */
"use strict";
const DG = {key:null, src:null, vd:null, s:0, e:0, S:[], n:0, lock:null, sk:0, pl:0, ok:0, vx:0, el:0, lt:0, dit:new Set(), turn:null, raf:0};
const dgSet = () => ({m:2, duo:1, ...(P().dg || {})});

/* ---------- Choisir ---------- */
const dgKey = t => { const v = t.v && vidOf(t.v); return v?.ch?.[t.i] ? fkey(v, t.i) : null; };
const dgLast = t => { const k = dgKey(t); return k && vk(k).dr || ""; };
const dgIt = (v, i, d) => ({v:v.id, i, n:v.ch[i].n, d:d ?? (crfWhere(v, i)?.from || "")});
/* Celles qu'on propose d'abord : quatre au plus, les jamais drillées, puis celles qui attendent depuis le plus longtemps */
const dgPick = L => new Set(L.map((t, i) => [dgLast(t), i, t]).sort((a, b) => a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : a[1] - b[1]).slice(0, 4).map(z => z[2]));
/* Les options d'un plan, position par position */
const dgModele = M => M.st.map(s => ({n:s.n, id:s.id, L:s.rows.filter(r => r.w === "moi").map(r => ({v:r.fi?.[0] || null, i:r.fi?.[1] ?? null, n:r.n, d:s.n}))})).filter(g => g.L.length);
/* Le plan ouvert : la position qu'on a sous les yeux, puis les autres */
function dgPlan(){
  const O = annonce("plan-ouvert"); if (!O) return; const {M, vu:z} = O, ici = z ? M.rows.get(z.id)?.s.id : O.cur; /* le plan qu'on regarde, et la ligne en haut de l'écran */ let G = dgModele(M);
  if (M.src === "t") G = G.filter(g => g.id === ici); const k = Math.max(0, G.findIndex(g => g.id === ici)); if (!G.length) return;
  dgSheet([G[k], ...G.filter((_, i) => i !== k)]);
}
/* Les fiches que tu travailles, rangées par position : depuis un cours au tapis */
const dgTravail = () => allFiches().filter(z => ["cours", "retravailler"].includes(vkStatus(z.k)) && (z.c.steps || z.c.det || []).length);
function dgMien(){
  const G = new Map(); dgTravail().forEach(z => { const t = dgIt(z.v, z.i), g = t.d || "Tes techniques"; (G.get(g) || G.set(g, []).get(g)).push(t); });
  const L = [...G].map(([n, L]) => ({n, L})), on = dgPick(L.flatMap(g => g.L)); dgSheet(L, on);
}
/* « Lundi dernier » n'aide pas : juste la date de la dernière fois, quand il y en a une */
const dgQuand = t => { const d = dgLast(t), n = d ? dayDiff(today(), d) : -1; return n < 0 ? "" : !n ? "Drillée aujourd'hui" : n === 1 ? "Drillée hier" : `Drillée il y a ${suAgo(d)}`; };
const dgDur = x => Math.round(dgPhases(x).reduce((a, z) => a + z.s, 0) / 60);
function dgSheet(G, on){
  const L = G.flatMap(g => g.L), un = L.length === 1, R = dgSet(); if (!L.length) return; sheetState.dg = {G, on:on || dgPick(G[0].L)};
  /* les vidéos du téléphone sont prêtes avant de commencer */
  [...new Set(L.map(t => t.v).filter(Boolean))].slice(0, 8).forEach(id => vBlob(id));
  openSheet(`<h2>${un ? esc(L[0].n) : "Driller"}</h2>${un || hintOnce("dg") ? `<p class="small">L'extrait tourne en boucle sans le son, une étape à la fois en gros. Tako dit quand changer.</p>` : ""}
    ${un ? "" : `<div class="dg-l">${G.map((g, a) => `<section>${g.n ? `<h3>${esc(g.n)}</h3>` : ""}${g.L.map((t, b) => { const q = dgQuand(t); return `<button class="dg-r" data-act="dg-tog" data-k="${a}:${b}" role="checkbox" aria-checked="${sheetState.dg.on.has(t)}"><i>${I.check}</i><span><b>${esc(t.n)}</b>${q ? `<small>${q}</small>` : ""}</span></button>`; }).join("")}</section>`).join("")}</div>`}
    <div class="dg-b">${seg("dg-duo", R.duo, [[1, "Chacun son tour"], [0, "Toi seul"]])}${seg("dg-m", R.m, [[1, "1 min"], [2, "2 min"], [3, "3 min"], [5, "5 min"], [0, "Libre"]])}
      <button class="btn block" id="dg-go" data-act="dg-go"></button><button class="btn block sec" data-act="close-sheet">Fermer</button></div>`, false);
  dgCta();
}
const dgChoix = () => { const z = sheetState.dg; return z ? z.G.flatMap(g => g.L).filter(t => z.on.has(t)) : []; };
function dgCta(){
  const b = $("#dg-go"), T = dgChoix(), R = dgSet(); if (!b) return; b.disabled = !T.length;
  b.innerHTML = I.play + (!T.length ? "Choisis une technique" : `${T.length > 1 ? `Driller ${T.length} techniques` : "Commencer"}${R.m ? `, ${dgDur({T, ...R})} min` : ""}`); frTypo(b);
}
const dgCur = () => run?.x?.T?.[runCur().j] || null;
/* Les étapes d'une fiche, avec l'erreur à éviter à ce moment-là quand l'auteur l'a rangée là */
function dgSteps(t){
  const v = t.v && vidOf(t.v), c = v?.ch?.[t.i]; if (!c) return []; const su = fkSur(c).par;
  return drSteps(c).map((z, n) => ({t:String(z[0]), s:Number.isFinite(+z[1]) ? +z[1] : null, err:(su[n] || []).find(y => y[0] === "err")?.[2] || ""}));
}
/* Ce que dit la voix au changement */
const dgDit = (ph, c) => { const x = run.x, t = x.T[c.j]; return ph.w === "pose" ? `${t.n}.${x.duo ? " Toi d'abord." : ""}` : ph.w === "change" ? "Changez." : ph.w === "lui" ? "Ton partenaire." : x.duo ? "À toi." : "C'est parti."; };

/* ---------- L'écran ----------
   Le lecteur reste en place d'une étape à l'autre (le déplacer couperait YouTube) : seul ce qui l'entoure est réécrit. */
function dgDraw(A, n, neuf){
  const el = $("#runner"), ph = run.p[run.k], c = A[n], nx = A[n + 1], x = run.x, t = x.T[c.j], T = ph.s, S = dgSteps(t); let di = el.querySelector(".di");
  if (!di) { el.innerHTML = `<div class="di"><div class="dg-v" data-act="dg-vid" hidden></div><div class="dg-p"></div></div>`; di = el.firstElementChild; DG.key = DG.src = DG.turn = null; }
  const qui = run.hold ? "En pause" : ph.w === "change" ? "Changez" : !x.duo ? (ph.pre ? "En place" : "") : c.w === "lui" ? "Ton partenaire" : ph.pre ? "Toi d'abord" : "À toi";
  const de = t.d && !norm(t.n).includes(norm(t.d)) ? "Depuis : " + t.d : "", suite = !nx ? "" : nx.j === c.j ? "Ton partenaire" : x.T[nx.j].n;
  di.className = `di gd gd-drill${neuf ? " in" : ""}${run.hold ? " hold" : ""}${ph.pre ? " pre" : ""}${di.classList.contains("nov") ? " nov" : ""}`; 
  di.querySelector(".dg-p").innerHTML = `<header class="di-top"><button class="back di-x" data-act="run-close" aria-label="Arrêter le drill">${I.close}</button>
      <p>${x.T.length > 1 ? `Technique ${c.j + 1} sur ${x.T.length}` : "Drill"}<span id="rleft">${runLeftTxt()}</span></p>
      ${voixCan() ? `<button class="di-m gd-v" data-act="run-voix" aria-pressed="${!!P().voix}">Voix<span>${P().voix ? "activée" : "coupée"}</span></button>` : "<i></i>"}</header>
    <div class="di-bar${A.length > 16 ? " serre" : ""}" aria-hidden="true">${A.map((z, j) => `<i${j === n ? ` class="c"` : ""}><b${j === n ? ` id="rcur"` : ""} style="width:${j < n ? 100 : 0}%"></b></i>`).join("")}</div>
    <section class="dg-w"><div>${qui ? `<p>${qui}</p>` : ""}<h1>${esc(t.n)}</h1>${de ? `<small>${esc(de)}</small>` : ""}</div>${T ? `<div class="cdr" data-act="run-pause">${anneau("cd", 1, {n:36, vif:1, or:false, w:4})}<span class="rd-m"><b class="di-cd" id="rclock" role="timer"></b></span></div>` : `<b class="di-cd" id="rclock" role="timer" data-act="run-pause"></b>`}</section>
    <section class="dg-s">${S.length ? `<div class="dg-h"><button class="dg-lo" id="dg-lo" data-act="dg-loop" aria-pressed="false">${I_LOOP}<span></span></button>${S.length > 1 ? `<button data-act="dg-st" data-v="-1" aria-label="Étape précédente">${I.back}</button><button data-act="dg-st" data-v="1" aria-label="Étape suivante">${I.chev}</button>` : ""}</div>
      <div class="dg-t" id="dg-t">${S.map(z => `<p style="--n:${Math.min(3, Math.floor(z.t.length / 62))}">${esc(z.t)}${z.err ? `<small><b>À éviter</b> ${esc(z.err)}</small>` : ""}</p>`).join("")}</div>` : ""}</section>
    <section class="di-n"><p class="gd-nx">${nx ? `<span>Ensuite</span><b>${esc(suite)}</b><em>${nx.s ? durTxt(nx.s) : ""}</em>` : `<span>Dernier tour</span>`}</p>
      <div class="gd-c"><button data-act="run-prev" aria-label="Revenir au début du tour">${GDI.prev}</button>
        ${T ? `<button class="${run.hold ? "on" : ""}" data-act="run-pause">${run.hold ? I.play + "Reprendre" : I.pause + "Pause"}</button><button data-act="run-next" aria-label="Tour suivant">${GDI.next}</button>`
      : `<button class="on" data-act="run-next">${I.check}Fait</button><button data-act="run-pause" aria-label="${run.hold ? "Reprendre" : "Pause"}">${run.hold ? I.play : I.pause}</button>`}</div></section>`;
  DG.S = S; if (DG.n >= S.length) DG.n = 0;
  /* un tour qui commence repart du début du geste ; une étape gardée en boucle le reste quand la mise en place se termine */
  if (DG.turn !== run.k) { DG.turn = run.k; DG.dit = new Set(); if (ph.pre) DG.lock = null; if (DG.lock == null) { DG.n = 0; DG.el = 0; if (DG.key) dgSeek(DG.s); } }
  dgPeint(); dgVideo(); if (!DG.raf) DG.raf = requestAnimationFrame(dgTick);
}
/* L'étape montrée, et si elle tourne en boucle */
function dgPeint(){
  const B = $("#dg-t"), l = $("#dg-lo"); if (!B || !l) return; [...B.children].forEach((e, i) => e.classList.toggle("on", i === DG.n));
  l.setAttribute("aria-pressed", String(DG.lock != null)); const t = DG.lock != null ? `Étape ${DG.n + 1} en boucle` : DG.S.length > 1 ? `Étape ${DG.n + 1} sur ${DG.S.length}` : "Une étape"; l.lastElementChild.textContent = t; l.setAttribute("aria-label", DG.lock != null ? `${t} : tout revoir` : `${t} : la garder en boucle`);
}

/* ---------- L'extrait, en boucle et sans le son ---------- */
const dgKind = (v, blob) => blob || vMem[v.id] ? "file" : v.yt && navigator.onLine !== false ? "yt" : null;
async function dgVideo(){
  const box = $("#runner .dg-v"), t = dgCur(); if (!box || !t) return; const v = t.v && vidOf(t.v), key = v ? v.id + ":" + t.i : "-";
  if (DG.key === key) return dgPlay(); DG.key = key;
  dgBoite(!!(v && dgKind(v))); const blob = v ? await vBlob(v.id) : null; if (DG.key !== key || !box.isConnected) return;
  const kind = v ? dgKind(v, blob) : null, src = kind ? kind + ":" + v.id : null;
  if (src !== DG.src) {
    DG.vd?.pause?.(); DG.vd = null; DG.src = src; box.innerHTML = "";
    if (kind === "file") { box.innerHTML = `<video muted playsinline preload="auto" src="${(vPlayer.urls ||= {})[v.id] ||= URL.createObjectURL(blob)}"></video><i class="dg-pl">${I.play}</i>`; DG.vd = box.firstElementChild; DG.vd.muted = true; DG.vd.addEventListener("error", dgSans, {once:true}); }
    else if (kind) { box.innerHTML = `<div class="vs-yt"><div></div></div><i class="dg-pl">${I.play}</i>`; const w = DG.vd = ytPlayer(box.querySelector(".vs-yt>div"), v, {mute:true, err:dgSans, t:v.ch[t.i].t}); setTimeout(() => { if (DG.vd === w && !w.readyState) dgSans(); }, 9000); }
  }
  DG.ok = performance.now(); dgBoite(!!kind); if (!kind) return; const [s, e] = vsBounds(v, t.i); DG.s = +s || 0; DG.e = Number.isFinite(+e) && e > DG.s + 1 ? +e : DG.s + 60; dgSeek(DG.s); dgPlay();
}
function dgBoite(on){ const box = $("#runner .dg-v"), di = box?.parentElement; if (!box || (box.hidden === !on && di.classList.contains("nov") === !on)) return; box.hidden = !on; di.classList.toggle("nov", !on); runFit(); }
/* pas de vidéo lisible : les étapes prennent la place et passent à la vitesse de lecture */
function dgSans(){ DG.vd = null; DG.src = null; dgBoite(false); }
function dgSeek(t){ const vd = DG.vd; if (!vd) return; DG.sk = performance.now(); const f = () => { try { vd.currentTime = Math.max(0, t); } catch {} }; if (vd.readyState >= 1) f(); else vd.addEventListener("loadedmetadata", f, {once:true}); }
function dgPlay(){ const vd = DG.vd; if (!vd || !run) return; DG.pl = performance.now(); try { if (run.hold) vd.pause(); else vd.play()?.catch?.(() => {}); } catch {} }
function dgOff(){ try { DG.vd?.pause?.(); } catch {} cancelAnimationFrame(DG.raf); Object.assign(DG, {key:null, src:null, vd:null, S:[], n:0, lock:null, raf:0, turn:null, mu:false}); }
/* Le moment d'une étape : juste avant qu'elle commence, jusqu'à la suivante */
const dgSeg = (n, S = DG.S, s0 = DG.s, e0 = DG.e) => { const a = S[n]?.s; if (a == null) return [s0, e0]; const s = Math.max(0, a - 1); return [s, Math.max(s + 2.5, stepEnd(S.map(z => [z.t, z.s ?? NaN]), n, e0))]; };
/* L'étape à l'image : la dernière commencée à cette seconde (les étapes suivent le geste, pas toujours la vidéo) */
const dgAt = (t, S = DG.S) => { let i = -1, p = -1; S.forEach((z, k) => { if (z.s == null) return; if (z.s <= t + .25 && (i < 0 || z.s >= S[i].s)) i = k; if (p < 0 || z.s < S[p].s) p = k; }); return i < 0 ? Math.max(0, p) : i; };
/* sans vidéo : le temps de la lire, puis de la faire */
const dgLire = z => clamp(3500 + z.t.length * 75, 6000, 14000);
function dgTick(){
  if (!run || run.kind !== "drill") { DG.raf = 0; return; } DG.raf = requestAnimationFrame(dgTick);
  const now = performance.now(), dt = Math.min(250, now - DG.lt), S = DG.S, vd = DG.vd; DG.lt = now; if (run.hold) { DG.ok = now; return; } let n = DG.n;
  /* en économie d'énergie, l'iPhone refuse de lancer une vidéo sans un toucher : l'image montre « lecture », les étapes avancent quand même */
  if (vd) { if (!vd.paused) DG.ok = now; else if (now - DG.pl > 1200) dgPlay(); } const muette = !!vd && now - DG.ok > 3000;
  if (vd && muette !== !!DG.mu) { DG.mu = muette; $("#runner .dg-v")?.classList.toggle("stop", muette); }
  if (vd && !muette) {
    const t = vd.currentTime, [a, b] = DG.lock != null ? dgSeg(DG.lock) : [DG.s, DG.e];
    /* YouTube donne encore l'ancienne position juste après une recherche */
    if (now - DG.sk > 700) { if (t >= b - .06 || t < a - 2) dgSeek(a); if (DG.lock == null && S.length && S.some(z => z.s != null)) n = dgAt(t >= b - .06 || t < a - 2 ? a : t); }
  }
  if (S.length > 1 && DG.lock == null && (!vd || muette || !S.some(z => z.s != null))) { DG.el += dt; if (DG.el > dgLire(S[n])) { DG.el = 0; n = (n + 1) % S.length; } }
  if (n !== DG.n) { DG.n = n; dgPeint(); }
  /* la voix lit chaque étape une fois par tour, dès qu'elle est libre ; ensuite elle se tait et laisse travailler */
  const ph = run.p[run.k]; if (P().voix && !ph.pre && S[n] && !DG.dit.has(n) && Date.now() - run.t0 > 2200 && voixCan() && (!speechSynthesis.speaking || now - DG.vx > 15e3)) { DG.dit.add(n); DG.vx = now; dire(S[n].t); }
}
/* Garder une étape : son moment tourne seul, jusqu'à ce qu'on la relâche */
function dgGarde(n){ DG.lock = n; if (n != null) { DG.n = n; DG.dit.delete(n); dgSeek(dgSeg(n)[0]); } DG.el = 0; dgPeint(); hap("tap"); }

/* ---------- La fin ----------
   Une technique compte si on y a passé une demi-minute (dix secondes en « Libre »). */
function dgFin(r, stop){
  const L = r.x.T.filter((_, j) => (r.dn[j] || 0) >= (r.x.m ? 3e4 : 1e4)), K = [...new Set(L.map(dgKey).filter(Boolean))], av = K.map(k => [k, vkStatus(k), VK()[k] ? JSON.parse(JSON.stringify(VK()[k])) : null]), N = av.filter(z => z[1] === "apprendre").length;
  av.forEach(([k, st]) => { vkSet(k, {dr:today()}); if (st === "apprendre") vkSetStatus(k, "cours"); }); if (K.length) render();
  const min = Math.max(1, Math.round(r.sp / 6e4)), t = `${stop ? "Drill arrêté" : "Drill terminé"}${L.length ? ` : ${pl(L.length, "technique")}, ${min} min` : ""}.${N ? ` ${N > 1 ? `${N} fiches passent` : "Sa fiche passe"} « En cours ».` : ""}`;
  return {t, undo:N ? () => { av.forEach(([k, , x]) => { if (x) VK()[k] = x; else delete VK()[k]; }); persist(); render(); } : null};
}

/* ---------- Les gestes ---------- */
function dgClick(a, k, v, b){
  if (a === "dg-open") dgPlan();
  else if (a === "dg-mien") dgMien();
  else if (a === "dg-fiche") { const c = vidOf(k); if (c?.ch?.[+v]) dgSheet([{L:[dgIt(c, +v)]}]); }
  else if (a === "dg-club") { const d = (CLUBDR.list || []).find(x => x.id === k); if (d) { const L = drState(d).map(z => z.j >= 0 ? dgIt(z.v, z.j) : {v:null, i:null, n:z.it.t, d:""}); dgSheet([{L}], new Set(L)); } }
  else if (a === "dg-tog") { const [g, i] = k.split(":"), z = sheetState.dg, t = z?.G[+g]?.L[+i]; if (!t) return true; const on = !z.on.has(t); z.on[on ? "add" : "delete"](t); b.setAttribute("aria-checked", String(on)); hap("tap"); dgCta(); }
  else if (a === "dg-m" || a === "dg-duo") { P().dg = {...dgSet(), [a.slice(3)]:+v}; persist(); b.parentElement.querySelectorAll("button").forEach(x => x.setAttribute("aria-pressed", String(x === b))); hap("tap"); dgCta(); }
  else if (a === "dg-go") { const T = dgChoix(); if (T.length) startRunner(null, "drill", {T, ...dgSet()}); }
  else if (!run || run.kind !== "drill") return false;
  else if (a === "dg-loop") dgGarde(DG.lock != null ? null : DG.n);
  else if (a === "dg-st") dgGarde((DG.n + +v + DG.S.length) % DG.S.length);
  /* toucher l'image : la lancer si l'iPhone l'a bloquée (économie d'énergie), sinon tout mettre en pause */
  else if (a === "dg-vid") { if (!run.hold && DG.vd?.paused) dgPlay(); else runHold(); }
  else return false;
  return true;
}
famille("dg-", (a, b, {k, v}) => dgClick(a, k, v, b));
GUIDES.drill = {dessine:dgDraw, dit:dgDit, fin:dgFin, ferme:dgOff};
bloc("avant-cours", () => { const T = dgTravail(), n = T.length - 2; return T.length ? ligne(`data-act="dg-mien"`, "Driller", esc(T.slice(0, 2).map(z => z.c.n).join(", ") + (n > 0 ? ` et ${n > 1 ? `${n} autres` : "une autre"}` : ""))) : ""; }, 20);
/* Dans la recherche : « driller double leg » */
offre("faire", ({brut}) => { const m = /^(?:drill|drille|driller)\s+(.{3,})$/.exec(brut); if (!m) return; const W = norm(m[1]).split(" ").filter(w => w.length > 1 && !/^(le|la|les|de|du|des|au|en)$/.test(w)), z = W.length && allFiches().filter(z => W.every(w => (" " + norm(z.c.n)).includes(" " + w)))[0]; return z && {t:`Driller : ${z.c.n}`, s:z.v.n, fort:1, fait:() => dgSheet([{L:[dgIt(z.v, z.i)]}])}; }, 55);
