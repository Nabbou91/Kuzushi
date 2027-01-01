/* Tako · pages/dojo/lecteur.js
   La vidéo d'une fiche : boucle, vitesse, barre, plein écran. */
"use strict";
/* Extrait : du début de la fiche au début de la suivante, sauf réglage à la main */
function vsBounds(v, i){ const c = v.ch[i], o = (P().vseg || {})[fkey(v, i)], e = Math.min(v.ch[i + 1]?.t ?? v.dur, vPart(v, c.t)?.e ?? Infinity); /* 3.1 : jamais au-delà de sa vidéo */ return [o?.[0] ?? c.t, o?.[1] ?? e]; }
const VS = {kind:null, vd:null, vid:null, key:null, s:0, e:0, loop:true, full:false, loops:0, land:false, mir:false};
/* Petite fenêtre (image dans l'image) : seulement pour une vidéo du téléphone ; YouTube l'interdit dans un lecteur intégré */
const vsPipOk = vd => !!vd && vd.tagName === "VIDEO" && (typeof vd.webkitSupportsPresentationMode === "function" ? vd.webkitSupportsPresentationMode("picture-in-picture") : !!document.pictureInPictureEnabled);
/* 2.135 : « Devine la suite » (devine.js) se sert du même lecteur : dv est le moment en cours */
const vsRoute = () => { if (state.sub === "devine") { const z = dvNow(); return z ? {v:vidOf(z.vid), i:z.i, dv:z} : null; }
  const m = state.tab === "ecole" && /^fiche:([^:]+):(\d+)$/.exec(state.sub || ""); return m ? {v:vidOf(m[1]), i:+m[2]} : null; };
function vsClose(){ vsNextHide(); vsMetaOff(); const el = document.getElementById("vstudy"); if (el) { el.querySelector("video")?.pause(); el.remove(); try { if (navigator.audioSession) navigator.audioSession.type = "ambient"; } catch {} /* 4.14 : sinon, le prochain petit son de l'app coupait la musique */ } VS.vd = null; VS.key = null; VS.dv = false; VS.land = false; VS.forceP = false; document.body.classList.remove("studying", "vs-solo", "vs-wide", "vs-mini"); VS.big = false;
  /* la hauteur du lecteur ne doit pas rester écrite : la barre de la fiche et le retour flottant s'y appuieraient pour rien */
  document.documentElement.style.removeProperty("--vs-h"); if (typeof nOrient === "function") nOrient(); }
