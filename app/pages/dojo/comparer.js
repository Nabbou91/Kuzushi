/* Tako · pages/dojo/comparer.js
   Te comparer : ta vidéo joue sous celle de l'instructeur, la même étape au même moment.
   ============================== TE COMPARER (3.0) ==============================
   Tu te filmes, et ta vidéo joue sous celle de l'instructeur : la même étape, au même moment. Tu fais glisser la tienne jusqu'à ce
   qu'elle montre le même geste, et ce moment est calé. Caler les étapes suivantes rend le reste plus juste : entre deux moments calés,
   ta vidéo accélère ou ralentit pour que chaque étape commence et finisse avec la sienne.
   L'instructeur mène : CM.a est l'instant de sa vidéo, cmMap(a) celui de la tienne. Les deux jouent sans le son.
   Rien n'est gardé : ta vidéo est lue là où elle est, et tout s'oublie en fermant.
   Les étapes, leur moment dans la vidéo et la boucle sont celles du drill (driller.js : dgSteps, dgSeg, dgAt). */
"use strict";
const CM = {on:false};
const CM_PX = 60; /* une seconde pour 60 px : deux pixels par image, on s'arrête où on veut du premier coup */
const cmSeg = n => dgSeg(n, CM.S, CM.s, CM.e);
const cmRange = () => CM.lock && CM.S.length ? cmSeg(CM.n) : [CM.s, CM.e];
const cmFin = () => Number.isFinite(CM.B?.duration) ? Math.max(0, CM.B.duration - .04) : 1e6;
const cmT = vd => vd?._pend ?? vd?.currentTime ?? 0;

/* ---------- Le même moment dans les deux vidéos ----------
   CM.K : les moments calés, [instant de l'instructeur, le tien], dans l'ordre. Un seul : les deux avancent du même pas. Plusieurs :
   entre deux, ta vidéo suit la sienne d'un bout à l'autre ; avant le premier et après le dernier, elle garde la même allure. */
function cmMap(a){
  const K = CM.K; if (!K.length) return [a - CM.a0, 1]; if (K.length === 1) return [K[0][1] + a - K[0][0], 1];
  const j = K.findIndex(z => z[0] > a), [p, q] = j < 0 ? K.slice(-2) : j ? [K[j - 1], K[j]] : K; let k = (q[1] - p[1]) / (q[0] - p[0]); if (j <= 0) k = clamp(k, .1, 4);
  const o = j < 0 ? q : p; return [o[1] + (a - o[0]) * k, k];
}
const cmB = a => clamp(cmMap(a)[0], 0, cmFin());
/* Le dernier geste a raison : un ancien moment trop près, ou qui ferait reculer ta vidéo, s'en va */
function cmCale(a, b){ CM.K = CM.K.filter(z => Math.abs(z[0] - a) > .5 && z[1] !== b && z[0] < a === z[1] < b); CM.K.push([a, b]); CM.K.sort((x, y) => x[0] - y[0]); hap("tap"); }
const cmEstCale = () => { const [s, e] = cmRange(); return CM.K.some(z => z[0] >= s - .05 && z[0] <= e + .05); };