async function vStudySync(){
  const r = vsRoute(); if (!r || !r.v) return vsClose();
  /* 2.136 : la place de la vidéo est réservée tout de suite (sa hauteur de la dernière fois) : le texte ne saute plus quand le lecteur arrive */
  if ((vInfo[r.v.id] || r.v.yt) && !document.getElementById("vstudy")) { document.body.classList.add("studying"); document.documentElement.style.setProperty("--vs-h", (vsPad.h?.[innerWidth] || Math.round(innerWidth * 9 / 16) + 62) + "px"); }
  const blob = await vBlob(r.v.id), r2 = vsRoute(); if (!r2 || r2.v !== r.v || r2.i !== r.i) return;
  /* Le fichier sur le téléphone passe en premier (hors ligne, images) ; sinon, un cours YouTube se lit dans le lecteur officiel. */
  const kind = blob ? "file" : r.v.yt ? "yt" : null;
  if (!kind) return vsClose();
  let el = document.getElementById("vstudy");
  if (!el || VS.vid !== r.v.id || VS.kind !== kind) {
    vsClose(); el = document.createElement("div"); el.id = "vstudy"; el.className = "vstudy" + (kind === "yt" ? " is-yt" : "");
    const media = kind === "file" ? `<video src="${(vPlayer.urls ||= {})[r.v.id] ||= URL.createObjectURL(blob)}" playsinline preload="auto"></video>` : `<div class="vs-yt"><div id="vs-ytp"></div></div>`;
    /* 2.49 : façon YouTube. Les commandes sont sur la vidéo (un toucher les montre ou les cache), le bouton plein écran
       met en paysage, et les réglages de l'extrait sont dessous (ou sur la vidéo en paysage). */
    /* 2.129 : le mode ambiance (YouTube) : derrière l'image, ses couleurs très floues remplissent les bandes noires */
    const amb = kind === "file" ? `<canvas class="vs-amb" width="32" height="18" aria-hidden="true"></canvas>` : `<div class="vs-amb" aria-hidden="true" style="background-image:url(${vThumb(r.v, r.v.ch[r.i].t)})"></div>`;
    el.innerHTML = `<div class="vs-media">${amb}${media}<div class="vs-tap" aria-hidden="true"><span class="vs-bub l">${I_RW}<b>5 s</b></span><span class="vs-bub r">${I_FW}<b>5 s</b></span></div><span class="vs-wait" aria-hidden="true"></span><p class="vs-capt" aria-live="polite"></p><span class="vs-swp" aria-hidden="true"></span>
        <div class="vs-ov"><div class="vs-top"><span class="vs-seg"></span><button class="vs-o vs-big" data-act="vs-big" aria-label="Agrandir la vidéo">${I_FS}<span>Agrandir</span></button><button class="vs-o vs-side" data-act="vs-side" aria-pressed="true" aria-label="Afficher ou masquer la fiche à côté de la vidéo">${I.fiche}<span>Fiche</span></button></div>
          <div class="vs-mid"><button class="vs-o vs-fr p" data-act="vs-fr" data-v="-1" aria-label="Image précédente">${I_FPREV}</button><button class="vs-o vs-rs" data-act="vs-restart" aria-label="Recommencer l'extrait">${I_REPLAY}</button><button class="vs-o vs-pp" data-act="vs-play" aria-label="Lecture">${I.play}</button><span class="vs-o vs-ghost" aria-hidden="true"></span><button class="vs-o vs-fr n" data-act="vs-fr" data-v="1" aria-label="Image suivante">${I_FNEXT}</button></div>
          <div class="vs-bot"><span class="vs-tm"><span class="vs-t">0:00</span><span class="vs-dur"></span><span class="vs-ch"></span></span><button class="vs-o vs-rot" data-act="vs-rot" aria-label="Plein écran">${I_FS}</button></div></div>
        <div class="vs-scrub" role="slider" tabindex="0" aria-label="Position dans la vidéo"><div class="vs-track"><i class="vs-fill"></i><span class="vs-kw"><b class="vs-knob"></b></span><span class="vs-tip" aria-hidden="true"></span></div></div><span class="vs-slow" aria-hidden="true">Ralenti 0,5×</span></div>
      <div class="vs-acts"><button data-act="vs-loop" aria-pressed="true">${I_LOOP}<span>Boucle</span></button><button data-act="vs-rate" aria-label="Vitesse"><b class="vs-rt">1×</b><span>Vitesse</span></button><button data-act="vs-full" aria-pressed="false">${I_ALL}<span>Entière</span></button><button data-act="vs-mir" aria-pressed="false" aria-label="Miroir : inverser gauche et droite">${I_MIR}<span>Miroir</span></button>${kind === "file" ? `<button class="vs-pip" data-act="vs-pip" aria-label="Petite fenêtre">${I_PIP}<span>Fenêtre</span></button>` : ""}<button data-act="vs-adj">${I_ADJ}<span>Ajuster</span></button></div>`;
    document.body.appendChild(el); VS.vid = r.v.id; VS.kind = kind;
    /* 2.127 : le lecteur arrive en fondu, et l'image n'apparaît qu'une fois prête (plus d'écran noir qui clignote) */
    if (!calm()) { el.classList.add("vs-in"); setTimeout(() => el.classList.remove("vs-in"), 500); }
    vsScrubBind(el.querySelector(".vs-scrub")); vsTapBind(el.querySelector(".vs-tap")); vsSwipeBind(el);
    if (kind === "file") { VS.vd = el.querySelector("video"); { const vd0 = VS.vd, rd = () => { el.classList.add("ready"); vsAmb(); }; vd0.addEventListener("seeked", vsAmb); if (vd0.readyState >= 2) rd(); else { vd0.addEventListener("loadeddata", rd, {once:true}); setTimeout(rd, 1500); } }
      VS.vd.addEventListener("error", () => toast("Cette vidéo ne se lit pas sur l'iPhone : exporte-la en MP4 (H.264)."), {once:true}); }
    else { VS.vd = ytPlayer(el.querySelector("#vs-ytp"), r.v, {t:r.v.ch[r.i].t}); el.classList.add("amb"); }
    try { const sr = +localStorage.getItem("kuzushi.vsrate"); if ([1, .5, .75, 1.25, 1.5, 2].includes(sr)) VS.vd.playbackRate = sr; } catch {}
    VS.vd.addEventListener("play", vsUi); VS.vd.addEventListener("pause", vsUi); VS.vd.addEventListener("play", vsNextHide); VS.vd.addEventListener("play", dvPlay);
    /* 2.128 : une image qui se fait attendre (chargement, recherche lente) l'annonce par un anneau, au lieu d'une image figée sans explication */
    { const vd0 = VS.vd, w = () => { clearTimeout(vsWait.t); vsWait.t = setTimeout(() => { if (!VS.drag && VS.vd === vd0) el.classList.add("wait"); }, 400); };
      vd0.addEventListener("waiting", w); vd0.addEventListener("seeking", () => { if (!VS.drag) w(); });
      ["playing", "seeked", "canplay", "pause"].forEach(e => vd0.addEventListener(e, vsWait)); }
    vsFrBind(el);
    /* Le son sort même iPhone en mode silencieux (lecture vidéo) : réglage du navigateur quand il existe ; l'app iPhone le fait en natif */
    try { if (navigator.audioSession) navigator.audioSession.type = "playback"; } catch {}
    /* App iPhone trop ancienne : pas de son en mode silencieux ni de paysage, on le dit une fois */
    if (typeof nShellOld === "function" && nShellOld() && !vStudySync.warned) { vStudySync.warned = true; setTimeout(() => toast("Son en mode silencieux : il faut la nouvelle version de l'app iPhone. Le bouton « Paysage » marche déjà.", "Comment", () => annonce("app-a-jour"), 9000), 600); }
    if (!vsPipOk(VS.vd)) el.querySelector(".vs-pip")?.remove();
    el.classList.toggle("mir", VS.mir);
    requestAnimationFrame(vsTick);
  }
  document.body.classList.add("studying"); document.body.classList.toggle("vs-solo", vsSolo());
  if (typeof nOrient === "function") nOrient();
  const dv = r.dv && dvNow(), k = dv ? dvKey() : fkey(r.v, r.i);
  /* rien ne doit donner la réponse avant l'heure : ni le nom de l'étape, ni ses repères */
  VS.dv = !!dv; if (dv) { VS.full = false; el.querySelectorAll(".vs-capt,.vs-ch").forEach(x => { x.textContent = ""; }); } dvPeint();
  if (VS.key !== k) { const [s, e] = dv ? dvSeg(dv) : vsBounds(r.v, r.i); vsNextHide(); Object.assign(VS, {key:k, s, e, loops:0, sl:null, arm:false}); vsSeek(s, true); vsMeta(r.v, r.i);
    if (r.v.vids && kind === "yt") { const am = el.querySelector(".vs-amb"); if (am) am.style.backgroundImage = `url(${vThumb(r.v, s)})`; } }
  vsUi(); vsTicks(); vsMiniBind(); vsMiniSync(); vsPad();
}

/* La page démarre sous le lecteur, quelle que soit sa hauteur (largeur de l'écran, barre d'état) */
function vsPad(){ const el = document.getElementById("vstudy"); if (!el || document.body.classList.contains("vs-mini")) return;
  /* mesurée sans animation : en plein rétrécissement ou agrandissement, la hauteur lue serait fausse */
  el.classList.add("vs-now"); const h = el.offsetHeight; if (!document.body.classList.contains("vs-wide")) (vsPad.h ||= {})[innerWidth] = h; document.documentElement.style.setProperty("--vs-h", h + "px"); el.classList.remove("vs-now"); }
/* 2.121 : lire une fiche longtemps. Quand on descend dans le texte, la vidéo se réduit (sans la rangée de réglages) et laisse
   la place à la lecture ; elle reprend sa taille en remontant en haut, ou d'un toucher sur « Agrandir ». */
function vsMiniSync(){
  const sc = document.getElementById("scroller"), b = document.body; if (!sc) return;
  const was = b.classList.contains("vs-mini"), on = b.classList.contains("studying") && !vsWide() && !VS.big && (sc.scrollTop > 140 || was && sc.scrollTop > 90);
  if (sc.scrollTop < 40) VS.big = false;
  if (was !== on) { b.classList.toggle("vs-mini", on); clearTimeout(vsMiniSync.t); vsMiniSync.t = setTimeout(vsAmb, 340); }
}
function vsMiniBind(){ const sc = document.getElementById("scroller"); if (!sc || vsMiniBind.done) return; vsMiniBind.done = 1;
  sc.addEventListener("scroll", () => { if (vsMiniBind.f) return; vsMiniBind.f = requestAnimationFrame(() => { vsMiniBind.f = 0; vsMiniSync(); }); }, {passive:true}); }
addEventListener("resize", vsPad);
function vsSeek(t, play){
  const vd = VS.vd; if (!vd) return;
  const go_ = () => { vd._pend = null; try { vd.currentTime = Math.max(0, t); } catch {} if (play) vd.play().catch(() => {}); vsUi(); };
  if (vd.readyState >= 1) go_(); else vd.addEventListener("loadedmetadata", go_, {once:true});
}
function vsToggle(){ const vd = VS.vd; if (!vd) return; if (vd.paused) { if (!VS.full && (vd.currentTime >= VS.e - .06 || vd.currentTime < VS.s - .3)) vd.currentTime = VS.s; vd.play().catch(() => {}); } else vd.pause(); }
/* 2.128 : une seule recherche d'image à la fois. Pendant qu'une image se cherche, la position suivante attend et seule la
   dernière part : le lecteur ne s'engorge plus quand on glisse sur la barre ou qu'on avance image par image. */
function vsSeekTo(t){ const vd = VS.vd; if (!vd) return; if (VS.kind === "file") vdSeek(vd, t); else try { vd.currentTime = t; } catch {} }
/* la position à montrer : celle du doigt, sinon celle qui se cherche, sinon celle de la vidéo */
const vsNow = () => VS.drag ? VS.dragT : VS.vd?._pend ?? VS.vd?.currentTime ?? 0;
function vsWait(){ clearTimeout(vsWait.t); document.getElementById("vstudy")?.classList.remove("wait"); }
/* 2.129 : le mode ambiance de YouTube. Les bandes noires autour de l'image (vidéo réduite, plein écran, vidéo filmée en hauteur)
   prennent ses couleurs, très floues : une vignette de 32 × 18 points, redessinée 4 fois par seconde en lecture, et seulement s'il y a des bandes. */
function vsAmb(){
  const el = document.getElementById("vstudy"), cv = el?.querySelector("canvas.vs-amb"), vd = VS.vd; if (!cv || !vd || vd.readyState < 2 || !vd.videoWidth) return;
  const W = vd.clientWidth, H = vd.clientHeight, bars = !!(W && H) && Math.abs(W / H - vd.videoWidth / vd.videoHeight) > .03;
  el.classList.toggle("amb", bars); if (!bars) return;
  try { cv.getContext("2d").drawImage(vd, 0, 0, 32, 18); } catch {}
}
/* 2.129 : comme l'enchaînement automatique de YouTube. Boucle coupée, la fin de l'extrait propose la fiche suivante et
   y passe au bout de 5 s (Annuler la garde). On regarde ainsi tout un cours, fiche après fiche, sans toucher le téléphone. */
function vsNextOffer(){
  const r = vsRoute(), el = document.getElementById("vstudy"), j = r ? r.i + 1 : -1;
  if (!r?.v || !el || VS.full || VS.sl != null || j >= r.v.ch.length || VS.nxNo === VS.key || el.querySelector(".vs-next")) return;
  const d = document.createElement("div"); d.className = "vs-next";
  d.innerHTML = `<button class="vs-nx-go" data-act="vs-next-go" aria-label="Fiche suivante maintenant"><svg class="vs-nx-r" viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="21"/></svg>${I.play}</button>
    <div class="vs-nx-t"><small>Fiche suivante</small><b>${esc(r.v.ch[j].n)}</b><button class="vs-nx-no" data-act="vs-next-no">Annuler</button></div>`;
  el.querySelector(".vs-media").appendChild(d); VS.nx = {id:r.v.id, j};
  clearTimeout(vsNextOffer.t); vsNextOffer.t = setTimeout(vsNextGo, 5000);
}
function vsNextGo(){ const n = VS.nx; vsNextHide(); const r = vsRoute(); if (n && r?.v?.id === n.id && r.i === n.j - 1) go("ecole", `fiche:${n.id}:${n.j}`); }
function vsNextHide(){ clearTimeout(vsNextOffer.t); VS.nx = null; document.querySelector("#vstudy .vs-next")?.remove(); }
/* 2.129 : l'écran verrouillé, le centre de contrôle, les AirPods et les touches multimédia du clavier : le titre de la fiche
   et du cours, lecture et pause, 5 s en arrière ou en avant, fiche précédente ou suivante */
const VS_MS = ["play", "pause", "seekbackward", "seekforward", "previoustrack", "nexttrack", "seekto"];
function vsMeta(v, i){
  const ms = navigator.mediaSession; if (!ms) return;
  try { if (window.MediaMetadata) { const art = vThumb(v, v.ch[i].t); ms.metadata = new MediaMetadata({title:v.ch[i].n, artist:v.a || "Tako", album:v.n, ...(art ? {artwork:[{src:art, sizes:"320x180", type:"image/jpeg"}]} : {})}); } } catch {}
  if (vsMeta.on) return; vsMeta.on = true;
  const fiche = d => { if (VS.dv) { if (d > 0) dvAct("dv-go"); return; } const r = vsRoute(), j = r ? r.i + d : -1; if (r?.v && j >= 0 && j < r.v.ch.length) go("ecole", `fiche:${r.v.id}:${j}`); };
  const H = {play:() => VS.vd?.play().catch(() => {}), pause:() => VS.vd?.pause(), seekbackward:() => vsJump(-5, -1), seekforward:() => vsJump(5, 1),
    previoustrack:() => fiche(-1), nexttrack:() => fiche(1), seekto:d => { if (VS.vd && Number.isFinite(d?.seekTime)) vsSeekTo(d.seekTime); }};
  VS_MS.forEach(a => { try { ms.setActionHandler(a, H[a]); } catch {} });
}
function vsMetaOff(){ const ms = navigator.mediaSession; if (!ms || !vsMeta.on) return; vsMeta.on = false; VS_MS.forEach(a => { try { ms.setActionHandler(a, null); } catch {} }); try { ms.metadata = null; } catch {} }
/* La fin de l'extrait est surveillée à chaque image affichée : timeupdate ne passe que 4 fois par seconde, la boucle déborderait.
   2.128 : à l'arrêt, rien ne se redessine tant que rien ne bouge (des heures d'étude sans chauffer le téléphone). */