/* ---------- L'écran ---------- */
const CM_IN = '<input type="file" accept="video/*" data-cmf hidden>';
function cmOpen(id, i){
  const v = vidOf(id), c = v?.ch?.[i]; if (!c || CM.on) return; VS.vd?.pause?.();
  const [s, e] = vsBounds(v, i), s0 = +s || 0, S = dgSteps({v:id, i}).filter(z => z.s != null), a0 = S.length ? S[0].s : s0;
  Object.assign(CM, {on:true, v, i, S, n:0, lock:false, s:s0, e:+e > s0 + 1 ? +e : s0 + 60, a0, a:a0, K:[], rate:1, play:false, mir:false, wait:0, raw:null, rawAt:0, sk:0, br:0, bq:0, bs:0, dr:null, z:{a:[1, 0, 0], b:[1, 0, 0]}, A:null, B:null, url:null});
  const el = document.createElement("div"); el.id = "cmp"; el.className = "runner cm"; el.setAttribute("role", "dialog"); el.setAttribute("aria-label", "Te comparer");
  const pane = (w, n, rest) => `<div class="cm-p" data-cm="${w}"><div class="cm-m"></div><span class="cm-n">${n}</span>${rest}<i class="cm-b" aria-hidden="true"><b></b></i></div>`;
  el.innerHTML = `<div class="di vide">
    <header class="di-top"><button class="back di-x" data-act="cm-close" aria-label="Fermer">${I.close}</button><p>Te comparer<span>${esc(c.n)}</span></p><label class="di-m cm-ch">Changer${CM_IN}</label></header>
    <div class="cm-vs">${pane("a", esc(vAuthor(v) || "Le cours"), "")}${pane("b", `Toi<i>${I.check}</i>`, `<p class="cm-gl" role="status"></p><label class="cm-0">${I.upload}<b>Choisis ou filme ta vidéo</b><small>Elle reste sur ${ICI()} : Tako ne garde rien.</small>${CM_IN}</label>`)}</div>
    <section class="dg-s"><div class="dg-h">${S.length ? `<button class="dg-lo" data-act="cm-lock" aria-pressed="true">${I_LOOP}<span></span></button>` : ""}<button class="cm-r" data-act="cm-rate" aria-label="Vitesse"></button><button data-act="cm-mir" aria-label="Retourner ta vidéo, comme dans un miroir" aria-pressed="false">${I_MIR}</button></div>
      ${S.length ? `<div class="dg-t">${S.map(z => `<p style="--n:${Math.min(3, Math.floor(z.t.length / 62))}">${esc(z.t)}${z.err ? `<small><b>À éviter</b> ${esc(z.err)}</small>` : ""}</p>`).join("")}</div>` : ""}</section>
    <div class="gd-c${S.length > 1 ? "" : " un"}">${S.length > 1 ? `<button data-act="cm-st" data-v="-1" aria-label="Étape précédente">${I.back}</button>` : ""}<button class="on" data-act="cm-play"></button>${S.length > 1 ? `<button data-act="cm-st" data-v="1" aria-label="Étape suivante">${I.chev}</button>` : ""}</div></div>`;
  document.body.append(el); document.body.classList.add("run-on"); frTypo(el);
  el.addEventListener("change", ev => { const f = ev.target; if (f.matches?.("[data-cmf]")) { cmFile(f.files?.[0]); f.value = ""; } }); el.querySelectorAll(".cm-p").forEach(cmDoigt);
  cmUi(); cmCours(); CM.raf = requestAnimationFrame(cmTick);
}
function cmClose(){
  if (!CM.on) return; cancelAnimationFrame(CM.raf); try { CM.A?.pause(); CM.B?.pause(); CM.B?.removeAttribute("src"); CM.B?.load(); } catch {} if (CM.url) URL.revokeObjectURL(CM.url);
  Object.keys(CM).forEach(k => delete CM[k]); CM.on = false; $("#cmp")?.remove(); document.body.classList.remove("run-on");
}
/* Ce qui change à l'écran sans suivre la vidéo : l'étape, la boucle, la vitesse, ce qui est calé */
function cmUi(){
  const d = $("#cmp .di"); if (!d) return; const q = s => d.querySelector(s), cale = !!CM.B && cmEstCale(), n = CM.n, pp = q('[data-act="cm-play"]'), l = q(".dg-lo");
  Object.entries({vide:!CM.B, mir:CM.mir, cale, glisse:!!CM.B && !cale && !CM.play && !CM.dr}).forEach(([k, on]) => d.classList.toggle(k, !!on));
  d.querySelectorAll(".dg-t>p").forEach((e, j) => e.classList.toggle("on", j === n));
  if (l) { l.setAttribute("aria-pressed", String(CM.lock)); l.lastElementChild.textContent = CM.lock ? `Étape ${n + 1} en boucle` : CM.S.length > 1 ? `Étape ${n + 1} sur ${CM.S.length}` : "Une étape"; l.setAttribute("aria-label", l.textContent + (CM.lock ? " : voir tout le geste" : " : la garder en boucle")); }
  if (pp._on !== CM.play) { pp._on = CM.play; pp.innerHTML = CM.play ? I.pause + "Pause" : I.play + "Lecture"; }
  q('[data-act="cm-rate"]').textContent = String(CM.rate).replace(".", ",") + "×"; q('[data-act="cm-mir"]').setAttribute("aria-pressed", String(!!CM.mir));
  d.querySelectorAll('[data-act="cm-st"]').forEach(b => { b.disabled = b.dataset.v < 0 ? n <= 0 : n >= CM.S.length - 1; });
  q(".cm-gl").textContent = CM.K.length ? "Glisse pour recaler" : "Glisse jusqu'au même moment"; d.querySelectorAll('[data-cm="b"] .cm-b em').forEach(e => e.remove());
  if (CM.B && cmFin() < 1e6) q('[data-cm="b"] .cm-b').insertAdjacentHTML("beforeend", CM.K.map(z => `<em style="left:${(z[1] / cmFin() * 100).toFixed(2)}%"></em>`).join(""));
}
/* Les deux barres : où l'on en est dans l'étape (ou l'extrait), et dans ta vidéo */
function cmBarres(){
  const [s, e] = cmRange(), P = {a:(CM.a - s) / Math.max(.1, e - s), b:CM.B ? cmT(CM.B) / Math.max(.1, cmFin()) : 0};
  for (const w of ["a", "b"]) { const p = clamp(P[w], 0, 1), k = "p" + w; if (Math.abs((CM[k] ?? -1) - p) > .0008) { CM[k] = p; $(`#cmp [data-cm="${w}"]`)?.style.setProperty("--p", p.toFixed(4)); } }
}