function vsTick(){
  const vd = VS.vd; if (!vd || !vd.isConnected) return;
  /* YouTube donne encore l'ancienne position juste après une recherche : la coupe attend d'avoir vu l'élan */
  if (VS.dv && !VS.arm && !vd.paused && vd.currentTime >= VS.s - 1.5 && vd.currentTime < VS.e - .3) VS.arm = true;
  if (!VS.drag && !vd.paused && !VS.full && vd.currentTime >= VS.e - .04 && (!VS.dv || VS.arm)) { if (VS.dv && state.dv?.ph !== "a") dvCut(); /* YouTube met un instant à s'arrêter : à la coupe, on ne relance rien */ else if (VS.loop || VS.dv) { vd.currentTime = VS.s; VS.loops++; vsDip(); } else { vd.pause(); vd.currentTime = VS.e - .05; vsNextOffer(); } }
  if (VS.kind === "file" && !vd.paused) { const now = performance.now(); if (now - (VS.ambAt || 0) > 250) { VS.ambAt = now; vsAmb(); } }
  const t = vsNow(); if (!vd.paused || VS.drag || t !== VS.lastT) { VS.lastT = t; vsDraw(); }
  requestAnimationFrame(vsTick);
}
function vsDip(){ const el = document.getElementById("vstudy"); if (!el || calm()) return; el.classList.remove("dip"); void el.offsetWidth; el.classList.add("dip"); clearTimeout(vsDip.t); vsDip.t = setTimeout(() => el.classList.remove("dip"), 400); }
/* La barre : l'extrait (ou la vidéo entière en mode « Entière »), avec un curseur qu'on fait glisser au doigt */
/* 3.1 : dans un cours en plusieurs vidéos, « Entière » est la vidéo ouverte, pas tout le cours */
const vsPart = () => { const v = VS.vid && vidOf(VS.vid); return v?.vids ? vPart(v, VS.full ? VS.vd?.currentTime || 0 : VS.s) : null; };
const vsRange = () => { if (!VS.full) return [VS.s, VS.e]; const p = vsPart(); return p ? [p.d, p.e] : [0, VS.vd?.duration || VS.e]; };
/* le temps écrit : celui de la vidéo ouverte */
const vsMm = t => mmss(Math.floor(t - (vsPart()?.d || 0)));
function vsDraw(){
  const el = document.getElementById("vstudy"), vd = VS.vd; if (!el || !vd) return;
  const [a, b] = vsRange(), t = vsNow(), f = clamp((t - a) / Math.max(.1, b - a), 0, 1);
  if (el._f !== f) { el._f = f; el.style.setProperty("--f", f); }
  const tx = vsMm(t); if (el._t !== tx) { el._t = tx; el.querySelector(".vs-t").textContent = tx; el.querySelector(".vs-scrub")?.setAttribute("aria-valuetext", tx); }
  fkStepSync(t);
  if (VS.drag) vsTipDraw(el, t, f);
}
/* 2.128 : la bulle au-dessus du doigt. Le temps (au dixième en mode précis), l'étape où l'on tombe, et elle reste dans l'écran. */
const VS_FIN = {.5:"½", .25:"¼", .1:"⅒"};
function vsTipDraw(el, t, f){
  const tp = el.querySelector(".vs-tip"); if (!tp) return;
  const r = vsRoute(), S = r?.v && !r.dv ? drSteps(r.v.ch[r.i]) : [], st = FK.step >= 0 ? S[FK.step] : null, fine = VS.fine || 1;
  const tm = fine < 1 ? `${vsMm(t)},${Math.floor(t * 10) % 10}` : vsMm(t);
  const sub = fine < 1 ? `Précis ×${VS_FIN[fine]}` : VS.tipHint && performance.now() - VS.dragAt < 1800 ? "Monte le doigt : plus précis" : st ? `${FK.step + 1}. ${st[0]}` : "";
  const h = `<b>${tm}</b>${sub ? `<small>${esc(sub)}</small>` : ""}`;
  if (tp._h !== h) { tp._h = h; tp.innerHTML = h; tp._w = tp.offsetWidth; }
  const W = VS.trW || 0, w = tp._w || 0; if (!W) return;
  tp.style.left = clamp(f * W, w / 2 + 4, Math.max(w / 2 + 4, W - w / 2 - 4)) + "px";
}
/* 2.128 : glisser sur la barre. Le doigt pose le curseur où il est ; en montant le doigt au-dessus de la barre, le curseur
   avance deux, quatre puis dix fois moins vite (comme sur l'iPhone) pour tomber sur l'image exacte. Près d'un repère
   d'étape, le curseur s'y pose de lui-même. */
function vsScrubBind(sc){
  if (!sc) return; let was = false, last = 0, ax = 0, a0 = 0, y0 = 0, tks = [];
  const pos = ev => { const r = sc.getBoundingClientRect(), [a, b] = vsRange(); return a + clamp((ev.clientX - r.left) / Math.max(1, r.width), 0, 1) * (b - a); };
  const snap = t => { const [a, b] = vsRange(), px = 9 / Math.max(1, VS.trW) * (b - a); let sn = -1, best = px;
    if (VS.fine === 1) tks.forEach(([n, s]) => { const d = Math.abs(t - s); if (d < best) { best = d; sn = n; } });
    if (sn !== VS.snap) { VS.snap = sn; sc.querySelectorAll(".vs-tk").forEach(x => x.classList.toggle("on", +x.dataset.n === sn)); if (sn >= 0 && navigator.vibrate) try { navigator.vibrate(6); } catch {} }
    return sn >= 0 ? tks.find(z => z[0] === sn)[1] : t; };
  const at = ev => { const [a, b] = vsRange(), up = Math.max(0, y0 - ev.clientY), fine = up < 60 ? 1 : up < 120 ? .5 : up < 180 ? .25 : .1;
    if (fine !== VS.fine) { VS.fine = fine; ax = ev.clientX; a0 = VS.dragT; }
    return snap(clamp(a0 + (ev.clientX - ax) / Math.max(1, VS.trW) * (b - a) * fine, a, b)); };
  /* une vidéo du téléphone suit le doigt image par image ; YouTube, lui, ne supporte qu'une recherche tous les 90 ms */
  const seek = fin => { if (VS.kind === "file") return vsSeekTo(VS.dragT); const now = performance.now(); if (fin || now - last > 90) { last = now; try { VS.vd.currentTime = VS.dragT; } catch {} } };
  sc.addEventListener("pointerdown", ev => { if (!VS.vd) return; ev.preventDefault(); try { sc.setPointerCapture(ev.pointerId); } catch {}
    const r = vsRoute(), [a, b] = vsRange(); tks = (r?.v && !r.dv ? drSteps(r.v.ch[r.i]) : []).map(([, t], n) => [n, +t]).filter(([, t]) => Number.isFinite(t) && t > a + .3 && t < b);
    Object.assign(VS, {drag:true, fine:1, snap:-1, dragAt:performance.now(), trW:sc.querySelector(".vs-track")?.offsetWidth || sc.offsetWidth, tipHint:typeof hintOnce === "function" && hintOnce("vsfin")});
    vsNextHide(); sc.classList.add("on"); was = !VS.vd.paused; VS.vd.pause(); y0 = ev.clientY; ax = ev.clientX; VS.dragT = a0 = snap(pos(ev)); last = 0; seek(true); vsDraw(); });
  sc.addEventListener("pointermove", ev => { if (!VS.drag) return; VS.dragT = at(ev); seek(); vsDraw(); });
  const up = () => { if (!VS.drag) return; seek(true); VS.drag = false; VS.fine = 1; VS.snap = -1; sc.classList.remove("on"); sc.querySelectorAll(".vs-tk.on").forEach(x => x.classList.remove("on"));
    if (was) VS.vd.play().catch(() => {}); vsUi(); };
  sc.addEventListener("pointerup", up); sc.addEventListener("pointercancel", up);
  sc.addEventListener("keydown", ev => { if (!VS.vd || !["ArrowLeft", "ArrowRight"].includes(ev.key)) return; ev.preventDefault(); ev.stopPropagation(); vsJump(ev.key === "ArrowLeft" ? -5 : 5, ev.key === "ArrowLeft" ? -1 : 1); });
}
/* En paysage : la vidéo seule, ou la fiche à côté */
/* 2.130 : le plein écran montre la vidéo seule, comme YouTube. « Fiche » l'affiche à côté, le temps de ce plein écran. */
const vsSolo = () => !VS.side;
/* Sur la vidéo (comme YouTube) : un toucher montre ou cache les commandes ; deux touchers à gauche ou à droite = 5 s en arrière ou en avant */
function vsTapBind(tp){
  if (!tp) return; let last = 0, side = 0, tm = null, hold = null, hx = 0, hy = 0, run = null;
  /* 2.127 : garder le doigt sur la vidéo la passe au ralenti (0,5×) tant qu'on appuie ; elle reprend sa vitesse en lâchant */
  const holdEnd = () => { clearTimeout(hold); hold = null; if (!VS.hold) return; const h = VS.hold; VS.hold = null; try { VS.vd.playbackRate = h.r; } catch {} document.getElementById("vstudy")?.classList.remove("slow"); vsUi(); return true; };
  tp.addEventListener("pointerdown", ev => { if (!VS.vd || ev.pointerType === "mouse") return; hx = ev.clientX; hy = ev.clientY; clearTimeout(hold);
    hold = setTimeout(() => { hold = null; if (VS.swiped || !VS.vd) return; VS.hold = {r:VS.vd.playbackRate}; try { VS.vd.playbackRate = .5; } catch {} if (VS.vd.paused) VS.vd.play().catch(() => {}); document.getElementById("vstudy")?.classList.add("slow"); }, 420); });
  tp.addEventListener("pointermove", ev => { if (hold && Math.hypot(ev.clientX - hx, ev.clientY - hy) > 10) { clearTimeout(hold); hold = null; } });
  tp.addEventListener("pointercancel", holdEnd); tp.addEventListener("contextmenu", ev => ev.preventDefault());
  /* 2.128 : les commandes apparaissent dès le premier toucher (avant, elles attendaient 0,3 s de voir si un deuxième venait).
     Après un double toucher, chaque toucher du même côté ajoute 5 s, comme sur YouTube : 10 s, 15 s… */
  tp.addEventListener("pointerup", ev => { if (holdEnd()) { last = 0; return; } if (!VS.vd || ev.pointerType === "mouse" && ev.button) return; vsMotionAsk();
    if (VS.swiped) { VS.swiped = false; return; }
    if (VS.dv && state.dv?.ph === "cut") { last = 0; dvReplay(); return; }
    const r = tp.getBoundingClientRect(), sd = (ev.clientX - r.left) < r.width / 2 ? -1 : 1, now = performance.now();
    if (run && now - run.at < 700) { if (sd !== run.sd) run = {sd, n:0}; run.n++; run.at = now; clearTimeout(tm); tm = null; last = 0; vsJump(sd * 5, sd, run.n); vsShowUi(); return; }
    if (now - last < 300 && sd === side) { clearTimeout(tm); tm = null; last = 0; run = {sd, n:1, at:now}; vsJump(sd * 5, sd, 1); vsShowUi(); return; }
    run = null; last = now; side = sd; clearTimeout(tm);
    /* les boutons qui viennent d'apparaître ne prennent pas le deuxième toucher d'un double toucher */
    const el = document.getElementById("vstudy"); if (!el?.classList.contains("ui")) { vsShowUi(); el?.classList.add("ui-new"); clearTimeout(vsTapBind.t); vsTapBind.t = setTimeout(() => el?.classList.remove("ui-new"), 320); return; }
    tm = setTimeout(() => { tm = null; if (!VS.vd.paused) vsHideUi(); else vsShowUi(); }, 300); });
}
/* 2.65 : comme YouTube, glisser la vidéo vers le bas la quitte (retour à la liste du cours) ; en plein écran, ça sort du plein écran.
   La vidéo suit le doigt ; lâchée trop tôt, elle reprend sa place. */