/* ---------- Les deux vidéos ---------- */
async function cmCours(){
  const v = CM.v, m = $('#cmp [data-cm="a"] .cm-m'), blob = await vBlob(v.id); if (!CM.on || CM.v !== v || !m?.isConnected) return; const kind = CM.kind = dgKind(v, blob);
  if (!kind) return cmSans();
  if (kind === "file") { m.innerHTML = `<video muted playsinline preload="auto" src="${(vPlayer.urls ||= {})[v.id] ||= URL.createObjectURL(blob)}"></video>`; CM.A = m.firstElementChild; CM.A.muted = true; CM.A.addEventListener("error", cmSans, {once:true}); }
  else { m.innerHTML = `<div class="vs-yt"><div></div></div>`; const w = CM.A = ytPlayer(m.querySelector(".vs-yt>div"), v, {mute:true, err:cmSans, t:CM.a}); setTimeout(() => { if (CM.A === w && !w.readyState) cmSans(); }, 9000); }
  cmVa(CM.a); if (!CM.B) cmPlay(true); /* en attendant ta vidéo, la sienne tourne */
}
function cmSans(){ if (!CM.on) return; CM.A = null; const m = $('#cmp [data-cm="a"] .cm-m'); if (m) m.innerHTML = `<p class="cm-ko">La vidéo du cours ne se lit pas ici${CM.v.yt && navigator.onLine === false ? " sans réseau" : ""}.</p>`; }
function cmFile(f){
  if (!f || !CM.on) return; if (f.type && !/^video\//.test(f.type) && !/\.(mp4|mov|m4v|webm|mkv|avi|3gp|mpg)$/i.test(f.name || "")) return toast("Ce fichier n'est pas une vidéo.");
  const d = $("#cmp .di"), m = $('#cmp [data-cm="b"] .cm-m'); CM.B?.pause(); CM.B = null; if (CM.url) URL.revokeObjectURL(CM.url); CM.url = URL.createObjectURL(f);
  m.innerHTML = `<video muted playsinline preload="auto"></video>`; const B = m.firstElementChild; B.muted = true; d.classList.add("charge");
  B.addEventListener("loadedmetadata", () => { if (!CM.on || !B.isConnected) return; d.classList.remove("charge"); $("#toast")?.remove(); const neuf = !CM.vu; CM.vu = 1; CM.B = B; CM.K = []; cmZoom("b", 1, 0, 0); cmPlay(false); if (neuf) { CM.lock = !!CM.S.length; CM.n = 0; } CM.a0 = CM.S.length ? CM.S[CM.n].s : CM.s; cmVa(CM.a0); vdSeek(B, .01); cmUi(); }, {once:true});
  B.addEventListener("error", () => { if (!CM.on || !B.isConnected) return; d.classList.remove("charge"); CM.B = null; m.innerHTML = ""; cmUi(); toast("Cette vidéo ne se lit pas ici : essaie-en une autre."); }, {once:true});
  B.src = CM.url;
}

/* ---------- Jouer ensemble ---------- */
function cmVa(a){ CM.a = a; CM.sk = performance.now(); CM.wait = 0; vdSeek(CM.A, a); if (CM.B) vdSeek(CM.B, cmB(a)); }
function cmPlay(on = !CM.play){
  const A = CM.A, B = CM.B; if (!A) { CM.play = false; return cmUi(); } CM.play = on; CM.wait = 0; CM.rawAt = performance.now(); CM.br = 0;
  if (on) { const [s, e] = cmRange(); if (CM.a >= e - .15 || CM.a < s) cmVa(s); A.playbackRate = CM.rate;
    /* lancées toutes les deux dans le même toucher : l'iPhone l'exige en économie d'énergie */
    Promise.resolve(A.play()).catch(() => setTimeout(() => { if (CM.on && CM.A === A && CM.play && !CM.wait && A.paused) { CM.play = false; cmUi(); } }, 300)); B?.play().catch(() => {}); }
  else { A.pause(); B?.pause(); if (B) vdSeek(B, cmB(CM.a)); }
  cmUi();
}
function cmStep(d){ const n = clamp(CM.n + d, 0, CM.S.length - 1); if (n === CM.n && CM.lock) return; CM.n = n; CM.lock = true; cmVa(CM.S[n].s); if (CM.play && CM.A?.paused) CM.A.play(); hap("tap"); cmUi(); }
function cmLock(){ CM.lock = !CM.lock; if (CM.lock) { const [s, e] = cmSeg(CM.n); if (CM.a < s || CM.a > e) cmVa(CM.S[CM.n].s); } cmUi(); }
/* L'instant de l'instructeur. YouTube donne encore l'ancienne position juste après une recherche, et la nouvelle par à-coups */
function cmLit(now){
  const A = CM.A, r = A.currentTime; if (r !== CM.raw) { CM.raw = r; CM.rawAt = now; }
  if (CM.flou = !!A.seeking || A._pend != null || now - CM.sk < 900 && Math.abs(r - CM.a) > 1.2) return CM.a;
  return CM.kind === "yt" ? r + Math.min(.3, (now - CM.rawAt) / 1000) * CM.rate : r;
}
function cmTick(){
  if (!CM.on) return; CM.raf = requestAnimationFrame(cmTick); const A = CM.A, now = performance.now(); cmBarres(); if (!A || CM.dr) return;
  /* YouTube se remet à jouer après une recherche faite à l'arrêt */
  if (!CM.play) { if (CM.kind === "yt" && !A.paused && now - CM.sk > 250) { CM.sk = now; A.pause(); } return; }
  const [s, e] = cmRange();
  if (CM.wait) { if (now > CM.wait) { cmVa(s); A.play()?.catch?.(() => {}); } return; }
  const a = CM.a = cmLit(now), arret = now - CM.rawAt;
  if (A.paused && !A.ended && arret > (CM.kind === "yt" ? 5000 : 1200)) { CM.play = false; return cmUi(); } /* arrêtée par le téléphone */
  /* la fin : les deux images restent un instant l'une sous l'autre, puis tout repart */
  if (a >= e - .05 || a < s - 1.5 || A.ended || arret > 1500 && a > e - 1) { if (CM.kind === "yt" || a < s) cmVa(s); else { CM.a = Math.min(a, e); CM.wait = now + 700; A.pause(); CM.B?.pause(); } return; }
  if (!CM.lock && CM.S.length) { const n = dgAt(a, CM.S); if (n !== CM.n) { CM.n = n; cmUi(); } }
  if (CM.B) cmSuit(a, now, arret > 450 || CM.flou);
}
/* Ta vidéo suit la sienne : à la bonne vitesse, un peu plus ou un peu moins pour rattraper un écart, d'un saut s'il est grand.
   Très lente (il explique longtemps ce que tu fais en une seconde), elle avance image par image : aucun navigateur ne joue si lentement */
function cmSuit(a, now, arret){
  const B = CM.B, [b, k] = cmMap(a), F = cmFin(), dehors = b < 0 || b > F, r = CM.rate * k;
  if (arret || dehors || r < .2) { if (!B.paused) B.pause(); const t = clamp(b, 0, F); if (!B.seeking && Math.abs(cmT(B) - t) > (dehors ? .06 : .045)) vdSeek(B, t); CM.br = 0; return; }
  if (B.paused && now - CM.bs > 250) { CM.bs = now; B.play().catch(() => {}); }
  const d = cmT(B) - b; if (B.seeking) return;
  if (Math.abs(d) > .3 * Math.max(1, r)) { if (now - CM.bq > 400) { CM.bq = now; vdSeek(B, clamp(b + .06 * r, 0, F)); } return; }
  const x = clamp(r * (1 - clamp(d * 1.2 / Math.max(.3, r), -.3, .3)), .1, 4); if (Math.abs(x - CM.br) > .04 * r && now - CM.bq > 200) { CM.bq = now; CM.br = x; try { B.playbackRate = x; } catch {} }
}

/* ---------- Au doigt ----------
   Un doigt fait avancer ou reculer : sur la vidéo du cours, les deux ; sur la tienne, elle seule, et la lâcher la cale là. En bas de
   l'image, la barre va loin d'un coup. Un toucher lance ou arrête, deux doigts agrandissent, deux touchers remplissent l'image. */
function cmTire(w, t){ const [s, e] = cmRange();
  if (w === "a") { CM.a = clamp(t, s, e); vdSeek(CM.A, CM.a); if (CM.B) vdSeek(CM.B, cmB(CM.a)); if (!CM.lock && CM.S.length) { const n = dgAt(CM.a, CM.S); if (n !== CM.n) { CM.n = n; cmUi(); } } }
  else vdSeek(CM.B, clamp(t, 0, cmFin())); }
function cmPrend(w){ CM.dr = {w}; CM.wait = 0; CM.A?.pause(); CM.B?.pause(); cmUi(); }
function cmLache(w){ if (w === "b" && CM.A && !(CM.kind === "yt" && performance.now() - CM.sk < 900)) CM.a = cmT(CM.A); if (w === "b" && CM.B) cmCale(CM.a, cmT(CM.B)); CM.dr = null; CM.sk = performance.now(); if (CM.play) cmPlay(true); cmUi(); }
function cmDoigt(el){
  const w = el.dataset.cm, D = new Map(); let g = null, z = null, dernier = 0; const vd = () => w === "a" ? CM.A : CM.B, r = () => el.getBoundingClientRect();
  const barre = x => { const q = r(), f = clamp((x - q.left - 14) / (q.width - 28), 0, 1), [s, e] = cmRange(); return w === "a" ? s + f * (e - s) : f * Math.min(cmFin(), 36e3); };
  const pince = () => { const [p, q] = [...D.values()], b = r(); return {d:Math.hypot(p[0] - q[0], p[1] - q[1]) || 1, x:(p[0] + q[0]) / 2 - b.left - b.width / 2, y:(p[1] + q[1]) / 2 - b.top - b.height / 2}; };
  el.addEventListener("pointerdown", ev => {
    if (!vd() || ev.button > 0 || ev.target.closest("label")) return; try { el.setPointerCapture(ev.pointerId); } catch {} D.set(ev.pointerId, [ev.clientX, ev.clientY]);
    if (D.size === 2) { if (g?.mv) cmLache(w); g = null; z = CM.kind === "yt" && w === "a" ? null : {...pince(), k:CM.z[w]}; return; }
    if (D.size > 2) return; const b = r().bottom - ev.clientY < 40; g = {x:ev.clientX, t:w === "a" ? CM.a : cmT(CM.B), at:performance.now(), b, mv:false};
    if (b) { g.mv = true; cmPrend(w); cmTire(w, barre(ev.clientX)); } });
  el.addEventListener("pointermove", ev => { if (!D.has(ev.pointerId)) return; D.set(ev.pointerId, [ev.clientX, ev.clientY]);
    if (z && D.size === 2) { const p = pince(), k = clamp(z.k[0] * p.d / z.d, 1, 6), f = k / z.k[0]; return cmZoom(w, k, p.x - (z.x - z.k[1]) * f, p.y - (z.y - z.k[2]) * f); }
    if (!g) return; const dx = ev.clientX - g.x; if (!g.mv) { if (Math.abs(dx) < 5) return; g.mv = true; g.x += Math.sign(dx) * 5; cmPrend(w); }
    cmTire(w, g.b ? barre(ev.clientX) : g.t + (ev.clientX - g.x) / CM_PX); });
  const fin = ev => { if (!D.delete(ev.pointerId)) return; if (D.size) return; const G = g, now = performance.now(); g = z = null; if (!G) return;
    if (G.mv) return cmLache(w); if (ev.type === "pointercancel" || now - G.at > 500) return;
    /* deux touchers : le premier a lancé, le second arrête ; il ne reste que l'image agrandie */
    cmPlay(); if (now - dernier < 320 && !(CM.kind === "yt" && w === "a")) { dernier = 0; cmRemplit(w, ev); } else dernier = now; };
  el.addEventListener("pointerup", fin); el.addEventListener("pointercancel", fin);
  el.addEventListener("wheel", ev => { if (!vd() || CM.kind === "yt" && w === "a") return; ev.preventDefault(); const b = r(), x = ev.clientX - b.left - b.width / 2, y = ev.clientY - b.top - b.height / 2, [k0, x0, y0] = CM.z[w], k = clamp(k0 * Math.exp(-ev.deltaY * .002), 1, 6), f = k / k0; cmZoom(w, k, x - (x - x0) * f, y - (y - y0) * f); }, {passive:false});
}
function cmZoom(w, k, x, y){ const el = $(`#cmp [data-cm="${w}"]`), m = el?.querySelector(".cm-m"); if (!m) return; if (k < 1.03) k = 1; const mx = (k - 1) * el.clientWidth / 2, my = (k - 1) * el.clientHeight / 2; x = clamp(x, -mx, mx); y = clamp(y, -my, my); CM.z[w] = [k, x, y]; m.style.transform = k > 1 ? `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) scale(${k.toFixed(3)})` : ""; }
/* une vidéo filmée debout laisse de grandes bandes noires : deux touchers la font remplir la largeur, là où l'on a touché */
function cmRemplit(w, ev){ const el = $(`#cmp [data-cm="${w}"]`), vd = w === "a" ? CM.A : CM.B, b = el.getBoundingClientRect(); if (CM.z[w][0] > 1) return cmZoom(w, 1, 0, 0);
  const i = (vd.videoWidth || 16) / (vd.videoHeight || 9), p = b.width / b.height, k = clamp(Math.max(i / p, p / i), 1.8, 4); cmZoom(w, k, (ev.clientX - b.left - b.width / 2) * (1 - k), (ev.clientY - b.top - b.height / 2) * (1 - k)); }

/* ---------- Boutons, clavier, app qui passe derrière ---------- */
function cmClick(a, k, v){
  if (a === "cm-open") cmOpen(k, +v);
  else if (a === "cm-close") cmClose();
  else if (a === "cm-play") cmPlay();
  else if (a === "cm-st") cmStep(+v);
  else if (a === "cm-lock") cmLock();
  else if (a === "cm-rate") { CM.rate = CM.rate === 1 ? .5 : CM.rate === .5 ? .25 : 1; CM.br = 0; try { if (CM.A) CM.A.playbackRate = CM.rate; } catch {} cmUi(); }
  else if (a === "cm-mir") { CM.mir = !CM.mir; cmUi(); }
  else return false;
  return true;
}
/* Au clavier : ← → calent ta vidéo d'une image (Maj : une demi-seconde), ↑ ↓ changent d'étape, Espace lance ou arrête */
function cmKey(ev){
  const k = ev.key, pas = d => { if (!CM.B) return; const p = CM.play; if (p) cmPlay(false); cmPrend("b"); cmTire("b", cmT(CM.B) + d); cmLache("b"); };
  if (k === "Escape") cmClose(); else if (k === " ") cmPlay(); else if (k === "ArrowLeft" || k === "ArrowRight") pas((k === "ArrowLeft" ? -1 : 1) * (ev.shiftKey ? .5 : 1 / 30));
  else if ((k === "ArrowUp" || k === "ArrowDown") && CM.S.length > 1) cmStep(k === "ArrowUp" ? -1 : 1); else if (/^[lmv]$/i.test(k)) cmClick({l:"cm-lock", m:"cm-mir", v:"cm-rate"}[k.toLowerCase()]); else if (k === "Tab" || k === "Enter") return true;
  ev.preventDefault(); return true;
}
document.addEventListener("visibilitychange", () => { if (document.hidden && CM.on && CM.play) cmPlay(false); });
famille("cm-", (a, b, {k, v}) => cmClick(a, k, v));
touche(11, ev => CM.on && !$("#scrim") && cmKey(ev));
couche({ouverte:() => !!CM.on, ferme:() => cmClose(), devant:true});