function vsSwipeBind(el){
  const md = el.querySelector(".vs-media"); if (!md) return; let y0 = 0, x0 = 0, t0 = 0, dy = 0, on = false, off = false, hz = 0, upd = 0;
  md.addEventListener("touchstart", ev => { const t = ev.touches[0]; off = ev.touches.length > 1 || !!ev.target.closest(".vs-scrub,.vstudy.ui .vs-o,.vs-next");
    y0 = t.clientY; x0 = t.clientX; t0 = performance.now(); dy = 0; on = false; hz = 0; upd = 0; }, {passive:true});
  /* 2.128 : glisser de côté, la vidéo suit le doigt (freinée au bout du cours), puis part et la suivante arrive du bon côté */
  const nb = dx => { const r = vsRoute(), j = r?.v ? r.i + (dx < 0 ? 1 : -1) : -1; return r?.v && j >= 0 && j < r.v.ch.length ? {r, j} : null; };
  const follow = dx => { const ok = nb(dx), x = ok ? dx * .5 : dx * .14, sw = el.querySelector(".vs-swp");
    md.style.transform = `translate3d(${x}px,0,0)`; md.style.opacity = String(Math.max(.5, 1 - Math.abs(x) / 420));
    if (sw) { sw.textContent = !ok ? (dx < 0 ? "Dernière fiche du cours" : "Première fiche du cours") : dx < 0 ? "Fiche suivante ›" : "‹ Fiche précédente"; sw.classList.toggle("on", Math.abs(dx) > 70); } };
  md.addEventListener("touchmove", ev => { if (off) return; const t = ev.touches[0], d = t.clientY - y0, dx = t.clientX - x0;
    if (hz) { hz = dx; ev.preventDefault(); follow(dx); return; }
    /* 2.129 : glisser vers le haut met en plein écran, comme sur YouTube ; la vidéo monte un peu sous le doigt */
    if (upd) { upd = Math.min(-1, d); ev.preventDefault(); el.style.transform = `translateY(${Math.max(-26, upd * .25)}px)`; return; }
    if (!on) { if (d > 12 && d > Math.abs(dx) * 1.4) { on = true; VS.swiped = true; el.style.transition = "none"; }
      else { if (!VS.dv && Math.abs(dx) > 12 && Math.abs(dx) > Math.abs(d) * 1.4 && !document.body.classList.contains("vs-wide")) { hz = dx; VS.swiped = true; md.style.transition = "none"; ev.preventDefault(); follow(dx); return; }
        if (d < -12 && -d > Math.abs(dx) * 1.4 && !document.body.classList.contains("vs-wide")) { upd = d; VS.swiped = true; el.style.transition = "none"; ev.preventDefault(); return; }
        if (Math.abs(dx) > 12 || d < -12) off = true; return; } }
    ev.preventDefault(); dy = Math.max(0, d - 12);
    el.style.transform = `translateY(${dy}px) scale(${Math.max(.82, 1 - dy / 1600)})`; el.style.opacity = Math.max(.35, 1 - dy / 600); }, {passive:false});
  const back = ms => { md.style.transition = `transform ${ms}ms cubic-bezier(.2,.8,.2,1),opacity ${ms}ms`; md.style.transform = ""; md.style.opacity = ""; setTimeout(() => { md.style.transition = ""; }, ms + 20); };
  const end = () => { if (upd) { const u = upd; upd = 0; el.style.transition = "transform .2s ease-out"; el.style.transform = ""; setTimeout(() => { el.style.transition = ""; VS.swiped = false; }, 220);
      if (u < -60) vsAct("vs-rot"); return; }
    if (hz) { const d = hz, sw = el.querySelector(".vs-swp"), ok = Math.abs(d) > 70 && nb(d); hz = 0; sw?.classList.remove("on"); setTimeout(() => { VS.swiped = false; }, 400);
      if (!ok || calm()) { back(220); if (ok) go("ecole", `fiche:${ok.r.v.id}:${ok.j}`); return; }
      const s = d < 0 ? -1 : 1; md.style.transition = "transform .14s ease-in,opacity .14s ease-in"; md.style.transform = `translate3d(${s * 40}%,0,0)`; md.style.opacity = "0";
      setTimeout(() => { go("ecole", `fiche:${ok.r.v.id}:${ok.j}`); md.style.transition = "none"; md.style.transform = `translate3d(${-s * 30}%,0,0)`; void md.offsetWidth; back(260); }, 140);
      return; }
    if (!on) return; on = false; const fast = dy / Math.max(1, performance.now() - t0) > .55;
    if (dy > 110 || fast && dy > 40) {
      if (document.body.classList.contains("vs-wide")) { el.style.cssText = ""; vsAct("vs-rot"); return; }
      el.style.transition = "transform .18s ease-in,opacity .18s ease-in"; el.style.transform = `translateY(${innerHeight * .6}px) scale(.8)`; el.style.opacity = "0";
      setTimeout(() => { const b = document.querySelector("#view .back"); if (b) b.click(); else vsClose(); }, 170);
    } else { el.style.transition = "transform .2s ease-out,opacity .2s ease-out"; el.style.transform = ""; el.style.opacity = "";
      setTimeout(() => { el.style.transition = ""; }, 220); }
    setTimeout(() => { VS.swiped = false; }, 400); };
  md.addEventListener("touchend", end); md.addEventListener("touchcancel", end);
}
/* Les commandes restent visibles à l'arrêt ; en lecture, elles se cachent 3 s après le dernier geste */
function vsShowUi(){ const el = document.getElementById("vstudy"); if (!el) return; el.classList.add("ui"); clearTimeout(vsShowUi.t);
  vsShowUi.t = setTimeout(() => { if (VS.vd && !VS.vd.paused && !VS.drag) vsHideUi(); }, 3000); }
function vsHideUi(){ document.getElementById("vstudy")?.classList.remove("ui"); }
function vsJump(d, sd, n = 1){
  const vd = VS.vd; if (!vd) return; const [a, b] = vsRange();
  vsSeekTo(clamp((vd._pend ?? vd.currentTime) + d, a, Math.max(a, b - .05)));
  const el = document.getElementById("vstudy"), bub = el?.querySelector(`.vs-bub.${sd < 0 ? "l" : "r"}`);
  if (bub) { const tx = bub.querySelector("b"); if (tx) tx.textContent = `${Math.abs(d) * n} s`; bub.classList.remove("on"); void bub.offsetWidth; bub.classList.add("on"); }
  vsDraw();
}
/* Image par image : un toucher avance (ou recule) d'une image ; le doigt gardé dessus les fait défiler, lentement */
function vsFrame(d){ const vd = VS.vd; if (!vd) return; vd.pause(); const [x, y] = vsRange(); vsSeekTo(clamp((vd._pend ?? vd.currentTime) + d / 30, x, y)); vsDraw(); }
function vsFrBind(el){
  el.querySelectorAll(".vs-fr").forEach(bt => { let t1 = null, t2 = null;
    const stop = () => { if (t2) VS.frEat = Date.now(); clearTimeout(t1); clearInterval(t2); t1 = t2 = null; };
    bt.addEventListener("pointerdown", () => { stop(); t1 = setTimeout(() => { VS.frEat = Infinity; vsFrame(+bt.dataset.v); t2 = setInterval(() => vsFrame(+bt.dataset.v), 90); }, 380); });
    ["pointerup", "pointercancel", "pointerleave"].forEach(e => bt.addEventListener(e, stop));
    bt.addEventListener("contextmenu", ev => ev.preventDefault()); });
}
/* Grand format : téléphone tenu en paysage, ou paysage dessiné par l'app */
function vsWide(){ const b = document.body, w = b.classList.contains("studying") && (b.classList.contains("vs-fake") || matchMedia("(orientation:landscape) and (max-height:560px)").matches);
  if (!w && VS.side) { VS.side = false; b.classList.add("vs-solo"); } b.classList.toggle("vs-wide", w); return w; }
addEventListener("resize", () => { vsWide(); vsUi(); });
/* Pencher le téléphone : le capteur de mouvement passe en paysage (même rotation verrouillée), et revient en portrait.
   iOS demande l'autorisation une fois, au premier toucher sur le lecteur. Sans autorisation, le bouton plein écran suffit. */
const VSM = {on:false, sign:0, st:"p", since:0};
function vsMotionAsk(){
  const D = window.DeviceMotionEvent; if (!D || VSM.asked) return; VSM.asked = true;
  let st = ""; try { st = localStorage.getItem("kuzushi.motion") || ""; } catch {}
  if (st === "non") return;
  if (typeof D.requestPermission === "function" && st !== "oui") D.requestPermission().then(r => { try { localStorage.setItem("kuzushi.motion", r === "granted" ? "oui" : "non"); } catch {} if (r === "granted") vsMotionOn(); }).catch(() => {});
  else vsMotionOn();
}
function vsMotionOn(){ if (VSM.on) return; VSM.on = true; addEventListener("devicemotion", vsMotion); }
function vsMotion(e){
  const g = e.accelerationIncludingGravity; if (!g || g.x == null || !document.body.classList.contains("studying")) return;
  const x = g.x, y = g.y, now = performance.now();
  /* Le signe dépend du système : on l'apprend quand le téléphone est tenu droit en portrait */
  if (Math.abs(y) > 7.5 && Math.abs(x) < 3) VSM.sign = Math.sign(y);
  if (!VSM.sign) return;
  const want = Math.abs(x) > 7 && Math.abs(y) < 4 ? (x * VSM.sign > 0 ? "l1" : "l2") : Math.abs(y) > 7 && Math.abs(x) < 4 ? "p" : VSM.st;
  if (want !== VSM.st) { VSM.st = want; VSM.since = now; return; }
  if (now - VSM.since < 450 || VSM.done === want) return; VSM.done = want;
  const portraitNow = innerWidth < innerHeight && !document.body.classList.contains("vs-fake");
  if (want !== "p") { if (!VS.land && portraitNow || VS.land && VS.landDir !== (want === "l1" ? 1 : -1)) { VS.land = true; VS.landBy = "tilt"; VS.landDir = want === "l1" ? 1 : -1; if (typeof nOrient === "function") nOrient(); vsUi(); } VSM.sawLand = true; }
  else { if (VS.land && (VS.landBy === "tilt" || VSM.sawLand)) { VS.land = false; VSM.sawLand = false; if (typeof nOrient === "function") nOrient(); vsUi(); } if (VS.forceP) { VS.forceP = false; if (typeof nOrient === "function") nOrient(); } }
}
function vsUi(){
  const el = document.getElementById("vstudy"), vd = VS.vd; if (!el || !vd) return;
  el.classList.toggle("paused", !!vd.paused); el.classList.toggle("mir", VS.mir); if (vd.paused) { el.classList.add("ui"); clearTimeout(vsShowUi.t); }
  const wide = vsWide(), fs = el.querySelector(".vs-rot"); if (fs) { fs.innerHTML = VS.land || wide ? I_FSX : I_FS; fs.setAttribute("aria-label", VS.land || wide ? "Quitter le plein écran" : "Plein écran"); fs.dataset.on = VS.land ? "1" : ""; }
  el.querySelector('[data-act="vs-mir"]')?.setAttribute("aria-pressed", VS.mir);
  const pp = el.querySelector(".vs-pp"); pp.innerHTML = vd.paused ? I.play : I.pause; pp.setAttribute("aria-label", vd.paused ? "Lecture" : "Pause");
  el.querySelector('[data-act="vs-loop"]').setAttribute("aria-pressed", VS.loop);
  el.querySelector('[data-act="vs-full"]').setAttribute("aria-pressed", VS.full);
  el.querySelector('[data-act="vs-side"]')?.setAttribute("aria-pressed", !vsSolo());
  el.querySelector('.vs-rt').textContent = String(vd.playbackRate).replace(".", ",") + "×";
  { const sg = VS.dv ? "Devine la suite" : VS.full ? "Vidéo entière" : VS.sl != null ? `Étape ${VS.sl + 1} en boucle` : `Extrait ${vsMm(VS.s)} à ${vsMm(VS.e)}`, rt = wide ? vsRoute() : null;
    /* 2.129 : en plein écran, la fiche n'est plus sous les yeux : son nom s'affiche en haut, comme le titre sur YouTube */
    el.querySelector(".vs-seg").textContent = rt?.v ? `${rt.v.ch[rt.i].n} · ${sg}` : sg; }
  document.querySelectorAll(".fk-stepl > li").forEach((li, n) => { const on = VS.sl === n; li.classList.toggle("loop", on); li.querySelector(".fk-sloop")?.setAttribute("aria-pressed", on); });
  const [ra, rb] = vsRange(); el.querySelector(".vs-dur").textContent = " / " + vsMm(rb);
  vsDraw(); vsAmb();
}
function vsAct(a, v){
  const vd = VS.vd; if (!vd) return false; if (a.startsWith("vs-")) vsShowUi();
  if (a === "vs-big") { VS.big = true; document.body.classList.remove("vs-mini"); return true; }
  if (a === "vs-next-go") { vsNextGo(); return true; }
  if (a === "vs-next-no") { VS.nxNo = VS.key; vsNextHide(); return true; }
  if (a === "vs-play") vsToggle();
  else if (a === "vs-restart") vsSeek(vsRange()[0], true);
  else if (a === "vs-loop") { VS.loop = !VS.loop; vsNextHide(); }
  else if (a === "vs-full") { VS.full = !VS.full; setTimeout(vsTicks); if (!VS.full && (vd.currentTime < VS.s || vd.currentTime > VS.e)) vsSeek(VS.s, !vd.paused); }
  else if (a === "vs-rate") { const R = [1, .75, .5, 1.25, 1.5, 2], i = R.indexOf(vd.playbackRate); vd.playbackRate = R[(i + 1) % R.length]; try { localStorage.setItem("kuzushi.vsrate", String(vd.playbackRate)); } catch {} }
  else if (a === "vs-mir") VS.mir = !VS.mir;
  else if (a === "vs-fr") { if (Date.now() - (VS.frEat || 0) < 400) return true; vsFrame(+v || 1); }
  else if (a === "vs-pip") { try { if (typeof vd.webkitSetPresentationMode === "function") vd.webkitSetPresentationMode(vd.webkitPresentationMode === "picture-in-picture" ? "inline" : "picture-in-picture"); else if (document.pictureInPictureElement) document.exitPictureInPicture(); else vd.requestPictureInPicture().catch(() => toast("La petite fenêtre n'est pas possible ici.")); } catch { toast("La petite fenêtre n'est pas possible ici."); } }
  else if (a === "vs-rot") { const B_ = document.body, wide = B_.classList.contains("vs-wide"); vsMotionAsk(); VSM.sawLand = false;
    /* Plein écran = paysage. Le quitter alors que le téléphone est tenu en paysage (app 1.3) remet le portrait jusqu'à ce qu'on le redresse, comme YouTube */
    if (VS.land || wide) { VS.land = false; VS.forceP = wide && !B_.classList.contains("vs-fake") && B_.classList.contains("can-rotate"); if (document.fullscreenElement) document.exitFullscreen?.().catch(() => {}); VS.fsPc = false; }
    else { VS.land = true; VS.landBy = "btn"; VS.landDir ||= 1; VS.forceP = false;
      /* 2.129 : sur PC, le plein écran prend tout l'écran (comme la touche F de YouTube), pas seulement la fenêtre */
      if (typeof PC === "function" && PC() && document.fullscreenEnabled && !document.fullscreenElement) { VS.fsPc = true; document.documentElement.requestFullscreen?.().catch(() => { VS.fsPc = false; }); } }
    if (typeof nOrient === "function") nOrient(); }
  else if (a === "vs-side") { VS.side = !VS.side; document.body.classList.toggle("vs-solo", vsSolo()); }
  else return false;
  vsUi(); return true;
}
document.addEventListener("fullscreenchange", () => { if (document.fullscreenElement || !VS.fsPc) return; VS.fsPc = false; if (VS.land) { VS.land = false; if (typeof nOrient === "function") nOrient(); vsUi(); } });
/* 2.126 : les étapes de la fiche marquées sur la barre de lecture */
function vsTicks(){
  const el = document.getElementById("vstudy"), tr = el?.querySelector(".vs-track"), r = vsRoute(); if (!tr) return;
  tr.querySelectorAll(".vs-tk").forEach(x => x.remove()); if (!r?.v || r.dv || VS.sl != null) return;
  const [a, b] = vsRange(), S = drSteps(r.v.ch[r.i]);
  S.forEach(([, t], n) => { t = +t; if (!Number.isFinite(t) || t <= a + .3 || t >= b) return; const i = document.createElement("i"); i.className = "vs-tk"; i.dataset.n = n; i.style.left = ((t - a) / Math.max(.1, b - a) * 100) + "%"; tr.appendChild(i); });
}

/* ---------- Réglage de l'extrait ---------- */
function segSheet(){
  const r = vsRoute(); if (!r) return; const [s, e] = vsBounds(r.v, r.i), k = fkey(r.v, r.i), mod = !!(P().vseg || {})[k];
  const row = (n, l, t) => `<div class="fk-dim"><span><b>${l}</b><small>${vMm(r.v, t, s)}</small></span><div class="seg">${[-5, -1, 1, 5].map(d => `<button data-act="seg-adj" data-v="${n}" data-d="${d}">${d > 0 ? "+" : "−"}${Math.abs(d)} s</button>`).join("")}</div></div>`;
  openSheet(`<h2>Ajuster l'extrait</h2><p class="small">La boucle va de ${vMm(r.v, s)} à ${vMm(r.v, e, s)}. Règle-la au plus près du geste.</p>${row(0, "Début", s)}${row(1, "Fin", e)}
    ${mod ? `<button class="btn block line" style="margin-top:12px" data-act="seg-reset">Revenir aux temps de la fiche</button>` : ""}`);
}
function segAdj(n, d){
  const r = vsRoute(); if (!r) return; const k = fkey(r.v, r.i), b = vsBounds(r.v, r.i);
  { const p = vPart(r.v, r.v.ch[r.i].t); b[n] = clamp(b[n] + d, p?.d ?? 0, p?.e ?? r.v.dur); } if (b[1] - b[0] < 2) return toast("L'extrait doit durer au moins 2 s.");
  (P().vseg ||= {})[k] = b; persist(); Object.assign(VS, {s:b[0], e:b[1]}); if (VS.vd && !VS.full) vsSeek(n ? Math.max(b[0], b[1] - 3) : b[0], true); segSheet(); vsUi();
}
/* ---------- Orientation ----------
   Portrait partout, sauf sur la page d'une fiche avec sa vidéo : tourner l'iPhone y met la vidéo et la fiche côte à côte,
   et le bouton « Paysage » y force le paysage même si la rotation est verrouillée (comme le plein écran de YouTube).
   Il faut l'app 1.3 (plugin d'orientation) ; sans elle, l'app le dit et explique comment la mettre à jour. */
function nOrient(){
  const O = NATIVE && CP("ScreenOrientation"), b = document.body; b.classList.toggle("can-rotate", !!O);
  /* Sans le plugin (app iPhone plus ancienne, ou Safari) : paysage dessiné par l'app. L'écran d'étude pivote d'un quart de tour,
     on tourne le téléphone vers la gauche. Rien ne change si l'iPhone est déjà tenu en paysage. */
  if (!O) { const st = b.classList.contains("studying"); b.classList.add("can-fake"); b.classList.toggle("vs-fake", st && typeof VS === "object" && !!VS.land); b.classList.toggle("rot-l", b.classList.contains("vs-fake") && VS.landDir < 0); b.classList.toggle("vs-land", b.classList.contains("vs-fake")); if (typeof vsWide === "function") vsWide(); return; }
  const st = b.classList.contains("studying"), want = st && typeof VS === "object" && VS.land ? "landscape" : st && VS.forceP ? "portrait" : st ? "any" : "portrait";
  b.classList.toggle("vs-land", want === "landscape");
  if (typeof vsWide === "function") setTimeout(vsWide, 350);
  if (nOrient.cur === want) return; nOrient.cur = want;
  (want === "any" ? O.unlock() : O.lock({orientation:want})).catch(() => { nOrient.cur = null; });
}

/* ce que font ses boutons */
agir({
  "vs-play vs-restart vs-loop vs-full vs-rate vs-side vs-rot vs-mir vs-fr vs-pip vs-next-go vs-next-no vs-big": (b, {v, a}) => vsAct(a, v),
  "vs-adj": () => segSheet(),
  "seg-adj": (b, {v}) => segAdj(+v, +b.dataset.d),
  "seg-reset": () => { const r = vsRoute(); if (r) { delete (P().vseg || {})[fkey(r.v, r.i)]; persist(); VS.key = null; closeSheet(); render(); } }
});
/* Au clavier, sur une fiche : ← → changent de fiche (avec Maj quand la vidéo est chargée, sinon elles avancent dans la vidéo) ; comme sur YouTube,
   espace et K mettent en pause, F passe en plein écran, virgule et point avancent image par image ; L boucle, M miroir, V vitesse */
touche(70, (ev, k) => { const fl = k === "ArrowLeft" ? -1 : k === "ArrowRight" ? 1 : 0, vu = document.body.classList.contains("studying");
  if (fl && /^fiche:/.test(state.sub || "") && (ev.shiftKey || !VS.vd)) { const b = $(`.fk-flip button:${fl < 0 ? "first" : "last"}-child:not(:disabled)`); if (b) { ev.preventDefault(); b.click(); } return true; }
  if (!vu) return false; const a = k === " " ? "vs-play" : ({l:"vs-loop", m:"vs-mir", v:"vs-rate", k:"vs-play", f:"vs-rot"})[k.toLowerCase()];
  if (a) { const b = $(`#vstudy [data-act="${a}"]`); if (b) { ev.preventDefault(); b.click(); } return true; }
  if (!VS.vd) return false; if (fl && !ev.target.closest?.("#vstudy")) { ev.preventDefault(); vsJump(5 * fl, fl); return true; }
  if (k === "," || k === ".") { ev.preventDefault(); vsFrame(k === "," ? -1 : 1); return true; } return false; });
quand("dessine", vStudySync, 40);
quand("video-retiree", id => { if (VS.vid === id && VS.kind === "file") { vsClose(); VS.vid = null; } });
quand("silence", () => { VS.vd?.pause(); });
quand("dessine", () => { if (NATIVE) nOrient(); }, 51);
